import {
  CRIME_CATALOG,
  DEGREE_CATALOG,
  JOB_CATALOG,
  MINISTRY_LABELS,
  PARLIAMENT_MAJORITY_SEATS,
} from './constants';
import type {
  CitizenPath,
  CrimeType,
  DegreeField,
  EducationFieldId,
  EducationLevel,
  GameState,
  LifeLogEntry,
  MinistryId,
  PartyId,
} from '../types/game';
import { syncSeatTotals } from './hardcoreSystems';
import { syncRivalsForTier } from './rebalanceSystems';
import { syncPoliticalRolesAndTitles } from './partyStructures';
import { clamp, formatMoney, makeLog, makeRumor, type Rng } from './engine';
import {
  getWorkContactPoliticalBonus,
  inferJobSector,
  performWorkAction,
} from './workplaceSystems';
import { syncOfficialResidence } from './housingSystems';
import {
  getForceRankAbbrev,
  getRetiredCourtesyClearPatch,
  hasBlockingCriminalRecord,
} from './forceCareers';

// --- CORE REALISM GATES ---
export function isActiveInPolitics(state: GameState): boolean {
  return (
    state.office >= 1 ||
    state.isPartyLeader ||
    state.rebel.active ||
    Boolean(state.enteredPolitics)
  );
}

export function canManagePartyAndCabinet(state: GameState): boolean {
  return (
    state.isPartyLeader ||
    state.office === 6 ||
    state.playerPartyId === 'CUSTOM'
  );
}

const MINISTRY_DEGREE_MAP: Record<
  MinistryId,
  {
    preferred: DegreeField;
    partial?: DegreeField;
    civicFields: EducationFieldId[];
    label: string;
  }
> = {
  health: {
    preferred: 'medicine',
    civicFields: ['medicine'],
    label: 'Medicine & Public Health',
  },
  finance: {
    preferred: 'economics',
    partial: 'public_admin',
    civicFields: ['economics', 'finance', 'public_admin'],
    label: 'Economics, Finance or Public Admin',
  },
  mines: {
    preferred: 'engineering',
    civicFields: ['engineering', 'agriculture'],
    label: 'Civil/Mining Engineering or Agriculture',
  },
  justice: {
    preferred: 'law',
    civicFields: ['law', 'political_science'],
    label: 'Law & Governance',
  },
  education: {
    preferred: 'teaching',
    civicFields: ['education'],
    label: 'Education & Policy',
  },
  defense: {
    preferred: 'military',
    civicFields: ['political_science', 'public_admin', 'it'],
    label: 'Defense, Political Science or Public Admin',
  },
};

export function evaluateMinisterQualification(
  state: GameState,
  ministry: MinistryId
): {
  qualified: boolean;
  preferredDegree: DegreeField;
  bestLevel: EducationLevel | 'legacy' | 'experience' | 'none';
  reason: string;
} {
  const req = MINISTRY_DEGREE_MAP[ministry];
  const earnedMatches = (state.earnedQualifications ?? []).filter((q) =>
    req.civicFields.includes(q.fieldId)
  );
  const rank: Record<EducationLevel, number> = {
    diploma: 2,
    degree: 3,
    phd: 4,
  };
  const bestEarned = earnedMatches.sort((a, b) => rank[b.level] - rank[a.level])[0];

  if (bestEarned && rank[bestEarned.level] >= 2) {
    return {
      qualified: true,
      preferredDegree: req.preferred,
      bestLevel: bestEarned.level,
      reason: `Holds matching ${bestEarned.level.toUpperCase()} (${bestEarned.title}).`,
    };
  }
  if (state.degree === req.preferred) {
    return {
      qualified: true,
      preferredDegree: req.preferred,
      bestLevel: 'legacy',
      reason: `Holds matching degree (${req.label}).`,
    };
  }
  if (req.partial && state.degree === req.partial) {
    return {
      qualified: true,
      preferredDegree: req.preferred,
      bestLevel: 'legacy',
      reason: `Public Administration qualifies as relevant fiscal experience.`,
    };
  }
  if (state.stats.smarts >= 78 && state.deliveriesCompleted >= 5) {
    return {
      qualified: true,
      preferredDegree: req.preferred,
      bestLevel: 'experience',
      reason: `Qualified via proven public delivery & high Smarts (${state.stats.smarts}).`,
    };
  }
  return {
    qualified: false,
    preferredDegree: req.preferred,
    bestLevel: 'none',
    reason: `Lacks ${req.label} Diploma/Degree/PhD (or Smarts 78+ with 5+ deliveries).`,
  };
}

