import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import { prisma } from '../database';
import { SessionGuard, type SessionRequest } from '../common/session.guard';
import type { Request } from 'express';
import { NearbyDto } from './discovery.dto';
import { NetworksService } from '../networks/networks.service';
import { NetworkQueryDto } from '../networks/networks.dto';
type Person = {
  id: string;
  name: string;
  image: string | null;
  bio: string | null;
  profession: string | null;
  interests: string[];
  latitude: number;
  longitude: number;
  distanceMeters: number;
  recordedAt: Date;
  allowDirectMessages: boolean;
  allowCalls: boolean;
  verifiedBadge: boolean;
  phoneNumber: string | null;
};
export function publicLocation(person: Person) {
  const { phoneNumber, ...rest } = person;
  return {
    ...rest,
    ...(person.allowCalls && phoneNumber ? { phoneNumber } : {}),
  };
}
@Controller('discovery')
export class DiscoveryController {
  constructor(private readonly networks: NetworksService) {}
  @Get('networks') networksList(
    @Req() req: Request & { userId?: string },
    @Query() query: NetworkQueryDto,
  ) {
    return this.networks.list(req.userId ?? '', query);
  }
  @Get('nearby') async nearby(
    @Req() req: Request & { userId?: string },
    @Query() query: NearbyDto,
  ) {
    const people = await prisma.$queryRaw<
      Person[]
    >`SELECT u."id", u."name", u."image", u."bio", u."profession", u."interests", l."latitude", l."longitude", l."recordedAt", p."allowDirectMessages", p."allowCalls", p."phoneNumber", (s."tier" = 'PLUS' AND s."status" = 'ACTIVE' AND s."currentPeriodEnd" > NOW() AND ((NOT s."isMock" AND NOT s."isTest") OR ${['development', 'test'].includes(process.env.NODE_ENV ?? '')})) IS TRUE AS "verifiedBadge", ST_Distance(l."point", ST_SetSRID(ST_MakePoint(${query.lng}, ${query.lat}), 4326)::geography) AS "distanceMeters" FROM "LocationUpdate" l JOIN "user" u ON u."id" = l."userId" JOIN "UserPreference" p ON p."userId" = u."id" LEFT JOIN "UserSubscription" s ON s."userId" = u."id" WHERE (${req.userId ?? null}::text IS NULL OR u."id" <> ${req.userId ?? null}) AND p."discoverableGlobally" = true AND p."shareLocationGlobally" = true AND l."recordedAt" >= NOW() - INTERVAL '60 minutes' AND l."point" IS NOT NULL AND ST_DWithin(l."point", ST_SetSRID(ST_MakePoint(${query.lng}, ${query.lat}), 4326)::geography, ${query.radiusMeters}) ORDER BY "distanceMeters" ASC LIMIT ${query.limit}`;
    return people.map(publicLocation);
  }
}
