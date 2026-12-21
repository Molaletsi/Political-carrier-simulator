import { pickDialogueForState } from '../data/characterDialogues';
import { maybePublishPlayerStory } from './chronicleSystem';
import { getBadgePrestigeSummary } from './forceCareers';
import { getPrimaryOwnedHousingSpec } from './housingSystems';
import {
  getActiveShowroomVehicleSpec,
  getPrimaryShowroomEstateSpec,
  getShowroomVehicleSpec,
} from './showroomAssets';
import type {
  ActiveAffairRecord,
  BusinessSectorId,
  ChronicleArticle,
  FacebookPost,
  GameState,
  HiredEmployee,
  LifeLogEntry,
  NpcGender,
  NpcRelationshipStatus,
  PhoneCallLogEntry,
  RumorItem,
  SocialNpc,
  SocialNpcArchetype,
  WeddingTierId,
  WorkerRole,
} from '../types/game';

export type PeopleRng = () => number;

export type PartyVenueId = 'braai' | 'club' | 'concert' | 'vip_lounge';

export interface PartyVenueSpec {
  id: PartyVenueId;
  label: string;
  cost: number;
  popularityGain: number;
  recognitionGain: number;
  affectionGain: number;
  trustGain: number;
  stressGain: number;
  gossipChance: number;
  description: string;
}

export const PARTY_VENUES: PartyVenueSpec[] = [
  {
    id: 'braai',
    label: 'Township Braai',
    cost: 450,
    popularityGain: 2,
    recognitionGain: 2,
    affectionGain: 6,
    trustGain: 5,
    stressGain: 2,
    gossipChance: 0.08,
    description: 'Low-key backyard gathering with locals and friends.',
  },
  {
    id: 'club',
    label: 'Nightclub Table',
    cost: 1800,
    popularityGain: 4,
    recognitionGain: 4,
    affectionGain: 9,
    trustGain: 3,
    stressGain: 6,
    gossipChance: 0.24,
    description: 'DJ sets, photos on phones, fast buzz around town.',
  },
  {
    id: 'concert',
    label: 'Music Festival Show',
    cost: 3600,
    popularityGain: 6,
    recognitionGain: 6,
    affectionGain: 12,
    trustGain: 4,
    stressGain: 5,
    gossipChance: 0.28,
    description: 'Huge crowd visibility alongside artists and promoters.',
  },
  {
    id: 'vip_lounge',
    label: 'VIP Lounge Bottle Service',
    cost: 7500,
    popularityGain: 8,
    recognitionGain: 7,
    affectionGain: 15,
    trustGain: 6,
    stressGain: 8,
    gossipChance: 0.42,
    description: 'Elite socialites and tycoons — major clout, tabloid risk.',
  },
];

export interface WeddingTierSpec {
  id: WeddingTierId;
  label: string;
  baseCost: number;
  happinessStart: number;
  popularityGain: number;
  description: string;
}

export const WEDDING_TIERS: WeddingTierSpec[] = [
  {
    id: 'traditional',
    label: 'Traditional Lobola & Tent',
    baseCost: 45000,
    happinessStart: 80,
    popularityGain: 4,
    description: 'Family elders, cattle/lobola negotiations & village courtyard feast.',
  },
  {
    id: 'classic',
    label: 'Classic Lobola & Hall Reception',
    baseCost: 95000,
    happinessStart: 90,
    popularityGain: 8,
    description: 'Full lobola, decorated banquet hall, live band & 250 guests.',
  },
  {
    id: 'royal',
    label: 'Royal Grand Wedding',
    baseCost: 175000,
    happinessStart: 98,
    popularityGain: 14,
    description: 'High-profile marquee celebration attended by VIPs, ministers & press.',
  },
];

export function getWeddingCost(npc: SocialNpc, tier: WeddingTierId): number {
  const spec = WEDDING_TIERS.find((t) => t.id === tier) ?? WEDDING_TIERS[0];
  const statusMult = npc.wealthStandards >= 80 ? 1.45 : npc.wealthStandards >= 60 ? 1.2 : 1;
  return Math.round(spec.baseCost * statusMult);
}

const ROTATE_FIRST = [
  'Boitumelo', 'Kagiso', 'Goitseone', 'Phenyo', 'Lerato', 'Tshepo', 'Oatile', 'Tlotlo',
  'Amantle', 'Rethabile', 'Lesedi', 'Kelebogile', 'Gorata', 'Tumi', 'Kabelo', 'Mpho',
  'Katlego', 'Oratile', 'Bontle', 'Khumo', 'Thabo', 'Gomolemo', 'Itumeleng', 'Ponego',
  'Refilwe', 'Masego', 'Keabetswe', 'Letlotlo', 'Botho', 'Koketso', 'Ontiretse', 'Dineo',
];
const ROTATE_LAST = [
  'Mogae', 'Masire', 'Kebonang', 'Motsumi', 'Kgosiemang', 'Dintwa', 'Seleka', 'Naledi',
  'Phiri', 'Rampa', 'Tau', 'Moeng', 'Molefe', 'Khumalo', 'Moyo', 'Nkosi',
  'Gaolathe', 'Morake', 'Sebego', 'Mothibi', 'Tlou', 'Setlhare', 'Letsatsi', 'Rantao',
  'Modise', 'Kgosi', 'Sechele', 'Motlhagodi', 'Radibe', 'Moroka', 'Dikgang', 'Mokalake',
];
const ROTATE_TOWNS = ['Gaborone', 'Francistown', 'Maun', 'Serowe', 'Palapye', 'Lobatse', 'Kanye', 'Broadhurst', 'Phakalane', 'Molepolole', 'Mahalapye', 'Kasane'];
const ROTATE_PARTIES = ['BDP', 'BNF', 'BCP', 'AP'];

const TARGET_CITIZEN_POOL = 44;
const TARGET_POLITICIAN_POOL = 20;
const MAX_CASUAL_CITIZEN_AGE = 78;
const MAX_CASUAL_POLITICIAN_AGE = 74;
const MAX_ALLY_LIFESPAN = 90;

function clamp(n: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, n));
}

