import {
  FIRST_NAMES,
  GENERAL_ELECTION_CYCLE_YEARS,
  LAST_NAMES,
  PARLIAMENT_ELECTED_SEATS,
  PARLIAMENT_MAJORITY_SEATS,
  SPECIALLY_ELECTED_SEATS,
  TOTAL_PARLIAMENT_SEATS,
} from './constants';
import type {
  ContestedOfficeTier,
  DisOpId,
  ElectionNightTallyState,
  GameState,
  GeneralElectionPerformanceBreakdown,
  OfficeId,
  PartyId,
  PoliticalScandalKind,
  PoliticalScandalState,
  ProtestCrisisState,
} from '../types/game';
import {
  buildGeneralElectionPerformanceFromStandings,
  clamp,
  formatMoney,
  makeLog,
  makeRumor,
  pickRandom,
  type Rng,
} from './engine';
import {
  computePopulationElectionThresholds,
  contestedTierToOfficeId,
  getActiveContestStandings,
  getActiveContestedOffice,
  officeIdToContestedTier,
} from './wardCampaign';
import { syncOfficialResidence } from './housingSystems';
import {
  deriveRoute,
  getParliamentLeadershipInfo,
  getPartyName,
  getPartyShort,
  normalizePartySeats,
  syncSeatTotals,
} from './hardcoreSystems';
import {
  isPlaceholderVpName,
  isPlayerLeaderOfParty,
  syncPoliticalRolesAndTitles,
} from './partyStructures';
import {
  evaluateAndUnlockNationalMilestones,
  tickAnnualMilestoneCounters,
} from './milestonesSystem';
import { publishChronicleArticle } from './chronicleSystem';
import { syncRivalsForTier } from './rebalanceSystems';

const TABLOID_OUTLETS = [
  'The Botswana Gazette',
  'Sunday Standard',
  'Mmegi Monitor',
  'The Voice Desk',
  'Gaborone Signal FM',
];

function computeSpeciallyElectedSplit(
  electedSeats: Record<PartyId, number>,
  largestParty: PartyId,
  runnerUpParty: PartyId
): Partial<Record<PartyId, number>> {
  const split: Partial<Record<PartyId, number>> = {};
  const largestElected = electedSeats[largestParty] ?? 0;
  // Botswana Parliament: 6 Specially Elected MPs nominated/elected by Parliament (typically ruling/majority bloc gets 4-5, runner-up/minorities 1-2)
  if (largestElected >= 30) {
    split[largestParty] = 5;
    split[runnerUpParty] = 1;
  } else {
    split[largestParty] = 4;
    split[runnerUpParty] = 2;
  }
  return split;
}

