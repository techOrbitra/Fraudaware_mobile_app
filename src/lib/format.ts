import type { Ionicons } from '@expo/vector-icons';

import type { Family } from './theme';

type IconName = keyof typeof Ionicons.glyphMap;

export const CATEGORIES: Record<string, { label: string; short: string; emoji: string; icon: IconName; family: keyof typeof Family }> = {
  upi_qr: { label: 'UPI & QR code scams', short: 'UPI & QR', emoji: '📲', icon: 'qr-code-outline', family: 'money' },
  fake_payment: { label: 'Fake payment requests', short: 'Fake pay', emoji: '💸', icon: 'cash-outline', family: 'money' },
  phishing: { label: 'Phishing links & fake websites', short: 'Phishing', emoji: '🎣', icon: 'link-outline', family: 'digital' },
  account_hacking: { label: 'Social media account hacking', short: 'Hacking', emoji: '🔓', icon: 'lock-open-outline', family: 'digital' },
  otp_identity: { label: 'OTP & identity theft', short: 'OTP theft', emoji: '🔢', icon: 'keypad-outline', family: 'digital' },
  investment: { label: 'Investment & trading scams', short: 'Investing', emoji: '📈', icon: 'trending-up-outline', family: 'money' },
  fake_loan: { label: 'Fake loan apps', short: 'Loan apps', emoji: '🏦', icon: 'business-outline', family: 'money' },
  banking_card: { label: 'Banking & credit card fraud', short: 'Cards', emoji: '💳', icon: 'card-outline', family: 'money' },
  crypto: { label: 'Cryptocurrency scams', short: 'Crypto', emoji: '🪙', icon: 'logo-bitcoin', family: 'money' },
  money_scheme: { label: 'Fake money-making schemes', short: 'Get-rich', emoji: '💰', icon: 'wallet-outline', family: 'money' },
  fake_job: { label: 'Fake job offers', short: 'Fake jobs', emoji: '💼', icon: 'briefcase-outline', family: 'work' },
  work_from_home: { label: 'Work-from-home scams', short: 'WFH tasks', emoji: '🏠', icon: 'home-outline', family: 'work' },
  recruitment: { label: 'Recruitment & placement fraud', short: 'Placement', emoji: '🧾', icon: 'document-text-outline', family: 'work' },
  business: { label: 'Business & partnership scams', short: 'Business', emoji: '🤝', icon: 'people-outline', family: 'work' },
  romance: { label: 'Dating & relationship scams', short: 'Romance', emoji: '💔', icon: 'heart-dislike-outline', family: 'people' },
  impersonation: { label: 'Impersonation & identity fraud', short: 'Impostors', emoji: '🎭', icon: 'person-circle-outline', family: 'people' },
  international: { label: 'International scams', short: 'Abroad', emoji: '🌍', icon: 'globe-outline', family: 'people' },
  fake_support: { label: 'Fake customer support calls', short: 'Fake help', emoji: '☎️', icon: 'headset-outline', family: 'people' },
  other: { label: 'Other fraud', short: 'Other', emoji: '🚩', icon: 'alert-circle-outline', family: 'other' },
};

export const category = (id?: string | null) => CATEGORIES[id ?? 'other'] ?? CATEGORIES.other;

export const CONTACTS: Record<string, string> = {
  phone_call: 'Phone call', sms: 'SMS', whatsapp: 'WhatsApp', telegram: 'Telegram', email: 'Email',
  social_media: 'Social media', website: 'Website', app: 'Mobile app', in_person: 'In person', other: 'Other',
};

export const IDENTIFIER_LABELS: Record<string, string> = {
  phone: 'Phone', whatsapp: 'WhatsApp', telegram: 'Telegram', email: 'Email', upi: 'UPI ID',
  website: 'Website', app: 'App', organization: 'Claimed org', social: 'Social profile', other: 'Other',
};

export function timeAgo(iso: string): string {
  const s = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d`;
  const w = Math.floor(d / 7);
  if (w < 52) return `${w}w`;
  return `${Math.floor(d / 365)}y`;
}

export function compact(n: number): string {
  if (n < 1000) return String(n);
  if (n < 1e6) return `${(n / 1000).toFixed(n < 10000 ? 1 : 0).replace(/\.0$/, '')}K`;
  return `${(n / 1e6).toFixed(1).replace(/\.0$/, '')}M`;
}

export function rupees(v?: string | number | null): string | null {
  const n = Number(v);
  if (!n) return null;
  if (n >= 1e7) return `₹${(n / 1e7).toFixed(1).replace(/\.0$/, '')} Cr`;
  if (n >= 1e5) return `₹${(n / 1e5).toFixed(1).replace(/\.0$/, '')} L`;
  return `₹${n.toLocaleString('en-IN')}`;
}
