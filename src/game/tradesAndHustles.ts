import { pickDialogueForState } from '../data/characterDialogues';
import type {
  ActiveTradeCourse,
  EarnedTradeQualification,
  GameState,
  LifeLogEntry,
  TradeHustleGig,
  TradeId,
} from '../types/game';
import { clamp, formatMoney, makeLog, type Rng } from './engine';
import { logBankTransaction } from './loanUnderwriting';

export interface TradeCourseSpec {
  id: TradeId;
  title: string;
  shortLabel: string;
  tuition: number;
  years: number;
  baseGigFee: number;
  description: string;
}

export const TRADE_CATALOG: TradeCourseSpec[] = [
  {
    id: 'mechanic',
    title: 'Automotive Mechanic Certificate',
    shortLabel: 'Mechanic',
    tuition: 5500,
    years: 1,
    baseGigFee: 1600,
    description: 'Engine tune-ups, brake jobs, gearbox swaps, and roadside rescue hustles.',
  },
  {
    id: 'bricklayer',
    title: 'Bricklaying & Masonry Certificate',
    shortLabel: 'Bricklayer',
    tuition: 4500,
    years: 1,
    baseGigFee: 1450,
    description: 'Boundary walls, extension rooms, paving, and plastering gigs.',
  },
  {
    id: 'electrician',
    title: 'Electrical Installation Certificate',
    shortLabel: 'Electrician',
    tuition: 7500,
    years: 1,
    baseGigFee: 2100,
    description: 'DB box wiring, prepaid meters, solar backups, and fault tracing.',
  },
  {
    id: 'plumber',
    title: 'Plumbing & Pipefitting Certificate',
    shortLabel: 'Plumber',
    tuition: 6000,
    years: 1,
    baseGigFee: 1750,
    description: 'Geyser installs, burst pipe repairs, borehole lines, and drainage.',
  },
  {
    id: 'welder',
    title: 'Welding & Fabrication Certificate',
    shortLabel: 'Welder',
    tuition: 6500,
    years: 1,
    baseGigFee: 1900,
    description: 'Burglar bars, sliding steel gates, trailer patches, and roof trusses.',
  },
  {
    id: 'carpenter',
    title: 'Carpentry & Joinery Certificate',
    shortLabel: 'Carpenter',
    tuition: 5800,
    years: 1,
    baseGigFee: 1650,
    description: 'Kitchen cupboards, wardrobes, roofing rafters, and custom doors.',
  },
  {
    id: 'hvac_tech',
    title: 'Refrigeration & HVAC Tech Certificate',
    shortLabel: 'Refrigeration/HVAC Tech',
    tuition: 8500,
    years: 1,
    baseGigFee: 2400,
    description: 'Air-con servicing, cold-room compressors, and commercial fridge repairs.',
  },
];

const GIG_CLIENTS = [
  { name: 'Thabo Mokgosi', phone: '71 442 819', loc: 'Block 6, Gaborone' },
  { name: 'Boitumelo Naledi', phone: '72 805 314', loc: 'Phakalane' },
  { name: 'Oarabile Motsumi', phone: '74 119 602', loc: 'Molepolole' },
  { name: 'Goitseone Phiri', phone: '73 590 228', loc: 'Tlokweng' },
  { name: 'Kabelo Seleka', phone: '75 204 771', loc: 'Mogoditshane' },
  { name: 'Amantle Tau', phone: '76 318 905', loc: 'Francistown' },
  { name: 'Rethabile Kgosi', phone: '77 621 440', loc: 'Mahalapye' },
];

const GIG_TEMPLATES: Record<TradeId | 'handyman', { title: string; desc: string }> = {
  mechanic: { title: 'Hilux Clutch & Brakes Repair', desc: 'Client needs urgent afternoon brake overhaul and clutch bleed.' },
  bricklayer: { title: 'Yard Boundary Wall Section', desc: 'Build 18m concrete block wall before the weekend.' },
  electrician: { title: 'House Rewiring & Solar Inverter', desc: 'Install 5kVA inverter, breakers, and surge protection.' },
  plumber: { title: 'Geyser Swap & Burst Pipe Fix', desc: 'Replace leaking rooftop geyser and kitchen copper joint.' },
  welder: { title: 'Custom Sliding Gate & Burglar Bars', desc: 'Fabricate and weld heavy-gauge security gate onsite.' },
  carpenter: { title: 'Fitted Kitchen Cupboards', desc: 'Assemble and hang melamine wall cabinets and countertops.' },
  hvac_tech: { title: 'Butchery Cold-Room Compressor', desc: 'Refill gas and repair failing commercial refrigeration unit.' },
  handyman: { title: 'Weekend Yard & Errand Handyman Job', desc: 'Basic painting, fence patch, and furniture moving (no trade cert needed).' },
};

