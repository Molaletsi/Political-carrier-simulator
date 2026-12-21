import {
  FIRST_NAMES,
  LAST_NAMES,
  OFFICES,
  PARTY_ASSET_CATALOG,
  PARTY_REQUEST_CATALOG,
  PARTY_STRUCTURE_ROLE_SPECS,
  PRIMARY_CYCLE_YEARS,
  RUMOR_HANDLES,
} from './constants';
import { publishChronicleArticle } from './chronicleSystem';
import {
  computeCampaignEffortBonus,
  computePopulationElectionThresholds,
  getActiveNominationOffice,
  officeIdToContestedTier,
  resolveCampaignTierForOffice,
  startCampaignForTier,
} from './wardCampaign';
import type {
  ContestedOfficeTier,
  GameState,
  LifeLogEntry,
  NpcCharacter,
  OfficeId,
  PartyAssetKind,
  PartyId,
  PartyRequestKind,
  PartyStructureRoleId,
  PartyStructureSlot,
  PartyTreasuryRequest,
  PrimaryCandidate,
  PrimaryElectionState,
  PrimaryTactic,
  RouteType,
  RumorItem,
} from '../types/game';

export type StructureRng = () => number;

function clamp(n: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, n));
}

function fmt(amount: number): string {
  const abs = Math.abs(Math.round(amount));
  const sign = amount < 0 ? '-' : '';
  return `${sign}$${abs.toLocaleString('en-US')}`;
}

function pick<T>(arr: T[], rng: StructureRng): T {
  return arr[Math.floor(rng() * arr.length)] ?? arr[0];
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
  rng: StructureRng = Math.random
): RumorItem {
  const isWa = rng() < 0.65;
  const pool = isWa ? RUMOR_HANDLES.whatsapp : RUMOR_HANDLES.social;
  return {
    id: `rum_${year}_${Math.random().toString(36).slice(2, 9)}`,
    handle: pool[Math.floor(rng() * pool.length)] ?? '@CivicPulse',
    channel: isWa ? 'WhatsApp Group' : 'CivicPulse',
    text,
    sentiment,
    year,
  };
}

export function createInitialPartyStructures(
  personnel: NpcCharacter[],
  rng: StructureRng = Math.random
): Record<PartyId, PartyStructureSlot[]> {
  const parties: PartyId[] = ['BDP', 'BNF', 'BCP', 'AP', 'IND', 'CUSTOM'];
  const result = {} as Record<PartyId, PartyStructureSlot[]>;

  for (const pid of parties) {
    if (pid === 'IND') {
      result[pid] = [];
      continue;
    }
    const partyPool = personnel.filter((p) => p.alive && !p.retired && p.partyId === pid);
    const fallbackPool = personnel.filter((p) => p.alive && !p.retired);
    const used = new Set<string>();

    result[pid] = PARTY_STRUCTURE_ROLE_SPECS.map((spec) => {
      const candidate =
        partyPool.find((p) => !used.has(p.id)) ??
        fallbackPool.find((p) => !used.has(p.id));
      if (candidate) {
        used.add(candidate.id);
        return {
          role: spec.role,
          title: spec.title,
          description: spec.description,
          npcId: candidate.id,
          holderName: candidate.name,
          isPlayer: false,
          loyalty: candidate.loyalty,
          smarts: candidate.competence,
          integrity: candidate.integrity,
          popularity: candidate.popularity,
        };
      }
      const name = `${pick(FIRST_NAMES, rng)} ${pick(LAST_NAMES, rng)}`;
      return {
        role: spec.role,
        title: spec.title,
        description: spec.description,
        npcId: null,
        holderName: name,
        isPlayer: false,
        loyalty: 55 + Math.floor(rng() * 30),
        smarts: 55 + Math.floor(rng() * 30),
        integrity: 45 + Math.floor(rng() * 35),
        popularity: 45 + Math.floor(rng() * 35),
      };
    });
  }

  return result;
}

export function generateMemberTreasuryRequests(
  year: number,
  partyId: PartyId,
  rng: StructureRng = Math.random
): PartyTreasuryRequest[] {
  if (partyId === 'IND') return [];
  const count = 2;
  const items: PartyTreasuryRequest[] = [];
  for (let i = 0; i < count; i++) {
    const spec = pick(PARTY_REQUEST_CATALOG, rng);
    const name = `${pick(FIRST_NAMES, rng)} ${pick(LAST_NAMES, rng)}`;
    items.push({
      id: `treq_${year}_${i}_${Math.floor(rng() * 99999)}`,
      requesterName: name,
      kind: spec.kind,
      label: spec.label,
      cost: spec.cost,
      loyaltyBonus: 4 + Math.floor(rng() * 5),
      isPlayerRequest: false,
      status: 'pending',
      year,
    });
  }
  return items;
}

export function isPlayerPartyTreasurer(state: GameState): boolean {
  if (state.playerPartyId === 'IND') return false;
  if (state.playerPartyRole === 'treasurer') return true;
  const slots = state.partyStructures[state.playerPartyId] ?? [];
  return slots.some((s) => s.role === 'treasurer' && s.isPlayer);
}

export function canPlayerControlPartyTreasury(state: GameState): boolean {
  return (
    state.playerPartyId !== 'IND' &&
    (isPlayerPartyTreasurer(state) || state.isPartyLeader)
  );
}

export function canEditPartyManifesto(state: GameState): boolean {
  if (state.playerPartyId === 'IND') return false;
  return (
    state.playerPartyId === 'CUSTOM' ||
    state.isPartyLeader ||
    state.playerPartyRole === 'leader' ||
    state.playerPartyRole === 'vice_president'
  );
}

export interface PartyRoleRequirement {
  role: PartyStructureRoleId;
  order: number;
  title: string;
  minLoyalty: number;
  minInfluence: number;
  minOffice: OfficeId;
  minPartyYears: number;
  rivalDifficulty: number; // higher = harder delegate ballot
}

export const PARTY_ROLE_REQUIREMENTS: PartyRoleRequirement[] = [
  { role: 'additional_member', order: 1, title: 'Additional Member', minLoyalty: 20, minInfluence: 0, minOffice: 0, minPartyYears: 0, rivalDifficulty: 28 },
  { role: 'youth_president', order: 2, title: 'Youth Wing President', minLoyalty: 32, minInfluence: 10, minOffice: 0, minPartyYears: 1, rivalDifficulty: 42 },
  { role: 'womens_president', order: 3, title: "Women's Wing President", minLoyalty: 32, minInfluence: 10, minOffice: 0, minPartyYears: 1, rivalDifficulty: 42 },
  { role: 'elections_director', order: 4, title: 'Director of Elections', minLoyalty: 42, minInfluence: 15, minOffice: 0, minPartyYears: 1, rivalDifficulty: 50 },
  { role: 'treasurer', order: 5, title: 'Party Treasurer', minLoyalty: 48, minInfluence: 15, minOffice: 0, minPartyYears: 1, rivalDifficulty: 56 },
  { role: 'elders_chair', order: 6, title: 'Elders Council Chair', minLoyalty: 58, minInfluence: 25, minOffice: 1, minPartyYears: 2, rivalDifficulty: 64 },
  { role: 'secretary_general', order: 7, title: 'Secretary General', minLoyalty: 66, minInfluence: 35, minOffice: 2, minPartyYears: 2, rivalDifficulty: 72 },
  { role: 'chairman', order: 8, title: 'Party Chairman / Chairperson', minLoyalty: 74, minInfluence: 45, minOffice: 2, minPartyYears: 3, rivalDifficulty: 80 },
  { role: 'vice_president', order: 9, title: 'Party Vice President', minLoyalty: 78, minInfluence: 52, minOffice: 3, minPartyYears: 3, rivalDifficulty: 85 },
  { role: 'leader', order: 10, title: 'Party President / Leader', minLoyalty: 82, minInfluence: 60, minOffice: 3, minPartyYears: 4, rivalDifficulty: 90 },
];

export interface PartyRoleDutySpec {
  id: string;
  role: PartyStructureRoleId;
  label: string;
  description: string;
  loyaltyGain: number;
  confidenceGain: number;
  influenceGain: number;
  membersGain: number;
  treasuryGain: number;
  branchesGain: number;
  approvalGain: number;
  eldersGain: number;
}

export const PARTY_ROLE_DUTIES: PartyRoleDutySpec[] = [
  // Additional Member
  { id: 'am_grassroots', role: 'additional_member', label: 'Attend Grassroots Meeting', description: 'Join branch committees & record local concerns.', loyaltyGain: 4, confidenceGain: 16, influenceGain: 2, membersGain: 45, treasuryGain: 2500, branchesGain: 0, approvalGain: 1, eldersGain: 2 },
  { id: 'am_recruit', role: 'additional_member', label: 'Recruit Local Members', description: 'Sign up new card-carrying ward supporters.', loyaltyGain: 5, confidenceGain: 18, influenceGain: 2, membersGain: 120, treasuryGain: 4000, branchesGain: 1, approvalGain: 1, eldersGain: 2 },
  { id: 'am_volunteers', role: 'additional_member', label: 'Mobilize Ward Volunteers', description: 'Organize door-to-door leafleting teams.', loyaltyGain: 4, confidenceGain: 15, influenceGain: 2, membersGain: 80, treasuryGain: 3000, branchesGain: 0, approvalGain: 1, eldersGain: 1 },
  // Youth Wing President
  { id: 'yp_rally', role: 'youth_president', label: 'Organize Youth Rally', description: 'Pack campuses & townships with energized youth.', loyaltyGain: 5, confidenceGain: 18, influenceGain: 3, membersGain: 180, treasuryGain: 8000, branchesGain: 1, approvalGain: 2, eldersGain: 2 },
  { id: 'yp_recruit', role: 'youth_president', label: 'Register First-Time Voters', description: 'Run youth voter-roll drives across districts.', loyaltyGain: 4, confidenceGain: 16, influenceGain: 2, membersGain: 150, treasuryGain: 6000, branchesGain: 1, approvalGain: 2, eldersGain: 2 },
  { id: 'yp_grievances', role: 'youth_president', label: 'Resolve Youth Wing Grievances', description: 'Calm unemployed youth factions before protests.', loyaltyGain: 5, confidenceGain: 17, influenceGain: 2, membersGain: 90, treasuryGain: 4500, branchesGain: 0, approvalGain: 1, eldersGain: 3 },
  // Women's Wing President
  { id: 'wp_rally', role: 'womens_president', label: "Host Women's Outreach Forum", description: 'Lead rural & market rallies on household needs.', loyaltyGain: 5, confidenceGain: 18, influenceGain: 3, membersGain: 170, treasuryGain: 9500, branchesGain: 1, approvalGain: 2, eldersGain: 3 },
  { id: 'wp_rural', role: 'womens_president', label: 'Recruit Rural Voters', description: 'Build loyal village voting blocks.', loyaltyGain: 4, confidenceGain: 16, influenceGain: 2, membersGain: 145, treasuryGain: 6500, branchesGain: 1, approvalGain: 2, eldersGain: 2 },
  { id: 'wp_grievances', role: 'womens_president', label: 'Resolve Wing Grievances', description: 'Defend women candidates in primary disputes.', loyaltyGain: 5, confidenceGain: 17, influenceGain: 2, membersGain: 85, treasuryGain: 5000, branchesGain: 0, approvalGain: 1, eldersGain: 3 },
  // Director of Elections
  { id: 'ed_polling', role: 'elections_director', label: 'Run Constituency Polling', description: 'Map swing wards & turnout projections.', loyaltyGain: 5, confidenceGain: 18, influenceGain: 3, membersGain: 110, treasuryGain: 11000, branchesGain: 1, approvalGain: 2, eldersGain: 2 },
  { id: 'ed_logistics', role: 'elections_director', label: 'Coordinate Rally Logistics', description: 'Deploy sound trucks, buses & stage teams.', loyaltyGain: 4, confidenceGain: 16, influenceGain: 2, membersGain: 135, treasuryGain: 14000, branchesGain: 1, approvalGain: 2, eldersGain: 2 },
  { id: 'ed_screen', role: 'elections_director', label: 'Screen Ward & MP Candidates', description: 'Vet nominees to prevent costly scandals.', loyaltyGain: 5, confidenceGain: 17, influenceGain: 3, membersGain: 75, treasuryGain: 9000, branchesGain: 0, approvalGain: 2, eldersGain: 4 },
  // Treasurer
  { id: 'tr_audit', role: 'treasurer', label: 'Balance Party Books', description: 'Publish clean receipts to calm Congress auditors.', loyaltyGain: 5, confidenceGain: 20, influenceGain: 2, membersGain: 60, treasuryGain: 28000, branchesGain: 0, approvalGain: 1, eldersGain: 4 },
  { id: 'tr_reserves', role: 'treasurer', label: 'Collect Overdue Dues & Gala Funds', description: 'Collect membership dues & host donor tables cleanly.', loyaltyGain: 4, confidenceGain: 16, influenceGain: 2, membersGain: 110, treasuryGain: 45000, branchesGain: 1, approvalGain: 1, eldersGain: 3 },
  // Elders Council Chair
  { id: 'ec_mediate', role: 'elders_chair', label: 'Mediate Factional Disputes', description: 'Reconcile warring youth & veteran camps.', loyaltyGain: 6, confidenceGain: 20, influenceGain: 3, membersGain: 95, treasuryGain: 12000, branchesGain: 0, approvalGain: 2, eldersGain: 6 },
  { id: 'ec_discipline', role: 'elders_chair', label: 'Discipline Rogue MPs', description: 'Enforce caucus unity & party line.', loyaltyGain: 5, confidenceGain: 18, influenceGain: 3, membersGain: 70, treasuryGain: 10000, branchesGain: 0, approvalGain: 2, eldersGain: 5 },
  { id: 'ec_tradition', role: 'elders_chair', label: 'Safeguard Party Traditions', description: 'Deliver keynote uniting elders & founders.', loyaltyGain: 4, confidenceGain: 16, influenceGain: 2, membersGain: 120, treasuryGain: 15000, branchesGain: 1, approvalGain: 2, eldersGain: 5 },
  // Secretary General
  { id: 'sg_rolls', role: 'secretary_general', label: 'Expand National Branch Registers', description: 'Open new regional cells & clean voter rolls.', loyaltyGain: 5, confidenceGain: 18, influenceGain: 3, membersGain: 210, treasuryGain: 18000, branchesGain: 2, approvalGain: 2, eldersGain: 3 },
  { id: 'sg_nominations', role: 'secretary_general', label: 'Certify Candidate Slates', description: 'Certify official candidates for the national ballot.', loyaltyGain: 5, confidenceGain: 18, influenceGain: 3, membersGain: 130, treasuryGain: 22000, branchesGain: 1, approvalGain: 2, eldersGain: 3 },
  { id: 'sg_hq', role: 'secretary_general', label: 'Oversee HQ Administration', description: 'Keep regional offices staffed & funded.', loyaltyGain: 4, confidenceGain: 16, influenceGain: 2, membersGain: 105, treasuryGain: 24000, branchesGain: 1, approvalGain: 1, eldersGain: 4 },
  // Chairman
  { id: 'ch_congress', role: 'chairman', label: 'Chair Central Committee', description: 'Set NEC agenda and unify top leadership.', loyaltyGain: 6, confidenceGain: 20, influenceGain: 4, membersGain: 160, treasuryGain: 32000, branchesGain: 1, approvalGain: 2, eldersGain: 5 },
  { id: 'ch_referee', role: 'chairman', label: 'Referee Primary Disputes', description: 'Issue binding rulings on Bhora Dza Bophirima protests.', loyaltyGain: 5, confidenceGain: 18, influenceGain: 3, membersGain: 115, treasuryGain: 18000, branchesGain: 0, approvalGain: 2, eldersGain: 5 },
  { id: 'ch_discipline', role: 'chairman', label: 'Enforce Party Discipline', description: 'Suspend saboteurs & tighten branch cohesion.', loyaltyGain: 5, confidenceGain: 17, influenceGain: 3, membersGain: 90, treasuryGain: 16000, branchesGain: 1, approvalGain: 2, eldersGain: 4 },
  // Party Vice President
  { id: 'vp_diplomacy', role: 'vice_president', label: 'Unite Regional Factions & Chiefs', description: 'Tour swing provinces to lock in rural delegates.', loyaltyGain: 6, confidenceGain: 20, influenceGain: 4, membersGain: 240, treasuryGain: 35000, branchesGain: 2, approvalGain: 3, eldersGain: 5 },
  { id: 'vp_fundraise', role: 'vice_president', label: 'Lead National Donor Summit', description: 'Bring business sponsors and trade unions behind the ticket.', loyaltyGain: 5, confidenceGain: 19, influenceGain: 4, membersGain: 165, treasuryGain: 48000, branchesGain: 1, approvalGain: 2, eldersGain: 4 },
  { id: 'vp_policy', role: 'vice_president', label: 'Draft Manifesto Policy Briefs', description: 'Sharpen flagship pledges ahead of national debates.', loyaltyGain: 5, confidenceGain: 18, influenceGain: 4, membersGain: 140, treasuryGain: 25000, branchesGain: 1, approvalGain: 3, eldersGain: 4 },
  // Party President / Leader
  { id: 'ld_manifesto', role: 'leader', label: 'Set Manifesto & National Strategy', description: 'Unveil flagship policies for the national race.', loyaltyGain: 6, confidenceGain: 20, influenceGain: 5, membersGain: 260, treasuryGain: 45000, branchesGain: 2, approvalGain: 3, eldersGain: 5 },
  { id: 'ld_rallies', role: 'leader', label: 'Lead National Star Rallies', description: 'Energize massive crowds across swing districts.', loyaltyGain: 6, confidenceGain: 20, influenceGain: 5, membersGain: 340, treasuryGain: 40000, branchesGain: 2, approvalGain: 3, eldersGain: 4 },
  { id: 'ld_seats', role: 'leader', label: 'Defend Seat Share & Recruit Defectors', description: 'Lock down MPs and grow national branch cells.', loyaltyGain: 5, confidenceGain: 18, influenceGain: 4, membersGain: 210, treasuryGain: 38000, branchesGain: 2, approvalGain: 2, eldersGain: 5 },
];

