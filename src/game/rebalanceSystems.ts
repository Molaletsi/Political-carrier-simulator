import {
  CITIZEN_NEED_TEMPLATES,
  FIRST_NAMES,
  LAST_NAMES,
  OFFICE_DUTIES_CATALOG,
} from './constants';
import type {
  CitizenNeed,
  CitizenNeedCategory,
  ForeignBackerId,
  GameState,
  LifeLogEntry,
  MinistryId,
  OfficeDutySpec,
  OfficeId,
  PartyId,
  PoliticalRival,
  RivalThreatType,
  RumorItem,
} from '../types/game';
import { clamp, formatMoney, makeLog, makeRumor, pickRandom, type Rng } from './engine';
import { isActiveInPolitics } from './realismSystems';

const NATIONAL_NEWS_HEADLINES = [
  'BDP leadership debates infrastructure tenders ahead of Parliament sitting.',
  'BNF and BCP trade barbs in the capital over youth unemployment figures.',
  'Alliance for Progressives (AP) calls for stricter public audit disclosures.',
  'Central bank signals cautious interest rate stance amid food inflation.',
  'Office of the President announces regional trade corridor summit.',
  'Mining ministry reviews diamond export royalties for the upcoming fiscal year.',
];

const NEED_CATEGORIES: CitizenNeedCategory[] = [
  'water',
  'medicine',
  'roads',
  'youth_jobs',
  'corruption',
  'teachers',
  'land',
  'food',
];

const ALL_PARTY_IDS: PartyId[] = ['BDP', 'BNF', 'BCP', 'AP'];

export function getTierEarningCap(office: OfficeId, influence: number): number {
  const inf = clamp(influence, 0, 100);
  switch (office) {
    case 0:
      return Math.min(2500, 900 + Math.round(inf * 16));
    case 1:
      return Math.min(3600, 1400 + Math.round(inf * 22));
    case 2:
      return 4500 + Math.round(inf * 65);
    case 3:
      return 14000 + Math.round(inf * 200);
    case 4:
      return 42000 + Math.round(inf * 750);
    case 5:
      return 90000 + Math.round(inf * 1400);
    case 6:
      return 180000 + Math.round(inf * 2500);
  }
}

export function canUseCorporateLobbying(state: GameState): boolean {
  return state.office >= 3 || state.influence >= 52;
}

export function canUseForeignBacker(
  state: GameState,
  backerId: ForeignBackerId
): boolean {
  if (backerId === 'western_ngo') {
    return state.office >= 2 || state.influence >= 35;
  }
  return state.office >= 4 || state.influence >= 60;
}

export function getAnnualPartyDues(state: GameState): number {
  if (state.playerPartyId === 'IND' || state.inPrisonYears > 0) return 0;
  const duesByOffice = [350, 850, 2200, 5500, 12000, 18000, 25000];
  return duesByOffice[state.office] ?? 350;
}

export function getDutiesForOffice(
  office: OfficeId,
  ministry: MinistryId | null = null
): OfficeDutySpec[] {
  return OFFICE_DUTIES_CATALOG.filter((d) => {
    if (office < d.minOffice || office > d.maxOffice) return false;
    if (d.ministries && d.ministries.length > 0) {
      return ministry !== null && d.ministries.includes(ministry);
    }
    return true;
  });
}

export function getRequiredDutiesTarget(office: OfficeId): number {
  return office === 0 ? 1 : 2;
}

function fillLocation(template: string, location: string): string {
  return template.replace(/\{loc\}/g, location);
}

function buildNeedItem(
  category: CitizenNeedCategory,
  location: string,
  year: number,
  idx: number,
  rng: Rng
): { need: CitizenNeed; rumor: RumorItem } {
  const tpl = CITIZEN_NEED_TEMPLATES[category];
  const rawComplaint = pickRandom(tpl.complaints, rng);
  const complaintText = fillLocation(rawComplaint, location);
  const backlashText = fillLocation(pickRandom(tpl.backlash, rng), location);
  const resolvedHeadline = fillLocation(tpl.resolvedHeadline, location);
  const rumor = makeRumor(year, complaintText, 'snark', rng);
  const need: CitizenNeed = {
    id: `need_${year}_${category}_${idx}_${Math.floor(rng() * 9999)}`,
    category,
    locationLabel: location,
    complaintText,
    backlashText,
    resolvedHeadline,
    urgency: 1,
    yearsIgnored: 0,
    resolved: false,
    spawnedYear: year,
  };
  return { need, rumor };
}

