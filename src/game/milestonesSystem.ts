import { PARLIAMENT_MAJORITY_SEATS, TOTAL_PARLIAMENT_SEATS } from './constants';
import { publishChronicleArticle } from './chronicleSystem';
import { resolvePlayerOfficeTitle } from './partyStructures';
import type {
  FacebookComment,
  FacebookPost,
  GameState,
  LifeLogEntry,
  MilestoneCitizenBubble,
  NationalMilestoneId,
  NationalMilestoneRecord,
  NationalMilestoneState,
} from '../types/game';

export type MilestoneRng = () => number;

const CITIZEN_SPEAKERS: { name: string; role: MilestoneCitizenBubble['speakerRole'] }[] = [
  { name: 'Mme Mpho Kgosi', role: 'Elder' },
  { name: 'Thato Molefe', role: 'Worker' },
  { name: 'Kgomotso Dube', role: 'Citizen' },
  { name: 'Refilwe Modise', role: 'Youth' },
  { name: 'Rra Kabelo Tau', role: 'Elder' },
  { name: 'Boitumelo Ndlovu', role: 'Worker' },
  { name: 'Oarabile Moagi', role: 'Youth' },
  { name: 'Tshepo Phiri', role: 'Citizen' },
  { name: 'Lesedi Motsumi', role: 'Worker' },
  { name: 'Goitseone Sebego', role: 'Elder' },
];

const MILESTONE_BUBBLE_POOLS: Record<NationalMilestoneId, string[]> = {
  debt_free_nation: [
    'Pula! Our grandchildren will not wake up paying interest to foreign lenders!',
    'First time in decades the national debt ledger reads ZERO — history in our lifetime!',
    'Even the taxi rank in Gaborone is clapping today. Every thebe freed now builds roads and clinics!',
    'Sovereign freedom means owning our budget. Thank you for balancing the books!',
    'From Maun to Lobatse, folks are framing the Treasury report like a wedding photo!',
    'Moody’s and the banks are speechless — Botswana walks debt-free again!',
  ],
  economic_boom: [
    'Look at the shops and building sites — cranes are up and wages finally breathe!',
    'Record reserves in the vault and real GDP growth on Main Street. That’s stewardship!',
    'My small bakery hired two more apprentices this month because demand is booming!',
    'Strong Pula, strong reserves, strong optimism — even skeptics checked the chart twice!',
    'Investors are lining up at Gaborone International Airport because stability pays off!',
    'Finally a surplus headline that feels real inside ordinary households!',
  ],
  low_unemployment: [
    'Three graduates on my street started real jobs this quarter — youth morale is sky high!',
    'Hiring boards are full again! The unemployment drop changed our whole ward’s mood!',
    'Fewer idle corners, more payslips, more dignity. Keep those industrial hubs growing!',
    'Poverty lines are falling fast — parents can buy uniforms without borrowing!',
    'Even the vocational brigades are placing trainees before graduation day!',
    'That jobs report made the whole kgotla cheer louder than a Zebras goal!',
  ],
  infrastructure_legacy: [
    'Clean water flows from the new borehole right in our ward — no more morning queues!',
    'The tarred road cut our clinic trip in half! Ambulances finally reach us on time!',
    'New classrooms, solar lights, working taps — you can touch this legacy with your own hands!',
    'Farmers are moving produce to town twice as fast on these upgraded feeder roads!',
    'Generations will drive over these bridges and remember who refused to let them crumble!',
    'Every village feels connected to the capital now. Real development leaves concrete behind!',
  ],
  historic_mandate: [
    'A mandate this loud echoes from Parliament all the way to the smallest cattle post!',
    'Voters rewarded delivery with a crushing majority — the whole nation stands behind you!',
    'Opposition rallies couldn’t match real trust at the ballot box. Pula!',
    'Decades of history made in a single election cycle. Lead boldly and stay humble!',
    'Even neutral elders said they’ve never seen a coalition this united behind one vision!',
    'Two terms of trust — Botswana spoke clearly and chose continuity!',
  ],
  clean_governance_streak: [
    'A full term with zero major scandals — our integrity is finally front-page news!',
    'Public funds went to clinics instead of hidden mansions. That is rare and precious!',
    'The Auditor General actually smiled this year! Clean hands build lasting trust!',
    'Young citizens believe in public service again because State House set the example!',
    'No secret jets, no brown envelopes, no midnight cover-ups — just honest governance!',
    'Respect to a government that let auditors read every receipt without blinking!',
  ],
};

