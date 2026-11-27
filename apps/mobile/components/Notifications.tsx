import { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
const samples = [
  {
    id: '1',
    title: 'Network request approved',
    detail: 'Yaba Auto Mechanics approved your join request.',
    time: '2m ago',
  },
  {
    id: '2',
    title: 'Nearby activity',
    detail: 'Chidi is active nearby.',
    time: '15m ago',
  },
  {
    id: '3',
    title: 'Welcome to Nearo',
    detail: 'Explore public networks around you.',
    time: '1h ago',
  },
];
export type SimulatedNotification = {
  id: string;
  title: string;
  detail: string;
  time: string;
  unread: boolean;
};
export default function Notifications({
  simulatedAlert,
}: {
  simulatedAlert: SimulatedNotification | null;
}) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState(
    samples.map((sample) => ({ ...sample, unread: true })),
  );
  useEffect(() => {
    if (simulatedAlert) setItems((current) => [simulatedAlert, ...current]);
  }, [simulatedAlert]);
  const count = items.filter((item) => item.unread).length;
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Demo notifications, ${count} unread`}
        onPress={() => setOpen(true)}
        style={styles.icon}
      >
        <Text style={styles.iconText}>{'\u{1F514}'}</Text>
        {count > 0 && <Text style={styles.badge}>{count}</Text>}
      </Pressable>
      <Modal
        visible={open}
        animationType="slide"
        transparent
        onRequestClose={() => setOpen(false)}
      >
        <View style={styles.overlay}>
          <View style={styles.sheet}>
            <View style={styles.header}>
              <View>
                <Text style={styles.title}>Notifications</Text>
                <Text style={styles.muted}>
                  Demo samples, shown in this session only
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={() => setOpen(false)}
              >
                <Text style={styles.close}>Close</Text>
              </Pressable>
            </View>
            <ScrollView>
              {items.length ? (
                items.map((item) => (
                  <View key={item.id} style={styles.item}>
                    <View
                      style={[styles.dot, !item.unread && styles.readDot]}
                    />
                    <View style={styles.content}>
                      <Text style={styles.itemTitle}>{item.title}</Text>
                      <Text style={styles.detail}>{item.detail}</Text>
                      <Text style={styles.muted}>{item.time}</Text>
                    </View>
                  </View>
                ))
              ) : (
                <View style={styles.empty}>
                  <Text style={styles.itemTitle}>Nothing here yet</Text>
                  <Text style={styles.muted}>
                    New notifications will appear here.
                  </Text>
                </View>
              )}
            </ScrollView>
            <View style={styles.actions}>
              <Pressable
                onPress={() =>
                  setItems((current) =>
                    current.map((item) => ({ ...item, unread: false })),
                  )
                }
              >
                <Text style={styles.close}>Mark all as read</Text>
              </Pressable>
              <Pressable
                onPress={() =>
                  setItems(
                    items.length
                      ? []
                      : samples.map((item) => ({ ...item, unread: true })),
                  )
                }
              >
                <Text style={styles.close}>
                  {items.length ? 'Clear samples' : 'Restore samples'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}
const styles = StyleSheet.create({
  icon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconText: { fontSize: 20 },
  badge: {
    position: 'absolute',
    right: -2,
    top: -2,
    backgroundColor: '#ef4444',
    color: 'white',
    borderRadius: 10,
    fontSize: 10,
    minWidth: 18,
    textAlign: 'center',
    overflow: 'hidden',
    padding: 2,
  },
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: '#0007' },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 22,
    maxHeight: '75%',
    minHeight: 300,
    gap: 18,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  title: { fontSize: 22, fontWeight: '700', color: '#0f172a' },
  muted: { color: '#64748b', fontSize: 12 },
  close: { color: '#1d4ed8', fontWeight: '600' },
  item: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e2e8f0',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#2563eb',
    marginTop: 6,
  },
  readDot: { backgroundColor: '#cbd5e1' },
  content: { flex: 1, gap: 4 },
  itemTitle: { color: '#0f172a', fontWeight: '600', fontSize: 15 },
  detail: { color: '#475569' },
  empty: { alignItems: 'center', padding: 30, gap: 6 },
  actions: { flexDirection: 'row', justifyContent: 'space-between' },
});
