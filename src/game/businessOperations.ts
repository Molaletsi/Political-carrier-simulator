import { pickDialogueForState } from '../data/characterDialogues';
import type {
  BusinessManagerProfile,
  BusinessOperationRecord,
  CompanyAccountStatementEntry,
  GameState,
  LifeLogEntry,
} from '../types/game';
import { BUSINESS_CATALOG, COMPANY_TYPE_CATALOG } from './constants';
import { clamp, formatMoney, makeLog, type Rng } from './engine';
import { logBankTransaction } from './loanUnderwriting';
import { getPartyRallyCapacity, getPartyRallyDiscount } from './expandedSystems';

const MANAGER_NAMES = [
  'Kagiso Mogae', 'Mpho Dintwa', 'Tshepo Rampa', 'Lesedi Masire',
  'Oatile Kebonang', 'Gorata Molefe', 'Phenyo Naledi', 'Amantle Khumalo',
];

export interface ManagerCandidate {
  id: string;
  name: string;
  trust: number;
  competence: number;
  annualSalary: number;
  trait: string;
}

export function getManagerCandidates(
  entityKind: BusinessOperationRecord['entityKind'],
  year: number,
  rng: Rng = Math.random
): ManagerCandidate[] {
  const baseSalary = entityKind === 'supermarket' ? 42000 : entityKind === 'company' ? 32000 : 12000;
  const pickName = (idx: number) =>
    MANAGER_NAMES[(Math.floor(rng() * MANAGER_NAMES.length) + idx) % MANAGER_NAMES.length] ?? 'Kagiso Mogae';

  return [
    {
      id: `mgr_cand_high_${year}_${Math.floor(rng() * 999)}`,
      name: pickName(0),
      trust: 84 + Math.floor(rng() * 14),
      competence: 80 + Math.floor(rng() * 16),
      annualSalary: Math.round(baseSalary * 1.45),
      trait: 'Ex-Auditor · Honest & Sharp',
    },
    {
      id: `mgr_cand_mid_${year}_${Math.floor(rng() * 999)}`,
      name: pickName(3),
      trust: 62 + Math.floor(rng() * 16),
      competence: 62 + Math.floor(rng() * 18),
      annualSalary: baseSalary,
      trait: 'Balanced · Needs Check-ins',
    },
    {
      id: `mgr_cand_low_${year}_${Math.floor(rng() * 999)}`,
      name: pickName(6),
      trust: 28 + Math.floor(rng() * 24),
      competence: 45 + Math.floor(rng() * 28),
      annualSalary: Math.round(baseSalary * 0.55),
      trait: 'Cheap Wage · Sticky Fingers Risk',
    },
  ];
}

export function getOrCreateBusinessOpRecord(
  state: GameState,
  entityId: string,
  entityName: string,
  entityKind: BusinessOperationRecord['entityKind']
): BusinessOperationRecord {
  const existing = state.businessOperations?.[entityId];
  if (existing) return existing;

  const monthlyRevenue = entityKind === 'supermarket' ? 14500 : entityKind === 'tuckshop' ? 1100 : 8500;
  const supplierExpenses = entityKind === 'supermarket' ? 5200 : entityKind === 'tuckshop' ? 420 : 2800;
  const payrollExpenses = entityKind === 'supermarket' ? 2800 : entityKind === 'tuckshop' ? 180 : 1900;

  return {
    entityId,
    entityName,
    entityKind,
    manager: null,
    statements: [],
    monthlyRevenue,
    supplierExpenses,
    payrollExpenses,
    lastNetProfit: (monthlyRevenue - supplierExpenses - payrollExpenses) * 12,
  };
}