export function isPlayerLeaderOfParty(
  state: GameState,
  partyId: PartyId
): boolean {
  if (partyId === 'IND' || state.playerPartyId !== partyId) return false;
  if (state.isPartyLeader || state.playerPartyRole === 'leader') return true;
  const leaderSlot = state.partyStructures?.[partyId]?.find(
    (s) => s.role === 'leader'
  );
  if (leaderSlot?.isPlayer) return true;
  // Breakaway / custom party founder fallback (e.g., older mid-game saves)
  if (partyId === 'CUSTOM' && state.customParty) {
    const founderMatches =
      !state.customParty.founderName ||
      state.customParty.founderName === state.playerName;
    const replacedByOtherNpc =
      leaderSlot !== undefined &&
      !leaderSlot.isPlayer &&
      leaderSlot.holderName.trim().length > 0 &&
      leaderSlot.holderName !== state.playerName;
    if (founderMatches && !replacedByOtherNpc) return true;
  }
  return false;
}

export function isPlayerLeaderOfOpposition(state: GameState): boolean {
  if (state.playerPartyId === 'IND') return false;
  if (state.playerPartyId === state.stateMetrics.rulingPartyId) return false;
  const isLeader = isPlayerLeaderOfParty(state, state.playerPartyId);
  if (!isLeader) return false;
  const seats = state.stateMetrics.partySeats;
  const rulingId = state.stateMetrics.rulingPartyId;
  const playerSeats = seats[state.playerPartyId] ?? 0;
  let maxOppSeats = 0;
  (Object.keys(seats) as PartyId[]).forEach((pid) => {
    if (pid === rulingId || pid === 'IND') return;
    if ((seats[pid] ?? 0) > maxOppSeats) {
      maxOppSeats = seats[pid] ?? 0;
    }
  });
  return playerSeats > 0 && playerSeats >= maxOppSeats;
}

export function isPlaceholderVpName(name?: string | null): boolean {
  if (!name) return true;
  const trimmed = name.trim();
  if (!trimmed) return true;
  return /^(sitting vice president|vacant|none|tbd|unknown|unknown leader|unassigned|placeholder)$/i.test(
    trimmed
  );
}

export function isPlayerVicePresident(state: GameState): boolean {
  if (state.playerPartyId === 'IND') return false;
  const rulingPartyId = state.stateMetrics.rulingPartyId;
  if (state.playerPartyId !== rulingPartyId) return false;
  if (isPlayerLeaderOfParty(state, rulingPartyId)) return false;
  const rulingPartySeats =
    state.stateMetrics.partySeats?.[rulingPartyId] ??
    state.stateMetrics.rulingSeats ??
    0;
  if (rulingPartySeats <= 0) return false;
  if (state.playerPartyRole === 'vice_president') return true;
  const vpSlot = state.partyStructures?.[rulingPartyId]?.find(
    (s) => s.role === 'vice_president'
  );
  return Boolean(vpSlot?.isPlayer);
}

export function resolvePlayerOfficeTitle(state: GameState): string {
  if (state.playerPartyId === 'IND') {
    const cappedOffice = Math.min(state.office, 3) as OfficeId;
    return OFFICES[cappedOffice].independentTitle;
  }
  if (state.office === 6) {
    return OFFICES[6].rulingTitle;
  }
  if (isPlayerVicePresident(state)) {
    return OFFICES[5].rulingTitle;
  }
  if (state.office === 5) {
    if (state.route === 'ruling') return OFFICES[5].rulingTitle;
    if (state.route === 'opposition') return OFFICES[5].oppositionTitle;
    return OFFICES[5].independentTitle;
  }
  if (state.office >= 3 && isPlayerLeaderOfOpposition(state)) {
    return OFFICES[5].oppositionTitle;
  }
  const spec = OFFICES[state.office];
  if (state.route === 'ruling') return spec.rulingTitle;
  if (state.route === 'opposition') return spec.oppositionTitle;
  return spec.independentTitle;
}

export function syncPoliticalRolesAndTitles(
  state: GameState,
  rng: StructureRng = Math.random
): GameState {
  const rulingPartyId = state.stateMetrics.rulingPartyId;
  const nextRoute: RouteType =
    state.playerPartyId === 'IND'
      ? 'independent'
      : state.playerPartyId === rulingPartyId
      ? 'ruling'
      : 'opposition';

  const hasLeaderSlotInStructures =
    state.playerPartyId !== 'IND' &&
    isPlayerLeaderOfParty(state, state.playerPartyId);
  let nextPlayerPartyRole =
    state.playerPartyId === 'IND' ? null : state.playerPartyRole;
  let nextIsPartyLeader =
    state.playerPartyId === 'IND'
      ? false
      : nextPlayerPartyRole === 'leader' || hasLeaderSlotInStructures
      ? true
      : state.isPartyLeader;
  if (state.playerPartyId !== 'IND' && nextIsPartyLeader && !nextPlayerPartyRole) {
    nextPlayerPartyRole = 'leader';
  }

  let structuresChanged = false;
  const nextPartyStructures = { ...state.partyStructures };
  (['BDP', 'BNF', 'BCP', 'AP', 'CUSTOM'] as PartyId[]).forEach((pid) => {
    const slots = nextPartyStructures[pid];
    if (!slots || slots.length === 0) return;
    const isActiveParty = pid === state.playerPartyId;
    let partyDirty = false;
    const updatedSlots = slots.map((slot) => {
      const shouldBePlayer =
        isActiveParty && nextPlayerPartyRole !== null && slot.role === nextPlayerPartyRole;
      if (shouldBePlayer) {
        if (!slot.isPlayer || slot.holderName !== state.playerName || slot.npcId !== null) {
          partyDirty = true;
          return {
            ...slot,
            npcId: null,
            holderName: state.playerName,
            isPlayer: true,
            loyalty: state.stats.loyalty,
            smarts: state.stats.smarts,
            integrity: state.stats.integrity,
            popularity: state.stats.approval,
          };
        }
        return slot;
      }
      if (slot.isPlayer) {
        partyDirty = true;
        const fallbackName =
          slot.holderName && slot.holderName !== state.playerName
            ? slot.holderName
            : `${pick(FIRST_NAMES, rng)} ${pick(LAST_NAMES, rng)}`;
        return {
          ...slot,
          isPlayer: false,
          holderName: fallbackName,
        };
      }
      return slot;
    });
    if (partyDirty) {
      structuresChanged = true;
      nextPartyStructures[pid] = updatedSlots;
    }
  });

  const provisional: GameState = {
    ...state,
    route: nextRoute,
    playerPartyRole: nextPlayerPartyRole,
    isPartyLeader: nextIsPartyLeader,
    partyStructures: structuresChanged ? nextPartyStructures : state.partyStructures,
  };

  const isRulingParty =
    nextRoute === 'ruling' && provisional.playerPartyId !== 'IND';
  const isPartyPresident =
    provisional.isPartyLeader ||
    provisional.playerPartyRole === 'leader' ||
    hasLeaderSlotInStructures;
  const isPartyVp = provisional.playerPartyRole === 'vice_president';
  const oppLeaderActive =
    provisional.office >= 3 && isPlayerLeaderOfOpposition(provisional);

  const rulingPartySeats =
    provisional.stateMetrics.partySeats?.[rulingPartyId] ??
    provisional.stateMetrics.rulingSeats ??
    0;
  const isRulingPartyLeader =
    isRulingParty && isPartyPresident && rulingPartySeats > 0;
  const isRulingPartyVp =
    isRulingParty && isPartyVp && !isPartyPresident && rulingPartySeats > 0;

  let nextOffice: OfficeId = provisional.office;
  let nextMinistry = provisional.ministry;

  if (state.playerPartyId === 'IND') {
    // Independent (individual) candidates cannot hold President, VP, Cabinet, or Leader of the Opposition
    if (provisional.office > 3) {
      nextOffice = 3;
    }
    nextMinistry = null;
  } else if (isRulingPartyLeader) {
    // Unconditional Rule: Leader/Founder of the Ruling Party (majority OR governing plurality) IS President.
    // Winning or contesting an individual MP seat is NOT required.
    nextOffice = 6;
    nextMinistry = null;
  } else if (isRulingPartyVp) {
    // Unconditional Rule: Vice President of the Ruling Party (majority OR governing plurality) IS Vice President.
    // Never blocked by whether they won a personal MP seat, and never filled by an opposition politician or random MP.
    nextOffice = 5;
    nextMinistry = null;
  } else if (provisional.office === 6) {
    if (!(isRulingParty && isPartyPresident)) {
      nextOffice = oppLeaderActive ? 5 : isRulingParty && isPartyVp ? 5 : 3;
      nextMinistry = null;
    }
  } else if (provisional.office >= 3) {
    if (oppLeaderActive) {
      nextOffice = 5;
      nextMinistry = null;
    } else if (provisional.office === 5 && nextRoute === 'ruling') {
      if (!(isRulingParty && isPartyVp)) {
        nextOffice = 3;
        nextMinistry = null;
      }
    } else if (provisional.office === 5 && nextRoute !== 'ruling') {
      nextOffice = 3;
      nextMinistry = null;
    } else if (nextRoute !== 'ruling') {
      nextMinistry = null;
    }
  } else {
    nextMinistry = null;
  }

  const nextIsVicePresident =
    nextOffice === 5 && isRulingPartyVp && state.playerPartyId !== 'IND';
  const promotedToPresident = nextOffice === 6 && state.office !== 6;
  const promotedToVicePresident =
    nextIsVicePresident && !(state.office === 5 && state.route === 'ruling' && state.isVicePresident);
  const nextHighest = Math.max(provisional.highestOffice, nextOffice) as OfficeId;
  const clearSabotage =
    state.playerPartyId === 'IND' ||
    (provisional.leadershipSabotage?.active &&
      provisional.leadershipSabotage.partyId !== state.playerPartyId);
  let result: GameState = {
    ...provisional,
    office: nextOffice,
    highestOffice: nextHighest,
    ministry: nextMinistry,
    isVicePresident: nextIsVicePresident,
    activeContestedOffice:
      nextOffice === 6 || nextIsVicePresident ? null : provisional.activeContestedOffice,
    primaryWonForOffice:
      nextOffice === 6 || nextIsVicePresident ? null : provisional.primaryWonForOffice,
    primaryNominationSeat:
      nextOffice === 6 || nextIsVicePresident ? null : provisional.primaryNominationSeat,
    pendingPrimaryApplications:
      nextOffice === 6 || nextIsVicePresident ? [] : provisional.pendingPrimaryApplications,
    leadershipSabotage: clearSabotage ? null : provisional.leadershipSabotage,
    yearsInCurrentOffice:
      nextOffice !== state.office ? 0 : provisional.yearsInCurrentOffice,
  };

  if (promotedToPresident) {
    const alreadyLoggedPres = result.logs.some(
      (l) => l.year === result.year && l.headline.includes('President')
    );
    const partyShort =
      result.playerPartyId === 'CUSTOM' && result.customParty
        ? result.customParty.shortCode
        : result.playerPartyId;
    if (!alreadyLoggedPres) {
      result = {
        ...result,
        logs: [
          mkLog(
            result.age,
            result.year,
            'victory',
            `Sworn In as President (${partyShort} ${rulingPartySeats}/67)`,
            `As leader of ${partyShort}, the governing party in Parliament (${rulingPartySeats}/67 seats), you assumed the Presidency of Botswana.`
          ),
          ...result.logs,
        ].slice(0, 80),
      };
    }
  }

  if (promotedToVicePresident) {
    const alreadyLoggedVp = result.logs.some(
      (l) => l.year === result.year && l.headline.includes('Sworn In as Vice President')
    );
    const partyShort =
      result.playerPartyId === 'CUSTOM' && result.customParty
        ? result.customParty.shortCode
        : result.playerPartyId;
    if (!alreadyLoggedVp) {
      result = {
        ...result,
        logs: [
          mkLog(
            result.age,
            result.year,
            'victory',
            `Sworn In as Vice President (${partyShort} ${rulingPartySeats}/67)`,
            `As Vice President of ${partyShort}, the governing party in Parliament (${rulingPartySeats}/67 seats), you unconditionally assumed the Vice Presidency of Botswana.`
          ),
          ...result.logs,
        ].slice(0, 80),
      };
      result = publishChronicleArticle(result, {
        year: result.year,
        section: 'milestone',
        kicker: 'State House Edition',
        headline: `${result.playerName} Sworn In as Vice President of Botswana`,
        body: `As Party Vice President of ruling ${partyShort} (${rulingPartySeats}/67 seats), ${result.playerName} automatically assumes the national Vice Presidency.`,
        isPlayerStory: true,
        isLead: true,
      });
    }
  }

  const becameOppLeader =
    nextOffice === 5 && nextRoute === 'opposition' && state.office !== 5;
  if (becameOppLeader) {
    const alreadyLogged = result.logs.some(
      (l) => l.year === result.year && l.headline.includes('Leader of the Opposition')
    );
    if (!alreadyLogged) {
      const partyShort =
        result.playerPartyId === 'CUSTOM' && result.customParty
          ? result.customParty.shortCode
          : result.playerPartyId;
      result = {
        ...result,
        logs: [
          mkLog(
            result.age,
            result.year,
            'victory',
            `Named Leader of the Opposition (${partyShort})`,
            `With ${partyShort} holding the largest opposition bloc in Parliament, you automatically assume the constitutional role of Leader of the Opposition.`
          ),
          ...result.logs,
        ].slice(0, 80),
      };
      result = publishChronicleArticle(result, {
        year: result.year,
        section: 'milestone',
        kicker: 'Parliament Desk',
        headline: `${result.playerName} Installed as Leader of the Opposition`,
        body: `Leading ${partyShort} as the largest opposition bench in the National Assembly, ${result.playerName} officially assumes duties as Leader of the Opposition.`,
        isPlayerStory: true,
        isLead: true,
      });
    }
  }

  return result;
}

