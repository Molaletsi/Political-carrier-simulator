import { useEffect, useRef, useState } from 'react';
import { ActionsTab } from './components/ActionsTab';
import { BudgetModal } from './components/BudgetModal';
import { GameModals } from './components/GameModals';
import { HeaderHUD } from './components/HeaderHUD';
import { LifeLogFeed } from './components/LifeLogFeed';
import { MilitaryTab } from './components/MilitaryTab';
import { NetworkTab } from './components/NetworkTab';
import { PersonnelModal } from './components/PersonnelModal';
import { PhoneTab } from './components/PhoneTab';
import { PoliticsTab } from './components/PoliticsTab';
import { SpecialModals } from './components/SpecialModals';
import { StateTab } from './components/StateTab';
import { TitleScreen } from './components/TitleScreen';
import { BankLoanModal } from './components/BankLoanModal';
import { CrisisAndElectionModals } from './components/CrisisAndElectionModals';
import { PrimaryElectionModal } from './components/PrimaryElectionModal';
import { TraditionalDoctorModal } from './components/TraditionalDoctorModal';
import { WorkplaceEventModal } from './components/WorkplaceEventModal';
import { NationalMilestoneModal } from './components/NationalMilestoneModal';
import { AcademyExamModal } from './components/AcademyExamModal';
import { DialogueModal } from './components/DialogueModal';
import {
  ANNUAL_HOUSE_RENT,
  createEmptySponsoredParties,
  createInitialPartyAssets,
  STORAGE_KEY,
  TENDER_POOL,
} from './game/constants';
import {
  ActionId,
  actOnWard,
  advanceHalfYear,
  allocatePartyCampaignFunds,
  applyForJob,
  appointNpcToPortfolio,
  attendKgotlaTownHall,
  bribeNpcToDefect,
  bribeOrGiftNpc,
  buyLifestyleAsset,
  buyNpcIntel,
  buyOrUpgradeBusiness,
  campaignInSettlement,
  canContestParliamentSeat,
  canEnterGeneralElectionNow,
  commitCrimeAction,
  continueAsHeir,
  counterRival,
  createElectionPreview,
  createInitialDistricts,
  createInitialGameState,
  createInitialPartyStructures,
  createInitialRivalTycoons,
  createInitialSoccerLeague,
  bribeChronicleEditor,
  ensureWardCampaignState,
  generateCandidatesForCompany,
  generateInitialChronicle,
  generateInitialPools,
  syncPeoplePools,
  generateMemberTreasuryRequests,
  getActiveNominationOffice,
  getActiveTenders,
  launchSeatPrimary,
  officeIdToContestedTier,
  shouldTriggerPrimary,
  designateHeir,
  donateToHomeVillage,
  draftElectionTeamMember,
  enrollInUniversity,
  extrajudicialKillNpc,
  getForceRankAbbrev,
  fireNpc,
  generateGrievances,
  generateJobVacancies,
  getOfficeTitle,
  getWorkContactPoliticalBonus,
  haveChild,
  investInSettlement,
  investigateNpc,
  launchNoConfidenceMotion,
  manageSecurityApparatus,
  marrySpouse,
  migrateLegacyCompany,
  normalizeTenderSpec,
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
  performRebelSecurityUpgrade,
  poachMpForParty,
  proposeParliamentaryBill,
  proposeTaxChange,
  registerBreakawayParty,
  resignFromJob,
  resignFromPolitics,
  resolveAffairConfrontation,
  resolveBlackmail,
  resolveBudgetVote,
  resolveByElection,
  resolveCampaignTierForOffice,
  resolveCoalitionDeal,
  resolveCrackdown,
  resolveCoup,
  resolveDilemma,
  resolveElection,
  resolveElectionRiggingChallenge,
  resolveForeignLeak,
  resolveInvestorMeeting,
  resolveNoConfidenceMotion,
  resolveOppositionArrest,
  resolveParliamentaryVote,
  resolvePlayerOfficeTitle,
  resolvePlotRumour,
  resolvePressConference,
  resolveSovereignDefault,
  resolveTransferOfPower,
  seekForeignFunding,
  setCitizenPath,
  setMinimumWagePolicy,
  setSchoolAllowancePolicy,
  startAffair,
  startCampaignForTier,
  stepDownAndRetire,
  submitNationalBudget,
  switchParty,
  switchRoute,
  syncOfficialResidence,
  syncPoliticalRolesAndTitles,
  syncRivalsForTier,
  syncSeatTotals,
  dismissNationalMilestoneModal,
  ensureMilestoneState,
  openNextQueuedMilestoneIfIdle,
  toggleStateGuardBeefUp,
  upgradePersonalSecurity,
} from './game/engine';
import { inferNpcGender } from './game/avatarTraits';
import type { CitizenPath, FeedOverlay, GameState, NpcGender, OfficeId, PartyId, TabId } from './types/game';
import {
  Activity,
  CalendarPlus,
  Globe2,
  HeartHandshake,
  Landmark,
  Shield,
  Smartphone,
} from 'lucide-react';

