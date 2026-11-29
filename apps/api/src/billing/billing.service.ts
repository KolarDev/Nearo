import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { createHmac, randomBytes, timingSafeEqual } from 'crypto';
import {
  Prisma,
  type PaymentTransaction,
  type SubscriptionTier,
} from '@prisma/client';
import { prisma } from '../database';
import { effectiveTier, limits, plans, price } from './plans';
const DAY = 24 * 60 * 60 * 1000;
function required(name: string) {
  const value = process.env[name];
  if (!value)
    throw new ServiceUnavailableException(`${name} is not configured`);
  return value;
}
function mockEnabled() {
  const enabled = process.env.INTERSWITCH_SANDBOX_MOCK === 'true';
  if (enabled && !['development', 'test'].includes(process.env.NODE_ENV ?? ''))
    throw new ServiceUnavailableException(
      'Sandbox simulation requires NODE_ENV=development or test and is disabled in production',
    );
  return enabled;
}
function providerUrl(value: string) {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new ServiceUnavailableException('Invalid Interswitch URL');
  }
  if (
    url.protocol !== 'https:' ||
    !(
      url.hostname === 'interswitchng.com' ||
      url.hostname.endsWith('.interswitchng.com')
    ) ||
    url.username ||
    url.password
  )
    throw new ServiceUnavailableException(
      'Interswitch URL must use HTTPS on an Interswitch domain',
    );
  if (process.env.NODE_ENV === 'production' && isTestProvider(url))
    throw new ServiceUnavailableException(
      'Sandbox Interswitch endpoints cannot be used in production',
    );
  return url;
}
function isTestProvider(url: URL) {
  return /(?:sandbox|test|qa)/i.test(url.hostname);
}
function safeEqualHex(actual: string, expected: string) {
  if (
    typeof actual !== 'string' ||
    !/^[0-9a-f]+$/i.test(actual) ||
    actual.length !== expected.length
  )
    return false;
  return timingSafeEqual(
    Buffer.from(actual, 'hex'),
    Buffer.from(expected, 'hex'),
  );
}
function origin() {
  const url = new URL(required('BETTER_AUTH_URL'));
  if (
    url.protocol !== 'https:' &&
    !(
      process.env.NODE_ENV !== 'production' &&
      ['localhost', '127.0.0.1'].includes(url.hostname)
    )
  )
    throw new ServiceUnavailableException(
      'BETTER_AUTH_URL must be HTTPS outside localhost development',
    );
  return url.origin;
}
function ticket(reference: string, expires: number) {
  return createHmac('sha256', required('BETTER_AUTH_SECRET'))
    .update(`checkout:${reference}:${expires}`)
    .digest('hex');
}
function redirectUrl() {
  const value =
    process.env.INTERSWITCH_REDIRECT_URL || `${origin()}/api/v1/billing/return`;
  const url = new URL(value);
  if (
    url.protocol !== 'https:' &&
    !(
      process.env.NODE_ENV !== 'production' &&
      ['localhost', '127.0.0.1'].includes(url.hostname)
    )
  )
    throw new ServiceUnavailableException(
      'Payment return URL must be HTTPS outside localhost development',
    );
  return value;
}
const escapeHtml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (character) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        character
      ] ?? character,
  );
