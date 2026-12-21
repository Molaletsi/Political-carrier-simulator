import { pickDialogueForState } from '../data/characterDialogues';
import type { GameState, LawyerTier } from '../types/game';
import { clamp, formatMoney, makeLog, type Rng } from './engine';
import { logBankTransaction } from './loanUnderwriting';

export interface LawyerTierSpec {
  id: Exclude<LawyerTier, 'none'>;
  label: string;
  fee: number;
  winBoostPct: number;
  fineDiscountPct: number;
  perjuryReductionPct: number;
  summary: string;
}

export const LAWYER_TIERS: Record<Exclude<LawyerTier, 'none'>, LawyerTierSpec> = {
  junior: {
    id: 'junior',
    label: 'Public / Junior Lawyer',
    fee: 4500,
    winBoostPct: 22,
    fineDiscountPct: 25,
    perjuryReductionPct: 12,
    summary: '+22% defense odds · 25% lower fines · -12% perjury catch risk',
  },
  senior: {
    id: 'senior',
    label: 'Senior / Top Advocate',
    fee: 22000,
    winBoostPct: 52,
    fineDiscountPct: 50,
    perjuryReductionPct: 28,
    summary: '+52% defense odds · 50% lower fines · -28% perjury catch risk',
  },
};

export function getLawyerSpec(tier?: LawyerTier | null): LawyerTierSpec | null {
  if (!tier || tier === 'none') return null;
  return LAWYER_TIERS[tier] ?? null;
}

export function hireLawyerForCourtCase(
  state: GameState,
  tier: Exclude<LawyerTier, 'none'>
): { state: GameState; ok: boolean; message: string } {
  if (state.activeModal.type !== 'court_summons') {
    return { state, ok: false, message: 'No active court case to hire a lawyer for.' };
  }
  const currentTier = state.activeModal.lawyerTier ?? state.activeLawyerTier ?? 'none';
  if (currentTier === tier) {
    return { state, ok: false, message: `${LAWYER_TIERS[tier].label} is already retained for this case.` };
  }
  if (currentTier === 'senior' && tier === 'junior') {
    return { state, ok: false, message: 'You already retained a Senior Advocate for this case.' };
  }

  const spec = LAWYER_TIERS[tier];
  const upgradeCredit = currentTier === 'junior' && tier === 'senior' ? LAWYER_TIERS.junior.fee : 0;
  const cost = Math.max(0, spec.fee - upgradeCredit);

  if (state.bankBalance < cost) {
    return {
      state,
      ok: false,
      message: `Need ${formatMoney(cost)} in your bank account to retain ${spec.label}.`,
    };
  }

  const working = logBankTransaction(
    state,
    cost,
    'outflow',
    'legal_fees',
    `Retained ${spec.label} (${state.activeModal.chargeTitle ?? state.activeModal.loanLabel})`
  );

  const nextState: GameState = {
    ...working,
    activeLawyerTier: tier,
    activeModal: {
      ...state.activeModal,
      lawyerTier: tier,
    },
    logs: [
      makeLog(
        state.age,
        state.year,
        'finance',
        `Hired ${spec.label}`,
        `Paid ${formatMoney(cost)} legal retainer (${spec.summary}).`
      ),
      ...working.logs,
    ].slice(0, 80),
  };

  return {
    state: nextState,
    ok: true,
    message: `${spec.label} retained (-${formatMoney(cost)}). ${spec.summary}.`,
  };
}

