import React, { useMemo, useState } from 'react';
import {
  evaluateLoanUnderwriting,
  evaluateTenderFinancing,
  getActiveLoans,
  getLoanRiskStatus,
  getTotalLoanBalance,
  paySpecificLoan,
  takeTenderBackedLoan,
  takeUnderwrittenLoan,
} from '../game/loanUnderwriting';
import { formatMoney, startBankOrSheriffCall } from '../game/engine';
import type { BankLoanRecord, GameState, LoanRiskStatus } from '../types/game';
import { CharacterPortrait } from './CharacterPortrait';
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  FileSignature,
  GraduationCap,
  Landmark,
  Receipt,
  Scale,
  ShieldCheck,
  X,
} from 'lucide-react';

interface BankLoanModalProps {
  state: GameState;
  onClose: () => void;
  onUpdateState: (nextState: GameState) => void;
}

function formatPula(n: number): string {
  return `P${Math.round(Math.abs(n)).toLocaleString('en-US')}`;
}

function riskBadgeStyle(status: LoanRiskStatus): string {
  switch (status) {
    case 'Dormant Judgment — Watching Account & Assets':
      return 'border-slate-500 bg-slate-100 text-slate-800';
    case 'Sheriff Risk':
    case 'Garnishee / Seizure Risk':
      return 'border-rose-400 bg-rose-100 text-rose-800';
    case 'Summoned':
    case 'Legal Notice':
      return 'border-orange-400 bg-orange-100 text-orange-800';
    case 'Letter of Demand':
      return 'border-amber-500 bg-amber-100 text-[#92400E]';
    case 'Overdue':
      return 'border-amber-300 bg-amber-50 text-[#92400E]';
    default:
      return 'border-emerald-300 bg-emerald-100 text-[#15803D]';
  }
}

function loanTypeLabel(loan: BankLoanRecord): string {
  switch (loan.type) {
    case 'student':
      return 'Student Loan · 0% Interest';
    case 'mortgage':
      return 'Home Mortgage';
    case 'tender':
      return 'Tender Contract Loan';
    case 'overdraft':
      return 'Bank Overdraft / Arrears';
    case 'ally':
      return 'Ally Loan · Personal';
    default:
      return 'Personal Bank Loan';
  }
}

