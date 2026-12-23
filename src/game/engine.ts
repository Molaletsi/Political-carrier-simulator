import {
  AFFAIR_NAMES,
  ANNUAL_HOUSE_RENT,
  BASIC_LIVING_UPKEEP,
  BUSINESS_CATALOG,
  COUNTRIES,
  createInitialPartyAssets,
  DEFAULT_BUDGET_ALLOCATIONS,
  FIRST_NAMES,
  GENERAL_ELECTION_CYCLE_YEARS,
  GENERAL_NAMES,
  HOME_VILLAGES,
  INITIAL_PARTY_SEATS,
  INITIAL_SETTLEMENTS,
  LAST_NAMES,
  LIFESTYLE_ASSETS,
  MINISTRY_LABELS,
  NPC_IDEOLOGIES,
  OFFICES,
  OPPOSITION_PORTFOLIOS,
  PARLIAMENT_MAJORITY_SEATS,
  PARTIES,
  PORTFOLIO_LABELS,
  PRESS_CONFERENCE_SCENARIOS,
  PRIMARY_CYCLE_YEARS,
  RUMOR_HANDLES,
  RULING_PORTFOLIOS,
  SECURITY_TIER_SPECS,
  SEEDED_NPCS,
  SPOUSE_OCCUPATIONS,
  TENDER_POOL,
  TOTAL_PARLIAMENT_SEATS,
  createEmptySponsoredParties,
} from './constants';
import {
  createInitialRivalTycoons,
  getActiveTenders,
  runAnnualBusinessEmpireTurn,
} from './businessEmpire';
import {
  generateAnnualChronicleEdition,
  generateInitialChronicle,
  isChronicleWorthyHeadline,
  publishChronicleArticle,
  rollPlayerLeak,
} from './chronicleSystem';
import {
  ageSocialPeopleYear,
  generateInitialPeople,
  generateInitialPools,
  getCitizensPool,
  getPoliticiansPool,
  getPopularityElectionBonusPct,
  isRestrictedFromRomance,
  rotatePeoplePoolsHalfYear,
  syncPeoplePools,
} from './peopleSystem';
import { processAnnualPrivateClientsTick } from './privateClients';
import {
  createInitialSoccerLeague,
  publishTitleStoryIfNotable,
  runAnnualSoccerSeason,
} from './soccerLeague';
import {
  deriveRoute,
  getPartyName,
  getPartyShort,
  normalizePartySeats,
  switchParty,
  syncSeatTotals,
} from './hardcoreSystems';
import {
  canUseCorporateLobbying,
  canUseForeignBacker,
  counterRival,
  getAnnualPartyDues,
  getDutiesForOffice,
  getRequiredDutiesTarget,
  getTierEarningCap,
  performOfficeDuty,
  replenishAnnualCitizenNeeds,
  resolveMatchingCitizenNeeds,
  runAnnualRivalTurns,
  seedInitialCitizenNeeds,
  seedInitialRivals,
  syncRivalsForTier,
} from './rebalanceSystems';
import {
  applyDormantJudgmentCashGarnishment,
  checkDormantJudgmentOnAssetPurchase,
  createLoanRecord,
  getActiveLoans,
  getNonTenderDebtTotal,
  logBankTransaction,
  OVERDRAFT_INTEREST_RATE,
  payAnyLoanDebt,
  processAnnualLoansAndEnforcement,
  takeUnderwrittenLoan,
} from './loanUnderwriting';
import {
  createNpcBorrowRequestCall,
  processAnnualAllyLoans,
  processAnnualNpcReceivables,
} from './allyLoans';
import {
  advanceTradeCourseYear,
  generateTradeHustleGigs,
} from './tradesAndHustles';
import { processAnnualBusinessOperations } from './businessOperations';
import {
  advanceStudyYear,
  canManagePartyAndCabinet,
  evaluateMinisterQualification,
  isActiveInPolitics,
  runAnnualRebelTurn,
} from './realismSystems';
import {
  createInitialDistricts,
  generateGrievances,
  runAnnualRivalDistrictPoaching,
} from './expandedSystems';
import {
  createInitialPartyStructures,
  generateMemberTreasuryRequests,
  getPrimaryWindowStatus,
  isDefendingIncumbentSeat,
  isPlaceholderVpName,
  isPlayerLeaderOfParty,
  isPlayerVicePresident,
  launchSeatPrimary,
  resolvePlayerOfficeTitle,
  runAnnualIncumbentPrimaryChallengeTick,
  runAnnualTreasurerTurn,
  syncPoliticalRolesAndTitles,
} from './partyStructures';
import {
  NATIONAL_MILESTONE_CATALOG,
  createInitialMilestoneState,
  dismissNationalMilestoneModal,
  ensureMilestoneState,
  evaluateAndUnlockNationalMilestones,
  inheritParentalMilestones,
  noteInfraProjectCompleted,
  openNextQueuedMilestoneIfIdle,
  tickAnnualMilestoneCounters,
} from './milestonesSystem';
import {
  buildRankScopedNeedsForState,
  computeCampaignEffortBonus,
  computePopulationElectionThresholds,
  contestedTierToOfficeId,
  ensureWardCampaignState,
  formatRankLabel,
  getActiveContestStandings,
  getActiveContestedOffice,
  getActiveNominationOffice,
  getEffectiveCampaignTier,
  getGeneralElectionNominationFee,
  getRigBallotParameters,
  officeIdToContestedTier,
  runAnnualSabotageTick,
  updateLocalRivalsSupportTick,
} from './wardCampaign';
import {
  advanceMultiCourseStudyYear,
  generateJobVacancies,
} from './civicSystems';
import {
  createGeneralElectionTally,
  createProtestCrisis,
  finalizeGeneralElectionTally,
  maybeCreatePoliticalScandal,
} from './parliamentAndSecurity';
import {
  getWorkContactPoliticalBonus,
  maybeCreateWorkplaceEvent,
  processAnnualWorkplaceTurn,
} from './workplaceSystems';
import {
  NO_HOME_CHILD_NOTICE,
  canHaveChildNow,
  canUpgradeHomeSecurityNow,
  getEffectivePersonalProtectionPct,
  getHousingBillingSummary,
  getHousingSpec,
  getOwnedHousingIds,
  syncOfficialResidence,
} from './housingSystems';
import { inferNpcGender } from './avatarTraits';
import { advanceForceCourseTrainingHalfYear, processAnnualForceTurn } from './forceCareers';
import { getShowroomBillingSummary } from './showroomAssets';
import type {
  ActiveDilemma,
  BillEffectId,
  BlackmailDemand,
  Child,
  CitizenPath,
  ContestStandingRow,
  ContestedOfficeTier,
  CountrySpec,
  CreditRating,
  DeathSummary,
  ElectionPreview,
  ElectionRiggingChallenge,
  ElectionTactic,
  ForeignLeakState,
  GameState,
  GeneralElectionPerformanceBreakdown,
  InvestorOffer,
  LifeLogEntry,
  LogCategory,
  MinistryId,
  NoConfidenceState,
  NpcCharacter,
  NpcGender,
  NpcMood,
  NpcRole,
  OfficeId,
  OfficeSpec,
  ParliamentTactic,
  PartyId,
  PendingBill,
  PortfolioSlot,
  PressConferenceScenario,
  RouteType,
  RumorItem,
  SchoolAllowanceTier,
  SecurityTier,
  TaxRateTier,
  WardNode,
} from '../types/game';

export type Rng = () => number;

export function clamp(val: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(val)));
}

let logSeq = 1;
export function makeLog(
  age: number,
  year: number,
  category: LogCategory,
  headline: string,
  detail: string
): LifeLogEntry {
  logSeq += 1;
  return {
    id: `${year}-${age}-${logSeq}-${Math.random().toString(36).slice(2, 7)}`,
    age,
    year,
    category,
    headline,
    detail,
  };
}

export function pickRandom<T>(arr: readonly T[], rng: Rng = Math.random): T {
  return arr[Math.floor(rng() * arr.length)];
}

export function formatMoney(amount: number): string {
  const sign = amount < 0 ? '-' : '';
  const abs = Math.abs(Math.round(amount));
  return `${sign}$${abs.toLocaleString('en-US')}`;
}

export function getOfficeTitle(office: OfficeId, route: RouteType): string {
  const spec = OFFICES[office];
  if (route === 'ruling') return spec.rulingTitle;
  if (route === 'opposition') return spec.oppositionTitle;
  return spec.independentTitle;
}

export function getRouteLabel(route: RouteType): string {
  if (route === 'ruling') return 'Ruling Party';
  if (route === 'opposition') return 'Opposition';
  return 'Independent';
}

function deriveMood(npc: Pick<NpcCharacter, 'loyalty' | 'bitter' | 'isPlotting'>): NpcMood {
  if (npc.isPlotting) return 'Plotting';
  if (npc.bitter || npc.loyalty < 35) return 'Bitter';
  if (npc.loyalty >= 68) return 'Loyal';
  if (npc.loyalty < 48) return 'Ambivalent';
  return 'Neutral';
}

export function makeRumor(
  year: number,
  text: string,
  sentiment: 'positive' | 'snark' | 'scandal' = 'snark',
  rng: Rng = Math.random
): RumorItem {
  logSeq += 1;
  const useWa = rng() < 0.55;
  return {
    id: `rumor-${year}-${logSeq}-${Math.floor(rng() * 9999)}`,
    handle: useWa
      ? pickRandom(RUMOR_HANDLES.whatsapp, rng)
      : pickRandom(RUMOR_HANDLES.social, rng),
    channel: useWa ? 'WhatsApp Group' : 'CivicPulse',
    text,
    sentiment,
    year,
  };
}

export function computeCreditRating(
  debtToGdpPct: number,
  inflation: number,
  defaulted: boolean
): { rating: CreditRating; interestRate: number } {
  if (defaulted) return { rating: 'Junk', interestRate: 14.5 };
  if (debtToGdpPct <= 22 && inflation <= 5.5) return { rating: 'AAA', interestRate: 3.4 };
  if (debtToGdpPct <= 38 && inflation <= 8) return { rating: 'AA', interestRate: 4.5 };
  if (debtToGdpPct <= 58 && inflation <= 11) return { rating: 'BBB', interestRate: 6.2 };
  if (debtToGdpPct <= 82 && inflation <= 16) return { rating: 'BB', interestRate: 8.6 };
  if (debtToGdpPct <= 115) return { rating: 'B', interestRate: 11.4 };
  return { rating: 'Junk', interestRate: 14.5 };
}

export function createInitialWards(
  homeWard: string,
  route: RouteType,
  constituencyPopulation?: number
): WardNode[] {
  const baseLoyal = route === 'opposition' ? 56 : 58;
  const templates = [
    { id: 'w_home', name: homeWard, loyaltyPct: baseLoyal, share: 0.16, defaultPop: 9800, mood: 'Expectant & vocal' },
    { id: 'w_central', name: 'Central Kgotla', loyaltyPct: 51, share: 0.2, defaultPop: 12600, mood: 'Swing elders & traders' },
    { id: 'w_river', name: 'Riverside North', loyaltyPct: 64, share: 0.13, defaultPop: 7900, mood: 'Wants tarred roads' },
    { id: 'w_market', name: 'Transit Market', loyaltyPct: 44, share: 0.22, defaultPop: 14300, mood: 'Angry over fuel prices' },
    { id: 'w_ind', name: 'Industrial Block', loyaltyPct: 37, share: 0.17, defaultPop: 11700, mood: 'Unions demanding wages' },
    { id: 'w_barrack', name: 'Garrison Edge', loyaltyPct: 59, share: 0.12, defaultPop: 7400, mood: 'Security families' },
  ];
  const totalPop = constituencyPopulation && constituencyPopulation > 0 ? Math.round(constituencyPopulation) : 0;
  let remaining = totalPop;
  return templates.map((t, idx) => {
    const population =
      totalPop > 0
        ? idx === templates.length - 1
          ? Math.max(1200, remaining)
          : Math.max(1200, Math.round(totalPop * t.share))
        : t.defaultPop;
    if (totalPop > 0) remaining -= population;
    const voters = Math.round(population * 0.65);
    return {
      id: t.id,
      name: t.name,
      loyaltyPct: t.loyaltyPct,
      population,
      voters,
      mood: t.mood,
      leaderBribed: false,
    };
  });
}

export function createInitialPersonnelPool(): NpcCharacter[] {
  return SEEDED_NPCS.map((s) => ({
    ...s,
    bitter: false,
    plotDiscovered: false,
    intelBought: false,
    alive: true,
    retired: false,
    mood: deriveMood({ loyalty: s.loyalty, bitter: false, isPlotting: s.isPlotting }),
  }));
}

function generateRisingStarNpc(year: number, index: number, rng: Rng): NpcCharacter {
  const first = pickRandom(FIRST_NAMES, rng);
  const last = pickRandom(LAST_NAMES, rng);
  const roles: NpcRole[] = ['MP', 'Strategist', 'General', 'Intel', 'Police', 'Tycoon'];
  const role = pickRandom(roles, rng);
  const parties: Exclude<PartyId, 'CUSTOM'>[] = ['BDP', 'BNF', 'BCP', 'AP', 'IND'];
  const partyId = pickRandom(parties, rng);
  const faction: RouteType =
    partyId === 'IND' ? 'independent' : partyId === 'BDP' ? 'ruling' : 'opposition';
  const loyalty = clamp(42 + Math.floor(rng() * 30));
  const prefix = role === 'MP' ? 'MP ' : role === 'General' ? 'Col. ' : '';

  return {
    id: `npc_gen_${year}_${index}_${Math.floor(rng() * 999)}`,
    name: `${prefix}${first} ${last}`,
    age: 26 + Math.floor(rng() * 14),
    role,
    faction,
    partyId,
    loyalty,
    competence: clamp(55 + Math.floor(rng() * 34)),
    integrity: clamp(40 + Math.floor(rng() * 48)),
    popularity: clamp(45 + Math.floor(rng() * 36)),
    ideology: pickRandom(NPC_IDEOLOGIES, rng),
    mood: deriveMood({ loyalty, bitter: false, isPlotting: false }),
    portfolio: 'None',
    bitter: false,
    isFriend: false,
    isPlotting: false,
    plotDiscovered: false,
    intelBought: false,
    thought: 'Rising newcomer looking for a senior political mentor.',
    alive: true,
    retired: false,
  };
}

export function createInitialGameState(params: {
  playerName: string;
  playerGender?: NpcGender;
  countryId: string;
  homeVillageId?: string;
  homeWard?: string;
  route?: RouteType;
  partyId?: Exclude<PartyId, 'CUSTOM'>;
  startingPath?: CitizenPath;
  rng?: Rng;
}): GameState {
  const rng = params.rng ?? Math.random;
  const country: CountrySpec =
    COUNTRIES.find((c) => c.id === params.countryId) ?? COUNTRIES[0];
  const origin =
    HOME_VILLAGES.find((v) => v.id === params.homeVillageId) ?? HOME_VILLAGES[0];
  const cleanName = params.playerName.trim() || 'Thabo Mokoena';
  const cleanWard = params.homeWard?.trim() || origin.defaultWard;

  const rulingPartyId: PartyId = 'BDP';
  const playerPartyId: Exclude<PartyId, 'CUSTOM'> =
    params.partyId ??
    (params.route === 'opposition'
      ? 'BNF'
      : params.route === 'independent'
      ? 'IND'
      : 'BDP');
  const route = deriveRoute(playerPartyId, rulingPartyId);
  const partySpec = PARTIES[playerPartyId];

  const startApproval = partySpec.startApproval;
  const startIntegrity = partySpec.startIntegrity;
  const startSmarts = clamp(partySpec.startSmarts + Math.floor(rng() * 8) - 2);
  const startLoyalty = partySpec.startLoyalty;
  const startCash = partySpec.startCash;

  const debtPct = (country.initialDebt / (country.initialGdp * 1000)) * 100;
  const credit = computeCreditRating(debtPct, 7.4, false);
  const seatSummary = syncSeatTotals(INITIAL_PARTY_SEATS, rulingPartyId);
  const initialNeeds = seedInitialCitizenNeeds(origin.name, cleanWard, 2026, rng);
  const initialRivals = seedInitialRivals(playerPartyId, 2026, rng, {
    homeWard: cleanWard,
    homeVillage: origin.name,
  });
  const initialPersonnel = createInitialPersonnelPool();
  const initialPartyStructures = createInitialPartyStructures(initialPersonnel, rng);
  const initialTreasuryRequests = generateMemberTreasuryRequests(2026, playerPartyId, rng);
  const initialTenders = getActiveTenders(TENDER_POOL, rng, { year: 2026 });

  const state: GameState = {
    screen: 'playing',
    playerName: cleanName,
    playerGender:
      params.playerGender === 'male' || params.playerGender === 'female'
        ? params.playerGender
        : inferNpcGender(cleanName),
    avatarSeed: Math.floor(rng() * 1000),
    country,
    homeVillage: origin.name,
    homeWard: cleanWard,
    homeWardTrust: playerPartyId === 'BDP' ? 34 : 30,
    route,
    playerPartyId,
    customParty: null,
    office: 0,
    highestOffice: 0,
    yearsInCurrentOffice: 0,
    ministry: null,
    ministryWorkDoneThisYear: false,
    isPartyLeader: false,
    age: 18,
    year: 2026,
    nextPrimaryYear: 2030,
    nextGeneralElectionYear: 2034,
    lastGeneralElectionYear: 2026,
    lastPrimaryAlertYear: null,
    lastGeneralNextYearAlertYear: null,
    generation: 1,
    bankBalance: startCash,
    bankDebt: 0,
    loans: [],
    frozenFunds: 0,
    crimeHeat: 0,
    personalSecurityTier: 0,
    stateGuardBeefedUp: false,
    pressConferenceUsedThisYear: false,
    stats: {
      approval: startApproval,
      integrity: startIntegrity,
      smarts: startSmarts,
      loyalty: startLoyalty,
    },
    stateMetrics: {
      gdp: country.initialGdp,
      previousGdp: country.initialGdp,
      gdpGrowthRate: 2.0,
      treasury: country.initialTreasury,
      previousTreasury: country.initialTreasury,
      nationalDebt: country.initialDebt,
      previousDebt: country.initialDebt,
      interestRate: credit.interestRate,
      creditRating: credit.rating,
      taxRate: 'balanced',
      stateEnterprises: 'mixed',
      austerityActive: false,
      sovereignDefaulted: false,
      militaryStrength: 55,
      policeStrength: 52,
      armyPayTier: 'standard',
      policePayTier: 'standard',
      oppositionTrust: 45,
      rulingApproval: 52,
      unemploymentRate: 24.5,
      previousUnemployment: 24.5,
      inflationRate: 7.4,
      previousInflation: 7.4,
      minimumWage: 250,
      schoolAllowance: 'basic',
      onePartyState: false,
      sanctionsActive: false,
      coalitionFormed: false,
      rulingPartyId,
      ...seatSummary,
      partyUnity: 66,
      governmentShutdown: false,
      budgetAllocations: { ...DEFAULT_BUDGET_ALLOCATIONS },
      budgetSubmittedThisYear: false,
      resourceDealGdpPenalty: 0,
    },
    settlements: INITIAL_SETTLEMENTS.map((s) => ({ ...s })),
    wards: createInitialWards(
      cleanWard,
      route,
      INITIAL_SETTLEMENTS.find((s) => s.id === origin.id)?.population
    ),
    personnel: initialPersonnel,
    ownedAssets: [],
    militaryEscortActive: false,
    businesses: [],
    sealedIndictments: 0,
    yearsAsPresident: 0,
    inPrisonYears: 0,
    hasAffair: false,
    affairPartner: null,
    spouse: null,
    children: [],
    actionPoints: 3,
    maxActionPoints: 3,
    isVicePresident: false,
    milestoneState: createInitialMilestoneState(country.initialDebt),
    nationalMilestones: [],
    parentalLegacyMilestones: [],
    logs:
      params.startingPath === 'politics'
        ? [
            makeLog(
              18,
              2026,
              'career',
              `Entered Politics with ${partySpec.shortName} in ${cleanWard}, ${origin.name}`,
              `Entered ${country.name} politics on the ${partySpec.fullName} ticket with ${formatMoney(startCash)}. Serve full terms and build ${cleanWard} trust to climb.`
            ),
          ]
        : [
            makeLog(
              18,
              2026,
              'career',
              `Started Adult Life in ${origin.name}`,
              `Began as an Ordinary Citizen with ${formatMoney(startCash)}. Study, work, build businesses, or risk the underworld before stepping into politics.`
            ),
            makeLog(
              18,
              2026,
              'news',
              `National Brief: ${country.name} 2026 Outlook`,
              `BDP holds the majority in Parliament as BNF, BCP, and AP debate youth jobs, diamond royalties, and inflation.`
            ),
          ],
    rumors:
      params.startingPath === 'politics'
        ? [
            ...initialNeeds.rumors,
            makeRumor(
              2026,
              `Someone spotted ${cleanName} handing out ${partySpec.shortName} flyers outside ${origin.name} bus rank before dawn.`,
              'snark',
              rng
            ),
            makeRumor(
              2026,
              `Word in ${cleanWard} is politicians only drive down the gravel road when TV cameras follow.`,
              'snark',
              rng
            ),
          ]
        : [
            makeRumor(
              2026,
              `NATIONAL NEWS: BDP leadership prepares the 2026 infrastructure budget while BNF and BCP push for wage relief.`,
              'snark',
              rng
            ),
            makeRumor(
              2026,
              `NATIONAL NEWS: Alliance for Progressives (AP) demands tighter audits on state tenders.`,
              'snark',
              rng
            ),
          ],
    rebel: {
      active: false,
      strength: 0,
      loyalty: 55,
      sabotageCount: 0,
      molesSuspected: false,
      undergroundFunds: 0,
      efficiency: 15,
      campSecurity: 15,
      bribedGeneral: false,
      bribedIntel: false,
      bribedBorder: false,
      discoveryRisk: 0,
      annualUpkeep: 0,
    },
    foreignExposure: 0,
    ngoCleanPactActive: false,
    formerPartyWarYears: 0,
    formerPartyId: null,
    treasonWarrantActive: false,
    auditFreezeYears: 0,
    activeModal: { type: 'none' },
    deathSummary: null,
    legitimacyCrisisPending: false,
    influence: 8,
    following: 120,
    deliveriesCompleted: 0,
    dutiesDoneThisYear: [],
    citizenNeeds: initialNeeds.needs,
    rivals: initialRivals,
    unansweredComplaints: 0,
    annualDuesPaid: 0,
    citizenPath: params.startingPath ?? 'education',
    degree: null,
    studyingField: null,
    inSchoolYears: 0,
    job: null,
    criminalRecord: [],
    creditScore: 650,
    nameRecognition: 0,
    draftedTeamIds: [],
    missedDebtYears: 0,
    halfYear: 0,
    enteredPolitics: params.startingPath === 'politics',
    ministerQualified: true,
    districts: createInitialDistricts(),
    grievances: generateGrievances(2026, cleanWard, 2, rng, {
      office: 0,
      inPolitics: params.startingPath === 'politics',
      ownsBusiness: false,
      bankBalance: startCash,
      hasPartySupport: false,
      playerPartyId,
    }),
    brokenPromises: 0,
    partyAssets: createInitialPartyAssets(),
    unreadChronicle: params.startingPath === 'politics' ? 1 : 2,
    unreadWhatsApp: 2,
    mutiVisits: 0,
    mutiLuckBonus: 0,
    mutiCoupShieldYears: 0,
    mutiExposedCount: 0,
    tenderMutiActive: false,
    tenderMutiBonus: 0,
    companies: [],
    activeCompanyId: null,
    activeTenders: initialTenders,
    closedTenderIds: [],
    recentTenderIds: initialTenders.map((t) => t.templateId ?? t.id),
    pendingTenders: [],
    sponsoredParties: createEmptySponsoredParties(),
    sponsorHedgingExposed: false,
    lastKnownRulingPartyId: rulingPartyId,
    rivalTycoons: createInitialRivalTycoons(),
    totalTendersWon: 0,
    totalTendersExposed: 0,
    partyStructures: initialPartyStructures,
    playerPartyRole: null,
    treasuryRequests: initialTreasuryRequests,
    treasurerEmbezzledTotal: 0,
    primaryWonForOffice: null,
    primaryNominationSeat: null,
    primaryBlockedOffice: null,
    activeContestedOffice: null,
    earnedQualifications: [],
    activeCourse: null,
    hasDoctorate: false,
    totalWorkExperienceYears: 0,
    jobVacancies: generateJobVacancies(2026, rng),
    partyMemberships: {
      BDP: params.startingPath === 'politics' && playerPartyId === 'BDP' ? 'member' : 'none',
      BNF: params.startingPath === 'politics' && playerPartyId === 'BNF' ? 'member' : 'none',
      BCP: params.startingPath === 'politics' && playerPartyId === 'BCP' ? 'member' : 'none',
      AP: params.startingPath === 'politics' && playerPartyId === 'AP' ? 'member' : 'none',
      IND: 'member',
      CUSTOM: 'member',
    },
    membershipCooldownUntilYear: {},
    eldersGoodwill: 35,
    primaryBackingBonus: 0,
    communityDevProjects: {
      musicShows: 0,
      foodMedicineDrives: 0,
      boreholesBuilt: 0,
    },
    isRentingHouse: false,
    annualRentCost: ANNUAL_HOUSE_RENT,
    rentArrears: 0,
    rentedHousingId: null,
    ownedHousingIds: [],
    inheritedHousingIds: [],
    inheritedAssetIds: [],
    rentedOutHousingIds: [],
    primaryHousingId: null,
    officialResidence: 'none',
    housingNotice: null,
    sectorExperienceYears: {},
    jobContacts: [],
    bannedFromGovJobs: false,
    health: 88,
    ...(() => {
      const pools = generateInitialPools(origin.name, rng, 2026, false);
      return {
        citizens: pools.citizens,
        politicians: pools.politicians,
        people: pools.people,
      };
    })(),
    popularityScore: 14,
    pressTies: 22,
    editorBribedYears: 0,
    chronicleArticles: [],
    soccerLeague: createInitialSoccerLeague(2026, rng),
    teamSponsorships: [],
    leagueSponsorship: null,
    phoneContacts: [],
    whatsappThreads: {},
    facebookPosts: [],
    facebookFollowers: 150,
    phoneCallLog: [],
    mutedWhatsAppGroups: false,
    activeAffairs: [],
    harassmentReportedCount: 0,
    earnedTrades: [],
    activeTradeCourse: null,
    hustleGigs: [],
    hustleGigsDoneThisHalf: 0,
    hustleRepeatClients: 0,
    stress: 10,
    businessOperations: {},
    npcLoanReceivables: [],
    lenderDefaultHistory: {},
    betrayedSpouseGrudges: {},
    activeLawyerTier: 'none',
    forceCareer: null,
  };
  const seededCampaign = ensureWardCampaignState(
    { ...state, activeCampaignTier: 'vdc' },
    rng
  );
  const stateWithCampaign: GameState = {
    ...state,
    activeCampaignTier: 'vdc',
    wardCampaign: seededCampaign,
    rankScopedNeeds: buildRankScopedNeedsForState(state),
    leadershipSabotage: null,
  };
  const withNews = {
    ...stateWithCampaign,
    chronicleArticles: generateInitialChronicle(stateWithCampaign, rng),
  };
  return syncOfficialResidence(withNews, syncPoliticalRolesAndTitles(withNews, rng));
}

export interface EligibilityResult {
  eligible: boolean;
  reasons: string[];
  nextOffice: OfficeSpec | null;
}

export function checkOfficeEligibility(state: GameState): EligibilityResult {
  if (state.office >= 6) {
    return { eligible: false, reasons: ['Already Head of State'], nextOffice: null };
  }
  if (state.office >= 3) {
    return {
      eligible: false,
      reasons:
        state.playerPartyId === 'IND'
          ? [
              'Independent candidates can only contest VDC Member, Ward Councillor, and MP. Join a political party to pursue Party Leadership, Vice President, President, or Leader of the Opposition.',
            ]
          : [
              'Direct public ballots end at MP — advance via Cabinet Lobbying (Tier 4), Party VP / Leader of the Opposition (Tier 5), or General Election as Party President (Tier 6).',
            ],
      nextOffice: null,
    };
  }
  const nextId = (state.office + 1) as OfficeId;
  const spec = OFFICES[nextId];
  const currentSpec = OFFICES[state.office];
  const reasons: string[] = [];

  if (state.inPrisonYears > 0) {
    reasons.push(`Incarcerated (${state.inPrisonYears} yr left)`);
  }
  if (state.treasonWarrantActive) {
    reasons.push('Active Treason Warrant blocks candidacy');
  }
  if (state.stateMetrics.onePartyState && state.route !== 'ruling') {
    reasons.push('One-Party State bans opposition bids (use Rebel HQ)');
  }
  if (state.yearsInCurrentOffice < currentSpec.minTermYears) {
    reasons.push(
      `Serve full term (${state.yearsInCurrentOffice}/${currentSpec.minTermYears} yr in seat)`
    );
  }
  if (state.age < spec.minAge) {
    reasons.push(`Age ${spec.minAge}+ required`);
  }
  if (state.stats.approval < spec.minApproval) {
    reasons.push(`Approval ${spec.minApproval}%+ required`);
  }
  if (state.homeWardTrust < spec.minWardTrust) {
    reasons.push(`${state.homeWard} Trust ${spec.minWardTrust}%+ required`);
  }
  if (state.bankBalance < spec.minCost) {
    reasons.push(`War chest ${formatMoney(spec.minCost)} required`);
  }
  if (state.stats.loyalty < spec.minBacking) {
    reasons.push(`Backing ${spec.minBacking}%+ required`);
  }
  if (state.influence < spec.minInfluence) {
    reasons.push(`Influence ${spec.minInfluence}+ required`);
  }
  if (state.following < spec.minFollowing) {
    reasons.push(
      `Grassroots Following ${spec.minFollowing.toLocaleString('en-US')}+ required`
    );
  }
  if (state.deliveriesCompleted < spec.minDeliveries) {
    reasons.push(
      `Prove ${spec.minDeliveries}+ real deliveries (${state.deliveriesCompleted}/${spec.minDeliveries})`
    );
  }
  if (
    state.playerPartyId !== 'IND' &&
    state.playerPartyId !== 'CUSTOM' &&
    state.office >= 2 &&
    state.stats.loyalty < 45
  ) {
    reasons.push('Party elders vetoed nomination (Loyalty 45%+)');
  }
  if (
    nextId === 6 &&
    state.route !== 'ruling' &&
    !state.stateMetrics.coalitionFormed
  ) {
    reasons.push('Sign Coalition Pact first');
  }

  return {
    eligible: reasons.length === 0,
    reasons,
    nextOffice: spec,
  };
}

export function switchRoute(state: GameState, newRoute: RouteType): GameState {
  const targetPartyId: PartyId =
    newRoute === 'independent'
      ? 'IND'
      : newRoute === 'ruling'
      ? state.stateMetrics.rulingPartyId
      : state.stateMetrics.rulingPartyId === 'BNF'
      ? 'BCP'
      : 'BNF';
  return switchParty(state, targetPartyId);
}

// --- HOME VILLAGE & WARD GRASSROOTS ---
export function attendKgotlaTownHall(state: GameState): GameState {
  if (state.inPrisonYears > 0 || state.actionPoints <= 0) return state;
  const cost = 450 + state.office * 450;
  if (state.bankBalance < cost) return state;

  const swing = 600 + state.office * 300;
  const favorRuling = state.route !== 'opposition';
  const needRes = resolveMatchingCitizenNeeds(
    state,
    ['land', 'corruption', 'water'],
    state.homeWard,
    2
  );

  return {
    ...state,
    actionPoints: state.actionPoints - 1,
    bankBalance: state.bankBalance - cost,
    homeWardTrust: clamp(state.homeWardTrust + 10),
    influence: clamp(state.influence + 2 + needRes.influenceDelta),
    following: state.following + 45 + needRes.followingDelta,
    deliveriesCompleted: state.deliveriesCompleted + (needRes.matched ? 1 : 0),
    citizenNeeds: needRes.citizenNeeds,
    unansweredComplaints: Math.max(
      0,
      state.unansweredComplaints + needRes.unansweredDelta
    ),
    stats: {
      ...state.stats,
      approval: clamp(state.stats.approval + needRes.approvalDelta),
      integrity: clamp(state.stats.integrity + 2 + needRes.integrityDelta),
    },
    settlements: state.settlements.map((s) =>
      s.name.toLowerCase().includes(state.homeVillage.toLowerCase())
        ? {
            ...s,
            loyalists: favorRuling
              ? s.loyalists + swing
              : Math.max(0, s.loyalists - Math.round(swing * 0.5)),
            opposition: favorRuling
              ? Math.max(0, s.opposition - Math.round(swing * 0.5))
              : s.opposition + swing,
          }
        : s
    ),
    rumors: needRes.rumor
      ? [needRes.rumor, ...state.rumors].slice(0, 24)
      : state.rumors,
    logs: [
      ...(needRes.log ? [needRes.log] : []),
      makeLog(
        state.age,
        state.year,
        'career',
        `Held Kgotla Town Hall in ${state.homeWard}, ${state.homeVillage}`,
        `Listened to elders and youth for ${formatMoney(cost)}. Home Ward Trust +10%, Approval ${needRes.approvalDelta >= 0 ? '+' : ''}${needRes.approvalDelta}%.`
      ),
      ...state.logs,
    ],
  };
}

export function donateToHomeVillage(
  state: GameState,
  tier: 'clinic' | 'scholarship'
): GameState {
  if (state.inPrisonYears > 0 || state.actionPoints <= 0) return state;
  const cost = tier === 'clinic' ? 3500 : 12000;
  if (state.bankBalance < cost) return state;

  const trustGain = tier === 'clinic' ? 12 : 22;
  const baseAppGain = tier === 'clinic' ? 3 : 5;
  const needRes = resolveMatchingCitizenNeeds(
    state,
    tier === 'clinic' ? ['medicine', 'water'] : ['teachers', 'youth_jobs', 'food'],
    state.homeVillage,
    baseAppGain
  );

  return {
    ...state,
    actionPoints: state.actionPoints - 1,
    bankBalance: state.bankBalance - cost,
    homeWardTrust: clamp(state.homeWardTrust + trustGain + needRes.wardTrustDelta),
    influence: clamp(state.influence + (tier === 'clinic' ? 3 : 5) + needRes.influenceDelta),
    following: state.following + (tier === 'clinic' ? 120 : 280) + needRes.followingDelta,
    deliveriesCompleted: state.deliveriesCompleted + 1,
    citizenNeeds: needRes.citizenNeeds,
    unansweredComplaints: Math.max(
      0,
      state.unansweredComplaints + needRes.unansweredDelta
    ),
    stats: {
      ...state.stats,
      approval: clamp(state.stats.approval + needRes.approvalDelta),
      integrity: clamp(state.stats.integrity + 3 + needRes.integrityDelta),
    },
    settlements: state.settlements.map((s) =>
      s.name.toLowerCase().includes(state.homeVillage.toLowerCase())
        ? { ...s, development: clamp(s.development + (tier === 'clinic' ? 4 : 8)) }
        : s
    ),
    rumors: needRes.rumor
      ? [needRes.rumor, ...state.rumors].slice(0, 24)
      : state.rumors,
    logs: [
      ...(needRes.log ? [needRes.log] : []),
      makeLog(
        state.age,
        state.year,
        'victory',
        `Donated ${formatMoney(cost)} to ${state.homeVillage} ${
          tier === 'clinic' ? 'Clinic Supplies' : 'Youth Scholarships'
        }`,
        `Local families rallied behind you (+${trustGain}% Ward Trust, Approval ${needRes.approvalDelta >= 0 ? '+' : ''}${needRes.approvalDelta}%).`
      ),
      ...state.logs,
    ],
  };
}

// --- PERSONAL ASSETS & STATUS SPENDING ---
export function buyLifestyleAsset(state: GameState, assetId: string): GameState {
  if (state.inPrisonYears > 0 || state.actionPoints <= 0) return state;
  if (state.ownedAssets.includes(assetId)) return state;
  const spec = LIFESTYLE_ASSETS.find((a) => a.id === assetId);
  if (!spec || state.bankBalance < spec.cost) return state;

  const boughtHome = assetId === 'asset_townhouse' || assetId === 'asset_estate';
  const mappedHomeId =
    assetId === 'asset_townhouse'
      ? ('house_townhouse' as const)
      : assetId === 'asset_estate'
      ? ('house_mansion' as const)
      : null;
  const prevOwnedHomes = getOwnedHousingIds(state);
  const nextOwnedHomes =
    mappedHomeId && !prevOwnedHomes.includes(mappedHomeId)
      ? [...prevOwnedHomes, mappedHomeId]
      : prevOwnedHomes;
  const intermediate: GameState = {
    ...state,
    actionPoints: state.actionPoints - 1,
    ownedAssets: [...state.ownedAssets, assetId],
    ownedHousingIds: nextOwnedHomes,
    inheritedAssetIds: (state.inheritedAssetIds ?? []).filter((id) => id !== assetId),
    inheritedHousingIds: mappedHomeId
      ? (state.inheritedHousingIds ?? []).filter((id) => id !== mappedHomeId)
      : state.inheritedHousingIds,
    primaryHousingId: mappedHomeId ?? state.primaryHousingId,
    isRentingHouse: boughtHome ? false : state.isRentingHouse,
    rentedHousingId: boughtHome ? null : state.rentedHousingId,
    rentArrears: boughtHome ? 0 : state.rentArrears,
    homeWardTrust:
      assetId === 'asset_plot'
        ? clamp(state.homeWardTrust + 10)
        : state.homeWardTrust,
    stats: {
      ...state.stats,
      approval: clamp(state.stats.approval + spec.approvalBonus),
      loyalty: clamp(state.stats.loyalty + (spec.category === 'RealEstate' ? 3 : 2)),
    },
    logs: [
      makeLog(
        state.age,
        state.year,
        'finance',
        `Purchased ${spec.name} (${formatMoney(spec.cost)})`,
        `Approval +${spec.approvalBonus}%, Upkeep ${formatMoney(spec.upkeep)}/yr.`
      ),
      ...state.logs,
    ],
  };

  const purchasedState = logBankTransaction(
    intermediate,
    spec.cost,
    'outflow',
    'property',
    `Purchased Asset: ${spec.name}`
  );
  return checkDormantJudgmentOnAssetPurchase(purchasedState, spec.name);
}

export function orderMilitaryEscort(state: GameState): GameState {
  if (state.office !== 6 || state.militaryEscortActive || state.actionPoints <= 0) {
    return state;
  }
  if (state.stateMetrics.treasury < 30) return state;

  return {
    ...state,
    actionPoints: state.actionPoints - 1,
    militaryEscortActive: true,
    stateMetrics: {
      ...state.stateMetrics,
      treasury: state.stateMetrics.treasury - 30,
    },
    stats: {
      ...state.stats,
      loyalty: clamp(state.stats.loyalty + 6),
      approval: clamp(state.stats.approval + 2),
    },
    logs: [
      makeLog(
        state.age,
        state.year,
        'career',
        'Ordered Full Presidential Military Escort',
        'Armored motorcycle outriders & Special Forces convoy deployed ($30M Treasury). Blocks motorcade ambushes.'
      ),
      ...state.logs,
    ],
  };
}

export function openInvestorMeeting(
  state: GameState,
  rng: Rng = Math.random
): GameState {
  if (state.inPrisonYears > 0 || state.actionPoints <= 0) return state;
  const tycoons = state.personnel.filter((p) => p.alive && p.role === 'Tycoon');
  const chosen = tycoons.length > 0 ? pickRandom(tycoons, rng) : null;
  const cap = getTierEarningCap(state.office, state.influence);
  const cleanCash = Math.min(
    Math.round(cap * (0.28 + rng() * 0.14)),
    Math.max(400, cap)
  );
  const shadyCash = Math.min(
    Math.round(cap * (0.72 + rng() * 0.28)),
    cap
  );

  const offer: InvestorOffer = {
    investorName: chosen?.name ?? 'Tariq Al-Mansoor',
    sector: pickRandom(['Diamond Logistics', 'Energy Imports', 'Agro-Processing', 'Telecom Towers'], rng),
    cleanCash,
    shadyCash,
    shadyHeat: 14,
    description:
      'Private investors want a quiet breakfast meeting at your hotel suite before the next campaign cycle.',
  };

  return {
    ...state,
    activeModal: { type: 'investor_meeting', offer },
  };
}

export function resolveInvestorMeeting(
  state: GameState,
  offer: InvestorOffer,
  choice: 'clean' | 'shady' | 'decline'
): GameState {
  if (choice === 'decline') {
    return {
      ...state,
      activeModal: { type: 'none' },
      stats: { ...state.stats, integrity: clamp(state.stats.integrity + 3) },
      logs: [
        makeLog(
          state.age,
          state.year,
          'career',
          `Declined ${offer.investorName}'s private financing pitch`,
          'Maintained independence from corporate lobbyists (+3% Integrity).'
        ),
        ...state.logs,
      ],
    };
  }

  if (choice === 'clean') {
    return {
      ...state,
      actionPoints: Math.max(0, state.actionPoints - 1),
      bankBalance: state.bankBalance + offer.cleanCash,
      activeModal: { type: 'none' },
      stats: {
        ...state.stats,
        integrity: clamp(state.stats.integrity - 2),
        loyalty: clamp(state.stats.loyalty + 3),
      },
      logs: [
        makeLog(
          state.age,
          state.year,
          'finance',
          `Signed disclosed ${offer.sector} sponsorship (+${formatMoney(offer.cleanCash)})`,
          `${offer.investorName} filed a legal campaign contribution.`
        ),
        ...state.logs,
      ],
    };
  }

  return {
    ...state,
    actionPoints: Math.max(0, state.actionPoints - 1),
    bankBalance: state.bankBalance + offer.shadyCash,
    crimeHeat: clamp(state.crimeHeat + offer.shadyHeat),
    sealedIndictments: state.sealedIndictments + 1,
    activeModal: { type: 'none' },
    stats: {
      ...state.stats,
      integrity: clamp(state.stats.integrity - 11),
      approval: clamp(state.stats.approval - 3),
    },
    logs: [
      makeLog(
        state.age,
        state.year,
        'scandal',
        `Took ${formatMoney(offer.shadyCash)} secret retainer from ${offer.investorName}`,
        `Offshore consulting payout for promised ${offer.sector} favors (+${offer.shadyHeat} Crime Heat, +1 Indictment).`
      ),
      ...state.logs,
    ],
  };
}

// --- ELECTIONS & PARTY PRIMARIES ---
export function createElectionPreview(
  state: GameState,
  targetOffice: OfficeId,
  rng: Rng = Math.random
): ElectionPreview {
  const spec = OFFICES[targetOffice];
  const isInd = state.playerPartyId === 'IND';
  // True internal primaries run via createPrimaryElection; general election previews always pit opposing parties (or Independents).
  const isPrimary = false;
  const thresholds = computePopulationElectionThresholds(state, targetOffice);
  const nominationFee = getGeneralElectionNominationFee(targetOffice);
  const nominationFeePayer: 'party' | 'player' = isInd ? 'player' : 'party';

  const rivalPool = state.personnel.filter(
    (p) => p.alive && !p.retired && p.partyId !== state.playerPartyId
  );
  const rival = rivalPool.length > 0 ? pickRandom(rivalPool, rng) : null;
  const oppName =
    rival?.name ??
    `${pickRandom(FIRST_NAMES, rng)} ${pickRandom(LAST_NAMES, rng)}`;

  const fallbackParties: PartyId[] = (['BDP', 'BNF', 'BCP', 'AP'] as PartyId[]).filter(
    (p) => p !== state.playerPartyId
  );
  const opponentPartyId: PartyId =
    rival?.partyId && rival.partyId !== state.playerPartyId
      ? rival.partyId
      : pickRandom(fallbackParties, rng);

  const opponentParty = `${getPartyShort(opponentPartyId, state.customParty)} (${getPartyName(opponentPartyId, state.customParty)})`;

  const hostileRivals = state.rivals.filter((r) => r.hostility >= 45);
  const rivalBoost = Math.min(
    7,
    Math.round(
      hostileRivals.reduce((sum, r) => sum + r.power, 0) /
        Math.max(1, hostileRivals.length * 14)
    )
  );
  const oppApproval = clamp(
    52 +
      targetOffice * 6 +
      rivalBoost +
      Math.floor(rng() * 14) -
      (rival ? Math.round((70 - rival.popularity) * 0.15) : 0),
    42,
    94
  );
  const opponentFollowers = Math.max(
    Math.round(thresholds.recommendedFollowers * (0.95 + rng() * 0.4)),
    Math.round(thresholds.areaPopulation * (targetOffice >= 3 ? 0.08 : 0.14))
  );
  const opponentInfluence = clamp(
    Math.round(thresholds.recommendedInfluence + 4 + rng() * 14),
    20,
    92
  );
  const popTurnoutBonus = Math.round(getPopularityElectionBonusPct(state));
  const turnout = clamp(46 + targetOffice * 5 + popTurnoutBonus + Math.floor(rng() * 20), 40, 95);

  const isDirectPopularRace = targetOffice >= 1 && targetOffice <= 3;
  const eligibility = checkOfficeEligibility(state);
  const isJumpingAhead = targetOffice > state.office + 1;
  const eligibilityWarnings: string[] = [];
  if (!isDirectPopularRace) {
    eligibilityWarnings.push(
      state.playerPartyId === 'IND'
        ? 'Independent candidates can only contest VDC Member, Ward Councillor, and MP. Join a political party for Party Leadership, Vice President, President, or Leader of the Opposition.'
        : 'Direct public ballots only contest VDC Member, Councillor, and MP. Tiers 4–6 are derived from Cabinet appointment, party hierarchy, and National General Elections.'
    );
  } else {
    if (isJumpingAhead) {
      eligibilityWarnings.push(`Skipping directly from ${OFFICES[state.office].rulingTitle} to ${spec.rulingTitle}`);
    }
    if (!eligibility.eligible && targetOffice === state.office + 1) {
      eligibilityWarnings.push(...eligibility.reasons);
    }
    if (state.following < thresholds.recommendedFollowers) {
      eligibilityWarnings.push(
        `Low followers (${state.following.toLocaleString('en-US')}/${thresholds.recommendedFollowers.toLocaleString('en-US')} for ${thresholds.areaName} pop ${thresholds.areaPopulation.toLocaleString('en-US')})`
      );
    }
    if (state.influence < thresholds.recommendedInfluence) {
      eligibilityWarnings.push(`Low influence (${state.influence}/${thresholds.recommendedInfluence})`);
    }
  }
  const testTheWaters =
    !isDirectPopularRace || isJumpingAhead || (!eligibility.eligible && targetOffice > state.office);

  const preview: ElectionPreview = {
    targetOffice,
    opponentName: oppName,
    opponentParty,
    opponentPartyId,
    opponentApproval: oppApproval,
    voterTurnout: turnout,
    baseProbability: 50,
    cost: nominationFee,
    nominationFee,
    nominationFeePayer,
    areaName: thresholds.areaName,
    areaPopulation: thresholds.areaPopulation,
    recommendedFollowers: thresholds.recommendedFollowers,
    recommendedInfluence: thresholds.recommendedInfluence,
    playerFollowers: state.following,
    playerInfluence: state.influence,
    opponentFollowers,
    opponentInfluence,
    isPrimary,
    testTheWaters,
    eligibilityWarnings,
  };
  preview.baseProbability = isDirectPopularRace
    ? computeElectionWinOdds(state, preview, 'honest')
    : 0;
  return preview;
}

export function computeElectionWinOdds(
  state: GameState,
  preview: ElectionPreview,
  tactic: ElectionTactic
): number {
  const totalLoyal = state.settlements.reduce((acc, s) => acc + s.loyalists, 0);
  const totalOpp = state.settlements.reduce((acc, s) => acc + s.opposition, 0);
  const groundShare = (totalLoyal / Math.max(1, totalLoyal + totalOpp)) * 100;
  const groundBonus =
    state.route === 'opposition'
      ? (100 - groundShare - 50) * 0.42
      : (groundShare - 50) * 0.42;

  const friendBonus = state.personnel.filter((p) => p.alive && p.isFriend).length * 2.1;

  // Shadow Cabinet / Strategist bonuses for Opposition
  const loyalShadowCount =
    state.route === 'opposition'
      ? state.personnel.filter(
          (p) =>
            p.alive &&
            OPPOSITION_PORTFOLIOS.includes(p.portfolio) &&
            p.loyalty >= 55
        ).length
      : 0;

  let prob =
    41 +
    (state.stats.approval - preview.opponentApproval) * 0.65 +
    (state.homeWardTrust - 50) * 0.18 +
    (state.stats.smarts - 50) * 0.18 +
    (state.stats.loyalty - 50) * 0.16 +
    groundBonus +
    friendBonus +
    loyalShadowCount * 3;

  // Population-scaled follower & influence comparison vs ward/constituency size and rival
  const thresholds = computePopulationElectionThresholds(state, preview.targetOffice);
  const targetFollowers = Math.max(
    preview.recommendedFollowers ?? thresholds.recommendedFollowers,
    Math.round((preview.opponentFollowers ?? thresholds.recommendedFollowers) * 0.9)
  );
  const targetInfluence = Math.max(
    preview.recommendedInfluence ?? thresholds.recommendedInfluence,
    Math.round((preview.opponentInfluence ?? thresholds.recommendedInfluence) * 0.85)
  );
  const followerRatio = state.following / Math.max(1, targetFollowers);
  const influenceRatio = state.influence / Math.max(1, targetInfluence);

  // Newcomers below follower/influence thresholds face sharp penalties; strong leads earn capped bonuses
  if (followerRatio < 1) {
    prob -= Math.round((1 - followerRatio) * 20);
  } else {
    prob += Math.min(12, Math.round((followerRatio - 1) * 9));
  }
  if (influenceRatio < 1) {
    prob -= Math.round((1 - influenceRatio) * 14);
  } else {
    prob += Math.min(8, Math.round((influenceRatio - 1) * 7));
  }

  if (state.route === 'opposition') {
    prob -= 10;
    if (state.stateMetrics.coalitionFormed) prob += 13;
  } else if (state.route === 'ruling') {
    prob += preview.isPrimary ? -2 : 4;
  }

  if (state.bankDebt > 40000) prob -= 8;
  // Opposition gains debate/election boost when national economy hurts voters
  if (
    state.route === 'opposition' &&
    (state.stateMetrics.inflationRate > 11 ||
      state.stateMetrics.gdpGrowthRate < 1 ||
      state.stateMetrics.unemploymentRate > 25)
  ) {
    prob += 6;
  }
  if (tactic === 'buy_votes') prob += 14;
  if (tactic === 'rig_count') prob += 25;

  // Name recognition, social popularity & drafted election team boost
  prob += Math.min(10, (state.nameRecognition ?? 0) * 0.2);
  prob += getPopularityElectionBonusPct(state);
  prob += Math.min(12, (state.draftedTeamIds?.length ?? 0) * 2.5);

  // Local ward/village/constituency campaign spend & vehicles (diminishing returns)
  const campaignEffort = computeCampaignEffortBonus(state.wardCampaign);
  if (campaignEffort.totalOddsBonus > 0) {
    prob += campaignEffort.totalOddsBonus;
  }

  // Ongoing leadership sabotage penalty after failed higher-role challenge
  if (
    state.leadershipSabotage?.active &&
    state.leadershipSabotage.partyId === state.playerPartyId
  ) {
    prob -= state.leadershipSabotage.backingPenaltyPct;
  }

  // Degree credibility edge
  if (state.degree) prob += 3;

  // Muti election charm coincidence bonus
  if ((state.mutiLuckBonus ?? 0) > 0) {
    prob += state.mutiLuckBonus;
  }

  // Criminal record hurts voters
  if (state.criminalRecord && state.criminalRecord.length > 0) {
    prob -= Math.min(20, state.criminalRecord.length * 8);
  }

  // Revolving-door bonus from senior career contacts
  const workNet = getWorkContactPoliticalBonus(state);
  if (workNet.contactCount > 0) {
    prob += Math.min(8, Math.round(workNet.backingBonus * 0.4 + workNet.influenceBonus * 0.35));
  }

  // Unready early bid penalty
  if (preview.testTheWaters) {
    const gap = Math.max(0, preview.targetOffice - state.office - 1);
    const missingCount = preview.eligibilityWarnings?.length ?? 1;
    prob -= 18 + gap * 12 + Math.min(12, missingCount * 2);
  }

  return clamp(prob, 4, 94);
}

export interface GeneralElectionWindowStatus {
  isOpen: boolean;
  nextYear: number;
  yearsRemaining: number;
  label: string;
}

export function getGeneralElectionWindowStatus(
  state: GameState
): GeneralElectionWindowStatus {
  const nextYear = state.nextGeneralElectionYear ?? 2034;
  const yearsRemaining = Math.max(0, nextYear - state.year);
  const isOpen = state.year >= nextYear;
  return {
    isOpen,
    nextYear,
    yearsRemaining,
    label: isOpen
      ? `General Election Window OPEN (${state.year})`
      : `Awaiting General Election (${nextYear} · ${yearsRemaining}y left)`,
  };
}

export function canEnterGeneralElectionNow(
  state: GameState,
  targetOffice: OfficeId
): { allowed: boolean; reason?: string; status: GeneralElectionWindowStatus } {
  const status = getGeneralElectionWindowStatus(state);
  if (targetOffice > 3) {
    return {
      allowed: false,
      status,
      reason: 'Only VDC Member, Councillor, and MP are contested via General Election ballots.',
    };
  }
  if (!status.isOpen) {
    return {
      allowed: false,
      status,
      reason: `General Election voting is closed until ${status.nextYear} (${status.yearsRemaining} year${status.yearsRemaining === 1 ? '' : 's'} remaining). Party members may still contest open-window primaries anytime in Party HQ.`,
    };
  }
  // Single Active Nomination Lock: one election office at a time
  const activeNom = getActiveNominationOffice(state);
  if (activeNom !== null && activeNom !== targetOffice) {
    const activeTitle = getOfficeTitle(activeNom, state.route);
    const targetTitle = getOfficeTitle(targetOffice, state.route);
    return {
      allowed: false,
      status,
      reason: `You already hold an active nomination for ${activeTitle}. Withdraw from or finish that election before contesting ${targetTitle}.`,
    };
  }
  if (state.playerPartyId !== 'IND' && targetOffice >= 2) {
    const hasSeatTicket =
      state.primaryWonForOffice === targetOffice ||
      (state.primaryNominationSeat?.office === targetOffice &&
        state.primaryNominationSeat?.partyId === state.playerPartyId);
    if (!hasSeatTicket) {
      return {
        allowed: false,
        status,
        reason: `You must win the ${getPartyShort(state.playerPartyId, state.customParty)} internal primary first before entering the General Election.`,
      };
    }
  }
  return { allowed: true, status };
}

/**
 * Applies a transparent vote boost to the player's share inside exact standings
 * and renormalizes so percentages always sum to 100%.
 */
function applyBoostToStandings(
  standings: ContestStandingRow[],
  boostPct: number
): ContestStandingRow[] {
  const playerRow = standings.find((r) => r.isPlayer);
  if (!playerRow || boostPct <= 0) {
    return [...standings].sort(
      (a, b) => b.supportPct - a.supportPct || (a.isPlayer ? -1 : 1)
    );
  }
  const rivalSharePool = Math.max(1, 100 - playerRow.supportPct);
  const boosted = standings.map((r) => ({
    ...r,
    raw: r.isPlayer
      ? Math.min(92, r.supportPct + boostPct)
      : Math.max(2, r.supportPct - boostPct * (r.supportPct / rivalSharePool)),
  }));
  const sum = boosted.reduce((s, r) => s + r.raw, 0) || 1;
  const normalized: ContestStandingRow[] = boosted.map((r) => ({
    id: r.id,
    name: r.name,
    partyId: r.partyId,
    isPlayer: r.isPlayer,
    officeTier: r.officeTier,
    roleLabel: r.roleLabel,
    areaName: r.areaName,
    supportPct: Math.max(2, Math.round((r.raw / sum) * 100)),
  }));
  const diff = 100 - normalized.reduce((s, r) => s + r.supportPct, 0);
  if (diff !== 0) {
    const pIdx = normalized.findIndex((r) => r.isPlayer);
    if (pIdx >= 0) {
      normalized[pIdx].supportPct = Math.max(2, normalized[pIdx].supportPct + diff);
    }
  }
  return normalized.sort(
    (a, b) => b.supportPct - a.supportPct || (a.isPlayer ? -1 : 1)
  );
}

/**
 * Builds a 100% deterministic General Election performance breakdown verbatim
 * from the exact displayed standings rows (no hidden RNG overrides or jitter).
 * Highest final % ALWAYS wins unless disqualified.
 */
export function buildGeneralElectionPerformanceFromStandings(params: {
  state: GameState;
  targetOffice: OfficeId;
  standings: ContestStandingRow[];
  areaName: string;
  areaPopulation: number;
  turnoutPct: number;
  feeNote: string;
  disqualified?: boolean;
}): GeneralElectionPerformanceBreakdown {
  const {
    state,
    targetOffice,
    standings,
    areaName,
    areaPopulation,
    turnoutPct,
    feeNote,
    disqualified = false,
  } = params;
  const officeTitle = getOfficeTitle(targetOffice, state.route);
  const safePop = Math.max(400, Math.round(areaPopulation || 1200));
  const safeTurnout = clamp(turnoutPct || 62, 28, 92);
  const totalVotesCast = Math.max(120, Math.round(safePop * (safeTurnout / 100)));

  const sortedByPct = [...standings].sort(
    (a, b) => b.supportPct - a.supportPct || (a.isPlayer ? -1 : 1)
  );
  const pctSum = sortedByPct.reduce((s, r) => s + r.supportPct, 0) || 1;
  const withVotes: ContestStandingRow[] = sortedByPct.map((r) => {
    const cleanPct = Math.max(0, Math.round((r.supportPct / pctSum) * 100));
    return {
      ...r,
      supportPct: cleanPct,
      votes: Math.max(1, Math.round((totalVotesCast * cleanPct) / 100)),
    };
  });
  const pctDiff = 100 - withVotes.reduce((s, r) => s + r.supportPct, 0);
  if (pctDiff !== 0 && withVotes.length > 0) {
    withVotes[0].supportPct = Math.max(0, withVotes[0].supportPct + pctDiff);
  }
  const voteDiff = totalVotesCast - withVotes.reduce((s, r) => s + (r.votes ?? 0), 0);
  if (voteDiff !== 0 && withVotes.length > 0) {
    withVotes[0].votes = Math.max(1, (withVotes[0].votes ?? 0) + voteDiff);
  }

  // If disqualified for ballot rigging, promote top non-player rival to winner
  const ordered = disqualified
    ? [
        ...withVotes.filter((r) => !r.isPlayer),
        ...withVotes.filter((r) => r.isPlayer),
      ]
    : [...withVotes].sort(
        (a, b) =>
          b.supportPct - a.supportPct ||
          (b.votes ?? 0) - (a.votes ?? 0) ||
          (a.isPlayer ? -1 : 1)
      );
  const rankedRows = ordered.map((row, idx) => ({ ...row, rank: idx + 1 }));

  const winnerRow = rankedRows[0];
  const secondRow = rankedRows[1] ?? rankedRows[0];
  const playerRow = rankedRows.find((r) => r.isPlayer) ?? rankedRows[0];
  const playerRank = playerRow?.rank ?? 1;
  const didPlayerWin = !disqualified && Boolean(winnerRow?.isPlayer);

  const marginPct = didPlayerWin
    ? (winnerRow?.supportPct ?? 0) - (secondRow?.supportPct ?? 0)
    : (playerRow?.supportPct ?? 0) - (winnerRow?.supportPct ?? 0);
  const marginVotes = didPlayerWin
    ? (winnerRow?.votes ?? 0) - (secondRow?.votes ?? 0)
    : (playerRow?.votes ?? 0) - (winnerRow?.votes ?? 0);

  return {
    year: state.year,
    targetOffice,
    officeTitle,
    areaName,
    areaPopulation: safePop,
    turnoutPct: safeTurnout,
    totalVotesCast,
    playerVoteSharePct: playerRow?.supportPct ?? 0,
    playerVotes: playerRow?.votes ?? 0,
    playerRank,
    rankLabel: disqualified
      ? 'Disqualified (Ballot Fraud)'
      : formatRankLabel(playerRank, didPlayerWin),
    won: didPlayerWin,
    winnerName: winnerRow?.name ?? 'Opposition Candidate',
    winnerPartyId: winnerRow?.partyId ?? 'BDP',
    marginPct,
    marginVotes,
    feeNote,
    rows: rankedRows,
  };
}

/**
 * Builds a deterministic, population-scaled General Election performance breakdown
 * whose #1 row ALWAYS matches `won === (rows[0].isPlayer)`.
 */
export function buildGeneralElectionPerformanceBreakdown(params: {
  state: GameState;
  targetOffice: OfficeId;
  areaName: string;
  areaPopulation: number;
  turnoutPct: number;
  won: boolean;
  feeNote: string;
  opponentName?: string;
  opponentPartyId?: PartyId;
  marginHintPct?: number;
  rng?: Rng;
}): GeneralElectionPerformanceBreakdown {
  const {
    state,
    targetOffice,
    areaName,
    areaPopulation,
    turnoutPct,
    won,
    feeNote,
    opponentName,
    opponentPartyId,
    marginHintPct,
    rng = Math.random,
  } = params;

  const tier: 'vdc' | 'councillor' | 'mp' =
    targetOffice <= 1 ? 'vdc' : targetOffice === 2 ? 'councillor' : 'mp';
  const officeTitle = getOfficeTitle(targetOffice, state.route);
  const safePop = Math.max(400, Math.round(areaPopulation || 1200));
  const safeTurnout = clamp(turnoutPct || 62, 28, 92);
  const totalVotesCast = Math.max(120, Math.round(safePop * (safeTurnout / 100)));

  const baseStandings = getActiveContestStandings(
    { ...state, activeContestedOffice: tier },
    tier
  );
  const candidates: ContestStandingRow[] = baseStandings.map((r) => ({ ...r }));

  // Ensure the exact preview opponent is represented in comparison rows
  if (
    opponentName &&
    !candidates.some(
      (c) => !c.isPlayer && c.name.trim().toLowerCase() === opponentName.trim().toLowerCase()
    )
  ) {
    const oppRow: ContestStandingRow = {
      id: 'preview_opp',
      name: opponentName,
      partyId: opponentPartyId ?? (state.playerPartyId === 'BDP' ? 'BNF' : 'BDP'),
      supportPct: 24,
      isPlayer: false,
      officeTier: tier,
      roleLabel: tier === 'vdc' ? 'VDC Rival' : tier === 'councillor' ? 'Ward Rival' : 'MP Rival',
      areaName,
    };
    const rivalRows = candidates.filter((c) => !c.isPlayer);
    if (rivalRows.length >= 3) {
      const weakest = rivalRows[rivalRows.length - 1];
      const idx = candidates.findIndex((c) => c.id === weakest.id);
      if (idx >= 0) candidates.splice(idx, 1, oppRow);
    } else {
      candidates.push(oppRow);
    }
  }

  // Fallback rival if none exist yet
  if (!candidates.some((c) => !c.isPlayer)) {
    candidates.push({
      id: 'fallback_opp',
      name: opponentName || 'Opposition Candidate',
      partyId: opponentPartyId ?? (state.playerPartyId === 'BDP' ? 'BNF' : 'BDP'),
      supportPct: 45,
      isPlayer: false,
      officeTier: tier,
      roleLabel: tier === 'vdc' ? 'VDC Rival' : tier === 'councillor' ? 'Ward Rival' : 'MP Rival',
      areaName,
    });
  }

  // Anchor shares deterministically so highest final % ALWAYS equals the ballot outcome
  const playerIdx = candidates.findIndex((c) => c.isPlayer);
  const targetWinnerIdx = won
    ? playerIdx
    : (() => {
        if (opponentName) {
          const matchIdx = candidates.findIndex(
            (c) => !c.isPlayer && c.name.trim().toLowerCase() === opponentName.trim().toLowerCase()
          );
          if (matchIdx >= 0) return matchIdx;
        }
        let bestIdx = candidates.findIndex((c) => !c.isPlayer);
        candidates.forEach((c, i) => {
          if (!c.isPlayer && c.supportPct > (candidates[bestIdx]?.supportPct ?? 0)) {
            bestIdx = i;
          }
        });
        return bestIdx;
      })();

  const desiredMargin = Math.max(
    2,
    Math.min(18, Math.round(marginHintPct ?? 3 + rng() * 9))
  );

  // Convert baseline shares into mutable float weights with light variance
  const weights = candidates.map((c, idx) => {
    const jitter = (rng() - 0.5) * 4;
    const base = Math.max(8, c.supportPct + jitter);
    return { idx, weight: base };
  });
  const totalW = weights.reduce((s, w) => s + w.weight, 0) || 1;
  let pcts = weights.map((w) => Math.max(4, Math.round((w.weight / totalW) * 100)));

  // Guarantee strict #1 separation for targetWinnerIdx
  let highestOtherPct = 0;
  pcts.forEach((p, i) => {
    if (i !== targetWinnerIdx && p > highestOtherPct) highestOtherPct = p;
  });
  if (pcts[targetWinnerIdx] <= highestOtherPct) {
    pcts[targetWinnerIdx] = highestOtherPct + desiredMargin;
  }

  // Normalize percentages to sum to 100% while preserving strict #1 lead
  const rawPctSum = pcts.reduce((a, b) => a + b, 0) || 1;
  pcts = pcts.map((p) => Math.max(3, Math.round((p / rawPctSum) * 100)));
  let diff = 100 - pcts.reduce((a, b) => a + b, 0);
  if (diff !== 0) {
    pcts[targetWinnerIdx] = Math.max(5, pcts[targetWinnerIdx] + diff);
  }
  highestOtherPct = 0;
  let runnerUpIdx = -1;
  pcts.forEach((p, i) => {
    if (i !== targetWinnerIdx && p > highestOtherPct) {
      highestOtherPct = p;
      runnerUpIdx = i;
    }
  });
  if (pcts[targetWinnerIdx] <= highestOtherPct && runnerUpIdx >= 0) {
    const bump = Math.min(highestOtherPct - 3, highestOtherPct - pcts[targetWinnerIdx] + 2);
    if (bump > 0) {
      pcts[targetWinnerIdx] += bump;
      pcts[runnerUpIdx] -= bump;
    }
  }

  // Scale raw votes accurately to totalVotesCast
  const withVotes = candidates.map((c, i) => ({
    ...c,
    supportPct: pcts[i],
    votes: Math.max(1, Math.round((totalVotesCast * pcts[i]) / 100)),
  }));
  const voteSum = withVotes.reduce((s, r) => s + (r.votes ?? 0), 0);
  const voteDiff = totalVotesCast - voteSum;
  if (voteDiff !== 0) {
    const winnerRow = withVotes[targetWinnerIdx];
    winnerRow.votes = Math.max(1, (winnerRow.votes ?? 0) + voteDiff);
  }

  // Sort strictly descending by votes, then supportPct
  const sortedRows = [...withVotes]
    .sort(
      (a, b) =>
        (b.votes ?? 0) - (a.votes ?? 0) ||
        b.supportPct - a.supportPct ||
        (a.isPlayer ? -1 : 1)
    )
    .map((row, idx) => ({ ...row, rank: idx + 1 }));

  const winnerRow = sortedRows[0];
  const secondRow = sortedRows[1] ?? sortedRows[0];
  const playerRow = sortedRows.find((r) => r.isPlayer) ?? sortedRows[0];
  const playerRank = playerRow.rank ?? 1;
  const didPlayerWin = winnerRow.isPlayer;

  const marginPct = didPlayerWin
    ? winnerRow.supportPct - secondRow.supportPct
    : playerRow.supportPct - winnerRow.supportPct;
  const marginVotes = didPlayerWin
    ? (winnerRow.votes ?? 0) - (secondRow.votes ?? 0)
    : (playerRow.votes ?? 0) - (winnerRow.votes ?? 0);

  return {
    year: state.year,
    targetOffice,
    officeTitle,
    areaName,
    areaPopulation: safePop,
    turnoutPct: safeTurnout,
    totalVotesCast,
    playerVoteSharePct: playerRow.supportPct,
    playerVotes: playerRow.votes ?? 0,
    playerRank,
    rankLabel: formatRankLabel(playerRank, didPlayerWin),
    won: didPlayerWin,
    winnerName: winnerRow.name,
    winnerPartyId: winnerRow.partyId,
    marginPct,
    marginVotes,
    feeNote,
    rows: sortedRows,
  };
}

export function resolveElection(
  state: GameState,
  preview: ElectionPreview,
  tactic: ElectionTactic,
  rng: Rng = Math.random
): GameState {
  if (preview.targetOffice > 3) {
    return {
      ...state,
      activeModal: { type: 'none' },
      logs: [
        makeLog(
          state.age,
          state.year,
          'career',
          'Blocked: Direct Ballot Restricted to VDC, Councillor & MP',
          'Cabinet Minister, Vice President / Leader of the Opposition, and President are earned via Cabinet appointment, party hierarchy, and national general elections — never standalone direct citizen votes.'
        ),
        ...state.logs,
      ],
    };
  }
  const targetTier: ContestedOfficeTier =
    preview.targetOffice <= 1
      ? 'vdc'
      : preview.targetOffice === 2
      ? 'councillor'
      : 'mp';
  const rigParams = getRigBallotParameters(state, targetTier);

  const nominationFee =
    preview.nominationFee ?? getGeneralElectionNominationFee(preview.targetOffice) ?? preview.cost;
  const feePayer: 'party' | 'player' =
    preview.nominationFeePayer ?? (state.playerPartyId === 'IND' ? 'player' : 'party');
  const extraCost =
    tactic === 'buy_votes'
      ? Math.round(nominationFee * 0.35)
      : tactic === 'rig_count'
      ? rigParams.rigCost
      : 0;
  const personalCashCost = feePayer === 'player' ? nominationFee + extraCost : extraCost;
  const totalCost = nominationFee + extraCost;

  // Independents must be able to pay their own nomination fee personally.
  if (feePayer === 'player' && state.bankBalance < personalCashCost) {
    return {
      ...state,
      logs: [
        makeLog(
          state.age,
          state.year,
          'career',
          'Insufficient Funds for Nomination Fee',
          `As an Independent candidate, you must pay the ${formatMoney(personalCashCost)} nomination fee from your personal bank balance (have ${formatMoney(state.bankBalance)}).`
        ),
        ...state.logs,
      ],
    };
  }

  // Bill payer: Party pays nomination fee for party members; Independent pays personally (logged to ledger!)
  let billedState: GameState = { ...state };
  const areaLabel = preview.areaName || (preview.targetOffice >= 3 ? state.homeVillage : state.homeWard);
  const partyShort = getPartyShort(state.playerPartyId, state.customParty);
  let feeNote = '';
  if (feePayer === 'party') {
    const pAssets = billedState.partyAssets[billedState.playerPartyId];
    if (pAssets) {
      const treasuryAfter = pAssets.partyTreasury - nominationFee;
      const shortfall = treasuryAfter < 0 ? Math.abs(treasuryAfter) : 0;
      billedState = {
        ...billedState,
        partyAssets: {
          ...billedState.partyAssets,
          [billedState.playerPartyId]: {
            ...pAssets,
            partyTreasury: Math.max(0, treasuryAfter),
            partyDebt: pAssets.partyDebt + shortfall,
          },
        },
      };
    }
    feeNote = `Nomination fee (${formatMoney(nominationFee)}) covered by ${partyShort} party treasury.`;
    if (extraCost > 0) {
      billedState = logBankTransaction(
        billedState,
        extraCost,
        'outflow',
        'political',
        `Campaign Tactic (${tactic === 'buy_votes' ? 'Vote Buying' : 'Ballot Rigging'}, ${areaLabel}): -${formatMoney(extraCost)}`
      );
    }
  } else {
    billedState = logBankTransaction(
      billedState,
      nominationFee,
      'outflow',
      'political',
      `General Election Nomination Fee (Independent · ${getOfficeTitle(preview.targetOffice, state.route)}, ${areaLabel}): -${formatMoney(nominationFee)}`
    );
    if (extraCost > 0) {
      billedState = logBankTransaction(
        billedState,
        extraCost,
        'outflow',
        'political',
        `Campaign Tactic (${tactic === 'buy_votes' ? 'Vote Buying' : 'Ballot Rigging'}, ${areaLabel}): -${formatMoney(extraCost)}`
      );
    }
    feeNote = `Paid ${formatMoney(nominationFee)} nomination fee personally (recorded in Bank Statement).`;
  }

  // Build exact standings from the single source of truth (NO hidden RNG winner override!)
  const baseStandings = getActiveContestStandings(
    { ...state, activeContestedOffice: targetTier },
    targetTier
  );
  let disqualified = false;
  let caughtRiggingFine = 0;
  let finalStandings = baseStandings;
  let indictmentAdd = 0;
  let heatAdd = tactic === 'buy_votes' ? 14 : tactic === 'rig_count' ? 24 : 0;
  let integrityDelta = tactic === 'honest' ? 3 : tactic === 'buy_votes' ? -13 : -24;
  let influenceDelta = tactic === 'rig_count' ? -rigParams.rigInfluenceCost : 0;

  if (tactic === 'buy_votes') {
    finalStandings = applyBoostToStandings(baseStandings, 8);
    if (rng() < 0.4) {
      indictmentAdd += 1;
    }
  } else if (tactic === 'rig_count') {
    const caught = rng() * 100 < rigParams.rigRiskPct;
    if (caught) {
      disqualified = true;
      indictmentAdd += 1;
      heatAdd += 18;
      caughtRiggingFine = Math.round(rigParams.rigCost * 1.5);
      feeNote = `${feeNote} CAUGHT rigging ballot — DISQUALIFIED, expelled from ${partyShort}, fined ${formatMoney(caughtRiggingFine)} (Bank Statement), criminal record added!`;
      billedState = logBankTransaction(
        billedState,
        caughtRiggingFine,
        'outflow',
        'political',
        `Electoral Fraud Fine (${areaLabel} Ballot Rigging): -${formatMoney(caughtRiggingFine)}`
      );
    } else {
      finalStandings = applyBoostToStandings(baseStandings, rigParams.rigBoostPct);
      feeNote = `${feeNote} Secret ballot boost (+${rigParams.rigBoostPct}%) slipped past observers.`;
    }
  }

  const thresholdsForArea = computePopulationElectionThresholds(state, preview.targetOffice);
  const perfPop = preview.areaPopulation ?? thresholdsForArea.areaPopulation;
  const performance = buildGeneralElectionPerformanceFromStandings({
    state,
    targetOffice: preview.targetOffice,
    standings: finalStandings,
    areaName: areaLabel,
    areaPopulation: perfPop,
    turnoutPct: preview.voterTurnout,
    feeNote,
    disqualified,
  });

  // DETERMINISTIC WINNER: highest final % in standings ALWAYS wins unless disqualified
  const won = performance.won;

  let next: GameState = {
    ...billedState,
    activeModal: { type: 'none' },
    enteredPolitics: true,
    job: null,
    mutiLuckBonus: 0,
    activeContestedOffice: null,
    primaryWonForOffice: null,
    primaryNominationSeat: null,
  };

  let approvalDelta = won ? 5 : disqualified ? -24 : -6;
  const targetSpec = OFFICES[preview.targetOffice];
  const newTitle = getOfficeTitle(preview.targetOffice, state.route);

  if (disqualified) {
    const oldParty = state.playerPartyId;
    const nextMemberships = {
      ...(state.partyMemberships ?? {
        BDP: 'none',
        BNF: 'none',
        BCP: 'none',
        AP: 'none',
        IND: 'member',
        CUSTOM: 'member',
      }),
      ...(oldParty !== 'IND' ? { [oldParty]: 'none' as const } : {}),
    };
    const fraudRecord = `Electoral Fraud / Ballot Rigging (${state.year}, ${areaLabel})`;
    next = {
      ...next,
      office: 0,
      ministry: null,
      playerPartyId: 'IND',
      route: 'independent',
      isPartyLeader: false,
      playerPartyRole: null,
      partyMemberships: nextMemberships,
      criminalRecord: [...(state.criminalRecord ?? []), fraudRecord],
      sealedIndictments: state.sealedIndictments + indictmentAdd,
      crimeHeat: clamp(state.crimeHeat + heatAdd),
      influence: clamp(state.influence + influenceDelta - 10),
      stats: {
        ...state.stats,
        approval: clamp(state.stats.approval + approvalDelta),
        integrity: clamp(state.stats.integrity + integrityDelta),
        loyalty: clamp(state.stats.loyalty - 30),
      },
      logs: [
        makeLog(
          state.age,
          state.year,
          'scandal',
          `DISQUALIFIED! Caught Rigging ${targetSpec.rulingTitle} Election`,
          feeNote
        ),
        ...next.logs,
      ],
    };
  } else if (won) {
    const newHighest = Math.max(state.highestOffice, preview.targetOffice) as OfficeId;
    const isOppositionPresidentialWin =
      preview.targetOffice === 6 && state.route !== 'ruling';

    const ALL_MINISTRIES: readonly MinistryId[] = [
      'finance',
      'defense',
      'education',
      'mines',
      'health',
      'justice',
    ];
    let assignedMinistry: MinistryId | null =
      preview.targetOffice === 6 ? null : next.ministry;
    let nextOffice: OfficeId = preview.targetOffice;
    let nextMinisterQualified = next.ministerQualified;
    let ministerRejectNote = '';

    if (preview.targetOffice === 4) {
      const matchingMin = ALL_MINISTRIES.find(
        (m) => evaluateMinisterQualification(state, m).qualified
      );
      const pickedMinistry: MinistryId =
        matchingMin ?? pickRandom(ALL_MINISTRIES, rng);
      const qualCheck = evaluateMinisterQualification(state, pickedMinistry);
      if (!qualCheck.qualified && state.stats.smarts < 75 && rng() < 0.6) {
        nextOffice = 3;
        assignedMinistry = null;
        nextMinisterQualified = false;
        ministerRejectNote = ` However, the President REJECTED your ${MINISTRY_LABELS[pickedMinistry].name} appointment (${qualCheck.reason}). You remain an MP.`;
      } else {
        assignedMinistry = pickedMinistry;
        nextMinisterQualified = qualCheck.qualified;
        if (!qualCheck.qualified) {
          ministerRejectNote = ` Appointed to ${MINISTRY_LABELS[pickedMinistry].name} WITHOUT matching qualification — expect competence drag & scandal risk!`;
        }
      }
    }

    const carriedTier =
      nextOffice >= 1 && nextOffice <= 3 ? officeIdToContestedTier(nextOffice) : null;
    const carriedNomSeat =
      carriedTier !== null && state.playerPartyId !== 'IND'
        ? {
            office: nextOffice,
            partyId: state.playerPartyId,
            areaName: areaLabel,
            levelLabel: (nextOffice >= 3
              ? 'Constituency (Parliamentary)'
              : 'Ward (Council)') as 'Ward (Council)' | 'Constituency (Parliamentary)',
            wonYear: state.year,
          }
        : null;
    const followByTier = [0, 350, 1200, 4200, 14000, 36000, 80000];
    next = {
      ...next,
      office: nextOffice,
      highestOffice: Math.max(newHighest, nextOffice) as OfficeId,
      yearsInCurrentOffice: 0,
      dutiesDoneThisYear: [],
      activeContestedOffice: carriedTier,
      primaryWonForOffice: carriedNomSeat ? nextOffice : null,
      primaryNominationSeat: carriedNomSeat,
      pendingPrimaryApplications: [],
      ministry: assignedMinistry,
      ministerQualified: nextMinisterQualified,
      ministryWorkDoneThisYear: false,
      isPartyLeader: nextOffice >= 5 ? true : next.isPartyLeader,
      sealedIndictments: state.sealedIndictments + indictmentAdd,
      crimeHeat: clamp(state.crimeHeat + heatAdd),
      influence: clamp(state.influence + 6 + influenceDelta),
      following: state.following + (followByTier[nextOffice] ?? 500),
      rivals: syncRivalsForTier(
        state.rivals,
        state.playerPartyId,
        nextOffice,
        rng,
        {
          homeWard: state.homeWard,
          homeVillage: state.homeVillage,
          ministry: assignedMinistry,
          playerPartyRole: state.playerPartyRole,
        }
      ),
      stats: {
        ...state.stats,
        approval: clamp(state.stats.approval + approvalDelta),
        integrity: clamp(state.stats.integrity + integrityDelta),
      },
      logs: [
        makeLog(
          state.age,
          state.year,
          ministerRejectNote && nextOffice === 3 ? 'scandal' : 'victory',
          ministerRejectNote && nextOffice === 3
            ? `Cabinet Appointment Blocked — Remaining MP`
            : `Won Election for ${getOfficeTitle(nextOffice, state.route)} (${performance.playerVoteSharePct}%)!`,
          `Finished #1 with ${performance.playerVoteSharePct}% (${performance.playerVotes.toLocaleString('en-US')} votes) at ${performance.turnoutPct}% turnout. ${feeNote}${
            assignedMinistry && nextOffice === 4 && !ministerRejectNote
              ? ` Assigned to ${MINISTRY_LABELS[assignedMinistry].name} (Qualified).`
              : ministerRejectNote
          }`
        ),
        ...next.logs,
      ],
    };

    if (isOppositionPresidentialWin && nextOffice === 6) {
      const formerPres = `${pickRandom(FIRST_NAMES, rng)} ${pickRandom(LAST_NAMES, rng)}`;
      const nextRulingPid: PartyId =
        next.playerPartyId === 'IND' ? 'BNF' : next.playerPartyId;
      const hung = !next.stateMetrics.coalitionFormed && performance.playerVoteSharePct < 52;
      const seatsCopy = { ...next.stateMetrics.partySeats };
      seatsCopy[nextRulingPid] = hung ? 31 : 38;
      seatsCopy[next.stateMetrics.rulingPartyId] = 16;
      const synced = syncSeatTotals(seatsCopy, nextRulingPid);

      next = {
        ...next,
        playerPartyId: nextRulingPid,
        route: 'ruling',
        isPartyLeader: true,
        stateMetrics: {
          ...next.stateMetrics,
          rulingPartyId: nextRulingPid,
          ...synced,
          treasury: Math.max(160, Math.round(next.stateMetrics.treasury * 0.25)),
          nationalDebt: Math.round(next.stateMetrics.nationalDebt * 1.18),
          rulingApproval: next.stats.approval,
        },
        stats: { ...next.stats, loyalty: clamp(44) },
        activeModal: { type: 'transfer_of_power', formerPresident: formerPres },
      };
    } else if (nextOffice === 6) {
      next = { ...next, route: 'ruling', isPartyLeader: true };
    }
  } else {
    const hadNomination =
      Boolean(state.primaryNominationSeat) ||
      state.primaryWonForOffice === preview.targetOffice;
    const forfeitArea = state.primaryNominationSeat?.areaName || areaLabel;
    const forfeitNote = hadNomination
      ? ` Nomination forfeited: your ${partyShort} primary ticket for ${forfeitArea} has been revoked — you must win a fresh primary before the next General Election.`
      : state.playerPartyId === 'IND'
      ? ` To run in the next General Election cycle, you must re-enter as an Independent and pay the nomination fee again.`
      : '';
    const campaignLossDebt = Math.round(totalCost * (preview.testTheWaters ? 0.65 : 0.45));
    const recognitionBump = preview.testTheWaters ? 6 : 3;
    const approvalHit = preview.testTheWaters ? 16 : 12;
    const loyaltyHit = preview.testTheWaters ? 14 : 10;
    const lostDefendedSeat = state.office === preview.targetOffice;
    next = {
      ...next,
      office: lostDefendedSeat ? 0 : next.office,
      ministry: lostDefendedSeat ? null : next.ministry,
      activeContestedOffice: null,
      primaryWonForOffice: null,
      primaryNominationSeat: null,
      pendingPrimaryApplications: [],
      bankDebt: state.bankDebt + campaignLossDebt,
      sealedIndictments: state.sealedIndictments + indictmentAdd,
      crimeHeat: clamp(state.crimeHeat + heatAdd),
      influence: clamp(state.influence + influenceDelta),
      nameRecognition: clamp((state.nameRecognition ?? 0) + recognitionBump),
      following: state.following + (preview.testTheWaters ? 180 * Math.max(1, preview.targetOffice) : 80),
      stats: {
        ...state.stats,
        approval: clamp(state.stats.approval - approvalHit),
        integrity: clamp(state.stats.integrity + integrityDelta),
        loyalty: clamp(state.stats.loyalty - loyaltyHit),
      },
      logs: [
        makeLog(
          state.age,
          state.year,
          'news',
          preview.testTheWaters
            ? `Defeated in Early Bid for ${newTitle}`
            : `Defeated in race for ${targetSpec.rulingTitle}`,
          `${performance.winnerName} won with ${performance.rows[0]?.supportPct ?? 0}% (you got ${performance.playerVoteSharePct}%). ${feeNote}${forfeitNote} Vendor debt added ${formatMoney(campaignLossDebt)} (-${approvalHit}% Approval, -${loyaltyHit}% Backing). Silver lining: +${recognitionBump} Name Recognition.`
        ),
        ...next.logs,
      ],
    };
  }

  const synced = syncPoliticalRolesAndTitles(next, rng);
  const resSynced = syncOfficialResidence(state, synced);
  const marginText =
    performance.marginPct >= 0
      ? `+${performance.marginPct}% (+${performance.marginVotes.toLocaleString('en-US')} votes)`
      : `${performance.marginPct}% (${performance.marginVotes.toLocaleString('en-US')} votes)`;
  const withChronicle = publishChronicleArticle(resSynced, {
    year: state.year,
    section: disqualified ? 'scandal' : 'parliament',
    kicker: disqualified
      ? 'Ballot Fraud Scandal'
      : won
      ? 'General Election Victory'
      : 'General Election Result',
    headline: disqualified
      ? `${state.playerName} Disqualified & Expelled Over Ballot Rigging!`
      : won
      ? `${state.playerName} Wins ${performance.officeTitle} (${performance.playerVoteSharePct}%)`
      : `${performance.winnerName} Wins ${performance.officeTitle} Over ${state.playerName}`,
    body: `${areaLabel} (Pop ${perfPop.toLocaleString('en-US')}, ${performance.turnoutPct}% turnout, ${performance.totalVotesCast.toLocaleString('en-US')} ballots cast): ${state.playerName} finished ${performance.rankLabel} with ${performance.playerVoteSharePct}% (${performance.playerVotes.toLocaleString('en-US')} votes, margin ${marginText}).`,
    isPlayerStory: true,
    isLead: true,
  });

  const keepTransferModal = withChronicle.activeModal.type === 'transfer_of_power';
  return {
    ...withChronicle,
    activeModal: keepTransferModal
      ? withChronicle.activeModal
      : { type: 'election_result', result: performance },
  };
}

/**
 * Resolves the Election Day Ballot Action Popup ('general_election_ballot')
 * when a scheduled General Election triggers for the player's single contested office.
 *
 * - 'fair': runs the ballot using the exact displayed standings unchanged.
 * - 'rig': charges cash + influence, applies a secret vote boost OR catches the
 *          player with real disqualification, lost office, party expulsion,
 *          criminal record, and fine logged to the Bank Statement.
 *
 * Highest final % ALWAYS wins deterministically.
 */
export function resolveGeneralElectionBallotChoice(
  state: GameState,
  choice: 'fair' | 'rig',
  rng: Rng = Math.random
): GameState {
  const modal =
    state.activeModal.type === 'general_election_ballot'
      ? state.activeModal
      : null;
  const contestedTier: ContestedOfficeTier | null =
    modal?.contestedTier ?? getActiveContestedOffice(state);

  if (contestedTier === null) {
    const tally = createGeneralElectionTally(state, rng, {
      contestedTierOverride: null,
    });
    return {
      ...state,
      activeModal: { type: 'general_election_tally', tally },
    };
  }

  const targetOffice = contestedTierToOfficeId(contestedTier);
  const thresholds = computePopulationElectionThresholds(state, targetOffice);
  const areaName = modal?.areaName ?? thresholds.areaName;
  const areaPopulation = modal?.areaPopulation ?? thresholds.areaPopulation;
  const rigParams = modal
    ? {
        rigCost: modal.rigCost,
        rigBoostPct: modal.rigBoostPct,
        rigRiskPct: modal.rigRiskPct,
        rigInfluenceCost: modal.rigInfluenceCost,
      }
    : getRigBallotParameters(state, contestedTier);

  const displayedStandings =
    modal?.standings ??
    getActiveContestStandings(
      { ...state, activeContestedOffice: contestedTier },
      contestedTier
    );

  let workingState: GameState = { ...state };
  let finalStandings = displayedStandings;
  let disqualified = false;
  const partyShort = getPartyShort(state.playerPartyId, state.customParty);
  let feeNote =
    state.playerPartyId === 'IND'
      ? 'Independent ballot — nomination fee paid personally.'
      : `Nomination fee covered by ${partyShort} party treasury.`;

  if (choice === 'rig') {
    if (workingState.bankBalance < rigParams.rigCost) {
      return {
        ...state,
        logs: [
          makeLog(
            state.age,
            state.year,
            'career',
            'Insufficient Funds to Rig Ballot',
            `Ballot rigging requires ${formatMoney(rigParams.rigCost)} in personal funds (have ${formatMoney(workingState.bankBalance)}). Choose Fair Vote instead.`
          ),
          ...state.logs,
        ].slice(0, 80),
      };
    }

    workingState = logBankTransaction(
      workingState,
      rigParams.rigCost,
      'outflow',
      'political',
      `General Election Ballot Rigging (${areaName}): -${formatMoney(rigParams.rigCost)}`
    );
    workingState = {
      ...workingState,
      influence: clamp(workingState.influence - rigParams.rigInfluenceCost),
      crimeHeat: clamp(workingState.crimeHeat + 24),
      stats: {
        ...workingState.stats,
        integrity: clamp(workingState.stats.integrity - 22),
      },
    };

    const caught = rng() * 100 < rigParams.rigRiskPct;
    if (caught) {
      disqualified = true;
      const fine = Math.round(rigParams.rigCost * 1.5);
      const oldParty = workingState.playerPartyId;
      workingState = logBankTransaction(
        workingState,
        fine,
        'outflow',
        'political',
        `Electoral Fraud Fine (${areaName}): -${formatMoney(fine)}`
      );
      const nextMemberships = {
        ...(workingState.partyMemberships ?? {
          BDP: 'none',
          BNF: 'none',
          BCP: 'none',
          AP: 'none',
          IND: 'member',
          CUSTOM: 'member',
        }),
        ...(oldParty !== 'IND' ? { [oldParty]: 'none' as const } : {}),
      };
      const fraudRecord = `Electoral Fraud / Ballot Rigging (${workingState.year}, ${areaName})`;
      feeNote = `CAUGHT rigging ballot! Disqualified, removed from office, expelled from ${partyShort}, criminal record filed & fined ${formatMoney(fine)}.`;
      workingState = {
        ...workingState,
        office: 0,
        ministry: null,
        playerPartyId: 'IND',
        route: 'independent',
        isPartyLeader: false,
        playerPartyRole: null,
        partyMemberships: nextMemberships,
        criminalRecord: [...(workingState.criminalRecord ?? []), fraudRecord],
        sealedIndictments: workingState.sealedIndictments + 1,
        crimeHeat: clamp(workingState.crimeHeat + 18),
        stats: {
          ...workingState.stats,
          approval: clamp(workingState.stats.approval - 26),
          loyalty: clamp(workingState.stats.loyalty - 30),
        },
        logs: [
          makeLog(
            workingState.age,
            workingState.year,
            'scandal',
            `DISQUALIFIED! Caught Rigging ${areaName} Ballot`,
            feeNote
          ),
          ...workingState.logs,
        ].slice(0, 80),
      };
      workingState = publishChronicleArticle(workingState, {
        year: workingState.year,
        section: 'scandal',
        kicker: 'Electoral Fraud Scandal',
        headline: `${workingState.playerName} Disqualified & Expelled Over ${areaName} Rigging`,
        body: feeNote,
        isPlayerStory: true,
        isLead: true,
      });
    } else {
      finalStandings = applyBoostToStandings(displayedStandings, rigParams.rigBoostPct);
      feeNote = `Secret +${rigParams.rigBoostPct}% ballot boost went undetected (${feeNote}).`;
    }
  } else {
    workingState = {
      ...workingState,
      stats: {
        ...workingState.stats,
        integrity: clamp(workingState.stats.integrity + 3),
      },
    };
  }

  const performance = buildGeneralElectionPerformanceFromStandings({
    state: workingState,
    targetOffice,
    standings: finalStandings,
    areaName,
    areaPopulation,
    turnoutPct: 62 + Math.floor(rng() * 16),
    feeNote,
    disqualified,
  });

  // Carry forward won seat as incumbent defense; clear everything on loss/disqualification.
  const carriedWin = performance.won && !disqualified && targetOffice >= 1 && targetOffice <= 3;
  const carriedNomSeat =
    carriedWin && workingState.playerPartyId !== 'IND'
      ? {
          office: targetOffice,
          partyId: workingState.playerPartyId,
          areaName,
          levelLabel: (targetOffice >= 3
            ? 'Constituency (Parliamentary)'
            : 'Ward (Council)') as 'Ward (Council)' | 'Constituency (Parliamentary)',
          wonYear: workingState.year,
        }
      : null;
  const postBallotState: GameState = {
    ...workingState,
    activeContestedOffice: carriedWin ? contestedTier : null,
    primaryWonForOffice: carriedNomSeat ? targetOffice : null,
    primaryNominationSeat: carriedNomSeat,
    pendingPrimaryApplications: [],
  };

  const tally = createGeneralElectionTally(postBallotState, rng, {
    precomputedPerformance: performance,
    contestedTierOverride: contestedTier,
    playerWonLocalOverride: performance.won,
  });

  return {
    ...postBallotState,
    activeModal: { type: 'general_election_tally', tally },
  };
}

export function resolveTransferOfPower(
  state: GameState,
  decision: 'prosecute' | 'amnesty',
  formerPresident: string
): GameState {
  if (decision === 'prosecute') {
    return {
      ...state,
      activeModal: { type: 'none' },
      stats: {
        ...state.stats,
        approval: clamp(state.stats.approval + 12),
        integrity: clamp(state.stats.integrity + 10),
        loyalty: clamp(state.stats.loyalty - 8),
      },
      stateMetrics: {
        ...state.stateMetrics,
        treasury: state.stateMetrics.treasury + 420,
      },
      logs: [
        makeLog(
          state.age,
          state.year,
          'career',
          `Prosecuted former President ${formerPresident}`,
          'Recovered $420M from regime slush funds. Holdover generals remain wary.'
        ),
        ...state.logs,
      ],
    };
  }

  return {
    ...state,
    activeModal: { type: 'none' },
    stats: {
      ...state.stats,
      approval: clamp(state.stats.approval - 9),
      integrity: clamp(state.stats.integrity - 8),
      loyalty: clamp(state.stats.loyalty + 14),
    },
    logs: [
      makeLog(
        state.age,
        state.year,
        'career',
        `Granted transition immunity to ${formerPresident}`,
        'Calmed the brass for peaceful handover, angering reform activists.'
      ),
      ...state.logs,
    ],
  };
}

// --- PARTY LEADER CONTROLS ---
export function allocatePartyCampaignFunds(
  state: GameState,
  tier: 'modest' | 'blitz'
): GameState {
  if (!state.isPartyLeader || state.inPrisonYears > 0 || state.actionPoints <= 0) {
    return state;
  }
  const cost = tier === 'modest' ? 25000 : 75000;
  if (state.bankBalance < cost) return state;

  const favorRuling = state.route !== 'opposition';
  const swing = tier === 'modest' ? 4500 : 14000;
  const unityGain = tier === 'modest' ? 8 : 16;

  return {
    ...state,
    actionPoints: state.actionPoints - 1,
    bankBalance: state.bankBalance - cost,
    stateMetrics: {
      ...state.stateMetrics,
      partyUnity: clamp(state.stateMetrics.partyUnity + unityGain),
    },
    stats: {
      ...state.stats,
      loyalty: clamp(state.stats.loyalty + (tier === 'modest' ? 6 : 12)),
      approval: clamp(state.stats.approval + (tier === 'modest' ? 3 : 6)),
    },
    settlements: state.settlements.map((s) => ({
      ...s,
      loyalists: favorRuling
        ? s.loyalists + Math.min(s.opposition, swing)
        : Math.max(0, s.loyalists - Math.round(swing * 0.5)),
      opposition: favorRuling
        ? Math.max(0, s.opposition - swing)
        : s.opposition + Math.round(swing * 0.5),
    })),
    logs: [
      makeLog(
        state.age,
        state.year,
        'career',
        `Allocated ${formatMoney(cost)} Party Campaign War Chest`,
        `Boosted Party Unity (+${unityGain}%) and mobilized ground organizers nationwide.`
      ),
      ...state.logs,
    ],
  };
}

// --- SETTLEMENTS (VILLAGES & TOWNS) ---
export function campaignInSettlement(
  state: GameState,
  settlementId: string
): GameState {
  if (state.inPrisonYears > 0 || state.actionPoints <= 0) return state;
  const target = state.settlements.find((s) => s.id === settlementId);
  if (!target) return state;

  const cost = target.kind === 'Village' ? 1200 : 3500;
  if (state.bankBalance < cost) return state;

  const lowTrustDrag =
    state.influence < 22 && state.deliveriesCompleted < 2 ? 0.42 : 1;
  const swing = Math.round(
    (target.kind === 'Village' ? 650 : 4200) *
      (1 + state.stats.smarts / 160) *
      lowTrustDrag
  );
  const favorRuling = state.route !== 'opposition';
  const isHome = target.name.toLowerCase().includes(state.homeVillage.toLowerCase());
  const needRes = resolveMatchingCitizenNeeds(
    state,
    ['youth_jobs', 'food', 'roads'],
    target.name,
    2
  );

  const updated = state.settlements.map((s) => {
    if (s.id !== settlementId) return s;
    const deltaL = favorRuling
      ? Math.min(s.opposition, swing)
      : -Math.min(s.loyalists, swing);
    const deltaO = favorRuling
      ? -Math.min(s.opposition, swing)
      : Math.min(s.loyalists, swing);
    return {
      ...s,
      loyalists: Math.max(0, s.loyalists + deltaL),
      opposition: Math.max(0, s.opposition + deltaO),
    };
  });

  return {
    ...state,
    actionPoints: state.actionPoints - 1,
    bankBalance: state.bankBalance - cost,
    homeWardTrust: isHome
      ? clamp(state.homeWardTrust + 5 + needRes.wardTrustDelta)
      : state.homeWardTrust,
    influence: clamp(state.influence + 1 + needRes.influenceDelta),
    following:
      state.following +
      Math.round((target.kind === 'Village' ? 85 : 320) * lowTrustDrag) +
      needRes.followingDelta,
    citizenNeeds: needRes.citizenNeeds,
    unansweredComplaints: Math.max(
      0,
      state.unansweredComplaints + needRes.unansweredDelta
    ),
    settlements: updated,
    stats: {
      ...state.stats,
      approval: clamp(state.stats.approval + needRes.approvalDelta),
      integrity: clamp(state.stats.integrity + needRes.integrityDelta),
    },
    rumors: needRes.rumor
      ? [needRes.rumor, ...state.rumors].slice(0, 24)
      : state.rumors,
    logs: [
      ...(needRes.log ? [needRes.log] : []),
      makeLog(
        state.age,
        state.year,
        'career',
        `Campaigned in ${target.name}`,
        `Spent ${formatMoney(cost)} holding rallies and door-to-door drives. Flipped ${swing.toLocaleString('en-US')} local voters${lowTrustDrag < 1 ? ' (skeptical voters want proven deliveries first!)' : ''}.`
      ),
      ...state.logs,
    ],
  };
}

export function investInSettlement(
  state: GameState,
  settlementId: string
): GameState {
  if (state.inPrisonYears > 0 || state.actionPoints <= 0) return state;
  const target = state.settlements.find((s) => s.id === settlementId);
  if (!target) return state;

  const usesTreasury = state.office >= 4;
  const treasuryCost = target.kind === 'Village' ? 65 : 160;
  const personalCost = target.kind === 'Village' ? 2800 : 8500;

  if (usesTreasury && state.stateMetrics.treasury < treasuryCost) return state;
  if (!usesTreasury && state.bankBalance < personalCost) return state;

  const swing = target.kind === 'Village' ? 950 : 6200;
  const favorRuling = state.route !== 'opposition';
  const isHome = target.name.toLowerCase().includes(state.homeVillage.toLowerCase());
  const needRes = resolveMatchingCitizenNeeds(
    state,
    ['water', 'medicine', 'roads', 'teachers'],
    target.name,
    4
  );

  const updated = state.settlements.map((s) => {
    if (s.id !== settlementId) return s;
    return {
      ...s,
      development: clamp(s.development + 8),
      unemployment: clamp(s.unemployment - 3, 4, 70),
      loyalists: favorRuling
        ? s.loyalists + Math.min(s.opposition, swing)
        : Math.max(0, s.loyalists - Math.round(swing * 0.4)),
      opposition: favorRuling
        ? Math.max(0, s.opposition - swing)
        : s.opposition + Math.round(swing * 0.6),
    };
  });

  const invested: GameState = {
    ...state,
    actionPoints: state.actionPoints - 1,
    bankBalance: usesTreasury ? state.bankBalance : state.bankBalance - personalCost,
    homeWardTrust: isHome
      ? clamp(state.homeWardTrust + 8 + needRes.wardTrustDelta)
      : state.homeWardTrust,
    influence: clamp(state.influence + 3 + needRes.influenceDelta),
    following:
      state.following +
      (target.kind === 'Village' ? 320 : 1200) +
      needRes.followingDelta,
    deliveriesCompleted: state.deliveriesCompleted + 1,
    citizenNeeds: needRes.citizenNeeds,
    unansweredComplaints: Math.max(
      0,
      state.unansweredComplaints + needRes.unansweredDelta
    ),
    settlements: updated,
    stateMetrics: {
      ...state.stateMetrics,
      treasury: usesTreasury
        ? state.stateMetrics.treasury - treasuryCost
        : state.stateMetrics.treasury,
      unemploymentRate: Math.max(
        4,
        Number((state.stateMetrics.unemploymentRate - 0.6).toFixed(1))
      ),
    },
    stats: {
      ...state.stats,
      approval: clamp(state.stats.approval + needRes.approvalDelta),
      integrity: clamp(state.stats.integrity + needRes.integrityDelta),
    },
    rumors: needRes.rumor
      ? [needRes.rumor, ...state.rumors].slice(0, 24)
      : state.rumors,
    logs: [
      ...(needRes.log ? [needRes.log] : []),
      makeLog(
        state.age,
        state.year,
        'career',
        `Invested development project in ${target.name}`,
        usesTreasury
          ? `Allocated $${treasuryCost}M Treasury for roads, clinics & jobs. Development +8%, Approval ${needRes.approvalDelta >= 0 ? '+' : ''}${needRes.approvalDelta}%.`
          : `Funded ${formatMoney(personalCost)} community boreholes & clinic repairs. Development +8%, Approval ${needRes.approvalDelta >= 0 ? '+' : ''}${needRes.approvalDelta}%.`
      ),
      ...state.logs,
    ],
  };
  return evaluateAndUnlockNationalMilestones(noteInfraProjectCompleted(invested, 1));
}

// --- 32+ LIVING NPC POOL: BRIBES, GIFTS, SPY, APPOINT, PROMOTE, FIRE, ELIMINATE ---
export function bribeOrGiftNpc(
  state: GameState,
  npcId: string,
  gift: 'cash' | 'car' | 'plot'
): GameState {
  if (state.inPrisonYears > 0 || state.actionPoints <= 0) return state;
  const target = state.personnel.find((a) => a.id === npcId && a.alive);
  if (!target) return state;

  const cost = gift === 'cash' ? 4000 : gift === 'car' ? 22000 : 55000;
  if (state.bankBalance < cost) return state;

  const loyaltyGain = gift === 'cash' ? 14 : gift === 'car' ? 26 : 42;
  const heatAdd = gift === 'cash' ? 4 : gift === 'car' ? 6 : 8;

  const updated = state.personnel.map((a) => {
    if (a.id !== npcId) return a;
    const newLoy = clamp(a.loyalty + loyaltyGain);
    const stillPlotting = newLoy >= 75 ? false : a.isPlotting;
    const stillBitter = newLoy >= 65 ? false : a.bitter;
    return {
      ...a,
      loyalty: newLoy,
      isFriend: newLoy >= 68 || gift !== 'cash',
      isPlotting: stillPlotting,
      bitter: stillBitter,
      mood: deriveMood({ loyalty: newLoy, bitter: stillBitter, isPlotting: stillPlotting }),
      thought:
        newLoy >= 75
          ? 'Pledges personal loyalty to your political camp.'
          : a.thought,
    };
  });

  const giftLabel =
    gift === 'cash'
      ? 'handed a cash envelope ($4,000)'
      : gift === 'car'
      ? 'gifted a luxury SUV ($22,000)'
      : 'deeded a prime urban land plot ($55,000)';

  return {
    ...state,
    actionPoints: state.actionPoints - 1,
    bankBalance: state.bankBalance - cost,
    crimeHeat: clamp(state.crimeHeat + heatAdd),
    personnel: updated,
    stats: {
      ...state.stats,
      integrity: clamp(state.stats.integrity - 4),
      loyalty: clamp(state.stats.loyalty + 3),
    },
    logs: [
      makeLog(
        state.age,
        state.year,
        'finance',
        `Cultivated ${target.name} (+${loyaltyGain}% Loyalty)`,
        `You ${giftLabel}. They are now firmly inside your patronage orbit.`
      ),
      ...state.logs,
    ],
  };
}

export function investigateNpc(state: GameState, npcId: string): GameState {
  if (state.inPrisonYears > 0 || state.actionPoints <= 0) return state;
  const intelChief = state.personnel.find(
    (a) => a.alive && a.portfolio === 'IntelChief'
  );
  const freeIntel = state.office === 6 && intelChief?.isFriend;
  const cost = freeIntel ? 0 : 3000;
  if (state.bankBalance < cost) return state;

  const target = state.personnel.find((a) => a.id === npcId && a.alive);
  if (!target) return state;

  const updated = state.personnel.map((a) =>
    a.id === npcId ? { ...a, plotDiscovered: true } : a
  );

  return {
    ...state,
    actionPoints: state.actionPoints - 1,
    bankBalance: state.bankBalance - cost,
    personnel: updated,
    logs: [
      makeLog(
        state.age,
        state.year,
        target.isPlotting ? 'crisis' : 'news',
        target.isPlotting
          ? `Intel Alert: ${target.name} IS plotting against you!`
          : `Background sweep cleared ${target.name}`,
        target.isPlotting
          ? `Surveillance confirms: "${target.thought}"`
          : `Loyalty ${target.loyalty}% · Integrity ${target.integrity}% · ${target.ideology}.`
      ),
      ...state.logs,
    ],
  };
}

export function appointNpcToPortfolio(
  state: GameState,
  npcId: string,
  portfolio: PortfolioSlot
): GameState {
  if (state.actionPoints <= 0 || !canManagePartyAndCabinet(state)) return state;
  const canAppointRuling = state.office === 6 && RULING_PORTFOLIOS.includes(portfolio);
  const canAppointShadow =
    (state.office >= 5 || state.isPartyLeader || state.playerPartyId === 'CUSTOM') &&
    state.route !== 'ruling' &&
    OPPOSITION_PORTFOLIOS.includes(portfolio);

  if (!canAppointRuling && !canAppointShadow) return state;

  const target = state.personnel.find((a) => a.id === npcId && a.alive && !a.retired);
  if (!target) return state;

  const MINISTER_SLOTS: PortfolioSlot[] = [
    'Finance',
    'Defence',
    'HomeAffairs',
    'ForeignAffairs',
    'Health',
    'Infrastructure',
  ];
  if (
    canAppointRuling &&
    MINISTER_SLOTS.includes(portfolio) &&
    target.role !== 'MP' &&
    target.role !== 'Minister'
  ) {
    return {
      ...state,
      logs: [
        makeLog(
          state.age,
          state.year,
          'scandal',
          `Constitutional Block: ${target.name} Cannot Hold Cabinet Ministry`,
          `Under Botswana parliamentary rules, Cabinet Ministers (${PORTFOLIO_LABELS[portfolio]}) must be appointed from sitting MPs.`
        ),
        ...state.logs,
      ].slice(0, 80),
    };
  }

  const label = PORTFOLIO_LABELS[portfolio];
  const updated = state.personnel.map((a) => {
    if (a.id === npcId) {
      const nextLoy = clamp(a.loyalty + 14);
      const nextFaction: RouteType = canAppointShadow ? 'opposition' : a.faction;
      return {
        ...a,
        faction: nextFaction,
        portfolio,
        loyalty: nextLoy,
        bitter: false,
        mood: deriveMood({ loyalty: nextLoy, bitter: false, isPlotting: a.isPlotting }),
        thought: `Serving proudly as ${label}.`,
      };
    }
    if (portfolio !== 'None' && a.portfolio === portfolio) {
      const nextLoy = clamp(a.loyalty - 18);
      const becomesBitter = true;
      const nowPlotting = nextLoy < 46 ? true : a.isPlotting;
      return {
        ...a,
        portfolio: 'None' as PortfolioSlot,
        loyalty: nextLoy,
        bitter: becomesBitter,
        isPlotting: nowPlotting,
        mood: deriveMood({ loyalty: nextLoy, bitter: becomesBitter, isPlotting: nowPlotting }),
        thought: `Bitter after losing ${label} in your reshuffle.`,
      };
    }
    return a;
  });

  const guardBonus = portfolio === 'ArmyChief' && target.isFriend ? 10 : 4;

  return {
    ...state,
    actionPoints: state.actionPoints - 1,
    personnel: updated,
    stats: {
      ...state.stats,
      loyalty: clamp(state.stats.loyalty + guardBonus),
    },
    logs: [
      makeLog(
        state.age,
        state.year,
        'career',
        `Appointed ${target.name} as ${label}`,
        target.integrity < 42
          ? 'Installed into key seat—warning: low integrity may mean silent Treasury skimming.'
          : target.competence >= 75 && target.ideology === 'Reformist'
          ? 'Competent Reformist boosts GDP growth, though popularity may fuel future rivalry.'
          : 'Portfolio assignment strengthened your leadership team.'
      ),
      ...state.logs,
    ],
  };
}

export function fireNpc(
  state: GameState,
  npcId: string,
  rng: Rng = Math.random
): GameState {
  if (!canManagePartyAndCabinet(state) || state.actionPoints <= 0) {
    return state;
  }
  const target = state.personnel.find((a) => a.id === npcId && a.alive);
  if (!target) return state;

  const isPopularRival = target.popularity >= 65 && target.loyalty < 55;
  const leakedScandal = isPopularRival && rng() < 0.75;

  const updated = state.personnel.map((a) => {
    if (a.id !== npcId) return a;
    const nextLoy = clamp(a.loyalty - 28);
    return {
      ...a,
      portfolio: 'None' as PortfolioSlot,
      bitter: true,
      isPlotting: isPopularRival || nextLoy < 40,
      loyalty: nextLoy,
      mood: (isPopularRival ? 'Plotting' : 'Bitter') as NpcMood,
      thought: isPopularRival
        ? 'Furious after dismissal—leaking files & plotting a No Confidence rebellion.'
        : 'Stripped of portfolio and sidelined on the backbenches.',
    };
  });

  return {
    ...state,
    actionPoints: state.actionPoints - 1,
    personnel: updated,
    stateMetrics: {
      ...state.stateMetrics,
      partyUnity: clamp(state.stateMetrics.partyUnity - (isPopularRival ? 10 : 4)),
    },
    stats: {
      ...state.stats,
      loyalty: clamp(state.stats.loyalty + (isPopularRival ? -4 : 4)),
      approval: clamp(state.stats.approval - (leakedScandal ? 7 : 3)),
    },
    logs: [
      makeLog(
        state.age,
        state.year,
        leakedScandal ? 'scandal' : 'career',
        `Dismissed ${target.name} from ${PORTFOLIO_LABELS[target.portfolio]}`,
        leakedScandal
          ? `Popular rival turned bitter and leaked damaging memos (-7% Approval)! Watch for No Confidence plots.`
          : 'Revoked their portfolio and parliamentary whip.'
      ),
      ...state.logs,
    ],
  };
}

export function extrajudicialKillNpc(
  state: GameState,
  npcId: string,
  rng: Rng = Math.random
): GameState {
  if (state.office !== 6 || state.actionPoints <= 0) return state;
  const target = state.personnel.find((a) => a.id === npcId && a.alive);
  if (!target) return state;
  const cost = 15000;
  if (state.bankBalance < cost) return state;

  const leaked = rng() < 0.45;
  const updated = state.personnel.map((a) =>
    a.id === npcId
      ? {
          ...a,
          alive: false,
          isPlotting: false,
          portfolio: 'None' as PortfolioSlot,
          thought: 'Deceased in an unexplained midnight incident.',
        }
      : { ...a, loyalty: clamp(a.loyalty - (leaked ? 10 : 3)) }
  );

  return {
    ...state,
    actionPoints: state.actionPoints - 1,
    bankBalance: state.bankBalance - cost,
    sealedIndictments: state.sealedIndictments + 2,
    crimeHeat: clamp(state.crimeHeat + 26),
    personnel: updated,
    stateMetrics: {
      ...state.stateMetrics,
      sanctionsActive: state.stateMetrics.sanctionsActive || leaked,
      oppositionTrust: clamp(state.stateMetrics.oppositionTrust + (leaked ? 10 : -5)),
    },
    stats: {
      ...state.stats,
      integrity: clamp(state.stats.integrity - 22),
      approval: clamp(state.stats.approval - (leaked ? 14 : 4)),
    },
    logs: [
      makeLog(
        state.age,
        state.year,
        'crisis',
        `${target.name} died in covert state operation`,
        leaked
          ? 'Human rights groups linked the killing to intelligence agents. Foreign sanctions triggered & +2 Sealed Indictments.'
          : 'Eliminated threat quietly under cover of an official traffic accident (+2 Indictments).'
      ),
      ...state.logs,
    ],
  };
}

// --- PARLIAMENTARY VOTING & MOTION OF NO CONFIDENCE ---
const BILL_DEFINITIONS: Record<
  BillEffectId,
  { title: string; category: string; description: string; costMillions: number }
> = {
  wage_hike: {
    title: 'National Living Wage Act ($550/mo)',
    category: 'Labor Reform',
    description: 'Raises statutory minimum wage to $550/mo. Unions cheer; business lobbyists resist.',
    costMillions: 80,
  },
  school_grant: {
    title: 'Universal Student Allowance Act',
    category: 'Education',
    description: 'Guarantees free tuition and stipends nationwide (-$160M/yr Treasury).',
    costMillions: 160,
  },
  jobs_bill: {
    title: 'Industrial Jobs & Public Works Bill',
    category: 'Economy',
    description: 'Funds factories and provincial highways (-$240M Treasury, -3.5% Unemployment, +4% GDP).',
    costMillions: 240,
  },
  infra_bill: {
    title: 'National Power Grid Modernization Bill',
    category: 'Infrastructure',
    description: 'Eliminates blackouts and boosts national GDP +6% (-$290M Treasury).',
    costMillions: 290,
  },
  police_bill: {
    title: 'Tactical Policing & Border Security Bill',
    category: 'Security',
    description: 'Expands police strength +12% and cuts urban crime (-$170M Treasury).',
    costMillions: 170,
  },
  military_bill: {
    title: 'Defense Readiness & Barracks Pay Act',
    category: 'Defense',
    description: 'Expands Military Strength +10% & Guard Loyalty +14% (-$210M Treasury).',
    costMillions: 210,
  },
  anti_corruption_bill: {
    title: 'Independent Procurement Audit Act',
    category: 'Governance',
    description: 'Recovers $220M Treasury and boosts Approval +7%, but lowers corrupt ally loyalty.',
    costMillions: 0,
  },
  tax_hike_bill: {
    title: 'Emergency Corporate & VAT Tax Hike',
    category: 'Fiscal Revenue',
    description: 'Raises national tax rate to HIGH (+Treasury revenue, -Approval, slower business growth).',
    costMillions: 0,
  },
  imf_austerity_bill: {
    title: 'IMF Stabilization & Loan Ratification',
    category: 'Debt & Lending',
    description: 'Injects +$900M Treasury cash (+$980M Debt) with Austerity conditions.',
    costMillions: 0,
  },
  stimulus_budget_bill: {
    title: 'National Economic Stimulus Budget',
    category: 'Fiscal Stimulus',
    description: 'Cuts taxes to LOW and invests $220M to boost GDP growth +3.5%.',
    costMillions: 220,
  },
};

export function proposeParliamentaryBill(
  state: GameState,
  billId: BillEffectId
): GameState {
  if (state.office < 3 || state.inPrisonYears > 0 || state.actionPoints <= 0) {
    return state;
  }
  const def = BILL_DEFINITIONS[billId];
  const bitterCount = state.personnel.filter(
    (p) => p.alive && p.faction === 'ruling' && (p.bitter || p.isPlotting)
  ).length;

  // Ideology clashes cause backbench rebellions even with a majority
  const activeRuling = state.personnel.filter(
    (p) => p.alive && !p.retired && p.faction === 'ruling'
  );
  let ideologyRebels = 0;
  const clashNotes: string[] = [];

  if (billId === 'anti_corruption_bill' || billId === 'school_grant' || billId === 'wage_hike') {
    const hardliners = activeRuling.filter((p) => p.ideology === 'Hardliner').length;
    ideologyRebels += hardliners * 2;
    if (hardliners > 0) clashNotes.push(`${hardliners} Hardliners oppose progressive spending/audits`);
  }
  if (billId === 'imf_austerity_bill' || billId === 'tax_hike_bill' || billId === 'police_bill') {
    const populists = activeRuling.filter(
      (p) => p.ideology === 'Populist' || p.ideology === 'Reformist'
    ).length;
    ideologyRebels += Math.round(populists * 1.5);
    if (populists > 0) clashNotes.push(`${populists} Populists/Reformists revolt against austerity/taxes`);
  }
  if (billId === 'stimulus_budget_bill') {
    const techies = activeRuling.filter((p) => p.ideology === 'Technocrat').length;
    ideologyRebels += techies;
    if (techies > 0) clashNotes.push(`${techies} Technocrats warn of deficit risk`);
  }

  const rulingSupport = Math.max(
    10,
    state.stateMetrics.rulingSeats -
      bitterCount * 2 -
      ideologyRebels -
      (state.stats.approval < 45 ? 4 : 0)
  );
  const oppositionSupport =
    state.route === 'opposition'
      ? Math.round(state.stateMetrics.oppositionSeats * 0.8)
      : Math.round(state.stateMetrics.oppositionSeats * 0.15);
  const rebelVotes = state.stateMetrics.rulingSeats - rulingSupport;

  const bill: PendingBill = {
    id: billId,
    title: def.title,
    category: def.category,
    description: def.description,
    rulingSupport,
    oppositionSupport,
    rebelVotes,
    rebelReasons: clashNotes[0] ?? 'Factional whip disagreements',
    totalSeats: TOTAL_PARLIAMENT_SEATS,
    neededVotes: PARLIAMENT_MAJORITY_SEATS,
    costMillions: def.costMillions,
  };

  return {
    ...state,
    activeModal: { type: 'parliament_vote', bill },
  };
}

export function resolveParliamentaryVote(
  state: GameState,
  bill: PendingBill,
  tactic: ParliamentTactic,
  rng: Rng = Math.random
): GameState {
  if (tactic === 'bribe_mps' && state.bankBalance < 35000) return state;

  let baseVotes =
    state.route === 'opposition'
      ? bill.oppositionSupport + Math.round(bill.rebelVotes * 0.7)
      : bill.rulingSupport + Math.round(bill.oppositionSupport * 0.3);

  let costCash = 0;
  let integrityDelta = 0;
  let loyaltyDelta = 0;
  let heatAdd = 0;
  let indictmentAdd = 0;

  if (tactic === 'whip') {
    baseVotes += Math.round((state.stateMetrics.partyUnity - 50) * 0.35);
    loyaltyDelta = -2;
  } else if (tactic === 'compromise') {
    baseVotes += 12;
    integrityDelta = 4;
  } else if (tactic === 'promise_cabinet') {
    baseVotes += 15;
    loyaltyDelta = -6;
    integrityDelta = -4;
  } else if (tactic === 'bribe_mps') {
    costCash = 35000;
    baseVotes += 22;
    heatAdd = 16;
    indictmentAdd = 1;
    integrityDelta = -12;
  }

  const totalVotes = clamp(
    baseVotes + Math.floor(rng() * 5) - 2,
    8,
    TOTAL_PARLIAMENT_SEATS - 2
  );
  const passed = totalVotes >= bill.neededVotes;

  let nextMetrics = { ...state.stateMetrics };
  let approvalDelta = passed ? 5 : -5;

  if (passed) {
    if (bill.costMillions > 0 && nextMetrics.treasury >= bill.costMillions) {
      nextMetrics.treasury -= bill.costMillions;
    }
    if (bill.id === 'wage_hike') {
      nextMetrics.minimumWage = 550;
      nextMetrics.inflationRate = Number((nextMetrics.inflationRate + 0.8).toFixed(1));
    } else if (bill.id === 'school_grant') {
      nextMetrics.schoolAllowance = 'generous';
    } else if (bill.id === 'jobs_bill') {
      nextMetrics.gdp = Number((nextMetrics.gdp * 1.04).toFixed(1));
      nextMetrics.unemploymentRate = Math.max(
        4,
        Number((nextMetrics.unemploymentRate - 3.5).toFixed(1))
      );
    } else if (bill.id === 'infra_bill') {
      nextMetrics.gdp = Number((nextMetrics.gdp * 1.06).toFixed(1));
    } else if (bill.id === 'police_bill') {
      nextMetrics.policeStrength = clamp(nextMetrics.policeStrength + 12);
    } else if (bill.id === 'military_bill') {
      nextMetrics.militaryStrength = clamp(nextMetrics.militaryStrength + 10);
      loyaltyDelta += 12;
    } else if (bill.id === 'anti_corruption_bill') {
      nextMetrics.treasury += 220;
      integrityDelta += 8;
      approvalDelta += 3;
    } else if (bill.id === 'tax_hike_bill') {
      nextMetrics.taxRate = 'high';
      nextMetrics.treasury += 240;
      approvalDelta -= 6;
    } else if (bill.id === 'imf_austerity_bill') {
      nextMetrics.treasury += 900;
      nextMetrics.nationalDebt += 980;
      nextMetrics.austerityActive = true;
      approvalDelta -= 7;
    } else if (bill.id === 'stimulus_budget_bill') {
      nextMetrics.taxRate = 'low';
      nextMetrics.gdp = Number((nextMetrics.gdp * 1.035).toFixed(1));
      approvalDelta += 6;
    }
  }

  const billNeedTags =
    bill.id === 'wage_hike' || bill.id === 'jobs_bill'
      ? (['youth_jobs', 'food'] as const)
      : bill.id === 'school_grant'
      ? (['teachers'] as const)
      : bill.id === 'infra_bill'
      ? (['roads', 'water'] as const)
      : bill.id === 'anti_corruption_bill'
      ? (['corruption'] as const)
      : (['medicine', 'food'] as const);

  const needRes = passed
    ? resolveMatchingCitizenNeeds(
        state,
        [...billNeedTags],
        state.homeWard,
        approvalDelta,
        rng
      )
    : null;

  const finalApprovalDelta = needRes ? needRes.approvalDelta : approvalDelta;

  return {
    ...state,
    actionPoints: Math.max(0, state.actionPoints - 1),
    bankBalance: state.bankBalance - costCash,
    crimeHeat: clamp(state.crimeHeat + heatAdd),
    sealedIndictments: state.sealedIndictments + indictmentAdd,
    influence: clamp(
      state.influence + (passed ? 3 : 0) + (needRes?.influenceDelta ?? 0)
    ),
    following: state.following + (passed ? 1600 : 0) + (needRes?.followingDelta ?? 0),
    deliveriesCompleted: state.deliveriesCompleted + (passed ? 1 : 0),
    citizenNeeds: needRes ? needRes.citizenNeeds : state.citizenNeeds,
    unansweredComplaints: Math.max(
      0,
      state.unansweredComplaints + (needRes?.unansweredDelta ?? 0)
    ),
    activeModal: { type: 'none' },
    stateMetrics: nextMetrics,
    stats: {
      ...state.stats,
      approval: clamp(state.stats.approval + finalApprovalDelta),
      integrity: clamp(
        state.stats.integrity + integrityDelta + (needRes?.integrityDelta ?? 0)
      ),
      loyalty: clamp(state.stats.loyalty + loyaltyDelta),
    },
    rumors: needRes?.rumor
      ? [needRes.rumor, ...state.rumors].slice(0, 24)
      : state.rumors,
    logs: [
      ...(needRes?.log ? [needRes.log] : []),
      makeLog(
        state.age,
        state.year,
        passed ? 'victory' : 'news',
        passed
          ? `Parliament PASSED ${bill.title} (${totalVotes}-to-${TOTAL_PARLIAMENT_SEATS - totalVotes})`
          : `Parliament REJECTED ${bill.title} (${totalVotes}-to-${TOTAL_PARLIAMENT_SEATS - totalVotes})`,
        tactic === 'bribe_mps'
          ? 'Cash envelopes swung backbench votes (+16 Crime Heat, +1 Indictment).'
          : passed
          ? `Floor tactic "${tactic.replace('_', ' ')}" secured the majority.`
          : 'Rebels and opposition MPs blocked the measure.'
      ),
      ...state.logs,
    ],
  };
}

export function launchNoConfidenceMotion(state: GameState): GameState {
  if (state.office < 3 || state.office === 6 || state.inPrisonYears > 0) {
    return state;
  }
  const motion: NoConfidenceState = {
    target: 'incumbent',
    sponsorName: state.playerName,
    rulingDefectors: state.personnel.filter(
      (p) => p.alive && p.faction === 'ruling' && (p.bitter || p.loyalty < 45)
    ).length,
    oppositionVotes: state.stateMetrics.oppositionSeats + state.stateMetrics.independentSeats,
    totalSeats: TOTAL_PARLIAMENT_SEATS,
    neededVotes: PARLIAMENT_MAJORITY_SEATS,
  };
  return {
    ...state,
    activeModal: { type: 'no_confidence', motion },
  };
}

export function resolveNoConfidenceMotion(
  state: GameState,
  motion: NoConfidenceState,
  choice: 'bribe_defectors' | 'rally_public' | 'concede_reforms',
  rng: Rng = Math.random
): GameState {
  if (choice === 'bribe_defectors' && state.bankBalance < 45000) return state;

  let costCash = 0;
  let heatAdd = 0;
  let indictAdd = 0;
  let caughtBribing = false;

  if (motion.target === 'incumbent') {
    let support = motion.oppositionVotes + motion.rulingDefectors;
    if (choice === 'bribe_defectors') {
      costCash = 45000;
      heatAdd = 22;
      indictAdd = 1;
      support += 18;
      caughtBribing = rng() < 0.35;
    } else if (choice === 'rally_public') {
      support += Math.round((state.stats.approval - 45) * 0.3);
    } else {
      support += 9;
    }

    if (caughtBribing) {
      const stingResult: GameState = {
        ...state,
        bankBalance: state.bankBalance - costCash,
        crimeHeat: clamp(state.crimeHeat + heatAdd),
        sealedIndictments: state.sealedIndictments + indictAdd,
        inPrisonYears: 1,
        office: 0,
        ministry: null,
        isPartyLeader: false,
        playerPartyRole: null,
        partyStructures: clearPlayerFromPartySlots(state, rng),
        activeModal: { type: 'none' },
        stats: {
          ...state.stats,
          approval: clamp(state.stats.approval - 16),
          integrity: clamp(state.stats.integrity - 18),
        },
        logs: [
          makeLog(
            state.age,
            state.year,
            'scandal',
            'Sting Exposed MP Bribery in No Confidence Plot!',
            'Anti-corruption officers recorded you handing $45,000 to defecting Ruling MPs. Jailed 1 year!'
          ),
          ...state.logs,
        ],
      };
      return syncOfficialResidence(state, syncPoliticalRolesAndTitles(stingResult, rng));
    }

    const won = support >= motion.neededVotes;
    const motionSeatsCopy = { ...state.stateMetrics.partySeats };
    if (won) {
      motionSeatsCopy[state.stateMetrics.rulingPartyId] = 28;
      motionSeatsCopy.BNF = 24;
    }
    const motionSynced = won
      ? syncSeatTotals(motionSeatsCopy, state.stateMetrics.rulingPartyId)
      : null;

    const motionResult: GameState = {
      ...state,
      bankBalance: state.bankBalance - costCash,
      crimeHeat: clamp(state.crimeHeat + heatAdd),
      sealedIndictments: state.sealedIndictments + indictAdd,
      activeModal: { type: 'none' },
      stateMetrics: won && motionSynced
        ? {
            ...state.stateMetrics,
            rulingApproval: clamp(state.stateMetrics.rulingApproval - 18),
            oppositionTrust: clamp(state.stateMetrics.oppositionTrust + 16),
            ...motionSynced,
          }
        : state.stateMetrics,
      stats: {
        ...state.stats,
        approval: clamp(state.stats.approval + (won ? 12 : -6)),
        loyalty: clamp(state.stats.loyalty + (won ? 10 : -5)),
      },
      logs: [
        makeLog(
          state.age,
          state.year,
          won ? 'victory' : 'news',
          won
            ? `No Confidence Motion PASSED (${support}-to-${TOTAL_PARLIAMENT_SEATS - support})!`
            : `No Confidence Motion Fell Short (${support}/${motion.neededVotes})`,
          won
            ? 'Government collapsed into minority status—your faction surged ahead!'
            : 'Ruling whips held the floor against your motion.'
        ),
        ...state.logs,
      ],
    };
    return syncOfficialResidence(state, syncPoliticalRolesAndTitles(motionResult, rng));
  }

  // Player is President defending against a bitter rival's No Confidence Vote
  let surviveScore =
    state.stateMetrics.rulingSeats -
    motion.rulingDefectors +
    (choice === 'bribe_defectors' ? 12 : choice === 'concede_reforms' ? 9 : 6);

  if (choice === 'bribe_defectors') {
    costCash = 45000;
    heatAdd = 20;
    indictAdd = 1;
  }

  const survived = surviveScore >= motion.neededVotes;
  if (!survived) {
    const oustedState: GameState = {
      ...state,
      office: 3,
      ministry: null,
      isPartyLeader: false,
      playerPartyRole: null,
      partyStructures: clearPlayerFromPartySlots(state, rng),
      activeModal: { type: 'none' },
      stats: {
        ...state.stats,
        approval: clamp(state.stats.approval - 18),
        loyalty: clamp(state.stats.loyalty - 16),
      },
      logs: [
        makeLog(
          state.age,
          state.year,
          'crisis',
          `Ousted by Parliament in Vote of No Confidence (${TOTAL_PARLIAMENT_SEATS - surviveScore}-to-${surviveScore})!`,
          `${motion.sponsorName} unified rebels and opposition MPs to strip your Presidency.`
        ),
        ...state.logs,
      ],
    };
    return syncOfficialResidence(state, syncPoliticalRolesAndTitles(oustedState, rng));
  }

  return {
    ...state,
    bankBalance: state.bankBalance - costCash,
    crimeHeat: clamp(state.crimeHeat + heatAdd),
    sealedIndictments: state.sealedIndictments + indictAdd,
    activeModal: { type: 'none' },
    stats: {
      ...state.stats,
      approval: clamp(state.stats.approval + (choice === 'concede_reforms' ? 5 : -3)),
      integrity: clamp(state.stats.integrity + (choice === 'concede_reforms' ? 4 : -10)),
      loyalty: clamp(state.stats.loyalty + 6),
    },
    logs: [
      makeLog(
        state.age,
        state.year,
        'victory',
        `Survived Motion of No Confidence led by ${motion.sponsorName}`,
        'Held your parliamentary majority together on the decisive floor vote.'
      ),
      ...state.logs,
    ],
  };
}

// --- BUSINESSES ---
export function buyOrUpgradeBusiness(
  state: GameState,
  businessId: string
): GameState {
  if (state.inPrisonYears > 0 || state.actionPoints <= 0) return state;
  const spec = BUSINESS_CATALOG.find((b) => b.id === businessId);
  if (!spec) return state;

  const existing = state.businesses.find((b) => b.id === businessId);
  const cost = existing
    ? Math.round(spec.cost * 0.7 * existing.level)
    : spec.cost;

  if (state.bankBalance < cost) return state;

  const updated = existing
    ? state.businesses.map((b) =>
        b.id === businessId ? { ...b, level: b.level + 1 } : b
      )
    : [...state.businesses, { id: businessId, level: 1 }];

  const boughtBizState: GameState = {
    ...state,
    actionPoints: state.actionPoints - 1,
    bankBalance: state.bankBalance - cost,
    businesses: updated,
    logs: [
      makeLog(
        state.age,
        state.year,
        'finance',
        existing
          ? `Expanded ${spec.name} to Tier ${existing.level + 1}`
          : `Acquired ${spec.name}`,
        `Invested ${formatMoney(cost)} into ${spec.sector}. Generates annual dividends.`
      ),
      ...state.logs,
    ],
  };
  return existing
    ? boughtBizState
    : checkDormantJudgmentOnAssetPurchase(boughtBizState, spec.name);
}

// --- CABINET MINISTER DUTIES ---
export function performMinistryDuty(
  state: GameState,
  mode: 'mandate' | 'skim',
  rng: Rng = Math.random
): GameState {
  if (state.office !== 4 || !state.ministry || state.actionPoints <= 0) {
    return state;
  }
  const mInfo = MINISTRY_LABELS[state.ministry];

  if (mode === 'skim') {
    const cap = getTierEarningCap(state.office, state.influence);
    const skimCash = Math.min(38000 + Math.floor(rng() * 24000), cap);
    return {
      ...state,
      actionPoints: state.actionPoints - 1,
      ministryWorkDoneThisYear: true,
      bankBalance: state.bankBalance + skimCash,
      sealedIndictments: state.sealedIndictments + 1,
      crimeHeat: clamp(state.crimeHeat + 18),
      stats: {
        ...state.stats,
        integrity: clamp(state.stats.integrity - 14),
        approval: clamp(state.stats.approval - 5),
      },
      logs: [
        makeLog(
          state.age,
          state.year,
          'scandal',
          `Skimmed ${formatMoney(skimCash)} from ${mInfo.name}`,
          'Inflated vendor invoices routed funds to your private trust. Crime Heat +18.'
        ),
        ...state.logs,
      ],
    };
  }

  const nextMetrics = { ...state.stateMetrics };
  const qualMult = state.ministerQualified === false ? 0.55 : 1;
  if (state.ministry === 'finance') {
    nextMetrics.treasury += Math.round(180 * qualMult);
    nextMetrics.inflationRate = Math.max(
      2.5,
      Number((nextMetrics.inflationRate - 0.8 * qualMult).toFixed(1))
    );
  } else if (state.ministry === 'defense') {
    nextMetrics.militaryStrength = clamp(
      nextMetrics.militaryStrength + Math.round(6 * qualMult)
    );
    nextMetrics.policeStrength = clamp(
      nextMetrics.policeStrength + Math.round(6 * qualMult)
    );
  } else if (state.ministry === 'education') {
    nextMetrics.unemploymentRate = Math.max(
      5,
      Number((nextMetrics.unemploymentRate - 0.8 * qualMult).toFixed(1))
    );
  } else if (state.ministry === 'health') {
    nextMetrics.rulingApproval = clamp(
      nextMetrics.rulingApproval + Math.round(4 * qualMult)
    );
    nextMetrics.unemploymentRate = Math.max(
      5,
      Number((nextMetrics.unemploymentRate - 0.3 * qualMult).toFixed(1))
    );
  } else if (state.ministry === 'justice') {
    nextMetrics.oppositionTrust = clamp(
      nextMetrics.oppositionTrust + Math.round(5 * qualMult)
    );
    nextMetrics.treasury += Math.round(70 * qualMult);
  } else {
    nextMetrics.gdp = Number((nextMetrics.gdp * (1 + 0.03 * qualMult)).toFixed(1));
  }

  const minTags =
    state.ministry === 'finance'
      ? (['corruption', 'food'] as const)
      : state.ministry === 'defense'
      ? (['corruption', 'land'] as const)
      : state.ministry === 'education'
      ? (['teachers', 'youth_jobs'] as const)
      : state.ministry === 'health'
      ? (['medicine', 'water'] as const)
      : state.ministry === 'justice'
      ? (['corruption', 'land'] as const)
      : (['water', 'roads'] as const);
  const needRes = resolveMatchingCitizenNeeds(
    state,
    [...minTags],
    state.homeWard,
    state.ministerQualified === false ? 2 : 4,
    rng
  );

  return {
    ...state,
    actionPoints: state.actionPoints - 1,
    ministryWorkDoneThisYear: true,
    influence: clamp(state.influence + 4 + needRes.influenceDelta),
    following: state.following + 3500 + needRes.followingDelta,
    deliveriesCompleted: state.deliveriesCompleted + 1,
    citizenNeeds: needRes.citizenNeeds,
    unansweredComplaints: Math.max(
      0,
      state.unansweredComplaints + needRes.unansweredDelta
    ),
    stateMetrics: nextMetrics,
    stats: {
      ...state.stats,
      approval: clamp(state.stats.approval + needRes.approvalDelta),
      integrity: clamp(state.stats.integrity + needRes.integrityDelta),
      loyalty: clamp(state.stats.loyalty + 6),
      smarts: clamp(state.stats.smarts + 2),
    },
    rumors: needRes.rumor
      ? [needRes.rumor, ...state.rumors].slice(0, 24)
      : state.rumors,
    logs: [
      ...(needRes.log ? [needRes.log] : []),
      makeLog(
        state.age,
        state.year,
        'career',
        `Executed ${mInfo.name} annual mandate`,
        `Delivered measurable sector reforms (Approval ${needRes.approvalDelta >= 0 ? '+' : ''}${needRes.approvalDelta}%, +6% Backing).`
      ),
      ...state.logs,
    ],
  };
}

// --- PRESIDENTIAL SOCIAL & ECONOMIC POLICIES ---
export function setMinimumWagePolicy(
  state: GameState,
  wage: number
): GameState {
  if (state.office !== 6 || state.stateMetrics.minimumWage === wage) return state;
  const raising = wage > state.stateMetrics.minimumWage;
  return {
    ...state,
    stateMetrics: {
      ...state.stateMetrics,
      minimumWage: wage,
      inflationRate: Number(
        Math.max(2.0, state.stateMetrics.inflationRate + (raising ? 1.2 : -0.9)).toFixed(1)
      ),
      unemploymentRate: Number(
        Math.max(4.0, state.stateMetrics.unemploymentRate + (wage >= 800 ? 1.8 : -0.5)).toFixed(1)
      ),
    },
    stats: {
      ...state.stats,
      approval: clamp(state.stats.approval + (raising ? 6 : -8)),
    },
    logs: [
      makeLog(
        state.age,
        state.year,
        'career',
        `Set National Minimum Wage to $${wage}/mo`,
        raising
          ? 'Workers celebrated higher pay (+6% Approval), though businesses warned of higher inflation.'
          : 'Cut wage floor to entice foreign factories (-8% Approval).'
      ),
      ...state.logs,
    ],
  };
}

export function setSchoolAllowancePolicy(
  state: GameState,
  tier: SchoolAllowanceTier
): GameState {
  if (state.office !== 6 || state.stateMetrics.schoolAllowance === tier) return state;
  const approvalDelta = tier === 'generous' ? 6 : tier === 'basic' ? 1 : -8;
  return {
    ...state,
    stateMetrics: {
      ...state.stateMetrics,
      schoolAllowance: tier,
    },
    stats: {
      ...state.stats,
      approval: clamp(state.stats.approval + approvalDelta),
      smarts: clamp(state.stats.smarts + (tier === 'generous' ? 3 : 0)),
    },
    logs: [
      makeLog(
        state.age,
        state.year,
        'career',
        `Set School & Student Allowances to ${tier.toUpperCase()}`,
        tier === 'generous'
          ? 'Free tuition & stipends rolled out nationwide ($160M/yr Treasury).'
          : tier === 'none'
          ? 'Abolished student stipends to cut deficits; campus protests erupted.'
          : 'Maintained baseline school stipends ($70M/yr Treasury).'
      ),
      ...state.logs,
    ],
  };
}

export type ActionId =
  | 'grassroots_fundraiser'
  | 'corporate_lobbying'
  | 'tender_kickback'
  | 'crime_ghost_workers'
  | 'crime_smuggling'
  | 'crime_land_grab'
  | 'bribe_police'
  | 'take_loan_small'
  | 'take_loan_large'
  | 'repay_loan'
  | 'public_rally'
  | 'media_debate'
  | 'bribe_officials'
  | 'street_protest'
  | 'expose_scandal'
  | 'form_coalition'
  | 'exec_infrastructure'
  | 'exec_create_jobs'
  | 'exec_world_bank'
  | 'exec_pay_guards'
  | 'exec_expand_police'
  | 'exec_crackdown'
  | 'exec_embezzle'
  | 'exec_war'
  | 'exec_one_party';

export function performAction(
  state: GameState,
  actionId: ActionId,
  rng: Rng = Math.random
): GameState {
  if (state.inPrisonYears > 0) {
    return {
      ...state,
      logs: [
        makeLog(
          state.age,
          state.year,
          'scandal',
          'Action blocked while incarcerated',
          'Serve your remaining sentence before resuming operations.'
        ),
        ...state.logs,
      ],
    };
  }

  if (actionId === 'take_loan_small') {
    return takeUnderwrittenLoan(state, 1000, rng);
  }

  if (actionId === 'take_loan_large') {
    return takeUnderwrittenLoan(state, 50000, rng);
  }

  if (actionId === 'repay_loan') {
    if (state.bankDebt <= 0 || state.bankBalance <= 0) return state;
    return payAnyLoanDebt(state, state.bankBalance);
  }

  if (state.actionPoints <= 0) return state;

  const spendAP = (s: GameState): GameState => ({
    ...s,
    actionPoints: Math.max(0, s.actionPoints - 1),
  });

  switch (actionId) {
    case 'grassroots_fundraiser': {
      const isFlop = rng() < 0.28 || state.stats.approval < 30;
      if (isFlop) {
        const deficitCost = 1500 + Math.round(rng() * 2500);
        const billed = logBankTransaction(
          state,
          deficitCost,
          'outflow',
          'political',
          `Fundraiser Dinner Flop: Catering/Venue Overrun (-${formatMoney(deficitCost)})`
        );
        const shortfall = Math.max(0, deficitCost - state.bankBalance);
        let nextLoans = getActiveLoans(billed);
        if (shortfall > 0) {
          const existing = nextLoans.find((l) => l.type === 'overdraft' && l.label.includes('Fundraiser'));
          if (existing) {
            nextLoans = nextLoans.map((l) =>
              l.id === existing.id
                ? { ...l, principal: l.principal + shortfall, balance: l.balance + shortfall, originYear: state.year }
                : l
            );
          } else {
            nextLoans = [
              ...nextLoans,
              createLoanRecord({
                type: 'overdraft',
                label: 'Fundraiser Dinner Deficit',
                principal: shortfall,
                interestRate: OVERDRAFT_INTEREST_RATE,
                originYear: state.year,
              }),
            ];
          }
        }
        const nextDebt = shortfall > 0 ? getNonTenderDebtTotal(nextLoans) : billed.bankDebt;
        return spendAP({
          ...billed,
          bankDebt: nextDebt,
          loans: nextLoans,
          following: Math.max(0, billed.following - 12),
          stats: {
            ...billed.stats,
            approval: clamp(billed.stats.approval - 3),
            integrity: clamp(billed.stats.integrity - 1),
          },
          logs: [
            makeLog(
              state.age,
              state.year,
              'scandal',
              `Fundraiser Dinner Flopped! (${formatMoney(deficitCost)} Deficit)`,
              'Low turnout, no-show sponsors, and catering cost overruns left your grassroots fundraiser deeply in the red.'
            ),
            ...billed.logs,
          ],
        });
      }

      const cap = getTierEarningCap(state.office, state.influence);
      const rawRaised =
        380 + state.office * 1650 + Math.round(state.stats.approval * 18);
      const driedUp = state.stats.approval < 40;
      const raised = Math.min(
        cap,
        driedUp ? Math.round(rawRaised * 0.4) : rawRaised
      );
      return spendAP({
        ...state,
        bankBalance: state.bankBalance + raised,
        following: state.following + (driedUp ? 15 : 40),
        stats: {
          ...state.stats,
          approval: clamp(state.stats.approval + (driedUp ? 0 : 1)),
          integrity: clamp(state.stats.integrity + 1),
        },
        logs: [
          makeLog(
            state.age,
            state.year,
            'finance',
            `Grassroots fundraiser raised ${formatMoney(raised)}`,
            driedUp
              ? `Low public approval (<40%) dried up small-donor turnout! (Tier cap ${formatMoney(cap)}).`
              : `Community donors chipped in modest sums (Tier cap ${formatMoney(cap)}).`
          ),
          ...state.logs,
        ],
      });
    }

    case 'corporate_lobbying': {
      if (!canUseCorporateLobbying(state)) return state;
      const cap = getTierEarningCap(state.office, state.influence);
      const cash = Math.min(9500 + state.office * 15000, cap);
      return spendAP({
        ...state,
        bankBalance: state.bankBalance + cash,
        stats: {
          ...state.stats,
          integrity: clamp(state.stats.integrity - 8),
          approval: clamp(state.stats.approval - 3),
        },
        logs: [
          makeLog(
            state.age,
            state.year,
            'finance',
            `Corporate lobbying netted ${formatMoney(cash)}`,
            'Executives expect tax breaks and deregulation.'
          ),
          ...state.logs,
        ],
      });
    }

    case 'crime_ghost_workers': {
      const cap = getTierEarningCap(state.office, state.influence);
      const cash = Math.min(Math.round(cap * 0.72), 9000 + state.office * 11000);
      return spendAP({
        ...state,
        bankBalance: state.bankBalance + cash,
        crimeHeat: clamp(state.crimeHeat + 16),
        sealedIndictments: state.sealedIndictments + 1,
        stats: {
          ...state.stats,
          integrity: clamp(state.stats.integrity - 9),
        },
        logs: [
          makeLog(
            state.age,
            state.year,
            'scandal',
            `Ghost-worker payroll scam netted ${formatMoney(cash)}`,
            'Collected paychecks for fictional staff (+16 Crime Heat).'
          ),
          ...state.logs,
        ],
      });
    }

    case 'crime_smuggling': {
      const cap = getTierEarningCap(state.office, state.influence);
      const cash = Math.min(cap, 22000 + state.office * 18000);
      return spendAP({
        ...state,
        bankBalance: state.bankBalance + cash,
        crimeHeat: clamp(state.crimeHeat + 24),
        sealedIndictments: state.sealedIndictments + 1,
        stats: {
          ...state.stats,
          integrity: clamp(state.stats.integrity - 13),
        },
        logs: [
          makeLog(
            state.age,
            state.year,
            'scandal',
            `Border customs smuggling ring paid ${formatMoney(cash)}`,
            'Cleared untaxed fuel & minerals past checkpoints (+24 Crime Heat).'
          ),
          ...state.logs,
        ],
      });
    }

    case 'crime_land_grab': {
      if (state.office < 2) return state;
      const cap = getTierEarningCap(state.office, state.influence);
      const cash = Math.min(cap, 38000 + state.office * 24000);
      return spendAP({
        ...state,
        bankBalance: state.bankBalance + cash,
        crimeHeat: clamp(state.crimeHeat + 26),
        sealedIndictments: state.sealedIndictments + 1,
        stats: {
          ...state.stats,
          integrity: clamp(state.stats.integrity - 14),
          approval: clamp(state.stats.approval - 5),
        },
        logs: [
          makeLog(
            state.age,
            state.year,
            'scandal',
            `Rezoned public park land for ${formatMoney(cash)} kickback`,
            'Developers paid cash off-book (+26 Crime Heat, -5% Approval).'
          ),
          ...state.logs,
        ],
      });
    }

    case 'bribe_police': {
      const bribeCost = 8000 + state.crimeHeat * 220;
      if (state.bankBalance < bribeCost || state.crimeHeat <= 0) return state;
      return spendAP({
        ...state,
        bankBalance: state.bankBalance - bribeCost,
        crimeHeat: clamp(state.crimeHeat - 48),
        stats: {
          ...state.stats,
          integrity: clamp(state.stats.integrity - 6),
        },
        logs: [
          makeLog(
            state.age,
            state.year,
            'scandal',
            `Bribed Police Chiefs for ${formatMoney(bribeCost)}`,
            'Case dockets vanished from the prosecutor vault (-48 Crime Heat).'
          ),
          ...state.logs,
        ],
      });
    }

    case 'tender_kickback': {
      if (state.route !== 'ruling' || state.office < 1) return state;
      const cap = getTierEarningCap(state.office, state.influence);
      const kickback = Math.min(cap, 24000 + state.office * 38000);
      const caughtAudit = rng() < 0.28;
      const nextIndictments = state.sealedIndictments + 1;

      let nextState: GameState = {
        ...state,
        bankBalance: state.bankBalance + kickback,
        crimeHeat: clamp(state.crimeHeat + 20),
        sealedIndictments: nextIndictments,
        stats: {
          ...state.stats,
          integrity: clamp(state.stats.integrity - (caughtAudit ? 18 : 11)),
          approval: clamp(state.stats.approval - (caughtAudit ? 10 : 2)),
        },
      };

      if (caughtAudit && state.office < 6) {
        nextState = {
          ...nextState,
          inPrisonYears: 1,
          office: 0,
          logs: [
            makeLog(
              state.age,
              state.year,
              'scandal',
              `Indicted in ${formatMoney(kickback)} tender sting!`,
              'Anti-corruption units raided your office. Sentenced to 1 year in prison.'
            ),
            ...nextState.logs,
          ],
        };
      } else {
        nextState = {
          ...nextState,
          logs: [
            makeLog(
              state.age,
              state.year,
              'scandal',
              `Collected ${formatMoney(kickback)} procurement kickback`,
              'Shell contractors routed cash discreetly (+20 Crime Heat, +1 Indictment).'
            ),
            ...nextState.logs,
          ],
        };
      }
      return spendAP(nextState);
    }

    case 'public_rally': {
      const cost = 1800 + state.office * 3200;
      if (state.bankBalance < cost) return state;
      const rawBoost = 2 + Math.floor(rng() * 3);
      const needRes = resolveMatchingCitizenNeeds(
        state,
        ['youth_jobs', 'roads', 'food'],
        state.homeWard,
        rawBoost,
        rng
      );
      return spendAP({
        ...state,
        bankBalance: state.bankBalance - cost,
        homeWardTrust: clamp(state.homeWardTrust + 3 + needRes.wardTrustDelta),
        influence: clamp(state.influence + 1 + needRes.influenceDelta),
        following:
          state.following + 90 + state.office * 260 + needRes.followingDelta,
        citizenNeeds: needRes.citizenNeeds,
        unansweredComplaints: Math.max(
          0,
          state.unansweredComplaints + needRes.unansweredDelta
        ),
        stats: {
          ...state.stats,
          approval: clamp(state.stats.approval + needRes.approvalDelta),
          integrity: clamp(state.stats.integrity + needRes.integrityDelta),
          loyalty: clamp(state.stats.loyalty + 3),
        },
        rumors: needRes.rumor
          ? [needRes.rumor, ...state.rumors].slice(0, 24)
          : state.rumors,
        logs: [
          ...(needRes.log ? [needRes.log] : []),
          makeLog(
            state.age,
            state.year,
            needRes.approvalDelta < 0 ? 'news' : 'career',
            needRes.approvalDelta < 0
              ? `Public rally met crowd heckling (${needRes.approvalDelta}% Approval)`
              : `Public rally shifted Approval ${needRes.approvalDelta >= 0 ? '+' : ''}${needRes.approvalDelta}%`,
            `Spent ${formatMoney(cost)} mobilizing turnout.${!needRes.matched ? ' Voters want real solutions to their WhatsApp complaints first.' : ''}`
          ),
          ...state.logs,
        ],
      });
    }

    case 'media_debate': {
      const smartsGain = 4 + Math.floor(rng() * 4);
      const econAmmo =
        state.route === 'opposition' &&
        (state.stateMetrics.inflationRate > 11 ||
          state.stateMetrics.gdpGrowthRate < 1 ||
          state.stateMetrics.unemploymentRate > 25)
          ? 8
          : 0;
      const winDebate = state.stats.smarts + econAmmo + rng() * 24 >= 58;
      return spendAP({
        ...state,
        stats: {
          ...state.stats,
          smarts: clamp(state.stats.smarts + smartsGain),
          approval: clamp(state.stats.approval + (winDebate ? 6 : -3)),
        },
        rumors: [
          makeRumor(
            state.year,
            winDebate
              ? `${state.playerName} roasted rivals on live TV${econAmmo > 0 ? ' using inflation & debt charts' : ''}!`
              : `Clips of ${state.playerName} sweating under cross-examination are trending.`,
            winDebate ? 'positive' : 'snark',
            rng
          ),
          ...state.rumors,
        ].slice(0, 24),
        logs: [
          makeLog(
            state.age,
            state.year,
            'news',
            winDebate
              ? 'Dominated televised policy debate'
              : 'Pressed hard on television panel',
            `Smarts +${smartsGain}.${econAmmo > 0 ? ' Used economic crisis data as devastating ammo!' : ''}`
          ),
          ...state.logs,
        ],
      });
    }

    case 'bribe_officials': {
      const cost = 8500 + state.office * 12000;
      if (state.bankBalance < cost) return state;
      return spendAP({
        ...state,
        bankBalance: state.bankBalance - cost,
        crimeHeat: clamp(state.crimeHeat + 14),
        sealedIndictments: state.sealedIndictments + 1,
        stats: {
          ...state.stats,
          loyalty: clamp(state.stats.loyalty + 12),
          integrity: clamp(state.stats.integrity - 10),
        },
        logs: [
          makeLog(
            state.age,
            state.year,
            'scandal',
            'Paid off party brokers & kingmakers',
            `Spent ${formatMoney(cost)} for +12% Loyalty (+14 Crime Heat).`
          ),
          ...state.logs,
        ],
      });
    }

    case 'street_protest': {
      if (state.route !== 'opposition') return state;
      const crackdownTriggered = rng() < 0.36;
      const arbitraryArrestTriggered = !crackdownTriggered && rng() < 0.32;
      const nextState: GameState = {
        ...state,
        stats: {
          ...state.stats,
          approval: clamp(state.stats.approval + 8),
          loyalty: clamp(state.stats.loyalty + 5),
        },
        stateMetrics: {
          ...state.stateMetrics,
          rulingApproval: clamp(state.stateMetrics.rulingApproval - 7),
          oppositionTrust: clamp(state.stateMetrics.oppositionTrust + 6),
        },
        rumors: [
          makeRumor(
            state.year,
            `Thousands marched with ${state.playerName}—tear gas smoke reached the taxi rank!`,
            'positive',
            rng
          ),
          ...state.rumors,
        ].slice(0, 24),
        logs: [
          makeLog(
            state.age,
            state.year,
            'news',
            'Led nationwide cost-of-living strike',
            'Protesters shut down major intersections across towns.'
          ),
          ...state.logs,
        ],
      };

      if (crackdownTriggered) {
        nextState.activeModal = {
          type: 'crackdown',
          reason:
            'Armed riot police fired tear gas and encircled your headquarters.',
        };
      } else if (arbitraryArrestTriggered) {
        nextState.activeModal = {
          type: 'opposition_arrest',
          arrest: {
            charge: 'Unlawful Assembly & Incitement Against State Order',
            detaineeName: state.playerName,
            isSelf: true,
            bailCost: 4500 + state.office * 3500,
          },
        };
      }
      return spendAP(nextState);
    }

    case 'expose_scandal': {
      if (state.route !== 'opposition' || state.stats.smarts < 55) return state;
      return spendAP({
        ...state,
        stats: {
          ...state.stats,
          approval: clamp(state.stats.approval + 9),
          integrity: clamp(state.stats.integrity + 5),
        },
        stateMetrics: {
          ...state.stateMetrics,
          rulingApproval: clamp(state.stateMetrics.rulingApproval - 14),
        },
        logs: [
          makeLog(
            state.age,
            state.year,
            'news',
            'Exposed offshore regime kickback dossier',
            'Front-page revelations hammered the incumbent (+9% Approval).'
          ),
          ...state.logs,
        ],
      });
    }

    case 'form_coalition': {
      if (
        state.route !== 'opposition' ||
        state.stateMetrics.coalitionFormed ||
        state.bankBalance < 20000 ||
        state.office < 2
      ) {
        return state;
      }
      return spendAP({
        ...state,
        bankBalance: state.bankBalance - 20000,
        stateMetrics: {
          ...state.stateMetrics,
          coalitionFormed: true,
          oppositionTrust: clamp(state.stateMetrics.oppositionTrust + 14),
        },
        stats: {
          ...state.stats,
          loyalty: clamp(state.stats.loyalty + 10),
          approval: clamp(state.stats.approval + 6),
        },
        logs: [
          makeLog(
            state.age,
            state.year,
            'victory',
            'United Opposition Coalition signed!',
            'Merged rival parties to unlock a realistic Presidential bid.'
          ),
          ...state.logs,
        ],
      });
    }

    case 'exec_infrastructure': {
      if (state.office !== 6 || state.stateMetrics.treasury < 300) return state;
      return spendAP({
        ...state,
        stateMetrics: {
          ...state.stateMetrics,
          treasury: state.stateMetrics.treasury - 300,
          gdp: Number((state.stateMetrics.gdp * 1.06).toFixed(1)),
          unemploymentRate: Math.max(
            4,
            Number((state.stateMetrics.unemploymentRate - 1.2).toFixed(1))
          ),
        },
        stats: { ...state.stats, approval: clamp(state.stats.approval + 7) },
        logs: [
          makeLog(
            state.age,
            state.year,
            'career',
            'Launched national power & highway grid',
            'Spent $300M Treasury. GDP +6%, Approval +7%, Unemployment -1.2%.'
          ),
          ...state.logs,
        ],
      });
    }

    case 'exec_create_jobs': {
      if (state.office !== 6 || state.stateMetrics.treasury < 250) return state;
      return spendAP({
        ...state,
        stateMetrics: {
          ...state.stateMetrics,
          treasury: state.stateMetrics.treasury - 250,
          gdp: Number((state.stateMetrics.gdp * 1.04).toFixed(1)),
          unemploymentRate: Math.max(
            4,
            Number((state.stateMetrics.unemploymentRate - 3.5).toFixed(1))
          ),
        },
        settlements: state.settlements.map((s) => ({
          ...s,
          unemployment: clamp(s.unemployment - 4, 4, 70),
          loyalists: s.loyalists + Math.round(s.population * 0.02),
        })),
        stats: { ...state.stats, approval: clamp(state.stats.approval + 6) },
        logs: [
          makeLog(
            state.age,
            state.year,
            'career',
            'Industrial Jobs & Public Works Stimulus',
            'Invested $250M Treasury. Unemployment dropped -3.5% across towns & villages.'
          ),
          ...state.logs,
        ],
      });
    }

    case 'exec_world_bank': {
      if (state.office !== 6) return state;
      return spendAP({
        ...state,
        stateMetrics: {
          ...state.stateMetrics,
          treasury: state.stateMetrics.treasury + 800,
          nationalDebt: state.stateMetrics.nationalDebt + 950,
        },
        stats: { ...state.stats, approval: clamp(state.stats.approval - 3) },
        logs: [
          makeLog(
            state.age,
            state.year,
            'finance',
            'Drew $800M World Bank sovereign credit',
            'Treasury replenished (+$800M), National Debt +$950M.'
          ),
          ...state.logs,
        ],
      });
    }

    case 'exec_pay_guards': {
      if (state.office !== 6 || state.stateMetrics.treasury < 220) return state;
      return spendAP({
        ...state,
        stateMetrics: {
          ...state.stateMetrics,
          treasury: state.stateMetrics.treasury - 220,
          militaryStrength: clamp(state.stateMetrics.militaryStrength + 10),
        },
        stats: { ...state.stats, loyalty: clamp(state.stats.loyalty + 14) },
        logs: [
          makeLog(
            state.age,
            state.year,
            'career',
            'Expanded Military & Presidential Guard Pay',
            'Spent $220M Treasury. Military Strength +10%, Guard Loyalty +14%.'
          ),
          ...state.logs,
        ],
      });
    }

    case 'exec_expand_police': {
      if (state.office !== 6 || state.stateMetrics.treasury < 180) return state;
      return spendAP({
        ...state,
        stateMetrics: {
          ...state.stateMetrics,
          treasury: state.stateMetrics.treasury - 180,
          policeStrength: clamp(state.stateMetrics.policeStrength + 12),
          oppositionTrust: clamp(state.stateMetrics.oppositionTrust - 6),
        },
        stats: { ...state.stats, loyalty: clamp(state.stats.loyalty + 5) },
        logs: [
          makeLog(
            state.age,
            state.year,
            'career',
            'Expanded National Police & Tactical Units',
            'Spent $180M Treasury. Police Strength +12%.'
          ),
          ...state.logs,
        ],
      });
    }

    case 'exec_crackdown': {
      if (state.office !== 6) return state;
      const sanctions = rng() < 0.45;
      return spendAP({
        ...state,
        sealedIndictments: state.sealedIndictments + 1,
        stateMetrics: {
          ...state.stateMetrics,
          oppositionTrust: clamp(state.stateMetrics.oppositionTrust - 18),
          sanctionsActive: state.stateMetrics.sanctionsActive || sanctions,
        },
        stats: {
          ...state.stats,
          integrity: clamp(state.stats.integrity - 14),
          approval: clamp(state.stats.approval - 6),
        },
        logs: [
          makeLog(
            state.age,
            state.year,
            'crisis',
            'Cracked down on opposition press & rallies',
            sanctions
              ? 'Opposition weakened, but foreign sanctions triggered.'
              : 'Opposition suppressed (+1 Sealed Indictment).'
          ),
          ...state.logs,
        ],
      });
    }

    case 'exec_embezzle': {
      if (state.office !== 6 || state.stateMetrics.treasury < 150) return state;
      const personalCut = 320000;
      return spendAP({
        ...state,
        bankBalance: state.bankBalance + personalCut,
        sealedIndictments: state.sealedIndictments + 1,
        crimeHeat: clamp(state.crimeHeat + 15),
        stateMetrics: {
          ...state.stateMetrics,
          treasury: state.stateMetrics.treasury - 150,
        },
        stats: {
          ...state.stats,
          integrity: clamp(state.stats.integrity - 16),
          loyalty: clamp(state.stats.loyalty - 4),
        },
        logs: [
          makeLog(
            state.age,
            state.year,
            'scandal',
            `Embezzled $150M Treasury (${formatMoney(personalCut)} cut)`,
            'Shielded by Presidential Immunity while in office (+1 Sealed Indictment).'
          ),
          ...state.logs,
        ],
      });
    }

    case 'exec_war': {
      if (state.office !== 6 || state.stateMetrics.treasury < 400) return state;
      const victory = state.stateMetrics.militaryStrength + rng() * 35 >= 75;
      return spendAP({
        ...state,
        sealedIndictments: state.sealedIndictments + (victory ? 0 : 1),
        stateMetrics: {
          ...state.stateMetrics,
          treasury: state.stateMetrics.treasury - 400,
          nationalDebt: state.stateMetrics.nationalDebt + 500,
          militaryStrength: clamp(
            state.stateMetrics.militaryStrength + (victory ? 6 : -14)
          ),
          sanctionsActive: true,
        },
        stats: {
          ...state.stats,
          approval: clamp(state.stats.approval + (victory ? 16 : -15)),
          loyalty: clamp(state.stats.loyalty + (victory ? 10 : -18)),
        },
        logs: [
          makeLog(
            state.age,
            state.year,
            'crisis',
            victory
              ? 'Border offensive rallied nationalist pride'
              : 'Military campaign stalled with heavy losses',
            victory
              ? 'Victory boosted Approval (+16%), though sanctions hit trade.'
              : 'Retreat drained Guard Loyalty (-18%) and sparked sanctions.'
          ),
          ...state.logs,
        ],
      });
    }

    case 'exec_one_party': {
      if (
        state.office !== 6 ||
        state.stateMetrics.onePartyState ||
        state.stats.loyalty < 75 ||
        state.stats.approval < 60
      ) {
        return state;
      }
      return spendAP({
        ...state,
        sealedIndictments: state.sealedIndictments + 2,
        stateMetrics: {
          ...state.stateMetrics,
          onePartyState: true,
          oppositionTrust: clamp(state.stateMetrics.oppositionTrust - 25),
        },
        stats: { ...state.stats, integrity: clamp(state.stats.integrity - 20) },
        logs: [
          makeLog(
            state.age,
            state.year,
            'crisis',
            'Declared a One-Party State by Decree',
            'Elections suspended. Your Heir will inherit the Presidency upon death.'
          ),
          ...state.logs,
        ],
      });
    }
  }
}

export function resolveCrackdown(
  state: GameState,
  choice: 'stand_firm' | 'defect',
  rng: Rng = Math.random
): GameState {
  if (choice === 'defect') {
    const defectedState: GameState = {
      ...state,
      route: 'ruling',
      playerPartyId: state.stateMetrics.rulingPartyId,
      isPartyLeader: false,
      playerPartyRole: null,
      partyStructures: clearPlayerFromPartySlots(state, rng),
      office: Math.max(state.office, 4) as OfficeId,
      highestOffice: Math.max(state.highestOffice, 4) as OfficeId,
      ministry: state.ministry ?? 'mines',
      bankBalance: state.bankBalance + 40000,
      activeModal: { type: 'none' },
      stats: {
        ...state.stats,
        approval: clamp(state.stats.approval - 22),
        integrity: clamp(state.stats.integrity - 24),
        loyalty: 60,
      },
      logs: [
        makeLog(
          state.age,
          state.year,
          'scandal',
          'Defected during crackdown for Cabinet post',
          'Accepted $40,000 and a Ministerial appointment.'
        ),
        ...state.logs,
      ],
    };
    return syncOfficialResidence(state, syncPoliticalRolesAndTitles(defectedState, rng));
  }

  const jailed = rng() < 0.55;
  return {
    ...state,
    inPrisonYears: jailed ? 1 : 0,
    activeModal: { type: 'none' },
    stats: {
      ...state.stats,
      approval: clamp(state.stats.approval + (jailed ? 15 : 10)),
      integrity: clamp(state.stats.integrity + 8),
      loyalty: clamp(state.stats.loyalty + 8),
    },
    logs: [
      makeLog(
        state.age,
        state.year,
        'victory',
        jailed
          ? 'Arrested at protest—martyr popularity surged'
          : 'Defied riot units & walked free',
        jailed
          ? '1 year detention sent Approval soaring (+15%).'
          : 'Riot units retreated under live press cameras.'
      ),
      ...state.logs,
    ],
  };
}

export function marrySpouse(state: GameState, rng: Rng = Math.random): GameState {
  if (state.spouse || state.bankBalance < 2500) return state;
  const citizens = getCitizensPool(state);
  const politicians = getPoliticiansPool(state);
  const eligible = citizens.filter(
    (c) =>
      c.relationshipType !== 'spouse' &&
      !isRestrictedFromRomance(state, c).blocked
  );
  const picked =
    eligible.length > 0
      ? eligible[Math.floor(rng() * eligible.length)]
      : null;
  let name = picked?.name ?? `${pickRandom(FIRST_NAMES, rng)} ${pickRandom(LAST_NAMES, rng)}`;
  const occupation = picked?.roleTitle ?? pickRandom(SPOUSE_OCCUPATIONS, rng);
  if (!picked) {
    const blockedNames = new Set([
      ...politicians.map((p) => p.name.trim().toLowerCase()),
      ...(state.wardCampaign?.localRivals ?? []).map((r) => r.name.trim().toLowerCase()),
      ...(state.personnel ?? []).map((p) => p.name.trim().toLowerCase()),
    ]);
    for (let i = 0; i < 8 && blockedNames.has(name.trim().toLowerCase()); i++) {
      name = `${pickRandom(FIRST_NAMES, rng)} ${pickRandom(LAST_NAMES, rng)}`;
    }
  }
  const updatedPools = picked
    ? syncPeoplePools(
        citizens.map((c) =>
          c.id === picked.id
            ? {
                ...c,
                relationshipType: 'spouse',
                affection: Math.max(c.affection, 75),
                trust: Math.max(c.trust, 70),
                isAlly: true,
              }
            : c
        ),
        politicians
      )
    : syncPeoplePools(citizens, politicians);
  return {
    ...state,
    bankBalance: state.bankBalance - 2500,
    citizens: updatedPools.citizens,
    politicians: updatedPools.politicians,
    people: updatedPools.people,
    spouse: {
      name,
      occupation,
      loyalty: 75 + Math.floor(rng() * 20),
      marriedYear: state.year,
      spouseNpcId: picked?.id,
    },
    stats: { ...state.stats, approval: clamp(state.stats.approval + 4) },
    logs: [
      makeLog(
        state.age,
        state.year,
        'family',
        `Married ${name} (${occupation})`,
        'Public wedding lifted your Approval (+4%).'
      ),
      ...state.logs,
    ],
  };
}

export function haveChild(state: GameState, rng: Rng = Math.random): GameState {
  if (!state.spouse || state.children.length >= 4 || state.age > 65) return state;
  const homeGate = canHaveChildNow(state);
  if (!homeGate.allowed) {
    return {
      ...state,
      housingNotice: homeGate.reason ?? NO_HOME_CHILD_NOTICE,
      logs: [
        makeLog(
          state.age,
          state.year,
          'family',
          'Home Required Before Starting a Family',
          homeGate.reason ?? NO_HOME_CHILD_NOTICE
        ),
        ...state.logs,
      ].slice(0, 80),
    };
  }
  const gender: 'Son' | 'Daughter' = rng() < 0.5 ? 'Son' : 'Daughter';
  const lastName = state.playerName.split(' ').slice(-1)[0] || 'Mokoena';
  const firstName = pickRandom(FIRST_NAMES, rng);
  const child: Child = {
    id: `child-${state.year}-${state.children.length + 1}`,
    name: `${firstName} ${lastName}`,
    age: 0,
    gender,
    smarts: clamp(48 + Math.floor(rng() * 35)),
    isHeir: state.children.length === 0,
  };
  return {
    ...state,
    children: [...state.children, child],
    stats: { ...state.stats, approval: clamp(state.stats.approval + 2) },
    logs: [
      makeLog(
        state.age,
        state.year,
        'family',
        `Welcomed ${child.gender.toLowerCase()} ${child.name}`,
        child.isHeir
          ? 'Designated as your political heir.'
          : 'Annual household costs increased.'
      ),
      ...state.logs,
    ],
  };
}

export function designateHeir(state: GameState, childId: string): GameState {
  return {
    ...state,
    children: state.children.map((c) => ({ ...c, isHeir: c.id === childId })),
  };
}

export function startAffair(state: GameState, rng: Rng = Math.random): GameState {
  if (!state.spouse || state.hasAffair) return state;
  const partner = pickRandom(AFFAIR_NAMES, rng);
  return {
    ...state,
    hasAffair: true,
    affairPartner: partner,
    stats: { ...state.stats, integrity: clamp(state.stats.integrity - 6) },
    logs: [
      makeLog(
        state.age,
        state.year,
        'family',
        'Began a covert relationship',
        `Meeting ${partner} in secret.`
      ),
      ...state.logs,
    ],
  };
}

export function resolveAffairConfrontation(
  state: GameState,
  choice: 'deny' | 'confess' | 'hush_money',
  rng: Rng = Math.random
): GameState {
  if (!state.spouse) {
    return { ...state, activeModal: { type: 'none' }, hasAffair: false, affairPartner: null };
  }

  if (choice === 'hush_money' && state.bankBalance >= 15000) {
    return {
      ...state,
      bankBalance: state.bankBalance - 15000,
      hasAffair: false,
      affairPartner: null,
      activeModal: { type: 'none' },
      stats: { ...state.stats, integrity: clamp(state.stats.integrity - 10) },
      logs: [
        makeLog(
          state.age,
          state.year,
          'scandal',
          'Paid $15,000 NDA to bury affair story',
          'Tabloids spiked the photos.'
        ),
        ...state.logs,
      ],
    };
  }

  const divorced = choice === 'deny' || rng() < 0.65;
  const settlement = divorced ? Math.max(0, Math.round(state.bankBalance * 0.4)) : 0;

  return {
    ...state,
    bankBalance: state.bankBalance - settlement,
    spouse: divorced ? null : state.spouse,
    hasAffair: false,
    affairPartner: null,
    activeModal: { type: 'none' },
    stats: {
      ...state.stats,
      approval: clamp(state.stats.approval - 16),
      integrity: clamp(state.stats.integrity - 14),
    },
    logs: [
      makeLog(
        state.age,
        state.year,
        'scandal',
        divorced
          ? `Affair scandal triggers ${formatMoney(settlement)} divorce`
          : 'Apologized publicly after affair leak',
        'Approval dropped -16%.'
      ),
      ...state.logs,
    ],
  };
}

export function resolveCoup(
  state: GameState,
  choice: 'fight' | 'bribe' | 'exile',
  generalName: string,
  rng: Rng = Math.random
): GameState {
  if (choice === 'bribe' && state.bankBalance >= 200000) {
    return {
      ...state,
      bankBalance: state.bankBalance - 200000,
      activeModal: { type: 'none' },
      stats: {
        ...state.stats,
        loyalty: clamp(state.stats.loyalty + 22),
        integrity: clamp(state.stats.integrity - 12),
      },
      logs: [
        makeLog(
          state.age,
          state.year,
          'crisis',
          `Bought off ${generalName} for $200,000`,
          'Armored units stood down.'
        ),
        ...state.logs,
      ],
    };
  }

  if (choice === 'exile') {
    const keptFunds = Math.round(state.bankBalance * 0.65);
    const exiledState: GameState = {
      ...state,
      office: 0,
      ministry: null,
      isPartyLeader: false,
      playerPartyRole: null,
      partyStructures: clearPlayerFromPartySlots(state, rng),
      bankBalance: keptFunds,
      activeModal: { type: 'none' },
      stats: { ...state.stats, approval: clamp(state.stats.approval - 25) },
      logs: [
        makeLog(
          state.age,
          state.year,
          'crisis',
          `Fled into exile as ${generalName} seized power`,
          `Escaped with ${formatMoney(keptFunds)}.`
        ),
        ...state.logs,
      ],
    };
    return syncOfficialResidence(state, syncPoliticalRolesAndTitles(exiledState, rng));
  }

  const armyChief = state.personnel.find(
    (a) => a.alive && a.portfolio === 'ArmyChief'
  );
  const loyalBonus = armyChief?.isFriend ? 14 : 0;
  const escortBonus = state.militaryEscortActive ? 8 : 0;
  const survived =
    state.stateMetrics.militaryStrength + loyalBonus + escortBonus + rng() * 35 >= 82;

  if (survived) {
    return {
      ...state,
      activeModal: { type: 'none' },
      stats: {
        ...state.stats,
        loyalty: clamp(58),
        approval: clamp(state.stats.approval + 8),
      },
      logs: [
        makeLog(
          state.age,
          state.year,
          'victory',
          `Crushed coup attempt led by ${generalName}`,
          'Loyalist regiments secured the palace.'
        ),
        ...state.logs,
      ],
    };
  }

  return triggerDeath(state, `Executed during military coup by ${generalName}`, rng);
}

const DILEMMA_POOL: {
  id: string;
  minOffice: OfficeId;
  kicker: string;
  title: string;
  description: string;
  choices: {
    id: string;
    label: string;
    hint: string;
    apply: (s: GameState) => {
      state: GameState;
      headline: string;
      detail: string;
      category: LogCategory;
    };
  }[];
}[] = [
  {
    id: 'journalist_leak',
    minOffice: 1,
    kicker: 'MEDIA LEAK',
    title: 'Investigative Reporter Requests Comment',
    description:
      'A national newspaper obtained internal expense sheets from your committee.',
    choices: [
      {
        id: 'transparent',
        label: 'Release Full Receipts',
        hint: '+6% Integrity, -$1,500 audit fee',
        apply: (s) => ({
          state: {
            ...s,
            bankBalance: s.bankBalance - 1500,
            stats: {
              ...s.stats,
              integrity: clamp(s.stats.integrity + 6),
              approval: clamp(s.stats.approval + 4),
            },
          },
          headline: 'Opened expense ledgers to journalists',
          detail: 'Transparency blunted the attack (+6% Integrity).',
          category: 'news',
        }),
      },
      {
        id: 'kill_story',
        label: 'Threaten Defamation Suit',
        hint: '-5% Integrity, -3% Approval',
        apply: (s) => ({
          state: {
            ...s,
            stats: {
              ...s.stats,
              integrity: clamp(s.stats.integrity - 5),
              approval: clamp(s.stats.approval - 3),
            },
          },
          headline: 'Clashed with investigative press',
          detail: 'Editors accused you of intimidation.',
          category: 'scandal',
        }),
      },
    ],
  },
  {
    id: 'fuel_shortage',
    minOffice: 0,
    kicker: 'ECONOMIC SHOCK',
    title: 'Fuel & Food Prices Surge 18%',
    description:
      'Supply chain bottlenecks hit commuter buses and grain markets nationwide.',
    choices: [
      {
        id: 'subsidize',
        label: 'Donate Emergency Food Parcels',
        hint: '-$2,000 cash, +7% Approval',
        apply: (s) => ({
          state: {
            ...s,
            bankBalance: s.bankBalance - 2000,
            homeWardTrust: clamp(s.homeWardTrust + 4),
            stats: { ...s.stats, approval: clamp(s.stats.approval + 7) },
          },
          headline: 'Funded local food relief during price spike',
          detail: 'Voters remembered who delivered relief (+7% Approval).',
          category: 'career',
        }),
      },
      {
        id: 'blame_cabinet',
        label: 'Blame Central Bank Policy',
        hint: '+2 Smarts, -2% Approval',
        apply: (s) => ({
          state: {
            ...s,
            stats: {
              ...s.stats,
              smarts: clamp(s.stats.smarts + 2),
              approval: clamp(s.stats.approval - 2),
            },
          },
          headline: 'Blamed Central Bank in fiery speech',
          detail: 'Preserved cash, though commuters remained frustrated.',
          category: 'news',
        }),
      },
    ],
  },
  {
    id: 'party_whip',
    minOffice: 2,
    kicker: 'CAUCUS PRESSURE',
    title: 'Whip Demands Loyalty on Tax Bill',
    description:
      'Leadership wants a unanimous vote to raise VAT. Constituents are furious.',
    choices: [
      {
        id: 'toe_line',
        label: 'Vote With Party Leadership',
        hint: '+9% Loyalty, -7% Approval',
        apply: (s) => ({
          state: {
            ...s,
            stats: {
              ...s.stats,
              loyalty: clamp(s.stats.loyalty + 9),
              approval: clamp(s.stats.approval - 7),
            },
          },
          headline: 'Backed controversial tax hike under whip orders',
          detail: 'Bosses rewarded discipline (+9% Loyalty).',
          category: 'career',
        }),
      },
      {
        id: 'rebel',
        label: 'Break Ranks & Vote No',
        hint: '+8% Approval, -12% Loyalty',
        apply: (s) => ({
          state: {
            ...s,
            stats: {
              ...s.stats,
              approval: clamp(s.stats.approval + 8),
              loyalty: clamp(s.stats.loyalty - 12),
            },
          },
          headline: 'Defied party whip on VAT bill',
          detail: 'Local hero (+8% Approval), party bosses cooled on you.',
          category: 'news',
        }),
      },
    ],
  },
  {
    id: 'assassination_plot',
    minOffice: 4,
    kicker: 'SECURITY BRIEFING',
    title: 'Intelligence Flags Threat on Motorcade',
    description:
      'Operatives intercepted encrypted messages targeting your convoy.',
    choices: [
      {
        id: 'armored',
        label: 'Deploy Armored Convoy / Escort',
        hint: 'Protected if Military Escort / Armored SUV owned, else -$18k',
        apply: (s) => {
          const protectedAlready =
            s.militaryEscortActive || s.ownedAssets.includes('asset_suv');
          return {
            state: {
              ...s,
              bankBalance: protectedAlready ? s.bankBalance : s.bankBalance - 18000,
              stats: { ...s.stats, loyalty: clamp(s.stats.loyalty + 4) },
            },
            headline: protectedAlready
              ? 'Military Escort / Armored SUV neutralized convoy ambush'
              : 'Hired armored security detail to neutralize ambush',
            detail: protectedAlready
              ? 'Your existing security convoy intercepted the plotters cleanly at zero extra cost.'
              : 'Plotters intercepted cleanly (-$18,000).',
            category: 'crisis',
          };
        },
      },
      {
        id: 'public_march',
        label: 'Refuse to Cancel Public Speech',
        hint: '+10% Approval, high personal risk',
        apply: (s) => ({
          state: {
            ...s,
            stats: { ...s.stats, approval: clamp(s.stats.approval + 10) },
          },
          headline: 'Walked through crowd despite security alert',
          detail: 'Voters hailed your nerve (+10% Approval).',
          category: 'crisis',
        }),
      },
    ],
  },
];

export function resolveDilemma(
  state: GameState,
  dilemmaId: string,
  choiceId: string
): GameState {
  const def = DILEMMA_POOL.find((d) => d.id === dilemmaId);
  const chosen = def?.choices.find((c) => c.id === choiceId);
  if (!def || !chosen) {
    return { ...state, activeModal: { type: 'none' } };
  }
  const result = chosen.apply(state);
  return {
    ...result.state,
    activeModal: { type: 'none' },
    logs: [
      makeLog(
        state.age,
        state.year,
        result.category,
        result.headline,
        result.detail
      ),
      ...result.state.logs,
    ],
  };
}

function clearPlayerFromPartySlots(
  state: GameState,
  rng: Rng
): GameState['partyStructures'] {
  const nextPartyStructures = { ...state.partyStructures };
  if (state.playerPartyId !== 'IND' && nextPartyStructures[state.playerPartyId]) {
    nextPartyStructures[state.playerPartyId] = nextPartyStructures[
      state.playerPartyId
    ].map((slot) =>
      slot.isPlayer
        ? {
            ...slot,
            isPlayer: false,
            holderName: `${pickRandom(FIRST_NAMES, rng)} ${pickRandom(LAST_NAMES, rng)}`,
          }
        : slot
    );
  }
  return nextPartyStructures;
}

export function stepDownAndRetire(
  state: GameState,
  rng: Rng = Math.random
): GameState {
  if (state.office === 0) return state;
  const oldTitle = resolvePlayerOfficeTitle(state);
  const wasPresident = state.office === 6;

  let next: GameState = {
    ...state,
    office: 0,
    yearsInCurrentOffice: 0,
    ministry: null,
    isPartyLeader: false,
    playerPartyRole: null,
    partyStructures: clearPlayerFromPartySlots(state, rng),
    militaryEscortActive: false,
    logs: [
      makeLog(
        state.age,
        state.year,
        'career',
        `Stepped down from ${oldTitle}`,
        'Relinquished official post and returned to private life.'
      ),
      ...state.logs,
    ],
  };

  if (wasPresident && state.sealedIndictments > 0) {
    const sentence = Math.min(8, state.sealedIndictments * 2);
    const fine = Math.min(
      Math.max(0, next.bankBalance),
      state.sealedIndictments * 140000
    );
    next = {
      ...next,
      inPrisonYears: sentence,
      bankBalance: next.bankBalance - fine,
      sealedIndictments: 0,
      stats: { ...next.stats, approval: clamp(next.stats.approval - 18) },
      logs: [
        makeLog(
          state.age,
          state.year,
          'scandal',
          `Immunity expired—arrested on ${state.sealedIndictments} Sealed Indictment(s)!`,
          `Seized ${formatMoney(fine)} and sentenced to ${sentence} years in prison.`
        ),
        ...next.logs,
      ],
    };
  }
  return syncOfficialResidence(state, syncPoliticalRolesAndTitles(next, rng));
}

export function triggerDeath(
  state: GameState,
  cause: string,
  _rng: Rng = Math.random,
  permanent = false
): GameState {
  const highestTitle = getOfficeTitle(state.highestOffice, state.route);
  const verdict =
    state.sealedIndictments > 0
      ? `${state.sealedIndictments} Sealed Indictment(s) pending at death`
      : 'Clean constitutional record';
  const noHeir = state.children.length === 0;

  const summary: DeathSummary = {
    cause,
    highestOffice: highestTitle,
    route: state.route,
    partyName: getPartyName(state.playerPartyId, state.customParty),
    yearsInPower: state.yearsAsPresident,
    netWorth: state.bankBalance - state.bankDebt,
    gdpLegacy: state.stateMetrics.gdp,
    sealedIndictments: state.sealedIndictments,
    indictmentVerdict: verdict,
    generation: state.generation,
    permanent: permanent || noHeir,
  };

  return {
    ...state,
    screen: 'gameover',
    deathSummary: summary,
    activeModal: { type: 'legacy', summary },
    ...(() => {
      const wiped = syncPeoplePools(
        getCitizensPool(state).filter((p) => !p.isAlly),
        getPoliticiansPool(state).filter((p) => !p.isAlly)
      );
      return {
        citizens: wiped.citizens,
        politicians: wiped.politicians,
        people: wiped.people,
      };
    })(),
    personnel: state.personnel.map((p) => ({ ...p, isFriend: false })),
    logs: [
      makeLog(state.age, state.year, 'crisis', `Died at age ${state.age}`, cause),
      ...state.logs,
    ],
  };
}

export function continueAsHeir(
  state: GameState,
  rng: Rng = Math.random
): GameState {
  if (state.deathSummary?.permanent) return state;
  const heir =
    state.children.find((c) => c.isHeir) ?? state.children[0] ?? null;
  if (!heir) return state;

  const inheritedCash = Math.max(1200, Math.round(state.bankBalance * 0.8));
  const inheritedPresidency = state.stateMetrics.onePartyState;
  const heirAge = Math.max(18, heir.age);

  // Fresh political cast for heir's generation: zero inherited allies/friends, no 100-year-old NPCs
  const freshPersonnel: NpcCharacter[] = SEEDED_NPCS.map((s, idx) => {
    const first = pickRandom(FIRST_NAMES, rng);
    const last = pickRandom(LAST_NAMES, rng);
    const titlePrefix =
      s.role === 'MP'
        ? 'MP '
        : s.role === 'Minister'
        ? 'Min. '
        : s.role === 'General'
        ? 'Gen. '
        : s.role === 'Intel'
        ? 'Dir. '
        : s.role === 'Police'
        ? 'Insp. '
        : '';
    return {
      ...s,
      id: `npc_heir_${state.generation + 1}_${idx + 1}`,
      name: `${titlePrefix}${first} ${last}`,
      age: 28 + Math.floor(rng() * 28),
      loyalty: clamp(46 + Math.floor(rng() * 22)),
      bitter: false,
      isFriend: false,
      isPlotting: s.isPlotting && rng() < 0.4,
      plotDiscovered: false,
      intelBought: false,
      alive: true,
      retired: false,
      mood: 'Neutral',
    };
  });

  const inheritedHomes = getOwnedHousingIds(state);
  const inheritedAssets = [...state.ownedAssets];
  const inheritedVehicles = [...(state.ownedVehicles ?? [])];
  const inheritedShowroomEstates = [...(state.ownedShowroomEstates ?? [])];
  const freshPools = generateInitialPools(state.homeVillage, rng, state.year, true);
  const freshPartyStructures = createInitialPartyStructures(freshPersonnel, rng);

  const heirTenders = getActiveTenders(TENDER_POOL, rng, {
    year: state.year,
    excludeTemplateIds: state.recentTenderIds,
  });

  const heirState: GameState = {
    ...state,
    screen: 'playing',
    playerName: heir.name,
    playerGender: heir.gender === 'Daughter' ? 'female' : 'male',
    avatarSeed: Math.floor(rng() * 1000),
    route: inheritedPresidency ? 'ruling' : state.route,
    office: inheritedPresidency ? 6 : 0,
    highestOffice: inheritedPresidency ? 6 : 0,
    yearsInCurrentOffice: 0,
    ministry: null,
    ministryWorkDoneThisYear: false,
    ministerQualified: true,
    isPartyLeader: inheritedPresidency,
    militaryEscortActive: false,
    age: heirAge,
    generation: state.generation + 1,
    bankBalance: inheritedCash,
    bankDebt: 0,
    missedDebtYears: 0,
    loans: [],
    ownedAssets: inheritedAssets,
    inheritedAssetIds: inheritedAssets,
    ownedVehicles: inheritedVehicles,
    inheritedVehicleIds: inheritedVehicles,
    activeVehicleId:
      state.activeVehicleId && inheritedVehicles.includes(state.activeVehicleId)
        ? state.activeVehicleId
        : (inheritedVehicles[0] ?? null),
    ownedShowroomEstates: inheritedShowroomEstates,
    inheritedShowroomEstateIds: inheritedShowroomEstates,
    rentedOutShowroomEstates: [],
    primaryShowroomEstateId:
      state.primaryShowroomEstateId && inheritedShowroomEstates.includes(state.primaryShowroomEstateId)
        ? state.primaryShowroomEstateId
        : (inheritedShowroomEstates[0] ?? null),
    businesses: state.businesses.map((b) => ({ ...b })),
    companies: state.companies.map((c) => ({
      ...c,
      unpaidDebts: 0,
      workers: { ...c.workers },
      equipment: { ...c.equipment },
    })),
    pendingTenders: state.pendingTenders.map((pt) => ({ ...pt, tenderLoanDebt: 0 })),
    activeTenders: heirTenders,
    closedTenderIds: [],
    recentTenderIds: heirTenders.map((t) => t.templateId ?? t.id),
    sponsoredParties: createEmptySponsoredParties(),
    sponsorHedgingExposed: false,
    job: null,
    degree: null,
    studyingField: null,
    inSchoolYears: 0,
    criminalRecord: [],
    nameRecognition: inheritedPresidency ? 40 : 0,
    popularityScore: inheritedPresidency ? 28 : 12,
    draftedTeamIds: [],
    enteredPolitics: inheritedPresidency,
    halfYear: 0,
    crimeHeat: 0,
    treasonWarrantActive: false,
    foreignExposure: 0,
    ngoCleanPactActive: false,
    formerPartyWarYears: 0,
    formerPartyId: null,
    auditFreezeYears: 0,
    frozenFunds: 0,
    businessLawsuit: null,
    leadershipSabotage: null,
    brokenPromises: 0,
    mutiExposedCount: 0,
    tenderMutiActive: false,
    tenderMutiBonus: 0,
    totalTendersExposed: 0,
    editorBribedYears: 0,
    grievances: [],
    rumors: [],
    pendingPrimaryApplications: [],
    spokenDialogueHistory: {},
    phoneContacts: [],
    whatsappThreads: {},
    facebookPosts: [],
    facebookFollowers: inheritedPresidency ? 24000 : 150,
    phoneCallLog: [],
    mutedWhatsAppGroups: false,
    activeAffairs: [],
    harassmentReportedCount: 0,
    earnedTrades: [],
    activeTradeCourse: null,
    hustleGigs: [],
    hustleGigsDoneThisHalf: 0,
    hustleRepeatClients: 0,
    stress: 10,
    businessOperations: {},
    npcLoanReceivables: [],
    forceCareer: null,
    retiredRankTitle: null,
    retiredRankAbbrev: null,
    retiredService: null,
    retirementStatus: null,
    isVicePresident: false,
    milestoneState: createInitialMilestoneState(state.stateMetrics.nationalDebt),
    nationalMilestones: [],
    parentalLegacyMilestones: inheritParentalMilestones(state),
    rebel: {
      active: false,
      strength: 0,
      loyalty: 55,
      sabotageCount: 0,
      molesSuspected: false,
      undergroundFunds: 0,
      efficiency: 15,
      campSecurity: 15,
      bribedGeneral: false,
      bribedIntel: false,
      bribedBorder: false,
      discoveryRisk: 0,
      annualUpkeep: 0,
    },
    personnel: freshPersonnel,
    citizens: freshPools.citizens,
    politicians: freshPools.politicians,
    people: freshPools.people,
    stats: {
      approval: inheritedPresidency ? 32 : 24,
      integrity: inheritedPresidency ? 40 : 62,
      smarts: clamp(heir.smarts + 8),
      loyalty: inheritedPresidency ? 46 : 50,
    },
    sealedIndictments: 0,
    yearsAsPresident: 0,
    inPrisonYears: 0,
    hasAffair: false,
    affairPartner: null,
    spouse: null,
    children: [],
    actionPoints: 3,
    activeModal: { type: 'none' },
    deathSummary: null,
    legitimacyCrisisPending: inheritedPresidency,
    influence: inheritedPresidency ? 48 : 8,
    following: inheritedPresidency ? 24000 : 120,
    deliveriesCompleted: 0,
    dutiesDoneThisYear: [],
    rivals: syncRivalsForTier(
      state.rivals,
      inheritedPresidency ? 'BDP' : state.playerPartyId,
      inheritedPresidency ? 6 : 0,
      rng,
      {
        homeWard: state.homeWard,
        homeVillage: state.homeVillage,
        ministry: null,
        playerPartyRole: null,
      }
    ),
    unansweredComplaints: 0,
    annualDuesPaid: 0,
    partyStructures: freshPartyStructures,
    playerPartyRole: inheritedPresidency ? 'leader' : null,
    treasuryRequests: generateMemberTreasuryRequests(state.year, inheritedPresidency ? 'BDP' : state.playerPartyId, rng),
    treasurerEmbezzledTotal: 0,
    activeContestedOffice: null,
    primaryWonForOffice: null,
    primaryNominationSeat: null,
    primaryBlockedOffice: null,
    earnedQualifications: [],
    activeCourse: null,
    hasDoctorate: false,
    totalWorkExperienceYears: 0,
    jobVacancies: generateJobVacancies(state.year, rng),
    partyMemberships: {
      BDP: inheritedPresidency ? 'member' : 'none',
      BNF: 'none',
      BCP: 'none',
      AP: 'none',
      IND: 'member',
      CUSTOM: 'member',
    },
    membershipCooldownUntilYear: {},
    eldersGoodwill: 35,
    primaryBackingBonus: 0,
    communityDevProjects: {
      musicShows: 0,
      foodMedicineDrives: 0,
      boreholesBuilt: 0,
    },
    isRentingHouse: false,
    annualRentCost: ANNUAL_HOUSE_RENT,
    rentArrears: 0,
    rentedHousingId: null,
    ownedHousingIds: inheritedHomes,
    inheritedHousingIds: inheritedHomes,
    rentedOutHousingIds: [],
    primaryHousingId:
      state.primaryHousingId && inheritedHomes.includes(state.primaryHousingId)
        ? state.primaryHousingId
        : (inheritedHomes[0] ?? null),
    officialResidence: inheritedPresidency ? 'state_house' : 'none',
    housingNotice: inheritedPresidency
      ? 'Inherited State House (Official Presidential Compound) with Maximum Security.'
      : null,
    sectorExperienceYears: {},
    jobContacts: [],
    bannedFromGovJobs: false,
    health: 88,
    chronicleArticles: [
      {
        id: `chr_heir_clean_${state.generation + 1}_${state.year}`,
        year: state.year,
        editionNumber: Math.max(1, state.year - 2025),
        section: 'milestone' as const,
        kicker: 'NEW GENERATION',
        headline: `${heir.name} Takes Over Family Estate With a Clean Legal Record`,
        body: 'The heir begins life with a clean legal record — sins, scandals, and charges of the deceased parent do not carry over.',
        isPlayerStory: true,
        isLead: true,
      },
      ...(state.chronicleArticles ?? []),
    ].slice(0, 64),
    unreadChronicle: (state.unreadChronicle ?? 0) + 1,
    logs: [
      makeLog(
        heirAge,
        state.year,
        inheritedPresidency ? 'crisis' : 'career',
        inheritedPresidency
          ? `Generation ${state.generation + 1}: Inherited the One-Party Presidency`
          : `Generation ${state.generation + 1}: Inherited Family Estate as ${heir.name}`,
        inheritedPresidency
          ? `Assumed office under One-Party decree with ${formatMoney(inheritedCash)} and P0 inherited debt. The heir begins life with a clean legal record — sins, scandals, and charges of the deceased parent do not carry over.`
          : `Inherited ${formatMoney(inheritedCash)} (after 20% estate tax), ${inheritedAssets.length + inheritedVehicles.length} asset/vehicle(s), ${inheritedHomes.length + inheritedShowroomEstates.length} home(s), and ${state.businesses.length} business(es) with P0 inherited debt. The heir begins life with a clean legal record — sins, scandals, and charges of the deceased parent do not carry over.`
      ),
      ...state.logs
        .filter(
          (l) =>
            l.category !== 'scandal' &&
            l.category !== 'crisis' &&
            !/exile|fled capital|foreign puppet|treason|warrant|summons|arrest|prison|scandal|embezzl|impeach|indictment|coup/i.test(
              `${l.headline} ${l.detail}`
            )
        )
        .slice(0, 10),
    ],
  };
  return syncPoliticalRolesAndTitles(heirState, rng);
}

export function ageUpYear(
  state: GameState,
  rng: Rng = Math.random
): GameState {
  if (state.screen !== 'playing') return state;
  state = updateLocalRivalsSupportTick(state, rng);

  const nextAge = state.age + 1;
  const nextYear = state.year + 1;
  const officeSpec = OFFICES[state.office];

  const oppSqueeze =
    state.office === 3 && state.route === 'opposition' ? 0.8 : 1;
  const officeGrossSalary =
    state.inPrisonYears > 0 || state.office === 0
      ? 0
      : Math.round(officeSpec.salary * oppSqueeze);
  const jobGrossSalary =
    state.inPrisonYears > 0 || !state.job ? 0 : state.job.salary;
  // Unemployed citizens with no political office earn strictly P0 (no free citizen stipend).
  const grossSalary = officeGrossSalary + jobGrossSalary;
  const taxRatePersonal = state.office >= 4 ? 0.24 : state.office >= 2 ? 0.16 : 0.1;
  const netSalary = Math.round(grossSalary * (1 - taxRatePersonal));

  // Strict housing & basic living upkeep rules:
  // 1) Family Yard -> P0 rent. Actively renting -> ALWAYS charged annualRentCost (can build debt/eviction).
  // 2) Official Residence -> P0 rent. State House -> 100% free Maximum Security.
  // 3) Owned property -> charges realistic property upkeep/rates (and earns rental income if rented out while in Official Residence).
  // 4) Basic living upkeep -> P150/yr ONLY if cash > P0 (`Math.min(150, cashBeforeLiving)`), P0 if broke (`cash <= 0`).
  const housingBilling = getHousingBillingSummary(state);
  const activelyRenting = housingBilling.activelyRenting;
  const rentCharge = housingBilling.rentCharge;
  const propertyUpkeep = housingBilling.propertyUpkeep;
  const rentalIncome = housingBilling.rentalIncome;

  const childCost = state.children.length * 3600;
  // Exclude legacy townhouse/estate here so upkeep is never double-counted with housingBilling.propertyUpkeep
  const assetUpkeep = state.ownedAssets.reduce((sum, id) => {
    if (id === 'asset_townhouse' || id === 'asset_estate') return sum;
    const spec = LIFESTYLE_ASSETS.find((a) => a.id === id);
    return sum + (spec ? spec.upkeep : 0);
  }, 0);
  const securityUpkeep = housingBilling.securityUpkeep;
  // Interest is computed once inside processAnnualLoansAndEnforcement (0% student, fixed simple APR on bank loans)
  let debtInterest = 0;

  // Study progress & tuition billing
  const studyTurn = advanceStudyYear(state, nextAge, nextYear);

  // Business profit/loss, corporate tax (15%), and competitor setback risk
  let bizProfit = 0;
  let bizNote = '';
  let mediaApproval = 0;
  const auditedOut = state.auditFreezeYears > 0;
  for (const owned of state.businesses) {
    const spec = BUSINESS_CATALOG.find((b) => b.id === owned.id);
    if (spec) {
      if (!auditedOut) {
        const setbackRoll = rng();
        if (setbackRoll < spec.auditRisk * 0.6) {
          // Real competitor loss / downturn year
          const loss = Math.round(spec.baseIncome * owned.level * 0.28);
          bizProfit -= loss;
          bizNote = ' (competitor loss hit)';
        } else {
          const strikePenalty = setbackRoll < spec.auditRisk ? 0.55 : 1;
          const gross = Math.round(spec.baseIncome * owned.level * strikePenalty);
          const afterTax = Math.round(gross * 0.85);
          bizProfit += afterTax;
        }
      }
      if (spec.id === 'biz_media') mediaApproval += 2;
    }
  }

  // Business Empire annual payroll, equipment, strikes, theft, sponsorships, and tender rotation
  const empireTurn = runAnnualBusinessEmpireTurn(state, nextAge, nextYear, rng);

  // Deep rebel annual upkeep & camp discovery raid turn
  const rebelTurn = runAnnualRebelTurn(state, nextAge, nextYear, rng);

  // Workplace progression, sector experience, contacts, economy retrenchments, and burnout
  const workplaceTurn = processAnnualWorkplaceTurn(state, nextAge, nextYear, rng);

  // Technical College progression, Business Manager/Statement operations, and two-way NPC loans
  const tradeTurn = advanceTradeCourseYear(state, nextAge, nextYear);
  const bizOpsTurn = processAnnualBusinessOperations(state, nextAge, nextYear, rng);
  const npcRecvTurn = processAnnualNpcReceivables(state, nextYear, rng);

  const activePol = isActiveInPolitics(state);
  const partyDues = activePol ? getAnnualPartyDues(state) : 0;

  let curState = { ...state };
  if (netSalary > 0) {
    curState = logBankTransaction(curState, netSalary, 'inflow', 'salary', `Annual Salary & Emoluments (${formatMoney(netSalary)})`);
  }
  if (bizProfit > 0) {
    curState = logBankTransaction(curState, bizProfit, 'inflow', 'business', `Business Profits after Tax (${formatMoney(bizProfit)})`);
  } else if (bizProfit < 0) {
    curState = logBankTransaction(curState, Math.abs(bizProfit), 'outflow', 'business', `Business Downturn Loss (${formatMoney(bizProfit)})`);
  }
  if (rentalIncome > 0) {
    const rentedCatalogLabels = (state.rentedOutHousingIds ?? [])
      .map((id) => getHousingSpec(id)?.name)
      .filter((n): n is string => Boolean(n));
    const showroomRentalLabels = getShowroomBillingSummary(state).rentedOutEstateNames;
    const rentedLabels = [...rentedCatalogLabels, ...showroomRentalLabels];
    const rentalNote =
      rentedLabels.length > 0
        ? `Rental Property Yield (${rentedLabels.join(', ')}): +${formatMoney(rentalIncome)}`
        : `Rental Property Yield (${formatMoney(rentalIncome)})`;
    curState = logBankTransaction(curState, rentalIncome, 'inflow', 'property', rentalNote);
  }
  let newOverdraftAdded = 0;
  const housingUpkeepTotal = propertyUpkeep + assetUpkeep + securityUpkeep + rentCharge;
  if (housingUpkeepTotal > 0) {
    if (curState.bankBalance < housingUpkeepTotal) {
      newOverdraftAdded += (housingUpkeepTotal - curState.bankBalance);
    }
    curState = logBankTransaction(curState, housingUpkeepTotal, 'outflow', 'property', `Housing Rent, Upkeep & Security (${formatMoney(housingUpkeepTotal)})`);
  }
  if (studyTurn.tuitionDue > 0) {
    if (curState.bankBalance < studyTurn.tuitionDue) {
      newOverdraftAdded += (studyTurn.tuitionDue - curState.bankBalance);
    }
    curState = logBankTransaction(curState, studyTurn.tuitionDue, 'outflow', 'misc', `University Tuition (${formatMoney(studyTurn.tuitionDue)})`);
  }
  if (empireTurn.netCashDelta !== 0) {
    if (empireTurn.netCashDelta > 0) {
      curState = logBankTransaction(curState, empireTurn.netCashDelta, 'inflow', 'business', 'Business Empire Net Returns');
    } else {
      const deficit = Math.abs(empireTurn.netCashDelta);
      if (curState.bankBalance < deficit) {
        newOverdraftAdded += (deficit - curState.bankBalance);
      }
      curState = logBankTransaction(curState, deficit, 'outflow', 'business', 'Business Empire Net Deficit');
    }
  }
  if (bizOpsTurn.extraCashDelta < 0) {
    const stolen = Math.abs(bizOpsTurn.extraCashDelta);
    if (curState.bankBalance < stolen) {
      newOverdraftAdded += (stolen - curState.bankBalance);
    }
    curState = logBankTransaction(curState, stolen, 'outflow', 'business', `Manager Embezzlement Shortfall (-${formatMoney(stolen)})`);
  }
  if (npcRecvTurn.repaidTotal > 0) {
    curState = logBankTransaction(curState, npcRecvTurn.repaidTotal, 'inflow', 'ally_loan', `Personal Loans Repaid by Contacts (+${formatMoney(npcRecvTurn.repaidTotal)})`);
  }
  if (workplaceTurn.cashDelta !== 0) {
    if (workplaceTurn.cashDelta > 0) {
      curState = logBankTransaction(curState, workplaceTurn.cashDelta, 'inflow', 'salary', 'Workplace Bonus / Stipend');
    } else {
      const penalty = Math.abs(workplaceTurn.cashDelta);
      if (curState.bankBalance < penalty) {
        newOverdraftAdded += (penalty - curState.bankBalance);
      }
      curState = logBankTransaction(curState, penalty, 'outflow', 'misc', 'Workplace Cost / Penalty');
    }
  }
  if (rebelTurn.upkeepCost > 0) {
    if (curState.bankBalance < rebelTurn.upkeepCost) {
      newOverdraftAdded += (rebelTurn.upkeepCost - curState.bankBalance);
    }
    curState = logBankTransaction(curState, rebelTurn.upkeepCost, 'outflow', 'political', 'Rebel Camp Upkeep');
  }
  if (childCost > 0) {
    if (curState.bankBalance < childCost) {
      newOverdraftAdded += (childCost - curState.bankBalance);
    }
    curState = logBankTransaction(curState, childCost, 'outflow', 'misc', `Child Upkeep (${formatMoney(childCost)})`);
  }
  if (partyDues > 0) {
    if (curState.bankBalance < partyDues) {
      newOverdraftAdded += (partyDues - curState.bankBalance);
    }
    curState = logBankTransaction(curState, partyDues, 'outflow', 'political', `Party Annual Dues (${formatMoney(partyDues)})`);
  }
  const cashBeforeLiving = curState.bankBalance;
  const basicLivingCharge =
    state.inPrisonYears === 0 && cashBeforeLiving > 0
      ? Math.min(BASIC_LIVING_UPKEEP, cashBeforeLiving)
      : 0;
  if (basicLivingCharge > 0) {
    curState = logBankTransaction(curState, basicLivingCharge, 'outflow', 'misc', `Basic Living Expenses (${formatMoney(basicLivingCharge)})`);
  }

  let nextBalance = curState.bankBalance;

  // Rent arrears & eviction tracking when actively renting a house
  let nextIsRentingHouse = activelyRenting;
  let nextRentArrears = state.rentArrears ?? 0;
  const rentLogs: LifeLogEntry[] = [];
  if (activelyRenting) {
    if (cashBeforeLiving - basicLivingCharge < rentCharge) {
      nextRentArrears += 1;
      if (nextRentArrears >= 2) {
        nextIsRentingHouse = false;
        nextRentArrears = 0;
        rentLogs.push(
          makeLog(
            nextAge,
            nextYear,
            'scandal',
            'Evicted for Unpaid House Rent (Returned to Family Yard)',
            `Could not pay ${formatMoney(rentCharge)} annual rent for two years. Landlord terminated lease; unpaid balance added to debt.`
          )
        );
      } else {
        rentLogs.push(
          makeLog(
            nextAge,
            nextYear,
            'finance',
            `Rent Unpaid: -${formatMoney(rentCharge)} Added to Debt (Eviction Risk)`,
            `Insufficient cash for annual house rent (${formatMoney(rentCharge)}). Pay debt or move back to Family Yard to avoid eviction next year.`
          )
        );
      }
    } else {
      nextRentArrears = 0;
    }
  } else {
    nextRentArrears = 0;
  }

  // Multi-course education progress & Dr. title award
  const multiStudyTurn = advanceMultiCourseStudyYear(state, nextAge, nextYear, rng);
  if (multiStudyTurn.tuitionCashDue > 0) {
    curState = logBankTransaction(
      { ...curState, bankBalance: nextBalance },
      multiStudyTurn.tuitionCashDue,
      'outflow',
      'misc',
      `Course Tuition Installment (${formatMoney(multiStudyTurn.tuitionCashDue)})`
    );
    nextBalance = curState.bankBalance;
  }

  // Single-pass loan engine: 0% student interest, fixed simple bank APR, 2yr demand notice, 3yr court/garnishee/seizure
  const loanSnapshotState: GameState = {
    ...state,
    bankStatement: curState.bankStatement,
    pendingTenders: empireTurn.pendingTenders,
    companies: empireTurn.companies,
  };
  const debtCheck = processAnnualLoansAndEnforcement(
    loanSnapshotState,
    nextAge,
    nextYear,
    nextBalance,
    multiStudyTurn.tuitionLoanAdded,
    newOverdraftAdded,
    rng
  );
  nextBalance = debtCheck.bankBalance;
  let nextDebt = debtCheck.bankDebt;
  debtInterest = debtCheck.totalInterestCharged;

  let nextWardTrust = state.ownedAssets.includes('asset_plot')
    ? clamp(state.homeWardTrust + 3)
    : state.homeWardTrust;

  const nextStats = {
    ...state.stats,
    approval: clamp(state.stats.approval + mediaApproval + debtCheck.approvalDelta),
    smarts: clamp(state.stats.smarts + studyTurn.smartsDelta + multiStudyTurn.smartsDelta + tradeTurn.smartsDelta),
    integrity: clamp(
      state.stats.integrity + studyTurn.integrityDelta + multiStudyTurn.integrityDelta + debtCheck.integrityDelta
    ),
  };

  if (nextDebt > 25000) {
    nextStats.approval = clamp(nextStats.approval - 3);
  }

  const extraLogs: LifeLogEntry[] = [
    ...studyTurn.extraLogs,
    ...multiStudyTurn.extraLogs,
    ...tradeTurn.extraLogs,
    ...bizOpsTurn.extraLogs,
    ...npcRecvTurn.extraLogs,
    ...rebelTurn.extraLogs,
    ...debtCheck.extraLogs,
    ...empireTurn.extraLogs,
    ...workplaceTurn.extraLogs,
    ...rentLogs,
  ];
  const newRumors: RumorItem[] = [
    ...multiStudyTurn.extraRumors,
    ...empireTurn.extraRumors,
  ];

  const requiredDuties = getRequiredDutiesTarget(state.office);
  const completedDutiesCount = state.dutiesDoneThisYear.length;
  let nextInfluence = clamp(
    state.influence + studyTurn.influenceDelta + multiStudyTurn.influenceDelta + debtCheck.influenceDelta
  );
  let dutyPenaltyNote = '';
  if (state.office >= 1 && state.inPrisonYears === 0 && completedDutiesCount < requiredDuties) {
    nextStats.approval = clamp(nextStats.approval - 5);
    nextStats.loyalty = clamp(nextStats.loyalty - 5);
    nextStats.integrity = clamp(nextStats.integrity - 3);
    nextInfluence = clamp(nextInfluence - 4);
    dutyPenaltyNote = ` Missed mandatory duties (${completedDutiesCount}/${requiredDuties}).`;
    extraLogs.push(
      makeLog(
        nextAge,
        nextYear,
        'scandal',
        `Neglected Office Duties (${completedDutiesCount}/${requiredDuties} done)`,
        'Voters & party whips punished absenteeism (-5% Approval, -5% Backing, -4 Influence).'
      )
    );
  }

  let ministerNote = '';
  if (state.office === 4 && !state.ministryWorkDoneThisYear) {
    nextStats.approval = clamp(nextStats.approval - 6);
    nextStats.loyalty = clamp(nextStats.loyalty - 8);
    ministerNote = ' Neglected Cabinet duties (-6% Approval, -8% Backing).';
  }
  // Conflict-of-interest risk when holding high office while owning businesses
  let conflictHeatAdd = 0;
  if (state.office >= 4 && state.businesses.length > 0) {
    conflictHeatAdd = 4;
    if (rng() < 0.25) {
      nextStats.approval = clamp(nextStats.approval - 3);
      extraLogs.push(
        makeLog(
          nextAge,
          nextYear,
          'scandal',
          'Conflict-of-Interest Audit Inquiry',
          `Keeping ${state.businesses.length} private business(es) while holding senior office drew Ombudsman scrutiny (+4 Heat, -3% Approval).`
        )
      );
    }
  }

  // --- AUTONOMOUS NPC AI TURN & LIVING POOL ---
  let ministerGdpEffect = 0;
  let corruptSkimMillions = 0;
  let financeMultiplier = 1;
  let rulingSeatShift = 0;
  let npcSabotageTriggered = false;
  let npcPoachedTriggered = false;

  let nextPersonnel: NpcCharacter[] = state.personnel.map((npc) => {
    if (!npc.alive || npc.retired) return npc;

    const aged = npc.age + 1;
    if (aged >= 78 || (aged >= 70 && rng() < 0.3)) {
      return {
        ...npc,
        age: aged,
        retired: true,
        portfolio: 'None',
        isPlotting: false,
        thought: 'Retired from active public service.',
      };
    }

    // Active portfolio effects when player is President
    if (state.office === 6 && npc.portfolio !== 'None') {
      if (npc.portfolio === 'Finance') {
        financeMultiplier = 0.85 + (npc.competence / 100) * 0.35;
        if (npc.integrity < 45) {
          corruptSkimMillions += 55;
        }
      } else if (npc.integrity < 42) {
        corruptSkimMillions += 30;
      }
      if (npc.competence < 55) {
        ministerGdpEffect -= 0.005;
      } else if (npc.competence >= 75 && npc.ideology === 'Reformist') {
        ministerGdpEffect += 0.008;
      }
    }

    const popDelta = Math.round((rng() - 0.48) * 6);
    const loyDelta = Math.round((rng() - 0.5) * 5);
    const nextPop = clamp(npc.popularity + popDelta);
    let nextLoy = clamp(npc.loyalty + loyDelta);
    let nextFaction = npc.faction;
    let nextThought = npc.thought;

    // Rival parties poach neglected loyalists (< 34 loyalty)
    if (
      activePol &&
      !npcPoachedTriggered &&
      npc.faction === state.route &&
      npc.role === 'MP' &&
      nextLoy < 34 &&
      rng() < 0.25
    ) {
      npcPoachedTriggered = true;
      nextFaction = state.route === 'ruling' ? 'opposition' : 'ruling';
      nextThought = 'Poached by rival party whips after feeling neglected.';
      rulingSeatShift += nextFaction === 'ruling' ? 1 : -1;
      extraLogs.push(
        makeLog(
          nextAge,
          nextYear,
          'scandal',
          `${npc.name} defected to rival bench!`,
          'Rival whips poached an unhappy MP, shifting 1 seat in Parliament.'
        )
      );
      newRumors.push(
        makeRumor(
          nextYear,
          `Breaking: ${npc.name} crossed the floor after midnight tea at rival HQ!`,
          'scandal',
          rng
        )
      );
    }

    // Autonomous bitter/plotting NPC sabotage (leaks, smears, budget hits)
    if (
      activePol &&
      !npcSabotageTriggered &&
      (npc.bitter || npc.isPlotting || nextLoy < 36) &&
      rng() < 0.28
    ) {
      npcSabotageTriggered = true;
      const sabotageType = rng();
      if (sabotageType < 0.4) {
        nextStats.approval = clamp(nextStats.approval - 5);
        nextThought = 'Secretly fed damaging memos to investigative reporters.';
        extraLogs.push(
          makeLog(
            nextAge,
            nextYear,
            'scandal',
            `${npc.plotDiscovered ? npc.name : 'An insider rival'} leaked smear files`,
            'Opposition blogs amplified rumors (-5% Approval). Buy Intel in the Roster to unmask leaks.'
          )
        );
        newRumors.push(
          makeRumor(
            nextYear,
            `Anonymous dossier circulating on WhatsApp targets ${state.playerName}'s inner circle.`,
            'scandal',
            rng
          )
        );
      } else if (sabotageType < 0.75) {
        nextWardTrust = clamp(nextWardTrust - 5);
        nextThought = `Bankrolled rival organizers inside ${state.homeWard}.`;
        extraLogs.push(
          makeLog(
            nextAge,
            nextYear,
            'news',
            `Rival campaigners sabotaged ${state.homeWard}`,
            `Home Ward Trust dipped -5% after hostile leaflets hit ${state.homeVillage}.`
          )
        );
      } else if (state.office >= 4) {
        corruptSkimMillions += 40;
        nextThought = 'Deliberately stalled ministry disbursements to embarrass leadership.';
        extraLogs.push(
          makeLog(
            nextAge,
            nextYear,
            'scandal',
            `${npc.name} sabotaged departmental tender rollout`,
            'Administrative delays drained $40M from Treasury efficiency.'
          )
        );
      }
    }

    let nextInt = npc.integrity;
    if (npc.integrity < 45 && rng() < 0.06) {
      nextInt = clamp(npc.integrity - 8);
      nextThought = 'Implicated in regional procurement scandal.';
    }

    const nowPlotting =
      npc.isPlotting || (npc.bitter && nextLoy < 42 && rng() < 0.25);

    return {
      ...npc,
      age: aged,
      faction: nextFaction,
      popularity: nextPop,
      loyalty: nextLoy,
      integrity: nextInt,
      isPlotting: nowPlotting,
      mood: deriveMood({
        loyalty: nextLoy,
        bitter: npc.bitter,
        isPlotting: nowPlotting,
      }),
      thought: nextThought,
    };
  });

  // Ensure >= 32 active NPCs
  const activeCount = nextPersonnel.filter((p) => p.alive && !p.retired).length;
  const neededNew = Math.max(0, 32 - activeCount);
  for (let i = 0; i < neededNew; i++) {
    nextPersonnel.push(generateRisingStarNpc(nextYear, i, rng));
  }
  if (nextPersonnel.length > 44) {
    nextPersonnel = nextPersonnel
      .filter((p) => p.alive && !p.retired)
      .concat(nextPersonnel.filter((p) => !p.alive || p.retired).slice(0, 6));
  }

  if (corruptSkimMillions > 0 && state.office === 6) {
    extraLogs.push(
      makeLog(
        nextAge,
        nextYear,
        'scandal',
        `Corrupt appointees skimmed $${corruptSkimMillions}M from Treasury`,
        'Check Integrity ratings in the Personnel Roster and fire crooked ministers.'
      )
    );
  }

  // --- MACRO ECONOMY, REVENUE, INTEREST & SOVEREIGN DEBT ---
  const m = state.stateMetrics;
  const allowanceCost =
    m.schoolAllowance === 'generous' ? 160 : m.schoolAllowance === 'basic' ? 70 : 0;
  const taxRevenueBase =
    m.taxRate === 'high' ? 255 : m.taxRate === 'balanced' ? 165 : 95;
  const enterpriseIncome =
    m.stateEnterprises === 'state_owned' ? 75 : m.stateEnterprises === 'mixed' ? 35 : 0;
  const securitySpending =
    (m.armyPayTier === 'high' ? 95 : m.armyPayTier === 'low' ? 20 : 50) +
    (m.policePayTier === 'high' ? 65 : m.policePayTier === 'low' ? 15 : 35);

  const taxGrowthMod = m.taxRate === 'low' ? 0.009 : m.taxRate === 'high' ? -0.007 : 0;
  const enterpriseGrowthMod = m.stateEnterprises === 'privatized' ? 0.006 : 0;
  const austerityMod = m.austerityActive ? -0.008 : 0;
  const shutdownMod = m.governmentShutdown ? -0.012 : 0;
  const resourcePenalty = -(m.resourceDealGdpPenalty || 0) / 100;
  const gdpGrowth =
    (m.sanctionsActive ? -0.018 : 0.02) +
    ministerGdpEffect +
    taxGrowthMod +
    enterpriseGrowthMod +
    austerityMod +
    shutdownMod +
    resourcePenalty;

  const nextGdp = Number(Math.max(10, m.gdp * (1 + gdpGrowth)).toFixed(1));
  const debtRatioPct = (m.nationalDebt / (nextGdp * 1000)) * 100;
  const creditInfo = computeCreditRating(
    debtRatioPct,
    m.inflationRate,
    m.sovereignDefaulted
  );
  const annualDebtService = Math.round(
    (m.nationalDebt * (creditInfo.interestRate / 100)) * 0.45
  );
  const grossTreasuryRev = Math.round(
    (m.sanctionsActive ? 45 : taxRevenueBase + enterpriseIncome) * financeMultiplier
  );

  const rawTreasury =
    m.treasury +
    grossTreasuryRev -
    allowanceCost -
    securitySpending -
    corruptSkimMillions -
    annualDebtService;

  const defaultTriggered =
    state.office === 6 &&
    rawTreasury < 0 &&
    debtRatioPct > 95 &&
    !m.sovereignDefaulted;

  const nextTreasury = Math.max(0, rawTreasury);
  const nextInflation = Number(
    clamp(
      m.inflationRate + (m.taxRate === 'low' ? 0.3 : -0.2) + (rng() - 0.5) * 0.6,
      1.8,
      45
    ).toFixed(1)
  );

  // Army & Police pay effects
  if (m.armyPayTier === 'low') {
    nextStats.loyalty = clamp(nextStats.loyalty - 5);
  } else if (m.armyPayTier === 'high') {
    nextStats.loyalty = clamp(nextStats.loyalty + 3);
  }

  // Police Raid if Crime Heat >= 65 and not protected
  const policeChief = nextPersonnel.find(
    (a) => a.alive && !a.retired && a.portfolio === 'PoliceChief'
  );
  const policeProtects = policeChief?.isFriend && state.crimeHeat < 85;
  let nextPrison = Math.max(0, state.inPrisonYears - 1);
  let nextOffice = state.office;
  let nextHeat = clamp(state.crimeHeat - 6 + conflictHeatAdd, 0, 100);
  let nextPlayerParty = state.playerPartyId;
  let nextRoute = state.route;
  let nextMinistry = state.ministry;
  let nextMinisterQualified = state.ministerQualified;

  // Unqualified Cabinet Minister scandal & firing risk
  if (nextOffice === 4 && state.ministerQualified === false && rng() < 0.22) {
    nextOffice = 3;
    nextMinistry = null;
    nextMinisterQualified = true;
    nextStats.approval = clamp(nextStats.approval - 8);
    nextStats.loyalty = clamp(nextStats.loyalty - 8);
    extraLogs.push(
      makeLog(
        nextAge,
        nextYear,
        'scandal',
        'Cabinet Reshuffle: Removed for Lack of Qualifications!',
        'Ministry performance blunders forced the President to drop you back to MP (-8% Approval, -8% Backing).'
      )
    );
  }

  if (state.crimeHeat >= 65 && state.office < 6 && !policeProtects) {
    nextPrison = 1;
    nextOffice = 0;
    nextHeat = 15;
    nextStats.approval = clamp(nextStats.approval - 14);
    nextStats.integrity = clamp(nextStats.integrity - 10);
    extraLogs.push(
      makeLog(
        nextAge,
        nextYear,
        'scandal',
        'Anti-Corruption Police Raid!',
        'Crime Heat boiled over—police refused to look away. Stripped of office & jailed 1 yr.'
      )
    );
  }

  // Hardcore NGO Clean Pact enforcement
  let nextNgoPact = state.ngoCleanPactActive;
  if (state.ngoCleanPactActive && nextHeat >= 30) {
    nextNgoPact = false;
    nextStats.approval = clamp(nextStats.approval - 15);
    extraLogs.push(
      makeLog(
        nextAge,
        nextYear,
        'scandal',
        'Western NGO Pact Terminated Over Corruption Heat (-15% Approval)',
        'Crime Heat >= 30 triggered public condemnation from democratic monitors.'
      )
    );
  }

  // Hardcore Breakaway Former-Party Retaliation War
  let nextWarYears = Math.max(0, state.formerPartyWarYears - 1);
  let nextAuditFreeze = Math.max(0, state.auditFreezeYears - 1);
  if (state.formerPartyWarYears > 0) {
    nextStats.approval = clamp(nextStats.approval - 5);
    nextWardTrust = clamp(nextWardTrust - 4);
    if (state.businesses.length > 0 && state.auditFreezeYears === 0 && rng() < 0.6) {
      nextAuditFreeze = 1;
    }
    extraLogs.push(
      makeLog(
        nextAge,
        nextYear,
        'scandal',
        `${state.formerPartyId ?? 'Former Party'} Retaliation Campaign (-5% Approval)`,
        'State ads, tax audits, and ward spoilers targeted your breakaway party.'
      )
    );
  }

  // Hardcore Recall if Approval < 24% while holding office
  if (nextOffice >= 1 && nextOffice < 6 && nextStats.approval < 24 && rng() < 0.45) {
    nextOffice = 0;
    extraLogs.push(
      makeLog(
        nextAge,
        nextYear,
        'crisis',
        'Recalled & Removed From Office Over Dismal Approval (<24%)!',
        'Constituents and MPs voted to strip your seat.'
      )
    );
  }

  // Hardcore Party Expulsion if Loyalty < 22%
  if (
    activePol &&
    nextPlayerParty !== 'IND' &&
    nextPlayerParty !== 'CUSTOM' &&
    nextOffice < 6 &&
    nextStats.loyalty < 22 &&
    rng() < 0.5
  ) {
    const oldP = nextPlayerParty;
    nextPlayerParty = 'IND';
    nextRoute = 'independent';
    extraLogs.push(
      makeLog(
        nextAge,
        nextYear,
        'scandal',
        `Expelled by ${oldP} Leadership Over Low Loyalty (<22%)!`,
        'Demoted to the Independent bench without party backing.'
      )
    );
  }

  // Personal Burglary / Break-in check if personal security is weak
  const protectionPct = getEffectivePersonalProtectionPct(state);
  if (
    nextBalance > 18000 &&
    protectionPct < 70 &&
    rng() < (75 - protectionPct) / 240
  ) {
    const stolen = Math.min(nextBalance, Math.round(nextBalance * 0.22));
    nextBalance -= stolen;
    extraLogs.push(
      makeLog(
        nextAge,
        nextYear,
        'scandal',
        `Burglars Raided Your Residence (-${formatMoney(stolen)})!`,
        'Weak private security let intruders steal cash and campaign folders. Upgrade security in Life & Allies.'
      )
    );
    newRumors.push(
      makeRumor(
        nextYear,
        `Police spotted outside ${state.playerName}'s home after a midnight break-in!`,
        'scandal',
        rng
      )
    );
  }

  const activePlotters = nextPersonnel.filter(
    (a) => a.alive && !a.retired && a.isPlotting
  );
  if (state.office === 6 && activePlotters.length > 0) {
    nextStats.loyalty = clamp(
      nextStats.loyalty - Math.min(12, activePlotters.length * 2)
    );
  }

  // Weak Security Tier 0 Assassination Check for MP+
  const hasSuv =
    state.ownedAssets.includes('asset_suv') ||
    (state.ownedVehicles?.includes('veh_okavango_defender') ?? false) ||
    (state.ownedVehicles?.includes('veh_presidential_cruiser') ?? false);
  const assassinationRisk =
    nextOffice >= 3 &&
    state.personalSecurityTier === 0 &&
    !hasSuv &&
    rng() < 0.08;

  // Periodic organic street rumor (national news only for Ordinary Citizens)
  if (newRumors.length === 0) {
    const organicPool = activePol
      ? [
          `Heard ${state.homeWard} elders debating whether to back ${state.playerName} next term.`,
          `Minibus drivers in ${state.homeVillage} say inflation is eating every fare increase.`,
          `Someone saw an opposition MP whispering with a tycoon at a hotel lobby at 2 AM.`,
          `Borehole pump fixed after 9 years — WhatsApp groups joking an election must be next month!`,
        ]
      : [
          `NATIONAL NEWS: Parliament adjourned after heated BDP vs BNF debate on cost of living.`,
          `NATIONAL NEWS: BCP proposes regional clinic expansion across rural districts.`,
          `NATIONAL NEWS: AP youth wing rallies in the capital for graduate employment.`,
          `NATIONAL NEWS: President pledges stricter oversight on public procurement tenders.`,
        ];
    newRumors.push(makeRumor(nextYear, pickRandom(organicPool, rng), 'snark', rng));
  }

  // --- INNER & OUTER PARTY RIVALS + SECRET CITIZEN NEEDS ---
  const rivalTurn = runAnnualRivalTurns(
    {
      ...state,
      stats: nextStats,
      homeWardTrust: nextWardTrust,
      influence: nextInfluence,
    },
    nextAge,
    nextYear,
    rng
  );
  nextStats.approval = clamp(nextStats.approval + rivalTurn.approvalDelta);
  nextStats.loyalty = clamp(nextStats.loyalty + rivalTurn.loyaltyDelta);
  nextWardTrust = clamp(nextWardTrust + rivalTurn.wardTrustDelta);
  nextInfluence = clamp(nextInfluence + rivalTurn.influenceDelta);
  extraLogs.push(...rivalTurn.extraLogs);
  newRumors.push(...rivalTurn.extraRumors);

  const needsTurn = replenishAnnualCitizenNeeds(state, nextYear, rng);
  nextStats.approval = clamp(nextStats.approval + needsTurn.approvalDelta);
  nextWardTrust = clamp(nextWardTrust + needsTurn.wardTrustDelta);
  extraLogs.push(...needsTurn.extraLogs);
  newRumors.push(...needsTurn.extraRumors);

  // Rival District Poaching & fresh fleet rallies
  const districtPoach = runAnnualRivalDistrictPoaching(state, nextYear, rng);
  extraLogs.push(...districtPoach.extraLogs);
  const refreshedAssets = { ...state.partyAssets };
  (Object.keys(refreshedAssets) as PartyId[]).forEach((pid) => {
    refreshedAssets[pid] = { ...refreshedAssets[pid], ralliesUsedThisHalf: 0 };
  });

  // Spawn fresh People's Grievances / Role-Based Inbox (capped to keep inbox crisp)
  const unresolvedGrievances = state.grievances.filter((g) => !g.resolved).slice(-4);
  const ownsBizForInbox = state.companies.length > 0 || state.businesses.length > 0;
  const totalSponsoredForInbox = Object.values(state.sponsoredParties ?? {}).reduce(
    (sum, v) => sum + (v ?? 0),
    0
  );
  const newGrievances = generateGrievances(
    nextYear,
    state.homeWard,
    nextOffice >= 2 ? 2 : 1,
    rng,
    {
      office: nextOffice,
      inPolitics: activePol,
      ownsBusiness: ownsBizForInbox,
      bankBalance: nextBalance,
      hasPartySupport: totalSponsoredForInbox > 0 || (activePol && nextPlayerParty !== 'IND'),
      playerPartyId: nextPlayerParty,
    }
  );
  const nextGrievances = [...unresolvedGrievances, ...newGrievances];

  // Sheriff auctions donated party vehicle if party debt spirals & player defaulted
  const curPartyAssets = { ...refreshedAssets[nextPlayerParty] };
  if (debtCheck.missedDebtYears >= 2 && curPartyAssets.sedans > 0) {
    curPartyAssets.sedans -= 1;
    refreshedAssets[nextPlayerParty] = curPartyAssets;
    extraLogs.push(
      makeLog(
        nextAge,
        nextYear,
        'scandal',
        `Sheriff Auctioned Party Campaign Sedan Over Defaulted Debt`,
        `Unpaid campaign liabilities forced the seizure of a party vehicle.`
      )
    );
  }

  // Annual Party Treasurer dues income, audit & low-treasury expulsion check
  const treasurerTurn = runAnnualTreasurerTurn(
    {
      ...state,
      age: nextAge,
      year: nextYear,
      playerPartyId: nextPlayerParty,
      route: nextRoute,
      partyAssets: refreshedAssets,
      crimeHeat: nextHeat,
      stats: nextStats,
    },
    nextYear,
    rng
  );
  extraLogs.push(...treasurerTurn.extraLogs);
  newRumors.push(...treasurerTurn.extraRumors);
  const finalPlayerParty = treasurerTurn.statePatch.playerPartyId ?? nextPlayerParty;
  const finalRoute = treasurerTurn.statePatch.route ?? nextRoute;
  const finalIsPartyLeader = treasurerTurn.statePatch.isPartyLeader ?? state.isPartyLeader;
  const finalPartyAssets = treasurerTurn.statePatch.partyAssets ?? refreshedAssets;
  const finalPartyStructures = treasurerTurn.statePatch.partyStructures ?? state.partyStructures;
  const finalPlayerPartyRole =
    'playerPartyRole' in treasurerTurn.statePatch
      ? treasurerTurn.statePatch.playerPartyRole ?? null
      : state.playerPartyRole;
  const finalTreasuryRequests =
    treasurerTurn.statePatch.treasuryRequests ?? state.treasuryRequests;
  const finalHeat = treasurerTurn.statePatch.crimeHeat ?? nextHeat;
  const finalStats = treasurerTurn.statePatch.stats ?? nextStats;

  // Ongoing leadership sabotage retaliation after failed higher-role challenge
  const sabotageTurn = runAnnualSabotageTick(
    {
      ...state,
      age: nextAge,
      year: nextYear,
      playerPartyId: finalPlayerParty,
      route: finalRoute,
      isPartyLeader: finalIsPartyLeader,
      playerPartyRole: finalPlayerPartyRole,
      partyConfidence:
        treasurerTurn.statePatch.partyConfidence ?? state.partyConfidence ?? 70,
      stats: finalStats,
    },
    nextYear,
    rng
  );
  extraLogs.push(...sabotageTurn.extraLogs);
  newRumors.push(...sabotageTurn.extraRumors);
  finalStats.loyalty = clamp(finalStats.loyalty + sabotageTurn.loyaltyDelta);
  finalStats.approval = clamp(finalStats.approval + sabotageTurn.approvalDelta);

  const nextMutiShield = Math.max(0, (state.mutiCoupShieldYears ?? 0) - 1);

  const seatCopy = { ...m.partySeats };
  if (rulingSeatShift !== 0) {
    seatCopy[m.rulingPartyId] = clamp(seatCopy[m.rulingPartyId] + rulingSeatShift, 12, 54);
    seatCopy.BNF = clamp(seatCopy.BNF - rulingSeatShift, 4, 45);
  }
  const syncedSeats = syncSeatTotals(seatCopy, m.rulingPartyId);

  const nextChildren = state.children.map((c) => ({ ...c, age: c.age + 1 }));
  const nextYearsInOffice = nextOffice === state.office ? state.yearsInCurrentOffice + 1 : 0;

  // 4-Year Primary Election Cycle Check
  let scheduledPrimaryYear = state.nextPrimaryYear ?? 2030;
  if (nextYear >= scheduledPrimaryYear) {
    scheduledPrimaryYear = nextYear + PRIMARY_CYCLE_YEARS;
    extraLogs.push(
      makeLog(
        nextAge,
        nextYear,
        'news',
        `Party Primary Election Cycle (${nextYear}) Opened`,
        `4-year internal party primaries have been held across wards and constituencies. Next Primary Cycle: ${scheduledPrimaryYear}.`
      )
    );
  }

  // Upgraded People hub rotation + marriage happiness / divorce check
  const socialAge = ageSocialPeopleYear(
    {
      ...state,
      bankBalance: nextBalance,
      bankDebt: nextDebt,
      isRentingHouse: nextIsRentingHouse,
      crimeHeat: finalHeat,
    },
    rng
  );
  nextBalance = Math.max(0, nextBalance + socialAge.bankBalanceDelta);
  const nextHealthAfterSocial = clamp(workplaceTurn.health + socialAge.healthDelta);
  finalStats.approval = clamp(finalStats.approval + socialAge.approvalDelta);
  finalStats.integrity = clamp(finalStats.integrity + socialAge.integrityDelta);
  extraLogs.push(...socialAge.extraLogs);

  // Private Clients & Advertising annual tick
  const privateClientsTurn = processAnnualPrivateClientsTick(
    debtCheck.companies,
    Boolean(state.leagueSponsorship),
    nextAge,
    nextYear,
    rng
  );
  nextBalance += privateClientsTurn.netCashDelta;
  extraLogs.push(...privateClientsTurn.extraLogs);

  // Botswana Premier League annual season simulation & sponsorships
  const soccerTurn = runAnnualSoccerSeason(
    {
      ...state,
      bankBalance: nextBalance,
    },
    nextYear,
    nextAge,
    rng
  );
  nextBalance += soccerTurn.cashDelta;
  extraLogs.push(...soccerTurn.extraLogs);
  const companiesAfterSoccer = privateClientsTurn.companies.map((c, idx) =>
    soccerTurn.companyRepBoost > 0 && (c.id === state.activeCompanyId || idx === 0)
      ? { ...c, reputation: clamp(c.reputation + soccerTurn.companyRepBoost) }
      : c
  );

  let nextState: GameState = {
    ...state,
    age: nextAge,
    year: nextYear,
    nextPrimaryYear: scheduledPrimaryYear,
    nextGeneralElectionYear: state.nextGeneralElectionYear ?? 2034,
    lastGeneralElectionYear: state.lastGeneralElectionYear ?? 2026,
    halfYear: 0,
    office: nextOffice,
    ministry: nextMinistry,
    ministerQualified: nextMinisterQualified,
    yearsInCurrentOffice: nextYearsInOffice,
    dutiesDoneThisYear: [],
    playerPartyId: finalPlayerParty,
    route: finalRoute,
    isPartyLeader: finalIsPartyLeader,
    ministryWorkDoneThisYear: false,
    pressConferenceUsedThisYear: false,
    ngoCleanPactActive: nextNgoPact,
    formerPartyWarYears: nextWarYears,
    auditFreezeYears: Math.max(nextAuditFreeze, empireTurn.auditFreezeYears ?? 0),
    homeWardTrust: nextWardTrust,
    influence: nextInfluence,
    playerName: multiStudyTurn.playerName,
    following: Math.max(
      0,
      state.following +
        studyTurn.followingDelta +
        multiStudyTurn.followingDelta +
        sabotageTurn.followingDelta
    ),
    degree: multiStudyTurn.degree ?? studyTurn.degree,
    studyingField: studyTurn.studyingField,
    inSchoolYears: multiStudyTurn.activeCourse
      ? multiStudyTurn.activeCourse.yearsRemaining
      : studyTurn.inSchoolYears,
    activeCourse: multiStudyTurn.activeCourse,
    earnedQualifications: multiStudyTurn.earnedQualifications,
    hasDoctorate: multiStudyTurn.hasDoctorate,
    earnedTrades: tradeTurn.earnedTrades,
    activeTradeCourse: tradeTurn.activeTradeCourse,
    hustleGigs: generateTradeHustleGigs(
      { ...state, earnedTrades: tradeTurn.earnedTrades, year: nextYear },
      rng
    ),
    hustleGigsDoneThisHalf: 0,
    stress: Math.max(0, (state.stress ?? 10) - 18),
    businessOperations: bizOpsTurn.businessOperations,
    npcLoanReceivables: npcRecvTurn.npcLoanReceivables,
    totalWorkExperienceYears:
      (state.totalWorkExperienceYears ?? 0) +
      (state.job && state.inPrisonYears === 0 ? 1 : 0),
    sectorExperienceYears: workplaceTurn.sectorExperienceYears,
    jobContacts: workplaceTurn.jobContacts,
    health: nextHealthAfterSocial,
    spouse: socialAge.spouse,
    isRentingHouse: nextIsRentingHouse,
    rentArrears: nextRentArrears,
    jobVacancies: generateJobVacancies(nextYear, rng, {
      ...state,
      degree: multiStudyTurn.degree ?? studyTurn.degree,
      earnedQualifications: multiStudyTurn.earnedQualifications,
      sectorExperienceYears: workplaceTurn.sectorExperienceYears,
      job: workplaceTurn.job,
    }),
    job: workplaceTurn.job,
    ownedAssets: debtCheck.ownedAssets,
    inheritedAssetIds: debtCheck.inheritedAssetIds,
    ownedHousingIds: debtCheck.ownedHousingIds,
    inheritedHousingIds: debtCheck.inheritedHousingIds,
    rentedOutHousingIds: debtCheck.rentedOutHousingIds,
    primaryHousingId: debtCheck.primaryHousingId,
    ownedVehicles: debtCheck.ownedVehicles,
    activeVehicleId: debtCheck.activeVehicleId,
    inheritedVehicleIds: debtCheck.inheritedVehicleIds,
    ownedShowroomEstates: debtCheck.ownedShowroomEstates,
    primaryShowroomEstateId: debtCheck.primaryShowroomEstateId,
    rentedOutShowroomEstates: debtCheck.rentedOutShowroomEstates,
    inheritedShowroomEstateIds: debtCheck.inheritedShowroomEstateIds,
    businesses: debtCheck.businesses,
    bankStatement: debtCheck.bankStatement,
    creditScore: debtCheck.creditScore,
    missedDebtYears: debtCheck.missedDebtYears,
    loans: debtCheck.loans,
    rebel: rebelTurn.rebel,
    citizenNeeds: needsTurn.citizenNeeds,
    unansweredComplaints: needsTurn.unansweredComplaints,
    rivals: rivalTurn.rivals,
    districts: districtPoach.districts,
    grievances: [...debtCheck.extraGrievances, ...nextGrievances].slice(0, 24),
    partyAssets: finalPartyAssets,
    partyStructures: finalPartyStructures,
    playerPartyRole: finalPlayerPartyRole,
    partyConfidence: treasurerTurn.statePatch.partyConfidence ?? state.partyConfidence ?? 70,
    partyDutiesDoneThisYear: treasurerTurn.statePatch.partyDutiesDoneThisYear ?? [],
    partyMembershipYears: treasurerTurn.statePatch.partyMembershipYears ?? state.partyMembershipYears ?? 0,
    partyCashLoyaltyYear: treasurerTurn.statePatch.partyCashLoyaltyYear ?? nextYear,
    partyCashLoyaltyGained: treasurerTurn.statePatch.partyCashLoyaltyGained ?? 0,
    treasuryRequests: finalTreasuryRequests,
    primaryWonForOffice:
      state.primaryNominationSeat &&
      state.primaryNominationSeat.partyId === finalPlayerParty
        ? state.primaryNominationSeat.office
        : state.primaryWonForOffice && finalPlayerParty === state.playerPartyId
        ? state.primaryWonForOffice
        : null,
    primaryNominationSeat:
      state.primaryNominationSeat &&
      state.primaryNominationSeat.partyId === finalPlayerParty
        ? state.primaryNominationSeat
        : null,
    primaryBlockedOffice: sabotageTurn.primaryBlockedOffice,
    eldersGoodwill: clamp((state.eldersGoodwill ?? 35) + sabotageTurn.eldersDelta),
    leadershipSabotage: sabotageTurn.leadershipSabotage,
    activeCampaignTier: getEffectiveCampaignTier({
      ...state,
      office: nextOffice,
      year: nextYear,
      age: nextAge,
    }),
    wardCampaign: ensureWardCampaignState(
      { ...state, office: nextOffice, year: nextYear, age: nextAge },
      rng
    ),
    rankScopedNeeds: buildRankScopedNeedsForState({
      ...state,
      office: nextOffice,
      route: finalRoute,
      year: nextYear,
      age: nextAge,
      rankScopedNeeds: [],
      stateMetrics: {
        ...m,
        gdp: nextGdp,
        gdpGrowthRate: Number((gdpGrowth * 100).toFixed(1)),
        treasury: nextTreasury,
        inflationRate: nextInflation,
        ...syncedSeats,
      },
    }),
    ...(() => {
      const nextEditionArticles = generateAnnualChronicleEdition(
        {
          ...state,
          year: nextYear,
          age: nextAge,
          stateMetrics: {
            ...m,
            gdp: nextGdp,
            gdpGrowthRate: Number((gdpGrowth * 100).toFixed(1)),
            treasury: nextTreasury,
            inflationRate: nextInflation,
            ...syncedSeats,
          },
        },
        rng
      );
      const leakedPlayerArticles = [];
      for (const entry of extraLogs) {
        if (sabotageTurn.newArticles.some((a) => a.headline === entry.headline)) {
          continue;
        }
        const verdict = isChronicleWorthyHeadline(entry.category, entry.headline);
        if (!verdict) continue;
        if (!verdict.alwaysPublish) {
          const leak = rollPlayerLeak(state, 0.52, rng);
          if (!leak.leaked) continue;
        }
        leakedPlayerArticles.push({
          id: `chr_auto_${nextYear}_${Math.random().toString(36).slice(2, 8)}`,
          year: nextYear,
          editionNumber: Math.max(1, nextYear - 2025),
          section: verdict.section,
          kicker: verdict.kicker,
          headline: entry.headline,
          body: entry.detail,
          isPlayerStory: true,
          isLead: verdict.section === 'milestone' || verdict.section === 'investigation',
        });
      }
      const debtNewArticles = debtCheck.chronicleArticles.filter(
        (a) => !(state.chronicleArticles ?? []).some((old) => old.id === a.id)
      );
      const nextChronicle = [
        ...debtNewArticles,
        ...socialAge.extraChronicleArticles,
        ...sabotageTurn.newArticles,
        ...leakedPlayerArticles,
        ...nextEditionArticles,
        ...(state.chronicleArticles ?? []),
      ].slice(0, 64);
      const sheriffSeizedThisYear = debtCheck.extraLogs.some((l) =>
        l.headline.includes('DEPUTY SHERIFF SEIZURE')
      );
      return {
        chronicleArticles: nextChronicle,
        unreadChronicle:
          (state.unreadChronicle ?? 0) +
          (debtNewArticles.length > 0 ||
          socialAge.extraChronicleArticles.length > 0 ||
          leakedPlayerArticles.length > 0 ||
          sabotageTurn.newArticles.length > 0
            ? 1
            : 0),
        editorBribedYears: Math.max(0, (state.editorBribedYears ?? 0) - 1),
        citizens: socialAge.citizens,
        politicians: socialAge.politicians,
        people: socialAge.people,
        popularityScore: clamp(socialAge.popularityScore + soccerTurn.popularityDelta),
        soccerLeague: sheriffSeizedThisYear ? debtCheck.soccerLeague : soccerTurn.soccerLeague,
        teamSponsorships: soccerTurn.teamSponsorships,
        leagueSponsorship: soccerTurn.leagueSponsorship,
        spokenDialogueHistory: socialAge.spokenDialogueHistory,
        activeAffairs: socialAge.activeAffairs,
        betrayedSpouseGrudges: socialAge.betrayedSpouseGrudges,
        lenderDefaultHistory: debtCheck.lenderDefaultHistory ?? state.lenderDefaultHistory,
        facebookPosts: [
          ...socialAge.extraFacebookPosts,
          ...(state.facebookPosts ?? []),
        ].slice(0, 40),
        phoneCallLog: [
          ...debtCheck.extraCallLogs,
          ...socialAge.extraPhoneCalls,
          ...(state.phoneCallLog ?? []),
        ].slice(0, 50),
        phoneContacts: (state.phoneContacts ?? []).map((c) => {
          const live = socialAge.people.find((p) => p.id === c.id);
          if (!live) return c;
          return {
            ...c,
            relationshipStatus: live.relationshipStatus ?? c.relationshipStatus,
            spouseName: live.spouseName ?? null,
            trust: live.trust,
            affection: live.affection,
            relationshipType: live.relationshipType,
            activeAffair: Boolean(live.activeSecretAffair),
          };
        }),
      };
    })(),
    unreadWhatsApp:
      (state.unreadWhatsApp ?? 0) +
      newRumors.length +
      socialAge.extraRumors.length +
      socialAge.extraPhoneCalls.length,
    mutiCoupShieldYears: nextMutiShield,
    companies: debtCheck.extraLogs.some((l) => l.headline.includes('DEPUTY SHERIFF SEIZURE'))
      ? debtCheck.companies
      : companiesAfterSoccer,
    pendingTenders: debtCheck.pendingTenders,
    activeTenders: empireTurn.activeTenders,
    closedTenderIds: empireTurn.closedTenderIds,
    recentTenderIds: empireTurn.recentTenderIds,
    businessLawsuit: empireTurn.businessLawsuit,
    lastKnownRulingPartyId: empireTurn.lastKnownRulingPartyId,
    annualDuesPaid: partyDues,
    bankBalance: nextBalance,
    bankDebt: nextDebt,
    crimeHeat: clamp(finalHeat + empireTurn.heatDelta),
    yearsAsPresident:
      nextOffice === 6 ? state.yearsAsPresident + 1 : state.yearsAsPresident,
    inPrisonYears: nextPrison,
    actionPoints: state.maxActionPoints,
    personnel: nextPersonnel,
    children: nextChildren,
    stats: finalStats,
    stateMetrics: {
      ...m,
      previousGdp: m.gdp,
      gdp: nextGdp,
      gdpGrowthRate: Number((gdpGrowth * 100).toFixed(1)),
      previousTreasury: m.treasury,
      treasury: nextTreasury,
      previousDebt: m.nationalDebt,
      interestRate: creditInfo.interestRate,
      creditRating: defaultTriggered ? 'Junk' : creditInfo.rating,
      sovereignDefaulted: m.sovereignDefaulted || defaultTriggered,
      previousInflation: m.inflationRate,
      inflationRate: nextInflation,
      previousUnemployment: m.unemploymentRate,
      budgetSubmittedThisYear: false,
      ...syncedSeats,
    },
    rumors: [...socialAge.extraRumors, ...newRumors, ...state.rumors].slice(0, 24),
    logs: [
      ...(() => {
        const netCashFlow = nextBalance - state.bankBalance;
        return [
          makeLog(
            nextAge,
            nextYear,
            'finance',
            grossSalary === 0 &&
              bizProfit === 0 &&
              rentalIncome === 0 &&
              empireTurn.netCashDelta === 0 &&
              workplaceTurn.cashDelta === 0 &&
              basicLivingCharge === 0 &&
              rentCharge === 0 &&
              propertyUpkeep === 0 &&
              debtInterest === 0
              ? `Age ${nextAge} · Unemployed (Family Yard): P0 income, P0 charged`
              : `Age ${nextAge} · Net cash ${netCashFlow >= 0 ? '+' : ''}${formatMoney(
                  netCashFlow
                )}`,
            grossSalary === 0 &&
              bizProfit === 0 &&
              rentalIncome === 0 &&
              empireTurn.netCashDelta === 0 &&
              workplaceTurn.cashDelta === 0 &&
              basicLivingCharge === 0 &&
              rentCharge === 0 &&
              propertyUpkeep === 0 &&
              debtInterest === 0
              ? 'Unemployed (Family Yard): P0 income, P0 charged. Cash reserve P0 — no debt created for existing.'
              : `Salary ${formatMoney(netSalary)}${
                  rentalIncome > 0 ? ` · Rental Income +${formatMoney(rentalIncome)}` : ''
                }${
                  auditedOut
                    ? ' · Business FROZEN (Audit)'
                    : bizProfit !== 0
                    ? ` ${bizProfit >= 0 ? '+' : ''}Business ${formatMoney(bizProfit)}${bizNote}`
                    : ''
                }${
                  basicLivingCharge > 0
                    ? ` · Basic living upkeep: -${formatMoney(basicLivingCharge)}`
                    : ' · Basic living upkeep: P0'
                }${
                  rentCharge > 0 ? ` · Rent: -${formatMoney(rentCharge)}` : ''
                }${
                  propertyUpkeep > 0 ? ` · Home Upkeep: -${formatMoney(propertyUpkeep)}` : ''
                }${
                  rebelTurn.upkeepCost > 0
                    ? ` · Rebel upkeep ${formatMoney(rebelTurn.upkeepCost)}`
                    : ''
                }${
                  childCost + assetUpkeep + securityUpkeep + partyDues > 0
                    ? ` · Assets/Family/Dues -${formatMoney(
                        childCost + assetUpkeep + securityUpkeep + partyDues
                      )}`
                    : ''
                }${
                  debtInterest > 0 ? ` · Loan interest +${formatMoney(debtInterest)}` : ''
                }.${dutyPenaltyNote}${ministerNote}`
          )
        ];
      })(),
      ...extraLogs,
      ...state.logs,
    ].slice(0, 80),
  };
  nextState = syncOfficialResidence(state, nextState);
  const forceTurn = processAnnualForceTurn(nextState, nextAge, nextYear, rng);
  nextState = forceTurn.state;
  if (forceTurn.extraLogs.length > 0) {
    nextState = {
      ...nextState,
      logs: [...forceTurn.extraLogs, ...nextState.logs].slice(0, 80),
    };
  }
  const academyTurn = advanceForceCourseTrainingHalfYear(nextState, rng);
  nextState = academyTurn.state;
  if (soccerTurn.chronicleStory) {
    nextState = publishTitleStoryIfNotable(nextState, soccerTurn.chronicleStory);
  }

  if (state.inPrisonYears === 1 && nextState.inPrisonYears === 0) {
    nextState.logs = [
      makeLog(
        nextAge,
        nextYear,
        'career',
        'Released from prison',
        'Walked out the gates determined to rebuild.'
      ),
      ...nextState.logs,
    ];
  }

  if (assassinationRisk) {
    if (nextStats.approval < 38 || activePlotters.length >= 2) {
      return triggerDeath(
        nextState,
        'Assassinated in an unguarded convoy ambush (Tier 0 Security)',
        rng,
        false
      );
    }
    nextState = {
      ...nextState,
      stats: { ...nextState.stats, approval: clamp(nextState.stats.approval - 8) },
      logs: [
        makeLog(
          nextAge,
          nextYear,
          'crisis',
          'Survived Assassination Attempt Outside Parliament!',
          'Gunmen targeted your unprotected car! Upgrade Personal Security immediately.'
        ),
        ...nextState.logs,
      ],
    };
  }

  if (nextAge >= 74 && rng() < (nextAge - 72) * 0.12) {
    return triggerDeath(nextState, 'Natural causes after a turbulent career', rng);
  }
  if (nextAge >= 92) {
    return triggerDeath(nextState, 'Old age', rng);
  }

  // Sovereign Default crisis check
  if (defaultTriggered) {
    return {
      ...nextState,
      activeModal: { type: 'sovereign_default', interestDue: annualDebtService },
    };
  }

  // Coup Check (< 40% Loyalty OR high coup risk radar while President)
  const coupRisk = computeCoupRiskPct(nextState);
  if (
    nextState.office === 6 &&
    (nextState.stats.loyalty < 40 || (coupRisk >= 68 && rng() < 0.45))
  ) {
    const generalName = pickRandom(GENERAL_NAMES, rng);
    return {
      ...nextState,
      activeModal: { type: 'coup', generalName },
    };
  }

  // Late-night Plot Rumour alert (when coup risk >= 45%)
  if (nextState.office === 6 && coupRisk >= 45 && rng() < 0.45) {
    const chief =
      nextPersonnel.find((p) => p.alive && p.portfolio === 'ArmyChief') ??
      nextPersonnel.find((p) => p.alive && p.isPlotting) ??
      nextPersonnel[3];
    if (chief) {
      return {
        ...nextState,
        activeModal: {
          type: 'plot_rumour',
          plot: {
            plotterId: chief.id,
            plotterName: chief.name,
            roleLabel: PORTFOLIO_LABELS[chief.portfolio],
            warningDetail:
              'Encrypted barracks chatter warns armored officers met off-base at 2:00 AM.',
          },
        },
      };
    }
  }

  // Bitter Rival Motion of No Confidence Check
  const bitterRival = nextPersonnel.find(
    (p) => p.alive && !p.retired && p.bitter && p.popularity >= 60
  );
  if (
    nextState.office === 6 &&
    bitterRival &&
    nextState.stats.approval < 48 &&
    rng() < 0.35
  ) {
    return {
      ...nextState,
      activeModal: {
        type: 'no_confidence',
        motion: {
          target: 'player',
          sponsorName: bitterRival.name,
          rulingDefectors: 8,
          oppositionVotes: nextState.stateMetrics.oppositionSeats,
          totalSeats: TOTAL_PARLIAMENT_SEATS,
          neededVotes: PARLIAMENT_MAJORITY_SEATS,
        },
      },
    };
  }

  // Affair discovery check
  if (nextState.hasAffair && nextState.affairPartner && rng() < 0.42) {
    return {
      ...nextState,
      activeModal: {
        type: 'affair_caught',
        partnerName: nextState.affairPartner,
      },
    };
  }

  // Inherited One-Party Legitimacy Crisis check
  if (nextState.legitimacyCrisisPending) {
    nextState = {
      ...nextState,
      legitimacyCrisisPending: false,
      activeModal: {
        type: 'dilemma',
        dilemma: {
          id: 'party_whip',
          kicker: 'DYNASTY LEGITIMACY CRISIS',
          title: 'Protesters & Generals Challenge Your Inherited Rule',
          description:
            'Crowds chant against hereditary dictatorship while Parliament factions demand concessions.',
          choices: [
            {
              id: 'toe_line',
              label: 'Enforce Curfew & Back Old Guard',
              hint: '+9% Loyalty, -7% Approval',
            },
            {
              id: 'rebel',
              label: 'Promise Economic Reforms',
              hint: '+8% Approval, -12% Loyalty',
            },
          ],
        },
      },
    };
    return nextState;
  }

  // Foreign Backer Exposure Leak Check
  if (
    nextState.foreignExposure >= 35 &&
    nextState.inPrisonYears === 0 &&
    rng() < nextState.foreignExposure / 145
  ) {
    const leak: ForeignLeakState = {
      sourceLabel: 'Encrypted Foreign Wire & Lobbyist Dossier',
      amountExposed: Math.round(nextState.foreignExposure * 2800),
      penaltySummary: 'Branded "Foreign Puppet / Traitor" (-35% Approval, Treason Warrant).',
    };
    return {
      ...nextState,
      activeModal: { type: 'foreign_leak', leak },
    };
  }

  // Ally Loan Personal Escalation (Angry Call -> Threatening SMS -> Court Summons)
  if (nextState.activeModal.type === 'none' && nextState.inPrisonYears === 0) {
    const afterAllyCheck = processAnnualAllyLoans(nextState, nextYear, rng);
    if (afterAllyCheck.activeModal.type !== 'none') {
      return afterAllyCheck;
    }
    nextState = afterAllyCheck;
  }

  // Incumbent Primary Challenge Check (same-party rivals can challenge player's held seat)
  let primaryChallengeTriggered = false;
  if (
    nextState.office >= 1 &&
    nextState.office <= 3 &&
    nextState.playerPartyId !== 'IND' &&
    nextYear < (nextState.nextGeneralElectionYear ?? 2034)
  ) {
    const challengeTick = runAnnualIncumbentPrimaryChallengeTick(nextState, rng);
    nextState = challengeTick.state;
    primaryChallengeTriggered = challengeTick.triggeredAlert;
  }

  // 8-Year National General Election Cycle (61 Elected + 6 Specially Elected = 67 Seats)
  if (nextYear >= (nextState.nextGeneralElectionYear ?? 2034)) {
    const contestedTier = getActiveContestedOffice(nextState);
    if (contestedTier !== null && activePol) {
      const targetOffice = contestedTierToOfficeId(contestedTier);
      const areaThresholds = computePopulationElectionThresholds(nextState, targetOffice);
      const standings = getActiveContestStandings(
        { ...nextState, activeContestedOffice: contestedTier },
        contestedTier
      );
      const rigParams = getRigBallotParameters(nextState, contestedTier);
      return {
        ...nextState,
        activeModal: {
          type: 'general_election_ballot',
          contestedTier,
          areaName: areaThresholds.areaName,
          areaPopulation: areaThresholds.areaPopulation,
          standings,
          ...rigParams,
        },
      };
    }
    const tally = createGeneralElectionTally(nextState, rng, {
      contestedTierOverride: contestedTier,
    });
    if (activePol) {
      return {
        ...nextState,
        activeModal: { type: 'general_election_tally', tally },
      };
    }
    // Citizen mode: resolve general election quietly in national chronicle without interrupting civilian life
    const resolvedElection = finalizeGeneralElectionTally(nextState, tally, rng);
    nextState = {
      ...resolvedElection,
      activeModal: { type: 'none' },
    };
  }

  // Once-per-cycle pop-up reminders for General Election Next Year (1y out) & Primary Election Window (<=4y out)
  if (activePol && nextState.inPrisonYears === 0) {
    const reminded = maybeTriggerElectionCycleReminders(
      nextState,
      primaryChallengeTriggered
    );
    if (reminded !== nextState) {
      return reminded;
    }
  }

  // Debt Prosecution Enforcement Pop-Up (Letter of Demand, Court Summons, or Deputy Sheriff Seizure)
  if (debtCheck.pendingModal && nextState.inPrisonYears === 0) {
    return { ...nextState, activeModal: debtCheck.pendingModal };
  }

  // Extra Alive-World Curveballs (Scandals / Street Protests / Blackmail / By-Election / Court Audit / Ambush Press)
  if (nextState.inPrisonYears === 0 && nextState.activeModal.type === 'none') {
    const twistRoll = rng();
    if (
      (nextState.office === 6 ||
        (nextState.office >= 4 &&
          (nextState.stateMetrics.inflationRate >= 9 ||
            nextState.stateMetrics.rulingApproval < 48))) &&
      twistRoll < 0.12
    ) {
      const crisis = createProtestCrisis(nextState, rng);
      return { ...nextState, activeModal: { type: 'protest_crisis', crisis } };
    }
    if (nextState.office >= 1 && twistRoll >= 0.12 && twistRoll < 0.23) {
      const scandal = maybeCreatePoliticalScandal(nextState, rng);
      if (scandal) {
        return { ...nextState, activeModal: { type: 'political_scandal', scandal } };
      }
    }
    if (nextState.crimeHeat >= 22 && twistRoll >= 0.23 && twistRoll < 0.34) {
      const demand: BlackmailDemand = {
        fixerAlias: 'Anonymous Signal Contact',
        secretSummary:
          'Has audio clips of closed-door campaign cash deals and threatens a 6 PM press release.',
        hushCost: 6500 + nextState.office * 8500,
      };
      return { ...nextState, activeModal: { type: 'blackmail', demand } };
    }
    if (nextState.office >= 2 && twistRoll >= 0.34 && twistRoll < 0.44) {
      const outgoing = pickRandom(nextPersonnel.filter((p) => p.alive), rng);
      const seat = pickRandom(nextState.settlements, rng);
      return {
        ...nextState,
        activeModal: {
          type: 'by_election',
          seatName: seat.name,
          outgoingName: outgoing?.name ?? 'MP Sekou Konate',
          cost: 5000 + nextState.office * 4500,
        },
      };
    }
    if (nextState.office >= 1 && twistRoll >= 0.44 && twistRoll < 0.56) {
      const scenario = pickRandom(PRESS_CONFERENCE_SCENARIOS, rng);
      return {
        ...nextState,
        activeModal: { type: 'press_conference', scenario },
      };
    }
    if (
      nextState.job &&
      nextState.office === 0 &&
      twistRoll >= 0.44 &&
      twistRoll < 0.78
    ) {
      const wpEvent = maybeCreateWorkplaceEvent(nextState, rng);
      if (wpEvent) {
        return { ...nextState, activeModal: { type: 'workplace_event', event: wpEvent } };
      }
    }
    if (twistRoll >= 0.56 && twistRoll < 0.88) {
      const eligibleDilemmas = DILEMMA_POOL.filter(
        (d) => nextState.office >= d.minOffice
      );
      const picked = pickRandom(eligibleDilemmas, rng);
      nextState = {
        ...nextState,
        activeModal: {
          type: 'dilemma',
          dilemma: {
            id: picked.id,
            kicker: picked.kicker,
            title: picked.title,
            description: picked.description,
            choices: picked.choices.map((c) => ({
              id: c.id,
              label: c.label,
              hint: c.hint,
            })),
          },
        },
      };
    }
  }

  let finalizedState = syncOfficialResidence(state, syncPoliticalRolesAndTitles(nextState, rng));
  finalizedState = tickAnnualMilestoneCounters(finalizedState, {
    hadMajorScandal: finalizedState.crimeHeat >= 35 || finalizedState.inPrisonYears > 0,
  });
  finalizedState = evaluateAndUnlockNationalMilestones(finalizedState, rng);
  if (
    finalizedState.activeModal.type === 'none' &&
    finalizedState.inPrisonYears === 0 &&
    finalizedState.bankBalance >= 2000 &&
    rng() < 0.22
  ) {
    const borrowCall = createNpcBorrowRequestCall(finalizedState, rng);
    if (borrowCall) {
      finalizedState = borrowCall;
    }
  }
  return finalizedState;
}

// --- LIVE PRESS CONFERENCE / AMBUSH INTERVIEW (10s TIMER) ---
export function openPressConference(
  state: GameState,
  rng: Rng = Math.random
): GameState {
  if (state.inPrisonYears > 0 || state.pressConferenceUsedThisYear) return state;
  const scenario = pickRandom(PRESS_CONFERENCE_SCENARIOS, rng);
  return {
    ...state,
    pressConferenceUsedThisYear: true,
    activeModal: { type: 'press_conference', scenario },
  };
}

export function resolvePressConference(
  state: GameState,
  scenario: PressConferenceScenario,
  choice: 'smooth' | 'pivot' | 'snap' | 'timeout',
  rng: Rng = Math.random
): GameState {
  if (choice === 'timeout' || choice === 'snap') {
    const isTimeout = choice === 'timeout';
    return {
      ...state,
      activeModal: { type: 'none' },
      stats: {
        ...state.stats,
        approval: clamp(state.stats.approval - (isTimeout ? 10 : 9)),
        integrity: clamp(state.stats.integrity - 4),
      },
      rumors: [
        makeRumor(
          state.year,
          isTimeout
            ? `VIRAL CLIP: ${state.playerName} froze speechless for 10 seconds on live TV! Memes everywhere.`
            : `WATCH: ${state.playerName} snapped at ${scenario.reporterName} on live air—WhatsApp stickers already trending!`,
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
          isTimeout
            ? 'Froze on Live Ambush Interview (10s Timer Expired)'
            : `Snapped at Reporter ${scenario.reporterName} Live on Air`,
          'Turned into a viral meme scandal nationwide (-9% to -10% Approval).'
        ),
        ...state.logs,
      ],
    };
  }

  if (choice === 'smooth') {
    const smartsOk = state.stats.smarts >= 50 || rng() < 0.65;
    const appDelta = smartsOk ? 7 : 3;
    return {
      ...state,
      activeModal: { type: 'none' },
      homeWardTrust: clamp(state.homeWardTrust + 4),
      stats: {
        ...state.stats,
        approval: clamp(state.stats.approval + appDelta),
        integrity: clamp(state.stats.integrity + 3),
        smarts: clamp(state.stats.smarts + 2),
      },
      rumors: [
        makeRumor(
          state.year,
          `${state.playerName} handled ${scenario.outlet}'s ambush question like a pro—even opposition listeners clapped.`,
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
          `Aced Live Press Ambush on ${scenario.outlet}`,
          `Quick, composed answer disarmed the trap (+${appDelta}% Approval, +3% Integrity).`
        ),
        ...state.logs,
      ],
    };
  }

  return {
    ...state,
    activeModal: { type: 'none' },
    stats: {
      ...state.stats,
      approval: clamp(state.stats.approval + 3),
      smarts: clamp(state.stats.smarts + 2),
    },
    logs: [
      makeLog(
        state.age,
        state.year,
        'news',
        `Pivoted past ${scenario.reporterName}'s trap question`,
        'Calmly redirected cameras to ward development priorities (+3% Approval).'
      ),
      ...state.logs,
    ],
  };
}

// --- TERRITORY WARDS INTERACTION (MP / CONSTITUENCY ZOOM VIEW) ---
export function actOnWard(
  state: GameState,
  wardId: string,
  mode: 'rally' | 'bribe_leaders',
  rng: Rng = Math.random
): GameState {
  if (state.inPrisonYears > 0 || state.actionPoints <= 0) return state;
  const target = state.wards.find((w) => w.id === wardId);
  if (!target) return state;

  const cost = mode === 'rally' ? 1400 : 3800;
  if (state.bankBalance < cost) return state;

  const skeptical =
    state.office === 0 && state.influence < 15 && state.deliveriesCompleted === 0;
  const gain = mode === 'rally' ? (skeptical ? 5 : 11) : skeptical ? 9 : 18;
  const needRes = resolveMatchingCitizenNeeds(
    state,
    ['water', 'roads', 'medicine'],
    target.name,
    mode === 'rally' ? 3 : 2,
    rng
  );

  return {
    ...state,
    actionPoints: state.actionPoints - 1,
    bankBalance: state.bankBalance - cost,
    crimeHeat: mode === 'bribe_leaders' ? clamp(state.crimeHeat + 8) : state.crimeHeat,
    homeWardTrust:
      wardId === 'w_home'
        ? clamp(state.homeWardTrust + 7 + needRes.wardTrustDelta)
        : state.homeWardTrust,
    influence: clamp(state.influence + 1 + needRes.influenceDelta),
    following: state.following + (skeptical ? 60 : 180) + needRes.followingDelta,
    citizenNeeds: needRes.citizenNeeds,
    unansweredComplaints: Math.max(
      0,
      state.unansweredComplaints + needRes.unansweredDelta
    ),
    wards: state.wards.map((w) =>
      w.id === wardId
        ? {
            ...w,
            loyaltyPct: clamp(w.loyaltyPct + gain),
            leaderBribed: w.leaderBribed || mode === 'bribe_leaders',
            mood:
              w.loyaltyPct + gain >= 60
                ? 'Firmly loyal to your ticket'
                : 'Warming up to your message',
          }
        : w
    ),
    stats: {
      ...state.stats,
      approval: clamp(state.stats.approval + needRes.approvalDelta),
      integrity: clamp(
        state.stats.integrity +
          (mode === 'bribe_leaders' ? -4 : 0) +
          needRes.integrityDelta
      ),
    },
    rumors: [
      ...(needRes.rumor ? [needRes.rumor] : []),
      makeRumor(
        state.year,
        mode === 'rally'
          ? `${target.name} packed out for ${state.playerName}'s street rally!`
          : `Word is ${target.name} ward elders got "fuel allowances" after meeting ${state.playerName}.`,
        mode === 'rally' ? 'positive' : 'snark',
        rng
      ),
      ...state.rumors,
    ].slice(0, 24),
    logs: [
      ...(needRes.log ? [needRes.log] : []),
      makeLog(
        state.age,
        state.year,
        mode === 'rally' ? 'career' : 'scandal',
        mode === 'rally'
          ? `Rallied ${target.name} (+${gain}% Ward Support)`
          : `Paid ${target.name} Ward Brokers (+${gain}% Ward Support)`,
        `Spent ${formatMoney(cost)} flipping local ground sentiment.`
      ),
      ...state.logs,
    ],
  };
}

// --- AUTONOMOUS NPC COUNTER-PLAY: BUY INTEL & BRIBE TO DEFECT ---
export function buyNpcIntel(
  state: GameState,
  npcId: string,
  rng: Rng = Math.random
): GameState {
  if (state.inPrisonYears > 0 || state.actionPoints <= 0) return state;
  const cost = 2500;
  if (state.bankBalance < cost) return state;
  const target = state.personnel.find((p) => p.id === npcId && p.alive);
  if (!target) return state;

  const plotters = state.personnel.filter(
    (p) => p.alive && !p.retired && p.isPlotting
  );
  const revealedPlotter = plotters.length > 0 ? pickRandom(plotters, rng) : null;

  return {
    ...state,
    actionPoints: state.actionPoints - 1,
    bankBalance: state.bankBalance - cost,
    personnel: state.personnel.map((p) =>
      p.id === npcId || (revealedPlotter && p.id === revealedPlotter.id)
        ? { ...p, intelBought: true, plotDiscovered: true }
        : p
    ),
    logs: [
      makeLog(
        state.age,
        state.year,
        revealedPlotter ? 'crisis' : 'news',
        `Bought Confidential Intel from ${target.name}`,
        revealedPlotter
          ? `Extracted leaked whip sheet: ${revealedPlotter.name} (${revealedPlotter.ideology}) IS actively plotting against leadership!`
          : `Confirmed Parliament whip count (${state.stateMetrics.rulingSeats} Ruling / ${state.stateMetrics.oppositionSeats} Opp) & cleared rumors.`
      ),
      ...state.logs,
    ],
  };
}

export function bribeNpcToDefect(
  state: GameState,
  npcId: string,
  rng: Rng = Math.random
): GameState {
  if (state.inPrisonYears > 0 || state.actionPoints <= 0) return state;
  const target = state.personnel.find(
    (p) => p.id === npcId && p.alive && !p.retired && p.partyId !== state.playerPartyId
  );
  if (!target) return state;
  const cost = 18000;
  if (state.bankBalance < cost) return state;

  const isRulingTarget = target.partyId === state.stateMetrics.rulingPartyId;
  const infBonus = state.influence >= 55 ? (state.influence - 50) * 0.45 : -18;
  const rawOdds =
    (isRulingTarget ? 18 : 28) +
    infBonus +
    (100 - target.integrity) * 0.25 +
    (target.loyalty < 45 || target.bitter ? 16 : -6) +
    (state.isPartyLeader ? 10 : 0);
  const successOdds = clamp(
    isRulingTarget && state.influence < 55 && target.loyalty >= 45
      ? Math.min(rawOdds, 18)
      : rawOdds,
    8,
    isRulingTarget ? 66 : 78
  );
  const succeeded = rng() * 100 <= successOdds;

  if (!succeeded) {
    return {
      ...state,
      actionPoints: state.actionPoints - 1,
      bankBalance: state.bankBalance - cost,
      crimeHeat: clamp(state.crimeHeat + 10),
      logs: [
        makeLog(
          state.age,
          state.year,
          'scandal',
          `${target.name} rejected your defection bribe!`,
          isRulingTarget && state.influence < 55
            ? 'Ruling MPs resist poaching without 55+ Influence (+10 Crime Heat).'
            : 'They leaked the approach to party whips (+10 Crime Heat).'
        ),
        ...state.logs,
      ],
    };
  }

  const seatsCopy = { ...state.stateMetrics.partySeats };
  const shift = Math.min(1, Math.max(0, seatsCopy[target.partyId] - 1));
  seatsCopy[target.partyId] = Math.max(1, seatsCopy[target.partyId] - shift);
  seatsCopy[state.playerPartyId] = (seatsCopy[state.playerPartyId] ?? 0) + shift;
  const seatSummary = syncSeatTotals(seatsCopy, state.stateMetrics.rulingPartyId);

  const defectedState: GameState = {
    ...state,
    actionPoints: state.actionPoints - 1,
    bankBalance: state.bankBalance - cost,
    crimeHeat: clamp(state.crimeHeat + 12),
    personnel: state.personnel.map((p) =>
      p.id === npcId
        ? {
            ...p,
            faction: state.route,
            partyId: state.playerPartyId,
            loyalty: clamp(68),
            isFriend: true,
            bitter: false,
            isPlotting: false,
            mood: 'Loyal',
            thought: `Crossed the floor into ${getPartyShort(state.playerPartyId, state.customParty)}.`,
          }
        : p
    ),
    stateMetrics: {
      ...state.stateMetrics,
      ...seatSummary,
    },
    rumors: [
      makeRumor(
        state.year,
        `FLOOR CROSSING SHOCK: ${target.name} just defected to ${state.playerName}'s side!`,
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
        `Poached ${target.name} to cross the floor!`,
        `Paid ${formatMoney(cost)} inducement. Shifted 1 parliamentary seat to your bench.`
      ),
      ...state.logs,
    ],
  };
  return syncOfficialResidence(state, syncPoliticalRolesAndTitles(defectedState, rng));
}

// --- SECURITY APPARATUS & PERSONAL SECURITY ---
export function computeCoupRiskPct(state: GameState): number {
  const armyChief = state.personnel.find(
    (p) => p.alive && !p.retired && p.portfolio === 'ArmyChief'
  );
  const policeChief = state.personnel.find(
    (p) => p.alive && !p.retired && p.portfolio === 'PoliceChief'
  );
  let risk = 18;
  risk += Math.max(0, 62 - state.stats.loyalty) * 0.95;
  if (armyChief) {
    risk += Math.max(0, 65 - armyChief.loyalty) * 0.55;
    if (armyChief.ideology === 'Hardliner' && armyChief.loyalty < 55) risk += 14;
  }
  if (policeChief && policeChief.loyalty < 45) risk += 8;
  if (state.stateMetrics.armyPayTier === 'low') risk += 16;
  if (state.stateMetrics.militaryStrength > 82 && state.stats.loyalty < 55) risk += 12;
  if (state.stateMetrics.sovereignDefaulted) risk += 20;
  if (state.militaryEscortActive) risk -= 12;
  if ((state.mutiCoupShieldYears ?? 0) > 0) risk -= 18;
  return clamp(risk, 4, 96);
}

export function upgradePersonalSecurity(
  state: GameState,
  tier: SecurityTier
): GameState {
  if (state.inPrisonYears > 0 || state.personalSecurityTier >= tier) return state;
  const gate = canUpgradeHomeSecurityNow(state);
  if (!gate.allowed) {
    return {
      ...state,
      housingNotice: gate.lockedReason ?? 'Personal Home Security is locked.',
      logs: [
        makeLog(
          state.age,
          state.year,
          'career',
          'Home Security Upgrade Locked',
          gate.lockedReason ?? 'Rent or buy a home to unlock Personal Home Security.'
        ),
        ...state.logs,
      ].slice(0, 80),
    };
  }
  const spec = SECURITY_TIER_SPECS[tier];
  if (state.bankBalance < spec.setupCost) return state;

  return {
    ...state,
    bankBalance: state.bankBalance - spec.setupCost,
    personalSecurityTier: tier,
    logs: [
      makeLog(
        state.age,
        state.year,
        'career',
        `Upgraded Personal Security: ${spec.name}`,
        `Paid ${formatMoney(spec.setupCost)} setup (${formatMoney(spec.upkeep)}/yr). Protection now ${spec.protectionPct}%.`
      ),
      ...state.logs,
    ],
  };
}

export function toggleStateGuardBeefUp(state: GameState): GameState {
  if (state.office < 4 || state.stateGuardBeefedUp || state.actionPoints <= 0) {
    return state;
  }
  if (state.stateMetrics.treasury < 25) return state;
  return {
    ...state,
    actionPoints: state.actionPoints - 1,
    stateGuardBeefedUp: true,
    stateMetrics: {
      ...state.stateMetrics,
      treasury: state.stateMetrics.treasury - 25,
    },
    stats: { ...state.stats, loyalty: clamp(state.stats.loyalty + 6) },
    logs: [
      makeLog(
        state.age,
        state.year,
        'career',
        'Expanded Elite State Security Detail',
        'Added counter-wiretap sweeps and decoy motorcade units ($25M Treasury).'
      ),
      ...state.logs,
    ],
  };
}

export function manageSecurityApparatus(
  state: GameState,
  action:
    | 'expand_army_gear'
    | 'army_pay_raise'
    | 'army_pay_cut'
    | 'modernize_barracks'
    | 'expand_police_units'
    | 'police_pay_raise'
    | 'police_pay_cut'
): GameState {
  if (state.office < 6 || state.actionPoints <= 0) return state;
  const m = state.stateMetrics;

  if (action === 'expand_army_gear' && m.treasury >= 180) {
    return {
      ...state,
      actionPoints: state.actionPoints - 1,
      stateMetrics: {
        ...m,
        treasury: m.treasury - 180,
        militaryStrength: clamp(m.militaryStrength + 10),
      },
      stats: { ...state.stats, loyalty: clamp(state.stats.loyalty + 4) },
      logs: [
        makeLog(
          state.age,
          state.year,
          'career',
          'Procured Armored Vehicles & Army Hardware (-$180M)',
          'Military Strength +10%. Watch commander loyalty so generals stay subordinate.'
        ),
        ...state.logs,
      ],
    };
  }
  if (action === 'modernize_barracks' && m.treasury >= 140) {
    return {
      ...state,
      actionPoints: state.actionPoints - 1,
      stateMetrics: {
        ...m,
        treasury: m.treasury - 140,
        militaryStrength: clamp(m.militaryStrength + 5),
      },
      stats: { ...state.stats, loyalty: clamp(state.stats.loyalty + 10) },
      logs: [
        makeLog(
          state.age,
          state.year,
          'career',
          'Modernized Military Barracks & Clinics (-$140M)',
          'Enlisted morale surged (+10% Guard Loyalty).'
        ),
        ...state.logs,
      ],
    };
  }
  if (action === 'army_pay_raise') {
    return {
      ...state,
      actionPoints: state.actionPoints - 1,
      stateMetrics: { ...m, armyPayTier: 'high' },
      stats: { ...state.stats, loyalty: clamp(state.stats.loyalty + 8) },
      logs: [
        makeLog(
          state.age,
          state.year,
          'career',
          'Raised Military Officer & Troop Salaries',
          'Annual defense payroll increased (+8% Guard Loyalty).'
        ),
        ...state.logs,
      ],
    };
  }
  if (action === 'army_pay_cut') {
    return {
      ...state,
      actionPoints: state.actionPoints - 1,
      stateMetrics: { ...m, armyPayTier: 'low' },
      stats: { ...state.stats, loyalty: clamp(state.stats.loyalty - 10) },
      logs: [
        makeLog(
          state.age,
          state.year,
          'crisis',
          'Cut Military Allowances to Save Treasury',
          'Barracks anger rose sharply (-10% Guard Loyalty; Mutiny/Coup risk!).'
        ),
        ...state.logs,
      ],
    };
  }
  if (action === 'expand_police_units' && m.treasury >= 150) {
    return {
      ...state,
      actionPoints: state.actionPoints - 1,
      stateMetrics: {
        ...m,
        treasury: m.treasury - 150,
        policeStrength: clamp(m.policeStrength + 11),
      },
      logs: [
        makeLog(
          state.age,
          state.year,
          'career',
          'Expanded National Police Patrol Units (-$150M)',
          'Police Strength +11% across towns.'
        ),
        ...state.logs,
      ],
    };
  }
  if (action === 'police_pay_raise') {
    return {
      ...state,
      actionPoints: state.actionPoints - 1,
      stateMetrics: { ...m, policePayTier: 'high' },
      stats: { ...state.stats, loyalty: clamp(state.stats.loyalty + 4) },
      logs: [
        makeLog(
          state.age,
          state.year,
          'career',
          'Increased National Police Stipends',
          'Boosted officer morale and crime response.'
        ),
        ...state.logs,
      ],
    };
  }
  if (action === 'police_pay_cut') {
    return {
      ...state,
      actionPoints: state.actionPoints - 1,
      stateMetrics: { ...m, policePayTier: 'low' },
      logs: [
        makeLog(
          state.age,
          state.year,
          'news',
          'Froze Police Overtime Budgets',
          'Saved $20M/yr Treasury, though urban policing weakened.'
        ),
        ...state.logs,
      ],
    };
  }
  return state;
}

export function resolvePlotRumour(
  state: GameState,
  plotterId: string,
  choice: 'shuffle' | 'bribe_units' | 'deploy_loyalists' | 'flee'
): GameState {
  if (choice === 'flee') {
    const kept = Math.round(state.bankBalance * 0.72);
    return syncOfficialResidence(state, {
      ...state,
      office: 0,
      isPartyLeader: false,
      bankBalance: kept,
      activeModal: { type: 'none' },
      logs: [
        makeLog(
          state.age,
          state.year,
          'crisis',
          'Evacuated Capital Ahead of Rumoured Plot',
          `Escaped safely with ${formatMoney(kept)} before tanks rolled.`
        ),
        ...state.logs,
      ],
    });
  }
  if (choice === 'bribe_units' && state.bankBalance >= 45000) {
    return {
      ...state,
      bankBalance: state.bankBalance - 45000,
      activeModal: { type: 'none' },
      stats: {
        ...state.stats,
        loyalty: clamp(state.stats.loyalty + 16),
        integrity: clamp(state.stats.integrity - 6),
      },
      logs: [
        makeLog(
          state.age,
          state.year,
          'crisis',
          'Bribed Brigade Commanders to Abort Plot (-$45,000)',
          'Paid garrison bonuses overnight (+16% Guard Loyalty).'
        ),
        ...state.logs,
      ],
    };
  }
  if (choice === 'deploy_loyalists') {
    return {
      ...state,
      militaryEscortActive: true,
      activeModal: { type: 'none' },
      stats: { ...state.stats, loyalty: clamp(state.stats.loyalty + 10) },
      logs: [
        makeLog(
          state.age,
          state.year,
          'victory',
          'Deployed Loyalist Guards Around Palace',
          'Preemptive perimeter deployment deterred mutineers (+10% Loyalty).'
        ),
        ...state.logs,
      ],
    };
  }
  // Preemptive shuffle
  return {
    ...state,
    activeModal: { type: 'none' },
    personnel: state.personnel.map((p) =>
      p.id === plotterId
        ? { ...p, portfolio: 'None', isPlotting: false, bitter: true, loyalty: 25, mood: 'Bitter' }
        : p
    ),
    stats: { ...state.stats, loyalty: clamp(state.stats.loyalty + 8) },
    logs: [
      makeLog(
        state.age,
        state.year,
        'career',
        'Preemptively Shuffled Suspected Commanders',
        'Stripped suspect general of command before plot could mobilize.'
      ),
      ...state.logs,
    ],
  };
}

// --- OPPOSITION REPRESSION & ELECTION RIGGING COUNTER-PLAY ---
export function resolveOppositionArrest(
  state: GameState,
  choice: 'bail' | 'court' | 'observers' | 'martyr',
  rng: Rng = Math.random
): GameState {
  if (state.activeModal.type !== 'opposition_arrest') return state;
  const { bailCost, detaineeName } = state.activeModal.arrest;

  if (choice === 'bail' && state.bankBalance >= bailCost) {
    return {
      ...state,
      bankBalance: state.bankBalance - bailCost,
      activeModal: { type: 'none' },
      stats: { ...state.stats, approval: clamp(state.stats.approval + 4) },
      logs: [
        makeLog(
          state.age,
          state.year,
          'news',
          `Posted ${formatMoney(bailCost)} Bail After Arbitrary Detention`,
          'Walked out of magistrate court to cheering supporters (+4% Approval).'
        ),
        ...state.logs,
      ],
    };
  }
  if (choice === 'court') {
    const won = state.stats.smarts + rng() * 35 >= 68;
    return {
      ...state,
      inPrisonYears: won ? 0 : 1,
      activeModal: { type: 'none' },
      stats: {
        ...state.stats,
        approval: clamp(state.stats.approval + (won ? 10 : 6)),
        integrity: clamp(state.stats.integrity + 6),
      },
      logs: [
        makeLog(
          state.age,
          state.year,
          won ? 'victory' : 'scandal',
          won
            ? 'High Court Threw Out Trumped-Up Regime Charges!'
            : `Magistrate Denied Bail for ${detaineeName} (1 yr detention)`,
          won
            ? 'Judge slammed police harassment (+10% Approval).'
            : 'Public outrage grew over political detention (+6% Approval).'
        ),
        ...state.logs,
      ],
    };
  }
  if (choice === 'observers') {
    return {
      ...state,
      activeModal: { type: 'none' },
      stateMetrics: {
        ...state.stateMetrics,
        oppositionTrust: clamp(state.stateMetrics.oppositionTrust + 10),
        rulingApproval: clamp(state.stateMetrics.rulingApproval - 6),
      },
      stats: { ...state.stats, approval: clamp(state.stats.approval + 9) },
      logs: [
        makeLog(
          state.age,
          state.year,
          'victory',
          'International Observers Pressured Police to Drop Charges',
          'Foreign embassies condemned crackdown (+9% Approval).'
        ),
        ...state.logs,
      ],
    };
  }
  // Martyr
  return {
    ...state,
    inPrisonYears: 1,
    activeModal: { type: 'none' },
    stats: {
      ...state.stats,
      approval: clamp(state.stats.approval + 17),
      integrity: clamp(state.stats.integrity + 10),
    },
    logs: [
      makeLog(
        state.age,
        state.year,
        'victory',
        'Refused Bail & Became Folk Martyr in Detention',
        '1 yr in cell turned your name into a national freedom anthem (+17% Approval!).'
      ),
      ...state.logs,
    ],
  };
}

export function resolveElectionRiggingChallenge(
  state: GameState,
  challenge: ElectionRiggingChallenge,
  choice: 'observers' | 'leak_tallies' | 'high_court' | 'mass_protests',
  rng: Rng = Math.random
): GameState {
  if (challenge.preview.targetOffice > 3) {
    return {
      ...state,
      activeModal: { type: 'none' },
      logs: [
        makeLog(
          state.age,
          state.year,
          'career',
          'Blocked: Direct Ballot Restricted to VDC, Councillor & MP',
          'Cabinet Minister, Vice President / Leader of the Opposition, and President cannot be won via standalone popular vote.'
        ),
        ...state.logs,
      ],
    };
  }
  const winChance =
    choice === 'leak_tallies'
      ? 64 + (state.stats.smarts - 50) * 0.4
      : choice === 'observers'
      ? 62
      : choice === 'high_court'
      ? 55 + (state.stats.integrity - 50) * 0.4
      : 58 + (state.stats.approval - 50) * 0.5;
  const overturned = rng() * 100 <= winChance;
  const targetTitle = getOfficeTitle(challenge.preview.targetOffice, state.route);

  if (!overturned) {
    return {
      ...state,
      activeModal: { type: 'none' },
      stats: {
        ...state.stats,
        approval: clamp(state.stats.approval + 6),
        loyalty: clamp(state.stats.loyalty + 4),
      },
      logs: [
        makeLog(
          state.age,
          state.year,
          'crisis',
          `Ruling Machine Stole ${targetTitle} Race Despite Challenge`,
          `${challenge.riggedMethod} stood—though voters backed your stand (+6% Approval).`
        ),
        ...state.logs,
      ],
    };
  }

  const newHighest = Math.max(
    state.highestOffice,
    challenge.preview.targetOffice
  ) as OfficeId;
  const assignedMinistry: MinistryId | null = state.ministry;

  const next: GameState = {
    ...state,
    office: challenge.preview.targetOffice,
    highestOffice: newHighest,
    yearsInCurrentOffice: 0,
    dutiesDoneThisYear: [],
    ministry: assignedMinistry,
    ministryWorkDoneThisYear: false,
    influence: clamp(state.influence + 6),
    following: state.following + 2500,
    rivals: syncRivalsForTier(
      state.rivals,
      state.playerPartyId,
      challenge.preview.targetOffice,
      rng,
      {
        homeWard: state.homeWard,
        homeVillage: state.homeVillage,
        ministry: assignedMinistry,
        playerPartyRole: state.playerPartyRole,
      }
    ),
    activeModal: { type: 'none' },
    stats: {
      ...state.stats,
      approval: clamp(state.stats.approval + 10),
      integrity: clamp(state.stats.integrity + 6),
    },
    rumors: [
      makeRumor(
        state.year,
        `HISTORIC RECOUNT: ${choice.replace('_', ' ')} exposed rigged ballots—${state.playerName} wins ${targetTitle}!`,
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
        `Defeated Ballot Rigging & Won ${targetTitle}!`,
        `Used ${choice.replace('_', ' ')} to protect verified polling station tallies.`
      ),
      ...state.logs,
    ],
  };

  return syncOfficialResidence(state, syncPoliticalRolesAndTitles(next, rng));
}

// --- EXTRA ALIVE-WORLD CURVEBALL RESOLVERS ---
export function resolveBlackmail(
  state: GameState,
  demand: BlackmailDemand,
  choice: 'pay' | 'refuse'
): GameState {
  if (choice === 'pay' && state.bankBalance >= demand.hushCost) {
    return {
      ...state,
      bankBalance: state.bankBalance - demand.hushCost,
      activeModal: { type: 'none' },
      stats: { ...state.stats, integrity: clamp(state.stats.integrity - 6) },
      logs: [
        makeLog(
          state.age,
          state.year,
          'scandal',
          `Paid ${formatMoney(demand.hushCost)} to Bury Blackmail Tape`,
          'Anonymous fixer wiped the leaked audio before 6 PM news.'
        ),
        ...state.logs,
      ],
    };
  }
  return {
    ...state,
    activeModal: { type: 'none' },
    crimeHeat: clamp(state.crimeHeat + 10),
    stats: {
      ...state.stats,
      approval: clamp(state.stats.approval - 9),
      integrity: clamp(state.stats.integrity + 3),
    },
    logs: [
      makeLog(
        state.age,
        state.year,
        'scandal',
        'Refused Blackmailers—Audio Tape Leaked Online',
        'Tough week in the headlines (-9% Approval, +10 Crime Heat), but refused extortion.'
      ),
      ...state.logs,
    ],
  };
}

export function resolveByElection(
  state: GameState,
  seatName: string,
  outgoingName: string,
  cost: number,
  choice: 'contest' | 'skip',
  rng: Rng = Math.random
): GameState {
  if (choice === 'skip' || state.bankBalance < cost) {
    return {
      ...state,
      activeModal: { type: 'none' },
      logs: [
        makeLog(
          state.age,
          state.year,
          'news',
          `Sat Out Mid-Term By-Election in ${seatName}`,
          `Seat vacated by ${outgoingName} went uncontested by your camp.`
        ),
        ...state.logs,
      ],
    };
  }
  const won = state.stats.approval + state.stats.smarts * 0.3 + rng() * 35 >= 70;
  const seatShift = won ? (state.route === 'ruling' ? 1 : -1) : 0;
  const seatsCopy = { ...state.stateMetrics.partySeats };
  if (seatShift !== 0) {
    const rulingPid = state.stateMetrics.rulingPartyId;
    const oppPid = state.playerPartyId !== rulingPid && state.playerPartyId !== 'IND' ? state.playerPartyId : 'BNF';
    seatsCopy[rulingPid] = clamp(seatsCopy[rulingPid] + seatShift, 10, 56);
    seatsCopy[oppPid] = clamp(seatsCopy[oppPid] - seatShift, 2, 48);
  }
  const syncedByElec = syncSeatTotals(seatsCopy, state.stateMetrics.rulingPartyId);
  const byElecState: GameState = {
    ...state,
    bankBalance: state.bankBalance - cost,
    activeModal: { type: 'none' },
    stateMetrics: {
      ...state.stateMetrics,
      ...syncedByElec,
    },
    stats: { ...state.stats, approval: clamp(state.stats.approval + (won ? 4 : -2)) },
    logs: [
      makeLog(
        state.age,
        state.year,
        won ? 'victory' : 'news',
        won
          ? `Won Urgent ${seatName} By-Election!`
          : `Lost Tight ${seatName} By-Election`,
        won
          ? `Flipped 1 seat in Parliament (${formatMoney(cost)} spent).`
          : `Rival machine held ${outgoingName}'s old seat.`
      ),
      ...state.logs,
    ],
  };
  return syncOfficialResidence(state, syncPoliticalRolesAndTitles(byElecState, rng));
}

// --- NATIONAL ECONOMY, REVENUE & DEBT MANAGEMENT ---
export function performEconomyAction(
  state: GameState,
  action:
    | 'econ_infra'
    | 'econ_resource_fair'
    | 'econ_resource_kickback'
    | 'econ_crackdown_evasion'
    | 'econ_privatize'
    | 'econ_nationalize'
    | 'econ_trade_deal'
    | 'econ_imf_loan'
    | 'econ_print_money',
  rng: Rng = Math.random
): GameState {
  if (state.office < 4 || state.inPrisonYears > 0 || state.actionPoints <= 0) {
    return state;
  }
  const m = state.stateMetrics;
  const finMin = state.personnel.find(
    (p) => p.alive && !p.retired && p.portfolio === 'Finance'
  );
  const minEff = finMin ? 0.85 + (finMin.competence / 100) * 0.3 : 1;
  const minSkim = finMin && finMin.integrity < 45 ? 0.14 : 0;

  if (action === 'econ_infra' && m.treasury >= 260) {
    const withInfra: GameState = {
      ...state,
      actionPoints: state.actionPoints - 1,
      homeWardTrust: clamp(state.homeWardTrust + 6),
      stateMetrics: {
        ...m,
        treasury: m.treasury - 260,
        gdp: Number((m.gdp * (1 + 0.045 * minEff)).toFixed(1)),
        gdpGrowthRate: Number((m.gdpGrowthRate + 1.8).toFixed(1)),
        unemploymentRate: Math.max(4, Number((m.unemploymentRate - 1.4).toFixed(1))),
      },
      stats: { ...state.stats, approval: clamp(state.stats.approval + 6) },
      logs: [
        makeLog(
          state.age,
          state.year,
          'career',
          'Funded National Roads & Rail Corridor (-$260M)',
          'Boosted long-term GDP, trade logistics, and ward Approval (+6%).'
        ),
        ...state.logs,
      ],
    };
    return evaluateAndUnlockNationalMilestones(noteInfraProjectCompleted(withInfra, 1), rng);
  }

  if (action === 'econ_resource_fair' && m.treasury >= 180) {
    const rev = Math.round(440 * minEff * (1 - minSkim));
    return {
      ...state,
      actionPoints: state.actionPoints - 1,
      stateMetrics: {
        ...m,
        treasury: m.treasury - 180 + rev,
        gdp: Number((m.gdp * 1.035).toFixed(1)),
      },
      stats: {
        ...state.stats,
        integrity: clamp(state.stats.integrity + 4),
        approval: clamp(state.stats.approval + 3),
      },
      logs: [
        makeLog(
          state.age,
          state.year,
          'victory',
          `Signed Fair Energy & Mining Royalty Deal (+$${rev}M Gross)`,
          minSkim > 0
            ? 'Transparent deal boosted Treasury—though corrupt Finance Minister skimmed a slice.'
            : 'Secured clean royalties for the National Treasury (+4% Integrity).'
        ),
        ...state.logs,
      ],
    };
  }

  if (action === 'econ_resource_kickback' && m.treasury >= 120) {
    const personalCut = 95000 + state.office * 35000;
    return {
      ...state,
      actionPoints: state.actionPoints - 1,
      bankBalance: state.bankBalance + personalCut,
      crimeHeat: clamp(state.crimeHeat + 18),
      sealedIndictments: state.sealedIndictments + 1,
      stateMetrics: {
        ...m,
        treasury: m.treasury - 120 + 190,
        gdp: Number((m.gdp * 1.02).toFixed(1)),
      },
      stats: { ...state.stats, integrity: clamp(state.stats.integrity - 14) },
      logs: [
        makeLog(
          state.age,
          state.year,
          'scandal',
          `Signed Secret Resource Concession (+${formatMoney(personalCut)} Cut)`,
          'Lowball royalties cost the Treasury billions while padding your account (+1 Indictment).'
        ),
        ...state.logs,
      ],
    };
  }

  if (action === 'econ_crackdown_evasion') {
    const recovered = Math.round(280 * minEff);
    const updatedRoster = state.personnel.map((p) =>
      p.alive && p.integrity < 45
        ? { ...p, loyalty: clamp(p.loyalty - 12), bitter: p.loyalty < 50 }
        : p
    );
    const credit = computeCreditRating(
      (m.nationalDebt / (m.gdp * 1000)) * 100,
      m.inflationRate,
      m.sovereignDefaulted
    );
    return {
      ...state,
      actionPoints: state.actionPoints - 1,
      personnel: updatedRoster,
      stateMetrics: {
        ...m,
        treasury: m.treasury + recovered,
        creditRating: credit.rating,
        partyUnity: clamp(m.partyUnity - 6),
      },
      stats: {
        ...state.stats,
        integrity: clamp(state.stats.integrity + 10),
        approval: clamp(state.stats.approval + 5),
      },
      logs: [
        makeLog(
          state.age,
          state.year,
          'victory',
          `Tax Evasion & Anti-Graft Crackdown (+$${recovered}M Treasury)`,
          'Recovered offshore taxes (+10% Integrity). Corrupt tycoons and ministers are furious.'
        ),
        ...state.logs,
      ],
    };
  }

  if (action === 'econ_privatize') {
    return {
      ...state,
      actionPoints: state.actionPoints - 1,
      stateMetrics: {
        ...m,
        stateEnterprises: 'privatized',
        treasury: m.treasury + 520,
        unemploymentRate: Number((m.unemploymentRate + 1.2).toFixed(1)),
      },
      stats: { ...state.stats, approval: clamp(state.stats.approval - 4) },
      logs: [
        makeLog(
          state.age,
          state.year,
          'finance',
          'Privatized State Utilities (+$520M Windfall)',
          'Instant Treasury cash and private efficiency, though layoffs trimmed Approval -4%.'
        ),
        ...state.logs,
      ],
    };
  }

  if (action === 'econ_nationalize' && m.treasury >= 240) {
    return {
      ...state,
      actionPoints: state.actionPoints - 1,
      stateMetrics: {
        ...m,
        stateEnterprises: 'state_owned',
        treasury: m.treasury - 240,
        unemploymentRate: Math.max(4, Number((m.unemploymentRate - 1.1).toFixed(1))),
      },
      stats: { ...state.stats, approval: clamp(state.stats.approval + 4) },
      logs: [
        makeLog(
          state.age,
          state.year,
          'career',
          'Nationalized Strategic State Enterprises (-$240M)',
          'Steady annual state revenue unlocked (+4% Approval). Appoint high-competence managers!'
        ),
        ...state.logs,
      ],
    };
  }

  if (action === 'econ_trade_deal') {
    const grant = Math.round(180 + rng() * 120);
    return {
      ...state,
      actionPoints: state.actionPoints - 1,
      stateMetrics: {
        ...m,
        treasury: m.treasury + grant,
        gdp: Number((m.gdp * 1.03).toFixed(1)),
        sanctionsActive: false,
      },
      stats: { ...state.stats, smarts: clamp(state.stats.smarts + 2) },
      logs: [
        makeLog(
          state.age,
          state.year,
          'victory',
          `Negotiated Regional Trade & Export Pact (+$${grant}M)`,
          'Boosted export corridors and GDP +3.0%.'
        ),
        ...state.logs,
      ],
    };
  }

  if (action === 'econ_imf_loan') {
    return proposeParliamentaryBill(state, 'imf_austerity_bill');
  }

  if (action === 'econ_print_money') {
    return {
      ...state,
      actionPoints: state.actionPoints - 1,
      stateMetrics: {
        ...m,
        treasury: m.treasury + 600,
        inflationRate: Number(Math.min(45, m.inflationRate + 9.5).toFixed(1)),
        creditRating: 'B',
        interestRate: 11.4,
      },
      stats: { ...state.stats, approval: clamp(state.stats.approval - 14) },
      rumors: [
        makeRumor(
          state.year,
          'Banknotes losing value every hour—shops demanding foreign currency after Central Bank printed money!',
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
          'Printed Emergency Currency (+$600M Cash · Inflation Spiked +9.5%)',
          'Covered urgent state bills, but grocery prices soared (-14% Approval)!'
        ),
        ...state.logs,
      ],
    };
  }

  return state;
}

export function proposeTaxChange(
  state: GameState,
  taxRate: TaxRateTier
): GameState {
  if (state.office < 4 || state.stateMetrics.taxRate === taxRate) return state;
  if (taxRate === 'high') {
    return proposeParliamentaryBill(state, 'tax_hike_bill');
  }
  if (taxRate === 'low') {
    return {
      ...state,
      stateMetrics: {
        ...state.stateMetrics,
        taxRate: 'low',
        gdp: Number((state.stateMetrics.gdp * 1.02).toFixed(1)),
      },
      stats: { ...state.stats, approval: clamp(state.stats.approval + 4) },
      logs: [
        makeLog(
          state.age,
          state.year,
          'career',
          'Lowered National Tax Rates (LOW)',
          'Businesses cheered and GDP grew +2%, though annual Treasury intake slowed.'
        ),
        ...state.logs,
      ],
    };
  }
  return {
    ...state,
    stateMetrics: { ...state.stateMetrics, taxRate: 'balanced' },
    logs: [
      makeLog(
        state.age,
        state.year,
        'career',
        'Restored Balanced National Tax Rates',
        'Stabilized Treasury collection without squeezing families.'
      ),
      ...state.logs,
    ],
  };
}

export function payOffNationalDebt(
  state: GameState,
  amountMillions: number
): GameState {
  if (state.office < 4 || state.inPrisonYears > 0) return state;
  const pay = Math.min(
    Math.max(0, Math.round(amountMillions)),
    state.stateMetrics.treasury,
    state.stateMetrics.nationalDebt
  );
  if (pay <= 0) return state;

  const nextDebt = state.stateMetrics.nationalDebt - pay;
  const debtRatioPct = (nextDebt / (state.stateMetrics.gdp * 1000)) * 100;
  const credit = computeCreditRating(
    debtRatioPct,
    state.stateMetrics.inflationRate,
    false
  );

  const paid: GameState = {
    ...state,
    stateMetrics: {
      ...state.stateMetrics,
      treasury: state.stateMetrics.treasury - pay,
      nationalDebt: nextDebt,
      creditRating: credit.rating,
      interestRate: credit.interestRate,
      sovereignDefaulted: false,
    },
    stats: {
      ...state.stats,
      integrity: clamp(state.stats.integrity + 2),
      approval: clamp(state.stats.approval + 2),
    },
    logs: [
      makeLog(
        state.age,
        state.year,
        'victory',
        `Paid Down $${pay.toLocaleString('en-US')}M National Debt`,
        `Remaining Debt $${nextDebt.toLocaleString('en-US')}M · Credit Rating ${credit.rating} (${credit.interestRate}% APR).`
      ),
      ...state.logs,
    ],
  };
  return evaluateAndUnlockNationalMilestones(paid);
}

export function resolveSovereignDefault(
  state: GameState,
  choice: 'austerity' | 'print' | 'restructure'
): GameState {
  const m = state.stateMetrics;
  if (choice === 'austerity') {
    return {
      ...state,
      activeModal: { type: 'none' },
      stateMetrics: {
        ...m,
        austerityActive: true,
        treasury: m.treasury + 350,
        schoolAllowance: 'none',
      },
      stats: { ...state.stats, approval: clamp(state.stats.approval - 12) },
      logs: [
        makeLog(
          state.age,
          state.year,
          'crisis',
          'Signed Emergency IMF Austerity Bailout',
          'Slashed allowances to resume debt payments (-12% Approval).'
        ),
        ...state.logs,
      ],
    };
  }
  if (choice === 'print') {
    return {
      ...state,
      activeModal: { type: 'none' },
      stateMetrics: {
        ...m,
        treasury: m.treasury + 500,
        inflationRate: Number(Math.min(45, m.inflationRate + 12).toFixed(1)),
      },
      stats: { ...state.stats, approval: clamp(state.stats.approval - 15) },
      logs: [
        makeLog(
          state.age,
          state.year,
          'crisis',
          'Printed Money to Cover Sovereign Default',
          'Inflation soared +12% nationwide!'
        ),
        ...state.logs,
      ],
    };
  }
  return {
    ...state,
    activeModal: { type: 'none' },
    stateMetrics: {
      ...m,
      nationalDebt: Math.round(m.nationalDebt * 0.78),
      creditRating: 'Junk',
      interestRate: 14.5,
      sanctionsActive: true,
    },
    stats: {
      ...state.stats,
      loyalty: clamp(state.stats.loyalty - 8),
      approval: clamp(state.stats.approval - 8),
    },
    logs: [
      makeLog(
        state.age,
        state.year,
        'crisis',
        'Forced Unilateral Debt Haircut (-22% Debt)',
        'Foreign bondholders froze new credit lines (Junk Rating).'
      ),
      ...state.logs,
    ],
  };
}

export function advanceHalfYear(
  state: GameState,
  rng: Rng = Math.random
): GameState {
  if (state.screen !== 'playing') return state;
  if ((state.halfYear ?? 0) === 0) {
    const activePol = isActiveInPolitics(state);
    const headline = activePol
      ? `Mid-Year Political Pulse (${state.year} H2)`
      : `Mid-Year National Update (${state.year} H2)`;
    const detail = activePol
      ? `6 months passed. Action Points refreshed — finish mandatory duties & campaign before year-end.`
      : `6 months passed. BDP, BNF, BCP & AP continue national debates while you focus on your career and finances.`;
    const refreshedAssets = { ...state.partyAssets };
    (Object.keys(refreshedAssets) as PartyId[]).forEach((pid) => {
      refreshedAssets[pid] = { ...refreshedAssets[pid], ralliesUsedThisHalf: 0 };
    });
    const tickedRivalsState = updateLocalRivalsSupportTick(state, rng);
    const halfState: GameState = {
      ...tickedRivalsState,
      halfYear: 1,
      actionPoints: state.maxActionPoints,
      partyAssets: refreshedAssets,
      ...(() => {
        const rotated = rotatePeoplePoolsHalfYear(tickedRivalsState, rng);
        return {
          citizens: rotated.citizens,
          politicians: rotated.politicians,
          people: rotated.people,
        };
      })(),
      hustleGigs: generateTradeHustleGigs(tickedRivalsState, rng),
      hustleGigsDoneThisHalf: 0,
      stress: Math.max(0, (state.stress ?? 10) - 10),
      forceCareer: state.forceCareer
        ? { ...state.forceCareer, operationsDoneThisHalf: [], countedOpsThisHalf: 0 }
        : null,
      unreadChronicle: (state.unreadChronicle ?? 0) + 1,
      logs: [
        makeLog(state.age, state.year, activePol ? 'career' : 'news', headline, detail),
        ...state.logs,
      ].slice(0, 80),
    };
    const afterGarnish = applyDormantJudgmentCashGarnishment(halfState);
    const academyHalf = advanceForceCourseTrainingHalfYear(afterGarnish, rng);
    return academyHalf.state;
  }
  return ageUpYear({ ...state, halfYear: 0 }, rng);
}

/**
 * Evaluates once-per-cycle reminder pop-ups for active politicians:
 * - General Election Next Year (1 year before General Election)
 * - Primary Election Window (<= PRIMARY_CYCLE_YEARS before General Election, or incumbent challenge)
 */
export function maybeTriggerElectionCycleReminders(
  state: GameState,
  challengeTriggered: boolean = false
): GameState {
  if (!isActiveInPolitics(state) || state.inPrisonYears > 0) return state;
  const nextGeneral = state.nextGeneralElectionYear ?? 2034;
  const yearsUntil = nextGeneral - state.year;
  if (yearsUntil <= 0) return state;

  // 1. General Election Next Year reminder (highest pre-election priority)
  if (
    yearsUntil === 1 &&
    state.lastGeneralNextYearAlertYear !== nextGeneral
  ) {
    const contestedTier = getActiveContestedOffice(state);
    let statusLabel = 'Not yet nominated';
    let areaName: string | null = null;
    let playerSupportPct: number | null = null;
    let detailText =
      state.playerPartyId === 'IND'
        ? 'Register your Independent ballot in Party HQ before Election Day and grow your followers and funds.'
        : 'You do not hold a party nomination yet. Win a primary inside Party HQ to appear on next year’s General Election ballot.';

    if (state.office === 6) {
      const partyShort = getPartyShort(state.playerPartyId, state.customParty);
      statusLabel = `Defending Presidency (${partyShort} Majority)`;
      detailText =
        `As sitting President of Botswana, defend ${partyShort}’s national parliamentary majority (${state.stateMetrics.rulingSeats}/${TOTAL_PARLIAMENT_SEATS} seats) next year to retain State House.`;
    } else if (contestedTier !== null) {
      const targetOffice = contestedTierToOfficeId(contestedTier);
      const officeTitle = getOfficeTitle(targetOffice, state.route);
      areaName = computePopulationElectionThresholds(state, targetOffice).areaName;
      const standings = getActiveContestStandings(state, contestedTier);
      const playerRow = standings.find((r) => r.isPlayer);
      playerSupportPct = playerRow?.supportPct ?? null;

      if (state.playerPartyId === 'IND') {
        statusLabel = `Independent Candidate · ${officeTitle}`;
      } else if (isDefendingIncumbentSeat(state, contestedTier)) {
        statusLabel = `Defending ${officeTitle}`;
      } else {
        statusLabel = `Nominated for ${officeTitle}`;
      }
      detailText =
        'Finalize your campaigning, rally funds, and follower base now. The candidate with the highest share on Election Day wins.';
    }

    return {
      ...state,
      lastGeneralNextYearAlertYear: nextGeneral,
      activeModal: {
        type: 'general_election_next_year_reminder',
        electionYear: nextGeneral,
        statusLabel,
        contestedTier,
        areaName,
        playerSupportPct,
        detailText,
      },
    };
  }

  // 2. Primary Election reminder (party members only; Independents and sitting President bypass seat primaries)
  if (
    state.playerPartyId !== 'IND' &&
    state.office < 6 &&
    ((yearsUntil <= PRIMARY_CYCLE_YEARS && yearsUntil > 1) || challengeTriggered) &&
    state.lastPrimaryAlertYear !== nextGeneral
  ) {
    const heldTier = officeIdToContestedTier(state.office);
    const defendingSeat =
      heldTier !== null && isDefendingIncumbentSeat(state, heldTier);
    const pendingApps = state.pendingPrimaryApplications ?? [];
    const queuedApp = pendingApps.find((a) => a.isPlayer);
    const npcChallenges = pendingApps.filter(
      (a) => !a.isPlayer && a.isIncumbentChallenge
    );
    const primaryWin = getPrimaryWindowStatus(state);

    let statusLabel = 'No Active Application Yet';
    let detailText = `${state.playerPartyId} internal primaries are open for the ${nextGeneral} General Election cycle. Declare intent and win a primary in Party HQ to earn nomination.`;

    if (challengeTriggered || npcChallenges.length > 0) {
      const challenger = npcChallenges[0];
      statusLabel = challenger
        ? `Seat Challenged by ${challenger.applicantName}`
        : `Defending Seat: ${getOfficeTitle(state.office, state.route)}`;
      detailText = challenger
        ? `${challenger.applicantName} (${challenger.partyId}) filed to contest your ${challenger.officeTier.toUpperCase()} seat in ${challenger.areaName}. Head to Party HQ to defend your nomination.`
        : `Rivals are gearing up for ${state.playerPartyId} primaries ahead of ${nextGeneral}. Head to Party HQ to defend your nomination.`;
    } else if (defendingSeat && heldTier !== null) {
      const officeTitle = getOfficeTitle(state.office, state.route);
      statusLabel = `Defending Seat: ${officeTitle}`;
      detailText = `You are slated to defend ${officeTitle} in the ${nextGeneral} cycle. You can hold your seat or enter a primary for a different office in Party HQ.`;
    } else if (queuedApp) {
      statusLabel = `Queued Application: ${queuedApp.officeTier.toUpperCase()} (${queuedApp.areaName})`;
      detailText = primaryWin.isOpen
        ? `Your declared intent for ${queuedApp.officeTier.toUpperCase()} is ready for the ${state.playerPartyId} primary ballot in Party HQ.`
        : `Your application is queued for the ${primaryWin.opensYear} primary window ahead of the ${nextGeneral} General Election.`;
    }

    return {
      ...state,
      lastPrimaryAlertYear: nextGeneral,
      activeModal: {
        type: 'primary_election_reminder',
        targetGeneralYear: nextGeneral,
        statusLabel,
        detailText,
        hasQueuedApplication: Boolean(queuedApp),
        isDefendingSeat: defendingSeat,
        challengeTriggered: challengeTriggered || npcChallenges.length > 0,
      },
    };
  }

  return state;
}

export {
  canAccessNationalBudget,
  canAccessRebelHQ,
  canRegisterBreakawayParty,
  deriveRoute,
  evaluateBudgetParliament,
  getParliamentLeadershipInfo,
  getPartyColorHex,
  getPartyName,
  getPartyShort,
  normalizeBudgetAllocations,
  normalizePartySeats,
  openCoalitionModal,
  openNationalBudgetModal,
  performRebelOp,
  registerBreakawayParty,
  resolveBudgetVote,
  resolveCoalitionDeal,
  resolveForeignLeak,
  seekForeignFunding,
  submitNationalBudget,
  switchParty,
  syncSeatTotals,
} from './hardcoreSystems';

export {
  canUseCorporateLobbying,
  canUseForeignBacker,
  counterRival,
  getAnnualPartyDues,
  getDutiesForOffice,
  getRequiredDutiesTarget,
  getTierEarningCap,
  performOfficeDuty,
  syncRivalsForTier,
} from './rebalanceSystems';

export {
  applyForJob,
  canManagePartyAndCabinet,
  commitCrimeAction,
  draftElectionTeamMember,
  enrollInUniversity,
  evaluateCabinetLobby,
  evaluateMinisterQualification,
  getDraftTeamCost,
  getPoachCost,
  isActiveInPolitics,
  lobbyForCabinetMinistry,
  performRebelSecurityUpgrade,
  poachMpForParty,
  requestJobPromotion,
  resignFromJob,
  setCitizenPath,
  workAtJob,
  workForPromotion,
} from './realismSystems';

export {
  applyDormantJudgmentCashGarnishment,
  checkDormantJudgmentOnAssetPurchase,
  DORMANT_JUDGMENT_CASH_THRESHOLD,
  evaluateLoanUnderwriting,
  evaluateTenderFinancing,
  executeDeputySheriffSeizure,
  getActiveLoans,
  getCollateralValue,
  getLoanDelinquencyStage,
  getLoanRiskStatus,
  getNonTenderDebtTotal,
  getTotalLoanBalance,
  hasSeizableAssets,
  payAnyLoanDebt,
  paySpecificLoan,
  resolveCourtSummonsChoice,
  takeTenderBackedLoan,
  takeUnderwrittenLoan,
  triggerSheriffWarning,
} from './loanUnderwriting';

export {
  borrowFromAlly,
  computeAllyBorrowOffer,
  createNpcBorrowRequestCall,
  demandNpcLoanPayment,
  getAllyWealthTier,
  getNpcGrudge,
  hasDefaultHistoryWithLender,
  isPlayerSpouse,
  processAnnualAllyLoans,
  processAnnualNpcReceivables,
  recordLenderDefault,
  repayAllyLoan,
  resolveIncomingCallChoice,
  resolveNpcDebtorCourtChoice,
  resolvePhoneTextChoice,
  respondToNpcBorrowRequest,
  sueNpcDebtorInCourt,
} from './allyLoans';

export {
  advocateDistrictDevelopment,
  campaignInDistrict,
  consultTraditionalDoctor,
  createInitialDistricts,
  donateAssetToParty,
  endorseDistrictCandidate,
  filterGrievancesForRole,
  generateGrievances,
  getDistrictLeaderInfo,
  getMutiOptionCost,
  getPartyRallyCapacity,
  getPartyRallyDiscount,
  hostTownHallQA,
  recomputeSeatsFromDistricts,
  resignFromPolitics,
  resolveGrievance,
  runAnnualRivalDistrictPoaching,
  setPartyManifesto,
} from './expandedSystems';

export {
  buyCompanyEquipment,
  buyOutRivalTycoon,
  checkTenderEligibility,
  createInitialRivalTycoons,
  executePendingTender,
  expandCompanyBranch,
  fireWorker,
  generateUniqueTenderId,
  getActiveCompany,
  getActiveTenders,
  getCompanyAnnualPayroll,
  getCompanyAssetValue,
  getDriverOrFieldRole,
  getEquipmentForSector,
  getEquipmentLabel,
  getNextTenderMilestoneInfo,
  getPrimaryCrewRole,
  getSingleMissingEquipment,
  getTotalWorkers,
  getWorkerRoleLabel,
  getWorkerRolesForSector,
  hireWorker,
  migrateLegacyCompany,
  normalizeTenderSpec,
  payCompanyTaxes,
  registerCompany,
  repairCompanyFleet,
  resolveBusinessLawsuit,
  resolveTenderBidAction,
  resolveTenderStrike,
  runAnnualBusinessEmpireTurn,
  selectActiveCompany,
  sellCompany,
  setCompanyWageTier,
  sponsorParty,
  submitTenderBid,
  toggleCompanyInsurance,
  toggleCompanySecurity,
  updateTenderOperations,
} from './businessEmpire';

export {
  PARTY_ROLE_DUTIES,
  PARTY_ROLE_REQUIREMENTS,
  applyPrimaryTactic,
  appointNpcToPartyRole,
  applyForPrimary,
  buyPartyAssetFromTreasury,
  canContestParliamentSeat,
  canEditPartyManifesto,
  canPlayerControlPartyTreasury,
  claimPartyTreasurerRole,
  createInitialPartyStructures,
  createPrimaryElection,
  decideMemberTreasuryRequest,
  fundDistrictFromPartyTreasury,
  generateMemberTreasuryRequests,
  getPrimaryWindowStatus,
  isDefendingIncumbentSeat,
  isPlayerLeaderOfOpposition,
  isPlayerLeaderOfParty,
  isPlayerPartyTreasurer,
  launchPartyRolePrimary,
  evaluateCongressRoleOdds,
  launchSeatPrimary,
  performPartyRoleDuty,
  requestFromPartyTreasury,
  resolvePlayerOfficeTitle,
  resolvePrimaryBallot,
  runAnnualIncumbentPrimaryChallengeTick,
  runAnnualTreasurerTurn,
  runForPartyRole,
  shouldTriggerPrimary,
  skimPartyTreasury,
  syncPoliticalRolesAndTitles,
  withdrawPrimaryApplication,
} from './partyStructures';

export {
  CAMPAIGN_BUDGET_PRESETS,
  CAMPAIGN_CAR_COST,
  FLIER_TIERS,
  MAX_CAMPAIGN_CARS,
  PARTY_BADGE_COLORS,
  addressRankScopedNeed,
  buildRankScopedNeedsForState,
  commitWardCampaignBudget,
  computeCampaignEffortBonus,
  computePlayerSupportScore,
  computePopulationElectionThresholds,
  contestedTierToOfficeId,
  deployCampaignCar,
  distributeCampaignFliers,
  ensureWardCampaignState,
  formatRankLabel,
  generateLocalPartyRivals,
  generateTierRivals,
  getActiveContestStandings,
  getActiveContestTier,
  getActiveContestedOffice,
  getActiveNominationOffice,
  getEffectiveCampaignTier,
  getGeneralElectionNominationFee,
  getHomeConstituencyPopulation,
  getHomeSettlement,
  getHomeWardPopulation,
  getRigBallotParameters,
  getTierOfficeId,
  getVisibleLocalRivals,
  officeIdToContestedTier,
  resolveCampaignTierForOffice,
  runAnnualSabotageTick,
  startCampaignForTier,
  updateLocalRivalsSupportTick,
  withdrawActiveNomination,
} from './wardCampaign';

export {
  COURSE_CATALOG,
  EDUCATION_FIELDS,
  EDUCATION_LEVELS,
  PARTY_MEMBERSHIP_REQUIREMENTS,
  advanceMultiCourseStudyYear,
  applyForPartyMembership,
  applyForVacancy,
  donatePartyPropertyAsset,
  enrollInCourse,
  evaluatePartyMembershipChance,
  evaluateVacancyEligibility,
  formatPlayerTitleName,
  generateJobVacancies,
  getCourseSpec,
  getQualifyingDonationsTotal,
  isPartyMember,
  performCommunityDevelopment,
  requestPartyPropertyAsset,
} from './civicSystems';

export {
  createGeneralElectionTally,
  createProtestCrisis,
  finalizeGeneralElectionTally,
  maybeCreatePoliticalScandal,
  performDisOperation,
  resolvePoliticalScandal,
  resolveProtestCrisis,
  stepRevealElectionTally,
} from './parliamentAndSecurity';

export {
  GENERAL_ELECTION_CYCLE_YEARS,
  PARLIAMENT_ELECTED_SEATS,
  PARLIAMENT_MAJORITY_SEATS,
  PRIMARY_CYCLE_YEARS,
  SPECIALLY_ELECTED_SEATS,
  TOTAL_PARLIAMENT_SEATS,
} from './constants';

export {
  getSectorCompanyAdvantage,
  getWorkContactPoliticalBonus,
  inferJobSector,
  maybeCreateWorkplaceEvent,
  performWorkAction,
  resolveWorkplaceEvent,
  toggleRentHouse,
} from './workplaceSystems';

export {
  HOUSING_CATALOG,
  NO_HOME_CHILD_NOTICE,
  OFFICIAL_RESIDENCE_SPECS,
  buyHousingProperty,
  canHaveChildNow,
  canUpgradeHomeSecurityNow,
  evaluateMortgageEligibility,
  getActiveOfficialResidence,
  getCurrentResidenceSummary,
  getEffectivePersonalProtectionPct,
  getEligibleOfficialResidence,
  getHousingBillingSummary,
  getHousingSpec,
  getOwnedHousingIds,
  getPrimaryOwnedHousingSpec,
  getPrivateHomeRentalIncome,
  getTenantInfoForHouse,
  getUnusedLifestyleAssetSpecs,
  hasAnyHome,
  hasOwnedPrivateHome,
  hasRentedPrivateHome,
  moveBackToFamilyYard,
  rentHousingProperty,
  sellHousingProperty,
  sellLifestyleAsset,
  setPrimaryOwnedHouse,
  syncOfficialResidence,
  toggleRentOutPrivateHome,
} from './housingSystems';
export type { TenantInfo } from './housingSystems';

export {
  computeTenderBidPricingPreview,
  fireNamedEmployee,
  generateCandidatesForCompany,
  getCompanyStaffQualityStats,
  hireNamedEmployee,
  promoteNamedEmployee,
  refreshCompanyCandidates,
} from './businessEmpire';

export {
  PARTY_VENUES,
  WEDDING_TIERS,
  ageSocialPeopleYear,
  breakUpSocialNpc,
  computePopularityScore,
  dateSocialNpc,
  evaluateSocialAttraction,
  generateInitialPeople,
  generateInitialPools,
  getCitizensPool,
  getDisplayedWealthAndStatus,
  getPoliticiansPool,
  getPopularityElectionBonusPct,
  getWeddingCost,
  hireSocialNpc,
  isRestrictedFromRomance,
  partyWithSocialNpc,
  rotatePeoplePoolsHalfYear,
  rotateSocialPeopleHalfYear,
  shouldPromoteToAlly,
  spendTimeWithSpouse,
  syncPeoplePools,
} from './peopleSystem';

export {
  AD_CHANNELS,
  completeOrAcceptPrivateJob,
  generatePrivateJobsForCompany,
  processAnnualPrivateClientsTick,
  runCompanyAdCampaign,
} from './privateClients';

export {
  LEAGUE_SPONSOR_SPECS,
  TEAM_SPONSOR_FEES,
  buySoccerClub,
  buySoccerPlayer,
  cancelLeagueSponsorship,
  cancelLeagueSponsorshipWithFee,
  cancelTeamSponsorship,
  cancelTeamSponsorshipWithFee,
  createInitialSoccerLeague,
  donateToClubTreasury,
  foundLowerDivisionClub,
  generateCoachMarket,
  generateSoccerCoach,
  generateSoccerPlayer,
  generateTransferMarket,
  getClubAnnualWageBill,
  getClubSquadRating,
  getLeagueSponsorTenderBonus,
  getOwnedSoccerClub,
  getTeamSponsorAnnualFee,
  hireClubCoach,
  injectCashIntoClub,
  publishTitleStoryIfNotable,
  repairClubStadium,
  runAnnualSoccerSeason,
  sellSoccerClub,
  sellSoccerPlayer,
  setClubTicketTier,
  signLeagueSponsorship,
  sortStandings,
  sponsorSoccerTeam,
  toggleClubWageCut,
  withdrawFromClubTreasury,
} from './soccerLeague';

export {
  bribeChronicleEditor,
  generateAnnualChronicleEdition,
  generateInitialChronicle,
  isChronicleWorthyHeadline,
  maybePublishPlayerStory,
  publishChronicleArticle,
  rollPlayerLeak,
} from './chronicleSystem';

export {
  assaultPerson,
  boostFacebookPost,
  generateBotswanaPhone,
  initiateOutgoingCall,
  performPhoneCall,
  postToFacebook,
  resolveActivePhoneCallAction,
  resolveCyberHarassmentCourtChoice,
  saveFacebookCommenterContact,
  savePhoneContact,
  sendWhatsAppMessage,
  toggleBlockContact,
  toggleMuteAllGroups,
  toggleMuteContact,
} from './smartphoneSystem';
export type {
  PhoneCallActionId,
  UnifiedCallActionId,
  WhatsAppQuickActionId,
} from './smartphoneSystem';

export {
  TRADE_CATALOG,
  advanceTradeCourseYear,
  enrollInTradeCourse,
  generateTradeHustleGigs,
  hasTradeQualification,
  resolveClientScamCourtChoice,
  runTuckshopHustle,
  workTradeHustleGig,
} from './tradesAndHustles';

export {
  confrontBusinessManager,
  fireBusinessManager,
  getManagerCandidates,
  getOrCreateBusinessOpRecord,
  getPartyHQStatsSnapshot,
  hireBusinessManager,
  processAnnualBusinessOperations,
  resolveManagerEmbezzlementCourtChoice,
  sueManagerInCourt,
} from './businessOperations';
export type { PartyHQStatsSnapshot } from './businessOperations';

export { getPlayerRankDialogueTier } from '../data/characterDialogues';
export type { PlayerRankDialogueTier } from '../data/characterDialogues';

export { recordBetrayedSpouseGrudge } from './peopleSystem';

export {
  LAWYER_TIERS,
  getLawyerSpec,
  hireLawyerForCourtCase,
  resolveAssaultArrestCall,
  resolveAssaultCourtChoice,
  resolveCourtPerjuryChoice,
} from './legalSystem';
export type { LawyerTierSpec } from './legalSystem';

export {
  FORCE_BADGE_SPECS,
  FORCE_SPECIALIST_COURSES,
  MILITARY_COMMISSIONED_START_INDEX,
  MILITARY_OPERATIONS,
  MILITARY_RANKS,
  POLICE_COMMISSIONED_START_INDEX,
  POLICE_RANKS,
  advanceForceCourseTrainingHalfYear,
  answerAcademyExamQuestion,
  attemptForcePromotionReview,
  buildForceJobState,
  buildForceVacancies,
  completeForceSpecialistCourse,
  computeForceBoardScore,
  dismissAcademyExamModal,
  enlistInForce,
  enrollInForceSpecialistCourse,
  formatPlayerDisplayName,
  getActiveRetiredRank,
  getBadgePrestigeSummary,
  getCourseEligibility,
  getCoursePayBonus,
  getCoursesForBranch,
  getCurrentRankFieldOps,
  getEnlistmentEntrySpec,
  getForceBadgeSpec,
  getForcePromotionProgress,
  getForceRankAbbrev,
  getForceRankSpec,
  getRankPromotionRequirements,
  getRanksForBranch,
  getRetiredOfficerReactionLine,
  getTotalPriorForceOps,
  getUniformInsigniaSpec,
  hasBlockingCriminalRecord,
  hasForceBadge,
  hasHonorableRetiredRank,
  hasUniversityDegree,
  hasUnpaidCourtJudgment,
  inspectTargetForPolice,
  isRetiredSeniorOfficer,
  isServingInForce,
  isTopForceCommander,
  performMilitaryOperation,
  policeAbusePower,
  policeArrestCitizen,
  policeStopAndSearch,
  processAnnualForceTurn,
  promoteForceCareerRank,
  retireForceWithHonour,
} from './forceCareers';
export type {
  CourseEligibilityResult,
  ForceBadgeSpec,
  ForcePromotionCheckItem,
  ForcePromotionRequirements,
  ForceRankSpec,
  ForceSpecialistCourseSpec,
  MilitaryOperationSpec,
  PoliceTargetInput,
  UniformInsigniaSpec,
} from './forceCareers';

export {
  SHOWROOM_ESTATES,
  SHOWROOM_VEHICLES,
  buyShowroomEstate,
  buyShowroomVehicle,
  getActiveShowroomVehicleSpec,
  getPrimaryShowroomEstateSpec,
  getShowroomBillingSummary,
  getShowroomCollateralValue,
  getShowroomEstateSpec,
  getShowroomVehicleSpec,
  isSeniorOfficialUnlockedForPresidentialCruiser,
  sellShowroomEstate,
  sellShowroomVehicle,
  setActiveShowroomVehicle,
  setPrimaryShowroomEstate,
  toggleRentOutShowroomEstate,
} from './showroomAssets';

export {
  DIALOGUE_CATEGORY_LABELS,
  DIALOGUE_GOAL_LABELS,
  DIALOGUE_TOPIC_LABELS,
  advanceDialogueTurn,
  closeDialogueSession,
  continueDialogueAfterGoal,
  scoreToDialogueMood,
  startBankOrSheriffCall,
  startDialogueSession,
  switchDialogueTopic,
} from '../data/dialogueTrees';

export {
  NATIONAL_MILESTONE_CATALOG,
  createInitialMilestoneState,
  dismissNationalMilestoneModal,
  ensureMilestoneState,
  evaluateAndUnlockNationalMilestones,
  inheritParentalMilestones,
  noteInfraProjectCompleted,
  openNextQueuedMilestoneIfIdle,
  tickAnnualMilestoneCounters,
  isPlaceholderVpName,
  isPlayerVicePresident,
};
