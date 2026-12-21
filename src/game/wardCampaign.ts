import { FIRST_NAMES, LAST_NAMES } from './constants';
import { publishChronicleArticle } from './chronicleSystem';
import { logBankTransaction } from './loanUnderwriting';
import type {
  CampaignTier,
  ChronicleArticle,
  ContestedOfficeTier,
  ContestStandingRow,
  FlierTierId,
  GameState,
  LeadershipSabotageState,
  LifeLogEntry,
  LocalPartyRival,
  OfficeId,
  PartyId,
  RankScopedNeed,
  RumorItem,
  WardCampaignState,
} from '../types/game';

export type CampaignRng = () => number;

function clamp(val: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(val)));
}

function pick<T>(arr: readonly T[], rng: CampaignRng): T {
  return arr[Math.floor(rng() * arr.length) % arr.length];
}

function fmtPula(amount: number): string {
  const abs = Math.abs(Math.round(amount));
  return `${amount < 0 ? '-' : ''}P${abs.toLocaleString('en-US')}`;
}

let campaignLogSeq = 0;
function mkLog(
  age: number,
  year: number,
  category: LifeLogEntry['category'],
  headline: string,
  detail: string
): LifeLogEntry {
  campaignLogSeq += 1;
  return {
    id: `log_wc_${year}_${campaignLogSeq}`,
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
  rng: CampaignRng
): RumorItem {
  campaignLogSeq += 1;
  return {
    id: `rum_wc_${year}_${campaignLogSeq}_${Math.floor(rng() * 9999)}`,
    handle: '@KgatlengInsider',
    channel: 'WhatsApp Group',
    year,
    text,
    sentiment,
  };
}

export const CAMPAIGN_CAR_COST = 3500;
export const MAX_CAMPAIGN_CARS = 8;
export const CAMPAIGN_BUDGET_PRESETS = [2000, 5000, 15000, 35000, 75000] as const;

export interface FlierTierSpec {
  id: Exclude<FlierTierId, 'none'>;
  label: string;
  cost: number;
  printCount: string;
  visibilityNote: string;
  baseBonus: number;
  followingGain: number;
  trustGain: number;
  recognitionGain: number;
}

export const FLIER_TIERS: readonly FlierTierSpec[] = [
  {
    id: 'basic',
    label: 'Basic Handouts',
    cost: 1500,
    printCount: '1,500 fliers',
    visibilityNote: 'Kgatleng & market drops',
    baseBonus: 2,
    followingGain: 120,
    trustGain: 2,
    recognitionGain: 2,
  },
  {
    id: 'ward_blitz',
    label: 'Ward Blitz',
    cost: 4500,
    printCount: '6,000 fliers & posters',
    visibilityNote: 'Taxis, shops & bus ranks',
    baseBonus: 4.5,
    followingGain: 340,
    trustGain: 4,
    recognitionGain: 4,
  },
  {
    id: 'saturation',
    label: 'Full Saturation',
    cost: 12000,
    printCount: '20,000 glossy fliers',
    visibilityNote: 'Every street & billboard',
    baseBonus: 7,
    followingGain: 780,
    trustGain: 6,
    recognitionGain: 7,
  },
];

export const PARTY_BADGE_COLORS: Record<Exclude<PartyId, 'IND' | 'CUSTOM'>, string> = {
  BDP: '#DC2626',
  BNF: '#2563EB',
  BCP: '#16A34A',
  AP: '#7C3AED',
};

const ALL_RIVAL_PARTIES: readonly Exclude<PartyId, 'IND' | 'CUSTOM'>[] = [
  'BDP',
  'BNF',
  'BCP',
  'AP',
];

function getAreaNames(state: GameState): { ward: string; village: string; town: string } {
  const townSettlement =
    state.settlements.find((s) => s.kind === 'Town') ??
    state.settlements.find((s) => s.id !== state.settlements[0]?.id) ??
    state.settlements[0];
  return {
    ward: state.homeWard || 'Central Ward',
    village: state.homeVillage || 'Home Village',
    town: townSettlement?.name || 'Regional Town',
  };
}

export function getHomeSettlement(state: GameState) {
  const villageLower = (state.homeVillage || '').toLowerCase();
  return (
    state.settlements.find((s) => s.name.toLowerCase().includes(villageLower)) ??
    state.settlements[0]
  );
}

export function getHomeConstituencyPopulation(state: GameState): number {
  const settlement = getHomeSettlement(state);
  if (settlement && settlement.population > 0) return Math.round(settlement.population);
  const wardSum = (state.wards ?? []).reduce(
    (sum, w) => sum + (w.population > 0 ? w.population : Math.round((w.voters || 4000) / 0.65)),
    0
  );
  return Math.max(12000, wardSum || 24000);
}

export function getHomeWardPopulation(state: GameState): number {
  const homeWardLower = (state.homeWard || '').toLowerCase();
  const homeWard =
    (state.wards ?? []).find((w) => w.id === 'w_home') ??
    (state.wards ?? []).find((w) => w.name.toLowerCase() === homeWardLower) ??
    state.wards?.[0];
  if (homeWard) {
    if (homeWard.population > 0) return Math.round(homeWard.population);
    if (homeWard.voters > 0) return Math.round(homeWard.voters / 0.65);
  }
  return Math.max(3200, Math.round(getHomeConstituencyPopulation(state) / 6));
}

export function getGeneralElectionNominationFee(targetOffice: OfficeId): number {
  if (targetOffice === 1) return 2200;
  if (targetOffice === 2) return 9500;
  if (targetOffice === 3) return 34000;
  return 0;
}

export interface ElectionPopulationThresholds {
  levelLabel: 'Ward (Council)' | 'Constituency (Parliamentary)' | 'Village Ward (VDC)';
  areaName: string;
  areaPopulation: number;
  recommendedFollowers: number;
  recommendedInfluence: number;
  followerRatio: number;
  influenceRatio: number;
  partyMemberPool: number;
}

export function computePopulationElectionThresholds(
  state: GameState,
  targetOffice: OfficeId
): ElectionPopulationThresholds {
  const constPop = getHomeConstituencyPopulation(state);
  const wardPop = getHomeWardPopulation(state);
  const isMp = targetOffice >= 3;
  const isCouncil = targetOffice === 2;
  const areaPopulation = isMp ? constPop : wardPop;
  const areaName = isMp
    ? getHomeSettlement(state)?.name || state.homeVillage || 'Home Constituency'
    : state.homeWard || 'Home Ward';
  const levelLabel = isMp
    ? 'Constituency (Parliamentary)'
    : isCouncil
    ? 'Ward (Council)'
    : 'Village Ward (VDC)';

  // Scale realistic follower requirements to population so newcomers must grow first
  const recommendedFollowers = isMp
    ? Math.max(4500, Math.min(28000, Math.round(areaPopulation * 0.085)))
    : isCouncil
    ? Math.max(950, Math.min(9500, Math.round(areaPopulation * 0.16)))
    : Math.max(300, Math.min(2500, Math.round(areaPopulation * 0.065)));

  const recommendedInfluence = isMp ? 48 : isCouncil ? 32 : 18;

  // Approximate intra-party registered member pool for primary ballots
  const seatCount = state.stateMetrics.partySeats[state.playerPartyId] ?? 10;
  const computedTotalSeats = Object.values(state.stateMetrics.partySeats).reduce(
    (sum, n) => sum + (n ?? 0),
    0
  );
  const totalSeats = Math.max(1, computedTotalSeats || 67);
  const seatShare = Math.max(0.14, Math.min(0.48, seatCount / totalSeats));
  const partyMemberPool = Math.max(
    450,
    Math.round(areaPopulation * (isMp ? 0.34 : 0.42) * seatShare)
  );

  return {
    levelLabel,
    areaName,
    areaPopulation,
    recommendedFollowers,
    recommendedInfluence,
    followerRatio: state.following / Math.max(1, recommendedFollowers),
    influenceRatio: state.influence / Math.max(1, recommendedInfluence),
    partyMemberPool,
  };
}

const TIER_RANK: Record<CampaignTier, number> = {
  vdc: 1,
  councillor: 2,
  mp: 3,
  national: 4,
};

const TIER_AREA_KIND: Record<Exclude<CampaignTier, 'national'>, LocalPartyRival['areaKind']> = {
  vdc: 'ward',
  councillor: 'village',
  mp: 'town',
};

const TIER_ROLE_LABEL: Record<Exclude<CampaignTier, 'national'>, string> = {
  vdc: 'VDC Candidate',
  councillor: 'Ward Councillor Rival',
  mp: 'MP Constituency Rival',
};

export function resolveCampaignTierForOffice(office: OfficeId): CampaignTier {
  if (office <= 1) return 'vdc';
  if (office === 2) return 'councillor';
  if (office === 3) return 'mp';
  return 'national';
}

export function getEffectiveCampaignTier(state: GameState): CampaignTier {
  const fromState = state.activeCampaignTier ?? state.wardCampaign?.activeCampaignTier ?? 'vdc';
  const fromOffice = resolveCampaignTierForOffice(state.office);
  return TIER_RANK[fromOffice] >= TIER_RANK[fromState] ? fromOffice : fromState;
}

export function normalizeRivalTier(rival: LocalPartyRival): CampaignTier {
  if (rival.officeTier) return rival.officeTier;
  if (rival.areaKind === 'ward') return 'vdc';
  if (rival.areaKind === 'village') return 'councillor';
  return 'mp';
}

function pickLocalRivalPerson(
  state: GameState,
  usedIds: Set<string>,
  usedNames: Set<string>,
  preferPol: boolean,
  rng: CampaignRng
): { name: string; sourcePersonId?: string } {
  const citizenPool = Array.isArray(state.citizens)
    ? state.citizens
    : (state.people ?? []).filter((p) => (p.roleType ?? p.directoryCategory ?? 'citizen') === 'citizen');
  const citizenIds = new Set(citizenPool.map((c) => c.id));
  const citizenNames = new Set(citizenPool.map((c) => c.name.trim().toLowerCase()));

  const politicianPool = (
    Array.isArray(state.politicians)
      ? state.politicians
      : (state.people ?? []).filter((p) => (p.roleType ?? p.directoryCategory) === 'politician')
  ).filter((p) => p.age >= 23 && p.age <= 72);
  const polPersonnel = state.personnel.filter((p) => p.alive && !p.retired);

  const isEligible = (id: string, name: string): boolean => {
    const norm = name.trim().toLowerCase();
    return (
      !usedIds.has(id) &&
      !usedNames.has(name) &&
      !citizenIds.has(id) &&
      !citizenNames.has(norm)
    );
  };

  const firstList = preferPol ? polPersonnel : politicianPool;
  const secondList = preferPol ? politicianPool : polPersonnel;
  for (const p of firstList) {
    if (isEligible(p.id, p.name)) {
      usedIds.add(p.id);
      usedNames.add(p.name);
      return { name: p.name, sourcePersonId: p.id };
    }
  }
  for (const p of secondList) {
    if (isEligible(p.id, p.name)) {
      usedIds.add(p.id);
      usedNames.add(p.name);
      return { name: p.name, sourcePersonId: p.id };
    }
  }
  for (let attempt = 0; attempt < 8; attempt++) {
    const name = `${pick(FIRST_NAMES, rng)} ${pick(LAST_NAMES, rng)}`;
    if (!usedNames.has(name) && !citizenNames.has(name.trim().toLowerCase())) {
      usedNames.add(name);
      return { name };
    }
  }
  return { name: `${pick(FIRST_NAMES, rng)} ${pick(LAST_NAMES, rng)}` };
}

export function generateTierRivals(
  state: GameState,
  tier: Exclude<CampaignTier, 'national'>,
  existingRivals: LocalPartyRival[] = [],
  rng: CampaignRng = Math.random
): LocalPartyRival[] {
  const areas = getAreaNames(state);
  const candidateParties = ALL_RIVAL_PARTIES.filter((p) => p !== state.playerPartyId);
  const partyPool = candidateParties.length >= 2 ? candidateParties : ALL_RIVAL_PARTIES;
  const usedNames = new Set<string>([state.playerName, ...existingRivals.map((r) => r.name)]);
  const usedIds = new Set<string>(
    existingRivals.map((r) => r.sourcePersonId).filter((id): id is string => Boolean(id))
  );

  const areaKind = TIER_AREA_KIND[tier];
  const areaName =
    tier === 'vdc' ? areas.ward : tier === 'councillor' ? areas.village : areas.town;
  const baseSupport = tier === 'vdc' ? 34 : tier === 'councillor' ? 38 : 42;
  const preferPol = tier !== 'vdc';

  const chosenParties = [...partyPool]
    .sort(() => rng() - 0.5)
    .slice(0, Math.min(3, partyPool.length));

  return chosenParties.map((pid, idx) => {
    const person = pickLocalRivalPerson(state, usedIds, usedNames, preferPol && idx === 0, rng);
    const isRuling = pid === state.stateMetrics.rulingPartyId;
    const support = clamp(
      baseSupport + (isRuling ? 10 : -4) + Math.floor(rng() * 18) - idx * 6,
      14,
      62
    );
    return {
      id: `lr_${areaKind}_${pid}_${idx}_${tier}`,
      name: person.name,
      partyId: pid,
      areaKind,
      areaName,
      supportPct: support,
      sourcePersonId: person.sourcePersonId,
      officeTier: tier,
      roleLabel: idx === 0 && tier !== 'vdc' ? `${TIER_ROLE_LABEL[tier]} (Incumbent)` : TIER_ROLE_LABEL[tier],
      isPrimaryIncumbent: idx === 0 && tier !== 'vdc',
    };
  });
}

export function generateLocalPartyRivals(
  state: GameState,
  rng: CampaignRng = Math.random
): LocalPartyRival[] {
  const vdc = generateTierRivals(state, 'vdc', [], rng);
  const councillor = generateTierRivals(state, 'councillor', vdc, rng);
  const mp = generateTierRivals(state, 'mp', [...vdc, ...councillor], rng);
  return [...vdc, ...councillor, ...mp];
}

export function ensureWardCampaignState(
  state: GameState,
  rng: CampaignRng = Math.random
): WardCampaignState {
  const areaLabel = `${state.homeWard}, ${state.homeVillage}`;
  const existing = state.wardCampaign;
  const activeTier = getEffectiveCampaignTier(state);
  const activeRank = TIER_RANK[activeTier];

  const areaMatches = existing && existing.lastAreaName === areaLabel;
  let rivals: LocalPartyRival[] =
    areaMatches && Array.isArray(existing.localRivals)
      ? existing.localRivals.map((r) => ({
          ...r,
          officeTier: normalizeRivalTier(r),
          roleLabel: r.roleLabel ?? TIER_ROLE_LABEL[normalizeRivalTier(r) as Exclude<CampaignTier, 'national'>] ?? 'Local Rival',
        }))
      : [];

  // Always ensure VDC rivals exist once initialized
  if (!rivals.some((r) => normalizeRivalTier(r) === 'vdc')) {
    rivals = [...rivals, ...generateTierRivals(state, 'vdc', rivals, rng)];
  }
  // Only generate Ward Councillor rivals if activeCampaignTier >= councillor
  if (activeRank >= TIER_RANK.councillor && !rivals.some((r) => normalizeRivalTier(r) === 'councillor')) {
    rivals = [...rivals, ...generateTierRivals(state, 'councillor', rivals, rng)];
  }
  // Only generate MP rivals if activeCampaignTier >= mp
  if (activeRank >= TIER_RANK.mp && !rivals.some((r) => normalizeRivalTier(r) === 'mp')) {
    rivals = [...rivals, ...generateTierRivals(state, 'mp', rivals, rng)];
  }

  return {
    budgetSpent: existing?.budgetSpent ?? 0,
    carsDeployed: existing?.carsDeployed ?? 0,
    flierTier: existing?.flierTier ?? 'none',
    flierSpend: existing?.flierSpend ?? 0,
    carSpend: existing?.carSpend ?? 0,
    lastAreaName: areaLabel,
    localRivals: rivals,
    activeCampaignTier: activeTier,
  };
}

/**
 * Single source of truth for BOTH Territory → Named Local Party Rivals
 * and Party HQ → Primaries. Strictly hides Ward Councillor and MP rivals
 * until the player starts campaigning for (or holds) those tiers.
 */
export function getVisibleLocalRivals(
  state: GameState,
  filterTier: CampaignTier | 'all' = 'all'
): LocalPartyRival[] {
  const effectiveTier = getEffectiveCampaignTier(state);
  const maxRank = TIER_RANK[effectiveTier];
  const all = state.wardCampaign?.localRivals ?? [];
  return all
    .map((r) => ({ ...r, officeTier: normalizeRivalTier(r) }))
    .filter((r) => {
      const rRank = TIER_RANK[r.officeTier!];
      if (rRank > maxRank) return false;
      if (filterTier !== 'all' && r.officeTier !== filterTier) return false;
      return true;
    });
}

export function officeIdToContestedTier(
  office: OfficeId | null | undefined
): ContestedOfficeTier | null {
  if (office === 1) return 'vdc';
  if (office === 2) return 'councillor';
  if (office === 3) return 'mp';
  return null;
}

export function contestedTierToOfficeId(tier: ContestedOfficeTier): OfficeId {
  if (tier === 'vdc') return 1;
  if (tier === 'councillor') return 2;
  return 3;
}

/**
 * SINGLE SOURCE OF TRUTH for which single office the player is currently
 * contesting: 'vdc' | 'councillor' | 'mp' | null.
 */
export function getActiveContestedOffice(
  state: GameState
): ContestedOfficeTier | null {
  if (state.activeContestedOffice === null) return null;
  if (
    state.activeContestedOffice === 'vdc' ||
    state.activeContestedOffice === 'councillor' ||
    state.activeContestedOffice === 'mp'
  ) {
    return state.activeContestedOffice;
  }
  // Fallback for legacy saves / fixtures that omitted activeContestedOffice
  const seat = state.primaryNominationSeat;
  if (
    seat &&
    (seat.office === 1 || seat.office === 2 || seat.office === 3) &&
    (state.playerPartyId === 'IND' || seat.partyId === state.playerPartyId)
  ) {
    return officeIdToContestedTier(seat.office);
  }
  return officeIdToContestedTier(state.primaryWonForOffice);
}

/**
 * Returns the single office (1=VDC, 2=Councillor, 3=MP) for which the player
 * currently holds an active contested/nominated office, or null if none.
 */
export function getActiveNominationOffice(state: GameState): OfficeId | null {
  const contested = getActiveContestedOffice(state);
  if (contested) return contestedTierToOfficeId(contested);
  return null;
}

/**
 * Strict single contest-tier resolution for Territory & Party HQ standings.
 * When contesting an office, strictly locks to that office's tier (no mixing).
 */
export function getActiveContestTier(
  state: GameState
): ContestedOfficeTier {
  const contested = getActiveContestedOffice(state);
  if (contested) return contested;
  const eff = getEffectiveCampaignTier(state);
  return eff === 'national' ? 'mp' : eff;
}

export function getTierOfficeId(
  tier: ContestedOfficeTier
): OfficeId {
  return contestedTierToOfficeId(tier);
}

export function formatRankLabel(rank: number, won: boolean): string {
  const suffix =
    rank % 100 >= 11 && rank % 100 <= 13
      ? 'th'
      : rank % 10 === 1
      ? 'st'
      : rank % 10 === 2
      ? 'nd'
      : rank % 10 === 3
      ? 'rd'
      : 'th';
  if (won || rank === 1) return `${rank}${suffix} — Winner`;
  if (rank === 2) return `${rank}${suffix} — Runner-up`;
  return `${rank}${suffix}`;
}

export function computePlayerSupportScore(
  state: GameState,
  tier: ContestedOfficeTier
): number {
  const officeId = getTierOfficeId(tier);
  const thresholds = computePopulationElectionThresholds(state, officeId);
  const folRatio = Math.min(2.2, state.following / Math.max(1, thresholds.recommendedFollowers));
  const infRatio = Math.min(2.0, state.influence / Math.max(1, thresholds.recommendedInfluence));
  const effort = computeCampaignEffortBonus(state.wardCampaign);
  const sabPenalty =
    state.leadershipSabotage?.active && state.leadershipSabotage.partyId === state.playerPartyId
      ? state.leadershipSabotage.backingPenaltyPct * 0.45
      : 0;
  const scandalDrag = state.crimeHeat >= 25 ? Math.min(10, Math.round((state.crimeHeat - 20) * 0.25)) : 0;
  const raw =
    14 +
    folRatio * 12 +
    infRatio * 8 +
    state.stats.approval * 0.16 +
    (state.nameRecognition ?? 0) * 0.1 +
    effort.totalOddsBonus * 0.65 -
    sabPenalty -
    scandalDrag;
  return Math.max(8, Math.min(76, Math.round(raw)));
}

/**
 * Single source of truth for standings shown in:
 *  - Party HQ -> Primaries & Party Nominations
 *  - Territory -> Named Local Party Rivals
 *  - General Election Ballot & Tally
 *
 * HARD GUARD: Only includes the player's own name & % when
 * `targetTier === getActiveContestedOffice(state)`. For all other tiers
 * (or when `activeContestedOffice === null`), returns NPC rivals ONLY.
 */
export function getActiveContestStandings(
  state: GameState,
  tierOverride?: ContestedOfficeTier
): ContestStandingRow[] {
  const activeContested = getActiveContestedOffice(state);
  const targetTier = tierOverride ?? activeContested ?? getActiveContestTier(state);
  const officeId = getTierOfficeId(targetTier);
  const thresholds = computePopulationElectionThresholds(state, officeId);

  const storedTierRivals = (state.wardCampaign?.localRivals ?? [])
    .map((r) => ({ ...r, officeTier: normalizeRivalTier(r) }))
    .filter((r) => r.officeTier === targetTier);
  const tierRivals =
    storedTierRivals.length > 0
      ? storedTierRivals
      : (() => {
          let seed = 0;
          const key = `${state.homeWard}|${targetTier}|${state.playerPartyId}`;
          for (let i = 0; i < key.length; i++) {
            seed = (seed * 31 + key.charCodeAt(i)) >>> 0;
          }
          const detRng = () => {
            seed = (seed * 1664525 + 1013904223) >>> 0;
            return seed / 0xffffffff;
          };
          return generateTierRivals(
            state,
            targetTier,
            state.wardCampaign?.localRivals ?? [],
            detRng
          );
        })();

  const includePlayer = activeContested !== null && targetTier === activeContested;
  const playerScore = includePlayer ? computePlayerSupportScore(state, targetTier) : 0;
  const areaLabel =
    targetTier === 'vdc' || targetTier === 'councillor'
      ? state.homeWard
      : thresholds.areaName;

  const rawRows: (Omit<ContestStandingRow, 'supportPct' | 'rank'> & { rawScore: number })[] = [
    ...(includePlayer
      ? [
          {
            id: 'player',
            name: state.playerName,
            partyId: state.playerPartyId,
            isPlayer: true,
            officeTier: targetTier,
            roleLabel:
              targetTier === 'vdc'
                ? 'Your VDC Bid'
                : targetTier === 'councillor'
                ? 'Your Ward Bid'
                : 'Your MP Bid',
            areaName: areaLabel,
            rawScore: playerScore,
          },
        ]
      : []),
    ...tierRivals.map((r) => ({
      id: r.id,
      name: r.name,
      partyId: r.partyId,
      isPlayer: false,
      officeTier: targetTier,
      roleLabel: r.roleLabel ?? TIER_ROLE_LABEL[targetTier],
      areaName: r.areaName,
      rawScore: Math.max(6, Math.round(r.supportPct)),
    })),
  ];

  if (rawRows.length === 0) return [];

  const totalRaw = rawRows.reduce((s, r) => s + r.rawScore, 0) || 1;
  const pctRows = rawRows.map((r) => ({
    id: r.id,
    name: r.name,
    partyId: r.partyId,
    isPlayer: r.isPlayer,
    officeTier: r.officeTier,
    roleLabel: r.roleLabel,
    areaName: r.areaName,
    rawScore: r.rawScore,
    supportPct: Math.max(1, Math.round((r.rawScore / totalRaw) * 100)),
  }));

  // Sort strictly descending by supportPct (tie-break by rawScore, then name)
  pctRows.sort(
    (a, b) =>
      b.supportPct - a.supportPct ||
      b.rawScore - a.rawScore ||
      a.name.localeCompare(b.name)
  );

  // Reconcile rounding so total share equals exactly 100%
  const sumPct = pctRows.reduce((s, r) => s + r.supportPct, 0);
  if (pctRows.length > 0 && sumPct !== 100) {
    pctRows[0] = {
      ...pctRows[0],
      supportPct: Math.max(1, pctRows[0].supportPct + (100 - sumPct)),
    };
  }

  return pctRows.map(({ rawScore: _raw, ...row }, idx) => ({
    ...row,
    rank: idx + 1,
  }));
}

export function getRigBallotParameters(
  state: GameState,
  tier: ContestedOfficeTier
): {
  rigCost: number;
  rigInfluenceCost: number;
  rigBoostPct: number;
  rigRiskPct: number;
} {
  const rigCost = tier === 'vdc' ? 4500 : tier === 'councillor' ? 15000 : 45000;
  const rigInfluenceCost = tier === 'vdc' ? 5 : tier === 'councillor' ? 8 : 12;
  const rigBoostPct = tier === 'vdc' ? 16 : tier === 'councillor' ? 14 : 12;
  const riskBase = tier === 'vdc' ? 38 : tier === 'councillor' ? 46 : 54;
  const heatExtra = Math.min(24, Math.round((state.crimeHeat ?? 0) * 0.35));
  const rigRiskPct = clamp(riskBase + heatExtra, 32, 82);
  return { rigCost, rigInfluenceCost, rigBoostPct, rigRiskPct };
}

/**
 * Cleanly withdraws the player's current nomination ticket so they can
 * unlock and contest a different office (VDC, Ward Councillor, or MP).
 */
export function withdrawActiveNomination(
  state: GameState
): { state: GameState; ok: boolean; message: string } {
  const activeOffice = getActiveNominationOffice(state);
  if (activeOffice === null) {
    return {
      state,
      ok: false,
      message: 'You do not hold an active election nomination to withdraw.',
    };
  }
  const officeLabel =
    activeOffice === 1
      ? 'VDC Member'
      : activeOffice === 2
      ? 'Ward Councillor'
      : 'Member of Parliament (MP)';
  const message = `Withdrew from ${officeLabel} nomination. You may now contest a different office.`;
  return {
    ok: true,
    message,
    state: {
      ...state,
      primaryWonForOffice: null,
      primaryNominationSeat: null,
      activeContestedOffice: null,
      logs: [
        mkLog(state.age, state.year, 'career', `Withdrew ${officeLabel} Nomination`, message),
        ...state.logs,
      ].slice(0, 80),
    },
  };
}

export function updateLocalRivalsSupportTick(
  state: GameState,
  rng: CampaignRng = Math.random
): GameState {
  if (!state.wardCampaign || !Array.isArray(state.wardCampaign.localRivals)) {
    return state;
  }
  const unresolvedNeeds = (state.rankScopedNeeds ?? []).filter((n) => !n.resolved).length;
  const effort = computeCampaignEffortBonus(state.wardCampaign);
  const playerNeglect = effort.totalSpend < 2000 && effort.carBonus === 0;
  const scandalBoost = state.crimeHeat >= 20 ? 3 : 0;
  const lowApprovalBoost = state.stats.approval < 45 ? 3 : state.stats.approval < 55 ? 1 : 0;
  const poorOfficeBoost =
    state.office >= 1 && (state.dutiesDoneThisYear?.length ?? 0) === 0 ? 2 : 0;

  const nextRivals = state.wardCampaign.localRivals.map((r) => {
    const rivalGrind = 1 + Math.round(rng() * 4); // rivals campaign & fundraise every tick
    const needsGain = unresolvedNeeds > 0 ? Math.min(4, unresolvedNeeds) : 0;
    const neglectGain = playerNeglect ? 1 : -1;
    const variance = Math.round((rng() - 0.35) * 4);
    const delta = rivalGrind + needsGain + neglectGain + scandalBoost + lowApprovalBoost + poorOfficeBoost + variance;
    // Also apply slight natural churn when player strongly campaigns
    const dampenedDelta = effort.totalOddsBonus >= 12 ? delta - 2 : delta;
    const newSupport = clamp(r.supportPct + dampenedDelta, 8, 86);
    return {
      ...r,
      supportPct: newSupport,
    };
  });
  return {
    ...state,
    wardCampaign: {
      ...state.wardCampaign,
      localRivals: nextRivals,
    },
  };
}

export function startCampaignForTier(
  state: GameState,
  targetTier: CampaignTier,
  rng: CampaignRng = Math.random
): { state: GameState; unlockedNew: boolean; message: string } {
  const prevTier = getEffectiveCampaignTier(state);
  const nextTier =
    TIER_RANK[targetTier] >= TIER_RANK[prevTier] ? targetTier : prevTier;
  const campaignBase = ensureWardCampaignState(
    { ...state, activeCampaignTier: nextTier },
    rng
  );
  const existingRivals = state.wardCampaign?.localRivals ?? [];
  const nextHadTarget =
    targetTier === 'national' ||
    existingRivals.some((r) => normalizeRivalTier(r) === targetTier);
  const unlockedNew = TIER_RANK[nextTier] > TIER_RANK[prevTier] || !nextHadTarget;

  const tierName =
    targetTier === 'vdc'
      ? 'VDC Member'
      : targetTier === 'councillor'
      ? 'Ward Councillor'
      : targetTier === 'mp'
      ? 'Member of Parliament (MP)'
      : 'National Executive';

  const message = unlockedNew
    ? `${tierName} campaign launched! ${tierName} rivals are now active in both Territory and Party HQ → Primaries.`
    : `${tierName} campaign is already active.`;

  const currentTicket =
    state.primaryNominationSeat?.office ??
    (state.primaryWonForOffice && state.primaryWonForOffice <= 3 ? state.primaryWonForOffice : null);
  const nextContestedOffice: ContestedOfficeTier | null =
    currentTicket !== null
      ? officeIdToContestedTier(currentTicket)
      : state.playerPartyId === 'IND'
      ? state.activeContestedOffice ?? null
      : null;

  const nextState: GameState = {
    ...state,
    activeCampaignTier: nextTier,
    activeContestedOffice: nextContestedOffice,
    wardCampaign: {
      ...campaignBase,
      activeCampaignTier: nextTier,
    },
    logs: unlockedNew
      ? [
          mkLog(state.age, state.year, 'career', `Launched ${tierName} Campaign`, message),
          ...state.logs,
        ].slice(0, 80)
      : state.logs,
  };
  return { state: nextState, unlockedNew, message };
}

export interface CampaignEffortBreakdown {
  totalSpend: number;
  budgetBonus: number;
  carBonus: number;
  flierBonus: number;
  totalOddsBonus: number;
  primaryStrengthBonus: number;
  diminishingReturnsActive: boolean;
}

/**
 * Diminishing-returns curve so money strongly helps local vote share and
 * primary standing without ever guaranteeing 100% victory.
 */
export function computeCampaignEffortBonus(
  campaign?: WardCampaignState
): CampaignEffortBreakdown {
  if (!campaign) {
    return {
      totalSpend: 0,
      budgetBonus: 0,
      carBonus: 0,
      flierBonus: 0,
      totalOddsBonus: 0,
      primaryStrengthBonus: 0,
      diminishingReturnsActive: false,
    };
  }
  const budgetSpent = Math.max(0, campaign.budgetSpent || 0);
  const carSpend = Math.max(0, campaign.carSpend || 0);
  const flierSpend = Math.max(0, campaign.flierSpend || 0);
  const totalSpend = budgetSpent + carSpend + flierSpend;

  // Smooth exponential saturation: P15k -> ~5.8, P35k -> ~11, P75k -> ~15.4, extreme -> <=18
  const budgetBonus = Number((18 * (1 - Math.exp(-budgetSpent / 38000))).toFixed(1));
  // Cars: strong early mobility, diminishing past 4 cars, capped at +8
  const cars = Math.max(0, Math.min(MAX_CAMPAIGN_CARS, campaign.carsDeployed || 0));
  const carBonus = Number((8 * (1 - Math.exp(-cars / 3.2))).toFixed(1));
  // Fliers: visibility saturates cleanly around +7
  const flierBonus = Number((7 * (1 - Math.exp(-flierSpend / 9000))).toFixed(1));

  const rawTotal = budgetBonus + carBonus + flierBonus;
  const totalOddsBonus = Math.min(26, Math.round(rawTotal));
  const primaryStrengthBonus = Math.min(24, Math.round(rawTotal * 0.92));

  return {
    totalSpend,
    budgetBonus,
    carBonus,
    flierBonus,
    totalOddsBonus,
    primaryStrengthBonus,
    diminishingReturnsActive: budgetSpent >= 35000 || flierSpend >= 12000 || cars >= 5,
  };
}

function erodeRivalsAndSwingLocalVoters(
  state: GameState,
  rivals: LocalPartyRival[],
  rivalDrop: number,
  voterSwing: number
): { nextRivals: LocalPartyRival[]; nextSettlements: GameState['settlements'] } {
  const nextRivals = rivals.map((r) => ({
    ...r,
    supportPct: clamp(r.supportPct - Math.max(0, Math.round(rivalDrop)), 6, 75),
  }));
  const favorRuling = state.route !== 'opposition';
  const homeLower = (state.homeVillage || '').toLowerCase();
  const nextSettlements = state.settlements.map((s) => {
    if (!s.name.toLowerCase().includes(homeLower)) return s;
    const swing = Math.max(0, Math.round(voterSwing));
    return {
      ...s,
      loyalists: favorRuling
        ? s.loyalists + Math.min(s.opposition, swing)
        : Math.max(0, s.loyalists - Math.min(s.loyalists, swing)),
      opposition: favorRuling
        ? Math.max(0, s.opposition - Math.min(s.opposition, swing))
        : s.opposition + Math.min(s.loyalists, swing),
    };
  });
  return { nextRivals, nextSettlements };
}

export function commitWardCampaignBudget(
  state: GameState,
  rawAmount: number,
  rng: CampaignRng = Math.random
): { state: GameState; ok: boolean; message: string } {
  if (state.inPrisonYears > 0) {
    return { state, ok: false, message: 'Cannot run local campaigns while incarcerated.' };
  }
  const amount = Math.round(rawAmount);
  if (amount <= 0) {
    return { state, ok: false, message: 'Choose a campaign budget above P0.' };
  }
  if (state.bankBalance < amount) {
    return { state, ok: false, message: `Insufficient funds — need ${fmtPula(amount)}.` };
  }

  const campaign = ensureWardCampaignState(state, rng);
  const beforeEffort = computeCampaignEffortBonus(campaign);
  const nextBudgetSpent = campaign.budgetSpent + amount;
  const nextCampaignDraft: WardCampaignState = {
    ...campaign,
    budgetSpent: nextBudgetSpent,
  };
  const afterEffort = computeCampaignEffortBonus(nextCampaignDraft);
  const marginalOddsGain = Math.max(0, afterEffort.totalOddsBonus - beforeEffort.totalOddsBonus);

  // Diminishing returns factor for supporter gain past P35,000
  const dimFactor = 1 / (1 + campaign.budgetSpent / 45000);
  const followerGain = Math.max(40, Math.round((amount / 22) * dimFactor));
  const trustGain = Math.max(1, Math.min(9, Math.round((amount / 4500) * dimFactor)));
  const recGain = Math.max(1, Math.min(6, Math.round((amount / 8000) * dimFactor)));
  const rivalDrop = Math.max(1, Math.min(5, Math.round((amount / 9000) * dimFactor)));
  const voterSwing = Math.max(80, Math.round((amount / 18) * dimFactor));

  const { nextRivals, nextSettlements } = erodeRivalsAndSwingLocalVoters(
    state,
    campaign.localRivals,
    rivalDrop,
    voterSwing
  );
  const nextCampaign: WardCampaignState = {
    ...nextCampaignDraft,
    localRivals: nextRivals,
  };

  const areaLabel = `${state.homeWard}, ${state.homeVillage}`;
  const billed = logBankTransaction(
    state,
    amount,
    'outflow',
    'political',
    `Campaign Budget (${areaLabel}): -${fmtPula(amount)}`
  );

  const dimNote = afterEffort.diminishingReturnsActive
    ? ' Diminishing returns now apply — spend alone cannot guarantee 100%.'
    : '';
  const message = `Committed ${fmtPula(amount)} to ${areaLabel} (+${followerGain.toLocaleString()} supporters, +${trustGain}% ward trust, +${marginalOddsGain}% odds).${dimNote}`;

  return {
    ok: true,
    message,
    state: {
      ...billed,
      wardCampaign: nextCampaign,
      homeWardTrust: clamp(state.homeWardTrust + trustGain),
      following: state.following + followerGain,
      nameRecognition: clamp((state.nameRecognition ?? 0) + recGain),
      settlements: nextSettlements,
      logs: [
        mkLog(state.age, state.year, 'career', `Ward Campaign Spend (${fmtPula(amount)})`, message),
        ...state.logs,
      ].slice(0, 80),
    },
  };
}

export function deployCampaignCar(
  state: GameState,
  count = 1,
  rng: CampaignRng = Math.random
): { state: GameState; ok: boolean; message: string } {
  if (state.inPrisonYears > 0) {
    return { state, ok: false, message: 'Cannot deploy campaign vehicles while incarcerated.' };
  }
  const campaign = ensureWardCampaignState(state, rng);
  const addCount = Math.max(1, Math.round(count));
  if (campaign.carsDeployed >= MAX_CAMPAIGN_CARS) {
    return {
      state,
      ok: false,
      message: `Maximum ${MAX_CAMPAIGN_CARS} campaign vehicles are already deployed in ${state.homeWard}.`,
    };
  }
  const actualAdd = Math.min(addCount, MAX_CAMPAIGN_CARS - campaign.carsDeployed);
  const cost = actualAdd * CAMPAIGN_CAR_COST;
  if (state.bankBalance < cost) {
    return {
      state,
      ok: false,
      message: `Insufficient funds — deploying ${actualAdd} campaign car(s) costs ${fmtPula(cost)}.`,
    };
  }

  const nextCars = campaign.carsDeployed + actualAdd;
  const dimFactor = 1 / (1 + campaign.carsDeployed * 0.28);
  const followerGain = Math.max(90, Math.round(actualAdd * 260 * dimFactor));
  const trustGain = Math.max(1, Math.round(actualAdd * 3 * dimFactor));
  const rivalDrop = Math.max(1, Math.round(actualAdd * 2 * dimFactor));
  const voterSwing = Math.max(120, Math.round(actualAdd * 380 * dimFactor));

  const { nextRivals, nextSettlements } = erodeRivalsAndSwingLocalVoters(
    state,
    campaign.localRivals,
    rivalDrop,
    voterSwing
  );
  const nextCampaign: WardCampaignState = {
    ...campaign,
    carsDeployed: nextCars,
    carSpend: campaign.carSpend + cost,
    localRivals: nextRivals,
  };

  const billed = logBankTransaction(
    state,
    cost,
    'outflow',
    'political',
    `Campaign Cars Deployed (${actualAdd}x, ${state.homeWard}): -${fmtPula(cost)}`
  );
  const effort = computeCampaignEffortBonus(nextCampaign);
  const message = `Deployed ${actualAdd} campaign vehicle(s) (${nextCars}/${MAX_CAMPAIGN_CARS} active) for door-to-door & convoy reach (+${followerGain} supporters, car bonus +${effort.carBonus}%).`;

  return {
    ok: true,
    message,
    state: {
      ...billed,
      wardCampaign: nextCampaign,
      homeWardTrust: clamp(state.homeWardTrust + trustGain),
      following: state.following + followerGain,
      settlements: nextSettlements,
      logs: [
        mkLog(state.age, state.year, 'career', `Deployed ${actualAdd} Campaign Car(s)`, message),
        ...state.logs,
      ].slice(0, 80),
    },
  };
}

export function distributeCampaignFliers(
  state: GameState,
  tierId: Exclude<FlierTierId, 'none'>,
  rng: CampaignRng = Math.random
): { state: GameState; ok: boolean; message: string } {
  if (state.inPrisonYears > 0) {
    return { state, ok: false, message: 'Cannot print fliers while incarcerated.' };
  }
  const spec = FLIER_TIERS.find((t) => t.id === tierId);
  if (!spec) {
    return { state, ok: false, message: 'Unknown flier print tier.' };
  }
  if (state.bankBalance < spec.cost) {
    return {
      state,
      ok: false,
      message: `Insufficient funds — ${spec.label} costs ${fmtPula(spec.cost)}.`,
    };
  }

  const campaign = ensureWardCampaignState(state, rng);
  const dimFactor = 1 / (1 + campaign.flierSpend / 12000);
  const followerGain = Math.max(60, Math.round(spec.followingGain * dimFactor));
  const trustGain = Math.max(1, Math.round(spec.trustGain * dimFactor));
  const recGain = Math.max(1, Math.round(spec.recognitionGain * dimFactor));
  const rivalDrop = Math.max(1, Math.round((spec.baseBonus * 0.55) * dimFactor));
  const voterSwing = Math.max(100, Math.round(spec.followingGain * 1.15 * dimFactor));

  const tierRank: Record<FlierTierId, number> = {
    none: 0,
    basic: 1,
    ward_blitz: 2,
    saturation: 3,
  };
  const nextFlierTier =
    tierRank[tierId] >= tierRank[campaign.flierTier] ? tierId : campaign.flierTier;

  const { nextRivals, nextSettlements } = erodeRivalsAndSwingLocalVoters(
    state,
    campaign.localRivals,
    rivalDrop,
    voterSwing
  );
  const nextCampaign: WardCampaignState = {
    ...campaign,
    flierTier: nextFlierTier,
    flierSpend: campaign.flierSpend + spec.cost,
    localRivals: nextRivals,
  };

  const billed = logBankTransaction(
    state,
    spec.cost,
    'outflow',
    'political',
    `Campaign Fliers (${spec.label}, ${state.homeWard}): -${fmtPula(spec.cost)}`
  );
  const effort = computeCampaignEffortBonus(nextCampaign);
  const message = `Distributed ${spec.printCount} (${spec.label}) across ${state.homeWard} (+${followerGain} supporters, +${recGain} Name Recog, flier bonus +${effort.flierBonus}%).`;

  return {
    ok: true,
    message,
    state: {
      ...billed,
      wardCampaign: nextCampaign,
      homeWardTrust: clamp(state.homeWardTrust + trustGain),
      following: state.following + followerGain,
      nameRecognition: clamp((state.nameRecognition ?? 0) + recGain),
      settlements: nextSettlements,
      logs: [
        mkLog(state.age, state.year, 'career', `Printed ${spec.label} Fliers`, message),
        ...state.logs,
      ].slice(0, 80),
    },
  };
}

export function runAnnualSabotageTick(
  state: GameState,
  nextYear: number,
  rng: CampaignRng = Math.random
): {
  leadershipSabotage: LeadershipSabotageState | null;
  extraLogs: LifeLogEntry[];
  extraRumors: RumorItem[];
  approvalDelta: number;
  loyaltyDelta: number;
  eldersDelta: number;
  followingDelta: number;
  primaryBlockedOffice: OfficeId | null;
  newArticles: ChronicleArticle[];
} {
  const sab = state.leadershipSabotage;
  if (!sab || !sab.active) {
    return {
      leadershipSabotage: null,
      extraLogs: [],
      extraRumors: [],
      approvalDelta: 0,
      loyaltyDelta: 0,
      eldersDelta: 0,
      followingDelta: 0,
      primaryBlockedOffice: null,
      newArticles: [],
    };
  }

  // Switching party or taking Party Leader clears the offended leader's hold
  if (
    state.playerPartyId === 'IND' ||
    state.playerPartyId !== sab.partyId ||
    state.isPartyLeader ||
    state.playerPartyRole === 'leader'
  ) {
    return {
      leadershipSabotage: null,
      extraLogs: [
        mkLog(
          state.age,
          nextYear,
          'career',
          `Leadership Sabotage Ended`,
          `No longer exposed to retaliation from ${sab.offenderName}.`
        ),
      ],
      extraRumors: [],
      approvalDelta: 0,
      loyaltyDelta: 0,
      eldersDelta: 0,
      followingDelta: 0,
      primaryBlockedOffice: null,
      newArticles: [],
    };
  }

  const remaining = sab.yearsRemaining - 1;
  const roll = rng();
  const extraLogs: LifeLogEntry[] = [];
  const extraRumors: RumorItem[] = [];
  let approvalDelta = 0;
  let loyaltyDelta = -4;
  let eldersDelta = -4;
  let followingDelta = 0;
  let primaryBlockedOffice: OfficeId | null = null;
  let incident = '';
  let chronicleHeadline = '';
  let chronicleBody = '';

  const lowStanding = (state.partyConfidence ?? 70) < 42 || state.stats.loyalty < 35;

  if (lowStanding && roll < 0.35) {
    chronicleHeadline = `EXPULSION WARNING: ${sab.offenderName} Moves to Discipline ${state.playerName}`;
    incident = `${sab.offenderName} issued a formal NEC demotion & expulsion warning citing disloyalty after your failed ${sab.challengedRoleTitle} bid.`;
    chronicleBody = `${sab.partyId} leadership insiders confirmed a disciplinary dossier has been circulated demanding ${state.playerName} face suspension or demotion.`;
    approvalDelta = -6;
    loyaltyDelta = -7;
    eldersDelta = -8;
  } else if (roll < 0.34) {
    chronicleHeadline = `SABOTAGE: ${sab.partyId} HQ Blocks Endorsements for ${state.playerName}`;
    incident = `${sab.offenderName} blocked official endorsements and withheld ward mobilization support (-8 Elders Goodwill, backing slashed -${sab.backingPenaltyPct}%).`;
    chronicleBody = `Senior branch chairs in ${state.homeVillage} were reportedly ordered by ${sab.offenderName} not to appear on campaign platforms with ${state.playerName}.`;
    eldersDelta = -8;
    followingDelta = -180;
    primaryBlockedOffice = state.office < 3 ? ((state.office + 1) as OfficeId) : null;
  } else if (roll < 0.67) {
    chronicleHeadline = `LEAKED BRIEF: Negative Press Hit Targets ${state.playerName}`;
    incident = `An anonymous briefing traced to ${sab.offenderName}'s camp leaked damaging rumours to tabloids (-7% Approval).`;
    chronicleBody = `Journalists received coordinated WhatsApp dossiers painting ${state.playerName} as a divisive spoiler inside ${sab.partyId}.`;
    approvalDelta = -7;
    followingDelta = -220;
  } else {
    chronicleHeadline = `LEADERSHIP FEUD: ${sab.offenderName} Slashes ${state.playerName}'s Campaign Backing`;
    incident = `Allied donors and ward committees pulled funding under pressure from ${sab.offenderName} (-${sab.backingPenaltyPct}% backing penalty).`;
    chronicleBody = `Party financiers told reporters they were warned off supporting ${state.playerName}'s local rallies following the failed ${sab.challengedRoleTitle} challenge.`;
    approvalDelta = -4;
    loyaltyDelta = -6;
    eldersDelta = -5;
  }

  extraLogs.push(
    mkLog(state.age, nextYear, 'scandal', chronicleHeadline, incident)
  );
  extraRumors.push(
    mkRumor(
      nextYear,
      `WHATSAPP LEAK: ${incident}`,
      'scandal',
      rng
    )
  );

  const pubState = publishChronicleArticle(state, {
    year: nextYear,
    section: 'scandal',
    kicker: 'Leadership Retaliation',
    headline: chronicleHeadline,
    body: chronicleBody,
    isPlayerStory: true,
    isLead: true,
  });
  const addedArticle = pubState.chronicleArticles?.[0];
  const newArticles = addedArticle ? [addedArticle] : [];

  const nextSab: LeadershipSabotageState | null =
    remaining > 0
      ? {
          ...sab,
          yearsRemaining: remaining,
          endorsementsBlocked: true,
          lastIncident: incident,
        }
      : null;

  if (!nextSab) {
    extraLogs.push(
      mkLog(
        state.age,
        nextYear,
        'career',
        `Sabotage Cooling Off After ${sab.partyId} Feud`,
        `${sab.offenderName}'s open retaliation campaign against you has subsided, though party elders remain wary.`
      )
    );
  }

  return {
    leadershipSabotage: nextSab,
    extraLogs,
    extraRumors,
    approvalDelta,
    loyaltyDelta,
    eldersDelta,
    followingDelta,
    primaryBlockedOffice,
    newArticles,
  };
}

/**
 * Dynamically builds rank-scoped community, ward, constituency, and national
 * needs matched to the player's current political office while preserving
 * resolved status for items already addressed in the current year/rank.
 */
export function buildRankScopedNeedsForState(state: GameState): RankScopedNeed[] {
  const areas = getAreaNames(state);
  const m = state.stateMetrics;
  const resolvedMap = new Map<string, number>();
  for (const existing of state.rankScopedNeeds ?? []) {
    if (existing.resolved) {
      resolvedMap.set(existing.id, existing.resolvedYear ?? state.year);
    }
  }
  const withResolved = (item: Omit<RankScopedNeed, 'resolved' | 'resolvedYear'>): RankScopedNeed => ({
    ...item,
    resolved: resolvedMap.has(item.id),
    resolvedYear: resolvedMap.get(item.id),
  });

  if (state.office <= 1) {
    // VDC Member / Citizen: Community & Village needs
    return [
      withResolved({
        id: 'need_vdc_water',
        scope: 'community',
        officeTier: 'vdc',
        title: `Repair ${areas.ward} Borehole & Standpipe`,
        description: `Villagers in ${areas.village} report low water pressure at the central standpipe.`,
        urgency: 3,
        costCash: 2500,
        metricTag: 'Water',
        rewardSummary: '+7% Ward Trust · +4% Appr · +3 Infl',
      }),
      withResolved({
        id: 'need_vdc_lights',
        scope: 'community',
        officeTier: 'vdc',
        title: 'Install Solar Street Lighting',
        description: `Dark footpaths between ${areas.ward} bus stop and compounds raise safety concerns.`,
        urgency: 2,
        costCash: 3200,
        metricTag: 'Safety',
        rewardSummary: '+6% Ward Trust · +4% Appr · +4 Infl',
      }),
      withResolved({
        id: 'need_vdc_cleanup',
        scope: 'community',
        officeTier: 'vdc',
        title: 'Organize Village Cleanup Drive',
        description: `Clear litter around the market square and open drains in ${areas.village}.`,
        urgency: 2,
        costCash: 1200,
        metricTag: 'Sanitation',
        rewardSummary: '+5% Ward Trust · +3% Appr · +250 Fol',
      }),
      withResolved({
        id: 'need_vdc_clinic',
        scope: 'community',
        officeTier: 'vdc',
        title: 'Shorten Village Clinic Queue Times',
        description: `Hire weekend triage volunteers and restock waiting benches at ${areas.village} clinic.`,
        urgency: 3,
        costCash: 2800,
        metricTag: 'Health',
        rewardSummary: '+6% Ward Trust · +5% Appr · +3 Infl',
      }),
      withResolved({
        id: 'need_vdc_kgotla',
        scope: 'community',
        officeTier: 'vdc',
        title: 'Fulfill Local Kgotla Shelter Request',
        description: `Elders requested extra shade canvas, seating, and PA speakers for community briefings.`,
        urgency: 1,
        costCash: 1800,
        metricTag: 'Kgotla',
        rewardSummary: '+5% Ward Trust · +5% Elders · +2 Infl',
      }),
    ];
  }

  if (state.office === 2) {
    // Ward Councillor: Ward-level municipal needs
    return [
      withResolved({
        id: 'need_wc_roads',
        scope: 'ward',
        officeTier: 'councillor',
        title: `Grade & Patch ${areas.ward} Feeder Roads`,
        description: `Minibus operators complain of potholes cutting off residential plots in ${areas.ward}.`,
        urgency: 3,
        costCash: 9500,
        metricTag: 'Roads',
        rewardSummary: '+9% Ward Trust · +6% Appr · +6 Infl',
      }),
      withResolved({
        id: 'need_wc_drainage',
        scope: 'ward',
        officeTier: 'councillor',
        title: 'Clear Stormwater Drainage & Culverts',
        description: `Seasonal rains flood low-lying plots across ${areas.ward} without cleared culverts.`,
        urgency: 3,
        costCash: 8000,
        metricTag: 'Drainage',
        rewardSummary: '+8% Ward Trust · +5% Appr · +5 Infl',
      }),
      withResolved({
        id: 'need_wc_school',
        scope: 'ward',
        officeTier: 'councillor',
        title: 'Expand Local School Classrooms',
        description: `Parents in ${areas.village} report overcrowded Standard 1–4 rooms and broken desks.`,
        urgency: 2,
        costCash: 12500,
        metricTag: 'Education',
        rewardSummary: '+10% Ward Trust · +7% Appr · +7 Infl',
      }),
      withResolved({
        id: 'need_wc_waste',
        scope: 'ward',
        officeTier: 'councillor',
        title: 'Fund Reliable Waste Collection Schedule',
        description: `Overflowing skips near residential blocks require a dedicated collection contract.`,
        urgency: 2,
        costCash: 6500,
        metricTag: 'Waste',
        rewardSummary: '+7% Ward Trust · +4% Appr · +4 Infl',
      }),
      withResolved({
        id: 'need_wc_market',
        scope: 'ward',
        officeTier: 'councillor',
        title: 'Upgrade Ward Market Stalls & Shade',
        description: `Informal traders need covered concrete stalls and clean tap water at the ward rank.`,
        urgency: 2,
        costCash: 7500,
        metricTag: 'Market',
        rewardSummary: '+7% Ward Trust · +5% Appr · +600 Fol',
      }),
    ];
  }

  const constituencyNeeds: RankScopedNeed[] = [
    withResolved({
      id: 'need_const_clinic',
      scope: 'constituency',
      officeTier: state.office === 3 ? 'mp' : 'national',
      title: `${areas.town} & ${areas.village} Healthcare Wing`,
      description: `Constituency residents demand 24-hour maternity staffing and ambulance dispatch.`,
      urgency: 3,
      costCash: state.office === 3 ? 18000 : 0,
      costTreasuryM: state.office >= 4 && state.route === 'ruling' ? 45 : undefined,
      metricTag: 'Health',
      rewardSummary: '+8% Ward Trust · +5% Appr · +6 Infl',
    }),
    withResolved({
      id: 'need_const_jobs',
      scope: 'constituency',
      officeTier: state.office === 3 ? 'mp' : 'national',
      title: `${areas.town} Youth Jobs & Artisan Hub`,
      description: `Unemployed graduates and tradespeople seek local procurement slots and training.`,
      urgency: 3,
      costCash: state.office === 3 ? 22000 : 0,
      costTreasuryM: state.office >= 4 && state.route === 'ruling' ? 55 : undefined,
      metricTag: 'Jobs',
      rewardSummary: '+9% Ward Trust · +6% Appr · +1,100 Fol',
    }),
    withResolved({
      id: 'need_const_infra',
      scope: 'constituency',
      officeTier: state.office === 3 ? 'mp' : 'national',
      title: `Constituency Access Road & Water Link`,
      description: `Connect outlying cattleposts and ${areas.village} wards to the ${areas.town} trunk line.`,
      urgency: 2,
      costCash: state.office === 3 ? 26000 : 0,
      costTreasuryM: state.office >= 4 && state.route === 'ruling' ? 75 : undefined,
      metricTag: 'Infra',
      rewardSummary: '+10% Ward Trust · +5% Appr · +7 Infl',
    }),
  ];

  const isExecutiveRuling = state.office >= 4 && state.route === 'ruling';
  const nationalNeeds: RankScopedNeed[] = [
    withResolved({
      id: 'need_nat_inflation',
      scope: 'national',
      officeTier: state.office === 3 ? 'mp' : 'national',
      title: `National Inflation (${m.inflationRate}% CPI)`,
      description: isExecutiveRuling
        ? 'Deploy Treasury price-relief & food supply interventions to cool household inflation.'
        : `Table a Parliamentary motion challenging rising food and transport costs (${m.inflationRate}% CPI).`,
      urgency: m.inflationRate >= 10 ? 3 : 2,
      costCash: 0,
      costTreasuryM: isExecutiveRuling ? 90 : undefined,
      metricTag: 'Inflation',
      rewardSummary: isExecutiveRuling
        ? '-1.0% Inflation · +6% Appr · +6 Infl'
        : '+5% Appr · +6 Infl · +900 Fol',
    }),
    withResolved({
      id: 'need_nat_power',
      scope: 'national',
      officeTier: state.office === 3 ? 'mp' : 'national',
      title: 'Fuel & Electricity Grid Supply',
      description: isExecutiveRuling
        ? 'Stabilize strategic fuel reserves and solar/coal power maintenance to prevent load-shedding.'
        : 'Demand an urgent Ministerial statement on power outages and fuel reserve security.',
      urgency: 3,
      costCash: 0,
      costTreasuryM: isExecutiveRuling ? 110 : undefined,
      metricTag: 'Power',
      rewardSummary: isExecutiveRuling
        ? '+0.4% GDP · +6% Appr · +7 Infl'
        : '+4% Appr · +6 Infl · +850 Fol',
    }),
    withResolved({
      id: 'need_nat_unemployment',
      scope: 'national',
      officeTier: state.office === 3 ? 'mp' : 'national',
      title: `National Unemployment (${m.unemploymentRate}%)`,
      description: isExecutiveRuling
        ? 'Launch public-works and SME hiring subsidies across provinces.'
        : `Press the floor for binding youth employment quotas (${m.unemploymentRate}% jobless).`,
      urgency: m.unemploymentRate >= 22 ? 3 : 2,
      costCash: 0,
      costTreasuryM: isExecutiveRuling ? 100 : undefined,
      metricTag: 'Jobs',
      rewardSummary: isExecutiveRuling
        ? '-1.2% Unemp · +6% Appr · +6 Infl'
        : '+5% Appr · +7 Infl · +1,000 Fol',
    }),
    withResolved({
      id: 'need_nat_education',
      scope: 'national',
      officeTier: state.office === 3 ? 'mp' : 'national',
      title: 'National Education & Classroom Backlog',
      description: isExecutiveRuling
        ? 'Fund teacher hiring, textbooks, and digital labs nationwide.'
        : 'Co-sponsor a national education standards bill in the National Assembly.',
      urgency: 2,
      costCash: 0,
      costTreasuryM: isExecutiveRuling ? 85 : undefined,
      metricTag: 'Education',
      rewardSummary: isExecutiveRuling
        ? '+0.3% GDP · +5% Appr · +6 Infl'
        : '+4% Appr · +5 Infl · +700 Fol',
    }),
    withResolved({
      id: 'need_nat_defense',
      scope: 'national',
      officeTier: state.office === 3 ? 'mp' : 'national',
      title: `Defense & Border Readiness (${m.militaryStrength}%)`,
      description: isExecutiveRuling
        ? 'Modernize border patrol logistics and barracks readiness nationwide.'
        : 'Request oversight hearings on defense procurement and border staffing.',
      urgency: m.militaryStrength < 60 ? 3 : 1,
      costCash: 0,
      costTreasuryM: isExecutiveRuling ? 95 : undefined,
      metricTag: 'Defense',
      rewardSummary: isExecutiveRuling
        ? '+5% Military · +4% Appr · +6 Infl'
        : '+3% Appr · +5 Infl · +500 Fol',
    }),
  ];

  return state.office === 3
    ? [...constituencyNeeds, ...nationalNeeds]
    : [...nationalNeeds, ...constituencyNeeds.slice(0, 1)];
}

export function addressRankScopedNeed(
  state: GameState,
  needId: string
): { state: GameState; ok: boolean; message: string } {
  if (state.inPrisonYears > 0) {
    return { state, ok: false, message: 'Cannot respond to public needs while incarcerated.' };
  }
  if (state.actionPoints <= 0) {
    return { state, ok: false, message: 'No Action Points left this half-year.' };
  }

  const needs = buildRankScopedNeedsForState(state);
  const target = needs.find((n) => n.id === needId);
  if (!target) {
    return { state, ok: false, message: 'That priority is no longer active for your rank.' };
  }
  if (target.resolved) {
    return { state, ok: false, message: 'Already addressed this cycle.' };
  }
  if (target.costCash > 0 && state.bankBalance < target.costCash) {
    return {
      state,
      ok: false,
      message: `Insufficient funds — need ${fmtPula(target.costCash)}.`,
    };
  }
  if (target.costTreasuryM && state.stateMetrics.treasury < target.costTreasuryM) {
    return {
      state,
      ok: false,
      message: `National Treasury too low — need $${target.costTreasuryM}M.`,
    };
  }

  let working: GameState = target.costCash > 0
    ? logBankTransaction(
        state,
        target.costCash,
        'outflow',
        'political',
        `Public Need (${target.metricTag}): ${target.title} (-${fmtPula(target.costCash)})`
      )
    : { ...state };

  const trustGain =
    target.scope === 'community' ? 6 : target.scope === 'ward' ? 8 : target.scope === 'constituency' ? 9 : 2;
  const apprGain =
    target.scope === 'national' ? 5 : target.scope === 'constituency' ? 5 : 4;
  const inflGain =
    target.scope === 'national' ? 6 : target.scope === 'ward' ? 5 : 4;
  const folGain =
    target.scope === 'national' ? 850 : target.scope === 'constituency' ? 750 : 350;
  const eldersGain = target.id === 'need_vdc_kgotla' ? 5 : 1;

  const nextMetrics = { ...working.stateMetrics };
  if (target.costTreasuryM) {
    nextMetrics.treasury = Math.max(0, nextMetrics.treasury - target.costTreasuryM);
    if (target.id === 'need_nat_inflation') {
      nextMetrics.inflationRate = Number(Math.max(2, nextMetrics.inflationRate - 1.0).toFixed(1));
    } else if (target.id === 'need_nat_unemployment') {
      nextMetrics.unemploymentRate = Number(Math.max(5, nextMetrics.unemploymentRate - 1.2).toFixed(1));
    } else if (target.id === 'need_nat_power') {
      nextMetrics.gdp = Number((nextMetrics.gdp + 0.4).toFixed(1));
    } else if (target.id === 'need_nat_education') {
      nextMetrics.gdp = Number((nextMetrics.gdp + 0.3).toFixed(1));
    } else if (target.id === 'need_nat_defense') {
      nextMetrics.militaryStrength = clamp(nextMetrics.militaryStrength + 5);
    }
  }

  const nextNeeds = needs.map((n) =>
    n.id === needId ? { ...n, resolved: true, resolvedYear: state.year } : n
  );

  const costText = target.costCash > 0
    ? `-${fmtPula(target.costCash)}`
    : target.costTreasuryM
    ? `-$${target.costTreasuryM}M Treasury`
    : 'Parliamentary Motion';
  const message = `Addressed "${target.title}" (${costText}) · ${target.rewardSummary}.`;

  working = {
    ...working,
    actionPoints: Math.max(0, working.actionPoints - 1),
    homeWardTrust: clamp(working.homeWardTrust + trustGain),
    influence: clamp(working.influence + inflGain),
    following: working.following + folGain,
    eldersGoodwill: clamp((working.eldersGoodwill ?? 35) + eldersGain),
    deliveriesCompleted: working.deliveriesCompleted + 1,
    stats: {
      ...working.stats,
      approval: clamp(working.stats.approval + apprGain),
    },
    stateMetrics: nextMetrics,
    rankScopedNeeds: nextNeeds,
    logs: [
      mkLog(state.age, state.year, 'career', `Addressed: ${target.title}`, message),
      ...working.logs,
    ].slice(0, 80),
  };

  return { state: working, ok: true, message };
}