const FAN_FB_COMMENTS: string[] = [
  'History books better start printing this chapter tonight! Pula!! 🇧🇼',
  'Finally results we can actually verify, not just speeches!',
  'Give credit where credit is due — leadership delivered big time!',
  'My whole family just shared this post! Keep pushing forward!',
  'Opposition pages went awfully quiet for twenty minutes after this dropped 😂',
];

const TROLL_FB_COMMENTS: string[] = [
  'Wait wait—let’s check the footnotes, surely the opposition deserves half the credit?!',
  'Nice headline, sure, but what about the pothole on my cousin’s side street? 👀',
  'We’ll give you 24 hours to celebrate before our spin team calls an emergency presser.',
  'Temporary luck! Totally global trends and definitely not your policy work... right? 😅',
  'Okay fine, even our caucus is quietly clapping—but don’t let it go to your head!',
];

const MILESTONE_REWARDS: Record<
  NationalMilestoneId,
  {
    approvalBonus: number;
    influenceBonus: number;
    followersBonus: number;
    trustBonus: number;
    title: string;
    kicker: string;
  }
> = {
  debt_free_nation: {
    approvalBonus: 14,
    influenceBonus: 12,
    followersBonus: 18500,
    trustBonus: 12,
    title: 'Debt-Free Nation',
    kicker: 'Historic Fiscal Triumph',
  },
  economic_boom: {
    approvalBonus: 11,
    influenceBonus: 10,
    followersBonus: 14200,
    trustBonus: 9,
    title: 'Economic Boom & Record Surplus',
    kicker: 'Golden Economy Milestone',
  },
  low_unemployment: {
    approvalBonus: 12,
    influenceBonus: 10,
    followersBonus: 15800,
    trustBonus: 11,
    title: 'Jobs Miracle & Poverty Cut',
    kicker: 'Prosperity Breakthrough',
  },
  infrastructure_legacy: {
    approvalBonus: 10,
    influenceBonus: 9,
    followersBonus: 12400,
    trustBonus: 10,
    title: 'Infrastructure Legacy',
    kicker: 'Nation Builder Award',
  },
  historic_mandate: {
    approvalBonus: 11,
    influenceBonus: 14,
    followersBonus: 21000,
    trustBonus: 10,
    title: 'Historic Mandate & Landslide',
    kicker: 'Constitutional Era',
  },
  clean_governance_streak: {
    approvalBonus: 12,
    influenceBonus: 11,
    followersBonus: 13600,
    trustBonus: 14,
    title: 'Clean Governance Streak',
    kicker: 'Integrity Hall of Honour',
  },
};

export interface MilestoneSpecSummary {
  id: NationalMilestoneId;
  title: string;
  requirementLabel: string;
}

export const NATIONAL_MILESTONE_CATALOG: MilestoneSpecSummary[] = [
  {
    id: 'debt_free_nation',
    title: 'Debt-Free Nation',
    requirementLabel: 'Clear national debt to $0M after holding sovereign debt (Min+/VP/Pres).',
  },
  {
    id: 'economic_boom',
    title: 'Economic Boom & Record Surplus',
    requirementLabel: 'Reach 6%+ GDP growth, or $2.5B+ reserves (treasury) with AA/AAA credit.',
  },
  {
    id: 'low_unemployment',
    title: 'Jobs Miracle & Poverty Cut',
    requirementLabel: 'Drive national unemployment down to 14.0% or lower.',
  },
  {
    id: 'infrastructure_legacy',
    title: 'Infrastructure Legacy',
    requirementLabel: 'Complete 4+ national projects, 3+ boreholes, or lift 3+ settlements to 65%+ dev.',
  },
  {
    id: 'historic_mandate',
    title: 'Historic Mandate & Landslide',
    requirementLabel: 'Hold 45+/67 Ruling seats, serve 2+ consecutive terms, or 10+ yrs as President.',
  },
  {
    id: 'clean_governance_streak',
    title: 'Clean Governance Streak',
    requirementLabel: 'Complete 5 consecutive executive years with zero major scandals or convictions.',
  },
];

function clamp(n: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, n));
}

function mkLog(
  age: number,
  year: number,
  category: LifeLogEntry['category'],
  headline: string,
  detail: string
): LifeLogEntry {
  return {
    id: `log_ms_${year}_${Math.random().toString(36).slice(2, 9)}`,
    age,
    year,
    category,
    headline,
    detail,
  };
}