function fmt(n: number): string {
  return `P${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
}

function mkLog(
  age: number,
  year: number,
  category: LifeLogEntry['category'],
  headline: string,
  detail: string
): LifeLogEntry {
  return {
    id: `log_${year}_${Math.random().toString(36).slice(2, 9)}`,
    age,
    year,
    category,
    headline,
    detail,
  };
}

function mkRumor(
  year: number,
  text: string,
  sentiment: RumorItem['sentiment'],
  rng: PeopleRng = Math.random
): RumorItem {
  const handles = ['@GabsNightlife', '@BotsTea', '@KgosiBuzz', '@CivicPulse', '@MaitengweChat'];
  return {
    id: `rum_${year}_${Math.random().toString(36).slice(2, 9)}`,
    handle: handles[Math.floor(rng() * handles.length)] ?? '@CivicPulse',
    channel: rng() < 0.6 ? 'WhatsApp Group' : 'CivicPulse',
    text,
    sentiment,
    year,
  };
}

export function shouldPromoteToAlly(npc: SocialNpc): boolean {
  return Boolean(
    npc.isAlly ||
      npc.trust >= 62 ||
      npc.affection >= 65 ||
      npc.hiredAsAide ||
      npc.hiredCompanyId ||
      npc.relationshipType === 'dating' ||
      npc.relationshipType === 'partner' ||
      npc.relationshipType === 'spouse'
  );
}

export interface PeoplePools {
  citizens: SocialNpc[];
  politicians: SocialNpc[];
  people: SocialNpc[];
}

const FEMALE_BOTSWANA_FIRST = new Set([
  'boitumelo', 'goitseone', 'lerato', 'amantle', 'rethabile', 'lesedi', 'kelebogile',
  'gorata', 'bontle', 'palesa', 'lorato', 'neo', 'refilwe', 'masego', 'keabetswe',
  'dineo', 'tebogo', 'onkarabile', 'bame', 'oatile', 'mpho', 'katlego', 'oratile',
  'tumelo', 'naledi', 'keneilwe', 'tshegofatso',
]);

const SPOUSE_MALE_FIRST = ['Kagiso', 'Thabo', 'Phenyo', 'Tshepo', 'Kabelo', 'Botho', 'Oatile', 'Modise', 'Tlotlo', 'Tumi'];
const SPOUSE_FEMALE_FIRST = ['Amantle', 'Lesedi', 'Lerato', 'Masego', 'Palesa', 'Dineo', 'Refilwe', 'Bontle', 'Gorata', 'Keabetswe'];

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function inferNpcGender(name: string, id = ''): NpcGender {
  const cleaned = name.replace(/^(Hon\.|Cllr\.|Dr\.|Rev\.|Prof\.)\s+/i, '').trim();
  const first = (cleaned.split(/\s+/)[0] ?? '').toLowerCase();
  if (FEMALE_BOTSWANA_FIRST.has(first)) return 'female';
  if (
    first === 'kagiso' ||
    first === 'phenyo' ||
    first === 'tshepo' ||
    first === 'kabelo' ||
    first === 'thabo' ||
    first === 'modise' ||
    first === 'boiki' ||
    first === 'dumisani' ||
    first === 'omoditse' ||
    first === 'kago' ||
    first === 'thato' ||
    first === 'tlotlo'
  ) {
    return 'male';
  }
  return hashSeed(`${id}:${name}`) % 2 === 0 ? 'female' : 'male';
}

export function generateBotswanaPhoneNumber(seedStr: string): string {
  const h = hashSeed(seedStr);
  const prefixes = ['71', '72', '74', '75', '76'];
  const prefix = prefixes[h % prefixes.length] ?? '71';
  const mid = String(100 + ((h >>> 4) % 900));
  const tail = String(100 + ((h >>> 14) % 900));
  return `${prefix} ${mid} ${tail}`;
}

function generateDeterministicSpouseName(gender: NpcGender, fullName: string, seedStr: string): string {
  const h = hashSeed(`spouse:${seedStr}:${fullName}`);
  const firstPool = gender === 'female' ? SPOUSE_MALE_FIRST : SPOUSE_FEMALE_FIRST;
  const first = firstPool[h % firstPool.length] ?? 'Kagiso';
  const parts = fullName.trim().split(/\s+/);
  const last = parts.length > 1 ? parts[parts.length - 1] : (ROTATE_LAST[h % ROTATE_LAST.length] ?? 'Molefe');
  return `${first} ${last}`;
}

const SIGNATURE_STATUS_PRESETS: Record<string, NpcRelationshipStatus> = {
  npc_social_thato: 'single',
  npc_social_kago: 'single',
  npc_social_neo: 'in_relationship',
  npc_social_bame: 'married',
  npc_social_lorato: 'single',
  npc_social_omod: 'married',
  npc_social_palesa: 'single',
  npc_social_dumi: 'married',
  npc_pol_tebogo: 'single',
  npc_pol_onkarabile: 'in_relationship',
  npc_pol_modise: 'married',
  npc_pol_boiki: 'married',
};

export function normalizeNpcDemographics(npc: SocialNpc): SocialNpc {
  const gender: NpcGender = npc.gender ?? inferNpcGender(npc.name, npc.id);
  const h = hashSeed(`rel:${npc.id}:${npc.name}`);
  let relationshipStatus: NpcRelationshipStatus = npc.relationshipStatus ?? SIGNATURE_STATUS_PRESETS[npc.id] ?? (() => {
    if (npc.relationshipType === 'spouse') return 'single';
    const mod = h % 100;
    if (npc.age >= 30 && mod < 30) return 'married';
    if (mod < 54) return 'single';
    if (mod < 77) return 'in_relationship';
    return 'married';
  })();
  if (npc.relationshipType === 'spouse') {
    relationshipStatus = 'married';
  }
  const spouseName =
    relationshipStatus === 'married'
      ? npc.spouseName ?? generateDeterministicSpouseName(gender, npc.name, npc.id)
      : null;
  const phoneNumber = npc.phoneNumber ?? generateBotswanaPhoneNumber(`${npc.id}:${npc.name}`);
  return {
    ...npc,
    gender,
    relationshipStatus,
    spouseName,
    phoneNumber,
  };
}

function normalizeCitizenNpc(npc: SocialNpc): SocialNpc {
  return normalizeNpcDemographics({
    ...npc,
    roleType: 'citizen',
    directoryCategory: 'citizen',
  });
}

function normalizePoliticianNpc(npc: SocialNpc): SocialNpc {
  return normalizeNpcDemographics({
    ...npc,
    roleType: 'politician',
    directoryCategory: 'politician',
  });
}

/**
 * Ensures citizens[] and politicians[] are completely disjoint arrays with
 * zero shared object references, zero overlapping IDs, and guaranteed roleType flags.
 */
export function syncPeoplePools(
  rawCitizens: SocialNpc[],
  rawPoliticians: SocialNpc[]
): PeoplePools {
  const polIds = new Set<string>();
  const politicians: SocialNpc[] = [];
  for (const raw of rawPoliticians) {
    if (polIds.has(raw.id)) continue;
    polIds.add(raw.id);
    politicians.push(normalizePoliticianNpc(raw));
  }
  const citIds = new Set<string>();
  const citizens: SocialNpc[] = [];
  for (const raw of rawCitizens) {
    if (polIds.has(raw.id) || citIds.has(raw.id)) continue;
    citIds.add(raw.id);
    citizens.push(normalizeCitizenNpc(raw));
  }
  return {
    citizens,
    politicians,
    people: [...citizens, ...politicians],
  };
}

export function getCitizensPool(state: GameState): SocialNpc[] {
  if (Array.isArray(state.citizens)) {
    return state.citizens.filter(
      (p) => (p.roleType ?? p.directoryCategory ?? 'citizen') === 'citizen'
    );
  }
  return (state.people ?? []).filter(
    (p) => (p.roleType ?? p.directoryCategory ?? 'citizen') === 'citizen'
  );
}

export function getPoliticiansPool(state: GameState): SocialNpc[] {
  if (Array.isArray(state.politicians)) {
    return state.politicians.filter(
      (p) => (p.roleType ?? p.directoryCategory) === 'politician'
    );
  }
  return (state.people ?? []).filter(
    (p) => (p.roleType ?? p.directoryCategory) === 'politician'
  );
}

/**
 * Runtime safety guard: blocks dating, proposing, or marrying any politician,
 * named local/ward/MP rival, active primary contender, or party leadership figure.
 */
export function isRestrictedFromRomance(
  state: GameState,
  npc: SocialNpc
): { blocked: boolean; reason?: string } {
  if (npc.roleType === 'politician' || npc.directoryCategory === 'politician') {
    return {
      blocked: true,
      reason: `${npc.name} is a political figure — politicians cannot be dated or married.`,
    };
  }
  const politicians = getPoliticiansPool(state);
  if (politicians.some((p) => p.id === npc.id)) {
    return {
      blocked: true,
      reason: `${npc.name} is listed in the Politicians directory — dating/marriage is blocked.`,
    };
  }
  const normName = npc.name.trim().toLowerCase();
  const localRivals = state.wardCampaign?.localRivals ?? [];
  if (
    localRivals.some(
      (r) =>
        r.sourcePersonId === npc.id ||
        r.id === npc.id ||
        r.name.trim().toLowerCase() === normName
    )
  ) {
    return {
      blocked: true,
      reason: `${npc.name} is a named political rival — you cannot date or marry a rival.`,
    };
  }
  if (
    state.activeModal?.type === 'primary_election' &&
    state.activeModal.primary.candidates.some(
      (c) =>
        c.id !== 'player' &&
        (c.id === npc.id || c.name.trim().toLowerCase() === normName)
    )
  ) {
    return {
      blocked: true,
      reason: `${npc.name} is a party primary contender — romance is disabled.`,
    };
  }
  if (
    (state.personnel ?? []).some(
      (p) => p.id === npc.id || p.name.trim().toLowerCase() === normName
    )
  ) {
    return {
      blocked: true,
      reason: `${npc.name} is an active/retired state or party figure — romance is disabled.`,
    };
  }
  const partyStructures = state.partyStructures;
  if (partyStructures) {
    const leadershipNames = new Set<string>();
    const leadershipIds = new Set<string>();
    Object.values(partyStructures).forEach((slots) => {
      if (!Array.isArray(slots)) return;
      slots.forEach((slot) => {
        if (!slot || slot.isPlayer) return;
        if (slot.npcId) leadershipIds.add(slot.npcId);
        if (slot.holderName) leadershipNames.add(slot.holderName.trim().toLowerCase());
      });
    });
    if (leadershipIds.has(npc.id) || leadershipNames.has(normName)) {
      return {
        blocked: true,
        reason: `${npc.name} sits in party leadership — romance is disabled.`,
      };
    }
  }
  return { blocked: false };
}

export function generateInitialPools(
  homeTown = 'Gaborone',
  rng: PeopleRng = Math.random,
  baseYear = 2026,
  freshCohortOnly = false
): PeoplePools {
  const signatureCast: SocialNpc[] = freshCohortOnly
    ? []
    : [
    // --- CITIZENS (Allies starts strictly EMPTY!) ---
    {
      id: 'npc_social_thato',
      name: 'Thato Molefe',
      archetype: 'Influencer',
      roleTitle: 'Lifestyle Content Creator',
      age: 24,
      town: homeTown,
      relationshipType: 'acquaintance',
      directoryCategory: 'citizen',
      isAlly: false,
      affection: 32,
      trust: 28,
      popularity: 84,
      looks: 89,
      wealthStandards: 78,
      expectedSalary: 28000,
      bio: '400k followers across town; loves luxury rides, VIP tables, and trending appearances.',
    },
    {
      id: 'npc_social_kago',
      name: 'Kago Motsumi',
      archetype: 'Artist',
      roleTitle: 'Amapiano DJ & Producer',
      age: 27,
      town: homeTown,
      relationshipType: 'acquaintance',
      directoryCategory: 'citizen',
      isAlly: false,
      affection: 40,
      trust: 36,
      popularity: 79,
      looks: 76,
      wealthStandards: 52,
      expectedSalary: 22000,
      bio: 'Packs out weekend shows and can turn any rally or braai into a headline crowd.',
    },
    {
      id: 'npc_social_neo',
      name: 'Neo Kgosiemang',
      archetype: 'Socialite',
      roleTitle: 'Boutique Gallery Host',
      age: 26,
      town: 'Phakalane',
      relationshipType: 'acquaintance',
      directoryCategory: 'citizen',
      isAlly: false,
      affection: 24,
      trust: 25,
      popularity: 82,
      looks: 92,
      wealthStandards: 88,
      expectedSalary: 35000,
      bio: 'Well-connected in elite suburbs; rarely entertains suitors without real assets.',
    },
    {
      id: 'npc_social_bame',
      name: 'Bame Dintwa',
      archetype: 'Professional',
      roleTitle: 'Chartered Accountant',
      age: 31,
      town: homeTown,
      relationshipType: 'acquaintance',
      directoryCategory: 'citizen',
      isAlly: false,
      affection: 38,
      trust: 50,
      popularity: 42,
      looks: 71,
      wealthStandards: 58,
      sectorFit: 'construction',
      workerRoleFit: 'accountants',
      expectedSalary: 38000,
      bio: 'Sharp auditor who keeps tender books airtight and dislikes flashy reckless spending.',
    },
    {
      id: 'npc_social_lorato',
      name: 'Lorato Naledi',
      archetype: 'Businessperson',
      roleTitle: 'Logistics Fleet Broker',
      age: 33,
      town: 'Francistown',
      relationshipType: 'acquaintance',
      directoryCategory: 'citizen',
      isAlly: false,
      affection: 35,
      trust: 45,
      popularity: 58,
      looks: 79,
      wealthStandards: 70,
      sectorFit: 'transport',
      workerRoleFit: 'fleet_managers',
      expectedSalary: 46000,
      bio: 'Runs cross-border freight links and has an eye for ambitious company owners.',
    },
    {
      id: 'npc_social_omod',
      name: 'Omoditse Rampa',
      archetype: 'Professional',
      roleTitle: 'Civil Site Foreman',
      age: 38,
      town: homeTown,
      relationshipType: 'acquaintance',
      directoryCategory: 'citizen',
      isAlly: false,
      affection: 40,
      trust: 52,
      popularity: 36,
      looks: 62,
      wealthStandards: 34,
      sectorFit: 'construction',
      workerRoleFit: 'site_foremen',
      expectedSalary: 42000,
      bio: 'Veteran builder who brings projects home ahead of deadline with zero shortcuts.',
    },
    {
      id: 'npc_social_palesa',
      name: 'Palesa Moeng',
      archetype: 'Artist',
      roleTitle: 'Afro-Soul Vocalist',
      age: 24,
      town: homeTown,
      relationshipType: 'acquaintance',
      directoryCategory: 'citizen',
      isAlly: false,
      affection: 48,
      trust: 44,
      popularity: 70,
      looks: 84,
      wealthStandards: 48,
      expectedSalary: 20000,
      bio: 'Warm local star who values authenticity, humor, and genuine community work.',
    },
    {
      id: 'npc_social_dumi',
      name: 'Dumisani Ncube',
      archetype: 'Businessperson',
      roleTitle: 'Private Security Supervisor',
      age: 36,
      town: 'Broadhurst',
      relationshipType: 'acquaintance',
      directoryCategory: 'citizen',
      isAlly: false,
      affection: 38,
      trust: 50,
      popularity: 45,
      looks: 66,
      wealthStandards: 40,
      sectorFit: 'security',
      workerRoleFit: 'ops_director',
      expectedSalary: 44000,
      bio: 'Ex-sergeant trusted by commercial depots and VIP convoys alike.',
    },
    // --- POLITICIANS ---
    {
      id: 'npc_pol_tebogo',
      name: 'Tebogo Seleka',
      archetype: 'Party Activist',
      roleTitle: 'Ward Youth Mobilizer',
      age: 25,
      town: homeTown,
      relationshipType: 'acquaintance',
      directoryCategory: 'politician',
      isAlly: false,
      officeLabel: 'Branch Secretary',
      partyCode: 'BDP',
      affection: 44,
      trust: 48,
      popularity: 64,
      looks: 68,
      wealthStandards: 26,
      expectedSalary: 14000,
      bio: 'Knows every committee chair and community elder on a first-name basis.',
    },
    {
      id: 'npc_pol_onkarabile',
      name: 'Onkarabile Phiri',
      archetype: 'Party Activist',
      roleTitle: 'Digital Campaign Strategist',
      age: 27,
      town: homeTown,
      relationshipType: 'acquaintance',
      directoryCategory: 'politician',
      isAlly: false,
      officeLabel: 'Campaign Strategist',
      partyCode: 'BCP',
      affection: 38,
      trust: 46,
      popularity: 55,
      looks: 73,
      wealthStandards: 42,
      expectedSalary: 19000,
      bio: 'Sharp WhatsApp & social strategist ready to run ground campaigns.',
    },
    {
      id: 'npc_pol_modise',
      name: 'Hon. Modise Gaolathe',
      archetype: 'Businessperson',
      roleTitle: 'Sitting MP · Public Accounts',
      age: 48,
      town: 'Gaborone',
      relationshipType: 'acquaintance',
      directoryCategory: 'politician',
      isAlly: false,
      officeLabel: 'Member of Parliament',
      partyCode: 'BNF',
      affection: 22,
      trust: 30,
      popularity: 74,
      looks: 60,
      wealthStandards: 72,
      expectedSalary: 68000,
      bio: 'Influential lawmaker eyeing cabinet promotion and donor alliances.',
    },
    {
      id: 'npc_pol_boiki',
      name: 'Cllr. Boiki Setlhomo',
      archetype: 'Party Activist',
      roleTitle: 'Senior City Councillor',
      age: 42,
      town: 'Francistown',
      relationshipType: 'acquaintance',
      directoryCategory: 'politician',
      isAlly: false,
      officeLabel: 'Councillor',
      partyCode: 'AP',
      affection: 28,
      trust: 34,
      popularity: 58,
      looks: 56,
      wealthStandards: 50,
      expectedSalary: 42000,
      bio: 'Popular municipal powerbroker who shapes district development contracts.',
    },
  ];

  const existingNames = new Set(signatureCast.map((p) => p.name));
  const signatureCitizens = signatureCast
    .filter((p) => p.directoryCategory !== 'politician')
    .map(normalizeCitizenNpc);
  const signaturePoliticians = signatureCast
    .filter((p) => p.directoryCategory === 'politician')
    .map(normalizePoliticianNpc);

  const extraCitizens: SocialNpc[] = [];
  for (let i = 0; i < Math.max(0, TARGET_CITIZEN_POOL - signatureCitizens.length); i++) {
    const npc = generateFreshSocialNpc('citizen', baseYear, i + 1, rng, existingNames);
    existingNames.add(npc.name);
    extraCitizens.push(npc);
  }

  const extraPoliticians: SocialNpc[] = [];
  for (let i = 0; i < Math.max(0, TARGET_POLITICIAN_POOL - signaturePoliticians.length); i++) {
    const npc = generateFreshSocialNpc('politician', baseYear, i + 1, rng, existingNames);
    existingNames.add(npc.name);
    extraPoliticians.push(npc);
  }

  return syncPeoplePools(
    [...signatureCitizens, ...extraCitizens],
    [...signaturePoliticians, ...extraPoliticians]
  );
}

export function generateInitialPeople(
  homeTown = 'Gaborone',
  rng: PeopleRng = Math.random,
  baseYear = 2026,
  freshCohortOnly = false
): SocialNpc[] {
  return generateInitialPools(homeTown, rng, baseYear, freshCohortOnly).people;
}

function generateFreshSocialNpc(
  category: 'citizen' | 'politician',
  year: number,
  idx: number,
  rng: PeopleRng = Math.random,
  usedNames?: Set<string>
): SocialNpc {
  let fn = ROTATE_FIRST[Math.floor(rng() * ROTATE_FIRST.length)] ?? 'Kagiso';
  let ln = ROTATE_LAST[Math.floor(rng() * ROTATE_LAST.length)] ?? 'Motsumi';
  if (usedNames) {
    for (let attempt = 0; attempt < 8; attempt++) {
      const candidate = `${fn} ${ln}`;
      if (!usedNames.has(candidate)) break;
      fn = ROTATE_FIRST[Math.floor(rng() * ROTATE_FIRST.length)] ?? 'Kagiso';
      ln = ROTATE_LAST[Math.floor(rng() * ROTATE_LAST.length)] ?? 'Motsumi';
    }
  }
  const town = ROTATE_TOWNS[Math.floor(rng() * ROTATE_TOWNS.length)] ?? 'Gaborone';

  const fullName = `${fn} ${ln}`;
  const npcId =
    category === 'politician'
      ? `npc_pol_${year}_${idx}_${Math.floor(rng() * 99999)}`
      : `npc_cit_${year}_${idx}_${Math.floor(rng() * 99999)}`;
  const gender = inferNpcGender(fullName, npcId);
  const relRoll = rng();
  const relationshipStatus: NpcRelationshipStatus =
    relRoll < 0.55 ? 'single' : relRoll < 0.78 ? 'in_relationship' : 'married';
  const spouseName =
    relationshipStatus === 'married'
      ? generateDeterministicSpouseName(gender, fullName, npcId)
      : null;
  const phoneNumber = generateBotswanaPhoneNumber(`${npcId}:${fullName}`);

  if (category === 'politician') {
    const partyCode = ROTATE_PARTIES[Math.floor(rng() * ROTATE_PARTIES.length)] ?? 'BDP';
    const roles = [
      { title: 'Ward Councillor', office: 'Councillor' },
      { title: 'Parliamentary Aspirant', office: 'Contender' },
      { title: 'Youth League Chair', office: 'Youth Chair' },
      { title: 'Deputy Minister', office: 'Cabinet' },
      { title: 'Branch Organizer', office: 'Branch Sec' },
      { title: 'Regional Whip', office: 'Whip' },
    ];
    const pickRole = roles[Math.floor(rng() * roles.length)] ?? roles[0];
    return {
      id: npcId,
      name: fullName,
      archetype: 'Party Activist',
      roleTitle: `${pickRole.title} (${partyCode})`,
      officeLabel: pickRole.office,
      partyCode,
      age: 25 + Math.floor(rng() * 27),
      town,
      gender,
      relationshipStatus,
      spouseName,
      phoneNumber,
      relationshipType: 'acquaintance',
      roleType: 'politician',
      directoryCategory: 'politician',
      isAlly: false,
      affection: 20 + Math.floor(rng() * 22),
      trust: 22 + Math.floor(rng() * 22),
      popularity: 45 + Math.floor(rng() * 40),
      looks: 52 + Math.floor(rng() * 32),
      wealthStandards: 38 + Math.floor(rng() * 44),
      expectedSalary: 22000 + Math.floor(rng() * 38000),
      bio: `Active on the ${town} political scene organizing for ${partyCode}.`,
    };
  }

  const citizenProfiles: Array<{
    archetype: SocialNpcArchetype;
    roleTitle: string;
    minAge: number;
    ageSpan: number;
    sectorFit?: BusinessSectorId;
    workerRoleFit?: WorkerRole;
  }> = [
    { archetype: 'Professional', roleTitle: 'Primary School Teacher', minAge: 23, ageSpan: 26 },
    { archetype: 'Professional', roleTitle: 'Registered Nurse', minAge: 23, ageSpan: 25 },
    { archetype: 'Professional', roleTitle: 'Diamond Mine Technician', minAge: 24, ageSpan: 24, sectorFit: 'construction', workerRoleFit: 'site_foremen' },
    { archetype: 'Businessperson', roleTitle: 'Small Business Owner', minAge: 26, ageSpan: 28, sectorFit: 'warehouse', workerRoleFit: 'warehouse_managers' },
    { archetype: 'Professional', roleTitle: 'University Student', minAge: 19, ageSpan: 7 },
    { archetype: 'Businessperson', roleTitle: 'Cattle & Crop Farmer', minAge: 27, ageSpan: 34, sectorFit: 'farming', workerRoleFit: 'farm_managers' },
    { archetype: 'Professional', roleTitle: 'Retired Civil Servant', minAge: 56, ageSpan: 9 },
    { archetype: 'Artist', roleTitle: 'Musician & Event Host', minAge: 21, ageSpan: 18 },
    { archetype: 'Socialite', roleTitle: 'Boutique & Events Host', minAge: 22, ageSpan: 16 },
    { archetype: 'Influencer', roleTitle: 'Digital Creator', minAge: 20, ageSpan: 14 },
    { archetype: 'Professional', roleTitle: 'Civil Engineer', minAge: 26, ageSpan: 22, sectorFit: 'construction', workerRoleFit: 'site_foremen' },
    { archetype: 'Businessperson', roleTitle: 'Transport Fleet Owner', minAge: 28, ageSpan: 24, sectorFit: 'transport', workerRoleFit: 'fleet_managers' },
    { archetype: 'Businessperson', roleTitle: 'Private Security Manager', minAge: 28, ageSpan: 22, sectorFit: 'security', workerRoleFit: 'ops_director' },
  ];
  const prof = citizenProfiles[Math.floor(rng() * citizenProfiles.length)] ?? citizenProfiles[0];
  const arch = prof.archetype;

  return {
    id: npcId,
    name: fullName,
    archetype: arch,
    roleTitle: prof.roleTitle,
    age: prof.minAge + Math.floor(rng() * prof.ageSpan),
    town,
    gender,
    relationshipStatus,
    spouseName,
    phoneNumber,
    relationshipType: 'acquaintance',
    roleType: 'citizen',
    directoryCategory: 'citizen',
    isAlly: false,
    affection: 22 + Math.floor(rng() * 26),
    trust: 24 + Math.floor(rng() * 24),
    popularity: 35 + Math.floor(rng() * 52),
    looks: 58 + Math.floor(rng() * 35),
    wealthStandards:
      arch === 'Socialite' || arch === 'Influencer'
        ? 72 + Math.floor(rng() * 22)
        : prof.roleTitle === 'University Student'
        ? 22 + Math.floor(rng() * 22)
        : 34 + Math.floor(rng() * 38),
    sectorFit: prof.sectorFit,
    workerRoleFit: prof.workerRoleFit,
    expectedSalary:
      prof.roleTitle === 'University Student'
        ? 10000 + Math.floor(rng() * 10000)
        : 18000 + Math.floor(rng() * 30000),
    bio: `${prof.roleTitle} living in ${town} with strong local community roots.`,
  };
}

export interface DisplayedStatusSummary {
  score: number; // 0-100
  hasCar: boolean;
  hasLuxuryCar: boolean;
  hasOwnHome: boolean;
  hasExecutiveHome: boolean;
  cashDisplay: number;
  popularity: number;
  labels: string[];
}

export function getDisplayedWealthAndStatus(state: GameState): DisplayedStatusSummary {
  const owned = state.ownedAssets ?? [];
  const showroomVehicles = state.ownedVehicles ?? [];
  const hasShowroomLuxuryCar = showroomVehicles.some(
    (id) => getShowroomVehicleSpec(id)?.isLuxury
  );
  const hasShowroomCar = showroomVehicles.length > 0 || Boolean(getActiveShowroomVehicleSpec(state));
  const hasLuxuryCar =
    hasShowroomLuxuryCar ||
    owned.includes('asset_suv') ||
    owned.includes('asset_sedan') ||
    owned.includes('asset_heli');
  const hasCar =
    hasLuxuryCar ||
    hasShowroomCar ||
    owned.includes('asset_pickup') ||
    owned.includes('asset_hatchback');
  const ownedHome = getPrimaryOwnedHousingSpec(state);
  const showroomHome = getPrimaryShowroomEstateSpec(state);
  const officialTier = state.officialResidence ?? 'none';
  const hasExecutiveHome =
    officialTier === 'state_house' ||
    officialTier === 'mp_residence' ||
    Boolean(ownedHome && ownedHome.tierLevel >= 4) ||
    Boolean(showroomHome && showroomHome.isExecutive);
  const hasOwnHome =
    hasExecutiveHome ||
    Boolean(ownedHome) ||
    Boolean(showroomHome) ||
    Boolean(state.isRentingHouse) ||
    officialTier === 'gov_house';

  const pop = clamp(state.popularityScore ?? Math.round((state.nameRecognition ?? 12) * 0.8 + 8));
  const labels: string[] = [];
  if (hasLuxuryCar) labels.push('Luxury Vehicle');
  else if (hasCar) labels.push('Car');
  if (hasExecutiveHome) labels.push('Executive Home');
  else if (hasOwnHome) labels.push('Own Home');
  if (state.bankBalance >= 100000) labels.push('Liquid Cash');
  if (pop >= 60) labels.push('High Fame');

  const cashScore = Math.min(28, Math.round(Math.log10(Math.max(10, state.bankBalance)) * 4.6));
  const carScore = hasLuxuryCar ? 24 : hasCar ? 12 : 0;
  const homeScore = hasExecutiveHome ? 24 : hasOwnHome ? 12 : 0;
  const fameScore = Math.round(pop * 0.24);
  const score = clamp(cashScore + carScore + homeScore + fameScore);

  return {
    score,
    hasCar,
    hasLuxuryCar,
    hasOwnHome,
    hasExecutiveHome,
    cashDisplay: state.bankBalance,
    popularity: pop,
    labels,
  };
}

export function evaluateSocialAttraction(
  state: GameState,
  npc: SocialNpc
): {
  status: DisplayedStatusSummary;
  chancePct: number;
  meetsStandards: boolean;
  reason: string;
} {
  const status = getDisplayedWealthAndStatus(state);
  const badgePrestige = getBadgePrestigeSummary(state);
  const badgeBonus = Math.round(badgePrestige.prestigeBonus * 0.7);
  const gap = status.score - npc.wealthStandards;
  const affectionBoost = (npc.affection - 35) * 0.45;
  const highStandard = npc.wealthStandards >= 70;

  let meetsStandards = true;
  let reason = badgePrestige.headlineLabel
    ? `Good match — your ${badgePrestige.headlineLabel} prestige stands out.`
    : 'Good match — your standing meets their expectations.';
  if (highStandard && !status.hasCar && state.bankBalance < 35000) {
    meetsStandards = false;
    reason = 'No car & tight cash — high-status circles will likely turn you down.';
  } else if (highStandard && !status.hasExecutiveHome && !status.hasLuxuryCar && status.popularity < 55) {
    meetsStandards = gap >= -10;
    reason = 'Expects a luxury ride, executive home, or major public fame.';
  } else if (gap < -20) {
    meetsStandards = false;
    reason = 'Lifestyle gap is steep — build cash, assets, or popularity first.';
  }

  const rawChance =
    46 + gap * 0.9 + affectionBoost + badgeBonus + (meetsStandards ? 8 : -24);
  const chancePct = Math.round(clamp(rawChance, 6, 94));
  return { status, chancePct, meetsStandards, reason };
}

export function computePopularityScore(state: GameState): number {
  const existing = state.popularityScore ?? Math.round((state.nameRecognition ?? 10) * 0.75 + 6);
  const pools = syncPeoplePools(getCitizensPool(state), getPoliticiansPool(state));
  const connected = pools.people.filter(
    (p) =>
      p.isAlly ||
      p.relationshipType === 'friend' ||
      p.relationshipType === 'dating' ||
      p.relationshipType === 'partner' ||
      p.relationshipType === 'spouse' ||
      p.hiredAsAide
  );
  const circleBonus = Math.min(18, Math.round(connected.reduce((s, p) => s + p.popularity * 0.05, 0)));
  const recBonus = Math.round((state.nameRecognition ?? 10) * 0.25);
  return clamp(Math.max(existing, circleBonus + recBonus));
}

export function getPopularityElectionBonusPct(state: GameState): number {
  const pop = state.popularityScore ?? computePopularityScore(state);
  return Number((clamp(pop - 20, 0, 80) * 0.1).toFixed(1));
}

export function partyWithSocialNpc(
  state: GameState,
  npcId: string,
  venueId: PartyVenueId,
  rng: PeopleRng = Math.random
): { state: GameState; ok: boolean; message: string; leaked?: boolean } {
  if (state.inPrisonYears > 0 || state.actionPoints <= 0) {
    return { state, ok: false, message: 'No action points left or currently detained.' };
  }
  const venue = PARTY_VENUES.find((v) => v.id === venueId);
  const curCitizens = getCitizensPool(state);
  const curPoliticians = getPoliticiansPool(state);
  const npc = curCitizens.find((p) => p.id === npcId) ?? curPoliticians.find((p) => p.id === npcId);
  if (!venue || !npc) {
    return { state, ok: false, message: 'Person or venue not found.' };
  }
  if (state.bankBalance < venue.cost) {
    return { state, ok: false, message: `Need ${fmt(venue.cost)} for ${venue.label}.` };
  }

  const nextPop = clamp((state.popularityScore ?? 15) + venue.popularityGain + (npc.popularity >= 75 ? 2 : 0));
  const nextRec = clamp((state.nameRecognition ?? 10) + venue.recognitionGain);
  const nextHealth = clamp((state.health ?? 80) - Math.round(venue.stressGain * 0.6));
  const nextAff = clamp(npc.affection + venue.affectionGain);
  const nextTrust = clamp(npc.trust + venue.trustGain);
  const nextRel =
    npc.relationshipType === 'acquaintance' && nextAff >= 45 ? 'friend' : npc.relationshipType;

  const patchNpc = (p: SocialNpc): SocialNpc => {
    if (p.id !== npcId) return p;
    const updated: SocialNpc = {
      ...p,
      affection: nextAff,
      trust: nextTrust,
      relationshipType: nextRel,
      lastInteractionYear: state.year,
    };
    return { ...updated, isAlly: shouldPromoteToAlly(updated) };
  };
  const syncedPools = syncPeoplePools(
    curCitizens.map(patchNpc),
    curPoliticians.map(patchNpc)
  );

  let nextState: GameState = {
    ...state,
    actionPoints: state.actionPoints - 1,
    bankBalance: state.bankBalance - venue.cost,
    popularityScore: nextPop,
    nameRecognition: nextRec,
    health: nextHealth,
    citizens: syncedPools.citizens,
    politicians: syncedPools.politicians,
    people: syncedPools.people,
    logs: [
      mkLog(
        state.age,
        state.year,
        'career',
        `Outing with ${npc.name} at ${venue.label} (-${fmt(venue.cost)})`,
        `Popularity +${venue.popularityGain} (now ${nextPop}), Name Recognition +${venue.recognitionGain}, Stress/hangover -${Math.round(venue.stressGain * 0.6)} Health.`
      ),
      ...state.logs,
    ].slice(0, 80),
  };

  let leaked = false;
  if (rng() < venue.gossipChance) {
    const isScandal = Boolean(state.spouse) && (venueId === 'vip_lounge' || venueId === 'club');
    nextState = {
      ...nextState,
      unreadWhatsApp: (nextState.unreadWhatsApp ?? 0) + 1,
      rumors: [
        mkRumor(
          state.year,
          isScandal
            ? `CELLPHONE CLIP: Married politician ${state.playerName} spotted popping bottles at ${venue.label} with ${npc.name}!`
            : `SPOTTED: ${state.playerName} turning heads with ${npc.name} at ${venue.label} — crowd went wild!`,
          isScandal ? 'scandal' : 'positive',
          rng
        ),
        ...nextState.rumors,
      ].slice(0, 24),
    };

    if (isScandal) {
      const leak = maybePublishPlayerStory(nextState, {
        section: 'scandal',
        kicker: 'Nightlife Tabloid',
        headline: `Photos Leak: ${state.playerName} in Late-Night VIP Table Outing`,
        body: `Grainy phone images from ${venue.label} triggered heated commentary online after witnesses placed the married public figure alongside ${npc.name}.`,
        baseLeakChance: 0.55,
        rng,
      });
      nextState = leak.state;
      leaked = leak.published;
    }
  }

  return {
    state: nextState,
    ok: true,
    leaked,
    message: leaked
      ? `Big buzz with ${npc.name} at ${venue.label} — Popularity ${nextPop}, but tabloid photos leaked!`
      : `Great time with ${npc.name} at ${venue.label} (+${venue.popularityGain} Popularity, now ${nextPop}).`,
  };
}

export function dateSocialNpc(
  state: GameState,
  npcId: string,
  action: 'ask_out' | 'buy_gift' | 'propose',
  rng: PeopleRng = Math.random,
  weddingTier: WeddingTierId = 'traditional'
): { state: GameState; ok: boolean; accepted: boolean; message: string } {
  if (state.inPrisonYears > 0 || state.actionPoints <= 0) {
    return { state, ok: false, accepted: false, message: 'No action points left or in prison.' };
  }
  const curCitizens = getCitizensPool(state);
  const curPoliticians = getPoliticiansPool(state);
  const npcInCitizens = curCitizens.find((p) => p.id === npcId);
  if (!npcInCitizens) {
    const npcInPoliticians = curPoliticians.find((p) => p.id === npcId);
    if (npcInPoliticians) {
      return {
        state,
        ok: false,
        accepted: false,
        message: `${npcInPoliticians.name} is a political figure — you can only date or marry everyday citizens.`,
      };
    }
    return { state, ok: false, accepted: false, message: 'Citizen not found in the Citizens directory.' };
  }
  const restriction = isRestrictedFromRomance(state, npcInCitizens);
  if (restriction.blocked) {
    return {
      state,
      ok: false,
      accepted: false,
      message: restriction.reason ?? 'Political figures and rivals cannot be dated or married.',
    };
  }
  const npc = npcInCitizens;

  // STRICT RULE: Can ONLY marry someone you have actively asked out & dated!
  if (action === 'propose' && npc.relationshipType !== 'dating' && npc.relationshipType !== 'partner') {
    return {
      state,
      ok: false,
      accepted: false,
      message: `You must ask ${npc.name} out and date them first before proposing marriage.`,
    };
  }

  const cost =
    action === 'propose'
      ? getWeddingCost(npc, weddingTier)
      : action === 'buy_gift'
      ? npc.wealthStandards >= 70
        ? 6500
        : 1800
      : 900;

  if (state.bankBalance < cost) {
    return {
      state,
      ok: false,
      accepted: false,
      message:
        action === 'propose'
          ? `Need ${fmt(cost)} for Lobola & ${weddingTier} wedding ceremony.`
          : `Need ${fmt(cost)} cash for this move.`,
    };
  }

  const evalRes = evaluateSocialAttraction(state, npc);
  const giftBoost = action === 'buy_gift' ? 18 : 0;
  const targetRelStatus = npc.relationshipStatus ?? 'single';
  const isTargetMarried =
    targetRelStatus === 'married' && state.spouse?.spouseNpcId !== npc.id;
  const isTargetTaken = targetRelStatus === 'in_relationship';
  const marriedPenalty = isTargetMarried && action === 'ask_out' ? -20 : isTargetTaken && action === 'ask_out' ? -8 : 0;

  if (action === 'propose' && isTargetMarried) {
    return {
      state,
      ok: false,
      accepted: false,
      message: `${npc.name} is still married to ${npc.spouseName ?? 'their spouse'} — you cannot propose yet.`,
    };
  }

  const roll = rng() * 100;
  const accepted =
    action === 'propose'
      ? npc.affection >= 60 && roll < Math.max(55, evalRes.chancePct + 18)
      : roll < clamp(evalRes.chancePct + giftBoost + marriedPenalty, 6, 94);

  let nextRel = npc.relationshipType;
  let nextAff = npc.affection;
  let nextTrust = npc.trust;
  let nextSpouse = state.spouse;
  let nextPop = state.popularityScore ?? 15;
  let nextHasAffair = state.hasAffair;
  let nextAffairPartner = state.affairPartner;
  let nextActiveSecretAffair = npc.activeSecretAffair;
  let nextActiveAffairs: ActiveAffairRecord[] = [...(state.activeAffairs ?? [])];
  let nextFacebookPosts: FacebookPost[] = [...(state.facebookPosts ?? [])];
  let nextCallLog: PhoneCallLogEntry[] = [...(state.phoneCallLog ?? [])];
  let nextDialogueHistory = state.spokenDialogueHistory;
  let approvalHit = 0;
  let integrityHit = 0;
  let caughtExposed = false;
  let msg = '';

  if (accepted) {
    if (action === 'buy_gift') {
      nextAff = clamp(npc.affection + 16);
      nextTrust = clamp(npc.trust + 8);
      msg = `${npc.name} loved the gift! Affection +16 (${nextAff}).`;
    } else if (action === 'propose') {
      const spec = WEDDING_TIERS.find((t) => t.id === weddingTier) ?? WEDDING_TIERS[0];
      nextRel = 'spouse';
      nextAff = clamp(npc.affection + 22);
      nextTrust = clamp(npc.trust + 18);
      nextPop = clamp(nextPop + spec.popularityGain);
      nextSpouse = {
        name: npc.name,
        occupation: npc.roleTitle,
        loyalty: clamp(Math.round((npc.trust + nextAff) / 2)),
        marriedYear: state.year,
        happiness: spec.happinessStart,
        spouseNpcId: npc.id,
        weddingTier,
        lastQualityTimeYear: state.year,
      };
      msg = `${npc.name} said YES! ${spec.label} paid (-${fmt(cost)}), moved into Family (+${spec.popularityGain} Pop).`;
    } else {
      nextRel =
        npc.relationshipType === 'dating' || npc.affection >= 65 ? 'partner' : 'dating';
      nextAff = clamp(npc.affection + 15);
      nextTrust = clamp(npc.trust + 6);
      if (isTargetMarried) {
        nextHasAffair = true;
        nextAffairPartner = npc.name;
        nextActiveSecretAffair = true;
        if (!nextActiveAffairs.some((a) => a.contactId === npc.id && !a.marriageWrecked)) {
          nextActiveAffairs.push({
            contactId: npc.id,
            partnerName: npc.name,
            spouseName: npc.spouseName ?? 'Spouse',
            startedYear: state.year,
            exposed: false,
            marriageWrecked: false,
          });
        }
        msg = `Secret affair started with married citizen ${npc.name} (spouse: ${npc.spouseName ?? 'unknown'}) — high risk of marriage-wrecking scandal!`;
      } else if (state.spouse && state.spouse.name !== npc.name) {
        nextHasAffair = true;
        nextAffairPartner = npc.name;
        msg = `Secretly seeing ${npc.name} while married — careful with leaks & divorce risk!`;
      } else if (isTargetTaken) {
        msg = `${npc.name} secretly agreed to see you despite being in a relationship! Status: ${nextRel.toUpperCase()}.`;
      } else {
        msg = `${npc.name} accepted your date! Status: ${nextRel.toUpperCase()} (${nextAff} affection).`;
      }
    }
  } else {
    if (isTargetMarried && action === 'ask_out' && rng() < 0.5) {
      caughtExposed = true;
      nextAff = clamp(npc.affection - 18);
      nextTrust = clamp(npc.trust - 22);
      approvalHit = -6;
      integrityHit = -5;
      nextPop = clamp(nextPop - 2);
      const dlg = pickDialogueForState(state, 'ally', 'flirt_married_caught', rng);
      nextDialogueHistory = dlg.spokenDialogueHistory;
      nextFacebookPosts = [
        {
          id: `fb_flirt_leak_${state.year}_${Math.random().toString(36).slice(2, 7)}`,
          category: 'leak' as const,
          authorName: `${npc.name} (Screenshots)`,
          text: `"${dlg.text}" — Screenshots of ${state.playerName} chasing a married citizen in ${npc.town} are going viral!`,
          year: state.year,
          timestamp: `Yr ${state.year} · Trending`,
          likes: 140 + Math.floor(rng() * 240),
          shares: 45 + Math.floor(rng() * 90),
          followerDelta: 0,
          influenceDelta: -2,
          backlash: true,
          comments: [
            {
              id: `c_${Date.now()}_1`,
              authorName: npc.spouseName ?? 'Furious Spouse',
              authorRole: 'Citizen' as const,
              text: 'Keep my family out of your reckless DMs! The whole town has your number now.',
              sentiment: 'hostile' as const,
            },
            {
              id: `c_${Date.now()}_2`,
              authorName: '@GabsTea',
              authorRole: 'Troll' as const,
              text: 'Screenshots do not lie! Moral leadership looking shaky.',
              sentiment: 'snark' as const,
            },
          ],
        },
        ...nextFacebookPosts,
      ].slice(0, 40);
      nextCallLog = [
        {
          id: `call_spwarn_${state.year}_${Math.random().toString(36).slice(2, 7)}`,
          contactId: npc.id,
          callerName: `${npc.spouseName ?? 'Angry Spouse'} (${npc.name}'s Spouse)`,
          phoneNumber: npc.phoneNumber,
          direction: 'missed' as const,
          summary: `EXPOSED FLIRT: ${npc.name} screenshotted your romantic advance (-6 Approval, -5 Integrity).`,
          year: state.year,
          timestamp: `Yr ${state.year}`,
          isScandalOrDebt: true,
        },
        ...nextCallLog,
      ].slice(0, 50);
      msg = `EXPOSED! ${npc.name} (Married) screenshotted your advance: "${dlg.text}" (-6 Approval, -22 Trust).`;
    } else {
      nextAff = clamp(npc.affection - 4);
      if (action === 'propose' && npc.affection < 60) {
        msg = `${npc.name} feels it's too soon — build Affection to 60+ before proposing.`;
      } else if (isTargetMarried && action === 'ask_out') {
        msg = `${npc.name} turned you down cleanly: "I'm married to ${npc.spouseName ?? 'my spouse'} — stay respectful."`;
      } else if (!evalRes.status.hasCar && npc.wealthStandards >= 70) {
        msg = `${npc.name} politely turned you down — "${npc.archetype} life expects wheels and stability."`;
      } else if (state.bankBalance < 5000 && npc.wealthStandards >= 60) {
        msg = `${npc.name} declined: "Let's talk when you're financially steady."`;
      } else {
        msg = `${npc.name} turned down the ${action === 'propose' ? 'proposal' : 'date'} for now (${evalRes.chancePct}% odds).`;
      }
    }
  }

  const updatedPools = syncPeoplePools(
    curCitizens.map((p) => {
      if (p.id !== npcId) return p;
      const updated: SocialNpc = {
        ...p,
        affection: nextAff,
        trust: nextTrust,
        relationshipType: nextRel,
        activeSecretAffair: nextActiveSecretAffair,
        lastInteractionYear: state.year,
      };
      return { ...updated, isAlly: shouldPromoteToAlly(updated) };
    }),
    curPoliticians
  );

  const syncedContacts = (state.phoneContacts ?? []).map((c) =>
    c.id === npcId
      ? {
          ...c,
          affection: nextAff,
          trust: nextTrust,
          relationshipType: nextRel,
          activeAffair: Boolean(nextActiveSecretAffair),
        }
      : c
  );

  let nextState: GameState = {
    ...state,
    actionPoints: state.actionPoints - 1,
    bankBalance: state.bankBalance - (action === 'propose' && !accepted ? Math.round(cost * 0.08) : cost),
    spouse: nextSpouse,
    popularityScore: nextPop,
    hasAffair: nextHasAffair,
    affairPartner: nextAffairPartner,
    activeAffairs: nextActiveAffairs,
    facebookPosts: nextFacebookPosts,
    phoneCallLog: nextCallLog,
    spokenDialogueHistory: nextDialogueHistory,
    phoneContacts: syncedContacts,
    stats: {
      ...state.stats,
      approval: clamp(state.stats.approval + approvalHit),
      integrity: clamp(state.stats.integrity + integrityHit),
    },
    citizens: updatedPools.citizens,
    politicians: updatedPools.politicians,
    people: updatedPools.people,
    logs: [
      mkLog(
        state.age,
        state.year,
        caughtExposed ? 'scandal' : 'family',
        caughtExposed
          ? `Caught Flirting With Married ${npc.name}!`
          : accepted
          ? `Romance Milestone: ${npc.name}`
          : `Romantic Rejection: ${npc.name}`,
        msg
      ),
      ...state.logs,
    ].slice(0, 80),
  };

  if (caughtExposed) {
    if (npc.spouseName) {
      const grudgePatch = recordBetrayedSpouseGrudge(
        nextState,
        npc.spouseName,
        'flirted',
        npc.name
      );
      nextState = { ...nextState, ...grudgePatch };
    }
    const leak = maybePublishPlayerStory(nextState, {
      section: 'scandal',
      kicker: 'DM Leak Scandal',
      headline: `Screenshots Leak: ${state.playerName} Caught Pursuing Married Citizen ${npc.name}`,
      body: `Circulating WhatsApp screenshots sparked fierce public criticism after ${npc.name} exposed unwelcome advances.`,
      baseLeakChance: 0.78,
      rng,
    });
    nextState = leak.state;
  } else if (accepted && (state.spouse && state.spouse.name !== npc.name || isTargetMarried) && action === 'ask_out') {
    if (isTargetMarried && npc.spouseName) {
      const grudgePatch = recordBetrayedSpouseGrudge(
        nextState,
        npc.spouseName,
        'affair',
        npc.name
      );
      nextState = { ...nextState, ...grudgePatch };
    }
    const leak = maybePublishPlayerStory(nextState, {
      section: 'scandal',
      kicker: 'Exclusive Gossip',
      headline: `Whispers of Secret Affair Surrounding ${state.playerName}`,
      body: `Sources close to ${npc.name} sparked headlines after sightings raised questions in ${npc.town}.`,
      baseLeakChance: isTargetMarried ? 0.45 : 0.35,
      rng,
    });
    nextState = leak.state;
  }

  return { state: nextState, ok: true, accepted, message: msg };
}