export const BankLoanModal: React.FC<BankLoanModalProps> = ({ state, onClose, onUpdateState }) => {
  const activeLoans = useMemo(() => getActiveLoans(state), [state]);
  const totalDebt = getTotalLoanBalance(activeLoans);
  const studentDebt = activeLoans
    .filter((l) => l.type === 'student')
    .reduce((sum, l) => sum + Math.round(l.balance), 0);

  const [loanTab, setLoanTab] = useState<'my_loans' | 'personal' | 'tender' | 'statements'>(
    activeLoans.length > 0
      ? 'my_loans'
      : state.pendingTenders.length > 0 && state.office === 0
      ? 'tender'
      : 'personal'
  );

  // Interactive My Loans repayment state
  const [selectedLoanId, setSelectedLoanId] = useState<string>(activeLoans[0]?.id ?? '');
  const [payInput, setPayInput] = useState<string>(() => {
    const first = activeLoans[0];
    if (!first) return '0';
    const maxPay = Math.min(Math.round(state.bankBalance), Math.round(first.balance));
    return String(maxPay);
  });
  const [paymentBanner, setPaymentBanner] = useState<{
    tone: 'emerald' | 'rose';
    text: string;
  } | null>(null);

  const activeLoan =
    activeLoans.find((l) => l.id === selectedLoanId) ?? activeLoans[0] ?? null;

  const selectLoanForPay = (loan: BankLoanRecord) => {
    setSelectedLoanId(loan.id);
    const maxPay = Math.min(Math.round(state.bankBalance), Math.round(loan.balance));
    setPayInput(String(maxPay));
  };

  const clampPayment = (raw: number, loan: BankLoanRecord | null): number => {
    if (!loan || !Number.isFinite(raw)) return 0;
    const maxPay = Math.min(Math.round(state.bankBalance), Math.round(loan.balance));
    return Math.max(0, Math.min(Math.round(raw), maxPay));
  };

  const maxPayForActive = activeLoan
    ? Math.min(Math.round(state.bankBalance), Math.round(activeLoan.balance))
    : 0;
  const clampedPay = clampPayment(Number(payInput), activeLoan);

  const handleConfirmLoanPayment = (loan: BankLoanRecord, amountToPay: number) => {
    const finalAmt = clampPayment(amountToPay, loan);
    const res = paySpecificLoan(state, loan.id, finalAmt);
    setPaymentBanner({
      tone: res.paid > 0 ? 'emerald' : 'rose',
      text: res.message,
    });
    if (res.paid > 0) {
      onUpdateState(res.state);
      const nextActive = getActiveLoans(res.state);
      if (res.paidOff) {
        const nextLoan = nextActive[0];
        setSelectedLoanId(nextLoan?.id ?? '');
        setPayInput(
          nextLoan
            ? String(Math.min(Math.round(res.state.bankBalance), Math.round(nextLoan.balance)))
            : '0'
        );
      } else {
        const updated = nextActive.find((l) => l.id === loan.id);
        setPayInput(
          updated
            ? String(Math.min(Math.round(res.state.bankBalance), Math.round(updated.balance)))
            : '0'
        );
      }
    }
  };

  // Personal underwriting
  const baseline = evaluateLoanUnderwriting(state, 1);
  const maxLimit = baseline.maxLimit;
  const stepSize = maxLimit >= 200000 ? 5000 : maxLimit >= 20000 ? 1000 : 100;
  const initialAmount =
    maxLimit > 0
      ? Math.min(maxLimit, Math.max(100, Math.round(maxLimit / 2 / stepSize) * stepSize || maxLimit))
      : 0;

  const [amount, setAmount] = useState<number>(initialAmount);
  const [rejectionPreview, setRejectionPreview] = useState<number | null>(null);

  // Tender financing underwriting
  const [selectedContractId, setSelectedContractId] = useState<string>(
    state.pendingTenders[0]?.id ?? ''
  );
  const activeContractId =
    state.pendingTenders.find((p) => p.id === selectedContractId)?.id ??
    state.pendingTenders[0]?.id ??
    '';
  const tenderBaseline = evaluateTenderFinancing(state, activeContractId, 1);
  const tenderMax = tenderBaseline.maxLoanAvailable;
  const tenderStep = tenderMax >= 100000 ? 5000 : 1000;
  const [tenderAmount, setTenderAmount] = useState<number>(
    tenderMax > 0
      ? Math.min(tenderMax, Math.max(1000, Math.round(tenderMax / 2 / tenderStep) * tenderStep || tenderMax))
      : 0
  );

  const checkAmount = rejectionPreview !== null ? rejectionPreview : amount;
  const evaluation = evaluateLoanUnderwriting(state, checkAmount);
  const tenderEval = evaluateTenderFinancing(state, activeContractId, tenderAmount);

  const handleSelectQuick = (fraction: number) => {
    setRejectionPreview(null);
    const val = Math.max(0, Math.round((maxLimit * fraction) / stepSize) * stepSize);
    setAmount(Math.min(maxLimit, fraction === 1 ? maxLimit : val || maxLimit));
  };

  const handleTryOverCap = (target: number) => {
    setRejectionPreview(target);
  };

  const handleApply = () => {
    if (!evaluation.approved || rejectionPreview !== null || amount <= 0 || amount > maxLimit) {
      return;
    }
    const next = takeUnderwrittenLoan(state, amount);
    onUpdateState(next);
    const created = getActiveLoans(next).slice(-1)[0];
    if (created) {
      setSelectedLoanId(created.id);
      setPayInput(String(Math.min(Math.round(next.bankBalance), Math.round(created.balance))));
    }
    setLoanTab('my_loans');
    setPaymentBanner({
      tone: 'emerald',
      text: `Secured ${formatPula(amount)} personal loan at ${Math.round(evaluation.interestRate * 100)}% fixed simple APR.`,
    });
  };

  const handleApplyTenderLoan = () => {
    if (!tenderEval.approved || tenderAmount <= 0 || tenderAmount > tenderMax) return;
    const next = takeTenderBackedLoan(state, activeContractId, tenderAmount);
    onUpdateState(next);
    const created = getActiveLoans(next).find((l) => l.type === 'tender' && l.contractId === activeContractId);
    if (created) {
      setSelectedLoanId(created.id);
      setPayInput(String(Math.min(Math.round(next.bankBalance), Math.round(created.balance))));
    }
    setLoanTab('my_loans');
    setPaymentBanner({
      tone: 'emerald',
      text: `Secured ${formatPula(tenderAmount)} tender loan at ${Math.round(tenderEval.interestRate * 100)}% fixed simple APR.`,
    });
  };

  const overCapTestAmount =
    maxLimit < 5000 ? 5000 : maxLimit < 50000 ? 50000 : maxLimit < 350000 ? 350000 : Math.round(maxLimit * 1.5);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Bank and Loans"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E293B]/70 p-4"
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-[24px] border-2 border-[#15803D]/40 bg-[#FAFAF9] shadow-2xl max-h-[90dvh] flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#15803D] to-[#166534] px-5 py-3.5 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Landmark className="h-5 w-5 text-[#FACC15]" />
            <h2 className="text-sm font-extrabold uppercase tracking-wide">
              Bank &amp; Loan Management
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close Bank Loan Modal"
            onClick={onClose}
            className="rounded-lg p-1 text-emerald-100 hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 4-Tab Product Switcher */}
        <div className="grid grid-cols-4 gap-1 border-b border-emerald-200 bg-white px-3 py-2 shrink-0">
          <button
            type="button"
            data-testid="bank-tab-my-loans"
            onClick={() => setLoanTab('my_loans')}
            className={`btn-civic flex items-center justify-center gap-1 rounded-xl py-1.5 text-[10px] font-extrabold whitespace-nowrap ${
              loanTab === 'my_loans'
                ? 'bg-[#15803D] text-white'
                : 'bg-[#FAFAF9] text-slate-600 hover:bg-emerald-50'
            }`}
          >
            <CreditCard className="h-3 w-3 shrink-0" />
            <span>Loans ({activeLoans.length})</span>
          </button>
          <button
            type="button"
            data-testid="bank-tab-personal"
            onClick={() => setLoanTab('personal')}
            className={`btn-civic rounded-xl py-1.5 text-[10px] font-extrabold whitespace-nowrap ${
              loanTab === 'personal'
                ? 'bg-[#15803D] text-white'
                : 'bg-[#FAFAF9] text-slate-600 hover:bg-emerald-50'
            }`}
          >
            Borrow
          </button>
          <button
            type="button"
            data-testid="bank-tab-tender"
            onClick={() => setLoanTab('tender')}
            className={`btn-civic flex items-center justify-center gap-1 rounded-xl py-1.5 text-[10px] font-extrabold whitespace-nowrap ${
              loanTab === 'tender'
                ? 'bg-[#FACC15] text-[#1E293B]'
                : 'bg-[#FAFAF9] text-slate-600 hover:bg-amber-50'
            }`}
          >
            <FileSignature className="h-3 w-3 shrink-0" />
            <span>Tenders</span>
          </button>
          <button
            type="button"
            data-testid="bank-tab-statements"
            onClick={() => setLoanTab('statements')}
            className={`btn-civic flex items-center justify-center gap-1 rounded-xl py-1.5 text-[10px] font-extrabold whitespace-nowrap ${
              loanTab === 'statements'
                ? 'bg-[#15803D] text-white'
                : 'bg-[#FAFAF9] text-slate-600 hover:bg-emerald-50'
            }`}
          >
            <Receipt className="h-3 w-3 shrink-0" />
            <span>Statements</span>
          </button>
        </div>

        {/* Content */}
        <div className="p-4 space-y-3 overflow-y-auto thin-scroll">
          {/* TAB 1: MY LOANS & FLEXIBLE CUSTOM REPAYMENT */}
          {loanTab === 'my_loans' && (
            <>
              {/* Account Summary Strip */}
              <div className="grid grid-cols-3 gap-1.5 text-center">
                <div className="rounded-xl border border-emerald-200 bg-white px-2 py-2">
                  <div className="text-[9px] font-bold uppercase text-slate-500">Your Cash</div>
                  <div className="font-mono-tabular text-xs font-extrabold text-[#15803D]">
                    {formatPula(state.bankBalance)}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white px-2 py-2">
                  <div className="text-[9px] font-bold uppercase text-slate-500">Total Loans</div>
                  <div className="font-mono-tabular text-xs font-extrabold text-rose-700">
                    {formatPula(totalDebt)}
                  </div>
                </div>
                <div className="rounded-xl border border-blue-200 bg-white px-2 py-2">
                  <div className="text-[9px] font-bold uppercase text-slate-500">0% Student</div>
                  <div className="font-mono-tabular text-xs font-extrabold text-[#2563EB]">
                    {formatPula(studentDebt)}
                  </div>
                </div>
              </div>

              {/* Always-Present Deputy Sheriff Enforcement Card */}
              <div
                data-testid="deputy-sheriff-enforcement-card"
                className="rounded-2xl border-2 border-slate-300 bg-white p-3 space-y-2 shadow-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <CharacterPortrait
                      kind="sheriff"
                      seed="deputy_sheriff_persistent"
                      gender="male"
                      role="sheriff"
                      mood="stern"
                      size={44}
                    />
                    <div>
                      <div className="text-xs font-extrabold text-[#1E293B]">
                        Kgosietsile Mpho
                      </div>
                      <div className="text-[10px] font-bold text-slate-500">
                        Deputy Sheriff · High Court Enforcement
                      </div>
                      <div className="font-mono-tabular text-[9.5px] text-slate-400">
                        Tel: +267 391 7740
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="inline-block rounded-md border border-slate-300 bg-slate-100 px-2 py-0.5 text-[9.5px] font-extrabold text-slate-700 whitespace-nowrap">
                      {activeLoans.some((l) => l.delinquencyStage === 'dormant_judgment')
                        ? 'Monitoring Dormant Judgment'
                        : activeLoans.some((l) => l.courtSummonsIssued || l.delinquencyStage === 'sheriff_seizure')
                        ? 'Active Seizure Warrant'
                        : totalDebt > 0
                        ? 'Enforcement Standby'
                        : 'Idle / All Clear'}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 text-[10.5px]">
                  <span className="min-w-[160px] flex-1 text-slate-600 font-medium">
                    {activeLoans.some((l) => l.delinquencyStage === 'dormant_judgment')
                      ? 'Dormant writ active: Seizes new assets / 50% cash garnishment if cash > P10k.'
                      : 'Executes High Court writs and asset attachments on defaulted commercial & personal loans.'}
                  </span>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      data-testid="call-bank-btn"
                      disabled={activeLoans.filter((l) => l.type !== 'student' && l.interestRate > 0).length === 0}
                      onClick={() => {
                        const nonStudent = activeLoans.find((l) => l.type !== 'student' && l.interestRate > 0);
                        if (nonStudent) {
                          const res = startBankOrSheriffCall(state, 'bank', nonStudent.id, 'outgoing');
                          if (res.ok) onUpdateState(res.state);
                        }
                      }}
                      className="btn-civic shrink-0 rounded-xl border border-[#15803D] bg-[#15803D] px-2.5 py-1.5 text-[11px] font-extrabold text-white hover:bg-[#166534] disabled:opacity-40"
                    >
                      Call Bank
                    </button>
                    <button
                      type="button"
                      data-testid="call-sheriff-btn"
                      disabled={activeLoans.filter((l) => l.type !== 'student' && l.interestRate > 0).length === 0}
                      onClick={() => {
                        const nonStudent = activeLoans.find((l) => l.type !== 'student' && l.interestRate > 0);
                        if (nonStudent) {
                          const res = startBankOrSheriffCall(state, 'sheriff', nonStudent.id, 'outgoing');
                          if (res.ok) onUpdateState(res.state);
                        }
                      }}
                      className="btn-civic shrink-0 rounded-xl bg-[#1E293B] px-2.5 py-1.5 text-[11px] font-extrabold text-white hover:bg-slate-800 disabled:opacity-40"
                    >
                      Call Sheriff
                    </button>
                  </div>
                </div>
              </div>

              {paymentBanner && (
                <div
                  role="status"
                  data-testid="loan-payment-banner"
                  className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-[11px] font-bold ${
                    paymentBanner.tone === 'emerald'
                      ? 'border-emerald-300 bg-emerald-50 text-[#15803D]'
                      : 'border-rose-300 bg-rose-50 text-rose-700'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{paymentBanner.text}</span>
                </div>
              )}

              {activeLoans.length === 0 ? (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-center space-y-2">
                  <CheckCircle2 className="mx-auto h-7 w-7 text-[#15803D]" />
                  <div className="text-xs font-extrabold text-[#15803D]">
                    No Active Loans — All Clear!
                  </div>
                  <p className="text-[11px] text-slate-600">
                    You owe P0 across personal, mortgage, tender, and student loans. Need credit?
                    Switch to <strong>Borrow</strong> or <strong>Tenders</strong> above.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <p className="text-[10.5px] text-slate-600 leading-snug">
                    Tap any loan below to pay any custom amount. <strong>Student Loans are 0% interest</strong>. Bank loans use controlled <strong>fixed simple annual interest (8%–14%)</strong> — never runaway compounding.
                  </p>

                  {activeLoans.map((loan) => {
                    const risk = getLoanRiskStatus(loan);
                    const isSelected = activeLoan?.id === loan.id;
                    const isStudent = loan.type === 'student' || loan.interestRate === 0;
                    const aprPct = isStudent ? 0 : Math.round(loan.interestRate * 100);
                    const maxForCard = Math.min(Math.round(state.bankBalance), Math.round(loan.balance));

                    return (
                      <div
                        key={loan.id}
                        data-testid={`loan-card-${loan.type}`}
                        className={`rounded-2xl border-2 transition-colors ${
                          isSelected
                            ? 'border-[#15803D] bg-white shadow-sm'
                            : 'border-slate-200 bg-white hover:border-emerald-300'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => selectLoanForPay(loan)}
                          className="w-full p-3 text-left space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                {isStudent ? (
                                  <GraduationCap className="h-4 w-4 text-[#2563EB] shrink-0" />
                                ) : risk === 'Dormant Judgment — Watching Account & Assets' || risk === 'Sheriff Risk' || risk === 'Garnishee / Seizure Risk' || risk === 'Summoned' || risk === 'Legal Notice' ? (
                                  <Scale className="h-4 w-4 text-rose-600 shrink-0" />
                                ) : (
                                  <Landmark className="h-4 w-4 text-[#15803D] shrink-0" />
                                )}
                                <span className="truncate text-xs font-extrabold text-[#1E293B]">
                                  {loan.label}
                                </span>
                              </div>
                              <div className="mt-0.5 text-[10px] font-bold text-slate-500">
                                {loanTypeLabel(loan)}
                                {loan.creditorType === 'ally' && loan.dueYear
                                  ? ` · Due ${loan.dueYear}`
                                  : ''}
                                {!isStudent && loan.yearsMissedPayment > 0
                                  ? ` · ${loan.yearsMissedPayment} yr${loan.yearsMissedPayment === 1 ? '' : 's'} missed`
                                  : ''}
                              </div>
                            </div>

                            <div className="flex shrink-0 flex-col items-end gap-1">
                              <span
                                data-testid="loan-risk-badge"
                                className={`shrink-0 rounded-md border px-1.5 py-0.5 text-[9.5px] font-extrabold whitespace-nowrap ${riskBadgeStyle(
                                  risk
                                )}`}
                              >
                                {risk}
                              </span>
                              {isStudent && (
                                <span
                                  data-testid="student-loan-exempt-badge"
                                  className="inline-flex items-center gap-0.5 rounded-md border border-blue-200 bg-blue-50 px-1.5 py-0.5 text-[8.5px] font-extrabold text-[#2563EB] whitespace-nowrap"
                                >
                                  <ShieldCheck className="h-2.5 w-2.5" />
                                  <span>Exempt from Court Seizure</span>
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Required 4-Field Loan Breakdown */}
                          <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                            <div className="rounded-lg bg-[#FAFAF9] border border-slate-200 px-2 py-1.5">
                              <span className="block text-[9px] text-slate-500 font-bold uppercase">
                                Principal
                              </span>
                              <span className="font-mono-tabular font-extrabold text-[#1E293B]">
                                {formatPula(loan.principal)}
                              </span>
                            </div>
                            <div className="rounded-lg bg-[#FAFAF9] border border-slate-200 px-2 py-1.5">
                              <span className="block text-[9px] text-slate-500 font-bold uppercase">
                                Interest Rate
                              </span>
                              <span
                                className={`font-mono-tabular font-extrabold ${
                                  isStudent ? 'text-[#2563EB]' : 'text-[#1E293B]'
                                }`}
                              >
                                {isStudent ? '0% (Interest-Free)' : `${aprPct}% Fixed APR`}
                              </span>
                            </div>
                            <div className="rounded-lg bg-[#FAFAF9] border border-slate-200 px-2 py-1.5">
                              <span className="block text-[9px] text-slate-500 font-bold uppercase">
                                Annual Interest Added
                              </span>
                              <span className="font-mono-tabular font-extrabold text-slate-700">
                                {isStudent ? 'P0' : `+${formatPula(loan.annualInterestAdded ?? 0)}`}
                              </span>
                            </div>
                            <div className="rounded-lg bg-[#FAFAF9] border border-slate-200 px-2 py-1.5">
                              <span className="block text-[9px] text-slate-500 font-bold uppercase">
                                Total Remaining Balance
                              </span>
                              <span className="font-mono-tabular font-extrabold text-rose-700">
                                {formatPula(loan.balance)}
                              </span>
                            </div>
                          </div>

                          {!isStudent && loan.delinquencyStage === 'letter_of_demand' && (
                            <div className="flex items-center gap-1.5 rounded-lg border border-amber-400 bg-amber-50 px-2 py-1 text-[10px] font-bold text-[#92400E]">
                              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                              <span>
                                Letter of Demand issued
                                {loan.demandDeadlineYear ? ` — settle by ${loan.demandDeadlineYear}` : ''} to avoid Court Summons.
                              </span>
                            </div>
                          )}
                          {!isStudent && loan.courtOrderActive && loan.courtExtensionDeadlineYear && (
                            <div className="flex items-center gap-1.5 rounded-lg border border-orange-400 bg-orange-50 px-2 py-1 text-[10px] font-bold text-orange-800">
                              <Scale className="h-3.5 w-3.5 shrink-0" />
                              <span>
                                Court Payment Plan active — deadline {loan.courtExtensionDeadlineYear} before Sheriff seizure.
                              </span>
                            </div>
                          )}
                          {!isStudent && loan.delinquencyStage === 'dormant_judgment' && (
                            <div
                              data-testid="dormant-judgment-banner"
                              className="flex items-start gap-1.5 rounded-lg border border-slate-400 bg-slate-100 px-2 py-1.5 text-[10px] font-bold text-slate-800"
                            >
                              <Scale className="h-3.5 w-3.5 shrink-0 mt-0.5 text-slate-700" />
                              <span>
                                Dormant Judgment — Watching Account &amp; Assets
                                {loan.judgmentOriginYear ? ` (since ${loan.judgmentOriginYear})` : ''}:
                                Paused while cash is under P10,000 with no seizable assets. A 50% bank garnishment triggers if cash exceeds P10,000, and newly bought assets face Deputy Sheriff seizure.
                              </span>
                            </div>
                          )}
                          {loan.garnisheeActive && (
                            <div className="flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-2 py-1 text-[10px] font-bold text-rose-700">
                              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                              <span>Active 30% Salary Garnishee / Seizure Risk — pay to lift court order.</span>
                            </div>
                          )}
                        </button>

                        {/* Expanded Flexible Custom Repayment Panel */}
                        {isSelected && (
                          <div className="border-t border-emerald-200 bg-emerald-50/40 p-3 space-y-2 rounded-b-2xl">
                            <div className="flex items-center justify-between gap-2">
                              <label
                                htmlFor={`pay-input-${loan.id}`}
                                className="text-[11px] font-extrabold text-[#1E293B]"
                              >
                                Pay Loan (Custom Amount)
                              </label>
                              <span className="font-mono-tabular text-[10px] font-bold text-slate-500">
                                Max: {formatPula(maxForCard)}
                              </span>
                            </div>

                            <div className="flex items-center gap-2">
                              <div className="relative flex-1">
                                <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-extrabold text-slate-500">
                                  P
                                </span>
                                <input
                                  id={`pay-input-${loan.id}`}
                                  data-testid="custom-pay-input"
                                  type="number"
                                  min={0}
                                  max={maxForCard}
                                  value={payInput}
                                  onChange={(e) => {
                                    const raw = e.target.value;
                                    if (raw === '') {
                                      setPayInput('');
                                      return;
                                    }
                                    const num = Number(raw);
                                    if (Number.isFinite(num)) {
                                      setPayInput(String(Math.max(0, Math.min(Math.round(num), maxForCard))));
                                    }
                                  }}
                                  className="w-full rounded-xl border border-emerald-300 bg-white py-2 pl-6 pr-3 font-mono-tabular text-xs font-extrabold text-[#1E293B] focus:border-[#15803D] focus:outline-none"
                                />
                              </div>
                              <button
                                type="button"
                                data-testid="confirm-pay-loan-btn"
                                disabled={state.inPrisonYears > 0 || clampedPay <= 0 || maxForCard <= 0}
                                onClick={() => handleConfirmLoanPayment(loan, clampedPay)}
                                className="btn-civic shrink-0 rounded-xl bg-[#15803D] px-3.5 py-2 text-xs font-extrabold text-white hover:bg-[#166534] disabled:opacity-40 min-h-[38px]"
                              >
                                Pay {formatPula(clampedPay)}
                              </button>
                            </div>

                            <input
                              data-testid="custom-pay-slider"
                              type="range"
                              min={0}
                              max={Math.max(0, maxPayForActive)}
                              step={maxPayForActive >= 10000 ? 100 : 1}
                              disabled={maxPayForActive <= 0}
                              value={Math.min(clampedPay, maxPayForActive)}
                              onChange={(e) => setPayInput(e.target.value)}
                              className="w-full accent-[#15803D]"
                            />

                            {/* Quick Buttons: Pay 25%, Pay 50%, Pay Full Balance */}
                            <div className="grid grid-cols-3 gap-1.5">
                              <button
                                type="button"
                                disabled={maxForCard <= 0}
                                onClick={() =>
                                  setPayInput(String(clampPayment(loan.balance * 0.25, loan)))
                                }
                                className="btn-civic rounded-lg border border-emerald-300 bg-white py-1.5 text-[10px] font-extrabold text-[#15803D] hover:bg-emerald-50 disabled:opacity-40"
                              >
                                Pay 25%
                              </button>
                              <button
                                type="button"
                                disabled={maxForCard <= 0}
                                onClick={() =>
                                  setPayInput(String(clampPayment(loan.balance * 0.5, loan)))
                                }
                                className="btn-civic rounded-lg border border-emerald-300 bg-white py-1.5 text-[10px] font-extrabold text-[#15803D] hover:bg-emerald-50 disabled:opacity-40"
                              >
                                Pay 50%
                              </button>
                              <button
                                type="button"
                                disabled={maxForCard <= 0}
                                onClick={() => setPayInput(String(maxForCard))}
                                className="btn-civic rounded-lg border border-[#1E293B] bg-[#FACC15] py-1.5 text-[10px] font-extrabold text-[#1E293B] hover:brightness-105 disabled:opacity-40"
                              >
                                Pay Full Balance
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="rounded-xl border border-slate-200 bg-white p-2.5 text-[10px] text-slate-600 leading-snug space-y-1">
                <div className="font-extrabold text-[#1E293B]">Default Rules (Interest-Bearing Loans)</div>
                <div>• <strong>2 Missed Years:</strong> Bank sends an Inbox Demand Notice warning of legal action.</div>
                <div>• <strong>3+ Missed Years:</strong> Court Summons (fees + credit/rep hit), 30% Salary Garnishee if employed/in office, and vehicle/equipment/property seizure if unpaid.</div>
              </div>
            </>
          )}

          {/* TAB 2: PERSONAL CREDIT UNDERWRITING */}
          {loanTab === 'personal' && (
            <>
              <div className="rounded-2xl border border-emerald-200 bg-white p-3 shadow-xs space-y-2">
                <div className="flex items-center justify-between text-xs font-extrabold text-[#15803D]">
                  <span className="flex items-center gap-1">
                    <ShieldCheck className="h-4 w-4" />
                    Borrower Credit Check
                  </span>
                  <span className="font-mono-tabular">
                    Score: {baseline.creditScore} / 850
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                  <div className="rounded-xl bg-slate-50 p-2 border border-slate-200">
                    <span className="text-slate-500 block text-[10px]">Current Job / Office</span>
                    <span className="font-extrabold text-[#1E293B] leading-tight block">
                      {baseline.positionTitle}
                    </span>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-2 border border-slate-200">
                    <span className="text-slate-500 block text-[10px]">Verified Income</span>
                    <span className="font-mono-tabular font-extrabold text-[#15803D]">
                      {formatMoney(baseline.annualSalary)}/yr
                    </span>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-2 border border-slate-200">
                    <span className="text-slate-500 block text-[10px]">Assets / Collateral</span>
                    <span className="font-mono-tabular font-extrabold text-[#1E293B]">
                      {formatMoney(baseline.collateralValue)}
                    </span>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-2 border border-slate-200">
                    <span className="text-slate-500 block text-[10px]">Existing Debt</span>
                    <span className="font-mono-tabular font-extrabold text-rose-700">
                      {formatPula(state.bankDebt)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-xl bg-[#1E293B] px-3 py-2 text-[11px] text-white">
                  <span className="font-bold">Approved Limit Remaining</span>
                  <span className="font-mono-tabular font-extrabold text-[#FACC15]">
                    {formatPula(maxLimit)} ({Math.round(baseline.interestRate * 100)}% Fixed)
                  </span>
                </div>
              </div>

              <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3">
                <div className="flex items-center justify-between">
                  <label htmlFor="loan-amount-range" className="text-xs font-extrabold text-[#1E293B]">
                    Select Loan Amount:
                  </label>
                  <span className="font-mono-tabular text-sm font-extrabold text-[#15803D]">
                    {formatPula(checkAmount)}
                  </span>
                </div>

                <input
                  id="loan-amount-range"
                  type="range"
                  min={0}
                  max={maxLimit}
                  step={stepSize}
                  disabled={maxLimit <= 0}
                  value={Math.min(amount, maxLimit)}
                  onChange={(e) => {
                    setRejectionPreview(null);
                    setAmount(Number(e.target.value));
                  }}
                  className="w-full accent-[#15803D]"
                />

                <div className="flex justify-between text-[10px] text-slate-500 font-mono-tabular">
                  <span>P0</span>
                  <span>Cap: {formatPula(maxLimit)}</span>
                </div>

                <div className="grid grid-cols-4 gap-1.5 pt-1">
                  {[0.25, 0.5, 1].map((frac) => (
                    <button
                      key={frac}
                      type="button"
                      disabled={maxLimit <= 0}
                      onClick={() => handleSelectQuick(frac)}
                      className="btn-civic rounded-lg border border-emerald-300 bg-emerald-50 py-1.5 text-[10px] font-extrabold text-[#15803D] hover:bg-emerald-100 disabled:opacity-40"
                    >
                      {frac === 1 ? 'MAX' : `${Math.round(frac * 100)}%`}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => handleTryOverCap(overCapTestAmount)}
                    className="btn-civic rounded-lg border border-rose-300 bg-rose-50 py-1.5 text-[10px] font-extrabold text-rose-700 hover:bg-rose-100"
                  >
                    Try {formatPula(overCapTestAmount)}
                  </button>
                </div>
              </div>

              {!evaluation.approved ? (
                <div
                  data-testid="bank-rejection-letter"
                  className="rounded-xl border-2 border-rose-400 bg-rose-50 p-3 text-[11px] space-y-1"
                >
                  <div className="flex items-center gap-1.5 font-extrabold text-rose-800 uppercase">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>Official Bank Rejection Letter</span>
                  </div>
                  <p className="font-semibold text-rose-900 leading-snug">
                    {evaluation.reason}
                  </p>
                </div>
              ) : (
                <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-[11px] font-bold text-[#15803D]">
                  Underwriting Approved: {evaluation.reason}
                  {evaluation.requiresCollateral && (
                    <span className="block mt-1 text-amber-800">
                      Collateral Pledged: 3+ missed years triggers court action, garnishee, or asset seizure.
                    </span>
                  )}
                </div>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-civic flex-1 rounded-xl border border-slate-300 bg-white py-2.5 text-xs font-extrabold text-slate-700 hover:bg-slate-100 min-h-[44px]"
                >
                  Close
                </button>
                <button
                  type="button"
                  disabled={!evaluation.approved || rejectionPreview !== null || amount <= 0 || amount > maxLimit}
                  onClick={handleApply}
                  className="btn-civic flex-1 rounded-xl bg-[#15803D] py-2.5 text-xs font-extrabold text-white hover:bg-[#166534] disabled:opacity-40 min-h-[44px]"
                >
                  Secure Loan
                </button>
              </div>
            </>
          )}

          {/* TAB 3: TENDER FINANCING */}
          {loanTab === 'tender' && (
            <>
              {state.pendingTenders.length === 0 ? (
                <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs font-bold text-[#92400E] space-y-1.5">
                  <div className="font-extrabold uppercase">No Active Government Tenders</div>
                  <p className="font-semibold text-[11px] leading-relaxed">
                    Win a multi-year or active Government Tender in the Firms tab first. Banks will then lend 40%–65% of your remaining contract value at 10%–13% fixed simple APR!
                  </p>
                </div>
              ) : (
                <>
                  <div className="rounded-2xl border border-emerald-200 bg-white p-3 space-y-2">
                    <div className="text-[10.5px] font-extrabold uppercase text-[#15803D]">
                      Select Active Tender Collateral
                    </div>
                    <div className="space-y-1">
                      {state.pendingTenders.map((cnt) => (
                        <button
                          key={cnt.id}
                          type="button"
                          onClick={() => {
                            setSelectedContractId(cnt.id);
                            const ev = evaluateTenderFinancing(state, cnt.id, 1);
                            setTenderAmount(
                              ev.maxLoanAvailable > 0 ? Math.round(ev.maxLoanAvailable * 0.5) : 0
                            );
                          }}
                          className={`w-full rounded-xl border px-2.5 py-2 text-left text-[11px] ${
                            activeContractId === cnt.id
                              ? 'border-[#15803D] bg-emerald-50 font-extrabold text-[#15803D]'
                              : 'border-slate-200 bg-[#FAFAF9] font-semibold text-[#1E293B]'
                          }`}
                        >
                          <div className="truncate">{cnt.title}</div>
                          <div className="text-[9.5px] text-slate-500 font-mono-tabular">
                            Remaining Payout: {formatPula(cnt.payout - (cnt.payoutReceived ?? 0))} · Loan Debt: {formatPula(cnt.tenderLoanDebt ?? 0)}
                          </div>
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-1.5 text-[10.5px]">
                      <div className="rounded-xl bg-slate-50 p-2 border border-slate-200">
                        <span className="text-slate-500 block text-[9.5px]">Advance Rate (40–65%)</span>
                        <span className="font-mono-tabular font-extrabold text-[#15803D]">
                          {tenderBaseline.advanceRatePct}% · {Math.round(tenderBaseline.interestRate * 100)}% Fixed APR
                        </span>
                      </div>
                      <div className="rounded-xl bg-slate-50 p-2 border border-slate-200">
                        <span className="text-slate-500 block text-[9.5px]">Company Rep / Debts</span>
                        <span className="font-mono-tabular font-extrabold text-[#1E293B]">
                          Rep {tenderBaseline.companyReputation} · {formatPula(tenderBaseline.unpaidDebts)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between rounded-xl bg-[#1E293B] px-3 py-2 text-[11px] text-white">
                      <span className="font-bold">Contract Credit Available</span>
                      <span className="font-mono-tabular font-extrabold text-[#FACC15]">
                        {formatPula(tenderMax)}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3">
                    <div className="flex items-center justify-between">
                      <label htmlFor="tender-loan-range" className="text-xs font-extrabold text-[#1E293B]">
                        Draw Working Capital:
                      </label>
                      <span className="font-mono-tabular text-sm font-extrabold text-[#15803D]">
                        {formatPula(tenderAmount)}
                      </span>
                    </div>
                    <input
                      id="tender-loan-range"
                      type="range"
                      min={0}
                      max={tenderMax}
                      step={Math.min(tenderStep, Math.max(100, tenderMax))}
                      disabled={tenderMax <= 0}
                      value={Math.min(tenderAmount, tenderMax)}
                      onChange={(e) => setTenderAmount(Number(e.target.value))}
                      className="w-full accent-[#15803D]"
                    />
                    <div className="grid grid-cols-3 gap-1.5">
                      {[0.25, 0.5, 1].map((frac) => (
                        <button
                          key={frac}
                          type="button"
                          disabled={tenderMax <= 0}
                          onClick={() =>
                            setTenderAmount(
                              frac === 1 ? tenderMax : Math.max(100, Math.round(tenderMax * frac))
                            )
                          }
                          className="btn-civic rounded-lg border border-emerald-300 bg-emerald-50 py-1.5 text-[10px] font-extrabold text-[#15803D] disabled:opacity-40"
                        >
                          {frac === 1 ? 'MAX' : `${Math.round(frac * 100)}%`}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div
                    className={`rounded-xl border p-3 text-[10.5px] font-bold ${
                      tenderEval.approved
                        ? 'border-amber-300 bg-amber-50 text-[#92400E]'
                        : 'border-rose-300 bg-rose-50 text-rose-800'
                    }`}
                  >
                    {tenderEval.reason}
                  </div>
                </>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-civic flex-1 rounded-xl border border-slate-300 bg-white py-2.5 text-xs font-extrabold text-slate-700 hover:bg-slate-100 min-h-[44px]"
                >
                  Close
                </button>
                <button
                  type="button"
                  disabled={!tenderEval.approved || tenderAmount <= 0 || tenderAmount > tenderMax}
                  onClick={handleApplyTenderLoan}
                  className="btn-civic flex-1 rounded-xl border border-[#1E293B] bg-[#FACC15] py-2.5 text-xs font-extrabold text-[#1E293B] hover:brightness-105 disabled:opacity-40 min-h-[44px]"
                >
                  Secure Contract Loan
                </button>
              </div>
            </>
          )}

          {/* TAB 4: BANK STATEMENTS LEDGER */}
          {loanTab === 'statements' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-extrabold text-[#15803D]">
                <span>Transaction History &amp; Bank Statements</span>
                <span className="font-mono-tabular text-[10px] text-slate-500">
                  {state.bankStatement?.length ?? 0} entries
                </span>
              </div>

              {!state.bankStatement || state.bankStatement.length === 0 ? (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-center space-y-2">
                  <Landmark className="mx-auto h-7 w-7 text-[#15803D]" />
                  <div className="text-xs font-extrabold text-[#15803D]">
                    No Bank Statements Yet
                  </div>
                  <p className="text-[11px] text-slate-600">
                    Chronological financial ledger entries will appear here automatically when you receive salaries, take loans, pay down debt, or process business and property cash flows.
                  </p>
                </div>
              ) : (
                <div className="space-y-1.5 max-h-[350px] overflow-y-auto thin-scroll pr-1">
                  {state.bankStatement.map((stmt) => {
                    const isInflow = stmt.type === 'inflow';
                    const halfLabel = `H${(stmt.halfYear ?? 0) + 1}`;
                    return (
                      <div
                        key={stmt.id}
                        data-testid="bank-statement-row"
                        className="rounded-xl border border-slate-200 bg-white p-2.5 flex items-center justify-between gap-2 shadow-2xs"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-1.5">
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[9.5px] font-extrabold text-slate-600">
                              Yr {stmt.year} ({halfLabel})
                            </span>
                            <span
                              className={`rounded px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase ${
                                stmt.category === 'debt_garnishment'
                                  ? 'bg-rose-100 text-rose-700'
                                  : stmt.category === 'ally_loan'
                                  ? 'bg-amber-100 text-[#92400E]'
                                  : 'bg-emerald-50 text-[#15803D]'
                              }`}
                            >
                              {stmt.category.replace(/_/g, ' ')}
                            </span>
                          </div>
                          <div className="text-[11px] font-semibold text-[#1E293B] truncate">
                            {stmt.note}
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div
                            className={`font-mono-tabular text-xs font-extrabold ${
                              isInflow ? 'text-[#15803D]' : 'text-rose-700'
                            }`}
                          >
                            {isInflow ? '+' : '-'}{formatPula(stmt.amount)}
                          </div>
                          <div className="font-mono-tabular text-[9.5px] text-slate-500 font-bold">
                            Bal: {formatPula(stmt.balanceAfter)}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <button
                type="button"
                onClick={onClose}
                className="btn-civic w-full rounded-xl border border-slate-300 bg-white py-2.5 text-xs font-extrabold text-slate-700 hover:bg-slate-100 min-h-[44px]"
              >
                Close
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