export function hasTradeQualification(state: GameState, tradeId: TradeId): boolean {
  return (state.earnedTrades ?? []).some((t) => t.tradeId === tradeId);
}

export function enrollInTradeCourse(
  state: GameState,
  tradeId: TradeId,
  paymentMode: 'cash' | 'student_loan' = 'cash'
): { state: GameState; ok: boolean; message: string } {
  if (state.inPrisonYears > 0 || state.actionPoints <= 0) {
    return { state, ok: false, message: 'No action points left or currently incarcerated.' };
  }
  if (state.activeTradeCourse) {
    return {
      state,
      ok: false,
      message: `Already enrolled in ${state.activeTradeCourse.title}. Finish it first.`,
    };
  }
  const spec = TRADE_CATALOG.find((t) => t.id === tradeId);
  if (!spec) return { state, ok: false, message: 'Trade course not found.' };
  if (hasTradeQualification(state, tradeId)) {
    return { state, ok: false, message: `You already hold ${spec.title}.` };
  }

  let nextState = state;
  let nextDebt = state.bankDebt;
  const nextLoans = [...(state.loans ?? [])];

  if (paymentMode === 'cash') {
    if (state.bankBalance < spec.tuition) {
      return {
        state,
        ok: false,
        message: `Need ${formatMoney(spec.tuition)} cash (or pick 0% Student Loan).`,
      };
    }
    nextState = logBankTransaction(
      state,
      spec.tuition,
      'outflow',
      'misc',
      `Technical College Tuition: ${spec.title}`
    );
  } else {
    nextDebt += spec.tuition;
    const existing = nextLoans.find((l) => l.type === 'student' && !l.paidOff);
    if (existing) {
      existing.principal += spec.tuition;
      existing.balance += spec.tuition;
    } else {
      nextLoans.push({
        id: `loan_student_trade_${state.year}_${Math.random().toString(36).slice(2, 6)}`,
        type: 'student',
        label: `Student Loan — ${spec.title}`,
        principal: spec.tuition,
        interestRate: 0,
        balance: spec.tuition,
        annualInterestAdded: 0,
        totalInterestAccrued: 0,
        lastPaymentYear: state.year,
        originYear: state.year,
        yearsMissedPayment: 0,
      });
    }
  }

  const course: ActiveTradeCourse = {
    tradeId: spec.id,
    title: spec.title,
    yearsRemaining: spec.years,
    totalYears: spec.years,
    tuitionTotal: spec.tuition,
    paidViaLoan: paymentMode === 'student_loan',
  };

  return {
    state: {
      ...nextState,
      actionPoints: state.actionPoints - 1,
      bankDebt: nextDebt,
      loans: nextLoans,
      activeTradeCourse: course,
      logs: [
        makeLog(
          state.age,
          state.year,
          'career',
          `Enrolled in Technical College: ${spec.shortLabel}`,
          `Started ${spec.title} (${spec.years} yr · ${formatMoney(spec.tuition)} ${paymentMode === 'student_loan' ? 'via 0% Student Loan' : 'cash'}). Unlocks ${spec.shortLabel} hustle gigs in Vacancies!`
        ),
        ...nextState.logs,
      ].slice(0, 80),
    },
    ok: true,
    message: `Enrolled in ${spec.title}! Complete 1 year to unlock ${spec.shortLabel} hustle gigs.`,
  };
}

