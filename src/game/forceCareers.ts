import type {
  CivilianJobState,
  ForceBadgeId,
  ForceBranch,
  ForceCareerState,
  ForceMedalId,
  ForceMedalRecord,
  ForceOperationId,
  ForceServiceEntry,
  ForceSpecialistCourseId,
  GameState,
  JobVacancy,
  LifeLogEntry,
  PhoneContact,
  SocialNpc,
} from '../types/game';
import { logBankTransaction } from './loanUnderwriting';

export type ForceRng = () => number;

export interface ForceRankSpec {
  index: number;
  title: string;
  shortCode: string;
  track: 'non_commissioned' | 'commissioned';
  salary: number;
  minYearsInRank: number;
  minDiscipline: number;
  perkSummary: string;
}

export const POLICE_RANKS: ForceRankSpec[] = [
  {
    index: 0,
    title: 'Special Constable',
    shortCode: 'S/Cst',
    track: 'non_commissioned',
    salary: 34000,
    minYearsInRank: 1,
    minDiscipline: 45,
    perkSummary: 'Foot patrol, Stop & Search, and citizen arrest powers.',
  },
  {
    index: 1,
    title: 'Constable',
    shortCode: 'Cst',
    track: 'non_commissioned',
    salary: 44000,
    minYearsInRank: 1,
    minDiscipline: 50,
    perkSummary: 'Station charge office & community beat authority.',
  },
  {
    index: 2,
    title: 'Senior Constable',
    shortCode: 'Snr Cst',
    track: 'non_commissioned',
    salary: 56000,
    minYearsInRank: 2,
    minDiscipline: 54,
    perkSummary: 'Shift supervision & highway checkpoint leadership.',
  },
  {
    index: 3,
    title: 'Sergeant',
    shortCode: 'Sgt',
    track: 'non_commissioned',
    salary: 72000,
    minYearsInRank: 2,
    minDiscipline: 58,
    perkSummary: 'Desk sergeant overseeing ward policing dockets.',
  },
  {
    index: 4,
    title: 'Sub-Inspector',
    shortCode: 'Sub-Insp',
    track: 'non_commissioned',
    salary: 92000,
    minYearsInRank: 2,
    minDiscipline: 62,
    perkSummary: 'Senior NCO bridge to commissioned station command.',
  },
  {
    index: 5,
    title: 'Inspector',
    shortCode: 'Insp',
    track: 'commissioned',
    salary: 124000,
    minYearsInRank: 2,
    minDiscipline: 65,
    perkSummary: 'Commissioned Officer entry for University Degree holders.',
  },
  {
    index: 6,
    title: 'Chief Inspector',
    shortCode: 'Ch Insp',
    track: 'commissioned',
    salary: 152000,
    minYearsInRank: 2,
    minDiscipline: 68,
    perkSummary: 'Station Commander directing district CID detectives.',
  },
  {
    index: 7,
    title: 'Assistant Superintendent',
    shortCode: 'ASP',
    track: 'commissioned',
    salary: 186000,
    minYearsInRank: 2,
    minDiscipline: 72,
    perkSummary: 'Divisional operations & public order command.',
  },
  {
    index: 8,
    title: 'Superintendent',
    shortCode: 'Supt',
    track: 'commissioned',
    salary: 228000,
    minYearsInRank: 2,
    minDiscipline: 75,
    perkSummary: 'District Police Chief overseeing regional units.',
  },
  {
    index: 9,
    title: 'Senior Superintendent',
    shortCode: 'Snr Supt',
    track: 'commissioned',
    salary: 278000,
    minYearsInRank: 2,
    minDiscipline: 78,
    perkSummary: 'National Branch Head (CID / Traffic / Cyber).',
  },
  {
    index: 10,
    title: 'Assistant Commissioner',
    shortCode: 'ACP',
    track: 'commissioned',
    salary: 340000,
    minYearsInRank: 2,
    minDiscipline: 82,
    perkSummary: 'Regional Police Directorate & high-profile probes.',
  },
  {
    index: 11,
    title: 'Deputy Commissioner',
    shortCode: 'DCP',
    track: 'commissioned',
    salary: 415000,
    minYearsInRank: 2,
    minDiscipline: 85,
    perkSummary: 'Second-in-Command of Botswana Police Service.',
  },
  {
    index: 12,
    title: 'Police Commissioner',
    shortCode: 'Comm.',
    track: 'commissioned',
    salary: 520000,
    minYearsInRank: 0,
    minDiscipline: 88,
    perkSummary: 'Top Police Rank — national law enforcement authority & massive political clout.',
  },
];

export const MILITARY_RANKS: ForceRankSpec[] = [
  {
    index: 0,
    title: 'Private',
    shortCode: 'Pte',
    track: 'non_commissioned',
    salary: 32000,
    minYearsInRank: 1,
    minDiscipline: 45,
    perkSummary: 'Enlisted infantry soldier — border patrols & base duties.',
  },
  {
    index: 1,
    title: 'Lance Corporal',
    shortCode: 'L/Cpl',
    track: 'non_commissioned',
    salary: 40000,
    minYearsInRank: 1,
    minDiscipline: 50,
    perkSummary: 'Fireteam deputy in anti-poaching deployments.',
  },
  {
    index: 2,
    title: 'Corporal',
    shortCode: 'Cpl',
    track: 'non_commissioned',
    salary: 50000,
    minYearsInRank: 1,
    minDiscipline: 54,
    perkSummary: 'Section leader — unlocks SADC Peacekeeping deployments.',
  },
  {
    index: 3,
    title: 'Sergeant',
    shortCode: 'Sgt',
    track: 'non_commissioned',
    salary: 64000,
    minYearsInRank: 2,
    minDiscipline: 58,
    perkSummary: 'Platoon Sergeant overseeing barracks discipline & readiness.',
  },
  {
    index: 4,
    title: 'Staff Sergeant',
    shortCode: 'S/Sgt',
    track: 'non_commissioned',
    salary: 78000,
    minYearsInRank: 2,
    minDiscipline: 62,
    perkSummary: 'Company quartermaster & field logistics.',
  },
  {
    index: 5,
    title: 'Warrant Officer Class II',
    shortCode: 'WO2',
    track: 'non_commissioned',
    salary: 94000,
    minYearsInRank: 2,
    minDiscipline: 65,
    perkSummary: 'Company Sergeant Major — senior enlisted mentor.',
  },
  {
    index: 6,
    title: 'Warrant Officer Class I',
    shortCode: 'WO1',
    track: 'non_commissioned',
    salary: 112000,
    minYearsInRank: 2,
    minDiscipline: 68,
    perkSummary: 'Regimental Sergeant Major — highest NCO billet.',
  },
  {
    index: 7,
    title: 'Second Lieutenant',
    shortCode: '2Lt',
    track: 'commissioned',
    salary: 138000,
    minYearsInRank: 1,
    minDiscipline: 66,
    perkSummary: 'Commissioned Officer entry for Degree holders — unlocks Tactical Exercises.',
  },
  {
    index: 8,
    title: 'Lieutenant',
    shortCode: 'Lt',
    track: 'commissioned',
    salary: 162000,
    minYearsInRank: 2,
    minDiscipline: 70,
    perkSummary: 'Platoon Commander leading border & mechanized columns.',
  },
  {
    index: 9,
    title: 'Captain',
    shortCode: 'Capt',
    track: 'commissioned',
    salary: 195000,
    minYearsInRank: 2,
    minDiscipline: 72,
    perkSummary: 'Company Commander & staff operations planner.',
  },
  {
    index: 10,
    title: 'Major',
    shortCode: 'Maj',
    track: 'commissioned',
    salary: 235000,
    minYearsInRank: 2,
    minDiscipline: 75,
    perkSummary: 'Field-grade Battalion executive officer.',
  },
  {
    index: 11,
    title: 'Lieutenant Colonel',
    shortCode: 'Lt Col',
    track: 'commissioned',
    salary: 282000,
    minYearsInRank: 2,
    minDiscipline: 78,
    perkSummary: 'Battalion Commander overseeing regional brigades.',
  },
  {
    index: 12,
    title: 'Colonel',
    shortCode: 'Col',
    track: 'commissioned',
    salary: 335000,
    minYearsInRank: 2,
    minDiscipline: 80,
    perkSummary: 'Senior Regiment & Air Arm Staff Director.',
  },
  {
    index: 13,
    title: 'Brigadier',
    shortCode: 'Brig',
    track: 'commissioned',
    salary: 395000,
    minYearsInRank: 2,
    minDiscipline: 82,
    perkSummary: 'General Staff — unlocks Defence Budget Review & National Security Briefing.',
  },
  {
    index: 14,
    title: 'Major General',
    shortCode: 'Maj Gen',
    track: 'commissioned',
    salary: 465000,
    minYearsInRank: 2,
    minDiscipline: 85,
    perkSummary: 'Division Commander advising Cabinet on strategic defence.',
  },
  {
    index: 15,
    title: 'Lieutenant General',
    shortCode: 'Lt Gen',
    track: 'commissioned',
    salary: 545000,
    minYearsInRank: 2,
    minDiscipline: 88,
    perkSummary: 'Deputy Commander of the Botswana Defence Force.',
  },
  {
    index: 16,
    title: 'Defence Force Commander',
    shortCode: 'Cmdr.',
    track: 'commissioned',
    salary: 650000,
    minYearsInRank: 0,
    minDiscipline: 90,
    perkSummary: 'Top Military Rank — supreme BDF command & immense State House prestige.',
  },
];

export const POLICE_COMMISSIONED_START_INDEX = 5; // Inspector
export const MILITARY_COMMISSIONED_START_INDEX = 7; // Second Lieutenant

export interface MilitaryOperationSpec {
  id: ForceOperationId;
  title: string;
  minRankIndex: number;
  minRankLabel: string;
  requiredBadge?: ForceBadgeId;
  requiredBadgeLabel?: string;
  stressCost: number;
  hasChoice?: boolean;
  summary: string;
  rewardHint: string;
}

export const MILITARY_OPERATIONS: MilitaryOperationSpec[] = [
  {
    id: 'border_anti_poaching',
    title: 'Border Patrol & Anti-Poaching Ops',
    minRankIndex: 0,
    minRankLabel: 'All Ranks (Private+)',
    stressCost: 8,
    summary: 'Deploy along northern conservation corridors to intercept armed syndicates.',
    rewardHint: '+P1,800 Field Allowance · +4 Readiness · +3 Discipline',
  },
  {
    id: 'base_security',
    title: 'Base Security & Weapons Inspection',
    minRankIndex: 0,
    minRankLabel: 'All Ranks (Private+)',
    stressCost: 6,
    summary: 'Audit armoury serials, perimeter sentries, and barracks readiness.',
    rewardHint: '+6 Discipline · +5 Readiness · +1 Commendation',
  },
  {
    id: 'disaster_relief',
    title: 'Disaster Relief & Flood / Drought Response',
    minRankIndex: 0,
    minRankLabel: 'All Ranks (Private+)',
    stressCost: 10,
    summary: 'Airlift emergency grain, water bowsers, and Bailey bridges to rural wards.',
    rewardHint: '+5 Approval · +4 Influence · +250 Followers · Medal Eligible',
  },
  {
    id: 'peacekeeping',
    title: 'SADC Peacekeeping Deployment',
    minRankIndex: 2,
    minRankLabel: 'Corporal+ (Rank 3+)',
    stressCost: 14,
    summary: 'Lead a regional stabilization contingent under SADC joint mandate.',
    rewardHint: '+P8,500 Deployment Pay · +6 Readiness · +5 Influence · Star Medal',
  },
  {
    id: 'tactical_exercises',
    title: 'Tactical Exercises & Officer Briefing',
    minRankIndex: MILITARY_COMMISSIONED_START_INDEX,
    minRankLabel: 'Commissioned Officer (2Lt+)',
    stressCost: 10,
    summary: 'Command combined-arms field drills and mentor junior lieutenants.',
    rewardHint: '+7 Readiness · +5 Discipline · +2 Military Strength · +2 Commendations',
  },
  {
    id: 'air_support_sortie',
    title: 'Air Support & Reconnaissance Sortie',
    minRankIndex: 0,
    minRankLabel: 'Pilot Wings Required',
    requiredBadge: 'pilot_wings',
    requiredBadgeLabel: 'Pilot Wings',
    stressCost: 11,
    summary: 'Fly BDF Air Arm patrol sorties tracking border smuggling and providing tactical airlift.',
    rewardHint: '+P4,200 Flight Ops Pay · +6 Readiness · +4 Influence · +2 Military Strength',
  },
  {
    id: 'commando_raid',
    title: 'Elite Commando Counter-Terror Raid',
    minRankIndex: 2,
    minRankLabel: 'Commando Beret Required',
    requiredBadge: 'commando_beret',
    requiredBadgeLabel: 'Commando Beret',
    stressCost: 15,
    summary: 'Execute a classified special forces night raid against armed syndicate strongholds.',
    rewardHint: '+P6,500 Spec-Ops Bonus · +8 Readiness · +6 Influence · +3 Commendations · Cross Medal',
  },
  {
    id: 'defence_budget',
    title: 'Defence Budget & Procurement Review',
    minRankIndex: 13,
    minRankLabel: 'General Staff (Brigadier+)',
    stressCost: 9,
    hasChoice: true,
    summary: 'Review multi-million Pula armoured vehicle and radar procurement tenders.',
    rewardHint: 'Clean Audit (+Integrity/+P2.4k) OR Skim Funds (High Cash · Court Martial Risk)',
  },
  {
    id: 'national_security_briefing',
    title: 'National Security Briefing (State House)',
    minRankIndex: 13,
    minRankLabel: 'General Staff (Brigadier+)',
    stressCost: 8,
    summary: 'Brief the President & Defence Council directly on threats and force posture.',
    rewardHint: '+6 Influence · +4 Loyalty · +4 Military Strength · +P3,000 Allowance',
  },
];

export interface ForceBadgeSpec {
  id: ForceBadgeId;
  branch: ForceBranch;
  name: string;
  shortLabel: string;
  prestigeBonus: number;
  npcReactionLine: string;
  description: string;
}