export function evaluateCabinetLobby(
  state: GameState,
  ministry: MinistryId
): {
  eligible: boolean;
  qualified: boolean;
  chancePct: number;
  cost: number;
  reason: string;
} {
  const qual = evaluateMinisterQualification(state, ministry);
  const cost = 4500;
  if (state.office !== 3 || state.route !== 'ruling') {
    return {
      eligible: false,
      qualified: qual.qualified,
      chancePct: 0,
      cost,
      reason: 'Requires being a sitting Ruling Party Member of Parliament.',
    };
  }

  let base = 12;
  if (qual.bestLevel === 'phd') base = 70;
  else if (qual.bestLevel === 'degree' || qual.bestLevel === 'legacy') base = 62;
  else if (qual.bestLevel === 'diploma') base = 48;
  else if (qual.bestLevel === 'experience') base = 46;

  const loyaltyBonus = Math.round((state.stats.loyalty - 50) * 0.25);
  const influenceBonus = Math.round((state.influence - 40) * 0.25);
  const integrityBonus = qual.qualified ? Math.round((state.stats.integrity - 50) * 0.12) : -4;
  const rawChance = base + loyaltyBonus + influenceBonus + integrityBonus;

  const chancePct = qual.qualified
    ? clamp(rawChance, 42, 92)
    : clamp(rawChance, 10, 26);

  return {
    eligible: true,
    qualified: qual.qualified,
    chancePct,
    cost,
    reason: qual.qualified
      ? `${qual.reason} Huge Cabinet priority (${chancePct}% appointment odds).`
      : `Unqualified for ${MINISTRY_LABELS[ministry].name} — relying only on Loyalty & Influence (${chancePct}% odds).`,
  };
}

export function lobbyForCabinetMinistry(
  state: GameState,
  ministry: MinistryId,
  rng: Rng = Math.random
): GameState {
  if (state.inPrisonYears > 0 || state.actionPoints <= 0) return state;
  const check = evaluateCabinetLobby(state, ministry);
  if (!check.eligible || state.bankBalance < check.cost) return state;

  const roll = rng() * 100;
  const won = roll <= check.chancePct;
  const portfolioName = MINISTRY_LABELS[ministry].name;

  if (!won) {
    return {
      ...state,
      actionPoints: state.actionPoints - 1,
      bankBalance: state.bankBalance - check.cost,
      influence: clamp(state.influence + 1),
      logs: [
        makeLog(
          state.age,
          state.year,
          'news',
          `Cabinet Lobby Rejected for ${portfolioName}`,
          check.qualified
            ? `President noted your credentials (${check.chancePct}% odds) but chose a senior loyalist this reshuffle.`
            : `Passed over for ${portfolioName} (${check.chancePct}% odds) — earning a matching Diploma/Degree/PhD vastly improves odds!`
        ),
        ...state.logs,
      ].slice(0, 80),
    };
  }

  return syncPoliticalRolesAndTitles(
    {
      ...state,
      actionPoints: state.actionPoints - 1,
      bankBalance: state.bankBalance - check.cost,
      office: 4,
      highestOffice: Math.max(state.highestOffice, 4) as GameState['highestOffice'],
      yearsInCurrentOffice: 0,
      dutiesDoneThisYear: [],
      ministry,
      ministerQualified: check.qualified,
      ministryWorkDoneThisYear: false,
      influence: clamp(state.influence + 7),
      following: state.following + 9000,
      rivals: syncRivalsForTier(
        state.rivals,
        state.playerPartyId,
        4,
        rng,
        {
          homeWard: state.homeWard,
          homeVillage: state.homeVillage,
          ministry,
          playerPartyRole: state.playerPartyRole,
        }
      ),
      stats: {
        ...state.stats,
        approval: clamp(state.stats.approval + 6),
        loyalty: clamp(state.stats.loyalty + 4),
      },
      rumors: [
        makeRumor(
          state.year,
          `CABINET RESHUFFLE: MP ${state.playerName} sworn in as Minister of ${portfolioName}${check.qualified ? ' (merit appointment)!' : '!'}`,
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
          `Appointed Cabinet Minister: ${portfolioName}!`,
          check.qualified
            ? `Your matching qualifications convinced the President to elevate you to Cabinet (${check.chancePct}% odds).`
            : `Swept into ${portfolioName} through loyalty lobbying (${check.chancePct}% odds) — deliver fast to avoid scrutiny!`
        ),
        ...state.logs,
      ].slice(0, 80),
    },
    rng
  );
}

