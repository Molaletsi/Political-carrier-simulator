import { PARTY_ASSET_CATALOG, RUMOR_HANDLES } from './constants';
import type {
  ActiveCourse,
  CommunityDevKind,
  DegreeField,
  EarnedQualification,
  EducationFieldId,
  EducationLevel,
  GameState,
  JobSectorId,
  JobVacancy,
  LifeLogEntry,
  PartyAssetKind,
  PartyId,
  PartyMembershipStatus,
  RumorItem,
} from '../types/game';
import { buildForceVacancies, enlistInForce } from './forceCareers';

export type CivicRng = () => number;

function clamp(n: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, n));
}

function fmtPula(amount: number): string {
  const abs = Math.abs(Math.round(amount));
  const sign = amount < 0 ? '-' : '';
  return `${sign}P${abs.toLocaleString('en-US')}`;
}

function pick<T>(arr: T[], rng: CivicRng): T {
  return arr[Math.floor(rng() * arr.length)] ?? arr[0];
}

function mkLog(
  age: number,
  year: number,
  category: LifeLogEntry['category'],
  headline: string,
  detail: string
): LifeLogEntry {
  return {
    id: `log_${year}_${Math.random().toString(36).slice(2, 9)}`,
    age,
    year,
    category,
    headline,
    detail,
  };
}

function mkRumor(
  year: number,
  text: string,
  sentiment: RumorItem['sentiment'],
  rng: CivicRng = Math.random
): RumorItem {
  const isWa = rng() < 0.65;
  const pool = isWa ? RUMOR_HANDLES.whatsapp : RUMOR_HANDLES.social;
  return {
    id: `rum_${year}_${Math.random().toString(36).slice(2, 9)}`,
    handle: pool[Math.floor(rng() * pool.length)] ?? '@CivicPulse',
    channel: isWa ? 'WhatsApp Group' : 'CivicPulse',
    text,
    sentiment,
    year,
  };
}

// ============================================================
// 1. MULTI-COURSE REALISTIC EDUCATION SYSTEM
// ============================================================
export const EDUCATION_LEVELS: Record<
  EducationLevel,
  {
    id: EducationLevel;
    label: string;
    shortLabel: string;
    minYears: number;
    minTuition: number;
    smartsBonus: number;
    integrityBonus: number;
    influenceBonus: number;
    rank: number;
  }
> = {
  diploma: {
    id: 'diploma',
    label: 'Diploma',
    shortLabel: 'Dip.',
    minYears: 2,
    minTuition: 100000,
    smartsBonus: 9,
    integrityBonus: 3,
    influenceBonus: 4,
    rank: 1,
  },
  degree: {
    id: 'degree',
    label: "Bachelor's Degree",
    shortLabel: 'Deg.',
    minYears: 6,
    minTuition: 700000,
    smartsBonus: 18,
    integrityBonus: 6,
    influenceBonus: 9,
    rank: 2,
  },
  phd: {
    id: 'phd',
    label: 'PhD (Doctorate)',
    shortLabel: 'PhD',
    minYears: 10,
    minTuition: 1500000,
    smartsBonus: 26,
    integrityBonus: 10,
    influenceBonus: 16,
    rank: 3,
  },
};

export const EDUCATION_FIELDS: {
  id: EducationFieldId;
  label: string;
  legacyDegree: DegreeField;
  credibilityHint: string;
}[] = [
  { id: 'law', label: 'Law', legacyDegree: 'law', credibilityHint: 'Legal practice & Justice Ministry' },
  { id: 'medicine', label: 'Medicine', legacyDegree: 'medicine', credibilityHint: 'Doctors & Health Ministry' },
  { id: 'economics', label: 'Economics', legacyDegree: 'economics', credibilityHint: 'Policy, Central Bank & Finance' },
  { id: 'finance', label: 'Finance', legacyDegree: 'economics', credibilityHint: 'Banking, Audits & Treasury' },
  { id: 'engineering', label: 'Engineering', legacyDegree: 'engineering', credibilityHint: 'Mining, Roads & Infrastructure' },
  { id: 'political_science', label: 'Political Science', legacyDegree: 'public_admin', credibilityHint: 'Parliament, Diplomacy & Strategy' },
  { id: 'agriculture', label: 'Agriculture', legacyDegree: 'engineering', credibilityHint: 'Farming, Beef & Rural Dev' },
  { id: 'education', label: 'Education', legacyDegree: 'teaching', credibilityHint: 'Teaching & Education Ministry' },
  { id: 'public_admin', label: 'Public Admin', legacyDegree: 'public_admin', credibilityHint: 'Civil Service & Ministries' },
  { id: 'it', label: 'IT', legacyDegree: 'engineering', credibilityHint: 'Tech, Systems & Cybersecurity' },
];

export const COURSE_CATALOG: Record<
  EducationLevel,
  Record<EducationFieldId, { years: number; tuition: number; displayName: string }>
> = {
  diploma: {
    public_admin: { years: 2, tuition: 100000, displayName: 'Public Admin' },
    political_science: { years: 2, tuition: 108000, displayName: 'Political Science' },
    agriculture: { years: 2, tuition: 115000, displayName: 'Agriculture' },
    education: { years: 2.5, tuition: 125000, displayName: 'Education' },
    finance: { years: 2.5, tuition: 135000, displayName: 'Business Management & Finance' },
    economics: { years: 2.5, tuition: 140000, displayName: 'Economics' },
    law: { years: 3, tuition: 155000, displayName: 'Paralegal & Law' },
    it: { years: 3, tuition: 160000, displayName: 'IT & Networks' },
    engineering: { years: 3, tuition: 180000, displayName: 'Civil Engineering Tech' },
    medicine: { years: 3, tuition: 195000, displayName: 'Nursing & Clinical Care' },
  },
  degree: {
    economics: { years: 6, tuition: 700000, displayName: 'Economics' },
    public_admin: { years: 6, tuition: 715000, displayName: 'Public Admin' },
    education: { years: 6, tuition: 725000, displayName: 'Education' },
    political_science: { years: 6, tuition: 740000, displayName: 'Political Science' },
    agriculture: { years: 6, tuition: 760000, displayName: 'Agriculture' },
    finance: { years: 6, tuition: 790000, displayName: 'Finance & Banking' },
    it: { years: 6, tuition: 820000, displayName: 'IT & Software Systems' },
    engineering: { years: 6, tuition: 850000, displayName: 'Civil Engineering' },
    law: { years: 6.5, tuition: 920000, displayName: 'Law (LLB)' },
    medicine: { years: 7, tuition: 1150000, displayName: 'Medicine (MBBS)' },
  },
  phd: {
    political_science: { years: 10, tuition: 1500000, displayName: 'Political Science' },
    education: { years: 10, tuition: 1560000, displayName: 'Education Policy' },
    public_admin: { years: 10, tuition: 1620000, displayName: 'Public Admin' },
    agriculture: { years: 10, tuition: 1680000, displayName: 'Agricultural Science' },
    economics: { years: 10, tuition: 1750000, displayName: 'Economics' },
    finance: { years: 10, tuition: 1850000, displayName: 'Finance & Markets' },
    law: { years: 10.5, tuition: 1950000, displayName: 'Constitutional Law' },
    it: { years: 11, tuition: 2050000, displayName: 'IT & Cybersecurity' },
    engineering: { years: 11, tuition: 2100000, displayName: 'Engineering' },
    medicine: { years: 12, tuition: 2500000, displayName: 'Medical Research' },
  },
};

