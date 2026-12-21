import type {
  ActiveTenderContract,
  BankLoanRecord,
  BankStatementEntry,
  GameState,
  GrievanceItem,
  LifeLogEntry,
  LoanRiskStatus,
  LoanType,
} from '../types/game';
import { BUSINESS_CATALOG, LIFESTYLE_ASSETS, OFFICES } from './constants';
import { clamp, formatMoney, makeLog, type Rng } from './engine';
import { getHousingSpec, getOwnedHousingIds } from './housingSystems';

export interface UnderwritingResult {
  approved: boolean;
  maxTotalCap: number;
  maxLimit: number; // remaining borrowing capacity
  annualSalary: number;
  collateralValue: number;
  requiresCollateral: boolean;
  creditScore: number;
  interestRate: number;
  positionTitle: string;
  reason: string;
}

export const MORTGAGE_INTEREST_RATE = 0.09; // 9% fixed simple annual rate
export const OVERDRAFT_INTEREST_RATE = 0.12; // 12% fixed simple annual rate
export const GARNISHEE_SALARY_PCT = 0.3; // 30% annual salary garnishee after 3+ missed years

export function getLoanRiskStatus(loan: BankLoanRecord): LoanRiskStatus {
  if (loan.type === 'student' || loan.interestRate <= 0) {
    return 'Good Standing';
  }
  if (loan.garnisheeActive || loan.yearsMissedPayment >= 3) {
    return 'Garnishee / Seizure Risk';
  }
  if (loan.demandNoticeSent || loan.yearsMissedPayment === 2) {
    return 'Legal Notice';
  }
  if (loan.yearsMissedPayment === 1) {
    return 'Overdue';
  }
  return 'Good Standing';
}

export function getTotalLoanBalance(loans: BankLoanRecord[]): number {
  return loans.reduce(
    (sum, l) => (!l.paidOff && l.balance > 0 ? sum + Math.round(l.balance) : sum),
    0
  );
}

/**
 * Simple fixed annual interest on an active loan.
 * Student loans ALWAYS have 0% interest.
 * Interest-bearing bank loans compute fixed simple interest on min(principal, balance)
 * so balances NEVER suffer runaway compounding interest-on-interest.
 */
export function computeSimpleAnnualInterest(loan: BankLoanRecord): number {
  if (loan.paidOff || loan.balance <= 0) return 0;
  if (loan.type === 'student' || loan.interestRate <= 0) return 0;
  const clampedRate = Math.min(0.14, Math.max(0.08, loan.interestRate));
  const base = Math.min(Math.max(0, loan.principal), loan.balance);
  return Math.round(base * clampedRate);
}

/**
 * Returns a clean, synchronized list of all active loans derived from `state.loans`,
 * seamlessly reconciling legacy `state.bankDebt` and active `pendingTenders` loan balances
 * so old saves or direct state fixtures always display accurately in the Bank panel.
 */
export function getActiveLoans(state: GameState): BankLoanRecord[] {
  const existing = (state.loans ?? [])
    .filter((l) => !l.paidOff && l.balance > 0)
    .map((l) => ({ ...l }));

  // Ensure any active tender loans are represented
  for (const pt of state.pendingTenders ?? []) {
    const tDebt = Math.round(pt.tenderLoanDebt ?? 0);
    if (tDebt > 0 && !existing.some((l) => l.type === 'tender' && l.contractId === pt.id)) {
      const rate = Math.min(0.14, Math.max(0.08, pt.tenderLoanRate ?? 0.11));
      existing.push({
        id: `loan_tender_${pt.id}`,
        type: 'tender',
        label: `Tender Loan: ${pt.title}`,
        principal: tDebt,
        interestRate: rate,
        balance: tDebt,
        annualInterestAdded: 0,
        totalInterestAccrued: 0,
        lastPaymentYear: null,
        originYear: state.year,
        yearsMissedPayment: 0,
        contractId: pt.id,
      });
    }
  }

  // Reconcile non-tender loan total against state.bankDebt (keeps legacy saves & tests 100% consistent)
  const nonTenderSum = existing
    .filter((l) => l.type !== 'tender')
    .reduce((s, l) => s + Math.round(l.balance), 0);
  const debtDiff = Math.round(state.bankDebt ?? 0) - nonTenderSum;

  if (debtDiff > 0) {
    existing.push({
      id: `loan_legacy_${state.year}_${debtDiff}`,
      type: existing.length === 0 ? 'personal' : 'overdraft',
      label: existing.length === 0 ? 'Personal Bank Loan' : 'Bank Overdraft / Arrears',
      principal: debtDiff,
      interestRate: existing.length === 0 ? 0.11 : OVERDRAFT_INTEREST_RATE,
      balance: debtDiff,
      annualInterestAdded: 0,
      totalInterestAccrued: 0,
      lastPaymentYear: null,
      originYear: state.year,
      yearsMissedPayment: existing.length === 0 ? state.missedDebtYears ?? 0 : 0,
    });
  } else if (debtDiff < 0 && nonTenderSum > 0) {
    // External code reduced bankDebt directly; trim non-tender loan balances proportionally
    let toTrim = Math.abs(debtDiff);
    for (let i = existing.length - 1; i >= 0 && toTrim > 0; i--) {
      if (existing[i].type === 'tender') continue;
      const cut = Math.min(existing[i].balance, toTrim);
      existing[i].balance -= cut;
      toTrim -= cut;
    }
  }

  return existing.filter((l) => l.balance > 0);
}

