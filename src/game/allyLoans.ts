import { pickDialogueForState } from '../data/characterDialogues';
import type {
  AllyWealthTier,
  BankLoanRecord,
  GameState,
  LifeLogEntry,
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
  isSpouseBlocked?: boolean;
  grudgeBlocked?: boolean;
  defaultRefused?: boolean;
}

/**
 * Reliably checks whether a person/contact/NPC is the player's current spouse.
 */
export function isPlayerSpouse(
  state: Pick<GameState, 'spouse' | 'citizens' | 'politicians' | 'people' | 'phoneContacts'>,
  target: {
    id?: string | null;
    name?: string | null;
    relationshipType?: string | null;
    role?: string | null;
    isSpouse?: boolean;
  } | null | undefined
): boolean {
  if (!target) return false;
  if (target.isSpouse === true) return true;
  if (target.role === 'spouse' || target.relationshipType === 'spouse') return true;
  if (!state.spouse) return false;
  if (target.id && state.spouse.spouseNpcId && target.id === state.spouse.spouseNpcId) {
    return true;
  }
  if (
    target.name &&
    state.spouse.name &&
    target.name.trim().toLowerCase() === state.spouse.name.trim().toLowerCase()
  ) {
    return true;
  }
  return false;
}

/**
 * Returns the persistent betrayed-spouse grudge if this NPC holds one against the player.
 */
export function getNpcGrudge(
  state: Pick<GameState, 'betrayedSpouseGrudges' | 'citizens' | 'politicians' | 'people' | 'phoneContacts'>,
  target: { id?: string | null; name?: string | null; grudges?: SocialNpc['grudges'] } | null | undefined
): SocialNpc['grudges'] | null {
  if (!target) return null;
  if (target.grudges?.betrayedByPlayer) return target.grudges;
  const nameKey = target.name?.trim().toLowerCase();
  if (nameKey && state.betrayedSpouseGrudges?.[nameKey]?.betrayedByPlayer) {
    return state.betrayedSpouseGrudges[nameKey];
  }
  if (target.id) {
    const found =
      state.citizens?.find((p) => p.id === target.id) ??
      state.politicians?.find((p) => p.id === target.id) ??
      state.people?.find((p) => p.id === target.id);
    if (found?.grudges?.betrayedByPlayer) return found.grudges;
    const foundContact = state.phoneContacts?.find((c) => c.id === target.id);
    if (foundContact?.grudges?.betrayedByPlayer) return foundContact.grudges;
  }
  return null;
}

/**
 * Checks whether the player previously defaulted on a personal loan owed to this lender.
 */
export function hasDefaultHistoryWithLender(
  state: Pick<GameState, 'lenderDefaultHistory' | 'citizens' | 'politicians' | 'people' | 'phoneContacts'>,
  lenderId?: string | null,
  lenderName?: string | null
): boolean {
  const history = state.lenderDefaultHistory ?? {};
  if (lenderId && (history[lenderId] ?? 0) > 0) return true;
  const nameKey = lenderName?.trim().toLowerCase();
  if (nameKey && (history[`name:${nameKey}`] ?? 0) > 0) return true;
  if (lenderId) {
    const npc =
      state.citizens?.find((p) => p.id === lenderId) ??
      state.politicians?.find((p) => p.id === lenderId) ??
      state.people?.find((p) => p.id === lenderId);
    if (npc?.hasDefaultedToPlayer || (npc?.defaultedToMeCount ?? 0) > 0) return true;
    const contact = state.phoneContacts?.find((c) => c.id === lenderId);
    if (contact?.hasDefaultedToPlayer || (contact?.defaultedToMeCount ?? 0) > 0) return true;
  }
  return false;
}

/**
 * Persists a permanent default memory on the lender NPC, contact, and state map.
 */