export function hireBusinessManager(
  state: GameState,
  entityId: string,
  entityName: string,
  entityKind: BusinessOperationRecord['entityKind'],
  candidate: ManagerCandidate
): { state: GameState; ok: boolean; message: string } {
  if (state.inPrisonYears > 0) {
    return { state, ok: false, message: 'Cannot hire managers while incarcerated.' };
  }
  const hiringFee = Math.round(candidate.annualSalary * 0.15);
  if (state.bankBalance < hiringFee) {
    return { state, ok: false, message: `Need ${formatMoney(hiringFee)} signing fee to hire ${candidate.name}.` };
  }
  const cur = getOrCreateBusinessOpRecord(state, entityId, entityName, entityKind);
  const manager: BusinessManagerProfile = {
    id: `mgr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: candidate.name,
    trust: candidate.trust,
    competence: candidate.competence,
    annualSalary: candidate.annualSalary,
    hiredYear: state.year,
    trait: candidate.trait,
    suspectFlag: false,
  };
  const after = logBankTransaction(
    state,
    hiringFee,
    'outflow',
    'business',
    `Hired Manager ${manager.name} for ${entityName} (-${formatMoney(hiringFee)})`
  );
  return {
    state: {
      ...after,
      businessOperations: {
        ...(after.businessOperations ?? {}),
        [entityId]: { ...cur, manager },
      },
      logs: [
        makeLog(
          state.age,
          state.year,
          'finance',
          `Assigned Manager: ${manager.name} (${entityName})`,
          `Trust ${manager.trust}% · Competence ${manager.competence}% · ${formatMoney(manager.annualSalary)}/yr.`
        ),
        ...after.logs,
      ].slice(0, 80),
    },
    ok: true,
    message: `Assigned ${manager.name} to manage ${entityName}!`,
  };
}

export function fireBusinessManager(
  state: GameState,
  entityId: string
): { state: GameState; ok: boolean; message: string } {
  const cur = state.businessOperations?.[entityId];
  if (!cur?.manager) return { state, ok: false, message: 'No manager assigned.' };
  const name = cur.manager.name;
  return {
    state: {
      ...state,
      businessOperations: {
        ...(state.businessOperations ?? {}),
        [entityId]: { ...cur, manager: null },
      },
      logs: [
        makeLog(state.age, state.year, 'finance', `Fired Manager ${name} (${cur.entityName})`, 'Removed manager from payroll and account access.'),
        ...state.logs,
      ].slice(0, 80),
    },
    ok: true,
    message: `Fired ${name} from ${cur.entityName}.`,
  };
}

export function confrontBusinessManager(
  state: GameState,
  entityId: string,
  statementEntryId: string,
  rng: Rng = Math.random
): GameState {
  const cur = state.businessOperations?.[entityId];
  const entry = cur?.statements.find((s) => s.id === statementEntryId);
  if (!cur?.manager || !entry) return state;

  const dlg = pickDialogueForState(state, 'ally', 'manager_excuses', rng);
  return {
    ...state,
    spokenDialogueHistory: dlg.spokenDialogueHistory,
    activeModal: {
      type: 'incoming_call',
      call: {
        loanId: `mgr_${statementEntryId}`,
        callerKind: 'worker',
        callerName: cur.manager.name,
        callerBadge: `${cur.entityName} Manager`,
        roleTitle: 'Manager Under Audit',
        phoneNumber: '71 884 203',
        direction: 'outgoing',
        callSubject: 'manager_confrontation',
        entityId,
        statementEntryId,
        amountOwed: Math.abs(entry.amount),
        dueYear: state.year,
        lineText: dlg.text,
        situation: 'manager_excuses',
        phase: 'connected',
      },
    },
  };
}

export function sueManagerInCourt(
  state: GameState,
  entityId: string,
  statementEntryId: string
): GameState {
  const cur = state.businessOperations?.[entityId];
  const entry = cur?.statements.find((s) => s.id === statementEntryId);
  if (!cur?.manager || !entry) return state;

  const missingAmount = Math.abs(entry.amount);
  return {
    ...state,
    activeModal: {
      type: 'court_summons',
      summonsKind: 'manager_embezzlement',
      chargeTitle: `Manager Embezzlement Claim (${cur.entityName})`,
      complainantName: cur.manager.name,
      entityId,
      statementEntryId,
      loanId: `mgr_suit_${statementEntryId}`,
      loanLabel: `Embezzlement Case vs ${cur.manager.name}`,
      amountDue: missingAmount,
      legalFees: 1200,
      extensionDeadlineYear: state.year,
      seizureRiskText: `Take ${cur.manager.name} before the Magistrate's Court to recover missing business funds from "${entry.label}".`,
    },
  };
}

