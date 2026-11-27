import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Redirect, Stack, useFocusEffect } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import * as SecureStore from 'expo-secure-store';
import { api, authClient } from '../lib/auth';
import { colors } from '../theme/tokens';
type Tier = 'FREE' | 'PRO' | 'PLUS';
type Plan = {
  tier: Tier;
  amountKobo: number;
  maxNetworks: number;
  verifiedBadge: boolean;
};
type Subscription = {
  activeTier: Tier;
  currentPeriodEnd: string | null;
  subscription: { isMock: boolean };
  limits: { maxNetworks: number };
};
type Checkout = {
  reference: string;
  sandboxMock: boolean;
  checkoutPageUrl: string | null;
};
type Verify = {
  status: 'SUCCESS' | 'PENDING' | 'FAILED';
  manualReview?: boolean;
};
export default function Plans() {
  const { data, isPending } = authClient.useSession();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [reference, setReference] = useState<string | null>(null);
  const [sandbox, setSandbox] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const storageKey = `nearo-payment-${data?.user?.id ?? 'none'}`;
  const load = useCallback(async () => {
    try {
      const [list, current, pending] = await Promise.all([
        api<Plan[]>('/billing/plans'),
        api<Subscription>('/billing/subscription'),
        SecureStore.getItemAsync(storageKey),
      ]);
      setPlans(list);
      setSubscription(current);
      let saved: { reference?: string; sandboxMock?: boolean } | null = null;
      try {
        saved = pending ? JSON.parse(pending) : null;
      } catch {
        saved = null;
      }
      setReference(saved?.reference ?? null);
      setSandbox(saved?.sandboxMock === true);
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load plans');
    }
  }, [storageKey]);
  useFocusEffect(
    useCallback(() => {
      if (data?.user) void load();
    }, [data?.user?.id, load]),
  );
  if (isPending) return <ActivityIndicator style={{ flex: 1 }} />;
  if (!data?.user) return <Redirect href="/signin" />;
  const verify = async (paymentRef: string) => {
    const result = await api<Verify>('/billing/verify', {
      method: 'POST',
      body: JSON.stringify({ reference: paymentRef }),
    });
    if (result.status === 'SUCCESS' || result.status === 'FAILED') {
      await SecureStore.deleteItemAsync(storageKey);
      setReference(null);
      setSandbox(false);
    }
    if (result.manualReview)
      setNotice(
        'Payment confirmed, but a prior Plus plan remains active. Contact support for reconciliation.',
      );
    else if (result.status === 'SUCCESS')
      setNotice('Payment confirmed. Your subscription is updated.');
    else if (result.status === 'PENDING')
      setNotice('Payment is still pending. You can verify again.');
    else setNotice('Payment could not be confirmed.');
    await load();
  };
  const start = async (tier: 'PRO' | 'PLUS') => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const checkout = await api<Checkout>('/billing/checkout', {
        method: 'POST',
        body: JSON.stringify({ planTier: tier }),
      });
      setReference(checkout.reference);
      setSandbox(checkout.sandboxMock);
      await SecureStore.setItemAsync(
        storageKey,
        JSON.stringify({
          reference: checkout.reference,
          sandboxMock: checkout.sandboxMock,
        }),
      );
      if (checkout.sandboxMock) {
        setNotice(
          'Sandbox simulation created. Confirm the simulated payment to continue; no money will be charged.',
        );
      } else {
        if (!checkout.checkoutPageUrl)
          throw new Error('Checkout is unavailable');
        await WebBrowser.openBrowserAsync(checkout.checkoutPageUrl);
        await verify(checkout.reference);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Checkout failed');
    } finally {
      setBusy(false);
    }
  };
  const confirmMock = () => {
    if (!reference) return;
    Alert.alert(
      'Simulate payment?',
      'This development-only simulation does not charge money.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Simulate success',
          onPress: () => {
            setBusy(true);
            void verify(reference)
              .catch((e: unknown) =>
                setError(
                  e instanceof Error ? e.message : 'Verification failed',
                ),
              )
              .finally(() => setBusy(false));
          },
        },
      ],
    );
  };
  const retry = () => {
    if (!reference) return;
    setBusy(true);
    setError('');
    void verify(reference)
      .catch((e: unknown) =>
        setError(e instanceof Error ? e.message : 'Verification failed'),
      )
      .finally(() => setBusy(false));
  };
  return (
    <>
      <Stack.Screen
        options={{ headerShown: true, title: 'Subscription & Plans' }}
      />
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.heading}>Choose your Nearo plan</Text>
        <Text style={styles.description}>
          Your current plan: {subscription?.activeTier ?? 'Loading...'}
          {subscription?.subscription.isMock ? ' (sandbox simulation)' : ''}
        </Text>
        {subscription?.currentPeriodEnd && (
          <Text style={styles.description}>
            Period ends{' '}
            {new Date(subscription.currentPeriodEnd).toLocaleDateString()}
          </Text>
        )}
        {!!error && (
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
        )}
        {!!notice && (
          <Text accessibilityRole="alert" style={styles.notice}>
            {notice}
          </Text>
        )}
        {!plans.length && !error && <ActivityIndicator />}
        {plans.map((plan) => (
          <View
            key={plan.tier}
            style={[
              styles.card,
              plan.tier === 'PRO' && styles.pro,
              plan.tier === 'PLUS' && styles.plus,
            ]}
          >
            <Text style={styles.title}>
              Nearo{' '}
              {plan.tier === 'FREE'
                ? 'Free'
                : plan.tier === 'PRO'
                  ? 'Pro'
                  : 'Plus'}
            </Text>
            <Text style={styles.price}>
              {plan.amountKobo === 0
                ? 'Free'
                : `?${(plan.amountKobo / 100).toLocaleString()} / 30 days`}
            </Text>
            <Text>
              Up to {plan.maxNetworks} public{' '}
              {plan.maxNetworks === 1 ? 'network' : 'networks'}
            </Text>
            <Text>
              {plan.tier === 'FREE'
                ? 'Core maps, networks and messaging'
                : 'Access the AI and proximity UI previews'}
            </Text>
            {plan.verifiedBadge && (
              <Text style={styles.badge}>
                Plus subscriber badge - not identity or professional
                verification
              </Text>
            )}
            {plan.tier !== 'FREE' && (
              <Pressable
                accessibilityRole="button"
                disabled={busy || !!reference}
                onPress={() => void start(plan.tier as 'PRO' | 'PLUS')}
                style={[
                  styles.button,
                  (busy || !!reference) && { opacity: 0.5 },
                ]}
              >
                <Text style={styles.buttonText}>
                  {subscription?.activeTier === plan.tier
                    ? 'Renew'
                    : `Choose ${plan.tier}`}
                </Text>
              </Pressable>
            )}
          </View>
        ))}
        {!!reference && (
          <View style={styles.card}>
            <Text style={styles.title}>Pending payment</Text>
            <Text style={styles.description}>Reference: {reference}</Text>
            <Pressable disabled={busy} onPress={retry} style={styles.button}>
              <Text style={styles.buttonText}>Verify payment</Text>
            </Pressable>
            {sandbox && (
              <Pressable disabled={busy} onPress={confirmMock}>
                <Text style={styles.link}>
                  Simulate payment (development only)
                </Text>
              </Pressable>
            )}
          </View>
        )}
        <Text style={styles.description}>
          AI discovery and radar remain simulated previews; no real AI or alerts
          are delivered. Payments are confirmed by the server.
        </Text>
      </ScrollView>
    </>
  );
}
const styles = StyleSheet.create({
  container: { padding: 20, gap: 14, backgroundColor: colors.alabaster },
  heading: { fontSize: 24, fontWeight: '800', color: colors.ink },
  description: { color: '#475569', fontSize: 13 },
  card: {
    borderRadius: 16,
    padding: 16,
    gap: 9,
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: colors.stone,
  },
  pro: { borderColor: colors.emerald, backgroundColor: '#F0FDF4' },
  plus: { borderColor: colors.gold, backgroundColor: '#FFFBEB' },
  title: { fontSize: 19, fontWeight: '700', color: colors.ink },
  price: { fontSize: 17, fontWeight: '700', color: '#1d4ed8' },
  badge: { color: colors.gold, fontWeight: '600' },
  button: {
    backgroundColor: colors.emerald,
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  buttonText: { color: 'white', fontWeight: '700' },
  link: { color: colors.gold, fontWeight: '600', paddingVertical: 8 },
  error: { color: '#b91c1c' },
  notice: { color: '#166534' },
});