export function canContestParliamentSeat(state: GameState): {
  allowed: boolean;
  message: string;
} {
  if (state.playerPartyId === 'IND') {
    return { allowed: true, message: 'Running as an Independent (harder election penalty applies).' };
  }
  if (state.isPartyLeader || state.playerPartyRole !== null) {
    return { allowed: true, message: 'Cleared to contest Parliament under your party banner.' };
  }
  return {
    allowed: false,
    message:
      "You must hold a position in your party's structure (at least Additional Member) before contesting Parliament.",
  };
}

function applyPartyRoleLossPenalty(
  state: GameState,
  role: PartyStructureRoleId,
  roleTitle: string,
  winnerName: string,
  rng: StructureRng,
  alreadyAppliedTrustPenalty = 0
): {
  nextLoyalty: number;
  nextElders: number;
  nextConfidence: number;
  loyaltyDelta: number;
  isTopTier: boolean;
  headline: string;
  detail: string;
  rumor: RumorItem;
} {
  const isTopTier =
    role === 'leader' || role === 'vice_president' || role === 'chairman';
  const rawTotalDrop = isTopTier
    ? 25 + Math.floor(rng() * 21) // total -25% to -45%
    : 5 + Math.floor(rng() * 6); // total -5% to -10%
  const loyDrop = Math.max(
    isTopTier ? 12 : 3,
    rawTotalDrop - Math.max(0, alreadyAppliedTrustPenalty)
  );
  const nextLoyalty = clamp(state.stats.loyalty - loyDrop);
  const nextElders = clamp((state.eldersGoodwill ?? 35) - (isTopTier ? 14 : 4));
  const nextConfidence = clamp((state.partyConfidence ?? 70) - (isTopTier ? 24 : 6));
  const slots = state.partyStructures[state.playerPartyId] ?? [];
  const sittingLeader = slots.find((s) => s.role === 'leader')?.holderName ?? 'the Party Leader';

  const headline = isTopTier
    ? `Failed Palace Coup: ${state.playerName}'s Bid for ${state.playerPartyId} ${roleTitle} Crushed!`
    : `Lost Congress Vote for ${roleTitle}`;
  const detail = isTopTier
    ? `${winnerName} defeated you! ${sittingLeader} gave you the cold shoulder for challenging top leadership (-${loyDrop}% Loyalty, -18 Elders Goodwill, sidelined in caucus).`
    : `${winnerName} edged you out for ${roleTitle} (-${loyDrop}% Loyalty, -6% Confidence). Rebuild grassroots backing before challenging again.`;
  const rumor = mkRumor(
    state.year,
    isTopTier
      ? `INSIDE NEC: ${sittingLeader} reportedly froze ${state.playerName} out of inner-circle WhatsApp chats after that crushed ${roleTitle} challenge!`
      : `PARTY CONGRESS: ${winnerName} beat ${state.playerName} in the ${state.playerPartyId} ${roleTitle} ballot.`,
    isTopTier ? 'scandal' : 'snark',
    rng
  );

  return {
    nextLoyalty,
    nextElders,
    nextConfidence,
    loyaltyDelta: -loyDrop,
    isTopTier,
    headline,
    detail,
    rumor,
  };
}

function awardPartyRoleWin(
  state: GameState,
  role: PartyStructureRoleId,
  roleTitle: string,
  order: number,
  summaryDetail: string,
  rng: StructureRng
): GameState {
  const nextStructures = { ...state.partyStructures };
  nextStructures[state.playerPartyId] = (nextStructures[state.playerPartyId] ?? []).map((slot) => {
    if (slot.role === role) {
      return {
        ...slot,
        npcId: null,
        holderName: state.playerName,
        isPlayer: true,
        loyalty: state.stats.loyalty,
        smarts: state.stats.smarts,
        integrity: state.stats.integrity,
        popularity: state.stats.approval,
      };
    }
    if (slot.isPlayer) {
      return {
        ...slot,
        isPlayer: false,
        holderName: `${pick(FIRST_NAMES, rng)} ${pick(LAST_NAMES, rng)}`,
        loyalty: 62,
      };
    }
    return slot;
  });

  const nextIsLeader = role === 'leader' ? true : state.isPartyLeader;
  return syncPoliticalRolesAndTitles(
    {
      ...state,
      playerPartyRole: role,
      isPartyLeader: nextIsLeader,
      partyStructures: nextStructures,
      partyConfidence: 74,
      partyDutiesDoneThisYear: [],
      influence: clamp(state.influence + 3 + order),
      unreadChronicle: (state.unreadChronicle ?? 0) + 1,
      logs: [
        mkLog(
          state.age,
          state.year,
          'victory',
          `Elected ${state.playerPartyId} ${roleTitle}!`,
          summaryDetail
        ),
        ...state.logs,
      ].slice(0, 80),
    },
    rng
  );
}

export interface CongressRoleOdds {
  role: PartyStructureRoleId;
  title: string;
  difficulty: 'Longshot' | 'Tough Uphill' | 'Competitive' | 'Favored';
  winChancePct: number;
  playerStrength: number;
  incumbentStrength: number;
  incumbentName: string;
  immediateTrustDrop: number;
  immediateEldersDrop: number;
  loyaltyAfterChallenge: number;
  eldersAfterChallenge: number;
  isNewcomer: boolean;
  donationsTotal: number;
  factors: { label: string; score: number; max: number; note: string }[];
}

function getPlayerPartyDonationsTotal(state: GameState): number {
  const sponsored = Math.max(0, state.sponsoredParties?.[state.playerPartyId] ?? 0);
  const ledgerSum = (state.bankStatement ?? []).reduce((sum, tx) => {
    if (tx.type !== 'outflow') return sum;
    const noteLower = (tx.note ?? '').toLowerCase();
    const isPartyDonation =
      noteLower.includes('donat') ||
      noteLower.includes('sponsor') ||
      noteLower.includes(state.playerPartyId.toLowerCase());
    return tx.category === 'political' && isPartyDonation ? sum + tx.amount : sum;
  }, 0);
  return Math.max(sponsored, Math.round(ledgerSum));
}

/**
 * Evaluates realistic Elective Party Congress odds for a given role.
 * Heavily weights intra-party tenure/seniority, party followers, trust/loyalty,
 * prior party donations, and entrenched incumbent backing so newcomers cannot
 * easily sweep senior roles.
 */
export function evaluateCongressRoleOdds(
  state: GameState,
  role: PartyStructureRoleId
): CongressRoleOdds {
  const req = PARTY_ROLE_REQUIREMENTS.find((r) => r.role === role) ?? PARTY_ROLE_REQUIREMENTS[0];
  const slots = state.partyStructures[state.playerPartyId] ?? [];
  const incumbentSlot = slots.find((s) => s.role === role);
  const incumbentName = incumbentSlot?.holderName ?? 'Incumbent Holder';

  const isTopTier = role === 'leader' || role === 'vice_president' || role === 'chairman';
  const playerRoleOrder =
    PARTY_ROLE_REQUIREMENTS.find((r) => r.role === state.playerPartyRole)?.order ?? 0;
  const isHigherPosition = req.order > playerRoleOrder;

  const immediateTrustDrop = isTopTier ? 8 : isHigherPosition ? 5 : 3;
  const immediateEldersDrop = isTopTier ? 6 : isHigherPosition ? 3 : 1;
  const loyaltyAfterChallenge = clamp(state.stats.loyalty - immediateTrustDrop);
  const eldersAfterChallenge = clamp((state.eldersGoodwill ?? 35) - immediateEldersDrop);

  const yearsInParty = state.partyMembershipYears ?? 0;
  const donationsTotal = getPlayerPartyDonationsTotal(state);
  const followers = Math.max(0, state.following ?? 0);
  const isNewcomer = yearsInParty < Math.max(2, req.minPartyYears + (isTopTier ? 2 : 0));

  // Weighted components (heavily favors seasoned, loyal, funded party veterans)
  const tenureScore = Math.min(28, Math.round(yearsInParty * (isTopTier ? 2.6 : 3.2)));
  const followersTarget = isTopTier ? 20000 : req.order >= 6 ? 8000 : 2500;
  const followersScore = Math.min(
    22,
    Math.round(Math.min(1.5, followers / Math.max(1, followersTarget)) * 16)
  );
  const trustScore = Math.min(
    20,
    Math.round((loyaltyAfterChallenge / 100) * 16 + (eldersAfterChallenge / 100) * 4)
  );
  const donationTarget = isTopTier ? 75000 : req.order >= 6 ? 30000 : 10000;
  const donationScore = Math.min(
    18,
    Math.round(Math.min(1.2, donationsTotal / Math.max(1, donationTarget)) * 15)
  );
  const effort = computeCampaignEffortBonus(state.wardCampaign);
  const sabPenalty =
    state.leadershipSabotage?.active && state.leadershipSabotage.partyId === state.playerPartyId
      ? state.leadershipSabotage.backingPenaltyPct
      : 0;
  const newcomerPenalty = isNewcomer ? (isTopTier ? 16 : isHigherPosition ? 9 : 4) : 0;

  const rawPlayerStrength =
    10 +
    tenureScore +
    followersScore +
    trustScore +
    donationScore +
    Math.round(state.influence * 0.1) +
    Math.round((state.primaryBackingBonus ?? 0) * 0.4) +
    Math.round(effort.primaryStrengthBonus * 0.45) -
    sabPenalty -
    newcomerPenalty;

  const playerStrength = Math.max(10, Math.round(rawPlayerStrength));

  // Entrenched incumbent backing scales with role rank + holder loyalty/popularity
  const holderLoy = incumbentSlot?.loyalty ?? 70;
  const holderPop = incumbentSlot?.popularity ?? 65;
  const incumbentBacking =
    Math.round(holderLoy * 0.22 + holderPop * 0.2) + (isTopTier ? 24 : isHigherPosition ? 12 : 4);
  const incumbentStrength = Math.max(
    36,
    Math.round(req.rivalDifficulty * 0.92 + incumbentBacking)
  );

  // Share vs incumbent + faction delegate pool (estimated pre-tactics)
  const factionBaseline = Math.round(req.rivalDifficulty * 0.58 + 10);
  const ratio = playerStrength / Math.max(1, incumbentStrength);
  const estimatedWinPct = clamp(
    Math.round(50 * Math.pow(ratio, 2.05) * (incumbentStrength / Math.max(1, incumbentStrength + factionBaseline * 0.15))),
    4,
    88
  );

  const difficulty: CongressRoleOdds['difficulty'] =
    estimatedWinPct >= 62
      ? 'Favored'
      : estimatedWinPct >= 38
      ? 'Competitive'
      : estimatedWinPct >= 20
      ? 'Tough Uphill'
      : 'Longshot';

  return {
    role,
    title: req.title,
    difficulty,
    winChancePct: estimatedWinPct,
    playerStrength,
    incumbentStrength,
    incumbentName,
    immediateTrustDrop,
    immediateEldersDrop,
    loyaltyAfterChallenge,
    eldersAfterChallenge,
    isNewcomer,
    donationsTotal,
    factors: [
      {
        label: 'Tenure / Seniority',
        score: tenureScore,
        max: 28,
        note: `${yearsInParty} yr(s) in party`,
      },
      {
        label: 'Party Followers',
        score: followersScore,
        max: 22,
        note: `${followers.toLocaleString('en-US')} / ${followersTarget.toLocaleString('en-US')}`,
      },
      {
        label: 'Trust & Loyalty',
        score: trustScore,
        max: 20,
        note: `${loyaltyAfterChallenge}% post-challenge Loy`,
      },
      {
        label: 'Prior Donations',
        score: donationScore,
        max: 18,
        note: `${fmt(donationsTotal)} / ${fmt(donationTarget)}`,
      },
      {
        label: 'Incumbent Backing',
        score: incumbentBacking,
        max: 55,
        note: `${incumbentName} (Loy ${holderLoy}% · Pop ${holderPop})`,
      },
    ],
  };
}

