import { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Redirect, Stack, useRouter } from 'expo-router';
import { api, authClient } from '../lib/auth';
import {
  type Conversation,
  relativeTime,
  useForegroundPolling,
} from '../lib/messaging';
export default function Inbox() {
  const router = useRouter();
  const { data, isPending } = authClient.useSession();
  const [items, setItems] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useForegroundPolling(async () => {
    if (!data?.user) return;
    try {
      setItems(await api<Conversation[]>('/conversations'));
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load inbox');
    } finally {
      setLoading(false);
    }
  });
  if (isPending) return <ActivityIndicator style={{ flex: 1 }} />;
  if (!data?.user) return <Redirect href="/signin" />;
  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: 'Inbox' }} />
      <ScrollView contentContainerStyle={styles.container}>
        {!!error && (
          <Text style={styles.error} accessibilityRole="alert">
            {error}
          </Text>
        )}
        {loading ? (
          <ActivityIndicator />
        ) : items.length ? (
          items.map((item) => (
            <Pressable
              accessibilityRole="button"
              key={item.id}
              style={styles.card}
              onPress={() =>
                router.push({ pathname: '/chat/[id]', params: { id: item.id } })
              }
            >
              {item.otherUser.image ? (
                <Image
                  source={{ uri: item.otherUser.image }}
                  style={styles.avatar}
                />
              ) : (
                <View style={styles.avatar}>
                  <Text style={styles.initial}>
                    {item.otherUser.name.slice(0, 1).toUpperCase()}
                  </Text>
                </View>
              )}
              <View style={styles.body}>
                <View style={styles.row}>
                  <Text style={styles.name}>
                    {item.otherUser.name}
                    {item.otherUser.verifiedBadge ? ' - Plus' : ''}
                  </Text>
                  <Text style={styles.muted}>
                    {relativeTime(
                      item.lastMessage?.createdAt ?? item.updatedAt,
                    )}
                  </Text>
                </View>
                {!!item.otherUser.profession && (
                  <Text style={styles.profession}>
                    {item.otherUser.profession}
                  </Text>
                )}
                <View style={styles.row}>
                  <Text numberOfLines={1} style={styles.preview}>
                    {item.lastMessage?.content ?? 'Start a conversation'}
                  </Text>
                  {item.unreadCount > 0 && (
                    <Text style={styles.badge}>{item.unreadCount}</Text>
                  )}
                </View>
              </View>
            </Pressable>
          ))
        ) : (
          <View style={styles.empty}>
            <Text style={styles.name}>No conversations yet</Text>
            <Text style={styles.muted}>
              Open a person on the map to send a message.
            </Text>
          </View>
        )}
      </ScrollView>
    </>
  );
}
const styles = StyleSheet.create({
  container: { flexGrow: 1, backgroundColor: '#f8fafc', padding: 16, gap: 10 },
  card: {
    flexDirection: 'row',
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 14,
    gap: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#dbeafe',
    alignItems: 'center',
    justifyContent: 'center',
  },
  initial: { color: '#1d4ed8', fontSize: 20, fontWeight: '700' },
  body: { flex: 1, gap: 5 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  name: { fontWeight: '700', color: '#0f172a', fontSize: 16, flexShrink: 1 },
  profession: { color: '#1d4ed8', fontSize: 12 },
  muted: { color: '#64748b', fontSize: 12 },
  preview: { color: '#475569', flex: 1 },
  badge: {
    backgroundColor: '#2563eb',
    color: 'white',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 10,
    overflow: 'hidden',
  },
  empty: { alignItems: 'center', paddingTop: 80, gap: 8 },
  error: { color: '#b91c1c' },
});