function loadSavedState(): GameState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (
      parsed &&
      typeof parsed.age === 'number' &&
      typeof parsed.homeVillage === 'string' &&
      typeof parsed.playerPartyId === 'string' &&
      typeof parsed.rebel?.active === 'boolean' &&
      parsed.stats &&
      Array.isArray(parsed.settlements) &&
      Array.isArray(parsed.wards) &&
      Array.isArray(parsed.rumors) &&
      Array.isArray(parsed.personnel) &&
      Array.isArray(parsed.ownedAssets) &&
      typeof parsed.stateMetrics?.creditRating === 'string' &&
      typeof parsed.stateMetrics?.partySeats === 'object' &&
      typeof parsed.influence === 'number' &&
      Array.isArray(parsed.citizenNeeds) &&
      Array.isArray(parsed.rivals) &&
      Array.isArray(parsed.dutiesDoneThisYear)
    ) {
      const hydrated: GameState = {
        ...parsed,
        nextPrimaryYear: typeof parsed.nextPrimaryYear === 'number' ? parsed.nextPrimaryYear : parsed.year + 4,
        nextGeneralElectionYear: typeof parsed.nextGeneralElectionYear === 'number' ? parsed.nextGeneralElectionYear : parsed.year + 8,
        lastGeneralElectionYear: typeof parsed.lastGeneralElectionYear === 'number' ? parsed.lastGeneralElectionYear : parsed.year,
        lastPrimaryAlertYear: typeof parsed.lastPrimaryAlertYear === 'number' ? parsed.lastPrimaryAlertYear : null,
        lastGeneralNextYearAlertYear: typeof parsed.lastGeneralNextYearAlertYear === 'number' ? parsed.lastGeneralNextYearAlertYear : null,
        stateMetrics: {
          ...parsed.stateMetrics,
          ...syncSeatTotals(parsed.stateMetrics.partySeats, parsed.stateMetrics.rulingPartyId),
        },
        citizenPath: parsed.citizenPath ?? 'education',
        degree: parsed.degree ?? null,
        studyingField: parsed.studyingField ?? null,
        inSchoolYears: parsed.inSchoolYears ?? 0,
        job: parsed.job
          ? {
              ...parsed.job,
              performance: parsed.job.performance ?? 62,
              bossApproval: parsed.job.bossApproval ?? 66,
              stress: parsed.job.stress ?? 20,
              coworkerRespect: parsed.job.coworkerRespect ?? 64,
            }
          : null,
        isRentingHouse: typeof parsed.isRentingHouse === 'boolean' ? parsed.isRentingHouse : false,
        annualRentCost: typeof parsed.annualRentCost === 'number' ? parsed.annualRentCost : ANNUAL_HOUSE_RENT,
        rentArrears: typeof parsed.rentArrears === 'number' ? parsed.rentArrears : 0,
        rentedHousingId: parsed.rentedHousingId ?? null,
        ownedHousingIds: Array.isArray(parsed.ownedHousingIds) ? parsed.ownedHousingIds : [],
        inheritedHousingIds: Array.isArray(parsed.inheritedHousingIds) ? parsed.inheritedHousingIds : [],
        inheritedAssetIds: Array.isArray(parsed.inheritedAssetIds) ? parsed.inheritedAssetIds : [],
        rentedOutHousingIds: Array.isArray(parsed.rentedOutHousingIds) ? parsed.rentedOutHousingIds : [],
        primaryHousingId: parsed.primaryHousingId ?? null,
        officialResidence: parsed.officialResidence ?? 'none',
        housingNotice: parsed.housingNotice ?? null,
        loans: Array.isArray(parsed.loans) ? parsed.loans : undefined,
        logs: Array.isArray(parsed.logs)
          ? parsed.logs.filter(
              (entry, idx, arr) =>
                entry && arr.findIndex((e) => e?.id === entry.id) === idx
            )
          : [],
        sectorExperienceYears:
          parsed.sectorExperienceYears && typeof parsed.sectorExperienceYears === 'object'
            ? parsed.sectorExperienceYears
            : {},
        jobContacts: Array.isArray(parsed.jobContacts) ? parsed.jobContacts : [],
        bannedFromGovJobs:
          typeof parsed.bannedFromGovJobs === 'boolean' ? parsed.bannedFromGovJobs : false,
        health: typeof parsed.health === 'number' ? parsed.health : 88,
        halfYear: parsed.halfYear === 1 ? 1 : 0,
        enteredPolitics: typeof parsed.enteredPolitics === 'boolean' ? parsed.enteredPolitics : parsed.office >= 1 || parsed.isPartyLeader || parsed.rebel.active,
        ministerQualified: typeof parsed.ministerQualified === 'boolean' ? parsed.ministerQualified : true,
        districts: Array.isArray(parsed.districts) && parsed.districts.length > 0 ? parsed.districts : createInitialDistricts(),
        grievances: Array.isArray(parsed.grievances)
          ? parsed.grievances
          : generateGrievances(parsed.year, parsed.homeWard, 2, Math.random, {
              office: parsed.office,
              inPolitics:
                typeof parsed.enteredPolitics === 'boolean'
                  ? parsed.enteredPolitics
                  : parsed.office >= 1 || parsed.isPartyLeader || parsed.rebel.active,
              ownsBusiness:
                (Array.isArray(parsed.companies) && parsed.companies.length > 0) ||
                (Array.isArray(parsed.businesses) && parsed.businesses.length > 0),
              bankBalance: parsed.bankBalance,
              hasPartySupport:
                (typeof parsed.enteredPolitics === 'boolean'
                  ? parsed.enteredPolitics
                  : parsed.office >= 1) && parsed.playerPartyId !== 'IND',
              playerPartyId: parsed.playerPartyId,
            }),
        brokenPromises: typeof parsed.brokenPromises === 'number' ? parsed.brokenPromises : 0,
        partyAssets: (() => {
          const base = createInitialPartyAssets();
          if (!parsed.partyAssets) return base;
          const hydrated = { ...base };
          (Object.keys(base) as PartyId[]).forEach((pid) => {
            const savedEntry = parsed.partyAssets[pid];
            hydrated[pid] = savedEntry
              ? {
                  ...base[pid],
                  ...savedEntry,
                  partyTreasury:
                    typeof savedEntry.partyTreasury === 'number'
                      ? savedEntry.partyTreasury
                      : base[pid].partyTreasury,
                }
              : base[pid];
          });
          return hydrated;
        })(),
        partyStructures: (() => {
          const fresh = createInitialPartyStructures(parsed.personnel);
          if (!parsed.partyStructures || typeof parsed.partyStructures !== 'object') {
            return fresh;
          }
          const hydrated = { ...fresh };
          (Object.keys(fresh) as PartyId[]).forEach((pid) => {
            const savedList = parsed.partyStructures[pid];
            if (!Array.isArray(savedList) || savedList.length === 0) {
              hydrated[pid] = fresh[pid];
              return;
            }
            if (pid === 'IND') {
              hydrated[pid] = [];
              return;
            }
            hydrated[pid] = fresh[pid].map((defaultSlot) => {
              const existing = savedList.find((s) => s.role === defaultSlot.role);
              return existing ? { ...defaultSlot, ...existing } : defaultSlot;
            });
          });
          return hydrated;
        })(),
        playerPartyRole: parsed.playerPartyRole ?? null,
        treasuryRequests: Array.isArray(parsed.treasuryRequests)
          ? parsed.treasuryRequests
          : generateMemberTreasuryRequests(parsed.year, parsed.playerPartyId),
        treasurerEmbezzledTotal:
          typeof parsed.treasurerEmbezzledTotal === 'number'
            ? parsed.treasurerEmbezzledTotal
            : 0,
        activeContestedOffice: (() => {
          const raw = (parsed as { activeContestedOffice?: unknown }).activeContestedOffice;
          if (raw === 'vdc' || raw === 'councillor' || raw === 'mp') return raw;
          if (raw === 1 || raw === 2 || raw === 3) return officeIdToContestedTier(raw);
          return null;
        })(),
        primaryWonForOffice: parsed.primaryWonForOffice ?? null,
        primaryNominationSeat: parsed.primaryNominationSeat ?? null,
        primaryBlockedOffice: parsed.primaryBlockedOffice ?? null,
        unreadChronicle: typeof parsed.unreadChronicle === 'number' ? parsed.unreadChronicle : 0,
        unreadWhatsApp: typeof parsed.unreadWhatsApp === 'number' ? parsed.unreadWhatsApp : 0,
        mutiVisits: typeof parsed.mutiVisits === 'number' ? parsed.mutiVisits : 0,
        mutiLuckBonus: typeof parsed.mutiLuckBonus === 'number' ? parsed.mutiLuckBonus : 0,
        mutiCoupShieldYears: typeof parsed.mutiCoupShieldYears === 'number' ? parsed.mutiCoupShieldYears : 0,
        mutiExposedCount: typeof parsed.mutiExposedCount === 'number' ? parsed.mutiExposedCount : 0,
        tenderMutiActive: typeof parsed.tenderMutiActive === 'boolean' ? parsed.tenderMutiActive : false,
        tenderMutiBonus: typeof parsed.tenderMutiBonus === 'number' ? parsed.tenderMutiBonus : 0,
        companies: Array.isArray(parsed.companies)
          ? parsed.companies.map((rawComp) => {
              const migrated = migrateLegacyCompany(rawComp);
              return {
                ...migrated,
                employees: Array.isArray(migrated.employees) ? migrated.employees : [],
                candidates:
                  Array.isArray(migrated.candidates) && migrated.candidates.length > 0
                    ? migrated.candidates
                    : generateCandidatesForCompany(migrated, parsed.year),
              };
            })
          : [],
        ...(() => {
          const hasSplitPools =
            (Array.isArray(parsed.citizens) && parsed.citizens.length > 0) ||
            (Array.isArray(parsed.politicians) && parsed.politicians.length > 0);
          if (hasSplitPools) {
            const rawCitizens = Array.isArray(parsed.citizens)
              ? parsed.citizens.filter((p) => (p.roleType ?? p.directoryCategory ?? 'citizen') === 'citizen')
              : [];
            const rawPoliticians = Array.isArray(parsed.politicians)
              ? parsed.politicians.filter((p) => (p.roleType ?? p.directoryCategory) === 'politician')
              : [];
            const synced = syncPeoplePools(rawCitizens, rawPoliticians);
            if (synced.citizens.length > 0 && synced.politicians.length > 0) {
              return {
                citizens: synced.citizens,
                politicians: synced.politicians,
                people: synced.people,
              };
            }
          }
          if (Array.isArray(parsed.people) && parsed.people.length > 0) {
            const legacyCitizens = parsed.people.filter(
              (p) => (p.roleType ?? p.directoryCategory ?? 'citizen') === 'citizen'
            );
            const legacyPoliticians = parsed.people.filter(
              (p) => (p.roleType ?? p.directoryCategory) === 'politician'
            );
            const synced = syncPeoplePools(legacyCitizens, legacyPoliticians);
            if (synced.citizens.length > 0 && synced.politicians.length > 0) {
              return {
                citizens: synced.citizens,
                politicians: synced.politicians,
                people: synced.people,
              };
            }
          }
          const fresh = generateInitialPools(parsed.homeVillage ?? 'Gaborone');
          return {
            citizens: fresh.citizens,
            politicians: fresh.politicians,
            people: fresh.people,
          };
        })(),
        popularityScore:
          typeof parsed.popularityScore === 'number' ? parsed.popularityScore : 14,
        pressTies: typeof parsed.pressTies === 'number' ? parsed.pressTies : 22,
        editorBribedYears:
          typeof parsed.editorBribedYears === 'number' ? parsed.editorBribedYears : 0,
        chronicleArticles:
          Array.isArray(parsed.chronicleArticles) && parsed.chronicleArticles.length > 0
            ? parsed.chronicleArticles
            : generateInitialChronicle(parsed),
        soccerLeague:
          parsed.soccerLeague && Array.isArray(parsed.soccerLeague.clubs) && parsed.soccerLeague.clubs.length > 0
            ? parsed.soccerLeague
            : createInitialSoccerLeague(parsed.year ?? 2026),
        teamSponsorships: Array.isArray(parsed.teamSponsorships) ? parsed.teamSponsorships : [],
        leagueSponsorship: parsed.leagueSponsorship ?? null,
        activeCompanyId: parsed.activeCompanyId ?? null,
        activeTenders: (() => {
          const closedIds = Array.isArray(parsed.closedTenderIds) ? parsed.closedTenderIds : [];
          if (Array.isArray(parsed.activeTenders) && parsed.activeTenders.length > 0) {
            return parsed.activeTenders.map((t) => normalizeTenderSpec(t, closedIds));
          }
          return getActiveTenders(TENDER_POOL, Math.random, { year: parsed.year });
        })(),
        recentTenderIds: Array.isArray(parsed.recentTenderIds) ? parsed.recentTenderIds : [],
        pendingTenders: Array.isArray(parsed.pendingTenders) ? parsed.pendingTenders : [],
        sponsoredParties: parsed.sponsoredParties ?? createEmptySponsoredParties(),
        sponsorHedgingExposed: typeof parsed.sponsorHedgingExposed === 'boolean' ? parsed.sponsorHedgingExposed : false,
        lastKnownRulingPartyId: parsed.lastKnownRulingPartyId ?? parsed.stateMetrics.rulingPartyId,
        rivalTycoons:
          Array.isArray(parsed.rivalTycoons) && parsed.rivalTycoons.length > 0
            ? parsed.rivalTycoons
            : createInitialRivalTycoons(),
        totalTendersWon: typeof parsed.totalTendersWon === 'number' ? parsed.totalTendersWon : 0,
        totalTendersExposed: typeof parsed.totalTendersExposed === 'number' ? parsed.totalTendersExposed : 0,
        criminalRecord: Array.isArray(parsed.criminalRecord) ? parsed.criminalRecord : [],
        creditScore: typeof parsed.creditScore === 'number' ? parsed.creditScore : 650,
        nameRecognition: typeof parsed.nameRecognition === 'number' ? parsed.nameRecognition : 0,
        draftedTeamIds: Array.isArray(parsed.draftedTeamIds) ? parsed.draftedTeamIds : [],
        missedDebtYears: typeof parsed.missedDebtYears === 'number' ? parsed.missedDebtYears : 0,
        earnedQualifications: Array.isArray(parsed.earnedQualifications) ? parsed.earnedQualifications : [],
        activeCourse: parsed.activeCourse ?? null,
        hasDoctorate: typeof parsed.hasDoctorate === 'boolean' ? parsed.hasDoctorate : /^Dr\.?\s+/i.test(parsed.playerName),
        totalWorkExperienceYears:
          typeof parsed.totalWorkExperienceYears === 'number'
            ? parsed.totalWorkExperienceYears
            : parsed.job?.years ?? 0,
        jobVacancies:
          Array.isArray(parsed.jobVacancies) && parsed.jobVacancies.length > 0
            ? parsed.jobVacancies
            : generateJobVacancies(parsed.year),
        partyMemberships: parsed.partyMemberships ?? {
          BDP: parsed.playerPartyId === 'BDP' && (parsed.office >= 1 || parsed.isPartyLeader) ? 'member' : 'none',
          BNF: parsed.playerPartyId === 'BNF' && (parsed.office >= 1 || parsed.isPartyLeader) ? 'member' : 'none',
          BCP: parsed.playerPartyId === 'BCP' && (parsed.office >= 1 || parsed.isPartyLeader) ? 'member' : 'none',
          AP: parsed.playerPartyId === 'AP' && (parsed.office >= 1 || parsed.isPartyLeader) ? 'member' : 'none',
          IND: 'member',
          CUSTOM: 'member',
        },
        membershipCooldownUntilYear: parsed.membershipCooldownUntilYear ?? {},
        eldersGoodwill: typeof parsed.eldersGoodwill === 'number' ? parsed.eldersGoodwill : 0,
        primaryBackingBonus:
          typeof parsed.primaryBackingBonus === 'number' ? parsed.primaryBackingBonus : 0,
        communityDevProjects: parsed.communityDevProjects ?? {
          musicShows: 0,
          foodMedicineDrives: 0,
          boreholesBuilt: 0,
        },
        closedTenderIds: Array.isArray(parsed.closedTenderIds) ? parsed.closedTenderIds : [],
        businessLawsuit: parsed.businessLawsuit ?? null,
        partyConfidence: typeof parsed.partyConfidence === 'number' ? parsed.partyConfidence : 70,
        partyDutiesDoneThisYear: Array.isArray(parsed.partyDutiesDoneThisYear) ? parsed.partyDutiesDoneThisYear : [],
        partyCashLoyaltyYear: typeof parsed.partyCashLoyaltyYear === 'number' ? parsed.partyCashLoyaltyYear : parsed.year,
        partyCashLoyaltyGained: typeof parsed.partyCashLoyaltyGained === 'number' ? parsed.partyCashLoyaltyGained : 0,
        partyMembershipYears: typeof parsed.partyMembershipYears === 'number' ? parsed.partyMembershipYears : 0,
        rebel: {
          ...parsed.rebel,
          efficiency: parsed.rebel.efficiency ?? 15,
          campSecurity: parsed.rebel.campSecurity ?? 15,
          bribedGeneral: parsed.rebel.bribedGeneral ?? false,
          bribedIntel: parsed.rebel.bribedIntel ?? false,
          bribedBorder: parsed.rebel.bribedBorder ?? false,
          discoveryRisk: parsed.rebel.discoveryRisk ?? 0,
          annualUpkeep: parsed.rebel.annualUpkeep ?? 0,
        },
      };
      const hydratedWithCampaign: GameState = {
        ...hydrated,
        wards: (hydrated.wards ?? []).map((w) => ({
          ...w,
          population:
            typeof w.population === 'number' && w.population > 0
              ? w.population
              : Math.max(1200, Math.round((w.voters || 4000) / 0.65)),
        })),
        wardCampaign: parsed.wardCampaign,
        activeCampaignTier: parsed.activeCampaignTier ?? parsed.wardCampaign?.activeCampaignTier ?? resolveCampaignTierForOffice(parsed.office),
        rankScopedNeeds: Array.isArray(parsed.rankScopedNeeds) ? parsed.rankScopedNeeds : undefined,
        leadershipSabotage: parsed.leadershipSabotage ?? null,
        phoneContacts: Array.isArray(parsed.phoneContacts) ? parsed.phoneContacts : [],
        whatsappThreads: parsed.whatsappThreads ?? {},
        facebookPosts: Array.isArray(parsed.facebookPosts) ? parsed.facebookPosts : [],
        facebookFollowers:
          typeof parsed.facebookFollowers === 'number'
            ? parsed.facebookFollowers
            : Math.max(150, parsed.following ?? 120),
        phoneCallLog: Array.isArray(parsed.phoneCallLog) ? parsed.phoneCallLog : [],
        mutedWhatsAppGroups: Boolean(parsed.mutedWhatsAppGroups),
        activeAffairs: Array.isArray(parsed.activeAffairs) ? parsed.activeAffairs : [],
        harassmentReportedCount:
          typeof parsed.harassmentReportedCount === 'number' ? parsed.harassmentReportedCount : 0,
        earnedTrades: Array.isArray(parsed.earnedTrades) ? parsed.earnedTrades : [],
        activeTradeCourse: parsed.activeTradeCourse ?? null,
        hustleGigs: Array.isArray(parsed.hustleGigs) ? parsed.hustleGigs : [],
        hustleGigsDoneThisHalf:
          typeof parsed.hustleGigsDoneThisHalf === 'number' ? parsed.hustleGigsDoneThisHalf : 0,
        hustleRepeatClients:
          typeof parsed.hustleRepeatClients === 'number' ? parsed.hustleRepeatClients : 0,
        stress: typeof parsed.stress === 'number' ? parsed.stress : 10,
        businessOperations: parsed.businessOperations ?? {},
        npcLoanReceivables: Array.isArray(parsed.npcLoanReceivables) ? parsed.npcLoanReceivables : [],
        forceCareer: parsed.forceCareer
          ? {
              ...parsed.forceCareer,
              completedCourses: Array.isArray(parsed.forceCareer.completedCourses)
                ? parsed.forceCareer.completedCourses
                : [],
              earnedBadges: Array.isArray(parsed.forceCareer.earnedBadges)
                ? parsed.forceCareer.earnedBadges
                : [],
              lastPromotionBoardNote: parsed.forceCareer.lastPromotionBoardNote ?? null,
              promotionPassedOverCount:
                typeof parsed.forceCareer.promotionPassedOverCount === 'number'
                  ? parsed.forceCareer.promotionPassedOverCount
                  : 0,
              lastScandalYear:
                typeof parsed.forceCareer.lastScandalYear === 'number'
                  ? parsed.forceCareer.lastScandalYear
                  : null,
              opsInCurrentRank:
                typeof parsed.forceCareer.opsInCurrentRank === 'number'
                  ? parsed.forceCareer.opsInCurrentRank
                  : 0,
              arrestsInCurrentRank:
                typeof parsed.forceCareer.arrestsInCurrentRank === 'number'
                  ? parsed.forceCareer.arrestsInCurrentRank
                  : 0,
              commendationsInCurrentRank:
                typeof parsed.forceCareer.commendationsInCurrentRank === 'number'
                  ? parsed.forceCareer.commendationsInCurrentRank
                  : 0,
              countedOpsThisHalf:
                typeof parsed.forceCareer.countedOpsThisHalf === 'number'
                  ? parsed.forceCareer.countedOpsThisHalf
                  : 0,
              promotionFreezeUntilYear:
                typeof parsed.forceCareer.promotionFreezeUntilYear === 'number'
                  ? parsed.forceCareer.promotionFreezeUntilYear
                  : null,
              boardCooldownUntilYear:
                typeof parsed.forceCareer.boardCooldownUntilYear === 'number'
                  ? parsed.forceCareer.boardCooldownUntilYear
                  : null,
              reprimandCount:
                typeof parsed.forceCareer.reprimandCount === 'number'
                  ? parsed.forceCareer.reprimandCount
                  : 0,
              activeCourseTraining: parsed.forceCareer.activeCourseTraining ?? null,
              courseCooldowns: parsed.forceCareer.courseCooldowns ?? {},
            }
          : null,
      };
      const playerGender: NpcGender =
        hydratedWithCampaign.playerGender === 'male' ||
        hydratedWithCampaign.playerGender === 'female'
          ? hydratedWithCampaign.playerGender
          : inferNpcGender(hydratedWithCampaign.playerName);
      const genderPatched: GameState = {
        ...hydratedWithCampaign,
        playerGender,
        citizens: hydratedWithCampaign.citizens?.map((npc) =>
          npc.gender === 'male' || npc.gender === 'female'
            ? npc
            : { ...npc, gender: inferNpcGender(npc.name) },
        ),
        politicians: hydratedWithCampaign.politicians?.map((npc) =>
          npc.gender === 'male' || npc.gender === 'female'
            ? npc
            : { ...npc, gender: inferNpcGender(npc.name, 'politician') },
        ),
        people: hydratedWithCampaign.people?.map((npc) =>
          npc.gender === 'male' || npc.gender === 'female'
            ? npc
            : { ...npc, gender: inferNpcGender(npc.name) },
        ),
        phoneContacts: hydratedWithCampaign.phoneContacts?.map((c) =>
          c.gender === 'male' || c.gender === 'female'
            ? c
            : { ...c, gender: inferNpcGender(c.name) },
        ),
        facebookPosts: hydratedWithCampaign.facebookPosts?.map((post) => ({
          ...post,
          authorGender:
            post.authorName === hydratedWithCampaign.playerName
              ? playerGender
              : post.authorGender === 'male' || post.authorGender === 'female'
              ? post.authorGender
              : inferNpcGender(post.authorName),
          comments: post.comments?.map((cm) => ({
            ...cm,
            authorGender:
              cm.authorGender === 'male' || cm.authorGender === 'female'
                ? cm.authorGender
                : inferNpcGender(cm.authorName),
          })),
        })),
      };
      const syncedHydrated = syncPoliticalRolesAndTitles(genderPatched);
      const fcHyd = syncedHydrated.forceCareer;
      const isDishonorableSave =
        Boolean(fcHyd?.courtMartialed || fcHyd?.dismissed) ||
        syncedHydrated.retirementStatus === 'dishonorable';
      const isHonorableSave =
        !isDishonorableSave &&
        !fcHyd?.active &&
        (syncedHydrated.retirementStatus === 'honorable' || Boolean(fcHyd?.retiredWithHonor));
      const retiredServiceHyd =
        isHonorableSave
          ? syncedHydrated.retiredService ?? fcHyd?.honorBranch ?? fcHyd?.branch ?? null
          : null;
      const retiredTitleHyd =
        isHonorableSave
          ? syncedHydrated.retiredRankTitle ?? fcHyd?.honorRankTitle ?? null
          : null;
      const retiredAbbrevHyd =
        retiredServiceHyd && retiredTitleHyd
          ? syncedHydrated.retiredRankAbbrev ?? getForceRankAbbrev(retiredServiceHyd, retiredTitleHyd)
          : null;
      const ensured: GameState = {
        ...syncedHydrated,
        retiredRankTitle: isHonorableSave ? retiredTitleHyd : null,
        retiredRankAbbrev: isHonorableSave ? retiredAbbrevHyd : null,
        retiredService: isHonorableSave ? retiredServiceHyd : null,
        retirementStatus: isDishonorableSave
          ? 'dishonorable'
          : isHonorableSave && retiredTitleHyd
          ? 'honorable'
          : null,
        wardCampaign: ensureWardCampaignState(syncedHydrated),
        milestoneState: ensureMilestoneState(syncedHydrated),
        nationalMilestones: syncedHydrated.nationalMilestones ?? [],
        parentalLegacyMilestones: syncedHydrated.parentalLegacyMilestones ?? [],
      };
      return syncOfficialResidence(hydrated, ensured);
    }
  } catch {
    // Ignore corrupted or incompatible storage
  }
  return null;
}