export function seedInitialCitizenNeeds(
  homeVillage: string,
  homeWard: string,
  year: number,
  rng: Rng = Math.random
): { needs: CitizenNeed[]; rumors: RumorItem[] } {
  const pool = [...NEED_CATEGORIES];
  const firstIdx = Math.floor(rng() * pool.length);
  const firstCat = pool.splice(firstIdx, 1)[0];
  const secondIdx = Math.floor(rng() * pool.length);
  const secondCat = pool.splice(secondIdx, 1)[0];

  const a = buildNeedItem(firstCat, homeWard, year, 1, rng);
  const b = buildNeedItem(secondCat, homeVillage, year, 2, rng);

  return {
    needs: [a.need, b.need],
    rumors: [b.rumor, a.rumor],
  };
}

export function replenishAnnualCitizenNeeds(
  state: GameState,
  nextYear: number,
  rng: Rng = Math.random
): {
  citizenNeeds: CitizenNeed[];
  unansweredComplaints: number;
  approvalDelta: number;
  wardTrustDelta: number;
  extraRumors: RumorItem[];
  extraLogs: LifeLogEntry[];
} {
  let approvalDelta = 0;
  let wardTrustDelta = 0;
  let unansweredDelta = 0;
  const extraRumors: RumorItem[] = [];
  const extraLogs: LifeLogEntry[] = [];

  if (!isActiveInPolitics(state)) {
    const headline = pickRandom(NATIONAL_NEWS_HEADLINES, rng);
    extraRumors.push(makeRumor(nextYear, `NATIONAL NEWS: ${headline}`, 'snark', rng));
    extraLogs.push(
      makeLog(
        state.age + 1,
        nextYear,
        'news',
        'National Headline',
        headline
      )
    );
    return {
      citizenNeeds: state.citizenNeeds,
      unansweredComplaints: 0,
      approvalDelta: 0,
      wardTrustDelta: 0,
      extraRumors,
      extraLogs,
    };
  }

  const agedNeeds = state.citizenNeeds
    .filter((n) => !n.resolved)
    .map((n) => ({ ...n, yearsIgnored: n.yearsIgnored + 1 }));

  const stale = agedNeeds.filter((n) => n.yearsIgnored >= 2);
  if (stale.length > 0) {
    unansweredDelta += stale.length;
    approvalDelta -= Math.min(6, stale.length * 3);
    wardTrustDelta -= Math.min(8, stale.length * 4);
    const sample = stale[0];
    const tpl = CITIZEN_NEED_TEMPLATES[sample.category];
    extraRumors.push(
      makeRumor(
        nextYear,
        fillLocation(pickRandom(tpl.backlash, rng), sample.locationLabel),
        'scandal',
        rng
      )
    );
    extraLogs.push(
      makeLog(
        state.age + 1,
        nextYear,
        'news',
        `Ignored citizen complaints in ${sample.locationLabel} boiled over`,
        `Residents grew angry over unresolved local issues (-${Math.min(6, stale.length * 3)}% Approval, -${Math.min(8, stale.length * 4)}% Ward Trust).`
      )
    );
  }

  // Keep up to 3 active needs (drop oldest stale if > 3)
  const kept = agedNeeds.slice(-2);
  const usedCats = new Set(kept.map((n) => n.category));
  const availableCats = NEED_CATEGORIES.filter((c) => !usedCats.has(c));

  const targetActiveCount = 2 + (rng() < 0.45 ? 1 : 0);
  const locOptions = [
    state.homeWard,
    state.homeVillage,
    ...state.settlements.slice(0, 3).map((s) => s.name),
  ];

  let spawnIdx = 0;
  while (kept.length < targetActiveCount && availableCats.length > 0) {
    const pickIdx = Math.floor(rng() * availableCats.length);
    const cat = availableCats.splice(pickIdx, 1)[0];
    const loc =
      state.office >= 3
        ? pickRandom(locOptions, rng)
        : spawnIdx % 2 === 0
        ? state.homeWard
        : state.homeVillage;
    const built = buildNeedItem(cat, loc, nextYear, spawnIdx, rng);
    kept.push(built.need);
    extraRumors.push(built.rumor);
    spawnIdx += 1;
  }

  return {
    citizenNeeds: kept,
    unansweredComplaints: Math.max(0, state.unansweredComplaints + unansweredDelta),
    approvalDelta,
    wardTrustDelta,
    extraRumors,
    extraLogs,
  };
}