export function recordLenderDefault(
  state: GameState,
  creditorId?: string | null,
  creditorName?: string | null
): Partial<GameState> {
  const nextHistory: Record<string, number> = { ...(state.lenderDefaultHistory ?? {}) };
  if (creditorId) {
    nextHistory[creditorId] = (nextHistory[creditorId] ?? 0) + 1;
  }
  const nameKey = creditorName?.trim().toLowerCase();
  if (nameKey) {
    nextHistory[`name:${nameKey}`] = (nextHistory[`name:${nameKey}`] ?? 0) + 1;
  }

  const matches = (entry: { id: string; name: string }) =>
    Boolean(
      (creditorId && entry.id === creditorId) ||
        (nameKey && entry.name.trim().toLowerCase() === nameKey)
    );

  const patchList = (list?: SocialNpc[]) =>
    list?.map((p) =>
      matches(p)
        ? {
            ...p,
            hasDefaultedToPlayer: true,
            defaultedToMeCount: (p.defaultedToMeCount ?? 0) + 1,
          }
        : p
    );

  const patchContacts = state.phoneContacts?.map((c) =>
    matches(c)
      ? {
          ...c,
          hasDefaultedToPlayer: true,
          defaultedToMeCount: (c.defaultedToMeCount ?? 0) + 1,
        }
      : c
  );

  return {
    lenderDefaultHistory: nextHistory,
    citizens: patchList(state.citizens),
    politicians: patchList(state.politicians),
    people: patchList(state.people),
    ...(patchContacts ? { phoneContacts: patchContacts } : {}),
  };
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

  if (isPlayerSpouse(state, npc)) {
    return {
      eligible: false,
      wealthTier,
      trust,
      maxAmount: 0,
      suggestedAmounts: [],
      existingOwed,
      dueYear: state.year + 2,
      isSpouseBlocked: true,
      reason: 'Spouse — Loans Unavailable.',
    };
  }

  if (getNpcGrudge(state, npc)) {
    return {
      eligible: false,
      wealthTier,
      trust,
      maxAmount: 0,
      suggestedAmounts: [],
      existingOwed,
      dueYear: state.year + 2,
      grudgeBlocked: true,
      reason: `${npc.name} holds a bitter grudge over your behavior with their spouse and refuses all loans.`,
    };
  }

  if (hasDefaultHistoryWithLender(state, allyId, npc.name)) {
    return {
      eligible: false,
      wealthTier,
      trust,
      maxAmount: 0,
      suggestedAmounts: [],
      existingOwed,
      dueYear: state.year + 2,
      defaultRefused: true,
      reason: `${npc.name} remembers your previous default and refuses to lend to you again.`,
    };
  }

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
  requestedAmount: number,
  rng: Rng = Math.random
): { state: GameState; ok: boolean; message: string } {
  const npc = findSocialNpc(state, allyId);
  if (!npc) return { state, ok: false, message: 'Ally not found.' };

  // Hard Guard 1: Never allow borrowing money from your own spouse.
  if (isPlayerSpouse(state, npc)) {
    const dlg = pickDialogueForState(state, 'ally', 'spouse_loan_blocked', rng);
    return {
      state: {
        ...state,
        spokenDialogueHistory: dlg.spokenDialogueHistory,
      },
      ok: false,
      message: `${npc.name}: "${dlg.text}"`,
    };
  }

  // Hard Guard 2: Betrayed spouse grudge blocks loans & favors immediately.
  if (getNpcGrudge(state, npc)) {
    const dlg = pickDialogueForState(state, 'ally', 'betrayed_grudge', rng);
    return {
      state: {
        ...state,
        ...updateSocialNpcTrust(state, allyId, -8),
        spokenDialogueHistory: dlg.spokenDialogueHistory,
      },
      ok: false,
      message: `${npc.name}: "${dlg.text}"`,
    };
  }

  // Hard Guard 3: Prior default / lawsuit makes lender permanently refuse future loans.
  if (hasDefaultHistoryWithLender(state, allyId, npc.name)) {
    const dlg = pickDialogueForState(state, 'ally', 'default_refusal', rng);
    return {
      state: {
        ...state,
        ...updateSocialNpcTrust(state, allyId, -4),
        spokenDialogueHistory: dlg.spokenDialogueHistory,
      },
      ok: false,
      message: `${npc.name}: "${dlg.text}"`,
    };
  }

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

  const trustPatch = overdueAlly.creditorId
    ? updateSocialNpcTrust(state, overdueAlly.creditorId, -22)
    : {};
  const stateAfterTrust = { ...state, ...trustPatch };
  const defaultPatch = recordLenderDefault(
    stateAfterTrust,
    overdueAlly.creditorId,
    creditorName
  );

  return {
    ...stateAfterTrust,
    ...defaultPatch,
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

// =========================================================================
// TWO-WAY LENDING: NPCs BORROWING FROM THE PLAYER
// =========================================================================

export function createNpcBorrowRequestCall(
  state: GameState,
  rng: Rng = Math.random
): GameState {
  if (state.inPrisonYears > 0 || state.activeModal.type !== 'none') return state;
  const contacts = state.phoneContacts ?? [];
  const citizens = state.citizens ?? [];
  const pool = contacts.length > 0
    ? contacts.map((c) => ({ id: c.id, name: c.name, phone: c.phoneNumber, role: c.roleTitle }))
    : citizens.filter((p) => p.isAlly || p.trust >= 35).map((p) => ({
        id: p.id,
        name: p.name,
        phone: p.phoneNumber ?? '72 301 914',
        role: p.roleTitle,
      }));
  if (pool.length === 0) return state;
  const caller = pool[Math.floor(rng() * pool.length)] ?? pool[0];
  const amount = Math.round((2500 + rng() * Math.min(18000, Math.max(4000, state.bankBalance * 0.2))) / 500) * 500;
  const dlg = pickDialogueForState(state, 'ally', 'npc_borrow_request', rng);

  return {
    ...state,
    spokenDialogueHistory: dlg.spokenDialogueHistory,
    activeModal: {
      type: 'incoming_call',
      call: {
        loanId: `req_borrow_${caller.id}_${state.year}`,
        contactId: caller.id,
        callerKind: 'ally',
        callerName: caller.name,
        callerBadge: caller.role,
        roleTitle: caller.role,
        phoneNumber: caller.phone,
        direction: 'incoming',
        callSubject: 'npc_borrow_request',
        borrowAmount: Math.max(1500, amount),
        amountOwed: Math.max(1500, amount),
        dueYear: state.year + 1,
        lineText: `${dlg.text} (Asking for ${formatMoney(Math.max(1500, amount))})`,
        situation: 'npc_borrow_request',
        phase: 'connected',
      },
    },
  };
}

export function respondToNpcBorrowRequest(
  state: GameState,
  caller: { id: string; name: string; phone: string; role: string },
  amount: number,
  accept: boolean
): { state: GameState; ok: boolean; message: string } {
  const cleanAmt = Math.max(500, Math.round(amount));
  if (!accept) {
    return {
      state: {
        ...state,
        ...updateSocialNpcTrust(state, caller.id, -4),
        activeModal: { type: 'none' },
        logs: [
          makeLog(state.age, state.year, 'finance', `Declined Loan Request From ${caller.name}`, `Politely turned down request for ${formatMoney(cleanAmt)}.`),
          ...state.logs,
        ].slice(0, 80),
      },
      ok: true,
      message: `Declined ${caller.name}'s loan request.`,
    };
  }

  if (state.bankBalance < cleanAmt) {
    return {
      state: { ...state, activeModal: { type: 'none' } },
      ok: false,
      message: `Insufficient cash (${formatMoney(cleanAmt)} needed) to lend to ${caller.name}.`,
    };
  }

  const after = logBankTransaction(
    state,
    cleanAmt,
    'outflow',
    'ally_loan',
    `Lent ${formatMoney(cleanAmt)} to ${caller.name} (Due ${state.year + 1})`
  );
  const rec = {
    id: `recv_${caller.id}_${state.year}_${Math.random().toString(36).slice(2, 6)}`,
    borrowerId: caller.id,
    borrowerName: caller.name,
    borrowerPhone: caller.phone,
    borrowerRole: caller.role,
    principal: cleanAmt,
    balance: cleanAmt,
    lentYear: state.year,
    dueYear: state.year + 1,
    status: 'active' as const,
    demandsSent: 0,
  };

  return {
    state: {
      ...after,
      ...updateSocialNpcTrust(after, caller.id, 12),
      npcLoanReceivables: [rec, ...(after.npcLoanReceivables ?? [])],
      activeModal: { type: 'none' },
      logs: [
        makeLog(
          state.age,
          state.year,
          'finance',
          `Lent ${formatMoney(cleanAmt)} to ${caller.name}`,
          `Personal receivable logged. Due back in ${rec.dueYear}. If they default, you can demand repayment or sue them in Court!`
        ),
        ...after.logs,
      ].slice(0, 80),
    },
    ok: true,
    message: `Lent ${formatMoney(cleanAmt)} to ${caller.name} (due ${rec.dueYear}).`,
  };
}

export function processAnnualNpcReceivables(
  state: GameState,
  nextYear: number,
  rng: Rng = Math.random
): {
  npcLoanReceivables: NonNullable<GameState['npcLoanReceivables']>;
  repaidTotal: number;
  extraLogs: LifeLogEntry[];
} {
  const existing = state.npcLoanReceivables ?? [];
  let repaidTotal = 0;
  const extraLogs: LifeLogEntry[] = [];

  const next = existing.map((rec) => {
    if (rec.status !== 'active' || nextYear < rec.dueYear) return rec;
    if (rng() < 0.52) {
      repaidTotal += rec.balance;
      extraLogs.push(
        makeLog(
          state.age + 1,
          nextYear,
          'finance',
          `${rec.borrowerName} Repaid Your Loan (+${formatMoney(rec.balance)})`,
          `Honored personal loan from ${rec.lentYear} on time!`
        )
      );
      return { ...rec, balance: 0, status: 'repaid' as const };
    }
    extraLogs.push(
      makeLog(
        state.age + 1,
        nextYear,
        'scandal',
        `${rec.borrowerName} Defaulted on ${formatMoney(rec.balance)} Loan!`,
        `Missed ${rec.dueYear} repayment deadline. Open Phone / People to Demand Payment or Sue Them in Court!`
      )
    );
    return { ...rec, status: 'defaulted' as const };
  });

  return { npcLoanReceivables: next, repaidTotal, extraLogs };
}

export function demandNpcLoanPayment(
  state: GameState,
  receivableId: string,
  rng: Rng = Math.random
): { state: GameState; paid: boolean; message: string } {
  const rec = (state.npcLoanReceivables ?? []).find((r) => r.id === receivableId);
  if (!rec || rec.status === 'repaid' || rec.status === 'seized') {
    return { state, paid: false, message: 'Loan already settled.' };
  }

  if (rng() < 0.42) {
    const after = logBankTransaction(
      state,
      rec.balance,
      'inflow',
      'ally_loan',
      `Recovered Loan from ${rec.borrowerName}: +${formatMoney(rec.balance)}`
    );
    return {
      state: {
        ...after,
        npcLoanReceivables: (after.npcLoanReceivables ?? []).map((r) =>
          r.id === receivableId ? { ...r, balance: 0, status: 'repaid' as const, demandsSent: r.demandsSent + 1 } : r
        ),
        activeModal: { type: 'none' },
        logs: [
          makeLog(state.age, state.year, 'finance', `${rec.borrowerName} Paid After Demand (+${formatMoney(rec.balance)})`, 'Your firm call convinced them to clear the balance immediately!'),
          ...after.logs,
        ].slice(0, 80),
      },
      paid: true,
      message: `${rec.borrowerName} paid back ${formatMoney(rec.balance)}!`,
    };
  }

  const dlg = pickDialogueForState(state, 'ally', 'npc_default_excuse', rng);
  return {
    state: {
      ...state,
      spokenDialogueHistory: dlg.spokenDialogueHistory,
      npcLoanReceivables: (state.npcLoanReceivables ?? []).map((r) =>
        r.id === receivableId ? { ...r, demandsSent: r.demandsSent + 1 } : r
      ),
      activeModal: {
        type: 'incoming_call',
        call: {
          loanId: rec.id,
          receivableId: rec.id,
          contactId: rec.borrowerId,
          callerKind: 'ally',
          callerName: rec.borrowerName,
          callerBadge: rec.borrowerRole,
          roleTitle: 'Defaulted Debtor',
          phoneNumber: rec.borrowerPhone,
          direction: 'outgoing',
          callSubject: 'npc_owed_demand',
          amountOwed: rec.balance,
          dueYear: rec.dueYear,
          lineText: dlg.text,
          situation: 'npc_default_excuse',
          phase: 'connected',
        },
      },
    },
    paid: false,
    message: `${rec.borrowerName} stalled with an excuse — sue them in Court to force repayment!`,
  };
}

export function sueNpcDebtorInCourt(
  state: GameState,
  receivableId: string
): GameState {
  const rec = (state.npcLoanReceivables ?? []).find((r) => r.id === receivableId);
  if (!rec || rec.status === 'repaid' || rec.status === 'seized') return state;

  return {
    ...state,
    activeModal: {
      type: 'court_summons',
      summonsKind: 'npc_debtor_suit',
      chargeTitle: `Civil Debt Suit vs ${rec.borrowerName}`,
      complainantName: rec.borrowerName,
      receivableId: rec.id,
      loanId: `suit_recv_${rec.id}`,
      loanLabel: `Unpaid Personal Loan (${rec.borrowerName})`,
      amountDue: rec.balance,
      legalFees: 800,
      extensionDeadlineYear: state.year,
      seizureRiskText: `Magistrate Court heard your claim against ${rec.borrowerName} for ${formatMoney(rec.balance)}. Order Deputy Sheriff seizure/repayment or accept a settlement.`,
    },
  };
}

export function resolveNpcDebtorCourtChoice(
  state: GameState,
  choice: 'enforce_seizure' | 'accept_settlement'
): GameState {
  if (state.activeModal.type !== 'court_summons' || state.activeModal.summonsKind !== 'npc_debtor_suit') {
    return { ...state, activeModal: { type: 'none' } };
  }
  const modal = state.activeModal;
  const recId = modal.receivableId ?? '';
  const recovered = choice === 'enforce_seizure' ? modal.amountDue : Math.round(modal.amountDue * 0.72);
  const fee = choice === 'enforce_seizure' ? Math.min(state.bankBalance, modal.legalFees) : 0;

  let cur = state;
  if (fee > 0) {
    cur = logBankTransaction(cur, fee, 'outflow', 'tax', `Court Filing Fee (Civil Suit vs ${modal.complainantName ?? 'Debtor'})`);
  }
  cur = logBankTransaction(
    cur,
    recovered,
    'inflow',
    'ally_loan',
    `Court Judgment Recovery (${modal.complainantName ?? 'Debtor'}): +${formatMoney(recovered)}`
  );

  return {
    ...cur,
    activeModal: { type: 'none' },
    npcLoanReceivables: (cur.npcLoanReceivables ?? []).map((r) =>
      r.id === recId ? { ...r, balance: 0, status: choice === 'enforce_seizure' ? 'seized' : 'repaid' } : r
    ),
    logs: [
      makeLog(
        state.age,
        state.year,
        'victory',
        `Won Civil Lawsuit vs ${modal.complainantName ?? 'Debtor'} (+${formatMoney(recovered)})`,
        choice === 'enforce_seizure'
          ? 'Judge ordered Deputy Sheriff seizure of debtor assets to repay you in full!'
          : 'Debtor paid immediate court-approved settlement.'
      ),
      ...cur.logs,
    ].slice(0, 80),
  };
}