export function advanceTradeCourseYear(
  state: GameState,
  nextAge: number,
  nextYear: number
): {
  activeTradeCourse: ActiveTradeCourse | null;
  earnedTrades: EarnedTradeQualification[];
  smartsDelta: number;
  extraLogs: LifeLogEntry[];
} {
  const existing = state.earnedTrades ?? [];
  if (!state.activeTradeCourse) {
    return { activeTradeCourse: null, earnedTrades: existing, smartsDelta: 0, extraLogs: [] };
  }
  const c = state.activeTradeCourse;
  const rem = Math.max(0, c.yearsRemaining - 1);
  if (rem === 0) {
    const earned: EarnedTradeQualification = {
      id: `trade_${c.tradeId}_${nextYear}`,
      tradeId: c.tradeId,
      title: c.title,
      completedYear: nextYear,
    };
    return {
      activeTradeCourse: null,
      earnedTrades: [...existing, earned],
      smartsDelta: 4,
      extraLogs: [
        makeLog(
          nextAge,
          nextYear,
          'victory',
          `Technical College Grad: ${c.title}!`,
          `Skilled trade unlocked! Check Vacancies for 0 AP side-hustle gigs paying quick Pula.`
        ),
      ],
    };
  }
  return {
    activeTradeCourse: { ...c, yearsRemaining: rem },
    earnedTrades: existing,
    smartsDelta: 2,
    extraLogs: [],
  };
}

export function generateTradeHustleGigs(
  state: GameState,
  rng: Rng = Math.random
): TradeHustleGig[] {
  const repeatMult = 1 + Math.min(0.6, (state.hustleRepeatClients ?? 0) * 0.08);
  const ownedIds = new Set((state.earnedTrades ?? []).map((t) => t.tradeId));
  const gigs: TradeHustleGig[] = [];

  // Always offer 1 unskilled handyman fallback gig
  const hmClient = GIG_CLIENTS[Math.floor(rng() * GIG_CLIENTS.length)] ?? GIG_CLIENTS[0];
  gigs.push({
    id: `gig_handyman_${state.year}_${Math.floor(rng() * 9999)}`,
    tradeId: 'handyman',
    tradeLabel: 'No Trade Cert Required',
    clientName: hmClient.name,
    clientPhone: hmClient.phone,
    title: GIG_TEMPLATES.handyman.title,
    description: GIG_TEMPLATES.handyman.desc,
    fee: Math.round((550 + rng() * 350) * repeatMult),
    scamDeposit: Math.round((700 + rng() * 300)),
    stressCost: 16,
    location: hmClient.loc,
  });

  // Include all earned trades first, plus up to 3 preview locked trades so player sees progression
  const earnedList = TRADE_CATALOG.filter((t) => ownedIds.has(t.id));
  const lockedList = TRADE_CATALOG.filter((t) => !ownedIds.has(t.id));
  const selected = [...earnedList, ...lockedList.slice(0, Math.max(2, 4 - earnedList.length))];

  for (const spec of selected) {
    const client = GIG_CLIENTS[Math.floor(rng() * GIG_CLIENTS.length)] ?? GIG_CLIENTS[0];
    const tpl = GIG_TEMPLATES[spec.id];
    const fee = Math.round((spec.baseGigFee * (0.9 + rng() * 0.35)) * repeatMult);
    gigs.push({
      id: `gig_${spec.id}_${state.year}_${Math.floor(rng() * 9999)}`,
      tradeId: spec.id,
      tradeLabel: spec.shortLabel,
      clientName: client.name,
      clientPhone: client.phone,
      title: tpl.title,
      description: tpl.desc,
      fee,
      scamDeposit: Math.round(fee * 1.35),
      stressCost: 18,
      location: client.loc,
    });
  }

  return gigs;
}

