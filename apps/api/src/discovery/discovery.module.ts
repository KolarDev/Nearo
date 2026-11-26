import { Module } from '@nestjs/common';
import { DiscoveryController } from './discovery.controller';
import { NetworksModule } from '../networks/networks.module';
import { SessionGuard } from '../common/session.guard';
@Module({
  imports: [NetworksModule],
  controllers: [DiscoveryController],
  providers: [SessionGuard],
})
export class DiscoveryModule {}
