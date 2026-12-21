import type {
  AllyWealthTier,
  ForceBadgeId,
  ForceBranch,
  NpcGender,
  OfficeId,
} from '../types/game';
import type { CharacterKind } from '../data/characterDialogues';

export type AvatarSizePreset = 'sm' | 'md' | 'lg' | 'xl';
export type AvatarSize = AvatarSizePreset | number;

export type AvatarRole =
  | 'citizen'
  | 'worker'
  | 'politician'
  | 'president'
  | 'judge'
  | 'sheriff'
  | 'police'
  | 'military'
  | 'bank'
  | 'ally'
  | 'rival'
  | 'spouse';

export type AvatarMood = 'neutral' | 'happy' | 'angry' | 'smug' | 'worried' | 'stern';

export type AvatarHairStyle =
  | 'short_fade'
  | 'buzz_cut'
  | 'waves'
  | 'low_afro'
  | 'neat_part'
  | 'clean_shaven'
  | 'elder_cropped'
  | 'braids'
  | 'cornrows'
  | 'locs'
  | 'twists'
  | 'bob_waves'
  | 'afro_puff'
  | 'doek_headwrap'
  | 'short_cut';

export type AvatarFacialHair = 'none' | 'trimmed_beard' | 'goatee' | 'neat_mustache';

export type AvatarEyewear = 'none' | 'gold_rim' | 'tortoise' | 'shades';

export type AvatarFaceShape = 'oval' | 'square' | 'soft';

export interface SkinPalette {
  id: string;
  highlight: string;
  mid: string;
  shadow: string;
  neckShadow: string;
  cheek: string;
  lipUpper: string;
  lipLower: string;
}

export interface HairPalette {
  base: string;
  highlight: string;
  shadow: string;
}

export interface ResolvedAvatarTraits {
  seedKey: string;
  hash: number;
  gender: NpcGender;
  age: number;
  role: AvatarRole;
  mood: AvatarMood;
  wealthTier: AllyWealthTier;
  faceShape: AvatarFaceShape;
  skin: SkinPalette;
  irisColor: string;
  hairStyle: AvatarHairStyle;
  hairPalette: HairPalette;
  facialHair: AvatarFacialHair;
  eyewear: AvatarEyewear;
  hasEarrings: boolean;
  headwrapColor: string;
  headwrapTrim: string;
  casualPrimary: string;
  casualAccent: string;
  suitColor: string;
  suitShade: string;
  tieColor: string;
  partyColor: string;
  bgInner: string;
  bgOuter: string;
  ringColor: string;
  showHeadgear: 'none' | 'police_cap' | 'military_beret' | 'commando_beret' | 'sheriff_cap' | 'judge_wig' | 'hard_hat';
}

export const BOTSWANA_SKIN_PALETTES: readonly SkinPalette[] = [
  {
    id: 'deep_espresso',
    highlight: '#6D3E25',
    mid: '#562E19',
    shadow: '#3D1E0E',
    neckShadow: '#32170A',
    cheek: '#7C3E2A',
    lipUpper: '#432014',
    lipLower: '#6E3A2B',
  },
  {
    id: 'rich_mahogany',
    highlight: '#844C2E',
    mid: '#6B3B21',
    shadow: '#4E2814',
    neckShadow: '#3F1F0F',
    cheek: '#944D36',
    lipUpper: '#52291A',
    lipLower: '#7F4432',
  },
  {
    id: 'warm_umber',
    highlight: '#9C5C38',
    mid: '#824A2A',
    shadow: '#61331A',
    neckShadow: '#512812',
    cheek: '#AD5C42',
    lipUpper: '#603120',
    lipLower: '#91503C',
  },
  {
    id: 'chestnut_bronze',
    highlight: '#B36F46',
    mid: '#975A35',
    shadow: '#734022',
    neckShadow: '#61341A',
    cheek: '#C16D4D',
    lipUpper: '#703A27',
    lipLower: '#A45E48',
  },
  {
    id: 'honey_ochre',
    highlight: '#C78458',
    mid: '#AB6C43',
    shadow: '#854E2B',
    neckShadow: '#703F21',
    cheek: '#CF7A5B',
    lipUpper: '#7C4330',
    lipLower: '#B46A52',
  },
  {
    id: 'golden_caramel',
    highlight: '#D3976A',
    mid: '#B87B50',
    shadow: '#925B36',
    neckShadow: '#7C4B2A',
    cheek: '#DA8A6A',
    lipUpper: '#8A4D38',
    lipLower: '#BF7860',
  },
] as const;