/**
 * Helper to compute `bankDebt` strictly from non-tender loans (tender loans stay tracked on contracts too).
 * All personal, student, mortgage, and overdraft loans sum exactly to `state.bankDebt`.
 */
export function getNonTenderDebtTotal(loans: BankLoanRecord[]): number {
  return loans.reduce(
    (sum, l) => (!l.paidOff && l.balance > 0 && l.type !== 'tender' ? sum + Math.round(l.balance) : sum),
    0
  );
}

export function createLoanRecord(params: {
  id?: string;
  type: LoanType;
  label: string;
  principal: number;
  interestRate: number;
  originYear: number;
  contractId?: string;
  propertyId?: BankLoanRecord['propertyId'];
}): BankLoanRecord {
  const rate = params.type === 'student' ? 0 : Math.min(0.14, Math.max(0.08, params.interestRate));
  const amt = Math.max(0, Math.round(params.principal));
  return {
    id: params.id ?? `loan_${params.type}_${params.originYear}_${Math.random().toString(36).slice(2, 7)}`,
    type: params.type,
    label: params.label,
    principal: amt,
    interestRate: rate,
    balance: amt,
    annualInterestAdded: 0,
    totalInterestAccrued: 0,
    lastPaymentYear: params.originYear,
    originYear: params.originYear,
    yearsMissedPayment: 0,
    contractId: params.contractId,
    propertyId: params.propertyId,
  };
}

export function getCollateralValue(state: GameState): number {
  const assetValue = state.ownedAssets.reduce((sum, id) => {
    const spec = LIFESTYLE_ASSETS.find((a) => a.id === id);
    return sum + (spec ? Math.round(spec.cost * 0.7) : 0);
  }, 0);
  const extraHomeValue = getOwnedHousingIds(state).reduce((sum, hid) => {
    const spec = getHousingSpec(hid);
    if (!spec || !spec.buyPrice) return sum;
    // Avoid double-counting legacy asset_townhouse / asset_estate already in ownedAssets
    if (spec.legacyAssetId && state.ownedAssets.includes(spec.legacyAssetId)) {
      return sum;
    }
    return sum + Math.round(spec.buyPrice * 0.75);
  }, 0);
  const bizValue = state.businesses.reduce((sum, b) => {
    const spec = BUSINESS_CATALOG.find((c) => c.id === b.id);
    return sum + (spec ? Math.round(spec.cost * 0.6 * b.level) : 0);
  }, 0);
  return assetValue + extraHomeValue + bizValue;
}

export function getAnnualVerifiedIncome(state: GameState): {
  officeSalary: number;
  jobSalary: number;
  businessIncome: number;
  totalIncome: number;
} {
  const officeSalary =
    state.inPrisonYears > 0 || state.office === 0
      ? 0
      : OFFICES[state.office]?.salary ?? 0;
  const jobSalary = state.inPrisonYears > 0 || !state.job ? 0 : state.job.salary;
  const businessIncome = state.businesses.reduce((sum, b) => {
    const spec = BUSINESS_CATALOG.find((c) => c.id === b.id);
    return sum + (spec ? Math.round(spec.baseIncome * b.level) : 0);
  }, 0);
  return {
    officeSalary,
    jobSalary,
    businessIncome,
    totalIncome: officeSalary + jobSalary + businessIncome,
  };
}

export function getBorrowerPositionTitle(state: GameState): string {
  if (state.inPrisonYears > 0) return 'Incarcerated (No Credit)';
  if (state.office > 0) {
    return OFFICES[state.office]?.rulingTitle ?? 'Public Official';
  }
  if (state.job) return `${state.job.title} (Lv.${state.job.level})`;
  if (state.businesses.length > 0) return 'Small Business Owner';
  if (state.studyingField || state.activeCourse) return 'University Student (Unemployed)';
  return 'Unemployed Citizen';
}