export function breakUpSocialNpc(
  state: GameState,
  npcId: string
): { state: GameState; ok: boolean; message: string } {
  const curCitizens = getCitizensPool(state);
  const curPoliticians = getPoliticiansPool(state);
  const npc = curCitizens.find((p) => p.id === npcId);
  if (!npc || (npc.relationshipType !== 'dating' && npc.relationshipType !== 'partner')) {
    return { state, ok: false, message: 'You are not currently dating this citizen.' };
  }
  const nextCitizens = curCitizens.map((p) => {
    if (p.id !== npcId) return p;
    const updated: SocialNpc = {
      ...p,
      relationshipType: 'acquaintance',
      affection: clamp(p.affection - 28),
      trust: clamp(p.trust - 14),
    };
    return { ...updated, isAlly: shouldPromoteToAlly(updated) };
  });
  const pools = syncPeoplePools(nextCitizens, curPoliticians);
  const syncedContacts = (state.phoneContacts ?? []).map((c) =>
    c.id === npcId
      ? { ...c, relationshipType: 'acquaintance' as const, affection: clamp(c.affection - 28), trust: clamp(c.trust - 14) }
      : c
  );
  return {
    state: {
      ...state,
      citizens: pools.citizens,
      politicians: pools.politicians,
      people: pools.people,
      phoneContacts: syncedContacts,
      logs: [
        mkLog(
          state.age,
          state.year,
          'family',
          `Broke Up With ${npc.name}`,
          'Ended casual dating relationship peacefully and moved on.'
        ),
        ...state.logs,
      ].slice(0, 80),
    },
    ok: true,
    message: `Ended your relationship with ${npc.name}.`,
  };
}