export function createInitialMilestoneState(initialDebt: number): NationalMilestoneState {
  return {
    everInNationalDebt: initialDebt > 0,
    initialDebtSeen: Math.max(0, initialDebt),
    cleanExecutiveYears: 0,
    hadMajorScandalThisTerm: false,
    lastScandalYearSeen: null,
    consecutiveExecutiveTerms: 0,
    infraProjectsCompleted: 0,
    pendingCelebrationIds: [],
  };
}

export function ensureMilestoneState(state: GameState): NationalMilestoneState {
  const existing = state.milestoneState;
  const currentDebt = state.stateMetrics?.nationalDebt ?? 0;
  if (!existing) {
    return createInitialMilestoneState(Math.max(currentDebt, state.stateMetrics?.previousDebt ?? 0));
  }
  return {
    everInNationalDebt: existing.everInNationalDebt || currentDebt > 0,
    initialDebtSeen: Math.max(existing.initialDebtSeen ?? 0, currentDebt),
    cleanExecutiveYears: existing.cleanExecutiveYears ?? 0,
    hadMajorScandalThisTerm: existing.hadMajorScandalThisTerm ?? false,
    lastScandalYearSeen: existing.lastScandalYearSeen ?? null,
    consecutiveExecutiveTerms: existing.consecutiveExecutiveTerms ?? 0,
    infraProjectsCompleted: existing.infraProjectsCompleted ?? 0,
    pendingCelebrationIds: existing.pendingCelebrationIds ?? [],
  };
}

function pickFreshLines(
  pool: string[],
  historyKey: string,
  history: Record<string, string[]>,
  count: number,
  rng: MilestoneRng
): { lines: string[]; nextHistory: Record<string, string[]> } {
  const used = new Set(history[historyKey] ?? []);
  const available = pool.filter((line) => !used.has(line));
  const source = available.length >= count ? [...available] : [...pool];
  const chosen: string[] = [];
  const nextUsed = available.length >= count ? [...(history[historyKey] ?? [])] : [];

  for (let i = 0; i < count && source.length > 0; i++) {
    const idx = Math.floor(rng() * source.length);
    const [line] = source.splice(idx, 1);
    if (line) {
      chosen.push(line);
      nextUsed.push(line);
    }
  }
  return {
    lines: chosen,
    nextHistory: {
      ...history,
      [historyKey]: nextUsed.slice(-pool.length),
    },
  };
}

function buildCelebrationPost(
  state: GameState,
  milestone: NationalMilestoneRecord,
  rng: MilestoneRng
): FacebookPost {
  const fan1 = FAN_FB_COMMENTS[Math.floor(rng() * FAN_FB_COMMENTS.length)] ?? FAN_FB_COMMENTS[0];
  const fan2 = FAN_FB_COMMENTS[(Math.floor(rng() * FAN_FB_COMMENTS.length) + 1) % FAN_FB_COMMENTS.length] ?? FAN_FB_COMMENTS[1];
  const troll1 = TROLL_FB_COMMENTS[Math.floor(rng() * TROLL_FB_COMMENTS.length)] ?? TROLL_FB_COMMENTS[0];

  const comments: FacebookComment[] = [
    {
      id: `fbc_ms_${milestone.uid}_f1`,
      authorName: 'Mme Keitumetse Molefe',
      authorRole: 'Fan',
      text: fan1,
      sentiment: 'positive',
    },
    {
      id: `fbc_ms_${milestone.uid}_f2`,
      authorName: 'Gaborone Civic Watch',
      authorRole: 'Citizen',
      text: fan2,
      sentiment: 'positive',
    },
    {
      id: `fbc_ms_${milestone.uid}_t1`,
      authorName: 'Opposition War Room',
      authorRole: 'Rival',
      text: troll1,
      sentiment: 'snark',
    },
  ];

  const likes = Math.round(milestone.followersBonus * (0.45 + rng() * 0.25));
  const shares = Math.round(likes * (0.28 + rng() * 0.14));

  return {
    id: `fb_ms_${milestone.uid}`,
    category: 'politics',
    authorName: 'The State Breaking Desk',
    text: `🇧🇼 CELEBRATION IN BOTSWANA: Under ${milestone.officeTitle} ${state.playerName}, the nation has unlocked "${milestone.title}" (${milestone.statHighlight})! Streets from Francistown to Gaborone are buzzing while opposition spin doctors scramble to react. #Pula #${milestone.id.replace(/_/g, '')}`,
    year: state.year,
    timestamp: `${state.year} · TRENDING #1 NATIONWIDE`,
    likes,
    shares,
    followerDelta: milestone.followersBonus,
    influenceDelta: milestone.influenceBonus,
    boosted: true,
    comments,
  };
}