export function getCourseSpec(
  fieldId: EducationFieldId,
  level: EducationLevel
): { years: number; tuition: number; annualInstallment: number; displayName: string; selfFundedOnly: boolean } {
  const entry = COURSE_CATALOG[level][fieldId];
  const minFloor = EDUCATION_LEVELS[level];
  const years = Math.max(minFloor.minYears, entry.years);
  const tuition = Math.max(minFloor.minTuition, entry.tuition);
  return {
    years,
    tuition,
    annualInstallment: Math.round(tuition / Math.ceil(years)),
    displayName: entry.displayName,
    selfFundedOnly: level === 'phd',
  };
}

export function formatPlayerTitleName(name: string, hasDoctorate: boolean): string {
  const trimmed = name.trim();
  if (!hasDoctorate) return trimmed;
  if (/^Dr\.?\s+/i.test(trimmed)) return trimmed;
  return `Dr. ${trimmed}`;
}

export function getHighestQualificationRank(quals: EarnedQualification[] = []): number {
  let max = 0;
  for (const q of quals) {
    max = Math.max(max, EDUCATION_LEVELS[q.level].rank);
  }
  return max;
}

export function enrollInCourse(
  state: GameState,
  fieldId: EducationFieldId,
  level: EducationLevel,
  paymentMode: 'cash' | 'student_loan' = 'cash'
): GameState {
  if (state.inPrisonYears > 0 || state.actionPoints <= 0) return state;
  if (state.activeCourse || state.studyingField) return state;

  const field = EDUCATION_FIELDS.find((f) => f.id === fieldId);
  const levelSpec = EDUCATION_LEVELS[level];
  if (!field || !levelSpec) return state;

  const courseSpec = getCourseSpec(fieldId, level);

  const alreadyEarned = (state.earnedQualifications ?? []).some(
    (q) => q.fieldId === fieldId && q.level === level
  );
  if (alreadyEarned) {
    return {
      ...state,
      logs: [
        mkLog(
          state.age,
          state.year,
          'career',
          `Already Hold ${levelSpec.label} in ${courseSpec.displayName}`,
          'Pick another field or higher qualification level to expand your credentials.'
        ),
        ...state.logs,
      ].slice(0, 80),
    };
  }

  // STRICT SELF-FUNDED PhD RULE: No scholarships, sponsorships, or student loans!
  if (level === 'phd') {
    if (paymentMode === 'student_loan' || state.bankBalance < courseSpec.tuition) {
      return {
        ...state,
        logs: [
          mkLog(
            state.age,
            state.year,
            'finance',
            `PhD Enrollment Blocked (${courseSpec.displayName})`,
            `PhD studies are strictly self-funded. Insufficient personal funds (need ${fmtPula(courseSpec.tuition)} cash; you have ${fmtPula(state.bankBalance)}).`
          ),
          ...state.logs,
        ].slice(0, 80),
      };
    }
  }

  const effectivePaymentMode: 'cash' | 'student_loan' =
    level === 'phd' ? 'cash' : paymentMode;
  const totalYearsCeil = Math.ceil(courseSpec.years);
  const annualInstallment = courseSpec.annualInstallment;
  let nextBalance = state.bankBalance;
  let nextDebt = state.bankDebt;

  const prevLoans = Array.isArray(state.loans) ? state.loans.map((l) => ({ ...l })) : [];
  if (effectivePaymentMode === 'cash') {
    if (state.bankBalance < annualInstallment) {
      return {
        ...state,
        logs: [
          mkLog(
            state.age,
            state.year,
            'finance',
            `Insufficient Cash for ${levelSpec.label} Tuition`,
            `First year installment requires ${fmtPula(annualInstallment)}. Select Student Loan to finance your studies.`
          ),
          ...state.logs,
        ].slice(0, 80),
      };
    }
    nextBalance -= annualInstallment;
  } else {
    nextDebt += annualInstallment;
    const existingStudent = prevLoans.find((l) => l.type === 'student' && !l.paidOff);
    if (existingStudent) {
      existingStudent.principal += annualInstallment;
      existingStudent.balance += annualInstallment;
      existingStudent.interestRate = 0;
      existingStudent.annualInterestAdded = 0;
    } else {
      prevLoans.push({
        id: `loan_student_${state.year}_${Math.random().toString(36).slice(2, 7)}`,
        type: 'student',
        label: `Student Loan — ${levelSpec.label} in ${courseSpec.displayName}`,
        principal: annualInstallment,
        interestRate: 0,
        balance: annualInstallment,
        annualInterestAdded: 0,
        totalInterestAccrued: 0,
        lastPaymentYear: state.year,
        originYear: state.year,
        yearsMissedPayment: 0,
      });
    }
  }

  const title = `${levelSpec.label} in ${courseSpec.displayName}`;
  const course: ActiveCourse = {
    fieldId: field.id,
    fieldLabel: courseSpec.displayName,
    level,
    title,
    yearsRemaining: totalYearsCeil,
    totalYears: courseSpec.years,
    tuitionTotal: courseSpec.tuition,
    annualInstallment,
    paidViaLoan: effectivePaymentMode === 'student_loan',
  };

  return {
    ...state,
    citizenPath: 'education',
    actionPoints: state.actionPoints - 1,
    bankBalance: nextBalance,
    bankDebt: nextDebt,
    loans: prevLoans,
    activeCourse: course,
    inSchoolYears: totalYearsCeil,
    logs: [
      mkLog(
        state.age,
        state.year,
        'career',
        `Enrolled: ${title} (${courseSpec.years} yrs · ${fmtPula(courseSpec.tuition)})`,
        level === 'phd'
          ? `Self-funded PhD! Paid Year 1 installment (${fmtPula(annualInstallment)}) from personal cash. Full tuition verified.`
          : effectivePaymentMode === 'student_loan'
          ? `Year 1 installment (${fmtPula(annualInstallment)}) financed via 0%-interest Student Loan.`
          : `Paid Year 1 installment (${fmtPula(annualInstallment)}) upfront in cash.`
      ),
      ...state.logs,
    ].slice(0, 80),
  };
}