function getInitialAppState(): GameState | null {
  const saved = loadSavedState();
  if (saved) return saved;
  if (
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1'
  ) {
    return createInitialGameState({
      playerName: 'Thabo Mokoena',
      countryId: 'kalahari',
      homeVillageId: 's_maun',
      partyId: 'BDP',
    });
  }
  return null;
}

export default function App() {
  const [gameState, setGameState] = useState<GameState | null>(() =>
    getInitialAppState()
  );
  const [activeTab, setActiveTab] = useState<TabId>('actions');
  const [feedOverlay, setFeedOverlay] = useState<FeedOverlay>('none');
  const [personnelOpen, setPersonnelOpen] = useState(false);
  const [politicsNavRequest, setPoliticsNavRequest] = useState<{
    subTab: 'ladder' | 'parliament' | 'party_hq' | 'executive';
    scrollToId?: string;
    nonce: number;
  } | null>(null);
  const [stateNavRequest, setStateNavRequest] = useState<{
    subTab: 'settlements' | 'districts' | 'economy';
    nonce: number;
  } | null>(null);
  const [lifeNavRequest, setLifeNavRequest] = useState<{
    tab?: 'status' | 'school' | 'vacancies';
    nonce: number;
  } | null>(null);
  const [blockedRunAlert, setBlockedRunAlert] = useState<{
    title: string;
    message: string;
  } | null>(null);
  const mainRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (mainRef.current) {
      mainRef.current.scrollTop = 0;
    }
  }, [activeTab]);

  useEffect(() => {
    if (!gameState) {
      document.body.dataset.state = 'title';
      return;
    }
    document.body.dataset.state =
      gameState.screen === 'gameover' ? 'gameover' : 'playing';
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(gameState));
    } catch {
      // Ignore quota errors
    }
  }, [gameState]);

  // Retroactive reconciler: guarantees winning/ruling party leader is President
  // AND ruling party Vice President is Vice President (MP seat not required)
  // on load, after elections, and whenever Parliament/Politics tab renders.
  useEffect(() => {
    if (!gameState || gameState.screen === 'gameover') return;
    if (gameState.playerPartyId === 'IND') return;
    if (gameState.playerPartyId !== gameState.stateMetrics.rulingPartyId) return;
    const rulingSeats =
      gameState.stateMetrics.partySeats?.[gameState.stateMetrics.rulingPartyId] ??
      gameState.stateMetrics.rulingSeats ??
      0;
    if (rulingSeats <= 0) return;
    const partySlots = gameState.partyStructures?.[gameState.playerPartyId] ?? [];
    const leaderSlot = partySlots.find((s) => s.role === 'leader');
    const vpSlot = partySlots.find((s) => s.role === 'vice_president');
    const leadsParty =
      gameState.isPartyLeader ||
      gameState.playerPartyRole === 'leader' ||
      Boolean(leaderSlot?.isPlayer) ||
      (gameState.playerPartyId === 'CUSTOM' &&
        Boolean(gameState.customParty) &&
        (!gameState.customParty?.founderName ||
          gameState.customParty.founderName === gameState.playerName) &&
        !(
          leaderSlot !== undefined &&
          !leaderSlot.isPlayer &&
          leaderSlot.holderName.trim().length > 0 &&
          leaderSlot.holderName !== gameState.playerName
        ));
    const isPartyVp =
      !leadsParty &&
      (gameState.playerPartyRole === 'vice_president' || Boolean(vpSlot?.isPlayer));

    const needsLeaderSync =
      leadsParty &&
      (gameState.office !== 6 ||
        !gameState.isPartyLeader ||
        gameState.playerPartyRole !== 'leader' ||
        gameState.route !== 'ruling' ||
        Boolean(gameState.isVicePresident) ||
        leaderSlot?.holderName !== gameState.playerName ||
        !leaderSlot?.isPlayer);
    const needsVpSync =
      isPartyVp &&
      (gameState.office !== 5 ||
        !gameState.isVicePresident ||
        gameState.route !== 'ruling' ||
        gameState.ministry !== null ||
        vpSlot?.holderName !== gameState.playerName ||
        !vpSlot?.isPlayer);

    if (needsLeaderSync || needsVpSync) {
      setGameState((prev) =>
        prev ? syncOfficialResidence(prev, syncPoliticalRolesAndTitles(prev)) : prev
      );
    }
  }, [
    activeTab,
    gameState?.screen,
    gameState?.office,
    gameState?.route,
    gameState?.ministry,
    gameState?.isVicePresident,
    gameState?.playerPartyId,
    gameState?.isPartyLeader,
    gameState?.playerPartyRole,
    gameState?.stateMetrics.rulingPartyId,
    gameState?.stateMetrics.rulingSeats,
  ]);

  // Show queued National Milestone celebrations once no other modal is open
  useEffect(() => {
    if (
      gameState &&
      gameState.screen === 'playing' &&
      gameState.activeModal.type === 'none' &&
      (gameState.milestoneState?.pendingCelebrationIds?.length ?? 0) > 0
    ) {
      setGameState((prev) => (prev ? openNextQueuedMilestoneIfIdle(prev) : prev));
    }
  }, [
    gameState?.screen,
    gameState?.activeModal.type,
    gameState?.milestoneState?.pendingCelebrationIds?.length,
  ]);

  const handleStartGame = (params: {
    playerName: string;
    playerGender?: NpcGender;
    countryId: string;
    homeVillageId: string;
    homeWard: string;
    partyId: Exclude<PartyId, 'CUSTOM'>;
    startingPath: CitizenPath;
  }) => {
    const fresh = createInitialGameState({ ...params, startingPath: 'education' });
    setGameState(fresh);
    setActiveTab('actions');
    setFeedOverlay('none');
    setPersonnelOpen(false);
  };

  const handleResetGame = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    setGameState(null);
    setActiveTab('actions');
    setFeedOverlay('none');
    setPersonnelOpen(false);
  };

  const handleManualSave = () => {
    if (!gameState) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(gameState));
    } catch {
      // Ignore
    }
  };

  const handleAdvanceTime = () => {
    setGameState((prev) => (prev ? advanceHalfYear(prev) : prev));
  };

  const handleRunForOffice = (targetOffice: OfficeId) => {
    if (!gameState) return;
    const officeTitle = getOfficeTitle(targetOffice, gameState.route);
    if (targetOffice > 3) {
      setBlockedRunAlert({
        title: `${officeTitle} Cannot Be Contested by Direct Ballot`,
        message:
          'Only VDC Member, Councillor, and MP are elected via direct citizen vote. Cabinet Minister is earned via MP lobbying, Vice President & Leader of the Opposition come from Party/Parliament hierarchy, and President requires winning the General Election as Party President / Leader.',
      });
      return;
    }
    const activeNom = getActiveNominationOffice(gameState);
    if (activeNom !== null && activeNom !== targetOffice) {
      const activeTitle = getOfficeTitle(activeNom, gameState.route);
      setBlockedRunAlert({
        title: `Already Nominated for ${activeTitle}`,
        message: `You can only contest one election office at a time. Withdraw from or finish your ${activeTitle} election before contesting ${officeTitle}.`,
      });
      return;
    }
    if (gameState.job === null && targetOffice >= 3) {
      const mpGate = canContestParliamentSeat(gameState);
      if (!mpGate.allowed) {
        setBlockedRunAlert({
          title: `Cannot Run for ${officeTitle}`,
          message: mpGate.message,
        });
      }
    } else if (
      gameState.job === null &&
      gameState.primaryBlockedOffice === targetOffice &&
      gameState.playerPartyId !== 'IND'
    ) {
      setBlockedRunAlert({
        title: `Blocked From ${gameState.playerPartyId} Ticket`,
        message:
          'You lost or were disqualified from this year’s party primary. Wait until next year, switch parties, or run as an Independent.',
      });
    }

    setGameState((prev) => {
      if (!prev) return prev;
      if (prev.job !== null) {
        return {
          ...prev,
          activeModal: {
            type: 'resign_to_run',
            targetOffice,
            jobTitle: prev.job.title,
          },
        };
      }
      if (targetOffice >= 3) {
        const mpGate = canContestParliamentSeat(prev);
        if (!mpGate.allowed) {
          return {
            ...prev,
            logs: [
              {
                id: `log_mpgate_${Date.now()}`,
                age: prev.age,
                year: prev.year,
                category: 'career' as const,
                headline: 'Blocked: Party Structure Position Required for Parliament',
                detail: mpGate.message,
              },
              ...prev.logs,
            ].slice(0, 80),
          };
        }
      }
      if (prev.primaryBlockedOffice === targetOffice && prev.playerPartyId !== 'IND') {
        return {
          ...prev,
          logs: [
            {
              id: `log_blk_${Date.now()}`,
              age: prev.age,
              year: prev.year,
              category: 'career' as const,
              headline: `Blocked From ${prev.playerPartyId} Ticket This Cycle`,
              detail:
                'You lost or were disqualified from this year’s party primary. Wait until next year, switch parties, or run as an Independent.',
            },
            ...prev.logs,
          ].slice(0, 80),
        };
      }
      if (shouldTriggerPrimary(prev, targetOffice)) {
        const syncedRivals = syncRivalsForTier(prev.rivals, prev.playerPartyId, targetOffice, Math.random, {
          homeWard: prev.homeWard,
          homeVillage: prev.homeVillage,
          ministry: prev.ministry,
          playerPartyRole: prev.playerPartyRole,
        });
        const refreshed = { ...prev, enteredPolitics: true, rivals: syncedRivals };
        return launchSeatPrimary(refreshed, targetOffice);
      }
      const genGate = canEnterGeneralElectionNow(prev, targetOffice);
      if (!genGate.allowed) {
        return {
          ...prev,
          logs: [
            {
              id: `log_gegate_${Date.now()}`,
              age: prev.age,
              year: prev.year,
              category: 'career' as const,
              headline: `Awaiting General Election (${genGate.status.nextYear})`,
              detail: genGate.reason ?? genGate.status.label,
            },
            ...prev.logs,
          ].slice(0, 80),
        };
      }
      const syncedRivals = syncRivalsForTier(prev.rivals, prev.playerPartyId, targetOffice, Math.random, {
        homeWard: prev.homeWard,
        homeVillage: prev.homeVillage,
        ministry: prev.ministry,
        playerPartyRole: prev.playerPartyRole,
      });
      const tierToUnlock = resolveCampaignTierForOffice(targetOffice);
      const refreshed = startCampaignForTier(
        {
          ...prev,
          enteredPolitics: true,
          rivals: syncedRivals,
          ...(prev.playerPartyId === 'IND'
            ? { activeContestedOffice: officeIdToContestedTier(targetOffice) }
            : {}),
        },
        tierToUnlock
      ).state;
      const preview = createElectionPreview(refreshed, targetOffice);
      return { ...refreshed, activeModal: { type: 'election', preview } };
    });
  };

  const handleJoinPolitics = () => {
    setGameState((prev) => {
      if (!prev) return prev;
      if (prev.job !== null) {
        return {
          ...prev,
          activeModal: {
            type: 'resign_to_run',
            targetOffice: 0,
            jobTitle: prev.job.title,
          },
        };
      }
      const networkBonus = !prev.enteredPolitics
        ? getWorkContactPoliticalBonus(prev)
        : { backingBonus: 0, influenceBonus: 0, contactCount: 0 };
      const bonusNote =
        networkBonus.contactCount > 0
          ? ` Career network (${networkBonus.contactCount} contacts) added +${networkBonus.backingBonus}% Backing & +${networkBonus.influenceBonus} Influence!`
          : '';
      return {
        ...prev,
        enteredPolitics: true,
        activeContestedOffice: prev.primaryNominationSeat
          ? officeIdToContestedTier(prev.primaryNominationSeat.office)
          : null,
        influence: Math.min(100, prev.influence + networkBonus.influenceBonus),
        stats: {
          ...prev.stats,
          loyalty: Math.min(100, prev.stats.loyalty + networkBonus.backingBonus),
        },
        logs: [
          {
            id: `log_join_${Date.now()}`,
            age: prev.age,
            year: prev.year,
            category: 'career' as const,
            headline: `Entered Politics With ${prev.playerPartyId}`,
            detail:
              'Stepped out of ordinary civilian life into the political arena. Your businesses remain open.' +
              bonusNote,
          },
          ...prev.logs,
        ].slice(0, 80),
      };
    });
  };

  const handleResignPolitics = () => {
    setGameState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        activeModal: {
          type: 'resign_from_politics',
          pendingJobId: '',
          officeTitle:
            prev.office >= 1
              ? resolvePlayerOfficeTitle(prev)
              : 'Active Politics',
        },
      };
    });
  };

  const handleAction = (actionId: ActionId) => {
    setGameState((prev) => (prev ? performAction(prev, actionId) : prev));
  };

  const leftTabs: { id: TabId; label: string; icon: typeof Landmark }[] = [
    { id: 'politics', label: 'Politics', icon: Landmark },
    { id: 'actions', label: 'Life', icon: Activity },
    { id: 'military', label: 'Military', icon: Shield },
  ];

  const rightTabs: { id: TabId; label: string; icon: typeof Landmark }[] = [
    { id: 'network', label: 'Allies', icon: HeartHandshake },
    { id: 'phone', label: 'Phone', icon: Smartphone },
    { id: 'state', label: 'Districts', icon: Globe2 },
  ];

  const handleOpenFeedOverlay = (overlay: FeedOverlay) => {
    setFeedOverlay(overlay);
    if (overlay === 'chronicle') {
      setGameState((prev) => (prev ? { ...prev, unreadChronicle: 0 } : prev));
    } else if (overlay === 'whatsapp') {
      setGameState((prev) => (prev ? { ...prev, unreadWhatsApp: 0 } : prev));
    }
  };

  const handleApplyJobGate = (jobId: string) => {
    setGameState((prev) => {
      if (!prev) return prev;
      if (prev.office >= 1 || prev.isPartyLeader) {
        return {
          ...prev,
          activeModal: {
            type: 'resign_from_politics',
            pendingJobId: jobId,
            officeTitle: resolvePlayerOfficeTitle(prev),
          },
        };
      }
      return applyForJob(prev, jobId);
    });
  };

  const renderNavButton = (tab: {
    id: TabId;
    label: string;
    icon: typeof Landmark;
  }) => {
    const Icon = tab.icon;
    const isActive = activeTab === tab.id && feedOverlay === 'none';
    return (
      <button
        key={tab.id}
        type="button"
        data-testid={`nav-tab-${tab.id}`}
        onClick={() => {
          setActiveTab(tab.id);
          setFeedOverlay('none');
        }}
        className={`btn-civic flex min-w-0 flex-col items-center justify-center px-0.5 py-1.5 text-[9px] sm:text-[10px] font-extrabold transition-colors min-h-[54px] ${
          isActive
            ? 'text-[#15803D] bg-emerald-50/90 border-t-2 border-[#15803D]'
            : 'text-slate-500 hover:text-[#1E293B]'
        }`}
      >
        <Icon className="h-4 w-4 mb-0.5 shrink-0" />
        <span className="truncate max-w-full">{tab.label}</span>
      </button>
    );
  };

  return (
    <div className="civic-canvas-bg flex min-h-dvh w-full items-center justify-center sm:p-4">
      {/* Bright Civic Mobile-First Phone Frame */}
      <div className="relative flex h-dvh w-full flex-col overflow-hidden bg-[#FAFAF9] sm:h-[830px] sm:max-h-[93dvh] sm:max-w-[440px] sm:rounded-[30px] sm:border-2 sm:border-[#15803D]/25 sm:shadow-[0_24px_70px_-15px_rgba(21,128,61,0.3)]">
        {!gameState ? (
          <TitleScreen onStart={handleStartGame} />
        ) : (
          <>
            <HeaderHUD
              state={gameState}
              onOpenSaveMenu={() =>
                setGameState((prev) =>
                  prev ? { ...prev, activeModal: { type: 'save_menu' } } : prev
                )
              }
            />

            <LifeLogFeed
              logs={gameState.logs}
              rumors={gameState.rumors}
              chronicleArticles={gameState.chronicleArticles ?? []}
              pressTies={gameState.pressTies ?? 22}
              editorBribedYears={gameState.editorBribedYears ?? 0}
              bankBalance={gameState.bankBalance}
              year={gameState.year}
              halfYear={gameState.halfYear}
              generation={gameState.generation}
              countryName={gameState.country.name}
              unreadChronicle={gameState.unreadChronicle ?? 0}
              unreadWhatsApp={gameState.unreadWhatsApp ?? 0}
              activeOverlay={feedOverlay}
              onOpenOverlay={handleOpenFeedOverlay}
              onBribeEditor={() =>
                setGameState((prev) => {
                  if (!prev) return prev;
                  const res = bribeChronicleEditor(prev);
                  return res.ok ? res.state : prev;
                })
              }
            />

            {feedOverlay === 'none' && (
              <main
                ref={mainRef}
                className="flex-1 overflow-y-auto bg-[#FAFAF9] pb-10 thin-scroll"
              >
                {activeTab === 'politics' && (
                  <PoliticsTab
                    state={gameState}
                    onSwitchParty={(pid) =>
                      setGameState((prev) => (prev ? switchParty(prev, pid) : prev))
                    }
                    onOpenCoalitionModal={() =>
                      setGameState((prev) => (prev ? openCoalitionModal(prev) : prev))
                    }
                    onOpenRegisterPartyModal={() =>
                      setGameState((prev) =>
                        prev
                          ? { ...prev, activeModal: { type: 'register_party' } }
                          : prev
                      )
                    }
                    onRunForOffice={handleRunForOffice}
                    onStepDown={() =>
                      setGameState((prev) =>
                        prev ? stepDownAndRetire(prev) : prev
                      )
                    }
                    onAction={handleAction}
                    onMinistryDuty={(mode) =>
                      setGameState((prev) =>
                        prev ? performMinistryDuty(prev, mode) : prev
                      )
                    }
                    onSetWage={(wage) =>
                      setGameState((prev) =>
                        prev ? setMinimumWagePolicy(prev, wage) : prev
                      )
                    }
                    onSetAllowance={(tier) =>
                      setGameState((prev) =>
                        prev ? setSchoolAllowancePolicy(prev, tier) : prev
                      )
                    }
                    onProposeBill={(billId) =>
                      setGameState((prev) =>
                        prev ? proposeParliamentaryBill(prev, billId) : prev
                      )
                    }
                    onLaunchNoConfidence={() =>
                      setGameState((prev) =>
                        prev ? launchNoConfidenceMotion(prev) : prev
                      )
                    }
                    onAllocatePartyFunds={(tier) =>
                      setGameState((prev) =>
                        prev ? allocatePartyCampaignFunds(prev, tier) : prev
                      )
                    }
                    onOrderMilitaryEscort={() =>
                      setGameState((prev) =>
                        prev ? orderMilitaryEscort(prev) : prev
                      )
                    }
                    onPerformDuty={(dutyId) =>
                      setGameState((prev) =>
                        prev ? performOfficeDuty(prev, dutyId) : prev
                      )
                    }
                    onCounterRival={(rivalId, mode) =>
                      setGameState((prev) =>
                        prev ? counterRival(prev, rivalId, mode) : prev
                      )
                    }
                    onOpenPersonnelModal={() => setPersonnelOpen(true)}
                    onDraftTeamMember={(npcId) =>
                      setGameState((prev) =>
                        prev ? draftElectionTeamMember(prev, npcId) : prev
                      )
                    }
                    onPoachMp={(npcId) =>
                      setGameState((prev) =>
                        prev ? poachMpForParty(prev, npcId) : prev
                      )
                    }
                    onManageSecurityApparatus={(act) =>
                      setGameState((prev) =>
                        prev ? manageSecurityApparatus(prev, act) : prev
                      )
                    }
                    onResignPolitics={handleResignPolitics}
                    onUpdateState={(next) => setGameState(next)}
                    navRequest={politicsNavRequest}
                  />
                )}

                {activeTab === 'actions' && (
                  <ActionsTab
                    state={gameState}
                    onAction={handleAction}
                    onBuyBusiness={(id) =>
                      setGameState((prev) =>
                        prev ? buyOrUpgradeBusiness(prev, id) : prev
                      )
                    }
                    onDefectToRuling={() =>
                      setGameState((prev) =>
                        prev ? switchRoute(prev, 'ruling') : prev
                      )
                    }
                    onAttendKgotla={() =>
                      setGameState((prev) =>
                        prev ? attendKgotlaTownHall(prev) : prev
                      )
                    }
                    onDonateVillage={(tier) =>
                      setGameState((prev) =>
                        prev ? donateToHomeVillage(prev, tier) : prev
                      )
                    }
                    onOpenInvestorMeeting={() =>
                      setGameState((prev) =>
                        prev ? openInvestorMeeting(prev) : prev
                      )
                    }
                    onOpenPressConference={() =>
                      setGameState((prev) =>
                        prev ? openPressConference(prev) : prev
                      )
                    }
                    onOpenCoalitionModal={() =>
                      setGameState((prev) => (prev ? openCoalitionModal(prev) : prev))
                    }
                    onOpenForeignBackers={() =>
                      setGameState((prev) =>
                        prev
                          ? { ...prev, activeModal: { type: 'foreign_backers' } }
                          : prev
                      )
                    }
                    onOpenRebelHQ={() =>
                      setGameState((prev) =>
                        prev ? { ...prev, activeModal: { type: 'rebel_hq' } } : prev
                      )
                    }
                    onOpenBankLoan={() =>
                      setGameState((prev) =>
                        prev ? { ...prev, activeModal: { type: 'bank_loan' } } : prev
                      )
                    }
                    onSetCitizenPath={(path) =>
                      setGameState((prev) => (prev ? setCitizenPath(prev, path) : prev))
                    }
                    onEnrollUniversity={(field) =>
                      setGameState((prev) => (prev ? enrollInUniversity(prev, field) : prev))
                    }
                    onApplyJob={handleApplyJobGate}
                    onCommitCrime={(crimeType) =>
                      setGameState((prev) => (prev ? commitCrimeAction(prev, crimeType) : prev))
                    }
                    onOpenMutiDoctor={() =>
                      setGameState((prev) =>
                        prev ? { ...prev, activeModal: { type: 'muti_doctor' } } : prev
                      )
                    }
                    onJoinPolitics={handleJoinPolitics}
                    onResignPolitics={handleResignPolitics}
                    onUpdateState={(next) => setGameState(next)}
                    navRequest={lifeNavRequest}
                    onOpenMilitaryTab={() => {
                      setActiveTab('military');
                      setFeedOverlay('none');
                    }}
                  />
                )}

                {activeTab === 'military' && (
                  <MilitaryTab
                    state={gameState}
                    onUpdateState={(next) => setGameState(next)}
                    onGoToVacancies={() => {
                      setActiveTab('actions');
                      setFeedOverlay('none');
                      setLifeNavRequest({ tab: 'vacancies', nonce: Date.now() });
                    }}
                    onGoToPolitics={() => {
                      setActiveTab('politics');
                      setFeedOverlay('none');
                    }}
                  />
                )}

                {activeTab === 'network' && (
                  <NetworkTab
                    state={gameState}
                    onUpdateState={(next) => setGameState(next)}
                    onOpenPhoneTab={() => {
                      setActiveTab('phone');
                      setFeedOverlay('none');
                    }}
                    onGiftAlly={(id, gift) =>
                      setGameState((prev) =>
                        prev ? bribeOrGiftNpc(prev, id, gift) : prev
                      )
                    }
                    onBuyLifestyleAsset={(assetId) =>
                      setGameState((prev) =>
                        prev ? buyLifestyleAsset(prev, assetId) : prev
                      )
                    }
                    onUpgradePersonalSecurity={(tier) =>
                      setGameState((prev) =>
                        prev ? upgradePersonalSecurity(prev, tier) : prev
                      )
                    }
                    onToggleStateGuardBeefUp={() =>
                      setGameState((prev) =>
                        prev ? toggleStateGuardBeefUp(prev) : prev
                      )
                    }
                    onBuyNpcIntel={(npcId) =>
                      setGameState((prev) =>
                        prev ? buyNpcIntel(prev, npcId) : prev
                      )
                    }
                    onBribeNpcToDefect={(npcId) =>
                      setGameState((prev) =>
                        prev ? bribeNpcToDefect(prev, npcId) : prev
                      )
                    }
                    onOpenPersonnelModal={() => setPersonnelOpen(true)}
                    onMarry={() =>
                      setGameState((prev) => (prev ? marrySpouse(prev) : prev))
                    }
                    onHaveChild={() =>
                      setGameState((prev) => (prev ? haveChild(prev) : prev))
                    }
                    onStartAffair={() =>
                      setGameState((prev) => (prev ? startAffair(prev) : prev))
                    }
                    onDesignateHeir={(childId) =>
                      setGameState((prev) =>
                        prev ? designateHeir(prev, childId) : prev
                      )
                    }
                  />
                )}

                {activeTab === 'phone' && (
                  <PhoneTab
                    state={gameState}
                    onUpdateState={(next) => setGameState(next)}
                    onGoToPeople={() => {
                      setActiveTab('network');
                      setFeedOverlay('none');
                    }}
                  />
                )}

                {activeTab === 'state' && (
                  <StateTab
                    state={gameState}
                    navRequest={stateNavRequest}
                    onCampaignSettlement={(id) =>
                      setGameState((prev) =>
                        prev ? campaignInSettlement(prev, id) : prev
                      )
                    }
                    onInvestSettlement={(id) =>
                      setGameState((prev) =>
                        prev ? investInSettlement(prev, id) : prev
                      )
                    }
                    onActOnWard={(wardId, mode) =>
                      setGameState((prev) =>
                        prev ? actOnWard(prev, wardId, mode) : prev
                      )
                    }
                    onEconomyAction={(act) =>
                      setGameState((prev) =>
                        prev ? performEconomyAction(prev, act) : prev
                      )
                    }
                    onProposeTaxChange={(tier) =>
                      setGameState((prev) =>
                        prev ? proposeTaxChange(prev, tier) : prev
                      )
                    }
                    onPayOffDebt={(amt) =>
                      setGameState((prev) =>
                        prev ? payOffNationalDebt(prev, amt) : prev
                      )
                    }
                    onManageSecurityApparatus={(act) =>
                      setGameState((prev) =>
                        prev ? manageSecurityApparatus(prev, act) : prev
                      )
                    }
                    onOpenPersonnelModal={() => setPersonnelOpen(true)}
                    onOpenBudget={(reneg) =>
                      setGameState((prev) =>
                        prev ? openNationalBudgetModal(prev, reneg) : prev
                      )
                    }
                    onUpdateState={(next) => setGameState(next)}
                  />
                )}
              </main>
            )}

            {/* Bottom Navigation Bar with Centered Glowing Gold "+ Age Up" FAB */}
            <nav
              aria-label="Primary Tabs and Age Up"
              className="relative grid shrink-0 grid-cols-7 items-end border-t border-slate-200 bg-white shadow-[0_-4px_16px_rgba(15,23,42,0.06)]"
            >
              {leftTabs.map(renderNavButton)}

              {/* Center Elevated Glowing Golden-Yellow + Age Up FAB */}
              <div className="relative flex flex-col items-center justify-end pb-1.5">
                <button
                  type="button"
                  onClick={handleAdvanceTime}
                  disabled={gameState.activeModal.type !== 'none'}
                  aria-label="Advance 6 Months"
                  className="btn-civic fab-gold-glow -mt-4 sm:-mt-5 flex h-12 w-12 sm:h-14 sm:w-14 flex-col items-center justify-center rounded-full border-2 border-[#1E293B] bg-gradient-to-b from-[#FACC15] to-[#EAB308] text-[#1E293B] hover:brightness-105 disabled:opacity-50"
                >
                  <CalendarPlus className="h-5 w-5" />
                  <span className="text-[9px] font-extrabold leading-none mt-0.5">
                    +6 Mo
                  </span>
                </button>
                <span className="mt-0.5 text-[9px] font-extrabold text-[#15803D] whitespace-nowrap">
                  {gameState.halfYear === 0 ? 'To H2' : 'Next Yr'}
                </span>
              </div>

              {rightTabs.map(renderNavButton)}
            </nav>

            <PersonnelModal
              open={personnelOpen}
              state={gameState}
              onClose={() => setPersonnelOpen(false)}
              onGiftNpc={(npcId, gift) =>
                setGameState((prev) =>
                  prev ? bribeOrGiftNpc(prev, npcId, gift) : prev
                )
              }
              onInvestigateNpc={(npcId) =>
                setGameState((prev) =>
                  prev ? investigateNpc(prev, npcId) : prev
                )
              }
              onAppointNpc={(npcId, portfolio) =>
                setGameState((prev) =>
                  prev ? appointNpcToPortfolio(prev, npcId, portfolio) : prev
                )
              }
              onFireNpc={(npcId) =>
                setGameState((prev) => (prev ? fireNpc(prev, npcId) : prev))
              }
              onKillNpc={(npcId) =>
                setGameState((prev) =>
                  prev ? extrajudicialKillNpc(prev, npcId) : prev
                )
              }
              onBuyNpcIntel={(npcId) =>
                setGameState((prev) =>
                  prev ? buyNpcIntel(prev, npcId) : prev
                )
              }
              onBribeNpcToDefect={(npcId) =>
                setGameState((prev) =>
                  prev ? bribeNpcToDefect(prev, npcId) : prev
                )
              }
            />

            <GameModals
              state={gameState}
              onCloseModal={() =>
                setGameState((prev) =>
                  prev ? { ...prev, activeModal: { type: 'none' } } : prev
                )
              }
              onResolveElection={(tactic) =>
                setGameState((prev) => {
                  if (!prev || prev.activeModal.type !== 'election') return prev;
                  return resolveElection(prev, prev.activeModal.preview, tactic);
                })
              }
              onResolveDilemma={(dilemmaId, choiceId) =>
                setGameState((prev) =>
                  prev ? resolveDilemma(prev, dilemmaId, choiceId) : prev
                )
              }
              onResolveAffair={(choice) =>
                setGameState((prev) =>
                  prev ? resolveAffairConfrontation(prev, choice) : prev
                )
              }
              onResolveCrackdown={(choice) =>
                setGameState((prev) =>
                  prev ? resolveCrackdown(prev, choice) : prev
                )
              }
              onResolveCoup={(choice) =>
                setGameState((prev) => {
                  if (!prev || prev.activeModal.type !== 'coup') return prev;
                  return resolveCoup(prev, choice, prev.activeModal.generalName);
                })
              }
              onResolveTransfer={(decision, formerPres) =>
                setGameState((prev) =>
                  prev ? resolveTransferOfPower(prev, decision, formerPres) : prev
                )
              }
              onResolveParliamentBill={(tactic) =>
                setGameState((prev) => {
                  if (!prev || prev.activeModal.type !== 'parliament_vote') {
                    return prev;
                  }
                  return resolveParliamentaryVote(prev, prev.activeModal.bill, tactic);
                })
              }
              onResolveNoConfidence={(choice) =>
                setGameState((prev) => {
                  if (!prev || prev.activeModal.type !== 'no_confidence') {
                    return prev;
                  }
                  return resolveNoConfidenceMotion(
                    prev,
                    prev.activeModal.motion,
                    choice
                  );
                })
              }
              onResolveInvestor={(choice) =>
                setGameState((prev) => {
                  if (!prev || prev.activeModal.type !== 'investor_meeting') {
                    return prev;
                  }
                  return resolveInvestorMeeting(
                    prev,
                    prev.activeModal.offer,
                    choice
                  );
                })
              }
              onResolvePressConference={(scenario, choice) =>
                setGameState((prev) =>
                  prev ? resolvePressConference(prev, scenario, choice) : prev
                )
              }
              onResolveOppositionArrest={(choice) =>
                setGameState((prev) =>
                  prev ? resolveOppositionArrest(prev, choice) : prev
                )
              }
              onResolveElectionRigging={(challenge, choice) =>
                setGameState((prev) =>
                  prev
                    ? resolveElectionRiggingChallenge(prev, challenge, choice)
                    : prev
                )
              }
              onResolvePlotRumour={(plotterId, choice) =>
                setGameState((prev) =>
                  prev ? resolvePlotRumour(prev, plotterId, choice) : prev
                )
              }
              onResolveBlackmail={(demand, choice) =>
                setGameState((prev) =>
                  prev ? resolveBlackmail(prev, demand, choice) : prev
                )
              }
              onResolveSovereignDefault={(choice) =>
                setGameState((prev) =>
                  prev ? resolveSovereignDefault(prev, choice) : prev
                )
              }
              onResolveByElection={(seatName, outgoingName, cost, choice) =>
                setGameState((prev) =>
                  prev
                    ? resolveByElection(prev, seatName, outgoingName, cost, choice)
                    : prev
                )
              }
              onManualSave={handleManualSave}
              onResetGame={handleResetGame}
              onContinueAsHeir={() =>
                setGameState((prev) => (prev ? continueAsHeir(prev) : prev))
              }
            />

            <BudgetModal
              state={gameState}
              onCloseModal={() =>
                setGameState((prev) =>
                  prev ? { ...prev, activeModal: { type: 'none' } } : prev
                )
              }
              onSubmitBudget={(alloc, isReneg) =>
                setGameState((prev) =>
                  prev ? submitNationalBudget(prev, alloc, isReneg) : prev
                )
              }
              onResolveBudgetVote={(vote, tactic) =>
                setGameState((prev) =>
                  prev ? resolveBudgetVote(prev, vote, tactic) : prev
                )
              }
            />

            <SpecialModals
              state={gameState}
              onCloseModal={() =>
                setGameState((prev) =>
                  prev ? { ...prev, activeModal: { type: 'none' } } : prev
                )
              }
              onResolveCoalition={(dealId) =>
                setGameState((prev) =>
                  prev ? resolveCoalitionDeal(prev, dealId) : prev
                )
              }
              onRegisterParty={(params) =>
                setGameState((prev) =>
                  prev ? registerBreakawayParty(prev, params) : prev
                )
              }
              onRebelOp={(op) =>
                setGameState((prev) =>
                  prev ? performRebelOp(prev, op) : prev
                )
              }
              onRebelSecurityUpgrade={(act) =>
                setGameState((prev) =>
                  prev ? performRebelSecurityUpgrade(prev, act) : prev
                )
              }
              onSeekForeignFunding={(backerId) =>
                setGameState((prev) =>
                  prev ? seekForeignFunding(prev, backerId) : prev
                )
              }
              onResolveForeignLeak={(leak, choice) =>
                setGameState((prev) =>
                  prev ? resolveForeignLeak(prev, leak, choice) : prev
                )
              }
            />

            {gameState.activeModal.type === 'bank_loan' && (
              <BankLoanModal
                state={gameState}
                onClose={() =>
                  setGameState((prev) =>
                    prev ? { ...prev, activeModal: { type: 'none' } } : prev
                  )
                }
                onUpdateState={(next) => setGameState(next)}
              />
            )}

            {gameState.activeModal.type === 'resign_to_run' && (
              <div
                role="dialog"
                aria-modal="true"
                aria-label="Resign Before Entering Politics"
                className="absolute inset-0 z-50 flex items-center justify-center bg-[#1E293B]/75 p-4"
              >
                <div className="w-full max-w-sm rounded-2xl border-2 border-[#15803D] bg-[#FAFAF9] p-4 text-[#1E293B] shadow-2xl space-y-3">
                  <div className="text-[10px] font-extrabold tracking-widest text-rose-700 uppercase">
                    Civilian Employment Conflict
                  </div>
                  <h2 className="font-display text-lg font-bold text-[#1E293B]">
                    Resign From Your Job First
                  </h2>
                  <p className="text-xs leading-relaxed text-slate-700">
                    You must resign from your job (<strong>{gameState.activeModal.jobTitle}</strong>) before entering politics. Your businesses will stay open.
                  </p>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        setGameState((prev) =>
                          prev ? { ...prev, activeModal: { type: 'none' } } : prev
                        )
                      }
                      className="btn-civic rounded-xl border border-slate-300 bg-white py-2.5 text-xs font-extrabold text-slate-700 hover:bg-slate-100"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setGameState((prev) => {
                          if (!prev || prev.activeModal.type !== 'resign_to_run') return prev;
                          const targetOffice = prev.activeModal.targetOffice;
                          const resigned = { ...resignFromJob(prev), enteredPolitics: true };
                          if (targetOffice === 0 || targetOffice > 3) {
                            return { ...resigned, activeModal: { type: 'none' } };
                          }
                          if (shouldTriggerPrimary(resigned, targetOffice)) {
                            return launchSeatPrimary(resigned, targetOffice);
                          }
                          const genGate = canEnterGeneralElectionNow(resigned, targetOffice);
                          if (!genGate.allowed) {
                            return {
                              ...resigned,
                              activeModal: { type: 'none' },
                              logs: [
                                {
                                  id: `log_gegate_${Date.now()}`,
                                  age: resigned.age,
                                  year: resigned.year,
                                  category: 'career' as const,
                                  headline: `Awaiting General Election (${genGate.status.nextYear})`,
                                  detail: genGate.reason ?? genGate.status.label,
                                },
                                ...resigned.logs,
                              ].slice(0, 80),
                            };
                          }
                          const nextResigned =
                            resigned.playerPartyId === 'IND'
                              ? { ...resigned, activeContestedOffice: officeIdToContestedTier(targetOffice) }
                              : resigned;
                          const preview = createElectionPreview(nextResigned, targetOffice);
                          return {
                            ...nextResigned,
                            activeModal: { type: 'election', preview },
                          };
                        })
                      }
                      className="btn-civic rounded-xl border border-[#1E293B] bg-[#FACC15] py-2.5 text-xs font-extrabold text-[#1E293B] hover:brightness-105"
                    >
                      Resign &amp; Enter Politics
                    </button>
                  </div>
                </div>
              </div>
            )}

            {gameState.activeModal.type === 'resign_from_politics' && (
              <div
                role="dialog"
                aria-modal="true"
                aria-label="Resign From Politics to Return to Work"
                className="absolute inset-0 z-50 flex items-center justify-center bg-[#1E293B]/75 p-4"
              >
                <div className="w-full max-w-sm rounded-2xl border-2 border-[#15803D] bg-[#FAFAF9] p-4 text-[#1E293B] shadow-2xl space-y-3">
                  <div className="text-[10px] font-extrabold tracking-widest text-rose-700 uppercase">
                    Political Office Conflict
                  </div>
                  <h2 className="font-display text-lg font-bold text-[#1E293B]">
                    Resign From Politics First
                  </h2>
                  <p className="text-xs leading-relaxed text-slate-700">
                    You must resign from <strong>{gameState.activeModal.officeTitle}</strong> before returning to civilian employment. Your businesses and personal assets will remain yours.
                    {gameState.office === 6 && gameState.sealedIndictments > 0 && (
                      <span className="mt-1 block font-bold text-rose-700">
                        Warning: Leaving the Presidency will unseal {gameState.sealedIndictments} dormant indictment(s)!
                      </span>
                    )}
                  </p>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        setGameState((prev) =>
                          prev ? { ...prev, activeModal: { type: 'none' } } : prev
                        )
                      }
                      className="btn-civic rounded-xl border border-slate-300 bg-white py-2.5 text-xs font-extrabold text-slate-700 hover:bg-slate-100"
                    >
                      Stay in Office
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setGameState((prev) => {
                          if (!prev || prev.activeModal.type !== 'resign_from_politics') return prev;
                          const jobId = prev.activeModal.pendingJobId || null;
                          return {
                            ...resignFromPolitics(prev, jobId),
                            activeModal: { type: 'none' },
                          };
                        })
                      }
                      className="btn-civic rounded-xl border border-[#1E293B] bg-[#FACC15] py-2.5 text-xs font-extrabold text-[#1E293B] hover:brightness-105"
                    >
                      {gameState.activeModal.pendingJobId ? 'Resign & Take Job' : 'Resign & Return'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {blockedRunAlert && (
              <div
                role="alertdialog"
                aria-modal="true"
                aria-label={blockedRunAlert.title}
                data-testid="office-run-alert-modal"
                className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E293B]/75 p-4"
              >
                <div className="w-full max-w-sm rounded-2xl border-2 border-rose-500 bg-[#FAFAF9] p-4 text-[#1E293B] shadow-2xl space-y-3">
                  <div className="text-[10.5px] font-extrabold tracking-widest text-rose-700 uppercase">
                    Requirements Lacking
                  </div>
                  <h2 className="font-display text-base font-bold text-[#1E293B]">
                    {blockedRunAlert.title}
                  </h2>
                  <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-bold leading-relaxed text-rose-900">
                    {blockedRunAlert.message}
                  </div>
                  <button
                    type="button"
                    onClick={() => setBlockedRunAlert(null)}
                    className="btn-civic w-full rounded-xl border border-[#1E293B] bg-[#FACC15] py-2.5 text-xs font-extrabold text-[#1E293B] hover:brightness-105"
                  >
                    Got It
                  </button>
                </div>
              </div>
            )}

            {gameState.activeModal.type === 'primary_election' && (
              <PrimaryElectionModal
                state={gameState}
                primary={gameState.activeModal.primary}
                onUpdateState={(next) => setGameState(next)}
                onProceedGeneral={() =>
                  setGameState((prev) => {
                    if (!prev || prev.activeModal.type !== 'primary_election') return prev;
                    const targetOffice = prev.activeModal.primary.targetOffice;
                    const genGate = canEnterGeneralElectionNow(prev, targetOffice);
                    if (!genGate.allowed) {
                      return {
                        ...prev,
                        activeModal: { type: 'none' },
                        logs: [
                          {
                            id: `log_gegate_${Date.now()}`,
                            age: prev.age,
                            year: prev.year,
                            category: 'career' as const,
                            headline: `Nomination Ticket Saved — Awaiting ${genGate.status.nextYear}`,
                            detail: genGate.reason ?? genGate.status.label,
                          },
                          ...prev.logs,
                        ].slice(0, 80),
                      };
                    }
                    const preview = createElectionPreview(prev, targetOffice);
                    return {
                      ...prev,
                      activeModal: { type: 'election', preview },
                    };
                  })
                }
                onRunIndependent={() =>
                  setGameState((prev) => {
                    if (!prev || prev.activeModal.type !== 'primary_election') return prev;
                    const targetOffice = prev.activeModal.primary.targetOffice;
                    const switched = {
                      ...switchParty(prev, 'IND'),
                      activeContestedOffice: null,
                      primaryBlockedOffice: null,
                      primaryWonForOffice: null,
                      primaryNominationSeat: null,
                    };
                    const genGate = canEnterGeneralElectionNow(switched, targetOffice);
                    if (!genGate.allowed) {
                      return {
                        ...switched,
                        activeModal: { type: 'none' },
                        logs: [
                          {
                            id: `log_gegate_${Date.now()}`,
                            age: switched.age,
                            year: switched.year,
                            category: 'career' as const,
                            headline: `Switched to Independent — Awaiting ${genGate.status.nextYear}`,
                            detail: genGate.reason ?? genGate.status.label,
                          },
                          ...switched.logs,
                        ].slice(0, 80),
                      };
                    }
                    const preview = createElectionPreview(switched, targetOffice);
                    return {
                      ...switched,
                      activeModal: { type: 'election', preview },
                    };
                  })
                }
                onDefectParty={(partyId) =>
                  setGameState((prev) => {
                    if (!prev) return prev;
                    const switched = switchParty(prev, partyId);
                    return {
                      ...switched,
                      activeContestedOffice: null,
                      primaryWonForOffice: null,
                      primaryNominationSeat: null,
                      primaryBlockedOffice: null,
                      activeModal: { type: 'none' },
                    };
                  })
                }
                onClose={() =>
                  setGameState((prev) =>
                    prev ? { ...prev, activeModal: { type: 'none' } } : prev
                  )
                }
              />
            )}

            {gameState.activeModal.type === 'muti_doctor' && (
              <TraditionalDoctorModal
                state={gameState}
                onClose={() =>
                  setGameState((prev) =>
                    prev ? { ...prev, activeModal: { type: 'none' } } : prev
                  )
                }
                onUpdateState={(next) => setGameState(next)}
              />
            )}

            {gameState.activeModal.type === 'national_milestone' && (
              <NationalMilestoneModal
                state={gameState}
                milestone={gameState.activeModal.milestone}
                onClose={() =>
                  setGameState((prev) =>
                    prev ? dismissNationalMilestoneModal(prev) : prev
                  )
                }
              />
            )}

            {gameState.activeModal.type === 'academy_exam' && (
              <AcademyExamModal
                state={gameState}
                exam={gameState.activeModal.exam}
                onUpdateState={(next) => setGameState(next)}
              />
            )}

            {gameState.activeModal.type === 'dialogue' && (
              <DialogueModal
                state={gameState}
                session={gameState.activeModal.session}
                onUpdateState={(next) => setGameState(next)}
              />
            )}

            <CrisisAndElectionModals
              state={gameState}
              onUpdateState={(next) => setGameState(next)}
              onGoToPrimaries={() => {
                setGameState((prev) =>
                  prev ? { ...prev, activeModal: { type: 'none' } } : prev
                );
                setFeedOverlay('none');
                setActiveTab('politics');
                setPoliticsNavRequest({
                  subTab: 'party_hq',
                  scrollToId: 'party-hq-primaries',
                  nonce: Date.now(),
                });
              }}
              onGoToCampaignTerritory={() => {
                setGameState((prev) =>
                  prev ? { ...prev, activeModal: { type: 'none' } } : prev
                );
                setFeedOverlay('none');
                setActiveTab('state');
                setStateNavRequest({
                  subTab: 'settlements',
                  nonce: Date.now(),
                });
              }}
            />

            <WorkplaceEventModal
              state={gameState}
              onUpdateState={(next) => setGameState(next)}
            />
          </>
        )}
      </div>
    </div>
  );
}