export function createGeneralElectionTally(
  state: GameState,
  rng: Rng = Math.random,
  options?: {
    precomputedPerformance?: GeneralElectionPerformanceBreakdown;
    contestedTierOverride?: ContestedOfficeTier | null;
    playerWonLocalOverride?: boolean;
  }
): ElectionNightTallyState {
  const parties: PartyId[] = state.customParty
    ? ['BDP', 'BNF', 'BCP', 'AP', 'IND', 'CUSTOM']
    : ['BDP', 'BNF', 'BCP', 'AP', 'IND'];

  const electedTotals: Record<PartyId, number> = {
    BDP: 0,
    BNF: 0,
    BCP: 0,
    AP: 0,
    IND: 0,
    CUSTOM: 0,
  };

  // National swing adjustments based on approval, economic pain, scandals, and campaign reach
  const approvalSwing = (state.stats.approval - 50) * 0.28;
  const economicPain =
    (state.stateMetrics.inflationRate > 10 ? 5 : 0) +
    (state.stateMetrics.unemploymentRate > 25 ? 5 : 0) -
    (state.stateMetrics.gdpGrowthRate >= 2.5 ? 4 : 0);
  const rulingParty = state.stateMetrics.rulingPartyId;

  const districtResults = state.districts.map((dist) => {
    const weighted: Record<PartyId, number> = {
      BDP: dist.support.BDP ?? 0,
      BNF: dist.support.BNF ?? 0,
      BCP: dist.support.BCP ?? 0,
      AP: dist.support.AP ?? 0,
      IND: dist.support.IND ?? 0,
      CUSTOM: state.customParty ? Math.max(4, dist.support.CUSTOM ?? 0) : 0,
    };

    // Economic pain hits incumbent ruling party, boosts opposition
    if (economicPain !== 0) {
      weighted[rulingParty] = Math.max(4, weighted[rulingParty] - economicPain);
      parties.forEach((pid) => {
        if (pid !== rulingParty && pid !== 'IND') {
          weighted[pid] = Math.max(2, weighted[pid] + Math.round(economicPain * 0.4));
        }
      });
    }

    // Player charisma / scandals / endorsements shift player's party
    if (state.office >= 1 || isPlayerLeaderOfParty(state, state.playerPartyId)) {
      const playerShift =
        approvalSwing +
        (dist.endorsedNpcId ? 4 : 0) +
        (state.crimeHeat >= 45 ? -5 : 0) +
        (state.nameRecognition ?? 0) * 0.08;
      weighted[state.playerPartyId] = Math.max(
        2,
        weighted[state.playerPartyId] + playerShift
      );
    }

    // Random election night turnout noise per region
    parties.forEach((pid) => {
      weighted[pid] = Math.max(1, weighted[pid] + (rng() - 0.48) * 6);
    });

    const totalWeight =
      parties.reduce((acc, pid) => acc + Math.max(0, weighted[pid]), 0) || 1;
    const sorted = [...parties].sort((a, b) => weighted[b] - weighted[a]);
    const partySplit: Partial<Record<PartyId, number>> = {};
    let assigned = 0;

    sorted.forEach((pid, idx) => {
      if (idx === sorted.length - 1) {
        const rem = Math.max(0, dist.seats - assigned);
        if (rem > 0) partySplit[pid] = rem;
        electedTotals[pid] += rem;
        assigned += rem;
      } else {
        const share = Math.max(
          0,
          Math.min(
            dist.seats - assigned,
            Math.round((weighted[pid] / totalWeight) * dist.seats)
          )
        );
        if (share > 0) partySplit[pid] = share;
        electedTotals[pid] += share;
        assigned += share;
      }
    });

    return {
      districtId: dist.id,
      districtName: dist.name,
      region: dist.region,
      seats: dist.seats,
      winnerPartyId: sorted[0],
      partySplit,
    };
  });

  // Ensure elected sum === 61 exactly
  const electedSum = parties.reduce((s, p) => s + electedTotals[p], 0);
  if (electedSum !== PARLIAMENT_ELECTED_SEATS) {
    const sortedElected = [...parties].sort((a, b) => electedTotals[b] - electedTotals[a]);
    const topP = sortedElected[0];
    electedTotals[topP] = Math.max(
      0,
      electedTotals[topP] + (PARLIAMENT_ELECTED_SEATS - electedSum)
    );
  }

  const rankedElected = [...parties].sort((a, b) => electedTotals[b] - electedTotals[a]);
  const largestElectedParty = rankedElected[0] === 'IND' ? rankedElected[1] : rankedElected[0];
  const runnerUpElectedParty =
    rankedElected.find((p) => p !== largestElectedParty && p !== 'IND') ?? 'BNF';

  const speciallyElectedSplit = computeSpeciallyElectedSplit(
    electedTotals,
    largestElectedParty,
    runnerUpElectedParty
  );

  const combinedRaw: Record<PartyId, number> = { ...electedTotals };
  (Object.entries(speciallyElectedSplit) as [PartyId, number][]).forEach(([pid, count]) => {
    combinedRaw[pid] = (combinedRaw[pid] ?? 0) + (count ?? 0);
  });

  const finalSeats = normalizePartySeats(combinedRaw);
  const rankedFinal = (Object.entries(finalSeats) as [PartyId, number][])
    .filter(([pid, s]) => pid !== 'IND' && s > 0)
    .sort((a, b) => b[1] - a[1]);

  const nextRulingPartyId: PartyId = rankedFinal[0]?.[0] ?? 'BDP';
  const nextOfficialOppPartyId: PartyId = rankedFinal[1]?.[0] ?? 'BNF';
  const hungParliament = (finalSeats[nextRulingPartyId] ?? 0) < PARLIAMENT_MAJORITY_SEATS;

  const rulingLeaderSlot = state.partyStructures?.[nextRulingPartyId]?.find(
    (s) => s.role === 'leader'
  );
  const rulingVpSlot = state.partyStructures?.[nextRulingPartyId]?.find(
    (s) => s.role === 'vice_president'
  );
  const oppLeaderSlot = state.partyStructures?.[nextOfficialOppPartyId]?.find(
    (s) => s.role === 'leader'
  );

  const playerIsRulingLeader = isPlayerLeaderOfParty(state, nextRulingPartyId);
  const playerIsRulingVp =
    state.playerPartyId === nextRulingPartyId &&
    state.playerPartyRole === 'vice_president' &&
    !playerIsRulingLeader;
  const playerIsOppLeader =
    state.office >= 3 && isPlayerLeaderOfParty(state, nextOfficialOppPartyId);

  const presidentName = playerIsRulingLeader
    ? state.playerName
    : rulingLeaderSlot?.holderName ??
      `${pickRandom(FIRST_NAMES, rng)} ${pickRandom(LAST_NAMES, rng)}`;
  const vicePresidentName = playerIsRulingVp
    ? state.playerName
    : rulingVpSlot && !rulingVpSlot.isPlayer && !isPlaceholderVpName(rulingVpSlot.holderName)
    ? rulingVpSlot.holderName.trim()
    : undefined;
  const leaderOfOppositionName = playerIsOppLeader
    ? state.playerName
    : oppLeaderSlot?.holderName ??
      `${pickRandom(FIRST_NAMES, rng)} ${pickRandom(LAST_NAMES, rng)}`;

  const rulingShort = getPartyShort(nextRulingPartyId, state.customParty);
  const rulingFullName = getPartyName(nextRulingPartyId, state.customParty);
  const oppShort = getPartyShort(nextOfficialOppPartyId, state.customParty);
  const rulingSeatCount = finalSeats[nextRulingPartyId];

  const summary = playerIsRulingLeader
    ? `${hungParliament ? 'PLURALITY VICTORY' : 'MAJORITY VICTORY'} — As leader of ${rulingFullName} (${rulingSeatCount}/${TOTAL_PARLIAMENT_SEATS} seats${hungParliament ? ', governing plurality' : ''}), ${state.playerName} has been elected President of Botswana! ${oppShort} (${finalSeats[nextOfficialOppPartyId]}) leads the Official Opposition.`
    : hungParliament
    ? `${rulingShort} led with ${rulingSeatCount}/${TOTAL_PARLIAMENT_SEATS} seats (short of ${PARLIAMENT_MAJORITY_SEATS} majority) — coalition talks ahead; ${oppShort} forms Official Opposition.`
    : `${rulingShort} won a Parliamentary majority with ${rulingSeatCount}/${TOTAL_PARLIAMENT_SEATS} seats! ${presidentName} claims the Presidency${playerIsRulingVp ? ` (with ${state.playerName} elevated as Vice President)` : ''}; ${oppShort} (${finalSeats[nextOfficialOppPartyId]}) leads the Official Opposition.`;

  const contestedTier =
    options?.contestedTierOverride !== undefined
      ? options.contestedTierOverride
      : getActiveContestedOffice(state);

  let playerPerformance: GeneralElectionPerformanceBreakdown | undefined =
    options?.precomputedPerformance;

  if (!playerPerformance && contestedTier !== null) {
    const targetOffice = contestedTierToOfficeId(contestedTier);
    const areaThresholds = computePopulationElectionThresholds(
      state,
      targetOffice
    );
    const standings = getActiveContestStandings(
      { ...state, activeContestedOffice: contestedTier },
      contestedTier
    );
    playerPerformance = buildGeneralElectionPerformanceFromStandings({
      state,
      targetOffice,
      standings,
      areaName: areaThresholds.areaName,
      areaPopulation: areaThresholds.areaPopulation,
      turnoutPct: 62 + Math.floor(rng() * 16),
      feeNote:
        state.playerPartyId === 'IND'
          ? 'Independent nomination fee paid personally.'
          : `Nomination fee covered by ${getPartyShort(state.playerPartyId, state.customParty)}.`,
    });
  }

  return {
    year: state.year,
    electedTotal: PARLIAMENT_ELECTED_SEATS,
    speciallyElectedTotal: SPECIALLY_ELECTED_SEATS,
    totalSeats: TOTAL_PARLIAMENT_SEATS,
    majorityThreshold: PARLIAMENT_MAJORITY_SEATS,
    districtResults,
    speciallyElectedSplit,
    finalSeats,
    rulingPartyId: nextRulingPartyId,
    officialOppositionPartyId: nextOfficialOppPartyId,
    presidentName,
    vicePresidentName,
    leaderOfOppositionName,
    playerBecamePresident: playerIsRulingLeader,
    playerBecameVicePresident: playerIsRulingVp,
    playerBecameOppositionLeader: playerIsOppLeader,
    hungParliament,
    revealedDistrictCount: 1,
    finalized: false,
    summary,
    contestedOffice: contestedTier,
    playerPerformance,
  };
}

