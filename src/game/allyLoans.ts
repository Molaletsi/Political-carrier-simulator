import { pickDialogueForState } from '../data/characterDialogues';
import type {
  AllyWealthTier,
  BankLoanRecord,
  GameState,
  SocialNpc,
} from '../types/game';
import { clamp, formatMoney, makeLog, type Rng } from './engine';
import {
  getActiveLoans,
  getNonTenderDebtTotal,
  logBankTransaction,
} from './loanUnderwriting';

export interface AllyBorrowOffer {
  eligible: boolean;
  wealthTier: AllyWealthTier;
  trust: number;
  maxAmount: number;
  suggestedAmounts: number[];
  existingOwed: number;
  dueYear: number;
  reason: string;
}

function findSocialNpc(state: GameState, npcId: string): SocialNpc | null {
  const fromPool =
    state.citizens?.find((p) => p.id === npcId) ??
    state.politicians?.find((p) => p.id === npcId) ??
    state.people?.find((p) => p.id === npcId);
  if (fromPool) return fromPool;
  const fromPhone = state.phoneContacts?.find((c) => c.id === npcId);
  if (!fromPhone) return null;
  return {
    id: fromPhone.id,
    name: fromPhone.name,
    archetype:
      fromPhone.wealthTier === 'Tycoon' || fromPhone.wealthTier === 'Wealthy'
        ? 'Businessperson'
        : fromPhone.roleType === 'politician'
        ? 'Party Activist'
        : 'Professional',
    roleTitle: fromPhone.roleTitle,
    age: 32,
    town: fromPhone.town,
    gender: fromPhone.gender,
    relationshipStatus: fromPhone.relationshipStatus,
    spouseName: fromPhone.spouseName,
    phoneNumber: fromPhone.phoneNumber,
    relationshipType: fromPhone.relationshipType ?? 'acquaintance',
    affection: fromPhone.affection,
    trust: fromPhone.trust,
    popularity: fromPhone.popularity ?? 50,
    looks: fromPhone.looks ?? 68,
    wealthStandards: fromPhone.wealthStandards ?? 45,
    expectedSalary: fromPhone.expectedSalary ?? 26000,
    bio: `${fromPhone.roleTitle} saved in Phone Contacts.`,
    roleType: fromPhone.roleType,
    directoryCategory: fromPhone.roleType,
    isAlly: fromPhone.isAlly,
    partyCode: fromPhone.partyCode,
  };
}

function updateSocialNpcTrust(
  state: GameState,
  npcId: string,
  trustDelta: number
): Partial<GameState> {
  const patchList = (list?: SocialNpc[]) =>
    list?.map((p) =>
      p.id === npcId ? { ...p, trust: clamp(p.trust + trustDelta) } : p
    );
  const patchContacts = state.phoneContacts?.map((c) =>
    c.id === npcId ? { ...c, trust: clamp(c.trust + trustDelta) } : c
  );
  return {
    citizens: patchList(state.citizens),
    politicians: patchList(state.politicians),
    people: patchList(state.people),
    ...(patchContacts ? { phoneContacts: patchContacts } : {}),
  };
}

/**
 * Classifies an ally's wealth tier from their expected salary, wealth standards & archetype.
 */
export function getAllyWealthTier(npc: SocialNpc): AllyWealthTier {
  const score =
    (npc.expectedSalary ?? 0) / 1000 +
    (npc.wealthStandards ?? 0) * 0.65 +
    (npc.archetype === 'Businessperson' ? 28 : npc.archetype === 'Socialite' ? 16 : 0);
  if (score >= 95) return 'Tycoon';
  if (score >= 68) return 'Wealthy';
  if (score >= 44) return 'Comfortable';
  return 'Modest';
}

const WEALTH_BASE_CAP: Record<AllyWealthTier, number> = {
  Modest: 12000,
  Comfortable: 40000,
  Wealthy: 120000,
  Tycoon: 320000,
};

/**
 * Computes an ally's personalized loan offer scaled dynamically by BOTH trust and wealth tier.
 */