export function resolveMatchingCitizenNeeds(
  state: GameState,
  tags: CitizenNeedCategory[],
  locationHint: string,
  baseApprovalGain: number,
  rng: Rng = Math.random
): {
  citizenNeeds: CitizenNeed[];
  matched: CitizenNeed | null;
  approvalDelta: number;
  integrityDelta: number;
  influenceDelta: number;
  followingDelta: number;
  wardTrustDelta: number;
  unansweredDelta: number;
  rumor: RumorItem | null;
  log: LifeLogEntry | null;
} {
  const active = state.citizenNeeds.filter((n) => !n.resolved);
  const match =
    active.find(
      (n) =>
        tags.includes(n.category) &&
        n.locationLabel.toLowerCase().includes(locationHint.toLowerCase())
    ) ?? active.find((n) => tags.includes(n.category)) ?? null;

  if (match) {
    const followingScale = [120, 260, 750, 2200, 5500, 10000, 18000][state.office] ?? 150;
    const approvalBonus = match.yearsIgnored >= 1 ? 11 : 9;
    const tpl = CITIZEN_NEED_TEMPLATES[match.category];
    const rumor = makeRumor(
      state.year,
      fillLocation(tpl.resolvedRumor, match.locationLabel),
      'positive',
      rng
    );
    const log = makeLog(
      state.age,
      state.year,
      'victory',
      fillLocation(tpl.resolvedHeadline, match.locationLabel),
      `You listened to citizen complaints and delivered real relief (+${approvalBonus}% Approval, +5 Influence, +${followingScale.toLocaleString('en-US')} Followers).`
    );

    return {
      citizenNeeds: state.citizenNeeds.map((n) =>
        n.id === match.id ? { ...n, resolved: true } : n
      ),
      matched: match,
      approvalDelta: approvalBonus,
      integrityDelta: 4,
      influenceDelta: 5,
      followingDelta: followingScale,
      wardTrustDelta: 5,
      unansweredDelta: state.unansweredComplaints > 0 ? -1 : 0,
      rumor,
      log,
    };
  }

  // No active complaint matched: no free big approval; possible snark backlash if complaints pile up
  if (active.length > 0 && baseApprovalGain > 0) {
    const triggerBacklash =
      (state.unansweredComplaints >= 2 || active.length >= 2) && rng() < 0.48;
    if (triggerBacklash) {
      const ignored = active[0];
      const tpl = CITIZEN_NEED_TEMPLATES[ignored.category];
      return {
        citizenNeeds: state.citizenNeeds,
        matched: null,
        approvalDelta: -2,
        integrityDelta: 0,
        influenceDelta: 0,
        followingDelta: 0,
        wardTrustDelta: -1,
        unansweredDelta: 0,
        rumor: makeRumor(
          state.year,
          fillLocation(pickRandom(tpl.backlash, rng), ignored.locationLabel),
          'scandal',
          rng
        ),
        log: null,
      };
    }
    return {
      citizenNeeds: state.citizenNeeds,
      matched: null,
      approvalDelta: Math.min(1, baseApprovalGain),
      integrityDelta: 0,
      influenceDelta: 0,
      followingDelta: 0,
      wardTrustDelta: 0,
      unansweredDelta: 0,
      rumor: null,
      log: null,
    };
  }

  return {
    citizenNeeds: state.citizenNeeds,
    matched: null,
    approvalDelta: baseApprovalGain,
    integrityDelta: 0,
    influenceDelta: 0,
    followingDelta: 0,
    wardTrustDelta: 0,
    unansweredDelta: 0,
    rumor: null,
    log: null,
  };
}

