import {
  BadRequestException,
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Patch,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import { fromNodeHeaders } from 'better-auth/node';
import type { Request } from 'express';
import { getAuth } from '../auth';
import { prisma } from '../database';
import { UpdatePreferencesDto, UpdateProfileDto } from './dto';
import { badgeSelect, withBadge } from '../billing/plans';

@Controller('users')
export class UsersController {
  private async userId(req: Request) {
    const session = await getAuth().api.getSession({
      headers: fromNodeHeaders(req.headers),
    });
    if (!session) throw new UnauthorizedException();
    return session.user.id;
  }
  private async preferences(userId: string) {
    return prisma.userPreference.upsert({
      where: { userId },
      create: { userId },
      update: {},
    });
  }
  @Get('me') async me(@Req() req: Request) {
    const id = await this.userId(req);
    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        emailVerified: true,
        subscription: { select: badgeSelect },
        image: true,
        bio: true,
        profession: true,
        interests: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    if (!user) throw new NotFoundException('User not found');
    return { ...withBadge(user), preferences: await this.preferences(id) };
  }
  @Patch('me') async update(
    @Req() req: Request,
    @Body() dto: UpdateProfileDto,
  ) {
    const id = await this.userId(req);
    await prisma.user.update({ where: { id }, data: dto });
    return this.me(req);
  }
  @Get('me/preferences') async getPreferences(@Req() req: Request) {
    return this.preferences(await this.userId(req));
  }
  @Patch('me/preferences') async updatePreferences(
    @Req() req: Request,
    @Body() dto: UpdatePreferencesDto,
  ) {
    const userId = await this.userId(req);
    return prisma.$transaction(async (tx) => {
      await tx.userPreference.upsert({
        where: { userId },
        create: { userId },
        update: {},
      });
      // Serialize concurrent updates so enabling calls and clearing a number
      // cannot both pass validation against stale preference values.
      await tx.$queryRaw`SELECT "id" FROM "UserPreference" WHERE "userId" = ${userId} FOR UPDATE`;
      const current = await tx.userPreference.findUniqueOrThrow({
        where: { userId },
      });
      const phoneNumber =
        dto.phoneNumber === undefined
          ? current.phoneNumber
          : dto.phoneNumber?.trim() || null;
      const allowCalls = dto.allowCalls ?? current.allowCalls;
      if (phoneNumber !== null && !/^\+[1-9]\d{7,14}$/.test(phoneNumber)) {
        throw new BadRequestException(
          'Phone number must use international format, for example +2348012345678.',
        );
      }
      if (allowCalls && !phoneNumber) {
        throw new BadRequestException(
          'A valid phone number is required to allow calls.',
        );
      }
      return tx.userPreference.update({
        where: { userId },
        data: {
          ...dto,
          ...(dto.phoneNumber !== undefined ? { phoneNumber } : {}),
        },
      });
    });
  }
  @Get(':id') async publicProfile(
    @Req() req: Request,
    @Param('id') id: string,
  ) {
    const viewer = await this.userId(req);
    if (viewer === id) return this.me(req);
    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        image: true,
        bio: true,
        profession: true,
        interests: true,
        subscription: { select: badgeSelect },
        preference: {
          select: {
            discoverableGlobally: true,
            allowDirectMessages: true,
            allowCalls: true,
            phoneNumber: true,
          },
        },
      },
    });
    if (!user || !user.preference?.discoverableGlobally)
      throw new NotFoundException('User not found');
    return {
      id: user.id,
      verifiedBadge: withBadge(user).verifiedBadge,
      name: user.name,
      image: user.image,
      bio: user.bio,
      profession: user.profession,
      interests: user.interests,
      allowDirectMessages: user.preference.allowDirectMessages,
      allowCalls: user.preference.allowCalls,
      ...(user.preference.allowCalls
        ? { phoneNumber: user.preference.phoneNumber }
        : {}),
    };
  }
}