export function spendTimeWithSpouse(
  state: GameState,
  mode: 'date_night' | 'luxury_gift' | 'vacation'
): { state: GameState; ok: boolean; message: string } {
  if (!state.spouse) return { state, ok: false, message: 'You are not married.' };
  const cost = mode === 'vacation' ? 12000 : mode === 'luxury_gift' ? 4500 : 1200;
  const gain = mode === 'vacation' ? 22 : mode === 'luxury_gift' ? 14 : 9;
  if (state.bankBalance < cost) {
    return { state, ok: false, message: `Need ${fmt(cost)} cash.` };
  }
  const nextHappy = clamp((state.spouse.happiness ?? 72) + gain);
  return {
    state: {
      ...state,
      bankBalance: state.bankBalance - cost,
      spouse: {
        ...state.spouse,
        happiness: nextHappy,
        loyalty: clamp(state.spouse.loyalty + Math.round(gain * 0.5)),
        lastQualityTimeYear: state.year,
        divorceRiskNotice: undefined,
      },
      logs: [
        mkLog(
          state.age,
          state.year,
          'family',
          `Quality Time with ${state.spouse.name} (-${fmt(cost)})`,
          `Marriage happiness rose to ${nextHappy}% (+${gain}).`
        ),
        ...state.logs,
      ].slice(0, 80),
    },
    ok: true,
    message: `${state.spouse.name} appreciated the gesture! Happiness now ${nextHappy}%.`,
  };
}

