import { Redirect, Stack, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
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
import { api, authClient } from '../lib/auth';

type Preferences = {
  discoverableGlobally: boolean;
  shareLocationGlobally: boolean;
  allowDirectMessages: boolean;
  allowCalls: boolean;
  phoneNumber: string | null;
};
type Profile = {
  name: string;
  verifiedBadge: boolean;
  bio: string | null;
  profession: string | null;
  interests: string[];
  image: string | null;
  preferences: Preferences;
};
export default function ProfileScreen() {
  const router = useRouter();
  const { data, isPending } = authClient.useSession();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [interests, setInterests] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!data?.user) return;
    let active = true;
    api<Profile>('/users/me')
      .then((value) => {
        if (active) {
          setProfile(value);
          setInterests(value.interests.join(', '));
        }
      })
      .catch((e: unknown) => {
        if (active)
          setError(e instanceof Error ? e.message : 'Unable to load profile');
      });
    return () => {
      active = false;
    };
  }, [data?.user?.id]);
  if (isPending) return <ActivityIndicator style={styles.loading} />;
  if (!data?.user) return <Redirect href="/signin" />;
  const field = (
    label: string,
    value: string | null,
    onChangeText: (s: string) => void,
    options?: { multiline?: boolean; keyboardType?: 'phone-pad' | 'url' },
  ) => (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={styles.input}
        value={value ?? ''}
        onChangeText={onChangeText}
        {...options}
      />
    </View>
  );
  const toggle = (
    label: string,
    key: keyof Pick<
      Preferences,
      | 'discoverableGlobally'
      | 'shareLocationGlobally'
      | 'allowDirectMessages'
      | 'allowCalls'
    >,
  ) => (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Switch
        value={profile!.preferences[key]}
        onValueChange={(value) =>
          setProfile({
            ...profile!,
            preferences: { ...profile!.preferences, [key]: value },
          })
        }
      />
    </View>
  );
  async function save() {
    if (!profile) return;
    setBusy(true);
    setError('');
    setMessage('');
    let profileSaved = false;
    try {
      await api('/users/me', {
        method: 'PATCH',
        body: JSON.stringify({
          name: profile.name,
          bio: profile.bio || null,
          profession: profile.profession || null,
          image: profile.image || null,
          interests: interests
            .split(',')
            .map((x) => x.trim())
            .filter(Boolean),
        }),
      });
      profileSaved = true;
      await api('/users/me/preferences', {
        method: 'PATCH',
        body: JSON.stringify({
          discoverableGlobally: profile.preferences.discoverableGlobally,
          shareLocationGlobally: profile.preferences.shareLocationGlobally,
          allowDirectMessages: profile.preferences.allowDirectMessages,
          allowCalls: profile.preferences.allowCalls,
          phoneNumber: profile.preferences.phoneNumber || null,
        }),
      });
      setMessage('Saved.');
    } catch (e) {
      setError(
        profileSaved
          ? `Profile saved; preferences were not saved. ${e instanceof Error ? e.message : 'Try again.'}`
          : e instanceof Error
            ? e.message
            : 'Unable to save changes',
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Stack.Screen
        options={{ headerShown: true, title: 'Profile & Settings' }}
      />
      <ScrollView contentContainerStyle={styles.container}>
        {!profile ? (
          error ? (
            <Text accessibilityRole="alert" style={styles.error}>
              {error}
            </Text>
          ) : (
            <ActivityIndicator accessibilityLabel="Loading profile" />
          )
        ) : (
          <>
            {profile.verifiedBadge && (
              <Text style={styles.heading}>
                Plus subscriber - not identity verified
              </Text>
            )}
            <Button
              title="Subscription & Plans"
              onPress={() => router.push('/plans')}
            />
            {field('Name', profile.name, (v) =>
              setProfile({ ...profile, name: v }),
            )}
            {field(
              'Bio',
              profile.bio,
              (v) => setProfile({ ...profile, bio: v }),
              { multiline: true },
            )}
            {field('Profession', profile.profession, (v) =>
              setProfile({ ...profile, profession: v }),
            )}
            {field('Interests (comma separated)', interests, setInterests)}
            {field(
              'Image URL',
              profile.image,
              (v) => setProfile({ ...profile, image: v }),
              { keyboardType: 'url' },
            )}
            <Text style={styles.heading}>Privacy & communication</Text>
            {toggle('See me in global discovery', 'discoverableGlobally')}
            {toggle('Share my location globally', 'shareLocationGlobally')}
            {toggle('Allow others to message me', 'allowDirectMessages')}
            {toggle('Allow others to call me', 'allowCalls')}
            {field(
              'Phone number (international format, e.g. +2348012345678)',
              profile.preferences.phoneNumber,
              (v) =>
                setProfile({
                  ...profile,
                  preferences: { ...profile.preferences, phoneNumber: v },
                }),
              { keyboardType: 'phone-pad' },
            )}
            <Button
              title={busy ? 'Saving?' : 'Save changes'}
              disabled={busy}
              onPress={save}
            />
            {!!message && <Text>{message}</Text>}
            {!!error && (
              <Text accessibilityRole="alert" style={styles.error}>
                {error}
              </Text>
            )}
          </>
        )}
      </ScrollView>
    </>
  );
}
const styles = StyleSheet.create({
  loading: { flex: 1 },
  container: { padding: 20, gap: 14, backgroundColor: '#f8fafc', flexGrow: 1 },
  field: { gap: 6 },
  label: { color: '#0f172a', fontSize: 16 },
  input: {
    borderWidth: 1,
    borderColor: '#94a3b8',
    borderRadius: 8,
    backgroundColor: '#fff',
    padding: 10,
    fontSize: 16,
  },
  heading: { fontWeight: '600', fontSize: 20, marginTop: 12 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  error: { color: '#b91c1c' },
});
