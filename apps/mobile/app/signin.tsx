import { useState } from 'react';
import {
  ActivityIndicator,
  Button,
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
  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      const r = creating
        ? await authClient.signUp.email({
            email: email.trim(),
            password,
            name: name.trim(),
          })
        : await authClient.signIn.email({ email: email.trim(), password });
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
      <View style={s.root}>
        <CommunityNetworkIllustration width={300} height={140} />
        <Text style={s.eyebrow}>NEARO ? YOUR LOCAL COMMUNITY</Text>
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
          <Button
            title={creating ? 'Create account' : 'Sign in'}
            onPress={() => void submit()}
            disabled={
              !email.trim() || password.length < 8 || (creating && !name.trim())
            }
          />
        )}
        <Button
          title={creating ? 'Already registered? Sign in' : 'Create an account'}
          onPress={() => setCreating(!creating)}
        />
        <Button
          title="Continue browsing as guest"
          onPress={() => router.back()}
        />
      </View>
    </>
  );
}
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
  error: { color: '#b91c1c' },
});
