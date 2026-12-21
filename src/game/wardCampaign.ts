import { FIRST_NAMES, LAST_NAMES } from './constants';
import { publishChronicleArticle } from './chronicleSystem';
import { logBankTransaction } from './loanUnderwriting';
import type {
  ChronicleArticle,
  FlierTierId,
  GameState,
  LeadershipSabotageState,
  LifeLogEntry,
  LocalPartyRival,
  OfficeId,
  PartyId,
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

export function generateLocalPartyRivals(
  state: GameState,
  rng: CampaignRng = Math.random
): LocalPartyRival[] {
  const areas = getAreaNames(state);
  const candidateParties = ALL_RIVAL_PARTIES.filter((p) => p !== state.playerPartyId);
  const partyPool =
    candidateParties.length >= 2 ? candidateParties : ALL_RIVAL_PARTIES;

  // Source named figures from the existing world/people pool first, then personnel
  const worldPeople = (state.people ?? []).filter((p) => p.age >= 23 && p.age <= 72);
  const polPool = state.personnel.filter((p) => p.alive && !p.retired);
  const usedNames = new Set<string>([state.playerName]);
  const usedIds = new Set<string>();

  const pickPerson = (preferPol: boolean): { name: string; sourcePersonId?: string } => {
    const firstList = preferPol ? polPool : worldPeople;
    const secondList = preferPol ? worldPeople : polPool;
    for (const p of firstList) {
      if (!usedIds.has(p.id) && !usedNames.has(p.name)) {
        usedIds.add(p.id);
        usedNames.add(p.name);
        return { name: p.name, sourcePersonId: p.id };
      }
    }
    for (const p of secondList) {
      if (!usedIds.has(p.id) && !usedNames.has(p.name)) {
        usedIds.add(p.id);
        usedNames.add(p.name);
        return { name: p.name, sourcePersonId: p.id };
      }
    }
    for (let attempt = 0; attempt < 8; attempt++) {
      const name = `${pick(FIRST_NAMES, rng)} ${pick(LAST_NAMES, rng)}`;
      if (!usedNames.has(name)) {
        usedNames.add(name);
        return { name };
      }
    }
    return { name: `${pick(FIRST_NAMES, rng)} ${pick(LAST_NAMES, rng)}` };
  };

  const areasToSeed: { kind: LocalPartyRival['areaKind']; name: string; baseSupport: number; preferPol: boolean }[] = [
    { kind: 'ward', name: areas.ward, baseSupport: 34, preferPol: false },
    { kind: 'village', name: areas.village, baseSupport: 38, preferPol: true },
    { kind: 'town', name: areas.town, baseSupport: 42, preferPol: true },
  ];

  const rivals: LocalPartyRival[] = [];
  for (const area of areasToSeed) {
    const chosenParties = [...partyPool]
      .sort(() => rng() - 0.5)
      .slice(0, Math.min(3, partyPool.length));
    chosenParties.forEach((pid, idx) => {
      const person = pickPerson(area.preferPol && idx === 0);
      const isRuling = pid === state.stateMetrics.rulingPartyId;
      const support = clamp(
        area.baseSupport + (isRuling ? 10 : -4) + Math.floor(rng() * 18) - idx * 6,
        14,
        62
      );
      rivals.push({
        id: `lr_${area.kind}_${pid}_${idx}`,
        name: person.name,
        partyId: pid,
        areaKind: area.kind,
        areaName: area.name,
        supportPct: support,
        sourcePersonId: person.sourcePersonId,
      });
    });
  }
  return rivals;
}

export function ensureWardCampaignState(
  state: GameState,
  rng: CampaignRng = Math.random
): WardCampaignState {
  const areaLabel = `${state.homeWard}, ${state.homeVillage}`;
  const existing = state.wardCampaign;
  if (
    existing &&
    Array.isArray(existing.localRivals) &&
    existing.localRivals.length >= 3 &&
    existing.lastAreaName === areaLabel
  ) {
    return existing;
  }
  return {
    budgetSpent: existing?.budgetSpent ?? 0,
    carsDeployed: existing?.carsDeployed ?? 0,
    flierTier: existing?.flierTier ?? 'none',
    flierSpend: existing?.flierSpend ?? 0,
    carSpend: existing?.carSpend ?? 0,
    lastAreaName: areaLabel,
    localRivals: generateLocalPartyRivals(state, rng),
  };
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
