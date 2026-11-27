import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { SessionGuard, type SessionRequest } from '../common/session.guard';
import {
  CreateNetworkDto,
  NetworkLocationDto,
  NetworkQueryDto,
} from './networks.dto';
import { NetworksService } from './networks.service';
@Controller('networks')
export class NetworksController {
  constructor(private readonly networks: NetworksService) {}
  @Post() @UseGuards(SessionGuard) create(
    @Req() req: SessionRequest,
    @Body() dto: CreateNetworkDto,
  ) {
    return this.networks.create(req.userId, dto);
  }
  @Get() list(
    @Req() req: { userId?: string },
    @Query() query: NetworkQueryDto,
  ) {
    return this.networks.list(req.userId ?? '', query);
  }
  @Get(':id') details(
    @Req() req: { userId?: string },
    @Param('id') id: string,
  ) {
    return this.networks.details(id, req.userId ?? '');
  }
  @Post(':id/join')
  @UseGuards(SessionGuard)
  join(@Req() req: SessionRequest, @Param('id') id: string) {
    return this.networks.join(id, req.userId);
  }
  @Post(':id/leave')
  @UseGuards(SessionGuard)
  leave(@Req() req: SessionRequest, @Param('id') id: string) {
    return this.networks.leave(id, req.userId);
  }
  @Get(':id/requests')
  @UseGuards(SessionGuard)
  requests(@Req() req: SessionRequest, @Param('id') id: string) {
    return this.networks.requests(id, req.userId);
  }
  @Post(':id/requests/:userId/approve')
  @UseGuards(SessionGuard)
  approve(
    @Req() req: SessionRequest,
    @Param('id') id: string,
    @Param('userId') userId: string,
  ) {
    return this.networks.decide(id, req.userId, userId, 'APPROVED');
  }
  @Post(':id/requests/:userId/reject')
  @UseGuards(SessionGuard)
  reject(
    @Req() req: SessionRequest,
    @Param('id') id: string,
    @Param('userId') userId: string,
  ) {
    return this.networks.decide(id, req.userId, userId, 'REJECTED');
  }
  @Patch(':id/location-preference')
  @UseGuards(SessionGuard)
  preference(
    @Req() req: SessionRequest,
    @Param('id') id: string,
    @Body() dto: NetworkLocationDto,
  ) {
    return this.networks.setLocation(id, req.userId, dto.shareLocation);
  }
  @Get(':id/locations') locations(
    @Req() req: { userId?: string },
    @Param('id') id: string,
  ) {
    return this.networks.locations(id, req.userId ?? '');
  }
}
