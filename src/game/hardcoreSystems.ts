import {
  CUSTOM_PARTY_COLORS,
  DEFAULT_BUDGET_ALLOCATIONS,
  FIRST_NAMES,
  FOREIGN_BACKERS,
  INITIAL_PARTY_SEATS,
  LAST_NAMES,
  OFFICES,
  PARLIAMENT_ELECTED_SEATS,
  PARLIAMENT_MAJORITY_SEATS,
  PARTIES,
  SPECIALLY_ELECTED_SEATS,
  TOTAL_PARLIAMENT_SEATS,
} from './constants';
import type {
  BudgetAllocations,
  BudgetPartyBreakdown,
  BudgetVoteState,
  CoalitionDealOption,
  CoalitionDealState,
  CustomPartyColor,
  CustomPartyConfig,
  ForeignBackerId,
  ForeignLeakState,
  GameState,
  NpcIdeology,
  OfficeId,
  PartyId,
  RouteType,
} from '../types/game';
import { clamp, formatMoney, makeLog, makeRumor, type Rng } from './engine';
import {
  isPlaceholderVpName,
  isPlayerLeaderOfOpposition,
  isPlayerLeaderOfParty,
  isPlayerVicePresident,
  syncPoliticalRolesAndTitles,
} from './partyStructures';
import { syncOfficialResidence } from './housingSystems';
import {
  canUseForeignBacker,
  getTierEarningCap,
  syncRivalsForTier,
} from './rebalanceSystems';

export function deriveRoute(playerPartyId: PartyId, rulingPartyId: PartyId): RouteType {
  if (playerPartyId === 'IND') return 'independent';
  if (playerPartyId === rulingPartyId) return 'ruling';
  return 'opposition';
}

export function getPartyName(
  partyId: PartyId,
  customParty: CustomPartyConfig | null
): string {
  if (partyId === 'CUSTOM') return customParty?.name ?? 'Breakaway Party';
  return PARTIES[partyId].fullName;
}

export function getPartyShort(
  partyId: PartyId,
  customParty: CustomPartyConfig | null
): string {
  if (partyId === 'CUSTOM') return customParty?.shortCode ?? 'NEW';
  return PARTIES[partyId].shortName;
}

export function getPartyColorHex(
  partyId: PartyId,
  customParty: CustomPartyConfig | null
): string {
  if (partyId === 'CUSTOM') {
    return customParty ? CUSTOM_PARTY_COLORS[customParty.color].hex : '#0D9488';
  }
  return PARTIES[partyId].colorHex;
}

export function normalizePartySeats(
  raw: Record<PartyId, number>
): Record<PartyId, number> {
  const keys: PartyId[] = ['BDP', 'BNF', 'BCP', 'AP', 'IND', 'CUSTOM'];
  const copy: Record<PartyId, number> = {
    BDP: Math.max(0, Math.round(raw.BDP ?? 0)),
    BNF: Math.max(0, Math.round(raw.BNF ?? 0)),
    BCP: Math.max(0, Math.round(raw.BCP ?? 0)),
    AP: Math.max(0, Math.round(raw.AP ?? 0)),
    IND: Math.max(0, Math.round(raw.IND ?? 0)),
    CUSTOM: Math.max(0, Math.round(raw.CUSTOM ?? 0)),
  };
  let sum = keys.reduce((acc, k) => acc + copy[k], 0);
  if (sum === TOTAL_PARLIAMENT_SEATS) return copy;
  if (sum <= 0) {
    return { ...INITIAL_PARTY_SEATS };
  }
  // Scale proportionally if coming from legacy 100-seat saves or larger totals
  if (sum >= 90) {
    const scaled: Record<PartyId, number> = {
      BDP: Math.round((copy.BDP / sum) * TOTAL_PARLIAMENT_SEATS),
      BNF: Math.round((copy.BNF / sum) * TOTAL_PARLIAMENT_SEATS),
      BCP: Math.round((copy.BCP / sum) * TOTAL_PARLIAMENT_SEATS),
      AP: Math.round((copy.AP / sum) * TOTAL_PARLIAMENT_SEATS),
      IND: Math.round((copy.IND / sum) * TOTAL_PARLIAMENT_SEATS),
      CUSTOM: Math.round((copy.CUSTOM / sum) * TOTAL_PARLIAMENT_SEATS),
    };
    for (const k of keys) copy[k] = scaled[k];
    sum = keys.reduce((acc, k) => acc + copy[k], 0);
  }
  const diff = TOTAL_PARLIAMENT_SEATS - sum;
  let largest: PartyId = 'BDP';
  for (const k of keys) {
    if (copy[k] > copy[largest]) largest = k;
  }
  copy[largest] = Math.max(0, copy[largest] + diff);
  sum = keys.reduce((acc, k) => acc + copy[k], 0);
  if (sum !== TOTAL_PARLIAMENT_SEATS) {
    copy.IND = Math.max(0, copy.IND + (TOTAL_PARLIAMENT_SEATS - sum));
  }
  return copy;
}

export function syncSeatTotals(
  partySeats: Record<PartyId, number>,
  rulingPartyId: PartyId
): {
  partySeats: Record<PartyId, number>;
  rulingSeats: number;
  oppositionSeats: number;
  independentSeats: number;
} {
  const norm = normalizePartySeats(partySeats);
  const rulingSeats = norm[rulingPartyId];
  const independentSeats = norm.IND;
  const oppositionSeats = Math.max(
    0,
    TOTAL_PARLIAMENT_SEATS - rulingSeats - independentSeats
  );
  return {
    partySeats: norm,
    rulingSeats,
    oppositionSeats,
    independentSeats,
  };
}