export function resignFromJob(state: GameState, enterPolitics = true): GameState {
  const networkBonus = !state.enteredPolitics && enterPolitics
    ? getWorkContactPoliticalBonus(state)
    : { backingBonus: 0, influenceBonus: 0, contactCount: 0 };
  if (!state.job) {
    return {
      ...state,
      enteredPolitics: enterPolitics ? true : state.enteredPolitics,
      influence: clamp(state.influence + networkBonus.influenceBonus),
      stats: {
        ...state.stats,
        loyalty: clamp(state.stats.loyalty + networkBonus.backingBonus),
      },
    };
  }
  const oldTitle = state.job.title;
  const keepBiz = state.businesses.length > 0;
  const fc = state.forceCareer ?? null;
  const leavingForce = Boolean(fc && fc.active);
  const honorableExit =
    fc !== null &&
    fc.active &&
    !hasBlockingCriminalRecord(state) &&
    !fc.courtMartialed &&
    !fc.dismissed;
  const retiredAbbrev = honorableExit && fc ? getForceRankAbbrev(fc.branch, fc.rankTitle) : null;
  const bonusNote =
    networkBonus.contactCount > 0
      ? ` Career network contacts (${networkBonus.contactCount}) added +${networkBonus.backingBonus}% Backing & +${networkBonus.influenceBonus} Influence.`
      : '';
  const retiredNote =
    honorableExit && fc && retiredAbbrev
      ? ` Honorably retired — courtesy rank ${retiredAbbrev} retained.`
      : leavingForce
      ? ' Discharged without courtesy rank due to active disciplinary or criminal record.'
      : '';
  return syncOfficialResidence(state, {
    ...state,
    job: null,
    ...(honorableExit && fc && retiredAbbrev
      ? {
          retiredRankTitle: fc.rankTitle,
          retiredRankAbbrev: retiredAbbrev,
          retiredService: fc.branch,
          retirementStatus: 'honorable' as const,
        }
      : leavingForce
      ? getRetiredCourtesyClearPatch()
      : {}),
    forceCareer:
      leavingForce && fc
        ? {
            ...fc,
            active: false,
            ...(honorableExit
              ? {
                  retiredWithHonor: true,
                  honorBranch: fc.branch,
                  honorRankTitle: fc.rankTitle,
                  retiredYear: state.year,
                }
              : {
                  retiredWithHonor: false,
                  honorBranch: undefined,
                  honorRankTitle: undefined,
                }),
          }
        : state.forceCareer,
    enteredPolitics: enterPolitics ? true : state.enteredPolitics,
    influence: clamp(state.influence + networkBonus.influenceBonus),
    stats: {
      ...state.stats,
      loyalty: clamp(state.stats.loyalty + networkBonus.backingBonus),
    },
    logs: [
      makeLog(
        state.age,
        state.year,
        'career',
        `Resigned From ${oldTitle} to Enter Politics`,
        (keepBiz
          ? `Stepped down cleanly to pursue public office. Your ${state.businesses.length} business(es) remain open and earning.`
          : `Stepped down cleanly to pursue public office full-time.`) +
          retiredNote +
          bonusNote
      ),
      ...state.logs,
    ].slice(0, 80),
  });
}

// --- CITIZEN PATH SWITCHER ---
export function setCitizenPath(state: GameState, path: CitizenPath): GameState {
  if (state.citizenPath === path) return state;
  const labels: Record<CitizenPath, string> = {
    education: 'Education & Career Path',
    business: 'Business / Entrepreneur Path',
    crime: 'Crime / Underworld Path',
    politics: 'Direct-to-Politics Path',
  };
  return {
    ...state,
    citizenPath: path,
    logs: [
      makeLog(
        state.age,
        state.year,
        'career',
        `Switched focus to ${labels[path]}`,
        'Adjust your daily strategy anytime or combine wealth-building with a political comeback.'
      ),
      ...state.logs,
    ].slice(0, 80),
  };
}

// --- EDUCATION & CAREER PATH ---
export function enrollInUniversity(
  state: GameState,
  field: DegreeField
): GameState {
  if (state.inPrisonYears > 0 || state.actionPoints <= 0) return state;
  if (state.studyingField) return state;
  const spec = DEGREE_CATALOG.find((d) => d.id === field);
  if (!spec) return state;
  const yearTuition = Math.round(spec.tuitionTotal / spec.yearsRequired);
  if (state.bankBalance < yearTuition) return state;

  return {
    ...state,
    citizenPath: 'education',
    actionPoints: state.actionPoints - 1,
    bankBalance: state.bankBalance - yearTuition,
    studyingField: field,
    inSchoolYears: spec.yearsRequired,
    logs: [
      makeLog(
        state.age,
        state.year,
        'career',
        `Enrolled in ${spec.name} (${spec.yearsRequired} yrs)`,
        `Paid first tuition installment (${formatMoney(yearTuition)}). Study & Age Up to graduate and unlock high-paying jobs.`
      ),
      ...state.logs,
    ].slice(0, 80),
  };
}

