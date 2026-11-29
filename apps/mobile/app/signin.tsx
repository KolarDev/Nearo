import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { authClient } from '../lib/auth';
import CommunityNetworkIllustration from '../components/illustrations/CommunityNetworkIllustration';
import { colors } from '../theme/tokens';
export default function SignIn() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (demo?: { email: string; password: string }) => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const credentials = demo ?? { email, password };
      const r =
        !demo && creating
          ? await authClient.signUp.email({
              email: credentials.email.trim(),
              password: credentials.password,
              name: name.trim(),
            })
          : await authClient.signIn.email({
              email: credentials.email.trim(),
              password: credentials.password,
            });
      if (r.error) throw new Error(r.error.message || 'Sign-in failed');
      router.replace('/');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Sign-in failed');
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <Stack.Screen
        options={{ title: creating ? 'Create account' : 'Sign in' }}
      />
      <ScrollView
        contentContainerStyle={s.root}
        keyboardShouldPersistTaps="handled"
      >
        <CommunityNetworkIllustration width={300} height={140} />
        <Text style={s.eyebrow}>NEARO · YOUR LOCAL COMMUNITY</Text>
        <Text style={s.title}>Good people are closer than you think.</Text>
        {creating && (
          <TextInput
            placeholder="Name"
            value={name}
            onChangeText={setName}
            style={s.input}
          />
        )}
        <TextInput
          placeholder="Email"
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
          style={s.input}
        />
        <TextInput
          placeholder="Password"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
          style={s.input}
        />
        {!!error && (
          <Text accessibilityRole="alert" style={s.error}>
            {error}
          </Text>
        )}
        {busy ? (
          <ActivityIndicator />
        ) : (
          <Pressable
            accessibilityRole="button"
            style={s.primaryButton}
            onPress={() => void submit()}
            disabled={
              !email.trim() || password.length < 8 || (creating && !name.trim())
            }
          >
            <Text style={s.primaryText}>
              {creating ? 'Create account' : 'Sign in'}
            </Text>
          </Pressable>
        )}
        <Pressable onPress={() => setCreating(!creating)}>
          <Text style={s.link}>
            {creating ? 'Already registered? Sign in' : 'Create an account'}
          </Text>
        </Pressable>
        {!creating && __DEV__ && (
          <View style={s.demoSection}>
            <Text style={s.demoHeading}>
              Quick Demo Accounts - One-Tap Sign In
            </Text>
            <Text style={s.demoHelp}>
              Choose a local Ogbomoso persona. Shared password: {DEMO_PASSWORD}
            </Text>
            {DEMO_ACCOUNTS.map((account) => (
              <Pressable
                key={account.email}
                accessibilityRole="button"
                accessibilityLabel={`Sign in as ${account.role}, ${account.tier}`}
                disabled={busy}
                onPress={() =>
                  void submit({ email: account.email, password: DEMO_PASSWORD })
                }
                style={({ pressed }) => [
                  s.demoCard,
                  pressed && { opacity: 0.7 },
                  busy && { opacity: 0.5 },
                ]}
              >
                <View style={s.demoRow}>
                  <Text style={s.demoRole}>{account.role}</Text>
                  <Text
                    style={[s.tier, account.tier === 'PLUS Verified' && s.plus]}
                  >
                    {account.tier}
                  </Text>
                </View>
                <Text style={s.demoEmail}>{account.email}</Text>
                <Text style={s.demoPassword}>Password: {DEMO_PASSWORD}</Text>
              </Pressable>
            ))}
            {busy && <ActivityIndicator color={colors.emerald} />}
          </View>
        )}
        <Pressable onPress={() => router.back()}>
          <Text style={s.link}>Continue browsing as guest</Text>
        </Pressable>
      </ScrollView>
    </>
  );
}
const DEMO_PASSWORD = 'NearoDemo2026!';
const DEMO_ACCOUNTS = [
  { role: 'LAUTECH Student', tier: 'FREE', email: 'free@nearo.demo' },
  { role: 'Solar Engineer', tier: 'PRO', email: 'pro@nearo.demo' },
  {
    role: 'Verified Business Owner',
    tier: 'PLUS Verified',
    email: 'plus@nearo.demo',
  },
  { role: 'Network Admin - Driver', tier: 'PRO', email: 'admin@nearo.demo' },
];
const s = StyleSheet.create({
  root: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
    gap: 14,
    backgroundColor: colors.alabaster,
  },
  eyebrow: {
    color: colors.emerald,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  title: {
    fontSize: 27,
    fontWeight: '700',
    color: colors.ink,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  input: {
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: colors.stone,
    borderRadius: 12,
    padding: 13,
  },
  primaryButton: {
    backgroundColor: colors.emerald,
    borderRadius: 12,
    padding: 15,
    alignItems: 'center',
  },
  primaryText: { color: 'white', fontWeight: '800' },
  link: {
    color: colors.emerald,
    textAlign: 'center',
    padding: 8,
    fontWeight: '700',
  },
  demoSection: { gap: 9, marginTop: 8 },
  demoHeading: { color: colors.ink, fontSize: 16, fontWeight: '800' },
  demoHelp: { color: '#475569', fontSize: 12 },
  demoCard: {
    backgroundColor: 'white',
    borderColor: colors.stone,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  demoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  demoRole: { color: colors.ink, fontWeight: '700' },
  tier: {
    color: colors.emerald,
    backgroundColor: '#ECFDF5',
    overflow: 'hidden',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 9,
    fontSize: 11,
    fontWeight: '800',
  },
  plus: { color: '#92400E', backgroundColor: '#FEF3C7' },
  demoEmail: { color: colors.ink, fontSize: 12 },
  demoPassword: { color: '#64748B', fontSize: 11 },
  error: { color: '#b91c1c' },
});
