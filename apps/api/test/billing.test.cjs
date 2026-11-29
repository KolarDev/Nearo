const { test, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { createHmac } = require('node:crypto');
const database = require('../dist/database');
const { BillingService } = require('../dist/billing/billing.service');
const { effectiveTier, limits } = require('../dist/billing/plans');
const original = database.prisma,
  originalFetch = global.fetch,
  env = { ...process.env };
afterEach(() => {
  database.prisma = original;
  global.fetch = originalFetch;
  process.env = { ...env };
});
function setup(mock = true) {
  Object.assign(process.env, {
    NODE_ENV: 'test',
    INTERSWITCH_SANDBOX_MOCK: String(mock),
    BETTER_AUTH_URL: 'http://localhost:3001',
    BETTER_AUTH_SECRET: 'abcdefghijklmnopqrstuvwxyz0123456789',
    INTERSWITCH_MERCHANT_CODE: 'merchant',
    INTERSWITCH_PAY_ITEM_ID: 'item',
    INTERSWITCH_WEBHOOK_SECRET: 'webhook-secret',
  });
  const subscriptions = new Map(),
    payments = new Map();
  const tx = {
    $queryRaw: async () => [],
    userSubscription: {
      upsert: async ({ where }) => {
        if (!subscriptions.has(where.userId))
          subscriptions.set(where.userId, {
            userId: where.userId,
            tier: 'FREE',
            status: 'ACTIVE',
            currentPeriodEnd: null,
            isMock: false,
            isTest: false,
          });
        return subscriptions.get(where.userId);
      },
      update: async ({ where, data }) => {
        const s = { ...subscriptions.get(where.userId), ...data };
        subscriptions.set(where.userId, s);
        return s;
      },
    },
    paymentTransaction: {
      create: async ({ data }) => {
        const t = {
          id: data.reference,
          status: 'PENDING',
          createdAt: new Date(),
          providerResponse: null,
          ...data,
        };
        payments.set(t.reference, t);
        return t;
      },
      findFirst: async ({ where }) => {
        const t = payments.get(where.reference);
        return t?.userId === where.userId ? t : null;
      },
      findUnique: async ({ where }) => payments.get(where.reference) ?? null,
      findUniqueOrThrow: async ({ where }) => payments.get(where.id),
      update: async ({ where, data }) => {
        const t = { ...payments.get(where.id), ...data };
        payments.set(where.id, t);
        return t;
      },
    },
  };
  database.prisma = { ...tx, $transaction: async (fn) => fn(tx) };
  return { service: new BillingService(), payments, subscriptions };
}
test('subscription is provisioned Free and Plus badges require active Plus', async () => {
  const { service } = setup();
  const result = await service.subscription('u');
  assert.equal(result.activeTier, 'FREE');
  assert.equal(result.verifiedBadge, false);
  const plus = {
    tier: 'PLUS',
    status: 'ACTIVE',
    currentPeriodEnd: new Date(Date.now() + 100000),
    isMock: false,
    isTest: false,
  };
  assert.equal(limits[effectiveTier(plus)].verifiedBadge, true);
  assert.equal(
    effectiveTier({ ...plus, currentPeriodEnd: new Date(0) }),
    'FREE',
  );
  process.env.NODE_ENV = 'production';
  assert.equal(effectiveTier({ ...plus, isTest: true }), 'FREE');
});
test('checkout creates pending transaction and simulated verification is idempotent', async () => {
  const { service, payments, subscriptions } = setup();
  const c = await service.checkout('u', 'PLUS');
  assert.equal(payments.get(c.reference).status, 'PENDING');
  assert.equal(c.amount, 650000);
  assert.equal(c.sandboxMock, true);
  assert.equal((await service.verify('u', c.reference)).status, 'SUCCESS');
  const end = subscriptions.get('u').currentPeriodEnd.getTime();
  assert.equal((await service.subscription('u')).verifiedBadge, true);
  await service.verify('u', c.reference);
  assert.equal(subscriptions.get('u').currentPeriodEnd.getTime(), end);
  await assert.rejects(() => service.verify('other', c.reference));
  process.env.NODE_ENV = 'production';
  await assert.rejects(() => service.verify('u', c.reference));
});
test('provider must confirm the exact reference and amount', async () => {
  const { service, payments } = setup(false);
  const c = await service.checkout('u', 'PRO');
  let verificationUrl;
  global.fetch = async (url) => {
    verificationUrl = new URL(url);
    return new Response(
      JSON.stringify({
        ResponseCode: '00',
        MerchantReference: c.reference,
        Amount: 1,
      }),
      { status: 200 },
    );
  };
  assert.equal((await service.verify('u', c.reference)).status, 'FAILED');
  assert.equal(verificationUrl.searchParams.get('merchantcode'), 'merchant');
  assert.equal(
    verificationUrl.searchParams.get('transactionreference'),
    c.reference,
  );
  assert.equal(verificationUrl.searchParams.get('amount'), '250000');
  assert.equal((await service.subscription('u')).activeTier, 'FREE');
  global.fetch = async () =>
    new Response(
      JSON.stringify({
        ResponseCode: '00',
        MerchantReference: c.reference,
        Amount: 250000,
      }),
      { status: 200 },
    );
  assert.equal((await service.verify('u', c.reference)).status, 'SUCCESS');
  assert.equal((await service.subscription('u')).activeTier, 'PRO');
  assert.equal(payments.get(c.reference).isTest, true);
});
test('pending provider response does not grant access and invalid webhook signature is rejected', async () => {
  const { service } = setup(false);
  const c = await service.checkout('u', 'PRO');
  global.fetch = async () =>
    new Response(JSON.stringify({ ResponseCode: '09' }), { status: 200 });
  assert.equal((await service.verify('u', c.reference)).status, 'PENDING');
  assert.equal((await service.subscription('u')).activeTier, 'FREE');
  const body = { data: { merchantReference: c.reference } },
    raw = Buffer.from(JSON.stringify(body));
  await assert.rejects(() => service.webhook(raw, 'bad', body));
  global.fetch = async () =>
    new Response(
      JSON.stringify({
        ResponseCode: '00',
        MerchantReference: c.reference,
        Amount: 250000,
      }),
      { status: 200 },
    );
  await service.webhook(
    raw,
    createHmac('sha512', 'webhook-secret').update(raw).digest('hex'),
    body,
  );
  assert.equal((await service.subscription('u')).activeTier, 'PRO');
});

test('old in-progress checks stop showing pending and can still verify a late settlement', async () => {
  const { service, payments, subscriptions } = setup(false);
  const checkout = await service.checkout('u', 'PRO');
  payments.get(checkout.reference).createdAt = new Date(
    Date.now() - 31 * 60 * 1000,
  );
  global.fetch = async () =>
    new Response(JSON.stringify({ ResponseCode: '09' }), { status: 200 });
  assert.equal(
    (await service.verify('u', checkout.reference)).status,
    'FAILED',
  );
  assert.equal(subscriptions.get('u').tier, 'FREE');

  global.fetch = async () =>
    new Response(
      JSON.stringify({
        ResponseCode: '00',
        MerchantReference: checkout.reference,
        Amount: 250000,
      }),
      { status: 200 },
    );
  assert.equal(
    (await service.verify('u', checkout.reference)).status,
    'SUCCESS',
  );
  assert.equal(subscriptions.get('u').tier, 'PRO');
});

test('production rejects mock mode and sandbox endpoints', async () => {
  const { service } = setup();
  process.env.NODE_ENV = 'production';
  await assert.rejects(() => service.checkout('u', 'PRO'), /simulation/);
  process.env.INTERSWITCH_SANDBOX_MOCK = 'false';
  await assert.rejects(() => service.checkout('u', 'PRO'), /Sandbox/);
});

test('network creation caps are enforced for Free, Pro and Plus', async () => {
  const { NetworksService } = require('../dist/networks/networks.service');
  const { ForbiddenException } = require('@nestjs/common');
  setup();
  let count = 0,
    tier = 'FREE';
  const tx = {
    $queryRaw: async () => [],
    userSubscription: {
      findUnique: async () => ({
        tier,
        status: 'ACTIVE',
        currentPeriodEnd: new Date(Date.now() + 100000),
        isMock: false,
        isTest: false,
      }),
    },
    network: {
      count: async () => count,
      create: async () => ({ id: 'network' }),
    },
    networkMembership: { create: async () => ({}) },
    networkLocationPreference: { create: async () => ({}) },
  };
  database.prisma = { $transaction: async (fn) => fn(tx) };
  const service = new NetworksService();
  for (const [plan, maximum] of [
    ['FREE', 1],
    ['PRO', 5],
    ['PLUS', 25],
  ]) {
    tier = plan;
    count = maximum - 1;
    assert.equal(
      (
        await service.create('u', {
          name: 'N',
          description: 'D',
          category: 'C',
        })
      ).id,
      'network',
    );
    count = maximum;
    await assert.rejects(
      () => service.create('u', { name: 'N', description: 'D', category: 'C' }),
      ForbiddenException,
    );
  }
});