export function workTradeHustleGig(
  state: GameState,
  gigId: string,
  mode: 'honest' | 'scam',
  rng: Rng = Math.random
): { state: GameState; ok: boolean; sued: boolean; message: string } {
  if (state.inPrisonYears > 0) {
    return { state, ok: false, sued: false, message: 'Cannot work side hustles while incarcerated.' };
  }
  const gig = (state.hustleGigs ?? []).find((g) => g.id === gigId);
  if (!gig) return { state, ok: false, sued: false, message: 'Gig no longer available.' };
  if (gig.tradeId !== 'handyman' && !hasTradeQualification(state, gig.tradeId)) {
    return {
      state,
      ok: false,
      sued: false,
      message: `Requires Technical College certificate: ${gig.tradeLabel}.`,
    };
  }

  // 0 AP cost — increases Stress & fatigue risk if spammed in same half-year turn!
  const doneThisHalf = (state.hustleGigsDoneThisHalf ?? 0) + 1;
  const spamExtraStress = doneThisHalf >= 3 ? (doneThisHalf - 2) * 8 : 0;
  const nextStress = clamp((state.stress ?? 15) + gig.stressCost + spamExtraStress);
  const fatigueHit = nextStress >= 80 ? -6 : 0;
  const nextHealth = clamp((state.health ?? 80) + fatigueHit);
  const remainingGigs = (state.hustleGigs ?? []).filter((g) => g.id !== gigId);

  if (mode === 'honest') {
    const afterCash = logBankTransaction(
      state,
      gig.fee,
      'inflow',
      'salary',
      `Trade Hustle Completed (${gig.tradeLabel}): ${gig.title} (+${formatMoney(gig.fee)})`
    );
    const repeatClients = (state.hustleRepeatClients ?? 0) + 1;
    const msg = `Did the job well! Earned ${formatMoney(gig.fee)} (0 AP, +${gig.stressCost + spamExtraStress} Stress). Repeat clients: ${repeatClients}${fatigueHit < 0 ? ' — High fatigue (-6 Health)!' : ''}.`;
    return {
      state: {
        ...afterCash,
        hustleGigs: remainingGigs,
        hustleGigsDoneThisHalf: doneThisHalf,
        hustleRepeatClients: repeatClients,
        stress: nextStress,
        health: nextHealth,
        homeWardTrust: clamp((state.homeWardTrust ?? 20) + 1),
        stats: { ...afterCash.stats, integrity: clamp(afterCash.stats.integrity + 1) },
        logs: [
          makeLog(state.age, state.year, 'finance', `Hustle Completed: ${gig.title} (+${formatMoney(gig.fee)})`, msg),
          ...afterCash.logs,
        ].slice(0, 80),
      },
      ok: true,
      sued: false,
      message: msg,
    };
  }

  // SCAM: Take deposit & run! Big quick cash, risk client call + Judge lawsuit!
  const afterCash = logBankTransaction(
    state,
    gig.scamDeposit,
    'inflow',
    'crime',
    `Deposit Taken & Abandoned (${gig.clientName}): ${gig.title} (+${formatMoney(gig.scamDeposit)})`
  );
  const caught = rng() < 0.58;
  const dlg = pickDialogueForState(afterCash, 'ally', 'scammed_client', rng);

  if (!caught) {
    const msg = `Pocketed ${formatMoney(gig.scamDeposit)} deposit and vanished! Client hasn't filed yet (+14 Heat).`;
    return {
      state: {
        ...afterCash,
        spokenDialogueHistory: dlg.spokenDialogueHistory,
        hustleGigs: remainingGigs,
        hustleGigsDoneThisHalf: doneThisHalf,
        stress: nextStress,
        health: nextHealth,
        crimeHeat: clamp(afterCash.crimeHeat + 14),
        stats: { ...afterCash.stats, integrity: clamp(afterCash.stats.integrity - 4) },
        logs: [
          makeLog(state.age, state.year, 'scandal', `Scammed Client Deposit: ${gig.title} (+${formatMoney(gig.scamDeposit)})`, msg),
          ...afterCash.logs,
        ].slice(0, 80),
      },
      ok: true,
      sued: false,
      message: msg,
    };
  }

  const fine = Math.round(gig.scamDeposit * 0.55) + 800;
  const msg = `SCAM EXPOSED! ${gig.clientName} called angrily and sued you in Court!`;
  return {
    state: {
      ...afterCash,
      spokenDialogueHistory: dlg.spokenDialogueHistory,
      hustleGigs: remainingGigs,
      hustleGigsDoneThisHalf: doneThisHalf,
      stress: clamp(nextStress + 12),
      health: nextHealth,
      crimeHeat: clamp(afterCash.crimeHeat + 20),
      homeWardTrust: clamp((state.homeWardTrust ?? 20) - 4),
      stats: { ...afterCash.stats, integrity: clamp(afterCash.stats.integrity - 7), approval: clamp(afterCash.stats.approval - 3) },
      phoneCallLog: [
        {
          id: `call_scam_${state.year}_${Math.random().toString(36).slice(2, 7)}`,
          callerName: gig.clientName,
          phoneNumber: gig.clientPhone,
          direction: 'incoming' as const,
          summary: `Angry scammed client: "${dlg.text}"`,
          year: state.year,
          timestamp: `Yr ${state.year}`,
          isScandalOrDebt: true,
        },
        ...(afterCash.phoneCallLog ?? []),
      ].slice(0, 50),
      activeModal: {
        type: 'incoming_call',
        call: {
          loanId: `scam_${gig.id}`,
          callerKind: 'ally',
          callerName: gig.clientName,
          callerBadge: 'Angry Scammed Client',
          roleTitle: 'Client Complainant',
          phoneNumber: gig.clientPhone,
          direction: 'incoming',
          callSubject: 'scammed_client',
          amountOwed: gig.scamDeposit + fine,
          dueYear: state.year,
          lineText: dlg.text,
          situation: 'scammed_client',
          phase: 'connected',
          gigId: gig.id,
        },
      },
      logs: [
        makeLog(state.age, state.year, 'scandal', `Client Sued Over Scammed Deposit (${gig.clientName})`, `${dlg.text} Court claim: ${formatMoney(gig.scamDeposit + fine)}.`),
        ...afterCash.logs,
      ].slice(0, 80),
    },
    ok: true,
    sued: true,
    message: msg,
  };
}