export function computeAllyBorrowOffer(
  state: GameState,
  allyId: string
): AllyBorrowOffer {
  const npc = findSocialNpc(state, allyId);
  if (!npc) {
    return {
      eligible: false,
      wealthTier: 'Modest',
      trust: 0,
      maxAmount: 0,
      suggestedAmounts: [],
      existingOwed: 0,
      dueYear: state.year + 2,
      reason: 'Ally not found.',
    };
  }

  const wealthTier = getAllyWealthTier(npc);
  const trust = npc.trust ?? 0;
  const activeLoans = getActiveLoans(state);
  const existingOwed = activeLoans
    .filter((l) => l.creditorType === 'ally' && l.creditorId === allyId)
    .reduce((sum, l) => sum + Math.round(l.balance), 0);

  if (state.inPrisonYears > 0) {
    return {
      eligible: false,
      wealthTier,
      trust,
      maxAmount: 0,
      suggestedAmounts: [],
      existingOwed,
      dueYear: state.year + 2,
      reason: 'Cannot arrange ally loans while incarcerated.',
    };
  }

  if (trust < 25) {
    return {
      eligible: false,
      wealthTier,
      trust,
      maxAmount: 0,
      suggestedAmounts: [],
      existingOwed,
      dueYear: state.year + 2,
      reason: `Trust too low (${trust}/100). Build trust to at least 25 before asking for money.`,
    };
  }

  const trustFactor =
    trust >= 85
      ? 1.0
      : trust >= 65
      ? 0.72
      : trust >= 45
      ? 0.45
      : 0.22;

  const grossCap = Math.round((WEALTH_BASE_CAP[wealthTier] * trustFactor) / 500) * 500;
  const maxAmount = Math.max(0, grossCap - existingOwed);

  if (maxAmount < 1000) {
    return {
      eligible: false,
      wealthTier,
      trust,
      maxAmount: 0,
      suggestedAmounts: [],
      existingOwed,
      dueYear: state.year + 2,
      reason:
        existingOwed > 0
          ? `Already owe ${formatMoney(existingOwed)} to ${npc.name}. Repay before borrowing more.`
          : `${npc.name} is uncomfortable lending right now.`,
    };
  }

  const suggestions = [0.25, 0.5, 1]
    .map((f) => Math.max(500, Math.round((maxAmount * f) / 500) * 500))
    .filter((v, idx, arr) => v <= maxAmount && arr.indexOf(v) === idx);

  return {
    eligible: true,
    wealthTier,
    trust,
    maxAmount,
    suggestedAmounts: suggestions,
    existingOwed,
    dueYear: state.year + 2,
    reason: `${npc.name} (${wealthTier}) trusts you (${trust}/100) and can lend up to ${formatMoney(maxAmount)}, interest-free if repaid by ${state.year + 2}.`,
  };
}

/**
 * Borrows cash from an Ally in People -> Allies.
 * Tracked cleanly inside `state.loans` with `creditorType: 'ally'` so overdue loans
 * flow straight into the existing Judge -> Court Summons -> Deputy Sheriff -> Dormant Judgment pipeline.
 */
export function borrowFromAlly(
  state: GameState,
  allyId: string,
  requestedAmount: number
): { state: GameState; ok: boolean; message: string } {
  const npc = findSocialNpc(state, allyId);
  if (!npc) return { state, ok: false, message: 'Ally not found.' };

  const offer = computeAllyBorrowOffer(state, allyId);
  if (!offer.eligible) {
    return { state, ok: false, message: offer.reason };
  }

  const amount = Math.round(Math.min(Math.max(0, requestedAmount), offer.maxAmount));
  if (amount < 500) {
    return { state, ok: false, message: 'Minimum ally loan is P500.' };
  }

  const activeLoans = getActiveLoans(state);
  const existing = activeLoans.find(
    (l) => l.creditorType === 'ally' && l.creditorId === allyId
  );
  const trustPenalty = existing ? -6 : amount >= offer.maxAmount * 0.8 ? -4 : -2;
  const dueYear = state.year + 2;

  let nextLoans: BankLoanRecord[];
  if (existing) {
    nextLoans = activeLoans.map((l) =>
      l.id === existing.id
        ? {
            ...l,
            principal: l.principal + amount,
            balance: l.balance + amount,
            dueYear: Math.max(l.dueYear ?? dueYear, dueYear),
            lastPaymentYear: state.year,
          }
        : l
    );
  } else {
    const newLoan: BankLoanRecord = {
      id: `loan_ally_${allyId}_${state.year}_${Math.random().toString(36).slice(2, 6)}`,
      type: 'ally',
      label: `Personal Loan from ${npc.name}`,
      principal: amount,
      interestRate: 0.08, // Low personal-loan default rate so court pipeline stays active & distinct from 0% student loans
      balance: amount,
      annualInterestAdded: 0,
      totalInterestAccrued: 0,
      lastPaymentYear: state.year,
      originYear: state.year,
      yearsMissedPayment: 0,
      creditorType: 'ally',
      creditorId: npc.id,
      creditorName: npc.name,
      allyWealthTier: offer.wealthTier,
      dueYear,
      warningStage: 0,
      extensionUsed: false,
      delinquencyStage: 'current',
    };
    nextLoans = [...activeLoans, newLoan];
  }

  const intermediate: GameState = {
    ...state,
    ...updateSocialNpcTrust(state, allyId, trustPenalty),
    bankDebt: getNonTenderDebtTotal(nextLoans),
    loans: nextLoans,
    logs: [
      makeLog(
        state.age,
        state.year,
        'finance',
        `Borrowed ${formatMoney(amount)} from Ally ${npc.name}`,
        `${offer.wealthTier} ally personal loan due by ${dueYear}. Trust ${trustPenalty} (repay on time to rebuild trust).`
      ),
      ...state.logs,
    ].slice(0, 80),
  };

  const withStmt = logBankTransaction(
    intermediate,
    amount,
    'inflow',
    'ally_loan',
    `Personal Loan from Ally: ${npc.name} (${offer.wealthTier}) — Due ${dueYear}`
  );

  return {
    state: withStmt,
    ok: true,
    message: `Borrowed ${formatMoney(amount)} from ${npc.name}! Logged in Bank Statements; due by ${dueYear}.`,
  };
}