export function getParliamentLeadershipInfo(state: GameState): {
  totalSeats: number;
  electedSeats: number;
  speciallyElectedSeats: number;
  majorityThreshold: number;
  rulingPartyId: PartyId;
  rulingSeats: number;
  hasMajority: boolean;
  presidentName: string;
  vicePresidentName: string | null;
  vicePresidentNpcId: string | null;
  hasNamedVicePresident: boolean;
  officialOppositionPartyId: PartyId;
  officialOppositionSeats: number;
  leaderOfOppositionName: string;
} {
  const m = state.stateMetrics;
  const seats = normalizePartySeats(m.partySeats);
  const rulingPartyId = m.rulingPartyId;
  const rulingSeats = seats[rulingPartyId] ?? 0;

  const oppRanked = (['BDP', 'BNF', 'BCP', 'AP', 'CUSTOM'] as PartyId[])
    .filter((pid) => pid !== rulingPartyId && (seats[pid] ?? 0) > 0)
    .sort((a, b) => (seats[b] ?? 0) - (seats[a] ?? 0));

  const officialOppositionPartyId: PartyId = oppRanked[0] ?? 'IND';
  const officialOppositionSeats = seats[officialOppositionPartyId] ?? 0;

  const rulingLeaderSlot = state.partyStructures?.[rulingPartyId]?.find(
    (s) => s.role === 'leader'
  );
  const rulingVpSlot = state.partyStructures?.[rulingPartyId]?.find(
    (s) => s.role === 'vice_president'
  );
  const oppLeaderSlot = state.partyStructures?.[officialOppositionPartyId]?.find(
    (s) => s.role === 'leader'
  );

  const playerIsRulingLeader =
    state.office === 6 || isPlayerLeaderOfParty(state, rulingPartyId);
  const playerIsRulingVp =
    !playerIsRulingLeader && isPlayerVicePresident(state);
  const playerIsOppLeader =
    state.office >= 3 && isPlayerLeaderOfOpposition(state);
  const resolvedPresidentName = playerIsRulingLeader
    ? state.playerName
    : rulingLeaderSlot?.holderName && rulingLeaderSlot.holderName.trim().length > 0
    ? rulingLeaderSlot.holderName
    : rulingPartyId === 'CUSTOM' && state.customParty?.founderName
    ? state.customParty.founderName
    : 'Unknown Leader';

  // Strict Rule: Vice President MUST come strictly from the Ruling Party's Vice President.
  // Never fall back to a random MP, opposition politician, or generic placeholder text.
  const rawVpName = playerIsRulingVp
    ? state.playerName
    : rulingVpSlot && !rulingVpSlot.isPlayer
    ? rulingVpSlot.holderName
    : null;
  const hasNamedVicePresident = !isPlaceholderVpName(rawVpName);
  const resolvedVpName = hasNamedVicePresident ? rawVpName!.trim() : null;

  return {
    totalSeats: TOTAL_PARLIAMENT_SEATS,
    electedSeats: PARLIAMENT_ELECTED_SEATS,
    speciallyElectedSeats: SPECIALLY_ELECTED_SEATS,
    majorityThreshold: PARLIAMENT_MAJORITY_SEATS,
    rulingPartyId,
    rulingSeats,
    hasMajority: rulingSeats >= PARLIAMENT_MAJORITY_SEATS,
    presidentName: resolvedPresidentName,
    vicePresidentName: resolvedVpName,
    vicePresidentNpcId: playerIsRulingVp ? null : hasNamedVicePresident ? (rulingVpSlot?.npcId ?? null) : null,
    hasNamedVicePresident,
    officialOppositionPartyId,
    officialOppositionSeats,
    leaderOfOppositionName: playerIsOppLeader
      ? state.playerName
      : oppLeaderSlot && !oppLeaderSlot.isPlayer
      ? oppLeaderSlot.holderName
      : 'Leader of the Opposition',
  };
}

export function switchParty(
  state: GameState,
  targetPartyId: PartyId,
  rng: Rng = Math.random
): GameState {
  if (state.office === 6 || state.playerPartyId === targetPartyId) return state;
  if (targetPartyId === 'CUSTOM' && !state.customParty) return state;

  const oldParty = state.playerPartyId;
  const oldPartyShort = getPartyShort(oldParty, state.customParty);
  const targetShort = getPartyShort(targetPartyId, state.customParty);
  const nextRoute = deriveRoute(targetPartyId, state.stateMetrics.rulingPartyId);
  const isJoiningRuling =
    state.route !== 'ruling' && nextRoute === 'ruling';

  const patronageCash = isJoiningRuling && state.office >= 2 ? 12000 : 0;
  const approvalDelta = isJoiningRuling ? -12 : -5;
  const integrityDelta = isJoiningRuling ? -14 : 3;

  // Shift 1 seat if MP+
  const seatCopy = { ...state.stateMetrics.partySeats };
  if (state.office >= 3 && seatCopy[oldParty] > 1) {
    seatCopy[oldParty] -= 1;
    seatCopy[targetPartyId] += 1;
  }
  const seatSummary = syncSeatTotals(seatCopy, state.stateMetrics.rulingPartyId);

  // Immediately strip player from any position held in the old party's structure & reset to an NPC
  const oldSlots = state.partyStructures?.[oldParty] ?? [];
  const heldSlot = oldSlots.find(
    (slot) => slot.isPlayer || (state.playerPartyRole && slot.role === state.playerPartyRole)
  );
  const strippedRoleTitle = heldSlot?.title ?? null;
  const nextPartyStructures = { ...state.partyStructures };
  if (heldSlot && oldSlots.length > 0) {
    const usedIds = new Set(oldSlots.map((s) => s.npcId).filter(Boolean) as string[]);
    const replacementNpc = state.personnel.find(
      (p) => p.alive && !p.retired && p.partyId === oldParty && !usedIds.has(p.id)
    );
    const fallbackName = `${FIRST_NAMES[Math.floor(rng() * FIRST_NAMES.length)] ?? 'Kabo'} ${LAST_NAMES[Math.floor(rng() * LAST_NAMES.length)] ?? 'Modise'}`;
    nextPartyStructures[oldParty] = oldSlots.map((slot) =>
      slot.role === heldSlot.role
        ? {
            ...slot,
            npcId: replacementNpc?.id ?? null,
            holderName: replacementNpc?.name ?? fallbackName,
            isPlayer: false,
            loyalty: replacementNpc?.loyalty ?? 62,
            smarts: replacementNpc?.competence ?? 58,
            integrity: replacementNpc?.integrity ?? 55,
            popularity: replacementNpc?.popularity ?? 52,
          }
        : slot
    );
  }

  const nextPersonnel = state.personnel.map((npc) => {
    if (!npc.alive || npc.retired) return npc;
    if (npc.partyId === oldParty) {
      const nextLoy = clamp(npc.loyalty - (state.office >= 2 || strippedRoleTitle ? 14 : 6));
      return {
        ...npc,
        loyalty: nextLoy,
        bitter: (state.office >= 3 || Boolean(strippedRoleTitle)) && nextLoy < 48 ? true : npc.bitter,
      };
    }
    if (npc.partyId === targetPartyId) {
      return { ...npc, loyalty: clamp(npc.loyalty + 6) };
    }
    return npc;
  });

  const nextMemberships = {
    ...(state.partyMemberships ?? {
      BDP: 'none' as const,
      BNF: 'none' as const,
      BCP: 'none' as const,
      AP: 'none' as const,
      IND: 'member' as const,
      CUSTOM: 'member' as const,
    }),
    ...(targetPartyId !== 'IND' && targetPartyId !== 'CUSTOM'
      ? { [targetPartyId]: 'member' as const }
      : {}),
  };

  const headline = strippedRoleTitle
    ? `DEFECATION SHOCK: ${state.playerName} Stripped as ${oldPartyShort} ${strippedRoleTitle} After Crossing to ${targetShort}!`
    : `Crossed the Floor From ${oldPartyShort} to ${targetShort} (${getPartyName(targetPartyId, state.customParty)})`;
  const detail = strippedRoleTitle
    ? `Left ${oldPartyShort} for ${targetShort}. ${oldPartyShort} immediately removed you as ${strippedRoleTitle} and appointed a loyalist replacement.${patronageCash > 0 ? ` Received ${formatMoney(patronageCash)} patronage.` : ''} (${approvalDelta}% Approval)`
    : isJoiningRuling
    ? `Joined the ruling bench.${patronageCash > 0 ? ` Received ${formatMoney(patronageCash)} patronage.` : ''} Voters penalized flip-flopping (${approvalDelta}% Approval).`
    : `Left ${oldPartyShort} to join ${targetShort} as an ordinary member. Former allies are bitter.`;

  const exColleagueRumor = strippedRoleTitle
    ? `${oldPartyShort} WhatsApp exploding: "${state.playerName} betrayed us! Glad we stripped their ${strippedRoleTitle} seat immediately after jumping to ${targetShort}!"`
    : `Bitter ${oldPartyShort} insiders fuming after ${state.playerName} crossed the floor to ${targetShort}: "Pure opportunism — never trust a defector!"`;

  const lostLeadership =
    targetPartyId === 'CUSTOM' ? true : oldParty === targetPartyId ? state.isPartyLeader : false;

  return syncOfficialResidence(
    state,
    syncPoliticalRolesAndTitles(
      {
        ...state,
        playerPartyId: targetPartyId,
        route: nextRoute,
        bankBalance: state.bankBalance + patronageCash,
        personnel: nextPersonnel,
        partyStructures: nextPartyStructures,
        playerPartyRole: null,
        isPartyLeader: lostLeadership,
        primaryWonForOffice: null,
        primaryNominationSeat: null,
        primaryBlockedOffice: null,
        activeContestedOffice: null,
        partyMemberships: nextMemberships,
        rivals: syncRivalsForTier(
          state.rivals,
          targetPartyId,
          state.office,
          rng,
          {
            homeWard: state.homeWard,
            homeVillage: state.homeVillage,
            ministry: state.ministry,
            playerPartyRole: null,
          }
        ),
        stateMetrics: {
          ...state.stateMetrics,
          ...seatSummary,
          coalitionFormed: false,
        },
        stats: {
          ...state.stats,
          approval: clamp(state.stats.approval + approvalDelta),
          integrity: clamp(state.stats.integrity + integrityDelta),
          loyalty: clamp(isJoiningRuling ? 44 : 52),
        },
        unreadChronicle: (state.unreadChronicle ?? 0) + 1,
        unreadWhatsApp: (state.unreadWhatsApp ?? 0) + 1,
        rumors: [
          makeRumor(state.year, exColleagueRumor, 'scandal', rng),
          ...state.rumors,
        ].slice(0, 24),
        logs: [
          makeLog(
            state.age,
            state.year,
            strippedRoleTitle ? 'scandal' : 'career',
            headline,
            detail
          ),
          ...state.logs,
        ].slice(0, 80),
      },
      rng
    )
  );
}