export function resolveClientScamCourtChoice(
  state: GameState,
  choice: 'repay_and_fine' | 'contest_default'
): GameState {
  if (state.activeModal.type !== 'court_summons' || state.activeModal.summonsKind !== 'client_scam') {
    return { ...state, activeModal: { type: 'none' } };
  }
  const modal = state.activeModal;
  const totalDue = Math.round(modal.amountDue + modal.legalFees);

  if (choice === 'repay_and_fine' && state.bankBalance >= totalDue) {
    const after = logBankTransaction(
      state,
      totalDue,
      'outflow',
      'legal_settlement',
      `Court Order: Scammed Client Repayment & Fine (${modal.complainantName ?? 'Client'})`
    );
    return {
      ...after,
      activeModal: { type: 'none' },
      stats: { ...after.stats, integrity: clamp(after.stats.integrity - 2) },
      logs: [
        makeLog(
          state.age,
          state.year,
          'finance',
          `Settled Client Scam Judgment (-${formatMoney(totalDue)})`,
          `Repaid deposit plus court fine to ${modal.complainantName ?? 'client'}. Clean record warning issued (no conviction if first offence).`
        ),
        ...after.logs,
      ].slice(0, 80),
    };
  }

  // Default / cannot pay -> records Clean Record warning / Fraud caution!
  const paid = Math.min(Math.round(state.bankBalance), totalDue);
  const after = paid > 0
    ? logBankTransaction(state, paid, 'outflow', 'legal_fine', `Client Scam Court Penalty (${modal.complainantName ?? 'Client'})`)
    : state;
  const warningLabel = 'Contractor Deposit Fraud Judgment';
  return {
    ...after,
    activeModal: { type: 'none' },
    criminalRecord: after.criminalRecord.includes(warningLabel)
      ? after.criminalRecord
      : [...after.criminalRecord, warningLabel],
    stats: { ...after.stats, integrity: clamp(after.stats.integrity - 8), approval: clamp(after.stats.approval - 5) },
    logs: [
      makeLog(
        state.age,
        state.year,
        'scandal',
        `Judgment Entered: ${warningLabel}`,
        `Clean Record breached! Forced repayment ${formatMoney(paid)} and official court caution recorded.`
      ),
      ...after.logs,
    ].slice(0, 80),
  };
}