export function stepRevealElectionTally(
  tally: ElectionNightTallyState,
  revealAll = false
): ElectionNightTallyState {
  const nextCount = revealAll
    ? tally.districtResults.length
    : Math.min(tally.districtResults.length, tally.revealedDistrictCount + 1);
  return {
    ...tally,
    revealedDistrictCount: nextCount,
    finalized: nextCount >= tally.districtResults.length,
  };
}

export function finalizeGeneralElectionTally(
  state: GameState,
  tally: ElectionNightTallyState,
  rng: Rng = Math.random
): GameState {
  const oldRuling = state.stateMetrics.rulingPartyId;
  const newRuling = tally.rulingPartyId;
  const synced = syncSeatTotals(tally.finalSeats, newRuling);
  const nextRoute = deriveRoute(state.playerPartyId, newRuling);

  // Step B: Authoritative national parliamentary tally & leadership match
  const playerIsRulingLeader = isPlayerLeaderOfParty(state, newRuling);
  const playerIsRulingVp =
    state.playerPartyId === newRuling &&
    state.playerPartyRole === 'vice_president' &&
    !playerIsRulingLeader;
  const partyWonMajority = synced.rulingSeats >= PARLIAMENT_MAJORITY_SEATS;

  // Unconditional Rule: Leader of the Ruling Party (majority OR governing plurality) IS President.
  const playerWonPres = playerIsRulingLeader;
  const playerWonVp = playerIsRulingVp;

  const lostPresidency = state.office === 6 && !playerWonPres;
  const lostVp =
    state.office === 5 && state.route === 'ruling' && !playerWonVp && !playerWonPres;
  let nextOffice: OfficeId = state.office;
  let nextMinistry = state.ministry;

  // Step A: Apply local General Election constituency/ward outcome first (highest % won!)
  const localPerf = tally.playerPerformance;
  if (localPerf) {
    if (localPerf.won) {
      nextOffice = Math.max(nextOffice, localPerf.targetOffice) as OfficeId;
    } else if (state.office === localPerf.targetOffice) {
      nextOffice = 0;
      nextMinistry = null;
    }
  }

  // Step C: Authoritative Government Formation / Presidential Election check ALWAYS overrides MP
  if (playerWonPres) {
    nextOffice = 6;
    nextMinistry = null;
  } else if (playerWonVp) {
    nextOffice = 5;
    nextMinistry = null;
  } else if (lostPresidency || lostVp) {
    nextOffice = 3; // Demoted back to Parliament bench (and synced to Leader of Opposition if eligible)
    nextMinistry = null;
  }

  const nextScheduleYear =
    Math.max(state.nextGeneralElectionYear ?? state.year, state.year) +
    GENERAL_ELECTION_CYCLE_YEARS;

  const regimeFlipped = oldRuling !== newRuling;
  const transferTrigger = playerWonPres && regimeFlipped;

  const formerLeaderSlot = state.partyStructures?.[oldRuling]?.find(
    (s) => s.role === 'leader'
  );
  const formerPresident =
    formerLeaderSlot?.holderName ??
    `${pickRandom(FIRST_NAMES, rng)} ${pickRandom(LAST_NAMES, rng)}`;

  const carriedDefenseTier =
    !playerWonPres && !playerWonVp && localPerf && localPerf.won && nextOffice >= 1 && nextOffice <= 3
      ? officeIdToContestedTier(nextOffice)
      : null;
  const carriedOfficeId =
    carriedDefenseTier !== null ? nextOffice : null;
  const carriedNomSeat =
    carriedOfficeId !== null && state.playerPartyId !== 'IND' && localPerf
      ? {
          office: carriedOfficeId,
          partyId: state.playerPartyId,
          areaName: localPerf.areaName,
          levelLabel: (carriedOfficeId >= 3
            ? 'Constituency (Parliamentary)'
            : 'Ward (Council)') as 'Ward (Council)' | 'Constituency (Parliamentary)',
          wonYear: state.year,
        }
      : null;

  let nextState = syncPoliticalRolesAndTitles(
    {
      ...state,
      office: nextOffice,
      highestOffice: Math.max(state.highestOffice, nextOffice) as GameState['highestOffice'],
      route: playerWonPres ? 'ruling' : nextRoute,
      ministry: nextMinistry,
      isPartyLeader: playerWonPres ? true : state.isPartyLeader,
      isVicePresident: playerWonVp,
      playerPartyRole: playerWonPres ? 'leader' : state.playerPartyRole,
      lastGeneralElectionYear: state.year,
      nextGeneralElectionYear: nextScheduleYear,
      lastPrimaryAlertYear: null,
      lastGeneralNextYearAlertYear: null,
      activeContestedOffice: carriedDefenseTier,
      primaryWonForOffice: carriedNomSeat ? carriedOfficeId : null,
      primaryNominationSeat: carriedNomSeat,
      pendingPrimaryApplications: [],
      activeModal: transferTrigger
        ? { type: 'transfer_of_power', formerPresident }
        : { type: 'none' },
      rivals: syncRivalsForTier(
        state.rivals,
        state.playerPartyId,
        nextOffice,
        rng,
        {
          homeWard: state.homeWard,
          homeVillage: state.homeVillage,
          ministry: nextMinistry,
          playerPartyRole: state.playerPartyRole,
        }
      ),
      stateMetrics: {
        ...state.stateMetrics,
        rulingPartyId: newRuling,
        ...synced,
        rulingApproval: playerWonPres ? state.stats.approval : state.stateMetrics.rulingApproval,
        coalitionFormed: !tally.hungParliament && state.stateMetrics.coalitionFormed,
      },
      rumors: [
        makeRumor(
          state.year,
          `ELECTION NIGHT VERDICT: ${tally.summary}`,
          playerWonPres || playerWonVp || tally.playerBecameOppositionLeader ? 'positive' : 'snark',
          rng
        ),
        ...state.rumors,
      ].slice(0, 24),
      logs: [
        makeLog(
          state.age,
          state.year,
          playerWonPres || playerWonVp ? 'victory' : lostPresidency || lostVp ? 'crisis' : 'news',
          playerWonPres
            ? `Sworn In as President (${getPartyShort(newRuling, state.customParty)} ${synced.rulingSeats}/${TOTAL_PARLIAMENT_SEATS})`
            : playerWonVp
            ? `Sworn In as Vice President (${getPartyShort(newRuling, state.customParty)} ${synced.rulingSeats}/${TOTAL_PARLIAMENT_SEATS})`
            : `${state.year} General Election: ${getPartyShort(newRuling, state.customParty)} (${synced.rulingSeats}/${TOTAL_PARLIAMENT_SEATS} Seats)`,
          `${tally.summary} Next General Election scheduled for ${nextScheduleYear}.`
        ),
        ...state.logs,
      ].slice(0, 80),
    },
    rng
  );

  if (playerWonPres) {
    const winPartyName = getPartyName(newRuling, nextState.customParty);
    const winPartyShort = getPartyShort(newRuling, nextState.customParty);
    const victoryTag = partyWonMajority ? 'MAJORITY VICTORY' : 'PLURALITY VICTORY';
    nextState = publishChronicleArticle(nextState, {
      year: nextState.year,
      section: 'milestone',
      kicker: 'State House Edition',
      headline: `${nextState.playerName} Sworn In as President of Botswana (${nextState.year})`,
      body: `${victoryTag} (${nextState.year}): ${winPartyName} (${winPartyShort}) captured ${synced.rulingSeats}/${TOTAL_PARLIAMENT_SEATS} seats in the General Election, elevating Party Leader ${nextState.playerName} to the Presidency of Botswana.`,
      isPlayerStory: true,
      isLead: true,
    });
  } else if (playerWonVp) {
    nextState = publishChronicleArticle(nextState, {
      year: nextState.year,
      section: 'milestone',
      kicker: 'State House Edition',
      headline: `${nextState.playerName} Elevated as Vice President`,
      body: `Following ${getPartyShort(newRuling, nextState.customParty)}'s General Election victory (${synced.rulingSeats}/${TOTAL_PARLIAMENT_SEATS} seats), Party Vice President ${nextState.playerName} assumed the national Vice Presidency.`,
      isPlayerStory: true,
      isLead: true,
    });
  }
  if (playerWonPres || playerWonVp) {
    nextState = tickAnnualMilestoneCounters(nextState, { completedTerm: true });
    nextState = evaluateAndUnlockNationalMilestones(nextState, rng);
  }
  if (!playerWonPres && !playerWonVp && tally.playerPerformance) {
    const pp = tally.playerPerformance;
    const marginText =
      pp.marginPct >= 0
        ? `+${pp.marginPct}% (+${pp.marginVotes.toLocaleString('en-US')} votes)`
        : `${pp.marginPct}% (${pp.marginVotes.toLocaleString('en-US')} votes)`;
    nextState = publishChronicleArticle(nextState, {
      year: nextState.year,
      section: 'parliament',
      kicker: `${state.year} General Election`,
      headline: `${nextState.playerName} Finishes ${pp.rankLabel} in ${pp.areaName} (${pp.playerVoteSharePct}%)`,
      body: `${tally.summary} Personal ballot tally in ${pp.areaName}: ${pp.playerVoteSharePct}% (${pp.playerVotes.toLocaleString('en-US')} of ${pp.totalVotesCast.toLocaleString('en-US')} votes, margin ${marginText}).`,
      isPlayerStory: true,
      isLead: false,
    });
  }

  return syncOfficialResidence(state, nextState);
}

