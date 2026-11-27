import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { prisma } from '../database';
import { CreateNetworkDto, NetworkQueryDto } from './networks.dto';
import {
  badgeSelect,
  effectiveTier,
  limits,
  withBadge,
} from '../billing/plans';

const profile = {
  id: true,
  name: true,
  image: true,
  bio: true,
  profession: true,
  interests: true,
  subscription: { select: badgeSelect },
} as const;
@Injectable()
export class NetworksService {
  private async publicNetwork(id: string) {
    const network = await prisma.network.findFirst({
      where: { id, isPublic: true },
    });
    if (!network) throw new NotFoundException('Network not found');
    return network;
  }
  private async admin(id: string, userId: string) {
    await this.publicNetwork(id);
    const member = await prisma.networkMembership.findUnique({
      where: { networkId_userId: { networkId: id, userId } },
    });
    if (member?.status !== 'APPROVED' || member.role !== 'ADMIN')
      throw new ForbiddenException('Administrator access required');
  }
  async create(userId: string, dto: CreateNetworkDto) {
    if ((dto.latitude == null) !== (dto.longitude == null))
      throw new BadRequestException(
        'Latitude and longitude must be provided together',
      );
    return prisma.$transaction(async (tx) => {
      // Lock the owner so concurrent creates cannot bypass the tier cap.
      await tx.$queryRaw`SELECT "id" FROM "user" WHERE "id" = ${userId} FOR UPDATE`;
      const subscription = await tx.userSubscription.findUnique({
        where: { userId },
      });
      const tier = effectiveTier(subscription);
      const count = await tx.network.count({
        where: { ownerId: userId, isPublic: true },
      });
      if (count >= limits[tier].maxNetworks)
        throw new ForbiddenException(
          `Your ${tier} plan allows ${limits[tier].maxNetworks} public networks. Upgrade to create more.`,
        );
      const network = await tx.network.create({
        data: { ...dto, ownerId: userId },
      });
      await tx.networkMembership.create({
        data: {
          networkId: network.id,
          userId,
          role: 'ADMIN',
          status: 'APPROVED',
        },
      });
      await tx.networkLocationPreference.create({
        data: { networkId: network.id, userId },
      });
      return network;
    });
  }
  async list(userId: string, query: NetworkQueryDto, id?: string) {
    const networks = await prisma.network.findMany({
      where: {
        isPublic: true,
        ...(id ? { id } : {}),
        ...(query.category
          ? { category: { contains: query.category, mode: 'insensitive' } }
          : {}),
        ...(query.q
          ? {
              OR: ['name', 'description', 'category'].map((field) => ({
                [field]: { contains: query.q, mode: 'insensitive' as const },
              })),
            }
          : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        memberships: {
          where: { OR: [{ userId }, { status: 'APPROVED' }] },
          select: { userId: true, role: true, status: true },
        },
        locationPreferences: {
          where: { userId },
          select: { shareLocation: true },
        },
      },
    });
    const adminIds = networks
      .filter((network) =>
        network.memberships.some(
          (member) =>
            member.userId === userId &&
            member.role === 'ADMIN' &&
            member.status === 'APPROVED',
        ),
      )
      .map((network) => network.id);
    const pending = adminIds.length
      ? await prisma.networkMembership.groupBy({
          by: ['networkId'],
          where: { networkId: { in: adminIds }, status: 'PENDING' },
          _count: { _all: true },
        })
      : [];
    return networks.map(({ memberships, locationPreferences, ...network }) => {
      const member = memberships.find((item) => item.userId === userId);
      return {
        ...network,
        approvedMemberCount: memberships.filter(
          (item) => item.status === 'APPROVED',
        ).length,
        membershipStatus: member?.status ?? 'NONE',
        membershipRole: member?.role ?? null,
        shareLocationInNetwork:
          member?.status === 'APPROVED' &&
          (locationPreferences[0]?.shareLocation ?? false),
        ...(adminIds.includes(network.id)
          ? {
              pendingRequestCount:
                pending.find((item) => item.networkId === network.id)?._count
                  ._all ?? 0,
            }
          : {}),
      };
    });
  }
  async details(id: string, userId: string) {
    await this.publicNetwork(id);
    const list = await this.list(userId, {}, id);
    const network = list.find((item) => item.id === id);
    if (!network) throw new NotFoundException('Network not found');
    const members = await prisma.networkMembership.findMany({
      where: { networkId: id, status: 'APPROVED' },
      select: { user: { select: profile } },
      take: 100,
    });
    return {
      ...network,
      members: members.map((member) => withBadge(member.user)),
    };
  }
  async join(id: string, userId: string) {
    await this.publicNetwork(id);
    return prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "Network" WHERE "id" = ${id} FOR UPDATE`;
      const where = { networkId_userId: { networkId: id, userId } };
      const existing = await tx.networkMembership.findUnique({ where });
      if (existing && existing.status !== 'REJECTED') return existing;
      await tx.networkLocationPreference.deleteMany({
        where: { networkId: id, userId },
      });
      return tx.networkMembership.upsert({
        where,
        create: { networkId: id, userId, status: 'PENDING', role: 'MEMBER' },
        update: { status: 'PENDING', role: 'MEMBER' },
      });
    });
  }
  async leave(id: string, userId: string) {
    await this.publicNetwork(id);
    await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "Network" WHERE "id" = ${id} FOR UPDATE`;
      const member = await tx.networkMembership.findUnique({
        where: { networkId_userId: { networkId: id, userId } },
      });
      if (
        member?.role === 'ADMIN' &&
        member.status === 'APPROVED' &&
        (await tx.networkMembership.count({
          where: { networkId: id, role: 'ADMIN', status: 'APPROVED' },
        })) <= 1
      )
        throw new BadRequestException(
          'The sole administrator cannot leave the network',
        );
      await tx.networkLocationPreference.deleteMany({
        where: { networkId: id, userId },
      });
      await tx.networkMembership.deleteMany({
        where: { networkId: id, userId },
      });
    });
    return { status: 'NONE' };
  }
  async requests(id: string, userId: string) {
    await this.admin(id, userId);
    const requests = await prisma.networkMembership.findMany({
      where: { networkId: id, status: 'PENDING' },
      orderBy: { createdAt: 'asc' },
      select: { createdAt: true, user: { select: profile } },
    });
    return requests.map(({ user, createdAt }) => ({
      ...withBadge(user),
      createdAt,
    }));
  }
  async decide(
    id: string,
    adminId: string,
    applicantId: string,
    decision: 'APPROVED' | 'REJECTED',
  ) {
    return prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "Network" WHERE "id" = ${id} AND "isPublic" = true FOR UPDATE`;
      const administrator = await tx.networkMembership.findUnique({
        where: { networkId_userId: { networkId: id, userId: adminId } },
      });
      if (
        administrator?.role !== 'ADMIN' ||
        administrator.status !== 'APPROVED'
      )
        throw new ForbiddenException('Administrator access required');
      const applicant = await tx.networkMembership.findUnique({
        where: { networkId_userId: { networkId: id, userId: applicantId } },
      });
      if (!applicant || applicant.status !== 'PENDING')
        throw new NotFoundException('Pending request not found');
      const member = await tx.networkMembership.update({
        where: { networkId_userId: { networkId: id, userId: applicantId } },
        data: { status: decision },
      });
      if (decision === 'APPROVED')
        await tx.networkLocationPreference.upsert({
          where: { networkId_userId: { networkId: id, userId: applicantId } },
          create: { networkId: id, userId: applicantId },
          update: { shareLocation: false },
        });
      return member;
    });
  }
  async setLocation(id: string, userId: string, shareLocation: boolean) {
    await this.publicNetwork(id);
    return prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "Network" WHERE "id" = ${id} FOR UPDATE`;
      const membership = await tx.networkMembership.findUnique({
        where: { networkId_userId: { networkId: id, userId } },
      });
      if (membership?.status !== 'APPROVED')
        throw new ForbiddenException('Approved membership required');
      return tx.networkLocationPreference.upsert({
        where: { networkId_userId: { networkId: id, userId } },
        create: { networkId: id, userId, shareLocation },
        update: { shareLocation },
      });
    });
  }
  async locations(id: string, userId: string) {
    await this.publicNetwork(id);
    const rows = await prisma.networkMembership.findMany({
      where: {
        networkId: id,
        status: 'APPROVED',
        userId: { not: userId },
        user: {
          preference: { is: { shareLocationGlobally: true } },
          location: {
            is: { recordedAt: { gte: new Date(Date.now() - 60 * 60 * 1000) } },
          },
          networkLocationPreferences: {
            some: { networkId: id, shareLocation: true },
          },
        },
      },
      take: 100,
      select: {
        user: {
          select: {
            ...profile,
            preference: {
              select: {
                allowCalls: true,
                allowDirectMessages: true,
                phoneNumber: true,
              },
            },
            location: {
              select: { latitude: true, longitude: true, recordedAt: true },
            },
          },
        },
      },
    });
    return rows.flatMap(({ user }) =>
      user.location && user.preference
        ? [
            {
              ...Object.fromEntries(
                Object.entries(user).filter(
                  ([key]) =>
                    key !== 'location' &&
                    key !== 'preference' &&
                    key !== 'subscription',
                ),
              ),
              ...user.location,
              verifiedBadge: withBadge(user).verifiedBadge,
              allowCalls: user.preference.allowCalls,
              allowDirectMessages: user.preference.allowDirectMessages,
              ...(user.preference.allowCalls && user.preference.phoneNumber
                ? { phoneNumber: user.preference.phoneNumber }
                : {}),
            },
          ]
        : [],
    );
  }
}