export function evaluateLoanUnderwriting(
  state: GameState,
  requestedAmount: number
): UnderwritingResult {
  const income = getAnnualVerifiedIncome(state);
  const annualSalary = income.totalIncome;
  const collateralValue = getCollateralValue(state);
  const creditScore = clamp(
    Math.round(
      (state.creditScore ?? 650) -
        state.criminalRecord.length * 45 -
        state.missedDebtYears * 55
    ),
    300,
    850
  );
  const positionTitle = getBorrowerPositionTitle(state);

  if (state.inPrisonYears > 0) {
    return {
      approved: false,
      maxTotalCap: 0,
      maxLimit: 0,
      annualSalary,
      collateralValue,
      requiresCollateral: false,
      creditScore,
      interestRate: 0.14,
      positionTitle,
      reason: `Loan Denied: Applicants currently incarcerated are disqualified from credit.`,
    };
  }

  // Controlled, realistic fixed annual rates: 8%–14% APR (no runaway compounding)
  let baseCap = 0;
  let interestRate = 0.11;
  let requiresCollateral = false;

  if (state.office === 0) {
    if (annualSalary <= 0) {
      // Unemployed / Student: emergency microloan capped at $1,000 (14% fixed APR)
      baseCap = 1000;
      interestRate = 0.14;
    } else {
      // Employed Civilian / Small Business: strictly 2x actual annual income
      baseCap = Math.round(annualSalary * 2);
      interestRate = 0.11;
      requiresCollateral = requestedAmount > annualSalary;
    }
  } else if (state.office === 1) {
    baseCap = clamp(
      5000 + Math.round(state.influence * 100) + Math.round(annualSalary * 0.5),
      5000,
      15000
    );
    interestRate = 0.12;
  } else if (state.office === 2) {
    baseCap = Math.min(
      50000,
      20000 + Math.round(annualSalary * 1.5) + Math.round(collateralValue * 0.4)
    );
    interestRate = 0.11;
    requiresCollateral = requestedAmount > 30000;
  } else if (state.office === 3) {
    baseCap = Math.min(
      350000,
      120000 + Math.round(annualSalary * 2) + Math.round(collateralValue * 0.6)
    );
    interestRate = 0.10;
    requiresCollateral = requestedAmount > 180000;
  } else {
    const netWorthBoost = Math.max(
      0,
      Math.round(state.bankBalance * 0.4 + collateralValue * 0.8)
    );
    baseCap = 1500000 + netWorthBoost;
    interestRate = 0.09;
    requiresCollateral = requestedAmount > 1000000;
  }

  const scoreFactor =
    creditScore >= 720
      ? 1
      : creditScore >= 620
      ? 0.9
      : creditScore >= 520
      ? 0.72
      : 0.5;
  const maxTotalCap = Math.max(
    state.office === 0 && annualSalary <= 0 ? 1000 : 0,
    Math.round(baseCap * scoreFactor)
  );
  const maxLimit = Math.max(0, maxTotalCap - state.bankDebt);

  if (requestedAmount <= 0) {
    return {
      approved: false,
      maxTotalCap,
      maxLimit,
      annualSalary,
      collateralValue,
      requiresCollateral,
      creditScore,
      interestRate,
      positionTitle,
      reason: 'Loan Denied: Requested amount must be greater than P0.',
    };
  }

  if (requestedAmount > maxLimit) {
    return {
      approved: false,
      maxTotalCap,
      maxLimit,
      annualSalary,
      collateralValue,
      requiresCollateral,
      creditScore,
      interestRate,
      positionTitle,
      reason: `Loan Denied: Your current position (${positionTitle}), annual income (${formatMoney(annualSalary)}/yr), and credit score (${creditScore}) do not qualify for ${formatMoney(requestedAmount)}. Maximum approved limit remaining: ${formatMoney(maxLimit)} (Total cap: ${formatMoney(maxTotalCap)} minus ${formatMoney(state.bankDebt)} debt).`,
    };
  }

  if (requiresCollateral && collateralValue < Math.round(requestedAmount * 0.45)) {
    const needed = Math.round(requestedAmount * 0.45);
    return {
      approved: false,
      maxTotalCap,
      maxLimit,
      annualSalary,
      collateralValue,
      requiresCollateral,
      creditScore,
      interestRate,
      positionTitle,
      reason: `Loan Denied (Insufficient Collateral): Borrowing ${formatMoney(requestedAmount)} requires at least ${formatMoney(needed)} in owned real estate, vehicles, or businesses. Your current pledged collateral value is ${formatMoney(collateralValue)}.`,
    };
  }

  return {
    approved: true,
    maxTotalCap,
    maxLimit,
    annualSalary,
    collateralValue,
    requiresCollateral,
    creditScore,
    interestRate,
    positionTitle,
    reason: `Approved by Underwriting Board at ${Math.round(interestRate * 100)}% fixed simple APR.`,
  };
}

export function logBankTransaction(
  state: GameState,
  amount: number,
  type: 'inflow' | 'outflow',
  category: string,
  note: string
): GameState {
  const abs = Math.abs(Math.round(amount));
  if (abs <= 0) return state;
  const newBalance = type === 'inflow'
    ? Math.round(state.bankBalance + abs)
    : Math.max(0, Math.round(state.bankBalance - abs));

  const entry: BankStatementEntry = {
    id: `stmt_${state.year}_${state.halfYear ?? 0}_${Math.random().toString(36).slice(2, 7)}`,
    year: state.year,
    halfYear: state.halfYear ?? 0,
    category,
    type,
    amount: abs,
    balanceAfter: newBalance,
    note,
  };

  const statements = [entry, ...(state.bankStatement ?? [])].slice(0, 200);

  return {
    ...state,
    bankBalance: newBalance,
    bankStatement: statements,
  };
}

export function takeUnderwrittenLoan(
  state: GameState,
  amount: number,
  _rng: Rng = Math.random
): GameState {
  if (state.inPrisonYears > 0) return state;
  const evaluation = evaluateLoanUnderwriting(state, amount);
  if (!evaluation.approved) {
    return {
      ...state,
      creditScore: clamp(state.creditScore - 4, 300, 850),
      logs: [
        makeLog(
          state.age,
          state.year,
          'finance',
          `Bank Rejection Letter (${formatMoney(amount)})`,
          evaluation.reason
        ),
        ...state.logs,
      ].slice(0, 80),
    };
  }

  const active = getActiveLoans(state);
  const newLoan = createLoanRecord({
    type: 'personal',
    label: `Personal Loan (${Math.round(evaluation.interestRate * 100)}% Fixed)`,
    principal: amount,
    interestRate: evaluation.interestRate,
    originYear: state.year,
  });
  const nextLoans = [...active, newLoan];

  const stateWithCash = logBankTransaction(
    state,
    amount,
    'inflow',
    'loan_disbursement',
    `Approved Loan: +${formatMoney(amount)} (${Math.round(evaluation.interestRate * 100)}% Fixed APR)`
  );

  return {
    ...stateWithCash,
    bankDebt: getNonTenderDebtTotal(nextLoans),
    loans: nextLoans,
    creditScore: clamp(state.creditScore - (amount > 25000 ? 10 : 4), 300, 850),
    logs: [
      makeLog(
        state.age,
        state.year,
        'finance',
        `Approved Loan: +${formatMoney(amount)} (${Math.round(evaluation.interestRate * 100)}% Fixed APR)`,
        `Verified ${evaluation.positionTitle} earning ${formatMoney(evaluation.annualSalary)}/yr. Total debt now ${formatMoney(getNonTenderDebtTotal(nextLoans))}. Fixed simple interest — never compounds.`
      ),
      ...stateWithCash.logs,
    ].slice(0, 80),
  };
}