export function launchPartyRolePrimary(
  state: GameState,
  role: PartyStructureRoleId,
  rng: StructureRng = Math.random
): { state: GameState; ok: boolean; message: string } {
  if (state.inPrisonYears > 0) {
    return { state, ok: false, message: 'Cannot contest party office while incarcerated.' };
  }
  if (state.playerPartyId === 'IND') {
    return { state, ok: false, message: 'Independents have no party structure. Join a party first.' };
  }

  const req = PARTY_ROLE_REQUIREMENTS.find((r) => r.role === role);
  if (!req) return { state, ok: false, message: 'Unknown party role.' };

  const alreadyHeld =
    state.playerPartyRole === role ||
    (role === 'leader' && state.isPartyLeader) ||
    (state.partyStructures[state.playerPartyId] ?? []).some((s) => s.role === role && s.isPlayer);
  if (alreadyHeld) {
    return { state, ok: false, message: `You already hold ${req.title}.` };
  }

  const yearsInParty = state.partyMembershipYears ?? 0;
  const fails: string[] = [];
  if (state.stats.loyalty < req.minLoyalty) fails.push(`${req.minLoyalty}% Loyalty (have ${state.stats.loyalty}%)`);
  if (state.influence < req.minInfluence) fails.push(`${req.minInfluence} Influence (have ${state.influence})`);
  if (state.office < req.minOffice) fails.push(`Office Tier ${req.minOffice}+ (have ${state.office})`);
  if (yearsInParty < req.minPartyYears) fails.push(`${req.minPartyYears} yr(s) in party (have ${yearsInParty})`);
  if (state.actionPoints <= 0) fails.push('1 Action Point (have 0 — advance +6 Mo first)');

  if ((fails.length > 0 && !state.isPartyLeader) || (state.isPartyLeader && state.actionPoints <= 0)) {
    const msg = `Cannot challenge for ${req.title}. Requires: ${fails.join(', ')}.`;
    return {
      state: {
        ...state,
        logs: [
          mkLog(state.age, state.year, 'career', `Blocked From ${req.title} Congress Ballot`, msg),
          ...state.logs,
        ].slice(0, 80),
      },
      ok: false,
      message: msg,
    };
  }

  const isTopTier = role === 'leader' || role === 'vice_president' || role === 'chairman';
  const odds = evaluateCongressRoleOdds(state, role);
  const {
    incumbentName,
    immediateTrustDrop,
    immediateEldersDrop,
    loyaltyAfterChallenge,
    eldersAfterChallenge,
    playerStrength,
    incumbentStrength: baseIncStr,
  } = odds;

  const incumbentStrength = Math.round(baseIncStr + Math.floor(rng() * 10));
  const effort = computeCampaignEffortBonus(state.wardCampaign);
  const sabPenalty =
    state.leadershipSabotage?.active && state.leadershipSabotage.partyId === state.playerPartyId
      ? state.leadershipSabotage.backingPenaltyPct
      : 0;

  const candidates: PrimaryCandidate[] = [
    {
      id: 'player',
      name: state.playerName,
      isPlayer: true,
      votes: 0,
      strength: playerStrength,
      note: `${odds.difficulty} (${odds.winChancePct}% est.) · ${yearsInParty}y tenure · ${fmt(odds.donationsTotal)} donated${effort.primaryStrengthBonus > 0 ? ` · +${Math.round(effort.primaryStrengthBonus * 0.45)} camp` : ''}${sabPenalty > 0 ? ` · -${sabPenalty} sab` : ''}`,
    },
    {
      id: 'incumbent',
      name: incumbentName,
      isPlayer: false,
      votes: 0,
      strength: incumbentStrength,
      note: `Sitting ${req.title} · Heavy incumbent & NEC backing`,
    },
    {
      id: 'faction_rival',
      name: `${pick(FIRST_NAMES, rng)} ${pick(LAST_NAMES, rng)}`,
      isPlayer: false,
      votes: 0,
      strength: Math.round(req.rivalDifficulty * 0.68 + 8 + rng() * 12),
      note: role === 'leader' || role === 'vice_president'
        ? 'Provincial heavyweight contender'
        : 'Backed by rival branch delegates',
    },
  ].sort((a, b) => b.strength - a.strength);
  const totalStr = candidates.reduce((s, c) => s + c.strength, 0) || 1;
  const playerShare = Math.round((playerStrength / totalStr) * 100);

  const primary: PrimaryElectionState = {
    targetOffice: state.office,
    kind: 'party_role',
    targetRole: role,
    roleTitle: req.title,
    wardLabel: `${state.playerPartyId} Elective Congress · ${req.title}`,
    candidates,
    playerSharePct: playerShare,
    tacticsUsed: [],
    disqualified: false,
    finished: false,
    won: false,
    trustPenaltyApplied: immediateTrustDrop,
    incumbentName,
    incumbentStrength,
    summary: isTopTier
      ? `HIGH-STAKES CONGRESS (${odds.difficulty} · ${odds.winChancePct}% est.) for ${req.title}! Challenging ${incumbentName} immediately cost -${immediateTrustDrop}% Loyalty. Losing slashes Loyalty further & triggers Leadership Sabotage!`
      : `Elective Congress Ballot (${odds.difficulty} · ${odds.winChancePct}% est.) for ${req.title}. Challenging ${incumbentName} immediately cost -${immediateTrustDrop}% Loyalty. Losing to a senior rival risks retaliation.`,
  };

  return {
    state: {
      ...state,
      eldersGoodwill: eldersAfterChallenge,
      stats: { ...state.stats, loyalty: loyaltyAfterChallenge },
      logs: [
        mkLog(
          state.age,
          state.year,
          'career',
          `Challenged Incumbent ${incumbentName} for ${req.title}`,
          `Immediate party trust penalty: -${immediateTrustDrop}% Loyalty, -${immediateEldersDrop} Elders Goodwill. Incumbent enters with strong delegate backing (${incumbentStrength}).`
        ),
        ...state.logs,
      ].slice(0, 80),
      activeModal: { type: 'primary_election', primary },
    },
    ok: true,
    message: `Launched ${req.title} Congress Primary against ${incumbentName} (-${immediateTrustDrop}% immediate Loyalty).`,
  };
}

export function runForPartyRole(
  state: GameState,
  role: PartyStructureRoleId,
  rng: StructureRng = Math.random
): GameState {
  if (state.playerPartyId === 'IND' || state.inPrisonYears > 0 || state.actionPoints <= 0) {
    return state;
  }
  const req = PARTY_ROLE_REQUIREMENTS.find((r) => r.role === role);
  if (!req) return state;

  const alreadyHeld =
    state.playerPartyRole === role ||
    (state.partyStructures[state.playerPartyId] ?? []).some((s) => s.role === role && s.isPlayer);
  if (alreadyHeld) return state;

  const yearsInParty = state.partyMembershipYears ?? 0;
  const fails: string[] = [];
  if (state.stats.loyalty < req.minLoyalty) fails.push(`${req.minLoyalty}% Loyalty (have ${state.stats.loyalty}%)`);
  if (state.influence < req.minInfluence) fails.push(`${req.minInfluence} Influence (have ${state.influence})`);
  if (state.office < req.minOffice) fails.push(`Office Tier ${req.minOffice}+`);
  if (yearsInParty < req.minPartyYears) fails.push(`${req.minPartyYears} yr(s) in party (have ${yearsInParty})`);

  if (fails.length > 0 && !state.isPartyLeader) {
    return {
      ...state,
      logs: [
        mkLog(
          state.age,
          state.year,
          'career',
          `Blocked From ${req.title} Congress Ballot`,
          `Party Elections Committee requires: ${fails.join(', ')}. Earn genuine loyalty via rallies, duties & time in the party.`
        ),
        ...state.logs,
      ].slice(0, 80),
    };
  }

  // Scaled delegate vote race against senior NPC insiders (Additional Member easiest, Party Leader hardest)
  const playerScore =
    state.stats.loyalty * 0.45 +
    state.influence * 0.35 +
    state.stats.approval * 0.2 +
    yearsInParty * 3 +
    (state.eldersGoodwill ?? 0) * 0.15 +
    rng() * 24;
  const npcScore = req.rivalDifficulty + rng() * 26;
  const won = state.isPartyLeader && role !== 'leader' ? true : playerScore >= npcScore;

  if (!won) {
    const incumbentName =
      (state.partyStructures[state.playerPartyId] ?? []).find((s) => s.role === role)?.holderName ??
      'Incumbent Rival';
    const pen = applyPartyRoleLossPenalty(state, role, req.title, incumbentName, rng);
    return {
      ...state,
      actionPoints: state.actionPoints - 1,
      eldersGoodwill: pen.nextElders,
      partyConfidence: pen.nextConfidence,
      stats: { ...state.stats, loyalty: pen.nextLoyalty },
      unreadChronicle: (state.unreadChronicle ?? 0) + 1,
      unreadWhatsApp: (state.unreadWhatsApp ?? 0) + (pen.isTopTier ? 1 : 0),
      rumors: [pen.rumor, ...state.rumors].slice(0, 24),
      logs: [
        mkLog(state.age, state.year, pen.isTopTier ? 'scandal' : 'career', pen.headline, pen.detail),
        ...state.logs,
      ].slice(0, 80),
    };
  }

  const wonState = awardPartyRoleWin(
    { ...state, actionPoints: state.actionPoints - 1 },
    role,
    req.title,
    req.order,
    `Won the Party Congress vote (${Math.round(playerScore)} vs ${Math.round(npcScore)} delegate pts)! Fulfill your annual role duties in Party HQ to avoid being toppled.`,
    rng
  );
  return wonState;
}

export function performPartyRoleDuty(
  state: GameState,
  dutyId: string,
  rng: StructureRng = Math.random
): GameState {
  if (!state.playerPartyRole || state.playerPartyId === 'IND' || state.inPrisonYears > 0 || state.actionPoints <= 0) {
    return state;
  }
  const duty = PARTY_ROLE_DUTIES.find((d) => d.id === dutyId && d.role === state.playerPartyRole);
  if (!duty) return state;
  const done = state.partyDutiesDoneThisYear ?? [];
  if (done.includes(dutyId)) return state;

  const nextConf = clamp((state.partyConfidence ?? 70) + duty.confidenceGain);
  const loyDelta = duty.loyaltyGain + (rng() < 0.35 ? 1 : 0);
  const nextLoy = clamp(state.stats.loyalty + loyDelta);
  const nextApproval = clamp(state.stats.approval + duty.approvalGain);
  const nextElders = clamp((state.eldersGoodwill ?? 35) + duty.eldersGain);
  const curAssets = state.partyAssets[state.playerPartyId];
  const nextAssets = {
    ...curAssets,
    partyMembersCount: (curAssets.partyMembersCount ?? 1200) + duty.membersGain,
    partyTreasury: curAssets.partyTreasury + duty.treasuryGain,
    partyBranchesCount: (curAssets.partyBranchesCount ?? 14) + duty.branchesGain,
  };

  // Also grow party support in the weakest or home district
  const nextDistricts = state.districts.map((d, idx) =>
    idx === 0
      ? {
          ...d,
          support: {
            ...d.support,
            [state.playerPartyId]: clamp((d.support[state.playerPartyId] ?? 0) + duty.approvalGain, 0, 92),
          },
        }
      : d
  );

  const gainsSummary = `+${duty.membersGain} New Members | +${fmt(duty.treasuryGain)} Treasury${
    duty.branchesGain > 0 ? ` | +${duty.branchesGain} Branch` : ''
  } | +${duty.approvalGain}% National Approval | +${loyDelta}% Loyalty`;

  return {
    ...state,
    actionPoints: state.actionPoints - 1,
    partyConfidence: nextConf,
    partyDutiesDoneThisYear: [...done, dutyId],
    influence: clamp(state.influence + duty.influenceGain),
    eldersGoodwill: nextElders,
    districts: nextDistricts,
    partyAssets: {
      ...state.partyAssets,
      [state.playerPartyId]: nextAssets,
    },
    stats: {
      ...state.stats,
      loyalty: nextLoy,
      approval: nextApproval,
    },
    logs: [
      mkLog(
        state.age,
        state.year,
        'career',
        `Party Growth Duty: ${duty.label}`,
        `${gainsSummary} (Confidence → ${nextConf}%, Elders +${duty.eldersGain}).`
      ),
      ...state.logs,
    ].slice(0, 80),
  };
}