export function advanceMultiCourseStudyYear(
  state: GameState,
  nextAge: number,
  nextYear: number,
  rng: CivicRng = Math.random
): {
  activeCourse: ActiveCourse | null;
  earnedQualifications: EarnedQualification[];
  hasDoctorate: boolean;
  playerName: string;
  degree: DegreeField | null;
  smartsDelta: number;
  integrityDelta: number;
  influenceDelta: number;
  followingDelta: number;
  tuitionCashDue: number;
  tuitionLoanAdded: number;
  extraLogs: LifeLogEntry[];
  extraRumors: RumorItem[];
} {
  const existingQuals = state.earnedQualifications ?? [];
  if (!state.activeCourse) {
    return {
      activeCourse: null,
      earnedQualifications: existingQuals,
      hasDoctorate: state.hasDoctorate ?? false,
      playerName: state.playerName,
      degree: state.degree,
      smartsDelta: 0,
      integrityDelta: 0,
      influenceDelta: 0,
      followingDelta: 0,
      tuitionCashDue: 0,
      tuitionLoanAdded: 0,
      extraLogs: [],
      extraRumors: [],
    };
  }

  const course = state.activeCourse;
  const spec = EDUCATION_LEVELS[course.level];
  const field = EDUCATION_FIELDS.find((f) => f.id === course.fieldId);
  const remaining = Math.max(0, course.yearsRemaining - 1);

  if (remaining === 0) {
    const earned: EarnedQualification = {
      id: `qual_${course.level}_${course.fieldId}_${nextYear}`,
      fieldId: course.fieldId,
      fieldLabel: course.fieldLabel,
      level: course.level,
      title: course.title,
      completedYear: nextYear,
    };
    const isPhd = course.level === 'phd';
    const nextHasDoc = Boolean(state.hasDoctorate) || isPhd;
    const nextName = isPhd ? formatPlayerTitleName(state.playerName, true) : state.playerName;

    const extraLogs: LifeLogEntry[] = [
      mkLog(
        nextAge,
        nextYear,
        'victory',
        isPhd ? `DOCTORATE AWARDED: ${nextName}!` : `Graduated: ${course.title}!`,
        isPhd
          ? `Completed ${course.totalYears}-year PhD (${fmtPula(course.tuitionTotal)}). You are now officially titled ${nextName} everywhere in the Republic!`
          : `Completed ${course.totalYears}-year ${course.title} (${fmtPula(course.tuitionTotal)}). You may enroll in another course anytime.`
      ),
    ];
    const extraRumors: RumorItem[] = isPhd
      ? [
          mkRumor(
            nextYear,
            `Congratulations to ${nextName} on graduating with a ${course.title} after ${course.totalYears} grueling years!`,
            'positive',
            rng
          ),
        ]
      : [];

    return {
      activeCourse: null,
      earnedQualifications: [...existingQuals, earned],
      hasDoctorate: nextHasDoc,
      playerName: nextName,
      degree: field?.legacyDegree ?? state.degree,
      smartsDelta: spec.smartsBonus,
      integrityDelta: spec.integrityBonus,
      influenceDelta: spec.influenceBonus,
      followingDelta: isPhd ? 1200 : course.level === 'degree' ? 450 : 180,
      tuitionCashDue: 0,
      tuitionLoanAdded: 0,
      extraLogs,
      extraRumors,
    };
  }

  const nextCourse: ActiveCourse = { ...course, yearsRemaining: remaining };
  return {
    activeCourse: nextCourse,
    earnedQualifications: existingQuals,
    hasDoctorate: state.hasDoctorate ?? false,
    playerName: state.playerName,
    degree: state.degree,
    smartsDelta: course.level === 'phd' ? 3 : 2,
    integrityDelta: 0,
    influenceDelta: 1,
    followingDelta: 0,
    tuitionCashDue: course.paidViaLoan ? 0 : course.annualInstallment,
    tuitionLoanAdded: course.paidViaLoan ? course.annualInstallment : 0,
    extraLogs: [
      mkLog(
        nextAge,
        nextYear,
        'career',
        `Completed Year of ${course.title} (${remaining} yr left)`,
        course.paidViaLoan
          ? `Student Loan installment +${fmtPula(course.annualInstallment)} added.`
          : `Tuition installment ${fmtPula(course.annualInstallment)} billed.`
      ),
    ],
    extraRumors: [],
  };
}

// ============================================================
// 2. FULL JOB VACANCY BOARD (8–12 ROTATING OPENINGS)
// ============================================================
interface VacancyTemplate {
  title: string;
  employer: string;
  sector: JobSectorId;
  baseSalary: number;
  requiredLevel: 'none' | EducationLevel;
  preferredField: EducationFieldId | null;
  requiredExperienceYears: number;
  minSmarts: number;
  minAge: number;
  requiresCleanRecord: boolean;
  maxLevel: number;
  promotionRaise: number;
  description: string;
}