/**
 * Pays any custom amount toward a specific loan, strictly clamped to
 * `[0, min(bankBalance, loan.balance)]`. Removes the loan cleanly when PAID OFF.
 */
export function paySpecificLoan(
  state: GameState,
  loanId: string,
  requestedAmount: number
): { state: GameState; paid: number; paidOff: boolean; message: string } {
  if (state.inPrisonYears > 0) {
    return { state, paid: 0, paidOff: false, message: 'Payments unavailable while incarcerated.' };
  }
  const active = getActiveLoans(state);
  const target = active.find((l) => l.id === loanId);
  if (!target) {
    return { state, paid: 0, paidOff: false, message: 'Loan not found or already paid off.' };
  }
  if (state.bankBalance <= 0) {
    return { state, paid: 0, paidOff: false, message: 'Insufficient cash to make a payment.' };
  }

  const maxPay = Math.min(Math.round(state.bankBalance), Math.round(target.balance));
  const pay = Math.max(0, Math.min(Math.round(requestedAmount), maxPay));
  if (pay <= 0) {
    return { state, paid: 0, paidOff: false, message: 'Enter an amount greater than P0.' };
  }

  const remainingBalance = Math.max(0, Math.round(target.balance) - pay);
  const paidOff = remainingBalance === 0;
  const meaningfulPayment = pay >= Math.round(target.balance * 0.1) || paidOff;

  const updatedLoans: BankLoanRecord[] = active
    .map((l) => {
      if (l.id !== loanId) return l;
      if (paidOff) {
        return {
          ...l,
          balance: 0,
          paidOff: true,
          lastPaymentYear: state.year,
          yearsMissedPayment: 0,
          garnisheeActive: false,
          demandNoticeSent: false,
        };
      }
      return {
        ...l,
        balance: remainingBalance,
        lastPaymentYear: state.year,
        yearsMissedPayment: meaningfulPayment
          ? 0
          : Math.max(0, l.yearsMissedPayment - 1),
        garnisheeActive: meaningfulPayment ? false : l.garnisheeActive,
        demandNoticeSent: meaningfulPayment ? false : l.demandNoticeSent,
      };
    })
    .filter((l) => !l.paidOff && l.balance > 0);

  // Sync tender loan debt if paying a tender-backed loan
  const nextPendingTenders: ActiveTenderContract[] =
    target.type === 'tender' && target.contractId
      ? state.pendingTenders.map((pt) =>
          pt.id === target.contractId
            ? { ...pt, tenderLoanDebt: remainingBalance }
            : pt
        )
      : state.pendingTenders;

  const nextBankDebt = getNonTenderDebtTotal(updatedLoans);
  const nextMissedDebtYears = updatedLoans.reduce(
    (max, l) => Math.max(max, l.type === 'student' ? 0 : l.yearsMissedPayment),
    0
  );
  const msg = paidOff
    ? `PAID OFF: ${target.label} (${formatMoney(pay)} paid)!`
    : `Paid ${formatMoney(pay)} toward ${target.label}. Remaining balance: ${formatMoney(remainingBalance)}.`;

  const stateAfterPayment = logBankTransaction(
    state,
    pay,
    'outflow',
    'loan_repayment',
    paidOff ? `Loan PAID OFF: ${target.label}` : `Paid ${formatMoney(pay)} toward ${target.label}`
  );

  return {
    state: {
      ...stateAfterPayment,
      bankDebt: nextBankDebt,
      loans: updatedLoans,
      pendingTenders: nextPendingTenders,
      missedDebtYears: nextMissedDebtYears,
      creditScore: clamp(
        (state.creditScore ?? 650) + (paidOff ? 12 : meaningfulPayment ? 5 : 2),
        300,
        850
      ),
      stats: {
        ...state.stats,
        approval: paidOff ? clamp(state.stats.approval + 2) : state.stats.approval,
      },
      logs: [
        makeLog(
          state.age,
          state.year,
          'finance',
          paidOff ? `Loan PAID OFF: ${target.label}` : `Paid ${formatMoney(pay)} on ${target.label}`,
          msg
        ),
        ...stateAfterPayment.logs,
      ].slice(0, 80),
    },
    paid: pay,
    paidOff,
    message: msg,
  };
}

/**
 * Legacy helper for paying debt generally (prioritizes highest-APR / overdue loans first,
 * preserving 0% student loans for last).
 */
export function payAnyLoanDebt(state: GameState, requestedAmount: number): GameState {
  if (state.bankBalance <= 0) return state;
  let remaining = Math.min(Math.round(requestedAmount), Math.round(state.bankBalance));
  let cur = state;

  const sorted = [...getActiveLoans(state)].sort((a, b) => {
    if (a.type === 'student' && b.type !== 'student') return 1;
    if (b.type === 'student' && a.type !== 'student') return -1;
    if (b.yearsMissedPayment !== a.yearsMissedPayment) {
      return b.yearsMissedPayment - a.yearsMissedPayment;
    }
    return b.interestRate - a.interestRate;
  });

  for (const loan of sorted) {
    if (remaining <= 0) break;
    const res = paySpecificLoan(cur, loan.id, remaining);
    cur = res.state;
    remaining -= res.paid;
  }
  return cur;
}

