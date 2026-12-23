export type RouteType = 'ruling' | 'opposition' | 'independent';

export type PartyId = 'BDP' | 'BNF' | 'BCP' | 'AP' | 'IND' | 'CUSTOM';

export type CustomPartyColor = 'emerald' | 'crimson' | 'cobalt' | 'gold' | 'purple';

export interface PartySpec {
  id: Exclude<PartyId, 'CUSTOM'>;
  shortName: string;
  fullName: string;
  stance: string;
  colorHex: string;
  badgeBg: string;
  badgeText: string;
  perk: string;
  drawback: string;
  startCash: number;
  startApproval: number;
  startIntegrity: number;
  startSmarts: number;
  startLoyalty: number;
}

export interface CustomPartyConfig {
  name: string;
  shortCode: string;
  color: CustomPartyColor;
  ideology: NpcIdeology;
  foundedYear: number;
  founderName?: string;
}

export interface BudgetAllocations {
  health: number;
  education: number;
  infrastructure: number;
  security: number;
  welfare: number;
  debt: number;
}

export interface BudgetPartyBreakdown {
  partyId: PartyId;
  name: string;
  seats: number;
  yesVotes: number;
  stance: string;
  colorHex: string;
}

export interface BudgetVoteState {
  allocations: BudgetAllocations;
  totalBudgetMillions: number;
  partyBreakdown: BudgetPartyBreakdown[];
  yesVotes: number;
  neededVotes: number;
  isRenegotiation: boolean;
}

export interface CoalitionDealOption {
  id: string;
  partnerParty: PartyId;
  partnerName: string;
  seatsAdded: number;
  conditionText: string;
  cabinetCost: string;
}

export interface CoalitionDealState {
  leadingParty: PartyId;
  currentSeats: number;
  neededSeats: number;
  options: CoalitionDealOption[];
}

export interface RebelState {
  active: boolean;
  strength: number; // 0-100
  loyalty: number; // 0-100
  sabotageCount: number;
  molesSuspected: boolean;
  undergroundFunds: number;
  efficiency: number; // 0-100 combat training/equipment
  campSecurity: number; // 0-100 hidden base & counter-intel
  bribedGeneral: boolean;
  bribedIntel: boolean;
  bribedBorder: boolean;
  discoveryRisk: number; // 0-100 annual raid risk
  annualUpkeep: number; // annual cash drain
}

export type CitizenPath = 'education' | 'business' | 'crime' | 'politics';

export type DegreeField =
  | 'teaching'
  | 'engineering'
  | 'law'
  | 'medicine'
  | 'military'
  | 'public_admin'
  | 'economics';

export type EducationLevel = 'diploma' | 'degree' | 'phd';

export type EducationFieldId =
  | 'law'
  | 'medicine'
  | 'economics'
  | 'finance'
  | 'engineering'
  | 'political_science'
  | 'agriculture'
  | 'education'
  | 'public_admin'
  | 'it';

export interface EarnedQualification {
  id: string;
  fieldId: EducationFieldId;
  fieldLabel: string;
  level: EducationLevel;
  title: string;
  completedYear: number;
}

export interface ActiveCourse {
  fieldId: EducationFieldId;
  fieldLabel: string;
  level: EducationLevel;
  title: string;
  yearsRemaining: number;
  totalYears: number;
  tuitionTotal: number;
  annualInstallment: number;
  paidViaLoan: boolean;
}

export type JobSectorId =
  | 'Government/Civil Service'
  | 'Mining'
  | 'Banking/Finance'
  | 'Engineering'
  | 'Healthcare'
  | 'Law'
  | 'Education'
  | 'Construction'
  | 'Media'
  | 'Retail'
  | 'Agriculture'
  | 'Security'
  | 'Tech';

export interface JobVacancy {
  id: string;
  title: string;
  employer: string;
  sector: JobSectorId;
  annualSalary: number;
  requiredLevel: 'none' | EducationLevel;
  preferredField: EducationFieldId | null;
  requiredExperienceYears: number;
  minSmarts: number;
  minAge: number;
  requiresCleanRecord: boolean;
  maxLevel: number;
  promotionRaise: number;
  description: string;
  forceBranch?: ForceBranch;
  commissioned?: boolean;
  forceRankIndex?: number;
}

export type CommunityDevKind = 'music_show' | 'food_medicine' | 'borehole_solar';

export type PartyMembershipStatus = 'none' | 'member';

export interface DegreeSpec {
  id: DegreeField;
  name: string;
  tuitionTotal: number;
  yearsRequired: number;
  smartsBonus: number;
  integrityBonus: number;
  credibilityHint: string;
}

export interface JobSpec {
  id: string;
  title: string;
  field: DegreeField | 'general';
  baseSalary: number;
  maxLevel: number;
  promotionRaise: number;
  requiresDegree: boolean;
  description: string;
}

export type WorkActionId =
  | 'work_hard'
  | 'cruise'
  | 'suck_up'
  | 'ask_raise'
  | 'upskill'
  | 'whistleblow'
  | 'skim_funds';

export interface WorkNetworkContact {
  id: string;
  name: string;
  roleTitle: string;
  kind: 'sponsor' | 'tender_insider' | 'party_elder';
  sector: JobSectorId;
  unlockedYear: number;
  perkSummary: string;
}

export type WorkplaceEventKind =
  | 'corrupt_invoice'
  | 'credit_theft'
  | 'workplace_strike'
  | 'patronage_pressure'
  | 'toxic_manager'
  | 'emergency_crunch';

export interface WorkplaceEventState {
  id: string;
  kind: WorkplaceEventKind;
  sector: JobSectorId;
  employer: string;
  title: string;
  description: string;
  choices: {
    id: string;
    label: string;
    hint: string;
  }[];
}

export interface CivilianJobState {
  id: string;
  title: string;
  employer?: string;
  sector?: JobSectorId;
  field: DegreeField | 'general';
  salary: number;
  level: number;
  years: number;
  maxLevel: number;
  performance: number; // 0-100
  bossApproval: number; // 0-100
  stress?: number; // 0-100
  coworkerRespect?: number; // 0-100
  salaryFrozen?: boolean;
  skimmedCount?: number;
  whistleblown?: boolean;
  forceBranch?: ForceBranch;
  commissioned?: boolean;
  forceRankIndex?: number;
}

export type CrimeType = 'fraud' | 'smuggling' | 'tender_rigging' | 'heist' | 'blackmail';

export interface CrimeSpec {
  id: CrimeType;
  name: string;
  minOffice: OfficeId;
  payoutMin: number;
  payoutMax: number;
  heatGain: number;
  caughtChance: number;
  recordLabel: string;
  description: string;
}

export type ForeignBackerId = 'western_ngo' | 'mining_tycoon' | 'rival_intel';

export interface ForeignLeakState {
  sourceLabel: string;
  amountExposed: number;
  penaltySummary: string;
}

export type TabId = 'politics' | 'actions' | 'military' | 'network' | 'state' | 'phone';

export type FeedOverlay = 'none' | 'chronicle' | 'whatsapp';

export type GrievanceCategory =
  | 'hardship'
  | 'service'
  | 'personal_favor'
  | 'job_request'
  | 'party_sponsorship'
  | 'bribe_offer';

export interface GrievanceItem {
  id: string;
  category: GrievanceCategory;
  senderName: string;
  location: string;
  title: string;
  description: string;
  cost: number;
  isScam: boolean;
  verified: boolean;
  resolved: boolean;
  outcomeNote?: string;
  isEmptyPromise?: boolean;
  spawnedYear: number;
  scope?: 'citizen' | 'ward' | 'mp' | 'minister' | 'national';
  targetPartyId?: PartyId;
  bribeAmount?: number;
}

export interface DistrictContest {
  id: string;
  name: string;
  region: string;
  seats: number;
  topNeed: string;
  support: Record<PartyId, number>; // 0-100 share weights
  endorsedNpcId: string | null;
  endorsedFunded: number;
  developmentPushed: boolean;
  lastRalliedYear: number;
}

export type PartyAssetKind =
  | 'sedan'
  | 'bakkie'
  | 'sound_truck'
  | 'bus'
  | 'regional_office'
  | 'rally_ground';

export interface PartyAssetsState {
  sedans: number;
  bakkies: number;
  soundTrucks: number;
  buses: number;
  headOffice: boolean;
  regionalOffices: number;
  rallyGrounds: number;
  partyDebt: number;
  partyTreasury: number;
  ralliesUsedThisHalf: number;
  manifestoPromises: ManifestoPromiseId[];
  partyMembersCount?: number;
  partyBranchesCount?: number;
}

export type PartyStructureRoleId =
  | 'additional_member'
  | 'youth_president'
  | 'womens_president'
  | 'elections_director'
  | 'treasurer'
  | 'elders_chair'
  | 'secretary_general'
  | 'chairman'
  | 'vice_president'
  | 'leader';

export interface PartyStructureSlot {
  role: PartyStructureRoleId;
  title: string;
  description: string;
  npcId: string | null;
  holderName: string;
  isPlayer: boolean;
  loyalty: number;
  smarts: number;
  integrity: number;
  popularity: number;
}

export type PartyRequestKind = 'cash_stipend' | 'campaign_bakkie' | 'rally_tents' | 'posters';

export interface PartyTreasuryRequest {
  id: string;
  requesterName: string;
  kind: PartyRequestKind;
  label: string;
  cost: number;
  loyaltyBonus: number;
  isPlayerRequest: boolean;
  status: 'pending' | 'approved' | 'denied';
  reason?: string;
  year: number;
}