export function performOfficeDuty(
  state: GameState,
  dutyId: string,
  rng: Rng = Math.random
): GameState {
  if (state.inPrisonYears > 0 || state.actionPoints <= 0) return state;
  const duty = OFFICE_DUTIES_CATALOG.find((d) => d.id === dutyId);
  if (!duty || state.office < duty.minOffice || state.office > duty.maxOffice) {
    return state;
  }
  if (state.dutiesDoneThisYear.includes(dutyId)) return state;
  if (state.bankBalance < duty.costCash) return state;
  const treasuryCost = duty.costTreasuryM ?? 0;
  if (treasuryCost > 0 && state.stateMetrics.treasury < treasuryCost) return state;

  const needResolution = resolveMatchingCitizenNeeds(
    state,
    duty.needTags,
    state.homeWard,
    duty.approvalGain,
    rng
  );

  const totalApprovalDelta = needResolution.approvalDelta;
  const totalInfluence = clamp(
    state.influence + duty.influenceGain + needResolution.influenceDelta
  );
  const totalFollowing =
    state.following + duty.followingGain + needResolution.followingDelta;
  const totalWardTrust = clamp(
    state.homeWardTrust + duty.wardTrustGain + needResolution.wardTrustDelta
  );

  const extraTreasury =
    duty.id === 'pres_anti_graft' ? 110 : 0;

  const nextRumors = needResolution.rumor
    ? [needResolution.rumor, ...state.rumors].slice(0, 24)
    : state.rumors;

  const baseLog = makeLog(
    state.age,
    state.year,
    'career',
    `Completed Duty: ${duty.title}`,
    `${duty.subtitle}. (+${duty.influenceGain + needResolution.influenceDelta} Influence, +${(duty.followingGain + needResolution.followingDelta).toLocaleString('en-US')} Followers).`
  );

  const nextLogs = needResolution.log
    ? [needResolution.log, baseLog, ...state.logs]
    : [baseLog, ...state.logs];

  return {
    ...state,
    actionPoints: state.actionPoints - 1,
    bankBalance: state.bankBalance - duty.costCash,
    homeWardTrust: totalWardTrust,
    influence: totalInfluence,
    following: totalFollowing,
    deliveriesCompleted: state.deliveriesCompleted + 1,
    dutiesDoneThisYear: [...state.dutiesDoneThisYear, duty.id],
    citizenNeeds: needResolution.citizenNeeds,
    unansweredComplaints: Math.max(
      0,
      state.unansweredComplaints + needResolution.unansweredDelta
    ),
    ministryWorkDoneThisYear:
      state.office === 4 ? true : state.ministryWorkDoneThisYear,
    stateMetrics: {
      ...state.stateMetrics,
      treasury: Math.max(0, state.stateMetrics.treasury - treasuryCost + extraTreasury),
    },
    stats: {
      ...state.stats,
      approval: clamp(state.stats.approval + totalApprovalDelta),
      integrity: clamp(
        state.stats.integrity + duty.integrityGain + needResolution.integrityDelta
      ),
      loyalty: clamp(state.stats.loyalty + duty.loyaltyGain),
      smarts: clamp(state.stats.smarts + duty.smartsGain),
    },
    rumors: nextRumors,
    logs: nextLogs.slice(0, 80),
  };
}

// --- INNER & OUTER PARTY RIVALS (STRICTLY POSITION-BASED) ---
export interface RivalRaceContext {
  homeWard?: string;
  homeVillage?: string;
  ministry?: string | null;
  playerPartyRole?: string | null;
}

const PORTFOLIO_NAMES: Record<string, string> = {
  finance: 'Finance',
  defense: 'Defence',
  education: 'Education',
  mines: 'Mines & Energy',
};

const ROLE_NAMES: Record<string, string> = {
  chairman: 'Chairman',
  secretary_general: 'Secretary General',
  treasurer: 'Treasurer',
  deputy_leader: 'Deputy Leader',
  youth_president: 'Youth Wing President',
  womens_president: "Women's Wing President",
  elders_chair: 'Elders Council Chair',
  elections_director: 'Director of Elections',
};