export function hireSocialNpc(
  state: GameState,
  npcId: string,
  mode: 'company' | 'aide'
): { state: GameState; ok: boolean; message: string } {
  if (state.inPrisonYears > 0 || state.actionPoints <= 0) {
    return { state, ok: false, message: 'No action points left or currently in prison.' };
  }
  const curCitizens = getCitizensPool(state);
  const curPoliticians = getPoliticiansPool(state);
  const npc = curCitizens.find((p) => p.id === npcId) ?? curPoliticians.find((p) => p.id === npcId);
  if (!npc) return { state, ok: false, message: 'Person not found.' };

  const hireCost = Math.round(npc.expectedSalary * 0.2);
  if (state.bankBalance < hireCost) {
    return { state, ok: false, message: `Need ${fmt(hireCost)} signing fee to hire ${npc.name}.` };
  }

  if (mode === 'aide') {
    if (npc.hiredAsAide) {
      return { state, ok: false, message: `${npc.name} is already working as your campaign aide.` };
    }
    const nextPop = clamp((state.popularityScore ?? 15) + Math.round(npc.popularity * 0.08));
    const nextRec = clamp((state.nameRecognition ?? 10) + 4);
    const patchAide = (p: SocialNpc): SocialNpc => {
      if (p.id !== npcId) return p;
      const updated: SocialNpc = {
        ...p,
        hiredAsAide: true,
        trust: clamp(p.trust + 10),
        affection: clamp(p.affection + 8),
        relationshipType: p.relationshipType === 'acquaintance' ? 'aide' : p.relationshipType,
      };
      return { ...updated, isAlly: shouldPromoteToAlly(updated) };
    };
    const aidePools = syncPeoplePools(
      curCitizens.map(patchAide),
      curPoliticians.map(patchAide)
    );
    return {
      state: {
        ...state,
        actionPoints: state.actionPoints - 1,
        bankBalance: state.bankBalance - hireCost,
        popularityScore: nextPop,
        nameRecognition: nextRec,
        stats: { ...state.stats, approval: clamp(state.stats.approval + 2) },
        citizens: aidePools.citizens,
        politicians: aidePools.politicians,
        people: aidePools.people,
        logs: [
          mkLog(
            state.age,
            state.year,
            'career',
            `Hired ${npc.name} as Campaign Aide (-${fmt(hireCost)})`,
            `${npc.roleTitle} joined your political desk (+4 Name Recognition, +2 Approval, Popularity ${nextPop}).`
          ),
          ...state.logs,
        ].slice(0, 80),
      },
      ok: true,
      message: `${npc.name} joined your political team as Campaign Aide & moved to Allies!`,
    };
  }

  const comp =
    state.companies.find((c) => c.id === state.activeCompanyId) ?? state.companies[0];
  if (!comp) {
    return { state, ok: false, message: 'Register a company in the Firms tab first.' };
  }
  const matchedSector: BusinessSectorId = npc.sectorFit ?? comp.type;
  if (npc.sectorFit && matchedSector !== comp.type) {
    const matchOther = state.companies.find((c) => c.type === npc.sectorFit);
    if (!matchOther) {
      return {
        state,
        ok: false,
        message: `${npc.name} specializes in ${npc.sectorFit} — switch to or register that sector firm.`,
      };
    }
  }
  const targetComp =
    (npc.sectorFit && state.companies.find((c) => c.type === npc.sectorFit)) || comp;
  const role: WorkerRole = npc.workerRoleFit ?? 'labourers';
  if (npc.hiredCompanyId) {
    return { state, ok: false, message: `${npc.name} is already on a company payroll.` };
  }

  const newEmp: HiredEmployee = {
    id: `emp_npc_${npc.id}`,
    name: npc.name,
    role,
    tier: npc.expectedSalary >= 38000 ? 'senior' : npc.expectedSalary >= 24000 ? 'mid' : 'junior',
    yearsExperience: npc.expectedSalary >= 38000 ? 7 : npc.expectedSalary >= 24000 ? 4 : 1,
    skillRating: clamp(Math.round(58 + npc.trust * 0.35)),
    annualSalary: npc.expectedSalary,
    hiredYear: state.year,
    trait: `${npc.archetype} Network`,
    morale: 86,
    sourceNpcId: npc.id,
  };

  return {
    state: {
      ...state,
      actionPoints: state.actionPoints - 1,
      bankBalance: state.bankBalance - hireCost,
      companies: state.companies.map((c) =>
        c.id !== targetComp.id
          ? c
          : {
              ...c,
              workers: { ...c.workers, [role]: (c.workers[role] || 0) + 1 },
              employees: [...(c.employees ?? []), newEmp],
            }
      ),
      ...(() => {
        const patchCompany = (p: SocialNpc): SocialNpc => {
          if (p.id !== npcId) return p;
          const updated: SocialNpc = {
            ...p,
            hiredCompanyId: targetComp.id,
            trust: clamp(p.trust + 12),
            relationshipType: p.relationshipType === 'acquaintance' ? 'employee' : p.relationshipType,
          };
          return { ...updated, isAlly: shouldPromoteToAlly(updated) };
        };
        const compPools = syncPeoplePools(
          curCitizens.map(patchCompany),
          curPoliticians.map(patchCompany)
        );
        return {
          citizens: compPools.citizens,
          politicians: compPools.politicians,
          people: compPools.people,
        };
      })(),
      logs: [
        mkLog(
          state.age,
          state.year,
          'finance',
          `Hired ${npc.name} at ${targetComp.name} (-${fmt(hireCost)})`,
          `Joined as ${newEmp.tier.toUpperCase()} ${role.replace(/_/g, ' ')} (${newEmp.skillRating}% skill, ${fmt(newEmp.annualSalary)}/yr).`
        ),
        ...state.logs,
      ].slice(0, 80),
    },
    ok: true,
    message: `${npc.name} joined ${targetComp.name} & moved to Allies!`,
  };
}