export function claimPartyTreasurerRole(
  state: GameState,
  rng: StructureRng = Math.random
): GameState {
  return runForPartyRole(state, 'treasurer', rng);
}

export function appointNpcToPartyRole(
  state: GameState,
  role: PartyStructureRoleId,
  npcId: string
): GameState {
  if (!state.isPartyLeader || state.playerPartyId === 'IND') return state;
  // Strictly enforce party-member-only appointments (e.g., Ruling Party VP MUST be a party member).
  const npc = state.personnel.find(
    (p) =>
      p.id === npcId &&
      p.alive &&
      !p.retired &&
      p.partyId === state.playerPartyId
  );
  if (!npc) return state;

  const nextStructures = { ...state.partyStructures };
  nextStructures[state.playerPartyId] = (nextStructures[state.playerPartyId] ?? []).map(
    (slot) =>
      slot.role === role
        ? {
            ...slot,
            npcId: npc.id,
            holderName: npc.name,
            isPlayer: false,
            loyalty: npc.loyalty,
            smarts: npc.competence,
            integrity: npc.integrity,
            popularity: npc.popularity,
          }
        : slot
  );

  return syncPoliticalRolesAndTitles({
    ...state,
    playerPartyRole: state.playerPartyRole === role ? null : state.playerPartyRole,
    isPartyLeader: role === 'leader' ? false : state.isPartyLeader,
    partyStructures: nextStructures,
    logs: [
      mkLog(
        state.age,
        state.year,
        'career',
        `Appointed ${npc.name} as Party ${role.replace('_', ' ')}`,
        `Reshuffled ${state.playerPartyId} National Executive Committee.`
      ),
      ...state.logs,
    ].slice(0, 80),
  });
}

export function requestFromPartyTreasury(
  state: GameState,
  kind: PartyRequestKind,
  rng: StructureRng = Math.random
): { state: GameState; approved: boolean; message: string } {
  if (state.playerPartyId === 'IND' || state.inPrisonYears > 0 || state.actionPoints <= 0) {
    return { state, approved: false, message: 'Cannot submit treasury request right now.' };
  }
  const spec = PARTY_REQUEST_CATALOG.find((r) => r.kind === kind)!;
  const assets = state.partyAssets[state.playerPartyId];
  const treasurer = (state.partyStructures[state.playerPartyId] ?? []).find(
    (s) => s.role === 'treasurer'
  );
  const directControl = canPlayerControlPartyTreasury(state);

  if (assets.partyTreasury < spec.cost) {
    const msg = `Denied: ${state.playerPartyId} Treasury only holds ${fmt(assets.partyTreasury)} (needs ${fmt(spec.cost)}).`;
    return {
      state: {
        ...state,
        logs: [mkLog(state.age, state.year, 'finance', `Treasury Request Denied: ${spec.label}`, msg), ...state.logs].slice(0, 80),
      },
      approved: false,
      message: msg,
    };
  }

  let approved = directControl;
  if (!approved) {
    const score =
      state.stats.loyalty * 0.55 +
      state.influence * 0.55 +
      (treasurer ? (treasurer.loyalty - 50) * 0.25 : 0) -
      spec.cost / 2200;
    approved = rng() * 100 < clamp(score, 12, 92);
  }

  if (!approved) {
    const msg = `${treasurer?.holderName ?? 'The Treasurer'} rejected your ${spec.label} request — build higher Party Loyalty or Influence!`;
    return {
      state: {
        ...state,
        actionPoints: state.actionPoints - 1,
        logs: [
          mkLog(state.age, state.year, 'finance', `Treasurer Blocked: ${spec.label}`, msg),
          ...state.logs,
        ].slice(0, 80),
      },
      approved: false,
      message: msg,
    };
  }

  const nextAssets = { ...assets, partyTreasury: assets.partyTreasury - spec.cost };
  let nextBalance = state.bankBalance;
  let nextApproval = state.stats.approval;
  let nextInfluence = state.influence;
  let nextRec = state.nameRecognition;

  if (kind === 'cash_stipend') nextBalance += spec.cost;
  else if (kind === 'posters') {
    nextApproval = clamp(nextApproval + 4);
    nextRec = clamp(nextRec + 3);
  } else if (kind === 'rally_tents') {
    nextApproval = clamp(nextApproval + 6);
    nextInfluence = clamp(nextInfluence + 5);
  } else if (kind === 'campaign_bakkie') {
    nextAssets.bakkies += 1;
  }

  const msg = `${directControl ? 'Self-approved' : `${treasurer?.holderName ?? 'Treasurer'} approved`} ${spec.label} (${fmt(spec.cost)} from Party Treasury)!`;

  return {
    state: {
      ...state,
      actionPoints: state.actionPoints - 1,
      bankBalance: nextBalance,
      influence: nextInfluence,
      nameRecognition: nextRec,
      stats: { ...state.stats, approval: nextApproval },
      partyAssets: { ...state.partyAssets, [state.playerPartyId]: nextAssets },
      logs: [
        mkLog(state.age, state.year, 'victory', `Party Treasury Approved: ${spec.label}`, msg),
        ...state.logs,
      ].slice(0, 80),
    },
    approved: true,
    message: msg,
  };
}

export function decideMemberTreasuryRequest(
  state: GameState,
  requestId: string,
  decision: 'approve' | 'deny'
): GameState {
  if (!canPlayerControlPartyTreasury(state)) return state;
  const req = state.treasuryRequests.find((r) => r.id === requestId && r.status === 'pending');
  if (!req) return state;

  const assets = state.partyAssets[state.playerPartyId];
  if (decision === 'approve' && assets.partyTreasury < req.cost) return state;

  const nextAssets =
    decision === 'approve'
      ? {
          ...assets,
          partyTreasury: assets.partyTreasury - req.cost,
          bakkies: req.kind === 'campaign_bakkie' ? assets.bakkies + 1 : assets.bakkies,
        }
      : assets;

  return {
    ...state,
    partyAssets: { ...state.partyAssets, [state.playerPartyId]: nextAssets },
    stats: {
      ...state.stats,
      loyalty: clamp(state.stats.loyalty + (decision === 'approve' ? req.loyaltyBonus : -3)),
    },
    treasuryRequests: state.treasuryRequests.map((r) =>
      r.id === requestId
        ? { ...r, status: decision === 'approve' ? 'approved' : 'denied' }
        : r
    ),
    logs: [
      mkLog(
        state.age,
        state.year,
        'finance',
        `${decision === 'approve' ? 'Approved' : 'Denied'} ${req.requesterName}'s ${req.label}`,
        decision === 'approve'
          ? `Paid ${fmt(req.cost)} from Party Treasury (+${req.loyaltyBonus}% Party Loyalty).`
          : `Saved Party Treasury cash, but upset branch organizers (-3% Loyalty).`
      ),
      ...state.logs,
    ].slice(0, 80),
  };
}

export function fundDistrictFromPartyTreasury(
  state: GameState,
  districtId: string,
  amount = 15000
): GameState {
  if (!canPlayerControlPartyTreasury(state)) return state;
  const assets = state.partyAssets[state.playerPartyId];
  if (assets.partyTreasury < amount) return state;
  const district = state.districts.find((d) => d.id === districtId);
  if (!district) return state;

  return {
    ...state,
    partyAssets: {
      ...state.partyAssets,
      [state.playerPartyId]: { ...assets, partyTreasury: assets.partyTreasury - amount },
    },
    districts: state.districts.map((d) =>
      d.id === districtId
        ? {
            ...d,
            support: {
              ...d.support,
              [state.playerPartyId]: clamp((d.support[state.playerPartyId] ?? 0) + 5, 0, 92),
            },
            lastRalliedYear: state.year,
          }
        : d
    ),
    logs: [
      mkLog(
        state.age,
        state.year,
        'victory',
        `Funded ${district.name} from Party Treasury (-${fmt(amount)})`,
        `Boosted ${state.playerPartyId} support +5 pts in ${district.name}!`
      ),
      ...state.logs,
    ].slice(0, 80),
  };
}

export function buyPartyAssetFromTreasury(
  state: GameState,
  kind: PartyAssetKind
): GameState {
  if (!canPlayerControlPartyTreasury(state)) return state;
  const spec = PARTY_ASSET_CATALOG.find((a) => a.id === kind);
  const assets = state.partyAssets[state.playerPartyId];
  if (!spec || assets.partyTreasury < spec.cost) return state;

  const nextAssets = { ...assets, partyTreasury: assets.partyTreasury - spec.cost };
  if (kind === 'sedan') nextAssets.sedans += 1;
  else if (kind === 'bakkie') nextAssets.bakkies += 1;
  else if (kind === 'sound_truck') nextAssets.soundTrucks += 1;
  else if (kind === 'bus') nextAssets.buses += 1;
  else if (kind === 'regional_office') nextAssets.regionalOffices += 1;
  else if (kind === 'rally_ground') nextAssets.rallyGrounds += 1;

  return {
    ...state,
    partyAssets: { ...state.partyAssets, [state.playerPartyId]: nextAssets },
    stats: { ...state.stats, loyalty: clamp(state.stats.loyalty + 4) },
    logs: [
      mkLog(
        state.age,
        state.year,
        'victory',
        `Bought ${spec.name} with Party Treasury (-${fmt(spec.cost)})`,
        `Expanded ${state.playerPartyId}'s campaign capacity (+4% Loyalty).`
      ),
      ...state.logs,
    ].slice(0, 80),
  };
}

export function skimPartyTreasury(
  state: GameState,
  amount = 10000,
  rng: StructureRng = Math.random
): GameState {
  if (!isPlayerPartyTreasurer(state) || state.playerPartyId === 'IND') return state;
  const assets = state.partyAssets[state.playerPartyId];
  if (assets.partyTreasury < amount) return state;

  const nextTreasury = assets.partyTreasury - amount;
  const nextEmbezzled = (state.treasurerEmbezzledTotal ?? 0) + amount;
  const caughtChance = clamp(0.18 + nextEmbezzled / 120000 + (nextTreasury < 15000 ? 0.35 : 0), 0.15, 0.92);
  const caught = rng() < caughtChance;

  if (caught) {
    return fireAndExpelTreasurer(
      {
        ...state,
        bankBalance: state.bankBalance + amount,
        treasurerEmbezzledTotal: nextEmbezzled,
        partyAssets: {
          ...state.partyAssets,
          [state.playerPartyId]: { ...assets, partyTreasury: nextTreasury },
        },
      },
      `Internal audit caught ${fmt(nextEmbezzled)} missing from the party bank account!`,
      rng
    );
  }

  return {
    ...state,
    bankBalance: state.bankBalance + amount,
    treasurerEmbezzledTotal: nextEmbezzled,
    crimeHeat: clamp(state.crimeHeat + 10),
    stats: { ...state.stats, integrity: clamp(state.stats.integrity - 8) },
    partyAssets: {
      ...state.partyAssets,
      [state.playerPartyId]: { ...assets, partyTreasury: nextTreasury },
    },
    logs: [
      mkLog(
        state.age,
        state.year,
        'finance',
        `Secretly Diverted ${fmt(amount)} from Party Treasury`,
        `Moved funds quietly to your personal account (+10 Heat, -8% Integrity). Careful — audits can get you fired & expelled!`
      ),
      ...state.logs,
    ].slice(0, 80),
  };
}

function fireAndExpelTreasurer(
  state: GameState,
  reason: string,
  rng: StructureRng = Math.random
): GameState {
  const oldParty = state.playerPartyId;
  const nextStructures = { ...state.partyStructures };
  nextStructures[oldParty] = (nextStructures[oldParty] ?? []).map((s) =>
    s.role === 'treasurer'
      ? {
          ...s,
          isPlayer: false,
          holderName: `${pick(FIRST_NAMES, rng)} ${pick(LAST_NAMES, rng)}`,
          loyalty: 70,
          integrity: 72,
        }
      : s
  );

  return syncPoliticalRolesAndTitles(
    {
      ...state,
      playerPartyId: 'IND',
      route: 'independent',
      isPartyLeader: false,
      playerPartyRole: null,
      partyStructures: nextStructures,
      crimeHeat: clamp(state.crimeHeat + 18),
      stats: {
        ...state.stats,
        approval: clamp(state.stats.approval - 15),
        integrity: clamp(state.stats.integrity - 18),
        loyalty: 20,
      },
      unreadChronicle: (state.unreadChronicle ?? 0) + 1,
      unreadWhatsApp: (state.unreadWhatsApp ?? 0) + 1,
      rumors: [
        mkRumor(
          state.year,
          `PARTY SCANDAL: ${oldParty} Chairman FIRED & EXPELLED Treasurer ${state.playerName} after missing treasury cash surfaced!!`,
          'scandal',
          rng
        ),
        ...state.rumors,
      ].slice(0, 24),
      logs: [
        mkLog(
          state.age,
          state.year,
          'scandal',
          `FIRED & EXPELLED AS ${oldParty} TREASURER!`,
          `${reason} Stripped of party office and forced to stand as an Independent (-15% Approval, -18% Integrity).`
        ),
        ...state.logs,
      ].slice(0, 80),
    },
    rng
  );
}

