import {
  Body,
  Controller,
  ForbiddenException,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { prisma } from '../database';
import { SessionGuard, type SessionRequest } from '../common/session.guard';
import { LocationDto } from './locations.dto';
@Controller('locations')
@UseGuards(SessionGuard)
export class LocationsController {
  @Post() async update(@Req() req: SessionRequest, @Body() dto: LocationDto) {
    const recordedAt = new Date();
    await prisma.$transaction(async (tx) => {
      // Use the same row lock as preference updates to honor revocation even
      // when a location upload races with turning sharing off.
      await tx.$queryRaw`SELECT "id" FROM "UserPreference" WHERE "userId" = ${req.userId} FOR UPDATE`;
      const preference = await tx.userPreference.findUnique({
        where: { userId: req.userId },
        select: { shareLocationGlobally: true },
      });
      if (!preference?.shareLocationGlobally)
        throw new ForbiddenException(
          'Enable global location sharing before submitting location.',
        );
      await tx.locationUpdate.upsert({
        where: { userId: req.userId },
        create: { userId: req.userId, ...dto, recordedAt },
        update: {
          latitude: dto.latitude,
          longitude: dto.longitude,
          accuracy: dto.accuracy ?? null,
          recordedAt,
        },
      });
      await tx.$executeRaw`UPDATE "LocationUpdate" SET "point" = ST_SetSRID(ST_MakePoint(${dto.longitude}, ${dto.latitude}), 4326)::geography WHERE "userId" = ${req.userId}`;
    });
    return { recordedAt };
  }
}