export function resolveManagerEmbezzlementCourtChoice(
  state: GameState,
  choice: 'recover_and_jail' | 'settle_partial'
): GameState {
  if (state.activeModal.type !== 'court_summons' || state.activeModal.summonsKind !== 'manager_embezzlement') {
    return { ...state, activeModal: { type: 'none' } };
  }
  const modal = state.activeModal;
  const entityId = modal.entityId ?? '';
  const cur = state.businessOperations?.[entityId];
  const recovered = choice === 'recover_and_jail' ? modal.amountDue : Math.round(modal.amountDue * 0.65);

  const after = logBankTransaction(
    state,
    recovered,
    'inflow',
    'business',
    `Embezzlement Recovery (${modal.complainantName ?? 'Manager'}): +${formatMoney(recovered)}`
  );

  const nextOps = { ...(after.businessOperations ?? {}) };
  if (cur) {
    nextOps[entityId] = {
      ...cur,
      manager: choice === 'recover_and_jail' ? null : cur.manager ? { ...cur.manager, suspectFlag: false } : null,
      statements: [
        {
          id: `bstmt_rec_${state.year}_${Math.random().toString(36).slice(2, 6)}`,
          year: state.year,
          halfYear: state.halfYear ?? 0,
          kind: 'embezzlement_recovery' as const,
          label: `Court Recovery from ${modal.complainantName ?? 'Manager'}`,
          amount: recovered,
          resolved: true,
        },
        ...cur.statements.map((s) =>
          s.id === modal.statementEntryId ? { ...s, resolved: true } : s
        ),
      ].slice(0, 60),
    };
  }

  return {
    ...after,
    businessOperations: nextOps,
    activeModal: { type: 'none' },
    stats: { ...after.stats, integrity: clamp(after.stats.integrity + 3) },
    logs: [
      makeLog(
        state.age,
        state.year,
        'victory',
        `Manager Embezzlement Ruling: Recovered ${formatMoney(recovered)}!`,
        `${choice === 'recover_and_jail' ? 'Judge ordered full repayment & fired manager.' : 'Accepted partial settlement out of court.'}`
      ),
      ...after.logs,
    ].slice(0, 80),
  };
}

export function processAnnualBusinessOperations(
  state: GameState,
  nextAge: number,
  nextYear: number,
  rng: Rng = Math.random
): {
  businessOperations: Record<string, BusinessOperationRecord>;
  extraCashDelta: number;
  extraLogs: LifeLogEntry[];
} {
  const ops: Record<string, BusinessOperationRecord> = { ...(state.businessOperations ?? {}) };
  let extraCashDelta = 0;
  const extraLogs: LifeLogEntry[] = [];

  const entities: { id: string; name: string; kind: BusinessOperationRecord['entityKind']; baseRev: number; baseExp: number }[] = [];

  for (const c of state.companies ?? []) {
    const spec = COMPANY_TYPE_CATALOG.find((x) => x.id === c.type);
    entities.push({
      id: c.id,
      name: c.name,
      kind: c.type === 'retail' ? 'supermarket' : 'company',
      baseRev: Math.max(12000, Math.round((spec?.baseRevenue ?? 15000) * c.branches)),
      baseExp: Math.round((spec?.baseRevenue ?? 15000) * 0.45 * c.branches),
    });
  }
  for (const b of state.businesses ?? []) {
    const spec = BUSINESS_CATALOG.find((x) => x.id === b.id);
    if (b.id === 'biz_tuckshop' || b.id === 'biz_supermarket') {
      entities.push({
        id: b.id,
        name: spec?.name ?? b.id,
        kind: b.id === 'biz_supermarket' ? 'supermarket' : 'tuckshop',
        baseRev: Math.round((spec?.baseIncome ?? 5000) * b.level * 1.4),
        baseExp: Math.round((spec?.baseIncome ?? 5000) * b.level * 0.55),
      });
    }
  }

  for (const ent of entities) {
    const cur = getOrCreateBusinessOpRecord({ ...state, businessOperations: ops }, ent.id, ent.name, ent.kind);
    const mgr = cur.manager;
    const compMult = mgr ? 0.9 + mgr.competence * 0.004 : 1.0;
    const annualRev = Math.round(ent.baseRev * compMult);
    const supplierExp = Math.round(ent.baseExp * 0.65);
    const payrollExp = Math.round(ent.baseExp * 0.35 + (mgr?.annualSalary ?? 0));

    const newStmts: CompanyAccountStatementEntry[] = [
      {
        id: `bstmt_rev_${ent.id}_${nextYear}`,
        year: nextYear,
        halfYear: 0,
        kind: 'revenue',
        label: ent.kind === 'supermarket' ? 'Retail Checkout & Wholesale Revenue' : 'Operating Revenue',
        amount: annualRev,
      },
      {
        id: `bstmt_sup_${ent.id}_${nextYear}`,
        year: nextYear,
        halfYear: 0,
        kind: 'expense',
        label: ent.kind === 'supermarket' ? 'Supplier Stock & Cold-Chain Restock' : 'Operating & Stock Expenses',
        amount: -supplierExp,
      },
      {
        id: `bstmt_pay_${ent.id}_${nextYear}`,
        year: nextYear,
        halfYear: 0,
        kind: 'expense',
        label: mgr ? `Staff Payroll & Manager (${mgr.name})` : 'Staff Payroll',
        amount: -payrollExp,
      },
    ];

    let stolen = 0;
    let nextMgr = mgr;
    if (mgr) {
      const theftChance = mgr.trust < 45 ? 0.7 : mgr.trust < 68 ? 0.32 : 0.04;
      if (rng() < theftChance) {
        stolen = Math.max(1200, Math.round(annualRev * (0.12 + rng() * 0.14)));
        extraCashDelta -= stolen;
        nextMgr = { ...mgr, suspectFlag: true };
        newStmts.unshift({
          id: `bstmt_sus_${ent.id}_${nextYear}_${Math.floor(rng() * 999)}`,
          year: nextYear,
          halfYear: 0,
          kind: 'suspicious',
          label: `Suspicious Withdrawal — Unexplained Cash Shortfall (${mgr.name})`,
          amount: -stolen,
          suspicious: true,
          resolved: false,
          managerName: mgr.name,
        });
        extraLogs.push(
          makeLog(
            nextAge,
            nextYear,
            'scandal',
            `Missing Funds Alert at ${ent.name}! (-${formatMoney(stolen)})`,
            `Account statement flagged a suspicious withdrawal tied to manager ${mgr.name}. Confront, fire, or sue them in Businesses!`
          )
        );
      }
    }

    const netProfit = annualRev - supplierExp - payrollExp - stolen;
    newStmts.unshift({
      id: `bstmt_net_${ent.id}_${nextYear}`,
      year: nextYear,
      halfYear: 0,
      kind: 'net_profit',
      label: `Annual Net Profit (${nextYear})`,
      amount: netProfit,
    });

    ops[ent.id] = {
      ...cur,
      entityName: ent.name,
      entityKind: ent.kind,
      manager: nextMgr,
      monthlyRevenue: Math.round(annualRev / 12),
      supplierExpenses: Math.round(supplierExp / 12),
      payrollExpenses: Math.round(payrollExp / 12),
      lastNetProfit: netProfit,
      statements: [...newStmts, ...cur.statements].slice(0, 60),
    };
  }

  return { businessOperations: ops, extraCashDelta, extraLogs };
}

