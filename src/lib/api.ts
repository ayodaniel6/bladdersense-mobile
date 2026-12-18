import { getSessionToken } from './session';

/*
 * Native port of the web app's src/utils/api.js — same endpoints, same
 * error shape (err.message from the server, err.status for branching).
 *
 * The web calls "/api" through a Netlify proxy; the app calls the backend
 * directly. Override with EXPO_PUBLIC_API_BASE (e.g. a local server).
 */
export const API_BASE =
  process.env.EXPO_PUBLIC_API_BASE ?? 'https://bladdersense-582048c5cf7e.herokuapp.com/api';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

// Set by the auth provider: called when a signed-in request gets a 401.
let onUnauthorized: (() => void) | null = null;
export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler;
}

async function request<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getSessionToken();

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      // Fallback for backends that only use the session cookie.
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        // Asks verify-login to return the session token (see backend).
        'X-Client': 'mobile',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers as Record<string, string> | undefined),
      },
    });
  } catch {
    throw new ApiError(
      'Unable to reach Bladder Sense. Please check your internet connection and try again.',
      0
    );
  }

  let data: any;
  try {
    data = await res.json();
  } catch {
    throw new ApiError('Server returned an invalid response.', res.status);
  }

  if (!res.ok) {
    if (res.status === 401 && onUnauthorized) onUnauthorized();
    throw new ApiError(data?.error || 'Something went wrong. Please try again.', res.status);
  }

  return data as T;
}

const post = (path: string, body?: unknown) =>
  request(path, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) });

export const api = {
  // Authentication
  register: (body: { firstName: string; lastName: string; preferredName?: string; email: string }) =>
    post('/auth/register', body),
  verifyRegistration: (body: { email: string; token: string }) => post('/auth/verify-email', body),
  requestLoginToken: (body: { email: string }) => post('/auth/request-login', body),
  verifyLoginToken: (body: { email: string; token: string }) => post('/auth/verify-login', body),
  logout: () => post('/auth/logout'),
  deleteAccount: () => request('/profile', { method: 'DELETE' }),
  resendVerification: (body: { email: string }) => post('/auth/resend-verification', body),

  // Profile
  getProfile: () => request('/profile'),
  updateProfile: (body: unknown) => request('/profile', { method: 'PUT', body: JSON.stringify(body) }),

  // Tracking
  getTracking: () => request('/tracking'),
  saveTracking: (data: unknown) => post('/tracking', data),
  updateTracking: (id: string, data: unknown) =>
    request(`/tracking/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  // Guide progress
  getGuideProgress: () => request<{ readSections: string[] }>('/guide-progress'),
  addGuideProgress: (sectionIds: string[]) =>
    post('/guide-progress', { sectionIds }) as Promise<{ readSections: string[] }>,
  resetGuideProgress: () => request<{ readSections: string[] }>('/guide-progress', { method: 'DELETE' }),
};