// --- PRESIDENTIAL INTELLIGENCE SERVICE (DIS) COVERT OPS ---
export function performDisOperation(
  state: GameState,
  op: DisOpId,
  targetNpcId?: string,
  rng: Rng = Math.random
): GameState {
  if (state.office !== 6 || state.inPrisonYears > 0 || state.actionPoints <= 0) {
    return state;
  }

  const m = state.stateMetrics;

  if (op === 'wiretap_rival') {
    const cost = 12000;
    if (state.bankBalance < cost) return state;

    const plotters = state.personnel.filter(
      (p) => p.alive && !p.retired && (p.isPlotting || p.bitter || p.loyalty < 45)
    );
    const unmaskedNames = plotters.slice(0, 3).map((p) => p.name);
    const leaked = rng() < 0.14;

    return {
      ...state,
      actionPoints: state.actionPoints - 1,
      bankBalance: state.bankBalance - cost,
      crimeHeat: clamp(state.crimeHeat + (leaked ? 10 : 4)),
      personnel: state.personnel.map((p) =>
        p.alive && !p.retired && (p.isPlotting || p.bitter)
          ? { ...p, plotDiscovered: true, intelBought: true }
          : p
      ),
      rivals: state.rivals.map((r) => ({
        ...r,
        dirtExposed: true,
        power: clamp(r.power - 6, 10, 100),
      })),
      stats: {
        ...state.stats,
        approval: clamp(state.stats.approval + (leaked ? -5 : 0)),
        integrity: clamp(state.stats.integrity - (leaked ? 6 : 2)),
      },
      logs: [
        makeLog(
          state.age,
          state.year,
          leaked ? 'scandal' : 'news',
          `DIS Wiretap Sweep${leaked ? ' Partially Leaked' : ' Completed'}`,
          unmaskedNames.length > 0
            ? `DIS surveillance unmasked internal threats (${unmaskedNames.join(', ')}) and weakened rival cells.`
            : 'DIS signals sweep found no active barracks plotters, though opposition phones remain tapped.'
        ),
        ...state.logs,
      ].slice(0, 80),
    };
  }

  if (op === 'harass_critic') {
    const cost = 18000;
    if (state.bankBalance < cost) return state;
    const backlash = rng() < 0.25;

    return {
      ...state,
      actionPoints: state.actionPoints - 1,
      bankBalance: state.bankBalance - cost,
      crimeHeat: clamp(state.crimeHeat + 12),
      rivals: state.rivals.map((r) => ({
        ...r,
        hostility: clamp(r.hostility - 16, 10, 100),
        power: clamp(r.power - 8, 10, 100),
      })),
      stateMetrics: {
        ...m,
        oppositionTrust: clamp(m.oppositionTrust - 10),
        sanctionsActive: m.sanctionsActive || (backlash && m.oppositionTrust < 22),
      },
      stats: {
        ...state.stats,
        integrity: clamp(state.stats.integrity - 7),
        approval: clamp(state.stats.approval - (backlash ? 6 : 2)),
      },
      rumors: [
        makeRumor(
          state.year,
          `DIS agents and tax auditors raided vocal regime critics overnight — journalists warn of intimidation.`,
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
          'DIS Harassed & Audited Opposition Critics',
          'Revoked critical media licenses and froze rival donors (-16 Rival Hostility, -10% Opp Trust, -7% Integrity).'
        ),
        ...state.logs,
      ].slice(0, 80),
    };
  }

  // eliminate_threat (Extreme Black Ops Risk)
  const cost = 45000;
  if (state.bankBalance < cost) return state;
  const target =
    (targetNpcId &&
      state.personnel.find((p) => p.id === targetNpcId && p.alive && !p.retired)) ||
    state.personnel.find(
      (p) => p.alive && !p.retired && (p.isPlotting || p.bitter || p.faction === 'opposition')
    );

  const exposed = rng() < 0.45;
  const nextPersonnel = target
    ? state.personnel.map((p) =>
        p.id === target.id
          ? {
              ...p,
              alive: false,
              portfolio: 'None' as const,
              isPlotting: false,
              thought: 'Eliminated in an unexplained midnight vehicle crash.',
            }
          : p
      )
    : state.personnel;

  const crisisOnExposure: ProtestCrisisState | null = exposed
    ? {
        id: `protest_dis_${state.year}`,
        title: 'Mass Outrage Over Political Elimination!',
        location: 'Gaborone & University Campus',
        reason: `Thousands flooded the streets demanding an independent inquest into the suspicious death of ${target?.name ?? 'a key critic'}.`,
        intensity: 82,
        demands: 'Dissolve DIS covert unit and arrest security commanders',
      }
    : null;

  return {
    ...state,
    actionPoints: state.actionPoints - 1,
    bankBalance: state.bankBalance - cost,
    crimeHeat: clamp(state.crimeHeat + 24),
    sealedIndictments: state.sealedIndictments + 1,
    personnel: nextPersonnel,
    activeModal: crisisOnExposure
      ? { type: 'protest_crisis', crisis: crisisOnExposure }
      : state.activeModal,
    stateMetrics: {
      ...m,
      oppositionTrust: clamp(m.oppositionTrust - 20),
      sanctionsActive: m.sanctionsActive || exposed,
    },
    stats: {
      ...state.stats,
      integrity: clamp(state.stats.integrity - 18),
      approval: clamp(state.stats.approval - (exposed ? 16 : 5)),
      loyalty: clamp(state.stats.loyalty + (exposed ? -8 : 4)),
    },
    rumors: [
      makeRumor(
        state.year,
        exposed
          ? `BREAKING: International observers blame DIS black-ops for ${target?.name ?? 'dissident'}'s death — sanctions imposed!`
          : `Whispers spread after ${target?.name ?? 'a vocal plotter'} perished in a mysterious highway wreck.`,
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
        `DIS Covert Elimination${exposed ? ' EXPOSED!' : ` of ${target?.name ?? 'Threat'}`}`,
        exposed
          ? 'Human rights leak triggered international sanctions, street protests, and +1 Sealed Indictment!'
          : 'Eliminated threat quietly, though rumors linger (+24 Crime Heat, +1 Sealed Indictment).'
      ),
      ...state.logs,
    ].slice(0, 80),
  };
}

