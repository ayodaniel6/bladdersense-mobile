import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/*
 * Two kinds of storage:
 *
 * - secure: the session token. Keychain (iOS) / Keystore-backed
 *   EncryptedSharedPreferences (Android). expo-secure-store has no web
 *   implementation, so the web preview falls back to localStorage.
 * - plain: non-secret data (the cached user, text size, guide progress).
 *
 * Every call swallows storage failures: the app must keep working, it just
 * won't remember things between launches.
 */

const isWeb = Platform.OS === 'web';

function webStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export const secureStorage = {
  async get(key: string): Promise<string | null> {
    try {
      if (isWeb) return webStorage()?.getItem(key) ?? null;
      return await SecureStore.getItemAsync(key);
    } catch {
      return null;
    }
  },
  async set(key: string, value: string): Promise<void> {
    try {
      if (isWeb) return webStorage()?.setItem(key, value);
      // Readable after the first unlock so a background refresh still works.
      await SecureStore.setItemAsync(key, value, {
        keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK,
      });
    } catch {
      // Not persisted; the user signs in again next launch.
    }
  },
  async remove(key: string): Promise<void> {
    try {
      if (isWeb) return webStorage()?.removeItem(key);
      await SecureStore.deleteItemAsync(key);
    } catch {
      // Nothing stored, or storage unavailable.
    }
  },
};

export const plainStorage = {
  async get(key: string): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(key);
    } catch {
      return null;
    }
  },
  async set(key: string, value: string): Promise<void> {
    try {
      await AsyncStorage.setItem(key, value);
    } catch {
      // Not persisted.
    }
  },
  async remove(key: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(key);
    } catch {
      // Nothing stored.
    }
  },
};