export function openCoalitionModal(state: GameState): GameState {
  if (state.inPrisonYears > 0 || state.office < 2) return state;
  const m = state.stateMetrics;
  const seats = m.partySeats;
  const playerSeats = seats[state.playerPartyId];

  const options: CoalitionDealOption[] = [];
  const otherParties: PartyId[] = (['BDP', 'BNF', 'BCP', 'AP', 'IND', 'CUSTOM'] as PartyId[]).filter(
    (p) => p !== state.playerPartyId && (p !== 'CUSTOM' || !!state.customParty)
  );

  for (const p of otherParties) {
    const pSeats = seats[p];
    if (pSeats <= 0) continue;
    const pName = getPartyShort(p, state.customParty);
    if (p === 'BDP') {
      options.push({
        id: `deal_${p}`,
        partnerParty: p,
        partnerName: `${pName} Moderate Faction`,
        seatsAdded: Math.max(8, Math.round(pSeats * 0.45)),
        conditionText: 'Protects civil service pensions & traditional chiefs',
        cabinetCost: '2 Senior Ministries + -$18,000 lobbying',
      });
    } else if (p === 'BNF') {
      options.push({
        id: `deal_${p}`,
        partnerParty: p,
        partnerName: `${pName} Grassroots Bloc`,
        seatsAdded: pSeats,
        conditionText: 'Demands generous welfare & $550+ wage floor',
        cabinetCost: 'Labour & Health Ministries + -$15,000 pact',
      });
    } else if (p === 'BCP') {
      options.push({
        id: `deal_${p}`,
        partnerParty: p,
        partnerName: `${pName} Reformists`,
        seatsAdded: pSeats,
        conditionText: 'Demands clean procurement & anti-graft rules',
        cabinetCost: 'Finance / Justice Ministry + Integrity vow',
      });
    } else if (p === 'AP') {
      options.push({
        id: `deal_${p}`,
        partnerParty: p,
        partnerName: `${pName} Pro-Business Wing`,
        seatsAdded: pSeats,
        conditionText: 'Demands pro-market taxes & debt ceiling',
        cabinetCost: 'Trade Ministry + -$20,000 donor dinner',
      });
    } else if (p === 'IND') {
      options.push({
        id: `deal_${p}`,
        partnerParty: p,
        partnerName: 'Independent Kingmakers',
        seatsAdded: pSeats,
        conditionText: 'District borehole & road grants for swing MPs',
        cabinetCost: '1 Committee Chair + -$12,000 grants',
      });
    } else {
      options.push({
        id: `deal_${p}`,
        partnerParty: p,
        partnerName: `${pName} Bloc`,
        seatsAdded: pSeats,
        conditionText: 'Power-sharing coalition protocol',
        cabinetCost: '1 Cabinet Seat',
      });
    }
  }

  // Always offer Umbrella Opposition Coalition if in opposition
  if (state.route !== 'ruling') {
    const oppMerged =
      (state.playerPartyId !== 'BNF' ? seats.BNF : 0) +
      (state.playerPartyId !== 'BCP' ? seats.BCP : 0) +
      (state.playerPartyId !== 'AP' ? seats.AP : 0);
    if (oppMerged > 0) {
      options.unshift({
        id: 'deal_umbrella',
        partnerParty: 'BNF',
        partnerName: 'Umbrella Opposition Alliance (BNF + BCP + AP)',
        seatsAdded: oppMerged,
        conditionText: 'Unites opposition tickets behind one Presidential challenger',
        cabinetCost: '$20,000 pact + Shared Cabinet seats',
      });
    }
  }

  const coalition: CoalitionDealState = {
    leadingParty: state.playerPartyId,
    currentSeats: playerSeats,
    neededSeats: PARLIAMENT_MAJORITY_SEATS,
    options: options.slice(0, 4),
  };

  return {
    ...state,
    activeModal: { type: 'coalition_negotiation', coalition },
  };
}

