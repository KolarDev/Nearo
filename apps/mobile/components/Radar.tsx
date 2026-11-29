import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppState,
  Alert,
  Image,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import MapView, { Marker, UrlTile } from 'react-native-maps';
import * as Location from 'expo-location';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { api } from '../lib/auth';
import Notifications, { type SimulatedNotification } from './Notifications';
import SmartDiscovery, { type PreviewMatch } from './SmartDiscovery';
import ProximityRadar from './ProximityRadar';
import { type Conversation, useForegroundPolling } from '../lib/messaging';
import { colors } from '../theme/tokens';
import * as Haptics from 'expo-haptics';
import Animated, {
  FadeInDown,
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import CommunityNetworkIllustration from './illustrations/CommunityNetworkIllustration';

type Person = {
  id: string;
  name: string;
  image: string | null;
  bio: string | null;
  profession: string | null;
  latitude: number;
  longitude: number;
  recordedAt: string;
  distanceMeters?: number;
  allowCalls: boolean;
  verifiedBadge?: boolean;
  allowDirectMessages: boolean;
  phoneNumber?: string;
};
type Network = {
  id: string;
  name: string;
  description: string;
  category: string;
  approvedMemberCount: number;
  membershipStatus: 'NONE' | 'PENDING' | 'APPROVED' | 'REJECTED';
  membershipRole: 'ADMIN' | 'MEMBER' | null;
  shareLocationInNetwork: boolean;
  pendingRequestCount?: number;
};
type Request = { id: string; name: string; profession: string | null };
type User = { id?: string; name: string; image?: string | null };
const filters = [
  'All Nearby',
  'Verified Plus',
  'Public Networks',
  'Artisans & Services',
  'Campus & Tech',
  'Food & Stores',
] as const;

function distanceMeters(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number },
) {
  const radians = (value: number) => (value * Math.PI) / 180;
  const dLat = radians(b.latitude - a.latitude),
    dLng = radians(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(radians(a.latitude)) *
      Math.cos(radians(b.latitude)) *
      Math.sin(dLng / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(Math.min(1, h)));
}
const cartoApiKey = process.env.EXPO_PUBLIC_CARTO_API_KEY;
const mapTileUrl = `https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png${cartoApiKey ? `?key=${cartoApiKey}` : ''}`;
const ogbomoso = {
  latitude: 8.1515,
  longitude: 4.256,
  latitudeDelta: 0.06,
  longitudeDelta: 0.06,
};
export default function Radar({
  user,
  onSignOut,
}: {
  user: User;
  onSignOut: () => Promise<void>;
}) {
  const router = useRouter();
  const signedIn = user.name !== 'Guest';
  const requireSignIn = () => {
    if (!signedIn) {
      router.push('/signin');
      return false;
    }
    return true;
  };
  const params = useLocalSearchParams<{ networkId?: string }>();
  const networkId =
    typeof params.networkId === 'string' ? params.networkId : undefined;
  const map = useRef<MapView>(null);
  const centered = useRef(false);
  const [coordinate, setCoordinate] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [sharing, setSharing] = useState(false);
  const [filter, setFilter] = useState<(typeof filters)[number]>('All Nearby');
  const pulse = useSharedValue(0.75);
  useEffect(() => {
    pulse.value = withRepeat(withTiming(1.35, { duration: 1250 }), -1, true);
  }, [pulse]);
  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
    opacity: 1.5 - pulse.value,
  }));
  const [people, setPeople] = useState<Person[]>([]);
  const [network, setNetwork] = useState<Network | null>(null);
  const [selected, setSelected] = useState<Person | null>(null);
  const [requests, setRequests] = useState<Request[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [unread, setUnread] = useState(0);
  const [aiOpen, setAiOpen] = useState(false);
  const [tier, setTier] = useState<'FREE' | 'PRO' | 'PLUS'>('FREE');
  const [periodEnd, setPeriodEnd] = useState<string | null>(null);
  const openPremium = (feature: 'ai' | 'radar') => {
    if (!signedIn) {
      router.push('/signin');
      return;
    }
    if (
      tier === 'FREE' ||
      !periodEnd ||
      new Date(periodEnd).getTime() <= Date.now()
    ) {
      Alert.alert(
        'Nearo Pro preview',
        'Choose Pro or Plus to access this simulated preview.',
        [
          { text: 'Not now', style: 'cancel' },
          { text: 'View plans', onPress: () => router.push('/plans') },
        ],
      );
      return;
    }
    if (feature === 'ai') setAiOpen(true);
    else setProximityOpen(true);
  };
  const [proximityOpen, setProximityOpen] = useState(false);
  const [demoPin, setDemoPin] = useState<{
    name: string;
    latitude: number;
    longitude: number;
  } | null>(null);
  const [simulatedAlert, setSimulatedAlert] =
    useState<SimulatedNotification | null>(null);
  const [demoBanner, setDemoBanner] = useState('');
  const bannerTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const alertCounter = useRef(0);
  useEffect(
    () => () => {
      if (bannerTimer.current) clearTimeout(bannerTimer.current);
    },
    [],
  );
  const viewExample = (match: PreviewMatch) => {
    const origin = coordinates.current ?? ogbomoso;
    const point = {
      name: match.name,
      latitude: origin.latitude + match.latitudeOffset,
      longitude: origin.longitude + match.longitudeOffset,
    };
    setDemoPin(point);
    map.current?.animateToRegion(
      {
        latitude: point.latitude,
        longitude: point.longitude,
        latitudeDelta: 0.025,
        longitudeDelta: 0.025,
      },
      600,
    );
  };
  const simulateAlert = (prompt: string, radius: string) => {
    const message = `Simulated match: ${prompt} (${radius})`;
    setSimulatedAlert({
      id: `radar-${++alertCounter.current}`,
      title: 'Simulated proximity alert',
      detail: message,
      time: 'Just now',
      unread: true,
    });
    setDemoBanner(message);
    if (bannerTimer.current) clearTimeout(bannerTimer.current);
    bannerTimer.current = setTimeout(() => setDemoBanner(''), 5000);
  };
  useForegroundPolling(async () => {
    if (!signedIn) return;
    try {
      const items = await api<Conversation[]>('/conversations');
      setUnread(items.reduce((count, item) => count + item.unreadCount, 0));
    } catch {
      /* Keep the last count while offline. */
    }
  }, 12000);
  const [active, setActive] = useState(AppState.currentState === 'active');
  const [now, setNow] = useState(Date.now());
  const coordinates = useRef(coordinate);
  coordinates.current = coordinate;
  const sharingRef = useRef(sharing);
  sharingRef.current = sharing;
  const selectedNetwork = useRef(networkId);
  selectedNetwork.current = networkId;
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      setActive(state === 'active');
      if (state === 'active') setNow(Date.now());
    });
    return () => sub.remove();
  }, []);
  useFocusEffect(
    useCallback(() => {
      let live = true;
      if (!signedIn)
        return () => {
          live = false;
        };
      api<{
        activeTier: 'FREE' | 'PRO' | 'PLUS';
        currentPeriodEnd: string | null;
      }>('/billing/subscription')
        .then((result) => {
          if (live) {
            setTier(result.activeTier);
            setPeriodEnd(result.currentPeriodEnd);
          }
        })
        .catch(() => {
          if (live) {
            setTier('FREE');
            setPeriodEnd(null);
          }
        });
      api<{ shareLocationGlobally: boolean }>('/users/me/preferences')
        .then((p) => {
          if (live) setSharing(p.shareLocationGlobally);
        })
        .catch((e: unknown) => {
          if (live)
            setError(
              e instanceof Error ? e.message : 'Unable to load settings',
            );
        });
      return () => {
        live = false;
      };
    }, []),
  );
  useEffect(() => {
    let live = true;
    setNetwork(null);
    setPeople([]);
    setSelected(null);
    setDemoPin(null);
    if (networkId)
      api<Network>(`/networks/${encodeURIComponent(networkId)}`)
        .then((n) => {
          if (live) setNetwork(n);
        })
        .catch((e: unknown) => {
          if (live)
            setError(e instanceof Error ? e.message : 'Network unavailable');
        });
    return () => {
      live = false;
    };
  }, [networkId]);
  const locate = useCallback(async (recenter = false) => {
    const useDemoCenter = () => {
      const point = {
        latitude: ogbomoso.latitude,
        longitude: ogbomoso.longitude,
      };
      coordinates.current = point;
      setCoordinate(point);
      if (recenter || !centered.current) {
        centered.current = true;
        map.current?.animateToRegion(
          { ...point, latitudeDelta: 0.06, longitudeDelta: 0.06 },
          600,
        );
      }
      return point;
    };
    const permission = await Location.requestForegroundPermissionsAsync().catch(
      () => null,
    );
    if (!permission?.granted) {
      setError(
        'Showing the Ogbomoso demo area. Enable location to use your current area.',
      );
      return useDemoCenter();
    }
    const result = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    }).catch(() => null);
    if (!result) {
      setError('Your location is unavailable. Showing the Ogbomoso demo area.');
      return useDemoCenter();
    }
    const devicePoint = {
      latitude: result.coords.latitude,
      longitude: result.coords.longitude,
    };
    const insideOgbomoso =
      devicePoint.latitude >= 8.1337 &&
      devicePoint.latitude <= 8.165 &&
      devicePoint.longitude >= 4.2401 &&
      devicePoint.longitude <= 4.272;
    if (!insideOgbomoso) {
      setError('Showing the Ogbomoso demo area.');
      return useDemoCenter();
    }
    const point = devicePoint;
    coordinates.current = point;
    setCoordinate(point);
    if (recenter || !centered.current) {
      centered.current = true;
      map.current?.animateToRegion(
        { ...point, latitudeDelta: 0.06, longitudeDelta: 0.06 },
        600,
      );
    }
    if (sharingRef.current && AppState.currentState === 'active')
      await api('/locations', {
        method: 'POST',
        body: JSON.stringify({
          ...point,
          accuracy: result.coords.accuracy ?? undefined,
        }),
      });
    return point;
  }, []);
  const refresh = useCallback(
    async (updateLocation = true) => {
      if (AppState.currentState !== 'active') return;
      try {
        const point =
          updateLocation && signedIn
            ? await locate(false)
            : coordinates.current;
        const id = selectedNetwork.current;
        if (id) {
          const [markers, info] = await Promise.all([
            api<Person[]>(`/networks/${encodeURIComponent(id)}/locations`),
            api<Network>(`/networks/${encodeURIComponent(id)}`),
          ]);
          if (
            selectedNetwork.current === id &&
            AppState.currentState === 'active'
          ) {
            setPeople(markers);
            setNetwork(info);
          }
        } else if (point || !signedIn) {
          const markers = await api<Person[]>(
            `/discovery/nearby?lat=${(point ?? ogbomoso).latitude}&lng=${(point ?? ogbomoso).longitude}&radiusMeters=10000&limit=50`,
          );
          if (!selectedNetwork.current && AppState.currentState === 'active')
            setPeople(markers);
        }
        setNow(Date.now());
        setError('');
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Unable to refresh map');
      }
    },
    [locate],
  );
  useEffect(() => {
    if (!active) return;
    void refresh();
    const interval = setInterval(() => {
      void refresh();
    }, 12000);
    return () => clearInterval(interval);
  }, [active, networkId, refresh]);
  const action = async (path: string, method = 'POST', body?: object) => {
    if (!requireSignIn()) return;
    setBusy(true);
    setError('');
    try {
      await api(path, {
        method,
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      await refresh(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Action failed');
    } finally {
      setBusy(false);
    }
  };
  const openRequests = async () => {
    if (!networkId) return;
    try {
      setRequests(
        await api<Request[]>(
          `/networks/${encodeURIComponent(networkId)}/requests`,
        ),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load requests');
    }
  };
  const decide = async (id: string, decision: 'approve' | 'reject') => {
    if (!networkId) return;
    await action(
      `/networks/${encodeURIComponent(networkId)}/requests/${encodeURIComponent(id)}/${decision}`,
    );
    await openRequests();
  };
  const startChat = async (person: Person) => {
    if (!requireSignIn()) return;
    setBusy(true);
    setError('');
    try {
      const conversation = await api<{ id: string }>('/conversations', {
        method: 'POST',
        body: JSON.stringify({ recipientId: person.id }),
      });
      setSelected(null);
      router.push({ pathname: '/chat/[id]', params: { id: conversation.id } });
    } catch (e) {
      setError(
        e instanceof Error ? e.message : 'Unable to start a conversation',
      );
    } finally {
      setBusy(false);
    }
  };
  const age = (date: string) => {
    const seconds = Math.max(
      0,
      Math.floor((now - new Date(date).getTime()) / 1000),
    );
    return seconds < 60 ? `${seconds}s` : `${Math.floor(seconds / 60)}m`;
  };
  const button = (label: string, onPress: () => void, disabled = false) => (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[styles.button, disabled && { opacity: 0.5 }]}
    >
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
  return (
    <View style={styles.root}>
      <MapView
        ref={map}
        style={StyleSheet.absoluteFill}
        initialRegion={ogbomoso}
        mapType={Platform.OS === 'android' ? 'none' : 'standard'}
      >
        <UrlTile urlTemplate={mapTileUrl} maximumZ={19} flipY={false} />
        {coordinate && (
          <Marker coordinate={coordinate} title="You">
            <View style={styles.youWrap}>
              <Animated.View style={[styles.pulseRing, pulseStyle]} />
              <View style={styles.you}>
                {signedIn && user.image ? (
                  <Image source={{ uri: user.image }} style={styles.avatar} />
                ) : null}
                <Text style={styles.youText}>You</Text>
              </View>
            </View>
          </Marker>
        )}
        {demoPin && !networkId && (
          <Marker
            coordinate={{
              latitude: demoPin.latitude,
              longitude: demoPin.longitude,
            }}
            title={`Example: ${demoPin.name}`}
            description="Simulated preview - not a live user"
          >
            <View style={styles.demoMarker}>
              <Text style={styles.demoMarkerText}>EXAMPLE</Text>
            </View>
          </Marker>
        )}
        {people
          .filter(
            (person) =>
              now - new Date(person.recordedAt).getTime() < 60 * 60 * 1000,
          )
          .filter(
            (person) => filter !== 'Verified Plus' || person.verifiedBadge,
          )
          .filter(
            (person) =>
              filter !== 'Artisans & Services' ||
              /mechanic|electric|artisan|service|plumb/i.test(
                person.profession ?? '',
              ),
          )
          .filter(
            (person) =>
              filter !== 'Campus & Tech' ||
              /tech|developer|student|design/i.test(person.profession ?? ''),
          )
          .map((person) => (
            <Marker
              key={person.id}
              coordinate={{
                latitude: person.latitude,
                longitude: person.longitude,
              }}
              onPress={() => {
                map.current?.animateToRegion(
                  {
                    latitude: person.latitude,
                    longitude: person.longitude,
                    latitudeDelta: 0.025,
                    longitudeDelta: 0.025,
                  },
                  450,
                );
                setSelected(person);
              }}
            >
              <View style={styles.marker}>
                {person.image ? (
                  <Image source={{ uri: person.image }} style={styles.avatar} />
                ) : (
                  <Text style={styles.avatarText}>
                    {person.name.slice(0, 1).toUpperCase()}
                  </Text>
                )}
                <Text numberOfLines={1} style={styles.pill}>
                  {person.verifiedBadge ? 'Plus - ' : ''}
                  {person.profession || person.name} - {age(person.recordedAt)}
                </Text>
              </View>
            </Marker>
          ))}
      </MapView>
      <View style={styles.top}>
        <View style={styles.header}>
          <Text style={styles.heading} numberOfLines={1}>
            {network
              ? `${network.name} - ${people.length} live`
              : 'Around Ogbomoso · Live'}
          </Text>
          {networkId && (
            <Text style={styles.link} onPress={() => router.replace('/')}>
              Back to Global
            </Text>
          )}
        </View>
        <View style={styles.radarBadge}>
          <View style={styles.liveDot} />
          <Text style={styles.radarText}>RADAR ACTIVE</Text>
        </View>
        <Notifications simulatedAlert={simulatedAlert} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Inbox, ${unread} unread`}
          onPress={() => {
            if (requireSignIn()) router.push('/inbox');
          }}
          style={styles.inboxIcon}
        >
          <Text style={styles.inboxIconText}>{'\u{1F4AC}'}</Text>
          {unread > 0 && (
            <Text style={styles.unreadBadge}>
              {unread > 99 ? '99+' : unread}
            </Text>
          )}
        </Pressable>
        <Pressable
          style={styles.profile}
          onPress={() => {
            if (signedIn) router.push('/profile');
            else router.push('/signin');
          }}
        >
          {user.image ? (
            <Image source={{ uri: user.image }} style={styles.avatar} />
          ) : (
            <Text style={styles.profileText}>
              {user.name.slice(0, 1).toUpperCase()}
            </Text>
          )}
        </Pressable>
      </View>
      <View style={styles.searchBar}>
        <Text onPress={() => openPremium('ai')} style={styles.searchText}>
          Ask AI: Toyota mechanic near EKSU or grocery store
        </Text>
        <Text style={styles.sparkle} onPress={() => openPremium('ai')}>
          ?
        </Text>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filters}
        contentContainerStyle={styles.filterContent}
      >
        {filters.map((item) => (
          <Pressable
            key={item}
            onPress={() => {
              setFilter(item);
              void Haptics.selectionAsync();
            }}
            style={[styles.filterChip, filter === item && styles.filterActive]}
          >
            <Text
              style={[
                styles.filterText,
                filter === item && styles.filterTextActive,
              ]}
            >
              {item}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
      <View style={styles.previewControls}>
        {!networkId && (
          <Pressable
            accessibilityRole="button"
            onPress={() => openPremium('ai')}
            style={styles.previewPill}
          >
            <Text style={styles.previewPillText}>Ask AI / Preview</Text>
          </Pressable>
        )}
        <Pressable
          accessibilityRole="button"
          onPress={() => openPremium('radar')}
          style={styles.previewPill}
        >
          <Text style={styles.previewPillText}>Proximity Radar</Text>
        </Pressable>
      </View>
      {!!demoBanner && (
        <Pressable
          accessibilityRole="button"
          onPress={() => setDemoBanner('')}
          style={styles.demoBanner}
        >
          <Text style={styles.demoBannerTitle}>SIMULATED RADAR ALERT</Text>
          <Text style={styles.demoBannerText}>{demoBanner}</Text>
        </Pressable>
      )}
      {demoPin && !networkId && (
        <Pressable
          accessibilityRole="button"
          onPress={() => setDemoPin(null)}
          style={styles.demoPinNotice}
        >
          <Text style={styles.demoPinNoticeText}>
            Example pin: {demoPin.name} - tap to clear
          </Text>
        </Pressable>
      )}
      {!sharing && (
        <Pressable
          style={styles.notice}
          onPress={() => {
            if (signedIn) router.push('/profile');
            else router.push('/signin');
          }}
        >
          <Text>Location sharing is off. Open settings to be visible.</Text>
        </Pressable>
      )}
      {!!error && (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      )}
      <View style={styles.bottom}>
        <Animated.View
          entering={FadeInDown.duration(320)}
          style={styles.liveSheet}
        >
          <View style={styles.sheetHandle} />
          <View style={styles.liveRow}>
            <Text style={styles.liveTitle}>Live Around You</Text>
            <Text style={styles.liveCount}>{people.length} nearby</Text>
            <Pressable
              onPress={() => simulateAlert('A local match is nearby', '500m')}
            >
              <Text style={styles.demoTrigger}>Demo alert</Text>
            </Pressable>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <Pressable
              style={styles.localCard}
              onPress={() => router.push('/networks')}
            >
              <CommunityNetworkIllustration width={180} height={76} />
              <Text style={styles.localTitle}>EKSU Builders & Tech Hub</Text>
              <Text style={styles.localMeta}>Ado-Ekiti ? Public network</Text>
            </Pressable>
            <Pressable
              style={styles.localCard}
              onPress={() => router.push('/networks')}
            >
              <Text style={styles.localEmoji}>???</Text>
              <Text style={styles.localTitle}>Ado Auto & Generator Pros</Text>
              <Text style={styles.localMeta}>
                Local services ? Explore network
              </Text>
            </Pressable>
            <View style={styles.localCard}>
              <Text style={styles.localEmoji}>??</Text>
              <Text style={styles.localTitle}>Iya Basira Fresh Mart</Text>
              <Text style={styles.localMeta}>Food & stores nearby</Text>
            </View>
          </ScrollView>
        </Animated.View>
        <Text
          style={styles.attribution}
          onPress={() =>
            void Linking.openURL('https://www.openstreetmap.org/copyright')
          }
        >
          Â© OpenStreetMap contributors | Â© CARTO
        </Text>
        {network && (
          <View style={styles.card}>
            <Text style={styles.heading}>{network.name}</Text>
            <Text>
              {network.category} - {network.approvedMemberCount} members
            </Text>
            <Text>{network.description}</Text>
            {network.membershipStatus === 'APPROVED' ? (
              <>
                <View style={styles.row}>
                  <Text style={{ flex: 1 }}>
                    Share my live location in this network
                  </Text>
                  <Switch
                    disabled={busy}
                    value={network.shareLocationInNetwork}
                    onValueChange={(value) =>
                      void action(
                        `/networks/${network.id}/location-preference`,
                        'PATCH',
                        { shareLocation: value },
                      )
                    }
                  />
                </View>
                {!sharing && (
                  <Text>
                    Turn on global location sharing in settings first.
                  </Text>
                )}
                {network.membershipRole === 'ADMIN' &&
                  button(
                    `Manage Requests (${network.pendingRequestCount ?? 0})`,
                    () => void openRequests(),
                  )}
                {button(
                  'Leave network',
                  () => void action(`/networks/${network.id}/leave`),
                  busy,
                )}
              </>
            ) : network.membershipStatus === 'PENDING' ? (
              <Text>Request pending approval</Text>
            ) : (
              button(
                'Request to Join Network',
                () => void action(`/networks/${network.id}/join`),
                busy,
              )
            )}
          </View>
        )}
        <View style={styles.dock}>
          {button('Networks', () => router.push('/networks'))}
          {button('Recenter', () => {
            void locate(true).catch((e: unknown) =>
              setError(e instanceof Error ? e.message : 'Location unavailable'),
            );
          })}
          {button('Refresh', () => void refresh())}
        </View>
        {signedIn ? button('Sign out', () => void onSignOut()) : null}
      </View>
      <SmartDiscovery
        visible={aiOpen}
        onClose={() => setAiOpen(false)}
        onView={viewExample}
      />
      <ProximityRadar
        visible={proximityOpen}
        onClose={() => setProximityOpen(false)}
        onSimulate={simulateAlert}
      />
      <Modal
        visible={!!selected}
        transparent
        animationType="slide"
        onRequestClose={() => setSelected(null)}
      >
        <View style={styles.overlay}>
          <View style={styles.sheet}>
            {selected && (
              <>
                {selected.image ? (
                  <Image
                    source={{ uri: selected.image }}
                    style={styles.avatar}
                  />
                ) : (
                  <Text style={styles.avatarText}>
                    {selected.name.slice(0, 1).toUpperCase()}
                  </Text>
                )}
                {!!error && (
                  <Text style={{ color: '#b91c1c' }} accessibilityRole="alert">
                    {error}
                  </Text>
                )}
                <Text style={styles.heading}>{selected.name}</Text>
                {selected.verifiedBadge && (
                  <Text style={styles.link}>
                    Plus subscriber - not identity verified
                  </Text>
                )}
                <Text>{selected.profession || 'Nearo member'}</Text>
                <Text>{selected.bio || 'No bio provided.'}</Text>
                <Text>
                  {selected.distanceMeters !== undefined
                    ? `${Math.round(selected.distanceMeters)}m away - `
                    : coordinate
                      ? `${Math.round(distanceMeters(coordinate, selected))}m away - `
                      : ''}
                  Updated {age(selected.recordedAt)} ago
                </Text>
                {selected.allowCalls &&
                  !!selected.phoneNumber &&
                  button(
                    'Call',
                    () => void Linking.openURL(`tel:${selected.phoneNumber}`),
                  )}
                {selected.allowDirectMessages &&
                  button('Message', () => void startChat(selected), busy)}
                {!selected.allowDirectMessages &&
                  !(selected.allowCalls && selected.phoneNumber) && (
                    <Text>Direct contact is unavailable.</Text>
                  )}
              </>
            )}
            {button('Close', () => setSelected(null))}
          </View>
        </View>
      </Modal>
      <Modal
        visible={requests !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setRequests(null)}
      >
        <View style={styles.overlay}>
          <View style={styles.sheet}>
            <Text style={styles.heading}>Join requests</Text>
            <ScrollView>
              {requests?.length ? (
                requests.map((request) => (
                  <View key={request.id} style={styles.request}>
                    <Text>
                      {request.name} - {request.profession || 'Member'}
                    </Text>
                    <View style={styles.row}>
                      {button(
                        'Approve',
                        () => void decide(request.id, 'approve'),
                        busy,
                      )}
                      {button(
                        'Reject',
                        () => void decide(request.id, 'reject'),
                        busy,
                      )}
                    </View>
                  </View>
                ))
              ) : (
                <Text>No pending requests.</Text>
              )}
            </ScrollView>
            {button('Close', () => setRequests(null))}
          </View>
        </View>
      </Modal>
    </View>
  );
}
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.alabaster },
  top: {
    position: 'absolute',
    top: 54,
    left: 16,
    right: 16,
    flexDirection: 'row',
    gap: 8,
  },
  header: {
    flex: 1,
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 14,
    elevation: 4,
  },
  heading: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.ink,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  inboxIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
  },
  inboxIconText: { fontSize: 20 },
  unreadBadge: {
    position: 'absolute',
    right: -3,
    top: -3,
    backgroundColor: '#ef4444',
    color: 'white',
    fontSize: 10,
    minWidth: 18,
    textAlign: 'center',
    borderRadius: 9,
    overflow: 'hidden',
    padding: 2,
  },
  profile: {
    backgroundColor: '#1d4ed8',
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileText: { color: 'white', fontWeight: '700', fontSize: 20 },
  previewControls: {
    position: 'absolute',
    top: 112,
    left: 16,
    right: 16,
    flexDirection: 'row',
    gap: 8,
  },
  previewPill: {
    backgroundColor: '#4c1d95',
    borderRadius: 20,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  previewPillText: { color: 'white', fontWeight: '700', fontSize: 12 },
  demoMarker: {
    backgroundColor: '#6d28d9',
    borderColor: 'white',
    borderWidth: 2,
    borderRadius: 14,
    padding: 7,
  },
  demoMarkerText: { color: 'white', fontSize: 10, fontWeight: '800' },
  demoBanner: {
    position: 'absolute',
    top: 215,
    left: 16,
    right: 16,
    backgroundColor: '#4c1d95',
    borderRadius: 14,
    padding: 12,
  },
  demoBannerTitle: { color: '#ddd6fe', fontWeight: '800', fontSize: 10 },
  demoBannerText: { color: 'white', marginTop: 3 },
  demoPinNotice: {
    position: 'absolute',
    top: 265,
    left: 16,
    right: 16,
    backgroundColor: '#ede9fe',
    borderRadius: 12,
    padding: 9,
  },
  demoPinNoticeText: { color: '#5b21b6', fontWeight: '600', fontSize: 12 },
  notice: {
    position: 'absolute',
    top: 156,
    left: 16,
    right: 16,
    backgroundColor: '#fef3c7',
    borderRadius: 12,
    padding: 10,
  },
  error: {
    position: 'absolute',
    top: 205,
    left: 16,
    right: 16,
    color: '#991b1b',
    backgroundColor: '#fff',
    padding: 8,
  },
  bottom: { position: 'absolute', bottom: 24, left: 16, right: 16, gap: 8 },
  card: { backgroundColor: 'white', borderRadius: 18, padding: 14, gap: 8 },
  dock: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: 'white',
    borderRadius: 30,
    padding: 5,
  },
  button: {
    backgroundColor: '#1d4ed8',
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  buttonText: { color: 'white', fontWeight: '600' },
  link: { color: '#1d4ed8', marginTop: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  you: {
    backgroundColor: '#2563eb',
    borderColor: 'white',
    borderWidth: 3,
    borderRadius: 30,
    padding: 9,
  },
  youText: { color: 'white', fontWeight: 'bold' },
  marker: {
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 24,
    padding: 3,
    minWidth: 42,
  },
  avatar: { width: 42, height: 42, borderRadius: 21 },
  avatarText: {
    width: 42,
    height: 42,
    textAlign: 'center',
    textAlignVertical: 'center',
    fontWeight: 'bold',
    color: '#1d4ed8',
  },
  pill: { maxWidth: 90, fontSize: 10, color: '#0f172a' },
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: '#0006' },
  sheet: {
    backgroundColor: 'white',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    gap: 14,
    maxHeight: '75%',
  },
  request: { paddingVertical: 8, gap: 6 },
  attribution: {
    color: '#0f172a',
    backgroundColor: '#fffd',
    fontSize: 10,
    alignSelf: 'flex-start',
  },
  youWrap: { alignItems: 'center', justifyContent: 'center' },
  pulseRing: {
    position: 'absolute',
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 2,
    borderColor: colors.mint,
    backgroundColor: '#10B98122',
  },
  radarBadge: {
    backgroundColor: colors.overlay,
    borderRadius: 20,
    paddingHorizontal: 10,
    justifyContent: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.mint,
  },
  radarText: { fontSize: 9, color: colors.emerald, fontWeight: '800' },
  searchBar: {
    position: 'absolute',
    top: 118,
    left: 16,
    right: 16,
    backgroundColor: colors.overlay,
    borderRadius: 18,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 5,
  },
  searchText: { color: colors.muted, fontSize: 12, flex: 1 },
  sparkle: { color: colors.emerald, fontSize: 21, paddingHorizontal: 4 },
  filters: {
    position: 'absolute',
    top: 170,
    left: 12,
    right: 8,
    maxHeight: 42,
  },
  filterContent: { gap: 7, paddingRight: 10 },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 20,
    backgroundColor: colors.overlay,
    borderWidth: 1,
    borderColor: colors.stone,
  },
  filterActive: {
    backgroundColor: colors.emerald,
    borderColor: colors.emerald,
  },
  filterText: { fontSize: 11, color: colors.ink, fontWeight: '600' },
  filterTextActive: { color: 'white' },
  liveSheet: {
    width: '100%',
    backgroundColor: colors.overlay,
    borderRadius: 26,
    padding: 14,
    gap: 10,
    borderWidth: 1,
    borderColor: colors.stone,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 38,
    height: 4,
    borderRadius: 4,
    backgroundColor: '#C4BDB5',
  },
  liveRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  liveTitle: {
    fontSize: 16,
    color: colors.ink,
    fontWeight: '800',
    flex: 1,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  liveCount: {
    backgroundColor: '#DCFCE7',
    color: colors.emerald,
    overflow: 'hidden',
    borderRadius: 12,
    padding: 5,
    fontSize: 10,
    fontWeight: '700',
  },
  demoTrigger: { color: colors.coral, fontSize: 10, fontWeight: '800' },
  localCard: {
    width: 210,
    minHeight: 120,
    backgroundColor: 'white',
    borderRadius: 18,
    padding: 10,
    marginRight: 9,
    borderWidth: 1,
    borderColor: colors.stone,
  },
  localTitle: { fontSize: 12, fontWeight: '800', color: colors.ink },
  localMeta: { fontSize: 10, color: colors.muted, marginTop: 3 },
  localEmoji: { fontSize: 32, padding: 10 },
});