function roleForTier(
  alignment: 'inner' | 'outer',
  office: OfficeId,
  variant = 0,
  partyId: PartyId = 'BDP',
  ctx?: RivalRaceContext
): string {
  const ward = ctx?.homeWard || 'Home Ward';
  const village = ctx?.homeVillage || 'Constituency';
  const minLabel = ctx?.ministry ? PORTFOLIO_NAMES[ctx.ministry] ?? ctx.ministry : 'Cabinet';
  const partyRoleLabel = ctx?.playerPartyRole
    ? ROLE_NAMES[ctx.playerPartyRole] ?? ctx.playerPartyRole
    : 'Executive';

  if (alignment === 'inner') {
    if (office <= 1) {
      return variant === 0
        ? `VDC Contender · ${ward}`
        : `Village Committee Rival · ${ward}`;
    }
    if (office === 2) {
      return variant === 0
        ? `${partyId} Ward Primary Rival · ${ward}`
        : `Ward Factional Boss · ${ward}`;
    }
    if (office === 3) {
      return variant === 0
        ? `${partyId} Constituency Contender · ${village}`
        : `Senior MP Primary Rival · ${village}`;
    }
    if (office === 4) {
      return variant === 0
        ? `Cabinet Insider Rival (${minLabel})`
        : `${partyId} Structure Rival (${partyRoleLabel})`;
    }
    if (office === 5) {
      return variant === 0
        ? `${partyId} Succession Contender`
        : `Breakaway Faction Leader`;
    }
    return variant === 0
      ? `National Heavyweight & Baron`
      : `Former Leader / Power Broker`;
  }

  // Outer party rivals
  if (office <= 1) {
    return variant === 0
      ? `${partyId} VDC Mobilizer · ${ward}`
      : `Independent Committee Rival · ${ward}`;
  }
  if (office === 2) {
    return variant === 0
      ? `${partyId} Ward Candidate · ${ward}`
      : `Independent Ward Contender · ${ward}`;
  }
  if (office === 3) {
    return variant === 0
      ? `${partyId} MP Candidate · ${village}`
      : `Rival Frontbench MP · ${village}`;
  }
  if (office === 4) {
    return variant === 0
      ? `Shadow ${minLabel} Minister (${partyId})`
      : `Opposition Portfolio Critic (${partyId})`;
  }
  return variant === 0
    ? `Opposition Leader (${partyId})`
    : `National Presidential Challenger (${partyId})`;
}

function attackSummaryForTier(
  alignment: 'inner' | 'outer',
  office: OfficeId,
  partyId: PartyId,
  ctx?: RivalRaceContext
): string {
  const ward = ctx?.homeWard || 'your ward';
  const village = ctx?.homeVillage || 'your constituency';
  const minLabel = ctx?.ministry ? PORTFOLIO_NAMES[ctx.ministry] ?? ctx.ministry : 'portfolio';
  const partyRoleLabel = ctx?.playerPartyRole
    ? ROLE_NAMES[ctx.playerPartyRole] ?? ctx.playerPartyRole
    : 'executive role';

  if (alignment === 'inner') {
    if (office <= 1) return `Lobbying ${ward} elders for the Village Development Committee seat.`;
    if (office === 2) return `Fighting you for the ${partyId} nomination in ${ward}.`;
    if (office === 3) return `Courtship of delegates to take your ${village} constituency MP ticket.`;
    if (office === 4) return `Undercutting your record to seize the ${minLabel} / ${partyRoleLabel} post.`;
    return `Mobilizing national party barons to challenge your top leadership grip.`;
  }

  if (office <= 1) return `Running rival ${partyId} grassroots mobilization across ${ward}.`;
  if (office === 2) return `Door-to-door campaigning for the ${ward} councillor seat on the ${partyId} ticket.`;
  if (office === 3) return `Targeting swing villages in ${village} to flip your Parliament seat to ${partyId}.`;
  if (office === 4) return `Attacking your ${minLabel} decisions daily in Parliament for ${partyId}.`;
  return `Staging nationwide ${partyId} rallies to unseat you as head of state.`;
}