function makeBankInboxNotice(
  idSuffix: string,
  title: string,
  description: string,
  cost: number,
  spawnedYear: number
): GrievanceItem {
  return {
    id: `bank_notice_${spawnedYear}_${idSuffix}_${Math.random().toString(36).slice(2, 6)}`,
    category: 'hardship',
    senderName: 'National Commercial Bank — Legal Dept',
    location: 'Gaborone HQ',
    title,
    description,
    cost: Math.round(cost),
    isScam: false,
    verified: true,
    resolved: false,
    spawnedYear,
    scope: 'citizen',
  };
}

/**
 * Annual single-pass loan engine:
 * 1. Adds 0% interest for Student Loans and fixed simple annual interest (8%–14%) for Bank/Mortgage/Tender loans (NO compounding!).
 * 2. Registers any new Student Loan installments (0%) or overdraft/rent arrears (12%).
 * 3. Tracks `yearsMissedPayment` on interest-bearing loans:
 *    - 2 Missed Years -> Inbox Demand Notice warning of legal action.
 *    - 3+ Missed Years -> Court Summons (fees + credit/reputation hit), Salary Garnishee (30% of salary),
 *      and Asset / Property / Equipment Repossession if unemployed or salary is insufficient.
 */
export function processAnnualLoansAndEnforcement(
  state: GameState,
  nextAge: number,
  nextYear: number,
  nextBalance: number,
  newStudentLoanAdded = 0,
  newOverdraftAdded = 0
): {
  bankBalance: number;
  bankDebt: number;
  loans: BankLoanRecord[];
  pendingTenders: ActiveTenderContract[];
  ownedAssets: string[];
  ownedHousingIds: NonNullable<GameState['ownedHousingIds']>;
  businesses: GameState['businesses'];
  companies: GameState['companies'];
  creditScore: number;
  approvalDelta: number;
  integrityDelta: number;
  missedDebtYears: number;
  totalInterestCharged: number;
  extraLogs: LifeLogEntry[];
  extraGrievances: GrievanceItem[];
} {
  const extraLogs: LifeLogEntry[] = [];
  const extraGrievances: GrievanceItem[] = [];
  let ownedAssets = [...state.ownedAssets];
  let ownedHousingIds = [...getOwnedHousingIds(state)];
  let businesses = [...state.businesses];
  let companies = state.companies.map((c) => ({ ...c, equipment: { ...c.equipment } }));
  let pendingTenders = state.pendingTenders.map((pt) => ({ ...pt }));
  let creditScore = state.creditScore ?? 650;
  let approvalDelta = 0;
  let integrityDelta = 0;
  let bal = Math.max(0, Math.round(nextBalance));
  let totalInterestCharged = 0;

  // Start from current active loans (reconciling legacy bankDebt)
  let loans = getActiveLoans(state);

  // Sync any tender loans that might have been reduced by milestone payout garnish earlier this turn
  loans = loans
    .map((l) => {
      if (l.type !== 'tender' || !l.contractId) return l;
      const pt = pendingTenders.find((p) => p.id === l.contractId);
      if (!pt) {
        return { ...l, balance: 0, paidOff: true };
      }
      return { ...l, balance: Math.max(0, Math.round(pt.tenderLoanDebt ?? l.balance)) };
    })
    .filter((l) => !l.paidOff && l.balance > 0);

  const income = getAnnualVerifiedIncome(state);
  const annualSalary = income.officeSalary + income.jobSalary;
  let remainingSalaryToGarnish = Math.round(annualSalary * GARNISHEE_SALARY_PCT);

  // Process existing loans: fixed simple annual interest + missed-payment enforcement
  const processedLoans: BankLoanRecord[] = [];
  for (const rawLoan of loans) {
    let loan: BankLoanRecord = { ...rawLoan };

    // 1. Controlled simple annual interest (0% on Student Loans, NEVER compounds)
    const interest = computeSimpleAnnualInterest(loan);
    loan.annualInterestAdded = interest;
    if (interest > 0) {
      loan.balance = Math.round(loan.balance + interest);
      loan.totalInterestAccrued = (loan.totalInterestAccrued ?? 0) + interest;
      totalInterestCharged += interest;
    }

    // 2. Missed-payment tracking (only on interest-bearing bank loans)
    if (loan.type !== 'student' && loan.interestRate > 0) {
      const paidThisYear =
        loan.lastPaymentYear === state.year || loan.originYear === state.year;

      if (paidThisYear) {
        // Keep current status (payment already reset strike count when paid)
      } else {
        loan.yearsMissedPayment += 1;
        creditScore = clamp(creditScore - (loan.yearsMissedPayment >= 3 ? 20 : 12), 300, 850);

        if (loan.yearsMissedPayment === 2) {
          // WARNING THRESHOLD: Inbox Demand Notice
          loan.demandNoticeSent = true;
          creditScore = clamp(creditScore - 15, 300, 850);
          const msg = `Final Demand Notice on "${loan.label}" (${formatMoney(loan.balance)}). Make a payment this year to avoid Court Summons, Salary Garnishee (30%), or asset seizure.`;
          extraGrievances.push(
            makeBankInboxNotice(
              loan.id,
              `URGENT: Bank Demand Notice (${formatMoney(loan.balance)})`,
              msg,
              loan.balance,
              nextYear
            )
          );
          extraLogs.push(
            makeLog(
              nextAge,
              nextYear,
              'finance',
              `Bank Demand Notice: ${loan.label}`,
              msg
            )
          );
        } else if (loan.yearsMissedPayment >= 3) {
          // ENFORCEMENT THRESHOLD: Court Summons -> Salary Garnishee -> Asset/Property Repossession
          if (!loan.courtSummonsIssued) {
            loan.courtSummonsIssued = true;
            const legalFee = Math.max(
              500,
              Math.round(Math.min(loan.principal, 15000) * 0.08)
            );
            if (bal >= legalFee) {
              bal -= legalFee;
            } else {
              loan.balance += legalFee;
            }
            creditScore = clamp(creditScore - 35, 300, 850);
            approvalDelta -= 5;
            integrityDelta -= 2;
            const summonsText = `High Court issued a Summons for unpaid "${loan.label}". Legal fee ${formatMoney(legalFee)} charged; Credit Score -35 & Reputation penalized.`;
            extraGrievances.push(
              makeBankInboxNotice(
                `summons_${loan.id}`,
                `COURT SUMMONS: ${loan.label}`,
                summonsText,
                loan.balance,
                nextYear
              )
            );
            extraLogs.push(
              makeLog(
                nextAge,
                nextYear,
                'scandal',
                `COURT SUMMONS: ${loan.label}`,
                summonsText
              )
            );
          }

          // Salary Garnishee (If Employed / In Office) — 30% of salary
          let garnishedThisLoan = 0;
          if (annualSalary > 0 && remainingSalaryToGarnish > 0 && loan.balance > 0) {
            const take = Math.min(remainingSalaryToGarnish, loan.balance, bal);
            garnishedThisLoan = take;
            if (take > 0) {
              bal -= take;
              loan.balance -= take;
              remainingSalaryToGarnish -= take;
              loan.garnisheeActive = true;
              extraLogs.push(
                makeLog(
                  nextAge,
                  nextYear,
                  'finance',
                  `SALARY GARNISHEE: -${formatMoney(take)} (${loan.label})`,
                  `Court ordered 30% salary deduction to service overdue bank debt. Remaining loan balance: ${formatMoney(loan.balance)}.`
                )
              );
            } else {
              loan.garnisheeActive = true;
            }
          }

          // Asset / Property / Heavy Equipment Repossession if unemployed OR salary wasn't enough
          const needSeizure =
            loan.balance > 0 && (annualSalary <= 0 || garnishedThisLoan < Math.round(loan.balance * 0.25));
          if (needSeizure) {
            if (ownedHousingIds.length > 0) {
              const sortedHomes = [...ownedHousingIds].sort((a, b) => {
                const ca = getHousingSpec(a)?.buyPrice ?? 0;
                const cb = getHousingSpec(b)?.buyPrice ?? 0;
                return cb - ca;
              });
              const seizedHomeId = sortedHomes[0];
              const homeSpec = getHousingSpec(seizedHomeId);
              const recovery = homeSpec?.buyPrice
                ? Math.round(homeSpec.buyPrice * 0.65)
                : 50000;
              ownedHousingIds = ownedHousingIds.filter((id) => id !== seizedHomeId);
              if (homeSpec?.legacyAssetId) {
                ownedAssets = ownedAssets.filter((id) => id !== homeSpec.legacyAssetId);
              }
              loan.balance = Math.max(0, loan.balance - recovery);
              loan.yearsMissedPayment = loan.balance > 0 ? 1 : 0;
              loan.garnisheeActive = false;
              extraLogs.push(
                makeLog(
                  nextAge,
                  nextYear,
                  'scandal',
                  `BANK FORECLOSURE: Seized ${homeSpec?.name ?? 'Property'}!`,
                  `Overdue debt triggered court repossession. Auctioned your home to offset ${formatMoney(recovery)}.`
                )
              );
            } else if (ownedAssets.length > 0) {
              const sortedAssets = [...ownedAssets].sort((a, b) => {
                const ca = LIFESTYLE_ASSETS.find((x) => x.id === a)?.cost ?? 0;
                const cb = LIFESTYLE_ASSETS.find((x) => x.id === b)?.cost ?? 0;
                return cb - ca;
              });
              const seizedId = sortedAssets[0];
              const spec = LIFESTYLE_ASSETS.find((x) => x.id === seizedId);
              const recovery = spec ? Math.round(spec.cost * 0.65) : 5000;
              ownedAssets = ownedAssets.filter((id) => id !== seizedId);
              loan.balance = Math.max(0, loan.balance - recovery);
              loan.yearsMissedPayment = loan.balance > 0 ? 1 : 0;
              loan.garnisheeActive = false;
              extraLogs.push(
                makeLog(
                  nextAge,
                  nextYear,
                  'scandal',
                  `BANK REPOSSESSION: Seized ${spec?.name ?? 'Asset'}!`,
                  `Court auctioned your vehicle/asset to offset ${formatMoney(recovery)} overdue debt.`
                )
              );
            } else if (companies.some((c) => Object.values(c.equipment).some((q) => (q ?? 0) > 0))) {
              const idx = companies.findIndex((c) => Object.values(c.equipment).some((q) => (q ?? 0) > 0));
              const comp = companies[idx];
              const eqKeys = Object.keys(comp.equipment) as Array<keyof typeof comp.equipment>;
              const eqKey = eqKeys.find((k) => (comp.equipment[k] ?? 0) > 0)!;
              comp.equipment[eqKey] = Math.max(0, (comp.equipment[eqKey] ?? 0) - 1);
              const recovery = 18000;
              loan.balance = Math.max(0, loan.balance - recovery);
              loan.yearsMissedPayment = loan.balance > 0 ? 1 : 0;
              loan.garnisheeActive = false;
              extraLogs.push(
                makeLog(
                  nextAge,
                  nextYear,
                  'scandal',
                  `BANK REPOSSESSION: Seized ${eqKey} from ${comp.name}!`,
                  `Heavy equipment auctioned to offset ${formatMoney(recovery)} overdue debt.`
                )
              );
            } else if (businesses.length > 0) {
              const target = businesses[0];
              const spec = BUSINESS_CATALOG.find((x) => x.id === target.id);
              const recovery = spec ? Math.round(spec.cost * 0.55 * target.level) : 6000;
              businesses = businesses.slice(1);
              loan.balance = Math.max(0, loan.balance - recovery);
              loan.yearsMissedPayment = loan.balance > 0 ? 1 : 0;
              loan.garnisheeActive = false;
              extraLogs.push(
                makeLog(
                  nextAge,
                  nextYear,
                  'scandal',
                  `BANK LIQUIDATION: Seized ${spec?.name ?? 'Business'}!`,
                  `Default forced liquidation of your business stake to recover ${formatMoney(recovery)} debt.`
                )
              );
            }
          }
        }
      }
    }

    // Keep pendingTenders debt synchronized if tender loan
    if (loan.type === 'tender' && loan.contractId) {
      pendingTenders = pendingTenders.map((pt) =>
        pt.id === loan.contractId ? { ...pt, tenderLoanDebt: loan.balance } : pt
      );
    }

    if (loan.balance > 0) {
      processedLoans.push(loan);
    } else {
      extraLogs.push(
        makeLog(
          nextAge,
          nextYear,
          'finance',
          `Loan PAID OFF: ${loan.label}`,
          'Balance reached P0 and the loan has been closed.'
        )
      );
    }
  }

  // Add newly accrued Student Loan installment at strictly 0% interest
  if (newStudentLoanAdded > 0) {
    const existingStudent = processedLoans.find((l) => l.type === 'student');
    if (existingStudent) {
      existingStudent.principal += Math.round(newStudentLoanAdded);
      existingStudent.balance += Math.round(newStudentLoanAdded);
      existingStudent.annualInterestAdded = 0;
    } else {
      processedLoans.push(
        createLoanRecord({
          type: 'student',
          label: `Student Loan — ${state.activeCourse?.title ?? 'Higher Education'}`,
          principal: newStudentLoanAdded,
          interestRate: 0,
          originYear: nextYear,
        })
      );
    }
  }

  // Add any newly accrued cash deficit / rent arrears as a controlled 12% overdraft loan
  if (newOverdraftAdded > 0) {
    const existingOverdraft = processedLoans.find((l) => l.type === 'overdraft');
    if (existingOverdraft) {
      existingOverdraft.principal += Math.round(newOverdraftAdded);
      existingOverdraft.balance += Math.round(newOverdraftAdded);
      existingOverdraft.originYear = nextYear;
    } else {
      processedLoans.push(
        createLoanRecord({
          type: 'overdraft',
          label: 'Bank Overdraft / Rent Arrears',
          principal: newOverdraftAdded,
          interestRate: OVERDRAFT_INTEREST_RATE,
          originYear: nextYear,
        })
      );
    }
  }

  const nextBankDebt = getNonTenderDebtTotal(processedLoans);
  const nextMissedDebtYears = processedLoans.reduce(
    (max, l) => (l.type === 'student' ? max : Math.max(max, l.yearsMissedPayment)),
    0
  );

  if (nextBankDebt === 0 && processedLoans.length === 0) {
    creditScore = clamp(creditScore + 8, 300, 850);
  }

  return {
    bankBalance: bal,
    bankDebt: nextBankDebt,
    loans: processedLoans,
    pendingTenders,
    ownedAssets,
    ownedHousingIds,
    businesses,
    companies,
    creditScore,
    approvalDelta,
    integrityDelta,
    missedDebtYears: nextMissedDebtYears,
    totalInterestCharged,
    extraLogs,
    extraGrievances,
  };
}

