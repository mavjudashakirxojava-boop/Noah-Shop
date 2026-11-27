export type PackageCategory = 'joins' | 'online' | 'boosts';

export type PacingMode = 'instant' | 'drip' | 'campaign';

export interface ServicePackage {
  id: string;
  title: string;
  category: PackageCategory;
  categoryLabel: string;
  deliveryWindow: string;
  unitLabel: string;
  defaultUnits: number;
  priceUsd: number;
  summary: string;
  highlights: string[];
  imageUrl: string;
  imageAlt: string;
  tierKey: 'offline' | 'online' | 'niche' | 'boosts';
}

export interface ConfiguratorTier {
  id: 'offline' | 'online' | 'niche' | 'boosts';
  label: string;
  shortDesc: string;
  unitName: string;
  pricePer100: number;
  minQty: number;
  maxQty: number;
  stepQty: number;
  presets: number[];
  retentionDays: number;
}

export interface AddonOption {
  id: string;
  label: string;
  description: string;
  flatFee: number;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface CartItem {
  id: string;
  title: string;
  categoryLabel: string;
  inviteCode: string;
  quantity: number;
  unitLabel: string;
  pacingLabel: string;
  addons: string[];
  unitPriceUsd: number;
  lineTotalUsd: number;
  count: number;
}

export interface OrderReceipt {
  orderId: string;
  createdAt: string;
  contact: string;
  paymentMethod: string;
  items: CartItem[];
  subtotalUsd: number;
  discountUsd: number;
  promoCode: string | null;
  totalUsd: number;
  status: 'Confirmed — Queued for Delivery';
}

export const SERVICE_PACKAGES: ServicePackage[] = [
  {
    id: 'pkg-offline-standard',
    title: 'Aged Member Joins — 250 Pack',
    category: 'joins',
    categoryLabel: 'Member Joins',
    deliveryWindow: '15 min start',
    unitLabel: '250 members',
    defaultUnits: 250,
    priceUsd: 11.25,
    summary:
      'Realistic aged Discord accounts with unique avatars and natural join spacing for steady baseline member counts.',
    highlights: [
      'Unique profile avatars & bios',
      'Configurable 15–40 joins per hour',
      '30-day automatic drop replacement',
    ],
    imageUrl: '/src/assets/images/pkg_server_joins_1795800100439.jpg',
    imageAlt: 'Dark obsidian modular server units representing baseline Discord member joins',
    tierKey: 'offline',
  },
  {
    id: 'pkg-online-presence',
    title: 'Online Presence Members — 250 Pack',
    category: 'online',
    categoryLabel: 'Online Presence',
    deliveryWindow: '30 days active',
    unitLabel: '250 online',
    defaultUnits: 250,
    priceUsd: 21.5,
    summary:
      'Persistent online, idle, and do-not-disturb member presence that keeps your right-hand member sidebar populated.',
    highlights: [
      '24/7 mixed status rotation (Online / Idle / DND)',
      'Auto-completes Discord Rules Screening',
      'Zero captcha friction on invite entry',
    ],
    imageUrl: '/src/assets/images/pkg_online_presence_1795800099930.jpg',
    imageAlt: 'Smoked optical prism refracting indigo and cyan light beams for active online presence',
    tierKey: 'online',
  },
  {
    id: 'pkg-gaming-web3',
    title: 'Gaming & Web3 Profiles — 500 Pack',
    category: 'online',
    categoryLabel: 'Online Presence',
    deliveryWindow: 'Paced 24h',
    unitLabel: '500 members',
    defaultUnits: 500,
    priceUsd: 46.0,
    summary:
      'Niche-styled profiles featuring gaming Rich Presence activity and custom display names tailored for launches.',
    highlights: [
      'Rich Presence game & platform badges',
      'Reaction-role & welcome button clicks',
      'Staggered natural arrival curve',
    ],
    imageUrl: '/src/assets/images/pkg_online_presence_1795800099930.jpg',
    imageAlt: 'Optical prism light array symbolizing gaming and Web3 profile presence',
    tierKey: 'niche',
  },
  {
    id: 'pkg-joins-1000',
    title: 'Community Scale Joins — 1,000 Pack',
    category: 'joins',
    categoryLabel: 'Member Joins',
    deliveryWindow: '24–48h drip',
    unitLabel: '1,000 members',
    defaultUnits: 1000,
    priceUsd: 38.0,
    summary:
      'High-volume baseline member expansion with built-in anti-raid threshold pacing and 30-day refill coverage.',
    highlights: [
      '15% volume bundle savings included',
      'Adaptive pacing avoids Discord raid triggers',
      'Full 30-day retention warranty',
    ],
    imageUrl: '/src/assets/images/pkg_server_joins_1795800100439.jpg',
    imageAlt: 'Modular dark hardware array representing 1,000-member community scale joins',
    tierKey: 'offline',
  },
  {
    id: 'pkg-boost-level3',
    title: 'Level 3 Server Boosts — 14x Bundle',
    category: 'boosts',
    categoryLabel: 'Server Boosts',
    deliveryWindow: 'Instant start',
    unitLabel: '14 boosts (30d)',
    defaultUnits: 14,
    priceUsd: 18.0,
    summary:
      'Unlock Discord Level 3 perks immediately: custom vanity URL, 1080p 60fps streaming, and 100MB upload limits.',
    highlights: [
      'Full 14 boosts held for 30 days',
      'Custom server banner & vanity invite unlocked',
      'Replacement guarantee if any boost drops',
    ],
    imageUrl: '/src/assets/images/pkg_server_boost_1795800100301.jpg',
    imageAlt: 'Precision-milled dark titanium hexagonal monolith representing Level 3 server boosts',
    tierKey: 'boosts',
  },
  {
    id: 'pkg-boost-level2',
    title: 'Level 2 Server Boosts — 7x Bundle',
    category: 'boosts',
    categoryLabel: 'Server Boosts',
    deliveryWindow: 'Instant start',
    unitLabel: '7 boosts (30d)',
    defaultUnits: 7,
    priceUsd: 10.5,
    summary:
      'Reach Level 2 server status with 128 Kbps audio, animated server icon, and 50MB file sharing capacity.',
    highlights: [
      '7 persistent boosts for 30 calendar days',
      'Compatible with public & private servers',
      'Delivered within 15 minutes of confirmation',
    ],
    imageUrl: '/src/assets/images/pkg_server_boost_1795800100301.jpg',
    imageAlt: 'Titanium hexagonal boost monolith with warm metallic edge highlights',
    tierKey: 'boosts',
  },
];

export const CONFIGURATOR_TIERS: ConfiguratorTier[] = [
  {
    id: 'offline',
    label: 'Offline Aged Joins',
    shortDesc: 'Unique avatars, aged creation dates, steady count growth',
    unitName: 'members',
    pricePer100: 4.5,
    minQty: 100,
    maxQty: 5000,
    stepQty: 50,
    presets: [100, 250, 500, 1000, 2500, 5000],
    retentionDays: 30,
  },
  {
    id: 'online',
    label: 'Online Presence Joins',
    shortDesc: '24/7 mixed Online, Idle & DND member sidebar visibility',
    unitName: 'members',
    pricePer100: 8.6,
    minQty: 100,
    maxQty: 3000,
    stepQty: 50,
    presets: [100, 250, 500, 1000, 2000, 3000],
    retentionDays: 30,
  },
  {
    id: 'niche',
    label: 'Gaming & Web3 Profiles',
    shortDesc: 'Custom Rich Presence badges, bios, and onboarding interaction',
    unitName: 'members',
    pricePer100: 11.0,
    minQty: 100,
    maxQty: 2500,
    stepQty: 50,
    presets: [100, 250, 500, 1000, 1500, 2500],
    retentionDays: 30,
  },
  {
    id: 'boosts',
    label: 'Server Boosts (30 Days)',
    shortDesc: 'Unlock Level 1, 2, or 3 perks with persistent 30-day boosts',
    unitName: 'boosts',
    pricePer100: 128.5, // $1.285 per boost -> 14 boosts ≈ $18
    minQty: 2,
    maxQty: 30,
    stepQty: 1,
    presets: [2, 7, 14, 21, 30],
    retentionDays: 30,
  },
];

export const PACING_MODES: {
  id: PacingMode;
  label: string;
  rateLabel: string;
  description: string;
  multiplier: number;
}[] = [
  {
    id: 'drip',
    label: 'Natural Drip',
    rateLabel: '15–40 joins / hr',
    description: 'Recommended for public servers with AutoMod or anti-raid active.',
    multiplier: 1,
  },
  {
    id: 'instant',
    label: 'Priority Burst',
    rateLabel: '120–180 joins / hr',
    description: 'Rapid fulfillment for launches, events, or immediate thresholds.',
    multiplier: 1.08,
  },
  {
    id: 'campaign',
    label: '7-Day Schedule',
    rateLabel: 'Even daily batches',
    description: 'Distributes joins across seven calendar days for steady analytics.',
    multiplier: 1.05,
  },
];

export const ONBOARDING_ADDONS: AddonOption[] = [
  {
    id: 'rules-accept',
    label: 'Rules Screening Auto-Accept',
    description: 'Accounts complete Discord membership screening prompts automatically.',
    flatFee: 2.0,
  },
  {
    id: 'reaction-role',
    label: 'Welcome & Reaction Role Click',
    description: 'Selects one specified onboarding role button upon joining.',
    flatFee: 3.5,
  },
  {
    id: 'priority-refill',
    label: '60-Day Extended Retention',
    description: 'Doubles the automatic replacement coverage window from 30 to 60 days.',
    flatFee: 4.5,
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-1',
    question: 'What kind of Discord invite link should I provide?',
    answer:
      'Use a permanent, non-expiring invite link with unlimited uses (e.g., discord.gg/yourserver). Temporary 24-hour or single-use links can interrupt paced drip-feed batches before completion.',
  },
  {
    id: 'faq-2',
    question: 'Will server verification or AutoMod block incoming members?',
    answer:
      'Accounts are email- and token-verified with unique residential fingerprints. If your server enables Discord Rules Screening, toggle "Rules Screening Auto-Accept" in the configurator. Disable third-party captcha bots temporarily during burst delivery or select Natural Drip pacing.',
  },
  {
    id: 'faq-3',
    question: 'How does the 30-day retention coverage work?',
    answer:
      'Every member and boost order includes 30-day automatic monitoring. If the delivered count dips below your ordered quantity during that window, our queue automatically dispatches replacements at zero extra charge.',
  },
  {
    id: 'faq-4',
    question: 'How quickly do orders start after checkout?',
    answer:
      'Orders enter the fulfillment queue immediately upon confirmation. Median start time is under 15 minutes, with total completion time determined by your chosen pacing mode.',
  },
];

export interface InviteParseResult {
  valid: boolean;
  code: string;
  normalizedUrl: string;
  message: string;
}

export function parseDiscordInvite(raw: string): InviteParseResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      valid: false,
      code: '',
      normalizedUrl: '',
      message: 'Enter a Discord invite link or vanity code.',
    };
  }

  const urlPattern =
    /^(?:https?:\/\/)?(?:www\.)?(?:discord\.gg|discord(?:app)?\.com\/invite)\/([A-Za-z0-9-]{2,32})\/?(?:\?.*)?$/i;
  const urlMatch = trimmed.match(urlPattern);
  if (urlMatch) {
    const code = urlMatch[1];
    return {
      valid: true,
      code,
      normalizedUrl: `https://discord.gg/${code}`,
      message: `Invite verified: discord.gg/${code}`,
    };
  }

  // Also allow bare invite code if >= 2 alphanumeric/hyphen characters and no spaces/dots
  if (/^[A-Za-z0-9-]{2,32}$/.test(trimmed)) {
    return {
      valid: true,
      code: trimmed,
      normalizedUrl: `https://discord.gg/${trimmed}`,
      message: `Invite code ready: discord.gg/${trimmed}`,
    };
  }

  return {
    valid: false,
    code: '',
    normalizedUrl: '',
    message: 'Use a valid format like discord.gg/community or a clean invite code.',
  };
}

export function getVolumeDiscountRate(tierId: ConfiguratorTier['id'], qty: number): number {
  if (tierId === 'boosts') {
    if (qty >= 21) return 0.12;
    if (qty >= 14) return 0.08;
    return 0;
  }
  if (qty >= 2500) return 0.22;
  if (qty >= 1000) return 0.15;
  if (qty >= 500) return 0.08;
  return 0;
}

export function estimateDeliveryDuration(
  tierId: ConfiguratorTier['id'],
  qty: number,
  pacing: PacingMode
): string {
  if (tierId === 'boosts') {
    return pacing === 'campaign' ? '24 hours staggered' : '15–30 minutes';
  }
  if (pacing === 'campaign') return '7 calendar days';
  const joinsPerHour = pacing === 'instant' ? 150 : 30;
  const hours = qty / joinsPerHour;
  if (hours < 1) {
    return `~${Math.max(15, Math.round(hours * 60))} minutes`;
  }
  if (hours <= 24) {
    return `~${hours.toFixed(1).replace(/\.0$/, '')} hours`;
  }
  return `~${Math.ceil(hours / 24)} days`;
}