export function runAnnualTreasurerTurn(
  state: GameState,
  nextYear: number,
  rng: StructureRng = Math.random
): {
  statePatch: Partial<GameState>;
  extraLogs: LifeLogEntry[];
  extraRumors: RumorItem[];
} {
  const extraLogs: LifeLogEntry[] = [];
  const extraRumors: RumorItem[] = [];
  let updatedState = state;

  // Annual membership dues flow into party treasury
  const refreshedAssets = { ...state.partyAssets };
  (['BDP', 'BNF', 'BCP', 'AP', 'CUSTOM'] as PartyId[]).forEach((pid) => {
    const income = pid === state.stateMetrics.rulingPartyId ? 48000 : 18000;
    refreshedAssets[pid] = {
      ...refreshedAssets[pid],
      partyTreasury: refreshedAssets[pid].partyTreasury + income,
    };
  });
  updatedState = { ...updatedState, partyAssets: refreshedAssets };

  if (isPlayerPartyTreasurer(updatedState) && updatedState.playerPartyId !== 'IND') {
    const bal = updatedState.partyAssets[updatedState.playerPartyId].partyTreasury;
    const audited =
      updatedState.treasurerEmbezzledTotal > 0 && rng() < 0.35;
    if (bal < 15000 || audited) {
      const expelled = fireAndExpelTreasurer(
        updatedState,
        bal < 15000
          ? `Party Treasury collapsed to ${fmt(bal)} under your watch!`
          : `Annual congress audit exposed ${fmt(updatedState.treasurerEmbezzledTotal)} in unauthorized withdrawals!`,
        rng
      );
      return {
        statePatch: {
          playerPartyId: expelled.playerPartyId,
          route: expelled.route,
          isPartyLeader: expelled.isPartyLeader,
          playerPartyRole: expelled.playerPartyRole,
          partyStructures: expelled.partyStructures,
          partyAssets: expelled.partyAssets,
          crimeHeat: expelled.crimeHeat,
          stats: expelled.stats,
          treasuryRequests: [],
          primaryBlockedOffice: null,
          primaryWonForOffice: null,
          primaryNominationSeat: null,
          activeContestedOffice: null,
        },
        extraLogs: expelled.logs.slice(0, 1),
        extraRumors: expelled.rumors.slice(0, 1),
      };
    }
  }

  // Annual membership tenure loyalty & role duty confidence check (toppling risk!)
  let nextPartyYears = (state.partyMembershipYears ?? 0) + (state.playerPartyId !== 'IND' ? 1 : 0);
  let nextPartyConf = state.partyConfidence ?? 70;
  let nextPlayerRole = state.playerPartyRole;
  let nextIsLeader = state.isPartyLeader;
  let nextStructures = state.partyStructures;
  let nextLoyalty = state.stats.loyalty;
  if (state.playerPartyId !== 'IND') {
    nextLoyalty = clamp(nextLoyalty + 2); // genuine time-in-party loyalty boost
  }
  if (state.playerPartyRole && state.playerPartyId !== 'IND') {
    const done = state.partyDutiesDoneThisYear ?? [];
    if (done.length === 0) {
      nextPartyConf = clamp(nextPartyConf - 22);
      extraLogs.push(
        mkLog(
          state.age,
          nextYear,
          'crisis',
          `Neglected Party Duties (${state.playerPartyRole.replace('_', ' ')})`,
          `Factions questioned your commitment! Party Confidence dropped to ${nextPartyConf}%.`
        )
      );
      if (nextPartyConf < 25) {
        const lostRole = state.playerPartyRole;
        const replacementName = `${pick(FIRST_NAMES, rng)} ${pick(LAST_NAMES, rng)}`;
        nextStructures = {
          ...nextStructures,
          [state.playerPartyId]: (nextStructures[state.playerPartyId] ?? []).map((s) =>
            s.role === lostRole
              ? { ...s, isPlayer: false, holderName: replacementName, npcId: null, loyalty: 68 }
              : s
          ),
        };
        nextPlayerRole = null;
        if (lostRole === 'leader') nextIsLeader = false;
        nextPartyConf = 50;
        extraLogs.unshift(
          mkLog(
            state.age,
            nextYear,
            'scandal',
            `TOPPLED BY CONGRESS COUP! Lost ${lostRole.replace('_', ' ')} Role`,
            `Rivals passed a vote of no confidence and installed ${replacementName} after your standing collapsed!`
          )
        );
        extraRumors.unshift(
          mkRumor(
            nextYear,
            `PARTY COUP: ${state.playerPartyId} delegates just ousted ${state.playerName} from ${lostRole.replace('_', ' ')} after months of neglected duties!!`,
            'scandal',
            rng
          )
        );
      }
    }
  }

  return {
    statePatch: {
      partyAssets: updatedState.partyAssets,
      partyStructures: nextStructures,
      playerPartyRole: nextPlayerRole,
      isPartyLeader: nextIsLeader,
      partyConfidence: nextPartyConf,
      partyDutiesDoneThisYear: [],
      partyMembershipYears: nextPartyYears,
      partyCashLoyaltyYear: nextYear,
      partyCashLoyaltyGained: 0,
      stats: { ...state.stats, loyalty: nextLoyalty },
      treasuryRequests: [
        ...updatedState.treasuryRequests.filter((r) => r.status === 'pending').slice(-2),
        ...generateMemberTreasuryRequests(nextYear, updatedState.playerPartyId, rng),
      ],
      primaryBlockedOffice: null,
      primaryWonForOffice: null,
      primaryNominationSeat: null,
      activeContestedOffice: null,
    },
    extraLogs,
    extraRumors,
  };
}

// --- 4. PRIMARY ELECTIONS (Bhora Dza Bophirima) ---
export interface PrimaryWindowStatus {
  isOpen: boolean;
  yearsUntilGeneral: number;
  opensYear: number;
  label: string;
}

/**
 * 4-Year Primary Window leading up to the next General Election.
 * Party members may declare intent / apply anytime of the year, and formal
 * primary elections are called/resolved inside this 4-year window.
 */
export function getPrimaryWindowStatus(state: GameState): PrimaryWindowStatus {
  const nextGeneral = state.nextGeneralElectionYear ?? 2034;
  const yearsUntilGeneral = Math.max(0, nextGeneral - state.year);
  const opensYear = Math.max(0, nextGeneral - PRIMARY_CYCLE_YEARS);
  const isOpen = yearsUntilGeneral <= PRIMARY_CYCLE_YEARS;
  return {
    isOpen,
    yearsUntilGeneral,
    opensYear,
    label: isOpen
      ? `Primary Window OPEN (<= ${PRIMARY_CYCLE_YEARS}y to ${nextGeneral})`
      : `Primary Window Opens ${opensYear} · Declare Intent Anytime`,
  };
}

/**
 * True when the player currently holds office tier (1=VDC, 2=Councillor, 3=MP)
 * AND is slated to defend that same seat in the next election cycle.
 */
export function isDefendingIncumbentSeat(
  state: GameState,
  tier: ContestedOfficeTier
): boolean {
  const heldTier = officeIdToContestedTier(state.office);
  return heldTier !== null && heldTier === tier && state.activeContestedOffice === tier;
}

/**
 * Year-round primary intent application for party members.
 * Queues a single declared candidacy in pendingPrimaryApplications (replaces any prior player bid).
 */
export function applyForPrimary(
  state: GameState,
  targetOffice: OfficeId
): { state: GameState; ok: boolean; message: string } {
  if (state.playerPartyId === 'IND') {
    return {
      state,
      ok: false,
      message: 'Independents bypass party primaries and register directly for the General Election.',
    };
  }
  const tier = officeIdToContestedTier(targetOffice);
  if (!tier) {
    return {
      state,
      ok: false,
      message: 'Only VDC Member, Ward Councillor, and MP require primary applications.',
    };
  }
  const existing = state.pendingPrimaryApplications ?? [];
  const already = existing.find(
    (a) => a.isPlayer && a.officeTier === tier && a.partyId === state.playerPartyId
  );
  if (already) {
    return {
      state,
      ok: false,
      message: `You already declared intent for the ${OFFICES[targetOffice].rulingTitle} primary.`,
    };
  }
  const thresholds = computePopulationElectionThresholds(state, targetOffice);
  const areaName = targetOffice >= 3 ? thresholds.areaName : state.homeWard;
  const newApp = {
    id: `app_player_${tier}_${state.year}`,
    officeTier: tier,
    partyId: state.playerPartyId,
    applicantName: state.playerName,
    isPlayer: true,
    declaredYear: state.year,
    areaName,
  };
  const nextApps = [...existing.filter((a) => !a.isPlayer), newApp];
  const officeTitle = OFFICES[targetOffice].rulingTitle;
  const winStatus = getPrimaryWindowStatus(state);
  const msg = winStatus.isOpen
    ? `Declared intent for ${state.playerPartyId} ${officeTitle} primary (${areaName}). The 4-year primary window is OPEN — launch the ballot anytime!`
    : `Declared intent for ${state.playerPartyId} ${officeTitle} primary (${areaName}). Queued for the ${winStatus.opensYear} primary window.`;
  return {
    ok: true,
    message: msg,
    state: {
      ...state,
      pendingPrimaryApplications: nextApps,
      logs: [
        mkLog(state.age, state.year, 'career', `Applied for ${officeTitle} Primary`, msg),
        ...state.logs,
      ].slice(0, 80),
    },
  };
}

/**
 * Withdraws the player's queued primary application without forfeiting a held incumbent seat.
 */
export function withdrawPrimaryApplication(
  state: GameState
): { state: GameState; ok: boolean; message: string } {
  const existing = state.pendingPrimaryApplications ?? [];
  if (!existing.some((a) => a.isPlayer)) {
    return {
      state,
      ok: false,
      message: 'No pending primary application to withdraw.',
    };
  }
  const nextApps = existing.filter((a) => !a.isPlayer);
  return {
    ok: true,
    message: 'Withdrew your pending primary application.',
    state: {
      ...state,
      pendingPrimaryApplications: nextApps,
      logs: [
        mkLog(
          state.age,
          state.year,
          'career',
          'Withdrew Primary Application',
          'Removed your queued primary intent application. Your held office defense remains unchanged.'
        ),
        ...state.logs,
      ].slice(0, 80),
    },
  };
}

/**
 * During the term before a General Election, same-party rivals can actively file
 * challenger applications against an incumbent player's seat.
 */
export function runAnnualIncumbentPrimaryChallengeTick(
  state: GameState,
  rng: StructureRng = Math.random
): { state: GameState; triggeredAlert: boolean } {
  if (state.playerPartyId === 'IND' || state.office < 1 || state.office > 3) {
    return { state, triggeredAlert: false };
  }
  const heldTier = officeIdToContestedTier(state.office);
  if (!heldTier) return { state, triggeredAlert: false };

  const existing = state.pendingPrimaryApplications ?? [];
  const alreadyChallenged = existing.some(
    (a) =>
      !a.isPlayer &&
      a.isIncumbentChallenge &&
      a.officeTier === heldTier &&
      a.partyId === state.playerPartyId
  );
  if (alreadyChallenged) return { state, triggeredAlert: false };

  const winStatus = getPrimaryWindowStatus(state);
  const lowApprovalExtra = state.stats.approval < 48 ? 0.28 : 0;
  const heatExtra = state.crimeHeat >= 25 ? 0.22 : 0;
  const chance = (winStatus.isOpen ? 0.45 : 0.22) + lowApprovalExtra + heatExtra;
  if (rng() >= chance) return { state, triggeredAlert: false };

  const samePartyNpc = state.personnel.find(
    (p) => p.alive && !p.retired && p.partyId === state.playerPartyId && p.name !== state.playerName
  );
  const challengerName =
    samePartyNpc?.name ?? `${pick(FIRST_NAMES, rng)} ${pick(LAST_NAMES, rng)}`;
  const areaName =
    heldTier === 'mp'
      ? computePopulationElectionThresholds(state, 3).areaName
      : state.homeWard;
  const challengerApp = {
    id: `app_npc_${heldTier}_${state.year}_${Math.floor(rng() * 999)}`,
    officeTier: heldTier,
    partyId: state.playerPartyId,
    applicantName: challengerName,
    isPlayer: false,
    declaredYear: state.year,
    areaName,
    isIncumbentChallenge: true,
  };
  const officeLabel = OFFICES[state.office].rulingTitle;
  const msg = `${challengerName} (${state.playerPartyId}) filed a primary challenge for your ${officeLabel} seat in ${areaName}! Defend your ticket in Party HQ before the General Election.`;
  return {
    triggeredAlert: true,
    state: {
      ...state,
      pendingPrimaryApplications: [...existing, challengerApp],
      unreadChronicle: (state.unreadChronicle ?? 0) + 1,
      rumors: [
        mkRumor(
          state.year,
          `PRIMARY CHALLENGE: ${challengerName} just filed papers inside ${state.playerPartyId} to unseat ${state.playerName} (${officeLabel})!`,
          'scandal',
          rng
        ),
        ...state.rumors,
      ].slice(0, 24),
      logs: [
        mkLog(
          state.age,
          state.year,
          'crisis',
          `Primary Challenge Filed by ${challengerName}`,
          msg
        ),
        ...state.logs,
      ].slice(0, 80),
    },
  };
}

export function shouldTriggerPrimary(state: GameState, targetOffice: OfficeId): boolean {
  if (state.playerPartyId === 'IND') return false;
  // Internal party primaries apply to VDC (1), Councillor (2), and MP (3).
  if (targetOffice !== 1 && targetOffice !== 2 && targetOffice !== 3) {
    return false;
  }
  return state.primaryWonForOffice !== targetOffice;
}