const IRIS_COLORS = ['#2A1810', '#3B2214', '#4A2C18', '#52341D', '#241913'] as const;

const CASUAL_PALETTES = [
  { primary: '#15803D', accent: '#FACC15' },
  { primary: '#1D4ED8', accent: '#BAE6FD' },
  { primary: '#B45309', accent: '#FEF08A' },
  { primary: '#0F766E', accent: '#99F6E4' },
  { primary: '#7C2D12', accent: '#FDBA74' },
  { primary: '#4338CA', accent: '#E0E7FF' },
  { primary: '#BE123C', accent: '#FFE4E6' },
] as const;

const HEADWRAP_PALETTES = [
  { base: '#15803D', trim: '#FACC15' },
  { base: '#B45309', trim: '#FEF08A' },
  { base: '#1D4ED8', trim: '#E0F2FE' },
  { base: '#9F1239', trim: '#FDE68A' },
  { base: '#0F766E', trim: '#FACC15' },
] as const;

const MALE_HAIR_STYLES: readonly AvatarHairStyle[] = [
  'short_fade',
  'buzz_cut',
  'clean_shaven',
  'waves',
  'low_afro',
  'neat_part',
  'short_fade',
  'buzz_cut',
];

const FEMALE_HAIR_STYLES: readonly AvatarHairStyle[] = [
  'braids',
  'cornrows',
  'locs',
  'twists',
  'bob_waves',
  'afro_puff',
  'doek_headwrap',
  'short_cut',
];

const BOTSWANA_MALE_GIVEN_NAMES = new Set([
  'kgosi', 'thabo', 'kabelo', 'tshepo', 'moemedi', 'kagiso', 'thato', 'bakang',
  'tebogo', 'lefa', 'letlhogonolo', 'modise', 'obakeng', 'oteng', 'rre', 'tumelo',
  'kabo', 'sechele', 'seretse', 'mokgweetsi', 'ian', 'festus', 'duma', 'gaborone',
  'maano', 'moabi', 'mothusi', 'refilwe_m', 'thapelo', 'phenyo', 'bonolo_m',
  'gomotsegang_m', 'ketshepile', 'lopang', 'mogomotsi', 'nonofo_m', 'onkgopotse',
  'pule', 'ramotswa', 'seabelo', 'tau', 'thabang', 'tshiamo', 'wame_m', 'david',
  'john', 'peter', 'samuel', 'joseph', 'michael', 'daniel', 'paul', 'james',
  'simon', 'benson', 'charles', 'edward', 'george', 'henry', 'jacob', 'kefa',
  'laurent', 'moses', 'nathan', 'oscar', 'patrick', 'richard', 'stephen', 'thomas',
  'victor', 'william', 'bame', 'boikaego', 'goabaone', 'itireleng', 'katlego_m',
  'kealeboga', 'lebakeng', 'molaodi', 'motsisi', 'mpho_m', 'nyaladzi', 'osego',
  'realeboga', 'tumo', 'tshwaragano', 'gaolatlhe', 'motsepe', 'rapula', 'seth',
  'kb', 'sir', 'mr', 'chief', 'colonel', 'general', 'commander',
]);

const BOTSWANA_FEMALE_GIVEN_NAMES = new Set([
  'boitumelo', 'lerato', 'neo', 'lesego', 'onalenna', 'phatsimo', 'goitseone',
  'oratile', 'kefilwe', 'masego', 'naledi', 'lorato', 'kelebogile', 'botshelo',
  'dintle', 'gaone', 'gorata', 'itsholeng', 'keneilwe', 'lebogang', 'lone',
  'mampho', 'mmabatho', 'mmakgotso', 'mmale', 'modiegi', 'motswadi', 'naniki',
  'nozipho', 'oaitse', 'onthusitse', 'pelonomi', 'precious', 'refilwe', 'sethunya',
  'thandi', 'tsholofelo', 'unity', 'warona', 'tshegofatso', 'bontle', 'changu',
  'dikeledi', 'grace', 'hope', 'joy', 'mary', 'sarah', 'anna', 'ruth', 'esther',
  'elizabeth', 'patience', 'faith', 'mercy', 'blessing', 'beauty', 'charity',
  'dorcas', 'eunice', 'flora', 'gloria', 'helen', 'irene', 'jane', 'karen',
  'linda', 'martha', 'naomi', 'olive', 'prisca', 'rebecca', 'stella', 'veronica',
  'ama', 'kabo_f', 'kgomotso', 'kutlwano', 'makgotso', 'mmatli', 'mpolokeng',
  'nomsa', 'nyathi', 'oabile', 'palesa', 'reabetswe', 'selina', 'taboka',
  'tshireletso', 'zinhle', 'mma', 'mrs', 'ms', 'miss', 'madam',
]);