/**
 * 6-month (half-year) independent rotation for citizens[] and politicians[]:
 * keeps Allies intact during the player's lifetime, retires elders past max lifespan,
 * and rotates out oldest casual faces for fresh young/working adults in each respective pool.
 */
export function rotatePeoplePoolsHalfYear(
  state: GameState,
  rng: PeopleRng = Math.random
): PeoplePools {
  const existingCitizens = getCitizensPool(state);
  const existingPoliticians = getPoliticiansPool(state);

  const savedCitizenAllies = existingCitizens.filter((p) => p.isAlly);
  const savedPoliticianAllies = existingPoliticians.filter((p) => p.isAlly);

  const casualCitizens = existingCitizens.filter(
    (p) => !p.isAlly && p.age < MAX_CASUAL_CITIZEN_AGE
  );
  const casualPoliticians = existingPoliticians.filter(
    (p) => !p.isAlly && p.age < MAX_CASUAL_POLITICIAN_AGE
  );

  // Rotate oldest casual faces from the front of each independent list
  const dropCit = Math.min(3, Math.max(0, casualCitizens.length - 10));
  const dropPol = Math.min(2, Math.max(0, casualPoliticians.length - 5));
  const keptCitizens = casualCitizens.slice(dropCit);
  const keptPoliticians = casualPoliticians.slice(dropPol);

  const usedNames = new Set([
    ...existingCitizens.map((p) => p.name),
    ...existingPoliticians.map((p) => p.name),
  ]);

  const newCitizens: SocialNpc[] = [];
  const neededCit = Math.max(2, TARGET_CITIZEN_POOL - keptCitizens.length);
  for (let i = 0; i < Math.min(6, neededCit); i++) {
    const npc = generateFreshSocialNpc('citizen', state.year, 50 + i, rng, usedNames);
    usedNames.add(npc.name);
    newCitizens.push(npc);
  }

  const newPoliticians: SocialNpc[] = [];
  const neededPol = Math.max(1, TARGET_POLITICIAN_POOL - keptPoliticians.length);
  for (let i = 0; i < Math.min(4, neededPol); i++) {
    const npc = generateFreshSocialNpc('politician', state.year, 50 + i, rng, usedNames);
    usedNames.add(npc.name);
    newPoliticians.push(npc);
  }

  return syncPeoplePools(
    [...savedCitizenAllies, ...keptCitizens, ...newCitizens],
    [...savedPoliticianAllies, ...keptPoliticians, ...newPoliticians]
  );
}

