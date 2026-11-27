import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HealthController } from './health.controller';
import { UsersController } from './users/users.controller';
import { LocationsModule } from './locations/locations.module';
import { NetworksModule } from './networks/networks.module';
import { DiscoveryModule } from './discovery/discovery.module';
import { MessagingModule } from './messaging/messaging.module';
import { BillingModule } from './billing/billing.module';
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    LocationsModule,
    NetworksModule,
    DiscoveryModule,
    MessagingModule,
    BillingModule,
  ],
  controllers: [HealthController, UsersController],
})
export class AppModule {}
