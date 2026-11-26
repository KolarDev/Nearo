import { Module } from '@nestjs/common';
import { NetworksController } from './networks.controller';
import { NetworksService } from './networks.service';
import { SessionGuard } from '../common/session.guard';
@Module({
  controllers: [NetworksController],
  providers: [NetworksService, SessionGuard],
  exports: [NetworksService],
})
export class NetworksModule {}
