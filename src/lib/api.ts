import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

import type { Comment, Identifier, Post, Story, User, UserStats } from './types';

const clean = (u: string) => u.trim().replace(/\/+$/, '');

/** The deployed API (Vercel project fraudaware-api). Override at build time with EXPO_PUBLIC_API_URL. */
export const ONLINE_API_URL = clean(process.env.EXPO_PUBLIC_API_URL ?? 'https://fraudaware-api.vercel.app');
/** The API running on your computer. On a real phone use the PC's Wi-Fi address, e.g. http://192.168.1.10:4000. */
export const LOCAL_API_URL = clean(
  process.env.EXPO_PUBLIC_LOCAL_API_URL ?? (Platform.OS === 'android' ? 'http://10.0.2.2:4000' : 'http://localhost:4000'),
);

export type ServerMode = 'auto' | 'online' | 'local';
export type ServerSettings = { mode: ServerMode; online: string; local: string };
const SETTINGS_KEY = 'fraudaware.server';

let settings: ServerSettings = { mode: 'auto', online: ONLINE_API_URL, local: LOCAL_API_URL };
let activeUrl = ONLINE_API_URL;

const candidates = () =>
  settings.mode === 'online' ? [settings.online] : settings.mode === 'local' ? [settings.local] : [settings.online, settings.local];

const settingsReady: Promise<void> = AsyncStorage.getItem(SETTINGS_KEY)
  .then((raw) => {
    if (raw) settings = { ...settings, ...JSON.parse(raw) };
    activeUrl = candidates()[0];
  })
  .catch(() => {});

/** The server the app is talking to right now. */
export const getApiUrl = () => activeUrl;
export const getServerSettings = async () => {
  await settingsReady;
  return settings;
};
export async function saveServerSettings(next: ServerSettings) {
  settings = { mode: next.mode, online: clean(next.online) || ONLINE_API_URL, local: clean(next.local) || LOCAL_API_URL };
  activeUrl = candidates()[0];
  await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

/** Checks one server. Resolves true when its API answers. */
export async function pingServer(base: string, timeoutMs = 8000): Promise<boolean> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${clean(base)}/api/health`, { signal: ctrl.signal });
    return res.ok && (res.headers.get('content-type') ?? '').includes('json');
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

let authToken: string | null = null;
export const setApiToken = (t: string | null) => {
  authToken = t;
};

/** The server stores upload URLs with its own PUBLIC_URL (often localhost); point them at API_URL. */
export function mediaUrl(url?: string | null): string | undefined {
  if (!url) return undefined;
  return url.replace(/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/, activeUrl);
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json', ...(init.headers as Record<string, string>) };
  if (authToken) headers.Authorization = `Bearer ${authToken}`;
  if (init.body && !(init.body instanceof FormData)) headers['Content-Type'] = 'application/json';
  await settingsReady;
  const order = [activeUrl, ...candidates().filter((u) => u !== activeUrl)];
  let res: Response | undefined;
  for (const base of order) {
    try {
      const r = await fetch(`${base}/api${path}`, { ...init, headers });
      // A crashed, sleeping or missing deployment (5xx, or Vercel's DEPLOYMENT_NOT_FOUND): try the next server.
      const down = r.status >= 500 || (r.status === 404 && r.headers.has('x-vercel-error'));
      if (down && base !== order[order.length - 1]) continue;
      activeUrl = base;
      res = r;
      break;
    } catch {
      // unreachable: try the next server
    }
  }
  if (!res) throw new ApiError(`Can't reach FraudAware. Check your connection or the server in Settings.`, 0);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = typeof data.error === 'string' ? data.error : data.error?.message;
    throw new ApiError(msg ?? `Something went wrong (${res.status}).`, res.status);
  }
  return data as T;
}

const qs = (o: Record<string, string | number | undefined>) =>
  Object.entries(o)
    .filter(([, v]) => v !== undefined && v !== '')
    .map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`)
    .join('&');

export const api = {
  login: (identifier: string, password: string) =>
    request<{ token: string; user: User }>('/auth/login', { method: 'POST', body: JSON.stringify({ identifier, password }) }),
  register: (form: FormData) => request<{ token: string; user: User }>('/auth/register', { method: 'POST', body: form }),
  me: () => request<{ user: User }>('/auth/me'),

  feed: (p: { category?: string; q?: string; sort?: 'latest' | 'top'; author?: string; kind?: string; offset?: number; limit?: number }) =>
    request<{ posts: Post[]; promoted: Post[]; hasMore: boolean }>(`/posts?${qs(p)}`),
  post: (id: number | string) => request<{ post: Post }>(`/posts/${id}`),
  createPost: (form: FormData) => request<{ id: number }>('/posts', { method: 'POST', body: form }),
  deletePost: (id: number) => request<{ ok: true }>(`/posts/${id}`, { method: 'DELETE' }),
  toggle: (id: number, action: 'like' | 'save' | 'repost' | 'metoo') =>
    request<{ active: boolean; count: number }>(`/posts/${id}/${action}`, { method: 'POST' }),
  report: (id: number, reason: string) =>
    request<{ ok: true }>(`/posts/${id}/report`, { method: 'POST', body: JSON.stringify({ reason }) }),

  comments: (id: number | string) => request<{ comments: Comment[] }>(`/posts/${id}/comments`),
  addComment: (id: number | string, body: string) =>
    request<{ comment: Comment }>(`/posts/${id}/comments`, { method: 'POST', body: JSON.stringify({ body }) }),

  story: (cat: string) => request<{ story: Story; identifiers: Identifier[] }>(`/stories/${encodeURIComponent(cat)}`),
  stories: () => request<{ alerts: Post[]; stories: Story[] }>('/stories'),
  user: (username: string) => request<{ user: User; stats: UserStats }>(`/users/${encodeURIComponent(username)}`),
  reposts: (username: string) => request<{ posts: Post[] }>(`/users/${encodeURIComponent(username)}/reposts`),
  saved: () => request<{ posts: Post[] }>('/saved'),

  check: (q: string) => request<{ query: string; results: Identifier[] }>(`/check?${qs({ q })}`),
  checkTop: () => request<{ identifiers: Identifier[] }>('/check/top'),
  identifier: (id: number | string) => request<{ identifier: Identifier; posts: Post[] }>(`/check/${id}`),
  stats: () => request<{ experiences: number; members: number; amount_reported: string | number }>('/stats'),
};