export function hashAvatarSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Deterministically infers a stable gender from a character's name or ID when
 * a legacy save or generated NPC is missing an explicit `gender` field.
 */
export function inferNpcGender(nameOrSeed?: string, fallbackRole?: AvatarRole): NpcGender {
  const cleaned = (nameOrSeed ?? '').trim();
  if (!cleaned) {
    return fallbackRole === 'judge' || fallbackRole === 'sheriff' ? 'male' : 'male';
  }

  // Strip common honorifics/titles before checking the first given name
  const normalized = cleaned
    .toLowerCase()
    .replace(/\b(hon|dr|prof|kgosi|adv|justice|judge|sheriff|col|gen|brig|maj|capt|lt|sgt|cpl|pvt|wo|supt|insp|const|cmdr|commissioner|deputy|president|vp|mp|councillor|cllr|minister|sir|lord)\b\.?/gi, ' ')
    .replace(/[^a-z\s_-]/g, ' ')
    .trim();

  const tokens = normalized.split(/[\s_-]+/).filter(Boolean);
  for (const tok of tokens) {
    if (BOTSWANA_FEMALE_GIVEN_NAMES.has(tok)) return 'female';
    if (BOTSWANA_MALE_GIVEN_NAMES.has(tok)) return 'male';
  }

  if (fallbackRole === 'judge' || fallbackRole === 'sheriff') return 'male';
  return hashAvatarSeed(cleaned.toLowerCase()) % 2 === 0 ? 'male' : 'female';
}

export function resolveAvatarSizePx(size: AvatarSize = 'lg'): number {
  if (typeof size === 'number') return Math.max(20, Math.round(size));
  if (size === 'sm') return 32;
  if (size === 'md') return 44;
  if (size === 'xl') return 92;
  return 64;
}

export function resolveAvatarRoleFromKind(kind: CharacterKind): AvatarRole {
  if (kind === 'judge') return 'judge';
  if (kind === 'sheriff') return 'sheriff';
  if (kind === 'rival') return 'rival';
  if (kind === 'worker') return 'worker';
  if (kind === 'bank') return 'bank';
  if (kind === 'police') return 'police';
  return 'ally';
}

export function resolveAvatarMoodFromContext(opts: {
  trust?: number;
  affection?: number;
  hasGrudge?: boolean;
  hasDefaulted?: boolean;
  isPlotting?: boolean;
  moodLabel?: string;
}): AvatarMood {
  if (opts.hasGrudge || opts.moodLabel === 'Bitter') return 'angry';
  if (opts.isPlotting || opts.moodLabel === 'Plotting') return 'smug';
  if (opts.hasDefaulted) return 'worried';
  if ((opts.trust ?? 50) >= 72 || (opts.affection ?? 40) >= 70) return 'happy';
  if ((opts.trust ?? 50) <= 26) return 'stern';
  return 'neutral';
}

export interface AvatarTraitOptions {
  seed?: string;
  gender?: NpcGender;
  age?: number;
  role?: AvatarRole;
  mood?: AvatarMood;
  wealthTier?: AllyWealthTier;
  partyColor?: string;
  forceBranch?: ForceBranch;
  forceRankIndex?: number;
  earnedBadges?: ForceBadgeId[];
  office?: OfficeId;
  ringColor?: string;
}

