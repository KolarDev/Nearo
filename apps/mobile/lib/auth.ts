import { createAuthClient } from 'better-auth/react';
import { expoClient } from '@better-auth/expo/client';
import * as SecureStore from 'expo-secure-store';

export const apiUrl = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '') ?? '';
export const authClient = createAuthClient({
  baseURL: `${apiUrl}/api/v1/auth`,
  plugins: [
    expoClient({
      scheme: 'nearo',
      storagePrefix: 'nearo',
      storage: SecureStore,
    }),
  ],
});
export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  if (!apiUrl)
    throw new Error(
      'Set EXPO_PUBLIC_API_URL to the API address reachable by your phone.',
    );
  const cookie = await authClient.getCookie();
  const response = await fetch(`${apiUrl}/api/v1${path}`, {
    ...init,
    credentials: 'omit',
    headers: {
      'Content-Type': 'application/json',
      Cookie: cookie,
      ...init?.headers,
    },
  });
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    let message = `Request failed (${response.status}). Please try again.`;
    if (body && typeof body === 'object' && 'error' in body) {
      const error = body.error;
      if (error && typeof error === 'object' && 'message' in error) {
        if (typeof error.message === 'string') message = error.message;
        else if (
          Array.isArray(error.message) &&
          error.message.every((item: unknown) => typeof item === 'string')
        )
          message = error.message.join(' ');
      }
    }
    throw new Error(message);
  }
  return response.json() as Promise<T>;
}