export function advanceStudyYear(state: GameState, nextAge: number, nextYear: number): {
  studyingField: DegreeField | null;
  inSchoolYears: number;
  degree: DegreeField | null;
  smartsDelta: number;
  integrityDelta: number;
  influenceDelta: number;
  followingDelta: number;
  tuitionDue: number;
  extraLogs: LifeLogEntry[];
} {
  if (!state.studyingField || state.inSchoolYears <= 0) {
    return {
      studyingField: state.studyingField,
      inSchoolYears: state.inSchoolYears,
      degree: state.degree,
      smartsDelta: 0,
      integrityDelta: 0,
      influenceDelta: 0,
      followingDelta: 0,
      tuitionDue: 0,
      extraLogs: [],
    };
  }

  const spec = DEGREE_CATALOG.find((d) => d.id === state.studyingField);
  const remaining = Math.max(0, state.inSchoolYears - 1);
  if (remaining === 0 && spec) {
    return {
      studyingField: null,
      inSchoolYears: 0,
      degree: spec.id,
      smartsDelta: spec.smartsBonus,
      integrityDelta: spec.integrityBonus,
      influenceDelta: 6,
      followingDelta: 220,
      tuitionDue: 0,
      extraLogs: [
        makeLog(
          nextAge,
          nextYear,
          'victory',
          `Graduated With ${spec.name}!`,
          `${spec.credibilityHint} (+${spec.smartsBonus} Smarts, +${spec.integrityBonus} Integrity, +6 Influence).`
        ),
      ],
    };
  }

  const nextTuition = spec ? Math.round(spec.tuitionTotal / spec.yearsRequired) : 0;
  return {
    studyingField: state.studyingField,
    inSchoolYears: remaining,
    degree: state.degree,
    smartsDelta: 2,
    integrityDelta: 0,
    influenceDelta: 1,
    followingDelta: 0,
    tuitionDue: nextTuition,
    extraLogs: [
      makeLog(
        nextAge,
        nextYear,
        'career',
        `Completed University Year (${remaining} yr left)`,
        `Tuition billed ${formatMoney(nextTuition)} (+2 Smarts).`
      ),
    ],
  };
}

export function applyForJob(state: GameState, jobId: string): GameState {
  if (state.inPrisonYears > 0 || state.actionPoints <= 0) return state;
  const spec = JOB_CATALOG.find((j) => j.id === jobId);
  if (!spec) return state;
  if (spec.requiresDegree && state.degree !== spec.field) return state;

  if (state.bannedFromGovJobs && spec.field === 'public_admin') {
    return {
      ...state,
      logs: [
        makeLog(
          state.age,
          state.year,
          'scandal',
          `Government Ban Active (${spec.title})`,
          'You are permanently barred from Government/Civil Service posts following workplace embezzlement.'
        ),
        ...state.logs,
      ].slice(0, 80),
    };
  }

  // Criminal record blocks sensitive public/law/doctor/military roles
  const blockedByRecord =
    state.criminalRecord.length > 0 &&
    (spec.field === 'law' || state.criminalRecord.length > 0 && (spec.field === 'military' || spec.field === 'public_admin'));
  if (blockedByRecord) {
    return {
      ...state,
      logs: [
        makeLog(
          state.age,
          state.year,
          'scandal',
          `Job Rejected: Background Check Failed (${spec.title})`,
          `Your criminal record (${state.criminalRecord[0]}) disqualified you during vetting.`
        ),
        ...state.logs,
      ].slice(0, 80),
    };
  }

  const sector = inferJobSector({
    ...state,
    job: {
      id: spec.id,
      title: spec.title,
      field: spec.field,
      salary: spec.baseSalary,
      level: 1,
      years: 0,
      maxLevel: spec.maxLevel,
      performance: 62,
      bossApproval: 66,
    },
  });

  return syncOfficialResidence(state, {
    ...state,
    citizenPath: 'education',
    actionPoints: state.actionPoints - 1,
    creditScore: clamp(state.creditScore + 18, 300, 850),
    job: {
      id: spec.id,
      title: spec.title,
      sector,
      field: spec.field,
      salary: spec.baseSalary,
      level: 1,
      years: 0,
      maxLevel: spec.maxLevel,
      performance: 62,
      bossApproval: 66,
      stress: 18,
      coworkerRespect: 64,
      salaryFrozen: false,
      skimmedCount: 0,
      whistleblown: false,
    },
    logs: [
      makeLog(
        state.age,
        state.year,
        'career',
        `Hired as ${spec.title} (${formatMoney(spec.baseSalary)}/yr)`,
        `Steady annual salary boosts your Bank Loan eligibility limit (up to 2x annual income)!`
      ),
      ...state.logs,
    ].slice(0, 80),
  });
}