// --- POLICE & CROWD CONTROL / STREET PROTEST CRISIS ---
export function createProtestCrisis(
  state: GameState,
  rng: Rng = Math.random
): ProtestCrisisState {
  const highInflation = state.stateMetrics.inflationRate >= 10;
  const highUnemp = state.stateMetrics.unemploymentRate >= 26;
  const scenarios = [
    {
      title: highInflation ? 'Cost-of-Living & Fuel Strikes' : 'Public Sector Wage Walkout',
      location: 'Gaborone Main Mall & Rail Corridor',
      reason: highInflation
        ? `Inflation (${state.stateMetrics.inflationRate}%) sparked furious union blockades demanding emergency subsidies.`
        : 'Civil servants and hospital nurses walked off the job demanding overdue pay hikes.',
      intensity: 68,
      demands: 'Freeze utility hikes & raise minimum living support',
    },
    {
      title: highUnemp ? 'Graduate Youth Unemployment March' : 'Student Allowance Riot',
      location: 'University of Gaborone & Francistown',
      reason: highUnemp
        ? `Youth unemployment (${state.stateMetrics.unemploymentRate}%) boiled over into barricaded highways.`
        : 'University students blocked highways over unpaid stipends and hostel conditions.',
      intensity: 74,
      demands: 'Restore student stipends & fund youth job works',
    },
    {
      title: 'Anti-Corruption & Transparency Rally',
      location: 'National Assembly Square',
      reason: 'Civic groups marched on Parliament demanding DCEC audits and cleaner public tenders.',
      intensity: 62,
      demands: 'Open tender records & prosecute graft',
    },
  ];
  const pick = pickRandom(scenarios, rng);
  return {
    id: `protest_${state.year}_${Math.floor(rng() * 999)}`,
    ...pick,
  };
}

