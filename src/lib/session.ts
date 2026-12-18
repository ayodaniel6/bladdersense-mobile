import { plainStorage, secureStorage } from './storage';

/*
 * Native port of the web app's src/utils/auth.js.
 *
 * The web keeps only the user in localStorage and relies on an HTTP-only
 * cookie. The app also keeps the session token (sent as
 * "Authorization: Bearer …") in secure storage, so users stay signed in
 * when they reopen the app.
 *
 * If the backend doesn't return a token yet (before the bearer-session
 * change is deployed), the user is still stored and requests fall back to
 * the OS cookie jar, so sign-in keeps working.
 *
 * Reads are synchronous from an in-memory copy, loaded once at launch by
 * loadSession(), so screens can call getSessionUser() like on the web.
 */

const TOKEN_KEY = 'bs_session_token';
const USER_KEY = 'gbapp_user'; // same key name as the web app
const EXPIRES_KEY = 'bs_session_expires';

export type User = {
  id: string;
  firstName?: string;
  lastName?: string;
  preferredName?: string | null;
  email: string;
  isAdmin?: boolean;
  emailVerified?: boolean;
  [key: string]: unknown;
};

type Session = { token: string | null; user: User; expiresAt: number | null };

let current: Session | null = null;

function isExpired(expiresAt: number | null) {
  return expiresAt !== null && Date.now() > expiresAt;
}

export async function loadSession(): Promise<Session | null> {
  const [token, rawUser, rawExpires] = await Promise.all([
    secureStorage.get(TOKEN_KEY),
    plainStorage.get(USER_KEY),
    plainStorage.get(EXPIRES_KEY),
  ]);

  try {
    const user = rawUser ? (JSON.parse(rawUser) as User) : null;
    const expiresAt = rawExpires ? Number(rawExpires) || null : null;

    if (!user?.id || isExpired(expiresAt)) {
      await clearSession();
      return null;
    }

    current = { token, user, expiresAt };
    return current;
  } catch {
    await clearSession();
    return null;
  }
}

export async function saveSession(
  token: string | null,
  user: User,
  expiresAt?: string | null
): Promise<void> {
  if (!user) return;

  const expires = expiresAt ? Date.parse(expiresAt) || null : null;
  current = { token, user, expiresAt: expires };

  await Promise.all([
    token ? secureStorage.set(TOKEN_KEY, token) : secureStorage.remove(TOKEN_KEY),
    plainStorage.set(USER_KEY, JSON.stringify(user)),
    expires ? plainStorage.set(EXPIRES_KEY, String(expires)) : plainStorage.remove(EXPIRES_KEY),
  ]);
}

export async function clearSession(): Promise<void> {
  current = null;
  await Promise.all([
    secureStorage.remove(TOKEN_KEY),
    plainStorage.remove(USER_KEY),
    plainStorage.remove(EXPIRES_KEY),
  ]);
}

export function getSession(): Session | null {
  if (current && isExpired(current.expiresAt)) {
    void clearSession();
    return null;
  }
  return current;
}

export function getSessionUser(): User | null {
  return getSession()?.user ?? null;
}

export function getSessionToken(): string | null {
  return getSession()?.token ?? null;
}

export async function updateSessionUser(updated: Partial<User>): Promise<void> {
  if (!current) return;
  current = { ...current, user: { ...current.user, ...updated } };
  await plainStorage.set(USER_KEY, JSON.stringify(current.user));
}