export interface PrimaryCandidate {
  id: string;
  name: string;
  partyId?: PartyId;
  isPlayer: boolean;
  votes: number;
  strength: number;
  intraPartyFollowers?: number;
  partyStanding?: number;
  note: string;
}

export type PrimaryTactic =
  | 'door_to_door'
  | 'promise_projects'
  | 'treasurer_funding'
  | 'bribe_delegates'
  | 'wing_endorsement';

export interface PrimaryElectionState {
  targetOffice: OfficeId;
  targetRole?: PartyStructureRoleId;
  roleTitle?: string;
  kind?: 'office' | 'party_role';
  partyId?: PartyId;
  levelLabel?: 'Ward (Council)' | 'Constituency (Parliamentary)' | 'Elective Party Congress';
  wardLabel: string;
  areaPopulation?: number;
  partyMemberPool?: number;
  playerIntraPartyFollowers?: number;
  playerPartyStanding?: number;
  candidates: PrimaryCandidate[];
  playerSharePct: number;
  tacticsUsed: PrimaryTactic[];
  disqualified: boolean;
  finished: boolean;
  won: boolean;
  summary: string;
  trustPenaltyApplied?: number;
  incumbentName?: string;
  incumbentStrength?: number;
}

export interface PrimaryNominationSeat {
  office: OfficeId;
  partyId: PartyId;
  areaName: string;
  levelLabel: 'Ward (Council)' | 'Constituency (Parliamentary)';
  wonYear: number;
}

export type CampaignTier = 'vdc' | 'councillor' | 'mp' | 'national';
export type ContestedOfficeTier = 'vdc' | 'councillor' | 'mp';

export interface LocalPartyRival {
  id: string;
  name: string;
  partyId: Exclude<PartyId, 'IND' | 'CUSTOM'>;
  areaKind: 'ward' | 'village' | 'town';
  areaName: string;
  supportPct: number;
  sourcePersonId?: string;
  officeTier?: CampaignTier;
  roleLabel?: string;
  isPrimaryIncumbent?: boolean;
}

export type FlierTierId = 'none' | 'basic' | 'ward_blitz' | 'saturation';

export interface WardCampaignState {
  budgetSpent: number;
  carsDeployed: number;
  flierTier: FlierTierId;
  flierSpend: number;
  carSpend: number;
  lastAreaName: string;
  localRivals: LocalPartyRival[];
  activeCampaignTier?: CampaignTier;
}

export interface RankScopedNeed {
  id: string;
  scope: 'community' | 'ward' | 'constituency' | 'national';
  officeTier: CampaignTier;
  title: string;
  description: string;
  urgency: 1 | 2 | 3;
  costCash: number;
  costTreasuryM?: number;
  metricTag: string;
  rewardSummary: string;
  resolved: boolean;
  resolvedYear?: number;
}

export interface LeadershipSabotageState {
  active: boolean;
  offenderName: string;
  offenderRoleTitle: string;
  partyId: PartyId;
  challengedRoleTitle: string;
  yearsRemaining: number;
  endorsementsBlocked: boolean;
  backingPenaltyPct: number;
  lastIncident: string | null;
  startedYear: number;
}

export type ManifestoPromiseId =
  | 'free_uni'
  | 'lower_taxes'
  | 'rural_roads'
  | 'anti_corruption'
  | 'health_clinics'
  | 'youth_jobs';

export type MutiOptionId =
  | 'election_luck'
  | 'silence_rival'
  | 'coup_shield'
  | 'wealth_blessing'
  | 'tender_luck';

export interface MutiOutcome {
  optionId: MutiOptionId;
  title: string;
  cost: number;
  worked: boolean;
  scamUpsellOffered: boolean;
  upsellCost: number;
  exposed: boolean;
  summary: string;
}

export type OfficeId = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface OfficeSpec {
  id: OfficeId;
  rulingTitle: string;
  oppositionTitle: string;
  independentTitle: string;
  minAge: number;
  minTermYears: number;
  minApproval: number;
  minWardTrust: number;
  minCost: number;
  minBacking: number;
  minInfluence: number;
  minFollowing: number;
  minDeliveries: number;
  salary: number;
  description: string;
}

export type CitizenNeedCategory =
  | 'water'
  | 'medicine'
  | 'roads'
  | 'youth_jobs'
  | 'corruption'
  | 'teachers'
  | 'land'
  | 'food';

export interface OfficeDutySpec {
  id: string;
  minOffice: OfficeId;
  maxOffice: OfficeId;
  ministries?: MinistryId[];
  scopeLabel?: 'Village' | 'Ward' | 'Constituency' | 'Ministry' | 'National' | 'Global';
  title: string;
  subtitle: string;
  needTags: CitizenNeedCategory[];
  influenceGain: number;
  followingGain: number;
  wardTrustGain: number;
  approvalGain: number;
  integrityGain: number;
  loyaltyGain: number;
  smartsGain: number;
  costCash: number;
  costTreasuryM?: number;
}

export interface CitizenNeed {
  id: string;
  category: CitizenNeedCategory;
  locationLabel: string;
  complaintText: string;
  backlashText: string;
  resolvedHeadline: string;
  urgency: number; // 1-3
  yearsIgnored: number;
  resolved: boolean;
  spawnedYear: number;
}

export type RivalAlignment = 'inner' | 'outer';

export type RivalThreatType =
  | 'none'
  | 'smear'
  | 'poaching'
  | 'primary_challenge'
  | 'recall_drive'
  | 'sabotage';

export interface PoliticalRival {
  id: string;
  name: string;
  partyId: PartyId;
  alignment: RivalAlignment;
  roleTitle: string;
  power: number; // 0-100
  hostility: number; // 0-100
  activeThreat: RivalThreatType;
  lastAttackSummary: string;
  lastAttackYear: number;
}

export interface CountrySpec {
  id: string;
  name: string;
  flag: string;
  currency: string;
  initialGdp: number;
  initialTreasury: number;
  initialDebt: number;
}

export interface VillageOriginSpec {
  id: string;
  name: string;
  kind: 'Village' | 'Town';
  defaultWard: string;
  region: string;
}

export interface PlayerStats {
  approval: number; // 0-100
  integrity: number; // 0-100
  smarts: number; // 0-100
  loyalty: number; // 0-100 (Party / Coalition / Guard loyalty)
}

export type WeddingTierId = 'traditional' | 'classic' | 'royal';

export interface Spouse {
  name: string;
  occupation: string;
  loyalty: number;
  marriedYear: number;
  happiness?: number; // 0-100
  spouseNpcId?: string;
  weddingTier?: WeddingTierId;
  lastQualityTimeYear?: number;
  divorceRiskNotice?: string;
}

export interface Child {
  id: string;
  name: string;
  age: number;
  gender: 'Son' | 'Daughter';
  smarts: number;
  isHeir: boolean;
}

export interface Settlement {
  id: string;
  name: string;
  kind: 'Village' | 'Town';
  population: number;
  loyalists: number;
  opposition: number;
  development: number; // 0-100
  unemployment: number; // 0-100
}

export interface WardNode {
  id: string;
  name: string;
  loyaltyPct: number; // 0-100
  population: number;
  voters: number;
  mood: string;
  leaderBribed: boolean;
}

export type NpcIdeology =
  | 'Reformist'
  | 'Hardliner'
  | 'Populist'
  | 'Technocrat'
  | 'Opportunist';

export type NpcRole =
  | 'MP'
  | 'Minister'
  | 'General'
  | 'Intel'
  | 'Police'
  | 'Strategist'
  | 'Tycoon';

export type NpcMood = 'Loyal' | 'Neutral' | 'Ambivalent' | 'Bitter' | 'Plotting';

export type PortfolioSlot =
  | 'None'
  | 'Finance'
  | 'Defence'
  | 'HomeAffairs'
  | 'ForeignAffairs'
  | 'Health'
  | 'Infrastructure'
  | 'IntelChief'
  | 'ArmyChief'
  | 'PoliceChief'
  | 'ShadowFinance'
  | 'ShadowDefence'
  | 'CampaignManager'
  | 'HeadMobilization'
  | 'MediaFixer';

export interface NpcCharacter {
  id: string;
  name: string;
  age: number;
  role: NpcRole;
  faction: RouteType;
  partyId: PartyId;
  loyalty: number; // 0-100
  competence: number; // 0-100 (Smarts)
  integrity: number; // 0-100
  popularity: number; // 0-100
  ideology: NpcIdeology;
  mood: NpcMood;
  portfolio: PortfolioSlot;
  bitter: boolean;
  isFriend: boolean;
  isPlotting: boolean;
  plotDiscovered: boolean;
  intelBought: boolean;
  thought: string;
  alive: boolean;
  retired: boolean;
}

export interface LifestyleAssetSpec {
  id: string;
  name: string;
  category: 'RealEstate' | 'Vehicle';
  cost: number;
  upkeep: number;
  approvalBonus: number;
  protectionBonus: number;
  description: string;
}

export interface BusinessSpec {
  id: string;
  name: string;
  sector: string;
  cost: number;
  baseIncome: number;
  auditRisk: number;
  description: string;
}

export interface OwnedBusiness {
  id: string;
  level: number;
}

export type BusinessSectorId =
  | 'construction'
  | 'warehouse'
  | 'transport'
  | 'security'
  | 'farming'
  | 'tourism'
  | 'retail'
  | 'mining';