export function resolveCoalitionDeal(
  state: GameState,
  dealId: string
): GameState {
  if (state.activeModal.type !== 'coalition_negotiation') return state;
  const opt = state.activeModal.coalition.options.find((o) => o.id === dealId);
  if (!opt) return { ...state, activeModal: { type: 'none' } };

  const cost =
    dealId === 'deal_umbrella'
      ? 20000
      : dealId === 'deal_AP'
      ? 20000
      : dealId === 'deal_BDP'
      ? 18000
      : dealId === 'deal_BNF'
      ? 15000
      : 12000;
  if (state.bankBalance < cost) return state;

  const m = state.stateMetrics;
  const seats = { ...m.partySeats };
  const added = opt.seatsAdded;
  let newRulingSeats = m.rulingSeats;
  let newOppSeats = m.oppositionSeats;

  if (state.route === 'ruling') {
    seats[state.playerPartyId] = Math.min(54, seats[state.playerPartyId] + Math.round(added * 0.6));
    if (seats[opt.partnerParty] >= Math.round(added * 0.6)) {
      seats[opt.partnerParty] -= Math.round(added * 0.6);
    }
    const synced = syncSeatTotals(seats, m.rulingPartyId);
    newRulingSeats = Math.max(PARLIAMENT_MAJORITY_SEATS + 1, synced.rulingSeats);
    newOppSeats = synced.oppositionSeats;
  } else {
    newOppSeats = Math.min(46, m.oppositionSeats + Math.round(added * 0.5));
    newRulingSeats = Math.max(16, TOTAL_PARLIAMENT_SEATS - newOppSeats - m.independentSeats);
  }

  return syncOfficialResidence(
    state,
    syncPoliticalRolesAndTitles({
      ...state,
      actionPoints: Math.max(0, state.actionPoints - 1),
      bankBalance: state.bankBalance - cost,
      activeModal: { type: 'none' },
      stateMetrics: {
        ...m,
        partySeats: normalizePartySeats(seats),
        rulingSeats: newRulingSeats,
        oppositionSeats: newOppSeats,
        coalitionFormed: true,
        partyUnity: clamp(m.partyUnity - 4),
        oppositionTrust: clamp(m.oppositionTrust + 10),
      },
      stats: {
        ...state.stats,
        loyalty: clamp(state.stats.loyalty + 8),
        approval: clamp(state.stats.approval + 4),
      },
      logs: [
        makeLog(
          state.age,
          state.year,
          'victory',
          `Signed Coalition Pact with ${opt.partnerName}`,
          `${opt.conditionText}. Coalition secured (+${opt.seatsAdded} allied seats, ${formatMoney(cost)} spent).`
        ),
        ...state.logs,
      ],
    })
  );
}

// --- NATIONAL BUDGET ALLOCATION SLIDERS & HEMICYCLE VOTE ---
export function canAccessNationalBudget(state: GameState): boolean {
  return (
    state.inPrisonYears === 0 &&
    ((state.office === 4 && state.ministry === 'finance') || state.office >= 5)
  );
}

export function openNationalBudgetModal(
  state: GameState,
  isRenegotiation = false
): GameState {
  if (!canAccessNationalBudget(state)) return state;
  return {
    ...state,
    activeModal: { type: 'national_budget', isRenegotiation },
  };
}

export function normalizeBudgetAllocations(
  raw: BudgetAllocations
): BudgetAllocations {
  const keys: (keyof BudgetAllocations)[] = [
    'health',
    'education',
    'infrastructure',
    'security',
    'welfare',
    'debt',
  ];
  const clean: BudgetAllocations = {
    health: clamp(raw.health, 5, 50),
    education: clamp(raw.education, 5, 50),
    infrastructure: clamp(raw.infrastructure, 5, 50),
    security: clamp(raw.security, 5, 50),
    welfare: clamp(raw.welfare, 5, 50),
    debt: clamp(raw.debt, 5, 50),
  };
  const sum = keys.reduce((s, k) => s + clean[k], 0);
  if (sum !== 100) {
    const diff = 100 - sum;
    clean.infrastructure = clamp(clean.infrastructure + diff, 5, 60);
  }
  return clean;
}

export function evaluateBudgetParliament(
  state: GameState,
  allocations: BudgetAllocations
): BudgetVoteState {
  const m = state.stateMetrics;
  const totalBudgetMillions = Math.round(
    Math.max(480, m.treasury * 0.42 + m.gdp * 14)
  );
  const partyOrder: PartyId[] = ['BDP', 'BNF', 'BCP', 'AP', 'IND', 'CUSTOM'];
  const breakdown: BudgetPartyBreakdown[] = [];
  let totalYes = 0;

  const bitterPenalty = state.personnel.filter(
    (p) => p.alive && !p.retired && p.partyId === state.playerPartyId && (p.bitter || p.isPlotting)
  ).length;

  for (const pid of partyOrder) {
    const seats = m.partySeats[pid] ?? 0;
    if (seats <= 0) continue;

    let ratio = 0.4;
    let stance = 'Mixed reaction';

    if (pid === state.playerPartyId) {
      ratio = Math.max(0.55, 0.92 - bitterPenalty * 0.08 - (m.partyUnity < 45 ? 0.18 : 0));
      stance = ratio >= 0.8 ? 'Whipped in favor' : 'Backbench dissent';
    } else if (pid === 'BDP') {
      const ok = allocations.infrastructure >= 18 && allocations.security >= 15 && allocations.welfare <= 24;
      ratio = ok ? 0.72 : allocations.welfare > 26 ? 0.15 : 0.35;
      stance = ok ? 'Backs infra & security' : 'Opposes heavy welfare';
    } else if (pid === 'BNF') {
      const ok = allocations.welfare >= 18 && allocations.health >= 16;
      ratio = ok ? 0.78 : allocations.welfare < 12 ? 0.1 : 0.32;
      stance = ok ? 'Cheers social safety net' : 'Demands more welfare';
    } else if (pid === 'BCP') {
      const ok = allocations.education >= 18 && allocations.health >= 15 && state.stats.integrity >= 52;
      ratio = ok ? 0.76 : allocations.security > 24 ? 0.12 : 0.3;
      stance = ok ? 'Backs schools & clean spend' : 'Slams security bloat / graft';
    } else if (pid === 'AP') {
      const ok = allocations.debt >= 14 && allocations.infrastructure >= 18 && m.taxRate !== 'high';
      ratio = ok ? 0.8 : allocations.welfare > 22 ? 0.14 : 0.34;
      stance = ok ? 'Applauds debt & infra discipline' : 'Fears deficit spending';
    } else if (pid === 'IND') {
      ratio = state.stats.approval >= 58 || allocations.health >= 18 ? 0.65 : 0.35;
      stance = ratio >= 0.6 ? 'Swings in support' : 'Withholds support';
    } else if (pid === 'CUSTOM') {
      ratio = 0.85;
      stance = 'Aligned bloc';
    }

    if (m.coalitionFormed && state.route === 'ruling' && pid !== state.playerPartyId) {
      ratio = Math.min(0.95, ratio + 0.25);
    }

    const yesVotes = clamp(Math.round(seats * ratio), 0, seats);
    totalYes += yesVotes;
    breakdown.push({
      partyId: pid,
      name: getPartyShort(pid, state.customParty),
      seats,
      yesVotes,
      stance,
      colorHex: getPartyColorHex(pid, state.customParty),
    });
  }

  return {
    allocations,
    totalBudgetMillions,
    partyBreakdown: breakdown,
    yesVotes: clamp(totalYes, 0, TOTAL_PARLIAMENT_SEATS),
    neededVotes: PARLIAMENT_MAJORITY_SEATS,
    isRenegotiation: m.governmentShutdown,
  };
}

export function submitNationalBudget(
  state: GameState,
  allocations: BudgetAllocations,
  _isRenegotiation = false
): GameState {
  if (!canAccessNationalBudget(state)) return state;
  const clean = normalizeBudgetAllocations(allocations);
  const vote = evaluateBudgetParliament(state, clean);
  return {
    ...state,
    activeModal: { type: 'budget_vote', vote },
  };
}