export interface PartyHQStatsSnapshot {
  partyId: string;
  treasury: number;
  debt: number;
  membersCount: number;
  branchesCount: number;
  partyConfidence: number;
  partyMembershipYears: number;
  eldersGoodwill: number;
  primaryBackingBonus: number;
  playerPartyRole: string;
  isPartyLeader: boolean;
  playerLoyalty: number;
  headOfficeOwned: boolean;
  ralliesUsedThisHalf: number;
  rallyCap: number;
  rallyDiscountPct: number;
  sedans: number;
  bakkies: number;
  soundTrucks: number;
  buses: number;
  regionalOffices: number;
  rallyGrounds: number;
  manifestoCount: number;
  playerSponsoredTotal: number;
  treasurerEmbezzledTotal: number;
}

export function getPartyHQStatsSnapshot(state: GameState): PartyHQStatsSnapshot {
  const assets = state.partyAssets[state.playerPartyId];
  return {
    partyId: state.playerPartyId,
    treasury: assets.partyTreasury,
    debt: assets.partyDebt,
    membersCount: assets.partyMembersCount ?? 1200,
    branchesCount: assets.partyBranchesCount ?? 14,
    partyConfidence: state.partyConfidence ?? 70,
    partyMembershipYears: state.partyMembershipYears ?? 0,
    eldersGoodwill: state.eldersGoodwill ?? 35,
    primaryBackingBonus: state.primaryBackingBonus ?? 0,
    playerPartyRole: state.playerPartyRole ? state.playerPartyRole.replace(/_/g, ' ') : 'Member',
    isPartyLeader: Boolean(state.isPartyLeader),
    playerLoyalty: state.stats.loyalty,
    headOfficeOwned: assets.headOffice,
    ralliesUsedThisHalf: assets.ralliesUsedThisHalf,
    rallyCap: getPartyRallyCapacity(assets),
    rallyDiscountPct: Math.round(getPartyRallyDiscount(assets) * 100),
    sedans: assets.sedans,
    bakkies: assets.bakkies,
    soundTrucks: assets.soundTrucks,
    buses: assets.buses,
    regionalOffices: assets.regionalOffices,
    rallyGrounds: assets.rallyGrounds,
    manifestoCount: assets.manifestoPromises.length,
    playerSponsoredTotal: state.sponsoredParties?.[state.playerPartyId] ?? 0,
    treasurerEmbezzledTotal: state.treasurerEmbezzledTotal ?? 0,
  };
}