export function createPrimaryElection(
  state: GameState,
  targetOffice: OfficeId,
  rng: StructureRng = Math.random
): PrimaryElectionState {
  const rivalCount = 2 + (rng() < 0.5 ? 1 : 0);
  const effort = computeCampaignEffortBonus(state.wardCampaign);
  const thresholds = computePopulationElectionThresholds(state, targetOffice);
  const sabPenalty =
    state.leadershipSabotage?.active && state.leadershipSabotage.partyId === state.playerPartyId
      ? state.leadershipSabotage.backingPenaltyPct
      : 0;

  const partyId = state.playerPartyId;
  const levelLabel: 'Ward (Council)' | 'Constituency (Parliamentary)' =
    targetOffice >= 3 ? 'Constituency (Parliamentary)' : 'Ward (Council)';
  const wardLabel = targetOffice >= 3 ? thresholds.areaName : state.homeWard;

  // Player intra-party standing & intra-party followers scaled to party member pool
  const playerPartyStanding = clamp(
    Math.round(
      state.stats.loyalty * 0.34 +
        state.influence * 0.28 +
        (state.eldersGoodwill ?? 35) * 0.2 +
        Math.min(14, (state.partyMembershipYears ?? 0) * 2.5) +
        (state.primaryBackingBonus ?? 0) * 0.8 +
        effort.primaryStrengthBonus * 0.45 -
        sabPenalty
    ),
    8,
    95
  );

  // Convert overall followers into party-branch followers (plus campaign mobilization)
  const rawBranchFollowers = Math.round(
    state.following * 0.42 +
      (state.wardCampaign?.budgetSpent ?? 0) * 0.015 +
      (state.wardCampaign?.carsDeployed ?? 0) * 45 +
      (state.wardCampaign?.flierSpend ?? 0) * 0.025 +
      state.homeWardTrust * (targetOffice >= 3 ? 6 : 2.5)
  );
  const playerIntraPartyFollowers = Math.max(
    25,
    Math.min(Math.round(thresholds.partyMemberPool * 0.72), rawBranchFollowers)
  );
  const followerRatio =
    playerIntraPartyFollowers / Math.max(1, thresholds.partyMemberPool * 0.28);
  const followerScore = Math.min(28, Math.round(followerRatio * 18));

  const playerStrength = Math.max(
    14,
    Math.round(
      14 +
        followerScore +
        playerPartyStanding * 0.46 +
        effort.primaryStrengthBonus * 0.55 -
        sabPenalty
    )
  );

  // Source ONLY same-party candidates (never opposing parties inside an internal primary!)
  const localRivals = state.wardCampaign?.localRivals ?? [];
  const usedNames = new Set<string>([
    state.playerName,
    ...localRivals.map((r) => r.name),
  ]);
  const usedIds = new Set<string>(
    localRivals
      .map((r) => r.sourcePersonId)
      .filter((id): id is string => Boolean(id))
  );
  const samePartyPersonnel = state.personnel.filter(
    (p) => p.alive && !p.retired && p.partyId === partyId && !usedNames.has(p.name)
  );
  const citizenPool = Array.isArray(state.citizens)
    ? state.citizens
    : (state.people ?? []).filter((p) => (p.roleType ?? p.directoryCategory ?? 'citizen') === 'citizen');
  const citizenIds = new Set(citizenPool.map((c) => c.id));
  const citizenNames = new Set(citizenPool.map((c) => c.name.trim().toLowerCase()));
  const politicianAdults = (
    Array.isArray(state.politicians)
      ? state.politicians
      : (state.people ?? []).filter((p) => (p.roleType ?? p.directoryCategory) === 'politician')
  ).filter(
    (p) =>
      p.age >= 24 &&
      p.age <= 72 &&
      !usedNames.has(p.name) &&
      !usedIds.has(p.id) &&
      !citizenIds.has(p.id) &&
      !citizenNames.has(p.name.trim().toLowerCase())
  );

  const pickSamePartyPerson = (preferPersonnel: boolean): { id: string; name: string; popularity: number; loyalty: number } => {
    if (preferPersonnel) {
      for (const p of samePartyPersonnel) {
        if (!usedIds.has(p.id) && !usedNames.has(p.name)) {
          usedIds.add(p.id);
          usedNames.add(p.name);
          return { id: p.id, name: p.name, popularity: p.popularity, loyalty: p.loyalty };
        }
      }
    }
    for (const p of politicianAdults) {
      if (!usedIds.has(p.id) && !usedNames.has(p.name)) {
        usedIds.add(p.id);
        usedNames.add(p.name);
        return {
          id: p.id,
          name: p.name,
          popularity: 48 + Math.floor(rng() * 28),
          loyalty: 52 + Math.floor(rng() * 28),
        };
      }
    }
    for (let attempt = 0; attempt < 8; attempt++) {
      const candidateName = `${pick(FIRST_NAMES, rng)} ${pick(LAST_NAMES, rng)}`;
      if (!usedNames.has(candidateName)) {
        usedNames.add(candidateName);
        return {
          id: `sp_${partyId}_${attempt}_${Math.floor(rng() * 999)}`,
          name: candidateName,
          popularity: 46 + Math.floor(rng() * 28),
          loyalty: 50 + Math.floor(rng() * 30),
        };
      }
    }
    const fallbackName = `${pick(FIRST_NAMES, rng)} ${pick(LAST_NAMES, rng)}`;
    return { id: `sp_${partyId}_fb`, name: fallbackName, popularity: 52, loyalty: 58 };
  };

  const incPerson = pickSamePartyPerson(true);
  const incStanding = clamp(
    Math.round(54 + targetOffice * 6 + incPerson.loyalty * 0.14 + Math.floor(rng() * 10)),
    52,
    92
  );
  const incFollowers = Math.max(
    Math.round(thresholds.partyMemberPool * (targetOffice >= 3 ? 0.3 : 0.28)),
    Math.round(thresholds.partyMemberPool * (0.24 + rng() * 0.14))
  );
  const incumbentStrength = Math.max(
    Math.round(54 + targetOffice * 8),
    Math.round(18 + (incFollowers / Math.max(1, thresholds.partyMemberPool * 0.28)) * 18 + incStanding * 0.48)
  );

  const candidates: PrimaryCandidate[] = [
    {
      id: 'player',
      name: state.playerName,
      partyId,
      isPlayer: true,
      votes: 0,
      strength: playerStrength,
      intraPartyFollowers: playerIntraPartyFollowers,
      partyStanding: playerPartyStanding,
      note: `${partyId} Aspirant · ${playerIntraPartyFollowers.toLocaleString('en-US')} party followers · ${playerPartyStanding}% standing${effort.primaryStrengthBonus > 0 ? ` (+${effort.primaryStrengthBonus} campaign)` : ''}${sabPenalty > 0 ? ` · -${sabPenalty} sabotage` : ''}`,
    },
    {
      id: 'incumbent',
      name: incPerson.name,
      partyId,
      isPlayer: false,
      votes: 0,
      strength: incumbentStrength,
      intraPartyFollowers: incFollowers,
      partyStanding: incStanding,
      note: `${partyId} Sitting Incumbent · ${incFollowers.toLocaleString('en-US')} party followers · ${incStanding}% standing`,
    },
  ];

  const notes = [
    'Popular local youth organizer',
    'Long-serving branch committee secretary',
    'Well-funded constituency aspirant',
  ];
  for (let i = 1; i < rivalCount; i++) {
    const ch = pickSamePartyPerson(i === 1);
    const chStanding = clamp(Math.round(40 + targetOffice * 4 + ch.loyalty * 0.18 + Math.floor(rng() * 12)), 36, 80);
    const chFollowers = Math.max(
      Math.round(thresholds.partyMemberPool * 0.14),
      Math.round(thresholds.partyMemberPool * (0.14 + rng() * 0.13))
    );
    const chStrength = Math.max(
      36,
      Math.round(14 + (chFollowers / Math.max(1, thresholds.partyMemberPool * 0.28)) * 16 + chStanding * 0.42)
    );
    candidates.push({
      id: `pr_${partyId}_${i}`,
      name: ch.name,
      partyId,
      isPlayer: false,
      votes: 0,
      strength: chStrength,
      intraPartyFollowers: chFollowers,
      partyStanding: chStanding,
      note: `${partyId} · ${notes[i % notes.length]} · ${chFollowers.toLocaleString('en-US')} followers · ${chStanding}% standing`,
    });
  }

  const totalStr = candidates.reduce((sum, c) => sum + c.strength, 0) || 1;
  return {
    targetOffice,
    partyId,
    levelLabel,
    wardLabel,
    areaPopulation: thresholds.areaPopulation,
    partyMemberPool: thresholds.partyMemberPool,
    playerIntraPartyFollowers,
    playerPartyStanding,
    candidates,
    playerSharePct: Math.round((candidates[0].strength / totalStr) * 100),
    tacticsUsed: [],
    disqualified: false,
    finished: false,
    won: false,
    incumbentName: incPerson.name,
    incumbentStrength,
    summary: `Internal ${partyId} Primary (${levelLabel} · ${wardLabel}, Pop ${thresholds.areaPopulation.toLocaleString('en-US')}): Only ONE candidate will be nominated to represent ${partyId} in the General Election. Build intra-party followers & standing before casting the ballot!`,
  };
}

/**
 * Launches a same-party Councillor/MP seat primary and immediately applies the
 * party trust/loyalty penalty for challenging an existing party incumbent.
 */
export function launchSeatPrimary(
  state: GameState,
  targetOffice: OfficeId,
  rng: StructureRng = Math.random
): GameState {
  // Single Active Nomination Lock: allow an incumbent whose activeNom is ONLY their
  // held office defense to enter a primary for a different (e.g. higher) office.
  const activeNom = getActiveNominationOffice(state);
  const isOnlyDefendingHeldSeat =
    activeNom !== null &&
    state.office >= 1 &&
    state.office <= 3 &&
    activeNom === state.office;
  if (activeNom !== null && activeNom !== targetOffice && !isOnlyDefendingHeldSeat) {
    const activeLabel = OFFICES[activeNom]?.rulingTitle ?? 'another office';
    const targetLabel = OFFICES[targetOffice]?.rulingTitle ?? 'this office';
    return {
      ...state,
      logs: [
        mkLog(
          state.age,
          state.year,
          'career',
          `Nomination Locked: Withdraw From ${activeLabel} First`,
          `You already hold an active nomination for ${activeLabel}. You must withdraw from or finish that election before contesting ${targetLabel}.`
        ),
        ...state.logs,
      ].slice(0, 80),
    };
  }

  // Unlock opposing-party general-election rivals in Territory & Party HQ
  const targetTier = resolveCampaignTierForOffice(targetOffice);
  const unlocked = startCampaignForTier(state, targetTier, rng).state;

  const immediateTrustDrop = targetOffice >= 3 ? 7 : 5;
  const immediateEldersDrop = targetOffice >= 3 ? 4 : 2;
  const nextLoyalty = clamp(unlocked.stats.loyalty - immediateTrustDrop);
  const nextElders = clamp((unlocked.eldersGoodwill ?? 35) - immediateEldersDrop);
  const stressedState: GameState = {
    ...unlocked,
    eldersGoodwill: nextElders,
    stats: { ...unlocked.stats, loyalty: nextLoyalty },
  };
  const primary: PrimaryElectionState = {
    ...createPrimaryElection(stressedState, targetOffice, rng),
    trustPenaltyApplied: immediateTrustDrop,
  };
  return {
    ...stressedState,
    logs: [
      mkLog(
        unlocked.age,
        unlocked.year,
        'career',
        `Challenged ${unlocked.playerPartyId} Incumbent ${primary.incumbentName ?? ''} for ${OFFICES[targetOffice].rulingTitle} Nomination`,
        `Internal ${unlocked.playerPartyId} ballot (${primary.levelLabel ?? 'Seat Primary'}). Immediate trust penalty: -${immediateTrustDrop}% Loyalty, -${immediateEldersDrop} Elders Goodwill.`
      ),
      ...unlocked.logs,
    ].slice(0, 80),
    activeModal: { type: 'primary_election', primary },
  };
}