export function noteInfraProjectCompleted(state: GameState, count = 1): GameState {
  const ms = ensureMilestoneState(state);
  return {
    ...state,
    milestoneState: {
      ...ms,
      infraProjectsCompleted: ms.infraProjectsCompleted + count,
    },
  };
}

export function tickAnnualMilestoneCounters(
  state: GameState,
  opts?: { hadMajorScandal?: boolean; completedTerm?: boolean }
): GameState {
  const ms = ensureMilestoneState(state);
  const inExec = state.office >= 4 || Boolean(state.isVicePresident);
  const hadScandal =
    Boolean(opts?.hadMajorScandal) ||
    state.inPrisonYears > 0 ||
    state.crimeHeat >= 35 ||
    state.sealedIndictments > 0;

  let cleanExecutiveYears = ms.cleanExecutiveYears;
  let hadMajorScandalThisTerm = ms.hadMajorScandalThisTerm;
  let lastScandalYearSeen = ms.lastScandalYearSeen;
  let consecutiveExecutiveTerms = ms.consecutiveExecutiveTerms;

  if (hadScandal) {
    hadMajorScandalThisTerm = true;
    lastScandalYearSeen = state.year;
    cleanExecutiveYears = 0;
  } else if (inExec) {
    cleanExecutiveYears += 1;
  }

  if (opts?.completedTerm && inExec) {
    consecutiveExecutiveTerms += 1;
    hadMajorScandalThisTerm = false;
  }

  return {
    ...state,
    milestoneState: {
      ...ms,
      everInNationalDebt: ms.everInNationalDebt || state.stateMetrics.nationalDebt > 0,
      cleanExecutiveYears,
      hadMajorScandalThisTerm,
      lastScandalYearSeen,
      consecutiveExecutiveTerms,
    },
  };
}

