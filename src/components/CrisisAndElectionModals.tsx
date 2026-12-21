import React from 'react';
import {
  LAWYER_TIERS,
  PARTY_BADGE_COLORS,
  finalizeGeneralElectionTally,
  formatMoney,
  getLawyerSpec,
  getPartyColorHex,
  getPartyName,
  getPartyShort,
  hireLawyerForCourtCase,
  resolveAssaultCourtChoice,
  resolveClientScamCourtChoice,
  resolveCourtPerjuryChoice,
  resolveCourtSummonsChoice,
  resolveCyberHarassmentCourtChoice,
  resolveGeneralElectionBallotChoice,
  resolveManagerEmbezzlementCourtChoice,
  resolveNpcDebtorCourtChoice,
  resolvePoliticalScandal,
  resolveProtestCrisis,
  stepRevealElectionTally,
} from '../game/engine';
import type { GameState, PartyId } from '../types/game';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  Crown,
  Gavel,
  Megaphone,
  Newspaper,
  Scale,
  ShieldAlert,
  Users,
  Vote,
} from 'lucide-react';
import { ElectionPerformanceCard } from './ElectionPerformanceCard';
import { CharacterSpeechCard } from './CharacterPortrait';
import { PhoneTextNotificationModal, SmartphoneCallModal } from './SmartphoneCallModal';
import { pickNonRepeatingDialogue } from '../data/characterDialogues';

interface CrisisAndElectionModalsProps {
  state: GameState;
  onUpdateState: (next: GameState) => void;
  onGoToPrimaries?: () => void;
  onGoToCampaignTerritory?: () => void;
}