export function resolveAssaultArrestCall(
  state: GameState,
  action: 'pay_bail' | 'go_to_court',
  rng: Rng = Math.random
): GameState {
  if (state.activeModal.type !== 'incoming_call') return state;
  const call = state.activeModal.call;
  const bailAmount = Math.max(1500, call.amountOwed || 3500);
  const victimName = call.complainantName ?? call.callerName;

  if (action === 'pay_bail') {
    if (state.bankBalance < bailAmount) {
      // Cannot afford bail -> routed directly to Magistrate Court
      return resolveAssaultArrestCall(state, 'go_to_court', rng);
    }
    const working = logBankTransaction(
      state,
      bailAmount,
      'outflow',
      'legal_fees',
      `Police Station Bail (Assault Complaint: ${victimName})`
    );
    return {
      ...working,
      activeModal: { type: 'none' },
      crimeHeat: clamp((state.crimeHeat ?? 0) - 6),
      stats: {
        ...working.stats,
        approval: clamp(working.stats.approval - 3),
      },
      phoneCallLog: [
        {
          id: `call_bail_${state.year}_${Math.random().toString(36).slice(2, 7)}`,
          contactId: call.contactId,
          callerName: 'Botswana Police Service',
          phoneNumber: call.phoneNumber ?? '999',
          direction: 'incoming' as const,
          summary: `Paid ${formatMoney(bailAmount)} Police Bail over assault report by ${victimName}.`,
          year: state.year,
          timestamp: `Yr ${state.year}`,
          isScandalOrDebt: true,
        },
        ...(working.phoneCallLog ?? []),
      ].slice(0, 50),
      logs: [
        makeLog(
          state.age,
          state.year,
          'scandal',
          'Paid Police Assault Bail',
          `Released on ${formatMoney(bailAmount)} station bail after assaulting ${victimName}. Avoid further violence.`
        ),
        ...working.logs,
      ].slice(0, 80),
    };
  }

  // Appear in Magistrate Court
  const legalFees = Math.round(bailAmount * 0.6);
  const evidenceStrength = clamp(56 + Math.round(rng() * 28), 35, 92);
  return {
    ...state,
    activeLawyerTier: 'none',
    activeModal: {
      type: 'court_summons',
      summonsKind: 'assault',
      chargeTitle: 'Common Assault & Public Order Breach',
      complainantName: victimName,
      loanId: call.loanId,
      loanLabel: `State vs ${state.playerName} (Assault: ${victimName})`,
      amountDue: bailAmount,
      legalFees,
      extensionDeadlineYear: state.year,
      lawyerTier: 'none',
      evidenceStrength,
      basePrisonYears: 1,
      seizureRiskText: `Complainant ${victimName} filed a sworn assault report with witness statements. Hire a lawyer, plead guilty & pay the fine, contest in court, or risk perjury by lying under oath.`,
    },
  };
}

export function resolveAssaultCourtChoice(
  state: GameState,
  choice: 'plead_guilty_pay' | 'contest_defend',
  rng: Rng = Math.random
): GameState {
  if (state.activeModal.type !== 'court_summons' || state.activeModal.summonsKind !== 'assault') {
    return state;
  }
  const modal = state.activeModal;
  const lawyer = getLawyerSpec(modal.lawyerTier ?? state.activeLawyerTier);
  const discountMult = lawyer ? 1 - lawyer.fineDiscountPct / 100 : 1;
  const complainant = modal.complainantName ?? 'Complainant';

  if (choice === 'plead_guilty_pay') {
    const baseTotal = Math.max(2000, modal.amountDue + modal.legalFees);
    const fineTotal = Math.round(baseTotal * discountMult);
    const payable = Math.min(state.bankBalance, fineTotal);
    const working = payable > 0
      ? logBankTransaction(
          state,
          payable,
          'outflow',
          'legal_fees',
          `Assault Court Fine & Settlement (${complainant})`
        )
      : state;
    const lawyerDlg = lawyer ? pickDialogueForState(working, 'judge', 'lawyer_win', rng) : null;
    const unpaidShortfall = fineTotal - payable;
    return {
      ...working,
      activeLawyerTier: 'none',
      spokenDialogueHistory: lawyerDlg?.spokenDialogueHistory ?? working.spokenDialogueHistory,
      activeModal: { type: 'none' },
      stats: {
        ...working.stats,
        approval: clamp(working.stats.approval - (lawyer ? 4 : 7)),
        integrity: clamp(working.stats.integrity - 6),
      },
      inPrisonYears: unpaidShortfall > 1500 ? Math.max(working.inPrisonYears, 1) : working.inPrisonYears,
      criminalRecord:
        unpaidShortfall > 1500
          ? [...new Set([...working.criminalRecord, 'Common Assault Conviction'])]
          : working.criminalRecord,
      logs: [
        makeLog(
          state.age,
          state.year,
          'scandal',
          `Assault Hearing Settled (${formatMoney(payable)})`,
          `${lawyerDlg ? `"${lawyerDlg.text}" ` : ''}Paid fine in State vs ${state.playerName}${unpaidShortfall > 1500 ? ' (shortfall triggered 1 yr detention!)' : ''}.`
        ),
        ...working.logs,
      ].slice(0, 80),
    };
  }

  // Contest & Defend honestly
  const winOdds = clamp(24 + (lawyer?.winBoostPct ?? 0) + (state.stats.integrity >= 65 ? 8 : 0), 15, 86);
  const won = rng() * 100 < winOdds;
  if (won) {
    const lawyerDlg = pickDialogueForState(state, 'judge', 'lawyer_win', rng);
    return {
      ...state,
      activeLawyerTier: 'none',
      spokenDialogueHistory: lawyerDlg.spokenDialogueHistory,
      activeModal: { type: 'none' },
      crimeHeat: clamp((state.crimeHeat ?? 0) - 10),
      logs: [
        makeLog(
          state.age,
          state.year,
          'career',
          `Assault Charge Dismissed!`,
          `"${lawyerDlg.text}" (${complainant}'s suit tossed out; ${lawyer ? lawyer.label : 'self-representation'} prevailed.)`
        ),
        ...state.logs,
      ].slice(0, 80),
    };
  }

  // Lost honest defense -> Conviction + fine + possible short sentence
  const fineTotal = Math.round((modal.amountDue + modal.legalFees * 1.4) * discountMult);
  const payable = Math.min(state.bankBalance, fineTotal);
  const working = payable > 0
    ? logBankTransaction(
        state,
        payable,
        'outflow',
        'legal_fees',
        `Assault Conviction Fine (${complainant})`
      )
    : state;
  const prisonYears = lawyer?.id === 'senior' ? 0 : 1;
  return {
    ...working,
    activeLawyerTier: 'none',
    activeModal: { type: 'none' },
    inPrisonYears: Math.max(working.inPrisonYears, prisonYears),
    criminalRecord: [...new Set([...working.criminalRecord, 'Common Assault Conviction'])],
    stats: {
      ...working.stats,
      approval: clamp(working.stats.approval - 9),
      integrity: clamp(working.stats.integrity - 8),
    },
    chronicleArticles: [
      {
        id: `chr_assault_${state.year}_${Math.random().toString(36).slice(2, 7)}`,
        year: state.year,
        editionNumber: Math.max(1, state.year - 2025),
        section: 'scandal' as const,
        kicker: 'MAGISTRATE COURT',
        headline: `${state.playerName} Convicted of Common Assault After ${complainant} Brawl`,
        body: `Court fined ${state.playerName} ${formatMoney(fineTotal)}${prisonYears > 0 ? ` and ordered ${prisonYears} year behind bars` : ''}.`,
        isPlayerStory: true,
        isLead: true,
      },
      ...(working.chronicleArticles ?? []),
    ].slice(0, 64),
    unreadChronicle: (working.unreadChronicle ?? 0) + 1,
    logs: [
      makeLog(
        state.age,
        state.year,
        'scandal',
        `CONVICTED: Common Assault`,
        `Lost defense against ${complainant}. Fined ${formatMoney(payable)}${prisonYears > 0 ? `, sentenced to ${prisonYears} yr prison` : ''}.`
      ),
      ...working.logs,
    ].slice(0, 80),
  };
}