export function resolveProtestCrisis(
  state: GameState,
  crisis: ProtestCrisisState,
  response: 'dialogue' | 'riot_police' | 'curfew',
  rng: Rng = Math.random
): GameState {
  const m = state.stateMetrics;

  if (response === 'dialogue') {
    const treasuryCost = Math.min(m.treasury, 90);
    return {
      ...state,
      activeModal: { type: 'none' },
      stateMetrics: {
        ...m,
        treasury: Math.max(0, m.treasury - treasuryCost),
        oppositionTrust: clamp(m.oppositionTrust + 7),
        rulingApproval: clamp(m.rulingApproval + 5),
      },
      stats: {
        ...state.stats,
        approval: clamp(state.stats.approval + 6),
        integrity: clamp(state.stats.integrity + 3),
        loyalty: clamp(state.stats.loyalty - 3),
      },
      logs: [
        makeLog(
          state.age,
          state.year,
          'victory',
          `Resolved "${crisis.title}" via Dialogue & Concessions`,
          `Met strike leaders peacefully (-$${treasuryCost}M Treasury, +6% Approval, +7% Opp Trust).`
        ),
        ...state.logs,
      ].slice(0, 80),
    };
  }

  if (response === 'riot_police') {
    const humanRightsBacklash = rng() < 0.35 || m.policeStrength < 40;
    return {
      ...state,
      activeModal: { type: 'none' },
      crimeHeat: clamp(state.crimeHeat + 8),
      stateMetrics: {
        ...m,
        oppositionTrust: clamp(m.oppositionTrust - 12),
        sanctionsActive: m.sanctionsActive || (humanRightsBacklash && m.oppositionTrust < 25),
      },
      stats: {
        ...state.stats,
        approval: clamp(state.stats.approval - (humanRightsBacklash ? 12 : 7)),
        integrity: clamp(state.stats.integrity - 8),
        loyalty: clamp(state.stats.loyalty + 4),
      },
      rumors: [
        makeRumor(
          state.year,
          `Tear gas and rubber bullets scattered marchers in ${crisis.location} — human rights groups condemned the crackdown.`,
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
          `Deployed Riot Police Against "${crisis.title}"`,
          `Cleared barricades fast, but sparked backlash (-${humanRightsBacklash ? 12 : 7}% Approval, -12% Opp Trust).`
        ),
        ...state.logs,
      ].slice(0, 80),
    };
  }

  // curfew / State of Emergency
  const severeSanctions = rng() < 0.55;
  return {
    ...state,
    activeModal: { type: 'none' },
    crimeHeat: clamp(state.crimeHeat + 14),
    stateMetrics: {
      ...m,
      oppositionTrust: clamp(m.oppositionTrust - 18),
      sanctionsActive: m.sanctionsActive || severeSanctions,
      gdp: Number(Math.max(10, m.gdp * 0.99).toFixed(1)),
    },
    stats: {
      ...state.stats,
      approval: clamp(state.stats.approval - 14),
      integrity: clamp(state.stats.integrity - 12),
      loyalty: clamp(state.stats.loyalty + 6),
    },
    logs: [
      makeLog(
        state.age,
        state.year,
        'crisis',
        `Declared Curfew & State of Emergency (${crisis.location})`,
        `Army & Police shut down protests${severeSanctions ? ' — foreign sanctions triggered!' : '.'} (-14% Approval, -18% Opp Trust).`
      ),
      ...state.logs,
    ].slice(0, 80),
  };
}