export const FORCE_BADGE_SPECS: Record<ForceBadgeId, ForceBadgeSpec> = {
  pilot_wings: {
    id: 'pilot_wings',
    branch: 'military',
    name: 'Pilot Wings',
    shortLabel: 'Pilot Wings',
    prestigeBonus: 5,
    npcReactionLine: 'People keep glancing at the gold Pilot Wings pinned above your breast pocket.',
    description: 'BDF Air Arm aviator wings (+P18,000/yr flight pay & unlocks Air Support sorties).',
  },
  jump_wings: {
    id: 'jump_wings',
    branch: 'military',
    name: 'Jump Wings',
    shortLabel: 'Paratrooper',
    prestigeBonus: 3,
    npcReactionLine: 'Word around town is you earned BDF Paratrooper Jump Wings.',
    description: 'Airborne paratrooper qualification (+10 Readiness, +5 Discipline).',
  },
  commando_beret: {
    id: 'commando_beret',
    branch: 'military',
    name: 'Commando Beret',
    shortLabel: 'Commando',
    prestigeBonus: 6,
    npcReactionLine: 'Your Special Forces Commando Beret draws hushed respect everywhere you walk.',
    description: 'Elite Special Forces qualification (+P12,000/yr ops pay & Commando raids).',
  },
  technical_corps: {
    id: 'technical_corps',
    branch: 'military',
    name: 'Technical Corps Badge',
    shortLabel: 'Tech Corps',
    prestigeBonus: 2,
    npcReactionLine: 'Officers respect your Artillery & Armour engineering credentials.',
    description: 'Artillery, Armour & Engineering badge (faster mid-rank promotion & +8 board score).',
  },
  psc_star: {
    id: 'psc_star',
    branch: 'military',
    name: 'PSC Star / Command Badge',
    shortLabel: 'PSC Star',
    prestigeBonus: 6,
    npcReactionLine: 'Senior officials treat you like general staff material with that PSC Star.',
    description: 'Passed Staff College (Required for Colonel, Brigadier & Commander promotions).',
  },
  detective_shield: {
    id: 'detective_shield',
    branch: 'police',
    name: 'Detective Shield',
    shortLabel: 'CID Shield',
    prestigeBonus: 5,
    npcReactionLine: 'Your CID Detective Shield makes shady dealers noticeably nervous.',
    description: 'Criminal Investigation badge (+18% search/arrest hit rate & +P600 case bonus).',
  },
  tactical_unit: {
    id: 'tactical_unit',
    branch: 'police',
    name: 'Tactical Unit Badge',
    shortLabel: 'SSG Tactical',
    prestigeBonus: 4,
    npcReactionLine: 'Folks recognize the Special Support Group tactical insignia immediately.',
    description: 'Police SSG tactical badge (+8 Discipline, +8 Readiness, +P800 tactical arrest bonus).',
  },
  traffic_wings: {
    id: 'traffic_wings',
    branch: 'police',
    name: 'Traffic Wings Badge',
    shortLabel: 'Traffic Wing',
    prestigeBonus: 2,
    npcReactionLine: 'Motorists straighten up the second they spot your Highway Patrol wings.',
    description: 'Highway Patrol badge (+P6,000/yr patrol allowance & +P450 checkpoint stipend).',
  },
  cyber_pin: {
    id: 'cyber_pin',
    branch: 'police',
    name: 'Forensics / Cyber Pin',
    shortLabel: 'Cyber CID',
    prestigeBonus: 4,
    npcReactionLine: 'Rumour says your Cybercrime unit traces every leaked screenshot in Gaborone.',
    description: 'Cybercrime & Forensics pin (uncovers fraud/leak suspects & +P900 forensic bonus).',
  },
  command_ribbon: {
    id: 'command_ribbon',
    branch: 'police',
    name: 'Command Ribbon / Star',
    shortLabel: 'Cmd Ribbon',
    prestigeBonus: 6,
    npcReactionLine: 'Senior magistrates greet your Police Command College ribbon with deference.',
    description: 'Senior Police Command College (Required for Assistant Commissioner to Commissioner).',
  },
};

export interface ForceSpecialistCourseSpec {
  id: ForceSpecialistCourseId;
  branch: ForceBranch;
  title: string;
  badgeId: ForceBadgeId;
  cost: number;
  apCost: number;
  stressCost: number;
  minRankIndex: number;
  minRankLabel: string;
  minSmarts: number;
  minDiscipline: number;
  minReadiness: number;
  basePassRate: number;
  annualPayBonus: number;
  boardScoreBonus: number;
  requiredForSeniorCommand?: boolean;
  perkSummary: string;
  description: string;
}

export const FORCE_SPECIALIST_COURSES: ForceSpecialistCourseSpec[] = [
  // MILITARY / BDF COURSES
  {
    id: 'mil_pilot',
    branch: 'military',
    title: 'Military Pilot Course',
    badgeId: 'pilot_wings',
    cost: 8500,
    apCost: 1,
    stressCost: 12,
    minRankIndex: 0,
    minRankLabel: 'All Ranks (Private+)',
    minSmarts: 55,
    minDiscipline: 60,
    minReadiness: 55,
    basePassRate: 0.78,
    annualPayBonus: 18000,
    boardScoreBonus: 8,
    perkSummary: 'Pilot Wings · +P18,000/yr Flight Pay · Air Support Sorties',
    description: 'Train at Thebephatshwa Air Base to earn gold Pilot Wings, flight pay, and Air Arm sorties.',
  },
  {
    id: 'mil_paratrooper',
    branch: 'military',
    title: 'Paratrooper / Airborne Course',
    badgeId: 'jump_wings',
    cost: 3500,
    apCost: 1,
    stressCost: 14,
    minRankIndex: 0,
    minRankLabel: 'All Ranks (Private+)',
    minSmarts: 40,
    minDiscipline: 58,
    minReadiness: 58,
    basePassRate: 0.84,
    annualPayBonus: 4500,
    boardScoreBonus: 6,
    perkSummary: 'Jump Wings · +10 Readiness · +5 Discipline · +P4,500/yr',
    description: 'Complete static-line airborne jumps to earn silver Jump Wings and boost combat readiness.',
  },
  {
    id: 'mil_commando',
    branch: 'military',
    title: 'Special Forces / Commando Selection',
    badgeId: 'commando_beret',
    cost: 6000,
    apCost: 1,
    stressCost: 18,
    minRankIndex: 2,
    minRankLabel: 'Corporal+ (Rank 3+)',
    minSmarts: 50,
    minDiscipline: 68,
    minReadiness: 68,
    basePassRate: 0.62,
    annualPayBonus: 12000,
    boardScoreBonus: 10,
    perkSummary: 'Commando Beret · +P12,000/yr · Elite Commando Raids · +8 Infl',
    description: 'Grueling selection endurance week. Earn the Commando Beret, massive prestige & elite raids.',
  },
  {
    id: 'mil_technical_corps',
    branch: 'military',
    title: 'Artillery, Armour & Engineering',
    badgeId: 'technical_corps',
    cost: 4500,
    apCost: 1,
    stressCost: 10,
    minRankIndex: 0,
    minRankLabel: 'All Ranks (Private+)',
    minSmarts: 50,
    minDiscipline: 55,
    minReadiness: 52,
    basePassRate: 0.88,
    annualPayBonus: 6000,
    boardScoreBonus: 8,
    perkSummary: 'Tech Corps Badge · Faster Mid-Rank Promotion (-1 yr) · +6 Readiness',
    description: 'Master mechanized artillery & combat engineering to fast-track mid-rank promotions.',
  },
  {
    id: 'mil_staff_college',
    branch: 'military',
    title: 'Staff College / Senior Command Course',
    badgeId: 'psc_star',
    cost: 14000,
    apCost: 1,
    stressCost: 12,
    minRankIndex: 9,
    minRankLabel: 'Captain+ (Rank 10+)',
    minSmarts: 58,
    minDiscipline: 75,
    minReadiness: 66,
    basePassRate: 0.8,
    annualPayBonus: 15000,
    boardScoreBonus: 12,
    requiredForSeniorCommand: true,
    perkSummary: 'PSC Star · REQUIRED for Colonel / Brigadier / Commander · +10 Infl',
    description: 'Joint Defence Staff College qualification mandatory for General Staff and Commander boards.',
  },
  // POLICE SERVICE COURSES
  {
    id: 'pol_cid',
    branch: 'police',
    title: 'CID / Criminal Investigation Course',
    badgeId: 'detective_shield',
    cost: 4200,
    apCost: 1,
    stressCost: 10,
    minRankIndex: 0,
    minRankLabel: 'All Ranks (S/Cst+)',
    minSmarts: 50,
    minDiscipline: 55,
    minReadiness: 50,
    basePassRate: 0.86,
    annualPayBonus: 7000,
    boardScoreBonus: 8,
    perkSummary: 'Detective Shield · +18% Search/Arrest Detection · +P600 Case Bonus',
    description: 'Qualify as a CID Detective with sharper interrogation, warrant tracking & clearance bonuses.',
  },
  {
    id: 'pol_ssg',
    branch: 'police',
    title: 'Tactical / Special Support Group (SSG)',
    badgeId: 'tactical_unit',
    cost: 4800,
    apCost: 1,
    stressCost: 15,
    minRankIndex: 0,
    minRankLabel: 'All Ranks (S/Cst+)',
    minSmarts: 42,
    minDiscipline: 62,
    minReadiness: 62,
    basePassRate: 0.78,
    annualPayBonus: 8000,
    boardScoreBonus: 8,
    perkSummary: 'Tactical Unit Badge · +8 Discipline · +8 Readiness · +P800 Arrest Bonus',
    description: 'Tactical response & riot control wing boosting Discipline, Readiness & high-risk arrest payouts.',
  },
  {
    id: 'pol_traffic',
    branch: 'police',
    title: 'Traffic & Highway Patrol Wing',
    badgeId: 'traffic_wings',
    cost: 2800,
    apCost: 1,
    stressCost: 9,
    minRankIndex: 0,
    minRankLabel: 'All Ranks (S/Cst+)',
    minSmarts: 38,
    minDiscipline: 52,
    minReadiness: 50,
    basePassRate: 0.92,
    annualPayBonus: 6000,
    boardScoreBonus: 6,
    perkSummary: 'Traffic Wings · +P6,000/yr Patrol Pay · +P450 Roadblock Hit Bonus',
    description: 'Earn Traffic & Highway Patrol wings for extra annual patrol allowance and roadblock stipends.',
  },
  {
    id: 'pol_cyber_forensics',
    branch: 'police',
    title: 'Cybercrime & Digital Forensics',
    badgeId: 'cyber_pin',
    cost: 5500,
    apCost: 1,
    stressCost: 11,
    minRankIndex: 1,
    minRankLabel: 'Constable+ (Rank 2+)',
    minSmarts: 56,
    minDiscipline: 60,
    minReadiness: 52,
    basePassRate: 0.84,
    annualPayBonus: 9500,
    boardScoreBonus: 9,
    perkSummary: 'Cyber Pin · Solves FB Leaks, Fraud & Embezzlement · +P900 Bonus',
    description: 'Trace online harassment, financial fraud & embezzlement trails for superior conviction rates.',
  },
  {
    id: 'pol_command_college',
    branch: 'police',
    title: 'Senior Police Command College',
    badgeId: 'command_ribbon',
    cost: 13500,
    apCost: 1,
    stressCost: 12,
    minRankIndex: 8,
    minRankLabel: 'Superintendent+ (Rank 9+)',
    minSmarts: 58,
    minDiscipline: 75,
    minReadiness: 65,
    basePassRate: 0.8,
    annualPayBonus: 16000,
    boardScoreBonus: 12,
    requiredForSeniorCommand: true,
    perkSummary: 'Command Ribbon · REQUIRED for Asst. Commissioner to Commissioner',
    description: 'Executive policing command college required before Assistant, Deputy & Police Commissioner boards.',
  },
];

export function getCoursesForBranch(branch: ForceBranch): ForceSpecialistCourseSpec[] {
  return FORCE_SPECIALIST_COURSES.filter((c) => c.branch === branch);
}

export function getForceBadgeSpec(badgeId: ForceBadgeId): ForceBadgeSpec {
  return FORCE_BADGE_SPECS[badgeId];
}

export function hasForceBadge(
  state: Pick<GameState, 'forceCareer'>,
  badgeId: ForceBadgeId
): boolean {
  return Boolean(state.forceCareer?.earnedBadges?.includes(badgeId));
}

export function getCoursePayBonus(fc?: ForceCareerState | null): number {
  if (!fc) return 0;
  const completed = new Set(fc.completedCourses ?? []);
  return FORCE_SPECIALIST_COURSES.reduce(
    (sum, c) => (completed.has(c.id) ? sum + c.annualPayBonus : sum),
    0
  );
}

export function getBadgePrestigeSummary(state: Pick<GameState, 'forceCareer'>): {
  badges: ForceBadgeSpec[];
  prestigeBonus: number;
  headlineLabel: string | null;
  reactionLine: string | null;
} {
  const earned = state.forceCareer?.earnedBadges ?? [];
  if (earned.length === 0) {
    return { badges: [], prestigeBonus: 0, headlineLabel: null, reactionLine: null };
  }
  const specs = earned
    .map((id) => FORCE_BADGE_SPECS[id])
    .filter((b): b is ForceBadgeSpec => Boolean(b));
  const prestigeBonus = Math.min(18, specs.reduce((s, b) => s + b.prestigeBonus, 0));
  const topBadge = [...specs].sort((a, b) => b.prestigeBonus - a.prestigeBonus)[0] ?? null;
  return {
    badges: specs,
    prestigeBonus,
    headlineLabel: topBadge?.name ?? null,
    reactionLine: topBadge?.npcReactionLine ?? null,
  };
}

export interface UniformInsigniaSpec {
  tier:
    | 'recruit'
    | 'nco'
    | 'warrant'
    | 'junior_officer'
    | 'field_officer'
    | 'senior_command'
    | 'top_commander';
  chevrons: number;
  bars: number;
  pips: number;
  hasCrownOrCoat: boolean;
  hasCrossedSwords: boolean;
  hasLaurel: boolean;
  badgeLabel: string;
}

function clamp(n: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(n)));
}

function fmtPula(n: number): string {
  return `P${Math.round(n).toLocaleString('en-US')}`;
}

function mkLog(
  age: number,
  year: number,
  category: LifeLogEntry['category'],
  headline: string,
  detail: string
): LifeLogEntry {
  return {
    id: `log_frc_${year}_${Math.random().toString(36).slice(2, 8)}`,
    age,
    year,
    category,
    headline,
    detail,
  };
}

function mkServiceEntry(
  year: number,
  tone: ForceServiceEntry['tone'],
  headline: string,
  detail: string
): ForceServiceEntry {
  return {
    id: `fsvc_${year}_${Math.random().toString(36).slice(2, 8)}`,
    year,
    tone,
    headline,
    detail,
  };
}

export function getRanksForBranch(branch: ForceBranch): ForceRankSpec[] {
  return branch === 'police' ? POLICE_RANKS : MILITARY_RANKS;
}

export function getForceRankSpec(branch: ForceBranch, rankIndex: number): ForceRankSpec {
  const list = getRanksForBranch(branch);
  const clamped = Math.max(0, Math.min(list.length - 1, Math.round(rankIndex)));
  return list[clamped];
}

export function hasUniversityDegree(state: Pick<GameState, 'degree' | 'earnedQualifications'>): boolean {
  if (state.degree) return true;
  return (state.earnedQualifications ?? []).some(
    (q) => q.level === 'degree' || q.level === 'phd'
  );
}

export function hasBlockingCriminalRecord(
  state: Pick<GameState, 'criminalRecord' | 'treasonWarrantActive'>
): boolean {
  return (state.criminalRecord ?? []).length > 0 || Boolean(state.treasonWarrantActive);
}

export function getEnlistmentEntrySpec(
  branch: ForceBranch,
  hasDegree: boolean
): ForceRankSpec {
  const ranks = getRanksForBranch(branch);
  if (branch === 'police') {
    return ranks[hasDegree ? POLICE_COMMISSIONED_START_INDEX : 0];
  }
  return ranks[hasDegree ? MILITARY_COMMISSIONED_START_INDEX : 0];
}

export function isServingInForce(
  state: Pick<GameState, 'forceCareer'>,
  branch?: ForceBranch
): boolean {
  if (!state.forceCareer?.active) return false;
  if (branch && state.forceCareer.branch !== branch) return false;
  return true;
}

export function isTopForceCommander(state: Pick<GameState, 'forceCareer'>): ForceBranch | null {
  if (!state.forceCareer?.active) return null;
  if (state.forceCareer.branch === 'police' && state.forceCareer.rankIndex >= POLICE_RANKS.length - 1) {
    return 'police';
  }
  if (state.forceCareer.branch === 'military' && state.forceCareer.rankIndex >= MILITARY_RANKS.length - 1) {
    return 'military';
  }
  return null;
}

