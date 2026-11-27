import { Module } from '@nestjs/common';
import { SessionGuard } from '../common/session.guard';
import { MessagingController } from './messaging.controller';
import { MessagingService } from './messaging.service';
@Module({
  controllers: [MessagingController],
  providers: [MessagingService, SessionGuard],
})
export class MessagingModule {}