export function workAtJob(state: GameState): GameState {
  return performWorkAction(state, 'work_hard').state;
}

export function requestJobPromotion(
  state: GameState,
  rng: Rng = Math.random
): GameState {
  return performWorkAction(state, 'ask_raise', rng).state;
}

export function workForPromotion(state: GameState, rng: Rng = Math.random): GameState {
  return requestJobPromotion(state, rng);
}

// --- CRIME / UNDERWORLD PATH ---
export function commitCrimeAction(
  state: GameState,
  crimeType: CrimeType,
  rng: Rng = Math.random
): GameState {
  if (state.inPrisonYears > 0 || state.actionPoints <= 0) return state;
  const spec = CRIME_CATALOG.find((c) => c.id === crimeType);
  if (!spec || state.office < spec.minOffice) return state;

  const payout =
    spec.payoutMin + Math.floor(rng() * (spec.payoutMax - spec.payoutMin + 1));
  const caughtChance = Math.max(
    0.1,
    spec.caughtChance - Math.min(0.18, state.influence * 0.002)
  );
  const caught = rng() < caughtChance;

  if (caught) {
    const prisonTime = crimeType === 'heist' ? 3 : 2;
    const fine = Math.min(state.bankBalance, Math.round(payout * 0.55));
    const hasRecord = state.criminalRecord.includes(spec.recordLabel);
    const nextRecord = hasRecord
      ? state.criminalRecord
      : [...state.criminalRecord, spec.recordLabel];

    return syncOfficialResidence(state, {
      ...state,
      citizenPath: 'crime',
      actionPoints: state.actionPoints - 1,
      bankBalance: Math.max(0, state.bankBalance - fine),
      crimeHeat: clamp(state.crimeHeat + 30, 0, 100),
      inPrisonYears: prisonTime,
      office: 0,
      job: null,
      sealedIndictments: state.sealedIndictments + 1,
      criminalRecord: nextRecord,
      creditScore: clamp(state.creditScore - 90, 300, 850),
      stats: {
        ...state.stats,
        approval: clamp(state.stats.approval - 16),
        integrity: clamp(state.stats.integrity - 18),
      },
      rumors: [
        makeRumor(
          state.year,
          `ARRESTED: ${state.playerName} booked for ${spec.name} — permanent criminal record filed!`,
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
          `CAUGHT: ${spec.name} (${prisonTime} yrs jail)`,
          `Fined ${formatMoney(fine)}, stripped of job/office, credit score crushed, and stamped with "${spec.recordLabel}". Rivals can expose this forever.`
        ),
        ...state.logs,
      ].slice(0, 80),
    });
  }

  return {
    ...state,
    citizenPath: 'crime',
    actionPoints: state.actionPoints - 1,
    bankBalance: state.bankBalance + payout,
    crimeHeat: clamp(state.crimeHeat + spec.heatGain, 0, 100),
    stats: {
      ...state.stats,
      integrity: clamp(state.stats.integrity - 7),
    },
    rumors: [
      makeRumor(
        state.year,
        `Street whispers: someone linked to ${state.homeWard} just scored a fast underground payout.`,
        'snark',
        rng
      ),
      ...state.rumors,
    ].slice(0, 24),
    logs: [
      makeLog(
        state.age,
        state.year,
        'career',
        `Got Away Clean: ${spec.name} (+${formatMoney(payout)})`,
        `Slipped past investigators with no arrest. Crime Heat rose +${spec.heatGain}%.`
      ),
      ...state.logs,
    ].slice(0, 80),
  };
}

// --- DRAFT ELECTION TEAM & HIGH-ROLLER MP POACHING ---
export function getPoachCost(state: GameState): number {
  return 65000 + state.office * 18000;
}

export function getDraftTeamCost(state: GameState): number {
  return 18000 + state.office * 8000;
}