export function evaluateAndUnlockNationalMilestones(
  state: GameState,
  rng: MilestoneRng = Math.random
): GameState {
  const msState = ensureMilestoneState(state);
  const existingMilestones = state.nationalMilestones ?? [];
  const unlockedIds = new Set(existingMilestones.map((m) => m.id));
  const inExecutiveOffice =
    state.office >= 4 || Boolean(state.isVicePresident);

  if (!inExecutiveOffice || state.inPrisonYears > 0) {
    if (!state.milestoneState) {
      return { ...state, milestoneState: msState };
    }
    return state;
  }

  const m = state.stateMetrics;
  const developedSettlements = (state.settlements ?? []).filter(
    (s) => s.development >= 65
  ).length;
  const boreholesBuilt = state.communityDevProjects?.boreholesBuilt ?? 0;
  const hasHighCredit = m.creditRating === 'AAA' || m.creditRating === 'AA';

  const candidates: { id: NationalMilestoneId; highlight: string; summary: string }[] = [];

  if (
    !unlockedIds.has('debt_free_nation') &&
    msState.everInNationalDebt &&
    m.nationalDebt <= 0
  ) {
    candidates.push({
      id: 'debt_free_nation',
      highlight: 'National Debt: $0M (100% Cleared)',
      summary: `Cleared Botswana's sovereign debt completely, leaving a Treasury balance of $${m.treasury.toLocaleString('en-US')}M and ${m.creditRating} credit standing.`,
    });
  }

  if (
    !unlockedIds.has('economic_boom') &&
    (m.gdpGrowthRate >= 6.0 || (m.treasury >= 2500 && hasHighCredit))
  ) {
    candidates.push({
      id: 'economic_boom',
      highlight:
        m.gdpGrowthRate >= 6.0
          ? `GDP Growth: +${m.gdpGrowthRate.toFixed(1)}% · Reserves: $${m.treasury.toLocaleString('en-US')}M`
          : `National Reserves: $${m.treasury.toLocaleString('en-US')}M (${m.creditRating})`,
      summary: `Steered Botswana into a historic economic expansion with booming GDP ($${m.gdp.toFixed(1)}B) and rock-solid sovereign reserves.`,
    });
  }

  if (!unlockedIds.has('low_unemployment') && m.unemploymentRate <= 14.0) {
    candidates.push({
      id: 'low_unemployment',
      highlight: `Unemployment Cut to ${m.unemploymentRate.toFixed(1)}%`,
      summary: `Slashed joblessness from 24.5% down to ${m.unemploymentRate.toFixed(1)}%, lifting thousands of households out of poverty across every district.`,
    });
  }

  if (
    !unlockedIds.has('infrastructure_legacy') &&
    (msState.infraProjectsCompleted >= 4 ||
      developedSettlements >= 3 ||
      boreholesBuilt >= 3)
  ) {
    candidates.push({
      id: 'infrastructure_legacy',
      highlight: `${Math.max(msState.infraProjectsCompleted, boreholesBuilt)} Projects · ${developedSettlements} Developed Hubs`,
      summary: `Delivered major national roads, boreholes, clinics, schools, and power upgrades transforming daily life across constituencies.`,
    });
  }

  if (
    !unlockedIds.has('historic_mandate') &&
    state.route === 'ruling' &&
    (m.rulingSeats >= 45 || msState.consecutiveExecutiveTerms >= 2 || state.yearsAsPresident >= 10)
  ) {
    const reason =
      m.rulingSeats >= 45
        ? `${m.rulingSeats}/${TOTAL_PARLIAMENT_SEATS} Seats (Supermajority)`
        : state.yearsAsPresident >= 10
        ? `${state.yearsAsPresident} Years Leading State House`
        : `${msState.consecutiveExecutiveTerms} Consecutive Successful Terms`;
    candidates.push({
      id: 'historic_mandate',
      highlight: reason,
      summary: `Secured an overwhelming national mandate above the ${PARLIAMENT_MAJORITY_SEATS}-seat majority line, cementing a defining political era.`,
    });
  }

  if (
    !unlockedIds.has('clean_governance_streak') &&
    msState.cleanExecutiveYears >= 5 &&
    !msState.hadMajorScandalThisTerm &&
    state.crimeHeat < 25 &&
    state.criminalRecord.length === 0
  ) {
    candidates.push({
      id: 'clean_governance_streak',
      highlight: `${msState.cleanExecutiveYears} Clean Executive Years`,
      summary: `Completed a full executive term with zero major scandals, zero convictions, and clean public audit books.`,
    });
  }

  if (candidates.length === 0) {
    if (!state.milestoneState) {
      return { ...state, milestoneState: msState };
    }
    return state;
  }

  let nextHistory = { ...(state.spokenDialogueHistory ?? {}) };
  let nextMilestones = [...existingMilestones];
  let nextPosts = [...(state.facebookPosts ?? [])];
  let nextLogs = [...state.logs];
  let totalApproval = 0;
  let totalInfluence = 0;
  let totalFollowers = 0;
  let totalTrust = 0;
  let nextState: GameState = state;
  const newlyUnlocked: NationalMilestoneRecord[] = [];
  const officeTitle = resolvePlayerOfficeTitle(state);

  for (const cand of candidates) {
    const reward = MILESTONE_REWARDS[cand.id];
    const picked = pickFreshLines(
      MILESTONE_BUBBLE_POOLS[cand.id],
      `milestone_${cand.id}`,
      nextHistory,
      3,
      rng
    );
    nextHistory = picked.nextHistory;

    const speakerStart = Math.floor(rng() * CITIZEN_SPEAKERS.length);
    const citizenBubbles: MilestoneCitizenBubble[] = picked.lines.map((line, i) => {
      const speaker = CITIZEN_SPEAKERS[(speakerStart + i * 3) % CITIZEN_SPEAKERS.length];
      return {
        id: `bub_${cand.id}_${state.year}_${i}`,
        speakerName: speaker.name,
        speakerRole: speaker.role,
        line,
      };
    });

    const record: NationalMilestoneRecord = {
      id: cand.id,
      uid: `ms_${cand.id}_g${state.generation}_${state.year}`,
      title: reward.title,
      kicker: reward.kicker,
      summary: cand.summary,
      statHighlight: cand.highlight,
      achievedYear: state.year,
      achievedAge: state.age,
      officeTitle,
      leaderName: state.playerName,
      generation: state.generation,
      approvalBonus: reward.approvalBonus,
      influenceBonus: reward.influenceBonus,
      followersBonus: reward.followersBonus,
      trustBonus: reward.trustBonus,
      citizenBubbles,
    };

    newlyUnlocked.push(record);
    nextMilestones = [record, ...nextMilestones];
    nextPosts = [buildCelebrationPost(nextState, record, rng), ...nextPosts].slice(0, 40);
    nextLogs = [
      mkLog(
        state.age,
        state.year,
        'victory',
        `MILESTONE: ${record.title} (${state.year})`,
        `${record.summary} (+${record.approvalBonus}% Approval, +${record.influenceBonus} Infl, +${record.followersBonus.toLocaleString('en-US')} Followers, +${record.trustBonus}% Trust)`
      ),
      ...nextLogs,
    ].slice(0, 80);

    totalApproval += reward.approvalBonus;
    totalInfluence += reward.influenceBonus;
    totalFollowers += reward.followersBonus;
    totalTrust += reward.trustBonus;

    nextState = publishChronicleArticle(nextState, {
      year: state.year,
      section: 'milestone',
      kicker: 'Historic Special Edition',
      headline: `BOTSWANA CELEBRATES: ${record.title} Under ${state.playerName}`,
      body: `${record.summary} Citizens erupted in celebration nationwide (${record.statHighlight}), sparking a #1 trending Facebook thread and boosting Approval by +${record.approvalBonus}% and public trust by +${record.trustBonus}%.`,
      isPlayerStory: true,
      isLead: true,
    });
  }

  const canOpenNow = nextState.activeModal.type === 'none';
  const queuedIds = canOpenNow
    ? newlyUnlocked.slice(1).map((m) => m.uid)
    : newlyUnlocked.map((m) => m.uid);

  return {
    ...nextState,
    spokenDialogueHistory: nextHistory,
    nationalMilestones: nextMilestones,
    facebookPosts: nextPosts,
    facebookFollowers: (nextState.facebookFollowers ?? nextState.following) + totalFollowers,
    following: nextState.following + totalFollowers,
    influence: clamp(nextState.influence + totalInfluence),
    homeWardTrust: clamp(nextState.homeWardTrust + totalTrust),
    stats: {
      ...nextState.stats,
      approval: clamp(nextState.stats.approval + totalApproval),
    },
    stateMetrics: {
      ...nextState.stateMetrics,
      rulingApproval: clamp(nextState.stateMetrics.rulingApproval + Math.round(totalTrust * 0.85)),
      oppositionTrust: clamp(nextState.stateMetrics.oppositionTrust + Math.round(totalTrust * 0.4)),
    },
    milestoneState: {
      ...msState,
      pendingCelebrationIds: [...msState.pendingCelebrationIds, ...queuedIds],
    },
    logs: nextLogs,
    unreadChronicle: (nextState.unreadChronicle ?? 0) + newlyUnlocked.length,
    activeModal: canOpenNow
      ? { type: 'national_milestone', milestone: newlyUnlocked[0] }
      : nextState.activeModal,
  };
}