export type WorkerRole =
  | 'labourers'
  | 'drivers'
  | 'operators'
  | 'engineers'
  | 'accountants'
  | 'builders'
  | 'site_foremen'
  | 'electricians'
  | 'plumbers'
  | 'directors'
  | 'security_guards'
  | 'armed_response'
  | 'k9_handlers'
  | 'cctv_techs'
  | 'control_operators'
  | 'ops_director'
  | 'heavy_drivers'
  | 'mechanics'
  | 'dispatch_clerks'
  | 'fleet_managers'
  | 'loaders'
  | 'warehouse_managers'
  | 'forklift_operators'
  | 'inventory_clerks'
  | 'procurement_officers'
  | 'farm_managers'
  | 'tractor_operators'
  | 'herdboys'
  | 'agronomists'
  | 'veterinarians';

export type EquipmentId =
  | 'bakkie'
  | 'truck'
  | 'grader'
  | 'excavator'
  | 'bulldozer'
  | 'forklift'
  | 'fridge_van'
  | 'warehouse'
  | 'yard'
  | 'workshop'
  | 'tipper_truck'
  | 'concrete_mixer'
  | 'scaffolding'
  | 'generator'
  | 'patrol_bakkie'
  | 'armoured_van'
  | 'k9_dogs'
  | 'cctv_kits'
  | 'two_way_radios'
  | 'metal_detectors'
  | 'body_armour'
  | 'flatbed_truck'
  | 'fuel_tanker'
  | 'bus'
  | 'trailer'
  | 'gps_units'
  | 'storage_racks'
  | 'delivery_van'
  | 'pallet_jack'
  | 'barcode_scanners'
  | 'industrial_shelving'
  | 'tractor'
  | 'plough'
  | 'combine_harvester'
  | 'irrigation_pivot'
  | 'borehole_pump'
  | 'livestock_trailer';

export type CompanyWageTier = 'low' | 'fair' | 'generous';

export interface CompanyTypeSpec {
  id: BusinessSectorId;
  name: string;
  startCost: number;
  baseRevenue: number;
  auditRisk: number;
  defaultEquipment: Partial<Record<EquipmentId, number>>;
  description: string;
}

export interface WorkerRoleSpec {
  id: WorkerRole;
  label: string;
  singular: string;
  annualWage: number;
  outputBonus: number;
  sectors: BusinessSectorId[];
  sectorLabels?: Partial<Record<BusinessSectorId, string>>;
  description: string;
}

export interface EquipmentSpec {
  id: EquipmentId;
  name: string;
  category: 'vehicle' | 'machinery' | 'facility' | 'gear';
  buyCost: number;
  rentCost: number;
  annualUpkeep: number;
  outputBonus: number;
  sectors: BusinessSectorId[];
  sectorLabels?: Partial<Record<BusinessSectorId, string>>;
  description: string;
}

export type ExperienceTier = 'junior' | 'mid' | 'senior';

export interface EmployeeCandidate {
  id: string;
  name: string;
  role: WorkerRole;
  sector: BusinessSectorId;
  tier: ExperienceTier;
  yearsExperience: number;
  skillRating: number; // 1-100
  reliability?: number; // 1-100
  annualSalary: number;
  hiringFee: number;
  trait: string;
}

export interface HiredEmployee {
  id: string;
  name: string;
  role: WorkerRole;
  tier: ExperienceTier;
  yearsExperience: number;
  skillRating: number; // 1-100
  annualSalary: number;
  hiredYear: number;
  trait: string;
  morale: number; // 0-100
  sourceNpcId?: string;
}

export type PrivateJobKind = 'once_off' | 'ongoing';

export type AdChannelId = 'newspaper' | 'radio' | 'tv';

export interface PrivateClientJob {
  id: string;
  companyId: string;
  sector: BusinessSectorId;
  kind: PrivateJobKind;
  clientName: string;
  title: string;
  description: string;
  payout: number; // one-time fee OR annual recurring payout
  costToExecute: number;
  yearsRemaining?: number; // for ongoing contracts
  minWorkers: number;
  minReputation: number;
  qualityScore?: number; // 0-100
  isPremium?: boolean;
  source?: 'organic' | 'ad' | 'league_sponsor';
}

export interface AdCampaignRecord {
  id: string;
  channel: AdChannelId;
  year: number;
  cost: number;
  reachLabel: string;
}

export interface CompanyProfile {
  id: string;
  name: string;
  type: BusinessSectorId;
  value: number;
  investedCapital?: number;
  unpaidDebts?: number;
  reputation: number; // 0-100
  taxCompliant: boolean;
  taxesOwed: number;
  isBlacklisted: boolean;
  blacklistYearsLeft: number;
  insured: boolean;
  securityGuarded: boolean;
  wageTier: CompanyWageTier;
  branches: number;
  workers: Partial<Record<WorkerRole, number>>;
  employees?: HiredEmployee[];
  candidates?: EmployeeCandidate[];
  privateJobs?: PrivateClientJob[];
  activePrivateContracts?: PrivateClientJob[];
  adBoostYears?: number;
  adBoostStrength?: number;
  adCampaigns?: AdCampaignRecord[];
  equipment: Partial<Record<EquipmentId, number>>;
  equipmentCondition: number; // 0-100
  lastNetProfit: number;
  tendersCompleted: number;
  foundedYear: number;
}

export interface BusinessLawsuit {
  id: string;
  companyId: string;
  companyName: string;
  kind: 'injured_worker' | 'supplier_breach' | 'shoddy_work' | 'tax_penalty' | 'defective_goods' | 'customer_slip';
  title: string;
  description: string;
  claimAmount: number;
  settlementAmount: number;
  lawyerFee: number;
  spawnedYear: number;
}

export type TradeId =
  | 'mechanic'
  | 'bricklayer'
  | 'electrician'
  | 'plumber'
  | 'welder'
  | 'carpenter'
  | 'hvac_tech';

export interface EarnedTradeQualification {
  id: string;
  tradeId: TradeId;
  title: string;
  completedYear: number;
}

export interface ActiveTradeCourse {
  tradeId: TradeId;
  title: string;
  yearsRemaining: number;
  totalYears: number;
  tuitionTotal: number;
  paidViaLoan: boolean;
}

export interface TradeHustleGig {
  id: string;
  tradeId: TradeId | 'handyman';
  tradeLabel: string;
  clientName: string;
  clientPhone: string;
  title: string;
  description: string;
  fee: number;
  scamDeposit: number;
  stressCost: number;
  location: string;
}

export interface BusinessManagerProfile {
  id: string;
  name: string;
  trust: number; // 0-100
  competence: number; // 0-100
  annualSalary: number;
  hiredYear: number;
  trait: string;
  suspectFlag?: boolean;
}

export interface CompanyAccountStatementEntry {
  id: string;
  year: number;
  halfYear: 0 | 1;
  kind: 'revenue' | 'expense' | 'suspicious' | 'embezzlement_recovery' | 'lawsuit' | 'net_profit';
  label: string;
  amount: number;
  suspicious?: boolean;
  resolved?: boolean;
  managerName?: string;
}

export interface BusinessOperationRecord {
  entityId: string;
  entityName: string;
  entityKind: 'company' | 'tuckshop' | 'supermarket';
  manager: BusinessManagerProfile | null;
  statements: CompanyAccountStatementEntry[];
  monthlyRevenue: number;
  supplierExpenses: number;
  payrollExpenses: number;
  lastNetProfit: number;
}

export interface NpcLoanReceivable {
  id: string;
  borrowerId: string;
  borrowerName: string;
  borrowerPhone: string;
  borrowerRole: string;
  principal: number;
  balance: number;
  lentYear: number;
  dueYear: number;
  status: 'active' | 'defaulted' | 'repaid' | 'seized';
  demandsSent: number;
}

export type TenderTier = 'Small' | 'Medium' | 'Emergency' | 'Mega';

export type TenderShiftSchedule = 'standard' | 'extended' | 'overtime';
export type TenderWageLevel = 'below' | 'fair' | 'generous';
export type TenderOperationStatus = 'On Track' | 'Delayed' | 'Strike Halted' | 'Over Budget';
export type TenderLifecycleStatus = 'OPEN' | 'LOST';

export interface TenderLossBreakdown {
  playerScore: number;
  rivalScore: number;
  winChancePct: number;
  rivalName: string;
  edgeDetail: string;
}

export interface TenderSpec {
  id: string;
  templateId?: string;
  title: string;
  description?: string;
  tier: TenderTier;
  isEmergency?: boolean;
  payout: number;
  costToExecute: number;
  durationYears?: number;
  clientMinistry?: string;
  payoutSchedule?: 'completion' | 'milestone';
  requiredType: BusinessSectorId;
  minWorkers: number;
  requiredRoles?: Partial<Record<WorkerRole, number>>;
  requiredEquipment?: Partial<Record<EquipmentId, number>>;
  minReputation: number;
  requiresTaxClearance: boolean;
  status: TenderLifecycleStatus;
  locked: boolean;
  winningRival: string | null;
  lossReason: string | null;
  lossBreakdown?: TenderLossBreakdown | null;
  closedLost?: boolean;
  awardedToCompany?: string;
}

export type TenderBidMethod = 'honest' | 'bribe' | 'sponsor';

export interface TenderChecklistItem {
  label: string;
  met: boolean;
  detail: string;
}

export interface TenderEligibilityResult {
  eligible: boolean;
  canBypassWithSponsor: boolean;
  reasons: string[];
  checklist: TenderChecklistItem[];
}

