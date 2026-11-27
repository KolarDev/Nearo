import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { prisma } from '../database';
import { badgeSelect, withBadge } from '../billing/plans';

const basicProfile = {
  id: true,
  name: true,
  image: true,
  profession: true,
  subscription: { select: badgeSelect },
} as const;
@Injectable()
export class MessagingService {
  private async recipient(tx: Prisma.TransactionClient, recipientId: string) {
    // Locks the same preference row as PATCH preferences so revocation cannot race a send.
    await tx.$queryRaw`SELECT "id" FROM "UserPreference" WHERE "userId" = ${recipientId} FOR UPDATE`;
    const recipient = await tx.user.findUnique({
      where: { id: recipientId },
      select: {
        ...basicProfile,
        preference: {
          select: {
            allowDirectMessages: true,
            allowCalls: true,
            phoneNumber: true,
          },
        },
      },
    });
    if (!recipient) throw new NotFoundException('User not found');
    if (!recipient.preference?.allowDirectMessages)
      throw new ForbiddenException('This user does not accept direct messages');
    const { preference, ...user } = recipient;
    return {
      ...withBadge(user),
      allowDirectMessages: preference.allowDirectMessages,
      allowCalls: preference.allowCalls,
      ...(preference.allowCalls && preference.phoneNumber
        ? { phoneNumber: preference.phoneNumber }
        : {}),
    };
  }
  private async participant(
    tx: Prisma.TransactionClient,
    id: string,
    userId: string,
  ) {
    const conversation = await tx.conversation.findFirst({
      where: {
        id,
        OR: [{ participantOneId: userId }, { participantTwoId: userId }],
      },
      select: { id: true, participantOneId: true, participantTwoId: true },
    });
    if (!conversation) throw new NotFoundException('Conversation not found');
    return conversation;
  }
  async start(userId: string, recipientId: string) {
    if (userId === recipientId)
      throw new BadRequestException('You cannot message yourself');
    // Byte ordering matches the database CHECK using the PostgreSQL C collation.
    const [participantOneId, participantTwoId] = [userId, recipientId].sort(
      (a, b) => Buffer.compare(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8')),
    );
    const attempt = () =>
      prisma.$transaction(async (tx) => {
        const otherUser = await this.recipient(tx, recipientId);
        const conversation = await tx.conversation.upsert({
          where: {
            participantOneId_participantTwoId: {
              participantOneId,
              participantTwoId,
            },
          },
          create: { participantOneId, participantTwoId },
          update: {},
        });
        return { ...conversation, otherUser };
      });
    try {
      return await attempt();
    } catch (error) {
      // Opposite-direction first messages can race on the canonical unique key.
      // Recheck the recipient permission in a new transaction before reusing it.
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      )
        return attempt();
      throw error;
    }
  }

  async inbox(userId: string) {
    const conversations = await prisma.conversation.findMany({
      where: {
        OR: [{ participantOneId: userId }, { participantTwoId: userId }],
      },
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        updatedAt: true,
        participantOneId: true,
        participantOne: { select: basicProfile },
        participantTwo: { select: basicProfile },
        messages: {
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          take: 1,
          select: {
            id: true,
            content: true,
            senderId: true,
            createdAt: true,
            readAt: true,
          },
        },
        _count: {
          select: {
            messages: { where: { senderId: { not: userId }, readAt: null } },
          },
        },
      },
    });
    return conversations.map((item) => ({
      id: item.id,
      updatedAt: item.updatedAt,
      otherUser: withBadge(
        item.participantOneId === userId
          ? item.participantTwo
          : item.participantOne,
      ),
      lastMessage: item.messages[0] ?? null,
      unreadCount: item._count.messages,
    }));
  }
  async messages(userId: string, id: string) {
    return prisma.$transaction(async (tx) => {
      await this.participant(tx, id, userId);
      await tx.message.updateMany({
        where: { conversationId: id, senderId: { not: userId }, readAt: null },
        data: { readAt: new Date() },
      });
      const messages = await tx.message.findMany({
        where: { conversationId: id },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: 100,
        select: {
          id: true,
          conversationId: true,
          senderId: true,
          content: true,
          createdAt: true,
          readAt: true,
        },
      });
      return messages.reverse();
    });
  }
  async send(userId: string, id: string, rawContent: string) {
    const content = rawContent.trim();
    if (!content || content.length > 2000)
      throw new BadRequestException(
        'Message must contain 1 to 2000 characters',
      );
    return prisma.$transaction(async (tx) => {
      const conversation = await this.participant(tx, id, userId);
      const recipientId =
        conversation.participantOneId === userId
          ? conversation.participantTwoId
          : conversation.participantOneId;
      await this.recipient(tx, recipientId);
      const message = await tx.message.create({
        data: { conversationId: id, senderId: userId, content },
      });
      await tx.conversation.update({
        where: { id },
        data: { updatedAt: new Date() },
      });
      return message;
    });
  }
}