export function seedInitialRivals(
  playerPartyId: PartyId,
  year: number,
  rng: Rng = Math.random,
  ctx?: RivalRaceContext
): PoliticalRival[] {
  const outerParties = ALL_PARTY_IDS.filter((p) => p !== playerPartyId);
  const outerA = outerParties[0] ?? 'BNF';
  const outerB = outerParties[1] ?? 'BCP';

  const makeName = () => `${pickRandom(FIRST_NAMES, rng)} ${pickRandom(LAST_NAMES, rng)}`;

  return [
    {
      id: 'rival_in_1',
      name: makeName(),
      partyId: playerPartyId,
      alignment: 'inner',
      roleTitle: roleForTier('inner', 1, 0, playerPartyId, ctx),
      power: 34 + Math.floor(rng() * 10),
      hostility: 44 + Math.floor(rng() * 12),
      activeThreat: 'smear',
      lastAttackYear: year,
      lastAttackSummary: attackSummaryForTier('inner', 1, playerPartyId, ctx),
    },
    {
      id: 'rival_in_2',
      name: makeName(),
      partyId: playerPartyId,
      alignment: 'inner',
      roleTitle: roleForTier('inner', 1, 1, playerPartyId, ctx),
      power: 30 + Math.floor(rng() * 10),
      hostility: 38 + Math.floor(rng() * 12),
      activeThreat: 'poaching',
      lastAttackYear: year,
      lastAttackSummary: attackSummaryForTier('inner', 1, playerPartyId, ctx),
    },
    {
      id: 'rival_out_1',
      name: makeName(),
      partyId: outerA,
      alignment: 'outer',
      roleTitle: roleForTier('outer', 1, 0, outerA, ctx),
      power: 38 + Math.floor(rng() * 10),
      hostility: 50 + Math.floor(rng() * 14),
      activeThreat: 'smear',
      lastAttackYear: year,
      lastAttackSummary: attackSummaryForTier('outer', 1, outerA, ctx),
    },
    {
      id: 'rival_out_2',
      name: makeName(),
      partyId: outerB,
      alignment: 'outer',
      roleTitle: roleForTier('outer', 1, 1, outerB, ctx),
      power: 35 + Math.floor(rng() * 10),
      hostility: 46 + Math.floor(rng() * 14),
      activeThreat: 'sabotage',
      lastAttackYear: year,
      lastAttackSummary: attackSummaryForTier('outer', 1, outerB, ctx),
    },
  ];
}

export function syncRivalsForTier(
  rivals: PoliticalRival[],
  playerPartyId: PartyId,
  office: OfficeId,
  rng: Rng = Math.random,
  ctx?: RivalRaceContext
): PoliticalRival[] {
  const outerParties = ALL_PARTY_IDS.filter((p) => p !== playerPartyId);
  let outerIdx = 0;
  let innerIdx = 0;

  return rivals.map((r) => {
    const isInner = r.alignment === 'inner';
    const nextParty = isInner
      ? playerPartyId
      : r.partyId === playerPartyId
      ? outerParties[outerIdx++ % outerParties.length] ?? 'BNF'
      : r.partyId;
    const variant = isInner ? innerIdx++ % 2 : outerIdx++ % 2;

    const minFloor = 26 + office * 7;
    return {
      ...r,
      partyId: nextParty,
      roleTitle: roleForTier(r.alignment, office, variant, nextParty, ctx),
      lastAttackSummary: attackSummaryForTier(r.alignment, office, nextParty, ctx),
      power: clamp(Math.max(r.power, minFloor + Math.floor(rng() * 8)), 15, 95),
    };
  });
}

