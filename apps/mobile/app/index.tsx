import { Link } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Button,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { apiUrl, authClient } from '../lib/auth';
import Radar from '../components/Radar';

export default function Home() {
  const { data, isPending } = authClient.useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function signIn() {
    setBusy(true);
    setError('');
    try {
      if (!apiUrl)
        throw new Error('Set EXPO_PUBLIC_API_URL before signing in.');
      const result = await authClient.signIn.social({
        provider: 'google',
        callbackURL: '/',
      });
      if (result.error)
        throw new Error(result.error.message ?? 'Sign-in failed');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Sign-in failed');
    } finally {
      setBusy(false);
    }
  }
  async function signOut() {
    setBusy(true);
    setError('');
    try {
      const result = await authClient.signOut();
      if (result.error)
        throw new Error(result.error.message ?? 'Sign-out failed');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Sign-out failed');
    } finally {
      setBusy(false);
    }
  }
  if (!isPending && data?.user)
    return <Radar user={data.user} onSignOut={signOut} />;
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Nearo</Text>
      {isPending ? (
        <ActivityIndicator />
      ) : data?.user ? (
        <>
          <Text style={styles.text}>Hello, {data.user.name}</Text>
          <Text style={styles.text}>{data.user.email}</Text>
          <Link href="/profile" style={styles.link}>
            Profile & Settings
          </Link>
          <Button title="Sign out" onPress={signOut} disabled={busy} />
        </>
      ) : (
        <>
          <Text style={styles.text}>Sign in to manage your profile.</Text>
          <Button
            title={busy ? 'Opening Google?' : 'Continue with Google'}
            onPress={signIn}
            disabled={busy}
          />
        </>
      )}
      {!!error && (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
    backgroundColor: '#f8fafc',
  },
  title: { fontSize: 36, fontWeight: '600', color: '#0f172a' },
  text: { fontSize: 16, color: '#334155', textAlign: 'center' },
  link: { color: '#1d4ed8', fontSize: 18, padding: 8 },
  error: { color: '#b91c1c', textAlign: 'center' },
});
