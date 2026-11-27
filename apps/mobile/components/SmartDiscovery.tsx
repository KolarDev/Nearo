import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

export type PreviewMatch = {
  id: string;
  name: string;
  profession: string;
  distance: string;
  reason: string;
  score: number;
  bio: string;
  latitudeOffset: number;
  longitudeOffset: number;
};
const examples = [
  'Mechanic nearby who can repair a Toyota Camry',
  'UI/UX designer open to collaboration nearby',
  'Electrician available within 1 km',
];
const matches: Record<string, PreviewMatch[]> = {
  mechanic: [
    {
      id: 'ada',
      name: 'Ada Okoro',
      profession: 'Auto mechanic',
      distance: '350m',
      reason: 'Toyota repairs - closest example',
      score: 97,
      bio: 'Example profile: vehicle servicing and diagnostics.',
      latitudeOffset: 0.003,
      longitudeOffset: 0.001,
    },
    {
      id: 'tunde',
      name: 'Tunde Bello',
      profession: 'Auto electrician',
      distance: '680m',
      reason: 'Yaba Auto Mechanics example member',
      score: 91,
      bio: 'Example profile: electrical diagnostics.',
      latitudeOffset: -0.004,
      longitudeOffset: 0.003,
    },
    {
      id: 'bola',
      name: 'Bola Ade',
      profession: 'Vehicle technician',
      distance: '1.1km',
      reason: 'Vehicle maintenance example',
      score: 86,
      bio: 'Example profile: local vehicle repairs.',
      latitudeOffset: 0.005,
      longitudeOffset: -0.004,
    },
  ],
  design: [
    {
      id: 'chidi',
      name: 'Chidi Nwosu',
      profession: 'UI/UX designer',
      distance: '420m',
      reason: 'Design collaboration example',
      score: 96,
      bio: 'Example profile: product and interface design.',
      latitudeOffset: 0.002,
      longitudeOffset: -0.003,
    },
    {
      id: 'zainab',
      name: 'Zainab Musa',
      profession: 'Product designer',
      distance: '900m',
      reason: 'Lagos Tech Builders example member',
      score: 89,
      bio: 'Example profile: digital products.',
      latitudeOffset: -0.005,
      longitudeOffset: 0.003,
    },
  ],
  electric: [
    {
      id: 'femi',
      name: 'Femi Adebayo',
      profession: 'Electrician',
      distance: '500m',
      reason: 'Electrical services example',
      score: 95,
      bio: 'Example profile: household electrical work.',
      latitudeOffset: 0.003,
      longitudeOffset: 0.002,
    },
    {
      id: 'amina',
      name: 'Amina Yusuf',
      profession: 'Electrical technician',
      distance: '850m',
      reason: 'Nearby skills example',
      score: 88,
      bio: 'Example profile: installations and repairs.',
      latitudeOffset: -0.004,
      longitudeOffset: -0.002,
    },
  ],
};
export default function SmartDiscovery({
  visible,
  onClose,
  onView,
}: {
  visible: boolean;
  onClose: () => void;
  onView: (match: PreviewMatch) => void;
}) {
  const [query, setQuery] = useState('');
  const [stage, setStage] = useState<
    'idle' | 'understanding' | 'checking' | 'results'
  >('idle');
  const [results, setResults] = useState<PreviewMatch[]>([]);
  const [expanded, setExpanded] = useState<string | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => {
    if (!visible) {
      timers.current.forEach(clearTimeout);
      timers.current = [];
      setStage((current) =>
        current === 'understanding' || current === 'checking'
          ? 'idle'
          : current,
      );
    }
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, [visible]);
  const submit = () => {
    if (!query.trim() || stage === 'understanding' || stage === 'checking')
      return;
    const text = query.toLowerCase();
    const kind = /electric/.test(text)
      ? 'electric'
      : /design|ui\/ux|developer|react/.test(text)
        ? 'design'
        : 'mechanic';
    setExpanded(null);
    setStage('understanding');
    timers.current = [
      setTimeout(() => setStage('checking'), 320),
      setTimeout(() => {
        setResults(matches[kind]);
        setStage('results');
      }, 780),
    ];
  };
  const loading = stage === 'understanding' || stage === 'checking';
  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text style={styles.eyebrow}>NEARO PRO / AI PREVIEW</Text>
              <Text style={styles.title}>Smart Discovery</Text>
              <Text style={styles.subtitle}>
                Describe what you need. Explore how matching could work.
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close smart discovery"
              onPress={onClose}
              style={styles.close}
            >
              <Text style={styles.closeText}>Close</Text>
            </Pressable>
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.content}
          >
            <Text style={styles.label}>What are you looking for?</Text>
            <TextInput
              accessibilityLabel="Describe who or what you need nearby"
              placeholder="Describe who or what you need nearby..."
              placeholderTextColor="#94a3b8"
              multiline
              value={query}
              onChangeText={setQuery}
              maxLength={300}
              style={styles.input}
            />
            <View style={styles.chips}>
              {examples.map((example) => (
                <Pressable
                  key={example}
                  onPress={() => setQuery(example)}
                  style={styles.chip}
                >
                  <Text style={styles.chipText}>{example}</Text>
                </Pressable>
              ))}
            </View>
            <Pressable
              accessibilityRole="button"
              disabled={!query.trim() || loading}
              onPress={submit}
              style={[
                styles.primary,
                (!query.trim() || loading) && styles.disabled,
              ]}
            >
              <Text style={styles.primaryText}>
                {loading ? 'AI Matching...' : 'Find Matches'}
              </Text>
            </Pressable>
            <Text style={styles.disclaimer}>
              Preview only. These example people, scores and distances are
              simulated; no AI or live search is used.
            </Text>
            {loading && (
              <View style={styles.loading}>
                <ActivityIndicator color="#6d28d9" />
                <View>
                  <Text style={styles.loadingTitle}>AI Matching...</Text>
                  <Text style={styles.subtitle}>
                    {stage === 'understanding'
                      ? 'Understanding request...'
                      : 'Checking nearby networks & availability...'}
                  </Text>
                </View>
              </View>
            )}
            {stage === 'results' && (
              <>
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Example matches</Text>
                  <Text style={styles.eyebrow}>
                    {results.length} PREVIEW RESULTS
                  </Text>
                </View>
                {results.map((match) => (
                  <View key={match.id} style={styles.card}>
                    <View style={styles.cardTop}>
                      <View style={styles.avatar}>
                        <Text style={styles.avatarText}>
                          {match.name.slice(0, 1)}
                        </Text>
                      </View>
                      <View style={styles.person}>
                        <Text style={styles.name}>{match.name}</Text>
                        <Text style={styles.subtitle}>
                          {match.profession} / {match.distance} example
                        </Text>
                      </View>
                      <Text style={styles.score}>{match.score}%</Text>
                    </View>
                    <Text style={styles.reason}>{match.reason}</Text>
                    {expanded === match.id && (
                      <Text style={styles.bio}>
                        {match.bio} This is not a live account.
                      </Text>
                    )}
                    <View style={styles.actions}>
                      <Pressable
                        accessibilityRole="button"
                        onPress={() =>
                          setExpanded(expanded === match.id ? null : match.id)
                        }
                        style={styles.secondary}
                      >
                        <Text style={styles.secondaryText}>
                          {expanded === match.id
                            ? 'Hide profile'
                            : 'Preview profile'}
                        </Text>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => {
                          onView(match);
                          onClose();
                        }}
                        style={styles.secondary}
                      >
                        <Text style={styles.secondaryText}>
                          View example on map
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                ))}
              </>
            )}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: '#0f172a99',
  },
  sheet: {
    backgroundColor: '#f8fafc',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: '92%',
    minHeight: '68%',
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  handle: {
    alignSelf: 'center',
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#cbd5e1',
    marginVertical: 12,
  },
  header: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
    paddingBottom: 16,
  },
  headerText: { flex: 1, gap: 4 },
  eyebrow: {
    color: '#6d28d9',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  title: { color: '#0f172a', fontSize: 25, fontWeight: '800' },
  subtitle: { color: '#64748b', fontSize: 13, lineHeight: 19 },
  close: { padding: 7 },
  closeText: { color: '#475569', fontWeight: '600' },
  content: { gap: 12, paddingBottom: 24 },
  label: { fontWeight: '700', color: '#1e293b' },
  input: {
    backgroundColor: 'white',
    borderColor: '#d8d0f4',
    borderWidth: 1,
    borderRadius: 16,
    minHeight: 76,
    padding: 14,
    fontSize: 15,
    color: '#0f172a',
    textAlignVertical: 'top',
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  chip: {
    backgroundColor: '#ede9fe',
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  chipText: { color: '#5b21b6', fontSize: 11 },
  primary: {
    borderRadius: 15,
    backgroundColor: '#6d28d9',
    padding: 15,
    alignItems: 'center',
  },
  disabled: { opacity: 0.5 },
  primaryText: { color: 'white', fontWeight: '700' },
  disclaimer: { color: '#64748b', fontSize: 11, lineHeight: 16 },
  loading: {
    padding: 16,
    backgroundColor: '#f1edff',
    borderRadius: 16,
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  loadingTitle: { color: '#4c1d95', fontWeight: '700' },
  section: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: '#0f172a' },
  card: {
    backgroundColor: 'white',
    borderRadius: 18,
    padding: 14,
    gap: 10,
    borderWidth: 1,
    borderColor: '#ede9fe',
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#e0e7ff',
  },
  avatarText: { color: '#4338ca', fontWeight: '800', fontSize: 18 },
  person: { flex: 1 },
  name: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
  score: {
    color: '#6d28d9',
    fontWeight: '800',
    backgroundColor: '#f3e8ff',
    borderRadius: 12,
    overflow: 'hidden',
    padding: 6,
  },
  reason: {
    color: '#5b21b6',
    backgroundColor: '#f5f3ff',
    borderRadius: 10,
    padding: 8,
    overflow: 'hidden',
    fontSize: 12,
  },
  bio: { color: '#475569', fontSize: 13, lineHeight: 19 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  secondary: {
    borderWidth: 1,
    borderColor: '#ddd6fe',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  secondaryText: { color: '#5b21b6', fontWeight: '600', fontSize: 12 },
});