export function runAnnualRivalTurns(
  state: GameState,
  nextAge: number,
  nextYear: number,
  rng: Rng = Math.random
): {
  rivals: PoliticalRival[];
  approvalDelta: number;
  loyaltyDelta: number;
  wardTrustDelta: number;
  influenceDelta: number;
  extraLogs: LifeLogEntry[];
  extraRumors: RumorItem[];
} {
  let approvalDelta = 0;
  let loyaltyDelta = 0;
  let wardTrustDelta = 0;
  let influenceDelta = 0;
  const extraLogs: LifeLogEntry[] = [];
  const extraRumors: RumorItem[] = [];

  if (!isActiveInPolitics(state)) {
    return {
      rivals: state.rivals,
      approvalDelta: 0,
      loyaltyDelta: 0,
      wardTrustDelta: 0,
      influenceDelta: 0,
      extraLogs: [],
      extraRumors: [],
    };
  }

  const unresolved = state.citizenNeeds.filter((n) => !n.resolved);
  let attacksLeft = state.office >= 3 ? 2 : 1;

  const updatedRivals = state.rivals.map((rival) => {
    const nextPower = clamp(rival.power + 2 + Math.floor(rng() * 3), 15, 95);
    const nextHostility = clamp(rival.hostility + 1 + Math.floor(rng() * 3), 10, 98);
    let nextThreat: RivalThreatType = rival.activeThreat;
    let nextSummary = rival.lastAttackSummary;

    const shouldStrike =
      attacksLeft > 0 && (nextHostility >= 42 || rng() < 0.65);

    if (shouldStrike) {
      attacksLeft -= 1;
      if (state.criminalRecord && state.criminalRecord.length > 0 && rng() < 0.35) {
        const record = state.criminalRecord[0];
        nextThreat = 'smear';
        approvalDelta -= 6;
        wardTrustDelta -= 4;
        nextSummary = `Exposed your permanent criminal record: "${record}".`;
        extraLogs.push(
          makeLog(
            nextAge,
            nextYear,
            'scandal',
            `${rival.name} (${rival.partyId}) Exposed Your Criminal Record!`,
            `Leaked court docket showing "${record}" (-6% Approval, -4% Ward Trust).`
          )
        );
        extraRumors.push(
          makeRumor(
            nextYear,
            `SHOCK LEAK: ${rival.name} posted court documents of ${state.playerName}'s past conviction (${record})!`,
            'scandal',
            rng
          )
        );
      } else if (unresolved.length > 0 && (rng() < 0.55 || rival.alignment === 'outer')) {
        const targetNeed = unresolved[0];
        nextThreat = 'smear';
        approvalDelta -= 4;
        wardTrustDelta -= 3;
        nextSummary = `Weaponized unresolved ${targetNeed.locationLabel} ${targetNeed.category.replace('_', ' ')} crisis against you.`;
        extraLogs.push(
          makeLog(
            nextAge,
            nextYear,
            'news',
            `${rival.name} (${rival.partyId}) hammered you over ${targetNeed.locationLabel}`,
            `Rival amplified local citizen anger (-4% Approval, -3% Ward Trust). Counter them in Politics > Rivals!`
          )
        );
        extraRumors.push(
          makeRumor(
            nextYear,
            `${rival.name} (${rival.partyId}) filmed outside ${targetNeed.locationLabel}: "Where is ${state.playerName}'s promised help?!"`,
            'scandal',
            rng
          )
        );
      } else if (rival.alignment === 'inner' && nextPower >= 60 && state.office >= 1) {
        nextThreat = state.office >= 2 ? 'recall_drive' : 'primary_challenge';
        approvalDelta -= 4;
        loyaltyDelta -= 4;
        nextSummary =
          nextThreat === 'recall_drive'
            ? 'Circulating a branch recall & no-confidence petition inside your own party.'
            : 'Organizing an internal primary challenge for your nomination.';
        extraLogs.push(
          makeLog(
            nextAge,
            nextYear,
            'scandal',
            `Inner Rival ${rival.name} launched a ${nextThreat === 'recall_drive' ? 'Recall Drive' : 'Primary Challenge'}!`,
            `Internal party friction cut Approval -4% and Backing -4%.`
          )
        );
      } else if (rival.alignment === 'inner') {
        nextThreat = 'poaching';
        loyaltyDelta -= 4;
        influenceDelta -= 2;
        nextSummary = 'Poached branch organizers and ward coordinators behind your back.';
        extraLogs.push(
          makeLog(
            nextAge,
            nextYear,
            'news',
            `${rival.name} poached ${state.playerPartyId} ward organizers`,
            'Your internal party standing dipped (-4% Backing, -2 Influence).'
          )
        );
      } else {
        nextThreat = 'sabotage';
        wardTrustDelta -= 3;
        influenceDelta -= 2;
        nextSummary = `Disrupted outreach rallies in ${state.homeWard} and undercut your support.`;
        extraLogs.push(
          makeLog(
            nextAge,
            nextYear,
            'news',
            `Outer Rival ${rival.name} (${rival.partyId}) out-organized you in ${state.homeWard}`,
            'Lost ground momentum (-3% Ward Trust, -2 Influence).'
          )
        );
      }
    }

    return {
      ...rival,
      power: nextPower,
      hostility: nextHostility,
      activeThreat: nextThreat,
      lastAttackYear: shouldStrike ? nextYear : rival.lastAttackYear,
      lastAttackSummary: nextSummary,
    };
  });

  return {
    rivals: updatedRivals,
    approvalDelta,
    loyaltyDelta,
    wardTrustDelta,
    influenceDelta,
    extraLogs,
    extraRumors,
  };
}

