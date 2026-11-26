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
@UseGuards(SessionGuard)
export class NetworksController {
  constructor(private readonly networks: NetworksService) {}
  @Post() create(@Req() req: SessionRequest, @Body() dto: CreateNetworkDto) {
    return this.networks.create(req.userId, dto);
  }
  @Get() list(@Req() req: SessionRequest, @Query() query: NetworkQueryDto) {
    return this.networks.list(req.userId, query);
  }
  @Get(':id') details(@Req() req: SessionRequest, @Param('id') id: string) {
    return this.networks.details(id, req.userId);
  }
  @Post(':id/join') join(@Req() req: SessionRequest, @Param('id') id: string) {
    return this.networks.join(id, req.userId);
  }
  @Post(':id/leave') leave(
    @Req() req: SessionRequest,
    @Param('id') id: string,
  ) {
    return this.networks.leave(id, req.userId);
  }
  @Get(':id/requests') requests(
    @Req() req: SessionRequest,
    @Param('id') id: string,
  ) {
    return this.networks.requests(id, req.userId);
  }
  @Post(':id/requests/:userId/approve') approve(
    @Req() req: SessionRequest,
    @Param('id') id: string,
    @Param('userId') userId: string,
  ) {
    return this.networks.decide(id, req.userId, userId, 'APPROVED');
  }
  @Post(':id/requests/:userId/reject') reject(
    @Req() req: SessionRequest,
    @Param('id') id: string,
    @Param('userId') userId: string,
  ) {
    return this.networks.decide(id, req.userId, userId, 'REJECTED');
  }
  @Patch(':id/location-preference') preference(
    @Req() req: SessionRequest,
    @Param('id') id: string,
    @Body() dto: NetworkLocationDto,
  ) {
    return this.networks.setLocation(id, req.userId, dto.shareLocation);
  }
  @Get(':id/locations') locations(
    @Req() req: SessionRequest,
    @Param('id') id: string,
  ) {
    return this.networks.locations(id, req.userId);
  }
}