// --- LIVING, REAL-LIFE POLITICAL SCANDALS ---
export function maybeCreatePoliticalScandal(
  state: GameState,
  rng: Rng = Math.random
): PoliticalScandalState | null {
  if (state.office < 1 || state.inPrisonYears > 0) return null;

  const outlet = pickRandom(TABLOID_OUTLETS, rng);
  const bribeEditorCost = 8500 + state.office * 6500;
  const pool: PoliticalScandalKind[] = [
    'hot_mic',
    'luxury_travel',
    'private_affair',
    'tender_kickback',
    'unexplained_wealth',
  ];
  if (state.degree || state.earnedQualifications.length > 0 || state.office >= 3) {
    pool.push('fake_degree');
  }
  const kind = pickRandom(pool, rng);

  if (kind === 'tender_kickback') {
    return {
      id: `scandal_${state.year}_tender`,
      kind,
      title: 'Procurement Kickback Leak',
      outlet,
      headline: `${outlet}: Leaked Invoices Link ${state.playerName} Allies to Inflated Tender`,
      detail: `Investigative reporters obtained WhatsApp screenshots and inflated clinic supply invoices traced back to your office's recommendations.`,
      bribeEditorCost,
    };
  }
  if (kind === 'private_affair') {
    return {
      id: `scandal_${state.year}_affair`,
      kind,
      title: 'Private Life & Hotel Scandal',
      outlet,
      headline: `${outlet}: Secret Late-Night Hotel Visits Rock ${state.playerName}'s Camp`,
      detail: `Paparazzi leaked grainy photos of you slipping out of a luxury lodge with a well-connected lobbyist while preaching family values.`,
      bribeEditorCost,
    };
  }
  if (kind === 'luxury_travel') {
    return {
      id: `scandal_${state.year}_travel`,
      kind,
      title: 'Public Funds & Luxury Travel Expose',
      outlet,
      headline: `${outlet}: Five-Star Per Diems & Charter Flights Exposed While Clinics Lack Stock`,
      detail: `Audited travel vouchers show lavish hotel suites and chartered flights billed to public allowances during budget belt-tightening.`,
      bribeEditorCost,
    };
  }
  if (kind === 'fake_degree') {
    return {
      id: `scandal_${state.year}_degree`,
      kind,
      title: 'Credential & Thesis Plagiarism Probe',
      outlet,
      headline: `${outlet}: Academic Watchdog Questions ${state.playerName}'s Listed Qualifications`,
      detail: `Rival bloggers allege inconsistencies in your graduation dates and uncredited passages in an old policy paper.`,
      bribeEditorCost,
    };
  }
  if (kind === 'hot_mic') {
    return {
      id: `scandal_${state.year}_hotmic`,
      kind,
      title: 'Viral Hot-Mic Gaffe',
      outlet,
      headline: `${outlet}: "Voters Forget Quickly" — Hot-Mic Audio Goes Viral on WhatsApp`,
      detail: `An open microphone caught you making dismissive remarks about ${state.homeWard} voters after a long town hall.`,
      bribeEditorCost,
    };
  }
  return {
    id: `scandal_${state.year}_wealth`,
    kind: 'unexplained_wealth',
    title: 'DCEC Unexplained Wealth Audit',
    outlet,
    headline: `${outlet}: Anti-Graft Investigators Flag Sudden Cash Flows & Property Lifestyle`,
    detail: `Watchdogs opened a preliminary source-of-wealth check comparing your declared salary to recent cash deposits and lifestyle upgrades.`,
    bribeEditorCost,
  };
}

