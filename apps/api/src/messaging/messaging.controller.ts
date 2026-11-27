import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { SessionGuard, type SessionRequest } from '../common/session.guard';
import { SendMessageDto, StartConversationDto } from './messaging.dto';
import { MessagingService } from './messaging.service';
@Controller('conversations')
@UseGuards(SessionGuard)
export class MessagingController {
  constructor(private readonly messaging: MessagingService) {}
  @Post() start(@Req() req: SessionRequest, @Body() dto: StartConversationDto) {
    return this.messaging.start(req.userId, dto.recipientId);
  }
  @Get() inbox(@Req() req: SessionRequest) {
    return this.messaging.inbox(req.userId);
  }
  @Get(':id/messages') messages(
    @Req() req: SessionRequest,
    @Param('id') id: string,
  ) {
    return this.messaging.messages(req.userId, id);
  }
  @Post(':id/messages') send(
    @Req() req: SessionRequest,
    @Param('id') id: string,
    @Body() dto: SendMessageDto,
  ) {
    return this.messaging.send(req.userId, id, dto.content);
  }
}
