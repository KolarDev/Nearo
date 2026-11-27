import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Param,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { SessionGuard, type SessionRequest } from '../common/session.guard';
import { BillingService } from './billing.service';
import { CheckoutDto, VerifyDto } from './billing.dto';
type RawRequest = Request & { rawBody?: Buffer };
@Controller('billing')
export class BillingController {
  constructor(private readonly billing: BillingService) {}
  @Get('plans') plans() {
    return this.billing.plans();
  }
  @Get('subscription') @UseGuards(SessionGuard) subscription(
    @Req() req: SessionRequest,
  ) {
    return this.billing.subscription(req.userId);
  }
  @Post('checkout') @UseGuards(SessionGuard) checkout(
    @Req() req: SessionRequest,
    @Body() dto: CheckoutDto,
  ) {
    return this.billing.checkout(req.userId, dto.planTier, dto.redirectUrl);
  }
  @Post('verify') @UseGuards(SessionGuard) verify(
    @Req() req: SessionRequest,
    @Body() dto: VerifyDto,
  ) {
    return this.billing.verify(req.userId, dto.reference);
  }
  @Get('verify/:reference') @UseGuards(SessionGuard) verifyGet(
    @Req() req: SessionRequest,
    @Param('reference') reference: string,
  ) {
    return this.billing.verify(req.userId, reference);
  }
  @Get('checkout/:reference/page') async checkoutPage(
    @Param('reference') reference: string,
    @Query('expires') expires: string,
    @Query('token') token: string,
    @Res() res: Response,
  ) {
    const page = await this.billing.checkoutPage(
      reference,
      expires ?? '',
      token ?? '',
    );
    res
      .set({
        'Cache-Control': 'no-store',
        'Referrer-Policy': 'no-referrer',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy':
          "default-src 'none'; form-action https://*.interswitchng.com; base-uri 'none'; frame-ancestors 'none'",
      })
      .type('html')
      .send(page);
  }
  @Get('return') @HttpCode(200) returnPage(@Res() res: Response) {
    res
      .set('Cache-Control', 'no-store')
      .type('html')
      .send(
        '<!doctype html><title>Nearo payment</title><p>Return to Nearo and select Verify payment. Payment status is confirmed by the server.</p>',
      );
  }
  @Post('webhook') @HttpCode(200) async webhook(
    @Req() req: RawRequest,
    @Headers('x-interswitch-signature') signature: string | undefined,
    @Body() body: unknown,
    @Res() res: Response,
  ) {
    await this.billing.webhook(req.rawBody, signature, body);
    res.status(200).end();
  }
}