export interface TenderBidOutcome {
  won: boolean;
  blocked: boolean;
  exposed: boolean;
  winChance?: number;
  message: string;
}

export interface ActiveTenderContract {
  id: string;
  tenderId: string;
  title: string;
  tier: TenderTier;
  companyId: string;
  payout: number;
  costToExecute: number;
  rentalFeePaid: number;
  method: TenderBidMethod;
  bribePaid: number;
  exposedOnBid: boolean;
  wonYear: number;
  clientMinistry?: string;
  durationYears?: number;
  yearsElapsed?: number;
  deadlineYear?: number;
  payoutSchedule?: 'completion' | 'milestone';
  payoutReceived?: number;
  budgetSpent?: number;
  status?: TenderOperationStatus;
  requiredCrew?: number;
  assignedWorkers?: number;
  shiftSchedule?: TenderShiftSchedule;
  shiftRotation?: boolean;
  wageLevel?: TenderWageLevel;
  morale?: number; // 0-100
  fatigue?: number; // 0-100
  strikeActive?: boolean;
  strikeReason?: string;
  materialsStocked?: boolean;
  extensionRequested?: boolean;
  tenderLoanDebt?: number;
  tenderLoanRate?: number;
  tenderLoanMissedYears?: number;
  estimatedBudget?: number;
  bidPricePct?: number; // -30 to +25 relative to estimatedBudget
  isLowBall?: boolean;
}

export type SponsorshipGiftKind = 'cash' | 'car' | 'plot';

export interface RivalTycoon {
  id: string;
  name: string;
  companyName: string;
  sector: BusinessSectorId;
  strength: number; // 0-100
  buyoutCost: number;
  baseRevenue: number;
  acquired: boolean;
  description: string;
}

export type MinistryId = 'finance' | 'defense' | 'education' | 'mines' | 'health' | 'justice';

export type SchoolAllowanceTier = 'none' | 'basic' | 'generous';

export type CreditRating = 'AAA' | 'AA' | 'BBB' | 'BB' | 'B' | 'Junk';

export type TaxRateTier = 'low' | 'balanced' | 'high';

export type StateEnterpriseMode = 'state_owned' | 'mixed' | 'privatized';

export type SecurityTier = 0 | 1 | 2 | 3;

export type LogCategory =
  | 'career'
  | 'news'
  | 'scandal'
  | 'finance'
  | 'crisis'
  | 'family'
  | 'victory';

export interface LifeLogEntry {
  id: string;
  age: number;
  year: number;
  category: LogCategory;
  headline: string;
  detail: string;
}

export interface RumorItem {
  id: string;
  handle: string;
  channel: 'WhatsApp Group' | 'CivicPulse';
  text: string;
  sentiment: 'positive' | 'snark' | 'scandal';
  year: number;
}

export type SocialRelationshipType =
  | 'acquaintance'
  | 'friend'
  | 'dating'
  | 'partner'
  | 'spouse'
  | 'employee'
  | 'aide';

export type SocialNpcArchetype =
  | 'Artist'
  | 'Businessperson'
  | 'Professional'
  | 'Socialite'
  | 'Influencer'
  | 'Party Activist';

export type PeopleDirectoryCategory = 'citizen' | 'politician';

export type NpcGender = 'male' | 'female';
export type NpcRelationshipStatus = 'single' | 'in_relationship' | 'married';

export interface SocialNpc {
  id: string;
  name: string;
  archetype: SocialNpcArchetype;
  roleTitle: string;
  age: number;
  town: string;
  gender?: NpcGender;
  relationshipStatus?: NpcRelationshipStatus;
  spouseName?: string | null;
  phoneNumber?: string;
  activeSecretAffair?: boolean;
  relationshipType: SocialRelationshipType;
  affection: number; // 0-100
  trust: number; // 0-100
  popularity: number; // 0-100
  looks: number; // 0-100
  wealthStandards: number; // 0-100 (higher = requires car/housing/cash/fame)
  sectorFit?: BusinessSectorId;
  workerRoleFit?: WorkerRole;
  expectedSalary: number;
  bio: string;
  roleType?: PeopleDirectoryCategory;
  directoryCategory?: PeopleDirectoryCategory;
  isAlly?: boolean;
  officeLabel?: string;
  partyCode?: string;
  hiredCompanyId?: string;
  hiredAsAide?: boolean;
  lastInteractionYear?: number;
  grudges?: NpcGrudge;
  defaultedToMeCount?: number;
  hasDefaultedToPlayer?: boolean;
  isSpouse?: boolean;
  role?: string;
  exposedPlayerOnFacebook?: boolean;
  criminalActivityTag?: string | null;
  hasContraband?: boolean;
  contrabandNote?: string | null;
  hasActiveWarrant?: boolean;
  searchedYear?: number;
  arrestedYear?: number;
  policeClearedYear?: number;
}

export interface NpcGrudge {
  betrayedByPlayer: boolean;
  incidentType: 'flirted' | 'affair';
  year: number;
  targetSpouseName?: string;
}

export type LawyerTier = 'none' | 'junior' | 'senior';

export interface PhoneContact {
  id: string;
  name: string;
  gender: NpcGender;
  relationshipStatus: NpcRelationshipStatus;
  spouseName?: string | null;
  wealthTier: AllyWealthTier;
  trust: number;
  affection: number;
  roleType: PeopleDirectoryCategory;
  roleTitle: string;
  town: string;
  partyCode?: string;
  phoneNumber: string;
  savedYear: number;
  blocked?: boolean;
  muted?: boolean;
  isAlly?: boolean;
  relationshipType?: SocialRelationshipType;
  activeAffair?: boolean;
  expectedSalary?: number;
  wealthStandards?: number;
  looks?: number;
  popularity?: number;
  insultCount?: number;
  sourceTag?: 'Facebook Commenter' | 'People Directory' | 'Bank' | 'Police';
  grudges?: NpcGrudge;
  defaultedToMeCount?: number;
  hasDefaultedToPlayer?: boolean;
  isSpouse?: boolean;
  role?: string;
  exposedPlayerOnFacebook?: boolean;
  criminalActivityTag?: string | null;
  hasContraband?: boolean;
  contrabandNote?: string | null;
  hasActiveWarrant?: boolean;
  searchedYear?: number;
  arrestedYear?: number;
  policeClearedYear?: number;
}

export interface WhatsAppMessage {
  id: string;
  sender: 'player' | 'contact' | 'system';
  text: string;
  year: number;
  timestamp: string;
}

export interface WhatsAppThread {
  contactId: string;
  unreadCount: number;
  muted?: boolean;
  messages: WhatsAppMessage[];
}

export interface FacebookComment {
  id: string;
  authorId?: string;
  authorName: string;
  authorRole: 'Fan' | 'Troll' | 'Rival' | 'Citizen' | 'Ally';
  authorPhoneNumber?: string;
  authorGender?: NpcGender;
  text: string;
  sentiment: 'positive' | 'snark' | 'hostile';
}

export interface FacebookPost {
  id: string;
  category: 'personal' | 'politics' | 'leak';
  authorId?: string;
  authorName: string;
  authorPhoneNumber?: string;
  authorGender?: NpcGender;
  text: string;
  year: number;
  timestamp: string;
  likes: number;
  shares: number;
  followerDelta: number;
  influenceDelta: number;
  boosted?: boolean;
  backlash?: boolean;
  comments: FacebookComment[];
}

export interface PhoneCallLogEntry {
  id: string;
  contactId?: string;
  callerName: string;
  phoneNumber?: string;
  direction: 'incoming' | 'outgoing' | 'missed' | 'alert';
  summary: string;
  year: number;
  timestamp: string;
  isScandalOrDebt?: boolean;
}

export interface ActiveAffairRecord {
  contactId: string;
  partnerName: string;
  spouseName: string;
  startedYear: number;
  exposed: boolean;
  marriageWrecked: boolean;
}

export type SoccerPosition = 'GK' | 'DEF' | 'MID' | 'FWD';

export interface SoccerPlayer {
  id: string;
  name: string;
  age: number;
  position: SoccerPosition;
  rating: number; // 1-99
  marketValue: number;
  annualWage: number;
  morale: number; // 0-100
  goalsLastSeason: number;
}

export type CoachStyle = 'Youth Coach' | 'Tactical Coach' | 'Veteran Winner' | 'Foreign Pro';

export interface SoccerCoach {
  id: string;
  name: string;
  style: CoachStyle;
  rating: number; // 1-99
  annualWage: number;
  winRateBonus: number; // 0.02 - 0.14
}

export type ClubTicketTier = 'cheap' | 'fair' | 'premium';

export interface SoccerClub {
  id: string;
  name: string;
  city: string;
  division: 'premier' | 'lower';
  prestige: number; // 1-100
  stadiumCapacity: number;
  stadiumCondition: number; // 0-100
  stadiumUpkeep: number;
  purchasePrice: number;
  bankBalance: number;
  ticketTier: ClubTicketTier;
  wageBudgetCut: boolean;
  fanMorale: number; // 0-100
  playerOwned: boolean;
  coach: SoccerCoach;
  squad: SoccerPlayer[];
  // Current season standings stats
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
  form: Array<'W' | 'D' | 'L'>;
  // Last season financial summary
  lastMatchdayRevenue: number;
  lastTvPrizeMoney: number;
  lastMerchRevenue: number;
  lastWageBill: number;
  lastNetProfit: number;
  leagueTitles: number;
}

export type TeamSponsorKind = 'shirt' | 'kit' | 'stadium';

