import { AppState } from 'react-native';
import { useCallback, useRef } from 'react';
import { useFocusEffect } from 'expo-router';
export type Conversation = {
  id: string;
  updatedAt: string;
  otherUser: {
    id: string;
    name: string;
    image: string | null;
    profession: string | null;
    verifiedBadge?: boolean;
  };
  lastMessage: {
    id: string;
    content: string;
    senderId: string;
    createdAt: string;
    readAt: string | null;
  } | null;
  unreadCount: number;
};
export type Message = {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  createdAt: string;
  readAt: string | null;
};
export function relativeTime(date: string) {
  const minutes = Math.max(
    0,
    Math.floor((Date.now() - new Date(date).getTime()) / 60000),
  );
  return minutes < 1
    ? 'Just now'
    : minutes < 60
      ? `${minutes}m ago`
      : minutes < 1440
        ? `${Math.floor(minutes / 60)}h ago`
        : `${Math.floor(minutes / 1440)}d ago`;
}
// Poll only while the route is focused and the app is foregrounded.
export function useForegroundPolling(
  callback: () => Promise<void>,
  intervalMs = 5000,
) {
  const latest = useRef(callback);
  latest.current = callback;
  useFocusEffect(
    useCallback(() => {
      let running = false;
      const tick = async () => {
        if (running || AppState.currentState !== 'active') return;
        running = true;
        try {
          await latest.current();
        } finally {
          running = false;
        }
      };
      void tick();
      const timer = setInterval(() => void tick(), intervalMs);
      const listener = AppState.addEventListener('change', (state) => {
        if (state === 'active') void tick();
      });
      return () => {
        clearInterval(timer);
        listener.remove();
      };
    }, [intervalMs]),
  );
}
