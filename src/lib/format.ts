export const CATEGORIES: Record<string, { label: string; short: string; emoji: string }> = {
  upi_qr: { label: 'UPI & QR code scams', short: 'UPI & QR', emoji: '📲' },
  fake_payment: { label: 'Fake payment requests', short: 'Fake pay', emoji: '💸' },
  phishing: { label: 'Phishing links & fake websites', short: 'Phishing', emoji: '🎣' },
  account_hacking: { label: 'Social media account hacking', short: 'Hacking', emoji: '🔓' },
  otp_identity: { label: 'OTP & identity theft', short: 'OTP theft', emoji: '🔢' },
  investment: { label: 'Investment & trading scams', short: 'Investing', emoji: '📈' },
  fake_loan: { label: 'Fake loan apps', short: 'Loan apps', emoji: '🏦' },
  banking_card: { label: 'Banking & credit card fraud', short: 'Cards', emoji: '💳' },
  crypto: { label: 'Cryptocurrency scams', short: 'Crypto', emoji: '🪙' },
  money_scheme: { label: 'Fake money-making schemes', short: 'Get-rich', emoji: '💰' },
  fake_job: { label: 'Fake job offers', short: 'Fake jobs', emoji: '💼' },
  work_from_home: { label: 'Work-from-home scams', short: 'WFH tasks', emoji: '🏠' },
  recruitment: { label: 'Recruitment & placement fraud', short: 'Placement', emoji: '🧾' },
  business: { label: 'Business & partnership scams', short: 'Business', emoji: '🤝' },
  romance: { label: 'Dating & relationship scams', short: 'Romance', emoji: '💔' },
  impersonation: { label: 'Impersonation & identity fraud', short: 'Impostors', emoji: '🎭' },
  international: { label: 'International scams', short: 'Abroad', emoji: '🌍' },
  fake_support: { label: 'Fake customer support calls', short: 'Fake help', emoji: '☎️' },
  other: { label: 'Other fraud', short: 'Other', emoji: '🚩' },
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