export function resolveBudgetVote(
  state: GameState,
  vote: BudgetVoteState,
  tactic: 'floor_vote' | 'sweeten_welfare' | 'bribe_whips',
  rng: Rng = Math.random
): GameState {
  if (tactic === 'bribe_whips' && state.bankBalance < 35000) return state;
  if (tactic === 'sweeten_welfare' && state.stateMetrics.treasury < 45) return state;

  let bonusVotes = 0;
  let cashCost = 0;
  let treasuryCost = 0;
  let heatAdd = 0;
  let indictAdd = 0;
  let integrityDelta = 0;

  if (tactic === 'sweeten_welfare') {
    bonusVotes = 6;
    treasuryCost = 45;
    integrityDelta = 2;
  } else if (tactic === 'bribe_whips') {
    bonusVotes = 11;
    cashCost = 35000;
    heatAdd = 16;
    indictAdd = 1;
    integrityDelta = -12;
  }

  const finalYes = clamp(
    vote.yesVotes + bonusVotes + Math.floor(rng() * 3) - 1,
    6,
    TOTAL_PARLIAMENT_SEATS - 2
  );
  const passed = finalYes >= vote.neededVotes;
  const a = vote.allocations;
  const m = state.stateMetrics;

  if (!passed) {
    return {
      ...state,
      actionPoints: Math.max(0, state.actionPoints - 1),
      bankBalance: state.bankBalance - cashCost,
      crimeHeat: clamp(state.crimeHeat + heatAdd),
      sealedIndictments: state.sealedIndictments + indictAdd,
      activeModal: { type: 'none' },
      stateMetrics: {
        ...m,
        treasury: Math.max(0, m.treasury - treasuryCost),
        governmentShutdown: true,
        budgetSubmittedThisYear: false,
        partyUnity: clamp(m.partyUnity - 8),
        gdp: Number(Math.max(10, m.gdp * 0.992).toFixed(1)),
      },
      stats: {
        ...state.stats,
        approval: clamp(state.stats.approval - 12),
        integrity: clamp(state.stats.integrity + integrityDelta),
        loyalty: clamp(state.stats.loyalty - 7),
      },
      rumors: [
        makeRumor(
          state.year,
          `SHUTDOWN CHAOS: Parliament rejected ${state.playerName}'s budget (${finalYes}/${PARLIAMENT_MAJORITY_SEATS})—ministries locked!`,
          'scandal',
          rng
        ),
        ...state.rumors,
      ].slice(0, 24),
      logs: [
        makeLog(
          state.age,
          state.year,
          'crisis',
          `Budget DEFEATED (${finalYes}-to-${TOTAL_PARLIAMENT_SEATS - finalYes}) — Government Shutdown!`,
          'Parliament blocked spending. Re-open National Budget sliders immediately to pass a compromise!'
        ),
        ...state.logs,
      ],
    };
  }

  // Passed: apply proportional effects from all 6 sliders
  let appDelta = 4;
  let smartsDelta = 0;
  let loyDelta = 3;
  let gdpMult = 1;
  let unempDelta = 0;
  let infDelta = 0;
  let debtPay = Math.round((a.debt / 100) * Math.min(m.nationalDebt, 950));
  let milDelta = 0;
  let polDelta = 0;
  let wardDelta = 0;

  if (a.health >= 20) appDelta += 4;
  if (a.education >= 20) {
    smartsDelta += 3;
    unempDelta -= 0.8;
  }
  if (a.infrastructure >= 22) {
    gdpMult += 0.025;
    wardDelta += 4;
  }
  if (a.security >= 22) {
    milDelta += 5;
    polDelta += 5;
    loyDelta += 4;
  } else if (a.security < 12) {
    loyDelta -= 6;
  }
  if (a.welfare >= 20) {
    appDelta += 5;
    infDelta += 0.6;
  }

  const nextDebt = Math.max(0, m.nationalDebt - debtPay);
  const nextGdp = Number((m.gdp * gdpMult).toFixed(1));
  const nextUnemp = Math.max(4, Number((m.unemploymentRate + unempDelta).toFixed(1)));
  const nextInf = Number(clamp(m.inflationRate + infDelta, 1.8, 45).toFixed(1));

  return {
    ...state,
    actionPoints: Math.max(0, state.actionPoints - 1),
    bankBalance: state.bankBalance - cashCost,
    crimeHeat: clamp(state.crimeHeat + heatAdd),
    sealedIndictments: state.sealedIndictments + indictAdd,
    homeWardTrust: clamp(state.homeWardTrust + wardDelta),
    activeModal: { type: 'none' },
    stateMetrics: {
      ...m,
      treasury: Math.max(0, m.treasury - treasuryCost - Math.round(debtPay * 0.25)),
      nationalDebt: nextDebt,
      gdp: nextGdp,
      unemploymentRate: nextUnemp,
      inflationRate: nextInf,
      militaryStrength: clamp(m.militaryStrength + milDelta),
      policeStrength: clamp(m.policeStrength + polDelta),
      schoolAllowance:
        a.education >= 24 ? 'generous' : a.education <= 10 ? 'none' : m.schoolAllowance,
      governmentShutdown: false,
      budgetSubmittedThisYear: true,
      budgetAllocations: a,
    },
    stats: {
      ...state.stats,
      approval: clamp(state.stats.approval + appDelta),
      smarts: clamp(state.stats.smarts + smartsDelta),
      loyalty: clamp(state.stats.loyalty + loyDelta),
      integrity: clamp(state.stats.integrity + integrityDelta),
    },
    rumors: [
      makeRumor(
        state.year,
        `National Budget passed ${finalYes}-${TOTAL_PARLIAMENT_SEATS - finalYes}! ${a.welfare >= 20 ? 'Welfare grants trending.' : a.infrastructure >= 22 ? 'Road crews mobilizing.' : 'Markets relieved.'}`,
        'positive',
        rng
      ),
      ...state.rumors,
    ].slice(0, 24),
    logs: [
      makeLog(
        state.age,
        state.year,
        'victory',
        `National Budget PASSED (${finalYes}-to-${TOTAL_PARLIAMENT_SEATS - finalYes})`,
        `Allocated $${vote.totalBudgetMillions}M (Health ${a.health}%, Edu ${a.education}%, Infra ${a.infrastructure}%, Sec ${a.security}%, Welfare ${a.welfare}%, Debt ${a.debt}%).${debtPay > 0 ? ` Retired $${debtPay}M debt.` : ''}`
      ),
      ...state.logs,
    ],
  };
}

// --- BREAKAWAY PARTY REGISTRATION ---
export function canRegisterBreakawayParty(state: GameState): {
  eligible: boolean;
  fee: number;
  reason: string;
} {
  if (state.customParty) {
    return { eligible: false, fee: 0, reason: 'Already founded a breakaway party' };
  }
  if (state.inPrisonYears > 0) {
    return { eligible: false, fee: 0, reason: 'Incarcerated' };
  }
  const netWorth = state.bankBalance - state.bankDebt;
  const richRoute = netWorth >= 5_000_000 && state.bankBalance >= 120_000;
  const grassRoute =
    state.stats.smarts >= 78 &&
    state.stats.approval >= 72 &&
    state.influence >= 55 &&
    state.following >= 12000 &&
    state.bankBalance >= 180_000;

  if (richRoute) {
    return { eligible: true, fee: 120000, reason: 'Tycoon Net Worth route ($5M+)' };
  }
  if (grassRoute) {
    return {
      eligible: true,
      fee: 180000,
      reason: 'High-Influence Grassroots route',
    };
  }
  return {
    eligible: false,
    fee: 180000,
    reason: 'Needs $5M Net Worth OR (Smarts 78+, Approval 72%, Influence 55+, 12k Followers, $180k cash)',
  };
}