export function applyPrimaryTactic(
  state: GameState,
  primary: PrimaryElectionState,
  tactic: PrimaryTactic,
  rng: StructureRng = Math.random
): { state: GameState; primary: PrimaryElectionState } {
  if (primary.finished || primary.disqualified || primary.tacticsUsed.includes(tactic)) {
    return { state, primary };
  }

  let nextBalance = state.bankBalance;
  let nextIntegrity = state.stats.integrity;
  let nextBroken = state.brokenPromises;
  let boost = 0;
  let disqualified = false;
  let note = '';
  let nextAssets = state.partyAssets;

  if (tactic === 'door_to_door') {
    const cost = 800;
    if (nextBalance < cost) return { state, primary: { ...primary, summary: `Need ${fmt(cost)} cash for door-to-door leaflets.` } };
    nextBalance -= cost;
    boost = 9 + Math.floor(rng() * 6);
    note = `Grassroots Door-to-Door won +${boost} delegate strength!`;
  } else if (tactic === 'promise_projects') {
    boost = 12 + Math.floor(rng() * 5);
    nextIntegrity = clamp(nextIntegrity - 4);
    nextBroken += 1;
    note = `Promised local roads/clinic projects (+${boost} strength, -4% Integrity).`;
  } else if (tactic === 'treasurer_funding') {
    const pAssets = state.partyAssets[state.playerPartyId];
    if (pAssets.partyTreasury < 5000) {
      return { state, primary: { ...primary, summary: 'Party Treasury has less than $5,000 available!' } };
    }
    const ok = canPlayerControlPartyTreasury(state) || rng() < clamp((state.stats.loyalty + state.influence) / 130, 0.25, 0.9);
    if (!ok) {
      note = 'Party Treasurer denied your primary funding request!';
    } else {
      nextAssets = {
        ...nextAssets,
        [state.playerPartyId]: { ...pAssets, partyTreasury: pAssets.partyTreasury - 5000 },
      };
      boost = 14;
      note = 'Secured $5,000 from Party Treasury (+14 delegate strength)!';
    }
  } else if (tactic === 'bribe_delegates') {
    const cost = 3500;
    if (nextBalance < cost) return { state, primary: { ...primary, summary: `Need ${fmt(cost)} personal cash to bribe delegates.` } };
    nextBalance -= cost;
    nextIntegrity = clamp(nextIntegrity - 10);
    if (rng() < 0.34) {
      disqualified = true;
      note = 'DISQUALIFIED! Party Chairman caught your delegate cash envelopes!';
    } else {
      boost = 22;
      note = 'Bribed ward delegates quietly (+22 delegate strength)!';
    }
  } else if (tactic === 'wing_endorsement') {
    if (
      state.leadershipSabotage?.active &&
      state.leadershipSabotage.partyId === state.playerPartyId &&
      state.leadershipSabotage.endorsementsBlocked
    ) {
      note = `SABOTAGED! ${state.leadershipSabotage.offenderName} blocked Youth & Women's Wing endorsements!`;
      boost = 0;
    } else {
      const slots = state.partyStructures[state.playerPartyId] ?? [];
      const youth = slots.find((s) => s.role === 'youth_president');
      const women = slots.find((s) => s.role === 'womens_president');
      const avgLoy = ((youth?.loyalty ?? 55) + (women?.loyalty ?? 55)) / 2;
      boost = Math.round(7 + avgLoy * 0.14);
      note = `Youth & Women's Wings endorsed your candidacy (+${boost} delegate strength)!`;
    }
  }

  const followerBoost = boost > 0 ? Math.round(boost * Math.max(8, (primary.partyMemberPool ?? 1200) * 0.008)) : 0;
  const standingBoost = boost > 0 ? Math.round(boost * 0.45) : 0;
  const nextCandidates = primary.candidates.map((c) =>
    c.isPlayer
      ? {
          ...c,
          strength: c.strength + boost,
          intraPartyFollowers:
            c.intraPartyFollowers !== undefined
              ? c.intraPartyFollowers + followerBoost
              : undefined,
          partyStanding:
            c.partyStanding !== undefined
              ? clamp(c.partyStanding + standingBoost, 0, 99)
              : undefined,
        }
      : c
  ).sort((a, b) => b.strength - a.strength || a.name.localeCompare(b.name));
  const total = nextCandidates.reduce((s, c) => s + c.strength, 0) || 1;
  const playerCandidate = nextCandidates.find((c) => c.isPlayer) ?? nextCandidates[0];
  const share = Math.round((playerCandidate.strength / total) * 100);

  const nextPrimary: PrimaryElectionState = {
    ...primary,
    candidates: nextCandidates,
    playerIntraPartyFollowers:
      primary.playerIntraPartyFollowers !== undefined
        ? primary.playerIntraPartyFollowers + followerBoost
        : undefined,
    playerPartyStanding:
      primary.playerPartyStanding !== undefined
        ? clamp(primary.playerPartyStanding + standingBoost, 0, 99)
        : undefined,
    playerSharePct: share,
    tacticsUsed: [...primary.tacticsUsed, tactic],
    disqualified,
    finished: disqualified,
    won: false,
    summary: note,
  };

  let disqualifiedPenaltyState: Partial<GameState> = {};
  let extraRumors: RumorItem[] = [];
  let dqHeadline = `Disqualified from ${state.playerPartyId} Primaries!`;
  let dqDetail = note;

  if (disqualified && primary.kind === 'party_role' && primary.targetRole) {
    const pen = applyPartyRoleLossPenalty(
      state,
      primary.targetRole,
      primary.roleTitle ?? primary.targetRole,
      'Congress Disciplinary Panel',
      rng
    );
    disqualifiedPenaltyState = {
      eldersGoodwill: pen.nextElders,
      partyConfidence: pen.nextConfidence,
      stats: { ...state.stats, integrity: nextIntegrity, loyalty: pen.nextLoyalty },
      unreadWhatsApp: (state.unreadWhatsApp ?? 0) + (pen.isTopTier ? 1 : 0),
    };
    extraRumors = [pen.rumor];
    dqHeadline = pen.headline;
    dqDetail = `${note} ${pen.detail}`;
  }

  return {
    state: {
      ...state,
      bankBalance: nextBalance,
      brokenPromises: nextBroken,
      partyAssets: nextAssets,
      primaryBlockedOffice:
        disqualified && primary.kind !== 'party_role'
          ? primary.targetOffice
          : state.primaryBlockedOffice,
      stats: disqualifiedPenaltyState.stats ?? { ...state.stats, integrity: nextIntegrity },
      ...disqualifiedPenaltyState,
      unreadChronicle: disqualified ? (state.unreadChronicle ?? 0) + 1 : state.unreadChronicle,
      rumors: extraRumors.length > 0 ? [...extraRumors, ...state.rumors].slice(0, 24) : state.rumors,
      logs: disqualified
        ? [
            mkLog(state.age, state.year, 'scandal', dqHeadline, dqDetail),
            ...state.logs,
          ].slice(0, 80)
        : state.logs,
      activeModal: { type: 'primary_election', primary: nextPrimary },
    },
    primary: nextPrimary,
  };
}

export function resolvePrimaryBallot(
  state: GameState,
  primary: PrimaryElectionState,
  rng: StructureRng = Math.random
): GameState {
  if (primary.finished) return state;
  const rolled = primary.candidates.map((c) => ({
    ...c,
    votes: Math.max(10, Math.round(c.strength * (8 + rng() * 6))),
  }));
  const sorted = [...rolled].sort(
    (a, b) => b.votes - a.votes || b.strength - a.strength || a.name.localeCompare(b.name)
  );
  const won = sorted[0].isPlayer;
  const totalVotes = sorted.reduce((s, c) => s + c.votes, 0) || 1;
  const pVotes = sorted.find((c) => c.isPlayer)?.votes ?? 0;
  const sharePct = Math.round((pVotes / totalVotes) * 100);

  // Party Structure Congress Primary resolution (all 10 roles)
  if (primary.kind === 'party_role' && primary.targetRole) {
    const req = PARTY_ROLE_REQUIREMENTS.find((r) => r.role === primary.targetRole);
    const roleTitle = primary.roleTitle ?? req?.title ?? primary.targetRole;
    const spentAp = Math.max(0, state.actionPoints - 1);

    if (won) {
      const donePrimary: PrimaryElectionState = {
        ...primary,
        candidates: sorted,
        playerSharePct: sharePct,
        finished: true,
        won: true,
        summary: `CONGRESS VICTORY! Delegates elected you ${state.playerPartyId} ${roleTitle} with ${sharePct}% of votes!`,
      };
      const promoted = awardPartyRoleWin(
        { ...state, actionPoints: spentAp },
        primary.targetRole,
        roleTitle,
        req?.order ?? 5,
        `Elected ${roleTitle} at ${state.playerPartyId} Elective Congress (${sharePct}% delegate share). Complete annual Party Growth Duties in Party HQ!`,
        rng
      );
      return {
        ...promoted,
        leadershipSabotage:
          primary.targetRole === 'leader' ? null : promoted.leadershipSabotage,
        activeModal: { type: 'primary_election', primary: donePrimary },
      };
    }

    const pen = applyPartyRoleLossPenalty(
      state,
      primary.targetRole,
      roleTitle,
      sorted[0].name,
      rng,
      primary.trustPenaltyApplied ?? 0
    );

    const playerRoleOrder =
      PARTY_ROLE_REQUIREMENTS.find((r) => r.role === state.playerPartyRole)?.order ?? 0;
    const challengedHigherRole = (req?.order ?? 1) > playerRoleOrder;
    const slots = state.partyStructures[state.playerPartyId] ?? [];
    const sittingLeaderName =
      slots.find((s) => s.role === 'leader')?.holderName ?? 'the Party Leader';

    const nextSabotage = challengedHigherRole
      ? {
          active: true,
          offenderName: sittingLeaderName,
          offenderRoleTitle: 'Party President / Leader',
          partyId: state.playerPartyId,
          challengedRoleTitle: roleTitle,
          yearsRemaining: pen.isTopTier ? 3 : 2,
          endorsementsBlocked: true,
          backingPenaltyPct: pen.isTopTier ? 16 : 9,
          lastIncident: `${sittingLeaderName} blocked your endorsements and warned branch chairs after your failed ${roleTitle} challenge.`,
          startedYear: state.year,
        }
      : state.leadershipSabotage ?? null;

    const sabotageHeadline = `SABOTAGE: ${sittingLeaderName} Retaliates After ${state.playerName}'s Failed ${roleTitle} Bid`;
    let nextStateAfterLoss: GameState = {
      ...state,
      actionPoints: spentAp,
      eldersGoodwill: pen.nextElders,
      partyConfidence: pen.nextConfidence,
      leadershipSabotage: nextSabotage,
      stats: { ...state.stats, loyalty: pen.nextLoyalty },
      unreadChronicle: (state.unreadChronicle ?? 0) + 1,
      unreadWhatsApp: (state.unreadWhatsApp ?? 0) + (pen.isTopTier || challengedHigherRole ? 1 : 0),
      rumors: [pen.rumor, ...state.rumors].slice(0, 24),
      logs: [
        ...(challengedHigherRole
          ? [
              mkLog(
                state.age,
                state.year,
                'scandal',
                sabotageHeadline,
                `Endorsements blocked & backing slashed (-${nextSabotage?.backingPenaltyPct ?? 0}%) for ${nextSabotage?.yearsRemaining ?? 2} yr(s). Watch for leaks and expulsion warnings!`
              ),
            ]
          : []),
        mkLog(state.age, state.year, pen.isTopTier ? 'scandal' : 'career', pen.headline, pen.detail),
        ...state.logs,
      ].slice(0, 80),
    };

    if (challengedHigherRole) {
      nextStateAfterLoss = publishChronicleArticle(nextStateAfterLoss, {
        year: state.year,
        section: 'scandal',
        kicker: 'Leadership Retaliation',
        headline: sabotageHeadline,
        body: `${state.playerPartyId} insiders report ${sittingLeaderName} moved swiftly to block endorsements and undermine ${state.playerName}'s backing after defeating the ${roleTitle} challenge.`,
        isPlayerStory: true,
        isLead: true,
      });
    }

    const donePrimary: PrimaryElectionState = {
      ...primary,
      candidates: sorted,
      playerSharePct: sharePct,
      finished: true,
      won: false,
      summary: pen.isTopTier
        ? `DEFEAT (${sharePct}%): ${sorted[0].name} crushed your ${roleTitle} challenge! Loyalty slashed & ${sittingLeaderName} launched ongoing Leadership Sabotage (${nextSabotage?.yearsRemaining ?? 3} yrs)!`
        : challengedHigherRole
        ? `DEFEAT (${sharePct}%): ${sorted[0].name} won the ${roleTitle} Congress ballot. ${sittingLeaderName} is retaliating — endorsements blocked & backing cut (-${nextSabotage?.backingPenaltyPct ?? 9}%).`
        : `DEFEAT (${sharePct}%): ${sorted[0].name} won the ${roleTitle} Congress ballot (${pen.loyaltyDelta}% Loyalty).`,
    };
    return {
      ...nextStateAfterLoss,
      activeModal: { type: 'primary_election', primary: donePrimary },
    };
  }

  const targetTier = officeIdToContestedTier(primary.targetOffice);
  const incumbentTier =
    state.office >= 1 && state.office <= 3 ? officeIdToContestedTier(state.office) : null;
  const lostIncumbentDefense = !won && incumbentTier !== null && targetTier === incumbentTier;
  const keptIncumbentDefense = !won && incumbentTier !== null && targetTier !== incumbentTier;

  const clearedPending = (state.pendingPrimaryApplications ?? []).filter(
    (a) => !(a.officeTier === targetTier && a.partyId === (primary.partyId ?? state.playerPartyId))
  );

  const donePrimary: PrimaryElectionState = {
    ...primary,
    candidates: sorted,
    playerSharePct: sharePct,
    finished: true,
    won,
    summary: won
      ? `NOMINATED! You won the single ${state.playerPartyId} ticket for ${primary.wardLabel} (${primary.levelLabel ?? 'Seat'}) with ${sharePct}% of party delegates! Your party will cover the General Election nomination fee.`
      : lostIncumbentDefense
      ? `UNSEATED IN PRIMARY! ${sorted[0].name} won the ${state.playerPartyId} ticket for your seat (${primary.wardLabel}). Run as an Independent or defect to contest the General Election.`
      : keptIncumbentDefense
      ? `DEFEAT! ${sorted[0].name} won the ${state.playerPartyId} ticket for ${primary.wardLabel}. You remain slated to defend your held ${OFFICES[state.office].rulingTitle} seat.`
      : `DEFEAT! ${sorted[0].name} won the single ${state.playerPartyId} ticket for ${primary.wardLabel}. Wait until next year, run Independent (paying your own nomination fee), or defect to a rival party.`,
  };

  return {
    ...state,
    pendingPrimaryApplications: clearedPending,
    primaryWonForOffice: won
      ? primary.targetOffice
      : lostIncumbentDefense
      ? null
      : keptIncumbentDefense
      ? state.primaryWonForOffice
      : state.primaryWonForOffice,
    activeContestedOffice: won
      ? targetTier
      : lostIncumbentDefense
      ? null
      : keptIncumbentDefense
      ? incumbentTier
      : null,
    primaryNominationSeat: won
      ? {
          office: primary.targetOffice,
          partyId: primary.partyId ?? state.playerPartyId,
          areaName: primary.wardLabel,
          levelLabel:
            primary.targetOffice >= 3
              ? 'Constituency (Parliamentary)'
              : 'Ward (Council)',
          wonYear: state.year,
        }
      : lostIncumbentDefense
      ? null
      : keptIncumbentDefense
      ? state.primaryNominationSeat ?? null
      : state.primaryNominationSeat ?? null,
    primaryBlockedOffice: won ? state.primaryBlockedOffice : primary.targetOffice,
    unreadChronicle: (state.unreadChronicle ?? 0) + 1,
    logs: [
      mkLog(
        state.age,
        state.year,
        won ? 'victory' : 'career',
        won
          ? `Won ${state.playerPartyId} Primary (${donePrimary.playerSharePct}%)`
          : lostIncumbentDefense
          ? `Lost Incumbent Primary Defense to ${sorted[0].name}`
          : `Lost ${state.playerPartyId} Primary to ${sorted[0].name}`,
        donePrimary.summary
      ),
      ...state.logs,
    ].slice(0, 80),
    activeModal: { type: 'primary_election', primary: donePrimary },
  };
}
