import { Module } from '@nestjs/common';
import { LocationsController } from './locations.controller';
import { SessionGuard } from '../common/session.guard';
@Module({ controllers: [LocationsController], providers: [SessionGuard] })
export class LocationsModule {}