/**
 * High-risk "Lie / Deny Everything" courtroom choice available on ALL court_summons disputes.
 * - Catch odds scale with evidence strength, prior criminal record, and lawyer quality.
 * - Escape: charges dismissed or sharply reduced with skeptical judge line.
 * - Caught: Perjury / Contempt conviction, doubled prison time (min +2 yrs), heavier fine, scandal & roast!
 */
export function resolveCourtPerjuryChoice(
  state: GameState,
  rng: Rng = Math.random
): { state: GameState; caught: boolean; judgeLine: string } {
  if (state.activeModal.type !== 'court_summons') {
    return { state, caught: false, judgeLine: '' };
  }
  const modal = state.activeModal;
  const lawyer = getLawyerSpec(modal.lawyerTier ?? state.activeLawyerTier);
  const evidence =
    modal.evidenceStrength ??
    (modal.summonsKind === 'cyber_harassment'
      ? 72
      : modal.summonsKind === 'assault'
      ? 68
      : modal.summonsKind === 'client_scam'
      ? 64
      : modal.summonsKind === 'debt'
      ? 62
      : 54);
  const recordSuspicion = Math.min(20, (state.criminalRecord?.length ?? 0) * 5);
  const catchChance = clamp(
    evidence + recordSuspicion - (lawyer?.perjuryReductionPct ?? 0),
    18,
    92
  );
  const caught = rng() * 100 < catchChance;

  if (!caught) {
    const dlg = pickDialogueForState(state, 'judge', 'perjury_escape', rng);
    const reducedSettlement = Math.round(
      Math.max(0, (modal.legalFees ?? 0) * (lawyer ? 0.2 : 0.45))
    );
    const paid = Math.min(state.bankBalance, reducedSettlement);
    const working = paid > 0
      ? logBankTransaction(
          state,
          paid,
          'outflow',
          'legal_fees',
          `Reduced Court Costs After Contested Hearing (${modal.loanLabel})`
        )
      : state;
    const nextState: GameState = {
      ...working,
      activeLawyerTier: 'none',
      spokenDialogueHistory: dlg.spokenDialogueHistory,
      activeModal: {
        type: 'phone_text_message',
        message: {
          loanId: modal.loanId ?? `judge_esc_${state.year}`,
          senderKind: 'ally',
          senderName: 'Presiding Magistrate (Bench Notice)',
          senderBadge: 'Magistrate Court · Skeptical Dismissal',
          timestamp: `Yr ${state.year} · Courtroom 2`,
          amountOwed: 0,
          dueYear: state.year,
          messageText: dlg.text,
          extensionAllowed: false,
        },
      },
      logs: [
        makeLog(
          state.age,
          state.year,
          'career',
          `Got Away With Lying in Court!`,
          `Judge: "${dlg.text}" Charges over "${modal.loanLabel}" dismissed/slashed (${Math.round(catchChance)}% perjury risk dodged).`
        ),
        ...working.logs,
      ].slice(0, 80),
    };
    return { state: nextState, caught: false, judgeLine: dlg.text };
  }

  // Caught lying under oath -> Perjury / Contempt of Court!
  const dlg = pickDialogueForState(state, 'judge', 'perjury_caught', rng);
  const basePrison = Math.max(1, modal.basePrisonYears ?? (modal.summonsKind === 'assault' ? 1 : 0));
  const extraPrisonYears = Math.max(2, basePrison * 2);
  const finePenalty = Math.round(
    Math.max(5000, (modal.legalFees || 1500) * 3 + Math.min(modal.amountDue * 0.35, 35000))
  );
  const paidFine = Math.min(state.bankBalance, finePenalty);
  const working = paidFine > 0
    ? logBankTransaction(
        state,
        paidFine,
        'outflow',
        'legal_fees',
        `Perjury & Contempt of Court Fine (${modal.loanLabel})`
      )
    : state;
  const nextPrison = Math.max(working.inPrisonYears, 0) + extraPrisonYears;
  const nextState: GameState = {
    ...working,
    activeLawyerTier: 'none',
    spokenDialogueHistory: dlg.spokenDialogueHistory,
    inPrisonYears: nextPrison,
    crimeHeat: clamp((working.crimeHeat ?? 0) + 25),
    criminalRecord: [...new Set([...working.criminalRecord, 'Perjury & Contempt of Court'])],
    stats: {
      ...working.stats,
      approval: clamp(working.stats.approval - 14),
      integrity: clamp(working.stats.integrity - 16),
    },
    chronicleArticles: [
      {
        id: `chr_perjury_${state.year}_${Math.random().toString(36).slice(2, 7)}`,
        year: state.year,
        editionNumber: Math.max(1, state.year - 2025),
        section: 'scandal' as const,
        kicker: 'PERJURY SCANDAL',
        headline: `${state.playerName} Caught Lying Under Oath — Hit With Perjury & +${extraPrisonYears} Yrs Prison`,
        body: `"${dlg.text}" Magistrate imposed a ${formatMoney(finePenalty)} contempt fine and added Perjury to ${state.playerName}'s criminal record.`,
        isPlayerStory: true,
        isLead: true,
      },
      ...(working.chronicleArticles ?? []),
    ].slice(0, 64),
    unreadChronicle: (working.unreadChronicle ?? 0) + 1,
    activeModal: {
      type: 'phone_text_message',
      message: {
        loanId: modal.loanId ?? `judge_prj_${state.year}`,
        senderKind: 'ally',
        senderName: 'Presiding Magistrate — PERJURY!',
        senderBadge: 'High Court · Contempt Order',
        timestamp: `Yr ${state.year} · Sentenced`,
        amountOwed: finePenalty,
        dueYear: state.year,
        messageText: dlg.text,
        extensionAllowed: false,
      },
    },
    logs: [
      makeLog(
        state.age,
        state.year,
        'scandal',
        `CAUGHT LYING: Perjury & Contempt (+${extraPrisonYears} Yrs Prison)!`,
        `"${dlg.text}" Fined ${formatMoney(paidFine)} (ordered ${formatMoney(finePenalty)}). Perjury added to criminal record (-14 Approval, -16 Integrity).`
      ),
      ...working.logs,
    ].slice(0, 80),
  };

  return { state: nextState, caught: true, judgeLine: dlg.text };
}
