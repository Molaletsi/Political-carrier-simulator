import { pickDialogueForState } from '../data/characterDialogues';
import type {
  ActiveModal,
  ActiveTenderContract,
  BankCollectionStage,
  BankLoanRecord,
  BankStatementEntry,
  ChronicleArticle,
  DebtDelinquencyStage,
  GameState,
  GrievanceItem,
  LifeLogEntry,
  LoanRiskStatus,
  LoanType,
  PhoneCallLogEntry,
} from '../types/game';
import { BUSINESS_CATALOG, LIFESTYLE_ASSETS, OFFICES } from './constants';
import { clamp, formatMoney, makeLog, type Rng } from './engine';
import { getHousingSpec, getOwnedHousingIds } from './housingSystems';
import {
  getShowroomCollateralValue,
  getShowroomEstateSpec,
  getShowroomVehicleSpec,
} from './showroomAssets';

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
export const DORMANT_JUDGMENT_CASH_THRESHOLD = 10000; // Stop cash collections below P10,000 when assetless; garnish 50% above P10,000

export function hasSeizableAssets(input: {
  companies?: GameState['companies'];
  businesses?: GameState['businesses'];
  soccerLeague?: GameState['soccerLeague'];
  ownedHousingIds?: GameState['ownedHousingIds'];
  ownedAssets?: string[];
  ownedVehicles?: GameState['ownedVehicles'];
  ownedShowroomEstates?: GameState['ownedShowroomEstates'];
}): boolean {
  if ((input.companies?.length ?? 0) > 0) return true;
  if ((input.businesses?.length ?? 0) > 0) return true;
  if ((input.ownedHousingIds?.length ?? 0) > 0) return true;
  if ((input.ownedShowroomEstates?.length ?? 0) > 0) return true;
  if ((input.ownedAssets?.length ?? 0) > 0) return true;
  if ((input.ownedVehicles?.length ?? 0) > 0) return true;
  if (input.soccerLeague) {
    if (input.soccerLeague.clubs.some((c) => c.playerOwned)) return true;
    if (input.soccerLeague.lowerDivisionClubs.some((c) => c.playerOwned)) return true;
  }
  return false;
}

export function resolveEffectiveCollectionStage(loan: BankLoanRecord): BankCollectionStage {
  if (loan.type === 'student' || loan.interestRate <= 0) {
    return 'none';
  }
  if (loan.collectionStage !== undefined) {
    return loan.collectionStage;
  }
  if (loan.delinquencyStage === 'dormant_judgment') {
    return 'dormant_judgment';
  }
  if (
    loan.courtSummonsIssued ||
    loan.delinquencyStage === 'court_summons' ||
    loan.delinquencyStage === 'payment_order' ||
    loan.delinquencyStage === 'sheriff_seizure'
  ) {
    return 'summons_issued';
  }
  if (loan.demandNoticeSent || loan.delinquencyStage === 'letter_of_demand') {
    return 'demand_sent';
  }
  // Backward compatibility for legacy saves & test fixtures initialized at yearsMissedPayment >= 1
  // without explicit collectionStage (which advance to 2 on the next annual tick).
  if (loan.yearsMissedPayment >= 2) {
    return 'called';
  }
  return 'none';
}

export function getLoanDelinquencyStage(loan: BankLoanRecord): DebtDelinquencyStage {
  if (loan.type === 'student' || loan.interestRate <= 0) {
    return 'current';
  }
  if (loan.delinquencyStage) {
    return loan.delinquencyStage;
  }
  if (loan.garnisheeActive || loan.yearsMissedPayment >= 4) {
    return 'sheriff_seizure';
  }
  if (loan.courtSummonsIssued || loan.yearsMissedPayment === 3) {
    return 'court_summons';
  }
  if (loan.demandNoticeSent || loan.yearsMissedPayment === 2) {
    return 'letter_of_demand';
  }
  return 'current';
}