export function counterRival(
  state: GameState,
  rivalId: string,
  mode: 'debate' | 'dig_dirt' | 'truce',
  rng: Rng = Math.random
): GameState {
  if (state.inPrisonYears > 0 || state.actionPoints <= 0) return state;
  const rival = state.rivals.find((r) => r.id === rivalId);
  if (!rival) return state;

  const digCost = 900 + state.office * 2800;
  const truceCost = 1200 + state.office * 3600;

  if (mode === 'dig_dirt' && state.bankBalance < digCost) return state;
  if (mode === 'truce' && state.bankBalance < truceCost) return state;

  if (mode === 'debate') {
    const won = state.stats.smarts + state.influence * 0.35 + rng() * 25 >= rival.power + 22;
    const followGain = (won ? 180 : 40) * Math.max(1, state.office);
    return {
      ...state,
      actionPoints: state.actionPoints - 1,
      influence: clamp(state.influence + (won ? 4 : 1)),
      following: state.following + followGain,
      rivals: state.rivals.map((r) =>
        r.id === rivalId
          ? {
              ...r,
              power: clamp(r.power - (won ? 14 : 4), 10, 95),
              hostility: clamp(r.hostility + (won ? -6 : 4), 10, 98),
              lastAttackSummary: won
                ? `Out-debated on public stage by ${state.playerName}.`
                : `Survived debate clash with ${state.playerName}.`,
            }
          : r
      ),
      stats: {
        ...state.stats,
        approval: clamp(state.stats.approval + (won ? 4 : -2)),
        smarts: clamp(state.stats.smarts + 1),
      },
      rumors: [
        makeRumor(
          state.year,
          won
            ? `${state.playerName} dismantled ${rival.name} (${rival.partyId}) in front of local voters!`
            : `${rival.name} traded sharp blows with ${state.playerName} in heated town clash.`,
          won ? 'positive' : 'snark',
          rng
        ),
        ...state.rumors,
      ].slice(0, 24),
      logs: [
        makeLog(
          state.age,
          state.year,
          won ? 'victory' : 'news',
          won
            ? `Outmaneuvered ${rival.name} (${rival.partyId}) in Open Debate`
            : `Tough clash with ${rival.name} (${rival.partyId})`,
          won
            ? `Cut rival clout (-14 Power), +4% Approval, +4 Influence.`
            : `Rival held firm (-2% Approval), though you gained +1 Smarts.`
        ),
        ...state.logs,
      ],
    };
  }

  if (mode === 'dig_dirt') {
    return {
      ...state,
      actionPoints: state.actionPoints - 1,
      bankBalance: state.bankBalance - digCost,
      crimeHeat: clamp(state.crimeHeat + 6),
      influence: clamp(state.influence + 4),
      rivals: state.rivals.map((r) =>
        r.id === rivalId
          ? {
              ...r,
              power: clamp(r.power - 22, 10, 95),
              hostility: clamp(r.hostility + 12, 10, 98),
              lastAttackSummary: 'Reeling from leaked tender & personal expense receipts.',
            }
          : r
      ),
      stats: {
        ...state.stats,
        integrity: clamp(state.stats.integrity - 4),
        approval: clamp(state.stats.approval + 2),
      },
      rumors: [
        makeRumor(
          state.year,
          `Leaked receipts link ${rival.name} (${rival.partyId}) to inflated travel vouchers!`,
          'scandal',
          rng
        ),
        ...state.rumors,
      ].slice(0, 24),
      logs: [
        makeLog(
          state.age,
          state.year,
          'scandal',
          `Released Oppo Dossier on ${rival.name} (-${formatMoney(digCost)})`,
          `Slashed rival power (-22 Power), +4 Influence, +6 Crime Heat.`
        ),
        ...state.logs,
      ],
    };
  }

  // Truce / Backroom Peace Deal
  return {
    ...state,
    actionPoints: state.actionPoints - 1,
    bankBalance: state.bankBalance - truceCost,
    rivals: state.rivals.map((r) =>
      r.id === rivalId
        ? {
            ...r,
            power: clamp(r.power - 6, 10, 95),
            hostility: clamp(r.hostility - 26, 10, 98),
            lastAttackSummary: 'Agreed to a temporary backroom ceasefire.',
          }
        : r
    ),
    stats: {
      ...state.stats,
      loyalty: clamp(state.stats.loyalty + 5),
    },
    logs: [
      makeLog(
        state.age,
        state.year,
        'career',
        `Brokered Political Truce With ${rival.name} (-${formatMoney(truceCost)})`,
        `Lowered rival hostility (-26) and stabilized party backing (+5% Backing).`
      ),
      ...state.logs,
    ],
  };
}