export function draftElectionTeamMember(
  state: GameState,
  npcId: string
): GameState {
  if (!canManagePartyAndCabinet(state)) return state;
  if (state.inPrisonYears > 0 || state.actionPoints <= 0) return state;
  if (state.draftedTeamIds.includes(npcId)) return state;
  const npc = state.personnel.find((p) => p.id === npcId && p.alive && !p.retired);
  if (!npc) return state;
  const cost = getDraftTeamCost(state);
  if (state.bankBalance < cost) return state;

  return {
    ...state,
    actionPoints: state.actionPoints - 1,
    bankBalance: state.bankBalance - cost,
    draftedTeamIds: [...state.draftedTeamIds, npcId],
    influence: clamp(state.influence + 3),
    following: state.following + 450,
    personnel: state.personnel.map((p) =>
      p.id === npcId
        ? { ...p, loyalty: clamp(p.loyalty + 14), isFriend: true, mood: 'Loyal' as const }
        : p
    ),
    logs: [
      makeLog(
        state.age,
        state.year,
        'career',
        `Drafted ${npc.name} to Your Election Team (-${formatMoney(cost)})`,
        `Adds +2.5% election odds & boosts campaign reach across swing wards.`
      ),
      ...state.logs,
    ].slice(0, 80),
  };
}

export function poachMpForParty(
  state: GameState,
  targetNpcId: string,
  rng: Rng = Math.random
): GameState {
  if (!canManagePartyAndCabinet(state)) return state;
  if (state.inPrisonYears > 0 || state.actionPoints <= 0) return state;
  const cost = getPoachCost(state);
  if (state.bankBalance < cost) return state;

  const target = state.personnel.find(
    (n) => n.id === targetNpcId && n.alive && !n.retired && n.role === 'MP'
  );
  if (!target || target.partyId === state.playerPartyId) return state;

  const oldParty = target.partyId;
  const isRulingTarget = oldParty === state.stateMetrics.rulingPartyId;
  const lowInfluencePenalty = state.influence < 55 ? -0.18 : (state.influence - 55) * 0.004;
  const targetDisgruntled = target.loyalty < 45 || target.bitter ? 0.18 : -0.06;
  const targetCorrupt = target.integrity < 45 ? 0.15 : -0.05;
  const regimeUnpopular =
    isRulingTarget && state.stateMetrics.rulingApproval < 45 ? 0.16 : 0;

  let rawChance =
    (isRulingTarget ? 0.14 : 0.24) +
    lowInfluencePenalty +
    targetDisgruntled +
    targetCorrupt +
    regimeUnpopular;

  if (isRulingTarget && state.influence < 55 && target.loyalty >= 45) {
    rawChance = Math.min(rawChance, 0.16);
  }
  const chance = clamp(rawChance, 0.06, isRulingTarget ? 0.62 : 0.72);
  const success = rng() < chance;

  if (!success) {
    const lost = Math.round(cost * 0.5);
    return {
      ...state,
      actionPoints: state.actionPoints - 1,
      bankBalance: Math.max(0, state.bankBalance - lost),
      crimeHeat: clamp(state.crimeHeat + 12),
      stats: { ...state.stats, approval: clamp(state.stats.approval - 4) },
      logs: [
        makeLog(
          state.age,
          state.year,
          'scandal',
          `MP Poaching Backfired: ${target.name} (${oldParty}) Exposed Offer!`,
          `Lost ${formatMoney(lost)} in broker fees (${Math.round(chance * 100)}% odds). ${
            isRulingTarget && state.influence < 55
              ? 'Ruling MPs rarely defect unless your Influence is 55+ or the regime is unpopular.'
              : 'Rival whips leaked your pitch to reporters (-4% Approval, +12 Heat).'
          }`
        ),
        ...state.logs,
      ].slice(0, 80),
    };
  }

  const nextSeats = { ...state.stateMetrics.partySeats };
  if (nextSeats[oldParty] && nextSeats[oldParty] > 0) {
    nextSeats[oldParty] -= 1;
  }
  const targetPartyId: PartyId = state.playerPartyId;
  nextSeats[targetPartyId] = (nextSeats[targetPartyId] ?? 0) + 1;

  // Reaching 34+ majority seats as party leader/custom founder claims Presidency!
  const hitMajority =
    (state.playerPartyId === 'CUSTOM' || state.isPartyLeader) &&
    state.office < 6 &&
    nextSeats[targetPartyId] >= PARLIAMENT_MAJORITY_SEATS;

  const rulingId = hitMajority ? targetPartyId : state.stateMetrics.rulingPartyId;
  const synced = syncSeatTotals(nextSeats, rulingId);

  return syncOfficialResidence(
    state,
    syncPoliticalRolesAndTitles(
      {
        ...state,
        actionPoints: state.actionPoints - 1,
        bankBalance: state.bankBalance - cost,
        influence: clamp(state.influence + 5),
        following: state.following + 1400,
        office: hitMajority ? 6 : state.office,
        highestOffice: hitMajority ? 6 : state.highestOffice,
        route: hitMajority ? 'ruling' : state.route,
        isPartyLeader: hitMajority ? true : state.isPartyLeader,
        playerPartyRole: hitMajority ? 'leader' : state.playerPartyRole,
        draftedTeamIds: state.draftedTeamIds.includes(targetNpcId)
          ? state.draftedTeamIds
          : [...state.draftedTeamIds, targetNpcId],
        personnel: state.personnel.map((n) =>
          n.id === targetNpcId
            ? {
                ...n,
                partyId: targetPartyId,
                loyalty: clamp(n.loyalty + 24),
                isFriend: true,
                mood: 'Loyal' as const,
              }
            : n
        ),
        stateMetrics: {
          ...state.stateMetrics,
          rulingPartyId: rulingId,
          ...synced,
        },
        rumors: [
          makeRumor(
            state.year,
            hitMajority
              ? `HISTORIC FLOOR CROSSING: ${target.name} gave ${state.playerName}'s party ${PARLIAMENT_MAJORITY_SEATS} seats — AUTOMATIC PRESIDENCY!`
              : `FLOOR CROSSING: Veteran MP ${target.name} defected from ${oldParty} to ${targetPartyId}!`,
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
            hitMajority
              ? `MAJORITY REACHED — Sworn In as President!`
              : `Poached Sitting MP ${target.name} (${oldParty} → ${targetPartyId})`,
            hitMajority
              ? `High-roller defection of ${target.name} pushed your party past ${PARLIAMENT_MAJORITY_SEATS} seats. You claimed the Presidency directly!`
              : `Paid ${formatMoney(cost)} signing & constituency package (+1 Parliament seat, +1,400 Followers).`
          ),
          ...state.logs,
        ].slice(0, 80),
      },
      rng
    )
  );
}

