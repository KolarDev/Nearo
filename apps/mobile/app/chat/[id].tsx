import { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Redirect, Stack, useLocalSearchParams } from 'expo-router';
import { api, authClient } from '../../lib/auth';
import {
  type Conversation,
  type Message,
  useForegroundPolling,
} from '../../lib/messaging';
export default function Chat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, isPending } = authClient.useSession();
  const [messages, setMessages] = useState<Message[]>([]);
  const [title, setTitle] = useState('Conversation');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sendError, setSendError] = useState('');
  const load = async () => {
    if (!id || !data?.user) return;
    try {
      const [list, inbox] = await Promise.all([
        api<Message[]>(`/conversations/${encodeURIComponent(id)}/messages`),
        api<Conversation[]>('/conversations'),
      ]);
      setMessages(list);
      setTitle(
        inbox.find((item) => item.id === id)?.otherUser.name ?? 'Conversation',
      );
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load conversation');
    } finally {
      setLoading(false);
    }
  };
  useForegroundPolling(load);
  if (isPending) return <ActivityIndicator style={{ flex: 1 }} />;
  if (!data?.user) return <Redirect href="/signin" />;
  const send = async () => {
    if (!id || !text.trim() || busy) return;
    setBusy(true);
    setSendError('');
    try {
      await api(`/conversations/${encodeURIComponent(id)}/messages`, {
        method: 'POST',
        body: JSON.stringify({ content: text.trim() }),
      });
      setText('');
      await load();
    } catch (e) {
      setSendError(
        e instanceof Error ? e.message : 'Message could not be sent',
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <Stack.Screen options={{ headerShown: true, title }} />
      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        {loading ? (
          <ActivityIndicator />
        ) : (
          <FlatList
            data={messages}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.messages}
            renderItem={({ item }) => {
              const mine = item.senderId === data.user.id;
              return (
                <View
                  style={[styles.bubble, mine ? styles.mine : styles.theirs]}
                >
                  <Text style={mine ? styles.mineText : styles.body}>
                    {item.content}
                  </Text>
                  <Text style={mine ? styles.mineTime : styles.time}>
                    {new Date(item.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </Text>
                </View>
              );
            }}
            ListEmptyComponent={
              <Text style={styles.time}>No messages yet. Say hello!</Text>
            }
          />
        )}
        {!!(sendError || error) && (
          <Text style={styles.error} accessibilityRole="alert">
            {sendError || error}
          </Text>
        )}
        <View style={styles.composer}>
          <TextInput
            accessibilityLabel="Message"
            style={styles.input}
            value={text}
            onChangeText={setText}
            placeholder="Write a message"
            multiline
            maxLength={2000}
          />
          <Pressable
            accessibilityRole="button"
            disabled={busy || !text.trim()}
            onPress={() => void send()}
            style={[styles.send, (busy || !text.trim()) && { opacity: 0.5 }]}
          >
            <Text style={styles.sendText}>{busy ? 'Sending' : 'Send'}</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </>
  );
}
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f8fafc' },
  messages: { padding: 16, gap: 10, flexGrow: 1, justifyContent: 'flex-end' },
  bubble: { padding: 12, borderRadius: 16, maxWidth: '82%', gap: 4 },
  mine: { alignSelf: 'flex-end', backgroundColor: '#2563eb' },
  theirs: { alignSelf: 'flex-start', backgroundColor: 'white' },
  body: { color: '#0f172a', fontSize: 16 },
  mineText: { color: 'white', fontSize: 16 },
  time: { color: '#64748b', fontSize: 11 },
  mineTime: { color: '#dbeafe', fontSize: 11, textAlign: 'right' },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: 12,
    gap: 8,
    backgroundColor: 'white',
  },
  input: {
    flex: 1,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 14,
    paddingVertical: 10,
    maxHeight: 120,
  },
  send: { backgroundColor: '#2563eb', borderRadius: 20, padding: 12 },
  sendText: { color: 'white', fontWeight: '700' },
  error: { color: '#b91c1c', paddingHorizontal: 14 },
});