export function registerBreakawayParty(
  state: GameState,
  params: {
    name: string;
    shortCode: string;
    color: CustomPartyColor;
    ideology: NpcIdeology;
  },
  rng: Rng = Math.random
): GameState {
  const check = canRegisterBreakawayParty(state);
  if (!check.eligible || state.bankBalance < check.fee) return state;

  const cleanName = params.name.trim() || 'New Civic Movement';
  const cleanShort =
    params.shortCode
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 5) || 'NCM';

  const customParty: CustomPartyConfig = {
    name: cleanName,
    shortCode: cleanShort,
    color: params.color,
    ideology: params.ideology,
    foundedYear: state.year,
    founderName: state.playerName,
  };

  const oldParty = state.playerPartyId;
  const poachedSeats = Math.min(
    Math.max(4, (state.stateMetrics.partySeats[oldParty] || 8) - 2),
    state.office >= 4 ? 10 : 6
  );
  const seats = { ...state.stateMetrics.partySeats };
  seats[oldParty] = Math.max(2, seats[oldParty] - poachedSeats);
  seats.CUSTOM = poachedSeats;
  const synced = syncSeatTotals(seats, state.stateMetrics.rulingPartyId);

  const nextPersonnel = state.personnel.map((p) => {
    if (!p.alive || p.retired) return p;
    if (p.isFriend && p.loyalty >= 65) {
      return {
        ...p,
        partyId: 'CUSTOM' as PartyId,
        faction: 'opposition' as RouteType,
        thought: `Defected to help build ${cleanShort}!`,
      };
    }
    if (p.partyId === oldParty) {
      return {
        ...p,
        loyalty: clamp(p.loyalty - 20),
        bitter: true,
        thought: `Furious over your ${cleanShort} split.`,
      };
    }
    return p;
  });

  return syncOfficialResidence(
    state,
    syncPoliticalRolesAndTitles(
      {
        ...state,
        bankBalance: state.bankBalance - check.fee,
        playerPartyId: 'CUSTOM',
        route: 'opposition',
        ministry: null,
        customParty,
        isPartyLeader: true,
        playerPartyRole: 'leader',
        formerPartyId: oldParty,
        formerPartyWarYears: 3,
        personnel: nextPersonnel,
        rivals: syncRivalsForTier(state.rivals, 'CUSTOM', state.office, rng),
        activeModal: { type: 'none' },
        stateMetrics: {
          ...state.stateMetrics,
          ...synced,
          coalitionFormed: false,
          rulingApproval: clamp(state.stateMetrics.rulingApproval - 6),
        },
        stats: {
          ...state.stats,
          approval: clamp(state.stats.approval + 8),
          loyalty: clamp(78),
        },
        rumors: [
          makeRumor(
            state.year,
            `EARTHQUAKE SPLIT: ${state.playerName} registered ${cleanName} (${cleanShort})—old party declares all-out war!`,
            'positive',
            rng
          ),
          ...state.rumors,
        ].slice(0, 24),
        logs: [
          makeLog(
            state.age,
            state.year,
            'victory',
            `Registered Breakaway Party: ${cleanName} (${cleanShort})`,
            `Paid ${formatMoney(check.fee)} fee. Poached ${poachedSeats} MPs & loyalists. Warning: ${getPartyShort(oldParty, null)} launched a 3-year smear & tax audit war!`
          ),
          ...state.logs,
        ],
      },
      rng
    )
  );
}

// --- REBEL GROUP / INSURGENCY HQ ---
export function canAccessRebelHQ(state: GameState): boolean {
  if (state.inPrisonYears > 0 || state.office === 6) return false;
  return (
    state.rebel.active ||
    state.stateMetrics.onePartyState ||
    (state.route !== 'ruling' && state.office >= 2)
  );
}