export function getUniformInsigniaSpec(branch: ForceBranch, rankIndex: number): UniformInsigniaSpec {
  const ranks = getRanksForBranch(branch);
  const idx = Math.max(0, Math.min(ranks.length - 1, rankIndex));

  if (branch === 'police') {
    if (idx === 0) {
      return {
        tier: 'recruit',
        chevrons: 0,
        bars: 1,
        pips: 0,
        hasCrownOrCoat: false,
        hasCrossedSwords: false,
        hasLaurel: false,
        badgeLabel: 'Recruit Shoulder Bar',
      };
    }
    if (idx <= 3) {
      return {
        tier: 'nco',
        chevrons: idx,
        bars: 0,
        pips: 0,
        hasCrownOrCoat: false,
        hasCrossedSwords: false,
        hasLaurel: false,
        badgeLabel: `${idx} NCO Chevron${idx > 1 ? 's' : ''}`,
      };
    }
    if (idx === 4) {
      return {
        tier: 'warrant',
        chevrons: 3,
        bars: 1,
        pips: 1,
        hasCrownOrCoat: false,
        hasCrossedSwords: false,
        hasLaurel: false,
        badgeLabel: 'Sub-Inspector Bar & Star',
      };
    }
    if (idx <= 6) {
      const pips = idx === 5 ? 2 : 3;
      return {
        tier: 'junior_officer',
        chevrons: 0,
        bars: 0,
        pips,
        hasCrownOrCoat: false,
        hasCrossedSwords: false,
        hasLaurel: false,
        badgeLabel: `${pips} Officer Pips`,
      };
    }
    if (idx <= 9) {
      return {
        tier: 'field_officer',
        chevrons: 0,
        bars: 0,
        pips: idx - 6,
        hasCrownOrCoat: true,
        hasCrossedSwords: false,
        hasLaurel: false,
        badgeLabel: `Shield + ${idx - 6} Pip${idx - 6 > 1 ? 's' : ''}`,
      };
    }
    if (idx <= 11) {
      return {
        tier: 'senior_command',
        chevrons: 0,
        bars: 0,
        pips: idx - 9,
        hasCrownOrCoat: true,
        hasCrossedSwords: true,
        hasLaurel: true,
        badgeLabel: 'Crossed Batons & Laurel',
      };
    }
    return {
      tier: 'top_commander',
      chevrons: 0,
      bars: 0,
      pips: 3,
      hasCrownOrCoat: true,
      hasCrossedSwords: true,
      hasLaurel: true,
      badgeLabel: 'Commissioner Crest & Laurel',
    };
  }

  // Military (17 ranks: 0-6 NCO/Warrant, 7-12 Officer/Field, 13-16 General Staff)
  if (idx === 0) {
    return {
      tier: 'recruit',
      chevrons: 0,
      bars: 1,
      pips: 0,
      hasCrownOrCoat: false,
      hasCrossedSwords: false,
      hasLaurel: false,
      badgeLabel: 'Enlisted Epaulette',
    };
  }
  if (idx <= 4) {
    return {
      tier: 'nco',
      chevrons: idx,
      bars: 0,
      pips: 0,
      hasCrownOrCoat: false,
      hasCrossedSwords: false,
      hasLaurel: false,
      badgeLabel: `${idx} NCO Chevron${idx > 1 ? 's' : ''}`,
    };
  }
  if (idx <= 6) {
    return {
      tier: 'warrant',
      chevrons: 0,
      bars: 0,
      pips: idx === 5 ? 1 : 2,
      hasCrownOrCoat: true,
      hasCrossedSwords: false,
      hasLaurel: idx === 6,
      badgeLabel: idx === 5 ? 'WO2 Laurel Crown' : 'WO1 Coat of Arms',
    };
  }
  if (idx <= 9) {
    const pips = idx - 6; // 1, 2, 3
    return {
      tier: 'junior_officer',
      chevrons: 0,
      bars: 0,
      pips,
      hasCrownOrCoat: false,
      hasCrossedSwords: false,
      hasLaurel: false,
      badgeLabel: `${pips} Officer Star${pips > 1 ? 's' : ''}`,
    };
  }
  if (idx <= 12) {
    return {
      tier: 'field_officer',
      chevrons: 0,
      bars: 0,
      pips: idx - 9,
      hasCrownOrCoat: true,
      hasCrossedSwords: false,
      hasLaurel: false,
      badgeLabel: `Crest + ${idx - 9} Star${idx - 9 > 1 ? 's' : ''}`,
    };
  }
  if (idx <= 15) {
    return {
      tier: 'senior_command',
      chevrons: 0,
      bars: 0,
      pips: idx - 12,
      hasCrownOrCoat: true,
      hasCrossedSwords: true,
      hasLaurel: true,
      badgeLabel: `Crossed Swords + ${idx - 12} Star${idx - 12 > 1 ? 's' : ''}`,
    };
  }
  return {
    tier: 'top_commander',
    chevrons: 0,
    bars: 0,
    pips: 4,
    hasCrownOrCoat: true,
    hasCrossedSwords: true,
    hasLaurel: true,
    badgeLabel: 'Commander 4-Star & Crossed Swords',
  };
}

export interface ForcePromotionRequirements {
  tierLabel:
    | 'Junior Enlisted'
    | 'Mid-Rank Command'
    | 'Senior Selection Board'
    | 'Supreme Command Board';
  minYearsInRank: number;
  minYearsServed: number;
  minDiscipline: number;
  minReadiness: number;
  minInfluence: number;
  minCourses: number;
  minMedals: number;
  minCommendations: number;
  requiredBadge: ForceBadgeId | null;
  requiredBadgeName: string | null;
  cleanRecentScandalYears: number;
  boardCompetitive: boolean;
  rivalBenchmark: number;
}

export interface ForcePromotionCheckItem {
  label: string;
  met: boolean;
  detail: string;
}

export function getRankPromotionRequirements(
  branch: ForceBranch,
  nextRankIndex: number,
  earnedBadges: ForceBadgeId[] = []
): ForcePromotionRequirements {
  const ranks = getRanksForBranch(branch);
  const clampedNext = Math.max(1, Math.min(ranks.length - 1, nextRankIndex));
  const currentSpec = ranks[clampedNext - 1];
  const nextSpec = ranks[clampedNext];
  const hasTechCorps = branch === 'military' && earnedBadges.includes('technical_corps');

  if (branch === 'police') {
    // Junior ranks: 1..3 (Constable, Senior Constable, Sergeant)
    if (clampedNext <= 3) {
      return {
        tierLabel: 'Junior Enlisted',
        minYearsInRank: Math.max(1, currentSpec.minYearsInRank),
        minYearsServed: 0,
        minDiscipline: nextSpec.minDiscipline,
        minReadiness: 50,
        minInfluence: 0,
        minCourses: 0,
        minMedals: 0,
        minCommendations: clampedNext >= 3 ? 1 : 0,
        requiredBadge: null,
        requiredBadgeName: null,
        cleanRecentScandalYears: 0,
        boardCompetitive: false,
        rivalBenchmark: 0,
      };
    }
    // Mid ranks: 4..8 (Sub-Inspector .. Superintendent)
    if (clampedNext <= 8) {
      const minCourses = clampedNext >= 6 ? 1 : 0;
      const minComm = clampedNext >= 7 ? 3 : clampedNext >= 5 ? 2 : 1;
      return {
        tierLabel: 'Mid-Rank Command',
        minYearsInRank: clampedNext >= 7 ? 2 : Math.max(2, currentSpec.minYearsInRank),
        minYearsServed: clampedNext >= 7 ? 4 : 0,
        minDiscipline: Math.max(nextSpec.minDiscipline, 64 + (clampedNext - 4) * 3),
        minReadiness: 58 + (clampedNext - 4) * 3,
        minInfluence: clampedNext >= 7 ? 14 : clampedNext >= 5 ? 8 : 0,
        minCourses,
        minMedals: 0,
        minCommendations: minComm,
        requiredBadge: null,
        requiredBadgeName: null,
        cleanRecentScandalYears: clampedNext >= 7 ? 2 : 0,
        boardCompetitive: false,
        rivalBenchmark: 0,
      };
    }
    // Senior & Top Command: 9 (Snr Supt), 10 (ACP), 11 (DCP), 12 (Police Commissioner)
    const isCommissioner = clampedNext === ranks.length - 1;
    const needsCommandCollege = clampedNext >= 10;
    return {
      tierLabel: isCommissioner ? 'Supreme Command Board' : 'Senior Selection Board',
      minYearsInRank: isCommissioner ? 4 : 3,
      minYearsServed: isCommissioner ? 10 : clampedNext >= 10 ? 7 : 5,
      minDiscipline: isCommissioner ? 90 : 80 + (clampedNext - 9) * 3,
      minReadiness: isCommissioner ? 82 : 72 + (clampedNext - 9) * 3,
      minInfluence: isCommissioner ? 50 : 22 + (clampedNext - 9) * 9,
      minCourses: isCommissioner ? 3 : clampedNext >= 10 ? 2 : 1,
      minMedals: isCommissioner ? 2 : clampedNext >= 11 ? 2 : 1,
      minCommendations: isCommissioner ? 10 : 4 + (clampedNext - 9) * 2,
      requiredBadge: needsCommandCollege ? 'command_ribbon' : null,
      requiredBadgeName: needsCommandCollege ? 'Command Ribbon (Senior Police Command College)' : null,
      cleanRecentScandalYears: isCommissioner ? 5 : 4,
      boardCompetitive: true,
      rivalBenchmark: isCommissioner ? 82 : 66 + (clampedNext - 9) * 5,
    };
  }

  // MILITARY (17 ranks: 0..16)
  // Junior ranks: 1..3 (Lance Corporal, Corporal, Sergeant)
  if (clampedNext <= 3) {
    return {
      tierLabel: 'Junior Enlisted',
      minYearsInRank: Math.max(1, currentSpec.minYearsInRank),
      minYearsServed: 0,
      minDiscipline: nextSpec.minDiscipline,
      minReadiness: 50,
      minInfluence: 0,
      minCourses: 0,
      minMedals: 0,
      minCommendations: clampedNext >= 3 ? 1 : 0,
      requiredBadge: null,
      requiredBadgeName: null,
      cleanRecentScandalYears: 0,
      boardCompetitive: false,
      rivalBenchmark: 0,
    };
  }
  // Mid ranks: 4..10 (Staff Sergeant .. Major)
  if (clampedNext <= 10) {
    const baseYears = clampedNext >= 9 ? 3 : 2;
    const minYearsInRank = hasTechCorps ? Math.max(1, baseYears - 1) : baseYears;
    const minCourses = clampedNext >= 8 ? 1 : 0;
    const minComm = clampedNext >= 9 ? 3 : clampedNext >= 6 ? 2 : 1;
    return {
      tierLabel: 'Mid-Rank Command',
      minYearsInRank,
      minYearsServed: clampedNext >= 9 ? 4 : 0,
      minDiscipline: Math.max(nextSpec.minDiscipline, 62 + (clampedNext - 4) * 2),
      minReadiness: 58 + (clampedNext - 4) * 2,
      minInfluence: clampedNext >= 9 ? 14 : clampedNext >= 7 ? 8 : 0,
      minCourses,
      minMedals: clampedNext >= 10 ? 1 : 0,
      minCommendations: minComm,
      requiredBadge: null,
      requiredBadgeName: null,
      cleanRecentScandalYears: clampedNext >= 9 ? 2 : 0,
      boardCompetitive: false,
      rivalBenchmark: 0,
    };
  }
  // Senior & Top Command: 11 (Lt Col), 12 (Colonel), 13 (Brigadier), 14 (Maj Gen), 15 (Lt Gen), 16 (Commander)
  const isCommander = clampedNext === ranks.length - 1;
  const needsPscStar = clampedNext >= 12;
  const baseSeniorYears = isCommander ? 4 : 3;
  return {
    tierLabel: isCommander ? 'Supreme Command Board' : 'Senior Selection Board',
    minYearsInRank:
      clampedNext === 11 && hasTechCorps ? Math.max(2, baseSeniorYears - 1) : baseSeniorYears,
    minYearsServed: isCommander ? 12 : 5 + (clampedNext - 11),
    minDiscipline: isCommander ? 92 : 78 + (clampedNext - 11) * 3,
    minReadiness: isCommander ? 85 : 74 + (clampedNext - 11) * 2,
    minInfluence: isCommander ? 58 : 22 + (clampedNext - 11) * 7,
    minCourses: isCommander ? 3 : clampedNext >= 13 ? 2 : 1,
    minMedals: isCommander ? 3 : clampedNext >= 13 ? 2 : 1,
    minCommendations: isCommander ? 12 : 4 + (clampedNext - 11) * 2,
    requiredBadge: needsPscStar ? 'psc_star' : null,
    requiredBadgeName: needsPscStar ? 'PSC Star (Staff College / Senior Command)' : null,
    cleanRecentScandalYears: isCommander ? 5 : 4,
    boardCompetitive: true,
    rivalBenchmark: isCommander ? 84 : 64 + (clampedNext - 11) * 4,
  };
}

export function computeForceBoardScore(
  state: GameState,
  nextRankIndex: number
): {
  playerScore: number;
  rivalBenchmark: number;
  breakdown: {
    disciplineAndReadiness: number;
    badgesAndCourses: number;
    medalsAndCommendations: number;
    influenceAndApproval: number;
    tenureBonus: number;
    iaPenalty: number;
  };
} {
  const fc = state.forceCareer;
  if (!fc) {
    return {
      playerScore: 0,
      rivalBenchmark: 75,
      breakdown: {
        disciplineAndReadiness: 0,
        badgesAndCourses: 0,
        medalsAndCommendations: 0,
        influenceAndApproval: 0,
        tenureBonus: 0,
        iaPenalty: 0,
      },
    };
  }
  const reqs = getRankPromotionRequirements(fc.branch, nextRankIndex, fc.earnedBadges ?? []);
  const disciplineAndReadiness = Math.round(
    (Math.min(100, fc.discipline) * 0.2 + Math.min(100, fc.readiness) * 0.14)
  ); // max 34
  const badges = fc.earnedBadges ?? [];
  const courseScore = badges.reduce((sum, b) => {
    const spec = FORCE_SPECIALIST_COURSES.find((c) => c.badgeId === b);
    return sum + (spec?.boardScoreBonus ?? 5);
  }, 0);
  const badgesAndCourses = Math.min(26, courseScore);
  const medalsAndCommendations = Math.min(
    18,
    fc.medals.length * 4 + Math.floor(fc.commendations / 2)
  );
  const influenceAndApproval = Math.min(
    20,
    Math.round(state.influence * 0.22 + state.stats.approval * 0.1)
  );
  const tenureBonus = Math.min(
    10,
    Math.max(0, fc.yearsInRank - reqs.minYearsInRank) * 4 + Math.floor(fc.yearsServed / 4)
  );
  const iaPenalty = Math.min(18, fc.internalAffairsInvestigations * 6 + fc.bribesTaken * 6);
  const rawScore =
    disciplineAndReadiness +
    badgesAndCourses +
    medalsAndCommendations +
    influenceAndApproval +
    tenureBonus -
    iaPenalty;

  return {
    playerScore: clamp(rawScore, 0, 100),
    rivalBenchmark: reqs.rivalBenchmark,
    breakdown: {
      disciplineAndReadiness,
      badgesAndCourses,
      medalsAndCommendations,
      influenceAndApproval,
      tenureBonus,
      iaPenalty,
    },
  };
}

