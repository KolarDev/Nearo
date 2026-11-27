import { Module } from '@nestjs/common';
import { SessionGuard } from '../common/session.guard';
import { BillingController } from './billing.controller';
import { BillingService } from './billing.service';
@Module({
  controllers: [BillingController],
  providers: [BillingService, SessionGuard],
  exports: [BillingService],
})
export class BillingModule {}