/**
 * Pays down or clears an ally loan and restores trust on full repayment.
 */
export function repayAllyLoan(
  state: GameState,
  loanId: string,
  requestedAmount?: number,
  rng: Rng = Math.random
): { state: GameState; ok: boolean; paid: number; paidOff: boolean; message: string; quote?: string } {
  const activeLoans = getActiveLoans(state);
  const target = activeLoans.find((l) => l.id === loanId && l.creditorType === 'ally');
  if (!target) {
    return { state, ok: false, paid: 0, paidOff: false, message: 'Ally loan not found.' };
  }
  if (state.bankBalance <= 0) {
    return { state, ok: false, paid: 0, paidOff: false, message: 'Insufficient bank balance.' };
  }

  const maxPay = Math.min(Math.round(state.bankBalance), Math.round(target.balance));
  const pay = Math.max(
    0,
    Math.min(Math.round(requestedAmount ?? target.balance), maxPay)
  );
  if (pay <= 0) {
    return { state, ok: false, paid: 0, paidOff: false, message: 'Nothing to pay.' };
  }

  const remaining = Math.max(0, Math.round(target.balance) - pay);
  const paidOff = remaining === 0;
  const dlg = pickDialogueForState(state, 'ally', 'relieved_repayment', rng);

  const updatedLoans = activeLoans
    .map((l) => {
      if (l.id !== loanId) return l;
      if (paidOff) {
        return {
          ...l,
          balance: 0,
          paidOff: true,
          warningStage: 0,
          yearsMissedPayment: 0,
          delinquencyStage: 'current' as const,
          courtSummonsIssued: false,
          courtOrderActive: false,
          demandNoticeSent: false,
          garnisheeActive: false,
        };
      }
      return {
        ...l,
        balance: remaining,
        lastPaymentYear: state.year,
        yearsMissedPayment: Math.max(0, l.yearsMissedPayment - 1),
        warningStage: Math.max(0, (l.warningStage ?? 0) - 1),
      };
    })
    .filter((l) => !l.paidOff && l.balance > 0);

  const trustBonus = paidOff ? 8 : 3;
  const withTrust: GameState = {
    ...state,
    ...(target.creditorId ? updateSocialNpcTrust(state, target.creditorId, trustBonus) : {}),
    bankDebt: getNonTenderDebtTotal(updatedLoans),
    loans: updatedLoans,
    spokenDialogueHistory: dlg.spokenDialogueHistory,
    activeModal:
      state.activeModal.type === 'incoming_call' || state.activeModal.type === 'phone_text_message'
        ? { type: 'none' }
        : state.activeModal,
    logs: [
      makeLog(
        state.age,
        state.year,
        'finance',
        paidOff
          ? `Repaid Ally Loan in Full: ${target.creditorName ?? target.label}`
          : `Paid ${formatMoney(pay)} Toward Ally Loan (${target.creditorName ?? target.label})`,
        `"${dlg.text}" (+${trustBonus} Trust${paidOff ? ', debt cleared!' : `, remaining ${formatMoney(remaining)}`})`
      ),
      ...state.logs,
    ].slice(0, 80),
  };

  const withStmt = logBankTransaction(
    withTrust,
    pay,
    'outflow',
    'ally_loan',
    paidOff
      ? `Cleared Ally Loan: ${target.creditorName ?? 'Ally'}`
      : `Partial Repayment to Ally: ${target.creditorName ?? 'Ally'}`
  );

  return {
    state: withStmt,
    ok: true,
    paid: pay,
    paidOff,
    quote: dlg.text,
    message: paidOff
      ? `Paid off ${target.creditorName ?? 'your ally'} in full! "${dlg.text}"`
      : `Paid ${formatMoney(pay)} to ${target.creditorName ?? 'your ally'}. Remaining: ${formatMoney(remaining)}.`,
  };
}