export function getForcePromotionProgress(state: GameState): {
  canPromoteNow: boolean;
  isTopRank: boolean;
  nextRankTitle: string | null;
  progressPct: number;
  yearsDone: number;
  yearsNeeded: number;
  disciplineCurrent: number;
  disciplineNeeded: number;
  blockedReason: string | null;
  requirements: ForcePromotionRequirements | null;
  checklist: ForcePromotionCheckItem[];
  boardScore: number;
} {
  const fc = state.forceCareer;
  if (!fc || !fc.active) {
    return {
      canPromoteNow: false,
      isTopRank: false,
      nextRankTitle: null,
      progressPct: 0,
      yearsDone: 0,
      yearsNeeded: 1,
      disciplineCurrent: 0,
      disciplineNeeded: 50,
      blockedReason: 'Not currently serving.',
      requirements: null,
      checklist: [],
      boardScore: 0,
    };
  }
  const ranks = getRanksForBranch(fc.branch);
  const current = getForceRankSpec(fc.branch, fc.rankIndex);
  if (fc.rankIndex >= ranks.length - 1) {
    return {
      canPromoteNow: false,
      isTopRank: true,
      nextRankTitle: null,
      progressPct: 100,
      yearsDone: fc.yearsInRank,
      yearsNeeded: 0,
      disciplineCurrent: fc.discipline,
      disciplineNeeded: current.minDiscipline,
      blockedReason: null,
      requirements: null,
      checklist: [],
      boardScore: 100,
    };
  }

  const next = ranks[fc.rankIndex + 1];
  const earnedBadges = fc.earnedBadges ?? [];
  const completedCourses = fc.completedCourses ?? [];
  const reqs = getRankPromotionRequirements(fc.branch, next.index, earnedBadges);
  const criminalBlocked = hasBlockingCriminalRecord(state);
  const recentScandalBlocked =
    reqs.cleanRecentScandalYears > 0 &&
    typeof fc.lastScandalYear === 'number' &&
    state.year - fc.lastScandalYear < reqs.cleanRecentScandalYears;

  const checklist: ForcePromotionCheckItem[] = [
    {
      label: 'Rank Tenure',
      met: fc.yearsInRank >= reqs.minYearsInRank,
      detail: `${fc.yearsInRank}/${reqs.minYearsInRank} yr(s)`,
    },
    {
      label: 'Discipline',
      met: fc.discipline >= reqs.minDiscipline,
      detail: `${fc.discipline}/${reqs.minDiscipline}%`,
    },
    {
      label: 'Readiness',
      met: fc.readiness >= reqs.minReadiness,
      detail: `${fc.readiness}/${reqs.minReadiness}%`,
    },
  ];

  if (reqs.minYearsServed > 0) {
    checklist.push({
      label: 'Total Service',
      met: fc.yearsServed >= reqs.minYearsServed,
      detail: `${fc.yearsServed}/${reqs.minYearsServed} yrs`,
    });
  }
  if (reqs.minInfluence > 0) {
    checklist.push({
      label: 'Influence',
      met: state.influence >= reqs.minInfluence,
      detail: `${state.influence}/${reqs.minInfluence}`,
    });
  }
  if (reqs.minCommendations > 0) {
    checklist.push({
      label: 'Commendations',
      met: fc.commendations >= reqs.minCommendations,
      detail: `${fc.commendations}/${reqs.minCommendations}`,
    });
  }
  if (reqs.minCourses > 0) {
    checklist.push({
      label: 'Specialist Courses',
      met: completedCourses.length >= reqs.minCourses,
      detail: `${completedCourses.length}/${reqs.minCourses}`,
    });
  }
  if (reqs.minMedals > 0) {
    checklist.push({
      label: 'Service Medals',
      met: fc.medals.length >= reqs.minMedals,
      detail: `${fc.medals.length}/${reqs.minMedals}`,
    });
  }
  if (reqs.requiredBadge) {
    checklist.push({
      label: reqs.requiredBadgeName ?? 'Command College',
      met: earnedBadges.includes(reqs.requiredBadge),
      detail: earnedBadges.includes(reqs.requiredBadge) ? 'Earned' : 'Required',
    });
  }
  if (reqs.cleanRecentScandalYears > 0) {
    checklist.push({
      label: 'Clean Conduct',
      met: !criminalBlocked && !recentScandalBlocked,
      detail: recentScandalBlocked
        ? `Recent IA/scandal (${fc.lastScandalYear})`
        : criminalBlocked
        ? 'Criminal record'
        : `Clean (${reqs.cleanRecentScandalYears}y)`,
    });
  }

  const metCount = checklist.filter((c) => c.met).length;
  const baseRatio = checklist.length > 0 ? metCount / checklist.length : 1;
  const yearRatio = Math.min(1, fc.yearsInRank / Math.max(1, reqs.minYearsInRank));
  const discRatio = Math.min(1, fc.discipline / Math.max(1, reqs.minDiscipline));
  const progressPct = Math.round((baseRatio * 0.6 + yearRatio * 0.2 + discRatio * 0.2) * 100);

  let blockedReason: string | null = null;
  if (criminalBlocked) {
    blockedReason = `Criminal record blocks promotion (${state.criminalRecord[0] ?? 'Warrant'})`;
  } else if (recentScandalBlocked) {
    const yearsWait = reqs.cleanRecentScandalYears - (state.year - (fc.lastScandalYear ?? state.year));
    blockedReason = `Recent IA/scandal on file (${fc.lastScandalYear}) — wait ${Math.max(1, yearsWait)} clean yr(s) before ${next.title}.`;
  } else if (reqs.requiredBadge && !earnedBadges.includes(reqs.requiredBadge)) {
    blockedReason = `Requires ${reqs.requiredBadgeName} before ${next.title}.`;
  } else if (fc.discipline < reqs.minDiscipline) {
    blockedReason = `Needs ${reqs.minDiscipline}% Discipline (currently ${fc.discipline}%).`;
  } else if (fc.readiness < reqs.minReadiness) {
    blockedReason = `Needs ${reqs.minReadiness}% Readiness (currently ${fc.readiness}%).`;
  } else if (completedCourses.length < reqs.minCourses) {
    blockedReason = `Needs ${reqs.minCourses} specialist course(s) (${completedCourses.length}/${reqs.minCourses}).`;
  } else if (fc.medals.length < reqs.minMedals) {
    blockedReason = `Needs ${reqs.minMedals} service medal(s) (${fc.medals.length}/${reqs.minMedals}).`;
  } else if (fc.commendations < reqs.minCommendations) {
    blockedReason = `Needs ${reqs.minCommendations} commendation(s) (${fc.commendations}/${reqs.minCommendations}).`;
  } else if (state.influence < reqs.minInfluence) {
    blockedReason = `Needs ${reqs.minInfluence} Influence (currently ${state.influence}).`;
  } else if (fc.yearsServed < reqs.minYearsServed) {
    blockedReason = `Needs ${reqs.minYearsServed} total years served (${fc.yearsServed}/${reqs.minYearsServed}).`;
  } else if (fc.yearsInRank < reqs.minYearsInRank) {
    blockedReason = `Needs ${reqs.minYearsInRank - fc.yearsInRank} more yr(s) in current rank.`;
  }

  const boardScore = computeForceBoardScore(state, next.index).playerScore;

  return {
    canPromoteNow: blockedReason === null,
    isTopRank: false,
    nextRankTitle: next.title,
    progressPct,
    yearsDone: fc.yearsInRank,
    yearsNeeded: reqs.minYearsInRank,
    disciplineCurrent: fc.discipline,
    disciplineNeeded: reqs.minDiscipline,
    blockedReason,
    requirements: reqs,
    checklist,
    boardScore,
  };
}

export function buildForceVacancies(
  state: GameState | undefined,
  year: number
): JobVacancy[] {
  const hasDeg = state ? hasUniversityDegree(state) : false;
  const polEntry = getEnlistmentEntrySpec('police', hasDeg);
  const milEntry = getEnlistmentEntrySpec('military', hasDeg);

  const policeVacancy: JobVacancy = {
    id: `vac_force_police_${year}`,
    title: hasDeg
      ? `Police Officer Cadet (${polEntry.title})`
      : `Police Recruit (${polEntry.title})`,
    employer: 'Botswana Police Service',
    sector: 'Security',
    annualSalary: polEntry.salary,
    requiredLevel: 'none',
    preferredField: null,
    requiredExperienceYears: 0,
    minSmarts: hasDeg ? 52 : 36,
    minAge: 18,
    requiresCleanRecord: true,
    maxLevel: POLICE_RANKS.length,
    promotionRaise: 18000,
    description: hasDeg
      ? 'University Degree bypasses enlisted ranks: commission directly as Inspector with Police arrest & Stop & Search powers.'
      : 'Enlist as Special Constable (Non-Commissioned) with Stop & Search and citizen arrest authority. Earn a degree later to accelerate command.',
    forceBranch: 'police',
    commissioned: hasDeg,
    forceRankIndex: polEntry.index,
  };

  const militaryVacancy: JobVacancy = {
    id: `vac_force_military_${year}`,
    title: hasDeg
      ? `BDF Officer Cadet (${milEntry.title})`
      : `BDF Enlisted Recruit (${milEntry.title})`,
    employer: 'Botswana Defence Force',
    sector: 'Security',
    annualSalary: milEntry.salary,
    requiredLevel: 'none',
    preferredField: null,
    requiredExperienceYears: 0,
    minSmarts: hasDeg ? 52 : 34,
    minAge: 18,
    requiresCleanRecord: true,
    maxLevel: MILITARY_RANKS.length,
    promotionRaise: 22000,
    description: hasDeg
      ? 'University Degree bypasses Private ranks: commission directly as Second Lieutenant with Tactical Exercises & command ladder to Commander.'
      : 'Enlist as Private (Non-Commissioned) and climb 17 ranks via border ops, peacekeeping, and barracks discipline.',
    forceBranch: 'military',
    commissioned: hasDeg,
    forceRankIndex: milEntry.index,
  };

  return [policeVacancy, militaryVacancy];
}

export function buildForceJobState(
  branch: ForceBranch,
  rankIndex: number,
  existingJob?: CivilianJobState | null,
  forceCareer?: ForceCareerState | null
): CivilianJobState {
  const ranks = getRanksForBranch(branch);
  const spec = getForceRankSpec(branch, rankIndex);
  const employer = branch === 'police' ? 'Botswana Police Service' : 'Botswana Defence Force';
  const coursePay = getCoursePayBonus(forceCareer);
  return {
    id: existingJob?.id ?? `force_${branch}`,
    title: `${spec.title} (${employer})`,
    employer,
    sector: 'Security',
    field: branch === 'military' ? 'military' : 'public_admin',
    salary: spec.salary + coursePay,
    level: spec.index + 1,
    years: existingJob?.years ?? 0,
    maxLevel: ranks.length,
    performance: existingJob?.performance ?? 72,
    bossApproval: existingJob?.bossApproval ?? 72,
    stress: existingJob?.stress ?? 18,
    coworkerRespect: existingJob?.coworkerRespect ?? 70,
    salaryFrozen: false,
    skimmedCount: existingJob?.skimmedCount ?? 0,
    whistleblown: existingJob?.whistleblown ?? false,
    forceBranch: branch,
    commissioned: spec.track === 'commissioned',
    forceRankIndex: spec.index,
  };
}

export function enlistInForce(
  state: GameState,
  branch: ForceBranch,
  vacancyId?: string
): { state: GameState; ok: boolean; message: string } {
  if (state.inPrisonYears > 0 || state.actionPoints <= 0) {
    return { state, ok: false, message: 'Need 1 AP and clean liberty to enlist.' };
  }
  if (state.age < 18) {
    return { state, ok: false, message: 'Must be at least 18 years old to enlist.' };
  }
  if (hasBlockingCriminalRecord(state)) {
    const crime = state.criminalRecord[0] ?? 'Active Warrant';
    return {
      state,
      ok: false,
      message: `Enlistment Blocked: ${branch === 'police' ? 'Police Service' : 'Defence Force'} requires a clean criminal record (${crime}).`,
    };
  }
  if (state.office >= 1 || state.isPartyLeader) {
    return {
      state,
      ok: false,
      message: 'Step down from political office or party leadership before enlisting in uniform.',
    };
  }

  const hasDeg = hasUniversityDegree(state);
  const entry = getEnlistmentEntrySpec(branch, hasDeg);
  const employer = branch === 'police' ? 'Botswana Police Service' : 'Botswana Defence Force';
  const trackLabel = entry.track === 'commissioned' ? 'Commissioned Officer' : 'Non-Commissioned';
  const keptCourses =
    state.forceCareer?.branch === branch ? [...(state.forceCareer.completedCourses ?? [])] : [];
  const keptBadges =
    state.forceCareer?.branch === branch ? [...(state.forceCareer.earnedBadges ?? [])] : [];

  const forceCareer: ForceCareerState = {
    active: true,
    branch,
    track: entry.track,
    rankIndex: entry.index,
    rankTitle: entry.title,
    yearsServed: state.forceCareer?.branch === branch ? state.forceCareer.yearsServed : 0,
    yearsInRank: 0,
    discipline: hasDeg ? 72 : 64,
    readiness: hasDeg ? 70 : 62,
    commendations: state.forceCareer?.commendations ?? 0,
    internalAffairsInvestigations: 0,
    arrestsMade: state.forceCareer?.arrestsMade ?? 0,
    validArrests: state.forceCareer?.validArrests ?? 0,
    wrongfulArrests: state.forceCareer?.wrongfulArrests ?? 0,
    bribesTaken: 0,
    operationsCompleted: state.forceCareer?.operationsCompleted ?? 0,
    operationsDoneThisHalf: [],
    medals: [...(state.forceCareer?.medals ?? [])],
    completedCourses: keptCourses,
    earnedBadges: keptBadges,
    lastPromotionBoardNote: null,
    promotionPassedOverCount: 0,
    lastScandalYear: state.forceCareer?.lastScandalYear ?? null,
    serviceLog: [
      mkServiceEntry(
        state.year,
        'promotion',
        `Commissioned / Enlisted as ${entry.title}`,
        `Joined ${employer} on the ${trackLabel} track (${fmtPula(entry.salary)}/yr).`
      ),
      ...(state.forceCareer?.serviceLog ?? []),
    ].slice(0, 40),
    retiredWithHonor: false,
    courtMartialed: false,
    dismissed: false,
  };

  const nextJob = buildForceJobState(
    branch,
    entry.index,
    { id: vacancyId ?? `force_${branch}_${state.year}` } as CivilianJobState,
    forceCareer
  );

  const msg = hasDeg
    ? `University Degree fast-track! Commissioned directly as ${entry.title} in ${employer} (${fmtPula(entry.salary)}/yr).`
    : `Enlisted in ${employer} as ${entry.title} (Non-Commissioned, ${fmtPula(entry.salary)}/yr).`;

  return {
    ok: true,
    message: msg,
    state: {
      ...state,
      actionPoints: state.actionPoints - 1,
      forceCareer,
      job: nextJob,
      officialResidence:
        state.officialResidence && state.officialResidence !== 'none'
          ? state.officialResidence
          : 'gov_house',
      isRentingHouse: false,
      rentedHousingId: null,
      housingNotice: `${employer} Quarters assigned (P0 rent while serving in uniform).`,
      stateMetrics: {
        ...state.stateMetrics,
        policeStrength:
          branch === 'police'
            ? clamp(state.stateMetrics.policeStrength + 2)
            : state.stateMetrics.policeStrength,
        militaryStrength:
          branch === 'military'
            ? clamp(state.stateMetrics.militaryStrength + 2)
            : state.stateMetrics.militaryStrength,
      },
      logs: [
        mkLog(state.age, state.year, 'victory', `Enlisted: ${entry.title} (${employer})`, msg),
        ...state.logs,
      ].slice(0, 80),
    },
  };
}

