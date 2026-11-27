import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import {
  ActivityIndicator,
  Button,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { apiUrl, authClient } from '../lib/auth';
import { TextInput } from 'react-native';
import Radar from '../components/Radar';

export default function Home() {
  const { data, isPending } = authClient.useSession();
  const params = useLocalSearchParams<{ auth?: string }>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [creating, setCreating] = useState(false);
  async function signIn() {
    setBusy(true);
    setError('');
    try {
      if (!apiUrl)
        throw new Error('Set EXPO_PUBLIC_API_URL before signing in.');
      const result = creating
        ? await authClient.signUp.email({
            email: email.trim(),
            password,
            name: name.trim(),
          })
        : await authClient.signIn.email({ email: email.trim(), password });
      if (result.error)
        throw new Error(
          result.error.message ??
            (creating ? 'Sign-up failed' : 'Sign-in failed'),
        );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Authentication failed');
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
  return (
    <Radar
      user={data?.user ?? { name: 'Guest', image: null }}
      onSignOut={signOut}
    />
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
  input: {
    backgroundColor: 'white',
    borderColor: '#94a3b8',
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    width: '100%',
  },
});