// --- DEEP REBEL TRAINING, CAMP SECURITY & ANTI-DISCOVERY BRIBES ---
export function recomputeRebelMetrics(rebel: GameState['rebel']): GameState['rebel'] {
  const bribeCut =
    (rebel.bribedGeneral ? 18 : 0) +
    (rebel.bribedIntel ? 20 : 0) +
    (rebel.bribedBorder ? 12 : 0);
  const discoveryRisk = rebel.active
    ? clamp(62 - Math.round(rebel.campSecurity * 0.45) - bribeCut, 6, 85)
    : 0;
  const annualUpkeep = rebel.active
    ? 6000 + Math.round(rebel.strength * 240) + Math.round(rebel.campSecurity * 120)
    : 0;
  return { ...rebel, discoveryRisk, annualUpkeep };
}

export function performRebelSecurityUpgrade(
  state: GameState,
  action: 'train' | 'camp_security' | 'bribe_general' | 'bribe_intel' | 'bribe_border',
  rng: Rng = Math.random
): GameState {
  if (state.inPrisonYears > 0 || state.actionPoints <= 0) return state;

  const costMap = {
    train: 14000,
    camp_security: 18000,
    bribe_general: 32000,
    bribe_intel: 26000,
    bribe_border: 18000,
  };
  const cost = costMap[action];
  if (state.bankBalance < cost) return state;

  let nextRebel = { ...state.rebel, active: true };
  let nextExposure = state.foreignExposure;
  let nextCrimeHeat = state.crimeHeat;
  let logHeadline = '';
  let logDetail = '';
  let isBetrayal = false;

  if (action === 'train') {
    nextRebel.efficiency = clamp(nextRebel.efficiency + 18, 0, 100);
    nextRebel.strength = clamp(nextRebel.strength + 8, 0, 100);
    nextRebel.loyalty = clamp(nextRebel.loyalty + 6, 0, 100);
    logHeadline = `Trained Rebels (${nextRebel.efficiency}% Combat Efficiency)`;
    logDetail = `Drills, tactics & equipment upgraded (-${formatMoney(cost)}). Trained fighters cut casualty & raid losses dramatically.`;
  } else if (action === 'camp_security') {
    nextRebel.campSecurity = clamp(nextRebel.campSecurity + 20, 0, 100);
    nextRebel.molesSuspected = false;
    logHeadline = `Fortified Hidden Camps (${nextRebel.campSecurity}% Security)`;
    logDetail = `Added encrypted comms, forward scouts & bunker traps (-${formatMoney(cost)}). Cleared suspected moles.`;
  } else if (action === 'bribe_general') {
    const gen = state.personnel.find((p) => p.alive && p.portfolio === 'ArmyChief');
    const doubleCrossRisk = gen ? clamp((gen.integrity - gen.loyalty + 20) / 100, 0.08, 0.45) : 0.16;
    if (rng() < doubleCrossRisk) {
      isBetrayal = true;
      nextRebel.molesSuspected = true;
      nextCrimeHeat = clamp(nextCrimeHeat + 20);
      logHeadline = `DOUBLE-CROSS! ${gen?.name ?? 'Army General'} Pocketed Bribe & Tipped Barracks!`;
      logDetail = `Lost ${formatMoney(cost)}. General took your money and warned state command (+20 Heat, Mole Alert).`;
    } else {
      nextRebel.bribedGeneral = true;
      nextRebel.strength = clamp(nextRebel.strength + 6, 0, 100);
      logHeadline = `Bribed Army Commander (${gen?.name ?? 'Top Brass'})`;
      logDetail = `Paid ${formatMoney(cost)} to delay troop sweeps & reduce camp raid risk -18%.`;
    }
  } else if (action === 'bribe_intel') {
    const intel = state.personnel.find((p) => p.alive && p.portfolio === 'IntelChief');
    const doubleCrossRisk = intel ? clamp((intel.integrity - intel.loyalty + 18) / 100, 0.08, 0.42) : 0.15;
    if (rng() < doubleCrossRisk) {
      isBetrayal = true;
      nextRebel.molesSuspected = true;
      nextCrimeHeat = clamp(nextCrimeHeat + 18);
      logHeadline = `BETRAYAL! ${intel?.name ?? 'Intel Chief'} Recorded Your Bribe Offer!`;
      logDetail = `Lost ${formatMoney(cost)}. Investigation files remain open (+18 Heat).`;
    } else {
      nextRebel.bribedIntel = true;
      nextExposure = Math.max(0, nextExposure - 22);
      nextCrimeHeat = Math.max(0, nextCrimeHeat - 18);
      logHeadline = `Bribed Intel & Police Chiefs`;
      logDetail = `Paid ${formatMoney(cost)} to bury wiretaps & cut camp discovery risk -20%.`;
    }
  } else {
    nextRebel.bribedBorder = true;
    nextCrimeHeat = Math.max(0, nextCrimeHeat - 12);
    logHeadline = `Bribed Border Officials & Media Fixers`;
    logDetail = `Paid ${formatMoney(cost)} to protect smuggling corridors & kill leaked stories (-12% raid risk).`;
  }

  nextRebel = recomputeRebelMetrics(nextRebel);

  return {
    ...state,
    actionPoints: state.actionPoints - 1,
    bankBalance: state.bankBalance - cost,
    rebel: nextRebel,
    foreignExposure: nextExposure,
    crimeHeat: nextCrimeHeat,
    logs: [
      makeLog(state.age, state.year, isBetrayal ? 'scandal' : 'career', logHeadline, logDetail),
      ...state.logs,
    ].slice(0, 80),
  };
}