function awardMedalIfMissing(
  medals: ForceMedalRecord[],
  id: ForceMedalId,
  name: string,
  year: number,
  description: string
): { medals: ForceMedalRecord[]; awarded: boolean } {
  if (medals.some((m) => m.id === id)) {
    return { medals, awarded: false };
  }
  return {
    awarded: true,
    medals: [{ id, name, awardedYear: year, description }, ...medals],
  };
}

export function promoteForceCareerRank(
  state: GameState,
  reasonNote?: string
): { state: GameState; promoted: boolean; message: string } {
  const fc = state.forceCareer;
  if (!fc || !fc.active) {
    return { state, promoted: false, message: 'Not serving in Police or Military.' };
  }
  if (hasBlockingCriminalRecord(state)) {
    return {
      state,
      promoted: false,
      message: 'Promotion blocked: criminal record disqualifies advancement.',
    };
  }
  const ranks = getRanksForBranch(fc.branch);
  if (fc.rankIndex >= ranks.length - 1) {
    return { state, promoted: false, message: `Already holding top rank: ${fc.rankTitle}.` };
  }
  const nextSpec = ranks[fc.rankIndex + 1];
  const isTopRank = nextSpec.index === ranks.length - 1;
  const employer = fc.branch === 'police' ? 'Botswana Police Service' : 'Botswana Defence Force';

  const nextFc: ForceCareerState = {
    ...fc,
    rankIndex: nextSpec.index,
    rankTitle: nextSpec.title,
    track: nextSpec.track,
    yearsInRank: 0,
    lastPromotionBoardNote: reasonNote ?? null,
    serviceLog: [
      mkServiceEntry(
        state.year,
        'promotion',
        `Promoted to ${nextSpec.title}!`,
        reasonNote ??
          `Advanced in ${employer} (${fmtPula(nextSpec.salary)}/yr). ${nextSpec.perkSummary}`
      ),
      ...fc.serviceLog,
    ].slice(0, 40),
  };

  const nextJob = buildForceJobState(
    fc.branch,
    nextSpec.index,
    {
      ...(state.job ?? ({} as CivilianJobState)),
      years: 0,
      bossApproval: clamp((state.job?.bossApproval ?? 70) + 6),
      performance: 74,
    },
    nextFc
  );

  const influenceBonus = isTopRank ? 15 : 3;
  const approvalBonus = isTopRank ? 8 : 2;
  const followerBonus = isTopRank ? 1500 : 80;
  const msg = isTopRank
    ? `HISTORIC COMMAND APPOINTMENT! Promoted to ${nextSpec.title} (${fmtPula(nextSpec.salary + getCoursePayBonus(nextFc))}/yr) — top rank of ${employer}!`
    : `Promoted to ${nextSpec.title} in ${employer} (${fmtPula(nextSpec.salary + getCoursePayBonus(nextFc))}/yr)!`;

  return {
    promoted: true,
    message: msg,
    state: {
      ...state,
      forceCareer: nextFc,
      job: nextJob,
      influence: clamp(state.influence + influenceBonus),
      following: state.following + followerBonus,
      creditScore: clamp(state.creditScore + 18, 300, 850),
      stats: {
        ...state.stats,
        approval: clamp(state.stats.approval + approvalBonus),
        loyalty: clamp(state.stats.loyalty + (isTopRank ? 10 : 2)),
      },
      logs: [
        mkLog(state.age, state.year, 'victory', `Force Promotion: ${nextSpec.title}`, msg),
        ...state.logs,
      ].slice(0, 80),
    },
  };
}

export function attemptForcePromotionReview(
  state: GameState,
  rng: ForceRng = Math.random
): { state: GameState; promoted: boolean; passedOver: boolean; message: string } {
  const fc = state.forceCareer;
  if (!fc || !fc.active) {
    return { state, promoted: false, passedOver: false, message: 'Not currently serving in uniform.' };
  }
  const progress = getForcePromotionProgress(state);
  if (progress.isTopRank) {
    return {
      state,
      promoted: false,
      passedOver: false,
      message: `Already holding supreme rank: ${fc.rankTitle}.`,
    };
  }
  if (!progress.canPromoteNow || !progress.requirements) {
    return {
      state,
      promoted: false,
      passedOver: false,
      message: `Promotion Board (${fc.rankTitle} -> ${progress.nextRankTitle}): ${progress.blockedReason ?? 'Requirements incomplete.'}`,
    };
  }

  const reqs = progress.requirements;
  if (!reqs.boardCompetitive) {
    const promo = promoteForceCareerRank(
      state,
      `Earned promotion to ${progress.nextRankTitle} after ${fc.yearsInRank} yr(s) with ${fc.discipline}% discipline.`
    );
    return { state: promo.state, promoted: promo.promoted, passedOver: false, message: promo.message };
  }

  const board = computeForceBoardScore(state, fc.rankIndex + 1);
  const rivalVariance = Math.round((rng() - 0.35) * 12);
  const rivalScore = clamp(board.rivalBenchmark + rivalVariance, 55, 96);

  if (board.playerScore < rivalScore) {
    const misses: string[] = [];
    if ((fc.earnedBadges?.length ?? 0) < 3) misses.push('earn another specialist course/wing');
    if (fc.medals.length < 2) misses.push('earn a service medal via field ops');
    if (state.influence < 50) misses.push('raise Influence');
    if (fc.internalAffairsInvestigations > 0) misses.push('offset past Internal Affairs file with extra years in rank');
    const tip = misses.length > 0 ? misses.slice(0, 2).join(' & ') : 'serve another year to strengthen tenure';
    const note = `PASSED OVER for ${progress.nextRankTitle}: Selection Board scored you ${board.playerScore}/100 vs Rival Candidate ${rivalScore}/100. To win next review: ${tip}.`;

    return {
      promoted: false,
      passedOver: true,
      message: note,
      state: {
        ...state,
        forceCareer: {
          ...fc,
          lastPromotionBoardNote: note,
          promotionPassedOverCount: (fc.promotionPassedOverCount ?? 0) + 1,
          serviceLog: [
            mkServiceEntry(state.year, 'discipline', `Passed Over for ${progress.nextRankTitle}`, note),
            ...fc.serviceLog,
          ].slice(0, 40),
        },
        logs: [
          mkLog(state.age, state.year, 'career', `Passed Over: ${progress.nextRankTitle}`, note),
          ...state.logs,
        ].slice(0, 80),
      },
    };
  }

  const promo = promoteForceCareerRank(
    state,
    `Selected by Promotion Board (Score ${board.playerScore}/100 vs Rival ${rivalScore}/100) for ${progress.nextRankTitle}!`
  );
  return { state: promo.state, promoted: promo.promoted, passedOver: false, message: promo.message };
}

export function completeForceSpecialistCourse(
  state: GameState,
  courseId: ForceSpecialistCourseId,
  rng: ForceRng = Math.random
): { state: GameState; ok: boolean; passed: boolean; message: string } {
  const fc = state.forceCareer;
  if (!fc || !fc.active) {
    return { state, ok: false, passed: false, message: 'Must be serving in Police or Military to attend Academy courses.' };
  }
  if (state.inPrisonYears > 0) {
    return { state, ok: false, passed: false, message: 'Academy courses unavailable while incarcerated.' };
  }
  const spec = FORCE_SPECIALIST_COURSES.find((c) => c.id === courseId);
  if (!spec) {
    return { state, ok: false, passed: false, message: 'Unknown specialist course.' };
  }
  if (spec.branch !== fc.branch) {
    return {
      state,
      ok: false,
      passed: false,
      message: `${spec.title} is only open to ${spec.branch === 'police' ? 'Botswana Police Service' : 'Botswana Defence Force'} personnel.`,
    };
  }
  if (hasBlockingCriminalRecord(state)) {
    return { state, ok: false, passed: false, message: 'Criminal record blocks Academy security clearance.' };
  }
  if ((fc.completedCourses ?? []).includes(courseId)) {
    return { state, ok: false, passed: false, message: `Already completed ${spec.title} (${FORCE_BADGE_SPECS[spec.badgeId].name}).` };
  }
  if (fc.rankIndex < spec.minRankIndex) {
    return { state, ok: false, passed: false, message: `Locked: ${spec.title} requires ${spec.minRankLabel}.` };
  }
  if (state.stats.smarts < spec.minSmarts) {
    return { state, ok: false, passed: false, message: `Needs ${spec.minSmarts}+ Smarts for ${spec.title} (currently ${state.stats.smarts}).` };
  }
  if (fc.discipline < spec.minDiscipline) {
    return { state, ok: false, passed: false, message: `Needs ${spec.minDiscipline}% Discipline for ${spec.title} (currently ${fc.discipline}%).` };
  }
  if (fc.readiness < spec.minReadiness) {
    return { state, ok: false, passed: false, message: `Needs ${spec.minReadiness}% Readiness for ${spec.title} (currently ${fc.readiness}%).` };
  }
  if (state.actionPoints < spec.apCost) {
    return { state, ok: false, passed: false, message: `Need ${spec.apCost} AP to enroll in ${spec.title}.` };
  }
  if (state.bankBalance < spec.cost) {
    return { state, ok: false, passed: false, message: `Need ${fmtPula(spec.cost)} tuition & kit fee for ${spec.title}.` };
  }

  let nextState = logBankTransaction(
    {
      ...state,
      actionPoints: state.actionPoints - spec.apCost,
      stress: clamp((state.stress ?? 10) + spec.stressCost),
    },
    spec.cost,
    'outflow',
    'education',
    `Force Academy: ${spec.title}`
  );

  const smartsBonus = Math.max(0, (state.stats.smarts - spec.minSmarts) * 0.004);
  const discBonus = Math.max(0, (fc.discipline - spec.minDiscipline) * 0.003);
  const passChance = Math.min(0.97, spec.basePassRate + smartsBonus + discBonus);
  const passed = rng() < passChance;
  const badgeSpec = FORCE_BADGE_SPECS[spec.badgeId];

  if (!passed) {
    const failMsg = `Did not pass ${spec.title} selection check (${Math.round(passChance * 100)}% odds). Raise Smarts/Readiness/Discipline before reapplying.`;
    return {
      ok: true,
      passed: false,
      message: failMsg,
      state: {
        ...nextState,
        forceCareer: {
          ...fc,
          serviceLog: [
            mkServiceEntry(state.year, 'discipline', `Course Washout: ${spec.title}`, failMsg),
            ...fc.serviceLog,
          ].slice(0, 40),
        },
        logs: [mkLog(state.age, state.year, 'career', `Academy Washout: ${spec.title}`, failMsg), ...nextState.logs].slice(0, 80),
      },
    };
  }

  const nextCourses = [...(fc.completedCourses ?? []), courseId];
  const nextBadges = (fc.earnedBadges ?? []).includes(spec.badgeId)
    ? [...(fc.earnedBadges ?? [])]
    : [...(fc.earnedBadges ?? []), spec.badgeId];

  const discGain = courseId === 'pol_ssg' ? 8 : courseId === 'mil_commando' || courseId === 'mil_staff_college' || courseId === 'pol_command_college' ? 6 : 4;
  const readGain = courseId === 'mil_paratrooper' ? 10 : courseId === 'mil_commando' || courseId === 'pol_ssg' ? 8 : 4;
  const inflGain =
    courseId === 'mil_staff_college' || courseId === 'pol_command_college'
      ? 10
      : courseId === 'mil_commando'
      ? 8
      : courseId === 'mil_pilot' || courseId === 'pol_cyber_forensics'
      ? 5
      : 4;

  const updatedFc: ForceCareerState = {
    ...fc,
    completedCourses: nextCourses,
    earnedBadges: nextBadges,
    discipline: clamp(fc.discipline + discGain),
    readiness: clamp(fc.readiness + readGain),
    commendations: fc.commendations + 1,
    serviceLog: [
      mkServiceEntry(
        state.year,
        'honor',
        `Graduated: ${spec.title} (${badgeSpec.name})`,
        `Earned ${badgeSpec.name} insignia (${spec.perkSummary}).`
      ),
      ...fc.serviceLog,
    ].slice(0, 40),
  };

  const updatedJob = buildForceJobState(fc.branch, fc.rankIndex, nextState.job, updatedFc);
  const passMsg = `GRADUATED: ${spec.title}! Awarded ${badgeSpec.name} on your uniform (+${inflGain} Influence${spec.annualPayBonus > 0 ? `, +${fmtPula(spec.annualPayBonus)}/yr specialist pay` : ''}).`;

  return {
    ok: true,
    passed: true,
    message: passMsg,
    state: {
      ...nextState,
      forceCareer: updatedFc,
      job: updatedJob,
      influence: clamp(nextState.influence + inflGain),
      following: nextState.following + (inflGain >= 8 ? 350 : 120),
      stats: {
        ...nextState.stats,
        approval: clamp(nextState.stats.approval + 2),
        integrity: clamp(nextState.stats.integrity + (courseId === 'pol_cyber_forensics' ? 5 : 1)),
      },
      logs: [
        mkLog(state.age, state.year, 'victory', `Earned ${badgeSpec.name}`, passMsg),
        ...nextState.logs,
      ].slice(0, 80),
    },
  };
}

export function processAnnualForceTurn(
  state: GameState,
  nextAge: number,
  nextYear: number,
  rng: ForceRng = Math.random
): { state: GameState; extraLogs: LifeLogEntry[] } {
  const fc = state.forceCareer;
  if (!fc || !fc.active || state.inPrisonYears > 0) {
    return { state, extraLogs: [] };
  }

  const extraLogs: LifeLogEntry[] = [];
  let updatedFc: ForceCareerState = {
    ...fc,
    yearsServed: fc.yearsServed + 1,
    yearsInRank: fc.yearsInRank + 1,
    operationsDoneThisHalf: [],
  };

  let nextState: GameState = {
    ...state,
    forceCareer: updatedFc,
    job: buildForceJobState(updatedFc.branch, updatedFc.rankIndex, state.job, updatedFc),
  };

  // Long Service Medal at 5 years
  if (updatedFc.yearsServed >= 5) {
    const medalRes = awardMedalIfMissing(
      updatedFc.medals,
      'long_service',
      'Disciplined Long Service Medal',
      nextYear,
      'Awarded for 5+ years of honourable uniformed service to Botswana.'
    );
    if (medalRes.awarded) {
      updatedFc = {
        ...updatedFc,
        medals: medalRes.medals,
        serviceLog: [
          mkServiceEntry(nextYear, 'honor', 'Awarded Disciplined Long Service Medal', 'Recognized for 5 years of loyal service.'),
          ...updatedFc.serviceLog,
        ].slice(0, 40),
      };
      nextState = {
        ...nextState,
        forceCareer: updatedFc,
        influence: clamp(nextState.influence + 3),
      };
      extraLogs.push(
        mkLog(nextAge, nextYear, 'victory', 'Medal Awarded: Long Service Medal', '5 years of honourable uniformed service (+3 Influence).')
      );
    }
  }

  // Degree holder mid-career commissioning fast-track if enlisted without degree earlier
  const ranks = getRanksForBranch(updatedFc.branch);
  const commissionedStart =
    updatedFc.branch === 'police'
      ? POLICE_COMMISSIONED_START_INDEX
      : MILITARY_COMMISSIONED_START_INDEX;

  if (
    hasUniversityDegree(nextState) &&
    updatedFc.track === 'non_commissioned' &&
    updatedFc.rankIndex < commissionedStart &&
    !hasBlockingCriminalRecord(nextState) &&
    updatedFc.discipline >= 62
  ) {
    const spec = ranks[commissionedStart];
    updatedFc = {
      ...updatedFc,
      track: 'commissioned',
      rankIndex: spec.index,
      rankTitle: spec.title,
      yearsInRank: 0,
      serviceLog: [
        mkServiceEntry(
          nextYear,
          'promotion',
          `Graduate Commissioning to ${spec.title}!`,
          `University Degree qualified you for direct commissioning (${fmtPula(spec.salary)}/yr).`
        ),
        ...updatedFc.serviceLog,
      ].slice(0, 40),
    };
    nextState = {
      ...nextState,
      forceCareer: updatedFc,
      job: buildForceJobState(updatedFc.branch, updatedFc.rankIndex, nextState.job, updatedFc),
    };
    extraLogs.push(
      mkLog(
        nextAge,
        nextYear,
        'victory',
        `Commissioned Officer: ${spec.title}`,
        `Your university degree fast-tracked you from enlisted ranks to ${spec.title} (${fmtPula(spec.salary)}/yr).`
      )
    );
    return { state: nextState, extraLogs };
  }

  // Annual promotion eligibility check (enforces steep senior criteria & Promotion Board)
  if (updatedFc.rankIndex < ranks.length - 1) {
    const progress = getForcePromotionProgress(nextState);
    if (hasBlockingCriminalRecord(nextState)) {
      updatedFc = {
        ...updatedFc,
        serviceLog: [
          mkServiceEntry(
            nextYear,
            'discipline',
            'Promotion Stalled (Criminal Record)',
            `Advancement to ${progress.nextRankTitle ?? 'Next Rank'} blocked by active conviction.`
          ),
          ...updatedFc.serviceLog,
        ].slice(0, 40),
      };
      nextState = { ...nextState, forceCareer: updatedFc };
    } else if (progress.canPromoteNow) {
      const review = attemptForcePromotionReview(
        { ...nextState, age: nextAge, year: nextYear },
        rng
      );
      nextState = review.state;
      if (review.promoted) {
        extraLogs.push(
          mkLog(nextAge, nextYear, 'victory', `Promoted: ${progress.nextRankTitle}`, review.message)
        );
      } else if (review.passedOver) {
        extraLogs.push(
          mkLog(nextAge, nextYear, 'career', `Passed Over: ${progress.nextRankTitle}`, review.message)
        );
      }
    }
  }

  return { state: nextState, extraLogs };
}

