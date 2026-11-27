import type { SubscriptionTier, UserSubscription } from '@prisma/client';
export const limits = {
  FREE: { maxNetworks: 1, verifiedBadge: false, premiumPreviews: false },
  PRO: { maxNetworks: 5, verifiedBadge: false, premiumPreviews: true },
  PLUS: { maxNetworks: 25, verifiedBadge: true, premiumPreviews: true },
} as const;
export function effectiveTier(
  subscription:
    | Pick<
        UserSubscription,
        'tier' | 'status' | 'currentPeriodEnd' | 'isMock' | 'isTest'
      >
    | null
    | undefined,
  now = new Date(),
): SubscriptionTier {
  if (
    !subscription ||
    subscription.status !== 'ACTIVE' ||
    ((subscription.isMock || subscription.isTest) &&
      !['development', 'test'].includes(process.env.NODE_ENV ?? ''))
  )
    return 'FREE';
  if (
    subscription.tier !== 'FREE' &&
    (!subscription.currentPeriodEnd || subscription.currentPeriodEnd <= now)
  )
    return 'FREE';
  return subscription.tier;
}
export function price(tier: 'PRO' | 'PLUS'): number {
  const name =
    tier === 'PRO'
      ? 'INTERSWITCH_PRO_AMOUNT_KOBO'
      : 'INTERSWITCH_PLUS_AMOUNT_KOBO';
  const value = Number(process.env[name] ?? (tier === 'PRO' ? 250000 : 650000));
  if (!Number.isSafeInteger(value) || value < 1 || value > 2147483647)
    throw new Error(`${name} must be a positive integer in kobo`);
  return value;
}
export function plans() {
  return (['FREE', 'PRO', 'PLUS'] as const).map((tier) => ({
    tier,
    amountKobo: tier === 'FREE' ? 0 : price(tier),
    currency: 'NGN',
    periodDays: 30,
    ...limits[tier],
  }));
}

export const badgeSelect = {
  tier: true,
  status: true,
  currentPeriodEnd: true,
  isMock: true,
  isTest: true,
} as const;
export function withBadge<
  T extends {
    subscription: Pick<
      UserSubscription,
      'tier' | 'status' | 'currentPeriodEnd' | 'isMock' | 'isTest'
    > | null;
  },
>(user: T) {
  const { subscription, ...safe } = user;
  return {
    ...safe,
    verifiedBadge: limits[effectiveTier(subscription)].verifiedBadge,
  };
}