export function performRebelOp(
  state: GameState,
  op: 'recruit' | 'smuggle' | 'sabotage' | 'takeover',
  rng: Rng = Math.random
): GameState {
  if (!canAccessRebelHQ(state)) return state;
  const r = state.rebel;

  if (op === 'recruit') {
    const cost = 35000;
    if (state.bankBalance < cost) return state;
    if (!state.stateMetrics.onePartyState && state.influence < 38 && state.following < 2500) {
      return state;
    }
    const intelChief = state.personnel.find((p) => p.alive && p.portfolio === 'IntelChief');
    const moleHit = rng() < (intelChief?.isFriend ? 0.08 : 0.18);
    const strengthGain = Math.max(8, 8 + Math.floor(state.influence / 12));
    const nextStrength = clamp(r.strength + strengthGain);
    return {
      ...state,
      actionPoints: Math.max(0, state.actionPoints - 1),
      bankBalance: state.bankBalance - cost,
      crimeHeat: clamp(state.crimeHeat + 14),
      sealedIndictments: state.sealedIndictments + (moleHit ? 2 : 1),
      treasonWarrantActive: state.treasonWarrantActive || moleHit,
      frozenFunds: state.frozenFunds + (moleHit ? Math.round(state.bankBalance * 0.2) : 0),
      rebel: {
        ...r,
        active: true,
        strength: nextStrength,
        loyalty: clamp(r.loyalty + 6),
        molesSuspected: r.molesSuspected || moleHit,
        undergroundFunds: r.undergroundFunds + cost,
        discoveryRisk: clamp(62 - Math.round(r.campSecurity * 0.45) - (r.bribedGeneral ? 18 : 0) - (r.bribedIntel ? 20 : 0) - (r.bribedBorder ? 12 : 0), 6, 85),
        annualUpkeep: 6000 + Math.round(nextStrength * 240) + Math.round(r.campSecurity * 120),
      },
      logs: [
        makeLog(
          state.age,
          state.year,
          'crisis',
          moleHit
            ? 'Rebel Cell Infiltrated by State Mole!'
            : `Recruited Dissident Cells (Rebel Strength ${nextStrength}%)`,
          moleHit
            ? 'Recruited fighters (+14% Strength), but an informer triggered a Treason Warrant & asset freeze!'
            : 'Armed defectors and youth cells joined the bush network (-$35,000).'
        ),
        ...state.logs,
      ],
    };
  }

  if (op === 'smuggle') {
    const cost = 65000;
    if (state.bankBalance < cost) return state;
    const intercepted = rng() < 0.28;
    const nextStrength = clamp(r.strength + (intercepted ? 8 : 22));
    return {
      ...state,
      actionPoints: Math.max(0, state.actionPoints - 1),
      bankBalance: intercepted ? Math.round((state.bankBalance - cost) * 0.7) : state.bankBalance - cost,
      frozenFunds: state.frozenFunds + (intercepted ? Math.round((state.bankBalance - cost) * 0.3) : 0),
      crimeHeat: clamp(state.crimeHeat + 20),
      sealedIndictments: state.sealedIndictments + (intercepted ? 2 : 1),
      treasonWarrantActive: state.treasonWarrantActive || intercepted,
      inPrisonYears: intercepted && state.office < 6 ? 1 : state.inPrisonYears,
      office: intercepted && state.office < 6 ? 0 : state.office,
      activeModal: intercepted ? { type: 'none' } : state.activeModal,
      rebel: {
        ...r,
        active: true,
        strength: nextStrength,
        loyalty: clamp(r.loyalty + 8),
        undergroundFunds: r.undergroundFunds + cost,
        discoveryRisk: clamp(62 - Math.round(r.campSecurity * 0.45) - (r.bribedGeneral ? 18 : 0) - (r.bribedIntel ? 20 : 0) - (r.bribedBorder ? 12 : 0), 6, 85),
        annualUpkeep: 6000 + Math.round(nextStrength * 240) + Math.round(r.campSecurity * 120),
      },
      logs: [
        makeLog(
          state.age,
          state.year,
          'crisis',
          intercepted
            ? 'Border Weapons Convoy Intercepted by Military Intel!'
            : `Smuggled Heavy Arms Cache (Strength ${nextStrength}%)`,
          intercepted
            ? 'Authorities froze 30% of your accounts, issued a Treason Warrant, and jailed you for 1 year!'
            : 'Cross-border arms crates reached jungle camps (-$65,000, +20 Crime Heat).'
        ),
        ...state.logs,
      ],
    };
  }

  if (op === 'sabotage') {
    const cost = 25000;
    if (!r.active || r.strength < 20 || state.bankBalance < cost) return state;
    const backlash = rng() < 0.3;
    return {
      ...state,
      actionPoints: Math.max(0, state.actionPoints - 1),
      bankBalance: state.bankBalance - cost,
      crimeHeat: clamp(state.crimeHeat + 16),
      sealedIndictments: state.sealedIndictments + (backlash ? 1 : 0),
      rebel: {
        ...r,
        sabotageCount: r.sabotageCount + 1,
      },
      stateMetrics: {
        ...state.stateMetrics,
        treasury: Math.max(0, state.stateMetrics.treasury - 280),
        rulingApproval: clamp(state.stateMetrics.rulingApproval - 10),
        inflationRate: Number(Math.min(45, state.stateMetrics.inflationRate + 1.5).toFixed(1)),
      },
      stats: {
        ...state.stats,
        approval: clamp(state.stats.approval + (backlash ? -8 : 2)),
        integrity: clamp(state.stats.integrity - 8),
      },
      rumors: [
        makeRumor(
          state.year,
          'BLACKOUT ALERT: Rail lines & substations bombed overnight—ruling Treasury bleeding cash!',
          'scandal',
          rng
        ),
        ...state.rumors,
      ].slice(0, 24),
      logs: [
        makeLog(
          state.age,
          state.year,
          'crisis',
          'Sabotaged Power Grid & Rail Corridors (-$280M Ruling Treasury)',
          backlash
            ? 'Civilian outages caused public anger (-8% Approval, +1 Indictment).'
            : 'Disrupted state supply lines and rattled incumbent generals.'
        ),
        ...state.logs,
      ],
    };
  }

  // Armed Takeover
  if (!r.active || r.strength < 50) return state;
  const odds = clamp(
    r.strength * 0.55 +
      r.efficiency * 0.25 +
      (100 - state.stateMetrics.militaryStrength) * 0.32 +
      (r.loyalty - 50) * 0.22 -
      (r.molesSuspected ? 18 : 0),
    10,
    88
  );
  const won = rng() * 100 <= odds;

  if (won) {
    const seats = { ...state.stateMetrics.partySeats };
    const takePid = state.playerPartyId === 'IND' ? 'BNF' : state.playerPartyId;
    seats[takePid] = 42;
    seats[state.stateMetrics.rulingPartyId] = 11;
    const synced = syncSeatTotals(seats, takePid);

    return syncOfficialResidence(
      state,
      syncPoliticalRolesAndTitles(
        {
          ...state,
          office: 6,
          highestOffice: 6,
          route: 'ruling',
          playerPartyId: takePid,
          isPartyLeader: true,
          playerPartyRole: 'leader',
          treasonWarrantActive: false,
          activeModal: { type: 'none' },
          rebel: { ...r, active: false },
          stateMetrics: {
            ...state.stateMetrics,
            rulingPartyId: takePid,
            ...synced,
            gdp: Number(Math.max(10, state.stateMetrics.gdp * 0.86).toFixed(1)),
            inflationRate: Number(
              Math.min(45, state.stateMetrics.inflationRate + 8.5).toFixed(1)
            ),
            sanctionsActive: true,
            rulingApproval: 34,
            militaryStrength: clamp(state.stateMetrics.militaryStrength - 18),
          },
          stats: {
            ...state.stats,
            approval: 38,
            loyalty: 48,
            integrity: clamp(state.stats.integrity - 18),
          },
          logs: [
            makeLog(
              state.age,
              state.year,
              'crisis',
              'ARMED REVOLUTION SUCCEEDED — Seized Presidential Palace!',
              'Insurgent columns captured State House. Economy battered (-14% GDP, +8.5% Inflation, International Sanctions!).'
            ),
            ...state.logs,
          ],
        },
        rng
      )
    );
  }

  // Failed Armed Takeover: 65% fatal execution, 35% stripped life sentence/exile
  const executed = rng() < 0.65;
  if (executed) {
    return {
      ...state,
      screen: 'gameover',
      activeModal: {
        type: 'legacy',
        summary: {
          cause: 'Executed for high treason after crushed armed insurgency',
          highestOffice:
            state.route === 'ruling'
              ? OFFICES[state.highestOffice].rulingTitle
              : state.route === 'opposition'
              ? OFFICES[state.highestOffice].oppositionTitle
              : OFFICES[state.highestOffice].independentTitle,
          route: state.route,
          partyName: getPartyName(state.playerPartyId, state.customParty),
          yearsInPower: state.yearsAsPresident,
          netWorth: state.bankBalance - state.bankDebt,
          gdpLegacy: state.stateMetrics.gdp,
          sealedIndictments: state.sealedIndictments + 3,
          indictmentVerdict: 'Convicted of High Treason — Permanent Dynasty Ban',
          generation: state.generation,
          permanent: true,
        },
      },
      deathSummary: {
        cause: 'Executed for high treason after crushed armed insurgency',
        highestOffice:
          state.route === 'ruling'
            ? OFFICES[state.highestOffice].rulingTitle
            : state.route === 'opposition'
            ? OFFICES[state.highestOffice].oppositionTitle
            : OFFICES[state.highestOffice].independentTitle,
        route: state.route,
        partyName: getPartyName(state.playerPartyId, state.customParty),
        yearsInPower: state.yearsAsPresident,
        netWorth: state.bankBalance - state.bankDebt,
        gdpLegacy: state.stateMetrics.gdp,
        sealedIndictments: state.sealedIndictments + 3,
        indictmentVerdict: 'Convicted of High Treason — Permanent Dynasty Ban',
        generation: state.generation,
        permanent: true,
      },
      logs: [
        makeLog(
          state.age,
          state.year,
          'crisis',
          'Armed Uprising Crushed — Executed for High Treason',
          'Loyalist armor surrounded your column. Dynasty stripped permanently.'
        ),
        ...state.logs,
      ],
    };
  }

  return {
    ...state,
    office: 0 as OfficeId,
    isPartyLeader: false,
    inPrisonYears: 5,
    treasonWarrantActive: true,
    frozenFunds: state.frozenFunds + Math.max(0, state.bankBalance - 500),
    bankBalance: Math.min(500, state.bankBalance),
    activeModal: { type: 'none' },
    rebel: {
      active: false,
      strength: 0,
      loyalty: 20,
      sabotageCount: 0,
      molesSuspected: false,
      undergroundFunds: 0,
      efficiency: 10,
      campSecurity: 10,
      bribedGeneral: false,
      bribedIntel: false,
      bribedBorder: false,
      discoveryRisk: 0,
      annualUpkeep: 0,
    },
    stats: {
      ...state.stats,
      approval: clamp(state.stats.approval - 26),
      loyalty: 15,
    },
    logs: [
      makeLog(
        state.age,
        state.year,
        'crisis',
        'Armed Uprising Defeated — Sentenced to 5 Years Hard Labor!',
        'Assets frozen under Treason Act. Barely escaped the firing squad.'
      ),
      ...state.logs,
    ],
  };
}

