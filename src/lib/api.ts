import { Platform } from 'react-native';

import type { Comment, Identifier, Post, Story, User, UserStats } from './types';

/**
 * Backend base URL. Set EXPO_PUBLIC_API_URL in `.env` (e.g. http://192.168.1.10:4000 for a phone
 * on the same Wi-Fi, or your deployed API). Defaults to the Android emulator's alias for the PC.
 */
export const API_URL = (
  process.env.EXPO_PUBLIC_API_URL ?? (Platform.OS === 'android' ? 'http://10.0.2.2:4000' : 'http://localhost:4000')
).replace(/\/$/, '');

let authToken: string | null = null;
export const setApiToken = (t: string | null) => {
  authToken = t;
};

/** The server stores upload URLs with its own PUBLIC_URL (often localhost); point them at API_URL. */
export function mediaUrl(url?: string | null): string | undefined {
  if (!url) return undefined;
  return url.replace(/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/, API_URL);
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
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api${path}`, { ...init, headers });
  } catch {
    throw new ApiError(`Can't reach FraudAware. Check your connection.`, 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error ?? `Something went wrong (${res.status}).`, res.status);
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
