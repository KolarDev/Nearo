import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
type Category = 'People & Skills' | 'Places & Stores' | 'Local Requests';
type Radius = '250m' | '500m' | '1km' | '2km';
type Rule = {
  id: string;
  prompt: string;
  category: Category;
  radius: Radius;
  active: boolean;
};
const categories: Category[] = [
  'People & Skills',
  'Places & Stores',
  'Local Requests',
];
const radii: Radius[] = ['250m', '500m', '1km', '2km'];
const initial: Rule[] = [
  {
    id: 'groceries',
    prompt: 'Grocery store or supermarket nearby',
    category: 'Places & Stores',
    radius: '500m',
    active: true,
  },
  {
    id: 'mechanic',
    prompt: 'Toyota mechanic nearby',
    category: 'People & Skills',
    radius: '1km',
    active: true,
  },
];
export default function ProximityRadar({
  visible,
  onClose,
  onSimulate,
}: {
  visible: boolean;
  onClose: () => void;
  onSimulate: (prompt: string, radius: string) => void;
}) {
  const [rules, setRules] = useState(initial);
  const [prompt, setPrompt] = useState('');
  const [category, setCategory] = useState<Category>('People & Skills');
  const [radius, setRadius] = useState<Radius>('500m');
  const [feedback, setFeedback] = useState('');
  const save = () => {
    const value = prompt.trim();
    if (!value) {
      setFeedback('Describe what you would like to watch for.');
      return;
    }
    setRules((current) => [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        prompt: value,
        category,
        radius,
        active: true,
      },
      ...current,
    ]);
    setPrompt('');
    setFeedback('Rule saved for this session.');
  };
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
              <Text style={styles.eyebrow}>NEARO PRO / PRO PREVIEW</Text>
              <Text style={styles.title}>Proximity Radar</Text>
              <Text style={styles.subtitle}>
                Get instant alerts when you pass by matching people, skills, or
                places.
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close proximity radar"
              onPress={onClose}
            >
              <Text style={styles.close}>Close</Text>
            </Pressable>
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.content}
          >
            <View style={styles.notice}>
              <Text style={styles.noticeText}>
                Demo only. Rules and alerts are simulated, kept for this
                session, and do not monitor your location.
              </Text>
            </View>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Your radar rules</Text>
              <Text style={styles.count}>
                {rules.filter((rule) => rule.active).length} ACTIVE
              </Text>
            </View>
            {rules.length ? (
              rules.map((rule) => (
                <View key={rule.id} style={styles.card}>
                  <View style={styles.ruleTop}>
                    <View style={styles.ruleText}>
                      <Text style={styles.ruleTitle}>{rule.prompt}</Text>
                      <Text style={styles.ruleMeta}>
                        {rule.category} / {rule.radius}
                      </Text>
                    </View>
                    <Switch
                      accessibilityLabel={`Enable ${rule.prompt}`}
                      value={rule.active}
                      onValueChange={(active) =>
                        setRules((current) =>
                          current.map((item) =>
                            item.id === rule.id ? { ...item, active } : item,
                          ),
                        )
                      }
                    />
                  </View>
                  <View style={styles.actions}>
                    <Pressable
                      accessibilityRole="button"
                      disabled={!rule.active}
                      onPress={() => {
                        onSimulate(rule.prompt, rule.radius);
                        onClose();
                      }}
                      style={[styles.test, !rule.active && styles.disabled]}
                    >
                      <Text style={styles.testText}>
                        Simulate nearby trigger
                      </Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Delete ${rule.prompt}`}
                      onPress={() =>
                        setRules((current) =>
                          current.filter((item) => item.id !== rule.id),
                        )
                      }
                      style={styles.delete}
                    >
                      <Text style={styles.deleteText}>Delete</Text>
                    </Pressable>
                  </View>
                </View>
              ))
            ) : (
              <Text style={styles.subtitle}>
                No rules yet. Add one below to preview an alert.
              </Text>
            )}
            <Text style={styles.sectionTitle}>Create a radar alert</Text>
            <Text style={styles.label}>What should we look for?</Text>
            <TextInput
              accessibilityLabel="Radar trigger description"
              placeholder="Notify me when I pass by a pharmacy..."
              placeholderTextColor="#94a3b8"
              multiline
              maxLength={200}
              value={prompt}
              onChangeText={(value) => {
                setPrompt(value);
                setFeedback('');
              }}
              style={styles.input}
            />
            <Text style={styles.label}>Category</Text>
            <View style={styles.options}>
              {categories.map((item) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: category === item }}
                  key={item}
                  onPress={() => setCategory(item)}
                  style={[
                    styles.option,
                    category === item && styles.optionSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.optionText,
                      category === item && styles.optionTextSelected,
                    ]}
                  >
                    {item}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.label}>Radius</Text>
            <View style={styles.options}>
              {radii.map((item) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: radius === item }}
                  key={item}
                  onPress={() => setRadius(item)}
                  style={[
                    styles.option,
                    radius === item && styles.optionSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.optionText,
                      radius === item && styles.optionTextSelected,
                    ]}
                  >
                    {item}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={save}
              style={styles.primary}
            >
              <Text style={styles.primaryText}>Save Radar Rule</Text>
            </Pressable>
            {!!feedback && (
              <Text accessibilityRole="alert" style={styles.feedback}>
                {feedback}
              </Text>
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
    paddingHorizontal: 20,
    paddingBottom: 24,
    maxHeight: '92%',
    minHeight: '68%',
  },
  handle: {
    alignSelf: 'center',
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#cbd5e1',
    marginVertical: 12,
  },
  header: { flexDirection: 'row', gap: 12, paddingBottom: 16 },
  headerText: { flex: 1, gap: 5 },
  eyebrow: {
    color: '#6d28d9',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  title: { fontSize: 25, fontWeight: '800', color: '#0f172a' },
  subtitle: { color: '#64748b', fontSize: 13, lineHeight: 19 },
  close: { color: '#475569', fontWeight: '600', padding: 7 },
  content: { gap: 11, paddingBottom: 24 },
  notice: { borderRadius: 13, backgroundColor: '#f3e8ff', padding: 12 },
  noticeText: { color: '#6b21a8', fontSize: 12, lineHeight: 18 },
  section: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  sectionTitle: {
    color: '#0f172a',
    fontSize: 17,
    fontWeight: '700',
    marginTop: 5,
  },
  count: { color: '#6d28d9', fontSize: 10, fontWeight: '800' },
  card: {
    backgroundColor: 'white',
    borderColor: '#e2e8f0',
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    gap: 10,
  },
  ruleTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  ruleText: { flex: 1, gap: 5 },
  ruleTitle: { color: '#0f172a', fontWeight: '700', fontSize: 14 },
  ruleMeta: { color: '#64748b', fontSize: 12 },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  test: { backgroundColor: '#f5f3ff', borderRadius: 10, padding: 9 },
  testText: { color: '#6d28d9', fontWeight: '700', fontSize: 12 },
  disabled: { opacity: 0.4 },
  delete: { padding: 8 },
  deleteText: { color: '#b91c1c', fontSize: 12, fontWeight: '600' },
  label: { color: '#334155', fontWeight: '600', fontSize: 13 },
  input: {
    backgroundColor: 'white',
    borderColor: '#cbd5e1',
    borderWidth: 1,
    borderRadius: 14,
    minHeight: 70,
    padding: 12,
    fontSize: 14,
    textAlignVertical: 'top',
    color: '#0f172a',
  },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  option: {
    borderRadius: 16,
    backgroundColor: '#e2e8f0',
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  optionSelected: { backgroundColor: '#6d28d9' },
  optionText: { color: '#475569', fontSize: 12, fontWeight: '600' },
  optionTextSelected: { color: 'white' },
  primary: {
    borderRadius: 15,
    backgroundColor: '#6d28d9',
    padding: 15,
    alignItems: 'center',
    marginTop: 5,
  },
  primaryText: { color: 'white', fontWeight: '700' },
  feedback: { color: '#4c1d95', fontSize: 13 },
});