// ============================================================
// POLICE POWERS: STOP & SEARCH, ARREST CITIZEN, DIRTY SHORTCUT
// ============================================================

export interface PoliceTargetInput {
  id: string;
  name: string;
  roleTitle?: string;
  town?: string;
  isPolitician?: boolean;
  phoneNumber?: string;
}

const CONTRABAND_OPTIONS = [
  'Unlicensed Contraband Cigarettes & Illicit Spirits',
  'Stolen Copper Telecom Cable Bundles',
  'Unregistered Pistol Ammunition',
  'Counterfeit Tender Stamp & Forged Permits',
  'Hidden Bag of Illegal Narcotics',
];

function stableHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function inspectTargetForPolice(
  state: GameState,
  target: PoliceTargetInput
): {
  unlawful: boolean;
  reason: string;
  contrabandNote: string | null;
  hasWarrant: boolean;
} {
  const npc = (state.people ?? []).find((p) => p.id === target.id || p.name === target.name);
  const contact = (state.phoneContacts ?? []).find((c) => c.id === target.id || c.name === target.name);

  if (npc?.policeClearedYear === state.year || contact?.policeClearedYear === state.year) {
    return {
      unlawful: false,
      reason: 'Recently cleared on inspection — no warrant or contraband found.',
      contrabandNote: null,
      hasWarrant: false,
    };
  }

  const savedTag = npc?.criminalActivityTag ?? contact?.criminalActivityTag;
  const savedContraband = npc?.contrabandNote ?? contact?.contrabandNote;
  const savedWarrant = Boolean(npc?.hasActiveWarrant ?? contact?.hasActiveWarrant);
  const hasContrabandFlag = Boolean(npc?.hasContraband ?? contact?.hasContraband);

  if (hasContrabandFlag || savedWarrant || savedTag) {
    return {
      unlawful: true,
      reason: savedTag ?? savedContraband ?? 'Active Magistrate Arrest Warrant',
      contrabandNote: savedContraband ?? savedTag ?? 'Active Magistrate Arrest Warrant',
      hasWarrant: savedWarrant,
    };
  }

  // Real game-state unlawful indicators
  const defaultedRecv = (state.npcLoanReceivables ?? []).some(
    (r) =>
      (r.borrowerId === target.id || r.borrowerName === target.name) &&
      r.status === 'defaulted'
  );
  if (defaultedRecv || npc?.hasDefaultedToPlayer || contact?.hasDefaultedToPlayer) {
    return {
      unlawful: true,
      reason: 'Dishonoured Loan Fraud & Contempt Docket',
      contrabandNote: 'Dishonoured Loan Fraud & Contempt Docket',
      hasWarrant: true,
    };
  }

  const leakedOnFb = (state.facebookPosts ?? []).some(
    (p) =>
      p.category === 'leak' &&
      (p.authorId === target.id ||
        p.authorName.startsWith(target.name) ||
        p.comments.some((c) => c.authorName === target.name && c.sentiment === 'hostile'))
  );
  if (leakedOnFb || npc?.exposedPlayerOnFacebook || contact?.exposedPlayerOnFacebook) {
    return {
      unlawful: true,
      reason: 'Cyber-Harassment & Criminal Defamation Evidence',
      contrabandNote: 'Verified malicious leak / cyber-harassment log',
      hasWarrant: true,
    };
  }

  // Deterministic street suspect roll (~38% baseline, ~56% with CID Detective Shield, ~62% with Cyber Pin)
  const roll = stableHash(`${target.id}:${target.name}:${state.year}`) % 100;
  const hasCid = hasForceBadge(state, 'detective_shield');
  const hasCyber = hasForceBadge(state, 'cyber_pin');
  const threshold = hasCyber ? 62 : hasCid ? 56 : 38;
  if (roll < threshold) {
    const note =
      hasCyber && roll >= 38
        ? 'Digital Forensics Hit: Encrypted Bribe Ledger & Wire Fraud'
        : CONTRABAND_OPTIONS[roll % CONTRABAND_OPTIONS.length];
    return {
      unlawful: true,
      reason: note,
      contrabandNote: note,
      hasWarrant: roll < (hasCid ? 24 : 14),
    };
  }

  return {
    unlawful: false,
    reason: 'Clean — law-abiding citizen with valid ID and zero contraband.',
    contrabandNote: null,
    hasWarrant: false,
  };
}

function patchTargetPoliceState(
  state: GameState,
  targetId: string,
  targetName: string,
  patch: Partial<SocialNpc & PhoneContact>
): Pick<GameState, 'citizens' | 'politicians' | 'people' | 'phoneContacts'> {
  const applyNpc = (list?: SocialNpc[]) =>
    (list ?? []).map((n) => (n.id === targetId || n.name === targetName ? { ...n, ...patch } : n));
  return {
    citizens: applyNpc(state.citizens),
    politicians: applyNpc(state.politicians),
    people: applyNpc(state.people),
    phoneContacts: (state.phoneContacts ?? []).map((c) =>
      c.id === targetId || c.name === targetName ? { ...c, ...patch } : c
    ),
  };
}

export function policeStopAndSearch(
  state: GameState,
  target: PoliceTargetInput
): { state: GameState; ok: boolean; foundContraband: boolean; message: string } {
  const fc = state.forceCareer;
  if (!fc || !fc.active || fc.branch !== 'police') {
    return {
      state,
      ok: false,
      foundContraband: false,
      message: 'Stop & Search requires active Botswana Police Service duty.',
    };
  }
  if (state.inPrisonYears > 0) {
    return { state, ok: false, foundContraband: false, message: 'Unavailable while incarcerated.' };
  }
  if (target.name === state.playerName) {
    return { state, ok: false, foundContraband: false, message: 'Cannot Stop & Search yourself.' };
  }

  const existingNpc = (state.people ?? []).find((p) => p.id === target.id || p.name === target.name);
  const existingContact = (state.phoneContacts ?? []).find(
    (c) => c.id === target.id || c.name === target.name
  );
  if (
    existingNpc?.searchedYear === state.year ||
    existingContact?.searchedYear === state.year
  ) {
    return {
      state,
      ok: false,
      foundContraband: false,
      message: `Already conducted Stop & Search on ${target.name} this year.`,
    };
  }

  const inspection = inspectTargetForPolice(state, target);
  const stressNext = clamp((state.stress ?? 10) + 4);

  if (inspection.unlawful) {
    const patch = patchTargetPoliceState(state, target.id, target.name, {
      searchedYear: state.year,
      hasContraband: true,
      contrabandNote: inspection.contrabandNote,
      criminalActivityTag: inspection.reason,
      hasActiveWarrant: inspection.hasWarrant,
      policeClearedYear: undefined,
    });
    const hasTraffic = hasForceBadge(state, 'traffic_wings');
    const hasCid = hasForceBadge(state, 'detective_shield');
    const reward = 600 + (hasTraffic ? 450 : 0) + (hasCid ? 300 : 0);
    let nextState: GameState = {
      ...state,
      ...patch,
      stress: stressNext,
      influence: clamp(state.influence + 2),
      stats: {
        ...state.stats,
        approval: clamp(state.stats.approval + 2),
      },
      forceCareer: {
        ...fc,
        commendations: fc.commendations + 1,
        discipline: clamp(fc.discipline + 4),
        readiness: clamp(fc.readiness + 3),
        serviceLog: [
          mkServiceEntry(
            state.year,
            'commendation',
            `Stop & Search Hit: ${target.name}`,
            `Confiscated ${inspection.reason} (+${fmtPula(reward)} seizure stipend).`
          ),
          ...fc.serviceLog,
        ].slice(0, 40),
      },
      logs: [
        mkLog(
          state.age,
          state.year,
          'victory',
          `Police Search Seizure: ${target.name}`,
          `Found ${inspection.reason}! Citizen flagged for arrest (+1 Commendation, +${fmtPula(reward)} stipend).`
        ),
        ...state.logs,
      ].slice(0, 80),
    };
    nextState = logBankTransaction(
      nextState,
      reward,
      'inflow',
      'salary',
      `Police Contraband Seizure Stipend (${target.name})`
    );
    return {
      state: nextState,
      ok: true,
      foundContraband: true,
      message: `CONTRABAND FOUND on ${target.name}: ${inspection.reason}! Proceed to Arrest Citizen (+${fmtPula(reward)} stipend).`,
    };
  }

  // Clean citizen
  const cleanPatch = patchTargetPoliceState(state, target.id, target.name, {
    searchedYear: state.year,
    policeClearedYear: state.year,
    hasContraband: false,
    contrabandNote: null,
    trust: clamp((existingNpc?.trust ?? existingContact?.trust ?? 40) - 4),
  });

  const msg = `Stopped & searched ${target.name}: Clean — no contraband or warrant found (-4 Trust, -1 Approval).`;
  return {
    state: {
      ...state,
      ...cleanPatch,
      stress: stressNext,
      stats: {
        ...state.stats,
        approval: clamp(state.stats.approval - 1),
      },
      forceCareer: {
        ...fc,
        discipline: clamp(fc.discipline - 2),
      },
      logs: [
        mkLog(state.age, state.year, 'career', `Stop & Search Clean: ${target.name}`, msg),
        ...state.logs,
      ].slice(0, 80),
    },
    ok: true,
    foundContraband: false,
    message: msg,
  };
}

export function policeArrestCitizen(
  state: GameState,
  target: PoliceTargetInput
): { state: GameState; ok: boolean; validArrest: boolean; message: string } {
  const fc = state.forceCareer;
  if (!fc || !fc.active || fc.branch !== 'police') {
    return {
      state,
      ok: false,
      validArrest: false,
      message: 'Arrest power requires active Botswana Police Service duty.',
    };
  }
  if (state.inPrisonYears > 0) {
    return { state, ok: false, validArrest: false, message: 'Unavailable while incarcerated.' };
  }
  if (target.name === state.playerName) {
    return { state, ok: false, validArrest: false, message: 'Cannot arrest yourself.' };
  }

  const existingNpc = (state.people ?? []).find((p) => p.id === target.id || p.name === target.name);
  const existingContact = (state.phoneContacts ?? []).find(
    (c) => c.id === target.id || c.name === target.name
  );
  if (
    existingNpc?.arrestedYear === state.year ||
    existingContact?.arrestedYear === state.year
  ) {
    return {
      state,
      ok: false,
      validArrest: false,
      message: `${target.name} has already been processed by Magistrate Court this year.`,
    };
  }

  const inspection = inspectTargetForPolice(state, target);
  const nextStress = clamp((state.stress ?? 10) + 5);

  if (inspection.unlawful) {
    const patch = patchTargetPoliceState(state, target.id, target.name, {
      arrestedYear: state.year,
      searchedYear: state.year,
      hasContraband: false,
      hasActiveWarrant: false,
      contrabandNote: null,
      criminalActivityTag: null,
      trust: clamp((existingNpc?.trust ?? existingContact?.trust ?? 40) - 18),
    });

    const bonus =
      1200 +
      (hasForceBadge(state, 'detective_shield') ? 600 : 0) +
      (hasForceBadge(state, 'tactical_unit') ? 800 : 0) +
      (hasForceBadge(state, 'cyber_pin') ? 900 : 0);
    let nextMedals = [...fc.medals];
    if (fc.validArrests + 1 >= 3) {
      nextMedals = awardMedalIfMissing(
        nextMedals,
        'police_commendation',
        'Police Commissioner’s Commendation',
        state.year,
        'Awarded for multiple verified criminal arrests and court convictions.'
      ).medals;
    }

    const msg = `ARREST EXECUTED: Booked ${target.name} into Magistrate Court docket (${inspection.reason}). +2 Commendations, +${fmtPula(bonus)} case clearance bonus!`;
    let nextState: GameState = {
      ...state,
      ...patch,
      stress: nextStress,
      influence: clamp(state.influence + 4),
      following: state.following + 65,
      stats: {
        ...state.stats,
        approval: clamp(state.stats.approval + 4),
        integrity: clamp(state.stats.integrity + 2),
      },
      stateMetrics: {
        ...state.stateMetrics,
        policeStrength: clamp(state.stateMetrics.policeStrength + 2),
      },
      forceCareer: {
        ...fc,
        arrestsMade: fc.arrestsMade + 1,
        validArrests: fc.validArrests + 1,
        commendations: fc.commendations + 2,
        discipline: clamp(fc.discipline + (hasForceBadge(state, 'tactical_unit') ? 8 : 6)),
        readiness: clamp(fc.readiness + 4),
        medals: nextMedals,
        serviceLog: [
          mkServiceEntry(
            state.year,
            'commendation',
            `Arrested ${target.name} -> Magistrate Court`,
            `Booked on verified evidence (${inspection.reason}).`
          ),
          ...fc.serviceLog,
        ].slice(0, 40),
      },
      logs: [
        mkLog(state.age, state.year, 'victory', `Police Arrest: ${target.name}`, msg),
        ...state.logs,
      ].slice(0, 80),
    };
    nextState = logBankTransaction(
      nextState,
      bonus,
      'inflow',
      'salary',
      `Police Case Clearance Bonus (${target.name})`
    );
    return { state: nextState, ok: true, validArrest: true, message: msg };
  }

  // Wrongful arrest -> Internal Affairs investigation & discipline hit!
  const nextDiscipline = clamp(fc.discipline - 12);
  const nextIa = fc.internalAffairsInvestigations + 1;
  const patch = patchTargetPoliceState(state, target.id, target.name, {
    arrestedYear: state.year,
    searchedYear: state.year,
    policeClearedYear: state.year,
    trust: clamp((existingNpc?.trust ?? existingContact?.trust ?? 40) - 22),
  });

  let nextRankIndex = fc.rankIndex;
  let stillActive = true;
  let penaltyMsg = `WRONGFUL ARREST! ${target.name} had zero contraband or warrant — Internal Affairs opened investigation #${nextIa} (-12 Discipline, -5 Approval).`;

  if (nextIa >= 3 || nextDiscipline < 25) {
    if (fc.rankIndex > 0) {
      nextRankIndex = fc.rankIndex - 1;
      const demotedSpec = getForceRankSpec('police', nextRankIndex);
      penaltyMsg = `WRONGFUL ARREST DEMOTION! Internal Affairs demoted you to ${demotedSpec.title} after repeated false arrests!`;
    } else {
      stillActive = false;
      penaltyMsg = `DISMISSED FOR FALSE ARRESTS! Internal Affairs terminated your Police Service commission.`;
    }
  }

  const nextFc: ForceCareerState = {
    ...fc,
    active: stillActive,
    dismissed: !stillActive,
    rankIndex: nextRankIndex,
    rankTitle: getForceRankSpec('police', nextRankIndex).title,
    arrestsMade: fc.arrestsMade + 1,
    wrongfulArrests: fc.wrongfulArrests + 1,
    internalAffairsInvestigations: nextIa,
    lastScandalYear: state.year,
    discipline: nextDiscipline,
    serviceLog: [
      mkServiceEntry(
        state.year,
        'discipline',
        stillActive ? `Internal Affairs Probe #${nextIa}: Wrongful Arrest` : 'Dismissed by Internal Affairs',
        penaltyMsg
      ),
      ...fc.serviceLog,
    ].slice(0, 40),
  };

  return {
    state: {
      ...state,
      ...patch,
      stress: nextStress,
      crimeHeat: clamp(state.crimeHeat + 10),
      stats: {
        ...state.stats,
        approval: clamp(state.stats.approval - 5),
        integrity: clamp(state.stats.integrity - 5),
      },
      forceCareer: nextFc,
      job: stillActive ? buildForceJobState('police', nextRankIndex, state.job, nextFc) : null,
      logs: [
        mkLog(state.age, state.year, 'scandal', `Wrongful Arrest: ${target.name}`, penaltyMsg),
        ...state.logs,
      ].slice(0, 80),
    },
    ok: true,
    validArrest: false,
    message: penaltyMsg,
  };
}