export interface TeamSponsorshipRecord {
  id: string;
  clubId: string;
  clubName: string;
  kind: TeamSponsorKind;
  companyId?: string;
  annualFee: number;
  startedYear: number;
  lastPayout?: number;
}

export type LeagueSponsorshipTier = 'matchday' | 'broadcast' | 'title';

export interface LeagueSponsorshipRecord {
  tier: LeagueSponsorshipTier;
  companyId?: string;
  annualFee: number;
  startedYear: number;
  tenderBonusPct: number;
  popularityBoost: number;
}

export interface SoccerSeasonSummary {
  year: number;
  championId: string;
  championName: string;
  runnerUpName: string;
  thirdPlaceName: string;
  relegatedNames: string[];
  topScorerName: string;
  topScorerClub: string;
  topScorerGoals: number;
  titleRaceHeadline: string;
  wasUpset: boolean;
}

export interface SoccerLeagueState {
  seasonYear: number;
  clubs: SoccerClub[];
  lowerDivisionClubs: SoccerClub[];
  transferMarket: SoccerPlayer[];
  coachMarket: SoccerCoach[];
  lastSeasonSummary: SoccerSeasonSummary | null;
  history: SoccerSeasonSummary[];
}

export type ChronicleSection =
  | 'economy'
  | 'parliament'
  | 'society'
  | 'rivals'
  | 'scandal'
  | 'investigation'
  | 'milestone';

export interface ChronicleArticle {
  id: string;
  year: number;
  editionNumber: number;
  section: ChronicleSection;
  kicker: string;
  headline: string;
  body: string;
  isPlayerStory: boolean;
  isLead?: boolean;
}

export interface StateMetrics {
  gdp: number; // Billions
  previousGdp: number;
  gdpGrowthRate: number; // %
  treasury: number; // Millions
  previousTreasury: number;
  nationalDebt: number; // Millions
  previousDebt: number;
  interestRate: number; // %
  creditRating: CreditRating;
  taxRate: TaxRateTier;
  stateEnterprises: StateEnterpriseMode;
  austerityActive: boolean;
  sovereignDefaulted: boolean;
  militaryStrength: number; // 0-100
  policeStrength: number; // 0-100
  armyPayTier: 'low' | 'standard' | 'high';
  policePayTier: 'low' | 'standard' | 'high';
  oppositionTrust: number; // 0-100
  rulingApproval: number; // 0-100
  unemploymentRate: number; // %
  previousUnemployment: number;
  inflationRate: number; // %
  previousInflation: number;
  minimumWage: number; // $/mo
  schoolAllowance: SchoolAllowanceTier;
  onePartyState: boolean;
  sanctionsActive: boolean;
  coalitionFormed: boolean;
  rulingPartyId: PartyId;
  partySeats: Record<PartyId, number>;
  rulingSeats: number;
  oppositionSeats: number;
  independentSeats: number;
  partyUnity: number; // 0-100
  governmentShutdown: boolean;
  budgetAllocations: BudgetAllocations;
  budgetSubmittedThisYear: boolean;
  resourceDealGdpPenalty: number;
}

export interface ActiveDilemma {
  id: string;
  kicker: string;
  title: string;
  description: string;
  choices: {
    id: string;
    label: string;
    hint: string;
  }[];
}

export interface ElectionPreview {
  targetOffice: OfficeId;
  opponentName: string;
  opponentParty: string;
  opponentPartyId: PartyId;
  opponentApproval: number;
  voterTurnout: number;
  baseProbability: number;
  cost: number;
  nominationFee?: number;
  nominationFeePayer?: 'party' | 'player';
  areaName?: string;
  areaPopulation?: number;
  recommendedFollowers?: number;
  recommendedInfluence?: number;
  playerFollowers?: number;
  playerInfluence?: number;
  opponentFollowers?: number;
  opponentInfluence?: number;
  isPrimary: boolean;
  testTheWaters?: boolean;
  eligibilityWarnings?: string[];
}

export type ElectionTactic = 'honest' | 'buy_votes' | 'rig_count';

export type BillEffectId =
  | 'wage_hike'
  | 'school_grant'
  | 'jobs_bill'
  | 'infra_bill'
  | 'police_bill'
  | 'military_bill'
  | 'anti_corruption_bill'
  | 'tax_hike_bill'
  | 'imf_austerity_bill'
  | 'stimulus_budget_bill';

export interface PendingBill {
  id: BillEffectId;
  title: string;
  category: string;
  description: string;
  rulingSupport: number;
  oppositionSupport: number;
  rebelVotes: number;
  rebelReasons: string;
  totalSeats: number;
  neededVotes: number;
  costMillions: number;
}

export type ParliamentTactic =
  | 'whip'
  | 'compromise'
  | 'promise_cabinet'
  | 'bribe_mps';

export interface NoConfidenceState {
  target: 'incumbent' | 'player';
  sponsorName: string;
  rulingDefectors: number;
  oppositionVotes: number;
  totalSeats: number;
  neededVotes: number;
}

export interface InvestorOffer {
  investorName: string;
  sector: string;
  cleanCash: number;
  shadyCash: number;
  shadyHeat: number;
  description: string;
}

export interface PressConferenceScenario {
  id: string;
  reporterName: string;
  outlet: string;
  question: string;
  choices: {
    id: 'smooth' | 'pivot' | 'snap';
    label: string;
    hint: string;
  }[];
}

export interface OppositionArrestState {
  charge: string;
  detaineeName: string;
  isSelf: boolean;
  bailCost: number;
}

export interface ElectionRiggingChallenge {
  preview: ElectionPreview;
  riggedMethod: string;
  marginPoints: number;
}

export interface PlotAlertState {
  plotterName: string;
  plotterId: string;
  roleLabel: string;
  warningDetail: string;
}

export interface BlackmailDemand {
  fixerAlias: string;
  secretSummary: string;
  hushCost: number;
}

export interface DeathSummary {
  cause: string;
  highestOffice: string;
  route: RouteType;
  partyName: string;
  yearsInPower: number;
  netWorth: number;
  gdpLegacy: number;
  sealedIndictments: number;
  indictmentVerdict: string;
  generation: number;
  permanent: boolean;
}

export type DisOpId = 'wiretap_rival' | 'harass_critic' | 'eliminate_threat';

export interface ElectionNightTallyState {
  year: number;
  electedTotal: number; // 61
  speciallyElectedTotal: number; // 6
  totalSeats: number; // 67
  majorityThreshold: number; // 34
  districtResults: {
    districtId: string;
    districtName: string;
    region: string;
    seats: number;
    winnerPartyId: PartyId;
    partySplit: Partial<Record<PartyId, number>>;
  }[];
  speciallyElectedSplit: Partial<Record<PartyId, number>>;
  finalSeats: Record<PartyId, number>;
  rulingPartyId: PartyId;
  officialOppositionPartyId: PartyId;
  presidentName: string;
  vicePresidentName?: string;
  leaderOfOppositionName: string;
  playerBecamePresident: boolean;
  playerBecameVicePresident?: boolean;
  playerBecameOppositionLeader: boolean;
  hungParliament: boolean;
  revealedDistrictCount: number;
  finalized: boolean;
  summary: string;
  contestedOffice?: ContestedOfficeTier | null;
  playerPerformance?: GeneralElectionPerformanceBreakdown;
}

export interface ContestStandingRow {
  id: string;
  name: string;
  partyId: PartyId;
  supportPct: number;
  isPlayer: boolean;
  officeTier: Exclude<CampaignTier, 'national'>;
  roleLabel: string;
  areaName: string;
  votes?: number;
  rank?: number;
}

export interface GeneralElectionPerformanceBreakdown {
  year: number;
  targetOffice: OfficeId;
  officeTitle: string;
  areaName: string;
  areaPopulation: number;
  turnoutPct: number;
  totalVotesCast: number;
  playerVoteSharePct: number;
  playerVotes: number;
  playerRank: number;
  rankLabel: string;
  won: boolean;
  winnerName: string;
  winnerPartyId: PartyId;
  marginPct: number; // positive when won (ahead of 2nd), negative when lost (behind 1st)
  marginVotes: number;
  feeNote: string;
  rows: ContestStandingRow[];
}

export interface ProtestCrisisState {
  id: string;
  title: string;
  location: string;
  reason: string;
  intensity: number; // 1-100
  demands: string;
}

export type PoliticalScandalKind =
  | 'tender_kickback'
  | 'private_affair'
  | 'luxury_travel'
  | 'fake_degree'
  | 'hot_mic'
  | 'unexplained_wealth';

export interface PoliticalScandalState {
  id: string;
  kind: PoliticalScandalKind;
  title: string;
  outlet: string;
  headline: string;
  detail: string;
  bribeEditorCost: number;
}