// --- FOREIGN FUNDING & LEAK SCANDAL ---
export function seekForeignFunding(
  state: GameState,
  backerId: ForeignBackerId,
  rng: Rng = Math.random
): GameState {
  if (state.inPrisonYears > 0 || state.actionPoints <= 0) return state;
  if (!canUseForeignBacker(state, backerId)) return state;
  const spec = FOREIGN_BACKERS.find((b) => b.id === backerId);
  if (!spec) return state;

  const isPresident = state.office === 6;
  const tierCap = getTierEarningCap(state.office, state.influence);
  const cashPersonal = Math.min(spec.cashPersonal, tierCap);
  const treasuryAdd = isPresident ? spec.cashTreasury : 0;

  let nextPersonnel = state.personnel;
  if (backerId === 'rival_intel') {
    nextPersonnel = state.personnel.map((p) =>
      p.isPlotting ? { ...p, plotDiscovered: true } : p
    );
  }

  return {
    ...state,
    actionPoints: state.actionPoints - 1,
    bankBalance: state.bankBalance + cashPersonal,
    foreignExposure: clamp(state.foreignExposure + spec.exposureAdd),
    crimeHeat: clamp(
      state.crimeHeat + (backerId === 'rival_intel' ? 18 : backerId === 'mining_tycoon' ? 8 : 0)
    ),
    ngoCleanPactActive:
      backerId === 'western_ngo' ? true : state.ngoCleanPactActive,
    personnel: nextPersonnel,
    rebel:
      backerId === 'rival_intel' && state.rebel.active
        ? { ...state.rebel, strength: clamp(state.rebel.strength + 20) }
        : state.rebel,
    activeModal: { type: 'none' },
    stateMetrics: {
      ...state.stateMetrics,
      treasury: state.stateMetrics.treasury + treasuryAdd,
      resourceDealGdpPenalty:
        backerId === 'mining_tycoon'
          ? Number((state.stateMetrics.resourceDealGdpPenalty + 0.8).toFixed(1))
          : state.stateMetrics.resourceDealGdpPenalty,
    },
    stats: {
      ...state.stats,
      integrity: clamp(
        state.stats.integrity +
          (backerId === 'western_ngo' ? 4 : backerId === 'mining_tycoon' ? -8 : -14)
      ),
      approval: clamp(
        state.stats.approval +
          (backerId === 'western_ngo' ? 3 : backerId === 'mining_tycoon' ? -5 : -4)
      ),
    },
    rumors: [
      makeRumor(
        state.year,
        backerId === 'western_ngo'
          ? `Western democracy monitors spotted touring ${state.playerName}'s campaign office.`
          : `Unmarked diplomatic SUVs parked outside ${state.playerName}'s compound after midnight!`,
        backerId === 'western_ngo' ? 'positive' : 'scandal',
        rng
      ),
      ...state.rumors,
    ].slice(0, 24),
    logs: [
      makeLog(
        state.age,
        state.year,
        backerId === 'western_ngo' ? 'finance' : 'scandal',
        `Accepted ${spec.name} (+${formatMoney(cashPersonal)})`,
        `${spec.catchText} Foreign Exposure now ${clamp(state.foreignExposure + spec.exposureAdd)}%.`
      ),
      ...state.logs,
    ],
  };
}

export function resolveForeignLeak(
  state: GameState,
  leak: ForeignLeakState,
  choice: 'deny' | 'scapegoat' | 'flee'
): GameState {
  if (choice === 'flee') {
    const kept = Math.round(state.bankBalance * 0.72);
    return {
      ...state,
      office: 0,
      isPartyLeader: false,
      bankBalance: kept,
      foreignExposure: 0,
      activeModal: { type: 'none' },
      stats: { ...state.stats, approval: clamp(state.stats.approval - 30) },
      logs: [
        makeLog(
          state.age,
          state.year,
          'crisis',
          'Fled Capital Over Foreign Puppet Scandal',
          `Escaped prosecution with ${formatMoney(kept)} after ${leak.sourceLabel} files leaked.`
        ),
        ...state.logs,
      ],
    };
  }

  if (choice === 'scapegoat' && state.bankBalance >= 60000) {
    return {
      ...state,
      bankBalance: state.bankBalance - 60000,
      foreignExposure: clamp(state.foreignExposure - 28),
      sealedIndictments: state.sealedIndictments + 1,
      activeModal: { type: 'none' },
      stats: {
        ...state.stats,
        approval: clamp(state.stats.approval - 22),
        integrity: clamp(state.stats.integrity - 14),
      },
      logs: [
        makeLog(
          state.age,
          state.year,
          'scandal',
          'Pinned Foreign Wire Leak on Senior Campaign Aide (-$60,000)',
          'Cushioning the scandal still cost -22% Approval and +1 Sealed Indictment.'
        ),
        ...state.logs,
      ],
    };
  }

  return {
    ...state,
    treasonWarrantActive: true,
    foreignExposure: clamp(state.foreignExposure - 20),
    sealedIndictments: state.sealedIndictments + 2,
    activeModal: { type: 'none' },
    stateMetrics: {
      ...state.stateMetrics,
      sanctionsActive: state.office >= 5 ? true : state.stateMetrics.sanctionsActive,
    },
    stats: {
      ...state.stats,
      approval: clamp(state.stats.approval - 35),
      integrity: clamp(state.stats.integrity - 20),
      loyalty: clamp(state.stats.loyalty - 15),
    },
    logs: [
      makeLog(
        state.age,
        state.year,
        'crisis',
        'Branded "Foreign Puppet / Traitor" After Leak (-35% Approval)!',
        `${leak.sourceLabel} wire receipts hit front pages. Treason warrant issued (+2 Indictments)!`
      ),
      ...state.logs,
    ],
  };
}

export { DEFAULT_BUDGET_ALLOCATIONS };