/**
 * Escalates overdue ally loans each year:
 * - Stage 1 (dueYear reached): Incoming smartphone call (angry_call / friendly_reminder)
 * - Stage 2 (1+ yr past due): Threatening smartphone SMS text pop-up
 * - Stage 3 (2+ yrs past due): Ally sues you in High Court -> enters Judge / Court Summons / Sheriff / Dormant Judgment pipeline!
 */
export function processAnnualAllyLoans(
  state: GameState,
  nextYear: number,
  rng: Rng = Math.random
): GameState {
  if (state.activeModal.type !== 'none') return state;
  const activeLoans = getActiveLoans(state);
  const overdueAlly = activeLoans.find(
    (l) =>
      l.creditorType === 'ally' &&
      l.balance > 0 &&
      typeof l.dueYear === 'number' &&
      nextYear >= l.dueYear &&
      l.delinquencyStage !== 'court_summons' &&
      l.delinquencyStage !== 'dormant_judgment' &&
      l.delinquencyStage !== 'sheriff_seizure' &&
      l.delinquencyStage !== 'payment_order'
  );
  if (!overdueAlly) return state;

  const stage = overdueAlly.warningStage ?? 0;
  const creditorName = overdueAlly.creditorName ?? 'Ally Lender';
  const tier: AllyWealthTier = overdueAlly.allyWealthTier ?? 'Comfortable';

  if (stage === 0) {
    const isLux = state.ownedAssets.length > 0 || state.bankBalance >= 15000;
    const situation = isLux ? 'angry_call' : 'friendly_reminder';
    const dlg = pickDialogueForState(state, 'ally', situation, rng);
    const updatedLoans = activeLoans.map((l) =>
      l.id === overdueAlly.id ? { ...l, warningStage: 1 } : l
    );
    const matchedNpc = overdueAlly.creditorId ? findSocialNpc(state, overdueAlly.creditorId) : null;
    const nextCallLog = [
      {
        id: `call_ally_${nextYear}_${overdueAlly.id}`,
        contactId: overdueAlly.creditorId,
        callerName: creditorName,
        phoneNumber: matchedNpc?.phoneNumber,
        direction: 'incoming' as const,
        summary: `Overdue Loan (${formatMoney(overdueAlly.balance)}): "${dlg.text}"`,
        year: nextYear,
        timestamp: `Yr ${nextYear}`,
        isScandalOrDebt: true,
      },
      ...(state.phoneCallLog ?? []),
    ].slice(0, 50);
    return {
      ...state,
      loans: updatedLoans,
      phoneCallLog: nextCallLog,
      spokenDialogueHistory: dlg.spokenDialogueHistory,
      activeModal: {
        type: 'incoming_call',
        call: {
          loanId: overdueAlly.id,
          contactId: overdueAlly.creditorId,
          callerKind: 'ally',
          callerName: creditorName,
          callerBadge: `Ally • ${tier} Lender`,
          roleTitle: `Ally • ${tier} Lender`,
          phoneNumber: matchedNpc?.phoneNumber ?? '71 420 519',
          direction: 'incoming',
          callSubject: 'ally_debt',
          wealthTier: tier,
          amountOwed: Math.round(overdueAlly.balance),
          dueYear: overdueAlly.dueYear ?? nextYear,
          lineText: dlg.text,
          situation,
          phase: 'ringing',
          extensionAllowed: !overdueAlly.extensionUsed,
        },
      },
    };
  }

  if (stage === 1) {
    const dlg = pickDialogueForState(state, 'ally', 'threatening_text', rng);
    const updatedLoans = activeLoans.map((l) =>
      l.id === overdueAlly.id ? { ...l, warningStage: 2 } : l
    );
    const nextThreads = { ...(state.whatsappThreads ?? {}) };
    if (overdueAlly.creditorId) {
      const prevThread = nextThreads[overdueAlly.creditorId] ?? {
        contactId: overdueAlly.creditorId,
        unreadCount: 0,
        messages: [],
      };
      nextThreads[overdueAlly.creditorId] = {
        ...prevThread,
        unreadCount: prevThread.unreadCount + 1,
        messages: [
          ...prevThread.messages,
          {
            id: `wa_debt_${nextYear}_${overdueAlly.id}`,
            sender: 'contact' as const,
            text: dlg.text,
            year: nextYear,
            timestamp: `Yr ${nextYear} · 21:14`,
          },
        ].slice(-40),
      };
    }
    const nextCallLog = [
      {
        id: `call_allytxt_${nextYear}_${overdueAlly.id}`,
        contactId: overdueAlly.creditorId,
        callerName: creditorName,
        direction: 'alert' as const,
        summary: `WhatsApp Legal Warning (${formatMoney(overdueAlly.balance)}): "${dlg.text}"`,
        year: nextYear,
        timestamp: `Yr ${nextYear} · 21:14`,
        isScandalOrDebt: true,
      },
      ...(state.phoneCallLog ?? []),
    ].slice(0, 50);
    return {
      ...state,
      loans: updatedLoans,
      whatsappThreads: nextThreads,
      phoneCallLog: nextCallLog,
      unreadWhatsApp: (state.unreadWhatsApp ?? 0) + 1,
      spokenDialogueHistory: dlg.spokenDialogueHistory,
      activeModal: {
        type: 'phone_text_message',
        message: {
          loanId: overdueAlly.id,
          senderKind: 'ally',
          senderName: creditorName,
          senderBadge: `Ally • ${tier} Lender`,
          wealthTier: tier,
          timestamp: `Yr ${nextYear} · 21:14`,
          amountOwed: Math.round(overdueAlly.balance),
          dueYear: overdueAlly.dueYear ?? nextYear,
          messageText: dlg.text,
          extensionAllowed: !overdueAlly.extensionUsed,
        },
      },
    };
  }

  // Stage >= 2: Ally files High Court Summons — enters Judge / Court / Sheriff / Dormant Judgment pipeline!
  const legalFee = Math.max(500, Math.round(Math.min(overdueAlly.principal, 15000) * 0.08));
  const dlg = pickDialogueForState(state, 'ally', 'taking_to_court', rng);
  const updatedLoans = activeLoans.map((l) =>
    l.id === overdueAlly.id
      ? {
          ...l,
          warningStage: 3,
          courtSummonsIssued: true,
          courtLegalFees: legalFee,
          yearsMissedPayment: Math.max(3, l.yearsMissedPayment),
          delinquencyStage: 'court_summons' as const,
        }
      : l
  );

  return {
    ...state,
    ...(overdueAlly.creditorId
      ? updateSocialNpcTrust(state, overdueAlly.creditorId, -22)
      : {}),
    loans: updatedLoans,
    spokenDialogueHistory: dlg.spokenDialogueHistory,
    creditScore: clamp((state.creditScore ?? 650) - 25, 300, 850),
    stats: {
      ...state.stats,
      approval: clamp(state.stats.approval - 5),
    },
    chronicleArticles: [
      {
        id: `chr_ally_sue_${nextYear}_${Math.random().toString(36).slice(2, 7)}`,
        year: nextYear,
        editionNumber: Math.max(1, nextYear - 2025),
        section: 'scandal' as const,
        kicker: 'HIGH COURT DOCKET',
        headline: `${creditorName} Takes ${state.playerName} to Court Over ${formatMoney(overdueAlly.balance)} Personal Loan`,
        body: `"${dlg.text}" — Unpaid ally debt has entered the High Court summons pipeline with ${formatMoney(legalFee)} legal fees.`,
        isPlayerStory: true,
        isLead: true,
      },
      ...(state.chronicleArticles ?? []),
    ].slice(0, 64),
    unreadChronicle: (state.unreadChronicle ?? 0) + 1,
    logs: [
      makeLog(
        state.age,
        nextYear,
        'scandal',
        `ALLY COURT SUMMONS: ${creditorName} Sued You!`,
        `"${dlg.text}" Legal fee ${formatMoney(legalFee)} added. Case routed to Judge & Deputy Sheriff enforcement.`
      ),
      ...state.logs,
    ].slice(0, 80),
    activeModal: {
      type: 'court_summons',
      summonsKind: 'debt',
      loanId: overdueAlly.id,
      loanLabel: overdueAlly.label,
      amountDue: Math.round(overdueAlly.balance),
      legalFees: legalFee,
      extensionDeadlineYear: nextYear + 1,
      seizureRiskText: `${creditorName} sued you over an unpaid personal loan. Ignoring this summons empowers the Deputy Sheriff to seize assets or place a dormant judgment watching your account (> P10,000).`,
    },
  };
}