export type ActiveModal =
  | { type: 'none' }
  | { type: 'election'; preview: ElectionPreview }
  | { type: 'dilemma'; dilemma: ActiveDilemma }
  | { type: 'affair_caught'; partnerName: string }
  | { type: 'crackdown'; reason: string }
  | { type: 'coup'; generalName: string }
  | { type: 'transfer_of_power'; formerPresident: string }
  | { type: 'parliament_vote'; bill: PendingBill }
  | { type: 'no_confidence'; motion: NoConfidenceState }
  | { type: 'investor_meeting'; offer: InvestorOffer }
  | { type: 'press_conference'; scenario: PressConferenceScenario }
  | { type: 'opposition_arrest'; arrest: OppositionArrestState }
  | { type: 'election_rigging'; challenge: ElectionRiggingChallenge }
  | { type: 'plot_rumour'; plot: PlotAlertState }
  | { type: 'blackmail'; demand: BlackmailDemand }
  | { type: 'sovereign_default'; interestDue: number }
  | { type: 'by_election'; seatName: string; outgoingName: string; cost: number }
  | { type: 'national_budget'; isRenegotiation: boolean }
  | { type: 'budget_vote'; vote: BudgetVoteState }
  | { type: 'coalition_negotiation'; coalition: CoalitionDealState }
  | { type: 'register_party' }
  | { type: 'rebel_hq' }
  | { type: 'foreign_backers' }
  | { type: 'foreign_leak'; leak: ForeignLeakState }
  | { type: 'save_menu' }
  | { type: 'bank_loan' }
  | { type: 'resign_to_run'; targetOffice: OfficeId; jobTitle: string }
  | { type: 'resign_from_politics'; pendingJobId: string; officeTitle: string }
  | { type: 'muti_doctor' }
  | { type: 'primary_election'; primary: PrimaryElectionState }
  | { type: 'election_result'; result: GeneralElectionPerformanceBreakdown }
  | {
      type: 'general_election_ballot';
      contestedTier: ContestedOfficeTier;
      areaName: string;
      areaPopulation: number;
      standings: ContestStandingRow[];
      rigCost: number;
      rigBoostPct: number;
      rigRiskPct: number;
      rigInfluenceCost: number;
    }
  | { type: 'general_election_tally'; tally: ElectionNightTallyState }
  | { type: 'national_milestone'; milestone: NationalMilestoneRecord }
  | { type: 'academy_exam'; exam: AcademyExamState }
  | {
      type: 'primary_election_reminder';
      targetGeneralYear: number;
      statusLabel: string;
      detailText: string;
      hasQueuedApplication: boolean;
      isDefendingSeat: boolean;
      challengeTriggered: boolean;
    }
  | {
      type: 'general_election_next_year_reminder';
      electionYear: number;
      statusLabel: string;
      contestedTier: ContestedOfficeTier | null;
      areaName: string | null;
      playerSupportPct: number | null;
      detailText: string;
    }
  | {
      type: 'letter_of_demand';
      loanId: string;
      loanLabel: string;
      amountDue: number;
      deadlineYear: number;
      noticeText: string;
    }
  | {
      type: 'court_summons';
      loanId: string;
      loanLabel: string;
      amountDue: number;
      legalFees: number;
      extensionDeadlineYear: number;
      seizureRiskText: string;
      summonsKind?: 'debt' | 'cyber_harassment' | 'client_scam' | 'manager_embezzlement' | 'npc_debtor_suit' | 'assault';
      chargeTitle?: string;
      complainantName?: string;
      contactId?: string;
      entityId?: string;
      statementEntryId?: string;
      receivableId?: string;
      gigId?: string;
      lawyerTier?: LawyerTier;
      evidenceStrength?: number;
      basePrisonYears?: number;
    }
  | {
      type: 'sheriff_seizure';
      loanId: string;
      loanLabel: string;
      judgmentTotal: number;
      recoveredTotal: number;
      remainingBalance: number;
      seizedItems: string[];
      scandalPenaltyText: string;
    }
  | { type: 'protest_crisis'; crisis: ProtestCrisisState }
  | { type: 'political_scandal'; scandal: PoliticalScandalState }
  | { type: 'workplace_event'; event: WorkplaceEventState }
  | { type: 'incoming_call'; call: IncomingCallState }
  | { type: 'phone_text_message'; message: PhoneTextState }
  | { type: 'dialogue'; session: DialogueSession }
  | { type: 'legacy'; summary: DeathSummary };

export type AllyWealthTier = 'Modest' | 'Comfortable' | 'Wealthy' | 'Tycoon';

export type CallSubject =
  | 'ally_debt'
  | 'bank_collections'
  | 'contact'
  | 'police_warning'
  | 'spouse_affair'
  | 'sheriff_warning'
  | 'npc_borrow_request'
  | 'npc_owed_demand'
  | 'scammed_client'
  | 'manager_confrontation'
  | 'assault_arrest';

export interface IncomingCallState {
  loanId: string;
  callerKind: 'ally' | 'rival' | 'sheriff' | 'worker' | 'bank' | 'police';
  callerName: string;
  callerBadge: string;
  wealthTier?: AllyWealthTier;
  amountOwed: number;
  dueYear: number;
  lineText: string;
  situation: string;
  phase?: 'ringing' | 'connected' | 'rejected';
  direction?: 'incoming' | 'outgoing';
  callSubject?: CallSubject;
  contactId?: string;
  phoneNumber?: string;
  roleTitle?: string;
  willReject?: boolean;
  pendingPoliceReport?: boolean;
  insultCountThisCall?: number;
  extensionAllowed?: boolean;
  receivableId?: string;
  entityId?: string;
  statementEntryId?: string;
  borrowAmount?: number;
  gigId?: string;
  complainantName?: string;
}

export interface PhoneTextState {
  loanId: string;
  senderKind: 'ally' | 'rival' | 'sheriff';
  senderName: string;
  senderBadge: string;
  wealthTier?: AllyWealthTier;
  timestamp: string;
  amountOwed: number;
  dueYear: number;
  messageText: string;
  extensionAllowed?: boolean;
}

export type LoanType = 'student' | 'personal' | 'mortgage' | 'tender' | 'overdraft' | 'ally';

export type DebtDelinquencyStage =
  | 'current'
  | 'letter_of_demand'
  | 'court_summons'
  | 'payment_order'
  | 'sheriff_seizure'
  | 'dormant_judgment';

export type LoanRiskStatus =
  | 'Current'
  | 'Good Standing'
  | 'Overdue'
  | 'Letter of Demand'
  | 'Summoned'
  | 'Legal Notice'
  | 'Sheriff Risk'
  | 'Garnishee / Seizure Risk'
  | 'Dormant Judgment — Watching Account & Assets';

export type BankCollectionStage =
  | 'none'
  | 'called'
  | 'demand_sent'
  | 'summons_issued'
  | 'dormant_judgment';

export interface BankLoanRecord {
  id: string;
  type: LoanType;
  label: string;
  principal: number;
  interestRate: number; // Fixed simple annual rate (0 for student; 0.08–0.14 for bank/mortgage/tender)
  balance: number;
  annualInterestAdded: number;
  totalInterestAccrued: number;
  lastPaymentYear: number | null;
  originYear: number;
  yearsMissedPayment: number;
  paidOff?: boolean;
  garnisheeActive?: boolean;
  courtSummonsIssued?: boolean;
  demandNoticeSent?: boolean;
  delinquencyStage?: DebtDelinquencyStage;
  collectionStage?: BankCollectionStage;
  demandDeadlineYear?: number;
  courtExtensionDeadlineYear?: number;
  courtOrderActive?: boolean;
  courtLegalFees?: number;
  judgmentOriginYear?: number;
  creditorType?: 'bank' | 'ally';
  creditorId?: string;
  creditorName?: string;
  allyWealthTier?: AllyWealthTier;
  dueYear?: number;
  warningStage?: number;
  extensionUsed?: boolean;
  extensionGraceUntilYear?: number;
  monthsExtended?: number;
  seizureHoldUntilYear?: number;
  seizureHoldCount?: number;
  sheriffWarningsSent?: number;
  lastSheriffWarningYear?: number;
  contractId?: string;
  propertyId?: HousingPropertyId;
}

export type BankStatementCategory =
  | 'salary'
  | 'loan_disbursement'
  | 'loan_repayment'
  | 'debt_garnishment'
  | 'ally_loan'
  | 'business'
  | 'property'
  | 'tax'
  | 'crime'
  | 'political'
  | 'legal_fees'
  | 'misc';

export interface BankStatementEntry {
  id: string;
  year: number;
  halfYear: 0 | 1;
  category: BankStatementCategory | string;
  type: 'inflow' | 'outflow';
  amount: number;
  balanceAfter: number;
  note: string;
}

