export type User = {
  id: number;
  username: string;
  avatar_url: string | null;
  role: 'user' | 'admin' | string;
  created_at?: string;
  email?: string;
  phone?: string;
};

export type Media = { type: 'image' | 'video' | 'audio'; url: string; voice?: boolean; duration?: number | null; hidden?: boolean };

export type PostIdentifier = { id: number; type: string; display: string; note?: string | null; reports: number };

export type Post = {
  id: number;
  user_id: number;
  kind: 'experience' | 'alert';
  category: string;
  title: string;
  summary: string;
  warning_signs?: string | null;
  how_it_started?: string | null;
  what_promised?: string | null;
  steps_taken?: string | null;
  how_realised?: string | null;
  amount_lost?: string | number | null;
  contact_method?: string | null;
  severity?: 'info' | 'warning' | 'critical' | null;
  media: Media[];
  links?: string[] | null;
  created_at: string;
  pinned?: boolean;
  author: Pick<User, 'id' | 'username' | 'avatar_url' | 'role'>;
  like_count: number;
  repost_count: number;
  save_count: number;
  metoo_count: number;
  comment_count: number;
  liked: boolean;
  reposted: boolean;
  saved: boolean;
  metoo: boolean;
  amplified_until?: string | null;
  identifiers?: PostIdentifier[];
};

export type Comment = { id: number; body: string; created_at: string; author: Post['author'] };

export type Story = {
  category: string;
  stories: number;
  this_week: number;
  lost_count: number;
  amount_lost: number;
  latest_at: string;
  flags: string[];
  channels: string[];
  top_post?: { id: number; title: string } | null;
};

export type Identifier = {
  id: number;
  type: string;
  display: string;
  reports: number;
  reporters: number;
  amount_lost: string | number;
  categories: string[];
  first_seen: string;
  last_seen: string;
  exact?: boolean;
};

export type UserStats = {
  posts: number;
  reposts: number;
  likes_received: number;
  metoo_received: number;
  reposts_received: number;
  saves_received: number;
  replies_given: number;
  spotted: number;
  identifiers_reported: number;
};