export function policeAbusePower(
  state: GameState,
  mode: 'take_bribe' | 'plant_evidence',
  target: PoliceTargetInput,
  rng: ForceRng = Math.random
): { state: GameState; ok: boolean; caughtByIA: boolean; message: string } {
  const fc = state.forceCareer;
  if (!fc || !fc.active || fc.branch !== 'police') {
    return {
      state,
      ok: false,
      caughtByIA: false,
      message: 'Requires active Botswana Police Service duty.',
    };
  }
  if (state.inPrisonYears > 0) {
    return { state, ok: false, caughtByIA: false, message: 'Unavailable while incarcerated.' };
  }

  const cashGain =
    mode === 'take_bribe'
      ? Math.round((2500 + fc.rankIndex * 450 + rng() * 1500) / 100) * 100
      : Math.round((1800 + fc.rankIndex * 300 + rng() * 900) / 100) * 100;

  const bribeCount = fc.bribesTaken + 1;
  const heatGain = mode === 'take_bribe' ? 14 : 18;
  const iaRisk = Math.min(0.85, 0.24 + fc.bribesTaken * 0.14 + state.crimeHeat * 0.003);
  const caughtByIA = rng() < iaRisk;

  let nextState = logBankTransaction(
    state,
    cashGain,
    'inflow',
    'crime',
    mode === 'take_bribe'
      ? `Police Bribe to Drop Docket (${target.name})`
      : `Shakedown / Planted Evidence (${target.name})`
  );

  const patch = patchTargetPoliceState(nextState, target.id, target.name, {
    arrestedYear: state.year,
    hasContraband: false,
    hasActiveWarrant: false,
  });

  if (caughtByIA) {
    const nextIa = fc.internalAffairsInvestigations + 1;
    const fine = Math.min(nextState.bankBalance, 3000 + fc.rankIndex * 400);
    if (fine > 0) {
      nextState = logBankTransaction(
        nextState,
        fine,
        'outflow',
        'legal_fees',
        'Internal Affairs Disciplinary Fine'
      );
    }
    const dismissed = nextIa >= 2 || rng() < 0.45;
    const demotedIndex = Math.max(0, fc.rankIndex - 1);
    const nextRankSpec = getForceRankSpec('police', dismissed ? fc.rankIndex : demotedIndex);

    const msg = dismissed
      ? `INTERNAL AFFAIRS STING! Caught ${mode === 'take_bribe' ? 'taking a bribe' : 'planting evidence'} on ${target.name} — DISMISSED in disgrace, fined ${fmtPula(fine)}, and charged!`
      : `INTERNAL AFFAIRS CAUGHT YOU! Demoted to ${nextRankSpec.title}, fined ${fmtPula(fine)}, and slapped with an Internal Affairs file (#${nextIa}).`;

    return {
      ok: true,
      caughtByIA: true,
      message: msg,
      state: {
        ...nextState,
        ...patch,
        crimeHeat: clamp(nextState.crimeHeat + heatGain + 12),
        bannedFromGovJobs: dismissed ? true : nextState.bannedFromGovJobs,
        criminalRecord:
          dismissed && !nextState.criminalRecord.includes('Police Corruption & Abuse of Office')
            ? [...nextState.criminalRecord, 'Police Corruption & Abuse of Office']
            : nextState.criminalRecord,
        stats: {
          ...nextState.stats,
          integrity: clamp(nextState.stats.integrity - 18),
          approval: clamp(nextState.stats.approval - 9),
        },
        forceCareer: {
          ...fc,
          active: !dismissed,
          dismissed,
          rankIndex: dismissed ? fc.rankIndex : demotedIndex,
          rankTitle: nextRankSpec.title,
          bribesTaken: bribeCount,
          internalAffairsInvestigations: nextIa,
          lastScandalYear: state.year,
          discipline: clamp(fc.discipline - 22),
          serviceLog: [
            mkServiceEntry(
              state.year,
              'discipline',
              dismissed ? 'DISMISSED: Internal Affairs Sting' : `Demoted to ${nextRankSpec.title} (IA Sting)`,
              msg
            ),
            ...fc.serviceLog,
          ].slice(0, 40),
        },
        job: dismissed
          ? null
          : buildForceJobState('police', demotedIndex, nextState.job, fc),
        logs: [
          mkLog(state.age, state.year, 'scandal', 'Internal Affairs Sting!', msg),
          ...nextState.logs,
        ].slice(0, 80),
      },
    };
  }

  const msg =
    mode === 'take_bribe'
      ? `Took ${fmtPula(cashGain)} hush bribe to quietly bury ${target.name}'s docket (+${heatGain} Heat, -12 Integrity).`
      : `Planted contraband on ${target.name} and pocketed ${fmtPula(cashGain)} extortion payout (+${heatGain} Heat, -15 Integrity).`;

  return {
    ok: true,
    caughtByIA: false,
    message: msg,
    state: {
      ...nextState,
      ...patch,
      crimeHeat: clamp(nextState.crimeHeat + heatGain),
      stats: {
        ...nextState.stats,
        integrity: clamp(nextState.stats.integrity - (mode === 'take_bribe' ? 12 : 15)),
      },
      forceCareer: {
        ...fc,
        bribesTaken: bribeCount,
        lastScandalYear: state.year,
        discipline: clamp(fc.discipline - 9),
        serviceLog: [
          mkServiceEntry(
            state.year,
            'discipline',
            mode === 'take_bribe' ? `Quiet Docket Fix (+${fmtPula(cashGain)})` : `Evidence Planted (+${fmtPula(cashGain)})`,
            'Bypassed proper procedure off the books.'
          ),
          ...fc.serviceLog,
        ].slice(0, 40),
      },
      logs: [
        mkLog(state.age, state.year, 'scandal', 'Police Abuse of Power', msg),
        ...nextState.logs,
      ].slice(0, 80),
    },
  };
}

// ============================================================
// MILITARY OFFICER & ENLISTED OPERATIONS
// ============================================================