export function runAnnualRebelTurn(
  state: GameState,
  nextAge: number,
  nextYear: number,
  rng: Rng = Math.random
): {
  rebel: GameState['rebel'];
  upkeepCost: number;
  extraLogs: LifeLogEntry[];
} {
  if (!state.rebel.active) {
    return { rebel: state.rebel, upkeepCost: 0, extraLogs: [] };
  }
  const extraLogs: LifeLogEntry[] = [];
  let rebel = recomputeRebelMetrics({ ...state.rebel });
  const upkeepCost = rebel.annualUpkeep;

  // Annual raid / camp discovery roll
  const raidRoll = rng() * 100;
  if (raidRoll < rebel.discoveryRisk) {
    const lossMult = rebel.efficiency >= 60 ? 0.45 : 1;
    const strLoss = Math.max(6, Math.round(16 * lossMult));
    rebel.strength = Math.max(0, rebel.strength - strLoss);
    rebel.campSecurity = Math.max(0, rebel.campSecurity - 8);
    rebel.molesSuspected = true;
    extraLogs.push(
      makeLog(
        nextAge,
        nextYear,
        'crisis',
        `Army Raid Hit Hidden Rebel Camp (-${strLoss}% Strength)!`,
        rebel.efficiency >= 60
          ? `Well-trained fighters held off elite troops and saved most caches (Efficiency ${rebel.efficiency}%).`
          : `Untrained rebels suffered heavy losses! Train fighters & upgrade Camp Security in Rebel HQ.`
      )
    );
  }

  // Slight annual morale drain if unpaid/weak balance
  if (state.bankBalance < upkeepCost) {
    rebel.loyalty = clamp(rebel.loyalty - 8, 0, 100);
    extraLogs.push(
      makeLog(
        nextAge,
        nextYear,
        'scandal',
        'Rebel Fighters Unpaid — Morale Dropping (-8% Loyalty)',
        `Needed ${formatMoney(upkeepCost)}/yr to feed & arm camps.`
      )
    );
  }

  rebel = recomputeRebelMetrics(rebel);
  return { rebel, upkeepCost, extraLogs };
}