export function rotateSocialPeopleHalfYear(
  state: GameState,
  rng: PeopleRng = Math.random
): SocialNpc[] {
  return rotatePeoplePoolsHalfYear(state, rng).people;
}

/**
 * Dynamic annual aging, elder retirement/removal, independent pool rotation
 * for citizens[] and politicians[] (preserving Allies/Dates/Spouse during lifetime!),
 * and marriage/divorce collapse checks.
 */
export function ageSocialPeopleYear(
  state: GameState,
  rng: PeopleRng = Math.random
): {
  citizens: SocialNpc[];
  politicians: SocialNpc[];
  people: SocialNpc[];
  popularityScore: number;
  spouse: GameState['spouse'];
  bankBalanceDelta: number;
  healthDelta: number;
  approvalDelta: number;
  integrityDelta: number;
  extraLogs: LifeLogEntry[];
  extraRumors: RumorItem[];
  extraChronicleArticles: ChronicleArticle[];
  extraFacebookPosts: FacebookPost[];
  extraPhoneCalls: PhoneCallLogEntry[];
  activeAffairs: ActiveAffairRecord[];
  betrayedSpouseGrudges: GameState['betrayedSpouseGrudges'];
  spokenDialogueHistory: Record<string, string[]>;
  divorced: boolean;
} {
  const existingCitizens = getCitizensPool(state);
  const existingPoliticians = getPoliticiansPool(state);
  const extraLogs: LifeLogEntry[] = [];
  const extraRumors: RumorItem[] = [];
  const extraChronicleArticles: ChronicleArticle[] = [];
  const extraFacebookPosts: FacebookPost[] = [];
  const extraPhoneCalls: PhoneCallLogEntry[] = [];
  let spokenHistory = { ...(state.spokenDialogueHistory ?? {}) };
  let bankBalanceDelta = 0;
  let healthDelta = 0;
  let approvalDelta = 0;
  let integrityDelta = 0;
  let divorced = false;
  let nextSpouse = state.spouse;

  const ageEntry = (p: SocialNpc): SocialNpc => {
    const nextAge = p.age + 1;
    const nextAff =
      p.lastInteractionYear === state.year - 1
        ? p.affection
        : clamp(
            p.affection -
              (p.relationshipType === 'dating' || p.relationshipType === 'partner' ? 2 : 0)
          );
    const updated = { ...p, age: nextAge, affection: nextAff };
    return { ...updated, isAlly: shouldPromoteToAlly(updated) };
  };

  const agedCitizens = existingCitizens.map(ageEntry);
  const agedPoliticians = existingPoliticians.map(ageEntry);

  const filterAlliesByLifespan = (list: SocialNpc[]): SocialNpc[] => {
    const kept: SocialNpc[] = [];
    for (const p of list) {
      if (!p.isAlly) continue;
      if (p.age >= MAX_ALLY_LIFESPAN + 2 || (p.age >= MAX_ALLY_LIFESPAN - 2 && rng() < 0.35)) {
        if (nextSpouse && (nextSpouse.spouseNpcId === p.id || nextSpouse.name === p.name)) {
          nextSpouse = null;
          extraLogs.push(
            mkLog(
              state.age + 1,
              state.year + 1,
              'family',
              `${p.name} Passed Away of Old Age`,
              `Your longtime spouse ${p.name} died peacefully at age ${p.age}.`
            )
          );
        } else {
          extraLogs.push(
            mkLog(
              state.age + 1,
              state.year + 1,
              'career',
              `Longtime Ally ${p.name} Passed Away`,
              `Your ally ${p.name} passed away of old age at ${p.age}.`
            )
          );
        }
        continue;
      }
      kept.push(p);
    }
    return kept;
  };

  const savedCitizenAllies = filterAlliesByLifespan(agedCitizens);
  const savedPoliticianAllies = filterAlliesByLifespan(agedPoliticians);

  // Independently retire/remove casual elders past max lifespan in each pool
  const casualCitizens = agedCitizens.filter(
    (p) =>
      !p.isAlly &&
      p.age < MAX_CASUAL_CITIZEN_AGE &&
      !(p.age >= MAX_CASUAL_CITIZEN_AGE - 4 && rng() < 0.35)
  );
  const casualPoliticians = agedPoliticians.filter(
    (p) =>
      !p.isAlly &&
      p.age < MAX_CASUAL_POLITICIAN_AGE &&
      !(p.age >= MAX_CASUAL_POLITICIAN_AGE - 4 && rng() < 0.4)
  );

  // Rotate oldest casual faces out from the front and spawn fresh young/working adults per pool
  const dropCit = Math.min(4, Math.max(0, casualCitizens.length - 12));
  const dropPol = Math.min(2, Math.max(0, casualPoliticians.length - 6));
  const keptCitizens = casualCitizens.slice(dropCit);
  const keptPoliticians = casualPoliticians.slice(dropPol);

  const usedNames = new Set([
    ...agedCitizens.map((p) => p.name),
    ...agedPoliticians.map((p) => p.name),
  ]);

  const neededCitizens = Math.max(2, TARGET_CITIZEN_POOL - keptCitizens.length);
  const newCitizens: SocialNpc[] = [];
  for (let i = 0; i < neededCitizens; i++) {
    const npc = generateFreshSocialNpc('citizen', state.year, i + 1, rng, usedNames);
    usedNames.add(npc.name);
    newCitizens.push(npc);
  }

  const neededPoliticians = Math.max(1, TARGET_POLITICIAN_POOL - keptPoliticians.length);
  const newPoliticians: SocialNpc[] = [];
  for (let i = 0; i < neededPoliticians; i++) {
    const npc = generateFreshSocialNpc('politician', state.year, i + 1, rng, usedNames);
    usedNames.add(npc.name);
    newPoliticians.push(npc);
  }

  let nextCitizens = [...savedCitizenAllies, ...keptCitizens, ...newCitizens];
  let nextPoliticians = [...savedPoliticianAllies, ...keptPoliticians, ...newPoliticians];

  // Active secret affairs with married targets: annual homewrecking & divorce exposure risk
  const nextAffairs: ActiveAffairRecord[] = [];
  const nextGrudges: Record<string, NonNullable<SocialNpc['grudges']>> = {
    ...(state.betrayedSpouseGrudges ?? {}),
  };
  const nextYear = state.year + 1;
  for (const affair of state.activeAffairs ?? []) {
    if (affair.marriageWrecked) {
      nextAffairs.push(affair);
      continue;
    }
    const wreckChance = (state.popularityScore ?? 15) >= 55 || state.crimeHeat >= 35 ? 0.38 : 0.28;
    if (rng() < wreckChance) {
      const dlg = pickDialogueForState(
        { spokenDialogueHistory: spokenHistory },
        'ally',
        'angry_spouse_affair',
        rng
      );
      spokenHistory = dlg.spokenDialogueHistory;
      approvalDelta -= 6;
      integrityDelta -= 8;
      nextCitizens = nextCitizens.map((p) =>
        p.id === affair.contactId
          ? {
              ...p,
              relationshipStatus: 'single' as const,
              spouseName: null,
              activeSecretAffair: false,
              trust: clamp(p.trust - 12),
            }
          : p.name.trim().toLowerCase() === (affair.spouseName ?? '').trim().toLowerCase()
          ? {
              ...p,
              trust: clamp(p.trust - 45),
              affection: clamp(p.affection - 45),
              grudges: {
                betrayedByPlayer: true,
                incidentType: 'affair' as const,
                year: nextYear,
                targetSpouseName: affair.partnerName,
              },
            }
          : p
      );
      nextPoliticians = nextPoliticians.map((p) =>
        p.name.trim().toLowerCase() === (affair.spouseName ?? '').trim().toLowerCase()
          ? {
              ...p,
              trust: clamp(p.trust - 45),
              affection: clamp(p.affection - 45),
              grudges: {
                betrayedByPlayer: true,
                incidentType: 'affair' as const,
                year: nextYear,
                targetSpouseName: affair.partnerName,
              },
            }
          : p
      );
      nextAffairs.push({ ...affair, exposed: true, marriageWrecked: true });
      if (affair.spouseName) {
        nextGrudges[affair.spouseName.trim().toLowerCase()] = {
          betrayedByPlayer: true,
          incidentType: 'affair',
          year: nextYear,
          targetSpouseName: affair.partnerName,
        };
      }
      extraPhoneCalls.push({
        id: `call_wreck_${nextYear}_${affair.contactId}`,
        contactId: affair.contactId,
        callerName: `${affair.spouseName} (Furious Ex-Spouse)`,
        direction: 'incoming',
        summary: `HOMEWRECKING CALL: "${dlg.text}"`,
        year: nextYear,
        timestamp: `Yr ${nextYear} · 22:18`,
        isScandalOrDebt: true,
      });
      extraFacebookPosts.push({
        id: `fb_wreck_${nextYear}_${affair.contactId}`,
        category: 'leak',
        authorName: affair.spouseName,
        text: `"${dlg.text}" — ${state.playerName} wrecked my marriage with ${affair.partnerName}! Divorce filed today!`,
        year: nextYear,
        timestamp: `Yr ${nextYear} · Viral Scandal`,
        likes: 410 + Math.floor(rng() * 350),
        shares: 190 + Math.floor(rng() * 140),
        followerDelta: 0,
        influenceDelta: -3,
        backlash: true,
        comments: [
          {
            id: `cw_${nextYear}_1`,
            authorName: '@BotsTea',
            authorRole: 'Troll',
            text: 'Homewrecker scandal right before the next campaign cycle! Unbelievable!',
            sentiment: 'hostile',
          },
          {
            id: `cw_${nextYear}_2`,
            authorName: 'Ward Voter',
            authorRole: 'Citizen',
            text: 'How do you ask for family votes while breaking up homes?',
            sentiment: 'snark',
          },
        ],
      });
      extraChronicleArticles.push({
        id: `chr_wreck_${nextYear}_${affair.contactId}`,
        year: nextYear,
        editionNumber: Math.max(1, nextYear - 2025),
        section: 'scandal',
        kicker: 'HOMEWRECKER SCANDAL',
        headline: `Divorce Storm Explodes Around ${state.playerName} After Affair With ${affair.partnerName}`,
        body: `${affair.spouseName} went public on Facebook and local radio after discovering the secret affair, triggering a fierce public backlash (-6% Approval, -8 Integrity).`,
        isPlayerStory: true,
        isLead: true,
      });
      extraRumors.push(
        mkRumor(
          nextYear,
          `VIRAL SCANDAL: ${affair.spouseName} filed for divorce and exposed ${state.playerName}'s secret affair with ${affair.partnerName}!`,
          'scandal',
          rng
        )
      );
      extraLogs.push(
        mkLog(
          state.age + 1,
          nextYear,
          'scandal',
          `MARRIAGE WRECKED: ${affair.spouseName} Exposed Your Affair!`,
          `"${dlg.text}" ${affair.partnerName}'s marriage collapsed (-6 Approval, -8 Integrity, Facebook & Chronicle scandal).`
        )
      );
    } else {
      nextAffairs.push(affair);
    }
  }

  // Marriage happiness decay & DIVORCE filing check
  if (nextSpouse) {
    let happy = nextSpouse.happiness ?? nextSpouse.loyalty ?? 70;
    const hasHome =
      Boolean(state.isRentingHouse) ||
      (state.ownedHousingIds?.length ?? 0) > 0 ||
      (state.officialResidence ?? 'none') !== 'none';
    const reasons: string[] = [];

    if (state.bankBalance <= 500) { happy -= 14; reasons.push('bankruptcy/broke'); }
    if (state.bankDebt > 80000) { happy -= 12; reasons.push('crushing debt'); }
    if (!hasHome) { happy -= 10; reasons.push('no home of your own'); }
    if (state.hasAffair) { happy -= 20; reasons.push('cheating/affair'); }
    if (state.crimeHeat >= 55) { happy -= 10; reasons.push('public scandal heat'); }
    if ((nextSpouse.lastQualityTimeYear ?? nextSpouse.marriedYear) < state.year - 1) {
      happy -= 8;
      reasons.push('neglect');
    }

    happy = clamp(happy);
    if (happy <= 18 || (happy <= 32 && rng() < 0.45)) {
      // Divorce! Takes 30% of liquid cash (min P10,000 capped by cash), moves out of Family!
      divorced = true;
      const settlement = Math.min(state.bankBalance, Math.max(10000, Math.round(state.bankBalance * 0.3)));
      bankBalanceDelta -= settlement;
      healthDelta -= 14;
      approvalDelta -= 6;
      const spouseName = nextSpouse.name;
      const spouseNpcId = nextSpouse.spouseNpcId;
      nextSpouse = null;
      if (spouseNpcId) {
        nextCitizens = nextCitizens.map((p) =>
          p.id === spouseNpcId
            ? {
                ...p,
                relationshipType: 'acquaintance',
                relationshipStatus: 'single',
                spouseName: null,
                affection: 12,
                trust: 15,
                isAlly: false,
              }
            : p
        );
      }
      extraLogs.push(
        mkLog(
          state.age + 1,
          state.year + 1,
          'scandal',
          `DIVORCE FILED: ${spouseName} Left You! (-${fmt(settlement)})`,
          `Marriage collapsed due to ${reasons.join(', ') || 'irreconcilable differences'}. Divorce settlement paid, -14 Health, -6 Approval.`
        )
      );
    } else {
      nextSpouse = {
        ...nextSpouse,
        happiness: happy,
        divorceRiskNotice:
          happy < 45
            ? `Divorce warning (${happy}% happy): ${reasons.join(', ') || 'needs attention'}.`
            : undefined,
      };
    }
  }

  const finalPools = syncPeoplePools(nextCitizens, nextPoliticians);
  const basePop = state.popularityScore ?? computePopularityScore(state);
  const nextPop = clamp(basePop - 1);

  return {
    citizens: finalPools.citizens,
    politicians: finalPools.politicians,
    people: finalPools.people,
    popularityScore: nextPop,
    spouse: nextSpouse,
    bankBalanceDelta,
    healthDelta,
    approvalDelta,
    integrityDelta,
    extraLogs,
    extraRumors,
    extraChronicleArticles,
    extraFacebookPosts,
    extraPhoneCalls,
    activeAffairs: nextAffairs,
    betrayedSpouseGrudges: nextGrudges,
    spokenDialogueHistory: spokenHistory,
    divorced,
  };
}