/**
 * Handles player actions on the Smartphone Incoming Call modal.
 */
export function resolveIncomingCallChoice(
  state: GameState,
  loanId: string,
  choice: 'answer' | 'pay_now' | 'ask_time' | 'decline' | 'hang_up',
  rng: Rng = Math.random
): GameState {
  if (choice === 'answer' && state.activeModal.type === 'incoming_call') {
    return {
      ...state,
      activeModal: {
        type: 'incoming_call',
        call: { ...state.activeModal.call, phase: 'connected' },
      },
    };
  }

  if (choice === 'pay_now') {
    const res = repayAllyLoan(state, loanId, undefined, rng);
    return res.state;
  }

  const activeLoans = getActiveLoans(state);
  const target = activeLoans.find((l) => l.id === loanId);
  if (!target) return { ...state, activeModal: { type: 'none' } };

  if (choice === 'ask_time') {
    if (target.extensionUsed) {
      return {
        ...state,
        activeModal: { type: 'none' },
        logs: [
          makeLog(
            state.age,
            state.year,
            'finance',
            `${target.creditorName ?? 'Ally'} Refused Another Extension`,
            'You already asked for extra time on this loan. Next overdue cycle escalates!'
          ),
          ...state.logs,
        ].slice(0, 80),
      };
    }
    const nextDue = (target.dueYear ?? state.year) + 1;
    const updatedLoans = activeLoans.map((l) =>
      l.id === loanId ? { ...l, dueYear: nextDue, extensionUsed: true } : l
    );
    return {
      ...state,
      ...(target.creditorId ? updateSocialNpcTrust(state, target.creditorId, -8) : {}),
      loans: updatedLoans,
      activeModal: { type: 'none' },
      logs: [
        makeLog(
          state.age,
          state.year,
          'finance',
          `Granted 1-Year Extension From ${target.creditorName ?? 'Ally'}`,
          `New due year is ${nextDue}. Trust -8 — do not miss the new deadline.`
        ),
        ...state.logs,
      ].slice(0, 80),
    };
  }

  // 'decline' or 'hang_up'
  const trustHit = choice === 'decline' ? -16 : -10;
  return {
    ...state,
    ...(target.creditorId ? updateSocialNpcTrust(state, target.creditorId, trustHit) : {}),
    activeModal: { type: 'none' },
    logs: [
      makeLog(
        state.age,
        state.year,
        'scandal',
        choice === 'decline'
          ? `Ignored Call From ${target.creditorName ?? 'Ally Lender'}`
          : `Hung Up on ${target.creditorName ?? 'Ally Lender'}`,
        `Your lender is furious (Trust ${trustHit}). Unpaid debt (${formatMoney(target.balance)}) will escalate next year.`
      ),
      ...state.logs,
    ].slice(0, 80),
  };
}

/**
 * Handles player actions on the Smartphone SMS Text Notification bubble.
 */
export function resolvePhoneTextChoice(
  state: GameState,
  loanId: string,
  choice: 'pay_now' | 'ask_time' | 'ignore',
  rng: Rng = Math.random
): GameState {
  if (choice === 'pay_now') {
    return repayAllyLoan(state, loanId, undefined, rng).state;
  }
  if (choice === 'ask_time') {
    return resolveIncomingCallChoice(state, loanId, 'ask_time', rng);
  }
  return resolveIncomingCallChoice(state, loanId, 'decline', rng);
}
