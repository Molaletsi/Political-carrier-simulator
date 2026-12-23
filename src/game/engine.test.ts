import test from 'node:test';
import assert from 'node:assert/strict';
import type { GameState } from '../types/game';
import { CHARACTER_DIALOGUE_POOLS } from '../data/characterDialogues';
import {
  TRADE_CATALOG,
  actOnWard,
  advanceHalfYear,
  advanceTradeCourseYear,
  ageUpYear,
  assaultPerson,
  boostFacebookPost,
  borrowFromAlly,
  breakUpSocialNpc,
  bribeChronicleEditor,
  computeAllyBorrowOffer,
  getNpcGrudge,
  hasDefaultHistoryWithLender,
  hireLawyerForCourtCase,
  isPlayerSpouse,
  recordBetrayedSpouseGrudge,
  recordLenderDefault,
  resolveAssaultArrestCall,
  resolveAssaultCourtChoice,
  resolveCourtPerjuryChoice,
  FORCE_BADGE_SPECS,
  FORCE_SPECIALIST_COURSES,
  MILITARY_RANKS,
  POLICE_RANKS,
  advanceForceCourseTrainingHalfYear,
  answerAcademyExamQuestion,
  attemptForcePromotionReview,
  buildForceVacancies,
  completeForceSpecialistCourse,
  computeForceBoardScore,
  dismissAcademyExamModal,
  enlistInForce,
  enrollInForceSpecialistCourse,
  getBadgePrestigeSummary,
  getCourseEligibility,
  getCoursePayBonus,
  getCoursesForBranch,
  getEnlistmentEntrySpec,
  getForcePromotionProgress,
  getRankPromotionRequirements,
  getUniformInsigniaSpec,
  hasForceBadge,
  isServingInForce,
  isTopForceCommander,
  performMilitaryOperation,
  policeAbusePower,
  policeArrestCitizen,
  policeStopAndSearch,
  promoteForceCareerRank,
  formatPlayerDisplayName,
  getActiveRetiredRank,
  getForceRankAbbrev,
  getRetiredOfficerReactionLine,
  hasHonorableRetiredRank,
  retireForceWithHonour,
  computeTenderBidPricingPreview,
  confrontBusinessManager,
  createNpcBorrowRequestCall,
  demandNpcLoanPayment,
  enrollInTradeCourse,
  fireBusinessManager,
  generateTradeHustleGigs,
  getManagerCandidates,
  getPartyHQStatsSnapshot,
  getPlayerRankDialogueTier,
  hireBusinessManager,
  isPlayerLeaderOfParty,
  maybeTriggerElectionCycleReminders,
  processAnnualBusinessOperations,
  processAnnualNpcReceivables,
  resolveClientScamCourtChoice,
  resolveManagerEmbezzlementCourtChoice,
  resolveNpcDebtorCourtChoice,
  respondToNpcBorrowRequest,
  runTuckshopHustle,
  sueManagerInCourt,
  sueNpcDebtorInCourt,
  triggerSheriffWarning,
  workTradeHustleGig,
  dateSocialNpc,
  evaluateSocialAttraction,
  fireNamedEmployee,
  generateAnnualChronicleEdition,
  getCompanyStaffQualityStats,
  getPopularityElectionBonusPct,
  hireNamedEmployee,
  hireSocialNpc,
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
  isChronicleWorthyHeadline,
  partyWithSocialNpc,
  promoteNamedEmployee,
  rollPlayerLeak,
  AD_CHANNELS,
  LEAGUE_SPONSOR_SPECS,
  ageSocialPeopleYear,
  buySoccerClub,
  buySoccerPlayer,
  completeOrAcceptPrivateJob,
  foundLowerDivisionClub,
  generatePrivateJobsForCompany,
  getLeagueSponsorTenderBonus,
  getWeddingCost,
  hireClubCoach,
  processAnnualPrivateClientsTick,
  runAnnualSoccerSeason,
  runCompanyAdCampaign,
  sellSoccerPlayer,
  signLeagueSponsorship,
  spendTimeWithSpouse,
  sponsorSoccerTeam,
  allocatePartyCampaignFunds,
  applyForJob,
  applyForPartyMembership,
  applyForVacancy,
  appointNpcToPortfolio,
  attendKgotlaTownHall,
  bribeNpcToDefect,
  bribeOrGiftNpc,
  buyLifestyleAsset,
  buyNpcIntel,
  buyOrUpgradeBusiness,
  donatePartyPropertyAsset,
  enrollInCourse,
  evaluatePartyMembershipChance,
  evaluateVacancyEligibility,
  filterGrievancesForRole,
  formatPlayerTitleName,
  generateJobVacancies,
  getCourseSpec,
  isPartyMember,
  isPlayerLeaderOfOpposition,
  performCommunityDevelopment,
  performPartyRoleDuty,
  requestPartyPropertyAsset,
  resolveBusinessLawsuit,
  runForPartyRole,
  syncRivalsForTier,
  canContestParliamentSeat,
  canEditPartyManifesto,
  evaluateTenderFinancing,
  getCompanyAssetValue,
  getMutiOptionCost,
  getNextTenderMilestoneInfo,
  launchPartyRolePrimary,
  launchSeatPrimary,
  PARTY_ROLE_REQUIREMENTS,
  commitWardCampaignBudget,
  computeCampaignEffortBonus,
  deployCampaignCar,
  distributeCampaignFliers,
  generateLocalPartyRivals,
  getEffectiveCampaignTier,
  getVisibleLocalRivals,
  startCampaignForTier,
  buildRankScopedNeedsForState,
  addressRankScopedNeed,
  evaluateCongressRoleOdds,
  getActiveContestStandings,
  getActiveContestTier,
  getActiveNominationOffice,
  withdrawActiveNomination,
  runAnnualSabotageTick,
  resolveTenderStrike,
  takeTenderBackedLoan,
  updateTenderOperations,
  campaignInSettlement,
  canAccessNationalBudget,
  canAccessRebelHQ,
  canRegisterBreakawayParty,
  canUseCorporateLobbying,
  canUseForeignBacker,
  checkOfficeEligibility,
  commitCrimeAction,
  computeCoupRiskPct,
  computeElectionWinOdds,
  continueAsHeir,
  counterRival,
  createElectionPreview,
  createInitialGameState,
  donateToHomeVillage,
  draftElectionTeamMember,
  enrollInUniversity,
  evaluateLoanUnderwriting,
  evaluateMinisterQualification,
  extrajudicialKillNpc,
  fireNpc,
  getDutiesForOffice,
  getSectorCompanyAdvantage,
  getTierEarningCap,
  getWorkContactPoliticalBonus,
  haveChild,
  investInSettlement,
  investigateNpc,
  isActiveInPolitics,
  maybeCreateWorkplaceEvent,
  performWorkAction,
  requestJobPromotion,
  resignFromJob,
  resolveWorkplaceEvent,
  HOUSING_CATALOG,
  NO_HOME_CHILD_NOTICE,
  buyHousingProperty,
  PARTY_MEMBERSHIP_REQUIREMENTS,
  canEnterGeneralElectionNow,
  canHaveChildNow,
  canUpgradeHomeSecurityNow,
  getActiveOfficialResidence,
  getCitizensPool,
  getCurrentResidenceSummary,
  getEffectivePersonalProtectionPct,
  getGeneralElectionWindowStatus,
  getHousingBillingSummary,
  getPoliticiansPool,
  getPrimaryOwnedHousingSpec,
  getPrivateHomeRentalIncome,
  getTenantInfoForHouse,
  getUnusedLifestyleAssetSpecs,
  isRestrictedFromRomance,
  moveBackToFamilyYard,
  rotatePeoplePoolsHalfYear,
  getActiveLoans,
  getLoanRiskStatus,
  paySpecificLoan,
  rentHousingProperty,
  sellHousingProperty,
  sellLifestyleAsset,
  setPrimaryOwnedHouse,
  syncOfficialResidence,
  toggleRentHouse,
  toggleRentOutPrivateHome,
  workAtJob,
  launchNoConfidenceMotion,
  manageSecurityApparatus,
  marrySpouse,
  openCoalitionModal,
  openInvestorMeeting,
  openNationalBudgetModal,
  openPressConference,
  orderMilitaryEscort,
  payOffNationalDebt,
  performAction,
  performEconomyAction,
  performMinistryDuty,
  performOfficeDuty,
  performRebelOp,
  SHOWROOM_ESTATES,
  SHOWROOM_VEHICLES,
  buyShowroomEstate,
  buyShowroomVehicle,
  getActiveShowroomVehicleSpec,
  getPrimaryShowroomEstateSpec,
  getShowroomBillingSummary,
  getShowroomCollateralValue,
  isSeniorOfficialUnlockedForPresidentialCruiser,
  sellShowroomEstate,
  sellShowroomVehicle,
  setActiveShowroomVehicle,
  setPrimaryShowroomEstate,
  toggleRentOutShowroomEstate,
  getDisplayedWealthAndStatus,
  getCollateralValue,
  executeDeputySheriffSeizure,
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
  performRebelSecurityUpgrade,
  poachMpForParty,
  proposeParliamentaryBill,
  takeUnderwrittenLoan,
  workForPromotion,
  proposeTaxChange,
  registerBreakawayParty,
  resolveAffairConfrontation,
  resolveBlackmail,
  resolveBudgetVote,
  resolveByElection,
  resolveCoalitionDeal,
  resolveElection,
  resolveElectionRiggingChallenge,
  resolveForeignLeak,
  resolveInvestorMeeting,
  resolveNoConfidenceMotion,
  resolveOppositionArrest,
  resolveParliamentaryVote,
  resolvePlotRumour,
  resolvePressConference,
  resolveSovereignDefault,
  seekForeignFunding,
  setMinimumWagePolicy,
  setSchoolAllowancePolicy,
  startAffair,
  stepDownAndRetire,
  submitNationalBudget,
  switchParty,
  switchRoute,
  toggleStateGuardBeefUp,
  triggerDeath,
  upgradePersonalSecurity,
  advocateDistrictDevelopment,
  campaignInDistrict,
  consultTraditionalDoctor,
  donateAssetToParty,
  endorseDistrictCandidate,
  getDistrictLeaderInfo,
  getPartyRallyCapacity,
  getPartyRallyDiscount,
  hostTownHallQA,
  resignFromPolitics,
  resolveGrievance,
  runAnnualRivalDistrictPoaching,
  setPartyManifesto,
  buyCompanyEquipment,
  buyOutRivalTycoon,
  checkTenderEligibility,
  executePendingTender,
  getActiveTenders,
  getEquipmentForSector,
  getSingleMissingEquipment,
  getTotalWorkers,
  getWorkerRolesForSector,
  hireWorker,
  registerCompany,
  resolveTenderBidAction,
  runAnnualBusinessEmpireTurn,
  sellCompany,
  sponsorParty,
  submitTenderBid,
  applyPrimaryTactic,
  buyPartyAssetFromTreasury,
  claimPartyTreasurerRole,
  createInitialPartyStructures,
  createPrimaryElection,
  decideMemberTreasuryRequest,
  fundDistrictFromPartyTreasury,
  isPlayerPartyTreasurer,
  requestFromPartyTreasury,
  resolvePrimaryBallot,
  runAnnualTreasurerTurn,
  shouldTriggerPrimary,
  skimPartyTreasury,
  createGeneralElectionTally,
  createProtestCrisis,
  evaluateCabinetLobby,
  finalizeGeneralElectionTally,
  getParliamentLeadershipInfo,
  lobbyForCabinetMinistry,
  maybeCreatePoliticalScandal,
  performDisOperation,
  resolvePoliticalScandal,
  resolveProtestCrisis,
  stepRevealElectionTally,
  syncSeatTotals,
  appointNpcToPartyRole,
  resolvePlayerOfficeTitle,
  syncPoliticalRolesAndTitles,
  generateInitialPeople,
  rotateSocialPeopleHalfYear,
} from './engine';
import {
  PARLIAMENT_ELECTED_SEATS,
  PARLIAMENT_MAJORITY_SEATS,
  SPECIALLY_ELECTED_SEATS,
  TENDER_POOL,
  TOTAL_PARLIAMENT_SEATS,
} from './constants';

const fixedRng = (val: number) => () => val;

test('initial state seeds 32+ NPCs, 6 settlements, home ward/village roots, and tight wealth', () => {
  const s = createInitialGameState({
    playerName: 'Naledi Khumalo',
    countryId: 'kalahari',
    homeVillageId: 's_maun',
    homeWard: 'Boseja Ward',
    route: 'opposition',
    rng: fixedRng(0.5),
  });
  assert.equal(s.age, 18);
  assert.equal(s.bankBalance, 5000);
  assert.equal(s.bankDebt, 0);
  assert.equal(s.homeVillage, 'Maun');
  assert.equal(s.homeWard, 'Boseja Ward');
  assert.equal(s.settlements.length, 6);
  assert.ok(s.personnel.length >= 32);
});

test('home ward kgotla, donations, and lifestyle assets affect ward trust, wealth, and upkeep', () => {
  let s = createInitialGameState({
    playerName: 'Thabo',
    countryId: 'kalahari',
    homeVillageId: 's_serowe',
    route: 'ruling',
    rng: fixedRng(0.1),
  });
  s = { ...s, bankBalance: 120000, actionPoints: 6, maxActionPoints: 6 };

  const beforeTrust = s.homeWardTrust;
  s = attendKgotlaTownHall(s);
  assert.equal(s.homeWardTrust, beforeTrust + 10);

  s = donateToHomeVillage(s, 'scholarship');
  assert.ok(s.homeWardTrust >= beforeTrust + 32);

  s = buyLifestyleAsset(s, 'asset_suv');
  assert.ok(s.ownedAssets.includes('asset_suv'));

  s = { ...s, office: 6, stateMetrics: { ...s.stateMetrics, treasury: 500 } };
  s = orderMilitaryEscort(s);
  assert.equal(s.militaryEscortActive, true);
  assert.equal(s.stateMetrics.treasury, 470);
});

test('private investor meeting modal handles clean, shady, and decline options', () => {
  let s = createInitialGameState({
    playerName: 'Investor Test',
    countryId: 'zambezi',
    route: 'ruling',
    rng: fixedRng(0.3),
  });
  s = { ...s, office: 2, bankBalance: 5000, actionPoints: 4 };
  s = openInvestorMeeting(s, fixedRng(0.3));
  assert.equal(s.activeModal.type, 'investor_meeting');
  if (s.activeModal.type === 'investor_meeting') {
    const offer = s.activeModal.offer;
    const afterShady = resolveInvestorMeeting(s, offer, 'shady');
    assert.equal(afterShady.activeModal.type, 'none');
    assert.ok(afterShady.bankBalance > 5000);
    assert.ok(afterShady.crimeHeat > 0);
    assert.equal(afterShady.sealedIndictments, 1);
  }
});

test('NPC pool appoint, replace bitter rival, fire high-pop rival, check plot, and eliminate work', () => {
  let s = createInitialGameState({
    playerName: 'President',
    countryId: 'valoria',
    route: 'ruling',
    rng: fixedRng(0.2),
  });
  s = {
    ...s,
    office: 6,
    highestOffice: 6,
    isPartyLeader: true,
    bankBalance: 350000,
    actionPoints: 8,
    maxActionPoints: 8,
  };

  // Bribe Col. Samuel Karanja (npc_5) and appoint ArmyChief, displacing Marcus Thorne (npc_4)
  s = bribeOrGiftNpc(s, 'npc_5', 'plot');
  const karanja = s.personnel.find((a) => a.id === 'npc_5')!;
  assert.equal(karanja.isFriend, true);

  s = appointNpcToPortfolio(s, 'npc_5', 'ArmyChief');
  assert.equal(s.personnel.find((a) => a.id === 'npc_5')!.portfolio, 'ArmyChief');
  const displaced = s.personnel.find((a) => a.id === 'npc_4')!;
  assert.equal(displaced.portfolio, 'None');
  assert.equal(displaced.bitter, true);

  // Investigate plotting MP Grace Okafor (npc_2)
  s = investigateNpc(s, 'npc_2');
  assert.equal(s.personnel.find((a) => a.id === 'npc_2')!.plotDiscovered, true);

  // Fire popular low-loyalty MP Grace Okafor -> bitter & plotting
  s = fireNpc(s, 'npc_2', fixedRng(0.1));
  const fired = s.personnel.find((a) => a.id === 'npc_2')!;
  assert.equal(fired.bitter, true);
  assert.equal(fired.isPlotting, true);

  // Eliminate MP Pule Modise (npc_15)
  s = extrajudicialKillNpc(s, 'npc_15', fixedRng(0.2));
  assert.equal(s.personnel.find((a) => a.id === 'npc_15')!.alive, false);
  assert.equal(s.sealedIndictments, 2);
});

test('Opposition Leader can appoint Shadow Cabinet and allocate Party funds', () => {
  let s = createInitialGameState({
    playerName: 'OpLeader',
    countryId: 'kalahari',
    route: 'opposition',
    rng: fixedRng(0.2),
  });
  s = {
    ...s,
    office: 5,
    isPartyLeader: true,
    bankBalance: 120000,
    actionPoints: 4,
    maxActionPoints: 4,
  };
  s = appointNpcToPortfolio(s, 'npc_16', 'CampaignManager');
  assert.equal(s.personnel.find((p) => p.id === 'npc_16')!.portfolio, 'CampaignManager');

  s = allocatePartyCampaignFunds(s, 'modest');
  assert.equal(s.bankBalance, 95000);
  assert.ok(s.stateMetrics.partyUnity >= 74);
});

test('Parliamentary bill vote and Motion of No Confidence resolve cleanly', () => {
  let s = createInitialGameState({
    playerName: 'Speaker',
    countryId: 'zambezi',
    route: 'ruling',
    rng: fixedRng(0.2),
  });
  s = {
    ...s,
    office: 6,
    bankBalance: 100000,
    actionPoints: 4,
    stateMetrics: { ...s.stateMetrics, treasury: 2000, rulingSeats: 62 },
  };
  s = proposeParliamentaryBill(s, 'jobs_bill');
  assert.equal(s.activeModal.type, 'parliament_vote');
  if (s.activeModal.type === 'parliament_vote') {
    const afterBill = resolveParliamentaryVote(
      s,
      s.activeModal.bill,
      'compromise',
      fixedRng(0.5)
    );
    assert.equal(afterBill.activeModal.type, 'none');
    assert.ok(afterBill.stateMetrics.unemploymentRate < 24.5);
  }

  // Opposition MP Motion of No Confidence
  let opp = createInitialGameState({
    playerName: 'Rebel MP',
    countryId: 'zambezi',
    route: 'opposition',
    rng: fixedRng(0.5),
  });
  opp = {
    ...opp,
    office: 3,
    bankBalance: 80000,
    stateMetrics: { ...opp.stateMetrics, oppositionSeats: 44, independentSeats: 8 },
  };
  opp = launchNoConfidenceMotion(opp);
  assert.equal(opp.activeModal.type, 'no_confidence');
  if (opp.activeModal.type === 'no_confidence') {
    const res = resolveNoConfidenceMotion(
      opp,
      opp.activeModal.motion,
      'bribe_defectors',
      fixedRng(0.9)
    );
    assert.equal(res.activeModal.type, 'none');
    assert.ok(res.stateMetrics.oppositionSeats >= 35);
  }
});

test('settlements campaign, businesses, crime heat, cabinet duties, and One-Party inheritance work', () => {
  let s = createInitialGameState({
    playerName: 'Kofi',
    countryId: 'aurelia',
    route: 'opposition',
    rng: fixedRng(0.2),
  });
  assert.equal(checkOfficeEligibility(s).eligible, false);

  s = { ...s, bankBalance: 80000, actionPoints: 6, maxActionPoints: 6 };
  const village = s.settlements[0];
  s = campaignInSettlement(s, village.id);
  const devBefore = s.settlements[0].development;
  s = investInSettlement(s, village.id);
  assert.equal(s.settlements[0].development, devBefore + 8);

  s = buyOrUpgradeBusiness(s, 'biz_taxi');
  s = performAction(s, 'crime_smuggling', fixedRng(0.5));
  assert.ok(s.crimeHeat >= 24);

  // Age up keeps personnel pool >= 32 active
  const aged = ageUpYear(s, fixedRng(0.8));
  assert.ok(aged.personnel.filter((p) => p.alive && !p.retired).length >= 32);

  // Cabinet duty
  let minState: import('../types/game').GameState = {
    ...aged,
    office: 4,
    ministry: 'finance',
    actionPoints: 3,
  };
  minState = performMinistryDuty(minState, 'mandate', fixedRng(0.5));
  assert.equal(minState.ministryWorkDoneThisYear, true);

  // Presidential policies + opposition presidency transfer + dynasty
  const readyForMp = {
    ...s,
    age: 45,
    office: 2 as const,
    highestOffice: 2 as const,
    yearsInCurrentOffice: 5,
    homeWardTrust: 80,
    influence: 90,
    following: 150000,
    deliveriesCompleted: 25,
    bankBalance: 850000,
    stats: { approval: 85, integrity: 80, smarts: 80, loyalty: 85 },
    stateMetrics: { ...s.stateMetrics, coalitionFormed: true, treasury: 2000 },
  };
  assert.equal(checkOfficeEligibility({ ...readyForMp, yearsInCurrentOffice: 2 }).eligible, false);
  assert.equal(checkOfficeEligibility(readyForMp).eligible, true);
  // Direct popular ballots end at MP (Tier 3)
  assert.equal(checkOfficeEligibility({ ...readyForMp, office: 3, highestOffice: 3 }).eligible, false);
  const mpPreview = createElectionPreview(readyForMp, 3, fixedRng(0.1));
  assert.ok(computeElectionWinOdds(readyForMp, mpPreview, 'honest') > 40);
  const wonMp = resolveElection(readyForMp, mpPreview, 'honest', (() => {
    const rolls = [0.05, 0.85, 0.2];
    let i = 0;
    return () => rolls[i++ % rolls.length];
  })());
  assert.equal(wonMp.office, 3);

  // Presidency (Tier 6) requires winning General Election as Party Leader
  const oppLeaderMp = {
    ...wonMp,
    playerPartyId: 'BNF' as const,
    isPartyLeader: true,
    playerPartyRole: 'leader' as const,
    stateMetrics: { ...wonMp.stateMetrics, rulingPartyId: 'BDP' as const, coalitionFormed: true, treasury: 2000 },
  };
  const winSeats = { ...oppLeaderMp.stateMetrics.partySeats, BNF: 40, BDP: 15, BCP: 6, AP: 6 };
  const afterWin = finalizeGeneralElectionTally(oppLeaderMp, {
    year: oppLeaderMp.year,
    totalSeats: TOTAL_PARLIAMENT_SEATS,
    electedTotal: PARLIAMENT_ELECTED_SEATS,
    speciallyElectedTotal: SPECIALLY_ELECTED_SEATS,
    majorityThreshold: PARLIAMENT_MAJORITY_SEATS,
    districtResults: [],
    revealedDistrictCount: 0,
    finalized: true,
    hungParliament: false,
    finalSeats: winSeats,
    speciallyElectedSplit: { BNF: 4, BDP: 1, BCP: 1, AP: 0, IND: 0, CUSTOM: 0 },
    rulingPartyId: 'BNF',
    officialOppositionPartyId: 'BDP',
    presidentName: oppLeaderMp.playerName,
    leaderOfOppositionName: 'Old Guard Leader',
    playerBecamePresident: true,
    playerBecameOppositionLeader: false,
    summary: 'BNF won Parliamentary majority.',
  }, fixedRng(0.2));
  assert.equal(afterWin.office, 6);
  assert.equal(afterWin.activeModal.type, 'transfer_of_power');

  let dyn = setMinimumWagePolicy(afterWin, 650);
  dyn = setSchoolAllowancePolicy(dyn, 'generous');
  dyn = marrySpouse(dyn, fixedRng(0.2));
  dyn = haveChild(dyn, fixedRng(0.2));
  dyn = startAffair(dyn, fixedRng(0.2));
  dyn = resolveAffairConfrontation(dyn, 'hush_money', fixedRng(0.2));
  dyn = { ...dyn, stats: { ...dyn.stats, loyalty: 88, approval: 75 } };
  dyn = performAction(dyn, 'exec_one_party', fixedRng(0.5));
  dyn = triggerDeath(dyn, 'Natural causes', fixedRng(0.5));
  const gen2 = continueAsHeir(dyn, fixedRng(0.5));
  assert.equal(gen2.generation, 2);
  assert.equal(gen2.office, 6);

  const switched = switchRoute(s, 'ruling');
  assert.equal(switched.route, 'ruling');
  const retired = stepDownAndRetire(afterWin, fixedRng(0.5));
  assert.equal(retired.office, 0);
});

test('press conference timeout and smooth resolution update approval and WhatsApp rumors', () => {
  let s = createInitialGameState({
    playerName: 'Naledi',
    countryId: 'kalahari',
    route: 'ruling',
    rng: fixedRng(0.4),
  });
  assert.equal(s.wards.length, 6);
  assert.ok(s.rumors.length >= 2);

  s = openPressConference(s, fixedRng(0.1));
  assert.equal(s.pressConferenceUsedThisYear, true);
  assert.equal(s.activeModal.type, 'press_conference');

  if (s.activeModal.type === 'press_conference') {
    const timedOut = resolvePressConference(s, s.activeModal.scenario, 'timeout', fixedRng(0.1));
    assert.equal(timedOut.activeModal.type, 'none');
    assert.ok(timedOut.stats.approval < s.stats.approval);
    assert.ok(timedOut.rumors[0].text.includes('speechless'));

    const aced = resolvePressConference({ ...s, stats: { ...s.stats, smarts: 70 } }, s.activeModal.scenario, 'smooth', fixedRng(0.1));
    assert.ok(aced.stats.approval > s.stats.approval);
    assert.equal(aced.rumors[0].sentiment, 'positive');
  }
});

test('territory ward interaction, NPC intel purchase, and defection bribery work', () => {
  let s = createInitialGameState({
    playerName: 'Kabelo',
    countryId: 'kalahari',
    route: 'ruling',
    rng: fixedRng(0.2),
  });
  s = { ...s, office: 3, bankBalance: 90000, actionPoints: 6, maxActionPoints: 6 };

  const targetWard = s.wards[1];
  s = actOnWard(s, targetWard.id, 'rally', fixedRng(0.2));
  assert.equal(s.wards[1].loyaltyPct, targetWard.loyaltyPct + 11);

  s = buyNpcIntel(s, 'npc_1', fixedRng(0.1));
  assert.equal(s.personnel.find((p) => p.id === 'npc_1')!.intelBought, true);
  assert.ok(s.personnel.some((p) => p.isPlotting && p.plotDiscovered));

  const seatsBefore = s.stateMetrics.rulingSeats;
  s = bribeNpcToDefect(s, 'npc_28', fixedRng(0.05));
  assert.equal(s.personnel.find((p) => p.id === 'npc_28')!.faction, 'ruling');
  assert.equal(s.stateMetrics.rulingSeats, seatsBefore + 1);
});

test('security apparatus, personal protection, coup risk radar, and plot rumour work', () => {
  let s = createInitialGameState({
    playerName: 'Commander',
    countryId: 'zambezi',
    route: 'ruling',
    rng: fixedRng(0.2),
  });
  s = { ...s, bankBalance: 120000, actionPoints: 6, maxActionPoints: 6 };
  // Family Yard blocks Personal Home Security upgrades
  const blockedSec = upgradePersonalSecurity(s, 2);
  assert.equal(blockedSec.personalSecurityTier, 0);
  // Renting a home unlocks Personal Home Security upgrades
  const rentedRes = rentHousingProperty(s, 'house_single_room');
  assert.equal(rentedRes.ok, true);
  s = upgradePersonalSecurity(rentedRes.state, 2);
  assert.equal(s.personalSecurityTier, 2);

  let pres: import('../types/game').GameState = {
    ...s,
    office: 6,
    stats: { ...s.stats, loyalty: 46 },
    stateMetrics: { ...s.stateMetrics, treasury: 2000 },
  };
  const initialRisk = computeCoupRiskPct(pres);
  pres = manageSecurityApparatus(pres, 'army_pay_cut');
  assert.ok(computeCoupRiskPct(pres) > initialRisk);

  pres = manageSecurityApparatus(pres, 'army_pay_raise');
  pres = toggleStateGuardBeefUp(pres);
  assert.equal(pres.stateGuardBeefedUp, true);

  pres = resolvePlotRumour(pres, 'npc_4', 'deploy_loyalists');
  assert.equal(pres.militaryEscortActive, true);
});

test('national economy revenue, tax vote, debt payoff slider, sovereign default, and opposition rigging work', () => {
  let s = createInitialGameState({
    playerName: 'Economist',
    countryId: 'kalahari',
    route: 'ruling',
    rng: fixedRng(0.2),
  });
  s = {
    ...s,
    office: 6,
    bankBalance: 200000,
    actionPoints: 8,
    maxActionPoints: 8,
    stateMetrics: { ...s.stateMetrics, treasury: 1500, nationalDebt: 3000 },
  };

  s = performEconomyAction(s, 'econ_infra', fixedRng(0.2));
  assert.ok(s.stateMetrics.gdp > 34.8);

  s = proposeTaxChange(s, 'high');
  assert.equal(s.activeModal.type, 'parliament_vote');
  if (s.activeModal.type === 'parliament_vote') {
    s = resolveParliamentaryVote(s, s.activeModal.bill, 'bribe_mps', fixedRng(0.5));
    assert.equal(s.stateMetrics.taxRate, 'high');
  }

  s = payOffNationalDebt(s, 500);
  assert.equal(s.stateMetrics.nationalDebt, 2500);

  s = { ...s, activeModal: { type: 'sovereign_default', interestDue: 400 } };
  s = resolveSovereignDefault(s, 'restructure');
  assert.equal(s.stateMetrics.creditRating, 'Junk');
  assert.equal(s.stateMetrics.sanctionsActive, true);

  // Opposition arrest & rigging challenge
  let opp = createInitialGameState({
    playerName: 'Challenger',
    countryId: 'kalahari',
    route: 'opposition',
    rng: fixedRng(0.2),
  });
  opp = {
    ...opp,
    bankBalance: 80000,
    stats: { ...opp.stats, approval: 75, smarts: 80, integrity: 80 },
    activeModal: {
      type: 'opposition_arrest',
      arrest: { charge: 'Unlawful Assembly', detaineeName: 'Challenger', isSelf: true, bailCost: 2000 },
    },
  };
  opp = resolveOppositionArrest(opp, 'observers', fixedRng(0.2));
  assert.ok(opp.stats.approval >= 80);

  const preview = createElectionPreview(opp, 1, fixedRng(0.1));
  const afterRig = resolveElectionRiggingChallenge(
    opp,
    { preview, riggedMethod: 'Ballot Stuffing', marginPoints: 2 },
    'leak_tallies',
    fixedRng(0.05)
  );
  assert.equal(afterRig.office, 1);
});

test('multi-party start, floor crossing, and Hung Parliament coalition deals work', () => {
  const bcp = createInitialGameState({
    playerName: 'Lesego',
    countryId: 'kalahari',
    partyId: 'BCP',
    rng: fixedRng(0.2),
  });
  assert.equal(bcp.playerPartyId, 'BCP');
  assert.equal(bcp.route, 'opposition');
  assert.equal(bcp.stateMetrics.partySeats.BDP, 36);

  let switched = switchParty({ ...bcp, office: 3 }, 'BNF');
  assert.equal(switched.playerPartyId, 'BNF');
  assert.equal(switched.route, 'opposition');

  switched = { ...switched, bankBalance: 60000 };
  const coalOpen = openCoalitionModal(switched);
  assert.equal(coalOpen.activeModal.type, 'coalition_negotiation');
  if (coalOpen.activeModal.type === 'coalition_negotiation') {
    const dealId = coalOpen.activeModal.coalition.options[0].id;
    const afterDeal = resolveCoalitionDeal(coalOpen, dealId);
    assert.equal(afterDeal.stateMetrics.coalitionFormed, true);
    assert.equal(afterDeal.activeModal.type, 'none');
  }
});

test('National Budget 6-slider vote triggers Government Shutdown on defeat and passes on compromise', () => {
  let s = createInitialGameState({
    playerName: 'FinanceMin',
    countryId: 'kalahari',
    partyId: 'BDP',
    rng: fixedRng(0.2),
  });
  assert.equal(canAccessNationalBudget(s), false);
  s = {
    ...s,
    office: 4,
    ministry: 'finance',
    bankBalance: 100000,
    actionPoints: 5,
    stateMetrics: {
      ...s.stateMetrics,
      treasury: 1200,
      partySeats: { BDP: 26, BNF: 26, BCP: 24, AP: 18, IND: 6, CUSTOM: 0 },
    },
  };
  assert.equal(canAccessNationalBudget(s), true);
  const modalOpen = openNationalBudgetModal(s, false);
  assert.equal(modalOpen.activeModal.type, 'national_budget');

  // Hostile budget rejected -> Shutdown
  const hostileVote = submitNationalBudget(s, {
    health: 8,
    education: 8,
    infrastructure: 8,
    security: 40,
    welfare: 6,
    debt: 30,
  });
  assert.equal(hostileVote.activeModal.type, 'budget_vote');
  if (hostileVote.activeModal.type === 'budget_vote') {
    const shut = resolveBudgetVote(hostileVote, hostileVote.activeModal.vote, 'floor_vote', fixedRng(0.1));
    assert.equal(shut.stateMetrics.governmentShutdown, true);
    assert.ok(shut.stats.approval < s.stats.approval);
  }

  // Balanced budget with sweeten_welfare -> Passes & clears shutdown
  const passVote = submitNationalBudget(
    { ...s, stateMetrics: { ...s.stateMetrics, partySeats: { BDP: 52, BNF: 19, BCP: 15, AP: 8, IND: 6, CUSTOM: 0 }, governmentShutdown: true } },
    { health: 20, education: 20, infrastructure: 22, security: 14, welfare: 14, debt: 10 }
  );
  if (passVote.activeModal.type === 'budget_vote') {
    const passed = resolveBudgetVote(passVote, passVote.activeModal.vote, 'sweeten_welfare', fixedRng(0.9));
    assert.equal(passed.stateMetrics.governmentShutdown, false);
    assert.equal(passed.stateMetrics.budgetSubmittedThisYear, true);
  }
});

test('Breakaway Party registration, Rebel HQ insurgency, Foreign Funding & Leak, and Hardcore debt/heir inheritance work', () => {
  let s = createInitialGameState({
    playerName: 'Maverick',
    countryId: 'kalahari',
    partyId: 'BNF',
    rng: fixedRng(0.2),
  });
  s = {
    ...s,
    office: 3,
    influence: 60,
    following: 15000,
    deliveriesCompleted: 10,
    bankBalance: 5_200_000,
    actionPoints: 8,
    maxActionPoints: 8,
    stats: { approval: 75, integrity: 70, smarts: 82, loyalty: 75 },
  };
  assert.equal(canRegisterBreakawayParty(s).eligible, true);
  s = registerBreakawayParty(
    s,
    { name: 'Desert Reform Party', shortCode: 'DRP', color: 'purple', ideology: 'Reformist' },
    fixedRng(0.3)
  );
  assert.equal(s.playerPartyId, 'CUSTOM');
  assert.equal(s.formerPartyWarYears, 3);
  assert.ok((s.stateMetrics.partySeats.CUSTOM ?? 0) > 0);

  // Rebel HQ ops & takeover win
  assert.equal(canAccessRebelHQ(s), true);
  s = performRebelOp(s, 'recruit', fixedRng(0.9));
  s = performRebelOp(s, 'smuggle', fixedRng(0.9));
  s = performRebelOp(s, 'smuggle', fixedRng(0.9));
  s = performRebelOp(s, 'sabotage', fixedRng(0.9));
  assert.ok(s.rebel.strength >= 50);
  const wonCoup = performRebelOp(s, 'takeover', fixedRng(0.05));
  assert.equal(wonCoup.office, 6);
  assert.equal(wonCoup.stateMetrics.sanctionsActive, true);

  // Crushed takeover execution permanent death
  const executed = performRebelOp(s, 'takeover', fixedRng(0.95));
  const exec2 = executed.screen === 'gameover' ? executed : performRebelOp(s, 'takeover', (() => {
    const rolls = [0.99, 0.1];
    let idx = 0;
    return () => rolls[idx++ % rolls.length];
  })());
  assert.equal(exec2.screen, 'gameover');
  assert.equal(exec2.deathSummary?.permanent, true);

  // Foreign Funding + Leak + Hardcore 22% APR debt & 85% heir debt inheritance
  let f = createInitialGameState({
    playerName: 'Agent',
    countryId: 'zambezi',
    partyId: 'AP',
    rng: fixedRng(0.2),
  });
  // Citizen (office 0) is blocked from rival_intel & mining_tycoon
  assert.equal(canUseForeignBacker(f, 'rival_intel'), false);
  assert.equal(canUseForeignBacker(f, 'mining_tycoon'), false);
  const blockedForeign = seekForeignFunding(f, 'rival_intel', fixedRng(0.2));
  assert.equal(blockedForeign.foreignExposure, 0);

  f = { ...f, office: 4, influence: 65, bankBalance: 20000, bankDebt: 10000, actionPoints: 5, maxActionPoints: 5 };
  f = seekForeignFunding(f, 'rival_intel', fixedRng(0.2));
  assert.ok(f.foreignExposure >= 38);
  const leaked = ageUpYear(f, fixedRng(0.1));
  assert.equal(leaked.activeModal.type, 'foreign_leak');
  if (leaked.activeModal.type === 'foreign_leak') {
    const denied = resolveForeignLeak(leaked, leaked.activeModal.leak, 'deny');
    assert.equal(denied.treasonWarrantActive, true);
  }

  // Heir inherits ZERO debt (all parent debts wiped to P0 on succession)
  let dyn = marrySpouse({ ...f, bankDebt: 100000, bankBalance: 50000 }, fixedRng(0.1));
  dyn = haveChild(dyn, fixedRng(0.1));
  dyn = triggerDeath(dyn, 'Heart attack', fixedRng(0.5));
  const heir = continueAsHeir(dyn, fixedRng(0.5));
  assert.equal(heir.bankDebt, 0);
  assert.equal((heir.loans ?? []).length, 0);
  assert.equal(heir.missedDebtYears, 0);
});

test('influence-gated earning caps block low-tier windfalls and enforce career gates', () => {
  const s = createInitialGameState({
    playerName: 'Rookie',
    countryId: 'kalahari',
    partyId: 'BDP',
    rng: fixedRng(0.3),
  });

  // Citizen earning cap is strictly <= 2500
  const cap = getTierEarningCap(s.office, s.influence);
  assert.ok(cap <= 2500);

  const afterFund = performAction(s, 'grassroots_fundraiser', fixedRng(0.5));
  assert.ok(afterFund.bankBalance - s.bankBalance <= cap);

  const afterSmuggle = performAction(s, 'crime_smuggling', fixedRng(0.5));
  assert.ok(afterSmuggle.bankBalance - s.bankBalance <= cap);

  // Corporate lobbying is locked at office 0
  assert.equal(canUseCorporateLobbying(s), false);
  const blockedCorp = performAction(s, 'corporate_lobbying', fixedRng(0.5));
  assert.equal(blockedCorp.bankBalance, s.bankBalance);

  // Multi-year + Influence + Following + Deliveries gates block early VDC jump
  const nearReady = {
    ...s,
    age: 21,
    yearsInCurrentOffice: 2,
    homeWardTrust: 50,
    bankBalance: 3000,
    stats: { ...s.stats, approval: 50, loyalty: 45 },
  };
  const eligBlocked = checkOfficeEligibility(nearReady);
  assert.equal(eligBlocked.eligible, false);
  assert.ok(eligBlocked.reasons.some((r) => r.includes('Influence')));
  assert.ok(eligBlocked.reasons.some((r) => r.includes('Following')));
  assert.ok(eligBlocked.reasons.some((r) => r.includes('deliveries')));

  const eligReady = {
    ...nearReady,
    influence: 18,
    following: 300,
    deliveriesCompleted: 2,
  };
  assert.equal(checkOfficeEligibility(eligReady).eligible, true);
});

test('mandatory office duties, secret citizen needs matching, and inner/outer rivals work across tiers', () => {
  const s0 = createInitialGameState({
    playerName: 'Naledi',
    countryId: 'kalahari',
    partyId: 'BNF',
    rng: fixedRng(0.25),
  });

  // Unique duties exist for every office 0..6
  for (const off of [0, 1, 2, 3, 4, 5, 6] as const) {
    assert.ok(getDutiesForOffice(off).length >= 4);
  }
  assert.equal(s0.rivals.filter((r) => r.alignment === 'inner').length, 2);
  assert.equal(s0.rivals.filter((r) => r.alignment === 'outer').length, 2);

  // Secret Citizen Need: force a water need, verify random rally gives low/negative approval, while water duty gives huge approval
  const withWaterNeed = {
    ...s0,
    bankBalance: 15000,
    actionPoints: 5,
    maxActionPoints: 5,
    citizenNeeds: [
      {
        id: 'need_test_water',
        category: 'water' as const,
        locationLabel: s0.homeWard,
        complaintText: 'Taps have been dry for 9 days!',
        backlashText: 'Still no water while speeches continue!',
        resolvedHeadline: 'Restored Clean Water & Boreholes in Ward',
        urgency: 1,
        spawnedYear: 2026,
        yearsIgnored: 1,
        resolved: false,
      },
    ],
  };

  const afterEmptyRally = performAction(withWaterNeed, 'public_rally', fixedRng(0.1));
  assert.ok(afterEmptyRally.stats.approval <= withWaterNeed.stats.approval + 1);

  const afterWaterDuty = performOfficeDuty(withWaterNeed, 'cit_borehole_watch', fixedRng(0.2));
  assert.equal(afterWaterDuty.citizenNeeds[0].resolved, true);
  assert.ok(afterWaterDuty.stats.approval >= withWaterNeed.stats.approval + 9);
  assert.ok(afterWaterDuty.influence >= withWaterNeed.influence + 9);
  assert.equal(afterWaterDuty.deliveriesCompleted, 1);

  // Neglecting mandatory duties at office >= 1 triggers penalty in ageUpYear
  const wardZeroDuties = {
    ...s0,
    office: 2 as const,
    bankBalance: 25000,
    dutiesDoneThisYear: [],
  };
  const aged = ageUpYear(wardZeroDuties, fixedRng(0.2));
  assert.ok(aged.logs.some((l) => l.headline.includes('Neglected Office Duties')));

  // Counter-play against inner/outer rival reduces rival power or hostility
  const rivalId = aged.rivals[0].id;
  const powerBefore = aged.rivals[0].power;
  const afterDirt = counterRival({ ...aged, bankBalance: 25000, actionPoints: 3 }, rivalId, 'dig_dirt', fixedRng(0.2));
  assert.ok(afterDirt.rivals[0].power < powerBefore);
});

test('citizen education, job promotions, criminal record, and strict bank underwriting work', () => {
  let s = createInitialGameState({
    playerName: 'Boitumelo',
    countryId: 'kalahari',
    partyId: 'BCP',
    startingPath: 'education',
    rng: fixedRng(0.5),
  });
  // Unemployed citizen capped at $1,000 microloan
  const deniedBig = evaluateLoanUnderwriting(s, 50000);
  assert.equal(deniedBig.approved, false);
  assert.equal(deniedBig.maxLimit, 1000);
  assert.ok(deniedBig.reason.includes('Loan Denied'));

  const blockedLegacy = performAction(s, 'take_loan_large', fixedRng(0.5));
  assert.equal(blockedLegacy.bankDebt, 0);

  // Enroll & graduate in Teaching (2 years)
  s = { ...s, bankBalance: 10000, actionPoints: 3 };
  s = enrollInUniversity(s, 'teaching');
  assert.equal(s.studyingField, 'teaching');
  s = ageUpYear(s, fixedRng(0.5));
  s = ageUpYear(s, fixedRng(0.5));
  assert.equal(s.degree, 'teaching');
  assert.equal(s.studyingField, null);

  // Apply for Teacher job & promote
  s = applyForJob({ ...s, actionPoints: 3 }, 'job_teacher');
  assert.equal(s.job?.title, 'Public School Teacher');
  const salaryBefore = s.job!.salary;
  const employedLoan = evaluateLoanUnderwriting(s, 20000);
  assert.ok(employedLoan.maxLimit > 1000);
  assert.equal(evaluateLoanUnderwriting(s, 200000).approved, false);

  // Asking early fails and lowers bossApproval; earning tenure & performance promotes
  const earlyTry = requestJobPromotion({ ...s, actionPoints: 3 }, fixedRng(0.1));
  assert.equal(earlyTry.job!.salary, salaryBefore);
  assert.ok(earlyTry.job!.bossApproval < s.job!.bossApproval);

  let ready: import('../types/game').GameState = {
    ...s,
    actionPoints: 3,
    job: { ...s.job!, years: 2, performance: 90, bossApproval: 80 },
  };
  ready = requestJobPromotion(ready, fixedRng(0.1));
  assert.ok(ready.job!.salary > salaryBefore);

  // Crime getaway vs caught with permanent criminal record
  const cleanCrime = commitCrimeAction({ ...s, actionPoints: 3 }, 'fraud', fixedRng(0.95));
  assert.ok(cleanCrime.bankBalance > s.bankBalance);
  assert.equal(cleanCrime.criminalRecord.length, 0);

  const caughtCrime = commitCrimeAction({ ...s, actionPoints: 3 }, 'heist', fixedRng(0.01));
  assert.ok(caughtCrime.inPrisonYears >= 2);
  assert.ok(caughtCrime.criminalRecord.length === 1);
  assert.ok(caughtCrime.creditScore < s.creditScore);
});

test('bank collateral repossession, test-the-waters early election, scoped duties, MP poaching, and rebel upgrades', async () => {
  let s = createInitialGameState({
    playerName: 'Mpho',
    countryId: 'kalahari',
    partyId: 'BNF',
    rng: fixedRng(0.5),
  });

  // Collateral repossession after 3 missed years (2 missed years triggers Demand Notice warning first)
  let broke: import('../types/game').GameState = {
    ...s,
    office: 0,
    bankBalance: 0,
    bankDebt: 80000,
    ownedAssets: ['asset_sedan'],
    missedDebtYears: 1,
    loans: [
      {
        id: 'loan_repo_test',
        type: 'personal',
        label: 'Personal Bank Loan',
        principal: 80000,
        interestRate: 0.11,
        balance: 80000,
        annualInterestAdded: 0,
        totalInterestAccrued: 0,
        lastPaymentYear: null,
        originYear: s.year - 1,
        yearsMissedPayment: 1,
      },
    ],
  };
  // Year 2 missed -> Letter of Demand warning in Inbox + popup, asset NOT seized yet
  broke = ageUpYear(broke, fixedRng(0.5));
  assert.equal(broke.ownedAssets.includes('asset_sedan'), true);
  assert.equal(broke.activeModal.type, 'letter_of_demand');
  assert.ok(broke.logs.some((l) => l.headline.includes('Bank Demand Notice')));
  assert.ok(broke.grievances.some((g) => g.title.includes('Bank Demand Notice')));

  // Year 3 missed -> Court Summons modal issued (ignore advances directly to Deputy Sheriff asset seizure)
  broke = ageUpYear(broke, fixedRng(0.5));
  assert.equal(broke.activeModal.type, 'court_summons');
  assert.ok(broke.logs.some((l) => l.headline.includes('COURT SUMMONS')));
  const { resolveCourtSummonsChoice } = await import('./engine');
  broke = resolveCourtSummonsChoice(broke, 'loan_repo_test', 'ignore');
  assert.equal(broke.ownedAssets.includes('asset_sedan'), false);
  assert.equal(broke.activeModal.type, 'sheriff_seizure');
  assert.ok(broke.logs.some((l) => l.headline.includes('BANK REPOSSESSION')));

  // Test the Waters early election for MP (highest popular-ballot tier) from Citizen
  const earlyPrev = createElectionPreview(s, 3, fixedRng(0.5));
  assert.equal(earlyPrev.testTheWaters, true);
  assert.ok(computeElectionWinOdds(s, earlyPrev, 'honest') < 25);
  const earlyLoss = resolveElection({ ...s, bankBalance: 10000 }, earlyPrev, 'honest', fixedRng(0.99));
  assert.ok(earlyLoss.nameRecognition >= 6);
  assert.ok(earlyLoss.bankDebt > 0);
  // Direct popular ballot for Presidency (Tier 6) is blocked
  const blockedPresPreview = createElectionPreview(s, 6, fixedRng(0.5));
  assert.equal(blockedPresPreview.baseProbability, 0);
  const blockedPresRes = resolveElection({ ...s, bankBalance: 900000 }, blockedPresPreview, 'honest', fixedRng(0.01));
  assert.equal(blockedPresRes.office, 0);

  // Scoped ministry & global duties
  const finDuties = getDutiesForOffice(4, 'finance');
  const defDuties = getDutiesForOffice(4, 'defense');
  assert.ok(finDuties.some((d) => d.id === 'min_finance_bonds'));
  assert.ok(!finDuties.some((d) => d.id === 'min_defense_borders'));
  assert.ok(defDuties.some((d) => d.id === 'min_defense_borders'));
  const presDuties = getDutiesForOffice(6, null);
  assert.ok(presDuties.some((d) => d.id === 'pres_global_summit'));

  // Draft election team & MP poaching auto-wins Presidency on 34 majority seats for leader
  let founder: import('../types/game').GameState = {
    ...s,
    playerPartyId: 'CUSTOM',
    customParty: {
      name: 'New Dawn',
      shortCode: 'NDA',
      color: 'emerald',
      ideology: 'Reformist',
      foundedYear: 2026,
    },
    isPartyLeader: true,
    influence: 78,
    bankBalance: 500000,
    actionPoints: 4,
    personnel: s.personnel.map((p) =>
      p.id === 'npc_2' ? { ...p, role: 'MP', partyId: 'BDP', loyalty: 30, integrity: 32, bitter: true } : p
    ),
    stateMetrics: {
      ...s.stateMetrics,
      ...syncSeatTotals(
        { BDP: 20, BNF: 8, BCP: 4, AP: 2, IND: 0, CUSTOM: 33 },
        'BDP'
      ),
    },
  };
  founder = draftElectionTeamMember(founder, 'npc_16');
  assert.ok(founder.draftedTeamIds.includes('npc_16'));
  const poached = poachMpForParty(founder, 'npc_2', fixedRng(0.05));
  assert.equal(poached.office, 6);
  assert.equal(poached.route, 'ruling');

  // Deep rebel training, camp security, and anti-discovery bribe
  let reb: import('../types/game').GameState = {
    ...s,
    office: 2,
    route: 'opposition',
    bankBalance: 250000,
    actionPoints: 5,
    rebel: {
      ...s.rebel,
      active: true,
      strength: 30,
      efficiency: 15,
      campSecurity: 15,
    },
  };
  reb = performRebelSecurityUpgrade(reb, 'train', fixedRng(0.9));
  assert.ok(reb.rebel.efficiency > 15);
  reb = performRebelSecurityUpgrade(reb, 'camp_security', fixedRng(0.9));
  assert.ok(reb.rebel.campSecurity > 15);
  const riskBeforeBribe = reb.rebel.discoveryRisk;
  reb = performRebelSecurityUpgrade(reb, 'bribe_intel', fixedRng(0.95));
  assert.equal(reb.rebel.bribedIntel, true);
  assert.ok(reb.rebel.discoveryRisk < riskBeforeBribe);
});

test('all 7 realism fixes: resign gate, national-only news, clean inheritance, harder promotions, half-year pacing, leader locks, minister qualifications', () => {
  // 1. Ordinary Citizen has no personal political noise & half-year pacing
  let c = createInitialGameState({
    playerName: 'Lesedi',
    countryId: 'kalahari',
    partyId: 'BDP',
    startingPath: 'education',
    rng: fixedRng(0.5),
  });
  assert.equal(isActiveInPolitics(c), false);
  assert.equal(c.halfYear, 0);
  assert.ok(c.rumors.every((r) => r.text.includes('NATIONAL NEWS')));

  const afterH1 = advanceHalfYear(c, fixedRng(0.5));
  assert.equal(afterH1.year, 2026);
  assert.equal(afterH1.halfYear, 1);
  assert.equal(afterH1.age, 18);

  const afterH2 = advanceHalfYear(afterH1, fixedRng(0.5));
  assert.equal(afterH2.year, 2027);
  assert.equal(afterH2.halfYear, 0);
  assert.equal(afterH2.age, 19);
  // Still ordinary citizen -> still no rival attack logs
  assert.equal(afterH2.logs.some((l) => l.headline.includes('hammered you')), false);

  // 2. Resign from job keeps businesses open & marks enteredPolitics
  c = {
    ...c,
    actionPoints: 3,
    businesses: [{ id: 'biz_tuckshop', level: 1 }],
  };
  c = applyForJob(c, 'job_clerk');
  assert.ok(c.job !== null);
  c = workAtJob(c);
  assert.ok(c.job!.performance > 62);
  c = resignFromJob(c);
  assert.equal(c.job, null);
  assert.equal(c.enteredPolitics, true);
  assert.equal(c.businesses.length, 1);

  // 3. Clean inheritance: NO job/degree/record/normal office/debt; YES money/assets/businesses
  const parent: import('../types/game').GameState = {
    ...c,
    office: 3,
    bankBalance: 100000,
    bankDebt: 20000,
    ownedAssets: ['asset_sedan'],
    businesses: [{ id: 'biz_tuckshop', level: 2 }],
    degree: 'law',
    criminalRecord: ['Fraud Conviction'],
    nameRecognition: 45,
    draftedTeamIds: ['npc_1'],
    job: {
      id: 'job_lawyer',
      title: 'Attorney',
      field: 'law',
      salary: 45000,
      level: 2,
      years: 3,
      maxLevel: 4,
      performance: 88,
      bossApproval: 82,
    },
    children: [{ id: 'ch_1', name: 'Kago Lesedi', age: 20, gender: 'Son', smarts: 60, isHeir: true }],
  };
  const heir = continueAsHeir(parent, fixedRng(0.5));
  assert.equal(heir.office, 0);
  assert.equal(heir.job, null);
  assert.equal(heir.degree, null);
  assert.equal(heir.criminalRecord.length, 0);
  assert.equal(heir.nameRecognition, 0);
  assert.equal(heir.draftedTeamIds.length, 0);
  assert.equal(heir.bankBalance, 80000);
  assert.equal(heir.bankDebt, 0);
  assert.deepEqual(heir.ownedAssets, ['asset_sedan']);
  assert.equal(heir.businesses.length, 1);
  assert.equal(heir.enteredPolitics, false);

  // 4. Party Leader only for drafting/poaching/appointing/firing
  const nonLeader: import('../types/game').GameState = {
    ...c,
    office: 3,
    isPartyLeader: false,
    playerPartyId: 'BDP',
    bankBalance: 500000,
    actionPoints: 4,
  };
  assert.equal(draftElectionTeamMember(nonLeader, 'npc_16'), nonLeader);
  assert.equal(poachMpForParty(nonLeader, 'npc_1', fixedRng(0.05)), nonLeader);
  assert.equal(appointNpcToPortfolio(nonLeader, 'npc_1', 'Finance'), nonLeader);
  assert.equal(fireNpc(nonLeader, 'npc_1', fixedRng(0.5)), nonLeader);

  // 5. Minister qualifications
  assert.equal(evaluateMinisterQualification({ ...c, degree: 'medicine' }, 'health').qualified, true);
  assert.equal(evaluateMinisterQualification({ ...c, degree: 'economics' }, 'finance').qualified, true);
  assert.equal(evaluateMinisterQualification({ ...c, degree: 'law' }, 'justice').qualified, true);
  assert.equal(evaluateMinisterQualification({ ...c, degree: 'teaching' }, 'finance').qualified, false);
  assert.equal(evaluateMinisterQualification({ ...c, degree: null, stats: { ...c.stats, smarts: 55 } }, 'health').qualified, false);
});

test('expanded politics: resign from politics, contested districts, grievances, party HQ assets, muti doctor, and unread badges', () => {
  // Helper RNG sequence generator
  const seqRng = (values: number[]) => {
    let i = 0;
    return () => values[i++ % values.length];
  };

  let s = createInitialGameState({
    playerName: 'Kagiso',
    countryId: 'kalahari',
    partyId: 'BNF',
    rng: fixedRng(0.5),
  });

  // 1. Resign from Politics: non-president clears office/party leader, preserves businesses/assets, hires pending job
  const mpState: import('../types/game').GameState = {
    ...s,
    office: 3,
    isPartyLeader: true,
    enteredPolitics: true,
    degree: 'teaching',
    bankBalance: 80000,
    actionPoints: 5,
    businesses: [{ id: 'biz_tuckshop', level: 1 }],
    ownedAssets: ['asset_sedan'],
    unreadChronicle: 0,
    unreadWhatsApp: 0,
  };
  const resignedMp = resignFromPolitics(mpState, 'job_teacher');
  assert.equal(resignedMp.office, 0);
  assert.equal(resignedMp.isPartyLeader, false);
  assert.equal(resignedMp.enteredPolitics, false);
  assert.equal(resignedMp.businesses.length, 1);
  assert.deepEqual(resignedMp.ownedAssets, ['asset_sedan']);
  assert.equal(resignedMp.job?.id, 'job_teacher');
  assert.ok(resignedMp.unreadChronicle >= 1);
  assert.ok(resignedMp.unreadWhatsApp >= 1);

  // Resign from Presidency unseals sealedIndictments -> fine + prison
  const presState: import('../types/game').GameState = {
    ...mpState,
    office: 6,
    sealedIndictments: 2,
    bankBalance: 100000,
    inPrisonYears: 0,
  };
  const resignedPres = resignFromPolitics(presState, 'job_teacher');
  assert.equal(resignedPres.office, 0);
  assert.equal(resignedPres.sealedIndictments, 0);
  assert.equal(resignedPres.bankBalance, 56000);
  assert.equal(resignedPres.inPrisonYears, 2);
  assert.equal(resignedPres.job, null); // in prison, so pending job not hired

  // 2. Contested Districts, Campaigning, Development, Endorsements & Poaching
  const activeLeader: import('../types/game').GameState = {
    ...s,
    office: 3,
    isPartyLeader: true,
    enteredPolitics: true,
    bankBalance: 300000,
    actionPoints: 8,
    maxActionPoints: 8,
    unreadChronicle: 0,
    unreadWhatsApp: 0,
  };
  const targetDist = activeLeader.districts[0];
  const leaderBefore = getDistrictLeaderInfo(targetDist);
  assert.ok(['Safe', 'Lean', 'Toss-Up'].includes(leaderBefore.status));

  // Campaign in district shifts support and bumps unreadChronicle
  const afterRally = campaignInDistrict(activeLeader, targetDist.id, fixedRng(0.5));
  assert.ok(
    afterRally.districts[0].support.BNF > targetDist.support.BNF
  );
  assert.equal(afterRally.districts[0].lastRalliedYear, activeLeader.year);
  assert.ok(afterRally.unreadChronicle > activeLeader.unreadChronicle);

  // Advocate development uses personal cash when office < 4
  const afterDev = advocateDistrictDevelopment(afterRally, targetDist.id);
  assert.equal(afterDev.districts[0].developmentPushed, true);
  assert.ok(afterDev.districts[0].support.BNF > afterRally.districts[0].support.BNF);

  // Endorse candidate is leader-gated
  const nonLeader = { ...afterDev, isPartyLeader: false, office: 3 as const };
  assert.equal(endorseDistrictCandidate(nonLeader, targetDist.id, 'npc_16', 12000), nonLeader);
  const afterEndorse = endorseDistrictCandidate(afterDev, targetDist.id, 'npc_16', 12000);
  assert.equal(afterEndorse.districts[0].endorsedNpcId, 'npc_16');
  assert.equal(afterEndorse.districts[0].endorsedFunded, 12000);

  // Rival district poaching hits unguarded districts (lastRalliedYear < state.year)
  const unguarded = {
    ...activeLeader,
    districts: activeLeader.districts.map((d) => ({ ...d, lastRalliedYear: activeLeader.year - 2 })),
  };
  const poached = runAnnualRivalDistrictPoaching(unguarded, activeLeader.year + 1, fixedRng(0.1));
  assert.ok(poached.extraLogs.length > 0);

  // 3. People's Grievances Desk + Open Mic Town Hall Q&A
  const withGrievances: import('../types/game').GameState = {
    ...activeLeader,
    unreadChronicle: 0,
    unreadWhatsApp: 0,
    grievances: [
      {
        id: 'grv_scam',
        category: 'hardship',
        senderName: 'Fake Caller',
        location: 'Gaborone',
        title: 'Urgent Funeral Cash',
        description: 'Send money immediately.',
        cost: 2000,
        isScam: true,
        verified: false,
        resolved: false,
        spawnedYear: activeLeader.year,
      },
      {
        id: 'grv_real',
        category: 'service',
        senderName: 'Kgomotso Dube',
        location: 'Maun',
        title: 'Broken Borehole Pump',
        description: 'Ward tap dry for 5 days.',
        cost: 3000,
        isScam: false,
        verified: false,
        resolved: false,
        spawnedYear: activeLeader.year,
      },
    ],
  };

  // Verify catches scam without resolving it
  const verifiedScam = resolveGrievance(withGrievances, 'grv_scam', 'verify', fixedRng(0.5));
  const scItem = verifiedScam.grievances.find((g) => g.id === 'grv_scam')!;
  assert.equal(scItem.verified, true);
  assert.equal(scItem.resolved, false);
  assert.ok(scItem.outcomeNote?.includes('SCAM'));

  // Declining a verified scam rewards integrity without approval penalty
  const declinedScam = resolveGrievance(verifiedScam, 'grv_scam', 'ignore', fixedRng(0.5));
  assert.equal(declinedScam.grievances.find((g) => g.id === 'grv_scam')!.resolved, true);
  assert.ok(declinedScam.stats.integrity > verifiedScam.stats.integrity);
  assert.equal(declinedScam.stats.approval, verifiedScam.stats.approval);

  // Pay genuine grievance boosts approval, integrity, recognition, and both unread counters
  const paidReal = resolveGrievance(verifiedScam, 'grv_real', 'pay', fixedRng(0.5));
  assert.equal(paidReal.grievances.find((g) => g.id === 'grv_real')!.resolved, true);
  assert.ok(paidReal.stats.approval > verifiedScam.stats.approval);
  assert.ok(paidReal.stats.integrity > verifiedScam.stats.integrity);
  assert.ok(paidReal.nameRecognition > verifiedScam.nameRecognition);
  assert.ok(paidReal.unreadWhatsApp > verifiedScam.unreadWhatsApp);

  // Empty promise increments brokenPromises & Town Hall confronts it
  const promised = resolveGrievance(withGrievances, 'grv_real', 'empty_promise', fixedRng(0.5));
  assert.equal(promised.brokenPromises, 1);
  const afterTownHall = hostTownHallQA(promised, fixedRng(0.5));
  assert.equal(afterTownHall.brokenPromises, 0);
  assert.ok(afterTownHall.unreadChronicle > promised.unreadChronicle);
  assert.ok(afterTownHall.unreadWhatsApp > promised.unreadWhatsApp);
  assert.ok(afterTownHall.rumors[0].text.includes('HEATED OPEN MIC'));

  // 4. Party HQ donations & Manifesto
  const capBefore = getPartyRallyCapacity(activeLeader.partyAssets.BNF);
  const discBefore = getPartyRallyDiscount(activeLeader.partyAssets.BNF);
  const afterDonate = donateAssetToParty(activeLeader, 'bus');
  assert.equal(afterDonate.partyAssets.BNF.buses, activeLeader.partyAssets.BNF.buses + 1);
  assert.ok(afterDonate.stats.loyalty > activeLeader.stats.loyalty);
  assert.ok(getPartyRallyCapacity(afterDonate.partyAssets.BNF) > capBefore);
  assert.ok(getPartyRallyDiscount(afterDonate.partyAssets.BNF) > discBefore);

  // Manifesto is leader-gated and capped at 3 unique promises
  const nonLeaderMan = { ...afterDonate, isPartyLeader: false, office: 3 as const };
  assert.equal(
    setPartyManifesto(nonLeaderMan, ['free_uni', 'rural_roads', 'health_clinics']),
    nonLeaderMan
  );
  const afterMan = setPartyManifesto(afterDonate, ['free_uni', 'rural_roads', 'health_clinics', 'anti_corruption']);
  assert.equal(afterMan.partyAssets.BNF.manifestoPromises.length, 3);

  // 5. Traditional Doctor / Sangoma (Muti) — NOT a crime!
  const mutiBase: import('../types/game').GameState = {
    ...activeLeader,
    crimeHeat: 0,
    inPrisonYears: 0,
    criminalRecord: [],
    unreadChronicle: 0,
    unreadWhatsApp: 0,
  };
  // Scam + NOT exposed: rng rolls -> worked=0.95 (fail), upsell=0.1 (offer), exposed=0.99 (safe)
  const scamRes = consultTraditionalDoctor(mutiBase, 'election_luck', seqRng([0.95, 0.1, 0.99]));
  assert.equal(scamRes.outcome.worked, false);
  assert.equal(scamRes.outcome.scamUpsellOffered, true);
  assert.equal(scamRes.outcome.exposed, false);
  assert.ok(scamRes.state.bankBalance < mutiBase.bankBalance);
  assert.equal(scamRes.state.crimeHeat, 0);
  assert.equal(scamRes.state.inPrisonYears, 0);
  assert.equal(scamRes.state.criminalRecord.length, 0);
  assert.equal(scamRes.state.unreadChronicle, 1);

  // Coincidence + EXPOSED: rng rolls -> worked=0.05 (hit), exposed=0.01 (leaked!)
  const exposedRes = consultTraditionalDoctor(mutiBase, 'election_luck', seqRng([0.05, 0.01]));
  assert.equal(exposedRes.outcome.worked, true);
  assert.equal(exposedRes.outcome.exposed, true);
  assert.ok(exposedRes.state.mutiLuckBonus > 0);
  assert.equal(exposedRes.state.stats.approval, mutiBase.stats.approval - 18);
  assert.equal(exposedRes.state.stats.integrity, mutiBase.stats.integrity - 16);
  assert.equal(exposedRes.state.crimeHeat, 0);
  assert.equal(exposedRes.state.inPrisonYears, 0);
  assert.equal(exposedRes.state.criminalRecord.length, 0);
  assert.equal(exposedRes.state.unreadChronicle, 2);
  assert.equal(exposedRes.state.unreadWhatsApp, 2);
});

test('business empire: 8 sectors, staff/equipment, 41-tender pool (2/3/1/1 rotation), eligibility, rent shortcut, sponsorship & skimp scandal', () => {
  const seqRng = (values: number[]) => {
    let i = 0;
    return () => values[i++ % values.length];
  };

  // Expanded 41-tender pool (35+) & 7-card rotation (2 Small, 3 Medium, 1 Emergency, 1 Mega)
  assert.ok(TENDER_POOL.length >= 35);
  assert.equal(TENDER_POOL.length, 41);
  const rotated = getActiveTenders(TENDER_POOL, fixedRng(0.4), { year: 2026 });
  assert.equal(rotated.length, 7);
  assert.equal(rotated.filter((t) => t.tier === 'Small').length, 2);
  assert.equal(rotated.filter((t) => t.tier === 'Medium').length, 3);
  assert.equal(rotated.filter((t) => t.tier === 'Emergency').length, 1);
  assert.equal(rotated.filter((t) => t.tier === 'Mega').length, 1);
  assert.equal(rotated.every((t) => t.status === 'OPEN' && !t.locked && t.winningRival === null), true);

  let s = createInitialGameState({
    playerName: 'Tycoon Thabo',
    countryId: 'kalahari',
    partyId: 'BNF',
    startingPath: 'business',
    rng: fixedRng(0.5),
  });
  s = { ...s, bankBalance: 600000, actionPoints: 10, maxActionPoints: 10 };

  // Register construction company, hire staff, buy equipment
  s = { ...s, bankBalance: 600000, actionPoints: 5 };
  s = registerCompany(s, 'construction', 'Kalahari Builders');
  assert.equal(s.companies.length, 1);
  const compId = s.companies[0].id;
  // Zero-work resale value MUST be strictly less than startup cost (260,000 * 0.70 = 182,000)
  assert.ok(getCompanyAssetValue(s.companies[0]) < 260000);
  s = hireWorker(s, compId, 'labourers', 4);
  s = hireWorker(s, compId, 'site_foremen', 1);
  assert.ok(getTotalWorkers(s.companies[0]) >= 6);

  // Check rural electrification tender eligibility fails when missing electricians/generators/rep
  const gravelRoad = TENDER_POOL.find((t) => t.id === 'tnd_rural_electrification')!;
  const bushClear = TENDER_POOL.find((t) => t.id === 'tnd_bush_clear')!;
  const blockedCheck = checkTenderEligibility(s.companies[0], gravelRoad, {
    rulingPartyId: s.stateMetrics.rulingPartyId,
    sponsoredParties: s.sponsoredParties,
    cash: s.bankBalance,
  });
  assert.equal(blockedCheck.eligible, false);
  assert.equal(blockedCheck.canBypassWithSponsor, false);
  assert.ok(blockedCheck.reasons.length >= 2);
  assert.ok(blockedCheck.checklist.some((c) => !c.met));

  // Single missing equipment shortcut works on bush clear (missing only 1 bakkie)
  const missingOne = getSingleMissingEquipment(s.companies[0], bushClear);
  assert.equal(missingOne?.item, 'bakkie');

  // Buy bakkie -> now eligible for bush clear!
  s = buyCompanyEquipment(s, compId, 'bakkie');
  assert.equal(
    checkTenderEligibility(s.companies[0], bushClear, {
      rulingPartyId: 'BDP',
      sponsoredParties: s.sponsoredParties,
    }).eligible,
    true
  );

  // Sponsor ruling party >= $50,000 unlocks canBypassWithSponsor for gravel road!
  s = sponsorParty(s, 'BDP', 'cash', 50000, fixedRng(0.99));
  const sponsorCheck = checkTenderEligibility(s.companies[0], gravelRoad, {
    rulingPartyId: 'BDP',
    sponsoredParties: s.sponsoredParties,
  });
  assert.equal(sponsorCheck.canBypassWithSponsor, true);

  // Bid with sponsor wins & triggers exposure scandal when rng hits auditRisk
  const bidOut = submitTenderBid({
    business: s.companies[0],
    tender: gravelRoad,
    playerState: { rulingPartyId: 'BDP', sponsoredParties: s.sponsoredParties, cash: s.bankBalance },
    method: 'sponsor',
    rng: seqRng([0.1, 0.1]),
  });
  assert.equal(bidOut.won, true);
  assert.equal(bidOut.exposed, true);

  // Test resolveTenderBidAction + skimp materials washaway scandal
  s = { ...s, activeTenders: [bushClear, ...s.activeTenders.slice(1)], unreadChronicle: 0, unreadWhatsApp: 0 };
  const wonAction = resolveTenderBidAction({
    state: s,
    companyId: compId,
    tenderId: bushClear.id,
    method: 'honest',
    rng: seqRng([0.05, 0.99]),
  });
  assert.equal(wonAction.outcome.won, true);
  assert.equal(wonAction.state.pendingTenders.length, 1);

  const contractId = wonAction.state.pendingTenders[0].id;
  const afterWashaway = executePendingTender(wonAction.state, contractId, 'skimp', fixedRng(0.1));
  assert.equal(afterWashaway.pendingTenders.length, 0);
  assert.equal(afterWashaway.companies[0].isBlacklisted, true);
  assert.ok(afterWashaway.unreadWhatsApp > wonAction.state.unreadWhatsApp);
  assert.ok(afterWashaway.unreadChronicle > wonAction.state.unreadChronicle);

  // Buy out rival tycoon & sell company
  const rivalId = afterWashaway.rivalTycoons[0].id;
  const rich = { ...afterWashaway, bankBalance: 500000, actionPoints: 5 };
  const afterBuyout = buyOutRivalTycoon(rich, rivalId);
  assert.equal(afterBuyout.rivalTycoons[0].acquired, true);
  assert.equal(afterBuyout.companies.length, 2);

  // Annual turn triggers regime-change kingmaker payout if sponsored opposition wins!
  const beforeFlip = {
    ...afterBuyout,
    lastKnownRulingPartyId: 'BDP' as const,
    stateMetrics: { ...afterBuyout.stateMetrics, rulingPartyId: 'BNF' as const },
    sponsoredParties: { ...afterBuyout.sponsoredParties, BNF: 60000 },
  };
  const turn = runAnnualBusinessEmpireTurn(beforeFlip, beforeFlip.age + 1, beforeFlip.year + 1, fixedRng(0.95));
  assert.equal(turn.activeTenders.length, 7);
  assert.ok(turn.extraLogs.some((l) => l.headline.includes('KINGMAKER PAYOFF')));

  const sold = sellCompany(afterBuyout, compId);
  assert.equal(sold.companies.length, 1);
  assert.ok(sold.bankBalance > afterBuyout.bankBalance);
});

test('Party Structures, Treasurer control/audit-expulsion, and Primary Elections work', () => {
  let s = createInitialGameState({
    playerName: 'Kagiso Modise',
    countryId: 'kalahari',
    partyId: 'BDP',
    rng: fixedRng(0.5),
  });

  // Every active party has all 10 leadership structure roles (Additional Member -> Vice President -> Leader); IND is empty
  for (const pid of ['BDP', 'BNF', 'BCP', 'AP', 'CUSTOM'] as const) {
    assert.equal(s.partyStructures[pid].length, 10);
  }
  assert.equal(s.partyStructures.IND.length, 0);
  const directStructures = createInitialPartyStructures(s.personnel, fixedRng(0.3));
  assert.equal(directStructures.BDP.length, 10);

  // Treasurer request: NPC denies low-loyalty cash stipend request or approves with high loyalty/influence
  s = {
    ...s,
    influence: 60,
    partyMembershipYears: 2,
    stats: { ...s.stats, loyalty: 90, approval: 60 },
    actionPoints: 5,
    bankBalance: 10000,
  };
  const reqApproved = requestFromPartyTreasury(s, 'cash_stipend', fixedRng(0.1));
  assert.equal(reqApproved.approved, true);
  assert.ok(reqApproved.state.bankBalance > s.bankBalance);
  assert.ok(reqApproved.state.partyAssets.BDP.partyTreasury < s.partyAssets.BDP.partyTreasury);

  const reqDenied = requestFromPartyTreasury(
    { ...s, influence: 0, stats: { ...s.stats, loyalty: 10 } },
    'campaign_bakkie',
    fixedRng(0.95)
  );
  assert.equal(reqDenied.approved, false);

  // Claim Party Treasurer role
  s = claimPartyTreasurerRole(
    { ...s, influence: 70, partyMembershipYears: 2, stats: { ...s.stats, loyalty: 85, smarts: 80 }, actionPoints: 5 },
    fixedRng(0.1)
  );
  assert.equal(isPlayerPartyTreasurer(s), true);
  assert.equal(s.playerPartyRole, 'treasurer');

  // Decide pending member request, fund district, buy party asset from treasury
  const pendingReq = s.treasuryRequests.find((r) => r.status === 'pending');
  if (pendingReq) {
    const decided = decideMemberTreasuryRequest(s, pendingReq.id, 'approve');
    assert.equal(decided.treasuryRequests.find((r) => r.id === pendingReq.id)?.status, 'approved');
    s = decided;
  }
  const distId = s.districts[0].id;
  const beforeDistSupport = s.districts[0].support.BDP ?? 0;
  s = fundDistrictFromPartyTreasury(s, distId, 15000);
  assert.equal(s.districts[0].support.BDP, Math.min(92, beforeDistSupport + 5));

  const bakkiesBefore = s.partyAssets.BDP.bakkies;
  s = buyPartyAssetFromTreasury(s, 'bakkie');
  assert.equal(s.partyAssets.BDP.bakkies, bakkiesBefore + 1);

  // Skim triggers audit expulsion when caught via rng, or tracks total when not caught
  const skimmedQuiet = skimPartyTreasury(s, 10000, fixedRng(0.95));
  assert.equal(skimmedQuiet.treasurerEmbezzledTotal, 10000);
  assert.equal(skimmedQuiet.playerPartyId, 'BDP');

  // Low-treasury annual check fires & expels treasurer to IND
  const brokeTreas = {
    ...skimmedQuiet,
    partyAssets: {
      ...skimmedQuiet.partyAssets,
      BDP: { ...skimmedQuiet.partyAssets.BDP, partyTreasury: 0 },
    },
  };
  // Annual ruling party dues add 48k, so test audit firing via embezzlement + low rng (<0.35)
  const auditedTurn = runAnnualTreasurerTurn(brokeTreas, brokeTreas.year + 1, fixedRng(0.1));
  assert.equal(auditedTurn.statePatch.playerPartyId, 'IND');
  assert.equal(auditedTurn.statePatch.playerPartyRole, null);
  assert.ok(auditedTurn.extraLogs.some((l) => l.headline.includes('FIRED & EXPELLED')));

  // Primary election gating & tactics (door_to_door boost, bribe disqualification, win & loss)
  const primBase = createInitialGameState({
    playerName: 'Naledi Seretse',
    countryId: 'kalahari',
    partyId: 'BNF',
    rng: fixedRng(0.4),
  });
  assert.equal(shouldTriggerPrimary(primBase, 1), true);
  assert.equal(shouldTriggerPrimary(primBase, 2), true);
  assert.equal(shouldTriggerPrimary(primBase, 3), true);
  assert.equal(shouldTriggerPrimary({ ...primBase, playerPartyId: 'IND' }, 2), false);

  const primary = createPrimaryElection(primBase, 2, fixedRng(0.4));
  assert.ok(primary.candidates.length >= 3);
  assert.equal(primary.candidates.some((c) => c.isPlayer), true);

  const boosted = applyPrimaryTactic(
    { ...primBase, bankBalance: 10000 },
    primary,
    'door_to_door',
    fixedRng(0.5)
  );
  const pBefore = primary.candidates.find((c) => c.isPlayer)!.strength;
  const pAfter = boosted.primary.candidates.find((c) => c.isPlayer)!.strength;
  assert.ok(pAfter > pBefore);

  // Win ballot -> sets primaryWonForOffice = 2
  const winState = resolvePrimaryBallot(
    boosted.state,
    {
      ...boosted.primary,
      candidates: boosted.primary.candidates.map((c) => ({
        ...c,
        strength: c.isPlayer ? 99 : 5,
      })),
    },
    fixedRng(0.5)
  );
  assert.equal(winState.primaryWonForOffice, 2);

  // Lose ballot -> sets primaryBlockedOffice = 2
  const loseState = resolvePrimaryBallot(
    boosted.state,
    {
      ...boosted.primary,
      candidates: boosted.primary.candidates.map((c) => ({
        ...c,
        strength: c.isPlayer ? 5 : 99,
      })),
    },
    fixedRng(0.5)
  );
  assert.equal(loseState.primaryBlockedOffice, 2);

  // Bribe disqualification when rng < 0.34
  const dqOut = applyPrimaryTactic(
    { ...primBase, bankBalance: 10000 },
    primary,
    'bribe_delegates',
    fixedRng(0.1)
  );
  assert.equal(dqOut.state.primaryBlockedOffice, 2);
  assert.equal(dqOut.primary.disqualified, true);
  assert.equal(dqOut.primary.finished, true);
});

test('multi-course education + Dr. prefix, rotating job vacancies, party membership gating, party property request/donate, and community dev work', () => {
  let s = createInitialGameState({
    playerName: 'Kabo Modise',
    countryId: 'kalahari',
    partyId: 'BDP',
    rng: fixedRng(0.4),
  });

  // 1. Multi-course education with unique durations/tuition honoring floors + strictly self-funded PhD + Dr. prefix
  assert.equal(formatPlayerTitleName('Dr. Kabo Modise', true), 'Dr. Kabo Modise');
  const pubAdminDip = getCourseSpec('public_admin', 'diploma');
  const lawDeg = getCourseSpec('law', 'degree');
  const medPhd = getCourseSpec('medicine', 'phd');
  assert.ok(pubAdminDip.years >= 2 && pubAdminDip.tuition >= 100000);
  assert.ok(lawDeg.years >= 6 && lawDeg.tuition >= 700000);
  assert.ok(medPhd.years >= 10 && medPhd.tuition >= 1500000);
  assert.notEqual(pubAdminDip.tuition, getCourseSpec('law', 'diploma').tuition);

  const lawDipSpec = getCourseSpec('law', 'diploma');
  let edu = enrollInCourse({ ...s, bankBalance: 1000, actionPoints: 5 }, 'law', 'diploma', 'student_loan');
  assert.equal(edu.activeCourse?.totalYears, lawDipSpec.years);
  assert.equal(edu.activeCourse?.tuitionTotal, lawDipSpec.tuition);
  assert.equal(edu.bankDebt, lawDipSpec.annualInstallment);
  for (let i = 0; i < Math.ceil(lawDipSpec.years); i++) {
    edu = ageUpYear(edu, fixedRng(0.5));
  }
  assert.equal(edu.activeCourse, null);
  assert.equal(edu.earnedQualifications.length, 1);

  // PhD MUST block student loan and underfunded personal cash
  const econPhdSpec = getCourseSpec('economics', 'phd');
  const phdLoanBlocked = enrollInCourse({ ...edu, bankBalance: econPhdSpec.tuition + 100000, actionPoints: 5 }, 'economics', 'phd', 'student_loan');
  assert.equal(phdLoanBlocked.activeCourse, null);
  assert.ok(phdLoanBlocked.logs[0].detail.toLowerCase().includes('strictly self-funded'));

  const phdPoorBlocked = enrollInCourse({ ...edu, bankBalance: econPhdSpec.tuition - 100, actionPoints: 5 }, 'economics', 'phd', 'cash');
  assert.equal(phdPoorBlocked.activeCourse, null);
  assert.ok(phdPoorBlocked.logs[0].detail.toLowerCase().includes('strictly self-funded'));

  // Fully self-funded PhD succeeds and grants Dr. prefix on graduation
  const startPhdCash = econPhdSpec.tuition + 50000;
  let phd = enrollInCourse({ ...edu, bankBalance: startPhdCash, actionPoints: 5 }, 'economics', 'phd', 'cash');
  assert.equal(phd.activeCourse?.totalYears, econPhdSpec.years);
  assert.equal(phd.activeCourse?.tuitionTotal, econPhdSpec.tuition);
  assert.ok(phd.bankBalance < startPhdCash);
  assert.equal(phd.activeCourse?.paidViaLoan, false);
  phd = {
    ...phd,
    activeCourse: { ...phd.activeCourse!, yearsRemaining: 1 },
  };
  phd = ageUpYear(phd, fixedRng(0.5));
  assert.equal(phd.hasDoctorate, true);
  assert.ok(phd.playerName.startsWith('Dr. '));
  assert.equal(phd.playerName.startsWith('Dr. Dr. '), false);
  assert.equal(phd.earnedQualifications.length, 2);

  // 2. Job Vacancy Board (10 rotating civilian openings: 3 none, 3 diploma, 3 degree, 1 phd + 2 Force tracks)
  const vacs = generateJobVacancies(2026, fixedRng(0.3));
  const civilianVacs = vacs.filter((v) => !v.forceBranch);
  assert.equal(civilianVacs.length, 10);
  assert.equal(vacs.filter((v) => !!v.forceBranch).length, 2);
  assert.equal(civilianVacs.filter((v) => v.requiredLevel === 'none').length, 3);
  assert.equal(civilianVacs.filter((v) => v.requiredLevel === 'diploma').length, 3);
  assert.equal(civilianVacs.filter((v) => v.requiredLevel === 'degree').length, 3);
  assert.equal(civilianVacs.filter((v) => v.requiredLevel === 'phd').length, 1);

  const phdVac = vacs.find((v) => v.requiredLevel === 'phd')!;
  const noQualState = { ...s, jobVacancies: vacs, actionPoints: 5 };
  const rejectCheck = evaluateVacancyEligibility(noQualState, phdVac);
  assert.equal(rejectCheck.eligible, false);
  assert.ok(rejectCheck.reasons.length >= 1);
  const rejectedRes = applyForVacancy(noQualState, phdVac.id, fixedRng(0.01));
  assert.equal(rejectedRes.hired, false);
  assert.ok(rejectedRes.message.includes('Rejected'));

  const eligibleEntry = vacs.find((v) => v.requiredLevel === 'none' && v.requiredExperienceYears === 0)!;
  const entryState = {
    ...s,
    jobVacancies: vacs,
    actionPoints: 5,
    stats: { ...s.stats, smarts: 80 },
  };
  const hiredRes = applyForVacancy(entryState, eligibleEntry.id, fixedRng(0.01));
  assert.equal(hiredRes.hired, true);
  assert.ok(hiredRes.state.job !== null);

  // 3. Party Membership Application Gate (strict 5-gate qualified applicant)
  assert.equal(isPartyMember(s, 'BNF'), false);
  const qualifiedApplicant = {
    ...s,
    actionPoints: 3,
    influence: 30,
    following: 450,
    degree: 'economics' as const,
    criminalRecord: [],
    crimeHeat: 0,
    sponsoredParties: { ...s.sponsoredParties, BNF: 6000 },
  };
  const baseOdds = evaluatePartyMembershipChance(qualifiedApplicant, 'BNF').chance;
  const sponsoredOdds = evaluatePartyMembershipChance(
    { ...qualifiedApplicant, sponsoredParties: { ...qualifiedApplicant.sponsoredParties, BNF: 60000 } },
    'BNF'
  ).chance;
  assert.ok(sponsoredOdds > baseOdds);

  const deferred = applyForPartyMembership(qualifiedApplicant, 'BNF', fixedRng(0.99));
  assert.equal(deferred.accepted, false);
  assert.equal(deferred.state.membershipCooldownUntilYear.BNF, s.year + 1);

  const approved = applyForPartyMembership(qualifiedApplicant, 'BNF', fixedRng(0.01));
  assert.equal(approved.accepted, true);
  assert.equal(approved.state.playerPartyId, 'BNF');
  assert.equal(isPartyMember(approved.state, 'BNF'), true);

  // 4. Party Property Request & Donate
  const richMember = { ...approved.state, bankBalance: 2000000, actionPoints: 5 };
  const donated = donatePartyPropertyAsset(richMember, 'bakkie');
  assert.ok(donated.partyAssets.BNF.bakkies > richMember.partyAssets.BNF.bakkies);
  assert.ok(donated.stats.loyalty > richMember.stats.loyalty);
  assert.ok(donated.eldersGoodwill > 0);
  assert.ok(donated.primaryBackingBonus > 0);

  const req = requestPartyPropertyAsset(donated, 'sedan', fixedRng(0.01));
  assert.equal(req.approved, true);
  assert.ok(req.state.homeWardTrust > donated.homeWardTrust);

  // 5. Ordinary Citizen Community Development (Music Show, Food/Medicine, Solar Borehole)
  let comm = { ...s, bankBalance: 100000, actionPoints: 5 };
  comm = performCommunityDevelopment(comm, 'music_show', fixedRng(0.5));
  comm = performCommunityDevelopment(comm, 'food_medicine', fixedRng(0.5));
  comm = performCommunityDevelopment(comm, 'borehole_solar', fixedRng(0.5));
  assert.equal(comm.communityDevProjects.musicShows, 1);
  assert.equal(comm.communityDevProjects.foodMedicineDrives, 1);
  assert.equal(comm.communityDevProjects.boreholesBuilt, 1);
  assert.ok(comm.homeWardTrust > s.homeWardTrust);
  assert.ok(comm.nameRecognition > s.nameRecognition);
});

test('position-based rivals, floor crossing stripping party role with media reactions, and role-based inbox filtering', () => {
  const base = createInitialGameState({
    playerName: 'Neo Kgosi',
    countryId: 'kalahari',
    partyId: 'BDP',
    rng: fixedRng(0.3),
  });

  // 1. Position-based rivals match exact position & locality
  const vdcRivals = syncRivalsForTier(base.rivals, 'BDP', 1, fixedRng(0.4), {
    homeWard: base.homeWard,
    homeVillage: base.homeVillage,
  });
  assert.ok(
    vdcRivals.every(
      (r) =>
        r.roleTitle.includes(base.homeWard) &&
        (r.roleTitle.toLowerCase().includes('vdc') ||
          r.roleTitle.toLowerCase().includes('committee'))
    )
  );

  const mpRivals = syncRivalsForTier(base.rivals, 'BDP', 3, fixedRng(0.4), {
    homeWard: base.homeWard,
    homeVillage: base.homeVillage,
  });
  assert.ok(mpRivals.every((r) => r.roleTitle.includes(base.homeVillage)));

  const wardRivals = syncRivalsForTier(base.rivals, 'BDP', 2, fixedRng(0.4), {
    homeWard: base.homeWard,
    homeVillage: base.homeVillage,
  });
  assert.ok(
    wardRivals.every(
      (r) =>
        r.roleTitle.includes(base.homeWard) ||
        r.roleTitle.toLowerCase().includes('ward')
    )
  );

  const minRivals = syncRivalsForTier(base.rivals, 'BDP', 4, fixedRng(0.4), {
    ministry: 'finance',
    playerPartyRole: 'treasurer',
  });
  assert.ok(
    minRivals.some(
      (r) =>
        r.roleTitle.toLowerCase().includes('finance') ||
        r.roleTitle.toLowerCase().includes('treasurer') ||
        r.roleTitle.toLowerCase().includes('cabinet')
    )
  );

  const presRivals = syncRivalsForTier(base.rivals, 'BDP', 6, fixedRng(0.4), {
    homeWard: base.homeWard,
    homeVillage: base.homeVillage,
  });
  assert.ok(
    presRivals.some(
      (r) =>
        r.roleTitle.toLowerCase().includes('president') ||
        r.roleTitle.toLowerCase().includes('opposition') ||
        r.roleTitle.toLowerCase().includes('heavyweight') ||
        r.roleTitle.toLowerCase().includes('contender')
    )
  );

  // 2. Floor crossing strips held party structure position, replaces with NPC, and fires Chronicle + WhatsApp reaction
  const treasState = claimPartyTreasurerRole(
    { ...base, influence: 80, partyMembershipYears: 2, stats: { ...base.stats, loyalty: 90, smarts: 85 }, actionPoints: 5 },
    fixedRng(0.1)
  );
  assert.equal(treasState.playerPartyRole, 'treasurer');
  assert.equal(treasState.partyStructures.BDP.find((sl) => sl.role === 'treasurer')?.isPlayer, true);
  const logsBefore = treasState.logs.length;
  const rumorsBefore = treasState.rumors.length;

  const crossed = switchParty(treasState, 'BNF', fixedRng(0.4));
  assert.equal(crossed.playerPartyId, 'BNF');
  assert.equal(crossed.playerPartyRole, null);
  assert.equal(crossed.partyStructures.BDP.find((sl) => sl.role === 'treasurer')?.isPlayer, false);
  assert.ok(crossed.partyStructures.BDP.find((sl) => sl.role === 'treasurer')?.holderName);
  assert.equal(crossed.partyMemberships.BNF, 'member');
  assert.ok(crossed.logs.length > logsBefore);
  assert.ok(crossed.rumors.length > rumorsBefore);
  assert.ok(crossed.unreadChronicle > 0);
  assert.ok(crossed.unreadWhatsApp > 0);

  // 3. Role-based inbox filtering blocks civic complaints for Ordinary Citizen & unlocks at Ward Councillor
  const mixedItems = [
    { id: 'g1', category: 'service' as const, location: 'Ward 1', title: 'Dry Borehole', description: 'Fix water', senderName: 'A', spawnedYear: 2026, isScam: false, verified: false, resolved: false, cost: 5000 },
    { id: 'g2', category: 'hardship' as const, location: 'Ward 1', title: 'Clinic Beds', description: 'Need beds', senderName: 'B', spawnedYear: 2026, isScam: false, verified: false, resolved: false, cost: 4000 },
    { id: 'g3', category: 'personal_favor' as const, location: 'Home', title: 'Wedding Loan', description: 'Cousin asks', senderName: 'C', spawnedYear: 2026, isScam: false, verified: false, resolved: false, cost: 1200 },
    { id: 'g4', category: 'job_request' as const, location: 'Yard', title: 'Driver Job', description: 'Need work', senderName: 'D', spawnedYear: 2026, isScam: false, verified: false, resolved: false, cost: 800 },
    { id: 'g5', category: 'party_sponsorship' as const, location: 'HQ', title: 'Rally Banners', description: 'Support us', senderName: 'E', spawnedYear: 2026, isScam: false, verified: false, resolved: false, cost: 3000, targetPartyId: 'BDP' as const },
  ];

  const poorCitizenFiltered = filterGrievancesForRole(
    { ...base, office: 0, enteredPolitics: false, bankBalance: 2000, companies: [], businesses: [] },
    mixedItems
  );
  assert.deepEqual(poorCitizenFiltered.map((g) => g.id), ['g3']);

  const richTycoonFiltered = filterGrievancesForRole(
    { ...base, office: 0, enteredPolitics: false, bankBalance: 50000, businesses: [{ id: 'biz_tuckshop', level: 1 }] },
    mixedItems
  );
  assert.deepEqual(richTycoonFiltered.map((g) => g.id), ['g3', 'g4', 'g5']);

  const councillorFiltered = filterGrievancesForRole(
    { ...base, office: 2, enteredPolitics: true, bankBalance: 5000, companies: [], businesses: [] },
    mixedItems
  );
  assert.ok(councillorFiltered.some((g) => g.category === 'service'));
  assert.ok(councillorFiltered.some((g) => g.category === 'hardship'));
  assert.equal(councillorFiltered.some((g) => g.category === 'job_request'), false);
});

test('salary cap <= P5k, zero-work company resale, lost tender removal, lawsuits, 9-role Congress, MP gate, duties/toppling, opposition leader, and inbox bribes', () => {
  // 1. Unqualified civilian vacancies strictly P1,800 - P5,000; qualified >= P8,000
  const vacs = generateJobVacancies(2026, fixedRng(0.99));
  for (const v of vacs.filter((x) => x.requiredLevel === 'none' && !x.forceBranch)) {
    assert.ok(v.annualSalary >= 1800 && v.annualSalary <= 5000);
  }
  for (const v of vacs.filter((x) => x.requiredLevel !== 'none')) {
    assert.ok(v.annualSalary >= 8000);
  }

  // 2. Startup >= P100k & zero-work resale strictly less than startup cost
  let s = createInitialGameState({
    playerName: 'Boikanyo',
    countryId: 'kalahari',
    partyId: 'BDP',
    rng: fixedRng(0.4),
  });
  s = { ...s, bankBalance: 250000, actionPoints: 5 };
  s = registerCompany(s, 'security', 'Delta Watch');
  assert.equal(s.bankBalance, 150000); // 250k - 100k
  const resale = getCompanyAssetValue(s.companies[0]);
  assert.equal(resale, 70000);
  assert.ok(resale < 100000);

  // 3. Lost tender stays visible as LOST & locked with winning rival + loss breakdown & blocks re-bid
  const tender = {
    id: 'tnd_sec_test',
    title: 'Guard Gate',
    tier: 'Small' as const,
    payout: 200000,
    costToExecute: 110000,
    requiredType: 'security' as const,
    minWorkers: 1,
    minReputation: 0,
    requiresTaxClearance: false,
    status: 'OPEN' as const,
    locked: false,
    winningRival: null,
    lossReason: null,
  };
  const readyFirm = { ...s, companies: [{ ...s.companies[0], reputation: 20 }], activeTenders: [tender] };
  const lostBid = resolveTenderBidAction({
    state: readyFirm,
    companyId: s.companies[0].id,
    tenderId: tender.id,
    method: 'honest',
    rng: fixedRng(0.95),
  });
  assert.equal(lostBid.outcome.blocked, false);
  assert.equal(lostBid.outcome.won, false);
  assert.ok((lostBid.outcome.winChance ?? 0) >= 10 && (lostBid.outcome.winChance ?? 0) <= 22);
  const closedCard = lostBid.state.activeTenders.find((t) => t.id === tender.id);
  assert.ok(closedCard);
  assert.equal(closedCard?.status, 'LOST');
  assert.equal(closedCard?.locked, true);
  assert.equal(closedCard?.closedLost, true);
  assert.ok((closedCard?.winningRival ?? '').length > 3);
  assert.ok((closedCard?.lossReason ?? '').length > 10);
  assert.ok(closedCard?.lossBreakdown);
  assert.ok((lostBid.state.closedTenderIds ?? []).includes(tender.id));

  // 4. Business Lawsuit resolution (settle & ignore)
  const sued = {
    ...s,
    businessLawsuit: {
      id: 'law_1',
      companyId: s.companies[0].id,
      companyName: s.companies[0].name,
      kind: 'injured_worker' as const,
      title: 'Injured Worker Claim',
      description: 'Claim filed.',
      claimAmount: 40000,
      settlementAmount: 22000,
      lawyerFee: 8000,
      spawnedYear: 2026,
    },
  };
  const settled = resolveBusinessLawsuit(sued, 'settle');
  assert.equal(settled.businessLawsuit, null);
  assert.equal(settled.bankBalance, sued.bankBalance - 22000);

  const ignored = resolveBusinessLawsuit(sued, 'ignore');
  assert.ok(ignored.auditFreezeYears >= 2);
  assert.ok((ignored.companies[0].unpaidDebts ?? 0) === 40000);

  // 5. Parliament Party-Structure Gate & 9-Role ordering
  assert.equal(PARTY_ROLE_REQUIREMENTS[0].role, 'additional_member');
  assert.equal(PARTY_ROLE_REQUIREMENTS[PARTY_ROLE_REQUIREMENTS.length - 1].role, 'leader');
  assert.equal(canContestParliamentSeat({ ...s, playerPartyId: 'BDP', playerPartyRole: null, isPartyLeader: false }).allowed, false);
  assert.equal(canContestParliamentSeat({ ...s, playerPartyId: 'IND', playerPartyRole: null, isPartyLeader: false }).allowed, true);

  // Win Additional Member (easiest), unlock Parliament, complete duty & test toppling
  const amWon = runForPartyRole(
    { ...s, actionPoints: 5, stats: { ...s.stats, loyalty: 45, approval: 55 }, influence: 20 },
    'additional_member',
    fixedRng(0.05)
  );
  assert.equal(amWon.playerPartyRole, 'additional_member');
  assert.equal(canContestParliamentSeat(amWon).allowed, true);

  const afterDuty = performPartyRoleDuty(amWon, 'am_grassroots', fixedRng(0.5));
  assert.ok((afterDuty.partyConfidence ?? 0) > (amWon.partyConfidence ?? 0));
  assert.ok(afterDuty.stats.loyalty > amWon.stats.loyalty);

  // Annual donation loyalty cap <= +3/yr
  let don: import('../types/game').GameState = { ...s, bankBalance: 2000000, actionPoints: 5, partyCashLoyaltyYear: s.year, partyCashLoyaltyGained: 0 };
  const startLoy = don.stats.loyalty;
  don = donatePartyPropertyAsset(don, 'regional_office');
  don = donatePartyPropertyAsset(don, 'rally_ground');
  don = donatePartyPropertyAsset(don, 'bakkie');
  assert.ok(don.stats.loyalty - startLoy <= 3);

  // 6. Strict Leader of the Opposition rule
  const oppBiggest = {
    ...s,
    playerPartyId: 'BNF' as const,
    isPartyLeader: true,
    playerPartyRole: 'leader' as const,
    stateMetrics: {
      ...s.stateMetrics,
      rulingPartyId: 'BDP' as const,
      partySeats: { BDP: 50, BNF: 25, BCP: 15, AP: 8, IND: 2, CUSTOM: 0 },
    },
  };
  assert.equal(isPlayerLeaderOfOpposition(oppBiggest), true);
  assert.equal(isPlayerLeaderOfOpposition({ ...oppBiggest, isPartyLeader: false, playerPartyRole: 'treasurer' }), false);
  assert.equal(isPlayerLeaderOfOpposition({ ...oppBiggest, playerPartyId: 'BCP' }), false);

  // 7. Parliamentary Bribe Offer in Inbox (Accept / Refuse / Report to DCEC)
  const mpState = {
    ...s,
    office: 3 as const,
    actionPoints: 5,
    grievances: [
      {
        id: 'b_test',
        category: 'bribe_offer' as const,
        senderName: 'Mr Fixer',
        location: 'Parliament',
        title: 'Road Tender Kickback',
        description: 'Push tender for cash.',
        cost: 0,
        bribeAmount: 250000,
        isScam: false,
        verified: false,
        resolved: false,
        spawnedYear: 2026,
      },
    ],
  };
  assert.equal(filterGrievancesForRole({ ...mpState, office: 0 }).length, 0);
  assert.equal(filterGrievancesForRole(mpState).length, 1);

  const reported = resolveGrievance(mpState, 'b_test', 'report_bribe', fixedRng(0.5));
  assert.ok(reported.stats.integrity > mpState.stats.integrity);
  assert.ok(reported.stats.approval > mpState.stats.approval);
});

test('multi-year tenders, tender-backed loans, shifts/strikes, 10-role Congress primaries, defeat penalties, manifesto lock & growth duties', () => {
  const seqRng = (values: number[]) => {
    let i = 0;
    return () => values[i++ % values.length];
  };

  let s = createInitialGameState({
    playerName: 'Boitumelo Kgosi',
    countryId: 'kalahari',
    partyId: 'BDP',
    rng: fixedRng(0.4),
  });
  s = { ...s, bankBalance: 10_000_000, actionPoints: 10, maxActionPoints: 10 };

  // 1. Register construction firm & stock crew/equipment for Mega tender
  const mega = TENDER_POOL.find((t) => (t.durationYears ?? 1) >= 4 && t.requiredType === 'construction')
    ?? TENDER_POOL.find((t) => (t.durationYears ?? 1) >= 4)!;
  assert.ok((mega.durationYears ?? 1) >= 4);
  s = registerCompany(s, mega.requiredType, 'Kalahari Roads');
  const compId = s.companies[0].id;
  if (mega.requiredRoles) {
    for (const [role, qty] of Object.entries(mega.requiredRoles)) {
      const current = s.companies[0].workers[role as import('../types/game').WorkerRole] || 0;
      if ((qty ?? 0) > current) {
        s = hireWorker(s, compId, role as import('../types/game').WorkerRole, (qty ?? 0) - current);
      }
    }
  }
  const currentTotal = Object.values(s.companies[0].workers).reduce((sum, n) => sum + (n || 0), 0);
  if (currentTotal < mega.minWorkers) {
    s = hireWorker(s, compId, 'labourers', mega.minWorkers - currentTotal);
  }
  if (mega.requiredEquipment) {
    for (const [eqId, qty] of Object.entries(mega.requiredEquipment)) {
      const owned = s.companies[0].equipment[eqId as import('../types/game').EquipmentId] || 0;
      for (let q = owned; q < (qty ?? 0); q++) {
        s = buyCompanyEquipment(s, compId, eqId as import('../types/game').EquipmentId);
      }
    }
  }
  s = {
    ...s,
    companies: s.companies.map((c) => ({ ...c, reputation: Math.max(c.reputation, mega.minReputation) })),
    activeTenders: [mega, ...s.activeTenders.slice(1)],
  };
  const balBeforeWin = s.bankBalance;
  const bidWon = resolveTenderBidAction({
    state: s,
    companyId: compId,
    tenderId: mega.id,
    method: 'honest',
    rng: seqRng([0.05, 0.99]),
  });
  assert.equal(bidWon.outcome.won, true);
  // Strict Payout Rule: NO full upfront payout!
  assert.equal(bidWon.state.bankBalance, balBeforeWin);
  assert.equal(bidWon.state.pendingTenders.length, 1);
  const contract = bidWon.state.pendingTenders[0];
  assert.equal(contract.payoutReceived, 0);
  assert.ok((contract.durationYears ?? 1) >= 4);

  // 2. Tender-Backed Bank Loan (40%-65% of remaining value)
  const ev = evaluateTenderFinancing(bidWon.state, contract.id, 100000);
  assert.ok(ev.advanceRatePct >= 40 && ev.advanceRatePct <= 65);
  assert.equal(ev.approved, true);
  const withLoan = takeTenderBackedLoan(bidWon.state, contract.id, 100000);
  assert.equal(withLoan.bankBalance, bidWon.state.bankBalance + 100000);
  assert.equal(withLoan.pendingTenders[0].tenderLoanDebt, 100000);

  // 3. Overtime Crunch & Below-Min wages spike fatigue & tank morale -> Worker Strike
  let ops = updateTenderOperations(withLoan, contract.id, { shiftSchedule: 'overtime' }).state;
  ops = updateTenderOperations(ops, contract.id, { wageLevel: 'below' }).state;
  assert.equal(ops.pendingTenders[0].shiftSchedule, 'overtime');
  assert.equal(ops.pendingTenders[0].wageLevel, 'below');
  // Annual turn triggers milestone (not full payout) + pushes fatigue/morale into strike after 2nd crunch year
  ops = ageUpYear(ops, fixedRng(0.95));
  assert.ok((ops.pendingTenders[0].payoutReceived ?? 0) > 0);
  assert.ok((ops.pendingTenders[0].payoutReceived ?? 0) < contract.payout);
  const mileInfo = getNextTenderMilestoneInfo(ops.pendingTenders[0]);
  assert.ok(mileInfo.label.length > 0);

  // Push fatigue high and verify strike halts contract, then resolve via rotate_crew
  ops = {
    ...ops,
    bankBalance: 5_000_000,
    pendingTenders: ops.pendingTenders.map((p) => ({ ...p, fatigue: 86, morale: 25 })),
  };
  ops = ageUpYear(ops, fixedRng(0.95));
  assert.equal(ops.pendingTenders[0].strikeActive, true);
  assert.equal(ops.pendingTenders[0].status, 'Strike Halted');

  const resolvedStrike = resolveTenderStrike({ ...ops, bankBalance: Math.max(ops.bankBalance, 50000) }, ops.pendingTenders[0].id, 'rotate_crew', fixedRng(0.5));
  assert.equal(resolvedStrike.pendingTenders[0].strikeActive, false);
  assert.equal(resolvedStrike.pendingTenders[0].shiftRotation, true);

  // 4. Party Role Primaries (all 10 roles incl. Vice President & Party President) + Severe Top-Tier Loss Penalty
  const seniorMember: import('../types/game').GameState = {
    ...s,
    office: 3,
    playerPartyId: 'BDP',
    partyMemberships: { ...s.partyMemberships, BDP: 'member' },
    partyMembershipYears: 5,
    influence: 80,
    actionPoints: 5,
    stats: { ...s.stats, loyalty: 90, approval: 70, smarts: 80 },
    unreadChronicle: 0,
  };
  const blockedLow = launchPartyRolePrimary(
    { ...seniorMember, stats: { ...seniorMember.stats, loyalty: 30 } },
    'leader',
    fixedRng(0.5)
  );
  assert.equal(blockedLow.ok, false);
  assert.ok(blockedLow.message.includes('Loyalty'));

  const launchedPres = launchPartyRolePrimary(seniorMember, 'leader', fixedRng(0.5));
  assert.equal(launchedPres.ok, true);
  assert.equal(launchedPres.state.activeModal.type, 'primary_election');
  if (launchedPres.state.activeModal.type === 'primary_election') {
    assert.equal(launchedPres.state.activeModal.primary.kind, 'party_role');
    assert.equal(launchedPres.state.activeModal.primary.targetRole, 'leader');

    // Losing Party President challenge slashes Loyalty -25% to -45% & prints Chronicle coup headline!
    const crushed = resolvePrimaryBallot(
      launchedPres.state,
      {
        ...launchedPres.state.activeModal.primary,
        candidates: launchedPres.state.activeModal.primary.candidates.map((c) => ({
          ...c,
          strength: c.isPlayer ? 5 : 95,
        })),
      },
      fixedRng(0.5)
    );
    const loyLost = seniorMember.stats.loyalty - crushed.stats.loyalty;
    assert.ok(loyLost >= 25 && loyLost <= 45);
    assert.ok(crushed.logs.some((l) => l.headline.includes('Failed Palace Coup')));
  }

  // Winning Vice President unlocks Manifesto + Growth Duties increase members/treasury/branches
  const launchedVp = launchPartyRolePrimary(seniorMember, 'vice_president', fixedRng(0.5));
  assert.equal(launchedVp.ok, true);
  if (launchedVp.state.activeModal.type === 'primary_election') {
    const wonVp = resolvePrimaryBallot(
      launchedVp.state,
      {
        ...launchedVp.state.activeModal.primary,
        candidates: launchedVp.state.activeModal.primary.candidates.map((c) => ({
          ...c,
          strength: c.isPlayer ? 99 : 5,
        })),
      },
      fixedRng(0.5)
    );
    assert.equal(wonVp.playerPartyRole, 'vice_president');
    assert.equal(canEditPartyManifesto(wonVp), true);
    assert.equal(canEditPartyManifesto({ ...wonVp, playerPartyRole: 'treasurer', isPartyLeader: false }), false);

    const membersBefore = wonVp.partyAssets.BDP.partyMembersCount ?? 0;
    const treasBefore = wonVp.partyAssets.BDP.partyTreasury;
    const branchesBefore = wonVp.partyAssets.BDP.partyBranchesCount ?? 0;
    const afterGrowth = performPartyRoleDuty(wonVp, 'vp_diplomacy', fixedRng(0.5));
    assert.ok((afterGrowth.partyAssets.BDP.partyMembersCount ?? 0) > membersBefore);
    assert.ok(afterGrowth.partyAssets.BDP.partyTreasury > treasBefore);
    assert.ok((afterGrowth.partyAssets.BDP.partyBranchesCount ?? 0) > branchesBefore);
  }
});

test('lost tenders remain visible as LOST & locked with breakdown until next year full purge, and Tender Luck Muti rolls scam/backfire/luck', () => {
  let s = createInitialGameState({
    playerName: 'Naledi Molefe',
    countryId: 'kalahari',
    partyId: 'BDP',
    rng: fixedRng(0.3),
  });
  s = { ...s, bankBalance: 600000, actionPoints: 6, maxActionPoints: 6, halfYear: 0 };
  s = registerCompany(s, 'security', 'Naledi Guards');
  const compId = s.companies[0].id;
  s = hireWorker(s, compId, 'security_guards', 6);
  s = buyCompanyEquipment(s, compId, 'patrol_bakkie');

  const testTender = {
    id: 'tnd_lost_vis',
    templateId: 'tnd_warehouse_rapid',
    title: 'Council Depot Gate Guarding',
    tier: 'Small' as const,
    payout: 240000,
    costToExecute: 130000,
    requiredType: 'security' as const,
    minWorkers: 4,
    minReputation: 0,
    requiresTaxClearance: false,
    status: 'OPEN' as const,
    locked: false,
    winningRival: null,
    lossReason: null,
  };
  const openTender2 = {
    ...testTender,
    id: 'tnd_second_open',
    templateId: 'tnd_courthouse_screening',
    title: 'Water Pump Station Guarding',
  };
  s = {
    ...s,
    companies: s.companies.map((c) => ({ ...c, reputation: 25 })),
    activeTenders: [testTender, openTender2],
  };

  // 1. Lose bid -> stays visible with status='LOST', locked=true, winningRival & lossBreakdown; re-bid blocked
  const lostRes = resolveTenderBidAction({
    state: s,
    companyId: compId,
    tenderId: testTender.id,
    method: 'honest',
    rng: fixedRng(0.95),
  });
  assert.equal(lostRes.outcome.won, false);
  const kept = lostRes.state.activeTenders.find((t) => t.id === testTender.id);
  assert.ok(kept);
  assert.equal(kept?.status, 'LOST');
  assert.equal(kept?.locked, true);
  assert.equal(kept?.closedLost, true);
  assert.ok((kept?.winningRival ?? '').length > 4);
  assert.ok((kept?.lossReason ?? '').length > 10);
  assert.ok(kept?.lossBreakdown);

  const rebid = resolveTenderBidAction({
    state: lostRes.state,
    companyId: compId,
    tenderId: testTender.id,
    method: 'honest',
    rng: fixedRng(0.01),
  });
  assert.equal(rebid.outcome.blocked, true);

  // 2. Half-year H1 -> H2 stays in the SAME year, keeping LOST visible; Next Year purges ALL LOST tenders & generates fresh unique OPEN tenders!
  const h2 = advanceHalfYear(lostRes.state, fixedRng(0.5));
  assert.equal(h2.halfYear, 1);
  assert.equal(h2.activeTenders.find((t) => t.id === testTender.id)?.status, 'LOST');

  const nextYear = advanceHalfYear(h2, fixedRng(0.5));
  assert.equal(nextYear.year, lostRes.state.year + 1);
  assert.equal(nextYear.activeTenders.some((t) => t.id === testTender.id), false);
  assert.equal(nextYear.activeTenders.length, 7);
  assert.equal(nextYear.closedTenderIds?.length ?? 0, 0);
  assert.equal(
    nextYear.activeTenders.every(
      (t) =>
        t.status === 'OPEN' &&
        !t.locked &&
        t.winningRival === null &&
        t.lossReason === null &&
        !t.closedLost &&
        t.id !== testTender.id
    ),
    true
  );

  // 3. Traditional Doctor Tender Luck Muti: cost P5,000-P25,000 + 75% scam / 15% backfire / 10% luck
  const mutiCost = getMutiOptionCost(s, 'tender_luck');
  assert.ok(mutiCost >= 5000 && mutiCost <= 25000);

  // ~75% Scam (roll = 0.25) -> 0% bonus, active status badge on, no scandal
  const scam = consultTraditionalDoctor(s, 'tender_luck', fixedRng(0.25));
  assert.equal(scam.outcome.worked, false);
  assert.equal(scam.outcome.exposed, false);
  assert.equal(scam.state.tenderMutiActive, true);
  assert.equal(scam.state.tenderMutiBonus, 0);
  assert.ok(scam.outcome.summary.toLowerCase().includes('river water'));

  // ~15% Backfire (roll = 0.80) -> Integrity/Approval/Rep hit + Chronicle gossip
  const backfire = consultTraditionalDoctor(s, 'tender_luck', fixedRng(0.8));
  assert.equal(backfire.outcome.worked, false);
  assert.equal(backfire.outcome.exposed, true);
  assert.ok(backfire.state.stats.integrity < s.stats.integrity);
  assert.ok(backfire.state.logs.some((l) => l.headline.includes('Bidding War Turns Mystical')));

  // ~10% Tiny Luck Bump (roll = 0.94) -> +5% to +8% boost, then clears immediately after next bid!
  const lucky = consultTraditionalDoctor(s, 'tender_luck', fixedRng(0.94));
  assert.equal(lucky.outcome.worked, true);
  assert.equal(lucky.state.tenderMutiActive, true);
  assert.ok((lucky.state.tenderMutiBonus ?? 0) >= 0.05 && (lucky.state.tenderMutiBonus ?? 0) <= 0.08);

  const afterNextBid = resolveTenderBidAction({
    state: lucky.state,
    companyId: compId,
    tenderId: openTender2.id,
    method: 'honest',
    rng: fixedRng(0.95),
  });
  assert.equal(afterNextBid.state.tenderMutiActive, false);
  assert.equal(afterNextBid.state.tenderMutiBonus, 0);
});

test('company-specific staff & equipment filtering, cross-sector hire/buy blocking, strict specialist tender checklists, and zero back-to-back repeat tenders', () => {
  // 1. Company-specific staff & equipment catalogs
  const secRoles = getWorkerRolesForSector('security').map((r) => r.id);
  const conRoles = getWorkerRolesForSector('construction').map((r) => r.id);
  assert.ok(secRoles.includes('security_guards') && secRoles.includes('armed_response') && secRoles.includes('cctv_techs'));
  assert.equal(secRoles.includes('builders'), false);
  assert.equal(secRoles.includes('heavy_drivers'), false);
  assert.ok(conRoles.includes('builders') && conRoles.includes('site_foremen') && conRoles.includes('electricians'));
  assert.equal(conRoles.includes('security_guards'), false);

  const secEquip = getEquipmentForSector('security').map((e) => e.id);
  const farmEquip = getEquipmentForSector('farming').map((e) => e.id);
  assert.ok(secEquip.includes('armoured_van') && secEquip.includes('cctv_kits'));
  assert.equal(secEquip.includes('combine_harvester'), false);
  assert.ok(farmEquip.includes('tractor') && farmEquip.includes('irrigation_pivot'));

  // 2. Cross-sector hire/buy blocked
  let s = createInitialGameState({
    playerName: 'Kgosi Sec',
    countryId: 'kalahari',
    partyId: 'BDP',
    rng: fixedRng(0.3),
  });
  s = { ...s, bankBalance: 2_000_000, actionPoints: 10, maxActionPoints: 10 };
  s = registerCompany(s, 'security', 'Lionheart Guarding');
  const secId = s.companies[0].id;
  const beforeCrossHire = s;
  assert.equal(hireWorker(beforeCrossHire, secId, 'builders', 1), beforeCrossHire);
  assert.equal(buyCompanyEquipment(beforeCrossHire, secId, 'grader'), beforeCrossHire);

  // 3. Strict sector & specialist checklist validation (Border CCTV + Rural Electrification)
  const borderCctv = TENDER_POOL.find((t) => t.id === 'tnd_border_cctv')!;
  const ruralElec = TENDER_POOL.find((t) => t.id === 'tnd_rural_electrification')!;

  const wrongSectorCheck = checkTenderEligibility(s.companies[0], ruralElec, {
    rulingPartyId: 'BDP',
  });
  assert.equal(wrongSectorCheck.eligible, false);
  assert.equal(wrongSectorCheck.canBypassWithSponsor, false);
  assert.equal(wrongSectorCheck.checklist.find((c) => c.label === 'Company Sector')?.met, false);

  const cctvIncomplete = checkTenderEligibility(s.companies[0], borderCctv, {
    rulingPartyId: 'BDP',
  });
  assert.equal(cctvIncomplete.eligible, false);
  assert.equal(cctvIncomplete.checklist.find((c) => c.label === 'Company Sector')?.met, true);
  assert.equal(cctvIncomplete.checklist.find((c) => c.label === 'CCTV / Alarm Technicians')?.met, false);

  // Equip security firm with exact specialists & gear for Border CCTV -> checklist turns 100% green!
  s = hireWorker(s, secId, 'cctv_techs', 3);
  s = hireWorker(s, secId, 'control_operators', 1);
  s = hireWorker(s, secId, 'security_guards', 1);
  s = buyCompanyEquipment(s, secId, 'cctv_kits');
  s = buyCompanyEquipment(s, secId, 'cctv_kits');
  s = buyCompanyEquipment(s, secId, 'cctv_kits');
  s = buyCompanyEquipment(s, secId, 'patrol_bakkie');
  s = { ...s, companies: s.companies.map((c) => ({ ...c, reputation: 40 })) };

  const cctvReady = checkTenderEligibility(s.companies[0], borderCctv, {
    rulingPartyId: 'BDP',
  });
  assert.equal(cctvReady.eligible, true);
  assert.equal(cctvReady.checklist.every((c) => c.met), true);

  // 4. Zero back-to-back repeat tenders across consecutive years
  const yr1 = getActiveTenders(TENDER_POOL, fixedRng(0.41), { year: 2026 });
  const yr1Templates = yr1.map((t) => t.templateId!);
  const yr2 = getActiveTenders(TENDER_POOL, fixedRng(0.41), {
    year: 2027,
    excludeTemplateIds: yr1Templates,
  });
  const yr2Templates = new Set(yr2.map((t) => t.templateId!));
  assert.equal(yr1Templates.some((tid) => yr2Templates.has(tid)), false);
  assert.equal(yr1.some((t1) => yr2.some((t2) => t1.id === t2.id)), false);
});

test('strict P0 living bills, 67-seat Botswana Parliament (61+6), sitting-MP Cabinet guard, 4y/8y cycles, Cabinet lobby, DIS ops & living scandals', () => {
  // 1. Strict Asset-Based Upkeep & Zero Phantom Debt for 18yo Citizen owning nothing
  const start = createInitialGameState({
    playerName: 'Kabo Modise',
    countryId: 'kalahari',
    partyId: 'BDP',
    startingPath: 'education',
    rng: fixedRng(0.5),
  });
  assert.equal(start.bankBalance, 5000);
  assert.equal(start.bankDebt, 0);
  assert.equal(start.nextPrimaryYear, 2030);
  assert.equal(start.nextGeneralElectionYear, 2034);

  const after1Yr = ageUpYear(start, fixedRng(0.92));
  assert.equal(after1Yr.bankDebt, 0);
  assert.equal(after1Yr.bankBalance, 4850);

  // 2. Botswana Parliament 67-seat math (61 Elected + 6 Specially Elected, Majority 34)
  const seatValues = Object.values(start.stateMetrics.partySeats) as number[];
  const totalSeats = seatValues.reduce((a, b) => a + b, 0);
  assert.equal(totalSeats, TOTAL_PARLIAMENT_SEATS);
  assert.equal(PARLIAMENT_ELECTED_SEATS + SPECIALLY_ELECTED_SEATS, 67);
  assert.equal(PARLIAMENT_MAJORITY_SEATS, 34);

  const leadership = getParliamentLeadershipInfo(start);
  assert.equal(leadership.rulingPartyId, 'BDP');
  assert.ok(leadership.presidentName.length > 0);
  assert.equal(leadership.officialOppositionPartyId, 'BNF');
  assert.ok(leadership.leaderOfOppositionName.length > 0);

  // 3. Sitting-MP Guard for Cabinet Minister slots (non-MP General blocked from Finance)
  const presState: import('../types/game').GameState = {
    ...start,
    office: 6,
    route: 'ruling',
    isPartyLeader: true,
    enteredPolitics: true,
    bankBalance: 250000,
    actionPoints: 5,
    maxActionPoints: 5,
    personnel: start.personnel.map((p, idx) =>
      idx === 0
        ? { ...p, role: 'General', portfolio: 'None' }
        : idx === 1
        ? { ...p, role: 'MP', portfolio: 'None' }
        : p
    ),
  };
  const generalId = presState.personnel[0].id;
  const mpId = presState.personnel[1].id;
  const blockedCabinet = appointNpcToPortfolio(presState, generalId, 'Finance');
  assert.equal(blockedCabinet.personnel[0].portfolio, 'None');
  assert.ok(blockedCabinet.logs[0].headline.includes('Constitutional Block'));
  const allowedCabinet = appointNpcToPortfolio(presState, mpId, 'Finance');
  assert.equal(allowedCabinet.personnel[1].portfolio, 'Finance');

  // 4. Hardened Ruling MP Poaching fails easily when low influence, succeeds when well-backed
  const weakPoacher: import('../types/game').GameState = {
    ...start,
    office: 3,
    route: 'opposition',
    playerPartyId: 'BNF',
    isPartyLeader: true,
    enteredPolitics: true,
    influence: 25,
    bankBalance: 200000,
    actionPoints: 4,
    personnel: start.personnel.map((p) =>
      p.id === 'npc_ruling_test' || p.partyId === 'BDP'
        ? { ...p, role: 'MP', partyId: 'BDP', loyalty: 75, integrity: 75 }
        : p
    ),
  };
  const targetRulingMp = weakPoacher.personnel.find((p) => p.partyId === 'BDP' && p.role === 'MP')!;
  const failedPoach = poachMpForParty(weakPoacher, targetRulingMp.id, fixedRng(0.4));
  assert.equal(failedPoach.personnel.find((p) => p.id === targetRulingMp.id)?.partyId, 'BDP');

  // 5. 8-Year General Election Night Tally (61 Elected + 6 Specially Elected = 67)
  const tally = createGeneralElectionTally(presState, fixedRng(0.45));
  const tallySum = (Object.values(tally.finalSeats) as number[]).reduce((a, b) => a + b, 0);
  assert.equal(tallySum, 67);
  const specSum = (Object.values(tally.speciallyElectedSplit) as number[]).reduce((a, b) => a + b, 0);
  assert.equal(specSum, 6);
  const revealed = stepRevealElectionTally(tally, true);
  assert.equal(revealed.finalized, true);
  const afterElec = finalizeGeneralElectionTally(presState, revealed, fixedRng(0.5));
  assert.equal(afterElec.nextGeneralElectionYear, 2034 + 8);
  assert.equal(
    (Object.values(afterElec.stateMetrics.partySeats) as number[]).reduce((a, b) => a + b, 0),
    67
  );

  // 6. MP Lobbying for Cabinet Ministry with earnedQualifications advantage
  const qualifiedMp: import('../types/game').GameState = {
    ...start,
    office: 3,
    route: 'ruling',
    enteredPolitics: true,
    actionPoints: 3,
    stats: { ...start.stats, loyalty: 70, approval: 66 },
    influence: 60,
    earnedQualifications: [
      {
        id: 'qual_econ_deg',
        fieldId: 'economics',
        fieldLabel: 'Economics',
        level: 'degree',
        title: 'B.A. Economics',
        completedYear: 2029,
      },
    ],
  };
  const unqualifiedMp = { ...qualifiedMp, earnedQualifications: [], degree: null };
  const qEval = evaluateCabinetLobby(qualifiedMp, 'finance');
  const uEval = evaluateCabinetLobby(unqualifiedMp, 'finance');
  assert.equal(qEval.qualified, true);
  assert.equal(uEval.qualified, false);
  assert.ok(qEval.chancePct > uEval.chancePct + 30);

  const lobbiedSuccess = lobbyForCabinetMinistry(qualifiedMp, 'finance', fixedRng(0.1));
  assert.equal(lobbiedSuccess.office, 4);
  assert.equal(lobbiedSuccess.ministry, 'finance');
  assert.equal(lobbiedSuccess.ministerQualified, true);

  // 7. Presidential DIS Covert Ops & Crowd Control + Living Political Scandals
  const afterWiretap = performDisOperation(presState, 'wiretap_rival', undefined, fixedRng(0.8));
  assert.ok(afterWiretap.crimeHeat > presState.crimeHeat);

  const afterElimExpose = performDisOperation(presState, 'eliminate_threat', mpId, fixedRng(0.1));
  assert.equal(afterElimExpose.activeModal.type, 'protest_crisis');
  if (afterElimExpose.activeModal.type === 'protest_crisis') {
    const afterDialogue = resolveProtestCrisis(
      afterElimExpose,
      afterElimExpose.activeModal.crisis,
      'dialogue',
      fixedRng(0.5)
    );
    assert.equal(afterDialogue.activeModal.type, 'none');
    assert.ok(afterDialogue.stats.approval > afterElimExpose.stats.approval);
  }

  const scandal = maybeCreatePoliticalScandal(qualifiedMp, fixedRng(0.2));
  assert.ok(scandal !== null);
  if (scandal) {
    const apologized = resolvePoliticalScandal(qualifiedMp, scandal, 'apologize', fixedRng(0.5));
    assert.equal(apologized.stats.integrity, qualifiedMp.stats.integrity + 3);
  }
});

test('strict P0 free income, P150 basic living upkeep, rent eviction, interactive workplace actions/events, and revolving-door perks', () => {
  const start = createInitialGameState({
    playerName: 'Lesego Dube',
    countryId: 'kalahari',
    homeVillageId: 's_gaborone',
    partyId: 'BDP',
    startingPath: 'education',
    rng: fixedRng(0.5),
  });

  // 1. Broke citizen in Family Yard: P0 income, P0 charged, zero debt
  const broke = { ...start, bankBalance: 0, bankDebt: 0, isRentingHouse: false };
  const afterBrokeYear = ageUpYear(broke, fixedRng(0.95));
  assert.equal(afterBrokeYear.bankBalance, 0);
  assert.equal(afterBrokeYear.bankDebt, 0);
  assert.ok(
    afterBrokeYear.logs.some((l) => l.headline.includes('Unemployed (Family Yard): P0 income, P0 charged'))
  );

  // Small cash <= 150 stops cleanly at P0 without debt
  const lowCash = { ...start, bankBalance: 90, bankDebt: 0, isRentingHouse: false };
  const afterLowYear = ageUpYear(lowCash, fixedRng(0.95));
  assert.equal(afterLowYear.bankBalance, 0);
  assert.equal(afterLowYear.bankDebt, 0);

  // 2. Renting house charges P3,600 even if broke, creating debt & eviction after 2 years
  const renterBroke = toggleRentHouse({ ...start, bankBalance: 0, bankDebt: 0 });
  assert.equal(renterBroke.isRentingHouse, true);
  const rentYr1 = ageUpYear(renterBroke, fixedRng(0.95));
  assert.equal(rentYr1.bankBalance, 0);
  assert.equal(rentYr1.bankDebt, 3600);
  assert.equal(rentYr1.rentArrears, 1);
  assert.equal(new Set(rentYr1.logs.map((l) => l.id)).size, rentYr1.logs.length);
  const rentYr2 = ageUpYear(rentYr1, fixedRng(0.95));
  assert.equal(rentYr2.isRentingHouse, false);
  assert.equal(rentYr2.rentArrears, 0);
  assert.equal(new Set(rentYr2.logs.map((l) => l.id)).size, rentYr2.logs.length);

  // 3. Interactive At Work actions (all 7)
  let worker: import('../types/game').GameState = {
    ...start,
    bankBalance: 25000,
    actionPoints: 3,
    job: {
      id: 'vac_site_eng',
      title: 'Site Engineer',
      employer: 'Kalahari Roads Dept',
      sector: 'Construction',
      field: 'engineering',
      salary: 28000,
      level: 1,
      years: 0,
      maxLevel: 4,
      performance: 62,
      bossApproval: 66,
      stress: 25,
      coworkerRespect: 64,
    },
  };

  const wHard = performWorkAction(worker, 'work_hard');
  assert.ok(wHard.state.job!.performance > 62);
  assert.ok(wHard.state.job!.stress! > 25);

  const wCruise = performWorkAction(wHard.state, 'cruise');
  assert.ok(wCruise.state.job!.stress! < wHard.state.job!.stress!);
  assert.ok(wCruise.state.job!.bossApproval < wHard.state.job!.bossApproval);

  const wSuckUp = performWorkAction(wCruise.state, 'suck_up', fixedRng(0.2));
  assert.ok(wSuckUp.state.job!.bossApproval > wCruise.state.job!.bossApproval);
  assert.ok(wSuckUp.state.job!.coworkerRespect! < 64);

  const wUpskill = performWorkAction({ ...wSuckUp.state, actionPoints: 3 }, 'upskill');
  assert.equal(wUpskill.state.sectorExperienceYears?.Construction, 1);
  assert.ok(wUpskill.state.job!.performance > wSuckUp.state.job!.performance);

  const wRaise = performWorkAction(
    {
      ...wUpskill.state,
      actionPoints: 3,
      job: { ...wUpskill.state.job!, performance: 78, bossApproval: 70 },
    },
    'ask_raise',
    fixedRng(0.1)
  );
  assert.ok(wRaise.state.job!.salary > 28000);

  const wWhistle = performWorkAction({ ...wRaise.state, actionPoints: 3 }, 'whistleblow', fixedRng(0.95));
  assert.ok(wWhistle.state.stats.integrity > wRaise.state.stats.integrity);

  const wSkimCaught = performWorkAction(
    { ...wRaise.state, actionPoints: 3 },
    'skim_funds',
    fixedRng(0.01)
  );
  assert.equal(wSkimCaught.state.job, null);
  assert.equal(wSkimCaught.state.bannedFromGovJobs, true);
  assert.ok(wSkimCaught.state.criminalRecord.includes('Workplace Embezzlement'));

  // 4. Banned from Government vacancies check
  const govVac = {
    id: 'vac_gov_policy',
    title: 'Ministry Policy Analyst',
    employer: 'Ministry of Finance',
    sector: 'Government/Civil Service' as const,
    annualSalary: 24000,
    requiredLevel: 'none' as const,
    preferredField: null,
    requiredExperienceYears: 0,
    minSmarts: 40,
    minAge: 18,
    requiresCleanRecord: false,
    maxLevel: 4,
    promotionRaise: 6000,
    description: 'Policy role.',
  };
  const banCheck = evaluateVacancyEligibility(wSkimCaught.state, govVac);
  assert.equal(banCheck.eligible, false);
  assert.ok(banCheck.reasons.some((r) => r.includes('Government')));

  // 5. Workplace event modal & resolution
  const wpEvent = maybeCreateWorkplaceEvent(worker, fixedRng(0.05));
  assert.ok(wpEvent !== null);
  if (wpEvent) {
    const resolvedWp = resolveWorkplaceEvent(worker, wpEvent, wpEvent.choices[0].id, fixedRng(0.9));
    assert.equal(resolvedWp.activeModal.type, 'none');
  }

  // 6. Sector experience -> senior vacancies, company discount/reputation, and revolving-door contacts
  const experiencedState: import('../types/game').GameState = {
    ...start,
    age: 26,
    bankBalance: 500000,
    actionPoints: 3,
    sectorExperienceYears: { Construction: 5 },
    earnedQualifications: [
      {
        id: 'qual_eng_deg',
        fieldId: 'engineering',
        fieldLabel: 'Engineering',
        level: 'degree',
        title: 'B.Eng. Civil Engineering',
        completedYear: 2029,
      },
    ],
    job: {
      id: 'vac_senior_eng',
      title: 'Senior Site Engineer',
      employer: 'Kalahari Roads Dept',
      sector: 'Construction',
      field: 'engineering',
      salary: 65000,
      level: 3,
      years: 2,
      maxLevel: 4,
      performance: 84,
      bossApproval: 76,
      stress: 22,
      coworkerRespect: 72,
    },
  };

  const seniorVacs = generateJobVacancies(2031, fixedRng(0.5), experiencedState);
  assert.ok(seniorVacs.some((v) => v.sector === 'Construction' && v.annualSalary >= 50000));

  const adv = getSectorCompanyAdvantage(experiencedState, 'construction');
  assert.ok(adv.discountPct > 0);
  assert.ok(adv.reputationBonus > 0);
  const discountedFirmState = registerCompany(experiencedState, 'construction', 'Insider Builders');
  assert.equal(discountedFirmState.companies.length, 1);
  assert.ok(discountedFirmState.companies[0].reputation > 18);

  // Aging up senior role unlocks passive jobContacts and provides political bonus
  const agedSenior = ageUpYear(experiencedState, fixedRng(0.95));
  assert.ok((agedSenior.jobContacts ?? []).length >= 1);
  const polBonus = getWorkContactPoliticalBonus(agedSenior);
  assert.ok(polBonus.backingBonus > 0);
  assert.ok(polBonus.influenceBonus > 0);

  // 7. Bad economy triggers private-sector retrenchment & severance
  const downturnWorker: import('../types/game').GameState = {
    ...start,
    bankBalance: 1000,
    stateMetrics: { ...start.stateMetrics, gdpGrowthRate: -1.5, unemploymentRate: 26 },
    job: {
      id: 'vac_retail',
      title: 'Store Clerk',
      employer: 'Choppies',
      sector: 'Retail',
      field: 'general',
      salary: 4800,
      level: 1,
      years: 1,
      maxLevel: 3,
      performance: 40,
      bossApproval: 40,
      stress: 20,
      coworkerRespect: 50,
    },
  };
  const retrenched = ageUpYear(downturnWorker, fixedRng(0.1));
  assert.equal(retrenched.job, null);
  assert.ok(retrenched.logs.some((l) => l.headline.includes('Retrenched')));
});

test('housing catalog, life-gating, mortgages, official residences, and vacate transitions work', () => {
  // 1. All 6 tiers present with exact requested rents/prices
  assert.equal(HOUSING_CATALOG.length, 6);
  const byId = Object.fromEntries(HOUSING_CATALOG.map((h) => [h.id, h]));
  assert.equal(byId.house_single_room.rentMonthly, 800);
  assert.equal(byId.house_single_room.rentAnnual, 9600);
  assert.equal(byId.house_single_room.buyPrice, null);
  assert.equal(byId.house_rdp_starter.rentMonthly, 1800);
  assert.equal(byId.house_rdp_starter.buyPrice, 120000);
  assert.equal(byId.house_townhouse.rentMonthly, 3500);
  assert.equal(byId.house_townhouse.buyPrice, 280000);
  assert.equal(byId.house_suburban.rentMonthly, 6500);
  assert.equal(byId.house_suburban.buyPrice, 580000);
  assert.equal(byId.house_villa.rentMonthly, 14000);
  assert.equal(byId.house_villa.buyPrice, 1450000);
  assert.equal(byId.house_mansion.rentMonthly, null);
  assert.equal(byId.house_mansion.buyPrice, 3800000);

  // Unused lifestyle specs exclude legacy duplicate houses
  let s = createInitialGameState({
    playerName: 'Homeowner',
    countryId: 'kalahari',
    route: 'ruling',
    rng: fixedRng(0.4),
  });
  const nonHousing = getUnusedLifestyleAssetSpecs(s);
  assert.equal(nonHousing.some((a) => a.id === 'asset_townhouse' || a.id === 'asset_estate'), false);

  // 2. Family Yard blocks having children (exact message) and home security upgrades
  s = {
    ...s,
    bankBalance: 50000,
    actionPoints: 6,
    maxActionPoints: 6,
    spouse: {
      name: 'Lesego',
      occupation: 'Teacher',
      loyalty: 85,
      marriedYear: s.year,
    },
  };
  assert.equal(getCurrentResidenceSummary(s).mode, 'family_yard');
  assert.equal(getHousingBillingSummary(s).rentCharge, 0);
  assert.equal(canHaveChildNow(s).allowed, false);
  assert.equal(canHaveChildNow(s).reason, NO_HOME_CHILD_NOTICE);
  assert.equal(canUpgradeHomeSecurityNow(s).allowed, false);

  const blockedChild = haveChild(s, fixedRng(0.4));
  assert.equal(blockedChild.children.length, 0);
  assert.ok(blockedChild.logs.some((l) => l.detail.includes(NO_HOME_CHILD_NOTICE) || l.headline.includes('Home Required')));
  const blockedSecurity = upgradePersonalSecurity(s, 1);
  assert.equal(blockedSecurity.personalSecurityTier, 0);

  // 3. Renting Single Room (P800/mo = P9,600/yr) unlocks children & security and charges P9,600/yr
  const rented = rentHousingProperty(s, 'house_single_room');
  assert.equal(rented.ok, true);
  assert.equal(getHousingBillingSummary(rented.state).rentCharge, 9600);
  assert.equal(canHaveChildNow(rented.state).allowed, true);
  assert.equal(canUpgradeHomeSecurityNow(rented.state).allowed, true);

  const withSec = upgradePersonalSecurity(rented.state, 1);
  assert.equal(withSec.personalSecurityTier, 1);
  const withChild = haveChild(withSec, fixedRng(0.4));
  assert.equal(withChild.children.length, 1);

  // Move back to Family Yard resets rent to P0 and locks security
  const backYard = moveBackToFamilyYard(withSec);
  assert.equal(backYard.ok, true);
  assert.equal(backYard.state.isRentingHouse, false);
  assert.equal(backYard.state.personalSecurityTier, 0);
  assert.equal(getHousingBillingSummary(backYard.state).rentCharge, 0);
  assert.equal(canUpgradeHomeSecurityNow(backYard.state).allowed, false);

  // 4. Buy RDP House via 20% mortgage and Mansion via cash
  const employed = {
    ...s,
    bankBalance: 50000,
    creditScore: 700,
    job: {
      id: 'vac_clerk',
      title: 'Site Engineer',
      employer: 'Tswana Build',
      sector: 'Construction' as const,
      field: 'engineering' as const,
      salary: 60000,
      level: 2,
      years: 1,
      maxLevel: 4,
      performance: 75,
      bossApproval: 75,
      stress: 20,
      coworkerRespect: 70,
    },
  };
  const mortgaged = buyHousingProperty(employed, 'house_rdp_starter', 'mortgage');
  assert.equal(mortgaged.ok, true);
  assert.equal(mortgaged.state.bankBalance, 50000 - 24000);
  assert.equal(mortgaged.state.bankDebt, 96000);
  assert.ok(mortgaged.state.ownedHousingIds?.includes('house_rdp_starter'));

  const mansionCash = buyHousingProperty({ ...s, bankBalance: 4000000 }, 'house_mansion', 'cash');
  assert.equal(mansionCash.ok, true);
  assert.equal(mansionCash.state.bankBalance, 200000);
  assert.ok(mansionCash.state.ownedHousingIds?.includes('house_mansion'));
  assert.ok(mansionCash.state.ownedAssets.includes('asset_estate'));

  // 5. Official Residences: Gov job -> gov_house, MP/Minister -> mp_residence, VP/President -> state_house
  const govWorkerBase: import('../types/game').GameState = {
    ...s,
    job: {
      id: 'vac_gov',
      title: 'District Officer',
      employer: 'Ministry of Local Government',
      sector: 'Government/Civil Service',
      field: 'law',
      salary: 48000,
      level: 1,
      years: 0,
      maxLevel: 4,
      performance: 70,
      bossApproval: 70,
      stress: 15,
      coworkerRespect: 70,
    },
  };
  const govAssigned = syncOfficialResidence(s, govWorkerBase);
  assert.equal(getActiveOfficialResidence(govAssigned), 'gov_house');
  assert.equal(getHousingBillingSummary(govAssigned).rentCharge, 0);
  assert.equal(canHaveChildNow(govAssigned).allowed, true);
  assert.equal(canUpgradeHomeSecurityNow(govAssigned).allowed, true);

  // Vacating Gov job with NO private home returns to Family Yard
  const govQuit = syncOfficialResidence(govAssigned, { ...govAssigned, job: null });
  assert.equal(getActiveOfficialResidence(govQuit), 'none');
  assert.equal(getCurrentResidenceSummary(govQuit).mode, 'family_yard');
  assert.ok(govQuit.logs.some((l) => l.headline.includes('vacated the Official Residence')));

  // MP / Ministerial Residence
  const mpState = syncOfficialResidence(s, { ...s, office: 3 });
  assert.equal(getActiveOfficialResidence(mpState), 'mp_residence');
  assert.equal(canUpgradeHomeSecurityNow(mpState).allowed, true);

  // State House (VP / President) -> 100% locked free max security
  const presState = syncOfficialResidence(mpState, {
    ...mpState,
    office: 6,
    ownedHousingIds: ['house_townhouse'],
    ownedAssets: ['asset_townhouse'],
  });
  assert.equal(getActiveOfficialResidence(presState), 'state_house');
  assert.equal(getEffectivePersonalProtectionPct(presState), 100);
  assert.equal(canUpgradeHomeSecurityNow(presState).isStateHouseMax, true);
  assert.equal(canUpgradeHomeSecurityNow(presState).allowed, false);
  assert.equal(getHousingBillingSummary(presState).securityUpkeep, 0);

  // Renting out private townhouse while in State House yields passive income
  const rentedOut = toggleRentOutPrivateHome(presState, 'house_townhouse');
  assert.equal(rentedOut.ok, true);
  const expectedYield = getPrivateHomeRentalIncome(byId.house_townhouse);
  assert.equal(getHousingBillingSummary(rentedOut.state).rentalIncome, expectedYield);

  // Leaving Presidency with owned private home returns to owned house & ends tenant lease on it
  const leftOffice = syncOfficialResidence(rentedOut.state, {
    ...rentedOut.state,
    office: 0,
    job: null,
  });
  assert.equal(getActiveOfficialResidence(leftOffice), 'none');
  assert.equal(getCurrentResidenceSummary(leftOffice).mode, 'owned');
  assert.equal(getCurrentResidenceSummary(leftOffice).activeProperty?.id, 'house_townhouse');
  assert.equal(leftOffice.rentedOutHousingIds?.includes('house_townhouse'), false);
  assert.ok(
    leftOffice.logs.some((l) =>
      l.headline.includes('You have vacated the Official Residence / State House upon leaving office.')
    )
  );
});

test('0% student loans, fixed simple bank interest (no runaway compounding), custom repayment, and 2yr/3yr legal enforcement work', () => {
  const base = createInitialGameState({
    playerName: 'Boitumelo',
    countryId: 'kalahari',
    partyId: 'BDP',
    rng: fixedRng(0.5),
  });

  // 1. Student Loan = 0% interest (balance NEVER grows after graduation)
  const lawDip = getCourseSpec('law', 'diploma');
  let stu = enrollInCourse({ ...base, bankBalance: 1000, actionPoints: 5 }, 'law', 'diploma', 'student_loan');
  const stuLoans0 = getActiveLoans(stu);
  assert.equal(stuLoans0.length, 1);
  assert.equal(stuLoans0[0].type, 'student');
  assert.equal(stuLoans0[0].interestRate, 0);
  // Advance past graduation
  for (let i = 0; i < Math.ceil(lawDip.years) + 2; i++) {
    stu = ageUpYear(stu, fixedRng(0.95));
  }
  const stuLoanAfter = getActiveLoans(stu).find((l) => l.type === 'student')!;
  assert.equal(stuLoanAfter.interestRate, 0);
  assert.equal(stuLoanAfter.annualInterestAdded, 0);
  assert.equal(stuLoanAfter.totalInterestAccrued, 0);
  assert.equal(stuLoanAfter.balance, stuLoanAfter.principal);

  // 2. Regular Bank Loan = fixed simple annual interest (8%-14%), NO compounding interest-on-interest
  let borrower: import('../types/game').GameState = {
    ...base,
    bankBalance: 50000,
    bankDebt: 0,
    loans: [],
    job: {
      id: 'vac_eng',
      title: 'Civil Engineer',
      employer: 'Tswana Civil',
      sector: 'Construction',
      field: 'engineering',
      salary: 60000,
      level: 2,
      years: 1,
      maxLevel: 4,
      performance: 75,
      bossApproval: 75,
      stress: 15,
      coworkerRespect: 75,
    },
  };
  borrower = takeUnderwrittenLoan(borrower, 10000, fixedRng(0.5));
  const pLoan = getActiveLoans(borrower)[0];
  assert.ok(pLoan.interestRate >= 0.08 && pLoan.interestRate <= 0.14);
  const expectedAnnualInt = Math.round(10000 * pLoan.interestRate);
  // Age 2 years without paying -> Year 1 originated (no missed strike), Year 2 missed=1, BOTH charge simple interest on principal ONLY
  const yr1 = ageUpYear(borrower, fixedRng(0.95));
  const l1 = getActiveLoans(yr1).find((l) => l.id === pLoan.id)!;
  assert.equal(l1.annualInterestAdded, expectedAnnualInt);
  assert.equal(l1.balance, 10000 + expectedAnnualInt);

  const yr2 = ageUpYear(yr1, fixedRng(0.95));
  const l2 = getActiveLoans(yr2).find((l) => l.id === pLoan.id)!;
  assert.equal(l2.annualInterestAdded, expectedAnnualInt);
  assert.equal(l2.balance, 10000 + expectedAnnualInt * 2); // STRICT simple interest, NO compounding!
  assert.equal(getLoanRiskStatus(l2), 'Overdue');

  // 3. Flexible Custom Repayment clamps safely to min(cash, balance) and removes loan at P0
  const lowCashState = { ...yr2, bankBalance: 2000 };
  const clampedPay = paySpecificLoan(lowCashState, pLoan.id, 999999);
  assert.equal(clampedPay.paid, 2000);
  assert.equal(clampedPay.state.bankBalance, 0);
  assert.equal(clampedPay.paidOff, false);

  const richState = { ...clampedPay.state, bankBalance: 50000 };
  const fullPay = paySpecificLoan(richState, pLoan.id, 999999);
  assert.equal(fullPay.paidOff, true);
  assert.equal(getActiveLoans(fullPay.state).some((l) => l.id === pLoan.id), false);
  assert.ok(fullPay.message.includes('PAID OFF'));

  // 4. Default escalation on employed borrower: Year 2 -> Inbox Demand Notice; Year 3 -> Court Summons + 30% Salary Garnishee
  let defaulter: import('../types/game').GameState = {
    ...base,
    bankBalance: 5000,
    bankDebt: 50000,
    creditScore: 700,
    stats: { ...base.stats, approval: 60, integrity: 60 },
    job: {
      id: 'vac_acc',
      title: 'Senior Accountant',
      employer: 'Gabs Finance',
      sector: 'Banking/Finance',
      field: 'economics',
      salary: 40000,
      level: 2,
      years: 1,
      maxLevel: 4,
      performance: 75,
      bossApproval: 75,
      stress: 15,
      coworkerRespect: 75,
    },
    loans: [
      {
        id: 'loan_def_test',
        type: 'personal',
        label: 'Overdue Executive Loan',
        principal: 50000,
        interestRate: 0.1,
        balance: 50000,
        annualInterestAdded: 0,
        totalInterestAccrued: 0,
        lastPaymentYear: null,
        originYear: base.year - 2,
        yearsMissedPayment: 1,
      },
    ],
  };

  // Turn 1: yearsMissedPayment becomes 2 -> Letter of Demand + Inbox Demand Notice
  const defYr2 = ageUpYear(defaulter, fixedRng(0.95));
  const dl2 = getActiveLoans(defYr2).find((l) => l.id === 'loan_def_test')!;
  assert.equal(dl2.yearsMissedPayment, 2);
  assert.equal(getLoanRiskStatus(dl2), 'Letter of Demand');
  assert.ok(defYr2.grievances.some((g) => g.title.includes('Bank Demand Notice')));

  // Turn 2: yearsMissedPayment becomes 3 -> Court Summons + 30% Salary Garnishee
  const defYr3 = ageUpYear(defYr2, fixedRng(0.95));
  assert.ok(defYr3.logs.some((l) => l.headline.includes('COURT SUMMONS')));
  assert.ok(defYr3.logs.some((l) => l.headline.includes('SALARY GARNISHEE')));
  assert.ok(defYr3.creditScore < defYr2.creditScore);
  assert.ok(defYr3.stats.approval < defYr2.stats.approval);
});

test('33. Custom Tender Pricing: low-ball boosts odds & rep, overpricing penalizes honest bids', () => {
  const base = createInitialGameState({
    playerName: 'Pricing Tester',
    countryId: 'kalahari',
    partyId: 'BDP',
    rng: fixedRng(0.5),
  });
  let s = { ...base, bankBalance: 400000, actionPoints: 5 };
  s = registerCompany(s, 'construction', 'Kgosi Build (Pty) Ltd');
  const compId = s.companies[0].id;
  const tender = {
    ...s.activeTenders[0],
    id: 't_pricing_test',
    title: 'Clinic Perimeter Wall',
    tier: 'Small' as const,
    payout: 100000,
    costToExecute: 70000,
    requiredType: 'construction' as const,
    minWorkers: 2,
    requiredRoles: undefined,
    requiredEquipment: undefined,
    minReputation: 10,
    requiresTaxClearance: false,
    status: 'OPEN' as const,
    locked: false,
    winningRival: null,
    lossReason: null,
  };
  s = { ...s, activeTenders: [tender] };

  const lowBall = computeTenderBidPricingPreview(tender, 70000, 'honest');
  const fair = computeTenderBidPricingPreview(tender, 100000, 'honest');
  const high = computeTenderBidPricingPreview(tender, 125000, 'honest');

  assert.equal(lowBall.pricePct, -30);
  assert.equal(lowBall.isLowBall, true);
  assert.ok(lowBall.winChanceModifier > fair.winChanceModifier);
  assert.ok(lowBall.reputationBonusOnDelivery >= 12);
  assert.ok(high.winChanceModifier < fair.winChanceModifier);
  assert.equal(high.isOverpriced, true);

  let idx = 0;
  const vals = [0.05, 0.99];
  const localSeqRng = () => vals[idx++ % vals.length];
  const repBefore = s.companies[0].reputation;
  const bidRes = resolveTenderBidAction({
    state: s,
    companyId: compId,
    tenderId: tender.id,
    method: 'honest',
    customBidPrice: 70000,
    rng: localSeqRng,
  });
  assert.equal(bidRes.outcome.won, true);
  assert.equal(bidRes.state.pendingTenders[0].payout, 70000);
  assert.equal(bidRes.state.pendingTenders[0].isLowBall, true);

  const completed = executePendingTender(
    bidRes.state,
    bidRes.state.pendingTenders[0].id,
    'honest',
    fixedRng(0.95)
  );
  assert.ok(completed.companies[0].reputation >= repBefore + 18);
});

test('34. Tiered Named Employees: hiring syncs workers, promote raises skill, firing senior risks suit', () => {
  const base = createInitialGameState({
    playerName: 'Staff Tester',
    countryId: 'kalahari',
    partyId: 'BDP',
    rng: fixedRng(0.5),
  });
  let s = { ...base, bankBalance: 400000, actionPoints: 5 };
  s = registerCompany(s, 'construction', 'Modise Civil (Pty) Ltd');
  const comp = s.companies[0];
  assert.ok((comp.candidates?.length ?? 0) >= 6);

  const junior = comp.candidates!.find((c) => c.tier === 'junior')!;
  const senior = comp.candidates!.find((c) => c.tier === 'senior')!;
  assert.ok(senior.annualSalary > junior.annualSalary);
  assert.ok(senior.skillRating > junior.skillRating);

  const workersBefore = comp.workers[senior.role] || 0;
  const hired = hireNamedEmployee(s, comp.id, senior.id);
  assert.equal(hired.ok, true);
  s = hired.state;
  assert.equal(s.companies[0].workers[senior.role], workersBefore + 1);
  assert.equal(s.companies[0].employees?.length, 1);

  const qWithSenior = getCompanyStaffQualityStats(s.companies[0]);
  assert.ok(qWithSenior.seniorCount === 1);
  assert.ok(qWithSenior.progressSpeedMult > 1.0);
  assert.ok(qWithSenior.blunderRiskMult < 1.0);

  const empId = s.companies[0].employees![0].id;
  const skillBefore = s.companies[0].employees![0].skillRating;
  const promoted = promoteNamedEmployee(s, comp.id, empId);
  assert.equal(promoted.ok, true);
  assert.ok(promoted.state.companies[0].employees![0].skillRating > skillBefore);

  const fired = fireNamedEmployee(promoted.state, comp.id, empId, fixedRng(0.1));
  assert.equal(fired.ok, true);
  assert.equal(fired.sued, true);
  assert.ok(fired.state.businessLawsuit !== null);
  assert.equal(fired.state.companies[0].employees?.length, 0);
});

test('35. People & Social Circle: attraction checks wealth/car, party boosts popularity, hire aide works', () => {
  const base = createInitialGameState({
    playerName: 'Social Tester',
    countryId: 'kalahari',
    partyId: 'BDP',
    rng: fixedRng(0.5),
  });
  assert.ok((base.people?.length ?? 0) >= 10);

  const elite = base.people!.find((p) => p.wealthStandards >= 80)!;
  const brokeEval = evaluateSocialAttraction({ ...base, bankBalance: 200, ownedAssets: [] }, elite);
  const richEval = evaluateSocialAttraction(
    {
      ...base,
      bankBalance: 500000,
      ownedAssets: ['asset_suv'],
      ownedHousingIds: ['house_mansion'],
      popularityScore: 80,
    },
    elite
  );
  assert.equal(brokeEval.meetsStandards, false);
  assert.equal(richEval.meetsStandards, true);
  assert.ok(richEval.chancePct > brokeEval.chancePct);

  const rejected = dateSocialNpc(
    { ...base, bankBalance: 1500, actionPoints: 4 },
    elite.id,
    'ask_out',
    fixedRng(0.95)
  );
  assert.equal(rejected.accepted, false);

  const popBefore = base.popularityScore ?? 0;
  const bonusBefore = getPopularityElectionBonusPct(base);
  const partied = partyWithSocialNpc(
    { ...base, bankBalance: 20000, actionPoints: 4 },
    elite.id,
    'vip_lounge',
    fixedRng(0.95)
  );
  assert.equal(partied.ok, true);
  assert.ok((partied.state.popularityScore ?? 0) > popBefore);
  assert.ok(getPopularityElectionBonusPct(partied.state) > bonusBefore);

  const aide = hireSocialNpc(partied.state, base.people![0].id, 'aide');
  assert.equal(aide.ok, true);
  assert.equal(aide.state.people!.find((p) => p.id === base.people![0].id)?.hiredAsAide, true);
});

test('36. The Chronicle Overhaul: blocks routine logs, generates national news, gates player leaks', () => {
  const base = createInitialGameState({
    playerName: 'Press Tester',
    countryId: 'kalahari',
    partyId: 'BDP',
    rng: fixedRng(0.5),
  });
  assert.ok((base.chronicleArticles?.length ?? 0) >= 4);
  const sections = new Set(base.chronicleArticles!.map((a) => a.section));
  assert.ok(sections.has('economy'));
  assert.ok(sections.has('parliament'));
  assert.ok(sections.has('society'));
  assert.ok(sections.has('rivals'));

  assert.equal(isChronicleWorthyHeadline('finance', 'Living Upkeep: P150 deducted'), null);
  assert.equal(isChronicleWorthyHeadline('finance', 'Bought Toyota Bakkie'), null);
  assert.equal(isChronicleWorthyHeadline('finance', 'Hired 1x Labourer at Firm'), null);
  assert.equal(isChronicleWorthyHeadline('career', 'Attended lecture on Economics'), null);
  assert.equal(isChronicleWorthyHeadline('victory', 'Won Tender: Clinic Fence'), null);

  assert.ok(isChronicleWorthyHeadline('scandal', 'DCEC Raid at Ministry Office'));
  assert.ok(isChronicleWorthyHeadline('victory', 'Sworn in as President of Republic'));
  assert.ok(isChronicleWorthyHeadline('scandal', 'Photos Leak: Nightlife Tabloid'));

  const unbribed = rollPlayerLeak(base, 0.7, fixedRng(0.4));
  const bribedState = bribeChronicleEditor({ ...base, bankBalance: 50000 }).state;
  const bribed = rollPlayerLeak(bribedState, 0.7, fixedRng(0.4));
  assert.ok(bribed.finalChance < unbribed.finalChance);

  const nextEdition = generateAnnualChronicleEdition({ ...base, year: base.year + 1 }, fixedRng(0.3));
  assert.equal(nextEdition.length, 4);
  assert.ok(nextEdition.every((a) => !a.isPlayerStory));

  const yr2 = ageUpYear(base, fixedRng(0.95));
  assert.ok((yr2.chronicleArticles?.length ?? 0) > (base.chronicleArticles?.length ?? 0));
  assert.ok(
    !yr2.chronicleArticles!.some((a) => a.headline.toLowerCase().includes('unemployed (family yard)'))
  );
});

test('37. People Hub: Citizens & Politicians split, Allies starts EMPTY, annual rotation preserves allies', () => {
  const base = createInitialGameState({
    playerName: 'Directory Tester',
    countryId: 'kalahari',
    partyId: 'BDP',
    rng: fixedRng(0.5),
  });
  const people = base.people ?? [];
  const citizens = people.filter((p) => (p.directoryCategory ?? 'citizen') === 'citizen');
  const politicians = people.filter((p) => p.directoryCategory === 'politician');
  const allies = people.filter((p) => p.isAlly);

  assert.ok(citizens.length >= 4);
  assert.ok(politicians.length >= 2);
  assert.equal(allies.length, 0, 'Allies tab must start strictly empty');

  const hired = hireSocialNpc({ ...base, bankBalance: 100000, actionPoints: 4 }, citizens[0].id, 'aide');
  assert.equal(hired.ok, true);
  const allyId = citizens[0].id;
  assert.equal(hired.state.people!.find((p) => p.id === allyId)?.isAlly, true);

  const aged = ageSocialPeopleYear(hired.state, fixedRng(0.3));
  assert.ok(aged.people.some((p) => p.id === allyId && p.isAlly));
  assert.ok(aged.people.some((p) => p.directoryCategory === 'politician'));
});

test('38. Realistic Dating -> Expensive Marriage -> Spouse Care -> Divorce Settlement', () => {
  let s = createInitialGameState({
    playerName: 'Marriage Tester',
    countryId: 'kalahari',
    partyId: 'BDP',
    rng: fixedRng(0.5),
  });
  s = {
    ...s,
    bankBalance: 600000,
    actionPoints: 6,
    ownedAssets: ['asset_suv'],
    ownedHousingIds: ['house_mansion'],
    popularityScore: 85,
  };
  const target = (s.people ?? []).find((p) => p.directoryCategory === 'citizen')!;

  const premature = dateSocialNpc(s, target.id, 'propose', fixedRng(0.1), 'traditional');
  assert.equal(premature.accepted, false);

  const asked = dateSocialNpc(s, target.id, 'ask_out', fixedRng(0.1));
  assert.equal(asked.accepted, true);
  s = asked.state;

  // Build affection >= 60 via gift before proposing marriage
  const gifted = dateSocialNpc(s, target.id, 'buy_gift', fixedRng(0.1));
  assert.equal(gifted.accepted, true);
  s = gifted.state;

  const tradCost = getWeddingCost(target, 'traditional');
  const royalCost = getWeddingCost(target, 'royal');
  assert.ok(tradCost >= 45000);
  assert.ok(royalCost > tradCost);

  const cashBefore = s.bankBalance;
  const married = dateSocialNpc(s, target.id, 'propose', fixedRng(0.1), 'classic');
  assert.equal(married.accepted, true);
  assert.ok(married.state.spouse !== null);
  assert.equal(married.state.spouse?.name, target.name);
  assert.ok(married.state.bankBalance < cashBefore - 40000);

  const cared = spendTimeWithSpouse({ ...married.state, spouse: { ...married.state.spouse!, happiness: 50 } }, 'vacation');
  assert.equal(cared.ok, true);
  assert.ok((cared.state.spouse?.happiness ?? 0) > 50);

  const brokeState = {
    ...cared.state,
    bankBalance: 100000,
    bankDebt: 200000,
    isRentingHouse: false,
    ownedHousingIds: [],
    hasAffair: true,
    spouse: { ...cared.state.spouse!, happiness: 20 },
  };
  const collapse = ageSocialPeopleYear(brokeState, fixedRng(0.1));
  assert.equal(collapse.divorced, true);
  assert.equal(collapse.spouse, null);
  assert.ok(collapse.bankBalanceDelta < 0);
});

test('39. Private Clients, Advertising Menu & Job Seeker Reliability', () => {
  let s = createInitialGameState({
    playerName: 'Client Tester',
    countryId: 'kalahari',
    partyId: 'BDP',
    rng: fixedRng(0.5),
  });
  s = { ...s, bankBalance: 800000, actionPoints: 6 };
  s = registerCompany(s, 'construction', 'Kgalagadi Builders');
  const comp = s.companies[0];

  assert.ok((comp.candidates?.length ?? 0) >= 4);
  assert.ok(comp.candidates!.every((c) => typeof c.reliability === 'number' && c.reliability > 0));

  const jobs = generatePrivateJobsForCompany(comp, { rng: fixedRng(0.5) });
  assert.ok(jobs.length >= 2);
  s = { ...s, companies: [{ ...comp, privateJobs: jobs }] };

  const adTv = AD_CHANNELS.find((a) => a.id === 'tv')!;
  const adRes = runCompanyAdCampaign(s, comp.id, 'tv', fixedRng(0.4));
  assert.equal(adRes.ok, true);
  assert.ok(adRes.state.bankBalance === s.bankBalance - adTv.cost);
  assert.ok((adRes.state.companies[0].adBoostYears ?? 0) >= 1);

  const onceOff = adRes.state.companies[0].privateJobs!.find((j) => j.kind === 'once_off')!;
  const repBefore = adRes.state.companies[0].reputation;
  const doneGood = completeOrAcceptPrivateJob(adRes.state, comp.id, onceOff.id, 'good', fixedRng(0.5));
  assert.equal(doneGood.ok, true);
  assert.ok(doneGood.state.companies[0].reputation > repBefore);

  const ongoing = doneGood.state.companies[0].privateJobs!.find((j) => j.kind === 'ongoing');
  if (ongoing) {
    const accepted = completeOrAcceptPrivateJob(doneGood.state, comp.id, ongoing.id, 'good', fixedRng(0.5));
    const tick = processAnnualPrivateClientsTick(accepted.state.companies, false, 20, 2027, fixedRng(0.5));
    assert.ok(tick.netCashDelta > 0);
  }
});

test('40. Botswana Premier League: 12-team table, buy/found club, coach/transfers, team & league sponsorships', () => {
  let s = createInitialGameState({
    playerName: 'Club Owner',
    countryId: 'kalahari',
    partyId: 'BDP',
    rng: fixedRng(0.5),
  });
  s = { ...s, bankBalance: 5000000, actionPoints: 6 };

  assert.equal(s.soccerLeague?.clubs.length, 12);

  const founded = foundLowerDivisionClub(s, 'Serowe Legends FC', 'Serowe', fixedRng(0.5));
  assert.equal(founded.ok, true);
  s = founded.state;

  let ownerState: import('../types/game').GameState = {
    ...s,
    soccerLeague: createInitialGameState({
      playerName: 'B',
      countryId: 'kalahari',
      partyId: 'BDP',
      rng: fixedRng(0.5),
    }).soccerLeague,
  };
  const targetClub = ownerState.soccerLeague!.clubs[0];
  const bought = buySoccerClub(ownerState, targetClub.id);
  assert.equal(bought.ok, true);
  ownerState = bought.state;

  const coachId = ownerState.soccerLeague!.coachMarket[0].id;
  const coached = hireClubCoach(ownerState, coachId);
  assert.equal(coached.ok, true);
  ownerState = coached.state;

  const targetPlayer = ownerState.soccerLeague!.transferMarket[0];
  const boughtP = buySoccerPlayer(ownerState, targetPlayer.id);
  assert.equal(boughtP.ok, true);
  const soldP = sellSoccerPlayer(boughtP.state, targetPlayer.id);
  assert.equal(soldP.ok, true);
  ownerState = soldP.state;

  const teamSp = sponsorSoccerTeam(ownerState, ownerState.soccerLeague!.clubs[1].id, 'shirt');
  assert.equal(teamSp.ok, true);
  const leagueSpec = LEAGUE_SPONSOR_SPECS.find((l) => l.tier === 'title')!;
  const leagueSp = signLeagueSponsorship(teamSp.state, 'title');
  assert.equal(leagueSp.ok, true);
  assert.equal(getLeagueSponsorTenderBonus(leagueSp.state), leagueSpec.tenderBonusPct / 100);

  const season = runAnnualSoccerSeason(leagueSp.state, 2027, 19, fixedRng(0.45));
  assert.equal(season.soccerLeague.clubs.length, 12);
  assert.ok(season.soccerLeague.clubs.every((c) => c.played === 22));
  assert.ok(season.soccerLeague.lastSeasonSummary !== null);
  assert.ok(season.popularityDelta > 0);
});

test('41. Property Switching, Renting & Selling (Including Mortgages and Inherited Assets)', () => {
  const start = createInitialGameState({
    playerName: 'Homeowner',
    countryId: 'kalahari',
    route: 'ruling',
    rng: fixedRng(0.4),
  });
  let state = { ...start, bankBalance: 5000000, bankDebt: 0 };

  // 1. Buy House 1 (Townhouse) and House 2 (Suburban House)
  const buy1 = buyHousingProperty(state, 'house_townhouse', 'cash');
  assert.equal(buy1.ok, true);
  state = buy1.state;
  assert.equal(state.primaryHousingId, 'house_townhouse');
  assert.equal(getPrimaryOwnedHousingSpec(state)?.id, 'house_townhouse');

  const buy2 = buyHousingProperty(state, 'house_suburban', 'cash');
  assert.equal(buy2.ok, true);
  state = buy2.state;
  assert.equal(state.primaryHousingId, 'house_suburban');
  assert.equal(getPrimaryOwnedHousingSpec(state)?.id, 'house_suburban');

  // 2. Switch primary residence back to House 1 (Townhouse)
  const switchRes = setPrimaryOwnedHouse(state, 'house_townhouse');
  assert.equal(switchRes.ok, true);
  state = switchRes.state;
  assert.equal(state.primaryHousingId, 'house_townhouse');
  assert.equal(getPrimaryOwnedHousingSpec(state)?.id, 'house_townhouse');

  // 3. Rent out non-primary House 2 (Suburban House)
  // Verify cannot rent out House 1 because it's primary
  const rentPrimaryFail = toggleRentOutPrivateHome(state, 'house_townhouse');
  assert.equal(rentPrimaryFail.ok, false);

  // Successfully rent out House 2
  const rentSuburban = toggleRentOutPrivateHome(state, 'house_suburban');
  assert.equal(rentSuburban.ok, true);
  state = rentSuburban.state;
  assert.ok(state.rentedOutHousingIds?.includes('house_suburban'));

  // Verify tenant info
  const tenant = getTenantInfoForHouse('house_suburban');
  assert.ok(tenant.name.length > 0);
  assert.ok(tenant.occupation.length > 0);
  assert.ok(tenant.monthlyRent > 0);

  // Switching primary to House 2 automatically ends tenant lease
  const moveIn2 = setPrimaryOwnedHouse(state, 'house_suburban');
  assert.equal(moveIn2.ok, true);
  state = moveIn2.state;
  assert.equal(state.primaryHousingId, 'house_suburban');
  assert.equal(state.rentedOutHousingIds?.includes('house_suburban'), false);

  // Move back to House 1
  state = setPrimaryOwnedHouse(state, 'house_townhouse').state;

  // 4. Sell House 2 (Suburban) for market value
  const balanceBeforeSale = state.bankBalance;
  const sellHouse2 = sellHousingProperty(state, 'house_suburban');
  assert.equal(sellHouse2.ok, true);
  state = sellHouse2.state;
  assert.equal(state.ownedHousingIds?.includes('house_suburban'), false);
  assert.equal(state.bankBalance, balanceBeforeSale + 580000);
  // Verified logged to Bank Statement
  assert.ok(state.bankStatement?.some((s) => s.note.includes('Sold Property: 3-Bedroom Suburban House')));

  // 5. Test mortgage loan payoff on sale
  let mortState = buyHousingProperty({ ...state, bankBalance: 500000 }, 'house_rdp_starter', 'mortgage').state;
  assert.ok(mortState.ownedHousingIds?.includes('house_rdp_starter'));
  assert.ok(mortState.loans && mortState.loans.length > 0);
  const mortLoan = mortState.loans.find((l) => l.propertyId === 'house_rdp_starter')!;
  assert.equal(mortLoan.balance, 96000); // 120000 - 24000 down payment
  const debtBeforeSale = mortState.bankDebt;

  // Sell mortgaged house -> settles 96k mortgage, credits net proceeds 24k
  const balBeforeMortSale = mortState.bankBalance;
  const sellMort = sellHousingProperty(mortState, 'house_rdp_starter');
  assert.equal(sellMort.ok, true);
  mortState = sellMort.state;
  assert.equal(mortState.bankBalance, balBeforeMortSale + 24000);
  assert.equal(mortState.bankDebt, debtBeforeSale - 96000);
  assert.equal(mortState.loans?.some((l) => l.propertyId === 'house_rdp_starter'), false);
  assert.ok(mortState.bankStatement?.some((s) => s.note.includes('Mortgage settled: -P96,000')));

  // 6. Sell Lifestyle Assets (Vehicles, Plots, Jet, Island)
  let assetState = buyLifestyleAsset({ ...state, actionPoints: 5, bankBalance: 1000000 }, 'asset_suv');
  assert.ok(assetState.ownedAssets.includes('asset_suv'));
  const balBeforeSuvSale = assetState.bankBalance;
  const sellSuv = sellLifestyleAsset(assetState, 'asset_suv');
  assert.equal(sellSuv.ok, true);
  assetState = sellSuv.state;
  assert.equal(assetState.ownedAssets.includes('asset_suv'), false);
  assert.equal(assetState.bankBalance, balBeforeSuvSale + 45000);
  assert.ok(assetState.bankStatement?.some((s) => s.note.includes('Sold Asset: Armored Campaign SUV')));
});

test('42. Inherited Houses, Vehicles & Land Plots Flagging, Rental Yield & Full Market Selling', () => {
  const start = createInitialGameState({
    playerName: 'Dynasty Builder',
    countryId: 'kalahari',
    route: 'ruling',
    rng: fixedRng(0.4),
  });

  // Parent acquires 2 houses, a car, and a land plot, plus an heir child
  let parent: typeof start = {
    ...start,
    bankBalance: 8000000,
    bankDebt: 0,
    actionPoints: 10,
    children: [{ id: 'heir_1', name: 'Thabo Dynasty', age: 22, gender: 'Son', smarts: 78, isHeir: true }],
  };
  parent = buyHousingProperty(parent, 'house_townhouse', 'cash').state;
  parent = buyHousingProperty(parent, 'house_suburban', 'cash').state;
  // Switch back to townhouse and rent out suburban before aging
  parent = setPrimaryOwnedHouse(parent, 'house_townhouse').state;
  parent = toggleRentOutPrivateHome(parent, 'house_suburban').state;
  parent = buyLifestyleAsset(parent, 'asset_sedan');
  parent = buyLifestyleAsset(parent, 'asset_plot');

  // Advance one year -> verify rental yield logs to bankStatement
  parent = ageUpYear(parent, fixedRng(0.45));
  assert.ok(
    parent.bankStatement?.some(
      (stmt) => stmt.category === 'property' && stmt.note.includes('Rental Property Yield')
    )
  );

  // Parent dies and heir continues
  parent = triggerDeath(parent, 'Natural causes', fixedRng(0.5));
  let heir = continueAsHeir(parent, fixedRng(0.5));

  // Verify inherited housing and inherited asset flags are populated
  assert.ok(heir.inheritedHousingIds?.includes('house_townhouse'));
  assert.ok(heir.inheritedHousingIds?.includes('house_suburban'));
  assert.ok(heir.inheritedAssetIds?.includes('asset_sedan'));
  assert.ok(heir.inheritedAssetIds?.includes('asset_plot'));

  // Heir can switch primary residence to inherited House 2, rent out House 1, and sell inherited House 1
  const sw = setPrimaryOwnedHouse(heir, 'house_suburban');
  assert.equal(sw.ok, true);
  heir = sw.state;
  assert.equal(heir.primaryHousingId, 'house_suburban');

  const rentInherited = toggleRentOutPrivateHome(heir, 'house_townhouse');
  assert.equal(rentInherited.ok, true);
  heir = rentInherited.state;
  assert.ok(heir.rentedOutHousingIds?.includes('house_townhouse'));

  const balBeforeHouseSell = heir.bankBalance;
  const sellInheritedHouse = sellHousingProperty(heir, 'house_townhouse');
  assert.equal(sellInheritedHouse.ok, true);
  heir = sellInheritedHouse.state;
  assert.equal(heir.ownedHousingIds?.includes('house_townhouse'), false);
  assert.equal(heir.inheritedHousingIds?.includes('house_townhouse'), false);
  assert.equal(heir.rentedOutHousingIds?.includes('house_townhouse'), false);
  assert.equal(heir.bankBalance, balBeforeHouseSell + 280000);

  // Heir can also sell remaining primary inherited house, inherited car, and inherited land plot
  const balBeforeSuburbanSell = heir.bankBalance;
  const sellSuburban = sellHousingProperty(heir, 'house_suburban');
  assert.equal(sellSuburban.ok, true);
  heir = sellSuburban.state;
  assert.equal(heir.ownedHousingIds?.includes('house_suburban'), false);
  assert.equal(heir.inheritedHousingIds?.includes('house_suburban'), false);
  assert.equal(heir.bankBalance, balBeforeSuburbanSell + 580000);

  const balBeforeCarSell = heir.bankBalance;
  const sellCar = sellLifestyleAsset(heir, 'asset_sedan');
  assert.equal(sellCar.ok, true);
  heir = sellCar.state;
  assert.equal(heir.ownedAssets.includes('asset_sedan'), false);
  assert.equal(heir.inheritedAssetIds?.includes('asset_sedan'), false);
  assert.equal(heir.bankBalance, balBeforeCarSell + 6500);

  const balBeforePlotSell = heir.bankBalance;
  const sellPlot = sellLifestyleAsset(heir, 'asset_plot');
  assert.equal(sellPlot.ok, true);
  heir = sellPlot.state;
  assert.equal(heir.ownedAssets.includes('asset_plot'), false);
  assert.equal(heir.inheritedAssetIds?.includes('asset_plot'), false);
  assert.equal(heir.bankBalance, balBeforePlotSell + 14000);
});

test('43. Dynamic People Pool (50-80+), Aging/Half-Year Rotation & Ally Wipe on Death/Heir', () => {
  const initialPool = generateInitialPeople('Gaborone', fixedRng(0.35), 2026, false);
  assert.ok(initialPool.length >= 50 && initialPool.length <= 80);
  assert.equal(initialPool.filter((p) => p.isAlly).length, 0);

  let state = createInitialGameState({
    playerName: 'Pool Tester',
    countryId: 'kalahari',
    route: 'ruling',
    rng: fixedRng(0.35),
  });
  state = {
    ...state,
    bankBalance: 500000,
    actionPoints: 10,
    children: [{ id: 'heir_p', name: 'Kabo Pool', age: 21, gender: 'Son' as const, smarts: 70, isHeir: true }],
  };
  assert.ok((state.people?.length ?? 0) >= 50);

  // Promote a citizen to an Ally and mark a personnel NPC as a political friend
  const targetCitizen = state.people!.find((p) => p.directoryCategory === 'citizen')!;
  const hireRes = hireSocialNpc(state, targetCitizen.id, 'aide');
  assert.equal(hireRes.ok, true);
  state = hireRes.state;
  assert.ok(state.people!.some((p) => p.id === targetCitizen.id && p.isAlly));

  state = {
    ...state,
    personnel: state.personnel.map((p, idx) => (idx === 0 ? { ...p, isFriend: true } : p)),
  };

  // Half-year rotation keeps allies while rotating casual pool entries
  const firstCasualId = state.people!.find((p) => !p.isAlly)!.id;
  const rotatedHalf = rotateSocialPeopleHalfYear(state, fixedRng(0.6));
  assert.ok(rotatedHalf.length >= 50);
  assert.ok(rotatedHalf.some((p) => p.id === targetCitizen.id && p.isAlly));
  assert.equal(rotatedHalf.some((p) => p.id === firstCasualId), false);

  // Advance 80+ years -> casual NPCs retire past max lifespan and never become frozen 100-year-olds
  let agedState = { ...state, bankBalance: 5000000 };
  for (let yr = 0; yr < 40; yr++) {
    const res = ageSocialPeopleYear(agedState, fixedRng(((yr % 9) + 1) / 10));
    agedState = {
      ...agedState,
      year: agedState.year + 1,
      age: agedState.age + 1,
      people: res.people,
    };
  }
  const casualMaxAge = Math.max(
    0,
    ...(agedState.people ?? []).filter((p) => !p.isAlly).map((p) => p.age)
  );
  assert.ok(casualMaxAge < 80, `Expected casual NPCs under 80, got ${casualMaxAge}`);
  assert.ok((agedState.people?.length ?? 0) >= 50);

  // Check advanceHalfYear halfYear 0 -> 1 rotates people automatically
  let halfState: typeof state = { ...state, halfYear: 0 };
  const preCasualIds = halfState.people!.filter((p) => !p.isAlly).map((p) => p.id);
  halfState = advanceHalfYear(halfState, fixedRng(0.45));
  assert.equal(halfState.halfYear, 1);
  assert.equal(halfState.people!.some((p) => p.id === preCasualIds[0]), false);
  assert.ok(halfState.people!.some((p) => p.id === targetCitizen.id && p.isAlly));

  // Death completely erases Allies
  const deadState = triggerDeath(state, 'Old age', fixedRng(0.5));
  assert.equal((deadState.people ?? []).filter((p) => p.isAlly).length, 0);
  assert.equal(deadState.personnel.filter((p) => p.isFriend).length, 0);

  // Continuing as heir starts with empty Allies list and fresh young/working cohorts (no 100yo NPCs)
  const heirState = continueAsHeir(deadState, fixedRng(0.5));
  assert.equal((heirState.people ?? []).filter((p) => p.isAlly).length, 0);
  assert.equal(heirState.personnel.filter((p) => p.isFriend).length, 0);
  assert.ok((heirState.people?.length ?? 0) >= 50);
  const maxHeirCohortAge = Math.max(...(heirState.people ?? []).map((p) => p.age));
  const maxHeirPoliticianAge = Math.max(...heirState.personnel.map((p) => p.age));
  assert.ok(maxHeirCohortAge <= 65, `Expected fresh people cohort <=65, got ${maxHeirCohortAge}`);
  assert.ok(maxHeirPoliticianAge <= 60, `Expected fresh personnel cohort <=60, got ${maxHeirPoliticianAge}`);
});

test('party-derived leadership boundaries and automatic Leader of the Opposition sync', () => {
  const base = createInitialGameState({
    playerName: 'Lesego Dube',
    countryId: 'kalahari',
    route: 'opposition',
    partyId: 'BNF',
    rng: fixedRng(0.4),
  });

  // 1. Direct popular-ballot & primary boundaries end at MP (Tier 3)
  assert.equal(shouldTriggerPrimary(base, 2), true);
  assert.equal(shouldTriggerPrimary(base, 3), true);
  assert.equal(shouldTriggerPrimary(base, 4), false);
  assert.equal(shouldTriggerPrimary(base, 5), false);
  assert.equal(shouldTriggerPrimary(base, 6), false);

  for (const blockedTier of [4, 5, 6] as const) {
    const prev = createElectionPreview({ ...base, bankBalance: 2000000 }, blockedTier, fixedRng(0.1));
    assert.equal(prev.baseProbability, 0);
    const blockedAfter = resolveElection(
      { ...base, office: 3, bankBalance: 2000000 },
      prev,
      'honest',
      fixedRng(0.01)
    );
    assert.equal(blockedAfter.office, 3);
  }

  // 2. Non-leader MP in winning party does NOT become President; Party Leader DOES become President
  const nonLeaderMp: typeof base = {
    ...base,
    office: 3,
    highestOffice: 3,
    isPartyLeader: false,
    playerPartyRole: 'secretary_general',
  };
  const winSeats = { BNF: 39, BDP: 18, BCP: 6, AP: 4, IND: 0, CUSTOM: 0 };
  const nonLeaderAfterGen = finalizeGeneralElectionTally(
    nonLeaderMp,
    {
      year: nonLeaderMp.year,
      totalSeats: TOTAL_PARLIAMENT_SEATS,
      electedTotal: PARLIAMENT_ELECTED_SEATS,
      speciallyElectedTotal: SPECIALLY_ELECTED_SEATS,
      majorityThreshold: PARLIAMENT_MAJORITY_SEATS,
      districtResults: [],
      revealedDistrictCount: 0,
      finalized: true,
      hungParliament: false,
      finalSeats: winSeats,
      speciallyElectedSplit: { BNF: 4, BDP: 1, BCP: 1, AP: 0, IND: 0, CUSTOM: 0 },
      rulingPartyId: 'BNF',
      officialOppositionPartyId: 'BDP',
      presidentName: 'Party President NPC',
      leaderOfOppositionName: 'Old Guard Leader',
      playerBecamePresident: false,
      playerBecameOppositionLeader: false,
      summary: 'BNF won Parliamentary majority.',
    },
    fixedRng(0.3)
  );
  assert.notEqual(nonLeaderAfterGen.office, 6);
  assert.equal(nonLeaderAfterGen.route, 'ruling');
  assert.equal(nonLeaderAfterGen.office, 3);

  // 3. Vice President Rule: Opposition Party VP is NOT national VP, Ruling Party VP unconditionally IS Vice President (MP seat not required)
  const vpMp: typeof base = {
    ...base,
    office: 3,
    highestOffice: 3,
    isPartyLeader: false,
    playerPartyRole: 'vice_president',
  };
  const preElecVpSynced = syncPoliticalRolesAndTitles(vpMp);
  assert.equal(preElecVpSynced.office, 3);
  assert.equal(preElecVpSynced.isVicePresident, false);
  assert.notEqual(resolvePlayerOfficeTitle(preElecVpSynced), 'Vice President');

  const rulingVpNoSeat = syncPoliticalRolesAndTitles({
    ...base,
    office: 0,
    highestOffice: 0,
    playerPartyId: 'BDP',
    isPartyLeader: false,
    playerPartyRole: 'vice_president',
  });
  assert.equal(rulingVpNoSeat.office, 5);
  assert.equal(rulingVpNoSeat.isVicePresident, true);
  assert.equal(resolvePlayerOfficeTitle(rulingVpNoSeat), 'Vice President');
  assert.equal(getParliamentLeadershipInfo(rulingVpNoSeat).vicePresidentName, rulingVpNoSeat.playerName);

  const vpTally = createGeneralElectionTally(vpMp, fixedRng(0.2));
  const finalizedVp = finalizeGeneralElectionTally(
    vpMp,
    {
      ...vpTally,
      finalized: true,
      hungParliament: false,
      finalSeats: winSeats,
      rulingPartyId: 'BNF',
      officialOppositionPartyId: 'BDP',
      playerBecamePresident: false,
      playerBecameVicePresident: true,
      vicePresidentName: vpMp.playerName,
    },
    fixedRng(0.2)
  );
  assert.equal(finalizedVp.office, 5);
  assert.equal(finalizedVp.route, 'ruling');
  assert.equal(resolvePlayerOfficeTitle(finalizedVp), 'Vice President');
  assert.equal(finalizedVp.officialResidence, 'state_house');

  // 4. Leader of the Opposition: requires BOTH largest opposition party leadership AND Parliament seat (office >= 3)
  const oppSeats = { BDP: 36, BNF: 19, BCP: 8, AP: 4, IND: 0, CUSTOM: 0 };
  const citizenOppLeader = syncPoliticalRolesAndTitles({
    ...base,
    office: 0,
    playerPartyId: 'BNF',
    isPartyLeader: true,
    playerPartyRole: 'leader',
    stateMetrics: {
      ...base.stateMetrics,
      rulingPartyId: 'BDP',
      ...syncSeatTotals(oppSeats, 'BDP'),
    },
  });
  assert.equal(citizenOppLeader.office, 0);
  assert.notEqual(resolvePlayerOfficeTitle(citizenOppLeader), 'Leader of the Opposition');
  assert.notEqual(
    getParliamentLeadershipInfo(citizenOppLeader).leaderOfOppositionName,
    citizenOppLeader.playerName
  );

  // Winning MP while leading largest opposition party auto-syncs Leader of the Opposition globally
  const readyForMp = {
    ...citizenOppLeader,
    office: 2 as const,
    bankBalance: 600000,
    stats: { approval: 85, integrity: 80, smarts: 80, loyalty: 88 },
    homeWardTrust: 80,
    influence: 80,
    following: 50000,
    deliveriesCompleted: 12,
  };
  const mpPrev = createElectionPreview(readyForMp, 3, fixedRng(0.1));
  const afterMpWin = resolveElection(readyForMp, mpPrev, 'honest', (() => {
    const rolls = [0.05, 0.9, 0.2];
    let i = 0;
    return () => rolls[i++ % rolls.length];
  })());
  assert.equal(afterMpWin.office, 5);
  assert.equal(afterMpWin.route, 'opposition');
  assert.equal(resolvePlayerOfficeTitle(afterMpWin), 'Leader of the Opposition');
  assert.equal(getParliamentLeadershipInfo(afterMpWin).leaderOfOppositionName, afterMpWin.playerName);
  assert.ok(
    (afterMpWin.chronicleArticles ?? []).some((a) =>
      a.headline.includes('Leader of the Opposition')
    )
  );

  // Replacing player's party leader slot automatically demotes back to Opposition MP (party members only)
  const candidate = afterMpWin.personnel.find(
    (p) => p.alive && !p.retired && p.partyId === afterMpWin.playerPartyId
  )!;
  assert.ok(candidate, 'Expected an active same-party member in roster');
  const otherPartyCandidate = afterMpWin.personnel.find(
    (p) => p.alive && !p.retired && p.partyId !== afterMpWin.playerPartyId
  );
  if (otherPartyCandidate) {
    const blocked = appointNpcToPartyRole(
      { ...afterMpWin, isPartyLeader: true },
      'leader',
      otherPartyCandidate.id
    );
    assert.equal(blocked.isPartyLeader, true);
  }
  const afterReplaced = appointNpcToPartyRole(
    { ...afterMpWin, isPartyLeader: true },
    'leader',
    candidate.id
  );
  assert.equal(afterReplaced.office, 3);
  assert.equal(afterReplaced.playerPartyRole, null);
  assert.equal(afterReplaced.isPartyLeader, false);
  assert.equal(resolvePlayerOfficeTitle(afterReplaced), 'Opposition MP');

  // Losing largest opposition party seat lead also demotes back to Opposition MP; stale state sync restores it
  const staleOppMp = {
    ...afterMpWin,
    office: 3 as const,
  };
  const syncedStale = syncPoliticalRolesAndTitles(staleOppMp);
  assert.equal(syncedStale.office, 5);
  assert.equal(resolvePlayerOfficeTitle(syncedStale), 'Leader of the Opposition');

  const overtakenSeats = { BDP: 34, BNF: 10, BCP: 19, AP: 4, IND: 0, CUSTOM: 0 };
  const afterOvertaken = syncPoliticalRolesAndTitles({
    ...syncedStale,
    stateMetrics: {
      ...syncedStale.stateMetrics,
      rulingPartyId: 'BDP',
      ...syncSeatTotals(overtakenSeats, 'BDP'),
    },
  });
  assert.equal(afterOvertaken.office, 3);
  assert.equal(resolvePlayerOfficeTitle(afterOvertaken), 'Opposition MP');
});

test('45. Independent Candidate Limits, Ward Campaign Engine & Tough Primaries with Trust Penalty and Sabotage', () => {
  // 1. Independent candidate restrictions: allowed VDC/Councillor/MP, blocked from Party Leadership, VP, President, Leader of the Opposition
  const indBase = createInitialGameState({
    playerName: 'Kagiso Solo',
    countryId: 'kalahari',
    partyId: 'IND',
    rng: fixedRng(0.42),
  });
  assert.equal(checkOfficeEligibility({ ...indBase, office: 3 }).eligible, false);
  assert.ok(
    checkOfficeEligibility({ ...indBase, office: 3 }).reasons[0].includes('Independent')
  );
  assert.equal(canContestParliamentSeat({ ...indBase, office: 2 }).allowed, true);
  assert.equal(
    resolvePlayerOfficeTitle({
      ...indBase,
      office: 6,
      isPartyLeader: true,
      playerPartyRole: 'leader',
    }),
    'Independent MP'
  );
  const indSynced = syncPoliticalRolesAndTitles({
    ...indBase,
    office: 5,
    ministry: 'finance',
    isPartyLeader: true,
    playerPartyRole: 'leader',
  });
  assert.equal(indSynced.office, 3);
  assert.equal(indSynced.ministry, null);
  assert.equal(indSynced.isPartyLeader, false);
  assert.equal(launchPartyRolePrimary(indBase, 'leader', fixedRng(0.4)).ok, false);

  const indPrev = createElectionPreview({ ...indBase, office: 3 }, 6, fixedRng(0.2));
  assert.equal(indPrev.baseProbability, 0);
  assert.ok((indPrev.eligibilityWarnings ?? []).some((w) => w.includes('Independent')));

  // 2. Named local party rivals & Ward Campaign Console with diminishing returns + bank ledger outflows
  const base = createInitialGameState({
    playerName: 'Mpho Kgosi',
    countryId: 'kalahari',
    route: 'ruling',
    partyId: 'BDP',
    rng: fixedRng(0.42),
  });
  const rivals = generateLocalPartyRivals(base, fixedRng(0.3));
  assert.ok(rivals.some((r) => r.areaKind === 'ward'));
  assert.ok(rivals.some((r) => r.areaKind === 'village'));
  assert.ok(rivals.some((r) => r.areaKind === 'town'));
  assert.ok(rivals.every((r) => r.partyId !== 'BDP' && r.supportPct >= 14 && r.supportPct <= 62));
  assert.ok(rivals.some((r) => Boolean(r.sourcePersonId)));

  let campState: typeof base = {
    ...base,
    bankBalance: 250000,
    homeWardTrust: 62,
    stats: { approval: 66, integrity: 70, smarts: 68, loyalty: 70 },
    wardCampaign: { ...base.wardCampaign!, localRivals: rivals },
  };
  const preview = createElectionPreview(campState, 1, fixedRng(0.2));
  const oddsBefore = computeElectionWinOdds(campState, preview, 'honest');

  const budgetRes = commitWardCampaignBudget(campState, 15000, fixedRng(0.3));
  assert.equal(budgetRes.ok, true);
  assert.ok(budgetRes.state.following > campState.following);
  assert.ok(budgetRes.state.homeWardTrust > campState.homeWardTrust);
  assert.ok(
    budgetRes.state.bankStatement?.some(
      (s) => s.category === 'political' && s.note.includes('Campaign Budget')
    )
  );
  campState = budgetRes.state;

  const carRes = deployCampaignCar(campState, 2, fixedRng(0.3));
  assert.equal(carRes.ok, true);
  assert.equal(carRes.state.wardCampaign?.carsDeployed, 2);
  assert.ok(
    carRes.state.bankStatement?.some(
      (s) => s.category === 'political' && s.note.includes('Campaign Cars')
    )
  );
  campState = carRes.state;

  const flierRes = distributeCampaignFliers(campState, 'ward_blitz', fixedRng(0.3));
  assert.equal(flierRes.ok, true);
  assert.equal(flierRes.state.wardCampaign?.flierTier, 'ward_blitz');
  assert.ok(
    flierRes.state.bankStatement?.some(
      (s) => s.category === 'political' && s.note.includes('Campaign Fliers')
    )
  );
  campState = flierRes.state;

  const oddsAfter = computeElectionWinOdds(campState, preview, 'honest');
  assert.ok(oddsAfter > oddsBefore, `Expected odds boost (${oddsBefore} -> ${oddsAfter})`);
  assert.ok(
    campState.wardCampaign!.localRivals[0].supportPct < rivals[0].supportPct,
    'Campaign spend should erode rival local support'
  );

  // Diminishing returns: extreme spend never guarantees 100%
  const extremeBonus = computeCampaignEffortBonus({
    budgetSpent: 5_000_000,
    carSpend: 28_000,
    carsDeployed: 8,
    flierSpend: 200_000,
    flierTier: 'saturation',
    lastAreaName: 'Central Ward, Maun',
    localRivals: rivals,
  });
  assert.equal(extremeBonus.diminishingReturnsActive, true);
  assert.ok(extremeBonus.totalOddsBonus <= 26);
  const extremeOdds = computeElectionWinOdds(
    { ...campState, wardCampaign: { ...campState.wardCampaign!, budgetSpent: 5_000_000 } },
    preview,
    'honest'
  );
  assert.ok(extremeOdds <= 94);

  // 3. Tough primaries, immediate trust penalty BEFORE vote, and sabotage after failed higher-role challenge
  const loyalBeforeSeat = campState.stats.loyalty;
  const eldersBeforeSeat = campState.eldersGoodwill ?? 35;
  const launchedSeat = launchSeatPrimary({ ...campState, office: 2 }, 3, fixedRng(0.5));
  assert.equal(launchedSeat.activeModal.type, 'primary_election');
  assert.ok(launchedSeat.stats.loyalty < loyalBeforeSeat, 'Seat challenge must drop loyalty immediately');
  assert.ok((launchedSeat.eldersGoodwill ?? 0) < eldersBeforeSeat, 'Seat challenge must drop elders goodwill immediately');
  if (launchedSeat.activeModal.type === 'primary_election') {
    assert.ok((launchedSeat.activeModal.primary.incumbentStrength ?? 0) >= 60);
  }

  // Higher-role party primary challenge -> immediate trust drop BEFORE ballot
  const challengerBase: typeof base = {
    ...campState,
    office: 3,
    playerPartyId: 'BDP',
    playerPartyRole: 'additional_member',
    partyMembershipYears: 8,
    bankBalance: 600000,
    eldersGoodwill: 70,
    influence: 80,
    stats: { approval: 70, integrity: 70, smarts: 70, loyalty: 88 },
    partyMemberships: { ...campState.partyMemberships, BDP: 'member' as const },
  };
  const roleLaunch = launchPartyRolePrimary(challengerBase, 'leader', fixedRng(0.5));
  assert.equal(roleLaunch.ok, true);
  assert.ok(roleLaunch.state.stats.loyalty < challengerBase.stats.loyalty);
  assert.equal(roleLaunch.state.activeModal.type, 'primary_election');

  // Force defeat on the higher-role challenge -> activates leadership sabotage & blocks wing_endorsement tactic
  const toughPrimary =
    roleLaunch.state.activeModal.type === 'primary_election'
      ? {
          ...roleLaunch.state.activeModal.primary,
          candidates: roleLaunch.state.activeModal.primary.candidates.map((c) =>
            c.isPlayer ? { ...c, strength: 10 } : { ...c, strength: 98 }
          ),
        }
      : null;
  assert.ok(toughPrimary);
  const afterLoss = resolvePrimaryBallot(roleLaunch.state, toughPrimary!, fixedRng(0.95));
  assert.equal(afterLoss.leadershipSabotage?.active, true);
  assert.equal(afterLoss.leadershipSabotage?.endorsementsBlocked, true);
  assert.ok((afterLoss.leadershipSabotage?.backingPenaltyPct ?? 0) > 0);
  assert.ok(
    (afterLoss.chronicleArticles ?? []).some(
      (a) => a.headline.includes('RETALIATION') || a.headline.includes('FEUD') || a.headline.includes('SABOTAGE')
    )
  );

  // Sabotage blocks wing_endorsement tactic and drags election odds down
  const blockedTactic = applyPrimaryTactic(
    afterLoss,
    { ...toughPrimary!, tacticsUsed: [] },
    'wing_endorsement',
    fixedRng(0.5)
  );
  assert.ok(blockedTactic.primary.summary.toLowerCase().includes('sabotage'));
  const oddsWithoutSab = computeElectionWinOdds(
    { ...afterLoss, leadershipSabotage: null },
    preview,
    'honest'
  );
  const oddsWithSab = computeElectionWinOdds(afterLoss, preview, 'honest');
  assert.ok(oddsWithSab < oddsWithoutSab);

  // Annual sabotage tick generates retaliation incident and clears when switching to Independent / another party
  const sabTick = runAnnualSabotageTick(afterLoss, afterLoss.year + 1, fixedRng(0.2));
  assert.ok(sabTick.extraLogs.length > 0);
  assert.ok(sabTick.newArticles.length > 0);
  assert.ok(sabTick.loyaltyDelta < 0);

  const switchedOut = runAnnualSabotageTick(
    { ...afterLoss, playerPartyId: 'IND' },
    afterLoss.year + 1,
    fixedRng(0.2)
  );
  assert.equal(switchedOut.leadershipSabotage, null);
});

test('46. Stage-Gated Rival Display & Rank-Scoped Needs (Territory + Party HQ)', () => {
  // 1. Fresh state starts at VDC stage with ONLY VDC rivals visible
  let s = createInitialGameState({
    playerName: 'Lesego Stage',
    countryId: 'kalahari',
    route: 'ruling',
    partyId: 'BDP',
    rng: fixedRng(0.37),
  });
  assert.equal(getEffectiveCampaignTier(s), 'vdc');
  const initialRivals = getVisibleLocalRivals(s);
  assert.ok(initialRivals.length >= 2);
  assert.ok(initialRivals.every((r) => r.officeTier === 'vdc'));
  assert.equal(getVisibleLocalRivals(s, 'councillor').length, 0);
  assert.equal(getVisibleLocalRivals(s, 'mp').length, 0);

  // Even after winning VDC (office 1), Ward Councillor rivals stay hidden until campaigning starts
  const vdcWon: typeof s = { ...s, office: 1 };
  assert.equal(getEffectiveCampaignTier(vdcWon), 'vdc');
  assert.equal(getVisibleLocalRivals(vdcWon, 'councillor').length, 0);

  // 2. Starting Ward Councillor campaign unlocks Ward rivals while keeping VDC rivals intact
  const wcUnlocked = startCampaignForTier(vdcWon, 'councillor', fixedRng(0.41));
  assert.equal(wcUnlocked.unlockedNew, true);
  s = wcUnlocked.state;
  assert.equal(getEffectiveCampaignTier(s), 'councillor');
  const wcRivals = getVisibleLocalRivals(s, 'councillor');
  assert.ok(wcRivals.length >= 2);
  assert.ok(getVisibleLocalRivals(s, 'vdc').length >= 2, 'VDC background rivals must remain visible');
  assert.equal(getVisibleLocalRivals(s, 'mp').length, 0, 'MP rivals must stay hidden');

  // Primary ballot must select strictly SAME-PARTY candidates (never opposing parties!)
  const wcPrimaryState = launchSeatPrimary({ ...s, bankBalance: 200000 }, 2, fixedRng(0.5));
  assert.equal(wcPrimaryState.activeModal.type, 'primary_election');
  if (wcPrimaryState.activeModal.type === 'primary_election') {
    const prim = wcPrimaryState.activeModal.primary;
    assert.equal(prim.partyId, s.playerPartyId);
    assert.equal(prim.levelLabel, 'Ward (Council)');
    assert.ok(prim.candidates.every((c) => c.partyId === s.playerPartyId));
    assert.ok(
      !wcRivals.some((r) => r.name === prim.incumbentName),
      'Opposing party rivals must NOT compete inside an internal party primary'
    );
  }

  // 3. Starting MP campaign unlocks MP rivals in BOTH Territory & Party HQ -> Primaries
  const mpUnlocked = startCampaignForTier(s, 'mp', fixedRng(0.47));
  assert.equal(mpUnlocked.unlockedNew, true);
  s = mpUnlocked.state;
  const mpRivals = getVisibleLocalRivals(s, 'mp');
  assert.ok(mpRivals.length >= 2);
  const mpPrimaryState = launchSeatPrimary({ ...s, office: 2, bankBalance: 350000 }, 3, fixedRng(0.5));
  assert.equal(mpPrimaryState.activeModal.type, 'primary_election');
  if (mpPrimaryState.activeModal.type === 'primary_election') {
    const prim = mpPrimaryState.activeModal.primary;
    assert.equal(prim.partyId, s.playerPartyId);
    assert.equal(prim.levelLabel, 'Constituency (Parliamentary)');
    assert.ok(prim.candidates.every((c) => c.partyId === s.playerPartyId));
    assert.ok(
      !mpRivals.some((r) => r.name === prim.incumbentName),
      'Opposing party MP rivals must NOT compete inside an internal party primary'
    );
  }

  // 4. Rank-scoped needs match each political office
  const vdcNeeds = buildRankScopedNeedsForState({ ...s, office: 1 });
  assert.ok(vdcNeeds.length >= 4 && vdcNeeds.every((n) => n.scope === 'community'));
  assert.ok(vdcNeeds.some((n) => n.title.toLowerCase().includes('borehole')));

  const wcNeeds = buildRankScopedNeedsForState({ ...s, office: 2 });
  assert.ok(wcNeeds.length >= 4 && wcNeeds.every((n) => n.scope === 'ward'));
  assert.ok(wcNeeds.some((n) => n.title.toLowerCase().includes('feeder roads')));

  const mpNeeds = buildRankScopedNeedsForState({ ...s, office: 3 });
  assert.ok(mpNeeds.some((n) => n.scope === 'constituency'));
  assert.ok(mpNeeds.some((n) => n.scope === 'national'));
  assert.ok(mpNeeds.some((n) => n.title.toLowerCase().includes('inflation')));

  const presNeeds = buildRankScopedNeedsForState({ ...s, office: 6, route: 'ruling' });
  assert.ok(presNeeds.some((n) => n.scope === 'national' && (n.costTreasuryM ?? 0) > 0));
  assert.ok(presNeeds.some((n) => n.scope === 'constituency'));

  // 5. Addressing needs deducts AP/cash or Treasury and updates live indicators
  const vdcFunded: typeof s = { ...s, office: 1, actionPoints: 3, bankBalance: 50000 };
  const addVdc = addressRankScopedNeed(vdcFunded, 'need_vdc_water');
  assert.equal(addVdc.ok, true);
  assert.equal(addVdc.state.actionPoints, 2);
  assert.ok(addVdc.state.homeWardTrust > vdcFunded.homeWardTrust);
  assert.ok(addVdc.state.bankStatement?.some((entry) => entry.note.includes('Borehole')));

  const presState: typeof s = {
    ...s,
    office: 6,
    route: 'ruling',
    actionPoints: 3,
    stateMetrics: { ...s.stateMetrics, treasury: 500, inflationRate: 12.0 },
  };
  const addNat = addressRankScopedNeed(presState, 'need_nat_inflation');
  assert.equal(addNat.ok, true);
  assert.ok(addNat.state.stateMetrics.inflationRate < 12.0);
  assert.ok(addNat.state.stateMetrics.treasury < 500);
});

test('47. True Same-Party Primaries, Nomination Fee Payers & Population-Scaled Thresholds', () => {
  // 1. Every ward has explicit population consistent with home settlement population
  const base = createInitialGameState({
    playerName: 'Kabo Nominee',
    countryId: 'kalahari',
    homeVillageId: 's_serowe',
    partyId: 'BDP',
    rng: fixedRng(0.42),
  });
  const homeSettlement = base.settlements.find((s) => s.id === 's_serowe');
  assert.ok(homeSettlement && homeSettlement.population > 0);
  assert.ok(base.wards.every((w) => w.population > 0 && w.voters > 0));
  const wardPopSum = base.wards.reduce((sum, w) => sum + w.population, 0);
  assert.equal(wardPopSum, homeSettlement!.population);

  // 2. Party Member: nomination fee paid by PARTY treasury, NOT personal bank
  const partyBeforeBank = 50000;
  const partyBeforeTreasury = base.partyAssets.BDP.partyTreasury;
  const partyState = { ...base, office: 1 as const, bankBalance: partyBeforeBank };
  const partyPreview = createElectionPreview(partyState, 2, fixedRng(0.3));
  assert.equal(partyPreview.nominationFeePayer, 'party');
  assert.equal(partyPreview.isPrimary, false);
  assert.ok((partyPreview.areaPopulation ?? 0) > 0);
  const afterPartyElection = resolveElection(partyState, partyPreview, 'honest', fixedRng(0.99));
  assert.equal(afterPartyElection.bankBalance, partyBeforeBank, 'Party member personal bank must NOT pay nomination fee');
  assert.ok(
    afterPartyElection.partyAssets.BDP.partyTreasury < partyBeforeTreasury ||
      afterPartyElection.partyAssets.BDP.partyDebt > base.partyAssets.BDP.partyDebt,
    'Party treasury/debt must cover nomination fee'
  );
  assert.ok(afterPartyElection.logs.some((l) => l.detail.includes('covered by BDP party treasury')));

  // 3. Independent Candidate: bypasses primaries & pays nomination fee personally (recorded in Bank Statement)
  const indBase = createInitialGameState({
    playerName: 'Mpho Independent',
    countryId: 'kalahari',
    homeVillageId: 's_maun',
    partyId: 'IND',
    rng: fixedRng(0.42),
  });
  assert.equal(shouldTriggerPrimary(indBase, 1), false);
  assert.equal(shouldTriggerPrimary(indBase, 2), false);
  assert.equal(shouldTriggerPrimary(indBase, 3), false);

  // Blocked when personal bank cannot cover nomination fee
  const brokeInd = { ...indBase, bankBalance: 100 };
  const indPreview = createElectionPreview(indBase, 2, fixedRng(0.3));
  assert.equal(indPreview.nominationFeePayer, 'player');
  const blockedInd = resolveElection(brokeInd, indPreview, 'honest', fixedRng(0.5));
  assert.equal(blockedInd.bankBalance, 100);
  assert.ok(blockedInd.logs.some((l) => l.headline.includes('Insufficient Funds')));

  // Succeeds when affordable and logs exact ledger debit
  const fundedInd = { ...indBase, bankBalance: 50000 };
  const paidInd = resolveElection(fundedInd, indPreview, 'honest', fixedRng(0.99));
  assert.equal(paidInd.bankBalance, 50000 - (indPreview.nominationFee ?? indPreview.cost));
  assert.ok(
    paidInd.bankStatement?.some(
      (entry) =>
        entry.category === 'political' &&
        entry.type === 'outflow' &&
        entry.note.includes('General Election Nomination Fee')
    )
  );

  // 4. Population-scaled follower & influence thresholds punish fresh newcomers in primaries & general elections
  const newcomer = { ...base, following: 40, influence: 5, stats: { ...base.stats, loyalty: 30, approval: 35 } };
  const veteran = { ...base, following: 45000, influence: 82, stats: { ...base.stats, loyalty: 88, approval: 82 } };
  const newPrimary = createPrimaryElection(newcomer, 2, fixedRng(0.4));
  const vetPrimary = createPrimaryElection(veteran, 2, fixedRng(0.4));
  assert.ok(newPrimary.candidates.every((c) => c.partyId === 'BDP' && (c.intraPartyFollowers ?? 0) > 0 && (c.partyStanding ?? 0) > 0));
  assert.ok(vetPrimary.playerSharePct > newPrimary.playerSharePct, 'Veteran with higher party followers/standing must lead primary odds');

  const genPrevNew = createElectionPreview(newcomer, 2, fixedRng(0.3));
  const genPrevVet = createElectionPreview(veteran, 2, fixedRng(0.3));
  assert.ok(
    computeElectionWinOdds(veteran, genPrevVet, 'honest') >
      computeElectionWinOdds(newcomer, genPrevNew, 'honest'),
    'Veteran with higher followers & influence must strongly outpace newcomer'
  );
  assert.ok(computeElectionWinOdds(newcomer, genPrevNew, 'honest') < 30, 'Fresh newcomer should not be favored');
});

test('48. Strict Citizens & Politicians Separation: Zero Overlap, Romance Block & Independent Aging/Heir Wipe', () => {
  let state = createInitialGameState({
    playerName: 'TwoPool Tester',
    countryId: 'kalahari',
    partyId: 'BDP',
    rng: fixedRng(0.41),
  });
  state = {
    ...state,
    bankBalance: 600000,
    actionPoints: 10,
    ownedAssets: ['asset_suv'],
    ownedHousingIds: ['house_mansion'],
    popularityScore: 88,
    children: [{ id: 'heir_tp', name: 'Palesa TwoPool', age: 22, gender: 'Daughter' as const, smarts: 74, isHeir: true }],
  };

  // 1. Disjoint arrays, zero overlapping IDs, zero shared object references, explicit roleType flags
  const citizens = getCitizensPool(state);
  const politicians = getPoliticiansPool(state);
  assert.ok(citizens.length >= 40);
  assert.ok(politicians.length >= 18);
  assert.ok(citizens.every((c) => c.roleType === 'citizen' && c.directoryCategory === 'citizen'));
  assert.ok(politicians.every((p) => p.roleType === 'politician' && p.directoryCategory === 'politician'));

  const polIds = new Set(politicians.map((p) => p.id));
  const polRefs = new Set<object>(politicians);
  assert.ok(citizens.every((c) => !polIds.has(c.id)), 'citizens[] and politicians[] must have zero overlapping IDs');
  assert.ok(citizens.every((c) => !polRefs.has(c)), 'citizens[] and politicians[] must share zero object references');

  // 2. Local rivals & primary contenders NEVER draw from citizens[]
  const wcState = startCampaignForTier(state, 'councillor', fixedRng(0.35)).state;
  const citizenIds = new Set(getCitizensPool(wcState).map((c) => c.id));
  const citizenNames = new Set(getCitizensPool(wcState).map((c) => c.name.trim().toLowerCase()));
  const rivals = wcState.wardCampaign?.localRivals ?? [];
  assert.ok(rivals.length >= 2);
  assert.ok(
    rivals.every(
      (r) => (!r.sourcePersonId || !citizenIds.has(r.sourcePersonId)) && !citizenNames.has(r.name.trim().toLowerCase())
    ),
    'Local rivals must NEVER come from citizens[]'
  );
  const primary = createPrimaryElection(wcState, 2, fixedRng(0.45));
  assert.ok(
    primary.candidates
      .filter((c) => c.id !== 'player')
      .every((c) => !citizenIds.has(c.id) && !citizenNames.has(c.name.trim().toLowerCase())),
    'Primary contenders must NEVER come from citizens[]'
  );

  // 3. Romance/dating/proposing strictly BLOCKED for politicians, rivals, and party leadership
  const targetPol = politicians[0];
  assert.equal(isRestrictedFromRomance(wcState, targetPol).blocked, true);
  assert.equal(dateSocialNpc(wcState, targetPol.id, 'ask_out', fixedRng(0.05)).accepted, false);
  assert.equal(dateSocialNpc(wcState, targetPol.id, 'buy_gift', fixedRng(0.05)).ok, false);
  assert.equal(dateSocialNpc(wcState, targetPol.id, 'propose', fixedRng(0.05)).ok, false);

  // Even if a citizen shares a name with a named rival or party leader, romance guard blocks them
  const spoofedRival = {
    ...citizens[0],
    name: rivals[0].name,
  };
  const spoofedState = {
    ...wcState,
    citizens: [spoofedRival, ...citizens.slice(1)],
  };
  assert.equal(isRestrictedFromRomance(spoofedState, spoofedRival).blocked, true);
  assert.equal(dateSocialNpc(spoofedState, spoofedRival.id, 'ask_out', fixedRng(0.05)).ok, false);

  // 4. Allies & political networking still work on politicians separately
  const hiredPol = hireSocialNpc(wcState, targetPol.id, 'aide');
  assert.equal(hiredPol.ok, true);
  assert.ok(getPoliticiansPool(hiredPol.state).some((p) => p.id === targetPol.id && p.isAlly));
  assert.equal(getCitizensPool(hiredPol.state).some((c) => c.id === targetPol.id), false);

  // 5. Everyday citizen dating & marrySpouse stay strictly inside citizens[]
  const married = marrySpouse(wcState, fixedRng(0.15));
  assert.ok(married.spouse);
  const spouseName = married.spouse!.name.trim().toLowerCase();
  assert.equal(
    politicians.some((p) => p.name.trim().toLowerCase() === spouseName),
    false,
    'marrySpouse must NEVER marry a politician'
  );
  assert.equal(
    rivals.some((r) => r.name.trim().toLowerCase() === spouseName),
    false,
    'marrySpouse must NEVER marry a rival'
  );

  // 6. Independent rotation keeps both pools disjoint with roleType preserved
  const rotatedPools = rotatePeoplePoolsHalfYear(hiredPol.state, fixedRng(0.55));
  const rotPolIds = new Set(rotatedPools.politicians.map((p) => p.id));
  assert.ok(rotatedPools.citizens.every((c) => c.roleType === 'citizen' && !rotPolIds.has(c.id)));
  assert.ok(rotatedPools.politicians.every((p) => p.roleType === 'politician'));
  assert.ok(rotatedPools.politicians.some((p) => p.id === targetPol.id && p.isAlly));

  // 7. Death & Heir succession wipes Allies across BOTH citizens[] and politicians[]
  const dead = triggerDeath(hiredPol.state, 'Old age', fixedRng(0.5));
  assert.equal(getCitizensPool(dead).filter((p) => p.isAlly).length, 0);
  assert.equal(getPoliticiansPool(dead).filter((p) => p.isAlly).length, 0);

  const heir = continueAsHeir(dead, fixedRng(0.5));
  assert.equal(getCitizensPool(heir).filter((p) => p.isAlly).length, 0);
  assert.equal(getPoliticiansPool(heir).filter((p) => p.isAlly).length, 0);
  assert.ok(Math.max(...getCitizensPool(heir).map((c) => c.age)) <= 72);
  assert.ok(Math.max(...getPoliticiansPool(heir).map((p) => p.age)) <= 60);
});

test('49. Stricter 5-Gate Party HQ Membership, Open-Window Primaries vs Cycle-Gated General Elections & Nomination Forfeiture', () => {
  const base = createInitialGameState({
    playerName: 'Gatekeeper Tester',
    countryId: 'kalahari',
    partyId: 'IND',
    rng: fixedRng(0.42),
  });

  // 1. Fresh citizen fails ALL/most of the 4 Party HQ gates and cannot join even with lucky RNG
  const freshEval = evaluatePartyMembershipChance(base, 'BDP');
  assert.equal(freshEval.eligible, false);
  assert.equal(freshEval.checks.length, 4);
  const blockedFresh = applyForPartyMembership({ ...base, actionPoints: 3 }, 'BDP', fixedRng(0.01));
  assert.equal(blockedFresh.accepted, false);
  assert.equal(isPartyMember(blockedFresh.state, 'BDP'), false);

  // Check each prerequisite individually blocks membership
  const qualified = {
    ...base,
    actionPoints: 3,
    influence: PARTY_MEMBERSHIP_REQUIREMENTS.minInfluence + 5,
    following: PARTY_MEMBERSHIP_REQUIREMENTS.minFollowers + 100,
    criminalRecord: [],
    crimeHeat: 0,
    sealedIndictments: 0,
    sponsoredParties: {
      ...base.sponsoredParties,
      BDP: PARTY_MEMBERSHIP_REQUIREMENTS.minDonationsAndSponsorships,
    },
  };
  assert.equal(evaluatePartyMembershipChance(qualified, 'BDP').eligible, true);
  assert.equal(evaluatePartyMembershipChance({ ...qualified, influence: 5 }, 'BDP').eligible, false);
  assert.equal(
    evaluatePartyMembershipChance(
      { ...qualified, sponsoredParties: { ...qualified.sponsoredParties, BDP: 0 } },
      'BDP'
    ).eligible,
    false
  );
  assert.equal(evaluatePartyMembershipChance({ ...qualified, crimeHeat: 60 }, 'BDP').eligible, false);
  assert.equal(evaluatePartyMembershipChance({ ...qualified, following: 10 }, 'BDP').eligible, false);

  // Qualifying via Bank Statement donation/sponsorship ledger entry also satisfies Donations gate
  const ledgerQualified = {
    ...qualified,
    sponsoredParties: { ...qualified.sponsoredParties, BDP: 0 },
    bankStatement: [
      {
        id: 'tx_don_1',
        year: base.year,
        halfYear: 0 as const,
        category: 'political',
        type: 'outflow' as const,
        amount: 6000,
        balanceAfter: 10000,
        note: 'Community borehole donation (-P6,000)',
      },
    ],
  };
  assert.equal(evaluatePartyMembershipChance(ledgerQualified, 'BDP').eligible, true);

  // Qualified applicant passes membership vetting
  const joined = applyForPartyMembership(qualified, 'BDP', fixedRng(0.01));
  assert.equal(joined.accepted, true);
  assert.equal(isPartyMember(joined.state, 'BDP'), true);

  // 2. Open-window primaries work BEFORE the General Election year, while General Elections stay locked until cycle year
  const memberPreCycle = {
    ...joined.state,
    year: 2028,
    nextGeneralElectionYear: 2034,
    office: 1 as const,
  };
  assert.equal(getGeneralElectionWindowStatus(memberPreCycle).isOpen, false);
  assert.equal(canEnterGeneralElectionNow(memberPreCycle, 2).allowed, false);

  // Primary can still be contested anytime in 2028!
  assert.equal(shouldTriggerPrimary(memberPreCycle, 2), true);
  const primObj = createPrimaryElection(memberPreCycle, 2, fixedRng(0.4));
  const wonPrimaryState = resolvePrimaryBallot(
    memberPreCycle,
    {
      ...primObj,
      candidates: primObj.candidates.map((c) => ({ ...c, strength: c.isPlayer ? 99 : 5 })),
    },
    fixedRng(0.5)
  );
  assert.equal(wonPrimaryState.primaryWonForOffice, 2);
  assert.ok(wonPrimaryState.primaryNominationSeat);
  assert.equal(wonPrimaryState.primaryNominationSeat!.office, 2);
  assert.equal(wonPrimaryState.primaryNominationSeat!.partyId, 'BDP');

  // Ticket persists across non-election year into the 2034 General Election window
  const carriedState = { ...wonPrimaryState, year: 2034 };
  assert.equal(getGeneralElectionWindowStatus(carriedState).isOpen, true);
  assert.equal(canEnterGeneralElectionNow(carriedState, 2).allowed, true);

  // 3. Losing the General Election FORFEITS primaryNominationSeat and forces re-contesting a fresh primary!
  // Under deterministic highest-% wins, player loses when rival support exceeds player support.
  const trailingState = {
    ...carriedState,
    following: 120,
    influence: 10,
    stats: { ...carriedState.stats, approval: 18 },
    wardCampaign: {
      ...carriedState.wardCampaign!,
      localRivals: (carriedState.wardCampaign?.localRivals ?? []).map((r) => ({
        ...r,
        supportPct: Math.max(45, r.supportPct + 25),
      })),
    },
  };
  const preview = createElectionPreview(trailingState, 2, fixedRng(0.3));
  const afterLoss = resolveElection(trailingState, preview, 'honest', fixedRng(0.99));
  assert.equal(afterLoss.office, 1);
  assert.equal(afterLoss.primaryWonForOffice, null, 'Lost General Election must clear primaryWonForOffice');
  assert.equal(afterLoss.primaryNominationSeat, null, 'Lost General Election must forfeit primaryNominationSeat');
  assert.equal(afterLoss.activeContestedOffice, null, 'Lost General Election must clear activeContestedOffice');
  assert.equal(shouldTriggerPrimary(afterLoss, 2), true, 'Must re-contest primary after losing General Election');
  assert.equal(canEnterGeneralElectionNow(afterLoss, 2).allowed, false, 'Cannot re-enter General Ballot without winning a fresh primary');
  assert.ok(afterLoss.logs.some((l) => l.detail.includes('Nomination forfeited')));
});

test('50. Player % Standings, Strict Contest-Tier Filter, Deterministic Highest-% Wins, General Election Breakdown, Tough Congress Odds & Single Nomination Lock', () => {
  let s = createInitialGameState({
    playerName: 'Mpho Kgosi',
    countryId: 'kalahari',
    partyId: 'BDP',
    rng: fixedRng(0.41),
  });
  s = {
    ...s,
    year: 2034,
    nextGeneralElectionYear: 2034,
    enteredPolitics: true,
    partyMemberships: { ...s.partyMemberships, BDP: 'member' },
    actionPoints: 5,
    bankBalance: 250000,
    following: 3500,
    influence: 55,
    stats: { ...s.stats, loyalty: 85, approval: 64 },
  };
  // Unlock councillor & mp tiers so mixed rivals exist in wardCampaign.localRivals
  s = startCampaignForTier(s, 'mp', fixedRng(0.35)).state;
  // Before winning a primary, party member must NOT appear on MP standings
  assert.equal(getActiveContestStandings(s, 'mp').some((r) => r.isPlayer), false);

  // Win MP primary so player is genuinely nominated for MP
  const mpPrimary = createPrimaryElection(s, 3, fixedRng(0.35));
  const nominatedMpState = resolvePrimaryBallot(
    s,
    {
      ...mpPrimary,
      candidates: mpPrimary.candidates.map((c) => ({ ...c, strength: c.isPlayer ? 95 : 10 })),
    },
    fixedRng(0.5)
  );

  // 1. Player % appears alongside rivals & sorted strictly highest % first
  const mpStandings = getActiveContestStandings(nominatedMpState, 'mp');
  assert.ok(mpStandings.some((r) => r.isPlayer && r.name === s.playerName));
  assert.ok(mpStandings.every((r) => r.officeTier === 'mp'), 'Standings must strictly include only MP tier');
  for (let i = 1; i < mpStandings.length; i++) {
    assert.ok(mpStandings[i - 1].supportPct >= mpStandings[i].supportPct, 'Standings must be sorted highest % first');
  }
  assert.equal(
    mpStandings.reduce((acc, r) => acc + r.supportPct, 0),
    100,
    'Normalized contest standings must sum to 100%'
  );

  // 2. Strict contest-tier filter when nominated for VDC (never mixes Councillor or MP rivals!)
  const vdcNomState = {
    ...s,
    activeContestedOffice: 'vdc' as const,
    primaryWonForOffice: 1 as const,
    primaryNominationSeat: {
      office: 1 as const,
      partyId: 'BDP' as const,
      areaName: s.homeWard,
      levelLabel: 'Ward (Council)' as const,
      wonYear: 2034,
    },
  };
  assert.equal(getActiveNominationOffice(vdcNomState), 1);
  assert.equal(getActiveContestTier(vdcNomState), 'vdc');
  const vdcStrict = getActiveContestStandings(vdcNomState);
  assert.ok(vdcStrict.some((r) => r.isPlayer));
  assert.ok(vdcStrict.every((r) => r.officeTier === 'vdc'), 'VDC nomination must show ONLY VDC rivals');

  // 3. Single Active Nomination Lock blocks contesting Councillor & MP while nominated for VDC/Councillor
  const wcNomState = {
    ...s,
    activeContestedOffice: 'councillor' as const,
    primaryWonForOffice: 2 as const,
    primaryNominationSeat: {
      office: 2 as const,
      partyId: 'BDP' as const,
      areaName: s.homeWard,
      levelLabel: 'Ward (Council)' as const,
      wonYear: 2034,
    },
  };
  assert.equal(canEnterGeneralElectionNow(wcNomState, 1).allowed, false);
  assert.equal(canEnterGeneralElectionNow(wcNomState, 3).allowed, false);
  assert.equal(canEnterGeneralElectionNow(wcNomState, 2).allowed, true);
  const blockedMpPrimary = launchSeatPrimary(wcNomState, 3, fixedRng(0.5));
  assert.notEqual(blockedMpPrimary.activeModal.type, 'primary_election');
  assert.ok(blockedMpPrimary.logs[0].headline.includes('Nomination Locked'));

  // Withdrawing cleanly unlocks other offices
  const withdrawn = withdrawActiveNomination(wcNomState);
  assert.equal(withdrawn.ok, true);
  assert.equal(getActiveNominationOffice(withdrawn.state), null);
  assert.equal(canEnterGeneralElectionNow(withdrawn.state, 1).allowed, true);

  // 4. Deterministic Highest-%-Wins regardless of RNG roll!
  const strongVdcState = {
    ...vdcNomState,
    following: 12000,
    influence: 88,
    stats: { ...vdcNomState.stats, approval: 90 },
  };
  const winPreview = createElectionPreview(strongVdcState, 1, fixedRng(0.3));
  // Even with worst-case RNG (0.99), highest % MUST STILL WIN!
  const afterWin = resolveElection(strongVdcState, winPreview, 'honest', fixedRng(0.99));
  assert.equal(afterWin.activeModal.type, 'election_result');
  if (afterWin.activeModal.type === 'election_result') {
    const res = afterWin.activeModal.result;
    assert.equal(res.won, true);
    assert.equal(res.rows[0].isPlayer, true, 'Highest final % row must be the player when won');
    assert.equal(res.playerRank, 1);
    assert.ok(res.rankLabel.includes('Winner'));
    assert.ok(res.marginPct > 0 && res.marginVotes > 0);
    assert.equal(
      res.rows.reduce((sum, r) => sum + (r.votes ?? 0), 0),
      res.totalVotesCast,
      'Raw votes must reconcile to totalVotesCast'
    );
    assert.ok(res.playerVotes > (res.rows[1]?.votes ?? 0));
  }
  assert.equal(afterWin.office, 1);
  assert.equal(afterWin.activeContestedOffice, 'vdc');
  assert.ok(
    afterWin.chronicleArticles?.some((a) => a.headline.includes('Wins VDC Member')),
    'Chronicle must publish General Election result summary'
  );

  // Even with best-case RNG (0.01), lower % MUST LOSE!
  const weakVdcState = {
    ...vdcNomState,
    following: 50,
    influence: 5,
    stats: { ...vdcNomState.stats, approval: 12 },
    wardCampaign: {
      ...vdcNomState.wardCampaign!,
      localRivals: (vdcNomState.wardCampaign?.localRivals ?? []).map((r) => ({
        ...r,
        supportPct: Math.max(48, r.supportPct + 25),
      })),
    },
  };
  const lossPreview = createElectionPreview(weakVdcState, 1, fixedRng(0.3));
  const afterLoss = resolveElection(weakVdcState, lossPreview, 'honest', fixedRng(0.01));
  assert.equal(afterLoss.activeModal.type, 'election_result');
  if (afterLoss.activeModal.type === 'election_result') {
    const res = afterLoss.activeModal.result;
    assert.equal(res.won, false);
    assert.equal(res.rows[0].isPlayer, false, 'Highest final % row must be the winning rival when lost');
    assert.ok(res.playerRank >= 2);
    assert.ok(res.marginPct < 0 && res.marginVotes < 0);
    assert.ok((res.rows[0].votes ?? 0) > res.playerVotes);
  }
  assert.equal(afterLoss.activeContestedOffice, null);

  // 5. Primary ballot deterministically sorts highest votes first and aligns won === sorted[0].isPlayer
  const prim = createPrimaryElection(s, 2, fixedRng(0.4));
  const resolvedPrim = resolvePrimaryBallot(
    s,
    {
      ...prim,
      candidates: prim.candidates.map((c) => ({ ...c, strength: c.isPlayer ? 88 : 18 })),
    },
    fixedRng(0.5)
  );
  assert.equal(resolvedPrim.activeModal.type, 'primary_election');
  if (resolvedPrim.activeModal.type === 'primary_election') {
    const p = resolvedPrim.activeModal.primary;
    assert.equal(p.won, true);
    assert.equal(p.candidates[0].isPlayer, true);
    assert.ok(p.candidates[0].votes >= p.candidates[1].votes);
  }

  // 6. National General Election Tally attaches playerPerformance
  const tally = createGeneralElectionTally(wcNomState, fixedRng(0.4));
  assert.ok(tally.playerPerformance);
  assert.equal(tally.playerPerformance!.rows[0].isPlayer, tally.playerPerformance!.won);

  // 7. Tougher Elective Party Congress odds for newcomers vs seasoned donors/veterans
  const newcomer = {
    ...s,
    office: 3 as const,
    partyMembershipYears: 1,
    following: 600,
    influence: 35,
    sponsoredParties: { ...s.sponsoredParties, BDP: 0 },
    stats: { ...s.stats, loyalty: 68 },
  };
  const veteran = {
    ...s,
    office: 3 as const,
    partyMembershipYears: 10,
    following: 32000,
    influence: 90,
    sponsoredParties: { ...s.sponsoredParties, BDP: 120000 },
    stats: { ...s.stats, loyalty: 95 },
  };
  const newcomerOdds = evaluateCongressRoleOdds(newcomer, 'leader');
  const veteranOdds = evaluateCongressRoleOdds(veteran, 'leader');
  assert.equal(newcomerOdds.isNewcomer, true);
  assert.ok(
    newcomerOdds.difficulty === 'Longshot' || newcomerOdds.difficulty === 'Tough Uphill',
    `Newcomer Party President bid should be hard, got ${newcomerOdds.difficulty}`
  );
  assert.ok(
    veteranOdds.winChancePct > newcomerOdds.winChancePct + 20,
    `Veteran (${veteranOdds.winChancePct}%) should have much better Congress odds than newcomer (${newcomerOdds.winChancePct}%)`
  );
  assert.ok(veteranOdds.playerStrength > newcomerOdds.playerStrength);

  // Immediate trust penalty stays enforced when launching Congress primary
  const congressLaunch = launchPartyRolePrimary(veteran, 'leader', fixedRng(0.5));
  assert.equal(congressLaunch.ok, true);
  assert.ok(congressLaunch.state.stats.loyalty < veteran.stats.loyalty);
});

test('51. Grassroots Fundraiser Dinner Flop & Debt Risk', () => {
  const base = createInitialGameState({
    playerName: 'Fundraiser Tester',
    countryId: 'kalahari',
    partyId: 'BDP',
    rng: fixedRng(0.1), // triggers flop rng (< 0.28)
  });
  const stateWithAP = { ...base, actionPoints: 5, bankBalance: 5000, bankDebt: 0 };
  const afterFlop = performAction(stateWithAP, 'grassroots_fundraiser', fixedRng(0.1));
  assert.ok((afterFlop.bankStatement ?? []).some((s) => s?.note?.includes('Fundraiser Dinner Flop')));
  assert.ok((afterFlop.logs ?? []).some((l) => l?.headline?.includes('Fundraiser Dinner Flopped')));
});

test('52. Primary-Only Nomination, Single Contested Office Isolation, Election Day Ballot Popup (Fair vs Rig), Deterministic Winner & Half-Year Rival Grinding', async () => {
  const {
    getActiveContestedOffice,
    resolveGeneralElectionBallotChoice,
    getRigBallotParameters,
    finalizeGeneralElectionTally,
    officeIdToContestedTier,
  } = await import('./engine');

  // 1. Fresh game defaults to null (NO auto-nomination)
  let s = createInitialGameState({
    playerName: 'Kabo Modise',
    countryId: 'kalahari',
    partyId: 'BDP',
    rng: fixedRng(0.42),
  });
  assert.equal(s.activeContestedOffice, null);
  assert.equal(getActiveContestedOffice(s), null);

  // 2. When activeContestedOffice === null, player MUST NOT appear on ANY tier standings or General Election local ballot
  assert.equal(getActiveContestStandings(s, 'vdc').some((r) => r.isPlayer), false);
  assert.equal(getActiveContestStandings(s, 'councillor').some((r) => r.isPlayer), false);
  assert.equal(getActiveContestStandings(s, 'mp').some((r) => r.isPlayer), false);
  const npcOnlyTally = createGeneralElectionTally(s, fixedRng(0.4));
  assert.equal(npcOnlyTally.playerPerformance, undefined, 'No player ballot row when activeContestedOffice is null');

  // 3. Party member launching a campaign tier or entering a primary does NOT set activeContestedOffice yet!
  const unlockedParty = startCampaignForTier(s, 'councillor', fixedRng(0.4)).state;
  assert.equal(getActiveContestedOffice(unlockedParty), null, 'Unlocking rival tier must not nominate party member');

  const launchedPrimaryState = launchSeatPrimary(unlockedParty, 2, fixedRng(0.4));
  assert.equal(getActiveContestedOffice(launchedPrimaryState), null, 'Launching primary must NOT set activeContestedOffice before winning');
  assert.equal(launchedPrimaryState.activeModal.type, 'primary_election');

  // 3b. Losing a primary keeps activeContestedOffice as null (never nominated, never on General Election ballot)
  if (launchedPrimaryState.activeModal.type === 'primary_election') {
    const losingBallot = {
      ...launchedPrimaryState.activeModal.primary,
      candidates: launchedPrimaryState.activeModal.primary.candidates.map((c) => ({
        ...c,
        strength: c.isPlayer ? 5 : 95,
      })),
    };
    const afterPrimLoss = resolvePrimaryBallot(launchedPrimaryState, losingBallot, fixedRng(0.5));
    assert.equal(afterPrimLoss.activeContestedOffice, null, 'Primary loss must keep activeContestedOffice null');
    assert.equal(getActiveContestStandings(afterPrimLoss, 'councillor').some((r) => r.isPlayer), false);
  }

  // 3c. Winning the primary IS what sets activeContestedOffice for party members and isolates player to that single tier
  const winningBallot =
    launchedPrimaryState.activeModal.type === 'primary_election'
      ? {
          ...launchedPrimaryState.activeModal.primary,
          candidates: launchedPrimaryState.activeModal.primary.candidates.map((c) => ({
            ...c,
            strength: c.isPlayer ? 95 : 10,
          })),
        }
      : createPrimaryElection(unlockedParty, 2, fixedRng(0.4));
  const selected = resolvePrimaryBallot(launchedPrimaryState, winningBallot, fixedRng(0.5));
  assert.equal(getActiveContestedOffice(selected), 'councillor');
  assert.equal(getActiveContestStandings(selected, 'vdc').some((r) => r.isPlayer), false);
  assert.equal(getActiveContestStandings(selected, 'councillor').some((r) => r.isPlayer), true);
  assert.equal(getActiveContestStandings(selected, 'mp').some((r) => r.isPlayer), false);

  // 3d. Independent bypasses primaries completely (direct registration path)
  const indState = { ...s, playerPartyId: 'IND' as const, activeContestedOffice: officeIdToContestedTier(1) };
  assert.equal(shouldTriggerPrimary(indState, 1), false);
  assert.equal(getActiveContestStandings(indState, 'vdc').some((r) => r.isPlayer), true);

  // 4. General Election triggers Ballot Action Popup ('general_election_ballot') when activeContestedOffice !== null
  const readyState = {
    ...selected,
    enteredPolitics: true,
    year: 2033,
    halfYear: 1 as const,
    nextGeneralElectionYear: 2034,
    bankBalance: 200000,
    following: 18000,
    influence: 90,
    stats: { ...selected.stats, approval: 92, loyalty: 88 },
    partyMemberships: { ...selected.partyMemberships, BDP: 'member' as const },
  };
  const electionDay = advanceHalfYear(readyState, fixedRng(0.5));
  assert.equal(electionDay.activeModal.type, 'general_election_ballot');

  // 5. Fair vote: highest % wins deterministically, awards exact office (2 = Councillor), carries forward activeContestedOffice for incumbent defense
  const afterFair = resolveGeneralElectionBallotChoice(electionDay, 'fair', fixedRng(0.99));
  assert.equal(afterFair.activeContestedOffice, 'councillor');
  assert.equal(afterFair.activeModal.type, 'general_election_tally');
  if (afterFair.activeModal.type === 'general_election_tally') {
    const perf = afterFair.activeModal.tally.playerPerformance!;
    assert.equal(perf.won, true);
    assert.equal(perf.rows[0].isPlayer, true);
    const finalized = finalizeGeneralElectionTally(afterFair, afterFair.activeModal.tally, fixedRng(0.5));
    assert.equal(finalized.office, 2, 'Winning Councillor general election must award office = 2');
    assert.equal(finalized.activeContestedOffice, 'councillor');
  }

  // 6. Attempt to Rig Election (caught): disqualifies, removes office, expels from party, criminal record + Bank Statement fine
  const rigReady = {
    ...readyState,
    office: 1 as const,
    activeModal: electionDay.activeModal,
  };
  const rigParams = getRigBallotParameters(rigReady, 'councillor');
  assert.ok(rigParams.rigRiskPct >= 32);
  const afterCaughtRig = resolveGeneralElectionBallotChoice(rigReady, 'rig', fixedRng(0.01));
  assert.equal(afterCaughtRig.office, 0, 'Caught rigging removes current office');
  assert.equal(afterCaughtRig.playerPartyId, 'IND', 'Caught rigging expels player from party');
  assert.equal(afterCaughtRig.activeContestedOffice, null);
  assert.ok(
    afterCaughtRig.criminalRecord.some((r) => r.includes('Electoral Fraud')),
    'Caught rigging records criminal offense'
  );
  assert.ok(
    (afterCaughtRig.bankStatement ?? []).some((b) => b.note.includes('Electoral Fraud Fine')),
    'Caught rigging logs fine in Bank Statement'
  );

  // 7. Attempt to Rig Election (uncaught): boosts vote share & wins deterministically
  const trailingBallot = {
    ...readyState,
    activeModal: {
      type: 'general_election_ballot' as const,
      contestedTier: 'councillor' as const,
      areaName: readyState.homeWard,
      areaPopulation: 5000,
      standings: [
        { id: 'r1', name: 'Rival Lead', partyId: 'BNF' as const, supportPct: 40, isPlayer: false, officeTier: 'councillor' as const, roleLabel: 'Ward Rival', areaName: readyState.homeWard },
        { id: 'player', name: readyState.playerName, partyId: 'BDP' as const, supportPct: 35, isPlayer: true, officeTier: 'councillor' as const, roleLabel: 'Your Ward Bid', areaName: readyState.homeWard },
        { id: 'r2', name: 'Rival Two', partyId: 'BCP' as const, supportPct: 25, isPlayer: false, officeTier: 'councillor' as const, roleLabel: 'Ward Rival', areaName: readyState.homeWard },
      ],
      ...rigParams,
    },
  };
  const afterCleanRig = resolveGeneralElectionBallotChoice(trailingBallot, 'rig', fixedRng(0.99));
  assert.equal(afterCleanRig.activeModal.type, 'general_election_tally');
  if (afterCleanRig.activeModal.type === 'general_election_tally') {
    const perf = afterCleanRig.activeModal.tally.playerPerformance!;
    assert.equal(perf.won, true, 'Uncaught rig boost flipping player to #1 must win');
    assert.equal(perf.rows[0].isPlayer, true);
  }

  // 8. Half-year rival tick dynamically shifts rival support %
  const beforeRivals = selected.wardCampaign!.localRivals.map((r) => r.supportPct);
  const neglected = {
    ...selected,
    halfYear: 0 as const,
    crimeHeat: 55,
    stats: { ...selected.stats, approval: 22 },
  };
  const afterHalfYear = advanceHalfYear(neglected, fixedRng(0.85));
  const afterRivals = afterHalfYear.wardCampaign!.localRivals.map((r) => r.supportPct);
  assert.ok(
    afterRivals.some((pct, idx) => pct !== beforeRivals[idx]),
    'Half-year tick must dynamically shift rival support %'
  );
});

test('53. Incumbent Auto-Defense, Year-Round Primary Applications, 4-Year Primary Window & Office Switch Rules', async () => {
  const {
    applyForPrimary,
    getPrimaryWindowStatus,
    isDefendingIncumbentSeat,
    runAnnualIncumbentPrimaryChallengeTick,
    withdrawPrimaryApplication,
  } = await import('./engine');

  const base = createInitialGameState({
    playerName: 'Lesego Molefe',
    countryId: 'kalahari',
    partyId: 'BDP',
    rng: fixedRng(0.45),
  });

  // 1. Winning a VDC General Election carries forward activeContestedOffice & marks incumbent defending
  const vdcCandidate = {
    ...base,
    enteredPolitics: true,
    year: 2034,
    nextGeneralElectionYear: 2034,
    activeContestedOffice: 'vdc' as const,
    primaryWonForOffice: 1 as const,
    primaryNominationSeat: {
      office: 1 as const,
      partyId: 'BDP' as const,
      levelLabel: 'Ward (Council)' as const,
      areaName: base.homeWard,
      wonYear: 2032,
    },
    following: 15000,
    influence: 90,
    stats: { ...base.stats, approval: 92, loyalty: 88 },
  };
  const vdcWinPreview = createElectionPreview(vdcCandidate, 1, fixedRng(0.3));
  const incumbentVdc = {
    ...resolveElection(vdcCandidate, vdcWinPreview, 'honest', fixedRng(0.99)),
    year: 2034,
    nextGeneralElectionYear: 2039,
  };
  assert.equal(incumbentVdc.office, 1);
  assert.equal(incumbentVdc.activeContestedOffice, 'vdc');
  assert.equal(incumbentVdc.primaryWonForOffice, 1);
  assert.equal(incumbentVdc.primaryNominationSeat?.office, 1);
  assert.equal(isDefendingIncumbentSeat(incumbentVdc, 'vdc'), true);
  assert.equal(isDefendingIncumbentSeat(incumbentVdc, 'councillor'), false);

  // 2. 4-Year Primary Window check (closed at 5y out, open at <= 4y out)
  const closedWin = getPrimaryWindowStatus(incumbentVdc);
  assert.equal(closedWin.isOpen, false);
  assert.equal(closedWin.yearsUntilGeneral, 5);
  assert.equal(closedWin.opensYear, 2035);

  const openWin = getPrimaryWindowStatus({ ...incumbentVdc, year: 2035 });
  assert.equal(openWin.isOpen, true);
  assert.equal(openWin.yearsUntilGeneral, 4);

  // 3. Year-round intent applications queue outside the 4-year window, replace prior player intent, and withdraw cleanly
  const appliedVdc = applyForPrimary(incumbentVdc, 1);
  assert.equal(appliedVdc.ok, true);
  assert.equal(appliedVdc.state.pendingPrimaryApplications?.length, 1);
  assert.equal(appliedVdc.state.pendingPrimaryApplications?.[0].officeTier, 'vdc');

  const appliedWc = applyForPrimary(appliedVdc.state, 2);
  assert.equal(appliedWc.ok, true);
  const playerApps = (appliedWc.state.pendingPrimaryApplications ?? []).filter((a) => a.isPlayer);
  assert.equal(playerApps.length, 1, 'Applying for a new office must replace prior player intent');
  assert.equal(playerApps[0].officeTier, 'councillor');

  const withdrawnApp = withdrawPrimaryApplication(appliedWc.state);
  assert.equal(withdrawnApp.ok, true);
  assert.equal((withdrawnApp.state.pendingPrimaryApplications ?? []).filter((a) => a.isPlayer).length, 0);
  assert.equal(withdrawnApp.state.activeContestedOffice, 'vdc', 'Withdrawing intent must preserve incumbent defense');

  // 4. Annual incumbent primary challenge tick queues an NPC challenger against held seat
  const challengeTick = runAnnualIncumbentPrimaryChallengeTick(
    { ...incumbentVdc, year: 2036 },
    fixedRng(0.05)
  );
  assert.equal(challengeTick.triggeredAlert, true);
  assert.ok(
    (challengeTick.state.pendingPrimaryApplications ?? []).some(
      (a) => !a.isPlayer && a.isIncumbentChallenge && a.officeTier === 'vdc'
    ),
    'NPC challenger must be queued against the incumbent VDC seat'
  );

  // 5. Incumbent VDC running for Councillor primary:
  //    - Losing keeps activeContestedOffice === 'vdc' (defending held seat)
  const wcBid = launchSeatPrimary({ ...incumbentVdc, year: 2036 }, 2, fixedRng(0.4));
  assert.equal(wcBid.activeModal.type, 'primary_election');
  if (wcBid.activeModal.type === 'primary_election') {
    const loseWc = {
      ...wcBid.activeModal.primary,
      candidates: wcBid.activeModal.primary.candidates.map((c) => ({
        ...c,
        strength: c.isPlayer ? 5 : 95,
      })),
    };
    const afterWcLoss = resolvePrimaryBallot(wcBid, loseWc, fixedRng(0.5));
    assert.equal(afterWcLoss.activeContestedOffice, 'vdc', 'Losing higher-office primary must keep incumbent defending held seat');
    assert.equal(afterWcLoss.primaryWonForOffice, 1);
    assert.equal(afterWcLoss.primaryNominationSeat?.office, 1);

    //    - Winning switches activeContestedOffice === 'councillor' (releases old VDC defense slot)
    const winWc = {
      ...wcBid.activeModal.primary,
      candidates: wcBid.activeModal.primary.candidates.map((c) => ({
        ...c,
        strength: c.isPlayer ? 95 : 10,
      })),
    };
    const afterWcWin = resolvePrimaryBallot(wcBid, winWc, fixedRng(0.5));
    assert.equal(afterWcWin.activeContestedOffice, 'councillor', 'Winning higher-office primary must switch activeContestedOffice');
    assert.equal(afterWcWin.primaryWonForOffice, 2);
    assert.equal(afterWcWin.primaryNominationSeat?.office, 2);
  }

  // 6. Incumbent losing their own seat's primary defense clears nomination & activeContestedOffice
  const selfDefend = launchSeatPrimary(challengeTick.state, 1, fixedRng(0.4));
  assert.equal(selfDefend.activeModal.type, 'primary_election');
  if (selfDefend.activeModal.type === 'primary_election') {
    const loseDefense = {
      ...selfDefend.activeModal.primary,
      candidates: selfDefend.activeModal.primary.candidates.map((c) => ({
        ...c,
        strength: c.isPlayer ? 5 : 95,
      })),
    };
    const afterDefenseLoss = resolvePrimaryBallot(selfDefend, loseDefense, fixedRng(0.5));
    assert.equal(afterDefenseLoss.activeContestedOffice, null);
    assert.equal(afterDefenseLoss.primaryWonForOffice, null);
    assert.equal(afterDefenseLoss.primaryNominationSeat, null);
  }

  // 7. Losing General Election defense clears both held office (0) AND activeContestedOffice (null)
  const weakIncumbent = {
    ...incumbentVdc,
    year: 2039,
    nextGeneralElectionYear: 2039,
    following: 40,
    influence: 5,
    stats: { ...incumbentVdc.stats, approval: 10 },
    wardCampaign: {
      ...incumbentVdc.wardCampaign!,
      localRivals: (incumbentVdc.wardCampaign?.localRivals ?? []).map((r) => ({
        ...r,
        supportPct: Math.max(52, r.supportPct + 25),
      })),
    },
  };
  const loseGenPreview = createElectionPreview(weakIncumbent, 1, fixedRng(0.3));
  const afterGenLoss = resolveElection(weakIncumbent, loseGenPreview, 'honest', fixedRng(0.01));
  assert.equal(afterGenLoss.office, 0);
  assert.equal(afterGenLoss.activeContestedOffice, null);
  assert.equal(afterGenLoss.primaryWonForOffice, null);
  assert.equal(afterGenLoss.primaryNominationSeat, null);
});

test('54. Primary & General Election Next Year Reminder Pop-Ups, Context Labels, Duplicate Guards & Cycle Reset', async () => {
  const {
    applyForPrimary,
    finalizeGeneralElectionTally,
    maybeTriggerElectionCycleReminders,
  } = await import('./engine');

  const base = createInitialGameState({
    playerName: 'Boitumelo Tau',
    countryId: 'kalahari',
    partyId: 'BDP',
    rng: fixedRng(0.45),
  });

  // 1. Pure civilian (not active in politics) is never interrupted by election reminder modals
  const civState = {
    ...base,
    enteredPolitics: false,
    office: 0 as const,
    year: 2030,
    nextGeneralElectionYear: 2034,
  };
  assert.equal(maybeTriggerElectionCycleReminders(civState).activeModal.type, 'none');

  // 2. Party member entering 4-year primary window with no application yet gets Primary Reminder ONCE
  const activeParty = {
    ...base,
    enteredPolitics: true,
    year: 2030,
    nextGeneralElectionYear: 2034,
    lastPrimaryAlertYear: null,
    lastGeneralNextYearAlertYear: null,
    activeContestedOffice: null,
  };
  const primAlert1 = maybeTriggerElectionCycleReminders(activeParty);
  assert.equal(primAlert1.activeModal.type, 'primary_election_reminder');
  assert.equal(primAlert1.lastPrimaryAlertYear, 2034);
  if (primAlert1.activeModal.type === 'primary_election_reminder') {
    assert.equal(primAlert1.activeModal.targetGeneralYear, 2034);
    assert.equal(primAlert1.activeModal.hasQueuedApplication, false);
    assert.equal(primAlert1.activeModal.isDefendingSeat, false);
    assert.equal(primAlert1.activeModal.statusLabel, 'No Active Application Yet');
  }

  // Dismissed state must NOT re-trigger inside the same election cycle (duplicate-alert guard)
  const dismissedPrim = { ...primAlert1, activeModal: { type: 'none' as const } };
  assert.equal(
    maybeTriggerElectionCycleReminders({ ...dismissedPrim, year: 2031 }).activeModal.type,
    'none'
  );
  // Half-year tick in 2031 also must NOT re-open the modal
  const afterH2 = advanceHalfYear({ ...dismissedPrim, year: 2031, halfYear: 0 }, fixedRng(0.5));
  assert.equal(afterH2.activeModal.type, 'none');

  // 3. Queued application & Defending Seat context labels
  const withApp = applyForPrimary(activeParty, 2).state;
  const queuedAlert = maybeTriggerElectionCycleReminders(withApp);
  assert.equal(queuedAlert.activeModal.type, 'primary_election_reminder');
  if (queuedAlert.activeModal.type === 'primary_election_reminder') {
    assert.equal(queuedAlert.activeModal.hasQueuedApplication, true);
    assert.ok(queuedAlert.activeModal.statusLabel.includes('Queued Application'));
  }

  const defendingIncumbent = {
    ...activeParty,
    office: 1 as const,
    activeContestedOffice: 'vdc' as const,
  };
  const defAlert = maybeTriggerElectionCycleReminders(defendingIncumbent);
  assert.equal(defAlert.activeModal.type, 'primary_election_reminder');
  if (defAlert.activeModal.type === 'primary_election_reminder') {
    assert.equal(defAlert.activeModal.isDefendingSeat, true);
    assert.ok(defAlert.activeModal.statusLabel.includes('Defending Seat'));
  }

  // 4. Independent bypasses Primary Reminder, but gets General Election Next Year Reminder at yearsUntil === 1
  const indState = {
    ...activeParty,
    playerPartyId: 'IND' as const,
    activeContestedOffice: 'vdc' as const,
  };
  assert.equal(maybeTriggerElectionCycleReminders(indState).activeModal.type, 'none');

  const indNextYear = maybeTriggerElectionCycleReminders({ ...indState, year: 2033 });
  assert.equal(indNextYear.activeModal.type, 'general_election_next_year_reminder');
  assert.equal(indNextYear.lastGeneralNextYearAlertYear, 2034);
  if (indNextYear.activeModal.type === 'general_election_next_year_reminder') {
    assert.ok(indNextYear.activeModal.statusLabel.includes('Independent Candidate'));
    assert.equal(indNextYear.activeModal.contestedTier, 'vdc');
    assert.equal(typeof indNextYear.activeModal.playerSupportPct, 'number');
  }

  // 5. General Election Next Year Reminder for un-nominated party member vs defending incumbent + duplicate guard
  const unNomNextYear = maybeTriggerElectionCycleReminders({ ...activeParty, year: 2033 });
  assert.equal(unNomNextYear.activeModal.type, 'general_election_next_year_reminder');
  if (unNomNextYear.activeModal.type === 'general_election_next_year_reminder') {
    assert.equal(unNomNextYear.activeModal.statusLabel, 'Not yet nominated');
    assert.equal(unNomNextYear.activeModal.playerSupportPct, null);
  }
  const dismissedGen = { ...unNomNextYear, activeModal: { type: 'none' as const } };
  assert.equal(maybeTriggerElectionCycleReminders(dismissedGen).activeModal.type, 'none');

  const defNextYear = maybeTriggerElectionCycleReminders({ ...defendingIncumbent, year: 2033 });
  assert.equal(defNextYear.activeModal.type, 'general_election_next_year_reminder');
  if (defNextYear.activeModal.type === 'general_election_next_year_reminder') {
    assert.ok(defNextYear.activeModal.statusLabel.includes('Defending'));
    const expectedPct = getActiveContestStandings(defendingIncumbent, 'vdc').find((r) => r.isPlayer)?.supportPct;
    assert.equal(defNextYear.activeModal.playerSupportPct, expectedPct);
  }

  // 6. ageUpYear from 2032 -> 2033 triggers General Election Next Year reminder automatically
  const preGenAgeUp = ageUpYear(
    {
      ...defendingIncumbent,
      year: 2032,
      halfYear: 1,
      lastPrimaryAlertYear: 2034,
      lastGeneralNextYearAlertYear: null,
      crimeHeat: 0,
    },
    fixedRng(0.9)
  );
  assert.equal(preGenAgeUp.year, 2033);
  assert.equal(preGenAgeUp.activeModal.type, 'general_election_next_year_reminder');
  assert.equal(preGenAgeUp.lastGeneralNextYearAlertYear, 2034);

  // 7. Finalizing General Election resets both alert flags so the next cycle fires cleanly
  const electionTally = createGeneralElectionTally(
    { ...preGenAgeUp, year: 2034 },
    fixedRng(0.4)
  );
  const afterFinalized = finalizeGeneralElectionTally(
    { ...preGenAgeUp, year: 2034 },
    electionTally,
    fixedRng(0.5)
  );
  assert.equal(afterFinalized.lastPrimaryAlertYear, null);
  assert.equal(afterFinalized.lastGeneralNextYearAlertYear, null);
});

test('55. Zero Debt Inheritance for Heirs, Student Loan Seizure Exemption & Deputy Sheriff Asset-Seizure Pipeline', async () => {
  const {
    executeDeputySheriffSeizure,
    getLoanDelinquencyStage,
    getLoanRiskStatus,
    resolveCourtSummonsChoice,
  } = await import('./engine');

  const base = createInitialGameState({
    playerName: 'Kagiso Motsumi',
    countryId: 'kalahari',
    partyId: 'BDP',
    rng: fixedRng(0.42),
  });

  // 1. Heir inherits assets/homes/companies with ZERO debts across loans, overdrafts, tender loans & company unpaidDebts
  const parentWithDebts: import('../types/game').GameState = {
    ...base,
    bankBalance: 25000,
    bankDebt: 145000,
    missedDebtYears: 3,
    rentArrears: 12000,
    ownedAssets: ['asset_sedan', 'asset_plot'],
    ownedHousingIds: ['house_suburban'],
    primaryHousingId: 'house_suburban',
    loans: [
      {
        id: 'p_loan_1',
        type: 'personal',
        label: 'Personal Loan',
        principal: 100000,
        interestRate: 0.11,
        balance: 100000,
        annualInterestAdded: 0,
        totalInterestAccrued: 0,
        lastPaymentYear: null,
        originYear: 2025,
        yearsMissedPayment: 3,
      },
      {
        id: 'p_over_1',
        type: 'overdraft',
        label: 'Fundraiser Dinner Deficit',
        principal: 45000,
        interestRate: 0.12,
        balance: 45000,
        annualInterestAdded: 0,
        totalInterestAccrued: 0,
        lastPaymentYear: null,
        originYear: 2025,
        yearsMissedPayment: 2,
      },
    ],
    companies: [
      {
        id: 'co_1',
        name: 'Kagiso Logistics',
        sector: 'transport',
        reputation: 60,
        unpaidDebts: 18000,
        workers: { basic: 2, skilled: 0, engineer: 0, manager: 0 },
        equipment: { trucks: 1 },
        isBlacklisted: false,
      } as unknown as import('../types/game').GameState['companies'][number],
    ],
    pendingTenders: [
      {
        id: 'pt_1',
        companyId: 'co_1',
        title: 'Road Haulage',
        payout: 90000,
        payoutReceived: 0,
        tenderLoanDebt: 22000,
      } as unknown as import('../types/game').GameState['pendingTenders'][number],
    ],
  };
  let parentWithHeir = marrySpouse(parentWithDebts, fixedRng(0.1));
  parentWithHeir = haveChild(parentWithHeir, fixedRng(0.1));
  parentWithHeir = triggerDeath(parentWithHeir, 'Natural causes', fixedRng(0.5));
  const heir = continueAsHeir(parentWithHeir, fixedRng(0.5));

  assert.equal(heir.bankDebt, 0);
  assert.equal((heir.loans ?? []).length, 0);
  assert.equal(heir.missedDebtYears, 0);
  assert.equal(heir.rentArrears, 0);
  assert.equal(heir.companies[0].unpaidDebts, 0);
  assert.equal(heir.pendingTenders[0].tenderLoanDebt, 0);
  assert.ok(heir.inheritedAssetIds?.includes('asset_sedan'));
  assert.ok(heir.inheritedAssetIds?.includes('asset_plot'));
  assert.ok(heir.inheritedHousingIds?.includes('house_suburban'));

  // 2. Student Loans are STRICTLY EXEMPT from court summons & Deputy Sheriff asset seizure
  const studentState: import('../types/game').GameState = {
    ...base,
    bankBalance: 0,
    bankDebt: 50000,
    ownedAssets: ['asset_sedan'],
    loans: [
      {
        id: 'stu_1',
        type: 'student',
        label: 'Student Loan — BA Economics',
        principal: 50000,
        interestRate: 0,
        balance: 50000,
        annualInterestAdded: 0,
        totalInterestAccrued: 0,
        lastPaymentYear: null,
        originYear: 2020,
        yearsMissedPayment: 5,
      },
    ],
  };
  assert.equal(getLoanDelinquencyStage(studentState.loans![0]), 'current');
  assert.equal(getLoanRiskStatus(studentState.loans![0]), 'Current');
  const afterStudentYear = ageUpYear(studentState, fixedRng(0.5));
  assert.equal(afterStudentYear.ownedAssets.includes('asset_sedan'), true);
  assert.equal(afterStudentYear.activeModal.type, 'none');
  const blockedSeize = executeDeputySheriffSeizure(studentState, 'stu_1');
  assert.equal(blockedSeize.ownedAssets.includes('asset_sedan'), true);

  // 3. Fundraiser Dinner Flop with zero cash logs an actual overdraft loan record ("Fundraiser Dinner Deficit")
  const flopped = performAction(
    { ...base, bankBalance: 0, bankDebt: 0, loans: [], actionPoints: 5 },
    'grassroots_fundraiser',
    fixedRng(0.05)
  );
  assert.ok((flopped.loans ?? []).some((l) => l.label.includes('Fundraiser Dinner Deficit')));
  assert.ok(flopped.bankDebt > 0);

  // 4. Court Summons Payment Plan extension & Pay-in-Full options
  const summonedState: import('../types/game').GameState = {
    ...base,
    year: 2030,
    bankBalance: 60000,
    bankDebt: 20000,
    stats: { ...base.stats, approval: 70, integrity: 70 },
    influence: 50,
    ownedAssets: ['asset_plot', 'asset_sedan'],
    loans: [
      {
        id: 'loan_cmd_1',
        type: 'personal',
        label: 'Personal Bank Loan',
        principal: 20000,
        interestRate: 0.11,
        balance: 20000,
        annualInterestAdded: 0,
        totalInterestAccrued: 0,
        lastPaymentYear: null,
        originYear: 2027,
        yearsMissedPayment: 3,
        demandNoticeSent: true,
        courtSummonsIssued: true,
        delinquencyStage: 'court_summons',
      },
    ],
  };

  // Pay in Full clears debt & closes modal
  const paidFull = resolveCourtSummonsChoice(summonedState, 'loan_cmd_1', 'pay_full');
  assert.equal(paidFull.bankDebt, 0);
  assert.equal((paidFull.loans ?? []).length, 0);
  assert.equal(paidFull.activeModal.type, 'none');

  // Payment Plan grants 1-year deadline; missing that deadline triggers automatic Sheriff seizure
  const planState = resolveCourtSummonsChoice(summonedState, 'loan_cmd_1', 'payment_plan');
  assert.equal(planState.loans![0].delinquencyStage, 'payment_order');
  assert.equal(planState.loans![0].courtExtensionDeadlineYear, 2031);
  assert.equal(getLoanRiskStatus(planState.loans![0]), 'Summoned');
  const missedPlan = ageUpYear(
    { ...planState, year: 2030, bankBalance: 1000 },
    fixedRng(0.5)
  );
  assert.equal(missedPlan.activeModal.type, 'sheriff_seizure');
  assert.ok((missedPlan.bankStatement ?? []).some((s) => s.note.includes('Deputy Sheriff')));
  assert.ok((missedPlan.chronicleArticles ?? []).some((a) => a.headline.includes('Deputy Sheriff Seizes')));
  assert.ok(missedPlan.stats.approval < summonedState.stats.approval);
  assert.ok(missedPlan.influence < summonedState.influence);

  // 5. Deputy Sheriff Asset Seizure follows exact priority: Cash -> Companies -> Businesses -> Soccer Club -> Plots -> Non-Primary Homes -> Primary Home -> Vehicles
  const baseLeague = base.soccerLeague!;
  const ownedClubId = baseLeague.clubs[0].id;
  const assetRichDebtor: import('../types/game').GameState = {
    ...base,
    bankBalance: 5000,
    bankDebt: 500000,
    ownedAssets: ['asset_plot', 'asset_sedan'],
    inheritedAssetIds: ['asset_plot', 'asset_sedan'],
    ownedHousingIds: ['house_suburban', 'house_villa'],
    inheritedHousingIds: ['house_suburban'],
    primaryHousingId: 'house_suburban',
    businesses: [{ id: base.businesses[0]?.id ?? 'tuckshop', level: 1 }],
    companies: [
      {
        id: 'co_seize',
        name: 'Seize Me Construction',
        sector: 'construction',
        reputation: 50,
        unpaidDebts: 0,
        workers: { basic: 1, skilled: 0, engineer: 0, manager: 0 },
        equipment: { trucks: 1 },
        isBlacklisted: false,
      } as unknown as import('../types/game').GameState['companies'][number],
    ],
    soccerLeague: {
      ...baseLeague,
      clubs: baseLeague.clubs.map((c) =>
        c.id === ownedClubId ? { ...c, playerOwned: true, bankBalance: 10000 } : c
      ),
    },
    loans: [
      {
        id: 'loan_mega',
        type: 'personal',
        label: 'Mega Overdue Facility',
        principal: 500000,
        interestRate: 0.11,
        balance: 500000,
        annualInterestAdded: 0,
        totalInterestAccrued: 0,
        lastPaymentYear: null,
        originYear: 2024,
        yearsMissedPayment: 4,
        courtSummonsIssued: true,
        delinquencyStage: 'court_summons',
      },
    ],
  };

  const seized = executeDeputySheriffSeizure(assetRichDebtor, 'loan_mega');
  assert.equal(seized.activeModal.type, 'sheriff_seizure');
  if (seized.activeModal.type === 'sheriff_seizure') {
    const labels = seized.activeModal.seizedItems;
    const idxCash = labels.findIndex((x) => x.startsWith('Bank Cash'));
    const idxCo = labels.findIndex((x) => x.startsWith('Company:'));
    const idxBiz = labels.findIndex((x) => x.startsWith('Business:'));
    const idxClub = labels.findIndex((x) => x.startsWith('Soccer Club:'));
    const idxPlot = labels.findIndex((x) => x.startsWith('Land / Plot:'));
    assert.ok(idxCash >= 0 && idxCo > idxCash, 'Cash must be seized before Company');
    assert.ok(idxBiz > idxCo, 'Company must be seized before Business');
    assert.ok(idxClub > idxBiz, 'Business must be seized before Soccer Club');
    assert.ok(idxPlot > idxClub, 'Soccer Club must be seized before Land / Plot');
  }
  assert.equal(seized.bankBalance, 0);
  assert.equal(seized.companies.length, 0);
  assert.equal(seized.businesses.length, 0);
  assert.equal(
    seized.soccerLeague?.clubs.find((c) => c.id === ownedClubId)?.playerOwned,
    false
  );
  assert.ok(!seized.ownedAssets.includes('asset_plot'));
  assert.ok(!seized.inheritedAssetIds?.includes('asset_plot'));
});

test('56. No Inherited Crimes, Scandals, Warrants, Exile or Dormant Judgments for Heirs', () => {
  const base = createInitialGameState({
    playerName: 'Kgosi Modise',
    countryId: 'kalahari',
    partyId: 'BDP',
    rng: fixedRng(0.42),
  });

  const taintedParent: import('../types/game').GameState = {
    ...base,
    bankBalance: 60000,
    bankDebt: 95000,
    missedDebtYears: 4,
    crimeHeat: 88,
    treasonWarrantActive: true,
    sealedIndictments: 3,
    inPrisonYears: 2,
    criminalRecord: ['Embezzlement Conviction', 'Treason Charge'],
    foreignExposure: 78,
    ngoCleanPactActive: true,
    formerPartyWarYears: 3,
    formerPartyId: 'BDP',
    auditFreezeYears: 2,
    frozenFunds: 50000,
    brokenPromises: 5,
    mutiExposedCount: 2,
    tenderMutiActive: true,
    tenderMutiBonus: 15,
    totalTendersExposed: 2,
    editorBribedYears: 3,
    bannedFromGovJobs: true,
    businessLawsuit: {
      companyId: 'co_1',
      title: 'Procurement Fraud Suit',
      amount: 45000,
      yearFiled: base.year,
    } as unknown as import('../types/game').GameState['businessLawsuit'],
    leadershipSabotage: {
      active: true,
      partyId: 'BDP',
      backingPenaltyPct: 20,
      reason: 'Parent scandal',
      expiresYear: base.year + 3,
    } as unknown as import('../types/game').GameState['leadershipSabotage'],
    rebel: {
      ...base.rebel,
      active: true,
      strength: 45,
      discoveryRisk: 60,
    },
    grievances: [
      {
        id: 'grv_1',
        title: 'COURT SUMMONS: Overdue Debt',
        body: 'Parent summons',
        category: 'bank',
        severity: 'high',
        year: base.year,
        resolved: false,
      } as unknown as import('../types/game').GameState['grievances'][number],
    ],
    rumors: [
      {
        id: 'rm_1',
        handle: '@bw_leaks',
        text: 'Foreign puppet scandal exposed!',
        year: base.year,
        sentiment: 'scandal',
      } as unknown as import('../types/game').GameState['rumors'][number],
    ],
    pendingPrimaryApplications: [
      {
        id: 'ppa_1',
        officeTier: 'vdc',
        partyId: 'BDP',
        applicantName: base.playerName,
        isPlayer: true,
        declaredYear: base.year,
        areaName: base.homeWard,
      },
    ],
    loans: [
      {
        id: 'dorm_parent',
        type: 'personal',
        label: 'Parent Dormant Judgment',
        principal: 95000,
        interestRate: 0.11,
        balance: 95000,
        annualInterestAdded: 0,
        totalInterestAccrued: 0,
        lastPaymentYear: null,
        originYear: base.year - 5,
        yearsMissedPayment: 4,
        delinquencyStage: 'dormant_judgment',
        judgmentOriginYear: base.year - 2,
        courtSummonsIssued: true,
      },
    ],
    ownedAssets: ['asset_sedan', 'asset_plot'],
    ownedHousingIds: ['house_suburban'],
    primaryHousingId: 'house_suburban',
    logs: [
      {
        id: 'log_fled',
        age: base.age,
        year: base.year,
        category: 'crisis',
        headline: 'Fled Capital Over Foreign Puppet Scandal',
        detail: 'Escaped prosecution after foreign wire files leaked.',
      },
      ...base.logs,
    ],
  };

  const withHeir = triggerDeath(
    {
      ...taintedParent,
      children: [{ id: 'ch_heir', name: 'Tshepo Modise', age: 21, gender: 'Son', smarts: 65, isHeir: true }],
    },
    'Natural causes',
    fixedRng(0.5)
  );
  const heir = continueAsHeir(withHeir, fixedRng(0.5));

  assert.equal(heir.crimeHeat, 0);
  assert.equal(heir.treasonWarrantActive, false);
  assert.equal(heir.sealedIndictments, 0);
  assert.equal(heir.inPrisonYears, 0);
  assert.deepEqual(heir.criminalRecord, []);
  assert.equal(heir.foreignExposure, 0);
  assert.equal(heir.ngoCleanPactActive, false);
  assert.equal(heir.formerPartyWarYears, 0);
  assert.equal(heir.formerPartyId, null);
  assert.equal(heir.auditFreezeYears, 0);
  assert.equal(heir.frozenFunds, 0);
  assert.equal(heir.businessLawsuit, null);
  assert.equal(heir.leadershipSabotage, null);
  assert.equal(heir.brokenPromises, 0);
  assert.equal(heir.mutiExposedCount, 0);
  assert.equal(heir.totalTendersExposed, 0);
  assert.equal(heir.editorBribedYears, 0);
  assert.equal(heir.bannedFromGovJobs, false);
  assert.equal(heir.rebel.active, false);
  assert.equal(heir.grievances.length, 0);
  assert.equal(heir.rumors.length, 0);
  assert.equal((heir.pendingPrimaryApplications ?? []).length, 0);
  assert.equal(heir.bankDebt, 0);
  assert.equal((heir.loans ?? []).length, 0);
  assert.ok(!heir.logs.some((l) => l.headline.includes('Fled Capital Over Foreign Puppet Scandal')));
  assert.ok(
    (heir.chronicleArticles ?? []).some((a) =>
      a.body.includes(
        'The heir begins life with a clean legal record — sins, scandals, and charges of the deceased parent do not carry over.'
      )
    )
  );
  assert.ok(
    heir.logs.some((l) =>
      l.detail.includes(
        'The heir begins life with a clean legal record — sins, scandals, and charges of the deceased parent do not carry over.'
      )
    )
  );
  // Assets still inherit cleanly
  assert.ok(heir.inheritedAssetIds?.includes('asset_sedan'));
  assert.ok(heir.inheritedHousingIds?.includes('house_suburban'));

  // Aging up the heir triggers NO inherited foreign leak, warrant, or sheriff seizure
  const heirYear2 = ageUpYear(heir, fixedRng(0.01));
  assert.equal(heirYear2.treasonWarrantActive, false);
  assert.notEqual(heirYear2.activeModal.type, 'foreign_leak');
  assert.notEqual(heirYear2.activeModal.type, 'sheriff_seizure');
});

test('57. Deferred Bank Garnishment (P10,000 Threshold, 50% Levy) & Dormant Judgment Delayed Seizure', async () => {
  const {
    applyDormantJudgmentCashGarnishment,
    buyLifestyleAsset,
    DORMANT_JUDGMENT_CASH_THRESHOLD,
    getLoanDelinquencyStage,
    getLoanRiskStatus,
    hasSeizableAssets,
  } = await import('./engine');
  const { buyHousingProperty } = await import('./housingSystems');

  assert.equal(DORMANT_JUDGMENT_CASH_THRESHOLD, 10000);

  const base = createInitialGameState({
    playerName: 'Lesego Tebogo',
    countryId: 'kalahari',
    partyId: 'BDP',
    rng: fixedRng(0.42),
  });

  // 1. Broke (< P10,000) & assetless -> NO cash drain, debt enters dormant_judgment
  const brokeAssetless: import('../types/game').GameState = {
    ...base,
    year: 2028,
    job: null,
    office: 0,
    bankBalance: 2000,
    bankDebt: 40000,
    ownedAssets: [],
    ownedHousingIds: [],
    primaryHousingId: null,
    businesses: [],
    companies: [],
    loans: [
      {
        id: 'loan_dorm_1',
        type: 'personal',
        label: 'Overdue Credit Facility',
        principal: 40000,
        interestRate: 0.11,
        balance: 40000,
        annualInterestAdded: 0,
        totalInterestAccrued: 0,
        lastPaymentYear: null,
        originYear: 2024,
        yearsMissedPayment: 3,
        demandNoticeSent: true,
        courtSummonsIssued: true,
        delinquencyStage: 'court_summons',
      },
    ],
  };
  assert.equal(hasSeizableAssets(brokeAssetless), false);

  const yr1 = ageUpYear(brokeAssetless, fixedRng(0.5));
  assert.equal(yr1.bankBalance >= 1800, true, 'Collections must not drain broke assetless account');
  const dormLoan = (yr1.loans ?? []).find((l) => l.id === 'loan_dorm_1')!;
  assert.equal(getLoanDelinquencyStage(dormLoan), 'dormant_judgment');
  assert.equal(getLoanRiskStatus(dormLoan), 'Dormant Judgment — Watching Account & Assets');
  assert.equal(dormLoan.judgmentOriginYear, 2029);

  // Stays dormant a second year while broke & assetless
  const yr2 = ageUpYear({ ...yr1, bankBalance: 4500 }, fixedRng(0.5));
  const dormYr2 = (yr2.loans ?? []).find((l) => l.id === 'loan_dorm_1')!;
  assert.equal(getLoanDelinquencyStage(dormYr2), 'dormant_judgment');
  assert.equal(yr2.activeModal.type, 'none');

  // 2. Cash exceeds P10,000 -> automatic 50% bank garnishment logged as 'debt_garnishment'
  const recoveredCash: import('../types/game').GameState = {
    ...yr2,
    bankBalance: 30000,
  };
  const garnished = applyDormantJudgmentCashGarnishment(recoveredCash);
  assert.equal(garnished.bankBalance, 15000);
  assert.ok(
    (garnished.bankStatement ?? []).some(
      (s) =>
        s.category === 'debt_garnishment' &&
        s.amount === 15000 &&
        s.note === 'Bank garnishment (50% levy) toward unpaid judgment'
    )
  );
  assert.ok(
    (garnished.chronicleArticles ?? []).some((a) => a.headline.includes('Bank Garnishes'))
  );

  // Never over-collects: if cash is P200,000 and remaining debt is P12,000, takes ONLY P12,000 and clears judgment
  const smallJudgment: import('../types/game').GameState = {
    ...base,
    bankBalance: 200000,
    bankDebt: 12000,
    loans: [
      {
        id: 'loan_small_dorm',
        type: 'overdraft',
        label: 'Fundraiser Dinner Deficit',
        principal: 12000,
        interestRate: 0.12,
        balance: 12000,
        annualInterestAdded: 0,
        totalInterestAccrued: 0,
        lastPaymentYear: null,
        originYear: 2026,
        yearsMissedPayment: 4,
        delinquencyStage: 'dormant_judgment',
        judgmentOriginYear: 2027,
      },
    ],
  };
  const cleared = applyDormantJudgmentCashGarnishment(smallJudgment);
  assert.equal(cleared.bankBalance, 188000);
  assert.equal(cleared.bankDebt, 0);
  assert.equal((cleared.loans ?? []).length, 0);

  // 3. Buying a new asset while holding a dormant_judgment triggers delayed Deputy Sheriff seizure
  const withDormantBeforeBuy: import('../types/game').GameState = {
    ...base,
    year: 2032,
    actionPoints: 5,
    bankBalance: 250000,
    bankDebt: 100000,
    ownedAssets: [],
    ownedHousingIds: [],
    primaryHousingId: null,
    businesses: [],
    companies: [],
    loans: [
      {
        id: 'loan_dorm_buy',
        type: 'personal',
        label: 'Old Defaulted Loan',
        principal: 100000,
        interestRate: 0.11,
        balance: 100000,
        annualInterestAdded: 0,
        totalInterestAccrued: 0,
        lastPaymentYear: null,
        originYear: 2025,
        yearsMissedPayment: 4,
        delinquencyStage: 'dormant_judgment',
        judgmentOriginYear: 2026,
      },
    ],
  };
  const afterBuyCar = buyLifestyleAsset(withDormantBeforeBuy, 'asset_sedan');
  assert.equal(afterBuyCar.activeModal.type, 'sheriff_seizure');
  assert.ok(
    (afterBuyCar.chronicleArticles ?? []).some((a) =>
      a.headline.includes('Deputy Sheriff executed a dormant judgment from 2026 against your newly acquired')
    )
  );

  // Buying a house while holding a dormant judgment also triggers delayed seizure
  const afterBuyHouse = buyHousingProperty(withDormantBeforeBuy, 'house_rdp_starter', 'cash');
  assert.equal(afterBuyHouse.ok, true);
  assert.equal(afterBuyHouse.state.activeModal.type, 'sheriff_seizure');
  assert.ok(
    (afterBuyHouse.state.chronicleArticles ?? []).some((a) =>
      a.headline.includes('Deputy Sheriff executed a dormant judgment from 2026 against your newly acquired')
    )
  );

  // 4. Student Loans remain 100% exempt from dormant judgments & 50% bank garnishment
  const studentRich: import('../types/game').GameState = {
    ...base,
    bankBalance: 100000,
    bankDebt: 40000,
    loans: [
      {
        id: 'stu_exempt',
        type: 'student',
        label: 'Student Loan — BA Law',
        principal: 40000,
        interestRate: 0,
        balance: 40000,
        annualInterestAdded: 0,
        totalInterestAccrued: 0,
        lastPaymentYear: null,
        originYear: 2020,
        yearsMissedPayment: 6,
        delinquencyStage: 'dormant_judgment',
      },
    ],
  };
  const untouchedStudent = applyDormantJudgmentCashGarnishment(studentRich);
  assert.equal(untouchedStudent.bankBalance, 100000);
  assert.equal(untouchedStudent.bankDebt, 40000);
});

test('58. Rich Character Dialogue Pools & Anti-Repeat Ring Buffer', async () => {
  const { CHARACTER_DIALOGUE_POOLS, pickNonRepeatingDialogue } = await import(
    '../data/characterDialogues'
  );

  const expectedCharacters = ['judge', 'sheriff', 'rival', 'worker', 'ally'] as const;
  for (const ch of expectedCharacters) {
    const situations = CHARACTER_DIALOGUE_POOLS[ch];
    assert.ok(Object.keys(situations).length >= 4, `${ch} must have at least 4 situations`);
    for (const [sit, lines] of Object.entries(situations)) {
      assert.ok(
        lines.length >= 10,
        `${ch}:${sit} must have at least 10 unique witty lines (got ${lines.length})`
      );
      const uniqueIds = new Set(lines.map((l) => l.id));
      assert.equal(uniqueIds.size, lines.length, `${ch}:${sit} line IDs must be unique`);
    }
  }

  // Picking 8 lines in a row using the ring buffer yields 8 distinct line IDs and zero back-to-back repeats
  let history: Record<string, string[]> = {};
  const seenIds: string[] = [];
  for (let i = 0; i < 8; i++) {
    const res = pickNonRepeatingDialogue('judge', 'luxury_debtor', history, () => 0.12);
    history = res.nextHistory;
    seenIds.push(res.line.id);
    if (i > 0) {
      assert.notEqual(
        res.line.id,
        seenIds[i - 1],
        'Back-to-back repeat must never occur'
      );
    }
  }
  assert.equal(new Set(seenIds).size, 8, 'Last 8 spoken lines must all be unique');

  // Even over 20 draws (wrapping past pool size 12), zero consecutive duplicates appear
  let lastId = seenIds[seenIds.length - 1];
  for (let i = 0; i < 20; i++) {
    const res = pickNonRepeatingDialogue('ally', 'angry_call', history, () => (i * 0.37) % 1);
    history = res.nextHistory;
    assert.notEqual(res.line.id, lastId, 'No consecutive duplicate across ring buffer wrap');
    lastId = res.line.id;
  }
});

test('59. Ally Personal Loans, Smartphone Call/SMS Escalation, Court Pipeline & Zero Heir Inheritance', async () => {
  const {
    borrowFromAlly,
    computeAllyBorrowOffer,
    getAllyWealthTier,
    processAnnualAllyLoans,
    repayAllyLoan,
    resolveIncomingCallChoice,
    resolvePhoneTextChoice,
  } = await import('./allyLoans');

  const base = createInitialGameState({
    playerName: 'Mpho Kgosi',
    countryId: 'kalahari',
    partyId: 'BDP',
    rng: fixedRng(0.31),
  });

  const makeNpc = (
    id: string,
    name: string,
    trust: number,
    expectedSalary: number,
    wealthStandards: number,
    archetype: import('../types/game').SocialNpc['archetype']
  ): import('../types/game').SocialNpc => ({
    id,
    name,
    age: 38,
    roleTitle: 'Business Ally',
    archetype,
    town: 'Gaborone',
    relationshipType: 'friend',
    affection: 30,
    trust,
    popularity: 55,
    looks: 50,
    expectedSalary,
    wealthStandards,
    bio: 'Connected civic ally.',
    roleType: 'citizen',
    directoryCategory: 'citizen',
    isAlly: true,
    partyCode: 'IND',
  });

  const lowTrustAlly = makeNpc('ally_low', 'Kabo Low', 15, 25000, 40, 'Professional');
  const modestAlly = makeNpc('ally_mod', 'Tshepo Modest', 90, 12000, 20, 'Professional');
  const tycoonAlly = makeNpc('ally_tyc', 'Mma Tycoon', 92, 95000, 90, 'Businessperson');

  assert.equal(getAllyWealthTier(modestAlly), 'Modest');
  assert.equal(getAllyWealthTier(tycoonAlly), 'Tycoon');

  let state: import('../types/game').GameState = {
    ...base,
    year: 2026,
    bankBalance: 5000,
    citizens: [lowTrustAlly, modestAlly, tycoonAlly],
    politicians: [],
    people: [lowTrustAlly, modestAlly, tycoonAlly],
    ownedAssets: [],
    ownedHousingIds: [],
    primaryHousingId: null,
    businesses: [],
    companies: [],
  };

  // 1. Low trust (< 25) refused; Tycoon offer strictly exceeds Modest offer
  const lowOffer = computeAllyBorrowOffer(state, 'ally_low');
  assert.equal(lowOffer.eligible, false);
  assert.ok(lowOffer.reason.toLowerCase().includes('trust too low'));

  const modestOffer = computeAllyBorrowOffer(state, 'ally_mod');
  const tycoonOffer = computeAllyBorrowOffer(state, 'ally_tyc');
  assert.equal(modestOffer.eligible, true);
  assert.equal(tycoonOffer.eligible, true);
  assert.ok(tycoonOffer.maxAmount > modestOffer.maxAmount * 5);

  const rejectedBorrow = borrowFromAlly(state, 'ally_low', 2000);
  assert.equal(rejectedBorrow.ok, false);

  // 2. Borrow from Tycoon Ally: credits cash, logs 'ally_loan', slightly reduces trust, tracks creditorType: 'ally'
  const borrowed = borrowFromAlly(state, 'ally_tyc', 50000);
  assert.equal(borrowed.ok, true);
  assert.equal(borrowed.state.bankBalance, 55000);
  const allyLoan = (borrowed.state.loans ?? []).find((l) => l.creditorType === 'ally');
  assert.ok(allyLoan);
  assert.equal(allyLoan?.creditorId, 'ally_tyc');
  assert.equal(allyLoan?.dueYear, 2028);
  assert.ok(
    (borrowed.state.bankStatement ?? []).some(
      (s) => s.category === 'ally_loan' && s.type === 'inflow' && s.amount === 50000
    )
  );
  const tycAfterBorrow = (borrowed.state.citizens ?? []).find((p) => p.id === 'ally_tyc')!;
  assert.ok(tycAfterBorrow.trust < tycoonAlly.trust);

  // 3. Overdue escalation Stage 0 -> incoming_call (ringing -> connected -> decline slashes trust)
  state = {
    ...borrowed.state,
    bankBalance: 1000,
    ownedAssets: ['asset_suv'],
  };
  const afterStage1 = processAnnualAllyLoans(state, 2028, fixedRng(0.2));
  assert.equal(afterStage1.activeModal.type, 'incoming_call');
  if (afterStage1.activeModal.type === 'incoming_call') {
    assert.equal(afterStage1.activeModal.call.phase, 'ringing');
    assert.equal(afterStage1.activeModal.call.situation, 'angry_call');
  }
  const connected = resolveIncomingCallChoice(afterStage1, allyLoan!.id, 'answer', fixedRng(0.2));
  assert.equal(connected.activeModal.type, 'incoming_call');
  if (connected.activeModal.type === 'incoming_call') {
    assert.equal(connected.activeModal.call.phase, 'connected');
  }
  const declined = resolveIncomingCallChoice(afterStage1, allyLoan!.id, 'decline', fixedRng(0.2));
  assert.equal(declined.activeModal.type, 'none');
  assert.ok(
    (declined.citizens ?? []).find((p) => p.id === 'ally_tyc')!.trust <
      (afterStage1.citizens ?? []).find((p) => p.id === 'ally_tyc')!.trust
  );

  // Stage 1 -> phone_text_message (ignore dismisses & lowers trust)
  const afterStage2 = processAnnualAllyLoans(declined, 2029, fixedRng(0.3));
  assert.equal(afterStage2.activeModal.type, 'phone_text_message');
  const ignoredSms = resolvePhoneTextChoice(afterStage2, allyLoan!.id, 'ignore', fixedRng(0.3));
  assert.equal(ignoredSms.activeModal.type, 'none');

  // Stage 2 -> court_summons entering the existing Judge / Sheriff / Dormant Judgment pipeline
  const afterStage3 = processAnnualAllyLoans(ignoredSms, 2030, fixedRng(0.4));
  assert.equal(afterStage3.activeModal.type, 'court_summons');
  const suedLoan = (afterStage3.loans ?? []).find((l) => l.id === allyLoan!.id)!;
  assert.equal(suedLoan.delinquencyStage, 'court_summons');
  assert.equal(suedLoan.courtSummonsIssued, true);

  // 4. Repay ally loan clears debt, logs outflow 'ally_loan', restores trust
  const richToRepay = { ...afterStage3, bankBalance: 100000 };
  const repaid = repayAllyLoan(richToRepay, allyLoan!.id, undefined, fixedRng(0.5));
  assert.equal(repaid.ok, true);
  assert.equal(repaid.paidOff, true);
  assert.equal((repaid.state.loans ?? []).filter((l) => l.creditorType === 'ally').length, 0);
  assert.ok(
    (repaid.state.bankStatement ?? []).some(
      (s) => s.category === 'ally_loan' && s.type === 'outflow' && s.amount === 50000
    )
  );
  assert.ok(
    (repaid.state.citizens ?? []).find((p) => p.id === 'ally_tyc')!.trust >
      (afterStage3.citizens ?? []).find((p) => p.id === 'ally_tyc')!.trust
  );

  // 5. Heir succession wipes ally loans AND spokenDialogueHistory cleanly
  const parentWithAllyDebt: import('../types/game').GameState = {
    ...borrowed.state,
    children: [
      {
        id: 'heir_ally_1',
        name: 'Junior Kgosi',
        age: 21,
        gender: 'Son',
        smarts: 72,
        isHeir: true,
      },
    ],
    spokenDialogueHistory: { 'ally:angry_call': ['aly_ang_1', 'aly_ang_2'] },
  };
  const heir = continueAsHeir(parentWithAllyDebt, fixedRng(0.5));
  assert.equal((heir.loans ?? []).length, 0);
  assert.equal(heir.bankDebt, 0);
  assert.deepEqual(heir.spokenDialogueHistory, {});
});

test('60. People Gender, Relationship Status, Botswana Phone Numbers, Permanent Contacts Survival & Heir Wipe', () => {
  const start = createInitialGameState({
    playerName: 'Phone Tester',
    countryId: 'kalahari',
    partyId: 'BDP',
    rng: fixedRng(0.5),
  });

  const allPeople = [...(start.citizens ?? []), ...(start.politicians ?? [])];
  assert.ok(allPeople.length >= 20);
  for (const p of allPeople) {
    assert.ok(p.gender === 'male' || p.gender === 'female');
    assert.ok(
      p.relationshipStatus === 'single' ||
        p.relationshipStatus === 'in_relationship' ||
        p.relationshipStatus === 'married'
    );
    assert.ok(/^(71|72|74|75|76)\s\d{3}\s\d{3}$/.test(p.phoneNumber ?? ''));
    if (p.relationshipStatus === 'married') {
      assert.ok(typeof p.spouseName === 'string' && p.spouseName.length > 0);
    }
  }

  // Save a casual citizen's number permanently, then rotate pools until they rotate out
  const casualCitizen = (start.citizens ?? []).find((p) => !p.isAlly)!;
  const savedRes = savePhoneContact(start, casualCitizen.id);
  assert.equal(savedRes.ok, true);
  assert.equal(savedRes.state.phoneContacts?.length, 1);

  // Strip that NPC out of citizens[] & people[] to simulate pool rotation drop
  let rotatedOutState: import('../types/game').GameState = {
    ...savedRes.state,
    citizens: (savedRes.state.citizens ?? []).filter((p) => p.id !== casualCitizen.id),
    people: (savedRes.state.people ?? []).filter((p) => p.id !== casualCitizen.id),
  };
  const rotatedPools = rotatePeoplePoolsHalfYear(rotatedOutState, fixedRng(0.5));
  rotatedOutState = {
    ...rotatedOutState,
    citizens: rotatedPools.citizens,
    politicians: rotatedPools.politicians,
    people: rotatedPools.people,
  };

  // Saved PhoneContact remains permanently callable & WhatsAppable even after pool rotation!
  assert.equal(
    rotatedOutState.phoneContacts?.some((c) => c.id === casualCitizen.id),
    true
  );
  const callRes = performPhoneCall(rotatedOutState, casualCitizen.id, 'chat', undefined, fixedRng(0.3));
  assert.equal(callRes.ok, true);
  assert.ok((callRes.state.phoneCallLog?.length ?? 0) >= 1);

  // Heir succession wipes phoneContacts, whatsappThreads, facebookPosts, phoneCallLog & activeAffairs
  const withParentData: import('../types/game').GameState = {
    ...callRes.state,
    activeAffairs: [
      {
        contactId: casualCitizen.id,
        partnerName: casualCitizen.name,
        spouseName: 'Old Spouse',
        startedYear: 2026,
        exposed: false,
        marriageWrecked: false,
      },
    ],
    facebookPosts: [
      {
        id: 'fb_p1',
        category: 'politics',
        authorName: 'Parent',
        text: 'Parent status',
        year: 2026,
        timestamp: 'Yr 2026',
        likes: 20,
        shares: 2,
        followerDelta: 10,
        influenceDelta: 1,
        comments: [],
      },
    ],
    children: [
      {
        id: 'heir_phone_1',
        name: 'Kabo Phone',
        age: 22,
        gender: 'Son',
        smarts: 75,
        isHeir: true,
      },
    ],
  };
  const heirState = continueAsHeir(withParentData, fixedRng(0.5));
  assert.deepEqual(heirState.phoneContacts, []);
  assert.deepEqual(heirState.whatsappThreads, {});
  assert.deepEqual(heirState.facebookPosts, []);
  assert.deepEqual(heirState.phoneCallLog, []);
  assert.deepEqual(heirState.activeAffairs, []);
});

test('61. Smartphone Apps (Dialer, WhatsApp, Facebook Boost), Trash Talk Leaks, Politician Ban & Married Affair Homewrecking', () => {
  const base = createInitialGameState({
    playerName: 'Social Politician',
    countryId: 'kalahari',
    partyId: 'BDP',
    rng: fixedRng(0.5),
  });

  const marriedCitizen = (base.citizens ?? []).find(
    (p) => p.relationshipStatus === 'married'
  )!;
  const singleCitizen = (base.citizens ?? []).find(
    (p) => p.relationshipStatus === 'single'
  )!;
  const politician = (base.politicians ?? [])[0]!;

  let state: import('../types/game').GameState = {
    ...base,
    bankBalance: 60000,
    bankDebt: 90000,
    influence: 35,
    popularityScore: 50,
    citizens: (base.citizens ?? []).map((p) =>
      p.id === singleCitizen.id
        ? { ...p, trust: 75, expectedSalary: 48000, wealthStandards: 75 }
        : p.id === marriedCitizen.id
        ? { ...p, trust: 70, affection: 75 }
        : p
    ),
  };

  state = savePhoneContact(state, singleCitizen.id).state;
  state = savePhoneContact(state, marriedCitizen.id).state;
  state = savePhoneContact(state, politician.id).state;

  // 1. Politician flirting over Phone Call or WhatsApp is strictly blocked
  const polCallFlirt = performPhoneCall(state, politician.id, 'flirt', undefined, fixedRng(0.1));
  assert.equal(polCallFlirt.ok, false);
  const polWaFlirt = sendWhatsAppMessage(state, politician.id, 'flirt', undefined, fixedRng(0.1));
  assert.equal(polWaFlirt.ok, false);

  // 2. Borrow & Repay Debt via WhatsApp quick actions
  const waBorrow = sendWhatsAppMessage(state, singleCitizen.id, 'ask_loan', 5000, fixedRng(0.3));
  assert.equal(waBorrow.ok, true);
  assert.equal(waBorrow.state.bankBalance, 65000);
  const waRepay = sendWhatsAppMessage(waBorrow.state, singleCitizen.id, 'repay_debt', undefined, fixedRng(0.3));
  assert.equal(waRepay.ok, true);
  assert.equal(waRepay.state.bankBalance, 60000);
  state = waRepay.state;

  // 3. Talk Rubbish lowers trust & triggers Facebook leak at low rng
  const trustBeforeRubbish = state.phoneContacts!.find((c) => c.id === singleCitizen.id)!.trust;
  const rubbishRes = sendWhatsAppMessage(state, singleCitizen.id, 'talk_rubbish', undefined, fixedRng(0.1));
  assert.equal(rubbishRes.ok, true);
  const trustAfterRubbish = rubbishRes.state.phoneContacts!.find((c) => c.id === singleCitizen.id)!.trust;
  assert.ok(trustAfterRubbish < trustBeforeRubbish);
  assert.ok(rubbishRes.state.facebookPosts!.some((p) => p.category === 'leak'));

  // Apologize restores trust; Block disables calls/messages until unblocked; Mute works
  const apologized = sendWhatsAppMessage(rubbishRes.state, singleCitizen.id, 'apologize', undefined, fixedRng(0.4));
  assert.ok(
    apologized.state.phoneContacts!.find((c) => c.id === singleCitizen.id)!.trust >
      trustAfterRubbish
  );
  const blocked = toggleBlockContact(apologized.state, singleCitizen.id);
  assert.equal(blocked.blocked, true);
  assert.equal(performPhoneCall(blocked.state, singleCitizen.id, 'chat').ok, false);
  const unblocked = toggleBlockContact(blocked.state, singleCitizen.id);
  assert.equal(unblocked.blocked, false);
  const mutedChat = toggleMuteContact(unblocked.state, singleCitizen.id);
  assert.equal(mutedChat.muted, true);
  const mutedGroups = toggleMuteAllGroups(mutedChat.state);
  assert.equal(mutedGroups.muted, true);
  state = mutedGroups.state;

  // 4. Married citizen flirt acceptance starts activeAffair -> annual ageUp wrecks marriage & fires scandal!
  const affairStart = sendWhatsAppMessage(state, marriedCitizen.id, 'flirt', undefined, fixedRng(0.05));
  assert.equal(affairStart.ok, true);
  assert.equal(affairStart.state.hasAffair, true);
  assert.ok((affairStart.state.activeAffairs?.length ?? 0) >= 1);

  const socialWreck = ageSocialPeopleYear(affairStart.state, fixedRng(0.05));
  assert.equal(socialWreck.activeAffairs.some((a) => a.marriageWrecked), true);
  const wreckedNpc = socialWreck.citizens.find((c) => c.id === marriedCitizen.id)!;
  assert.equal(wreckedNpc.relationshipStatus, 'single');
  assert.equal(wreckedNpc.spouseName, null);
  assert.ok(socialWreck.extraPhoneCalls.length >= 1);
  assert.ok(socialWreck.extraFacebookPosts.some((p) => p.category === 'leak'));
  assert.ok(socialWreck.extraChronicleArticles.some((a) => a.kicker.includes('HOMEWRECKER')));

  // 5. Facebook Politics Post + Viral Boost + Backlash on hypocritical luxury flexing while deep in debt
  const fbGood = postToFacebook(
    state,
    'politics',
    'Meeting ward youth leaders to plan clinics and local boreholes.',
    fixedRng(0.4)
  );
  assert.equal(fbGood.ok, true);
  assert.equal(fbGood.backlash, false);
  assert.ok((fbGood.state.facebookFollowers ?? 0) > (state.facebookFollowers ?? 150));
  assert.ok(fbGood.state.influence >= state.influence);
  assert.ok(fbGood.state.facebookPosts![0].comments.length >= 3);

  const postId = fbGood.state.facebookPosts![0].id;
  const followersBeforeBoost = fbGood.state.facebookFollowers ?? 0;
  const boosted = boostFacebookPost(fbGood.state, postId, 2500, fixedRng(0.4));
  assert.equal(boosted.ok, true);
  assert.ok((boosted.state.facebookFollowers ?? 0) > followersBeforeBoost);

  const fbFlex = postToFacebook(
    boosted.state,
    'personal',
    'Champagne lifestyle and luxury villa upgrades all week!',
    fixedRng(0.4)
  );
  assert.equal(fbFlex.backlash, true);
});

test('62. Unified Incoming/Outgoing Call UI state machine, Bank 3-stage collections & Student Loan exemption', () => {
  const base = createInitialGameState({
    playerName: 'Kabo Collections',
    countryId: 'kalahari',
    partyId: 'BDP',
    rng: fixedRng(0.35),
  });
  const citizen = (base.citizens ?? [])[0]!;
  let state = savePhoneContact(base, citizen.id).state;

  // 1. Outgoing call lifecycle: ringing -> connected -> chat -> hang_up
  const dialRes = initiateOutgoingCall(state, citizen.id, fixedRng(0.5));
  assert.equal(dialRes.ok, true);
  assert.equal(dialRes.state.activeModal.type, 'incoming_call');
  if (dialRes.state.activeModal.type === 'incoming_call') {
    assert.equal(dialRes.state.activeModal.call.direction, 'outgoing');
    assert.equal(dialRes.state.activeModal.call.phase, 'ringing');
    assert.equal(dialRes.state.activeModal.call.callSubject, 'contact');
  }
  const connected = resolveActivePhoneCallAction(dialRes.state, 'connect_outgoing', undefined, fixedRng(0.5));
  assert.equal(connected.activeModal.type, 'incoming_call');
  if (connected.activeModal.type === 'incoming_call') {
    assert.equal(connected.activeModal.call.phase, 'connected');
  }
  const chatted = resolveActivePhoneCallAction(connected, 'chat', undefined, fixedRng(0.5));
  assert.ok(
    (chatted.phoneContacts ?? []).find((c) => c.id === citizen.id)!.trust >
      (state.phoneContacts ?? []).find((c) => c.id === citizen.id)!.trust
  );
  const hungUp = resolveActivePhoneCallAction(chatted, 'hang_up', undefined, fixedRng(0.5));
  assert.equal(hungUp.activeModal.type, 'none');

  // 2. Blocked outgoing call transitions to rejected cleanly and cancels out
  const blocked = toggleBlockContact(hungUp, citizen.id).state;
  const blockedDial = initiateOutgoingCall(blocked, citizen.id, fixedRng(0.5));
  const rejected = resolveActivePhoneCallAction(blockedDial.state, 'connect_outgoing', undefined, fixedRng(0.5));
  assert.equal(rejected.activeModal.type, 'incoming_call');
  if (rejected.activeModal.type === 'incoming_call') {
    assert.equal(rejected.activeModal.call.phase, 'rejected');
  }
  const closedRejected = resolveActivePhoneCallAction(rejected, 'cancel_outgoing', undefined, fixedRng(0.5));
  assert.equal(closedRejected.activeModal.type, 'none');

  // 3. Bank 3-stage collections pipeline: NEVER skips Stage 1 Call -> Stage 2 Demand -> Stage 3 Summons
  // Also include a Student Loan alongside to prove 100% exemption!
  let bankState: import('../types/game').GameState = {
    ...base,
    office: 0,
    bankBalance: 1500,
    bankDebt: 45000,
    ownedAssets: ['asset_sedan'],
    loans: [
      {
        id: 'loan_bank_3stage',
        type: 'personal',
        label: 'Personal Loan (11% Fixed)',
        principal: 30000,
        interestRate: 0.11,
        balance: 30000,
        annualInterestAdded: 0,
        totalInterestAccrued: 0,
        lastPaymentYear: null,
        originYear: base.year - 2,
        yearsMissedPayment: 2, // Even with prior missed years, explicit collectionStage: 'none' MUST start at Stage 1 Call!
        collectionStage: 'none',
      },
      {
        id: 'loan_student_exempt',
        type: 'student',
        label: 'Student Loan — UB Governance',
        principal: 15000,
        interestRate: 0,
        balance: 15000,
        annualInterestAdded: 0,
        totalInterestAccrued: 0,
        lastPaymentYear: null,
        originYear: base.year - 3,
        yearsMissedPayment: 0,
        collectionStage: 'none',
      },
    ],
  };

  // Year 1 unpaid -> Stage 1: Bank Collections Call on unified full-screen UI
  bankState = ageUpYear(bankState, fixedRng(0.95));
  assert.equal(bankState.activeModal.type, 'incoming_call');
  if (bankState.activeModal.type === 'incoming_call') {
    assert.equal(bankState.activeModal.call.callerKind, 'bank');
    assert.equal(bankState.activeModal.call.callSubject, 'bank_collections');
    assert.equal(bankState.activeModal.call.direction, 'incoming');
    assert.equal(bankState.activeModal.call.phase, 'ringing');
  }
  const loanAfterStage1 = (bankState.loans ?? []).find((l) => l.id === 'loan_bank_3stage')!;
  assert.equal(loanAfterStage1.collectionStage, 'called');
  assert.equal(Boolean(loanAfterStage1.demandNoticeSent), false);
  assert.equal(Boolean(loanAfterStage1.courtSummonsIssued), false);

  // Answer -> routes directly into unified DialogueModal -> Trash Talk (hurts credit score) -> Hang Up
  const bankConnected = resolveActivePhoneCallAction(bankState, 'answer', undefined, fixedRng(0.5));
  assert.equal(bankConnected.activeModal.type, 'dialogue');
  if (bankConnected.activeModal.type === 'dialogue') {
    assert.equal(bankConnected.activeModal.session.targetKind, 'bank');
    assert.ok(bankConnected.activeModal.session.availableTopics.includes('strike_deal'));
  }
  const scoreBefore = bankConnected.creditScore ?? 650;
  let bankTalk = switchDialogueTopic(bankConnected, 'trash_talk');
  if (bankTalk.activeModal.type === 'dialogue') {
    const ttChoice = bankTalk.activeModal.session.choices.find((c) => c.category === 'trash_talk')!;
    assert.ok(ttChoice);
    bankTalk = advanceDialogueTurn(bankTalk, ttChoice.id, fixedRng(0.5));
  }
  assert.ok((bankTalk.creditScore ?? 650) < scoreBefore);
  const promisedLater = closeDialogueSession(bankTalk);
  assert.equal(promisedLater.activeModal.type, 'none');

  // Year 2 still unpaid -> Stage 2: Letter of Demand
  const afterStage2 = ageUpYear(promisedLater, fixedRng(0.95));
  assert.equal(afterStage2.activeModal.type, 'letter_of_demand');
  const loanAfterStage2 = (afterStage2.loans ?? []).find((l) => l.id === 'loan_bank_3stage')!;
  assert.equal(loanAfterStage2.collectionStage, 'demand_sent');
  assert.equal(loanAfterStage2.demandNoticeSent, true);
  assert.equal(Boolean(loanAfterStage2.courtSummonsIssued), false);
  const dismissedDemand: import('../types/game').GameState = {
    ...afterStage2,
    activeModal: { type: 'none' },
  };

  // Year 3 still unpaid -> Stage 3: Court Summons
  const afterStage3 = ageUpYear(dismissedDemand, fixedRng(0.95));
  assert.equal(afterStage3.activeModal.type, 'court_summons');
  const loanAfterStage3 = (afterStage3.loans ?? []).find((l) => l.id === 'loan_bank_3stage')!;
  assert.equal(loanAfterStage3.collectionStage, 'summons_issued');
  assert.equal(loanAfterStage3.courtSummonsIssued, true);

  // Student loan stayed 100% exempt throughout all 3 cycles
  const studentLoanEnd = (afterStage3.loans ?? []).find((l) => l.id === 'loan_student_exempt')!;
  assert.equal(studentLoanEnd.balance, 15000);
  assert.equal(studentLoanEnd.collectionStage, 'none');
  assert.equal(Boolean(studentLoanEnd.demandNoticeSent), false);
  assert.equal(Boolean(studentLoanEnd.courtSummonsIssued), false);
});

test('63. Facebook Get Number on comments, repeated Talk Rubbish -> Police Warning Call -> Judge Court Summons', () => {
  const base = createInitialGameState({
    playerName: 'Naledi Social',
    countryId: 'kalahari',
    partyId: 'BDP',
    rng: fixedRng(0.4),
  });
  let state: import('../types/game').GameState = {
    ...base,
    bankBalance: 60000,
    criminalRecord: [],
  };

  // 1. Publish a Facebook post & grab a Troll commenter + Rival commenter number
  const posted = postToFacebook(
    state,
    'politics',
    'Building boreholes and youth jobs across every ward in Botswana.',
    fixedRng(0.4)
  );
  assert.equal(posted.ok, true);
  const comments = posted.state.facebookPosts![0]!.comments;
  const trollComment = comments.find((c) => c.authorRole === 'Troll')!;
  const rivalComment = comments.find((c) => c.authorRole === 'Rival')!;
  assert.ok(trollComment);
  assert.ok(rivalComment);

  const grabbedTroll = saveFacebookCommenterContact(posted.state, {
    idHint: trollComment.authorId,
    name: trollComment.authorName,
    authorRole: trollComment.authorRole,
    phoneNumber: trollComment.authorPhoneNumber,
  });
  assert.equal(grabbedTroll.ok, true);
  const trollContact = (grabbedTroll.state.phoneContacts ?? []).find(
    (c) => c.id === grabbedTroll.contactId
  )!;
  assert.equal(trollContact.sourceTag, 'Facebook Commenter');
  assert.ok(trollContact.phoneNumber.length >= 8);

  const grabbedRival = saveFacebookCommenterContact(grabbedTroll.state, {
    idHint: rivalComment.authorId,
    name: rivalComment.authorName,
    authorRole: rivalComment.authorRole,
    phoneNumber: rivalComment.authorPhoneNumber,
  });
  const rivalContact = (grabbedRival.state.phoneContacts ?? []).find(
    (c) => c.id === grabbedRival.contactId
  )!;
  assert.equal(rivalContact.roleType, 'politician');
  // Strict politician dating ban preserved
  const rivalCall = initiateOutgoingCall(grabbedRival.state, rivalContact.id, fixedRng(0.5)).state;
  const rivalConn = resolveActivePhoneCallAction(rivalCall, 'connect_outgoing', undefined, fixedRng(0.5));
  const flirtAttempt = resolveActivePhoneCallAction(rivalConn, 'flirt', undefined, fixedRng(0.05));
  assert.equal(flirtAttempt.hasAffair, false);
  state = resolveActivePhoneCallAction(flirtAttempt, 'hang_up', undefined, fixedRng(0.5));

  // 2. Insult the Facebook Troll repeatedly on WhatsApp -> triggers Police Warning Call!
  const wa1 = sendWhatsAppMessage(state, trollContact.id, 'talk_rubbish', undefined, fixedRng(0.05));
  assert.equal((wa1.state.phoneContacts ?? []).find((c) => c.id === trollContact.id)!.insultCount, 1);
  assert.equal(wa1.state.activeModal.type, 'none');

  const wa2 = sendWhatsAppMessage(wa1.state, trollContact.id, 'talk_rubbish', undefined, fixedRng(0.05));
  assert.equal((wa2.state.phoneContacts ?? []).find((c) => c.id === trollContact.id)!.insultCount, 2);
  assert.equal(wa2.state.activeModal.type, 'incoming_call');
  if (wa2.state.activeModal.type === 'incoming_call') {
    assert.equal(wa2.state.activeModal.call.callerKind, 'police');
    assert.equal(wa2.state.activeModal.call.callSubject, 'police_warning');
    assert.equal(wa2.state.activeModal.call.phase, 'ringing');
  }

  // 3. Answer Police call -> Accept Court Summons -> Judge modal with Pay+Apologize preserving Clean Record!
  const policeConnected = resolveActivePhoneCallAction(wa2.state, 'answer', undefined, fixedRng(0.5));
  const judgeSummons = resolveActivePhoneCallAction(
    policeConnected,
    'police_accept_summons',
    undefined,
    fixedRng(0.5)
  );
  assert.equal(judgeSummons.activeModal.type, 'court_summons');
  if (judgeSummons.activeModal.type === 'court_summons') {
    assert.equal(judgeSummons.activeModal.summonsKind, 'cyber_harassment');
  }
  const settledClean = resolveCyberHarassmentCourtChoice(judgeSummons, 'pay_apologize', fixedRng(0.5));
  assert.equal(settledClean.activeModal.type, 'none');
  assert.equal(settledClean.criminalRecord.length, 0);
  assert.ok(settledClean.facebookPosts!.some((p) => p.text.includes('Public Apology')));

  // 4. Repeat harassment over Phone Call -> Hang up triggers Police Call -> Contest/Ignore logs Conviction!
  let callState = initiateOutgoingCall(settledClean, trollContact.id, fixedRng(0.5)).state;
  callState = resolveActivePhoneCallAction(callState, 'connect_outgoing', undefined, fixedRng(0.5));
  callState = resolveActivePhoneCallAction(callState, 'talk_rubbish', undefined, fixedRng(0.05));
  callState = resolveActivePhoneCallAction(callState, 'talk_rubbish', undefined, fixedRng(0.05));
  assert.equal(callState.activeModal.type, 'incoming_call');
  if (callState.activeModal.type === 'incoming_call') {
    assert.equal(callState.activeModal.call.pendingPoliceReport, true);
  }
  const policeAfterHangup = resolveActivePhoneCallAction(callState, 'hang_up', undefined, fixedRng(0.05));
  assert.equal(policeAfterHangup.activeModal.type, 'incoming_call');
  if (policeAfterHangup.activeModal.type === 'incoming_call') {
    assert.equal(policeAfterHangup.activeModal.call.callSubject, 'police_warning');
  }
  // Declining Police Warning call escalates directly to Judge summons!
  const ignoredPolice = resolveActivePhoneCallAction(policeAfterHangup, 'decline', undefined, fixedRng(0.5));
  assert.equal(ignoredPolice.activeModal.type, 'court_summons');
  const convicted = resolveCyberHarassmentCourtChoice(ignoredPolice, 'contest_ignore', fixedRng(0.5));
  assert.ok(convicted.criminalRecord.includes('Cyber-Harassment & Defamation Conviction'));
  assert.equal(convicted.activeModal.type, 'none');
});

test('64. Sheriff Threats, 7 Trades & 0 AP Hustles, Tuckshop/Supermarket, Managers & Embezzlement, Two-Way Lawsuits, Party HQ Stats, Casual Dating & Rank Trash-Talk', () => {
  const fixedRng = (v: number) => () => v;
  let s = createInitialGameState({
    playerName: 'Boitumelo Test',
    countryId: 'botswana',
    homeVillageId: 'gaborone',
    startingPath: 'education',
    partyId: 'BDP',
    rng: fixedRng(0.4),
  });
  s = { ...s, bankBalance: 600000 };

  // 1. Deputy Sheriff threatening warning (respects Student Loan exemption)
  s = {
    ...s,
    bankDebt: 43000,
    loans: [
      {
        id: 'loan_stu_1',
        type: 'student',
        label: 'Tertiary Student Loan',
        principal: 18000,
        balance: 18000,
        interestRate: 0,
        issuedYear: 2026,
        termYears: 8,
        dueYear: 2034,
        missedYears: 4,
        yearsMissedPayment: 4,
        collectionStage: 'none',
        annualInstallment: 2250,
        status: 'active',
        delinquencyStage: 'current',
        hasCollateral: false,
      } as any,
      {
        id: 'loan_bank_warn',
        type: 'personal',
        label: 'Personal Bank Loan',
        principal: 25000,
        balance: 25000,
        interestRate: 0.14,
        issuedYear: 2026,
        termYears: 5,
        dueYear: 2031,
        missedYears: 3,
        yearsMissedPayment: 3,
        collectionStage: 'summons_issued',
        annualInstallment: 5000,
        status: 'active',
        delinquencyStage: 'summons',
        hasCollateral: false,
      } as any,
    ],
  };
  const stuWarn = triggerSheriffWarning(s, 'loan_stu_1', 'call', fixedRng(0.1));
  assert.equal(stuWarn.activeModal.type, 'none', 'Student loan must be exempt from Sheriff warnings');

  const bankWarn = triggerSheriffWarning(s, 'loan_bank_warn', 'call', fixedRng(0.01));
  assert.equal(bankWarn.activeModal.type, 'incoming_call');
  if (bankWarn.activeModal.type === 'incoming_call') {
    assert.equal(bankWarn.activeModal.call.callSubject, 'sheriff_warning');
    assert.ok(bankWarn.activeModal.call.lineText.length > 10);
  }
  const waWarn = triggerSheriffWarning(s, 'loan_bank_warn', 'whatsapp', fixedRng(0.2));
  assert.ok(Boolean(waWarn.whatsappThreads?.['sheriff_loan_bank_warn']));

  // 2. Technical College (all 7 trades) + 0 AP side-hustle gigs (honest vs scam)
  assert.equal(TRADE_CATALOG.length, 7);
  const tradeRes = enrollInTradeCourse(s, 'electrician', 'cash');
  assert.equal(tradeRes.ok, true);
  const grad = advanceTradeCourseYear(tradeRes.state, s.age + 1, s.year + 1);
  assert.equal(grad.earnedTrades.some((t) => t.tradeId === 'electrician'), true);
  const withTrade = { ...tradeRes.state, earnedTrades: grad.earnedTrades, activeTradeCourse: null };
  const gigs = generateTradeHustleGigs(withTrade, fixedRng(0.5));
  assert.ok(gigs.length >= 2);
  const withGigs = { ...withTrade, hustleGigs: gigs, actionPoints: 2 };
  const honest = workTradeHustleGig(withGigs, gigs[0].id, 'honest', fixedRng(0.9));
  assert.equal(honest.state.actionPoints, 2, 'Hustle gigs cost 0 AP');
  assert.ok((honest.state.stress ?? 0) > (withGigs.stress ?? 0), 'Hustle gigs increase stress');
  const scammed = workTradeHustleGig({ ...withTrade, hustleGigs: gigs }, gigs[0].id, 'scam', fixedRng(0.01));
  assert.equal(scammed.state.activeModal.type, 'incoming_call');
  const toCourt = resolveActivePhoneCallAction(scammed.state, 'police_accept_summons', undefined, fixedRng(0.5));
  assert.equal(toCourt.activeModal.type, 'court_summons');
  const scamDefault = resolveClientScamCourtChoice(toCourt, 'contest_default');
  assert.ok(scamDefault.criminalRecord.length > 0);

  // 3. Tuckshop safe vs contraband bust & Supermarket purchase
  const withShops = buyOrUpgradeBusiness(buyOrUpgradeBusiness(s, 'biz_tuckshop'), 'biz_supermarket');
  assert.ok(withShops.businesses.some((b) => b.id === 'biz_tuckshop'));
  assert.ok(withShops.businesses.some((b) => b.id === 'biz_supermarket'));
  const tuckSafe = runTuckshopHustle(withShops, 'safe', fixedRng(0.5));
  assert.equal(tuckSafe.busted, false);
  const tuckBust = runTuckshopHustle(withShops, 'contraband', fixedRng(0.01));
  assert.equal(tuckBust.busted, true);
  assert.ok(tuckBust.state.criminalRecord.some((r) => r.includes('Contraband')));

  // 4. Manager hire, statement embezzlement, confront phone call & sue in court
  const cands = getManagerCandidates('supermarket', s.year, fixedRng(0.5));
  assert.equal(cands.length, 3);
  const lowTrustMgr = cands[2];
  const hired = hireBusinessManager(withShops, 'biz_supermarket', 'Supermarket & Retail Chain', 'supermarket', lowTrustMgr);
  assert.equal(hired.ok, true);
  const opsTurn = processAnnualBusinessOperations(hired.state, s.age + 1, s.year + 1, fixedRng(0.05));
  assert.ok(opsTurn.extraCashDelta < 0, 'Low-trust manager should trigger embezzlement');
  const supOp = opsTurn.businessOperations['biz_supermarket'];
  const sus = supOp.statements.find((st) => st.suspicious);
  assert.ok(Boolean(sus));
  const afterOps = { ...hired.state, businessOperations: opsTurn.businessOperations };
  const confrontState = confrontBusinessManager(afterOps, 'biz_supermarket', sus!.id, fixedRng(0.5));
  assert.equal(confrontState.activeModal.type, 'incoming_call');
  const mgrCourt = sueManagerInCourt(afterOps, 'biz_supermarket', sus!.id);
  assert.equal(mgrCourt.activeModal.type, 'court_summons');
  const mgrWon = resolveManagerEmbezzlementCourtChoice(mgrCourt, 'recover_and_jail');
  assert.equal(mgrWon.businessOperations?.['biz_supermarket']?.manager, null);
  const mgrRehire = hireBusinessManager(afterOps, 'biz_supermarket', 'Supermarket & Retail Chain', 'supermarket', cands[0]);
  assert.equal(fireBusinessManager(mgrRehire.state, 'biz_supermarket').ok, true);

  // 5. Two-way NPC lending + default + sue & Company lawsuit blame_manager
  const borrowCall = createNpcBorrowRequestCall(s, fixedRng(0.2));
  assert.ok(borrowCall && borrowCall.activeModal.type === 'incoming_call');
  const lent = respondToNpcBorrowRequest(
    borrowCall!,
    { id: 'npc_test_borrower', name: 'Thabo Test', phone: '72 300 400', role: 'Citizen' },
    3000,
    true
  );
  assert.equal(lent.ok, true);
  const recvTurn = processAnnualNpcReceivables(lent.state, s.year + 2, fixedRng(0.95));
  assert.equal(recvTurn.npcLoanReceivables[0].status, 'defaulted');
  const demanded = demandNpcLoanPayment({ ...lent.state, npcLoanReceivables: recvTurn.npcLoanReceivables }, recvTurn.npcLoanReceivables[0].id, fixedRng(0.9));
  assert.equal(demanded.paid, false);
  const npcSuit = sueNpcDebtorInCourt(demanded.state, recvTurn.npcLoanReceivables[0].id);
  assert.equal(npcSuit.activeModal.type, 'court_summons');
  const npcWon = resolveNpcDebtorCourtChoice(npcSuit, 'enforce_seizure');
  assert.equal(npcWon.npcLoanReceivables?.[0].status, 'seized');

  const suited = {
    ...afterOps,
    businessLawsuit: {
      id: 'law_mgr_test',
      companyId: 'biz_supermarket',
      companyName: 'Supermarket & Retail Chain',
      kind: 'defective_goods' as const,
      title: 'Defective Goods Claim',
      description: 'Spoiled stock claim.',
      claimAmount: 20000,
      settlementAmount: 10000,
      lawyerFee: 4000,
      spawnedYear: s.year,
    },
  };
  const blamed = resolveBusinessLawsuit(suited, 'blame_manager');
  assert.equal(blamed.businessLawsuit, null);
  assert.equal(blamed.businessOperations?.['biz_supermarket']?.manager, null);

  // 6. Party HQ full stats snapshot completeness & casual dating breakup (citizens only)
  const snap = getPartyHQStatsSnapshot(s);
  assert.equal(Object.keys(snap).length, 25);
  const cit = s.citizens![0];
  const dating = {
    ...s,
    citizens: s.citizens!.map((c) => (c.id === cit.id ? { ...c, relationshipType: 'dating' as const } : c)),
  };
  const broke = breakUpSocialNpc(dating, cit.id);
  assert.equal(broke.ok, true);
  assert.equal(broke.state.citizens!.find((c) => c.id === cit.id)?.relationshipType, 'acquaintance');

  // 7. Rank-aware trash-talk tiers
  assert.equal(getPlayerRankDialogueTier({ ...s, office: 0, companies: [], businesses: [] }), 'citizen');
  assert.equal(getPlayerRankDialogueTier({ ...s, office: 0, businesses: [{ id: 'biz_tuckshop', level: 1 }] }), 'business');
  assert.equal(getPlayerRankDialogueTier({ ...s, office: 2 }), 'councillor_mp');
  assert.equal(getPlayerRankDialogueTier({ ...s, office: 5 }), 'minister_president');
});

test('65. Party leader winning parliamentary majority becomes President (never stays MP)', () => {
  const base = createInitialGameState({
    playerName: 'Boitumelo Khama',
    countryId: 'kalahari',
    partyId: 'BNF',
    route: 'opposition',
    rng: fixedRng(0.42),
  });

  // Case A: Stale flags (isPartyLeader=false, playerPartyRole=null) BUT player holds leader slot in partyStructures
  const staleSlotLeader: typeof base = {
    ...base,
    office: 3,
    highestOffice: 3,
    isPartyLeader: false,
    playerPartyRole: null,
    activeContestedOffice: 'mp',
    primaryWonForOffice: 3,
    primaryNominationSeat: {
      office: 3,
      partyId: 'BNF',
      areaName: 'Gaborone North',
      levelLabel: 'Constituency (Parliamentary)',
      wonYear: base.year - 1,
    },
    partyStructures: {
      ...base.partyStructures,
      BNF: (base.partyStructures?.BNF ?? []).map((slot) =>
        slot.role === 'leader'
          ? { ...slot, isPlayer: true, npcId: null, holderName: base.playerName }
          : { ...slot, isPlayer: false }
      ),
    },
  };
  assert.equal(isPlayerLeaderOfParty(staleSlotLeader, 'BNF'), true);

  // Even when local MP race is won, majority victory promotes player to President (6), NOT MP (3)
  const majoritySeats = { BNF: 38, BDP: 19, BCP: 6, AP: 4, IND: 0, CUSTOM: 0 };
  const wonBothTally = {
    ...createGeneralElectionTally(staleSlotLeader, fixedRng(0.2)),
    finalized: true,
    hungParliament: false,
    finalSeats: majoritySeats,
    rulingPartyId: 'BNF' as const,
    officialOppositionPartyId: 'BDP' as const,
    presidentName: staleSlotLeader.playerName,
    playerBecamePresident: true,
    playerPerformance: {
      year: staleSlotLeader.year,
      targetOffice: 3 as const,
      officeTitle: 'Opposition MP',
      areaName: 'Gaborone North',
      areaPopulation: 42000,
      turnoutPct: 68,
      totalVotesCast: 28560,
      playerVotes: 15200,
      playerVoteSharePct: 53.2,
      playerRank: 1,
      rankLabel: '1st',
      won: true,
      winnerName: staleSlotLeader.playerName,
      winnerPartyId: 'BNF' as const,
      marginPct: 12.4,
      marginVotes: 3541,
      feeNote: 'Covered by BNF',
      rows: [],
    },
  };
  const afterPresWin = finalizeGeneralElectionTally(staleSlotLeader, wonBothTally, fixedRng(0.2));
  assert.equal(afterPresWin.office, 6);
  assert.equal(afterPresWin.highestOffice, 6);
  assert.equal(afterPresWin.route, 'ruling');
  assert.equal(afterPresWin.isPartyLeader, true);
  assert.equal(afterPresWin.playerPartyRole, 'leader');
  assert.equal(afterPresWin.activeContestedOffice, null);
  assert.equal(afterPresWin.primaryNominationSeat, null);
  assert.equal(resolvePlayerOfficeTitle(afterPresWin), 'President');
  assert.equal(getPlayerRankDialogueTier(afterPresWin), 'minister_president');
  assert.ok(
    (afterPresWin.chronicleArticles ?? []).some(
      (a) =>
        a.section === 'milestone' &&
        a.headline.includes('President of Botswana') &&
        a.body.includes('38/67') &&
        a.body.includes(String(afterPresWin.year))
    ),
    'Expected permanent Chronicle milestone recording Presidential inauguration, year, and seat count'
  );

  // Case B: Party leader wins national majority even if local MP race is LOST
  const lostLocalTally = {
    ...wonBothTally,
    playerPerformance: {
      ...wonBothTally.playerPerformance,
      playerRank: 2,
      rankLabel: '2nd',
      won: false,
      winnerName: 'Rival Candidate',
      winnerPartyId: 'BDP' as const,
      marginPct: -3.2,
      marginVotes: -914,
    },
  };
  const afterLostLocal = finalizeGeneralElectionTally(staleSlotLeader, lostLocalTally, fixedRng(0.2));
  assert.equal(afterLostLocal.office, 6);
  assert.equal(resolvePlayerOfficeTitle(afterLostLocal), 'President');

  // Case C: syncPoliticalRolesAndTitles preserves President and never demotes to MP
  const resynced = syncPoliticalRolesAndTitles(afterPresWin, fixedRng(0.2));
  assert.equal(resynced.office, 6);
  assert.equal(resolvePlayerOfficeTitle(resynced), 'President');
  assert.equal(resynced.isPartyLeader, true);

  // Case D: Sitting President reminders defend Presidency (no primary nag)
  const oneYearOut = {
    ...afterPresWin,
    year: (afterPresWin.nextGeneralElectionYear ?? 2042) - 1,
    lastGeneralNextYearAlertYear: null,
    lastPrimaryAlertYear: null,
  };
  const genReminder = maybeTriggerElectionCycleReminders(oneYearOut);
  assert.equal(genReminder.activeModal.type, 'general_election_next_year_reminder');
  if (genReminder.activeModal.type === 'general_election_next_year_reminder') {
    assert.ok(genReminder.activeModal.statusLabel.includes('Defending Presidency'));
  }
  const primaryWindow = {
    ...afterPresWin,
    year: (afterPresWin.nextGeneralElectionYear ?? 2042) - 3,
    lastPrimaryAlertYear: null,
  };
  const noPrimaryNag = maybeTriggerElectionCycleReminders(primaryWindow);
  assert.equal(noPrimaryNag.activeModal.type, afterPresWin.activeModal.type);

  // Case E: Losing majority demotes sitting President to Parliament bench
  const lostMajorityTally = {
    ...wonBothTally,
    finalSeats: { BDP: 39, BNF: 18, BCP: 6, AP: 4, IND: 0, CUSTOM: 0 },
    rulingPartyId: 'BDP' as const,
    officialOppositionPartyId: 'BNF' as const,
    playerBecamePresident: false,
    playerPerformance: undefined,
  };
  const afterLoss = finalizeGeneralElectionTally(afterPresWin, lostMajorityTally, fixedRng(0.2));
  assert.notEqual(afterLoss.office, 6);
  assert.equal(afterLoss.route, 'opposition');

  // Case F: Exact live bug reproduction — CUSTOM breakaway party "NCA" leads Parliament with 21 seats (governing plurality, < 34)
  const ncaMidGameSave: typeof base = {
    ...base,
    playerName: 'Kgosi Modise',
    playerPartyId: 'CUSTOM',
    office: 3,
    highestOffice: 3,
    route: 'ruling',
    isPartyLeader: true,
    playerPartyRole: 'leader',
    customParty: {
      name: 'National Civic Alliance',
      shortCode: 'NCA',
      color: 'emerald',
      ideology: 'Reformist',
      foundedYear: base.year - 2,
      founderName: 'Kgosi Modise',
    },
    activeContestedOffice: null,
    primaryNominationSeat: null,
    partyStructures: {
      ...base.partyStructures,
      CUSTOM: (base.partyStructures?.CUSTOM ?? []).map((slot) =>
        slot.role === 'leader'
          ? { ...slot, isPlayer: true, npcId: null, holderName: 'Kgosi Modise' }
          : { ...slot, isPlayer: false }
      ),
    },
    stateMetrics: {
      ...base.stateMetrics,
      rulingPartyId: 'CUSTOM',
      ...syncSeatTotals(
        { CUSTOM: 21, BDP: 19, BNF: 14, BCP: 8, AP: 5, IND: 0 },
        'CUSTOM'
      ),
    },
  };

  // Retroactive save-load reconciliation immediately promotes MP -> President
  const reconciledNca = syncPoliticalRolesAndTitles(ncaMidGameSave, fixedRng(0.2));
  assert.equal(reconciledNca.office, 6);
  assert.equal(resolvePlayerOfficeTitle(reconciledNca), 'President');
  assert.equal(reconciledNca.route, 'ruling');
  assert.equal(reconciledNca.isPartyLeader, true);
  assert.equal(reconciledNca.playerPartyRole, 'leader');

  // Parliament UI leadership info NEVER displays 'Sitting President'
  const ncaInfo = getParliamentLeadershipInfo(ncaMidGameSave);
  assert.equal(ncaInfo.presidentName, 'Kgosi Modise');
  assert.notEqual(ncaInfo.presidentName, 'Sitting President');

  // General Election ending with 21-seat governing plurality STILL promotes party leader to President
  const ncaPluralityTally = {
    ...createGeneralElectionTally(ncaMidGameSave, fixedRng(0.2)),
    finalized: true,
    hungParliament: true,
    finalSeats: { CUSTOM: 21, BDP: 19, BNF: 14, BCP: 8, AP: 5, IND: 0 },
    rulingPartyId: 'CUSTOM' as const,
    officialOppositionPartyId: 'BDP' as const,
    presidentName: 'Kgosi Modise',
    playerBecamePresident: true,
    playerPerformance: undefined,
  };
  const afterNcaElection = finalizeGeneralElectionTally(
    ncaMidGameSave,
    ncaPluralityTally,
    fixedRng(0.2)
  );
  assert.equal(afterNcaElection.office, 6);
  assert.equal(resolvePlayerOfficeTitle(afterNcaElection), 'President');
  assert.equal(getParliamentLeadershipInfo(afterNcaElection).presidentName, 'Kgosi Modise');

  // Case G: Legacy CUSTOM save missing isPartyLeader / playerPartyRole / founderName still reconciles
  const legacyFounderSave: typeof base = {
    ...ncaMidGameSave,
    isPartyLeader: false,
    playerPartyRole: null,
    customParty: {
      name: 'National Civic Alliance',
      shortCode: 'NCA',
      color: 'emerald',
      ideology: 'Reformist',
      foundedYear: base.year - 2,
    },
    partyStructures: {
      ...ncaMidGameSave.partyStructures,
      CUSTOM: (ncaMidGameSave.partyStructures?.CUSTOM ?? []).map((slot) =>
        slot.role === 'leader'
          ? { ...slot, isPlayer: false, npcId: null, holderName: '' }
          : slot
      ),
    },
  };
  const reconciledLegacy = syncPoliticalRolesAndTitles(legacyFounderSave, fixedRng(0.2));
  assert.equal(reconciledLegacy.office, 6);
  assert.equal(resolvePlayerOfficeTitle(reconciledLegacy), 'President');
  assert.equal(getParliamentLeadershipInfo(reconciledLegacy).presidentName, 'Kgosi Modise');
});

test('Slice A & B: spouse loan block, betrayed-spouse grudge memory, default loan refusal, assault -> police -> court, lawyer tiers, and perjury', () => {
  const base = createInitialGameState({
    playerName: 'Thabo Kgosi',
    countryId: 'kalahari',
    partyId: 'BDP',
    startingPath: 'business',
    rng: fixedRng(0.31),
  });

  // 0. All 7 new dialogue pools have 10+ unique lines
  const poolChecks: Array<[keyof typeof CHARACTER_DIALOGUE_POOLS, string]> = [
    ['judge', 'perjury_caught'],
    ['judge', 'perjury_escape'],
    ['judge', 'lawyer_win'],
    ['ally', 'spouse_loan_blocked'],
    ['ally', 'betrayed_grudge'],
    ['ally', 'default_refusal'],
    ['police', 'assault_arrest'],
  ];
  for (const [char, sit] of poolChecks) {
    const lines = CHARACTER_DIALOGUE_POOLS[char][sit] ?? [];
    assert.ok(lines.length >= 10, `${String(char)}.${sit} should have >= 10 lines`);
    assert.equal(new Set(lines.map((l: { text: string }) => l.text)).size, lines.length, `${String(char)}.${sit} lines must be unique`);
  }

  // Pick two distinct citizen NPCs
  const spouseNpc = base.citizens![0];
  const allyNpc = base.citizens![1];
  const betrayedNpc = base.citizens![2];

  let s: typeof base = {
    ...base,
    bankBalance: 80000,
    stress: 55,
    crimeHeat: 0,
    criminalRecord: [],
    bankStatement: [],
    loans: [],
    spouse: {
      name: spouseNpc.name,
      occupation: spouseNpc.roleTitle,
      loyalty: 85,
      marriedYear: base.year - 1,
      happiness: 80,
      spouseNpcId: spouseNpc.id,
    },
    citizens: base.citizens!.map((p) => {
      if (p.id === spouseNpc.id) {
        return { ...p, isAlly: true, relationshipType: 'spouse' as const, trust: 90, affection: 90 };
      }
      if (p.id === allyNpc.id) {
        return { ...p, isAlly: true, relationshipType: 'friend' as const, trust: 85, expectedSalary: 95000, wealthStandards: 80 };
      }
      if (p.id === betrayedNpc.id) {
        return { ...p, isAlly: true, relationshipType: 'friend' as const, trust: 75, affection: 60 };
      }
      return p;
    }),
  };

  // 1. Spouse loan blocking: UI eligibility check + backend hard guardrail
  assert.equal(isPlayerSpouse(s, { id: spouseNpc.id, name: spouseNpc.name }), true);
  const spouseOffer = computeAllyBorrowOffer(s, spouseNpc.id);
  assert.equal(spouseOffer.eligible, false);
  assert.equal(spouseOffer.isSpouseBlocked, true);

  const spouseTry = borrowFromAlly(s, spouseNpc.id, 5000, fixedRng(0.1));
  assert.equal(spouseTry.ok, false);
  assert.equal((spouseTry.state.loans ?? []).length, 0);
  assert.equal((spouseTry.state.bankStatement ?? []).length, 0);
  assert.equal(spouseTry.state.bankBalance, 80000);
  assert.ok(spouseTry.message.includes(spouseNpc.name));

  // Non-spouse ally loans still work cleanly
  const allyTry = borrowFromAlly(s, allyNpc.id, 5000, fixedRng(0.1));
  assert.equal(allyTry.ok, true);
  assert.equal((allyTry.state.loans ?? []).length, 1);

  // 2. Betrayed-spouse grudge memory: hostile response + blocks loans & casual chat
  const grudgePatch = recordBetrayedSpouseGrudge(s, betrayedNpc.name, 'flirted', 'Mpho Test');
  s = { ...s, ...grudgePatch };
  assert.ok(getNpcGrudge(s, { id: betrayedNpc.id, name: betrayedNpc.name }));
  const grudgeOffer = computeAllyBorrowOffer(s, betrayedNpc.id);
  assert.equal(grudgeOffer.eligible, false);
  assert.equal(grudgeOffer.grudgeBlocked, true);
  const grudgeLoan = borrowFromAlly(s, betrayedNpc.id, 2000, fixedRng(0.2));
  assert.equal(grudgeLoan.ok, false);
  assert.equal((grudgeLoan.state.loans ?? []).length, 0);
  const grudgeWa = sendWhatsAppMessage(s, betrayedNpc.id, 'greeting', undefined, fixedRng(0.3));
  assert.equal(grudgeWa.ok, false);

  // 3. Default history permanently blocks future loans from that lender even after debts are cleared
  const defaultPatch = recordLenderDefault(s, allyNpc.id, allyNpc.name);
  const afterDefault = { ...s, ...defaultPatch, loans: [] };
  assert.equal(hasDefaultHistoryWithLender(afterDefault, allyNpc.id, allyNpc.name), true);
  const defaultOffer = computeAllyBorrowOffer(afterDefault, allyNpc.id);
  assert.equal(defaultOffer.eligible, false);
  assert.equal(defaultOffer.defaultRefused, true);
  const defaultTry = borrowFromAlly(afterDefault, allyNpc.id, 2000, fixedRng(0.4));
  assert.equal(defaultTry.ok, false);
  assert.equal((defaultTry.state.loans ?? []).length, 0);

  // 4. Assault action -> stress relief + crimeHeat + Police Arrest call -> bail OR Magistrate Court
  const assaulted = assaultPerson(s, allyNpc.id, allyNpc.name, fixedRng(0.1));
  assert.equal(assaulted.ok, true);
  assert.equal(assaulted.reportedToPolice, true);
  assert.equal(assaulted.state.stress, 37);
  assert.equal(assaulted.state.crimeHeat, 18);
  assert.equal(assaulted.state.activeModal.type, 'incoming_call');
  if (assaulted.state.activeModal.type === 'incoming_call') {
    assert.equal(assaulted.state.activeModal.call.callSubject, 'assault_arrest');
  }

  // Bail path logs to Bank Statement under 'legal_fees'
  const bailed = resolveAssaultArrestCall(assaulted.state, 'pay_bail', fixedRng(0.5));
  assert.equal(bailed.activeModal.type, 'none');
  assert.ok(bailed.bankBalance < s.bankBalance);
  assert.ok((bailed.bankStatement ?? []).some((e) => e.category === 'legal_fees' && e.type === 'outflow'));

  // Court path opens court_summons with summonsKind === 'assault'
  const inCourt = resolveAssaultArrestCall(assaulted.state, 'go_to_court', fixedRng(0.5));
  assert.equal(inCourt.activeModal.type, 'court_summons');
  if (inCourt.activeModal.type === 'court_summons') {
    assert.equal(inCourt.activeModal.summonsKind, 'assault');
  }

  // 5. Hire Lawyer tiers (Junior P4,500 -> upgrade to Senior +P17,500 = P22,000 total)
  const withJunior = hireLawyerForCourtCase(inCourt, 'junior');
  assert.equal(withJunior.ok, true);
  assert.equal(withJunior.state.bankBalance, inCourt.bankBalance - 4500);
  assert.equal(withJunior.state.activeLawyerTier, 'junior');
  assert.equal(
    (withJunior.state.bankStatement ?? []).find((e) => e.category === 'legal_fees')?.amount,
    4500
  );

  const withSenior = hireLawyerForCourtCase(withJunior.state, 'senior');
  assert.equal(withSenior.ok, true);
  assert.equal(withSenior.state.bankBalance, inCourt.bankBalance - 22000);
  assert.equal(withSenior.state.activeLawyerTier, 'senior');

  // Honest assault court settlement applies lawyer discount
  const settledAssault = resolveAssaultCourtChoice(withSenior.state, 'plead_guilty_pay', fixedRng(0.5));
  assert.equal(settledAssault.activeModal.type, 'none');
  assert.equal(settledAssault.activeLawyerTier, 'none');

  // 6. Perjury / Lie in Court: both Escape & Caught outcomes
  const perjuryEscape = resolveCourtPerjuryChoice(withSenior.state, fixedRng(0.99));
  assert.equal(perjuryEscape.caught, false);
  assert.ok(perjuryEscape.judgeLine.length > 0);
  assert.equal(perjuryEscape.state.inPrisonYears, 0);

  const perjuryCaught = resolveCourtPerjuryChoice(inCourt, fixedRng(0.01));
  assert.equal(perjuryCaught.caught, true);
  assert.ok(perjuryCaught.judgeLine.length > 0);
  assert.ok(perjuryCaught.state.inPrisonYears >= 2);
  assert.ok(perjuryCaught.state.criminalRecord.includes('Perjury & Contempt of Court'));
  assert.ok(
    (perjuryCaught.state.bankStatement ?? []).some(
      (e) => e.category === 'legal_fees' && e.note.includes('Perjury')
    )
  );
});

test('Force & Military Careers: NCO vs Degree entry, clean record gate, full ladder to Commissioner/Commander, Police powers, Military ops, top-rank deference & heir reset', () => {
  const base = createInitialGameState({
    playerName: 'Kagiso Seretse',
    countryId: 'kalahari',
    partyId: 'BDP',
    startingPath: 'education',
    rng: fixedRng(0.42),
  });

  // 1. NCO vs Commissioned entry based on University Degree
  assert.equal(POLICE_RANKS.length, 13);
  assert.equal(MILITARY_RANKS.length, 17);
  assert.equal(POLICE_RANKS[12].title, 'Police Commissioner');
  assert.equal(MILITARY_RANKS[16].title, 'Defence Force Commander');

  assert.equal(getEnlistmentEntrySpec('police', false).title, 'Special Constable');
  assert.equal(getEnlistmentEntrySpec('police', true).title, 'Inspector');
  assert.equal(getEnlistmentEntrySpec('military', false).title, 'Private');
  assert.equal(getEnlistmentEntrySpec('military', true).title, 'Second Lieutenant');

  // Clean record gate blocks enlistment
  const felon = { ...base, actionPoints: 3, criminalRecord: ['Theft'] };
  const felonPolice = enlistInForce(felon, 'police');
  assert.equal(felonPolice.ok, false);
  assert.ok(felonPolice.message.toLowerCase().includes('criminal record'));

  // Non-degree enlistment starts NCO
  const ncoVacs = buildForceVacancies(base, base.year);
  assert.equal(ncoVacs.length, 2);
  assert.equal(ncoVacs[0].commissioned, false);
  assert.equal(ncoVacs[0].title, 'Police Recruit (Special Constable)');
  assert.equal(ncoVacs[1].title, 'BDF Enlisted Recruit (Private)');

  const ncoEnlist = enlistInForce({ ...base, actionPoints: 3 }, 'police');
  assert.equal(ncoEnlist.ok, true);
  assert.equal(ncoEnlist.state.forceCareer?.rankTitle, 'Special Constable');
  assert.equal(ncoEnlist.state.forceCareer?.track, 'non_commissioned');
  assert.equal(isServingInForce(ncoEnlist.state, 'police'), true);

  // Degree holder skips enlisted ranks -> Commissioned Officer entry
  const gradBase: import('../types/game').GameState = {
    ...base,
    actionPoints: 5,
    degree: 'law',
    earnedQualifications: [
      {
        id: 'deg_law_1',
        fieldId: 'law',
        fieldLabel: 'Law & Governance',
        level: 'degree',
        title: 'LL.B. Law',
        completedYear: base.year,
      },
    ],
  };
  const gradVacs = buildForceVacancies(gradBase, gradBase.year);
  assert.equal(gradVacs[0].commissioned, true);
  assert.equal(gradVacs[0].title, 'Police Officer Cadet (Inspector)');
  assert.equal(gradVacs[1].title, 'BDF Officer Cadet (Second Lieutenant)');

  const policeInspector = enlistInForce(gradBase, 'police').state;
  assert.equal(policeInspector.forceCareer?.rankTitle, 'Inspector');
  assert.equal(policeInspector.forceCareer?.rankIndex, 5);
  assert.equal(policeInspector.forceCareer?.track, 'commissioned');
  assert.equal(getUniformInsigniaSpec('police', 5).pips, 2);

  // 2. Police Powers: Stop & Search, Valid Arrest, Wrongful Arrest, Bribe/Plant Evidence
  // Deterministic unlawful suspect (hasActiveWarrant: true) & clean suspect (policeClearedYear === year)
  const suspectNpc = policeInspector.citizens![0];
  const cleanNpc = policeInspector.citizens![1];

  const policeRun: import('../types/game').GameState = {
    ...policeInspector,
    citizens: policeInspector.citizens!.map((c) => {
      if (c.id === suspectNpc.id) {
        return { ...c, hasActiveWarrant: true, criminalActivityTag: 'Stolen Vehicle Ring' };
      }
      if (c.id === cleanNpc.id) {
        return { ...c, policeClearedYear: policeInspector.year };
      }
      return c;
    }),
    people: policeInspector.people!.map((c) => {
      if (c.id === suspectNpc.id) {
        return { ...c, hasActiveWarrant: true, criminalActivityTag: 'Stolen Vehicle Ring' };
      }
      if (c.id === cleanNpc.id) {
        return { ...c, policeClearedYear: policeInspector.year };
      }
      return c;
    }),
  };

  const searchHit = policeStopAndSearch(policeRun, { id: suspectNpc.id, name: suspectNpc.name });
  assert.equal(searchHit.ok, true);
  assert.equal(searchHit.foundContraband, true);
  assert.ok((searchHit.state.forceCareer?.commendations ?? 0) >= 1);

  const arrestValid = policeArrestCitizen(searchHit.state, { id: suspectNpc.id, name: suspectNpc.name });
  assert.equal(arrestValid.ok, true);
  assert.equal(arrestValid.validArrest, true);
  assert.equal(arrestValid.state.forceCareer?.validArrests, 1);
  assert.ok((arrestValid.state.bankStatement ?? []).some((e) => e.note.includes('Police Case Clearance Bonus')));

  // Wrongful arrest against clean citizen triggers Internal Affairs
  const arrestWrong = policeArrestCitizen(arrestValid.state, { id: cleanNpc.id, name: cleanNpc.name });
  assert.equal(arrestWrong.ok, true);
  assert.equal(arrestWrong.validArrest, false);
  assert.equal(arrestWrong.state.forceCareer?.wrongfulArrests, 1);
  assert.equal(arrestWrong.state.forceCareer?.internalAffairsInvestigations, 1);
  assert.ok((arrestWrong.state.forceCareer?.discipline ?? 100) < (arrestValid.state.forceCareer?.discipline ?? 100));

  // Dirty shortcut bribe (avoid IA catch with high rng) logs to Bank Statement
  const bribeSuccess = policeAbusePower(
    arrestValid.state,
    'take_bribe',
    { id: cleanNpc.id, name: cleanNpc.name },
    fixedRng(0.99)
  );
  assert.equal(bribeSuccess.ok, true);
  assert.equal(bribeSuccess.caughtByIA, false);
  assert.ok(bribeSuccess.state.bankBalance > arrestValid.state.bankBalance);
  assert.ok((bribeSuccess.state.bankStatement ?? []).some((e) => e.category === 'crime'));

  // 3. Advance Police up to Police Commissioner + verify top-rank NPC dialogue deference
  let commState: GameState = {
    ...arrestValid.state,
    forceCareer: {
      ...arrestValid.state.forceCareer!,
      discipline: 99,
      readiness: 99,
      yearsInRank: 6,
    },
  };
  for (let i = commState.forceCareer!.rankIndex; i < POLICE_RANKS.length - 1; i++) {
    const res = promoteForceCareerRank(
      { ...commState, forceCareer: { ...commState.forceCareer!, discipline: 99, readiness: 99 } },
      'Command promotion'
    );
    assert.equal(res.promoted, true);
    commState = res.state;
  }
  assert.equal(commState.forceCareer?.rankTitle, 'Police Commissioner');
  assert.equal(isTopForceCommander(commState), 'police');
  assert.equal(getPlayerRankDialogueTier(commState), 'police_commissioner');
  assert.equal(getUniformInsigniaSpec('police', 12).tier, 'top_commander');

  const contactRes = savePhoneContact(commState, suspectNpc.id);
  const waComm = sendWhatsAppMessage(contactRes.state, suspectNpc.id, 'greeting', undefined, fixedRng(0.2));
  assert.equal(waComm.ok, true);
  const lastWaReply = waComm.state.whatsappThreads?.[suspectNpc.id]?.messages?.slice(-1)[0]?.text ?? '';
  assert.ok(
    lastWaReply.includes('Commissioner') || lastWaReply.includes('Police'),
    `Expected deferential Police Commissioner reply, got: ${lastWaReply}`
  );

  // 4. Annual age-up pays Force salary & prevents promotions if criminal record exists
  const agedPolice = ageUpYear(commState, fixedRng(0.95));
  assert.ok((agedPolice.bankStatement ?? []).some((e) => e.category === 'salary' && e.type === 'inflow'));
  assert.equal(agedPolice.forceCareer?.yearsServed, commState.forceCareer!.yearsServed + 1);

  // 5. Military Career: Degree Commissioned entry (2Lt), Operations, Court Martial & Honourable Retirement
  const milEnlist = enlistInForce(gradBase, 'military').state;
  assert.equal(milEnlist.forceCareer?.rankTitle, 'Second Lieutenant');
  assert.equal(milEnlist.forceCareer?.rankIndex, 7);
  assert.equal(isServingInForce(milEnlist, 'military'), true);

  // Tactical Exercises unlocked for 2Lt; National Security Briefing locked until Brigadier (rank 12)
  const tacOp = performMilitaryOperation(milEnlist, 'tactical_exercises', 'clean_audit', fixedRng(0.5));
  assert.equal(tacOp.ok, true);
  const lockedBrief = performMilitaryOperation(tacOp.state, 'national_security_briefing', 'clean_audit', fixedRng(0.5));
  assert.equal(lockedBrief.ok, false);
  assert.ok(lockedBrief.message.includes('Locked'));

  // Advance half-year resets operationsDoneThisHalf
  const halfAged = advanceHalfYear(tacOp.state, fixedRng(0.95));
  assert.deepEqual(halfAged.forceCareer?.operationsDoneThisHalf, []);

  // Promote up to Defence Force Commander (rank 16)
  let cmdState = tacOp.state;
  for (let i = cmdState.forceCareer!.rankIndex; i < MILITARY_RANKS.length - 1; i++) {
    const res = promoteForceCareerRank(
      { ...cmdState, forceCareer: { ...cmdState.forceCareer!, discipline: 99, readiness: 99 } },
      'BDF promotion'
    );
    assert.equal(res.promoted, true);
    cmdState = res.state;
  }
  assert.equal(cmdState.forceCareer?.rankTitle, 'Defence Force Commander');
  assert.equal(isTopForceCommander(cmdState), 'military');
  assert.equal(getPlayerRankDialogueTier(cmdState), 'defence_commander');
  assert.equal(getForcePromotionProgress(cmdState)?.isTopRank, true);

  // Brigadier+ National Security Briefing & Clean Defence Budget Audit work
  const secBrief = performMilitaryOperation(cmdState, 'national_security_briefing', 'clean_audit', fixedRng(0.5));
  assert.equal(secBrief.ok, true);
  const cleanAudit = performMilitaryOperation(secBrief.state, 'defence_budget', 'clean_audit', fixedRng(0.5));
  assert.equal(cleanAudit.ok, true);

  // Skim procurement caught -> Court Martial discharge
  const courtMartialed = performMilitaryOperation(secBrief.state, 'defence_budget', 'skim_funds', fixedRng(0.01));
  assert.equal(courtMartialed.ok, true);
  assert.equal(courtMartialed.courtMartialed, true);
  assert.equal(courtMartialed.state.forceCareer?.active, false);
  assert.equal(courtMartialed.state.forceCareer?.courtMartialed, true);
  assert.equal(courtMartialed.state.job, null);
  assert.ok(courtMartialed.state.criminalRecord.includes('Military Procurement Fraud (Court Martial)'));

  // Honourable Retirement from Commander gives gratuity & political clout + heir resets forceCareer
  const retired = retireForceWithHonour(cleanAudit.state);
  assert.equal(retired.ok, true);
  assert.equal(retired.state.forceCareer?.active, false);
  assert.equal(retired.state.forceCareer?.retiredWithHonor, true);
  assert.equal(retired.state.enteredPolitics, true);
  assert.ok(retired.state.bankBalance > cleanAudit.state.bankBalance);
  assert.ok(retired.state.influence > cleanAudit.state.influence);

  const withHeir: GameState = {
    ...retired.state,
    children: [
      {
        id: 'heir_force_1',
        name: 'Tshepo Seretse',
        age: 22,
        gender: 'Son',
        smarts: 72,
        isHeir: true,
      },
    ],
  };
  const heirState = continueAsHeir(withHeir, fixedRng(0.5));
  assert.equal(heirState.forceCareer, null);
});

test('68. Steep Force promotions, competitive selection boards, multi-turn Academy training + scenario exams & NPC reactions', () => {
  // Helper: enroll, advance required half-year turns, sit Selection Exam, answer every question correctly
  const graduateCourseViaExam = (
    input: GameState,
    courseId: import('../types/game').ForceSpecialistCourseId
  ): GameState => {
    const enrolled = enrollInForceSpecialistCourse({ ...input, actionPoints: 5 }, courseId);
    assert.equal(enrolled.ok, true, `Expected enrollment ok for ${courseId}: ${enrolled.message}`);
    assert.equal(hasForceBadge(enrolled.state, FORCE_SPECIALIST_COURSES.find((c) => c.id === courseId)!.badgeId), false);
    let cur = enrolled.state;
    const totalHalves = cur.forceCareer!.activeCourseTraining!.halvesTotal;
    for (let h = 0; h < totalHalves; h++) {
      cur = advanceForceCourseTrainingHalfYear(cur, fixedRng(0.3)).state;
    }
    assert.equal(cur.activeModal.type, 'academy_exam');
    if (cur.activeModal.type !== 'academy_exam') return cur;
    const totalQ = cur.activeModal.exam.questions.length;
    for (let q = 0; q < totalQ; q++) {
      const m: import('../types/game').ActiveModal = cur.activeModal;
      assert.equal(m.type, 'academy_exam');
      if (m.type !== 'academy_exam') break;
      const curQ = m.exam.questions[m.exam.currentIndex];
      const right = curQ.choices.find((c) => c.correct)!;
      cur = answerAcademyExamQuestion(cur, right.id, fixedRng(0.2)).state;
    }
    assert.equal(cur.activeModal.type, 'academy_exam');
    if (cur.activeModal.type === 'academy_exam') {
      assert.equal(cur.activeModal.exam.completed, true);
      assert.equal(cur.activeModal.exam.passed, true);
    }
    return dismissAcademyExamModal(cur);
  };

  const base = createInitialGameState({
    playerName: 'Boitumelo Kgosi',
    countryId: 'kalahari',
    homeVillageId: 's_maun',
    partyId: 'BDP',
  });

  // Catalog sanity: 5 Military + 5 Police specialist courses
  assert.equal(getCoursesForBranch('military').length, 5);
  assert.equal(getCoursesForBranch('police').length, 5);
  assert.equal(FORCE_SPECIALIST_COURSES.length, 10);
  assert.equal(Object.keys(FORCE_BADGE_SPECS).length, 10);

  // 1. Military enlistment (non-commissioned Private -> junior promo requires years + ops + commendations)
  const milStart = enlistInForce(
    { ...base, bankBalance: 250000, stats: { ...base.stats, smarts: 80 }, influence: 65 },
    'military'
  );
  assert.equal(milStart.ok, true);
  assert.equal(milStart.state.forceCareer?.rankIndex, 0);

  // Air Support Sortie & Commando Raid locked before earning badges
  const lockedAir = performMilitaryOperation(milStart.state, 'air_support_sortie', 'clean_audit', fixedRng(0.5));
  assert.equal(lockedAir.ok, false);
  assert.ok(lockedAir.message.includes('Pilot Wings'));

  // Junior recruit blocked from Pilot Wings & Commando immediately
  assert.equal(getCourseEligibility(milStart.state, 'mil_pilot').canEnroll, false);
  assert.equal(getCourseEligibility(milStart.state, 'mil_commando').canEnroll, false);

  // Realistic Botswana salary checks (monthly * 12)
  assert.equal(MILITARY_RANKS[0].salary, 26400); // P2,200/mo
  assert.equal(MILITARY_RANKS[4].salary, 49200); // Staff Sgt P4,100/mo
  assert.equal(MILITARY_RANKS[16].salary, 264000); // Commander P22,000/mo
  assert.equal(POLICE_RANKS[0].salary, 26400); // P2,200/mo
  assert.equal(POLICE_RANKS[12].salary, 264000); // Commissioner P22,000/mo

  // First junior promotion Private -> Lance Corporal requires 15 ops in rank, 2 yrs, 78% disc
  const juniorReq = getRankPromotionRequirements('military', 1, []);
  assert.equal(juniorReq.tierLabel, 'Junior Enlisted');
  assert.equal(juniorReq.minCourses, 0);
  assert.equal(juniorReq.boardCompetitive, false);
  assert.equal(juniorReq.minOpsInRank, 15);
  assert.equal(juniorReq.minYearsInRank, 2);
  assert.equal(juniorReq.minDiscipline, 78);
  assert.equal(getRankPromotionRequirements('military', 2, []).minOpsInRank, 20);
  assert.equal(getRankPromotionRequirements('military', 3, []).minOpsInRank, 25);
  assert.equal(getRankPromotionRequirements('military', 16, []).minOpsInRank, 85);
  assert.equal(getRankPromotionRequirements('military', 16, []).baseBoardPassPct, 20);

  const missingOpsState: GameState = {
    ...milStart.state,
    job: milStart.state.job ? { ...milStart.state.job, performance: 80 } : null,
    forceCareer: {
      ...milStart.state.forceCareer!,
      yearsInRank: 2,
      discipline: 80,
      readiness: 72,
      commendations: 2,
      opsInCurrentRank: 4,
    },
  };
  assert.equal(getForcePromotionProgress(missingOpsState).canPromoteNow, false);
  assert.ok((getForcePromotionProgress(missingOpsState).blockedReason ?? '').includes('field operation'));

  const juniorReady: GameState = {
    ...missingOpsState,
    forceCareer: { ...missingOpsState.forceCareer!, opsInCurrentRank: 15 },
  };
  const juniorReview = attemptForcePromotionReview(juniorReady, fixedRng(0.5));
  assert.equal(juniorReview.promoted, true);
  assert.equal(juniorReview.state.forceCareer?.rankTitle, 'Lance Corporal');
  // Promoting resets per-rank ops counter & half-year counted cap
  assert.equal(juniorReview.state.forceCareer?.opsInCurrentRank, 0);
  assert.equal(juniorReview.state.forceCareer?.countedOpsThisHalf, 0);

  // Half-year counted ops cap (4/half) & high-stress reprimand check
  const atCapState: GameState = {
    ...juniorReview.state,
    stress: 20,
    forceCareer: {
      ...juniorReview.state.forceCareer!,
      countedOpsThisHalf: 4,
      opsInCurrentRank: 4,
      operationsDoneThisHalf: [],
    },
  };
  const cappedOp = performMilitaryOperation(atCapState, 'border_anti_poaching', 'clean_audit', fixedRng(0.5));
  assert.equal(cappedOp.ok, true);
  assert.equal(cappedOp.state.forceCareer?.opsInCurrentRank, 4); // NOT incremented past half cap
  assert.equal(cappedOp.state.forceCareer?.countedOpsThisHalf, 4);

  const highStressOpState: GameState = {
    ...juniorReview.state,
    stress: 82,
    job: juniorReview.state.job ? { ...juniorReview.state.job, performance: 85 } : null,
    forceCareer: {
      ...juniorReview.state.forceCareer!,
      discipline: 84,
      operationsDoneThisHalf: [],
    },
  };
  const stressOp = performMilitaryOperation(highStressOpState, 'base_security', 'clean_audit', fixedRng(0.5));
  assert.equal(stressOp.state.forceCareer?.reprimandCount, 1);
  assert.ok((stressOp.state.job?.performance ?? 100) < 85);

  // 2. Advance to Corporal with 3 prior ops -> Enroll in Pilot Course (multi-turn) -> Pass Selection Exam
  const cplPrep: GameState = {
    ...juniorReview.state,
    forceCareer: {
      ...juniorReview.state.forceCareer!,
      rankIndex: 2,
      rankTitle: MILITARY_RANKS[2].title,
      discipline: 82,
      readiness: 80,
      operationsCompleted: 4,
      opsInCurrentRank: 2,
    },
  };
  const afterPilot = graduateCourseViaExam(cplPrep, 'mil_pilot');
  assert.equal(hasForceBadge(afterPilot, 'pilot_wings'), true);
  assert.equal(getCoursePayBonus(afterPilot.forceCareer), 18000);
  assert.equal(afterPilot.job?.salary, MILITARY_RANKS[2].salary + 18000);
  assert.ok((afterPilot.chronicleArticles ?? []).some((a) => a.headline.includes('Pilot Wings')));

  const airOp = performMilitaryOperation(afterPilot, 'air_support_sortie', 'clean_audit', fixedRng(0.5));
  assert.equal(airOp.ok, true);
  assert.ok(airOp.state.bankBalance > afterPilot.bankBalance);

  // Annual age-up keeps flight pay bonus on job salary
  const agedMil = ageUpYear(airOp.state, fixedRng(0.95));
  assert.ok((agedMil.job?.salary ?? 0) >= MILITARY_RANKS[agedMil.forceCareer!.rankIndex].salary + 18000);

  // 3. Technical Corps badge cuts mid-rank yearsInRank requirement by 1 yr & Commando unlocks Commando Raid
  const baseMidReq = getRankPromotionRequirements('military', 9, []);
  const techMidReq = getRankPromotionRequirements('military', 9, ['technical_corps']);
  assert.equal(techMidReq.minYearsInRank, baseMidReq.minYearsInRank - 1);

  const afterTech = graduateCourseViaExam(airOp.state, 'mil_technical_corps');
  assert.equal(hasForceBadge(afterTech, 'technical_corps'), true);

  // Sergeant+ with high readiness/discipline qualifies for Commando Selection
  const sgtState: GameState = {
    ...afterTech,
    forceCareer: {
      ...afterTech.forceCareer!,
      rankIndex: 3,
      rankTitle: MILITARY_RANKS[3].title,
      discipline: 86,
      readiness: 84,
      operationsCompleted: 6,
    },
  };
  const afterCommando = graduateCourseViaExam(sgtState, 'mil_commando');
  assert.equal(hasForceBadge(afterCommando, 'commando_beret'), true);

  const raidOp = performMilitaryOperation(afterCommando, 'commando_raid', 'clean_audit', fixedRng(0.5));
  assert.equal(raidOp.ok, true);
  assert.ok(raidOp.state.forceCareer!.medals.some((m) => m.id === 'commando_cross'));

  // 4. Steep Senior Gate: Colonel (rank 12) requires PSC Star & clean scandal history
  const ltColWithoutPsc: GameState = {
    ...raidOp.state,
    influence: 55,
    job: raidOp.state.job ? { ...raidOp.state.job, performance: 94 } : null,
    forceCareer: {
      ...raidOp.state.forceCareer!,
      rankIndex: 11,
      rankTitle: MILITARY_RANKS[11].title,
      track: 'commissioned',
      yearsServed: 15,
      yearsInRank: 4,
      discipline: 94,
      readiness: 90,
      commendations: 16,
      opsInCurrentRank: 75,
    },
  };
  const blockedColProg = getForcePromotionProgress(ltColWithoutPsc);
  assert.equal(blockedColProg.canPromoteNow, false);
  assert.ok((blockedColProg.blockedReason ?? '').includes('PSC Star'));

  // Complete Staff College via exam -> earns psc_star
  const afterStaff = graduateCourseViaExam(ltColWithoutPsc, 'mil_staff_college');
  assert.equal(hasForceBadge(afterStaff, 'psc_star'), true);

  // Recent scandal blocks senior promotion even with PSC Star
  const scandalState: GameState = {
    ...afterStaff,
    forceCareer: {
      ...afterStaff.forceCareer!,
      lastScandalYear: afterStaff.year - 1,
    },
  };
  const scandalProg = getForcePromotionProgress(scandalState);
  assert.equal(scandalProg.canPromoteNow, false);
  assert.ok((scandalProg.blockedReason ?? '').includes('Recent IA/scandal'));

  // 5. Competitive Selection Board: Passed Over (1-yr cooldown) vs Selected for Top Commander
  const ltGenWeakBoard: GameState = {
    ...afterStaff,
    influence: 65,
    stats: { ...afterStaff.stats, approval: 35 },
    job: afterStaff.job ? { ...afterStaff.job, performance: 96 } : null,
    forceCareer: {
      ...afterStaff.forceCareer!,
      rankIndex: 15,
      rankTitle: MILITARY_RANKS[15].title,
      yearsServed: 22,
      yearsInRank: 5,
      discipline: 96,
      readiness: 92,
      commendations: 18,
      opsInCurrentRank: 85,
      internalAffairsInvestigations: 2,
      medals: [
        ...afterStaff.forceCareer!.medals,
        { id: 'border_shield', name: 'Border Shield', awardedYear: 2027, description: 'Border' },
        { id: 'peacekeeper_star', name: 'Peacekeeper Star', awardedYear: 2028, description: 'SADC' },
      ],
    },
  };
  const weakBoardInfo = computeForceBoardScore(ltGenWeakBoard, 16);
  assert.ok(weakBoardInfo.playerScore < 88);
  const passedOverRes = attemptForcePromotionReview(ltGenWeakBoard, fixedRng(0.95));
  assert.equal(passedOverRes.promoted, false);
  assert.equal(passedOverRes.passedOver, true);
  assert.ok(passedOverRes.message.includes('PASSED OVER'));
  assert.ok(passedOverRes.message.includes('1-year cooldown'));
  assert.equal(passedOverRes.state.forceCareer?.promotionPassedOverCount, 1);
  assert.equal(passedOverRes.state.forceCareer?.boardCooldownUntilYear, ltGenWeakBoard.year + 1);
  assert.equal(getForcePromotionProgress(passedOverRes.state).canPromoteNow, false);

  // Strong board with favorable roll passes & promotes to Defence Force Commander
  const ltGenStrongBoard: GameState = {
    ...ltGenWeakBoard,
    influence: 88,
    stats: { ...ltGenWeakBoard.stats, approval: 90 },
    forceCareer: {
      ...ltGenWeakBoard.forceCareer!,
      discipline: 99,
      readiness: 98,
      yearsInRank: 6,
      internalAffairsInvestigations: 0,
      commendations: 20,
      opsInCurrentRank: 90,
      boardCooldownUntilYear: null,
    },
  };
  const selectedRes = attemptForcePromotionReview(ltGenStrongBoard, fixedRng(0.05));
  assert.equal(selectedRes.promoted, true);
  assert.equal(selectedRes.passedOver, false);
  assert.equal(selectedRes.state.forceCareer?.rankTitle, 'Defence Force Commander');

  // 6. Badge-aware NPC Attraction & WhatsApp Greeting Bonus
  const testNpc = (selectedRes.state.people ?? selectedRes.state.citizens)![0];
  const noBadgeState: GameState = { ...selectedRes.state, forceCareer: null };
  const attrNoBadge = evaluateSocialAttraction(noBadgeState, testNpc);
  const attrWithBadges = evaluateSocialAttraction(selectedRes.state, testNpc);
  assert.ok(attrWithBadges.chancePct >= attrNoBadge.chancePct);
  const prestigeSummary = getBadgePrestigeSummary(selectedRes.state);
  assert.ok(prestigeSummary.prestigeBonus >= 10);
  assert.ok(Boolean(prestigeSummary.reactionLine));

  // 7. Police Specialist Courses (CID, SSG, Traffic, Cyber, Command College) & ACP+ gating
  const polStart = enlistInForce(
    {
      ...base,
      degree: 'law',
      bankBalance: 250000,
      stats: { ...base.stats, smarts: 82 },
      influence: 60,
    },
    'police'
  );
  assert.equal(polStart.state.forceCareer?.rankIndex, 5); // Inspector

  const polPrepped: GameState = {
    ...polStart.state,
    forceCareer: {
      ...polStart.state.forceCareer!,
      validArrests: 4,
      commendations: 6,
      discipline: 86,
      readiness: 82,
      arrestsInCurrentRank: 4,
    },
  };
  let polCur = graduateCourseViaExam(polPrepped, 'pol_cid');
  polCur = graduateCourseViaExam(polCur, 'pol_ssg');
  polCur = graduateCourseViaExam(polCur, 'pol_traffic');
  polCur = graduateCourseViaExam(polCur, 'pol_cyber_forensics');
  assert.equal(hasForceBadge(polCur, 'detective_shield'), true);
  assert.equal(hasForceBadge(polCur, 'tactical_unit'), true);
  assert.equal(hasForceBadge(polCur, 'traffic_wings'), true);
  assert.equal(hasForceBadge(polCur, 'cyber_pin'), true);

  // WhatsApp badge reaction for mid-rank decorated officer
  const savedPol = savePhoneContact(polCur, testNpc.id);
  const waPol = sendWhatsAppMessage(savedPol.state, testNpc.id, 'greeting', undefined, fixedRng(0.1));
  assert.equal(waPol.ok, true);
  const polReply = waPol.state.whatsappThreads?.[testNpc.id]?.messages?.slice(-1)[0]?.text ?? '';
  assert.ok(polReply.includes('CID') || polReply.includes('Detective Shield') || polReply.includes('SSG') || polReply.includes('Cybercrime') || polReply.includes('Patrol'));

  // Senior Police ACP (rank 10) blocked without Command Ribbon, unlocked after Command College
  const snrSuptNoCmd: GameState = {
    ...polCur,
    job: polCur.job ? { ...polCur.job, performance: 94 } : null,
    forceCareer: {
      ...polCur.forceCareer!,
      rankIndex: 9,
      rankTitle: POLICE_RANKS[9].title,
      yearsServed: 14,
      yearsInRank: 4,
      discipline: 94,
      readiness: 88,
      commendations: 14,
      arrestsInCurrentRank: 72,
      medals: [
        { id: 'police_commendation', name: 'Police Commendation', awardedYear: 2027, description: 'Arrests' },
      ],
    },
  };
  const acpBlocked = getForcePromotionProgress(snrSuptNoCmd);
  assert.equal(acpBlocked.canPromoteNow, false);
  assert.ok((acpBlocked.blockedReason ?? '').includes('Command Ribbon'));

  const afterCmdCollege = graduateCourseViaExam(snrSuptNoCmd, 'pol_command_college');
  assert.equal(hasForceBadge(afterCmdCollege, 'command_ribbon'), true);
  const acpReady = getForcePromotionProgress(afterCmdCollege);
  assert.equal(acpReady.canPromoteNow, true);
});

test('68b. Academy Selection Exam washout forfeits tuition, enforces cooldown, gives stern non-repeating instructor bubbles & unpaid judgment freezes promotions', () => {
  const base = createInitialGameState({
    playerName: 'Kabo Phiri',
    countryId: 'kalahari',
    partyId: 'BDP',
  });
  const milStart = enlistInForce(
    { ...base, bankBalance: 120000, actionPoints: 5, stats: { ...base.stats, smarts: 78 } },
    'military'
  ).state;

  const readyForPara: GameState = {
    ...milStart,
    forceCareer: {
      ...milStart.forceCareer!,
      rankIndex: 1,
      rankTitle: MILITARY_RANKS[1].title,
      discipline: 78,
      readiness: 76,
      operationsCompleted: 3,
      opsInCurrentRank: 2,
      yearsInRank: 2,
      commendations: 2,
    },
  };

  // Unpaid court judgment freezes promotion
  const withJudgment: GameState = {
    ...readyForPara,
    loans: [
      {
        id: 'loan_judg_1',
        type: 'personal',
        label: 'Defaulted Loan',
        principal: 10000,
        interestRate: 0.12,
        balance: 10000,
        annualInterestAdded: 0,
        totalInterestAccrued: 0,
        lastPaymentYear: null,
        originYear: readyForPara.year - 2,
        yearsMissedPayment: 2,
        courtOrderActive: true,
        delinquencyStage: 'dormant_judgment',
      },
    ],
  };
  const frozenProg = getForcePromotionProgress(withJudgment);
  assert.equal(frozenProg.canPromoteNow, false);
  assert.ok((frozenProg.blockedReason ?? '').toLowerCase().includes('court judgment'));

  // Enroll via completeForceSpecialistCourse wrapper -> must NOT auto-graduate
  const startPara = completeForceSpecialistCourse(readyForPara, 'mil_paratrooper');
  assert.equal(startPara.ok, true);
  assert.equal(startPara.passed, false);
  assert.equal(hasForceBadge(startPara.state, 'jump_wings'), false);
  assert.equal(startPara.state.forceCareer?.activeCourseTraining?.halvesRemaining, 2);

  // Advance 2 half-years -> triggers academy_exam modal
  let cur = advanceForceCourseTrainingHalfYear(startPara.state, fixedRng(0.4)).state;
  assert.equal(cur.activeModal.type, 'none');
  cur = advanceForceCourseTrainingHalfYear(cur, fixedRng(0.4)).state;
  assert.equal(cur.activeModal.type, 'academy_exam');

  // Deliberately pick WRONG answers -> Washout, NO badge, tuition forfeited, 1-yr cooldown, stern bubble
  if (cur.activeModal.type === 'academy_exam') {
    const totalQ = cur.activeModal.exam.questions.length;
    for (let i = 0; i < totalQ; i++) {
      const m = cur.activeModal;
      if (m.type !== 'academy_exam') break;
      const q = m.exam.questions[m.exam.currentIndex];
      const wrong = q.choices.find((c) => !c.correct)!;
      cur = answerAcademyExamQuestion(cur, wrong.id, fixedRng(0.1)).state;
    }
  }
  assert.equal(cur.activeModal.type, 'academy_exam');
  if (cur.activeModal.type === 'academy_exam') {
    assert.equal(cur.activeModal.exam.completed, true);
    assert.equal(cur.activeModal.exam.passed, false);
    assert.ok(Boolean(cur.activeModal.exam.washoutLine));
  }
  assert.equal(hasForceBadge(cur, 'jump_wings'), false);
  assert.equal(cur.forceCareer?.courseCooldowns?.mil_paratrooper, cur.year + 1);
  assert.equal(getCourseEligibility(cur, 'mil_paratrooper').canEnroll, false);
  assert.ok((cur.spokenDialogueHistory?.academy_washout_military?.length ?? 0) >= 1);
});

test('69. Unconditional Ruling Party VP rule, named VP resolution, National Milestones celebration & parental legacy inheritance', () => {
  const start = createInitialGameState({
    playerName: 'Kagiso Motsumi',
    countryId: 'kalahari',
    route: 'ruling',
    partyId: 'BDP',
    rng: fixedRng(0.25),
  });

  // 1. Ruling Party VP (even with office=0, no MP seat) unconditionally becomes Vice President
  const rulingVp = syncPoliticalRolesAndTitles({
    ...start,
    office: 0,
    highestOffice: 0,
    isPartyLeader: false,
    playerPartyRole: 'vice_president',
  });
  assert.equal(rulingVp.office, 5);
  assert.equal(rulingVp.isVicePresident, true);
  assert.equal(resolvePlayerOfficeTitle(rulingVp), 'Vice President');
  assert.equal(getPlayerRankDialogueTier(rulingVp), 'minister_president');
  assert.equal(getParliamentLeadershipInfo(rulingVp).vicePresidentName, rulingVp.playerName);
  assert.equal(getParliamentLeadershipInfo(rulingVp).hasNamedVicePresident, true);

  // 2. Placeholder VP slot never leaks "Sitting Vice President"
  const vacantVpState: GameState = {
    ...start,
    office: 6,
    isPartyLeader: true,
    playerPartyRole: 'leader',
    partyStructures: {
      ...start.partyStructures,
      BDP: (start.partyStructures.BDP ?? []).map((s) =>
        s.role === 'vice_president'
          ? { ...s, isPlayer: false, npcId: null, holderName: 'Sitting Vice President' }
          : s
      ),
    },
  };
  const vacantInfo = getParliamentLeadershipInfo(vacantVpState);
  assert.equal(vacantInfo.hasNamedVicePresident, false);
  assert.equal(vacantInfo.vicePresidentName, null);

  // Appointing a BDP member fills VP slot; cross-party member is rejected
  const crossPartyNpc = vacantVpState.personnel.find(
    (p) => p.alive && !p.retired && p.partyId !== 'BDP'
  );
  if (crossPartyNpc) {
    const rejected = appointNpcToPartyRole(vacantVpState, 'vice_president', crossPartyNpc.id);
    assert.equal(getParliamentLeadershipInfo(rejected).hasNamedVicePresident, false);
  }
  const samePartyNpc = vacantVpState.personnel.find(
    (p) => p.alive && !p.retired && p.partyId === 'BDP'
  )!;
  const appointed = appointNpcToPartyRole(vacantVpState, 'vice_president', samePartyNpc.id);
  assert.equal(getParliamentLeadershipInfo(appointed).vicePresidentName, samePartyNpc.name);

  // 3. Clearing national debt unlocks Debt-Free Nation milestone, rewards, viral Facebook thread, Chronicle & modal
  const indebtedPres: GameState = {
    ...appointed,
    activeModal: { type: 'none' },
    stateMetrics: {
      ...appointed.stateMetrics,
      nationalDebt: 100,
      treasury: 500,
    },
    milestoneState: {
      everInNationalDebt: true,
      initialDebtSeen: 1000,
      cleanExecutiveYears: 0,
      hadMajorScandalThisTerm: false,
      lastScandalYearSeen: null,
      consecutiveExecutiveTerms: 0,
      infraProjectsCompleted: 0,
      pendingCelebrationIds: [],
    },
  };
  const beforeAppr = indebtedPres.stats.approval;
  const beforeFol = indebtedPres.following;
  const debtFree = payOffNationalDebt(indebtedPres, 100);
  assert.equal(debtFree.stateMetrics.nationalDebt, 0);
  assert.ok((debtFree.nationalMilestones ?? []).some((m) => m.id === 'debt_free_nation'));
  assert.equal(debtFree.activeModal.type, 'national_milestone');
  assert.ok(debtFree.stats.approval > beforeAppr);
  assert.ok(debtFree.following > beforeFol);
  assert.ok((debtFree.facebookPosts ?? []).some((p) => p.id.startsWith('fb_ms_')));
  assert.ok((debtFree.chronicleArticles ?? []).some((a) => a.headline.includes('Debt-Free Nation')));

  // 4. Heir succession preserves unlocked milestones as parental legacy while wiping current list
  const withChild: GameState = {
    ...debtFree,
    children: [
      {
        id: 'child_1',
        name: 'Tshepo Motsumi',
        age: 22,
        gender: 'Son',
        smarts: 70,
        isHeir: true,
      },
    ],
  };
  const heirState = continueAsHeir(withChild, fixedRng(0.4));
  assert.equal((heirState.nationalMilestones ?? []).length, 0);
  assert.ok(
    (heirState.parentalLegacyMilestones ?? []).some(
      (m) => m.id === 'debt_free_nation' && m.isParentalLegacy === true
    )
  );
});

test('honorable retirement retains courtesy rank (NO (Retd)), strips on court martial/dismissal, respects NPC reactions, and clears for heir', () => {
  const base = createInitialGameState({
    playerName: 'Kagiso Tau',
    countryId: 'kalahari',
    homeVillageId: 's_maun',
    partyId: 'BDP',
    rng: fixedRng(0.35),
  });
  const gradBase: GameState = {
    ...base,
    actionPoints: 5,
    degree: 'law',
    earnedQualifications: [
      { id: 'deg_law', title: 'LLB Law', level: 'degree', fieldId: 'law', fieldLabel: 'Law', completedYear: 2024 },
    ],
  };

  // 1. Honorable retirement from Military Lt. General stores exact metadata and formats with NO (Retd)
  const milStart = enlistInForce(gradBase, 'military').state;
  const ltGenState: GameState = {
    ...milStart,
    forceCareer: milStart.forceCareer
      ? {
          ...milStart.forceCareer,
          rankIndex: 15,
          rankTitle: 'Lieutenant General',
          yearsServed: 22,
          medals: [{ id: 'peacekeeper_star', name: 'Peacekeeper Star', awardedYear: 2040, description: 'Exemplary command' }],
          earnedBadges: ['pilot_wings'],
        }
      : null,
  };
  const retiredMil = retireForceWithHonour(ltGenState);
  assert.equal(retiredMil.ok, true);
  assert.equal(retiredMil.state.retiredRankTitle, 'Lieutenant General');
  assert.equal(retiredMil.state.retiredRankAbbrev, 'Lt. Gen.');
  assert.equal(retiredMil.state.retiredService, 'military');
  assert.equal(retiredMil.state.retirementStatus, 'honorable');
  assert.equal(hasHonorableRetiredRank(retiredMil.state), true);

  // Civilian, MP/Minister/VP, and President formatting — zero (Retd) suffix anywhere
  const civName = formatPlayerDisplayName({ ...retiredMil.state, office: 0, isVicePresident: false });
  assert.equal(civName, 'Lt. Gen. Kagiso Tau');
  assert.equal(civName.includes('Retd'), false);
  assert.equal(formatPlayerDisplayName({ ...retiredMil.state, office: 3 }), 'Hon. Lt. Gen. Kagiso Tau');
  assert.equal(formatPlayerDisplayName({ ...retiredMil.state, office: 4 }), 'Hon. Lt. Gen. Kagiso Tau');
  assert.equal(formatPlayerDisplayName({ ...retiredMil.state, office: 5, isVicePresident: true }), 'Hon. Lt. Gen. Kagiso Tau');
  assert.equal(formatPlayerDisplayName({ ...retiredMil.state, office: 6 }), 'Pres. Lt. Gen. Kagiso Tau');

  // Chronicle headline & medals/wings persist after leaving uniform
  assert.ok((retiredMil.state.chronicleArticles ?? [])[0]?.headline.includes('Lt. Gen. Kagiso Tau'));
  assert.equal((retiredMil.state.chronicleArticles ?? [])[0]?.headline.includes('Retd'), false);
  assert.equal(retiredMil.state.forceCareer?.medals.length, 1);
  assert.deepEqual(retiredMil.state.forceCareer?.earnedBadges, ['pilot_wings']);

  // 2. Rank abbreviations for Police Commissioner & Military Colonel / Major / Brigadier
  assert.equal(getForceRankAbbrev('military', 'Colonel'), 'Col.');
  assert.equal(getForceRankAbbrev('military', 'Major'), 'Maj.');
  assert.equal(getForceRankAbbrev('military', 'Brigadier'), 'Brig.');
  assert.equal(getForceRankAbbrev('military', 'Captain'), 'Capt.');
  assert.equal(getForceRankAbbrev('police', 'Inspector'), 'Insp.');
  assert.equal(getForceRankAbbrev('police', 'Police Commissioner'), 'Comm.');

  // 3. Clean resignFromJob from uniform retains courtesy rank; tainted exit strips it
  const colState: GameState = {
    ...milStart,
    forceCareer: milStart.forceCareer
      ? { ...milStart.forceCareer, rankIndex: 12, rankTitle: 'Colonel' }
      : null,
  };
  const resignedClean = resignFromJob(colState, true);
  assert.equal(resignedClean.retiredRankTitle, 'Colonel');
  assert.equal(resignedClean.retiredRankAbbrev, 'Col.');
  assert.equal(resignedClean.retirementStatus, 'honorable');
  assert.equal(formatPlayerDisplayName({ ...resignedClean, office: 0 }), 'Col. Kagiso Tau');
  assert.equal(formatPlayerDisplayName({ ...resignedClean, office: 3 }), 'Hon. Col. Kagiso Tau');

  const resignedCriminal = resignFromJob(
    { ...colState, criminalRecord: ['Fraud'] },
    true
  );
  assert.equal(resignedCriminal.retiredRankTitle, null);
  assert.equal(resignedCriminal.retiredRankAbbrev, null);
  assert.equal(resignedCriminal.retirementStatus, 'dishonorable');
  assert.equal(formatPlayerDisplayName(resignedCriminal), 'Kagiso Tau');

  // 4. Court martial strips courtesy rank completely
  const brigState: GameState = {
    ...milStart,
    bankBalance: 500000,
    forceCareer: milStart.forceCareer
      ? { ...milStart.forceCareer, rankIndex: 13, rankTitle: 'Brigadier' }
      : null,
  };
  const courtMartialed = performMilitaryOperation(
    brigState,
    'defence_budget',
    'skim_funds',
    fixedRng(0.01)
  );
  assert.equal(courtMartialed.courtMartialed, true);
  assert.equal(courtMartialed.state.retiredRankTitle, null);
  assert.equal(courtMartialed.state.retiredRankAbbrev, null);
  assert.equal(courtMartialed.state.retiredService, null);
  assert.equal(courtMartialed.state.retirementStatus, 'dishonorable');
  assert.equal(getActiveRetiredRank(courtMartialed.state), null);
  assert.equal(formatPlayerDisplayName(courtMartialed.state), 'Kagiso Tau');
  assert.equal(getRetiredOfficerReactionLine(courtMartialed.state), null);

  // 5. Respectful NPC reactions recognize honorably retired senior officers (Police Commissioner & Lt. Gen.)
  const contact = retiredMil.state.citizens?.[0];
  assert.ok(contact);
  const withContact: GameState = {
    ...retiredMil.state,
    office: 0,
    phoneContacts: [
      {
        id: contact.id,
        name: contact.name,
        phoneNumber: '+267 71 234 567',
        gender: contact.gender ?? 'male',
        relationshipStatus: 'single',
        roleType: 'citizen',
        roleTitle: 'Citizen',
        relationshipType: 'friend',
        town: 'Gaborone',
        trust: 50,
        affection: 50,
        wealthTier: 'Comfortable',
        savedYear: 2025,
        sourceTag: 'People Directory',
      },
    ],
  };
  const milTrashTalk = performPhoneCall(withContact, contact.id, 'talk_rubbish', undefined, fixedRng(0.9));
  assert.ok(
    /force|uniform|General|Major|Commander|Colonel|service/i.test(milTrashTalk.quote ?? ''),
    `Expected respectful retired-military comeback, got: ${milTrashTalk.quote}`
  );
  const milChat = performPhoneCall(withContact, contact.id, 'chat', undefined, fixedRng(0.1));
  assert.ok(milChat.ok);
  assert.ok(
    /uniform|force|Commander|General|veteran|BDF|Defence Force|medals/i.test(milChat.message),
    `Expected respectful retired-military greeting, got: ${milChat.message}`
  );

  // 6. Dishonorably discharged player gets NO courtesy reaction
  const polStart = enlistInForce(gradBase, 'police').state;
  const polCommRetired = retireForceWithHonour({
    ...polStart,
    forceCareer: polStart.forceCareer
      ? { ...polStart.forceCareer, rankIndex: 12, rankTitle: 'Police Commissioner' }
      : null,
  });
  assert.equal(polCommRetired.state.retiredRankAbbrev, 'Comm.');
  assert.ok(getRetiredOfficerReactionLine(polCommRetired.state)?.includes('Commissioner'));

  // 7. Heir succession clears forceCareer AND all retired courtesy rank fields
  const withHeir: GameState = {
    ...retiredMil.state,
    children: [
      { id: 'c_heir', name: 'Neo Tau', age: 21, gender: 'Daughter', smarts: 75, isHeir: true },
    ],
  };
  const heir = continueAsHeir(withHeir, fixedRng(0.4));
  assert.equal(heir.forceCareer, null);
  assert.equal(heir.retiredRankTitle, null);
  assert.equal(heir.retiredRankAbbrev, null);
  assert.equal(heir.retiredService, null);
  assert.equal(heir.retirementStatus, null);
  assert.equal(formatPlayerDisplayName(heir), 'Neo Tau');
});

test('72. Showroom & Real Estate: 5 Pula Motors vehicles, 4 Estates, Presidential Cruiser lock, primary/rental ledger, Sheriff seizure, and heir inheritance', () => {
  assert.equal(SHOWROOM_VEHICLES.length, 5);
  assert.equal(SHOWROOM_ESTATES.length, 4);

  const base = createInitialGameState({
    playerName: 'Boitumelo Seretse',
    countryId: 'kalahari',
    partyId: 'BDP',
    route: 'ruling',
    rng: fixedRng(0.4),
  });

  // 1. Presidential State Cruiser locked for ordinary citizen, unlocked for MP+ (office >= 3) or honorable retired officer
  assert.equal(isSeniorOfficialUnlockedForPresidentialCruiser(base), false);
  const blockedCruiser = buyShowroomVehicle({ ...base, bankBalance: 2_500_000 }, 'veh_presidential_cruiser');
  assert.equal(blockedCruiser.ok, false);

  assert.equal(isSeniorOfficialUnlockedForPresidentialCruiser({ ...base, office: 3 }), true);
  assert.equal(
    isSeniorOfficialUnlockedForPresidentialCruiser({
      ...base,
      office: 0,
      retirementStatus: 'honorable',
      retiredRankTitle: 'Lieutenant General',
      retiredRankAbbrev: 'Lt. Gen.',
    }),
    true
  );

  // 2. Buy Tshwaragano Compact & Gaborone Executive Sedan, drive active vehicle, check stats & bank ledger
  let s = { ...base, bankBalance: 10_000_000 };
  const buyCompact = buyShowroomVehicle(s, 'veh_tshwaragano_compact');
  assert.equal(buyCompact.ok, true);
  s = buyCompact.state;
  assert.equal(s.activeVehicleId, 'veh_tshwaragano_compact');
  assert.equal(s.bankBalance, 10_000_000 - 45000);

  const buySedan = buyShowroomVehicle(s, 'veh_gaborone_sedan');
  assert.equal(buySedan.ok, true);
  s = buySedan.state;
  assert.equal(s.ownedVehicles?.length, 2);
  assert.equal(s.activeVehicleId, 'veh_gaborone_sedan');
  assert.equal(getActiveShowroomVehicleSpec(s)?.id, 'veh_gaborone_sedan');

  const switchCar = setActiveShowroomVehicle(s, 'veh_tshwaragano_compact');
  assert.equal(switchCar.ok, true);
  assert.equal(switchCar.state.activeVehicleId, 'veh_tshwaragano_compact');
  s = setActiveShowroomVehicle(switchCar.state, 'veh_gaborone_sedan').state;

  // Sell Compact car at 70% resale
  const sellCompact = sellShowroomVehicle(s, 'veh_tshwaragano_compact');
  assert.equal(sellCompact.ok, true);
  s = sellCompact.state;
  assert.deepEqual(s.ownedVehicles, ['veh_gaborone_sedan']);

  // 3. Buy 2 Real Estate properties, set Primary Residence, rent out non-primary secondary estate
  const buyModest = buyShowroomEstate(s, 'estate_self_built');
  assert.equal(buyModest.ok, true);
  s = buyModest.state;
  assert.equal(s.primaryShowroomEstateId, 'estate_self_built');

  const buyVilla = buyShowroomEstate(s, 'estate_phakalane_villa');
  assert.equal(buyVilla.ok, true);
  s = buyVilla.state;

  // Set Phakalane Villa as Primary Residence
  const setPrim = setPrimaryShowroomEstate(s, 'estate_phakalane_villa');
  assert.equal(setPrim.ok, true);
  s = setPrim.state;
  assert.equal(getPrimaryShowroomEstateSpec(s)?.id, 'estate_phakalane_villa');

  // Cannot rent out active primary residence
  const rentPrimBlocked = toggleRentOutShowroomEstate(s, 'estate_phakalane_villa');
  assert.equal(rentPrimBlocked.ok, false);

  // Can rent out secondary Self-Built Plot (P1,500/mo = P18,000/yr)
  const rentModest = toggleRentOutShowroomEstate(s, 'estate_self_built');
  assert.equal(rentModest.ok, true);
  s = rentModest.state;
  assert.ok(s.rentedOutShowroomEstates?.includes('estate_self_built'));

  // 4. Billing summary & Wealth/Status attraction recognition
  const billing = getShowroomBillingSummary(s);
  // Sedan (P54,000/yr) + Self-Built (P9,600/yr) + Phakalane Villa (P66,000/yr) = P129,600/yr upkeep
  assert.equal(billing.vehicleUpkeepAnnual, 54000);
  assert.equal(billing.estateUpkeepAnnual, 9600 + 66000);
  assert.equal(billing.estateRentalIncomeAnnual, 18000);
  const wealth = getDisplayedWealthAndStatus(s);
  assert.equal(wealth.hasLuxuryCar, true);
  assert.equal(wealth.hasExecutiveHome, true);
  assert.ok(wealth.score >= 45);

  // 5. Annual Bank Statement upkeep + rental income processing on ageUpYear
  const aged = ageUpYear(s, fixedRng(0.5));
  assert.ok(
    (aged.bankStatement ?? []).some(
      (t) =>
        t.note.includes('Rental Property Yield') &&
        t.note.includes('Self-Built Plot')
    )
  );
  assert.ok(
    (aged.bankStatement ?? []).some((t) =>
      t.note.includes('Housing Rent, Upkeep & Security')
    )
  );

  // 6. Collateral valuation & Deputy Sheriff asset seizure
  const srCollateral = getShowroomCollateralValue(s);
  assert.ok(srCollateral > 1_000_000);
  assert.ok(getCollateralValue(s) >= srCollateral);

  const overdueLoanState: GameState = {
    ...s,
    bankBalance: 0,
    bankDebt: 400000,
    loans: [
      {
        id: 'loan_sheriff_sr',
        type: 'personal',
        label: 'Personal Bank Loan',
        creditorType: 'bank',
        principal: 400000,
        balance: 400000,
        interestRate: 0.14,
        annualInterestAdded: 0,
        totalInterestAccrued: 0,
        lastPaymentYear: null,
        originYear: s.year - 5,
        yearsMissedPayment: 3,
        dueYear: s.year - 2,
      },
    ],
  };
  const seized = executeDeputySheriffSeizure(overdueLoanState, 'loan_sheriff_sr');
  assert.ok(
    (seized.ownedShowroomEstates?.length ?? 0) < (s.ownedShowroomEstates?.length ?? 0) ||
      (seized.ownedVehicles?.length ?? 0) < (s.ownedVehicles?.length ?? 0)
  );

  // 7. Heir inheritance transfers Showroom vehicles & properties cleanly
  const soldVilla = sellShowroomEstate(s, 'estate_self_built');
  assert.equal(soldVilla.ok, true);
  const withChild: GameState = {
    ...soldVilla.state,
    children: [{ id: 'heir_1', name: 'Thabo Seretse', age: 23, gender: 'Son', smarts: 80, isHeir: true }],
  };
  const heir = continueAsHeir(withChild, fixedRng(0.4));
  assert.deepEqual(heir.inheritedVehicleIds, ['veh_gaborone_sedan']);
  assert.deepEqual(heir.inheritedShowroomEstateIds, ['estate_phakalane_villa']);
  assert.ok(heir.ownedVehicles?.includes('veh_gaborone_sedan'));
  assert.ok(heir.ownedShowroomEstates?.includes('estate_phakalane_villa'));
});

test('73. Open-Ended Topic-Driven Dialogue Engine: 8-level Mood, Patience, 12+ Categories, Zero Repeats, Post-Goal Keep Chatting & Cyber Harassment', () => {
  assert.equal(scoreToDialogueMood(10), 'Furious');
  assert.equal(scoreToDialogueMood(22), 'Angry');
  assert.equal(scoreToDialogueMood(35), 'Annoyed');
  assert.equal(scoreToDialogueMood(44), 'Guarded');
  assert.equal(scoreToDialogueMood(54), 'Neutral');
  assert.equal(scoreToDialogueMood(65), 'Warm');
  assert.equal(scoreToDialogueMood(80), 'Happy');
  assert.equal(scoreToDialogueMood(94), 'Convinced');
  assert.ok(DIALOGUE_GOAL_LABELS.political_support.length > 0);
  assert.ok(Object.keys(DIALOGUE_CATEGORY_LABELS).length >= 12);
  assert.ok(DIALOGUE_TOPIC_LABELS.casual.length > 0);

  const base = createInitialGameState({
    playerName: 'Lesego Modise',
    countryId: 'kalahari',
    partyId: 'BDP',
    route: 'ruling',
    rng: fixedRng(0.4),
  });

  const citizen = (base.citizens ?? [])[0];
  const politician = (base.politicians ?? [])[0];
  assert.ok(citizen && politician);

  // 1. Politician romance strictly blocked & romance topic excluded
  const polFlirt = startDialogueSession(base, {
    channel: 'in_person',
    goal: 'romance_flirt',
    targetId: politician.id,
    targetKind: 'politician',
  });
  assert.equal(polFlirt.ok, false);
  const polChat = startDialogueSession(base, {
    channel: 'in_person',
    goal: 'political_support',
    targetId: politician.id,
    targetKind: 'politician',
  });
  assert.equal(polChat.ok, true);
  if (polChat.state.activeModal.type === 'dialogue') {
    assert.equal(polChat.state.activeModal.session.availableTopics.includes('romance'), false);
  }

  // 2. Spouse loan strictly blocked
  const withSpouse: GameState = {
    ...base,
    citizens: (base.citizens ?? []).map((c, idx) =>
      idx === 0 ? { ...c, trust: 75, affection: 80 } : c
    ),
    spouse: {
      name: citizen.name,
      spouseNpcId: citizen.id,
      occupation: 'Teacher',
      happiness: 80,
      loyalty: 80,
      marriedYear: base.year - 1,
    },
  };
  const spouseLoanBlocked = startDialogueSession(withSpouse, {
    channel: 'in_person',
    goal: 'ask_loan',
    targetId: citizen.id,
    targetKind: 'spouse',
  });
  assert.equal(spouseLoanBlocked.ok, false);

  // 3. Past Default history starts angry & refuses new loans
  const defaultedState: GameState = {
    ...base,
    ...recordLenderDefault(base, politician.id, politician.name),
  };
  const defaultLoanTalk = startDialogueSession(defaultedState, {
    channel: 'phone',
    goal: 'ask_loan',
    targetId: politician.id,
    targetKind: 'politician',
  });
  assert.equal(defaultLoanTalk.ok, true);
  if (defaultLoanTalk.state.activeModal.type === 'dialogue') {
    assert.ok(defaultLoanTalk.state.activeModal.session.moodScore <= 25);
    assert.ok(defaultLoanTalk.state.activeModal.session.npcLine.toLowerCase().includes('default'));
  }

  // 4. Honorably retired courtesy rank (Lt. Gen., NO Retd), open-ended > 5 turns without forced cutoff, zero repeats, and Keep Chatting after goal!
  const retiredOfficer: GameState = {
    ...base,
    bankBalance: 100000,
    retiredRankTitle: 'Lieutenant General',
    retiredRankAbbrev: 'Lt. Gen.',
    retiredService: 'military',
    retirementStatus: 'honorable',
    citizens: (base.citizens ?? []).map((c, idx) =>
      idx === 1 ? { ...c, trust: 65, isAlly: true } : c
    ),
  };
  const friend = retiredOfficer.citizens![1];
  const loanChat = startDialogueSession(
    retiredOfficer,
    {
      channel: 'in_person',
      goal: 'ask_loan',
      targetId: friend.id,
      targetKind: 'citizen',
      requestedAmount: 5000,
    },
    fixedRng(0.25)
  );
  assert.equal(loanChat.ok, true);
  let s = loanChat.state;
  s = switchDialogueTopic(s, 'casual');
  // Chat 5 casual turns first — NEVER forcibly cuts off at turn 4, NEVER repeats player choices or (Retd)
  for (let i = 0; i < 5; i++) {
    assert.equal(s.activeModal.type, 'dialogue');
    if (s.activeModal.type === 'dialogue') {
      assert.equal(s.activeModal.session.outcome, 'ongoing');
      const ch = s.activeModal.session.choices.find((c) => !c.disabled && c.category !== 'trash_talk')!;
      assert.ok(ch);
      assert.equal(ch.label.includes('(Retd)'), false);
      s = advanceDialogueTurn(s, ch.id, fixedRng((i + 1) * 0.15));
    }
  }
  assert.equal(s.activeModal.type, 'dialogue');
  if (s.activeModal.type === 'dialogue') {
    assert.ok(s.activeModal.session.turn >= 6, 'Must support > 5 open-ended turns without cutoff');
    const playerMsgs = s.activeModal.session.history.filter((m) => m.speaker === 'player').map((m) => m.text);
    assert.equal(new Set(playerMsgs).size, playerMsgs.length, 'Player choices must never repeat within session');
  }

  // Switch to Negotiate & win the loan, then Keep Chatting!
  s = switchDialogueTopic(s, 'negotiate');
  if (s.activeModal.type === 'dialogue') {
    const negChoice = s.activeModal.session.choices.find((c) => c.category === 'negotiate' && !c.disabled)!;
    assert.ok(negChoice);
    s = advanceDialogueTurn(s, negChoice.id, fixedRng(0.1));
  }
  assert.equal(s.activeModal.type, 'dialogue');
  if (s.activeModal.type === 'dialogue') {
    assert.equal(s.activeModal.session.outcome, 'agreed');
    assert.equal(s.activeModal.session.goalCompleted, true);
  }
  assert.ok(s.bankBalance > retiredOfficer.bankBalance);

  // Player clicks Keep Chatting after goal succeeds
  s = continueDialogueAfterGoal(s);
  assert.equal(s.activeModal.type, 'dialogue');
  if (s.activeModal.type === 'dialogue') {
    assert.equal(s.activeModal.session.outcome, 'ongoing');
    assert.ok(s.activeModal.session.choices.length >= 4);
  }
  s = closeDialogueSession(s);
  assert.equal(s.activeModal.type, 'none');

  // 5. Patience drops & NPC calls out repeating the exact same category
  let spamState = startDialogueSession(retiredOfficer, {
    channel: 'in_person',
    goal: 'chat',
    targetId: friend.id,
    targetKind: 'citizen',
  }).state;
  if (spamState.activeModal.type === 'dialogue') {
    const firstSmallTalk = spamState.activeModal.session.choices.find((c) => c.category === 'small_talk')!;
    spamState = advanceDialogueTurn(spamState, firstSmallTalk.id, fixedRng(0.2));
  }
  if (spamState.activeModal.type === 'dialogue') {
    const secondSmallTalk = spamState.activeModal.session.choices.find((c) => c.category === 'small_talk')!;
    const patBefore = spamState.activeModal.session.patience;
    spamState = advanceDialogueTurn(spamState, secondSmallTalk.id, fixedRng(0.2));
    if (spamState.activeModal.type === 'dialogue') {
      assert.ok(spamState.activeModal.session.patience < patBefore, 'Repeating same category reduces patience');
      assert.ok(
        spamState.activeModal.session.npcLine.toLowerCase().includes('already') ||
          spamState.activeModal.session.npcLine.toLowerCase().includes('point') ||
          spamState.activeModal.session.npcLine.toLowerCase().includes('repeat')
      );
    }
  }

  // 6. Settle Dispute clears existing NPC grudge
  const grudgedState: GameState = {
    ...base,
    betrayedSpouseGrudges: {
      [friend.name.trim().toLowerCase()]: {
        betrayedByPlayer: true,
        incidentType: 'flirted',
        year: base.year - 1,
      },
    },
  };
  let disputeState = startDialogueSession(
    grudgedState,
    {
      channel: 'in_person',
      goal: 'settle_dispute',
      targetId: friend.id,
      targetKind: 'citizen',
    },
    fixedRng(0.2)
  ).state;
  disputeState = switchDialogueTopic(disputeState, 'casual');
  for (let i = 0; i < 3; i++) {
    if (disputeState.activeModal.type === 'dialogue' && disputeState.activeModal.session.outcome === 'ongoing') {
      const ch = disputeState.activeModal.session.choices.find((c) => c.category === 'apologize' || c.tone === 'friendly')!;
      disputeState = advanceDialogueTurn(disputeState, ch.id, fixedRng(0.1));
    }
  }
  disputeState = switchDialogueTopic(disputeState, 'negotiate');
  if (disputeState.activeModal.type === 'dialogue' && disputeState.activeModal.session.outcome === 'ongoing') {
    const ch = disputeState.activeModal.session.choices.find((c) => c.category === 'negotiate')!;
    disputeState = advanceDialogueTurn(disputeState, ch.id, fixedRng(0.1));
  }
  assert.equal(getNpcGrudge(disputeState, friend), null);
  disputeState = closeDialogueSession(disputeState);

  // 7. Repeated Trash Talk over WhatsApp hits Furious -> walks out -> triggers Police Cyber Summons
  let cyberState = startDialogueSession(
    {
      ...retiredOfficer,
      phoneContacts: [
        {
          id: friend.id,
          name: friend.name,
          phoneNumber: '+267 71 000 111',
          gender: friend.gender ?? 'female',
          relationshipStatus: 'single',
          roleType: 'citizen',
          roleTitle: 'Citizen',
          relationshipType: 'friend',
          town: 'Gaborone',
          trust: 65,
          affection: 50,
          wealthTier: 'Comfortable',
          savedYear: base.year,
          sourceTag: 'People Directory',
        },
      ],
    },
    {
      channel: 'whatsapp',
      goal: 'chat',
      targetId: friend.id,
      targetKind: 'contact',
    },
    fixedRng(0.5)
  ).state;
  cyberState = switchDialogueTopic(cyberState, 'confront');
  for (let i = 0; i < 3; i++) {
    if (cyberState.activeModal.type === 'dialogue' && cyberState.activeModal.session.outcome === 'ongoing') {
      const tt = cyberState.activeModal.session.choices.find((c) => c.category === 'trash_talk')!;
      cyberState = advanceDialogueTurn(cyberState, tt.id, fixedRng(0.5));
    }
  }
  assert.equal(cyberState.activeModal.type, 'dialogue');
  if (cyberState.activeModal.type === 'dialogue') {
    assert.equal(cyberState.activeModal.session.outcome, 'walked_out');
    assert.equal(cyberState.activeModal.session.mood, 'Furious');
  }
  const afterCloseCyber = closeDialogueSession(cyberState);
  assert.equal(afterCloseCyber.activeModal.type, 'court_summons');
  if (afterCloseCyber.activeModal.type === 'court_summons') {
    assert.equal(afterCloseCyber.activeModal.summonsKind, 'cyber_harassment');
  }
});

test('74. Deputy Sheriff & Bank Collections Calls via Open-Ended Chat Engine: Partial Deals, Extensions, Seizure Hold, Furious Escalation & Student Exemption', () => {
  const base = createInitialGameState({
    playerName: 'Boitumelo Debt',
    countryId: 'kalahari',
    partyId: 'BDP',
    rng: fixedRng(0.4),
  });

  const withLoans: GameState = {
    ...base,
    office: 5, // President courtesy rank (verify NO (Retd))
    bankBalance: 25000,
    bankDebt: 30000,
    ownedAssets: ['asset_sedan'],
    loans: [
      {
        id: 'loan_stu_safe',
        type: 'student',
        label: 'Student Loan — UB',
        principal: 10000,
        interestRate: 0,
        balance: 10000,
        annualInterestAdded: 0,
        totalInterestAccrued: 0,
        lastPaymentYear: null,
        originYear: base.year - 2,
        yearsMissedPayment: 2,
        collectionStage: 'none',
      },
      {
        id: 'loan_comm_chat',
        type: 'personal',
        label: 'Personal Bank Loan (12%)',
        principal: 20000,
        interestRate: 0.12,
        balance: 20000,
        annualInterestAdded: 0,
        totalInterestAccrued: 0,
        lastPaymentYear: null,
        originYear: base.year - 1,
        yearsMissedPayment: 1,
        collectionStage: 'called',
      },
    ],
  };

  // 1. Student loans 100% exempt from Bank/Sheriff outgoing calls
  const stuAttempt = startBankOrSheriffCall(withLoans, 'sheriff', 'loan_stu_safe', 'outgoing');
  assert.equal(stuAttempt.ok, false);

  // 2. Outgoing Bank Collections call -> Strike a Deal (Partial Payment) -> logs Bank Statement, Phone Log, Chronicle & keeps chatting!
  const bankCall = startBankOrSheriffCall(withLoans, 'bank', 'loan_comm_chat', 'outgoing', undefined, fixedRng(0.3));
  assert.equal(bankCall.ok, true);
  let bs = bankCall.state;
  assert.equal(bs.activeModal.type, 'dialogue');
  if (bs.activeModal.type === 'dialogue') {
    assert.deepEqual(bs.activeModal.session.availableTopics, [
      'apologize_explain',
      'stall_time',
      'strike_deal',
      'pull_rank',
      'trash_talk',
    ]);
  }
  bs = switchDialogueTopic(bs, 'strike_deal');
  const stmtCountBefore = (bs.bankStatement ?? []).length;
  const callLogCountBefore = (bs.phoneCallLog ?? []).length;
  if (bs.activeModal.type === 'dialogue') {
    const partialChoice = bs.activeModal.session.choices.find((c) => c.dealKind === 'pay_partial' && !c.disabled)!;
    assert.ok(partialChoice);
    bs = advanceDialogueTurn(bs, partialChoice.id, fixedRng(0.2));
  }
  assert.ok(bs.bankBalance < withLoans.bankBalance, 'Partial payment deducts from bankBalance');
  assert.ok((bs.bankStatement ?? []).length > stmtCountBefore, 'Partial payment logs to Bank Statement');
  assert.ok((bs.phoneCallLog ?? []).length > callLogCountBefore, 'Outcome logged to Phone Call Log');
  const updatedLoan = (bs.loans ?? []).find((l) => l.id === 'loan_comm_chat')!;
  assert.ok(updatedLoan.balance < 20000);
  assert.equal(updatedLoan.extensionGraceUntilYear, base.year + 1, 'Meaningful partial payment pauses collections');

  // Verify grace pause delays Letter of Demand on next ageUpYear
  bs = closeDialogueSession(bs);
  const afterGraceYear = ageUpYear(bs, fixedRng(0.95));
  const loanAfterGrace = (afterGraceYear.loans ?? []).find((l) => l.id === 'loan_comm_chat')!;
  assert.equal(Boolean(loanAfterGrace.demandNoticeSent), false, 'Negotiated grace pause delays Demand Letter');

  // 3. Bank Collections Furious / Hung Up advances 3-stage pipeline immediately
  let furiousBank = startBankOrSheriffCall(withLoans, 'bank', 'loan_comm_chat', 'incoming').state;
  furiousBank = switchDialogueTopic(furiousBank, 'trash_talk');
  for (let i = 0; i < 3; i++) {
    if (furiousBank.activeModal.type === 'dialogue' && furiousBank.activeModal.session.outcome === 'ongoing') {
      const tt = furiousBank.activeModal.session.choices.find((c) => c.category === 'trash_talk')!;
      furiousBank = advanceDialogueTurn(furiousBank, tt.id, fixedRng(0.5));
    }
  }
  assert.equal(furiousBank.activeModal.type, 'dialogue');
  if (furiousBank.activeModal.type === 'dialogue') {
    assert.equal(furiousBank.activeModal.session.outcome, 'walked_out');
    assert.equal(furiousBank.activeModal.session.mood, 'Furious');
  }
  const escalatedLoan = (furiousBank.loans ?? []).find((l) => l.id === 'loan_comm_chat')!;
  assert.equal(escalatedLoan.collectionStage, 'demand_sent');
  assert.equal(escalatedLoan.demandNoticeSent, true);

  // 4. Deputy Sheriff Call: Apologize -> Hold Off Seizure (once, anti-spam) & Full Settlement clears warrant
  let sheriffHold = startBankOrSheriffCall(withLoans, 'sheriff', 'loan_comm_chat', 'outgoing').state;
  if (sheriffHold.activeModal.type === 'dialogue') {
    const apo = sheriffHold.activeModal.session.choices.find((c) => c.category === 'apologize')!;
    sheriffHold = advanceDialogueTurn(sheriffHold, apo.id, fixedRng(0.2));
  }
  if (sheriffHold.activeModal.type === 'dialogue') {
    const exp = sheriffHold.activeModal.session.choices.find((c) => c.category === 'explain')!;
    sheriffHold = advanceDialogueTurn(sheriffHold, exp.id, fixedRng(0.2));
  }
  sheriffHold = switchDialogueTopic(sheriffHold, 'stall_time');
  if (sheriffHold.activeModal.type === 'dialogue') {
    const holdBtn = sheriffHold.activeModal.session.choices.find((c) => c.dealKind === 'hold_seizure' && !c.disabled)!;
    assert.ok(holdBtn);
    sheriffHold = advanceDialogueTurn(sheriffHold, holdBtn.id, fixedRng(0.2));
  }
  assert.equal(
    (sheriffHold.loans ?? []).find((l) => l.id === 'loan_comm_chat')!.seizureHoldUntilYear,
    base.year + 1
  );
  // Keep chatting & check hold button is now disabled (cannot spam hold twice!)
  sheriffHold = continueDialogueAfterGoal(sheriffHold);
  sheriffHold = switchDialogueTopic(sheriffHold, 'stall_time');
  if (sheriffHold.activeModal.type === 'dialogue') {
    const repeatHold = sheriffHold.activeModal.session.choices.find((c) => c.dealKind === 'hold_seizure')!;
    assert.equal(repeatHold.disabled, true);
  }

  // Now Strike a Deal -> Pay Full settles warrant completely
  sheriffHold = switchDialogueTopic(sheriffHold, 'strike_deal');
  if (sheriffHold.activeModal.type === 'dialogue') {
    const payFull = sheriffHold.activeModal.session.choices.find((c) => c.dealKind === 'pay_full' && !c.disabled)!;
    assert.ok(payFull);
    sheriffHold = advanceDialogueTurn(sheriffHold, payFull.id, fixedRng(0.2));
  }
  assert.equal((sheriffHold.loans ?? []).some((l) => l.id === 'loan_comm_chat'), false, 'Full settlement clears warrant loan');
  assert.ok((sheriffHold.phoneCallLog ?? []).some((l) => l.summary.includes('Warrant Settled')));

  // 5. Deputy Sheriff Furious / Hung Up -> triggers immediate Asset Seizure Pop-Up on Hang Up
  let furiousSheriff = startBankOrSheriffCall(withLoans, 'sheriff', 'loan_comm_chat', 'incoming').state;
  furiousSheriff = switchDialogueTopic(furiousSheriff, 'trash_talk');
  for (let i = 0; i < 3; i++) {
    if (furiousSheriff.activeModal.type === 'dialogue' && furiousSheriff.activeModal.session.outcome === 'ongoing') {
      const tt = furiousSheriff.activeModal.session.choices.find((c) => c.category === 'trash_talk')!;
      furiousSheriff = advanceDialogueTurn(furiousSheriff, tt.id, fixedRng(0.5));
    }
  }
  assert.equal(furiousSheriff.activeModal.type, 'dialogue');
  if (furiousSheriff.activeModal.type === 'dialogue') {
    assert.equal(furiousSheriff.activeModal.session.outcome, 'walked_out');
    assert.equal(furiousSheriff.activeModal.session.pendingSheriffSeizureOnClose, true);
  }
  const seizedState = closeDialogueSession(furiousSheriff);
  assert.equal(seizedState.activeModal.type, 'sheriff_seizure');
});