export function dismissNationalMilestoneModal(state: GameState): GameState {
  const msState = ensureMilestoneState(state);
  if (msState.pendingCelebrationIds.length > 0) {
    const [nextUid, ...rest] = msState.pendingCelebrationIds;
    const found = (state.nationalMilestones ?? []).find((m) => m.uid === nextUid);
    if (found) {
      return {
        ...state,
        milestoneState: { ...msState, pendingCelebrationIds: rest },
        activeModal: { type: 'national_milestone', milestone: found },
      };
    }
    return {
      ...state,
      milestoneState: { ...msState, pendingCelebrationIds: rest },
      activeModal: { type: 'none' },
    };
  }
  return { ...state, activeModal: { type: 'none' } };
}

export function openNextQueuedMilestoneIfIdle(state: GameState): GameState {
  if (state.activeModal.type !== 'none') return state;
  const msState = state.milestoneState;
  if (!msState || msState.pendingCelebrationIds.length === 0) return state;
  const [nextUid, ...rest] = msState.pendingCelebrationIds;
  const found = (state.nationalMilestones ?? []).find((m) => m.uid === nextUid);
  if (!found) {
    return {
      ...state,
      milestoneState: { ...msState, pendingCelebrationIds: rest },
    };
  }
  return {
    ...state,
    milestoneState: { ...msState, pendingCelebrationIds: rest },
    activeModal: { type: 'national_milestone', milestone: found },
  };
}

export function inheritParentalMilestones(state: GameState): NationalMilestoneRecord[] {
  const inheritedPrior = state.parentalLegacyMilestones ?? [];
  const currentEarned = (state.nationalMilestones ?? []).map((m) => ({
    ...m,
    isParentalLegacy: true,
  }));
  return [...currentEarned, ...inheritedPrior].slice(0, 40);
}