/**
 * Compatibility wrapper for older callers.
 */
export function processAnnualDebtAndCollateral(
  state: GameState,
  nextAge: number,
  nextYear: number,
  nextBalance: number,
  nextDebt: number
) {
  const debtDelta = Math.max(0, Math.round(nextDebt - state.bankDebt));
  return processAnnualLoansAndEnforcement(
    state,
    nextAge,
    nextYear,
    nextBalance,
    0,
    debtDelta
  );
}

export interface TenderFinancingResult {
  approved: boolean;
  contractId: string;
  contractTitle: string;
  remainingValue: number;
  advanceRatePct: number;
  maxLoanAvailable: number;
  existingTenderDebt: number;
  interestRate: number;
  companyReputation: number;
  unpaidDebts: number;
  reason: string;
}

export function evaluateTenderFinancing(
  state: GameState,
  contractId: string,
  requestedAmount: number
): TenderFinancingResult {
  const contract = state.pendingTenders.find((p) => p.id === contractId);
  if (!contract) {
    return {
      approved: false,
      contractId,
      contractTitle: 'No Active Contract',
      remainingValue: 0,
      advanceRatePct: 0,
      maxLoanAvailable: 0,
      existingTenderDebt: 0,
      interestRate: 0.12,
      companyReputation: 0,
      unpaidDebts: 0,
      reason: 'Select an active won tender to evaluate contract financing.',
    };
  }
  const comp = state.companies.find((c) => c.id === contract.companyId);
  const companyRep = comp?.reputation ?? 50;
  const unpaidDebts = comp?.unpaidDebts ?? 0;
  const creditScore = clamp(
    Math.round(
      (state.creditScore ?? 650) -
        state.missedDebtYears * 55 -
        state.criminalRecord.length * 40
    ),
    300,
    850
  );
  const remainingValue = Math.max(0, contract.payout - (contract.payoutReceived ?? 0));
  const existingTenderDebt = contract.tenderLoanDebt ?? 0;

  if (state.inPrisonYears > 0 || comp?.isBlacklisted) {
    return {
      approved: false,
      contractId,
      contractTitle: contract.title,
      remainingValue,
      advanceRatePct: 0,
      maxLoanAvailable: 0,
      existingTenderDebt,
      interestRate: 0.14,
      companyReputation: companyRep,
      unpaidDebts,
      reason: comp?.isBlacklisted
        ? 'Tender Financing Denied: Contractor company is currently blacklisted.'
        : 'Tender Financing Denied: Incarcerated borrowers are barred from contract credit.',
    };
  }

  // Banks lend 40% - 65% of remaining tender value at realistic 10% - 13% fixed simple APR
  const repShare = clamp((companyRep - 35) / 65, 0, 1);
  const scoreShare = clamp((creditScore - 480) / 340, 0, 1);
  const unpaidPenalty = unpaidDebts > 0 ? 0.08 : 0;
  const advanceRate = clamp(
    0.4 + repShare * 0.14 + scoreShare * 0.11 - unpaidPenalty,
    0.4,
    0.65
  );
  const advanceRatePct = Math.round(advanceRate * 100);
  const totalCollateralCap = Math.round(remainingValue * advanceRate);
  const maxLoanAvailable = Math.max(
    0,
    totalCollateralCap - existingTenderDebt - Math.round(unpaidDebts * 0.35)
  );
  const interestRate = Number(
    clamp(0.13 - repShare * 0.02 - scoreShare * 0.01, 0.1, 0.13).toFixed(2)
  );

  if (requestedAmount <= 0 || requestedAmount > maxLoanAvailable) {
    return {
      approved: false,
      contractId,
      contractTitle: contract.title,
      remainingValue,
      advanceRatePct,
      maxLoanAvailable,
      existingTenderDebt,
      interestRate,
      companyReputation: companyRep,
      unpaidDebts,
      reason:
        maxLoanAvailable <= 0
          ? `Contract facility maxed out (${advanceRatePct}% of ${formatMoney(remainingValue)} remaining value already drawn or offset by unpaid debts).`
          : `Requested ${formatMoney(requestedAmount)} exceeds ${advanceRatePct}% tender collateral cap (${formatMoney(maxLoanAvailable)} available).`,
    };
  }

  return {
    approved: true,
    contractId,
    contractTitle: contract.title,
    remainingValue,
    advanceRatePct,
    maxLoanAvailable,
    existingTenderDebt,
    interestRate,
    companyReputation: companyRep,
    unpaidDebts,
    reason: `Approved up to ${advanceRatePct}% of remaining tender value at ${Math.round(interestRate * 100)}% fixed simple APR.`,
  };
}