export function performMilitaryOperation(
  state: GameState,
  opId: ForceOperationId,
  budgetChoice: 'clean_audit' | 'skim_funds' = 'clean_audit',
  rng: ForceRng = Math.random
): { state: GameState; ok: boolean; courtMartialed?: boolean; message: string } {
  const fc = state.forceCareer;
  if (!fc || !fc.active || fc.branch !== 'military') {
    return {
      state,
      ok: false,
      message: 'Military operations require active service in the Botswana Defence Force.',
    };
  }
  if (state.inPrisonYears > 0) {
    return { state, ok: false, message: 'Operations unavailable while incarcerated.' };
  }

  const spec = MILITARY_OPERATIONS.find((o) => o.id === opId);
  if (!spec) {
    return { state, ok: false, message: 'Unknown military operation.' };
  }
  if (spec.requiredBadge && !(fc.earnedBadges ?? []).includes(spec.requiredBadge)) {
    return {
      state,
      ok: false,
      message: `Locked: ${spec.title} requires ${spec.requiredBadgeLabel ?? spec.requiredBadge} from the BDF Academy.`,
    };
  }
  if (fc.rankIndex < spec.minRankIndex) {
    return {
      state,
      ok: false,
      message: `Locked: ${spec.title} requires ${spec.minRankLabel}.`,
    };
  }
  const opKey = `${opId}:${state.year}:${state.halfYear ?? 0}`;
  if ((fc.operationsDoneThisHalf ?? []).includes(opKey)) {
    return {
      state,
      ok: false,
      message: `${spec.title} already completed this half-year.`,
    };
  }

  let nextState: GameState = {
    ...state,
    stress: clamp((state.stress ?? 10) + spec.stressCost),
  };
  let nextFc: ForceCareerState = {
    ...fc,
    operationsCompleted: fc.operationsCompleted + 1,
    operationsDoneThisHalf: [...(fc.operationsDoneThisHalf ?? []), opKey],
  };

  if (opId === 'border_anti_poaching') {
    const pay = 1800 + fc.rankIndex * 150;
    nextState = logBankTransaction(
      nextState,
      pay,
      'inflow',
      'salary',
      `BDF Border & Anti-Poaching Patrol Allowance`
    );
    const medalRes =
      nextFc.operationsCompleted >= 2
        ? awardMedalIfMissing(
            nextFc.medals,
            'border_shield',
            'Kalahari Border Shield Medal',
            state.year,
            'Awarded for sustained border protection and anti-poaching operations.'
          )
        : { medals: nextFc.medals, awarded: false };
    nextFc = {
      ...nextFc,
      readiness: clamp(nextFc.readiness + 4),
      discipline: clamp(nextFc.discipline + 3),
      commendations: nextFc.commendations + 1,
      medals: medalRes.medals,
      serviceLog: [
        mkServiceEntry(state.year, 'op', 'Border Patrol & Anti-Poaching Op', `Intercepted syndicate tracks (+${fmtPula(pay)} allowance, +4 Readiness).`),
        ...nextFc.serviceLog,
      ].slice(0, 40),
    };
    const msg = `Border Patrol & Anti-Poaching Ops completed (+${fmtPula(pay)}, +4 Readiness, +3 Discipline${medalRes.awarded ? ', Kalahari Border Shield Medal!' : ''}).`;
    return {
      ok: true,
      message: msg,
      state: {
        ...nextState,
        forceCareer: nextFc,
        stats: { ...nextState.stats, approval: clamp(nextState.stats.approval + 2) },
        stateMetrics: {
          ...nextState.stateMetrics,
          militaryStrength: clamp(nextState.stateMetrics.militaryStrength + 1),
        },
        logs: [mkLog(state.age, state.year, 'career', spec.title, msg), ...nextState.logs].slice(0, 80),
      },
    };
  }

  if (opId === 'base_security') {
    nextFc = {
      ...nextFc,
      discipline: clamp(nextFc.discipline + 6),
      readiness: clamp(nextFc.readiness + 5),
      commendations: nextFc.commendations + 1,
      serviceLog: [
        mkServiceEntry(state.year, 'op', 'Base Security & Weapons Inspection', 'Passed full armoury audit (+6 Discipline, +5 Readiness).'),
        ...nextFc.serviceLog,
      ].slice(0, 40),
    };
    const msg = `Base Security & Weapons Inspection passed cleanly (+6 Discipline, +5 Readiness, +1 Commendation).`;
    return {
      ok: true,
      message: msg,
      state: {
        ...nextState,
        forceCareer: nextFc,
        logs: [mkLog(state.age, state.year, 'career', spec.title, msg), ...nextState.logs].slice(0, 80),
      },
    };
  }

  if (opId === 'disaster_relief') {
    const medalRes = awardMedalIfMissing(
      nextFc.medals,
      'disaster_relief',
      'Humanitarian Disaster Relief Medal',
      state.year,
      'Recognized for emergency BDF flood & drought civil relief missions.'
    );
    nextFc = {
      ...nextFc,
      readiness: clamp(nextFc.readiness + 3),
      discipline: clamp(nextFc.discipline + 3),
      commendations: nextFc.commendations + 1,
      medals: medalRes.medals,
      serviceLog: [
        mkServiceEntry(state.year, 'op', 'Disaster Relief Convoy', 'Delivered emergency food, water, and bridge repairs (+5 Approval, +4 Influence).'),
        ...nextFc.serviceLog,
      ].slice(0, 40),
    };
    const msg = `Disaster Relief mission delivered aid across rural wards (+5 Approval, +4 Influence, +250 Followers${medalRes.awarded ? ', Humanitarian Relief Medal!' : ''}).`;
    return {
      ok: true,
      message: msg,
      state: {
        ...nextState,
        forceCareer: nextFc,
        influence: clamp(nextState.influence + 4),
        following: nextState.following + 250,
        stats: { ...nextState.stats, approval: clamp(nextState.stats.approval + 5) },
        logs: [mkLog(state.age, state.year, 'victory', spec.title, msg), ...nextState.logs].slice(0, 80),
      },
    };
  }

  if (opId === 'peacekeeping') {
    const pay = 8500 + fc.rankIndex * 700;
    nextState = logBankTransaction(
      nextState,
      pay,
      'inflow',
      'salary',
      `SADC Peacekeeping Deployment Hazard & Tour Pay`
    );
    const medalRes = awardMedalIfMissing(
      nextFc.medals,
      'peacekeeper_star',
      'SADC Peacekeeper Star',
      state.year,
      'Decorated for distinguished international peacekeeping deployment.'
    );
    nextFc = {
      ...nextFc,
      readiness: clamp(nextFc.readiness + 6),
      discipline: clamp(nextFc.discipline + 4),
      commendations: nextFc.commendations + 2,
      medals: medalRes.medals,
      serviceLog: [
        mkServiceEntry(state.year, 'honor', 'SADC Peacekeeping Deployment', `Completed tour (+${fmtPula(pay)}, +5 Influence, SADC Peacekeeper Star).`),
        ...nextFc.serviceLog,
      ].slice(0, 40),
    };
    const msg = `SADC Peacekeeping Deployment completed! Earned ${fmtPula(pay)} hazard pay, +5 Influence, +6 Readiness${medalRes.awarded ? ', and the SADC Peacekeeper Star!' : '.'}`;
    return {
      ok: true,
      message: msg,
      state: {
        ...nextState,
        forceCareer: nextFc,
        influence: clamp(nextState.influence + 5),
        following: nextState.following + 320,
        stats: {
          ...nextState.stats,
          approval: clamp(nextState.stats.approval + 3),
          loyalty: clamp(nextState.stats.loyalty + 3),
        },
        logs: [mkLog(state.age, state.year, 'victory', spec.title, msg), ...nextState.logs].slice(0, 80),
      },
    };
  }

  if (opId === 'tactical_exercises') {
    nextFc = {
      ...nextFc,
      readiness: clamp(nextFc.readiness + 7),
      discipline: clamp(nextFc.discipline + 5),
      commendations: nextFc.commendations + 2,
      serviceLog: [
        mkServiceEntry(state.year, 'op', 'Tactical Exercises & Officer Briefing', 'Led battalion combined-arms manoeuvres (+7 Readiness, +5 Discipline).'),
        ...nextFc.serviceLog,
      ].slice(0, 40),
    };
    const msg = `Commanded Tactical Exercises & Officer Briefing (+7 Readiness, +5 Discipline, +2 Military Strength, +2 Commendations).`;
    return {
      ok: true,
      message: msg,
      state: {
        ...nextState,
        forceCareer: nextFc,
        influence: clamp(nextState.influence + 3),
        stateMetrics: {
          ...nextState.stateMetrics,
          militaryStrength: clamp(nextState.stateMetrics.militaryStrength + 2),
        },
        logs: [mkLog(state.age, state.year, 'victory', spec.title, msg), ...nextState.logs].slice(0, 80),
      },
    };
  }

  if (opId === 'air_support_sortie') {
    const flightPay = 4200 + fc.rankIndex * 350;
    nextState = logBankTransaction(
      nextState,
      flightPay,
      'inflow',
      'salary',
      'BDF Air Arm Reconnaissance & Air Support Flight Pay'
    );
    nextFc = {
      ...nextFc,
      readiness: clamp(nextFc.readiness + 6),
      discipline: clamp(nextFc.discipline + 4),
      commendations: nextFc.commendations + 2,
      serviceLog: [
        mkServiceEntry(
          state.year,
          'op',
          'Air Support & Reconnaissance Sortie',
          `Flew BDF Air Arm patrol sortie (+${fmtPula(flightPay)}, +6 Readiness, +4 Influence).`
        ),
        ...nextFc.serviceLog,
      ].slice(0, 40),
    };
    const msg = `Air Support & Reconnaissance Sortie completed (+${fmtPula(flightPay)} flight pay, +6 Readiness, +4 Influence, +2 Military Strength).`;
    return {
      ok: true,
      message: msg,
      state: {
        ...nextState,
        forceCareer: nextFc,
        influence: clamp(nextState.influence + 4),
        following: nextState.following + 140,
        stateMetrics: {
          ...nextState.stateMetrics,
          militaryStrength: clamp(nextState.stateMetrics.militaryStrength + 2),
        },
        logs: [mkLog(state.age, state.year, 'victory', spec.title, msg), ...nextState.logs].slice(0, 80),
      },
    };
  }

  if (opId === 'commando_raid') {
    const bonusPay = 6500 + fc.rankIndex * 450;
    nextState = logBankTransaction(
      nextState,
      bonusPay,
      'inflow',
      'salary',
      'BDF Special Forces Commando Raid Hazard Bonus'
    );
    const medalRes = awardMedalIfMissing(
      nextFc.medals,
      'commando_cross',
      'Special Forces Commando Cross',
      state.year,
      'Awarded for leading classified BDF Commando counter-terror raids.'
    );
    nextFc = {
      ...nextFc,
      readiness: clamp(nextFc.readiness + 8),
      discipline: clamp(nextFc.discipline + 6),
      commendations: nextFc.commendations + 3,
      medals: medalRes.medals,
      serviceLog: [
        mkServiceEntry(
          state.year,
          'honor',
          'Elite Commando Counter-Terror Raid',
          `Neutralized armed syndicate camp (+${fmtPula(bonusPay)}, +6 Influence, +3 Commendations).`
        ),
        ...nextFc.serviceLog,
      ].slice(0, 40),
    };
    const msg = `Elite Commando Raid succeeded! Earned ${fmtPula(bonusPay)}, +8 Readiness, +6 Influence, +3 Commendations${medalRes.awarded ? ', and the Special Forces Commando Cross!' : '.'}`;
    return {
      ok: true,
      message: msg,
      state: {
        ...nextState,
        forceCareer: nextFc,
        influence: clamp(nextState.influence + 6),
        following: nextState.following + 280,
        stats: { ...nextState.stats, approval: clamp(nextState.stats.approval + 3) },
        stateMetrics: {
          ...nextState.stateMetrics,
          militaryStrength: clamp(nextState.stateMetrics.militaryStrength + 3),
        },
        logs: [mkLog(state.age, state.year, 'victory', spec.title, msg), ...nextState.logs].slice(0, 80),
      },
    };
  }

  if (opId === 'national_security_briefing') {
    const allowance = 3000;
    nextState = logBankTransaction(
      nextState,
      allowance,
      'inflow',
      'salary',
      'State House Defence Council Briefing Stipend'
    );
    nextFc = {
      ...nextFc,
      readiness: clamp(nextFc.readiness + 4),
      discipline: clamp(nextFc.discipline + 4),
      commendations: nextFc.commendations + 2,
      serviceLog: [
        mkServiceEntry(state.year, 'honor', 'National Security Briefing', 'Briefed the President & Cabinet on strategic defence posture.'),
        ...nextFc.serviceLog,
      ].slice(0, 40),
    };
    const msg = `Delivered National Security Briefing at State House (+6 Influence, +4 Loyalty, +4 Military Strength, +${fmtPula(allowance)}).`;
    return {
      ok: true,
      message: msg,
      state: {
        ...nextState,
        forceCareer: nextFc,
        influence: clamp(nextState.influence + 6),
        following: nextState.following + 450,
        stats: {
          ...nextState.stats,
          approval: clamp(nextState.stats.approval + 3),
          loyalty: clamp(nextState.stats.loyalty + 4),
        },
        stateMetrics: {
          ...nextState.stateMetrics,
          militaryStrength: clamp(nextState.stateMetrics.militaryStrength + 4),
          policeStrength: clamp(nextState.stateMetrics.policeStrength + 2),
        },
        logs: [mkLog(state.age, state.year, 'victory', spec.title, msg), ...nextState.logs].slice(0, 80),
      },
    };
  }

  // defence_budget (Clean Audit vs Skim Funds with Court Martial risk)
  if (budgetChoice === 'clean_audit') {
    const honorarium = 2400;
    nextState = logBankTransaction(
      nextState,
      honorarium,
      'inflow',
      'salary',
      'Defence Procurement Clean Audit Honorarium'
    );
    const medalRes = awardMedalIfMissing(
      nextFc.medals,
      'anti_corruption_cross',
      'Clean Command Cross',
      state.year,
      'Awarded for rejecting kickbacks during senior Defence Procurement audits.'
    );
    nextFc = {
      ...nextFc,
      discipline: clamp(nextFc.discipline + 6),
      commendations: nextFc.commendations + 2,
      medals: medalRes.medals,
      serviceLog: [
        mkServiceEntry(state.year, 'honor', 'Clean Defence Budget Audit', `Blocked inflated arms invoices (+8 Integrity, +${fmtPula(honorarium)}).`),
        ...nextFc.serviceLog,
      ].slice(0, 40),
    };
    const msg = `Defence Budget Clean Audit signed (+8 Integrity, +6 Discipline, +4 Influence, +${fmtPula(honorarium)}${medalRes.awarded ? ', Clean Command Cross!' : '.'})`;
    return {
      ok: true,
      courtMartialed: false,
      message: msg,
      state: {
        ...nextState,
        forceCareer: nextFc,
        influence: clamp(nextState.influence + 4),
        stats: {
          ...nextState.stats,
          integrity: clamp(nextState.stats.integrity + 8),
          approval: clamp(nextState.stats.approval + 3),
        },
        logs: [mkLog(state.age, state.year, 'victory', 'Clean Defence Budget Audit', msg), ...nextState.logs].slice(0, 80),
      },
    };
  }

  // skim_funds -> high cash, Court Martial risk
  const skimCash = Math.round((32000 + (fc.rankIndex - 12) * 8500 + rng() * 14000) / 500) * 500;
  const courtMartialRisk = Math.min(0.88, 0.38 + fc.bribesTaken * 0.14);
  const caught = rng() < courtMartialRisk;

  nextState = logBankTransaction(
    nextState,
    skimCash,
    'inflow',
    'crime',
    'Defence Procurement Kickback (Skimmed Funds)'
  );

  if (caught) {
    const fine = Math.min(nextState.bankBalance, Math.round(skimCash * 0.65));
    if (fine > 0) {
      nextState = logBankTransaction(
        nextState,
        fine,
        'outflow',
        'legal_fees',
        'Military Court Martial Restitution & Fine'
      );
    }
    const msg = `COURT MARTIAL! Military Intelligence traced your ${fmtPula(skimCash)} defence procurement kickback! Dishonorably discharged, fined ${fmtPula(fine)}, and convicted!`;
    return {
      ok: true,
      courtMartialed: true,
      message: msg,
      state: {
        ...nextState,
        crimeHeat: clamp(nextState.crimeHeat + 30),
        bannedFromGovJobs: true,
        criminalRecord: nextState.criminalRecord.includes('Military Procurement Fraud (Court Martial)')
          ? nextState.criminalRecord
          : [...nextState.criminalRecord, 'Military Procurement Fraud (Court Martial)'],
        stats: {
          ...nextState.stats,
          integrity: clamp(nextState.stats.integrity - 24),
          approval: clamp(nextState.stats.approval - 14),
          loyalty: clamp(nextState.stats.loyalty - 15),
        },
        forceCareer: {
          ...nextFc,
          active: false,
          courtMartialed: true,
          dismissed: true,
          bribesTaken: nextFc.bribesTaken + 1,
          discipline: 10,
          serviceLog: [
            mkServiceEntry(state.year, 'discipline', 'COURT MARTIALED & DISCHARGED', msg),
            ...nextFc.serviceLog,
          ].slice(0, 40),
        },
        job: null,
        logs: [
          mkLog(state.age, state.year, 'scandal', 'COURT MARTIAL: Dishonorable Discharge!', msg),
          ...nextState.logs,
        ].slice(0, 80),
      },
    };
  }

  const msg = `Quietly skimmed ${fmtPula(skimCash)} from off-ledger defence procurement (+22 Heat, -16 Integrity, -15 Discipline).`;
  return {
    ok: true,
    courtMartialed: false,
    message: msg,
    state: {
      ...nextState,
      crimeHeat: clamp(nextState.crimeHeat + 22),
      stats: {
        ...nextState.stats,
        integrity: clamp(nextState.stats.integrity - 16),
      },
      forceCareer: {
        ...nextFc,
        bribesTaken: nextFc.bribesTaken + 1,
        lastScandalYear: state.year,
        discipline: clamp(nextFc.discipline - 15),
        serviceLog: [
          mkServiceEntry(state.year, 'discipline', `Procurement Skim (+${fmtPula(skimCash)})`, 'Diverted defence tender margin off-ledger.'),
          ...nextFc.serviceLog,
        ].slice(0, 40),
      },
      logs: [
        mkLog(state.age, state.year, 'scandal', 'Defence Procurement Skim', msg),
        ...nextState.logs,
      ].slice(0, 80),
    },
  };
}

// ============================================================
// RETIRE WITH HONOUR / ENTER POLITICS
// ============================================================

export function retireForceWithHonour(
  state: GameState
): { state: GameState; ok: boolean; message: string } {
  const fc = state.forceCareer;
  if (!fc || !fc.active) {
    return { state, ok: false, message: 'Not currently serving in uniform.' };
  }
  if (hasBlockingCriminalRecord(state)) {
    return {
      state,
      ok: false,
      message: 'Cannot retire with honour while carrying an active criminal conviction.',
    };
  }

  const ranks = getRanksForBranch(fc.branch);
  const isTopRank = fc.rankIndex >= ranks.length - 1;
  const isSeniorOfficer =
    fc.branch === 'police' ? fc.rankIndex >= 9 : fc.rankIndex >= 11;
  const gratuity = 12000 + fc.rankIndex * 5500 + fc.medals.length * 3000;
  const inflGain = isTopRank ? 24 : isSeniorOfficer ? 16 : 10;
  const approvalGain = isTopRank ? 12 : isSeniorOfficer ? 8 : 5;
  const loyaltyGain = isTopRank ? 14 : 8;
  const followersGain = isTopRank ? 3500 : isSeniorOfficer ? 1500 : 600;
  const employer = fc.branch === 'police' ? 'Botswana Police Service' : 'Botswana Defence Force';

  let nextState = logBankTransaction(
    state,
    gratuity,
    'inflow',
    'salary',
    `${employer} Honourable Retirement Gratuity (${fc.rankTitle})`
  );

  const msg = `Retired with Honour as ${fc.rankTitle} (${employer})! Received ${fmtPula(gratuity)} pension gratuity, +${inflGain} Influence, +${approvalGain}% Approval, +${followersGain.toLocaleString()} Followers — ready for Party HQ & Elections!`;

  nextState = {
    ...nextState,
    job: null,
    enteredPolitics: true,
    influence: clamp(nextState.influence + inflGain),
    following: nextState.following + followersGain,
    popularityScore: clamp((nextState.popularityScore ?? 15) + (isTopRank ? 18 : 10)),
    officialResidence:
      nextState.office >= 5
        ? 'state_house'
        : nextState.office >= 3
        ? 'mp_residence'
        : 'none',
    housingNotice:
      nextState.office >= 3
        ? nextState.housingNotice
        : 'Vacated service quarters upon honourable retirement.',
    stats: {
      ...nextState.stats,
      approval: clamp(nextState.stats.approval + approvalGain),
      loyalty: clamp(nextState.stats.loyalty + loyaltyGain),
      integrity: clamp(nextState.stats.integrity + 5),
    },
    forceCareer: {
      ...fc,
      active: false,
      retiredWithHonor: true,
      honorBranch: fc.branch,
      honorRankTitle: fc.rankTitle,
      retiredYear: state.year,
      serviceLog: [
        mkServiceEntry(
          state.year,
          'honor',
          `Retired with Honour: ${fc.rankTitle}`,
          `Stepped into civilian/political life with ${fmtPula(gratuity)} gratuity & full command prestige.`
        ),
        ...fc.serviceLog,
      ].slice(0, 40),
    },
    chronicleArticles: [
      {
        id: `chr_retire_force_${state.year}_${Math.random().toString(36).slice(2, 7)}`,
        year: state.year,
        editionNumber: Math.max(1, state.year - 2025),
        section: 'milestone' as const,
        kicker: fc.branch === 'police' ? 'POLICE COMMAND' : 'DEFENCE FORCE',
        headline: `${fc.rankTitle} ${state.playerName} Retires With Honour to Eye Political Office`,
        body: `After ${fc.yearsServed} years in ${employer} and ${fc.medals.length} medal(s), ${state.playerName} enters national politics with formidable public standing.`,
        isPlayerStory: true,
        isLead: isTopRank,
      },
      ...(nextState.chronicleArticles ?? []),
    ].slice(0, 64),
    unreadChronicle: (nextState.unreadChronicle ?? 0) + 1,
    logs: [
      mkLog(state.age, state.year, 'victory', `Retired With Honour: ${fc.rankTitle}`, msg),
      ...nextState.logs,
    ].slice(0, 80),
  };

  return { state: nextState, ok: true, message: msg };
}