@Injectable()
export class BillingService {
  plans() {
    return plans();
  }
  async subscription(userId: string) {
    const subscription = await prisma.userSubscription.upsert({
      where: { userId },
      create: { userId },
      update: {},
    });
    const activeTier = effectiveTier(subscription);
    return {
      subscription,
      activeTier,
      verifiedBadge: limits[activeTier].verifiedBadge,
      currentPeriodEnd: subscription.currentPeriodEnd,
      limits: limits[activeTier],
    };
  }
  async checkout(
    userId: string,
    tier: 'PRO' | 'PLUS',
    requestedRedirect?: string,
  ) {
    const isMock = mockEnabled();
    const current = await this.subscription(userId);
    if (current.activeTier === 'PLUS' && tier === 'PRO')
      throw new BadRequestException(
        'An active Plus subscription cannot be replaced by Pro',
      );
    const merchantCode = isMock
      ? process.env.INTERSWITCH_MERCHANT_CODE || ''
      : required('INTERSWITCH_MERCHANT_CODE');
    const payItemId = isMock
      ? process.env.INTERSWITCH_PAY_ITEM_ID || ''
      : required('INTERSWITCH_PAY_ITEM_ID');
    const checkoutUrl = providerUrl(
      process.env.INTERSWITCH_CHECKOUT_URL ||
        'https://newwebpay-sandbox.interswitchng.com/collections/w/pay',
    ).toString();
    const verificationUrl = providerUrl(
      process.env.INTERSWITCH_VERIFY_URL ||
        'https://sandbox.interswitchng.com/collections/api/v1/gettransaction.json',
    );
    const isTest = isMock || isTestProvider(new URL(checkoutUrl));
    if (!isMock && isTest !== isTestProvider(verificationUrl))
      throw new ServiceUnavailableException(
        'Checkout and verification environments must match',
      );
    const siteRedirectUrl = redirectUrl();
    if (requestedRedirect && requestedRedirect !== siteRedirectUrl)
      throw new BadRequestException('Redirect URL is not allowed');
    const currency = process.env.INTERSWITCH_CURRENCY_CODE || '566';
    if (currency !== '566')
      throw new ServiceUnavailableException(
        'Only NGN currency code 566 is supported',
      );
    const reference = `NEARO-${Date.now()}-${randomBytes(16).toString('hex')}`;
    const amount = price(tier);
    const transaction = await prisma.paymentTransaction.create({
      data: {
        userId,
        reference,
        planTier: tier,
        amountKobo: amount,
        isMock,
        isTest,
      },
    });
    const expires = Math.floor(Date.now() / 1000) + 600;
    const checkoutPageUrl = isMock
      ? null
      : `${origin()}/api/v1/billing/checkout/${encodeURIComponent(reference)}/page?expires=${expires}&token=${ticket(reference, expires)}`;
    return {
      reference: transaction.reference,
      merchantCode,
      payItemId,
      txnRef: reference,
      amount,
      currency,
      siteRedirectUrl,
      checkoutUrl,
      checkoutPageUrl,
      sandboxMock: isMock,
    };
  }
  async checkoutPage(reference: string, expiresText: string, token: string) {
    const expires = Number(expiresText);
    if (
      !Number.isSafeInteger(expires) ||
      expires < Math.floor(Date.now() / 1000) ||
      expires > Math.floor(Date.now() / 1000) + 600 ||
      !safeEqualHex(token, ticket(reference, expires))
    )
      throw new ForbiddenException('Invalid or expired checkout link');
    const transaction = await prisma.paymentTransaction.findUnique({
      where: { reference },
      include: { user: { select: { email: true, name: true } } },
    });
    if (!transaction || transaction.isMock || transaction.status !== 'PENDING')
      throw new NotFoundException('Checkout unavailable');
    const endpoint = providerUrl(
      process.env.INTERSWITCH_CHECKOUT_URL ||
        'https://newwebpay-sandbox.interswitchng.com/collections/w/pay',
    ).toString();
    if (transaction.isTest !== isTestProvider(new URL(endpoint)))
      throw new ServiceUnavailableException('Checkout environment changed');
    const values: Record<string, string> = {
      merchant_code: required('INTERSWITCH_MERCHANT_CODE'),
      pay_item_id: required('INTERSWITCH_PAY_ITEM_ID'),
      txn_ref: reference,
      amount: String(transaction.amountKobo),
      currency: '566',
      site_redirect_url: redirectUrl(),
      cust_email: transaction.user.email,
      cust_name: transaction.user.name,
      cust_id: transaction.userId,
    };
    const fields = Object.entries(values)
      .map(
        ([key, value]) =>
          `<input type="hidden" name="${escapeHtml(key)}" value="${escapeHtml(value)}">`,
      )
      .join('');
    return `<!doctype html><html><head><meta name="referrer" content="no-referrer"><title>Continue to Interswitch</title></head><body><p>Continue to Interswitch to pay securely.</p><form method="post" action="${escapeHtml(endpoint)}">${fields}<button type="submit">Continue to payment</button></form></body></html>`;
  }
  async verify(userId: string, reference: string) {
    const transaction = await prisma.paymentTransaction.findFirst({
      where: { reference, userId },
    });
    if (!transaction) throw new NotFoundException('Payment not found');
    return this.verifyTransaction(transaction);
  }
  private async providerStatus(transaction: PaymentTransaction) {
    if (transaction.isMock) {
      if (!mockEnabled())
        throw new ServiceUnavailableException(
          'Mock transaction cannot be verified in this environment',
        );
      return {
        ResponseCode: '00',
        Amount: transaction.amountKobo,
        MerchantReference: transaction.reference,
        simulated: true,
      };
    }
    // Never simulate a real transaction, even if mock mode is later enabled.
    const url = providerUrl(
      process.env.INTERSWITCH_VERIFY_URL ||
        'https://sandbox.interswitchng.com/collections/api/v1/gettransaction.json',
    );
    if (transaction.isTest !== isTestProvider(url))
      throw new ServiceUnavailableException('Verification environment changed');
    url.searchParams.set('merchantcode', required('INTERSWITCH_MERCHANT_CODE'));
    url.searchParams.set('transactionreference', transaction.reference);
    url.searchParams.set('amount', String(transaction.amountKobo));
    let response: Response;
    try {
      response = await fetch(url, {
        headers: { Accept: 'application/json' },
        redirect: 'error',
        signal: AbortSignal.timeout(8000),
      });
    } catch {
      throw new ServiceUnavailableException(
        'Could not contact Interswitch; payment remains pending',
      );
    }
    if (!response.ok)
      throw new ServiceUnavailableException(
        'Interswitch verification unavailable; payment remains pending',
      );
    let data: unknown;
    try {
      data = await response.json();
    } catch {
      throw new ServiceUnavailableException(
        'Invalid Interswitch response; payment remains pending',
      );
    }
    if (!data || typeof data !== 'object' || Array.isArray(data))
      throw new ServiceUnavailableException(
        'Invalid Interswitch response; payment remains pending',
      );
    return data as Record<string, unknown>;
  }
  private async verifyTransaction(transaction: PaymentTransaction) {
    if (
      transaction.isTest &&
      !['development', 'test'].includes(process.env.NODE_ENV ?? '')
    )
      throw new ForbiddenException(
        'Test payments cannot grant production entitlements',
      );
    if (transaction.status === 'SUCCESS')
      return {
        status: 'SUCCESS' as const,
        manualReview: !!(
          transaction.providerResponse &&
          typeof transaction.providerResponse === 'object' &&
          !Array.isArray(transaction.providerResponse) &&
          transaction.providerResponse.manualReview === true
        ),
        subscription: await this.subscription(transaction.userId),
      };
    const response = await this.providerStatus(transaction);
    const code = response.ResponseCode;
    const reference = response.MerchantReference;
    const amount = response.Amount;
    const amountValid =
      (typeof amount === 'number' && Number.isSafeInteger(amount)) ||
      (typeof amount === 'string' && /^\d+$/.test(amount));
    const currency = response.CurrencyCode ?? response.currencyCode;
    const matches =
      reference === transaction.reference &&
      amountValid &&
      Number(amount) === transaction.amountKobo &&
      (currency === undefined || String(currency) === '566');
    // Keep in-progress provider replies retryable for 30 minutes. After that
    // mark the attempt failed so clients do not show a permanently pending
    // checkout; later verification can still confirm a late settlement.
    const success = code === '00' && matches;
    const mismatch = code === '00' && !matches;
    const pastPendingWindow =
      Date.now() - transaction.createdAt.getTime() >= 30 * 60 * 1000;
    const terminalFailure = mismatch || (code !== '00' && pastPendingWindow);
    const safeResponse: Prisma.InputJsonObject = {
      code: typeof code === 'string' ? code : 'UNKNOWN',
      referenceMatches: reference === transaction.reference,
      amountMatches: amountValid && Number(amount) === transaction.amountKobo,
      currencyMatches: currency === undefined || String(currency) === '566',
      simulated: transaction.isMock,
    };
    return prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "user" WHERE "id" = ${transaction.userId} FOR UPDATE`;
      await tx.$queryRaw`SELECT "id" FROM "PaymentTransaction" WHERE "id" = ${transaction.id} FOR UPDATE`;
      const current = await tx.paymentTransaction.findUniqueOrThrow({
        where: { id: transaction.id },
      });
      if (current.status === 'SUCCESS') return { status: 'SUCCESS' as const };
      if (!success) {
        if (terminalFailure)
          await tx.paymentTransaction.update({
            where: { id: current.id },
            data: {
              status: 'FAILED',
              verifiedAt: new Date(),
              providerResponse: safeResponse,
            },
          });
        return {
          status: terminalFailure ? ('FAILED' as const) : ('PENDING' as const),
        };
      }
      const now = new Date();
      const existing = await tx.userSubscription.upsert({
        where: { userId: transaction.userId },
        create: { userId: transaction.userId },
        update: {},
      });
      const activeTier = effectiveTier(existing, now);
      if (
        (current.isMock || current.isTest) &&
        !existing.isMock &&
        !existing.isTest &&
        activeTier !== 'FREE'
      )
        throw new ForbiddenException(
          'Simulation cannot modify a real subscription',
        );
      // Do not let a late-verified lower-tier payment downgrade an active Plus account.
      if (activeTier === 'PLUS' && current.planTier === 'PRO') {
        await tx.paymentTransaction.update({
          where: { id: current.id },
          data: {
            status: 'SUCCESS',
            verifiedAt: now,
            providerResponse: { ...safeResponse, manualReview: true },
          },
        });
        return { status: 'SUCCESS' as const, manualReview: true };
      }
      const tier: SubscriptionTier = current.planTier;
      const starts =
        activeTier === tier &&
        existing.currentPeriodEnd &&
        existing.currentPeriodEnd > now
          ? existing.currentPeriodEnd
          : now;
      await tx.userSubscription.update({
        where: { userId: transaction.userId },
        data: {
          tier,
          isMock: current.isMock,
          isTest: current.isTest,
          status: 'ACTIVE',
          currentPeriodStart: now,
          currentPeriodEnd: new Date(starts.getTime() + 30 * DAY),
        },
      });
      await tx.paymentTransaction.update({
        where: { id: current.id },
        data: {
          status: 'SUCCESS',
          verifiedAt: now,
          providerResponse: safeResponse,
        },
      });
      return { status: 'SUCCESS' as const };
    });
  }
  async webhook(
    rawBody: Buffer | undefined,
    signature: string | undefined,
    body: unknown,
  ) {
    const secret = required('INTERSWITCH_WEBHOOK_SECRET');
    if (
      !rawBody ||
      !signature ||
      !safeEqualHex(
        signature,
        createHmac('sha512', secret).update(rawBody).digest('hex'),
      )
    )
      throw new ForbiddenException('Invalid webhook signature');
    if (!body || typeof body !== 'object' || !('data' in body))
      throw new BadRequestException('Invalid webhook payload');
    const data = body.data;
    if (
      !data ||
      typeof data !== 'object' ||
      !('merchantReference' in data) ||
      typeof data.merchantReference !== 'string'
    )
      throw new BadRequestException('Invalid webhook reference');
    const transaction = await prisma.paymentTransaction.findUnique({
      where: { reference: data.merchantReference },
    });
    if (!transaction) return;
    if (transaction.isMock)
      throw new ForbiddenException(
        'Mock payments cannot be verified by webhook',
      );
    await this.verifyTransaction(transaction);
  }
}