export function resolvePoliticalScandal(
  state: GameState,
  scandal: PoliticalScandalState,
  choice: 'apologize' | 'deny_blame' | 'bribe_editor' | 'fire_scapegoat' | 'sue_defamation',
  rng: Rng = Math.random
): GameState {
  if (choice === 'bribe_editor') {
    if (state.bankBalance < scandal.bribeEditorCost) return state;
    const exposed = rng() < 0.25;
    return {
      ...state,
      bankBalance: state.bankBalance - scandal.bribeEditorCost,
      crimeHeat: clamp(state.crimeHeat + (exposed ? 16 : 8)),
      sealedIndictments: state.sealedIndictments + (exposed ? 1 : 0),
      activeModal: { type: 'none' },
      stats: {
        ...state.stats,
        approval: clamp(state.stats.approval - (exposed ? 14 : 1)),
        integrity: clamp(state.stats.integrity - (exposed ? 12 : 6)),
      },
      logs: [
        makeLog(
          state.age,
          state.year,
          'scandal',
          exposed
            ? `Editor Exposed Your ${formatMoney(scandal.bribeEditorCost)} Bribe Attempt!`
            : `Killed "${scandal.title}" Before Morning Print`,
          exposed
            ? 'The newsroom published the cash envelope audio too (-14% Approval, +16 Heat, +1 Indictment).'
            : `Paid ${formatMoney(scandal.bribeEditorCost)} off the books to spike the story cleanly.`
        ),
        ...state.logs,
      ].slice(0, 80),
    };
  }

  if (choice === 'apologize') {
    return {
      ...state,
      activeModal: { type: 'none' },
      stats: {
        ...state.stats,
        approval: clamp(state.stats.approval - 5),
        integrity: clamp(state.stats.integrity + 3),
      },
      logs: [
        makeLog(
          state.age,
          state.year,
          'news',
          `Issued Public Apology Over "${scandal.title}"`,
          'Owned up early to disarm critics (-5% Approval, +3% Integrity).'
        ),
        ...state.logs,
      ].slice(0, 80),
    };
  }

  if (choice === 'deny_blame') {
    const backfired = rng() < 0.52;
    return {
      ...state,
      activeModal: { type: 'none' },
      stats: {
        ...state.stats,
        approval: clamp(state.stats.approval - (backfired ? 13 : 4)),
        integrity: clamp(state.stats.integrity - 4),
      },
      logs: [
        makeLog(
          state.age,
          state.year,
          backfired ? 'scandal' : 'news',
          backfired
            ? `Denial Backfired — ${scandal.outlet} Dropped Follow-Up Receipts`
            : `Dismissed "${scandal.title}" as Opposition Smear`,
          backfired
            ? 'Follow-up leaks kept the story trending for weeks (-13% Approval).'
            : 'Core loyalists rallied behind your counter-attack (-4% Approval).'
        ),
        ...state.logs,
      ].slice(0, 80),
    };
  }

  if (choice === 'fire_scapegoat') {
    return {
      ...state,
      activeModal: { type: 'none' },
      crimeHeat: clamp(state.crimeHeat + 4),
      stats: {
        ...state.stats,
        approval: clamp(state.stats.approval - 6),
        loyalty: clamp(state.stats.loyalty - 7),
        integrity: clamp(state.stats.integrity - 5),
      },
      logs: [
        makeLog(
          state.age,
          state.year,
          'scandal',
          `Fired Junior Aide Over "${scandal.title}"`,
          'Protected your seat by sacrificing staff, though insiders took note (-6% Approval, -7% Backing).'
        ),
        ...state.logs,
      ].slice(0, 80),
    };
  }

  // sue_defamation
  const legalFee = Math.min(state.bankBalance, 10000);
  const wonSuit = rng() * 100 < clamp(38 + state.stats.integrity * 0.4 + state.stats.smarts * 0.25, 25, 86);
  return {
    ...state,
    bankBalance: state.bankBalance - legalFee,
    activeModal: { type: 'none' },
    stats: {
      ...state.stats,
      approval: clamp(state.stats.approval + (wonSuit ? 4 : -10)),
      integrity: clamp(state.stats.integrity + (wonSuit ? 3 : -4)),
    },
    logs: [
      makeLog(
        state.age,
        state.year,
        wonSuit ? 'victory' : 'scandal',
        wonSuit
          ? `Won High Court Retraction Against ${scandal.outlet}`
          : `Lost Defamation Suit Over "${scandal.title}"`,
        wonSuit
          ? `Court ordered a front-page retraction (-${formatMoney(legalFee)} legal fees, +4% Approval).`
          : `Cross-examination dragged out embarrassing details (-${formatMoney(legalFee)} fees, -10% Approval).`
      ),
      ...state.logs,
    ].slice(0, 80),
  };
}