export function runTuckshopHustle(
  state: GameState,
  mode: 'safe' | 'contraband',
  rng: Rng = Math.random
): { state: GameState; ok: boolean; busted: boolean; profit: number; message: string } {
  if (state.inPrisonYears > 0) {
    return { state, ok: false, busted: false, profit: 0, message: 'Cannot run tuckshop while incarcerated.' };
  }
  const hasTuckshop = state.businesses.some((b) => b.id === 'biz_tuckshop');
  if (!hasTuckshop) {
    return { state, ok: false, busted: false, profit: 0, message: 'Buy a Neighborhood Tuckshop first.' };
  }
  const tuck = state.businesses.find((b) => b.id === 'biz_tuckshop');
  const lvl = tuck?.level ?? 1;

  if (mode === 'safe') {
    const profit = Math.round((850 + rng() * 550) * lvl);
    const after = logBankTransaction(
      state,
      profit,
      'inflow',
      'business',
      `Tuckshop Sales (Snacks & Airtime): +${formatMoney(profit)}`
    );
    return {
      state: {
        ...after,
        logs: [
          makeLog(state.age, state.year, 'finance', `Tuckshop Safe Trade (+${formatMoney(profit)})`, 'Sold snacks, cold drinks, and airtime safely with zero police risk.'),
          ...after.logs,
        ].slice(0, 80),
      },
      ok: true,
      busted: false,
      profit,
      message: `Sold snacks & airtime safely for +${formatMoney(profit)}!`,
    };
  }

  // Secretly sell contraband/drugs — huge payout, high Police bust risk!
  const busted = rng() < 0.44;
  if (!busted) {
    const profit = Math.round((3800 + rng() * 2400) * lvl);
    const after = logBankTransaction(
      state,
      profit,
      'inflow',
      'crime',
      `Tuckshop Back-Room Contraband Profit: +${formatMoney(profit)}`
    );
    return {
      state: {
        ...after,
        crimeHeat: clamp(after.crimeHeat + 18),
        stats: { ...after.stats, integrity: clamp(after.stats.integrity - 4) },
        logs: [
          makeLog(state.age, state.year, 'scandal', `Tuckshop Contraband Hustle (+${formatMoney(profit)})`, 'Back-room sales brought massive cash (+18 Heat). Police patrol risk rising!'),
          ...after.logs,
        ].slice(0, 80),
      },
      ok: true,
      busted: false,
      profit,
      message: `Contraband sold discreetly for +${formatMoney(profit)} (+18 Heat)! Watch out for police raids.`,
    };
  }

  const seizureFine = Math.min(Math.round(state.bankBalance), Math.round(4500 * lvl));
  const after = seizureFine > 0
    ? logBankTransaction(state, seizureFine, 'outflow', 'crime', `Police Tuckshop Bust Fine & Stock Seizure (-${formatMoney(seizureFine)})`)
    : state;
  const offense = 'Contraband / Narcotics Distribution (Tuckshop Raid)';
  return {
    state: {
      ...after,
      crimeHeat: clamp(after.crimeHeat + 30),
      criminalRecord: after.criminalRecord.includes(offense) ? after.criminalRecord : [...after.criminalRecord, offense],
      inPrisonYears: after.crimeHeat >= 75 ? Math.max(after.inPrisonYears, 1) : after.inPrisonYears,
      stats: { ...after.stats, approval: clamp(after.stats.approval - 12), integrity: clamp(after.stats.integrity - 14) },
      unreadChronicle: (after.unreadChronicle ?? 0) + 1,
      chronicleArticles: [
        {
          id: `chr_tuck_bust_${state.year}_${Math.random().toString(36).slice(2, 6)}`,
          year: state.year,
          editionNumber: Math.max(1, state.year - 2025),
          section: 'scandal' as const,
          kicker: 'POLICE RAID',
          headline: `Police Bust ${state.playerName}'s Tuckshop Over Secret Contraband`,
          body: `Narcotics officers raided the back room, seized stock and ${formatMoney(seizureFine)}, and logged a criminal record scandal.`,
          isPlayerStory: true,
          isLead: true,
        },
        ...(after.chronicleArticles ?? []),
      ].slice(0, 60),
      logs: [
        makeLog(
          state.age,
          state.year,
          'scandal',
          `POLICE BUST: Tuckshop Contraband Raid! (-${formatMoney(seizureFine)})`,
          `Arrested for selling contraband out of your tuckshop! Criminal record logged (-12% Approval, -14% Integrity).`
        ),
        ...after.logs,
      ].slice(0, 80),
    },
    ok: true,
    busted: true,
    profit: -seizureFine,
    message: `BUSTED! Police raided your tuckshop, seized ${formatMoney(seizureFine)}, and added a criminal record!`,
  };
}