export interface GameState {
  screen: 'title' | 'playing' | 'gameover';
  playerName: string;
  playerGender?: NpcGender;
  retiredRankTitle?: string | null;
  retiredRankAbbrev?: string | null;
  retiredService?: 'military' | 'police' | null;
  retirementStatus?: 'honorable' | 'dishonorable' | null;
  avatarSeed: number;
  country: CountrySpec;
  homeVillage: string;
  homeWard: string;
  homeWardTrust: number; // 0-100
  route: RouteType;
  playerPartyId: PartyId;
  customParty: CustomPartyConfig | null;
  office: OfficeId;
  highestOffice: OfficeId;
  yearsInCurrentOffice: number;
  ministry: MinistryId | null;
  ministryWorkDoneThisYear: boolean;
  isPartyLeader: boolean;
  age: number;
  year: number;
  generation: number;
  bankBalance: number;
  bankDebt: number;
  bankStatement?: BankStatementEntry[];
  loans?: BankLoanRecord[];
  lenderDefaultHistory?: Record<string, number>;
  betrayedSpouseGrudges?: Record<string, NpcGrudge>;
  activeLawyerTier?: LawyerTier;
  frozenFunds: number;
  crimeHeat: number; // 0-100
  personalSecurityTier: SecurityTier;
  stateGuardBeefedUp: boolean;
  pressConferenceUsedThisYear: boolean;
  stats: PlayerStats;
  stateMetrics: StateMetrics;
  settlements: Settlement[];
  wards: WardNode[];
  personnel: NpcCharacter[];
  ownedAssets: string[];
  militaryEscortActive: boolean;
  businesses: OwnedBusiness[];
  sealedIndictments: number;
  yearsAsPresident: number;
  inPrisonYears: number;
  hasAffair: boolean;
  affairPartner: string | null;
  spouse: Spouse | null;
  children: Child[];
  actionPoints: number;
  maxActionPoints: number;
  logs: LifeLogEntry[];
  rumors: RumorItem[];
  rebel: RebelState;
  foreignExposure: number; // 0-100
  ngoCleanPactActive: boolean;
  formerPartyWarYears: number;
  formerPartyId: PartyId | null;
  treasonWarrantActive: boolean;
  auditFreezeYears: number;
  activeModal: ActiveModal;
  deathSummary: DeathSummary | null;
  legitimacyCrisisPending: boolean;
  influence: number; // 0-100
  following: number;
  deliveriesCompleted: number;
  dutiesDoneThisYear: string[];
  citizenNeeds: CitizenNeed[];
  rivals: PoliticalRival[];
  unansweredComplaints: number;
  annualDuesPaid: number;
  citizenPath: CitizenPath;
  degree: DegreeField | null;
  studyingField: DegreeField | null;
  inSchoolYears: number;
  job: CivilianJobState | null;
  criminalRecord: string[];
  creditScore: number; // 300-850
  nameRecognition: number; // 0-100
  draftedTeamIds: string[];
  missedDebtYears: number;
  halfYear: 0 | 1; // 0 = Jan-Jun (H1), 1 = Jul-Dec (H2)
  enteredPolitics: boolean;
  ministerQualified: boolean;
  districts: DistrictContest[];
  grievances: GrievanceItem[];
  brokenPromises: number;
  partyAssets: Record<PartyId, PartyAssetsState>;
  unreadChronicle: number;
  unreadWhatsApp: number;
  mutiVisits: number;
  mutiLuckBonus: number;
  mutiCoupShieldYears: number;
  mutiExposedCount: number;
  tenderMutiActive?: boolean;
  tenderMutiBonus?: number;
  companies: CompanyProfile[];
  activeCompanyId: string | null;
  activeTenders: TenderSpec[];
  pendingTenders: ActiveTenderContract[];
  sponsoredParties: Record<PartyId, number>;
  sponsorHedgingExposed: boolean;
  lastKnownRulingPartyId: PartyId;
  rivalTycoons: RivalTycoon[];
  totalTendersWon: number;
  totalTendersExposed: number;
  partyStructures: Record<PartyId, PartyStructureSlot[]>;
  playerPartyRole: PartyStructureRoleId | null;
  treasuryRequests: PartyTreasuryRequest[];
  treasurerEmbezzledTotal: number;
  primaryWonForOffice: OfficeId | null;
  primaryNominationSeat?: PrimaryNominationSeat | null;
  primaryBlockedOffice: OfficeId | null;
  activeContestedOffice?: ContestedOfficeTier | null;
  pendingPrimaryApplications?: {
    id: string;
    officeTier: ContestedOfficeTier;
    partyId: PartyId;
    applicantName: string;
    isPlayer: boolean;
    declaredYear: number;
    areaName: string;
    isIncumbentChallenge?: boolean;
  }[];
  earnedQualifications: EarnedQualification[];
  activeCourse: ActiveCourse | null;
  hasDoctorate: boolean;
  totalWorkExperienceYears: number;
  jobVacancies: JobVacancy[];
  partyMemberships: Record<PartyId, PartyMembershipStatus>;
  membershipCooldownUntilYear: Partial<Record<PartyId, number>>;
  eldersGoodwill: number; // 0-100 party elders backing from donations
  primaryBackingBonus: number; // 0-30 bonus in primary elections
  communityDevProjects: {
    musicShows: number;
    foodMedicineDrives: number;
    boreholesBuilt: number;
  };
  closedTenderIds?: string[];
  recentTenderIds?: string[];
  businessLawsuit?: BusinessLawsuit | null;
  partyConfidence?: number; // 0-100 internal standing for held party structure role
  partyDutiesDoneThisYear?: string[];
  partyCashLoyaltyYear?: number;
  partyCashLoyaltyGained?: number;
  partyMembershipYears?: number;
  nextPrimaryYear?: number;
  nextGeneralElectionYear?: number;
  lastGeneralElectionYear?: number;
  lastPrimaryAlertYear?: number | null;
  lastGeneralNextYearAlertYear?: number | null;
  isRentingHouse?: boolean;
  annualRentCost?: number;
  rentArrears?: number;
  rentedHousingId?: HousingPropertyId | null;
  ownedHousingIds?: HousingPropertyId[];
  inheritedHousingIds?: HousingPropertyId[];
  inheritedAssetIds?: string[];
  rentedOutHousingIds?: HousingPropertyId[];
  primaryHousingId?: HousingPropertyId | null;
  officialResidence?: OfficialResidenceTier;
  housingNotice?: string | null;
  sectorExperienceYears?: Partial<Record<JobSectorId, number>>;
  jobContacts?: WorkNetworkContact[];
  bannedFromGovJobs?: boolean;
  health?: number;
  citizens?: SocialNpc[];
  politicians?: SocialNpc[];
  people?: SocialNpc[];
  popularityScore?: number; // 0-100 driven by social circle, partying, fame
  chronicleArticles?: ChronicleArticle[];
  pressTies?: number; // 0-100 media relationships lowering leak risk
  editorBribedYears?: number; // active years of suppressed tabloid leaks
  soccerLeague?: SoccerLeagueState;
  teamSponsorships?: TeamSponsorshipRecord[];
  leagueSponsorship?: LeagueSponsorshipRecord | null;
  wardCampaign?: WardCampaignState;
  activeCampaignTier?: CampaignTier;
  rankScopedNeeds?: RankScopedNeed[];
  leadershipSabotage?: LeadershipSabotageState | null;
  spokenDialogueHistory?: Record<string, string[]>;
  phoneContacts?: PhoneContact[];
  whatsappThreads?: Record<string, WhatsAppThread>;
  facebookPosts?: FacebookPost[];
  facebookFollowers?: number;
  phoneCallLog?: PhoneCallLogEntry[];
  mutedWhatsAppGroups?: boolean;
  activeAffairs?: ActiveAffairRecord[];
  harassmentReportedCount?: number;
  earnedTrades?: EarnedTradeQualification[];
  activeTradeCourse?: ActiveTradeCourse | null;
  hustleGigs?: TradeHustleGig[];
  hustleGigsDoneThisHalf?: number;
  hustleRepeatClients?: number;
  stress?: number;
  businessOperations?: Record<string, BusinessOperationRecord>;
  npcLoanReceivables?: NpcLoanReceivable[];
  forceCareer?: ForceCareerState | null;
  isVicePresident?: boolean;
  milestoneState?: NationalMilestoneState;
  nationalMilestones?: NationalMilestoneRecord[];
  parentalLegacyMilestones?: NationalMilestoneRecord[];
  ownedVehicles?: ShowroomVehicleId[];
  activeVehicleId?: ShowroomVehicleId | null;
  ownedShowroomEstates?: ShowroomEstateId[];
  primaryShowroomEstateId?: ShowroomEstateId | null;
  rentedOutShowroomEstates?: ShowroomEstateId[];
  inheritedVehicleIds?: ShowroomVehicleId[];
  inheritedShowroomEstateIds?: ShowroomEstateId[];
}

export type NationalMilestoneId =
  | 'debt_free_nation'
  | 'economic_boom'
  | 'low_unemployment'
  | 'infrastructure_legacy'
  | 'historic_mandate'
  | 'clean_governance_streak';

export interface MilestoneCitizenBubble {
  id: string;
  speakerName: string;
  speakerRole: 'Citizen' | 'Worker' | 'Elder' | 'Youth';
  line: string;
}

export interface NationalMilestoneRecord {
  id: NationalMilestoneId;
  uid: string;
  title: string;
  kicker: string;
  summary: string;
  statHighlight: string;
  achievedYear: number;
  achievedAge: number;
  officeTitle: string;
  leaderName: string;
  generation: number;
  approvalBonus: number;
  influenceBonus: number;
  followersBonus: number;
  trustBonus: number;
  citizenBubbles: MilestoneCitizenBubble[];
  isParentalLegacy?: boolean;
}

export interface NationalMilestoneState {
  everInNationalDebt: boolean;
  initialDebtSeen: number;
  cleanExecutiveYears: number;
  hadMajorScandalThisTerm: boolean;
  lastScandalYearSeen: number | null;
  consecutiveExecutiveTerms: number;
  infraProjectsCompleted: number;
  pendingCelebrationIds: string[];
}

export type ForceBranch = 'police' | 'military';
export type ForceTrack = 'non_commissioned' | 'commissioned';

export type ForceMedalId =
  | 'border_shield'
  | 'peacekeeper_star'
  | 'disaster_relief'
  | 'long_service'
  | 'police_commendation'
  | 'anti_corruption_cross'
  | 'commando_cross';

export interface ForceMedalRecord {
  id: ForceMedalId;
  name: string;
  awardedYear: number;
  description: string;
}

export type ForceSpecialistCourseId =
  | 'mil_pilot'
  | 'mil_paratrooper'
  | 'mil_commando'
  | 'mil_technical_corps'
  | 'mil_staff_college'
  | 'pol_cid'
  | 'pol_ssg'
  | 'pol_traffic'
  | 'pol_cyber_forensics'
  | 'pol_command_college';

