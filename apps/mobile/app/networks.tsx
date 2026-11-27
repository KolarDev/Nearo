import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Button,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Redirect, Stack, useFocusEffect, useRouter } from 'expo-router';
import * as Location from 'expo-location';
import { api, authClient } from '../lib/auth';

type Network = {
  id: string;
  name: string;
  description: string;
  category: string;
  approvedMemberCount: number;
  membershipStatus: string;
};
export default function NetworksScreen() {
  const router = useRouter();
  const { data, isPending } = authClient.useSession();
  const [items, setItems] = useState<Network[]>([]);
  const [query, setQuery] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [useLocation, setUseLocation] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const load = useCallback(async (search: string) => {
    setLoading(true);
    try {
      setItems(
        await api<Network[]>(`/networks?q=${encodeURIComponent(search)}`),
      );
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load networks');
    } finally {
      setLoading(false);
    }
  }, []);
  useFocusEffect(
    useCallback(() => {
      void load('');
    }, [data?.user?.id, load]),
  );
  if (isPending) return <ActivityIndicator />;
  const requireSignIn = () => {
    if (!data?.user) {
      router.push('/signin');
      return false;
    }
    return true;
  };
  const view = (id: string) =>
    router.replace({ pathname: '/', params: { networkId: id } });
  const create = async () => {
    if (!requireSignIn()) return;
    setLoading(true);
    setError('');
    try {
      let position = {};
      if (useLocation) {
        const permission = await Location.requestForegroundPermissionsAsync();
        if (!permission.granted)
          throw new Error(
            'Location permission is required to use your current location.',
          );
        const current = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        position = {
          latitude: current.coords.latitude,
          longitude: current.coords.longitude,
        };
      }
      const network = await api<{ id: string }>('/networks', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          category: category.trim(),
          description: description.trim(),
          ...position,
        }),
      });
      view(network.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to create network');
    } finally {
      setLoading(false);
    }
  };
  const join = async (id: string) => {
    if (!requireSignIn()) return;
    setLoading(true);
    try {
      await api(`/networks/${encodeURIComponent(id)}/join`, { method: 'POST' });
      await load(query);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to request membership');
    } finally {
      setLoading(false);
    }
  };
  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: 'Public Networks' }} />
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Discover networks</Text>
        <TextInput
          accessibilityLabel="Search networks"
          placeholder="Search by name or category"
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={() => void load(query)}
          style={styles.input}
        />
        <Button
          title="Search"
          onPress={() => void load(query)}
          disabled={loading}
        />
        {loading && <ActivityIndicator />}
        {!!error && (
          <Text style={styles.error} accessibilityRole="alert">
            {error}
          </Text>
        )}
        {items.map((item) => (
          <View key={item.id} style={styles.card}>
            <Text style={styles.title}>{item.name}</Text>
            <Text>
              {item.category} - {item.approvedMemberCount} members
            </Text>
            <Text>{item.description}</Text>
            <Text>Status: {item.membershipStatus}</Text>
            <Button title="View on Map" onPress={() => view(item.id)} />
            {data?.user &&
              ['NONE', 'REJECTED'].includes(item.membershipStatus) && (
                <Button
                  title="Request to Join"
                  disabled={loading}
                  onPress={() => void join(item.id)}
                />
              )}
          </View>
        ))}
        {data?.user ? (
          <Text style={styles.title}>Create public network</Text>
        ) : (
          <Button
            title="Sign in to create or join a network"
            onPress={() => router.push('/signin')}
          />
        )}
        {data?.user && (
          <>
            <TextInput
              accessibilityLabel="Network name"
              placeholder="Name"
              value={name}
              onChangeText={setName}
              style={styles.input}
            />
            <TextInput
              accessibilityLabel="Network category"
              placeholder="Category"
              value={category}
              onChangeText={setCategory}
              style={styles.input}
            />
            <TextInput
              accessibilityLabel="Network description"
              placeholder="Description"
              multiline
              value={description}
              onChangeText={setDescription}
              style={styles.input}
            />
            <View style={styles.row}>
              <Text>Use my current location as center</Text>
              <Switch value={useLocation} onValueChange={setUseLocation} />
            </View>
            <Button
              title="Create Network"
              disabled={loading || !name.trim() || !category.trim()}
              onPress={() => void create()}
            />
          </>
        )}
      </ScrollView>
    </>
  );
}
const styles = StyleSheet.create({
  container: { padding: 20, gap: 12, backgroundColor: '#f8fafc' },
  title: { fontSize: 18, fontWeight: '700', color: '#0f172a' },
  input: {
    backgroundColor: 'white',
    borderColor: '#94a3b8',
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
  },
  card: { backgroundColor: 'white', borderRadius: 16, padding: 14, gap: 8 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  error: { color: '#b91c1c' },
});