const VACANCY_POOL: VacancyTemplate[] = [
  {
    title: 'Retail Store Assistant',
    employer: 'Kalahari Mart Group',
    sector: 'Retail',
    baseSalary: 2400,
    requiredLevel: 'none',
    preferredField: null,
    requiredExperienceYears: 0,
    minSmarts: 25,
    minAge: 18,
    requiresCleanRecord: false,
    maxLevel: 3,
    promotionRaise: 600,
    description: 'Customer service, inventory & cash register operations.',
  },
  {
    title: 'Farm Hand & Irrigation Tech',
    employer: 'Okavango Agro Estates',
    sector: 'Agriculture',
    baseSalary: 2800,
    requiredLevel: 'none',
    preferredField: 'agriculture',
    requiredExperienceYears: 0,
    minSmarts: 28,
    minAge: 18,
    requiresCleanRecord: false,
    maxLevel: 3,
    promotionRaise: 700,
    description: 'Crop irrigation, borehole maintenance & cattle ranch duties.',
  },
  {
    title: 'Junior News Reporter',
    employer: 'The National Gazette',
    sector: 'Media',
    baseSalary: 4200,
    requiredLevel: 'none',
    preferredField: 'political_science',
    requiredExperienceYears: 0,
    minSmarts: 42,
    minAge: 18,
    requiresCleanRecord: false,
    maxLevel: 3,
    promotionRaise: 800,
    description: 'Local beat reporting, council meetings & investigative columns.',
  },
  {
    title: 'Private Guard Supervisor',
    employer: 'ShieldLine Security',
    sector: 'Security',
    baseSalary: 4600,
    requiredLevel: 'none',
    preferredField: null,
    requiredExperienceYears: 1,
    minSmarts: 35,
    minAge: 20,
    requiresCleanRecord: true,
    maxLevel: 3,
    promotionRaise: 750,
    description: 'Perimeter patrols, VIP escorts & alarm dispatch coordination.',
  },
  {
    title: 'Site Foreman (Roads)',
    employer: 'Tsodilo Civil Works',
    sector: 'Construction',
    baseSalary: 32000,
    requiredLevel: 'diploma',
    preferredField: 'engineering',
    requiredExperienceYears: 1,
    minSmarts: 45,
    minAge: 20,
    requiresCleanRecord: false,
    maxLevel: 4,
    promotionRaise: 11000,
    description: 'Direct gravel grading crews, concrete pours & safety inspections.',
  },
  {
    title: 'IT Support Specialist',
    employer: 'DesertLink Telecom',
    sector: 'Tech',
    baseSalary: 38000,
    requiredLevel: 'diploma',
    preferredField: 'it',
    requiredExperienceYears: 1,
    minSmarts: 52,
    minAge: 20,
    requiresCleanRecord: false,
    maxLevel: 4,
    promotionRaise: 13500,
    description: 'Network uptime, server maintenance & helpdesk ticketing.',
  },
  {
    title: 'Secondary School Teacher',
    employer: 'Ministry of Basic Education',
    sector: 'Education',
    baseSalary: 34000,
    requiredLevel: 'diploma',
    preferredField: 'education',
    requiredExperienceYears: 0,
    minSmarts: 48,
    minAge: 20,
    requiresCleanRecord: true,
    maxLevel: 4,
    promotionRaise: 11000,
    description: 'Teach secondary classes & run district exam prep programs.',
  },
  {
    title: 'Administrative Officer',
    employer: 'Ministry of Local Government',
    sector: 'Government/Civil Service',
    baseSalary: 42000,
    requiredLevel: 'diploma',
    preferredField: 'public_admin',
    requiredExperienceYears: 2,
    minSmarts: 50,
    minAge: 21,
    requiresCleanRecord: true,
    maxLevel: 5,
    promotionRaise: 14500,
    description: 'Manage district procurement registries, tenders & citizen memos.',
  },
  {
    title: 'Credit & Risk Analyst',
    employer: 'First Savannah Bank',
    sector: 'Banking/Finance',
    baseSalary: 68000,
    requiredLevel: 'degree',
    preferredField: 'finance',
    requiredExperienceYears: 2,
    minSmarts: 60,
    minAge: 23,
    requiresCleanRecord: true,
    maxLevel: 5,
    promotionRaise: 24000,
    description: 'Underwrite commercial loans, audit ledgers & model credit risk.',
  },
  {
    title: 'Junior Economist',
    employer: 'Reserve Central Bank',
    sector: 'Banking/Finance',
    baseSalary: 74000,
    requiredLevel: 'degree',
    preferredField: 'economics',
    requiredExperienceYears: 2,
    minSmarts: 64,
    minAge: 24,
    requiresCleanRecord: true,
    maxLevel: 5,
    promotionRaise: 26000,
    description: 'Track inflation, GDP growth, interest rates & fiscal policy.',
  },
  {
    title: 'Mine Safety & Civil Engineer',
    employer: 'Debswana Minerals Corp',
    sector: 'Mining',
    baseSalary: 95000,
    requiredLevel: 'degree',
    preferredField: 'engineering',
    requiredExperienceYears: 3,
    minSmarts: 66,
    minAge: 25,
    requiresCleanRecord: true,
    maxLevel: 5,
    promotionRaise: 32000,
    description: 'Oversee open-pit shafts, heavy plant fleet & haul road engineering.',
  },
  {
    title: 'State Prosecutor / Attorney',
    employer: 'High Court Chambers',
    sector: 'Law',
    baseSalary: 92000,
    requiredLevel: 'degree',
    preferredField: 'law',
    requiredExperienceYears: 3,
    minSmarts: 68,
    minAge: 25,
    requiresCleanRecord: true,
    maxLevel: 5,
    promotionRaise: 30000,
    description: 'Litigate commercial contracts, corruption trials & constitutional law.',
  },
  {
    title: 'Hospital Medical Officer',
    employer: 'Princess Marina Hospital',
    sector: 'Healthcare',
    baseSalary: 112000,
    requiredLevel: 'degree',
    preferredField: 'medicine',
    requiredExperienceYears: 2,
    minSmarts: 70,
    minAge: 25,
    requiresCleanRecord: true,
    maxLevel: 5,
    promotionRaise: 36000,
    description: 'Clinical rounds, emergency triage & rural outreach clinics.',
  },
  {
    title: 'Chief Policy Director',
    employer: 'Office of the President',
    sector: 'Government/Civil Service',
    baseSalary: 185000,
    requiredLevel: 'phd',
    preferredField: 'political_science',
    requiredExperienceYears: 5,
    minSmarts: 76,
    minAge: 30,
    requiresCleanRecord: true,
    maxLevel: 4,
    promotionRaise: 45000,
    description: 'Lead national development strategy & advise Cabinet ministers.',
  },
  {
    title: 'Principal Cybersecurity Architect',
    employer: 'Southern Africa Cloud Tech',
    sector: 'Tech',
    baseSalary: 165000,
    requiredLevel: 'phd',
    preferredField: 'it',
    requiredExperienceYears: 5,
    minSmarts: 78,
    minAge: 30,
    requiresCleanRecord: true,
    maxLevel: 4,
    promotionRaise: 42000,
    description: 'Secure national banking rails, e-gov portals & telecom grids.',
  },
  {
    title: 'Lead Agricultural Research Fellow',
    employer: 'SADC Food Security Institute',
    sector: 'Agriculture',
    baseSalary: 142000,
    requiredLevel: 'phd',
    preferredField: 'agriculture',
    requiredExperienceYears: 4,
    minSmarts: 74,
    minAge: 29,
    requiresCleanRecord: false,
    maxLevel: 4,
    promotionRaise: 35000,
    description: 'Drought-resistant grain genetics & national food reserve policy.',
  },
  {
    title: 'Site Engineer',
    employer: 'Kalahari Civil Contractors',
    sector: 'Construction',
    baseSalary: 56000,
    requiredLevel: 'diploma',
    preferredField: 'engineering',
    requiredExperienceYears: 1,
    minSmarts: 54,
    minAge: 21,
    requiresCleanRecord: false,
    maxLevel: 4,
    promotionRaise: 16000,
    description: 'Supervise structural concrete pours, culvert surveys & road gangs.',
  },
  {
    title: 'Senior Site Engineer',
    employer: 'Botswana Roadways & Bridges',
    sector: 'Construction',
    baseSalary: 98000,
    requiredLevel: 'diploma',
    preferredField: 'engineering',
    requiredExperienceYears: 3,
    minSmarts: 60,
    minAge: 24,
    requiresCleanRecord: true,
    maxLevel: 5,
    promotionRaise: 26000,
    description: 'Lead multi-site highway construction packages & engineering sign-offs.',
  },
  {
    title: 'Infrastructure Project Manager',
    employer: 'National Capital Works Authority',
    sector: 'Construction',
    baseSalary: 145000,
    requiredLevel: 'degree',
    preferredField: 'engineering',
    requiredExperienceYears: 5,
    minSmarts: 66,
    minAge: 27,
    requiresCleanRecord: true,
    maxLevel: 5,
    promotionRaise: 34000,
    description: 'Direct billion-pula dams, stadiums & contractor procurement boards.',
  },
  {
    title: 'Director of Capital Works',
    employer: 'Trans-Kalahari Infrastructure Group',
    sector: 'Construction',
    baseSalary: 215000,
    requiredLevel: 'degree',
    preferredField: 'engineering',
    requiredExperienceYears: 7,
    minSmarts: 72,
    minAge: 30,
    requiresCleanRecord: true,
    maxLevel: 4,
    promotionRaise: 48000,
    description: 'Executive boardroom oversight over national mega-tenders & syndicates.',
  },
  {
    title: 'Senior Bank Manager',
    employer: 'First Savannah Bank',
    sector: 'Banking/Finance',
    baseSalary: 138000,
    requiredLevel: 'degree',
    preferredField: 'finance',
    requiredExperienceYears: 4,
    minSmarts: 66,
    minAge: 26,
    requiresCleanRecord: true,
    maxLevel: 5,
    promotionRaise: 34000,
    description: 'Approve corporate credit lines, state bond desks & VIP sponsors.',
  },
  {
    title: 'Permanent Secretary',
    employer: 'Ministry of Finance & Development',
    sector: 'Government/Civil Service',
    baseSalary: 196000,
    requiredLevel: 'degree',
    preferredField: 'public_admin',
    requiredExperienceYears: 5,
    minSmarts: 72,
    minAge: 28,
    requiresCleanRecord: true,
    maxLevel: 4,
    promotionRaise: 44000,
    description: 'Top non-political accounting officer controlling ministry tender disbursements.',
  },
];