export function getLoanRiskStatus(loan: BankLoanRecord): LoanRiskStatus {
  if (loan.type === 'student' || loan.interestRate <= 0) {
    return 'Current';
  }
  const stage = getLoanDelinquencyStage(loan);
  if (stage === 'dormant_judgment') {
    return 'Dormant Judgment — Watching Account & Assets';
  }
  if (stage === 'sheriff_seizure' || loan.garnisheeActive) {
    return 'Sheriff Risk';
  }
  if (stage === 'payment_order' || stage === 'court_summons' || loan.courtSummonsIssued) {
    return 'Summoned';
  }
  if (stage === 'letter_of_demand' || loan.demandNoticeSent || loan.yearsMissedPayment === 2) {
    return 'Letter of Demand';
  }
  if (loan.collectionStage === 'called' || loan.yearsMissedPayment === 1) {
    return 'Overdue';
  }
  return 'Current';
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
    collectionStage: 'none',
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
  return assetValue + extraHomeValue + bizValue + getShowroomCollateralValue(state);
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
          courtSummonsIssued: false,
          courtOrderActive: false,
          delinquencyStage: 'current' as DebtDelinquencyStage,
          collectionStage: 'none' as BankCollectionStage,
          demandDeadlineYear: undefined,
          courtExtensionDeadlineYear: undefined,
          courtLegalFees: 0,
          judgmentOriginYear: undefined,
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
        courtSummonsIssued: meaningfulPayment ? false : l.courtSummonsIssued,
        courtOrderActive: meaningfulPayment ? false : l.courtOrderActive,
        delinquencyStage: meaningfulPayment ? ('current' as DebtDelinquencyStage) : l.delinquencyStage,
        collectionStage: meaningfulPayment ? ('none' as BankCollectionStage) : l.collectionStage,
        demandDeadlineYear: meaningfulPayment ? undefined : l.demandDeadlineYear,
        courtExtensionDeadlineYear: meaningfulPayment ? undefined : l.courtExtensionDeadlineYear,
        judgmentOriginYear: meaningfulPayment ? undefined : l.judgmentOriginYear,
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

function makeDebtChronicleArticle(
  stateYear: number,
  editionSeed: number,
  section: ChronicleArticle['section'],
  kicker: string,
  headline: string,
  body: string
): ChronicleArticle {
  return {
    id: `chron_debt_${stateYear}_${editionSeed}_${Math.random().toString(36).slice(2, 6)}`,
    year: stateYear,
    editionNumber: Math.max(1, stateYear - 2025),
    section,
    kicker,
    headline,
    body,
    isPlayerStory: true,
    isLead: section === 'scandal',
  };
}

function appendStmt(
  stmts: BankStatementEntry[],
  year: number,
  halfYear: 0 | 1,
  category: string,
  type: 'inflow' | 'outflow',
  amount: number,
  balanceAfter: number,
  note: string
): BankStatementEntry[] {
  const abs = Math.abs(Math.round(amount));
  if (abs <= 0) return stmts;
  const entry: BankStatementEntry = {
    id: `stmt_sh_${year}_${halfYear}_${Math.random().toString(36).slice(2, 7)}`,
    year,
    halfYear,
    category,
    type,
    amount: abs,
    balanceAfter: Math.max(0, Math.round(balanceAfter)),
    note,
  };
  return [entry, ...stmts].slice(0, 200);
}

interface SheriffSeizureWorkingState {
  bankBalance: number;
  ownedAssets: string[];
  inheritedAssetIds: string[];
  ownedHousingIds: NonNullable<GameState['ownedHousingIds']>;
  inheritedHousingIds: NonNullable<GameState['inheritedHousingIds']>;
  rentedOutHousingIds: NonNullable<GameState['rentedOutHousingIds']>;
  primaryHousingId: GameState['primaryHousingId'];
  ownedVehicles: NonNullable<GameState['ownedVehicles']>;
  activeVehicleId: GameState['activeVehicleId'];
  inheritedVehicleIds: NonNullable<GameState['inheritedVehicleIds']>;
  ownedShowroomEstates: NonNullable<GameState['ownedShowroomEstates']>;
  primaryShowroomEstateId: GameState['primaryShowroomEstateId'];
  rentedOutShowroomEstates: NonNullable<GameState['rentedOutShowroomEstates']>;
  inheritedShowroomEstateIds: NonNullable<GameState['inheritedShowroomEstateIds']>;
  businesses: GameState['businesses'];
  companies: GameState['companies'];
  soccerLeague: GameState['soccerLeague'];
  bankStatement: BankStatementEntry[];
  chronicleArticles: ChronicleArticle[];
  lenderDefaultHistory?: GameState['lenderDefaultHistory'];
  citizens?: GameState['citizens'];
  politicians?: GameState['politicians'];
  people?: GameState['people'];
  phoneContacts?: GameState['phoneContacts'];
}

function runSheriffSeizureOnLoan(
  w: SheriffSeizureWorkingState,
  loan: BankLoanRecord,
  playerName: string,
  age: number,
  year: number,
  halfYear: 0 | 1,
  dormantContext?: { originYear: number; acquiredAssetName?: string }
): {
  recoveredTotal: number;
  judgmentTotal: number;
  remainingBalance: number;
  seizedItems: string[];
  extraLogs: LifeLogEntry[];
  scandalPenaltyText: string;
} {
  const extraLogs: LifeLogEntry[] = [];
  const seizedItems: string[] = [];

  const sheriffFee = Math.min(25000, Math.max(500, Math.round(loan.balance * 0.1)));
  const judgmentTotal = Math.round(loan.balance + sheriffFee);
  let remaining = judgmentTotal;
  let recoveredTotal = 0;

  // 1. Liquid bank funds first
  if (w.bankBalance > 0 && remaining > 0) {
    const take = Math.min(Math.round(w.bankBalance), remaining);
    w.bankBalance -= take;
    remaining -= take;
    recoveredTotal += take;
    seizedItems.push(`Bank Cash (${formatMoney(take)})`);
    w.bankStatement = appendStmt(
      w.bankStatement,
      year,
      halfYear,
      'loan_repayment',
      'outflow',
      take,
      w.bankBalance,
      `Deputy Sheriff Levy: Seized ${formatMoney(take)} cash for "${loan.label}"`
    );
  }

  // 2. Companies (full liquidation)
  while (remaining > 0 && w.companies.length > 0) {
    const comp = w.companies[0];
    const eqCount = Object.values(comp.equipment ?? {}).reduce((s, q) => s + (q ?? 0), 0);
    const estValue = Math.max(25000, Math.round(30000 + eqCount * 16000 + (comp.reputation ?? 50) * 350));
    const creditApplied = Math.min(remaining, estValue);
    w.companies = w.companies.slice(1);
    remaining -= creditApplied;
    recoveredTotal += creditApplied;
    seizedItems.push(`Company: ${comp.name} (${formatMoney(estValue)})`);
    w.bankStatement = appendStmt(
      w.bankStatement,
      year,
      halfYear,
      'business',
      'outflow',
      creditApplied,
      w.bankBalance,
      `Deputy Sheriff Seizure: Liquidated company "${comp.name}" (${formatMoney(creditApplied)} applied to "${loan.label}")`
    );
    extraLogs.push(
      makeLog(
        age,
        year,
        'scandal',
        `BANK REPOSSESSION: Sheriff Liquidated ${comp.name}!`,
        `Deputy Sheriff auctioned your company to satisfy ${formatMoney(creditApplied)} of court judgment debt.`
      )
    );
  }

  // 3. Small businesses
  while (remaining > 0 && w.businesses.length > 0) {
    const biz = w.businesses[0];
    const spec = BUSINESS_CATALOG.find((x) => x.id === biz.id);
    const estValue = spec ? Math.round(spec.cost * 0.65 * biz.level) : 12000;
    const creditApplied = Math.min(remaining, estValue);
    w.businesses = w.businesses.slice(1);
    remaining -= creditApplied;
    recoveredTotal += creditApplied;
    const label = spec?.name ?? biz.id;
    seizedItems.push(`Business: ${label} (${formatMoney(estValue)})`);
    w.bankStatement = appendStmt(
      w.bankStatement,
      year,
      halfYear,
      'business',
      'outflow',
      creditApplied,
      w.bankBalance,
      `Deputy Sheriff Seizure: Liquidated business "${label}" (${formatMoney(creditApplied)} applied to "${loan.label}")`
    );
    extraLogs.push(
      makeLog(
        age,
        year,
        'scandal',
        `BANK REPOSSESSION: Sheriff Seized ${label}!`,
        `Court order liquidated your business stake to recover ${formatMoney(creditApplied)} judgment debt.`
      )
    );
  }

  // 4. Soccer club / team
  if (remaining > 0 && w.soccerLeague) {
    const ownedPrem = w.soccerLeague.clubs.find((c) => c.playerOwned);
    const ownedLower = !ownedPrem
      ? w.soccerLeague.lowerDivisionClubs.find((c) => c.playerOwned)
      : undefined;
    const club = ownedPrem ?? ownedLower;
    if (club) {
      const estValue = Math.max(60000, Math.round((club.bankBalance ?? 0) + 90000));
      const creditApplied = Math.min(remaining, estValue);
      w.soccerLeague = {
        ...w.soccerLeague,
        clubs: w.soccerLeague.clubs.map((c) =>
          c.id === club.id ? { ...c, playerOwned: false, bankBalance: 0 } : c
        ),
        lowerDivisionClubs: w.soccerLeague.lowerDivisionClubs.map((c) =>
          c.id === club.id ? { ...c, playerOwned: false, bankBalance: 0 } : c
        ),
      };
      remaining -= creditApplied;
      recoveredTotal += creditApplied;
      seizedItems.push(`Soccer Club: ${club.name} (${formatMoney(estValue)})`);
      w.bankStatement = appendStmt(
        w.bankStatement,
        year,
        halfYear,
        'misc',
        'outflow',
        creditApplied,
        w.bankBalance,
        `Deputy Sheriff Seizure: Auctioned soccer club "${club.name}" (${formatMoney(creditApplied)} applied to "${loan.label}")`
      );
      extraLogs.push(
        makeLog(
          age,
          year,
          'scandal',
          `BANK REPOSSESSION: Sheriff Seized ${club.name}!`,
          `Court receivers seized your football club to offset ${formatMoney(creditApplied)} judgment debt.`
        )
      );
    }
  }

  // 5. Plots / Land (from ownedAssets)
  const isPlotAsset = (id: string) => {
    const spec = LIFESTYLE_ASSETS.find((x) => x.id === id);
    return id.includes('plot') || Boolean(spec && /plot|land|farm/i.test(spec.name));
  };
  const plotIds = w.ownedAssets
    .filter(isPlotAsset)
    .sort((a, b) => {
      const ca = LIFESTYLE_ASSETS.find((x) => x.id === a)?.cost ?? 0;
      const cb = LIFESTYLE_ASSETS.find((x) => x.id === b)?.cost ?? 0;
      return cb - ca;
    });
  for (const plotId of plotIds) {
    if (remaining <= 0) break;
    const spec = LIFESTYLE_ASSETS.find((x) => x.id === plotId);
    const estValue = spec ? Math.round(spec.cost * 0.7) : 25000;
    const creditApplied = Math.min(remaining, estValue);
    w.ownedAssets = w.ownedAssets.filter((id) => id !== plotId);
    w.inheritedAssetIds = w.inheritedAssetIds.filter((id) => id !== plotId);
    remaining -= creditApplied;
    recoveredTotal += creditApplied;
    seizedItems.push(`Land / Plot: ${spec?.name ?? plotId} (${formatMoney(estValue)})`);
    w.bankStatement = appendStmt(
      w.bankStatement,
      year,
      halfYear,
      'property',
      'outflow',
      creditApplied,
      w.bankBalance,
      `Deputy Sheriff Seizure: Auctioned ${spec?.name ?? plotId} (${formatMoney(creditApplied)} applied to "${loan.label}")`
    );
    extraLogs.push(
      makeLog(
        age,
        year,
        'scandal',
        `BANK REPOSSESSION: Sheriff Seized ${spec?.name ?? 'Land Plot'}!`,
        `Deputy Sheriff auctioned your land to offset ${formatMoney(creditApplied)} overdue judgment debt.`
      )
    );
  }

  // 6. Non-primary houses
  const nonPrimaryHomes = w.ownedHousingIds
    .filter((id) => id !== w.primaryHousingId)
    .sort((a, b) => (getHousingSpec(b)?.buyPrice ?? 0) - (getHousingSpec(a)?.buyPrice ?? 0));
  for (const hid of nonPrimaryHomes) {
    if (remaining <= 0) break;
    const homeSpec = getHousingSpec(hid);
    const estValue = homeSpec?.buyPrice ? Math.round(homeSpec.buyPrice * 0.65) : 50000;
    const creditApplied = Math.min(remaining, estValue);
    w.ownedHousingIds = w.ownedHousingIds.filter((id) => id !== hid);
    w.inheritedHousingIds = w.inheritedHousingIds.filter((id) => id !== hid);
    w.rentedOutHousingIds = w.rentedOutHousingIds.filter((id) => id !== hid);
    if (homeSpec?.legacyAssetId) {
      w.ownedAssets = w.ownedAssets.filter((id) => id !== homeSpec.legacyAssetId);
      w.inheritedAssetIds = w.inheritedAssetIds.filter((id) => id !== homeSpec.legacyAssetId);
    }
    remaining -= creditApplied;
    recoveredTotal += creditApplied;
    seizedItems.push(`Property: ${homeSpec?.name ?? hid} (${formatMoney(estValue)})`);
    w.bankStatement = appendStmt(
      w.bankStatement,
      year,
      halfYear,
      'property',
      'outflow',
      creditApplied,
      w.bankBalance,
      `Deputy Sheriff Seizure: Auctioned ${homeSpec?.name ?? hid} (${formatMoney(creditApplied)} applied to "${loan.label}")`
    );
    extraLogs.push(
      makeLog(
        age,
        year,
        'scandal',
        `BANK REPOSSESSION: Sheriff Foreclosed ${homeSpec?.name ?? 'Property'}!`,
        `Deputy Sheriff auctioned your non-primary home to offset ${formatMoney(creditApplied)} judgment debt.`
      )
    );
  }

  // 7. Primary house
  if (remaining > 0 && w.primaryHousingId && w.ownedHousingIds.includes(w.primaryHousingId)) {
    const hid = w.primaryHousingId;
    const homeSpec = getHousingSpec(hid);
    const estValue = homeSpec?.buyPrice ? Math.round(homeSpec.buyPrice * 0.65) : 60000;
    const creditApplied = Math.min(remaining, estValue);
    w.ownedHousingIds = w.ownedHousingIds.filter((id) => id !== hid);
    w.inheritedHousingIds = w.inheritedHousingIds.filter((id) => id !== hid);
    w.rentedOutHousingIds = w.rentedOutHousingIds.filter((id) => id !== hid);
    w.primaryHousingId = w.ownedHousingIds[0] ?? null;
    if (homeSpec?.legacyAssetId) {
      w.ownedAssets = w.ownedAssets.filter((id) => id !== homeSpec.legacyAssetId);
      w.inheritedAssetIds = w.inheritedAssetIds.filter((id) => id !== homeSpec.legacyAssetId);
    }
    remaining -= creditApplied;
    recoveredTotal += creditApplied;
    seizedItems.push(`Primary Home: ${homeSpec?.name ?? hid} (${formatMoney(estValue)})`);
    w.bankStatement = appendStmt(
      w.bankStatement,
      year,
      halfYear,
      'property',
      'outflow',
      creditApplied,
      w.bankBalance,
      `Deputy Sheriff Seizure: Foreclosed primary residence ${homeSpec?.name ?? hid} (${formatMoney(creditApplied)} applied to "${loan.label}")`
    );
    extraLogs.push(
      makeLog(
        age,
        year,
        'scandal',
        `BANK REPOSSESSION: Sheriff Seized Primary Home (${homeSpec?.name ?? 'Residence'})!`,
        `Judgment default forced foreclosure of your main home (${formatMoney(creditApplied)} applied).`
      )
    );
  }

  // 8. Vehicles and other remaining owned/inherited property
  const remainingAssets = [...w.ownedAssets].sort((a, b) => {
    const ca = LIFESTYLE_ASSETS.find((x) => x.id === a)?.cost ?? 0;
    const cb = LIFESTYLE_ASSETS.find((x) => x.id === b)?.cost ?? 0;
    return cb - ca;
  });
  for (const aid of remainingAssets) {
    if (remaining <= 0) break;
    const spec = LIFESTYLE_ASSETS.find((x) => x.id === aid);
    const estValue = spec ? Math.round(spec.cost * 0.65) : 5000;
    const creditApplied = Math.min(remaining, estValue);
    w.ownedAssets = w.ownedAssets.filter((id) => id !== aid);
    w.inheritedAssetIds = w.inheritedAssetIds.filter((id) => id !== aid);
    remaining -= creditApplied;
    recoveredTotal += creditApplied;
    seizedItems.push(`${spec?.name ?? aid} (${formatMoney(estValue)})`);
    w.bankStatement = appendStmt(
      w.bankStatement,
      year,
      halfYear,
      'property',
      'outflow',
      creditApplied,
      w.bankBalance,
      `Deputy Sheriff Seizure: Auctioned ${spec?.name ?? aid} (${formatMoney(creditApplied)} applied to "${loan.label}")`
    );
    extraLogs.push(
      makeLog(
        age,
        year,
        'scandal',
        `BANK REPOSSESSION: Seized ${spec?.name ?? 'Asset'}!`,
        `Deputy Sheriff auctioned your vehicle/asset to offset ${formatMoney(creditApplied)} judgment debt.`
      )
    );
  }

  // 8b. Non-primary Showroom Estates
  const nonPrimaryShowroomEstates = w.ownedShowroomEstates
    .filter((id) => id !== w.primaryShowroomEstateId)
    .sort((a, b) => (getShowroomEstateSpec(b)?.price ?? 0) - (getShowroomEstateSpec(a)?.price ?? 0));
  for (const eid of nonPrimaryShowroomEstates) {
    if (remaining <= 0) break;
    const spec = getShowroomEstateSpec(eid);
    const estValue = spec ? Math.round(spec.price * 0.7) : 120000;
    const creditApplied = Math.min(remaining, estValue);
    w.ownedShowroomEstates = w.ownedShowroomEstates.filter((id) => id !== eid);
    w.inheritedShowroomEstateIds = w.inheritedShowroomEstateIds.filter((id) => id !== eid);
    w.rentedOutShowroomEstates = w.rentedOutShowroomEstates.filter((id) => id !== eid);
    remaining -= creditApplied;
    recoveredTotal += creditApplied;
    seizedItems.push(`Estate: ${spec?.name ?? eid} (${formatMoney(estValue)})`);
    w.bankStatement = appendStmt(
      w.bankStatement,
      year,
      halfYear,
      'property',
      'outflow',
      creditApplied,
      w.bankBalance,
      `Deputy Sheriff Seizure: Auctioned ${spec?.name ?? eid} (${formatMoney(creditApplied)} applied to "${loan.label}")`
    );
    extraLogs.push(
      makeLog(
        age,
        year,
        'scandal',
        `BANK REPOSSESSION: Sheriff Foreclosed ${spec?.name ?? 'Estate'}!`,
        `Deputy Sheriff auctioned your secondary estate to offset ${formatMoney(creditApplied)} judgment debt.`
      )
    );
  }

  // 8c. Primary Showroom Estate
  if (
    remaining > 0 &&
    w.primaryShowroomEstateId &&
    w.ownedShowroomEstates.includes(w.primaryShowroomEstateId)
  ) {
    const eid = w.primaryShowroomEstateId;
    const spec = getShowroomEstateSpec(eid);
    const estValue = spec ? Math.round(spec.price * 0.7) : 150000;
    const creditApplied = Math.min(remaining, estValue);
    w.ownedShowroomEstates = w.ownedShowroomEstates.filter((id) => id !== eid);
    w.inheritedShowroomEstateIds = w.inheritedShowroomEstateIds.filter((id) => id !== eid);
    w.rentedOutShowroomEstates = w.rentedOutShowroomEstates.filter((id) => id !== eid);
    w.primaryShowroomEstateId = w.ownedShowroomEstates[0] ?? null;
    remaining -= creditApplied;
    recoveredTotal += creditApplied;
    seizedItems.push(`Primary Estate: ${spec?.name ?? eid} (${formatMoney(estValue)})`);
    w.bankStatement = appendStmt(
      w.bankStatement,
      year,
      halfYear,
      'property',
      'outflow',
      creditApplied,
      w.bankBalance,
      `Deputy Sheriff Seizure: Foreclosed primary estate ${spec?.name ?? eid} (${formatMoney(creditApplied)} applied to "${loan.label}")`
    );
    extraLogs.push(
      makeLog(
        age,
        year,
        'scandal',
        `BANK REPOSSESSION: Sheriff Seized Primary Estate (${spec?.name ?? 'Residence'})!`,
        `Judgment default forced foreclosure of your main estate (${formatMoney(creditApplied)} applied).`
      )
    );
  }

  // 8d. Showroom Vehicles (Pula Motors)
  const showroomVehiclesSorted = [...w.ownedVehicles].sort(
    (a, b) => (getShowroomVehicleSpec(b)?.price ?? 0) - (getShowroomVehicleSpec(a)?.price ?? 0)
  );
  for (const vid of showroomVehiclesSorted) {
    if (remaining <= 0) break;
    const spec = getShowroomVehicleSpec(vid);
    const estValue = spec ? Math.round(spec.price * 0.7) : 30000;
    const creditApplied = Math.min(remaining, estValue);
    w.ownedVehicles = w.ownedVehicles.filter((id) => id !== vid);
    w.inheritedVehicleIds = w.inheritedVehicleIds.filter((id) => id !== vid);
    if (w.activeVehicleId === vid) {
      w.activeVehicleId = w.ownedVehicles[0] ?? null;
    }
    remaining -= creditApplied;
    recoveredTotal += creditApplied;
    seizedItems.push(`Vehicle: ${spec?.name ?? vid} (${formatMoney(estValue)})`);
    w.bankStatement = appendStmt(
      w.bankStatement,
      year,
      halfYear,
      'property',
      'outflow',
      creditApplied,
      w.bankBalance,
      `Deputy Sheriff Seizure: Repossessed ${spec?.name ?? vid} (${formatMoney(creditApplied)} applied to "${loan.label}")`
    );
    extraLogs.push(
      makeLog(
        age,
        year,
        'scandal',
        `BANK REPOSSESSION: Sheriff Repossessed ${spec?.name ?? 'Vehicle'}!`,
        `Deputy Sheriff towed and auctioned your vehicle to offset ${formatMoney(creditApplied)} judgment debt.`
      )
    );
  }

  const remainingBalance = Math.max(0, remaining);
  const becameDormant =
    remainingBalance > 0 &&
    w.bankBalance < DORMANT_JUDGMENT_CASH_THRESHOLD &&
    !hasSeizableAssets(w);
  loan.balance = remainingBalance;
  loan.courtLegalFees = 0;
  loan.delinquencyStage =
    remainingBalance === 0
      ? 'current'
      : becameDormant
      ? 'dormant_judgment'
      : 'sheriff_seizure';
  loan.collectionStage =
    remainingBalance === 0
      ? 'none'
      : becameDormant
      ? 'dormant_judgment'
      : 'summons_issued';
  if (becameDormant) {
    loan.judgmentOriginYear = loan.judgmentOriginYear ?? year;
  } else if (remainingBalance === 0) {
    loan.judgmentOriginYear = undefined;
  }
  loan.yearsMissedPayment = remainingBalance === 0 ? 0 : 3;
  loan.garnisheeActive = remainingBalance > 0 && !becameDormant;
  loan.courtOrderActive = false;

  const summaryItems = seizedItems.length > 0 ? seizedItems.join(', ') : 'No seizable assets found';
  const scandalPenaltyText = '-10% Approval · -5% Integrity · -5 Influence · -45 Credit Score';

  const chronicleHeadline = dormantContext?.acquiredAssetName
    ? `Deputy Sheriff executed a dormant judgment from ${dormantContext.originYear} against your newly acquired ${dormantContext.acquiredAssetName}`
    : dormantContext
    ? `Deputy Sheriff executed a dormant judgment from ${dormantContext.originYear} against ${playerName}'s assets`
    : `Deputy Sheriff Seizes Assets of ${playerName} Over ${formatMoney(judgmentTotal)} Judgment`;

  const chronicleBody = dormantContext?.acquiredAssetName
    ? `Creditors activated the dormant judgment from ${dormantContext.originYear} on "${loan.label}" (incl. ${formatMoney(sheriffFee)} execution fee) after you acquired ${dormantContext.acquiredAssetName}. Seized: ${summaryItems}. Recovered ${formatMoney(recoveredTotal)}; remaining balance ${formatMoney(remainingBalance)}.`
    : `Court bailiffs executed a writ over unpaid "${loan.label}" (including ${formatMoney(sheriffFee)} execution fee). Seized: ${summaryItems}. Recovered ${formatMoney(recoveredTotal)}; remaining balance ${formatMoney(remainingBalance)}.`;

  w.chronicleArticles = [
    makeDebtChronicleArticle(
      year,
      recoveredTotal,
      'scandal',
      dormantContext ? 'DORMANT JUDGMENT EXECUTED' : 'DEPUTY SHERIFF EXECUTION',
      chronicleHeadline,
      chronicleBody
    ),
    ...w.chronicleArticles,
  ].slice(0, 60);

  extraLogs.unshift(
    makeLog(
      age,
      year,
      'scandal',
      `DEPUTY SHERIFF SEIZURE: ${loan.label}`,
      dormantContext
        ? `${chronicleHeadline}. Recovered ${formatMoney(recoveredTotal)}; remaining ${formatMoney(remainingBalance)}.`
        : `Judgment ${formatMoney(judgmentTotal)} (incl. ${formatMoney(sheriffFee)} sheriff fee). Seized: ${summaryItems}. Recovered ${formatMoney(recoveredTotal)}; remaining ${formatMoney(remainingBalance)}.`
    )
  );

  return {
    recoveredTotal,
    judgmentTotal,
    remainingBalance,
    seizedItems,
    extraLogs,
    scandalPenaltyText,
  };
}

/**
 * Triggers immediate Deputy Sheriff asset seizure against a non-student-loan debt.
 * Student loans are strictly exempt and untouched.
 */
export function executeDeputySheriffSeizure(
  state: GameState,
  loanId: string
): GameState {
  const active = getActiveLoans(state);
  const target = active.find((l) => l.id === loanId);
  if (!target || target.type === 'student' || target.interestRate <= 0) {
    return state;
  }

  const working: SheriffSeizureWorkingState = {
    bankBalance: Math.max(0, Math.round(state.bankBalance)),
    ownedAssets: [...state.ownedAssets],
    inheritedAssetIds: [...(state.inheritedAssetIds ?? [])],
    ownedHousingIds: [...getOwnedHousingIds(state)],
    inheritedHousingIds: [...(state.inheritedHousingIds ?? [])],
    rentedOutHousingIds: [...(state.rentedOutHousingIds ?? [])],
    primaryHousingId: state.primaryHousingId ?? null,
    ownedVehicles: [...(state.ownedVehicles ?? [])],
    activeVehicleId: state.activeVehicleId ?? null,
    inheritedVehicleIds: [...(state.inheritedVehicleIds ?? [])],
    ownedShowroomEstates: [...(state.ownedShowroomEstates ?? [])],
    primaryShowroomEstateId: state.primaryShowroomEstateId ?? null,
    rentedOutShowroomEstates: [...(state.rentedOutShowroomEstates ?? [])],
    inheritedShowroomEstateIds: [...(state.inheritedShowroomEstateIds ?? [])],
    businesses: state.businesses.map((b) => ({ ...b })),
    companies: state.companies.map((c) => ({ ...c, equipment: { ...c.equipment } })),
    soccerLeague: state.soccerLeague
      ? {
          ...state.soccerLeague,
          clubs: state.soccerLeague.clubs.map((c) => ({ ...c })),
          lowerDivisionClubs: state.soccerLeague.lowerDivisionClubs.map((c) => ({ ...c })),
        }
      : undefined,
    bankStatement: [...(state.bankStatement ?? [])],
    chronicleArticles: [...(state.chronicleArticles ?? [])],
    lenderDefaultHistory: state.lenderDefaultHistory ? { ...state.lenderDefaultHistory } : undefined,
    citizens: state.citizens,
    politicians: state.politicians,
    people: state.people,
    phoneContacts: state.phoneContacts,
  };

  const loanCopy: BankLoanRecord = { ...target };
  const result = runSheriffSeizureOnLoan(
    working,
    loanCopy,
    state.playerName,
    state.age,
    state.year,
    state.halfYear ?? 0
  );

  const nextLoans = active
    .map((l) => (l.id === loanId ? loanCopy : l))
    .filter((l) => !l.paidOff && l.balance > 0);

  const nextPendingTenders = state.pendingTenders.map((pt) =>
    loanCopy.type === 'tender' && pt.id === loanCopy.contractId
      ? { ...pt, tenderLoanDebt: loanCopy.balance }
      : pt
  );

  return {
    ...state,
    bankBalance: working.bankBalance,
    bankDebt: getNonTenderDebtTotal(nextLoans),
    loans: nextLoans,
    pendingTenders: nextPendingTenders,
    ownedAssets: working.ownedAssets,
    inheritedAssetIds: working.inheritedAssetIds,
    ownedHousingIds: working.ownedHousingIds,
    inheritedHousingIds: working.inheritedHousingIds,
    rentedOutHousingIds: working.rentedOutHousingIds,
    primaryHousingId: working.primaryHousingId,
    ownedVehicles: working.ownedVehicles,
    activeVehicleId: working.activeVehicleId,
    inheritedVehicleIds: working.inheritedVehicleIds,
    ownedShowroomEstates: working.ownedShowroomEstates,
    primaryShowroomEstateId: working.primaryShowroomEstateId,
    rentedOutShowroomEstates: working.rentedOutShowroomEstates,
    inheritedShowroomEstateIds: working.inheritedShowroomEstateIds,
    businesses: working.businesses,
    companies: working.companies,
    soccerLeague: working.soccerLeague,
    bankStatement: working.bankStatement,
    chronicleArticles: working.chronicleArticles,
    creditScore: clamp((state.creditScore ?? 650) - 45, 300, 850),
    influence: clamp(state.influence - 5),
    missedDebtYears: nextLoans.reduce(
      (max, l) => (l.type === 'student' ? max : Math.max(max, l.yearsMissedPayment)),
      0
    ),
    stats: {
      ...state.stats,
      approval: clamp(state.stats.approval - 10),
      integrity: clamp(state.stats.integrity - 5),
    },
    logs: [...result.extraLogs, ...state.logs].slice(0, 80),
    activeModal: {
      type: 'sheriff_seizure',
      loanId: target.id,
      loanLabel: target.label,
      judgmentTotal: result.judgmentTotal,
      recoveredTotal: result.recoveredTotal,
      remainingBalance: result.remainingBalance,
      seizedItems: result.seizedItems,
      scandalPenaltyText: result.scandalPenaltyText,
    },
  };
}

/**
 * Triggers a Deputy Sheriff threatening phone call & WhatsApp warning before asset seizure.
 * Strictly exempts Student Loans. Respects P10,000+ dormant judgment rule.
 */
export function triggerSheriffWarning(
  state: GameState,
  loanId: string,
  channel: 'call' | 'whatsapp' = 'call',
  rng: Rng = Math.random
): GameState {
  const active = getActiveLoans(state);
  const target = active.find((l) => l.id === loanId);
  if (!target || target.type === 'student' || target.interestRate <= 0) {
    return state;
  }
  const dlg = pickDialogueForState(state, 'sheriff', 'threatening_warning', rng);
  const isDormantProtected =
    target.delinquencyStage === 'dormant_judgment' &&
    state.bankBalance < DORMANT_JUDGMENT_CASH_THRESHOLD &&
    !hasSeizableAssets(state);
  const warningText = isDormantProtected
    ? `${dlg.text} (Dormant watch active — no seizure until balance passes ${formatMoney(DORMANT_JUDGMENT_CASH_THRESHOLD)} or you acquire assets.)`
    : dlg.text;

  const updatedLoans = active.map((l) =>
    l.id === loanId
      ? {
          ...l,
          sheriffWarningsSent: (l.sheriffWarningsSent ?? 0) + 1,
          lastSheriffWarningYear: state.year,
        }
      : l
  );

  const sheriffThreadId = `sheriff_${loanId}`;
  const prevThread = state.whatsappThreads?.[sheriffThreadId];
  const nextThreads = {
    ...(state.whatsappThreads ?? {}),
    [sheriffThreadId]: {
      contactId: sheriffThreadId,
      contactName: 'Deputy Sheriff — High Court',
      phoneNumber: '391 7740',
      unreadCount: (prevThread?.unreadCount ?? 0) + 1,
      messages: [
        ...(prevThread?.messages ?? []),
        {
          id: `wa_shf_${state.year}_${Math.random().toString(36).slice(2, 6)}`,
          sender: 'contact' as const,
          text: warningText,
          year: state.year,
          timestamp: `Yr ${state.year} · Official Warning`,
        },
      ].slice(-20),
    },
  };

  return {
    ...state,
    loans: updatedLoans,
    spokenDialogueHistory: dlg.spokenDialogueHistory,
    whatsappThreads: nextThreads,
    unreadWhatsApp: (state.unreadWhatsApp ?? 0) + 1,
    phoneCallLog: [
      {
        id: `call_shf_${state.year}_${Math.random().toString(36).slice(2, 7)}`,
        callerName: 'Deputy Sheriff — High Court',
        phoneNumber: '391 7740',
        direction: 'incoming' as const,
        summary: `Sheriff Warning (${formatMoney(target.balance)}): "${warningText}"`,
        year: state.year,
        timestamp: `Yr ${state.year}`,
        isScandalOrDebt: true,
      },
      ...(state.phoneCallLog ?? []),
    ].slice(0, 50),
    logs: [
      makeLog(
        state.age,
        state.year,
        'scandal',
        `DEPUTY SHERIFF WARNING: ${target.label}`,
        warningText
      ),
      ...state.logs,
    ].slice(0, 80),
    activeModal:
      channel === 'call'
        ? {
            type: 'incoming_call',
            call: {
              loanId: target.id,
              callerKind: 'sheriff',
              callerName: 'Deputy Sheriff',
              callerBadge: 'High Court Execution Officer',
              roleTitle: 'Deputy Sheriff',
              phoneNumber: '391 7740',
              direction: 'incoming',
              callSubject: 'sheriff_warning',
              amountOwed: Math.round(target.balance),
              dueYear: state.year,
              lineText: warningText,
              situation: 'threatening_warning',
              phase: 'ringing',
              extensionAllowed: !target.extensionUsed,
            },
          }
        : {
            type: 'phone_text_message',
            message: {
              loanId: target.id,
              senderKind: 'sheriff',
              senderName: 'Deputy Sheriff',
              senderBadge: 'High Court Writ Notice',
              timestamp: `Yr ${state.year} · WhatsApp`,
              amountOwed: Math.round(target.balance),
              dueYear: state.year,
              messageText: warningText,
              extensionAllowed: !target.extensionUsed,
            },
          },
  };
}

/**
 * Triggers a 50% bank garnishment when a player with an active dormant judgment
 * or overdue non-student court debt has liquid bankBalance > P10,000.
 * Strictly exempts Student Loans. Never over-collects beyond owed debt.
 */
export function applyDormantJudgmentCashGarnishment(state: GameState): GameState {
  if (state.bankBalance <= DORMANT_JUDGMENT_CASH_THRESHOLD) return state;
  const active = getActiveLoans(state);
  const eligible = active.filter(
    (l) =>
      l.type !== 'student' &&
      l.interestRate > 0 &&
      (l.delinquencyStage === 'dormant_judgment' ||
        l.delinquencyStage === 'sheriff_seizure' ||
        (l.courtSummonsIssued && l.yearsMissedPayment >= 3))
  );
  if (eligible.length === 0) return state;

  let bankBalance = Math.round(state.bankBalance);
  let bankStatement = [...(state.bankStatement ?? [])];
  let chronicleArticles = [...(state.chronicleArticles ?? [])];
  const extraLogs: LifeLogEntry[] = [];
  let leviedTotal = 0;

  const updatedLoans = active.map((l) => ({ ...l }));

  for (const target of eligible) {
    if (bankBalance <= DORMANT_JUDGMENT_CASH_THRESHOLD) break;
    const loan = updatedLoans.find((u) => u.id === target.id);
    if (!loan || loan.balance <= 0) continue;

    const halfCash = Math.floor(bankBalance * 0.5);
    const levy = Math.min(halfCash, Math.round(loan.balance));
    if (levy <= 0) continue;

    bankBalance -= levy;
    loan.balance = Math.max(0, Math.round(loan.balance) - levy);
    loan.lastPaymentYear = state.year;
    leviedTotal += levy;

    if (loan.balance === 0) {
      loan.paidOff = true;
      loan.delinquencyStage = 'current';
      loan.garnisheeActive = false;
      loan.courtOrderActive = false;
      loan.courtSummonsIssued = false;
      loan.demandNoticeSent = false;
      loan.yearsMissedPayment = 0;
      loan.judgmentOriginYear = undefined;
    }

    bankStatement = appendStmt(
      bankStatement,
      state.year,
      state.halfYear ?? 0,
      'debt_garnishment',
      'outflow',
      levy,
      bankBalance,
      'Bank garnishment (50% levy) toward unpaid judgment'
    );

    const originYr = loan.judgmentOriginYear ?? loan.originYear;
    const clearedMsg =
      loan.balance === 0
        ? ' Judgment debt has been fully satisfied and removed.'
        : ` Remaining judgment balance: ${formatMoney(loan.balance)}.`;
    chronicleArticles = [
      makeDebtChronicleArticle(
        state.year,
        levy,
        'economy',
        'BANK GARNISHMENT',
        `Bank Garnishes ${formatMoney(levy)} (50% Levy) From ${state.playerName}'s Account`,
        `Following an active judgment from ${originYr} on "${loan.label}", creditors garnished 50% of funds after cash exceeded ${formatMoney(DORMANT_JUDGMENT_CASH_THRESHOLD)}.${clearedMsg}`
      ),
      ...chronicleArticles,
    ].slice(0, 60);

    extraLogs.unshift(
      makeLog(
        state.age,
        state.year,
        'finance',
        `BANK GARNISHMENT: -${formatMoney(levy)} (${loan.label})`,
        `Bank garnishment (50% levy) toward unpaid judgment.${clearedMsg}`
      )
    );
  }

  if (leviedTotal <= 0) return state;

  const nextLoans = updatedLoans.filter((l) => !l.paidOff && l.balance > 0);
  const nextPendingTenders = state.pendingTenders.map((pt) => {
    const tLoan = updatedLoans.find((l) => l.type === 'tender' && l.contractId === pt.id);
    return tLoan ? { ...pt, tenderLoanDebt: tLoan.balance } : pt;
  });

  return {
    ...state,
    bankBalance,
    bankDebt: getNonTenderDebtTotal(nextLoans),
    loans: nextLoans,
    pendingTenders: nextPendingTenders,
    bankStatement,
    chronicleArticles,
    unreadChronicle: (state.unreadChronicle ?? 0) + 1,
    missedDebtYears: nextLoans.reduce(
      (max, l) => (l.type === 'student' ? max : Math.max(max, l.yearsMissedPayment)),
      0
    ),
    logs: [...extraLogs, ...state.logs].slice(0, 80),
  };
}

/**
 * Triggers a Delayed Deputy Sheriff Seizure when a player acquires a new seizable asset
 * while holding an active dormant_judgment. Strictly exempts Student Loans.
 */
export function checkDormantJudgmentOnAssetPurchase(
  state: GameState,
  acquiredAssetName: string
): GameState {
  const active = getActiveLoans(state);
  const dormant = active
    .filter(
      (l) =>
        l.type !== 'student' &&
        l.interestRate > 0 &&
        l.delinquencyStage === 'dormant_judgment'
    )
    .sort((a, b) => (a.judgmentOriginYear ?? a.originYear) - (b.judgmentOriginYear ?? b.originYear))[0];

  if (!dormant) return state;

  const working: SheriffSeizureWorkingState = {
    bankBalance: Math.max(0, Math.round(state.bankBalance)),
    ownedAssets: [...state.ownedAssets],
    inheritedAssetIds: [...(state.inheritedAssetIds ?? [])],
    ownedHousingIds: [...getOwnedHousingIds(state)],
    inheritedHousingIds: [...(state.inheritedHousingIds ?? [])],
    rentedOutHousingIds: [...(state.rentedOutHousingIds ?? [])],
    primaryHousingId: state.primaryHousingId ?? null,
    ownedVehicles: [...(state.ownedVehicles ?? [])],
    activeVehicleId: state.activeVehicleId ?? null,
    inheritedVehicleIds: [...(state.inheritedVehicleIds ?? [])],
    ownedShowroomEstates: [...(state.ownedShowroomEstates ?? [])],
    primaryShowroomEstateId: state.primaryShowroomEstateId ?? null,
    rentedOutShowroomEstates: [...(state.rentedOutShowroomEstates ?? [])],
    inheritedShowroomEstateIds: [...(state.inheritedShowroomEstateIds ?? [])],
    businesses: state.businesses.map((b) => ({ ...b })),
    companies: state.companies.map((c) => ({ ...c, equipment: { ...c.equipment } })),
    soccerLeague: state.soccerLeague
      ? {
          ...state.soccerLeague,
          clubs: state.soccerLeague.clubs.map((c) => ({ ...c })),
          lowerDivisionClubs: state.soccerLeague.lowerDivisionClubs.map((c) => ({ ...c })),
        }
      : undefined,
    bankStatement: [...(state.bankStatement ?? [])],
    chronicleArticles: [...(state.chronicleArticles ?? [])],
  };

  const loanCopy: BankLoanRecord = { ...dormant };
  const originYear = dormant.judgmentOriginYear ?? dormant.originYear;
  const result = runSheriffSeizureOnLoan(
    working,
    loanCopy,
    state.playerName,
    state.age,
    state.year,
    state.halfYear ?? 0,
    { originYear, acquiredAssetName }
  );

  const nextLoans = active
    .map((l) => (l.id === dormant.id ? loanCopy : l))
    .filter((l) => !l.paidOff && l.balance > 0);

  const nextPendingTenders = state.pendingTenders.map((pt) =>
    loanCopy.type === 'tender' && pt.id === loanCopy.contractId
      ? { ...pt, tenderLoanDebt: loanCopy.balance }
      : pt
  );

  return {
    ...state,
    bankBalance: working.bankBalance,
    bankDebt: getNonTenderDebtTotal(nextLoans),
    loans: nextLoans,
    pendingTenders: nextPendingTenders,
    ownedAssets: working.ownedAssets,
    inheritedAssetIds: working.inheritedAssetIds,
    ownedHousingIds: working.ownedHousingIds,
    inheritedHousingIds: working.inheritedHousingIds,
    rentedOutHousingIds: working.rentedOutHousingIds,
    primaryHousingId: working.primaryHousingId,
    ownedVehicles: working.ownedVehicles,
    activeVehicleId: working.activeVehicleId,
    inheritedVehicleIds: working.inheritedVehicleIds,
    ownedShowroomEstates: working.ownedShowroomEstates,
    primaryShowroomEstateId: working.primaryShowroomEstateId,
    rentedOutShowroomEstates: working.rentedOutShowroomEstates,
    inheritedShowroomEstateIds: working.inheritedShowroomEstateIds,
    businesses: working.businesses,
    companies: working.companies,
    soccerLeague: working.soccerLeague,
    bankStatement: working.bankStatement,
    chronicleArticles: working.chronicleArticles,
    unreadChronicle: (state.unreadChronicle ?? 0) + 1,
    creditScore: clamp((state.creditScore ?? 650) - 45, 300, 850),
    influence: clamp(state.influence - 5),
    missedDebtYears: nextLoans.reduce(
      (max, l) => (l.type === 'student' ? max : Math.max(max, l.yearsMissedPayment)),
      0
    ),
    stats: {
      ...state.stats,
      approval: clamp(state.stats.approval - 10),
      integrity: clamp(state.stats.integrity - 5),
    },
    logs: [...result.extraLogs, ...state.logs].slice(0, 80),
    activeModal: {
      type: 'sheriff_seizure',
      loanId: dormant.id,
      loanLabel: dormant.label,
      judgmentTotal: result.judgmentTotal,
      recoveredTotal: result.recoveredTotal,
      remainingBalance: result.remainingBalance,
      seizedItems: result.seizedItems,
      scandalPenaltyText: result.scandalPenaltyText,
    },
  };
}

/**
 * Handles the player's decision from the Court Summons modal:
 * - 'pay_full': clears full judgment balance from bank cash & records in Bank Statement
 * - 'payment_plan': grants a 1-year court-ordered extension deadline
 * - 'ignore': advances immediately to Deputy Sheriff asset seizure
 */
export function resolveCourtSummonsChoice(
  state: GameState,
  loanId: string,
  choice: 'pay_full' | 'payment_plan' | 'ignore'
): GameState {
  const active = getActiveLoans(state);
  const target = active.find((l) => l.id === loanId);
  if (!target || target.type === 'student' || target.interestRate <= 0) {
    return { ...state, activeModal: { type: 'none' } };
  }

  if (choice === 'ignore') {
    return executeDeputySheriffSeizure(state, loanId);
  }

  if (choice === 'pay_full') {
    if (state.bankBalance < Math.round(target.balance)) {
      return state;
    }
    const res = paySpecificLoan(state, loanId, Math.round(target.balance));
    return {
      ...res.state,
      activeModal: { type: 'none' },
      logs: [
        makeLog(
          state.age,
          state.year,
          'finance',
          `Court Summons Satisfied: ${target.label}`,
          `Paid ${formatMoney(res.paid)} in full to settle the High Court summons and prevent Deputy Sheriff seizure.`
        ),
        ...res.state.logs,
      ].slice(0, 80),
    };
  }

  // 'payment_plan': strict 1-year court-ordered grace period / installment extension
  const deadlineYear = state.year + 1;
  const nextLoans = active.map((l) =>
    l.id === loanId
      ? {
          ...l,
          delinquencyStage: 'payment_order' as DebtDelinquencyStage,
          courtOrderActive: true,
          courtExtensionDeadlineYear: deadlineYear,
        }
      : l
  );

  return {
    ...state,
    loans: nextLoans,
    activeModal: { type: 'none' },
    logs: [
      makeLog(
        state.age,
        state.year,
        'finance',
        `Court Payment Plan Granted (${deadlineYear} Deadline)`,
        `Magistrate granted a strict payment extension on "${target.label}" (${formatMoney(target.balance)}). Missing the ${deadlineYear} deadline triggers automatic Deputy Sheriff asset seizure.`
      ),
      ...state.logs,
    ].slice(0, 80),
  };
}

/**
 * Annual single-pass loan engine:
 * 1. Adds 0% interest for Student Loans (STRICTLY EXEMPT from court/seizure!)
 *    and fixed simple annual interest (8%–14%) for Bank/Mortgage/Tender/Overdraft loans (NO compounding!).
 * 2. Registers any new Student Loan installments (0%) or overdraft/rent arrears (12%).
 * 3. Escalating delinquency stages on non-student-loan debts:
 *    - 2 Missed Years -> Letter of Demand (popup + Inbox + Chronicle)
 *    - 3 Missed Years -> Court Summons (legal fee + popup with Pay / Payment Plan / Ignore)
 *    - Missed Court Payment Plan OR 4+ Missed Years -> Deputy Sheriff Asset Seizure
 */
export function processAnnualLoansAndEnforcement(
  state: GameState,
  nextAge: number,
  nextYear: number,
  nextBalance: number,
  newStudentLoanAdded = 0,
  newOverdraftAdded = 0,
  rng: Rng = Math.random
): {
  bankBalance: number;
  bankDebt: number;
  loans: BankLoanRecord[];
  pendingTenders: ActiveTenderContract[];
  ownedAssets: string[];
  inheritedAssetIds: string[];
  ownedHousingIds: NonNullable<GameState['ownedHousingIds']>;
  inheritedHousingIds: NonNullable<GameState['inheritedHousingIds']>;
  rentedOutHousingIds: NonNullable<GameState['rentedOutHousingIds']>;
  primaryHousingId: GameState['primaryHousingId'];
  ownedVehicles: NonNullable<GameState['ownedVehicles']>;
  activeVehicleId: GameState['activeVehicleId'];
  inheritedVehicleIds: NonNullable<GameState['inheritedVehicleIds']>;
  ownedShowroomEstates: NonNullable<GameState['ownedShowroomEstates']>;
  primaryShowroomEstateId: GameState['primaryShowroomEstateId'];
  rentedOutShowroomEstates: NonNullable<GameState['rentedOutShowroomEstates']>;
  inheritedShowroomEstateIds: NonNullable<GameState['inheritedShowroomEstateIds']>;
  businesses: GameState['businesses'];
  companies: GameState['companies'];
  soccerLeague: GameState['soccerLeague'];
  bankStatement: BankStatementEntry[];
  chronicleArticles: ChronicleArticle[];
  creditScore: number;
  approvalDelta: number;
  integrityDelta: number;
  influenceDelta: number;
  missedDebtYears: number;
  totalInterestCharged: number;
  extraLogs: LifeLogEntry[];
  extraGrievances: GrievanceItem[];
  extraCallLogs: PhoneCallLogEntry[];
  pendingModal: ActiveModal | null;
  lenderDefaultHistory?: GameState['lenderDefaultHistory'];
  citizens?: GameState['citizens'];
  politicians?: GameState['politicians'];
  people?: GameState['people'];
  phoneContacts?: GameState['phoneContacts'];
} {
  const extraLogs: LifeLogEntry[] = [];
  const extraGrievances: GrievanceItem[] = [];
  const extraCallLogs: PhoneCallLogEntry[] = [];
  const working: SheriffSeizureWorkingState = {
    bankBalance: Math.max(0, Math.round(nextBalance)),
    ownedAssets: [...state.ownedAssets],
    inheritedAssetIds: [...(state.inheritedAssetIds ?? [])],
    ownedHousingIds: [...getOwnedHousingIds(state)],
    inheritedHousingIds: [...(state.inheritedHousingIds ?? [])],
    rentedOutHousingIds: [...(state.rentedOutHousingIds ?? [])],
    primaryHousingId: state.primaryHousingId ?? null,
    ownedVehicles: [...(state.ownedVehicles ?? [])],
    activeVehicleId: state.activeVehicleId ?? null,
    inheritedVehicleIds: [...(state.inheritedVehicleIds ?? [])],
    ownedShowroomEstates: [...(state.ownedShowroomEstates ?? [])],
    primaryShowroomEstateId: state.primaryShowroomEstateId ?? null,
    rentedOutShowroomEstates: [...(state.rentedOutShowroomEstates ?? [])],
    inheritedShowroomEstateIds: [...(state.inheritedShowroomEstateIds ?? [])],
    businesses: state.businesses.map((b) => ({ ...b })),
    companies: state.companies.map((c) => ({ ...c, equipment: { ...c.equipment } })),
    soccerLeague: state.soccerLeague
      ? {
          ...state.soccerLeague,
          clubs: state.soccerLeague.clubs.map((c) => ({ ...c })),
          lowerDivisionClubs: state.soccerLeague.lowerDivisionClubs.map((c) => ({ ...c })),
        }
      : undefined,
    bankStatement: [...(state.bankStatement ?? [])],
    chronicleArticles: [...(state.chronicleArticles ?? [])],
  };

  let pendingTenders = state.pendingTenders.map((pt) => ({ ...pt }));
  let creditScore = state.creditScore ?? 650;
  let approvalDelta = 0;
  let integrityDelta = 0;
  let influenceDelta = 0;
  let totalInterestCharged = 0;
  let pendingModal: ActiveModal | null = null;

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

  const processedLoans: BankLoanRecord[] = [];
  for (const rawLoan of loans) {
    const loan: BankLoanRecord = { ...rawLoan };

    // 1. Controlled simple annual interest (0% on Student Loans, NEVER compounds)
    const interest = computeSimpleAnnualInterest(loan);
    loan.annualInterestAdded = interest;
    if (interest > 0) {
      loan.balance = Math.round(loan.balance + interest);
      loan.totalInterestAccrued = (loan.totalInterestAccrued ?? 0) + interest;
      totalInterestCharged += interest;
    }

    // 2. Missed-payment tracking (STRICTLY exempt Student Loans; let allyLoans handle call/SMS stages before court summons!)
    const allyPreCourt =
      loan.creditorType === 'ally' &&
      !loan.courtSummonsIssued &&
      loan.delinquencyStage !== 'dormant_judgment' &&
      loan.delinquencyStage !== 'sheriff_seizure' &&
      loan.delinquencyStage !== 'payment_order';
    if (loan.type !== 'student' && loan.interestRate > 0 && !allyPreCourt) {
      const paidThisYear =
        loan.lastPaymentYear === state.year || loan.originYear === state.year;

      if (!paidThisYear) {
        loan.yearsMissedPayment += 1;
        creditScore = clamp(creditScore - (loan.yearsMissedPayment >= 3 ? 20 : 12), 300, 850);

        const missedCourtPlan =
          Boolean(loan.courtOrderActive) &&
          typeof loan.courtExtensionDeadlineYear === 'number' &&
          nextYear >= loan.courtExtensionDeadlineYear;
        const isDormant = loan.delinquencyStage === 'dormant_judgment';
        const brokeAndAssetless =
          working.bankBalance < DORMANT_JUDGMENT_CASH_THRESHOLD &&
          !hasSeizableAssets(working);

        // If a dormant judgment or overdue court judgment exists AND cash > P10,000, garnish 50% capped at remaining debt
        if (
          (isDormant || loan.delinquencyStage === 'sheriff_seizure' || (loan.courtSummonsIssued && loan.yearsMissedPayment >= 3)) &&
          working.bankBalance > DORMANT_JUDGMENT_CASH_THRESHOLD &&
          loan.balance > 0
        ) {
          const halfCash = Math.floor(working.bankBalance * 0.5);
          const levy = Math.min(halfCash, Math.round(loan.balance));
          if (levy > 0) {
            working.bankBalance -= levy;
            loan.balance = Math.max(0, Math.round(loan.balance) - levy);
            loan.lastPaymentYear = state.year;
            working.bankStatement = appendStmt(
              working.bankStatement,
              nextYear,
              0,
              'debt_garnishment',
              'outflow',
              levy,
              working.bankBalance,
              'Bank garnishment (50% levy) toward unpaid judgment'
            );
            const originYr = loan.judgmentOriginYear ?? loan.originYear;
            const clearedText =
              loan.balance === 0
                ? ' Judgment cleared.'
                : ` Remaining judgment balance: ${formatMoney(loan.balance)}.`;
            working.chronicleArticles = [
              makeDebtChronicleArticle(
                nextYear,
                levy,
                'economy',
                'BANK GARNISHMENT',
                `Bank Garnishes ${formatMoney(levy)} (50% Levy) From ${state.playerName}'s Account`,
                `Active judgment from ${originYr} on "${loan.label}" triggered a 50% levy once account balance exceeded ${formatMoney(DORMANT_JUDGMENT_CASH_THRESHOLD)}.${clearedText}`
              ),
              ...working.chronicleArticles,
            ].slice(0, 60);
            extraLogs.push(
              makeLog(
                nextAge,
                nextYear,
                'finance',
                `BANK GARNISHMENT: -${formatMoney(levy)} (${loan.label})`,
                `Bank garnishment (50% levy) toward unpaid judgment.${clearedText}`
              )
            );
            if (loan.balance === 0) {
              loan.paidOff = true;
              loan.delinquencyStage = 'current';
              loan.collectionStage = 'none';
              loan.garnisheeActive = false;
              loan.courtOrderActive = false;
              loan.courtSummonsIssued = false;
              loan.demandNoticeSent = false;
              loan.yearsMissedPayment = 0;
              loan.judgmentOriginYear = undefined;
            }
          }
        }

        const effectiveStage = resolveEffectiveCollectionStage(loan);

        if (loan.balance <= 0) {
          // Paid off by 50% bank garnishment above
        } else if (
          (typeof loan.extensionGraceUntilYear === 'number' &&
            nextYear <= loan.extensionGraceUntilYear) ||
          (typeof loan.seizureHoldUntilYear === 'number' &&
            nextYear <= loan.seizureHoldUntilYear)
        ) {
          // Negotiated phone grace extension or Sheriff seizure hold pauses collection/seizure for 1 cycle
          extraLogs.push(
            makeLog(
              nextAge,
              nextYear,
              'finance',
              `Grace Hold Active: ${loan.label}`,
              `Collections and seizure enforcement paused on "${loan.label}" (${formatMoney(loan.balance)}) under your negotiated hold.`
            )
          );
        } else if (isDormant && brokeAndAssetless) {
          // Remain dormant while cash < P10,000 and no seizable assets exist — never drain cash below zero
          loan.delinquencyStage = 'dormant_judgment';
          loan.collectionStage = 'dormant_judgment';
          loan.judgmentOriginYear = loan.judgmentOriginYear ?? nextYear;
          loan.garnisheeActive = false;
        } else if (
          effectiveStage === 'summons_issued' &&
          !isDormant &&
          !missedCourtPlan &&
          !loan.courtOrderActive &&
          loan.yearsMissedPayment === 3 &&
          (loan.sheriffWarningsSent ?? 0) === 0
        ) {
          // Pre-seizure Deputy Sheriff Threatening Call & WhatsApp Warning!
          loan.sheriffWarningsSent = 1;
          loan.lastSheriffWarningYear = nextYear;
          const warnDlg = pickDialogueForState(state, 'sheriff', 'threatening_warning', rng);
          extraCallLogs.push({
            id: `call_shf_${nextYear}_${loan.id}`,
            callerName: 'Deputy Sheriff — High Court',
            phoneNumber: '391 7740',
            direction: 'incoming',
            summary: `Sheriff Warning (${formatMoney(loan.balance)}): "${warnDlg.text}"`,
            year: nextYear,
            timestamp: `Yr ${nextYear}`,
            isScandalOrDebt: true,
          });
          extraLogs.push(
            makeLog(
              nextAge,
              nextYear,
              'scandal',
              `DEPUTY SHERIFF WARNING: ${loan.label}`,
              warnDlg.text
            )
          );
          if (!pendingModal) {
            pendingModal = {
              type: 'incoming_call',
              call: {
                loanId: loan.id,
                callerKind: 'sheriff',
                callerName: 'Deputy Sheriff',
                callerBadge: 'High Court Execution Officer',
                roleTitle: 'Deputy Sheriff',
                phoneNumber: '391 7740',
                direction: 'incoming',
                callSubject: 'sheriff_warning',
                amountOwed: Math.round(loan.balance),
                dueYear: nextYear,
                lineText: warnDlg.text,
                situation: 'threatening_warning',
                phase: 'ringing',
                extensionAllowed: !loan.extensionUsed,
              },
            };
          }
        } else if (
          (isDormant && hasSeizableAssets(working)) ||
          missedCourtPlan ||
          (effectiveStage === 'summons_issued' &&
            (loan.yearsMissedPayment >= 4 || Boolean(loan.courtOrderActive)))
        ) {
          if (brokeAndAssetless) {
            // Stop auto-deducting & park debt in dormant_judgment watching account (> P10,000) and future assets
            loan.delinquencyStage = 'dormant_judgment';
            loan.collectionStage = 'dormant_judgment';
            loan.judgmentOriginYear = loan.judgmentOriginYear ?? nextYear;
            loan.garnisheeActive = false;
            loan.courtOrderActive = false;
            extraLogs.push(
              makeLog(
                nextAge,
                nextYear,
                'finance',
                `DORMANT JUDGMENT: ${loan.label}`,
                `Cash is below ${formatMoney(DORMANT_JUDGMENT_CASH_THRESHOLD)} with no seizable assets. Collections paused — judgment remains dormant watching your account and future property.`
              )
            );
            working.chronicleArticles = [
              makeDebtChronicleArticle(
                nextYear,
                loan.balance,
                'economy',
                'DORMANT JUDGMENT',
                `Court Enters Dormant Judgment Against ${state.playerName} (${formatMoney(loan.balance)})`,
                `With liquid cash under ${formatMoney(DORMANT_JUDGMENT_CASH_THRESHOLD)} and no seizable property, creditors placed "${loan.label}" on dormant watch until balance exceeds ${formatMoney(DORMANT_JUDGMENT_CASH_THRESHOLD)} or new assets are acquired.`
              ),
              ...working.chronicleArticles,
            ].slice(0, 60);
          } else {
            // Deputy Sheriff Asset Seizure (or Delayed Execution of Dormant Judgment)
            const seizure = runSheriffSeizureOnLoan(
              working,
              loan,
              state.playerName,
              nextAge,
              nextYear,
              0,
              isDormant
                ? { originYear: loan.judgmentOriginYear ?? loan.originYear }
                : undefined
            );
            extraLogs.push(...seizure.extraLogs);
            if (loan.creditorType === 'ally') {
              const hist = { ...(working.lenderDefaultHistory ?? {}) };
              if (loan.creditorId) hist[loan.creditorId] = (hist[loan.creditorId] ?? 0) + 1;
              if (loan.creditorName) {
                hist[`name:${loan.creditorName.trim().toLowerCase()}`] =
                  (hist[`name:${loan.creditorName.trim().toLowerCase()}`] ?? 0) + 1;
              }
              working.lenderDefaultHistory = hist;
              const matchCreditor = (e: { id: string; name: string }) =>
                Boolean(
                  (loan.creditorId && e.id === loan.creditorId) ||
                    (loan.creditorName &&
                      e.name.trim().toLowerCase() === loan.creditorName.trim().toLowerCase())
                );
              if (working.citizens) {
                working.citizens = working.citizens.map((p) =>
                  matchCreditor(p)
                    ? { ...p, hasDefaultedToPlayer: true, defaultedToMeCount: (p.defaultedToMeCount ?? 0) + 1 }
                    : p
                );
              }
              if (working.politicians) {
                working.politicians = working.politicians.map((p) =>
                  matchCreditor(p)
                    ? { ...p, hasDefaultedToPlayer: true, defaultedToMeCount: (p.defaultedToMeCount ?? 0) + 1 }
                    : p
                );
              }
              if (working.people) {
                working.people = working.people.map((p) =>
                  matchCreditor(p)
                    ? { ...p, hasDefaultedToPlayer: true, defaultedToMeCount: (p.defaultedToMeCount ?? 0) + 1 }
                    : p
                );
              }
              if (working.phoneContacts) {
                working.phoneContacts = working.phoneContacts.map((c) =>
                  matchCreditor(c)
                    ? { ...c, hasDefaultedToPlayer: true, defaultedToMeCount: (c.defaultedToMeCount ?? 0) + 1 }
                    : c
                );
              }
            }
            creditScore = clamp(creditScore - 45, 300, 850);
            approvalDelta -= 10;
            integrityDelta -= 5;
            influenceDelta -= 5;
            if (!pendingModal || pendingModal.type !== 'sheriff_seizure') {
              pendingModal = {
                type: 'sheriff_seizure',
                loanId: loan.id,
                loanLabel: loan.label,
                judgmentTotal: seizure.judgmentTotal,
                recoveredTotal: seizure.recoveredTotal,
                remainingBalance: seizure.remainingBalance,
                seizedItems: seizure.seizedItems,
                scandalPenaltyText: seizure.scandalPenaltyText,
              };
            }
          }
        } else if (effectiveStage === 'none') {
          // Stage 1: Bank Collections Call on Unified Full-Screen Call UI (strictly before Letter of Demand!)
          loan.collectionStage = 'called';
          creditScore = clamp(creditScore - 8, 300, 850);
          const bankDlg = pickDialogueForState(state, 'bank', 'collections_call', rng);
          extraCallLogs.push({
            id: `call_bank_${nextYear}_${loan.id}`,
            callerName: 'Bank Collections Department',
            phoneNumber: '390 4400',
            direction: 'incoming',
            summary: `Stage 1 Collections Call (${formatMoney(loan.balance)}): "${bankDlg.text}"`,
            year: nextYear,
            timestamp: `Yr ${nextYear}`,
            isScandalOrDebt: true,
          });
          extraLogs.push(
            makeLog(
              nextAge,
              nextYear,
              'finance',
              `Bank Collections Call: ${loan.label}`,
              `Bank Collections Department called regarding overdue "${loan.label}" (${formatMoney(loan.balance)}). Settle soon to prevent a formal Letter of Demand.`
            )
          );
          if (!pendingModal) {
            pendingModal = {
              type: 'incoming_call',
              call: {
                loanId: loan.id,
                callerKind: 'bank',
                callerName: 'Bank Collections Department',
                callerBadge: 'Bank Collections Officer',
                roleTitle: 'Bank Collections Officer',
                phoneNumber: '390 4400',
                direction: 'incoming',
                callSubject: 'bank_collections',
                amountOwed: Math.round(loan.balance),
                dueYear: nextYear,
                lineText: bankDlg.text,
                situation: 'collections_call',
                phase: 'ringing',
                extensionAllowed: !loan.extensionUsed,
              },
            };
          }
        } else if (effectiveStage === 'called' && !loan.demandNoticeSent) {
          // Stage 2: Letter of Demand (strictly after Bank Collections Call)
          loan.collectionStage = 'demand_sent';
          loan.demandNoticeSent = true;
          loan.delinquencyStage = 'letter_of_demand';
          loan.demandDeadlineYear = nextYear + 1;
          creditScore = clamp(creditScore - 15, 300, 850);
          const msg = `Final Letter of Demand on "${loan.label}" (${formatMoney(loan.balance)}). Settle or pay at least 10% by ${loan.demandDeadlineYear} to avoid High Court Summons and Deputy Sheriff asset seizure.`;
          extraGrievances.push(
            makeBankInboxNotice(
              loan.id,
              `URGENT: Bank Demand Notice (${formatMoney(loan.balance)})`,
              msg,
              loan.balance,
              nextYear
            )
          );
          working.chronicleArticles = [
            makeDebtChronicleArticle(
              nextYear,
              loan.balance,
              'economy',
              'LEGAL NOTICE',
              `Letter of Demand Issued Over ${state.playerName}'s ${formatMoney(loan.balance)} Debt`,
              msg
            ),
            ...working.chronicleArticles,
          ].slice(0, 60);
          extraLogs.push(
            makeLog(
              nextAge,
              nextYear,
              'finance',
              `Bank Demand Notice: ${loan.label}`,
              msg
            )
          );
          if (!pendingModal || pendingModal.type === 'incoming_call') {
            pendingModal = {
              type: 'letter_of_demand',
              loanId: loan.id,
              loanLabel: loan.label,
              amountDue: loan.balance,
              deadlineYear: loan.demandDeadlineYear,
              noticeText: msg,
            };
          }
        } else if (effectiveStage === 'demand_sent' && !loan.courtSummonsIssued) {
          // Stage 3: High Court Summons (strictly after BOTH Bank Call AND Letter of Demand)
          loan.collectionStage = 'summons_issued';
          loan.courtSummonsIssued = true;
          loan.delinquencyStage = 'court_summons';
          const legalFee = Math.max(
            500,
            Math.round(Math.min(loan.principal, 15000) * 0.08)
          );
          loan.courtLegalFees = legalFee;
          // Stop draining broke & assetless accounts for court filing fees or automatic garnishees
          if (!brokeAndAssetless && working.bankBalance >= legalFee) {
            working.bankBalance -= legalFee;
            working.bankStatement = appendStmt(
              working.bankStatement,
              nextYear,
              0,
              'tax',
              'outflow',
              legalFee,
              working.bankBalance,
              `High Court Filing & Summons Fee ("${loan.label}")`
            );
          } else {
            loan.balance += legalFee;
          }
          creditScore = clamp(creditScore - 35, 300, 850);
          approvalDelta -= 5;
          integrityDelta -= 2;

          // Optional salary garnishee (30%) only if cash >= P10,000 or player owns seizable assets
          if (
            !brokeAndAssetless &&
            annualSalary > 0 &&
            remainingSalaryToGarnish > 0 &&
            loan.balance > 0
          ) {
            const take = Math.min(remainingSalaryToGarnish, loan.balance, working.bankBalance);
            if (take > 0) {
              working.bankBalance -= take;
              loan.balance -= take;
              remainingSalaryToGarnish -= take;
              loan.garnisheeActive = true;
              working.bankStatement = appendStmt(
                working.bankStatement,
                nextYear,
                0,
                'loan_repayment',
                'outflow',
                take,
                working.bankBalance,
                `Court Salary Garnishee (30%): "${loan.label}"`
              );
              extraLogs.push(
                makeLog(
                  nextAge,
                  nextYear,
                  'finance',
                  `SALARY GARNISHEE: -${formatMoney(take)} (${loan.label})`,
                  `Court ordered 30% salary deduction to service overdue bank debt. Remaining loan balance: ${formatMoney(loan.balance)}.`
                )
              );
            }
          }

          const summonsText = `High Court issued a Summons for unpaid "${loan.label}" (${formatMoney(loan.balance)}). Legal fee ${formatMoney(legalFee)} charged; Credit Score -35 & Reputation penalized.`;
          extraGrievances.push(
            makeBankInboxNotice(
              `summons_${loan.id}`,
              `COURT SUMMONS: ${loan.label}`,
              summonsText,
              loan.balance,
              nextYear
            )
          );
          working.chronicleArticles = [
            makeDebtChronicleArticle(
              nextYear,
              legalFee,
              'investigation',
              'COURT DOCKET',
              `High Court Summons ${state.playerName} Over ${formatMoney(loan.balance)} Arrears`,
              summonsText
            ),
            ...working.chronicleArticles,
          ].slice(0, 60);
          extraLogs.push(
            makeLog(
              nextAge,
              nextYear,
              'scandal',
              `COURT SUMMONS: ${loan.label}`,
              summonsText
            )
          );
          if (
            loan.balance > 0 &&
            (!pendingModal ||
              pendingModal.type === 'letter_of_demand' ||
              pendingModal.type === 'incoming_call')
          ) {
            pendingModal = {
              type: 'court_summons',
              summonsKind: 'debt',
              loanId: loan.id,
              loanLabel: loan.label,
              amountDue: loan.balance,
              legalFees: legalFee,
              extensionDeadlineYear: nextYear + 1,
              seizureRiskText:
                'Failing to pay or defaulting empowers the Deputy Sheriff to seize bank cash, companies, businesses, soccer club, land, houses, and vehicles.',
            };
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

  // Add newly accrued Student Loan installment at strictly 0% interest (EXEMPT from court enforcement!)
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
          label: 'Bank Overdraft / Arrears',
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
    bankBalance: working.bankBalance,
    bankDebt: nextBankDebt,
    loans: processedLoans,
    pendingTenders,
    ownedAssets: working.ownedAssets,
    inheritedAssetIds: working.inheritedAssetIds,
    ownedHousingIds: working.ownedHousingIds,
    inheritedHousingIds: working.inheritedHousingIds,
    rentedOutHousingIds: working.rentedOutHousingIds,
    primaryHousingId: working.primaryHousingId,
    ownedVehicles: working.ownedVehicles,
    activeVehicleId: working.activeVehicleId,
    inheritedVehicleIds: working.inheritedVehicleIds,
    ownedShowroomEstates: working.ownedShowroomEstates,
    primaryShowroomEstateId: working.primaryShowroomEstateId,
    rentedOutShowroomEstates: working.rentedOutShowroomEstates,
    inheritedShowroomEstateIds: working.inheritedShowroomEstateIds,
    businesses: working.businesses,
    companies: working.companies,
    soccerLeague: working.soccerLeague,
    bankStatement: working.bankStatement,
    chronicleArticles: working.chronicleArticles,
    lenderDefaultHistory: working.lenderDefaultHistory,
    citizens: working.citizens,
    politicians: working.politicians,
    people: working.people,
    phoneContacts: working.phoneContacts,
    creditScore,
    approvalDelta,
    integrityDelta,
    influenceDelta,
    missedDebtYears: nextMissedDebtYears,
    totalInterestCharged,
    extraLogs,
    extraGrievances,
    extraCallLogs,
    pendingModal,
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