export type ForceBadgeId =
  | 'pilot_wings'
  | 'jump_wings'
  | 'commando_beret'
  | 'technical_corps'
  | 'psc_star'
  | 'detective_shield'
  | 'tactical_unit'
  | 'traffic_wings'
  | 'cyber_pin'
  | 'command_ribbon';

export type ForceOperationId =
  | 'border_anti_poaching'
  | 'base_security'
  | 'disaster_relief'
  | 'peacekeeping'
  | 'tactical_exercises'
  | 'air_support_sortie'
  | 'commando_raid'
  | 'defence_budget'
  | 'national_security_briefing';

export interface ForceServiceEntry {
  id: string;
  year: number;
  headline: string;
  detail: string;
  tone: 'commendation' | 'op' | 'discipline' | 'promotion' | 'honor';
}

export interface ActiveForceCourseTraining {
  courseId: ForceSpecialistCourseId;
  startedYear: number;
  startedHalf: 0 | 1;
  halvesTotal: number;
  halvesRemaining: number;
  tuitionPaid: number;
}

export interface AcademyExamChoice {
  id: string;
  text: string;
  correct: boolean;
  feedback: string;
}

export interface AcademyExamQuestion {
  id: string;
  scenario: string;
  prompt: string;
  choices: AcademyExamChoice[];
}

export interface AcademyExamAnswerRecord {
  questionId: string;
  choiceId: string;
  correct: boolean;
  feedback: string;
  questionPrompt: string;
  chosenText: string;
  correctText: string;
}

export interface AcademyExamState {
  courseId: ForceSpecialistCourseId;
  branch: ForceBranch;
  courseTitle: string;
  badgeId: ForceBadgeId;
  instructorName: string;
  instructorRankTitle: string;
  instructorRankIndex: number;
  instructorSeed: string;
  requiredCorrect: number;
  graceApplied?: boolean;
  questions: AcademyExamQuestion[];
  currentIndex: number;
  answers: AcademyExamAnswerRecord[];
  completed: boolean;
  passed: boolean;
  washoutLine?: string | null;
  summaryMessage?: string | null;
  cooldownYears?: number;
  tuitionForfeited?: number;
}

export interface ForceCareerState {
  active: boolean;
  branch: ForceBranch;
  track: ForceTrack;
  rankIndex: number;
  rankTitle: string;
  yearsServed: number;
  yearsInRank: number;
  discipline: number; // 0-100
  readiness: number; // 0-100
  commendations: number;
  internalAffairsInvestigations: number;
  arrestsMade: number;
  validArrests: number;
  wrongfulArrests: number;
  bribesTaken: number;
  operationsCompleted: number;
  opsInCurrentRank?: number;
  arrestsInCurrentRank?: number;
  commendationsInCurrentRank?: number;
  countedOpsThisHalf?: number;
  promotionFreezeUntilYear?: number | null;
  boardCooldownUntilYear?: number | null;
  reprimandCount?: number;
  operationsDoneThisHalf: string[];
  medals: ForceMedalRecord[];
  serviceLog: ForceServiceEntry[];
  completedCourses?: ForceSpecialistCourseId[];
  earnedBadges?: ForceBadgeId[];
  activeCourseTraining?: ActiveForceCourseTraining | null;
  courseCooldowns?: Partial<Record<ForceSpecialistCourseId, number>>;
  lastPromotionBoardNote?: string | null;
  promotionPassedOverCount?: number;
  lastScandalYear?: number | null;
  retiredWithHonor: boolean;
  honorBranch?: ForceBranch;
  honorRankTitle?: string;
  retiredYear?: number;
  courtMartialed?: boolean;
  dismissed?: boolean;
}

export type OfficialResidenceTier =
  | 'none'
  | 'gov_house'
  | 'mp_residence'
  | 'state_house';

export type HousingPropertyId =
  | 'house_single_room'
  | 'house_rdp_starter'
  | 'house_townhouse'
  | 'house_suburban'
  | 'house_villa'
  | 'house_mansion';

export interface HousingPropertySpec {
  id: HousingPropertyId;
  name: string;
  tierLevel: 1 | 2 | 3 | 4 | 5 | 6;
  rentMonthly: number | null;
  rentAnnual: number | null;
  buyPrice: number | null;
  annualUpkeep: number;
  approvalBonus: number;
  protectionBonus: number;
  legacyAssetId?: 'asset_townhouse' | 'asset_estate';
  features: string[];
  description: string;
}

export type ShowroomVehicleId =
  | 'veh_tshwaragano_compact'
  | 'veh_kalahari_cruiser'
  | 'veh_gaborone_sedan'
  | 'veh_okavango_defender'
  | 'veh_presidential_cruiser';

export interface ShowroomVehicleSpec {
  id: ShowroomVehicleId;
  name: string;
  tierLabel: string;
  price: number;
  monthlyUpkeep: number;
  annualUpkeep: number;
  influenceBonus: number;
  approvalBonus: number;
  protectionBonus: number;
  collateralPct: number;
  isLuxury: boolean;
  requiresSeniorOfficial?: boolean;
  plateCode: string;
  tagline: string;
  description: string;
}

export type ShowroomEstateId =
  | 'estate_self_built'
  | 'estate_tlokweng_suburban'
  | 'estate_phakalane_villa'
  | 'estate_gaborone_north';

export interface ShowroomEstateSpec {
  id: ShowroomEstateId;
  name: string;
  locationLabel: string;
  tierLevel: 1 | 2 | 3 | 4;
  price: number;
  monthlyUpkeep: number;
  annualUpkeep: number;
  monthlyRentIncome: number;
  annualRentIncome: number;
  influenceBonus: number;
  approvalBonus: number;
  protectionBonus: number;
  collateralPct: number;
  isExecutive: boolean;
  tagline: string;
  description: string;
  features: string[];
}

export type DialogueChannel = 'in_person' | 'phone' | 'whatsapp';

export type DialogueMood =
  | 'Furious'
  | 'Hostile'
  | 'Angry'
  | 'Annoyed'
  | 'Guarded'
  | 'Neutral'
  | 'Warm'
  | 'Happy'
  | 'Convinced';

export type DialogueTone =
  | 'friendly'
  | 'persuade'
  | 'bribe'
  | 'assertive'
  | 'insult';

export type DialogueCategory =
  | 'small_talk'
  | 'compliment'
  | 'gossip'
  | 'apologize'
  | 'vent'
  | 'joke'
  | 'question'
  | 'negotiate'
  | 'deal'
  | 'rank'
  | 'confront'
  | 'trash_talk'
  | 'explain'
  | 'stall';

export type DialogueTopic =
  | 'casual'
  | 'negotiate'
  | 'money'
  | 'romance'
  | 'politics'
  | 'confront'
  | 'apologize_explain'
  | 'stall_time'
  | 'strike_deal'
  | 'pull_rank'
  | 'trash_talk';

export type DialogueGoal =
  | 'chat'
  | 'ask_loan'
  | 'payment_extension'
  | 'settle_dispute'
  | 'political_support'
  | 'romance_flirt'
  | 'confront_manager'
  | 'give_orders'
  | 'bank_collections'
  | 'sheriff_warning';

export type DialogueTargetKind =
  | 'citizen'
  | 'politician'
  | 'ally'
  | 'bank'
  | 'sheriff'
  | 'police'
  | 'manager'
  | 'worker'
  | 'spouse'
  | 'subordinate'
  | 'contact';

export interface DialogueTurnMessage {
  id: string;
  speaker: 'player' | 'npc' | 'system';
  tone?: DialogueTone;
  category?: DialogueCategory;
  topic?: DialogueTopic;
  text: string;
  moodAfter?: DialogueMood;
}

export interface DialogueChoice {
  id: string;
  tone: DialogueTone;
  category: DialogueCategory;
  label: string;
  hint: string;
  cost?: number;
  dealKind?: 'pay_full' | 'pay_partial' | 'extension' | 'hold_seizure' | 'bribe' | 'favor';
  disabled?: boolean;
  disabledReason?: string;
}

export interface DialogueSession {
  id: string;
  channel: DialogueChannel;
  callDirection?: 'incoming' | 'outgoing';
  goal: DialogueGoal;
  targetId: string;
  targetName: string;
  targetRole: string;
  targetKind: DialogueTargetKind;
  contactId?: string;
  npcGender: NpcGender;
  npcBadge?: string;
  npcPartyColor?: string;
  npcWealthTier?: AllyWealthTier;
  phoneNumber?: string;
  mood: DialogueMood;
  moodScore: number;
  patience: number;
  patienceMax: number;
  activeTopic: DialogueTopic;
  availableTopics: DialogueTopic[];
  turn: number;
  maxTurns?: number;
  insultCount: number;
  goalCompleted?: boolean;
  continuingAfterGoal?: boolean;
  outcome: 'ongoing' | 'agreed' | 'walked_out' | 'ended';
  outcomeSummary?: string;
  npcLine: string;
  history: DialogueTurnMessage[];
  choices: DialogueChoice[];
  usedChoiceIds: string[];
  usedNpcLineIds: string[];
  categoryUsageCount: Record<string, number>;
  lastCategory?: DialogueCategory;
  loanId?: string;
  requestedAmount?: number;
  amountOwed?: number;
  partialPaidTotal?: number;
  extensionGranted?: boolean;
  seizureHeldOff?: boolean;
  debtOutcomeLogged?: boolean;
  pendingSheriffSeizureOnClose?: boolean;
  entityId?: string;
  statementEntryId?: string;
  receivableId?: string;
}