export function generateJobVacancies(
  year: number,
  rng: CivicRng = Math.random,
  state?: GameState
): JobVacancy[] {
  const pool = [...VACANCY_POOL];
  const chosen: VacancyTemplate[] = [];
  // Prioritize senior ladder vacancies in sectors where the player already built 2+ yrs experience
  const secExp = state?.sectorExperienceYears ?? {};
  const prioritySectors = new Set<JobSectorId>(
    (Object.entries(secExp) as [JobSectorId, number][])
      .filter(([, yrs]) => (yrs ?? 0) >= 2)
      .map(([sec]) => sec)
  );
  if (state?.job?.sector) {
    prioritySectors.add(state.job.sector);
  }

  // Guarantee at least 3 entry-level (no degree), 3 diploma, 3 degree, and 1 phd = 10 vacancies
  const take = (pred: (t: VacancyTemplate) => boolean, count: number) => {
    const matches = pool.filter(pred);
    // Bubble up one sector-matched progression vacancy when eligible
    const prioritized = matches.filter(
      (m) => prioritySectors.has(m.sector) && m.requiredExperienceYears >= 2
    );
    for (let i = 0; i < count && matches.length > 0; i++) {
      let picked: VacancyTemplate;
      if (i === 0 && prioritized.length > 0) {
        const pIdx = Math.floor(rng() * prioritized.length);
        picked = prioritized.splice(pIdx, 1)[0];
        const mIdx = matches.indexOf(picked);
        if (mIdx >= 0) matches.splice(mIdx, 1);
      } else {
        const idx = Math.floor(rng() * matches.length);
        picked = matches.splice(idx, 1)[0];
      }
      const poolIdx = pool.indexOf(picked);
      if (poolIdx >= 0) pool.splice(poolIdx, 1);
      chosen.push(picked);
    }
  };
  take((t) => t.requiredLevel === 'none', 3);
  take((t) => t.requiredLevel === 'diploma', 3);
  take((t) => t.requiredLevel === 'degree', 3);
  take((t) => t.requiredLevel === 'phd', 1);

  const regularVacancies: JobVacancy[] = chosen.map((t, idx) => {
    const jitter = 0.94 + rng() * 0.14;
    const rawSalary = Math.round((t.baseSalary * jitter) / 100) * 100;
    const annualSalary =
      t.requiredLevel === 'none'
        ? Math.max(1800, Math.min(5000, rawSalary))
        : Math.max(8000, Math.round((t.baseSalary * jitter) / 500) * 500);
    return {
      id: `vac_${year}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      title: t.title,
      employer: t.employer,
      sector: t.sector,
      annualSalary,
      requiredLevel: t.requiredLevel,
      preferredField: t.preferredField,
      requiredExperienceYears: t.requiredExperienceYears,
      minSmarts: t.minSmarts,
      minAge: t.minAge,
      requiresCleanRecord: t.requiresCleanRecord,
      maxLevel: t.maxLevel,
      promotionRaise: t.promotionRaise,
      description: t.description,
    };
  });

  // Always include Police Service & Military / Defence Force career tracks (reflecting degree vs NCO entry)
  const forceVacancies = buildForceVacancies(state, year);
  return [...forceVacancies, ...regularVacancies];
}

export function evaluateVacancyEligibility(
  state: GameState,
  vacancy: JobVacancy
): { eligible: boolean; reasons: string[] } {
  const reasons: string[] = [];
  const quals = state.earnedQualifications ?? [];
  const playerRank = Math.max(
    getHighestQualificationRank(quals),
    state.degree ? 2 : 0
  );
  const reqRank =
    vacancy.requiredLevel === 'none'
      ? 0
      : EDUCATION_LEVELS[vacancy.requiredLevel].rank;

  if (playerRank < reqRank) {
    const fieldName = vacancy.preferredField
      ? EDUCATION_FIELDS.find((f) => f.id === vacancy.preferredField)?.label ?? vacancy.preferredField
      : 'any field';
    reasons.push(
      `Requires ${EDUCATION_LEVELS[vacancy.requiredLevel as EducationLevel].label} in ${fieldName}`
    );
  } else if (vacancy.requiredLevel !== 'none' && vacancy.preferredField) {
    const hasField =
      quals.some(
        (q) =>
          q.fieldId === vacancy.preferredField &&
          EDUCATION_LEVELS[q.level].rank >= reqRank
      ) ||
      (state.degree &&
        EDUCATION_FIELDS.find((f) => f.id === vacancy.preferredField)?.legacyDegree ===
          state.degree &&
        reqRank <= 2);
    if (!hasField) {
      const fieldName =
        EDUCATION_FIELDS.find((f) => f.id === vacancy.preferredField)?.label ??
        vacancy.preferredField;
      reasons.push(
        `Requires ${EDUCATION_LEVELS[vacancy.requiredLevel].label} specifically in ${fieldName}`
      );
    }
  }

  const sectorYears = state.sectorExperienceYears?.[vacancy.sector] ?? 0;
  const expYears = Math.max(
    sectorYears,
    (state.totalWorkExperienceYears ?? 0) + (state.job?.years ?? 0)
  );
  if (expYears < vacancy.requiredExperienceYears) {
    reasons.push(
      `Needs ${vacancy.requiredExperienceYears} yr(s) experience (you have ${expYears})`
    );
  }
  if (state.stats.smarts < vacancy.minSmarts) {
    reasons.push(`Needs ${vacancy.minSmarts}+ Smarts (you have ${state.stats.smarts})`);
  }
  if (state.age < vacancy.minAge) {
    reasons.push(`Minimum age ${vacancy.minAge}+`);
  }
  if (vacancy.requiresCleanRecord && state.criminalRecord.length > 0) {
    reasons.push(`Requires clean criminal record (${state.criminalRecord[0]})`);
  }
  if (state.bannedFromGovJobs && vacancy.sector === 'Government/Civil Service') {
    reasons.push('Permanently barred from Government/Civil Service jobs after embezzlement');
  }

  return { eligible: reasons.length === 0, reasons };
}

export function applyForVacancy(
  state: GameState,
  vacancyId: string,
  rng: CivicRng = Math.random
): { state: GameState; hired: boolean; message: string } {
  if (state.inPrisonYears > 0 || state.actionPoints <= 0) {
    return { state, hired: false, message: 'Cannot apply for jobs right now.' };
  }
  const vacancy = (state.jobVacancies ?? []).find((v) => v.id === vacancyId);
  if (!vacancy) return { state, hired: false, message: 'Vacancy no longer available.' };

  const check = evaluateVacancyEligibility(state, vacancy);
  if (!check.eligible) {
    const msg = `Application Rejected: ${check.reasons.join(' · ')}.`;
    return {
      state: {
        ...state,
        logs: [
          mkLog(state.age, state.year, 'career', `Rejected: ${vacancy.title}`, msg),
          ...state.logs,
        ].slice(0, 80),
      },
      hired: false,
      message: msg,
    };
  }

  if (vacancy.forceBranch) {
    const enlistRes = enlistInForce(state, vacancy.forceBranch, vacancy.id);
    return {
      state: enlistRes.state,
      hired: enlistRes.ok,
      message: enlistRes.message,
    };
  }

  // Interview roll (boosted by Smarts, Doctorate, Integrity)
  const interviewChance = clamp(
    52 +
      (state.stats.smarts - vacancy.minSmarts) * 1.2 +
      (state.hasDoctorate ? 15 : 0) +
      (state.stats.integrity > 65 ? 8 : 0),
    35,
    95
  );
  const passed = rng() * 100 < interviewChance;
  if (!passed) {
    const msg = `Interviewed at ${vacancy.employer} (${Math.round(interviewChance)}% fit) — another candidate was shortlisted. Try again or raise Smarts.`;
    return {
      state: {
        ...state,
        actionPoints: state.actionPoints - 1,
        logs: [
          mkLog(state.age, state.year, 'career', `Interview Unsuccessful: ${vacancy.title}`, msg),
          ...state.logs,
        ].slice(0, 80),
      },
      hired: false,
      message: msg,
    };
  }

  const fieldSpec = vacancy.preferredField
    ? EDUCATION_FIELDS.find((f) => f.id === vacancy.preferredField)
    : undefined;
  const isGovJob = vacancy.sector === 'Government/Civil Service';
  const msg = `Hired as ${vacancy.title} at ${vacancy.employer} earning ${fmtPula(vacancy.annualSalary)}/yr!${
    isGovJob ? ' Assigned a rent-free Government Institutional House!' : ''
  }`;
  const govHouseLogs: LifeLogEntry[] = isGovJob
    ? [
        mkLog(
          state.age,
          state.year,
          'career',
          'Assigned Government Institutional House',
          'Modest 2–3 bedroom civil service residence · P0 rent · Basic maintenance covered by Government. Unlocks family & optional security.'
        ),
      ]
    : [];
  return {
    state: {
      ...state,
      actionPoints: state.actionPoints - 1,
      officialResidence:
        state.office >= 5
          ? 'state_house'
          : state.office >= 3
          ? 'mp_residence'
          : isGovJob
          ? 'gov_house'
          : state.officialResidence ?? 'none',
      isRentingHouse: isGovJob ? false : state.isRentingHouse,
      rentedHousingId: isGovJob ? null : state.rentedHousingId,
      rentArrears: isGovJob ? 0 : state.rentArrears,
      housingNotice: isGovJob
        ? 'Assigned Government Institutional House (P0 rent while employed).'
        : state.housingNotice,
      job: {
        id: vacancy.id,
        title: `${vacancy.title} (${vacancy.employer})`,
        employer: vacancy.employer,
        sector: vacancy.sector,
        field: fieldSpec?.legacyDegree ?? 'general',
        salary: vacancy.annualSalary,
        level: 1,
        years: 0,
        maxLevel: vacancy.maxLevel,
        performance: 66,
        bossApproval: 68,
        stress: 18,
        coworkerRespect: 64,
        salaryFrozen: false,
        skimmedCount: 0,
        whistleblown: false,
      },
      logs: [
        ...govHouseLogs,
        mkLog(state.age, state.year, 'victory', `Hired: ${vacancy.title}!`, msg),
        ...state.logs,
      ].slice(0, 80),
    },
    hired: true,
    message: msg,
  };
}

// ============================================================
// 3. PARTY MEMBERSHIP APPLICATION GATE
// ============================================================
export function isPartyMember(state: GameState, partyId: PartyId = state.playerPartyId): boolean {
  if (partyId === 'IND' || partyId === 'CUSTOM') return true;
  if (state.office >= 1 && state.playerPartyId === partyId) return true;
  if (state.isPartyLeader && state.playerPartyId === partyId) return true;
  const status: PartyMembershipStatus | undefined = state.partyMemberships?.[partyId];
  return status === 'member';
}

export const PARTY_MEMBERSHIP_REQUIREMENTS = {
  minInfluence: 25,
  minDonationsAndSponsorships: 5000,
  minFollowers: 250,
} as const;

export interface PartyMembershipCheckItem {
  id: 'influence' | 'donations' | 'clean_record' | 'followers';
  label: string;
  met: boolean;
  currentLabel: string;
  requiredLabel: string;
  hint: string;
}

export function getQualifyingDonationsTotal(state: GameState, partyId: PartyId): number {
  const partyDirect = state.sponsoredParties?.[partyId] ?? 0;
  const clubAnnual = (state.teamSponsorships ?? []).reduce(
    (sum, s) => sum + (s.annualFee ?? 0),
    0
  );
  const leagueAnnual = state.leagueSponsorship?.annualFee ?? 0;
  const stateTotal = partyDirect + clubAnnual + leagueAnnual;

  const ledgerTotal = (state.bankStatement ?? []).reduce((sum, entry) => {
    if (entry.type !== 'outflow') return sum;
    const note = entry.note.toLowerCase();
    if (
      note.includes('donat') ||
      note.includes('sponsor') ||
      note.includes('community') ||
      note.includes('borehole') ||
      note.includes('food parcel') ||
      note.includes('club treasury')
    ) {
      return sum + Math.abs(entry.amount);
    }
    return sum;
  }, 0);

  return Math.max(stateTotal, ledgerTotal);
}

export function evaluatePartyMembershipChance(
  state: GameState,
  partyId: PartyId
): {
  chance: number;
  eligible: boolean;
  checks: PartyMembershipCheckItem[];
  missingReasons: string[];
  breakdown: string[];
} {
  if (partyId === 'IND' || partyId === 'CUSTOM') {
    return {
      chance: 100,
      eligible: true,
      checks: [],
      missingReasons: [],
      breakdown: ['Open entry'],
    };
  }

  const req = PARTY_MEMBERSHIP_REQUIREMENTS;
  const sponsorship = state.sponsoredParties?.[partyId] ?? 0;
  const totalDonations = getQualifyingDonationsTotal(state, partyId);

  const recordIssues: string[] = [];
  if (state.criminalRecord.length > 0) {
    recordIssues.push(`${state.criminalRecord.length} criminal mark(s)`);
  }
  if ((state.sealedIndictments ?? 0) > 0) {
    recordIssues.push(`${state.sealedIndictments} indictment(s)`);
  }
  if (state.bannedFromGovJobs) recordIssues.push('gov-job ban');
  if (state.treasonWarrantActive) recordIssues.push('treason warrant');
  if (state.crimeHeat >= 45) recordIssues.push(`scandal heat ${state.crimeHeat}`);
  const cleanRecordMet = recordIssues.length === 0;

  const influenceMet = state.influence >= req.minInfluence;
  const donationsMet = totalDonations >= req.minDonationsAndSponsorships;
  const followersMet = state.following >= req.minFollowers;

  const checks: PartyMembershipCheckItem[] = [
    {
      id: 'influence',
      label: 'Influence',
      met: influenceMet,
      currentLabel: `${state.influence}`,
      requiredLabel: `${req.minInfluence}+`,
      hint: 'Build civic clout through rallies, networking, and community work.',
    },
    {
      id: 'donations',
      label: 'Prior Donations / Sponsorships',
      met: donationsMet,
      currentLabel: fmtPula(totalDonations),
      requiredLabel: `${fmtPula(req.minDonationsAndSponsorships)}+`,
      hint: `Donate to ${partyId}, sponsor a local club/league, or fund community projects.`,
    },
    {
      id: 'clean_record',
      label: 'Clean Record',
      met: cleanRecordMet,
      currentLabel: cleanRecordMet ? 'Clean' : recordIssues.join(', '),
      requiredLabel: 'No scandals/marks',
      hint: 'Avoid active scandals, indictments, criminal records, and ethics flags.',
    },
    {
      id: 'followers',
      label: 'Followers',
      met: followersMet,
      currentLabel: state.following.toLocaleString('en-US'),
      requiredLabel: `${req.minFollowers.toLocaleString('en-US')}+`,
      hint: 'Grow public support through community events, media, and social reach.',
    },
  ];

  const missingReasons = checks
    .filter((c) => !c.met)
    .map((c) => `${c.label} (${c.currentLabel} / need ${c.requiredLabel})`);
  const eligible = missingReasons.length === 0;

  let score = 25;
  const breakdown: string[] = ['Base 25%'];

  const infBonus = Math.min(28, Math.round(state.influence * 0.5));
  score += infBonus;
  breakdown.push(`Influence +${infBonus}%`);

  if (totalDonations > 0) {
    const sponsorBonus = Math.min(
      30,
      Math.round((sponsorship * 1.2 + (totalDonations - sponsorship)) / 2500)
    );
    score += sponsorBonus;
    breakdown.push(`Donations/Sponsors (${fmtPula(totalDonations)}) +${sponsorBonus}%`);
  }

  if (cleanRecordMet) {
    score += 15;
    breakdown.push('Clean Record +15%');
  } else {
    score -= 28;
    breakdown.push(`Record Penalty (${recordIssues.join(', ')}) -28%`);
  }

  const folBonus = Math.min(18, Math.round(state.following / 160));
  if (folBonus > 0) {
    score += folBonus;
    breakdown.push(`Followers +${folBonus}%`);
  }

  const chance = eligible ? clamp(score, 40, 96) : clamp(score, 5, 45);
  return { chance, eligible, checks, missingReasons, breakdown };
}

export function applyForPartyMembership(
  state: GameState,
  partyId: PartyId,
  rng: CivicRng = Math.random
): { state: GameState; accepted: boolean; message: string } {
  if (partyId === 'IND' || partyId === 'CUSTOM') {
    return { state, accepted: true, message: 'Membership confirmed.' };
  }
  const cooldownUntil = state.membershipCooldownUntilYear?.[partyId] ?? 0;
  if (state.year < cooldownUntil) {
    const msg = `Application deferred — re-apply in ${cooldownUntil} (cooldown active).`;
    return { state, accepted: false, message: msg };
  }
  const evaluation = evaluatePartyMembershipChance(state, partyId);
  if (!evaluation.eligible) {
    const msg = `${partyId} vetting blocked — unmet requirements: ${evaluation.missingReasons.join('; ')}.`;
    return {
      state: {
        ...state,
        logs: [
          mkLog(state.age, state.year, 'career', `${partyId} Membership Requirements Unmet`, msg),
          ...state.logs,
        ].slice(0, 80),
      },
      accepted: false,
      message: msg,
    };
  }
  if (state.actionPoints <= 0) {
    return { state, accepted: false, message: 'Need 1 AP to submit your membership form.' };
  }

  const { chance } = evaluation;
  const accepted = rng() * 100 < chance;

  if (!accepted) {
    const msg = `Application deferred (${chance}% approval odds) — strengthen your influence, donations, or community standing for ${partyId}. Re-apply in ${state.year + 1}.`;
    return {
      state: {
        ...state,
        actionPoints: state.actionPoints - 1,
        membershipCooldownUntilYear: {
          ...(state.membershipCooldownUntilYear ?? {}),
          [partyId]: state.year + 1,
        },
        logs: [
          mkLog(state.age, state.year, 'career', `${partyId} Membership Application Deferred`, msg),
          ...state.logs,
        ].slice(0, 80),
      },
      accepted: false,
      message: msg,
    };
  }

  const msg = `WELCOME! Your ${partyId} membership card has been approved (${chance}% odds). Party HQ is now unlocked!`;
  return {
    state: {
      ...state,
      actionPoints: state.actionPoints - 1,
      playerPartyId: partyId,
      route: partyId === state.stateMetrics.rulingPartyId ? 'ruling' : 'opposition',
      activeContestedOffice: null,
      primaryWonForOffice: null,
      primaryNominationSeat: null,
      partyMemberships: {
        ...(state.partyMemberships ?? {
          BDP: 'none',
          BNF: 'none',
          BCP: 'none',
          AP: 'none',
          IND: 'member',
          CUSTOM: 'member',
        }),
        [partyId]: 'member',
      },
      stats: {
        ...state.stats,
        loyalty: clamp(state.stats.loyalty + 6),
      },
      logs: [
        mkLog(state.age, state.year, 'victory', `Joined ${partyId} — Registered Member!`, msg),
        ...state.logs,
      ].slice(0, 80),
    },
    accepted: true,
    message: msg,
  };
}

// ============================================================
// 4. PARTY PROPERTY & FLEET — REQUEST & DONATE
// ============================================================
export function requestPartyPropertyAsset(
  state: GameState,
  kind: PartyAssetKind,
  rng: CivicRng = Math.random
): { state: GameState; approved: boolean; message: string } {
  if (state.inPrisonYears > 0 || state.actionPoints <= 0) {
    return { state, approved: false, message: 'Cannot submit property requisition right now.' };
  }
  const spec = PARTY_ASSET_CATALOG.find((a) => a.id === kind);
  if (!spec) return { state, approved: false, message: 'Unknown party asset.' };
  const assets = state.partyAssets[state.playerPartyId];
  const isTreasurerOrLeader =
    state.playerPartyRole === 'treasurer' || state.isPartyLeader || state.office === 6;

  const cost = Math.round(spec.cost * 0.35);
  if (assets.partyTreasury < cost) {
    const msg = `Denied: ${state.playerPartyId} Treasury (${fmtPula(assets.partyTreasury)}) cannot cover ${fmtPula(cost)} allocation for ${spec.name}.`;
    return {
      state: {
        ...state,
        logs: [mkLog(state.age, state.year, 'finance', `Asset Request Denied: ${spec.name}`, msg), ...state.logs].slice(0, 80),
      },
      approved: false,
      message: msg,
    };
  }

  const approvalOdds = isTreasurerOrLeader
    ? 100
    : clamp(22 + state.stats.loyalty * 0.55 + state.influence * 0.5 + (state.eldersGoodwill ?? 0) * 0.25, 10, 95);
  const approved = isTreasurerOrLeader || rng() * 100 < approvalOdds;

  if (!approved) {
    const msg = `Party Treasurer declined your requisition for ${spec.name} (${Math.round(approvalOdds)}% odds). Boost Loyalty or donate first.`;
    return {
      state: {
        ...state,
        actionPoints: state.actionPoints - 1,
        logs: [mkLog(state.age, state.year, 'finance', `Requisition Denied: ${spec.name}`, msg), ...state.logs].slice(0, 80),
      },
      approved: false,
      message: msg,
    };
  }

  const nextAssets = { ...assets, partyTreasury: assets.partyTreasury - cost };
  const wardBoost = spec.category === 'vehicle' ? 6 : 8;
  const msg = `${isTreasurerOrLeader ? 'Self-approved' : 'Treasurer approved'} ${spec.name} deployment for ${state.homeWard} (+${wardBoost}% Trust, +4% Approval)!`;
  return {
    state: {
      ...state,
      actionPoints: state.actionPoints - 1,
      homeWardTrust: clamp(state.homeWardTrust + wardBoost),
      influence: clamp(state.influence + 3),
      stats: { ...state.stats, approval: clamp(state.stats.approval + 4) },
      partyAssets: { ...state.partyAssets, [state.playerPartyId]: nextAssets },
      logs: [mkLog(state.age, state.year, 'victory', `Deployed Party ${spec.name}`, msg), ...state.logs].slice(0, 80),
    },
    approved: true,
    message: msg,
  };
}

export function donatePartyPropertyAsset(
  state: GameState,
  kind: PartyAssetKind
): GameState {
  if (state.inPrisonYears > 0 || state.actionPoints <= 0) return state;
  const spec = PARTY_ASSET_CATALOG.find((a) => a.id === kind);
  if (!spec || state.bankBalance < spec.cost) return state;

  const cur = state.partyAssets[state.playerPartyId];
  const nextCur = { ...cur };
  if (kind === 'sedan') nextCur.sedans += 1;
  else if (kind === 'bakkie') nextCur.bakkies += 1;
  else if (kind === 'sound_truck') nextCur.soundTrucks += 1;
  else if (kind === 'bus') nextCur.buses += 1;
  else if (kind === 'regional_office') nextCur.regionalOffices += 1;
  else if (kind === 'rally_ground') nextCur.rallyGrounds += 1;

  // Hard-earned Party Loyalty: money/asset donations capped at max +3 Loyalty/year (diminishing returns)
  const prevYear = state.partyCashLoyaltyYear ?? state.year;
  const usedThisYear = prevYear === state.year ? (state.partyCashLoyaltyGained ?? 0) : 0;
  const rawLoyaltyGain = spec.category === 'property' ? 2 : 1;
  const loyaltyGain = Math.max(0, Math.min(rawLoyaltyGain, 3 - usedThisYear));
  const eldersGain = spec.category === 'property' ? 8 : 4;
  const primaryGain = spec.category === 'property' ? 3 : 2;

  return {
    ...state,
    actionPoints: state.actionPoints - 1,
    bankBalance: state.bankBalance - spec.cost,
    eldersGoodwill: clamp((state.eldersGoodwill ?? 0) + eldersGain),
    primaryBackingBonus: Math.min(30, (state.primaryBackingBonus ?? 0) + primaryGain),
    partyCashLoyaltyYear: state.year,
    partyCashLoyaltyGained: usedThisYear + loyaltyGain,
    sponsoredParties: {
      ...state.sponsoredParties,
      [state.playerPartyId]: (state.sponsoredParties[state.playerPartyId] ?? 0) + spec.cost,
    },
    stats: {
      ...state.stats,
      loyalty: clamp(state.stats.loyalty + loyaltyGain),
    },
    partyAssets: { ...state.partyAssets, [state.playerPartyId]: nextCur },
    logs: [
      mkLog(
        state.age,
        state.year,
        'victory',
        `Donated ${spec.name} to ${state.playerPartyId}`,
        loyaltyGain > 0
          ? `Spent ${fmtPula(spec.cost)} (+${loyaltyGain}% Loyalty [cash cap ${usedThisYear + loyaltyGain}/3 this yr], +${eldersGain} Elders Goodwill, +${primaryGain}% Primary Backing).`
          : `Spent ${fmtPula(spec.cost)} (+0% Loyalty — annual donation loyalty cap reached; earn real loyalty via rallies, congress & party duties!).`
      ),
      ...state.logs,
    ].slice(0, 80),
  };
}

// ============================================================
// 5. ORDINARY CITIZEN TERRITORY COMMUNITY DEVELOPMENT
// ============================================================
export function performCommunityDevelopment(
  state: GameState,
  kind: CommunityDevKind,
  rng: CivicRng = Math.random
): GameState {
  if (state.inPrisonYears > 0 || state.actionPoints <= 0) return state;

  const specs: Record<
    CommunityDevKind,
    {
      label: string;
      cost: number;
      approval: number;
      integrity: number;
      recognition: number;
      wardTrust: number;
      following: number;
      devGain: number;
      rumor: string;
    }
  > = {
    music_show: {
      label: 'Hosted Music Show & Artist Festival',
      cost: 8500,
      approval: 5,
      integrity: 1,
      recognition: 10,
      wardTrust: 7,
      following: 900,
      devGain: 2,
      rumor: `${state.playerName} threw a massive free music festival in ${state.homeVillage} — the youth love it!`,
    },
    food_medicine: {
      label: 'Donated Food Parcels & Clinic Medicine',
      cost: 14000,
      approval: 8,
      integrity: 7,
      recognition: 6,
      wardTrust: 12,
      following: 650,
      devGain: 4,
      rumor: `Families in ${state.homeWard} praised ${state.playerName}'s food parcels and clinic medicine donation.`,
    },
    borehole_solar: {
      label: 'Drilled Solar Borehole & Water Pump',
      cost: 45000,
      approval: 12,
      integrity: 10,
      recognition: 14,
      wardTrust: 20,
      following: 1800,
      devGain: 14,
      rumor: `Clean solar water is flowing in ${state.homeVillage} thanks to ${state.playerName} funding a borehole!`,
    },
  };

  const s = specs[kind];
  if (state.bankBalance < s.cost) return state;

  const curDev = state.communityDevProjects ?? {
    musicShows: 0,
    foodMedicineDrives: 0,
    boreholesBuilt: 0,
  };

  return {
    ...state,
    actionPoints: state.actionPoints - 1,
    bankBalance: state.bankBalance - s.cost,
    nameRecognition: clamp(state.nameRecognition + s.recognition),
    homeWardTrust: clamp(state.homeWardTrust + s.wardTrust),
    following: state.following + s.following,
    influence: clamp(state.influence + (kind === 'borehole_solar' ? 6 : 2)),
    stats: {
      ...state.stats,
      approval: clamp(state.stats.approval + s.approval),
      integrity: clamp(state.stats.integrity + s.integrity),
    },
    communityDevProjects: {
      musicShows: curDev.musicShows + (kind === 'music_show' ? 1 : 0),
      foodMedicineDrives: curDev.foodMedicineDrives + (kind === 'food_medicine' ? 1 : 0),
      boreholesBuilt: curDev.boreholesBuilt + (kind === 'borehole_solar' ? 1 : 0),
    },
    settlements: state.settlements.map((st) =>
      st.name.toLowerCase().includes(state.homeVillage.toLowerCase())
        ? { ...st, development: clamp(st.development + s.devGain) }
        : st
    ),
    rumors: [mkRumor(state.year, s.rumor, 'positive', rng), ...state.rumors].slice(0, 24),
    logs: [
      mkLog(
        state.age,
        state.year,
        'victory',
        `${s.label} (${fmtPula(s.cost)})`,
        `Supported ${state.homeVillage} community (+${s.wardTrust}% Trust, +${s.approval}% Approval, +${s.recognition} Name Recognition, +${s.integrity}% Integrity).`
      ),
      ...state.logs,
    ].slice(0, 80),
  };
}