/**
 * Pure helper to record a permanent betrayed-spouse grudge against the player
 * on the state map AND any matching NPC / PhoneContact matching the spouse's name.
 */
export function recordBetrayedSpouseGrudge(
  state: GameState,
  spouseName: string | null | undefined,
  incidentType: 'flirted' | 'affair',
  targetSpouseName?: string
): Partial<GameState> {
  const clean = spouseName?.trim();
  if (!clean) return {};
  const key = clean.toLowerCase();
  const grudge = {
    betrayedByPlayer: true,
    incidentType,
    year: state.year,
    ...(targetSpouseName ? { targetSpouseName } : {}),
  };
  const nextMap = {
    ...(state.betrayedSpouseGrudges ?? {}),
    [key]: grudge,
  };
  const patchList = (list?: SocialNpc[]) =>
    list?.map((p) =>
      p.name.trim().toLowerCase() === key
        ? {
            ...p,
            trust: clamp(p.trust - 40),
            affection: clamp(p.affection - 40),
            grudges: grudge,
          }
        : p
    );
  const patchContacts = state.phoneContacts?.map((c) =>
    c.name.trim().toLowerCase() === key
      ? {
          ...c,
          trust: clamp(c.trust - 40),
          affection: clamp(c.affection - 40),
          grudges: grudge,
        }
      : c
  );
  return {
    betrayedSpouseGrudges: nextMap,
    citizens: patchList(state.citizens),
    politicians: patchList(state.politicians),
    people: patchList(state.people),
    ...(patchContacts ? { phoneContacts: patchContacts } : {}),
  };
}