export function takeTenderBackedLoan(
  state: GameState,
  contractId: string,
  amount: number
): GameState {
  if (state.inPrisonYears > 0) return state;
  const ev = evaluateTenderFinancing(state, contractId, amount);
  if (!ev.approved) return state;

  const active = getActiveLoans(state);
  const existing = active.find((l) => l.type === 'tender' && l.contractId === contractId);
  let nextLoans: BankLoanRecord[];
  if (existing) {
    nextLoans = active.map((l) =>
      l.id === existing.id
        ? {
            ...l,
            principal: l.principal + amount,
            balance: l.balance + amount,
            interestRate: ev.interestRate,
            lastPaymentYear: state.year,
          }
        : l
    );
  } else {
    nextLoans = [
      ...active,
      createLoanRecord({
        type: 'tender',
        label: `Tender Loan: ${ev.contractTitle}`,
        principal: amount,
        interestRate: ev.interestRate,
        originYear: state.year,
        contractId,
      }),
    ];
  }

  const stateWithCash = logBankTransaction(
    state,
    amount,
    'inflow',
    'loan_disbursement',
    `Tender Financing Secured: +${formatMoney(amount)} (${Math.round(ev.interestRate * 100)}% Fixed APR)`
  );

  return {
    ...stateWithCash,
    loans: nextLoans,
    creditScore: clamp((state.creditScore ?? 650) - 4, 300, 850),
    pendingTenders: stateWithCash.pendingTenders.map((p) =>
      p.id === contractId
        ? {
            ...p,
            tenderLoanDebt: (p.tenderLoanDebt ?? 0) + amount,
            tenderLoanRate: ev.interestRate,
          }
        : p
    ),
    logs: [
      makeLog(
        state.age,
        state.year,
        'finance',
        `Tender Financing Secured: +${formatMoney(amount)} (${Math.round(ev.interestRate * 100)}% Fixed APR)`,
        `Secured against "${ev.contractTitle}" (${ev.advanceRatePct}% collateral limit). Repaid from milestone/final tender payouts or custom payments in Bank.`
      ),
      ...stateWithCash.logs,
    ].slice(0, 80),
  };
}