export function resolveAvatarTraits(options: AvatarTraitOptions = {}): ResolvedAvatarTraits {
  const role: AvatarRole =
    options.forceBranch === 'police'
      ? 'police'
      : options.forceBranch === 'military'
      ? 'military'
      : options.role ?? (options.office === 6 ? 'president' : options.office && options.office >= 2 ? 'politician' : 'citizen');

  const seedKey = (options.seed && options.seed.trim()) || `default_${role}`;
  const h = hashAvatarSeed(seedKey);
  const h2 = hashAvatarSeed(`${seedKey}::layer2`);
  const h3 = hashAvatarSeed(`${seedKey}::layer3`);

  const gender: NpcGender =
    options.gender === 'female' || options.gender === 'male'
      ? options.gender
      : inferNpcGender(options.seed, role);

  const age =
    options.age ??
    (role === 'judge'
      ? 58
      : role === 'president'
      ? 52
      : role === 'sheriff'
      ? 44
      : 26 + (h2 % 28));

  const wealthTier: AllyWealthTier =
    options.wealthTier ??
    (role === 'president' || role === 'bank'
      ? 'Tycoon'
      : role === 'politician' || role === 'judge'
      ? 'Wealthy'
      : 'Comfortable');

  const mood: AvatarMood = options.mood ?? 'neutral';

  const skin = BOTSWANA_SKIN_PALETTES[h % BOTSWANA_SKIN_PALETTES.length];
  const irisColor = IRIS_COLORS[h2 % IRIS_COLORS.length];

  const faceShapes: AvatarFaceShape[] = ['oval', 'square', 'soft'];
  const faceShape: AvatarFaceShape =
    gender === 'female' && h3 % 3 === 1 ? 'soft' : faceShapes[(h >>> 3) % faceShapes.length];

  const isElder = age >= 56;
  const hairPool = gender === 'female' ? FEMALE_HAIR_STYLES : MALE_HAIR_STYLES;
  let hairStyle: AvatarHairStyle = hairPool[(h2 >>> 2) % hairPool.length];
  if (isElder && gender === 'male' && h3 % 3 === 0) {
    hairStyle = 'elder_cropped';
  }
  if (role === 'judge') {
    hairStyle = gender === 'female' ? 'short_cut' : 'elder_cropped';
  }

  const hairPalette: HairPalette = isElder || role === 'judge'
    ? {
        base: h3 % 2 === 0 ? '#334155' : '#475569',
        highlight: '#CBD5E1',
        shadow: '#1E293B',
      }
    : {
        base: '#171717',
        highlight: '#3F3F46',
        shadow: '#09090B',
      };

  // STRICT GENDER MATCH: zero facial hair for females ever
  let facialHair: AvatarFacialHair = 'none';
  if (gender === 'male' && role !== 'judge' && (h3 % 10) < 5) {
    const fChoices: AvatarFacialHair[] = ['trimmed_beard', 'goatee', 'neat_mustache', 'trimmed_beard'];
    facialHair = fChoices[(h2 >>> 5) % fChoices.length];
  }

  let eyewear: AvatarEyewear = 'none';
  if (role === 'judge' || role === 'bank') {
    eyewear = 'gold_rim';
  } else if (role === 'sheriff') {
    eyewear = 'shades';
  } else if (wealthTier === 'Tycoon' && (role === 'ally' || role === 'politician' || role === 'spouse')) {
    eyewear = h3 % 2 === 0 ? 'gold_rim' : 'shades';
  } else if (isElder && h2 % 2 === 0) {
    eyewear = 'tortoise';
  } else if (h3 % 7 === 0) {
    eyewear = 'tortoise';
  }

  // STRICT GENDER MATCH: earrings for females only (never males)
  const hasEarrings =
    gender === 'female' &&
    role !== 'military' &&
    role !== 'police' &&
    role !== 'judge';

  const hw = HEADWRAP_PALETTES[h2 % HEADWRAP_PALETTES.length];
  const casual = CASUAL_PALETTES[h3 % CASUAL_PALETTES.length];

  const partyColor =
    options.partyColor ??
    (role === 'rival'
      ? '#DC2626'
      : role === 'president'
      ? '#15803D'
      : '#2563EB');

  let suitColor = '#1E293B';
  let suitShade = '#0F172A';
  let tieColor = partyColor;
  if (role === 'president') {
    suitColor = '#14532D';
    suitShade = '#0B331B';
    tieColor = '#FACC15';
  } else if (role === 'bank') {
    suitColor = '#1E293B';
    suitShade = '#0F172A';
    tieColor = '#15803D';
  } else if (role === 'ally' || role === 'spouse') {
    if (wealthTier === 'Tycoon') {
      suitColor = '#111827';
      suitShade = '#030712';
      tieColor = '#FACC15';
    } else if (wealthTier === 'Wealthy') {
      suitColor = '#14532D';
      suitShade = '#064E3B';
      tieColor = '#FACC15';
    } else if (wealthTier === 'Comfortable') {
      suitColor = '#1E3A8A';
      suitShade = '#172554';
      tieColor = '#93C5FD';
    } else {
      suitColor = '#475569';
      suitShade = '#334155';
      tieColor = '#CBD5E1';
    }
  } else if (role === 'politician') {
    suitColor = h % 2 === 0 ? '#1E293B' : '#1F2937';
    suitShade = '#0F172A';
    tieColor = partyColor;
  } else if (role === 'rival') {
    suitColor = '#1E293B';
    suitShade = '#090D16';
    tieColor = partyColor || '#DC2626';
  }

  let bgInner = '#ECFDF5';
  let bgOuter = '#D1FAE5';
  let ringColor = options.ringColor ?? '#15803D';

  if (role === 'president') {
    bgInner = '#FEF9C3';
    bgOuter = '#166534';
    ringColor = options.ringColor ?? '#FACC15';
  } else if (role === 'police') {
    bgInner = '#DBEAFE';
    bgOuter = '#1E3A8A';
    ringColor = options.ringColor ?? '#60A5FA';
  } else if (role === 'military') {
    bgInner = '#ECFCCB';
    bgOuter = '#365314';
    ringColor = options.ringColor ?? '#FACC15';
  } else if (role === 'judge') {
    bgInner = '#334155';
    bgOuter = '#0F172A';
    ringColor = options.ringColor ?? '#FACC15';
  } else if (role === 'sheriff') {
    bgInner = '#166534';
    bgOuter = '#052E16';
    ringColor = options.ringColor ?? '#FACC15';
  } else if (role === 'bank') {
    bgInner = '#1E293B';
    bgOuter = '#090D16';
    ringColor = options.ringColor ?? '#FACC15';
  } else if (role === 'rival') {
    bgInner = '#FEE2E2';
    bgOuter = '#7F1D1D';
    ringColor = options.ringColor ?? partyColor;
  } else if (role === 'worker') {
    bgInner = '#FEF3C7';
    bgOuter = '#D97706';
    ringColor = options.ringColor ?? '#F59E0B';
  } else if (role === 'politician') {
    bgInner = '#E0F2FE';
    bgOuter = '#1E3A8A';
    ringColor = options.ringColor ?? partyColor;
  } else if (role === 'ally' || role === 'spouse') {
    bgInner = wealthTier === 'Tycoon' ? '#FEF3C7' : '#ECFDF5';
    bgOuter = wealthTier === 'Tycoon' ? '#1E293B' : '#065F46';
    ringColor =
      options.ringColor ??
      (wealthTier === 'Tycoon'
        ? '#FACC15'
        : wealthTier === 'Wealthy'
        ? '#15803D'
        : wealthTier === 'Comfortable'
        ? '#2563EB'
        : '#64748B');
  }

  const earnedBadges = options.earnedBadges ?? [];
  let showHeadgear: ResolvedAvatarTraits['showHeadgear'] = 'none';
  if (role === 'police') {
    showHeadgear = 'police_cap';
  } else if (role === 'military') {
    showHeadgear = earnedBadges.includes('commando_beret')
      ? 'commando_beret'
      : 'military_beret';
  } else if (role === 'sheriff') {
    showHeadgear = 'sheriff_cap';
  } else if (role === 'judge') {
    showHeadgear = 'judge_wig';
  } else if (role === 'worker') {
    showHeadgear = 'hard_hat';
  }

  return {
    seedKey,
    hash: h,
    gender,
    age,
    role,
    mood,
    wealthTier,
    faceShape,
    skin,
    irisColor,
    hairStyle,
    hairPalette,
    facialHair,
    eyewear,
    hasEarrings,
    headwrapColor: hw.base,
    headwrapTrim: hw.trim,
    casualPrimary: casual.primary,
    casualAccent: casual.accent,
    suitColor,
    suitShade,
    tieColor,
    partyColor,
    bgInner,
    bgOuter,
    ringColor,
    showHeadgear,
  };
}