export const CrisisAndElectionModals: React.FC<CrisisAndElectionModalsProps> = ({
  state,
  onUpdateState,
  onGoToPrimaries,
  onGoToCampaignTerritory,
}) => {
  const modal = state.activeModal;
  const dialogSeedKey =
    modal.type === 'court_summons'
      ? `court_${modal.loanId}`
      : modal.type === 'sheriff_seizure'
      ? `sheriff_${modal.loanId}`
      : modal.type === 'letter_of_demand'
      ? `demand_${modal.loanId}`
      : '';
  const contextualQuote = React.useMemo(() => {
    if (!dialogSeedKey) return '';
    if (modal.type === 'court_summons') {
      if (modal.summonsKind === 'cyber_harassment') {
        return pickNonRepeatingDialogue('judge', 'cyber_harassment_hearing').line.text;
      }
      const target = (state.loans ?? []).find((l) => l.id === modal.loanId);
      const isLux =
        state.ownedAssets.length > 0 || (state.ownedHousingIds?.length ?? 0) > 0;
      const sit =
        target?.creditorType === 'ally'
          ? 'ally_suing_you'
          : isLux
          ? 'luxury_debtor'
          : (target?.yearsMissedPayment ?? 0) >= 4
          ? 'repeat_defaulter'
          : 'overdue_bank_loan';
      return pickNonRepeatingDialogue('judge', sit).line.text;
    }
    if (modal.type === 'sheriff_seizure') {
      const joined = modal.seizedItems.join(' ').toLowerCase();
      const sit =
        joined.includes('company') || joined.includes('soccer club')
          ? 'seizing_company_or_club'
          : joined.includes('home') || joined.includes('property')
          ? 'seizing_house'
          : joined.includes('sedan') || joined.includes('car') || joined.includes('suv')
          ? 'seizing_car'
          : 'dormant_judgment_execution';
      return pickNonRepeatingDialogue('sheriff', sit).line.text;
    }
    if (modal.type === 'letter_of_demand') {
      return pickNonRepeatingDialogue('judge', 'overdue_bank_loan').line.text;
    }
    return '';
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dialogSeedKey]);

  if (modal.type === 'incoming_call') {
    return (
      <SmartphoneCallModal
        state={state}
        call={modal.call}
        onUpdateState={onUpdateState}
      />
    );
  }

  if (modal.type === 'phone_text_message') {
    return (
      <PhoneTextNotificationModal
        state={state}
        message={modal.message}
        onUpdateState={onUpdateState}
      />
    );
  }

  if (modal.type === 'letter_of_demand') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Letter of Demand"
        className="absolute inset-0 z-50 flex items-center justify-center bg-[#1E293B]/75 p-4 backdrop-blur-xs"
      >
        <div className="w-full max-w-sm overflow-hidden rounded-2xl border-2 border-amber-500 bg-[#FAFAF9] text-[#1E293B] shadow-2xl">
          <div className="flex items-start justify-between gap-2 bg-[#15803D] px-4 py-3 text-white">
            <div className="min-w-0">
              <span className="text-[9.5px] font-extrabold tracking-widest text-[#FACC15] uppercase">
                Legal Warning · {state.year}
              </span>
              <h2 className="font-display text-lg font-bold leading-tight">
                Letter of Demand
              </h2>
            </div>
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#FACC15]" />
          </div>
          <div className="space-y-3 p-4">
            <div className="rounded-xl border border-amber-400 bg-amber-50/90 p-3 space-y-1">
              <div className="text-xs font-extrabold text-[#1E293B]">{modal.loanLabel}</div>
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="text-slate-600">Amount Due</span>
                <span className="font-mono-tabular text-rose-700">
                  {formatMoney(modal.amountDue)}
                </span>
              </div>
              <div className="flex items-center justify-between text-[10.5px] font-bold">
                <span className="text-slate-600">Deadline to Pay</span>
                <span className="text-[#92400E]">{modal.deadlineYear}</span>
              </div>
            </div>
            <CharacterSpeechCard
              kind="judge"
              seed="hon_magistrate"
              mood="stern"
              speakerName="Hon. Magistrate"
              speakerRole="Court Notice"
              quote={contextualQuote}
              tone="amber"
              compact
            />
            <p className="text-[11.5px] leading-relaxed text-slate-700">
              {modal.noticeText}
            </p>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() =>
                  onUpdateState({ ...state, activeModal: { type: 'bank_loan' } })
                }
                className="btn-civic w-full rounded-xl border border-[#1E293B] bg-[#FACC15] px-3 py-2.5 text-xs font-extrabold text-[#1E293B] hover:brightness-105"
              >
                Open Bank &amp; Loan Management
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateState({ ...state, activeModal: { type: 'none' } })
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (modal.type === 'court_summons') {
    const isCyberHarassment = modal.summonsKind === 'cyber_harassment';
    const isAssault = modal.summonsKind === 'assault';
    const isClientScam = modal.summonsKind === 'client_scam';
    const isManagerEmbezzlement = modal.summonsKind === 'manager_embezzlement';
    const isNpcDebtorSuit = modal.summonsKind === 'npc_debtor_suit';
    const isCustomCivilSuit = isClientScam || isManagerEmbezzlement || isNpcDebtorSuit || isAssault;
    const activeLawyer = getLawyerSpec(modal.lawyerTier ?? state.activeLawyerTier);
    const fineDiscount = activeLawyer ? 1 - activeLawyer.fineDiscountPct / 100 : 1;
    const settleApologyFine = Math.round(modal.amountDue * 0.7 * fineDiscount);
    const fullCyberFine = Math.round((modal.amountDue + modal.legalFees) * fineDiscount);
    const assaultFine = Math.round(Math.max(2000, modal.amountDue + modal.legalFees) * fineDiscount);
    const canPayFull = state.bankBalance >= modal.amountDue;
    const canPayApology = state.bankBalance >= settleApologyFine;
    const canPayCyberFull = state.bankBalance >= fullCyberFine;
    const canPayAssault = state.bankBalance >= assaultFine;

    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={isCyberHarassment ? 'Cyber-Harassment Court Summons' : modal.chargeTitle ?? 'High Court Summons'}
        data-testid="court-summons-modal"
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E293B]/80 p-4 backdrop-blur-xs"
      >
        <div className="w-full max-w-sm overflow-hidden rounded-2xl border-2 border-rose-600 bg-[#FAFAF9] text-[#1E293B] shadow-2xl">
          <div className="flex items-start justify-between gap-2 bg-rose-700 px-4 py-3 text-white">
            <div className="min-w-0">
              <span className="text-[9.5px] font-extrabold tracking-widest text-[#FACC15] uppercase">
                {isCyberHarassment
                  ? `Magistrate Court · Cyber Docket · ${state.year}`
                  : isCustomCivilSuit
                  ? `Civil Court Docket · ${state.year}`
                  : `High Court Docket · ${state.year}`}
              </span>
              <h2 className="font-display text-lg font-bold leading-tight">
                {isCyberHarassment || isCustomCivilSuit
                  ? modal.chargeTitle ?? 'Court Hearing'
                  : 'Court Summons Issued'}
              </h2>
            </div>
            <Scale className="mt-0.5 h-5 w-5 shrink-0 text-[#FACC15]" />
          </div>
          <div className="space-y-3 p-4 max-h-[80dvh] overflow-y-auto thin-scroll">
            <div className="rounded-xl border border-rose-200 bg-white p-3 space-y-1.5">
              <div className="text-xs font-extrabold text-[#1E293B]">{modal.loanLabel}</div>
              {isCyberHarassment && modal.complainantName && (
                <div className="flex items-center justify-between text-[10.5px] font-bold">
                  <span className="text-slate-600">Complainant</span>
                  <span className="text-rose-700">{modal.complainantName}</span>
                </div>
              )}
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="text-slate-600">
                  {isCyberHarassment ? 'Statutory Fine' : 'Judgment Arrears'}
                </span>
                <span className="font-mono-tabular text-rose-700">
                  {formatMoney(modal.amountDue)}
                </span>
              </div>
              <div className="flex items-center justify-between text-[10px] font-bold text-slate-500">
                <span>Court Filing Fees</span>
                <span className="font-mono-tabular">{formatMoney(modal.legalFees)}</span>
              </div>
              <div className="flex items-center justify-between text-[10px] font-bold text-slate-500">
                <span>Your Bank Balance</span>
                <span className="font-mono-tabular text-[#15803D]">
                  {formatMoney(state.bankBalance)}
                </span>
              </div>
            </div>
            <CharacterSpeechCard
              kind="judge"
              seed={isCyberHarassment ? 'magistrate_cyber' : 'high_court_judge'}
              mood="angry"
              speakerName="Presiding Judge"
              speakerRole={isCyberHarassment ? 'Magistrate Court' : 'High Court'}
              quote={contextualQuote}
              tone="rose"
              compact
            />
            <p className="text-[11px] leading-relaxed text-slate-700">
              {modal.seizureRiskText}
            </p>
            {/* Hire / Engage a Lawyer Panel */}
            <div
              data-testid="court-lawyer-panel"
              className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-2.5 space-y-1.5"
            >
              <div className="flex items-center justify-between text-[10px] font-extrabold text-[#15803D]">
                <span>Legal Representation</span>
                {activeLawyer ? (
                  <span className="rounded bg-[#15803D] px-1.5 py-0.5 text-[8.5px] text-white uppercase">
                    {activeLawyer.label} Retained
                  </span>
                ) : (
                  <span className="text-slate-500 font-semibold">Unrepresented</span>
                )}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {(['junior', 'senior'] as const).map((tierId) => {
                  const spec = LAWYER_TIERS[tierId];
                  const isHired = activeLawyer?.id === tierId;
                  const upgradeCredit = activeLawyer?.id === 'junior' && tierId === 'senior' ? LAWYER_TIERS.junior.fee : 0;
                  const price = Math.max(0, spec.fee - upgradeCredit);
                  const blocked = isHired || (activeLawyer?.id === 'senior' && tierId === 'junior') || state.bankBalance < price;
                  return (
                    <button
                      key={tierId}
                      type="button"
                      data-testid={`hire-lawyer-${tierId}-btn`}
                      disabled={blocked}
                      onClick={() => {
                        const res = hireLawyerForCourtCase(state, tierId);
                        if (res.ok) onUpdateState(res.state);
                      }}
                      className={`btn-civic rounded-lg border px-2 py-1.5 text-left text-[9.5px] transition ${
                        isHired
                          ? 'border-[#15803D] bg-[#15803D] text-white'
                          : 'border-emerald-300 bg-white text-[#1E293B] hover:bg-emerald-100 disabled:opacity-45'
                      }`}
                    >
                      <div className="font-extrabold leading-tight">{tierId === 'junior' ? 'Junior Lawyer' : 'Senior Advocate'}</div>
                      <div className={`font-mono-tabular font-bold ${isHired ? 'text-[#FACC15]' : 'text-[#15803D]'}`}>
                        {isHired ? 'Active' : formatMoney(price)}
                      </div>
                      <div className={`text-[8px] leading-tight ${isHired ? 'text-emerald-100' : 'text-slate-500'}`}>
                        {tierId === 'junior' ? '+22% odds · -25% fine' : '+52% odds · -50% fine'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
            {isAssault ? (
              <div className="space-y-1.5">
                <button
                  type="button"
                  data-testid="assault-court-plead-btn"
                  disabled={!canPayAssault}
                  onClick={() =>
                    onUpdateState(resolveAssaultCourtChoice(state, 'plead_guilty_pay'))
                  }
                  className="btn-civic w-full rounded-xl border border-[#15803D] bg-[#15803D] px-3 py-2 text-left text-white hover:brightness-105 disabled:opacity-45"
                >
                  <div className="text-xs font-extrabold">
                    Plead Guilty &amp; Pay Fine ({formatMoney(assaultFine)})
                  </div>
                  <div className="text-[10px] text-emerald-100">
                    {activeLawyer ? `${activeLawyer.label} discount applied.` : 'Resolves assault charge without extra prison time.'}
                  </div>
                </button>
                <button
                  type="button"
                  data-testid="assault-court-contest-btn"
                  onClick={() =>
                    onUpdateState(resolveAssaultCourtChoice(state, 'contest_defend'))
                  }
                  className="btn-civic w-full rounded-xl border border-[#1E293B] bg-[#FACC15] px-3 py-2 text-left text-[#1E293B] hover:brightness-105"
                >
                  <div className="text-xs font-extrabold">
                    Contest &amp; Defend Honestly
                  </div>
                  <div className="text-[10px] text-slate-800">
                    Chance to dismiss ({activeLawyer ? `+${activeLawyer.winBoostPct}% lawyer boost` : 'better odds with a lawyer'}).
                  </div>
                </button>
              </div>
            ) : isCyberHarassment ? (
              <div className="space-y-1.5">
                <button
                  type="button"
                  data-testid="cyber-court-apologize-btn"
                  disabled={!canPayApology}
                  onClick={() =>
                    onUpdateState(resolveCyberHarassmentCourtChoice(state, 'pay_apologize'))
                  }
                  className="btn-civic w-full rounded-xl border border-[#15803D] bg-[#15803D] px-3 py-2 text-left text-white hover:brightness-105 disabled:opacity-45"
                >
                  <div className="text-xs font-extrabold">
                    Pay Fine ({formatMoney(settleApologyFine)}) + Public Apology
                  </div>
                  <div className="text-[10px] text-emerald-100">
                    {canPayApology
                      ? 'Posts public apology, settles charge & keeps your Criminal Record CLEAN.'
                      : `Need ${formatMoney(settleApologyFine)} bank cash to settle with apology.`}
                  </div>
                </button>
                <button
                  type="button"
                  data-testid="cyber-court-fine-btn"
                  disabled={!canPayCyberFull}
                  onClick={() =>
                    onUpdateState(resolveCyberHarassmentCourtChoice(state, 'pay_fine'))
                  }
                  className="btn-civic w-full rounded-xl border border-[#1E293B] bg-[#FACC15] px-3 py-2 text-left text-[#1E293B] hover:brightness-105 disabled:opacity-45"
                >
                  <div className="text-xs font-extrabold">
                    Plead Guilty &amp; Pay Full Fine ({formatMoney(fullCyberFine)})
                  </div>
                  <div className="text-[10px] text-slate-800">
                    No apology posted, but logs an offense onto your Criminal Record.
                  </div>
                </button>
                <button
                  type="button"
                  data-testid="cyber-court-contest-btn"
                  onClick={() =>
                    onUpdateState(resolveCyberHarassmentCourtChoice(state, 'contest_ignore'))
                  }
                  className="btn-civic w-full rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-left text-rose-800 hover:bg-rose-100"
                >
                  <div className="text-xs font-extrabold">Contest / Ignore Court Order</div>
                  <div className="text-[10px] text-rose-700">
                    Records Cyber-Harassment Conviction (blocks Party HQ clean-record eligibility)!
                  </div>
                </button>
              </div>
            ) : isClientScam ? (
              <div className="space-y-1.5">
                <button
                  type="button"
                  data-testid="client-scam-repay-btn"
                  disabled={state.bankBalance < modal.amountDue + modal.legalFees}
                  onClick={() =>
                    onUpdateState(resolveClientScamCourtChoice(state, 'repay_and_fine'))
                  }
                  className="btn-civic w-full rounded-xl border border-[#15803D] bg-[#15803D] px-3 py-2 text-left text-white hover:brightness-105 disabled:opacity-45"
                >
                  <div className="text-xs font-extrabold">
                    Repay Client + Fine ({formatMoney(modal.amountDue + modal.legalFees)})
                  </div>
                  <div className="text-[10px] text-emerald-100">
                    Settles the fraud claim and keeps your record clean.
                  </div>
                </button>
                <button
                  type="button"
                  data-testid="client-scam-default-btn"
                  onClick={() =>
                    onUpdateState(resolveClientScamCourtChoice(state, 'contest_default'))
                  }
                  className="btn-civic w-full rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-left text-rose-800 hover:bg-rose-100"
                >
                  <div className="text-xs font-extrabold">Contest / Refuse to Pay</div>
                  <div className="text-[10px] text-rose-700">
                    Logs a Criminal Record offense &amp; damages integrity!
                  </div>
                </button>
              </div>
            ) : isManagerEmbezzlement ? (
              <div className="space-y-1.5">
                <button
                  type="button"
                  data-testid="mgr-court-recover-btn"
                  onClick={() =>
                    onUpdateState(resolveManagerEmbezzlementCourtChoice(state, 'recover_and_jail'))
                  }
                  className="btn-civic w-full rounded-xl border border-[#15803D] bg-[#15803D] px-3 py-2 text-left text-white hover:brightness-105"
                >
                  <div className="text-xs font-extrabold">
                    Demand Full Repayment &amp; Prosecution
                  </div>
                  <div className="text-[10px] text-emerald-100">
                    Recovers missing funds via court order &amp; fires the manager.
                  </div>
                </button>
                <button
                  type="button"
                  data-testid="mgr-court-settle-btn"
                  onClick={() =>
                    onUpdateState(resolveManagerEmbezzlementCourtChoice(state, 'settle_partial'))
                  }
                  className="btn-civic w-full rounded-xl border border-[#1E293B] bg-[#FACC15] px-3 py-2 text-left text-[#1E293B] hover:brightness-105"
                >
                  <div className="text-xs font-extrabold">
                    Accept Partial Settlement Out of Court
                  </div>
                  <div className="text-[10px] text-slate-800">
                    Quickly recovers ~55% and resolves the statement dispute.
                  </div>
                </button>
              </div>
            ) : isNpcDebtorSuit ? (
              <div className="space-y-1.5">
                <button
                  type="button"
                  data-testid="npc-debtor-seize-btn"
                  onClick={() =>
                    onUpdateState(resolveNpcDebtorCourtChoice(state, 'enforce_seizure'))
                  }
                  className="btn-civic w-full rounded-xl border border-[#15803D] bg-[#15803D] px-3 py-2 text-left text-white hover:brightness-105"
                >
                  <div className="text-xs font-extrabold">
                    Enforce Sheriff Seizure Against Debtor
                  </div>
                  <div className="text-[10px] text-emerald-100">
                    Recover full debt via Deputy Sheriff enforcement.
                  </div>
                </button>
                <button
                  type="button"
                  data-testid="npc-debtor-settle-btn"
                  onClick={() =>
                    onUpdateState(resolveNpcDebtorCourtChoice(state, 'accept_settlement'))
                  }
                  className="btn-civic w-full rounded-xl border border-[#1E293B] bg-[#FACC15] px-3 py-2 text-left text-[#1E293B] hover:brightness-105"
                >
                  <div className="text-xs font-extrabold">
                    Accept Reduced Settlement (~60%)
                  </div>
                  <div className="text-[10px] text-slate-800">
                    Preserves some goodwill and closes the court case.
                  </div>
                </button>
              </div>
            ) : (
              <div className="space-y-1.5">
                <button
                  type="button"
                  disabled={!canPayFull}
                  onClick={() =>
                    onUpdateState(resolveCourtSummonsChoice(state, modal.loanId, 'pay_full'))
                  }
                  className="btn-civic w-full rounded-xl border border-[#15803D] bg-[#15803D] px-3 py-2 text-left text-white hover:brightness-105 disabled:opacity-45"
                >
                  <div className="text-xs font-extrabold">
                    Pay in Full Now ({formatMoney(modal.amountDue)})
                  </div>
                  <div className="text-[10px] text-emerald-100">
                    {canPayFull
                      ? 'Clears debt, logs to Bank Statement & ends court case.'
                      : 'Insufficient bank balance to settle in full.'}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateState(resolveCourtSummonsChoice(state, modal.loanId, 'payment_plan'))
                  }
                  className="btn-civic w-full rounded-xl border border-[#1E293B] bg-[#FACC15] px-3 py-2 text-left text-[#1E293B] hover:brightness-105"
                >
                  <div className="text-xs font-extrabold">
                    Request Court Payment Plan / Extension
                  </div>
                  <div className="text-[10px] text-slate-800">
                    Strict deadline: {modal.extensionDeadlineYear} — missing it triggers seizure.
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateState(resolveCourtSummonsChoice(state, modal.loanId, 'ignore'))
                  }
                  className="btn-civic w-full rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-left text-rose-800 hover:bg-rose-100"
                >
                  <div className="text-xs font-extrabold">Ignore / Default</div>
                  <div className="text-[10px] text-rose-700">
                    Advances straight to Deputy Sheriff asset seizure order!
                  </div>
                </button>
              </div>
            )}
            {/* High-risk Perjury Option across all Court Summons hearings */}
            <button
              type="button"
              data-testid="court-perjury-lie-btn"
              onClick={() => {
                const res = resolveCourtPerjuryChoice(state);
                onUpdateState(res.state);
              }}
              className="btn-civic w-full rounded-xl border border-rose-500 bg-rose-950 px-3 py-2 text-left text-white hover:bg-rose-900"
            >
              <div className="text-xs font-extrabold text-[#FACC15]">
                Lie / Deny Everything (Perjury Risk)
              </div>
              <div className="text-[9.5px] text-rose-100">
                Gambling under oath: get away &amp; slash charges, OR get caught for Perjury, heavier fines &amp; longer prison time!
              </div>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (modal.type === 'sheriff_seizure') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Deputy Sheriff Asset Seizure"
        className="absolute inset-0 z-50 flex items-center justify-center bg-[#1E293B]/80 p-4 backdrop-blur-xs"
      >
        <div className="w-full max-w-sm overflow-hidden rounded-2xl border-2 border-rose-700 bg-[#FAFAF9] text-[#1E293B] shadow-2xl">
          <div className="flex items-start justify-between gap-2 bg-[#1E293B] px-4 py-3 text-white">
            <div className="min-w-0">
              <span className="text-[9.5px] font-extrabold tracking-widest text-[#FACC15] uppercase">
                Writ of Execution · {state.year}
              </span>
              <h2 className="font-display text-lg font-bold leading-tight">
                Deputy Sheriff Asset Seizure
              </h2>
            </div>
            <Gavel className="mt-0.5 h-5 w-5 shrink-0 text-[#FACC15]" />
          </div>
          <div className="space-y-3 p-4 max-h-[75dvh] overflow-y-auto thin-scroll">
            <CharacterSpeechCard
              kind="sheriff"
              seed="deputy_sheriff"
              mood="stern"
              speakerName="Deputy Sheriff"
              speakerRole="Enforcement Officer"
              quote={contextualQuote}
              tone="slate"
              compact
            />
            <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-1">
              <div className="text-xs font-extrabold text-[#1E293B]">{modal.loanLabel}</div>
              <div className="flex items-center justify-between text-[10.5px] font-bold">
                <span className="text-slate-600">Judgment + Sheriff Fees</span>
                <span className="font-mono-tabular text-rose-700">
                  {formatMoney(modal.judgmentTotal)}
                </span>
              </div>
              <div className="flex items-center justify-between text-[10.5px] font-bold">
                <span className="text-slate-600">Recovered via Seizure</span>
                <span className="font-mono-tabular text-[#15803D]">
                  {formatMoney(modal.recoveredTotal)}
                </span>
              </div>
              <div className="flex items-center justify-between text-[10.5px] font-bold">
                <span className="text-slate-600">Remaining Debt</span>
                <span className="font-mono-tabular text-[#1E293B]">
                  {formatMoney(modal.remainingBalance)}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-rose-200 bg-rose-50/80 p-2.5 space-y-1">
              <div className="text-[9.5px] font-extrabold uppercase tracking-wider text-rose-800">
                Seized Assets ({modal.seizedItems.length})
              </div>
              {modal.seizedItems.length === 0 ? (
                <div className="text-[11px] font-semibold text-rose-700">
                  No seizable assets were available to cover the judgment.
                </div>
              ) : (
                <ul className="space-y-0.5 text-[11px] font-bold text-rose-900">
                  {modal.seizedItems.map((item, idx) => (
                    <li key={`${item}_${idx}`}>• {item}</li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[10px] font-extrabold text-[#92400E]">
              Civic Scandal Hit: {modal.scandalPenaltyText}
            </div>

            <button
              type="button"
              onClick={() =>
                onUpdateState({ ...state, activeModal: { type: 'none' } })
              }
              className="btn-civic w-full rounded-xl border border-[#1E293B] bg-[#FACC15] px-3 py-2.5 text-xs font-extrabold text-[#1E293B] hover:brightness-105"
            >
              Acknowledge &amp; Continue
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (modal.type === 'primary_election_reminder') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Primary Election Reminder"
        className="absolute inset-0 z-50 flex items-center justify-center bg-[#1E293B]/75 p-4 backdrop-blur-xs"
      >
        <div className="w-full max-w-sm overflow-hidden rounded-2xl border-2 border-[#15803D] bg-[#FAFAF9] text-[#1E293B] shadow-2xl">
          <div className="flex items-start justify-between gap-2 bg-[#15803D] px-4 py-3 text-white">
            <div className="min-w-0">
              <span className="text-[9.5px] font-extrabold tracking-widest text-[#FACC15] uppercase">
                {state.playerPartyId} Internal Cycle · {state.year}
              </span>
              <h2 className="font-display text-lg font-bold leading-tight">
                Time for Primary Elections
              </h2>
            </div>
            <Vote className="mt-0.5 h-5 w-5 shrink-0 text-[#FACC15]" />
          </div>

          <div className="space-y-3 p-4">
            <div className="rounded-xl border border-[#FACC15] bg-amber-50/90 px-3 py-2">
              <div className="text-[9.5px] font-extrabold uppercase tracking-wider text-amber-800">
                Current Primary Status
              </div>
              <div className="mt-0.5 text-xs font-extrabold text-[#1E293B]">
                {modal.statusLabel}
              </div>
              <div className="mt-1 flex flex-wrap gap-1.5 text-[9.5px] font-bold">
                <span className="rounded bg-white px-1.5 py-0.5 text-[#15803D] border border-emerald-200">
                  Target General: {modal.targetGeneralYear}
                </span>
                {modal.isDefendingSeat && (
                  <span className="rounded bg-[#FACC15] px-1.5 py-0.5 text-[#1E293B]">
                    Defending Seat
                  </span>
                )}
                {modal.hasQueuedApplication && !modal.challengeTriggered && (
                  <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[#15803D]">
                    Application Queued
                  </span>
                )}
                {!modal.hasQueuedApplication && !modal.isDefendingSeat && (
                  <span className="rounded bg-slate-200 px-1.5 py-0.5 text-slate-700">
                    No Active Application
                  </span>
                )}
              </div>
            </div>

            <p className="text-[11.5px] leading-relaxed text-slate-700">
              {modal.detailText}
            </p>

            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  if (onGoToPrimaries) {
                    onGoToPrimaries();
                  } else {
                    onUpdateState({ ...state, activeModal: { type: 'none' } });
                  }
                }}
                className="btn-civic flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#1E293B] bg-[#FACC15] px-3 py-2.5 text-xs font-extrabold text-[#1E293B] hover:brightness-105"
              >
                <span>Go to Party HQ → Primaries</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateState({ ...state, activeModal: { type: 'none' } })
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (modal.type === 'general_election_next_year_reminder') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="General Elections Next Year Reminder"
        className="absolute inset-0 z-50 flex items-center justify-center bg-[#1E293B]/75 p-4 backdrop-blur-xs"
      >
        <div className="w-full max-w-sm overflow-hidden rounded-2xl border-2 border-[#FACC15] bg-[#FAFAF9] text-[#1E293B] shadow-2xl">
          <div className="flex items-start justify-between gap-2 bg-[#15803D] px-4 py-3 text-white">
            <div className="min-w-0">
              <span className="text-[9.5px] font-extrabold tracking-widest text-[#FACC15] uppercase">
                Countdown · 1 Year Remaining
              </span>
              <h2 className="font-display text-lg font-bold leading-tight">
                General Elections Are Next Year ({modal.electionYear})
              </h2>
            </div>
            <CalendarClock className="mt-0.5 h-5 w-5 shrink-0 text-[#FACC15]" />
          </div>

          <div className="space-y-3 p-4">
            <div className="rounded-xl border border-emerald-200 bg-white p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-slate-500">
                  Ballot Status
                </span>
                <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[9px] font-extrabold text-[#15803D] uppercase">
                  {state.playerPartyId}
                </span>
              </div>
              <div className="text-xs font-extrabold text-[#1E293B]">
                {modal.statusLabel}
              </div>
              {modal.areaName && (
                <div className="text-[10.5px] font-semibold text-slate-600">
                  Area: {modal.areaName}
                </div>
              )}
              {modal.contestedTier !== null && modal.playerSupportPct !== null && (
                <div className="space-y-1 pt-0.5">
                  <div className="flex items-center justify-between text-[10.5px] font-extrabold">
                    <span className="text-slate-600">Your Current Standing</span>
                    <span className="font-mono-tabular text-[#15803D]">
                      {modal.playerSupportPct}%
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-[#15803D] transition-all duration-300"
                      style={{ width: `${Math.min(100, modal.playerSupportPct)}%` }}
                    />
                  </div>
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 text-[10px] font-bold text-slate-600">
                <span>Funds: {formatMoney(state.bankBalance)}</span>
                <span>Followers: {state.following.toLocaleString('en-US')}</span>
              </div>
            </div>

            <p className="text-[11.5px] leading-relaxed text-slate-700">
              {modal.detailText}
            </p>

            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  if (onGoToCampaignTerritory) {
                    onGoToCampaignTerritory();
                  } else {
                    onUpdateState({ ...state, activeModal: { type: 'none' } });
                  }
                }}
                className="btn-civic flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#1E293B] bg-[#FACC15] px-3 py-2.5 text-xs font-extrabold text-[#1E293B] hover:brightness-105"
              >
                <Megaphone className="h-3.5 w-3.5" />
                <span>Open Campaign / Territory</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateState({ ...state, activeModal: { type: 'none' } })
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (modal.type === 'general_election_ballot') {
    const tierLabel =
      modal.contestedTier === 'vdc'
        ? 'VDC Member'
        : modal.contestedTier === 'councillor'
        ? 'Ward Councillor'
        : 'Member of Parliament (MP)';
    const sortedRows = [...modal.standings].sort(
      (a, b) => b.supportPct - a.supportPct || (a.isPlayer ? -1 : 1)
    );
    const canAffordRig = state.bankBalance >= modal.rigCost;

    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="General Election Day Ballot"
        className="absolute inset-0 z-50 flex items-center justify-center bg-[#1E293B]/75 p-4 backdrop-blur-xs"
      >
        <div className="w-full max-w-sm rounded-2xl border-2 border-[#15803D] bg-[#FAFAF9] p-4 text-[#1E293B] shadow-2xl space-y-3 max-h-[90dvh] overflow-y-auto thin-scroll">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[10px] font-extrabold tracking-widest text-[#15803D] uppercase">
                Election Day Ballot · {state.year}
              </span>
              <h2 className="font-display text-lg font-bold text-[#1E293B]">
                {tierLabel}
              </h2>
              <div className="text-[10.5px] font-semibold text-slate-600">
                {modal.areaName} · Pop {modal.areaPopulation.toLocaleString('en-US')}
              </div>
            </div>
            <Vote className="h-5 w-5 text-[#15803D] shrink-0" />
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-2.5 space-y-1.5">
            <div className="flex items-center justify-between text-[9.5px] font-extrabold uppercase tracking-wider text-slate-500">
              <span>Exact Ballot Standings</span>
              <span className="text-[#15803D]">Highest % Wins</span>
            </div>
            {sortedRows.map((row, idx) => {
              const badgeColor =
                PARTY_BADGE_COLORS[row.partyId as keyof typeof PARTY_BADGE_COLORS] ?? '#475569';
              const isLeader = idx === 0;
              return (
                <div
                  key={row.id}
                  className={`rounded-lg border px-2 py-1.5 text-[10.5px] ${
                    row.isPlayer
                      ? 'border-[#15803D] bg-emerald-50/80 ring-1 ring-[#15803D]/25'
                      : 'border-slate-200 bg-[#FAFAF9]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-mono-tabular text-[9px] font-extrabold text-slate-500">
                        #{idx + 1}
                      </span>
                      <span
                        className="shrink-0 rounded px-1.5 py-0.5 text-[8.5px] font-extrabold text-white"
                        style={{ backgroundColor: badgeColor }}
                      >
                        {row.partyId}
                      </span>
                      <span className="truncate font-extrabold text-[#1E293B]">
                        {row.name}
                        {row.isPlayer ? ' (You)' : ''}
                      </span>
                      {isLeader && (
                        <span className="shrink-0 rounded bg-[#FACC15] px-1 py-0 text-[8px] font-extrabold text-[#1E293B] uppercase">
                          Lead
                        </span>
                      )}
                    </div>
                    <span className="shrink-0 font-mono-tabular text-[10.5px] font-extrabold text-[#15803D]">
                      {row.supportPct}%
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.min(100, row.supportPct)}%`,
                        backgroundColor: row.isPlayer ? '#15803D' : badgeColor,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() =>
                onUpdateState(resolveGeneralElectionBallotChoice(state, 'fair'))
              }
              className="btn-civic w-full rounded-xl border-2 border-[#15803D] bg-[#15803D] p-2.5 text-left text-white hover:brightness-105"
            >
              <div className="text-xs font-extrabold">
                Contest Normally (Fair Vote)
              </div>
              <div className="text-[10.5px] text-emerald-100">
                Runs the count using the exact % standings shown above · +3% Integrity
              </div>
            </button>

            <button
              type="button"
              disabled={!canAffordRig}
              onClick={() =>
                onUpdateState(resolveGeneralElectionBallotChoice(state, 'rig'))
              }
              className="btn-civic w-full rounded-xl border-2 border-rose-500 bg-rose-50 p-2.5 text-left text-[#1E293B] hover:bg-rose-100 disabled:opacity-45"
            >
              <div className="text-xs font-extrabold text-rose-700">
                Attempt to Rig Election (High Risk)
              </div>
              <div className="text-[10.5px] text-slate-700">
                Cost: {formatMoney(modal.rigCost)} &amp; -{modal.rigInfluenceCost} Infl · +{modal.rigBoostPct}% secret boost ·{' '}
                <strong className="text-rose-700">{modal.rigRiskPct}% caught risk</strong> (DQ, lost office, party expulsion, criminal record &amp; fine)
              </div>
              {!canAffordRig && (
                <div className="mt-1 text-[10px] font-bold text-rose-700">
                  Insufficient personal bank balance ({formatMoney(state.bankBalance)}).
                </div>
              )}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (modal.type === 'general_election_tally') {
    const { tally } = modal;
    const revealedDistricts = tally.districtResults.slice(
      0,
      tally.revealedDistrictCount
    );
    const runningTotals: Record<PartyId, number> = {
      BDP: 0,
      BNF: 0,
      BCP: 0,
      AP: 0,
      IND: 0,
      CUSTOM: 0,
    };
    revealedDistricts.forEach((d) => {
      (Object.entries(d.partySplit) as [PartyId, number][]).forEach(([pid, count]) => {
        runningTotals[pid] = (runningTotals[pid] ?? 0) + (count ?? 0);
      });
    });

    if (tally.finalized) {
      (Object.entries(tally.speciallyElectedSplit) as [PartyId, number][]).forEach(
        ([pid, count]) => {
          runningTotals[pid] = (runningTotals[pid] ?? 0) + (count ?? 0);
        }
      );
    }

    const displayTotals = tally.finalized ? tally.finalSeats : runningTotals;
    const displaySum = (Object.values(displayTotals) as number[]).reduce(
      (a, b) => a + b,
      0
    );

    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="National General Election Night Tally"
        className="absolute inset-0 z-50 flex items-center justify-center bg-[#1E293B]/75 p-4 backdrop-blur-xs"
      >
        <div className="w-full max-w-sm rounded-2xl border-2 border-[#EAB308] bg-[#FAFAF9] p-4 text-[#1E293B] shadow-2xl space-y-3 max-h-[90dvh] overflow-y-auto thin-scroll">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[10px] font-extrabold tracking-widest text-[#15803D] uppercase">
                {tally.year} National Assembly Election (8-Yr Cycle)
              </span>
              <h2 className="font-display text-lg font-bold text-[#1E293B]">
                Live Election Night Tally
              </h2>
            </div>
            <Vote className="h-5 w-5 text-[#15803D] shrink-0" />
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-2.5 space-y-2">
            <div className="flex items-center justify-between text-[10px] font-bold text-slate-600">
              <span>
                {tally.finalized
                  ? `${tally.totalSeats}/${tally.totalSeats} Declared (61 + 6 Spec. Elected)`
                  : `Counted ${displaySum}/${tally.electedTotal} Elected Seats`}
              </span>
              <span className="text-[#15803D]">Majority: {tally.majorityThreshold}</span>
            </div>

            <div className="flex h-3.5 w-full overflow-hidden rounded-full border border-slate-200 bg-slate-100">
              {(['BDP', 'BNF', 'BCP', 'AP', 'IND', 'CUSTOM'] as PartyId[]).map((pid) => {
                const s = displayTotals[pid] ?? 0;
                if (s <= 0) return null;
                return (
                  <div
                    key={pid}
                    style={{
                      width: `${(s / tally.totalSeats) * 100}%`,
                      backgroundColor: getPartyColorHex(pid, state.customParty),
                    }}
                    title={`${getPartyShort(pid, state.customParty)}: ${s}`}
                  />
                );
              })}
            </div>

            <div className="flex flex-wrap gap-x-2.5 gap-y-1 text-[10px] font-extrabold tabular-nums">
              {(['BDP', 'BNF', 'BCP', 'AP', 'IND', 'CUSTOM'] as PartyId[]).map((pid) => {
                const s = displayTotals[pid] ?? 0;
                if (s <= 0 && !tally.finalized) return null;
                if (s <= 0 && pid === 'CUSTOM' && !state.customParty) return null;
                return (
                  <span key={pid} className="inline-flex items-center gap-1">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: getPartyColorHex(pid, state.customParty) }}
                    />
                    {getPartyShort(pid, state.customParty)}: {s}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5 max-h-44 overflow-y-auto thin-scroll pr-0.5">
            {revealedDistricts.map((d) => (
              <div
                key={d.districtId}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[10.5px]"
              >
                <div className="min-w-0">
                  <div className="font-extrabold text-[#1E293B] truncate">
                    {d.districtName} ({d.seats} seats)
                  </div>
                  <div className="text-[9.5px] text-slate-500">
                    {(Object.entries(d.partySplit) as [PartyId, number][])
                      .map(([p, c]) => `${getPartyShort(p, state.customParty)} ${c}`)
                      .join(' · ')}
                  </div>
                </div>
                <span
                  className="shrink-0 rounded px-1.5 py-0.5 text-[9.5px] font-extrabold text-white"
                  style={{ backgroundColor: getPartyColorHex(d.winnerPartyId, state.customParty) }}
                >
                  {getPartyShort(d.winnerPartyId, state.customParty)} Won
                </span>
              </div>
            ))}
          </div>

          {tally.finalized ? (
            <div className="space-y-2.5">
              {tally.playerBecamePresident && (
                <div
                  data-testid="majority-victory-president-banner"
                  className="rounded-xl border-2 border-[#FACC15] bg-gradient-to-r from-[#15803D] to-[#166534] p-3 text-white shadow-md space-y-1"
                >
                  <div className="flex items-center gap-1.5 text-[10px] font-extrabold tracking-widest text-[#FACC15] uppercase">
                    <Crown className="h-4 w-4 shrink-0" />
                    <span>{tally.hungParliament ? 'Plurality Victory' : 'Majority Victory'}</span>
                  </div>
                  <p className="text-[11.5px] font-extrabold leading-snug">
                    {tally.hungParliament ? 'PLURALITY VICTORY' : 'MAJORITY VICTORY'} — As leader of{' '}
                    {getPartyName(tally.rulingPartyId, state.customParty)} (
                    {tally.finalSeats[tally.rulingPartyId]}/{tally.totalSeats} seats), you have
                    been elected President of Botswana!
                  </p>
                </div>
              )}

              <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-2.5 text-[11px] space-y-1">
                <div className="font-extrabold text-[#15803D] flex items-center gap-1.5">
                  <Crown className="h-3.5 w-3.5" />
                  <span>
                    Ruling Party: {getPartyShort(tally.rulingPartyId, state.customParty)} (
                    {tally.finalSeats[tally.rulingPartyId]}/{tally.totalSeats})
                  </span>
                </div>
                <div className="text-slate-700">
                  President: <strong>{tally.presidentName}</strong>
                  {tally.playerBecamePresident && (
                    <span className="ml-1 rounded bg-[#FACC15] px-1 py-0 text-[9px] font-extrabold text-[#1E293B]">
                      You
                    </span>
                  )}
                </div>
                <div className="text-slate-700">
                  Vice President:{' '}
                  {tally.vicePresidentName ? (
                    <>
                      <strong>{tally.vicePresidentName}</strong>
                      {tally.playerBecameVicePresident && (
                        <span className="ml-1 rounded bg-[#FACC15] px-1 py-0 text-[9px] font-extrabold text-[#1E293B]">
                          You
                        </span>
                      )}
                    </>
                  ) : (
                    <span className="italic text-amber-800">Vacant (Appoint in Party HQ)</span>
                  )}
                </div>
                <div className="text-slate-700">
                  Official Opposition:{' '}
                  <strong>
                    {getPartyShort(tally.officialOppositionPartyId, state.customParty)} (
                    {tally.finalSeats[tally.officialOppositionPartyId]})
                  </strong>{' '}
                  · Leader of the Opposition: <strong>{tally.leaderOfOppositionName}</strong>
                  {tally.playerBecameOppositionLeader && (
                    <span className="ml-1 rounded bg-blue-600 px-1 py-0 text-[9px] font-extrabold text-white">
                      You
                    </span>
                  )}
                </div>
                <div className="text-[10px] text-slate-600 pt-0.5">
                  Specially Elected MPs (6):{' '}
                  {(Object.entries(tally.speciallyElectedSplit) as [PartyId, number][])
                    .map(([p, c]) => `${getPartyShort(p, state.customParty)} +${c}`)
                    .join(' · ')}
                </div>
              </div>

              {tally.playerPerformance && (
                <ElectionPerformanceCard performance={tally.playerPerformance} />
              )}

              <button
                type="button"
                onClick={() =>
                  onUpdateState(finalizeGeneralElectionTally(state, tally))
                }
                className="btn-civic w-full rounded-xl border border-[#1E293B] bg-[#FACC15] py-2.5 text-xs font-extrabold text-[#1E293B] hover:brightness-105 min-h-[44px]"
              >
                Confirm National Election Results
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  onUpdateState({
                    ...state,
                    activeModal: {
                      type: 'general_election_tally',
                      tally: stepRevealElectionTally(tally, false),
                    },
                  })
                }
                className="btn-civic rounded-xl border border-[#15803D] bg-emerald-50 py-2.5 text-xs font-extrabold text-[#15803D] hover:bg-emerald-100 min-h-[44px]"
              >
                Next District ({tally.revealedDistrictCount}/{tally.districtResults.length})
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateState({
                    ...state,
                    activeModal: {
                      type: 'general_election_tally',
                      tally: stepRevealElectionTally(tally, true),
                    },
                  })
                }
                className="btn-civic rounded-xl border border-[#1E293B] bg-[#FACC15] py-2.5 text-xs font-extrabold text-[#1E293B] hover:brightness-105 min-h-[44px]"
              >
                Reveal Full Verdict
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (modal.type === 'protest_crisis') {
    const { crisis } = modal;
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Street Protest Crisis"
        className="absolute inset-0 z-50 flex items-center justify-center bg-[#1E293B]/75 p-4 backdrop-blur-xs"
      >
        <div className="w-full max-w-sm rounded-2xl border-2 border-rose-500 bg-[#FAFAF9] p-4 text-[#1E293B] shadow-2xl space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[10px] font-extrabold tracking-widest text-rose-700 uppercase">
                Public Order &amp; Crowd Control
              </span>
              <h2 className="font-display text-lg font-bold text-[#1E293B]">
                {crisis.title}
              </h2>
            </div>
            <Megaphone className="h-5 w-5 text-rose-600 shrink-0" />
          </div>

          <div className="rounded-xl border border-rose-200 bg-rose-50/75 p-2.5 text-xs space-y-1">
            <div className="font-bold text-rose-900">
              {crisis.location} · Intensity {crisis.intensity}%
            </div>
            <p className="text-slate-700 leading-relaxed">{crisis.reason}</p>
            <div className="text-[10.5px] font-bold text-[#92400E]">
              Demands: {crisis.demands}
            </div>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() =>
                onUpdateState(resolveProtestCrisis(state, crisis, 'dialogue'))
              }
              className="btn-civic w-full rounded-xl border border-[#15803D] bg-emerald-50 p-2.5 text-left hover:bg-emerald-100 min-h-[46px]"
            >
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#15803D]">
                <Users className="h-3.5 w-3.5" />
                <span>Negotiate Dialogue &amp; Concessions (-$90M Treasury)</span>
              </div>
              <div className="text-[10.5px] text-slate-600">
                +6% Approval · +7% Opp Trust · Peaceful settlement
              </div>
            </button>

            <button
              type="button"
              onClick={() =>
                onUpdateState(resolveProtestCrisis(state, crisis, 'riot_police'))
              }
              className="btn-civic w-full rounded-xl border border-amber-400 bg-amber-50 p-2.5 text-left hover:bg-amber-100 min-h-[46px]"
            >
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#92400E]">
                <ShieldAlert className="h-3.5 w-3.5" />
                <span>Deploy Riot Police &amp; Tear Gas</span>
              </div>
              <div className="text-[10.5px] text-slate-600">
                No Treasury cost · -7% to -12% Approval · Human rights backlash risk
              </div>
            </button>

            <button
              type="button"
              onClick={() =>
                onUpdateState(resolveProtestCrisis(state, crisis, 'curfew'))
              }
              className="btn-civic w-full rounded-xl border border-rose-400 bg-rose-50 p-2.5 text-left hover:bg-rose-100 min-h-[46px]"
            >
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-rose-700">
                <AlertTriangle className="h-3.5 w-3.5" />
                <span>Declare Curfew &amp; State of Emergency</span>
              </div>
              <div className="text-[10.5px] text-rose-700">
                -14% Approval · -18% Opp Trust · High Sanctions &amp; GDP risk
              </div>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (modal.type === 'political_scandal') {
    const { scandal } = modal;
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Breaking Political Scandal"
        className="absolute inset-0 z-50 flex items-center justify-center bg-[#1E293B]/75 p-4 backdrop-blur-xs"
      >
        <div className="w-full max-w-sm rounded-2xl border-2 border-rose-500 bg-[#FAFAF9] p-4 text-[#1E293B] shadow-2xl space-y-3 max-h-[88dvh] overflow-y-auto thin-scroll">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[10px] font-extrabold tracking-widest text-rose-700 uppercase">
                Breaking Press Expose · {scandal.outlet}
              </span>
              <h2 className="font-display text-lg font-bold text-[#1E293B]">
                {scandal.title}
              </h2>
            </div>
            <Newspaper className="h-5 w-5 text-rose-600 shrink-0" />
          </div>

          <div className="rounded-xl border border-amber-300 bg-amber-50/75 p-2.5 space-y-1">
            <div className="text-xs font-extrabold text-[#1E293B]">
              &ldquo;{scandal.headline}&rdquo;
            </div>
            <p className="text-[11px] leading-relaxed text-slate-700">
              {scandal.detail}
            </p>
          </div>

          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() =>
                onUpdateState(resolvePoliticalScandal(state, scandal, 'apologize'))
              }
              className="btn-civic w-full rounded-xl border border-[#15803D] bg-emerald-50 p-2.5 text-left hover:bg-emerald-100"
            >
              <div className="text-xs font-extrabold text-[#15803D]">
                Apologize Publicly &amp; Own Up
              </div>
              <div className="text-[10px] text-slate-600">
                -5% Approval · +3% Integrity · Disarms prolonged press fallout
              </div>
            </button>

            <button
              type="button"
              onClick={() =>
                onUpdateState(resolvePoliticalScandal(state, scandal, 'deny_blame'))
              }
              className="btn-civic w-full rounded-xl border border-slate-200 bg-white p-2.5 text-left hover:border-amber-400"
            >
              <div className="text-xs font-extrabold text-[#1E293B]">
                Deny &amp; Blame Opposition Smear
              </div>
              <div className="text-[10px] text-slate-600">
                48% chance story dies (-4% Appr) · 52% receipts drop (-13% Appr)
              </div>
            </button>

            <button
              type="button"
              disabled={state.bankBalance < scandal.bribeEditorCost}
              onClick={() =>
                onUpdateState(resolvePoliticalScandal(state, scandal, 'bribe_editor'))
              }
              className="btn-civic w-full rounded-xl border border-amber-300 bg-amber-50 p-2.5 text-left hover:bg-amber-100 disabled:opacity-45"
            >
              <div className="text-xs font-extrabold text-[#92400E]">
                Bribe Editor to Kill Print ({formatMoney(scandal.bribeEditorCost)})
              </div>
              <div className="text-[10px] text-slate-600">
                75% buried cleanly (+8 Heat) · 25% editor leaks envelope (+1 Indictment!)
              </div>
            </button>

            <button
              type="button"
              onClick={() =>
                onUpdateState(resolvePoliticalScandal(state, scandal, 'fire_scapegoat'))
              }
              className="btn-civic w-full rounded-xl border border-rose-200 bg-rose-50/70 p-2.5 text-left hover:bg-rose-100"
            >
              <div className="text-xs font-extrabold text-rose-700">
                Fire Junior Aide as Scapegoat
              </div>
              <div className="text-[10px] text-slate-600">
                -6% Approval · -7% Party Backing · Protects seat but insiders grumble
              </div>
            </button>

            <button
              type="button"
              onClick={() =>
                onUpdateState(resolvePoliticalScandal(state, scandal, 'sue_defamation'))
              }
              className="btn-civic w-full rounded-xl border border-blue-200 bg-blue-50/70 p-2.5 text-left hover:bg-blue-100"
            >
              <div className="text-xs font-extrabold text-[#2563EB]">
                Sue Outlet for Defamation (P10,000 Legal Fee)
              </div>
              <div className="text-[10px] text-slate-600">
                Win = Front-page retraction (+4% Appr) · Lose = Court humiliation (-10%)
              </div>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
};
