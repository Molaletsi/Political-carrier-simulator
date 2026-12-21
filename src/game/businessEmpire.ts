import {
  COMPANY_TYPE_CATALOG,
  EQUIPMENT_CATALOG,
  INITIAL_RIVAL_TYCOONS,
  PARTIES,
  RIVAL_TENDER_WINNERS,
  RUMOR_HANDLES,
  TENDER_POOL,
  WORKER_ROLE_CATALOG,
} from './constants';
import { getSectorCompanyAdvantage } from './workplaceSystems';
import { getLeagueSponsorTenderBonus } from './soccerLeague';
import { checkDormantJudgmentOnAssetPurchase } from './loanUnderwriting';
import type {
  ActiveTenderContract,
  BusinessLawsuit,
  BusinessSectorId,
  CompanyProfile,
  CompanyWageTier,
  EmployeeCandidate,
  EquipmentId,
  EquipmentSpec,
  ExperienceTier,
  GameState,
  HiredEmployee,
  LifeLogEntry,
  PartyId,
  RivalTycoon,
  RumorItem,
  SponsorshipGiftKind,
  TenderBidMethod,
  TenderBidOutcome,
  TenderChecklistItem,
  TenderEligibilityResult,
  TenderOperationStatus,
  TenderShiftSchedule,
  TenderSpec,
  TenderWageLevel,
  WorkerRole,
  WorkerRoleSpec,
} from '../types/game';

export type EmpireRng = () => number;

function clamp(n: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, n));
}

function fmt(amount: number): string {
  const abs = Math.abs(Math.round(amount));
  const sign = amount < 0 ? '-' : '';
  return `${sign}$${abs.toLocaleString('en-US')}`;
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
  rng: EmpireRng = Math.random
): RumorItem {
  const isWa = rng() < 0.65;
  const pool = isWa ? RUMOR_HANDLES.whatsapp : RUMOR_HANDLES.social;
  const handle = pool[Math.floor(rng() * pool.length)] ?? '@CivicPulse';
  return {
    id: `rum_${year}_${Math.random().toString(36).slice(2, 9)}`,
    handle,
    channel: isWa ? 'WhatsApp Group' : 'CivicPulse',
    text,
    sentiment,
    year,
  };
}

function partyLabel(state: GameState, pid: PartyId): string {
  if (pid === 'CUSTOM' && state.customParty) return state.customParty.shortCode;
  if (pid === 'IND') return 'IND';
  return PARTIES[pid === 'CUSTOM' ? 'BDP' : pid].shortName;
}

// --- 0. SECTOR-SPECIFIC STAFF & EQUIPMENT HELPERS ---
export function getWorkerRolesForSector(sector: BusinessSectorId): WorkerRoleSpec[] {
  return WORKER_ROLE_CATALOG.filter((r) => r.sectors.includes(sector));
}

export function getEquipmentForSector(sector: BusinessSectorId): EquipmentSpec[] {
  return EQUIPMENT_CATALOG.filter((e) => e.sectors.includes(sector));
}

export function getWorkerRoleLabel(role: WorkerRole, sector?: BusinessSectorId): string {
  const spec = WORKER_ROLE_CATALOG.find((w) => w.id === role);
  if (spec) {
    if (sector && spec.sectorLabels?.[sector]) return spec.sectorLabels[sector]!;
    return spec.label;
  }
  return role.replace(/_/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function getEquipmentLabel(item: EquipmentId, sector?: BusinessSectorId): string {
  const spec = EQUIPMENT_CATALOG.find((e) => e.id === item);
  if (spec) {
    if (sector && spec.sectorLabels?.[sector]) return spec.sectorLabels[sector]!;
    return spec.name;
  }
  const legacyLabels: Partial<Record<EquipmentId, string>> = {
    truck: 'Heavy Truck',
    bulldozer: 'Bulldozer',
    warehouse: 'Warehouse Facility',
    yard: 'Fenced Yard',
  };
  return legacyLabels[item] ?? item.replace(/_/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function getPrimaryCrewRole(sector: BusinessSectorId): WorkerRole {
  if (sector === 'security') return 'security_guards';
  if (sector === 'transport') return 'loaders';
  if (sector === 'warehouse' || sector === 'retail') return 'inventory_clerks';
  if (sector === 'farming') return 'herdboys';
  return 'labourers';
}

export function getDriverOrFieldRole(sector: BusinessSectorId): WorkerRole {
  if (sector === 'transport' || sector === 'mining') return 'heavy_drivers';
  if (sector === 'security') return 'security_guards';
  if (sector === 'farming') return 'herdboys';
  if (sector === 'warehouse' || sector === 'tourism' || sector === 'retail') return 'drivers';
  return 'builders';
}

export function generateUniqueTenderId(
  templateId: string,
  year: number,
  rng: EmpireRng = Math.random
): string {
  const salt = Math.floor(rng() * 900000 + 100000).toString(36);
  return `${templateId}_y${year}_${salt}`;
}

export function normalizeTenderSpec(
  tender: TenderSpec,
  closedIds: string[] = []
): TenderSpec {
  const isLost =
    tender.status === 'LOST' ||
    Boolean(tender.locked) ||
    Boolean(tender.closedLost) ||
    closedIds.includes(tender.id);
  const winningRival = isLost
    ? tender.winningRival ?? tender.awardedToCompany ?? 'Kgosi Civil Works (Pty) Ltd'
    : null;
  return {
    ...tender,
    templateId: tender.templateId ?? tender.id,
    status: isLost ? 'LOST' : 'OPEN',
    locked: isLost,
    winningRival,
    lossReason: isLost
      ? tender.lossReason ??
        `Awarded to ${winningRival} after final bid evaluation.`
      : null,
    lossBreakdown: isLost ? tender.lossBreakdown ?? null : null,
    closedLost: isLost,
    awardedToCompany: winningRival ?? undefined,
  };
}

export function migrateLegacyCompany(comp: CompanyProfile): CompanyProfile {
  const validRoles = new Set(getWorkerRolesForSector(comp.type).map((r) => r.id));
  const validEquip = new Set(getEquipmentForSector(comp.type).map((e) => e.id));

  const nextWorkers: Partial<Record<WorkerRole, number>> = {};
  for (const [rawRole, rawQty] of Object.entries(comp.workers || {}) as [WorkerRole, number][]) {
    const qty = Number(rawQty) || 0;
    if (qty <= 0) continue;
    if (validRoles.has(rawRole)) {
      nextWorkers[rawRole] = (nextWorkers[rawRole] || 0) + qty;
    } else if (rawRole === 'labourers') {
      const mapped = getPrimaryCrewRole(comp.type);
      nextWorkers[mapped] = (nextWorkers[mapped] || 0) + qty;
    } else if (rawRole === 'drivers') {
      const mapped = getDriverOrFieldRole(comp.type);
      nextWorkers[mapped] = (nextWorkers[mapped] || 0) + qty;
    } else if (rawRole === 'operators' && comp.type === 'warehouse') {
      nextWorkers.forklift_operators = (nextWorkers.forklift_operators || 0) + qty;
    }
  }

  const nextEquip: Partial<Record<EquipmentId, number>> = {};
  for (const [rawEq, rawQty] of Object.entries(comp.equipment || {}) as [EquipmentId, number][]) {
    const qty = Number(rawQty) || 0;
    if (qty <= 0) continue;
    if (validEquip.has(rawEq)) {
      nextEquip[rawEq] = (nextEquip[rawEq] || 0) + qty;
    } else if (rawEq === 'truck') {
      const mapped: EquipmentId =
        comp.type === 'construction' || comp.type === 'mining' ? 'tipper_truck' : 'flatbed_truck';
      if (validEquip.has(mapped)) nextEquip[mapped] = (nextEquip[mapped] || 0) + qty;
    } else if (rawEq === 'warehouse' && validEquip.has('storage_racks')) {
      nextEquip.storage_racks = (nextEquip.storage_racks || 0) + qty;
    } else if (rawEq === 'bulldozer' && validEquip.has('excavator')) {
      nextEquip.excavator = (nextEquip.excavator || 0) + qty;
    } else if (rawEq === 'yard') {
      const mapped: EquipmentId =
        comp.type === 'security'
          ? 'patrol_bakkie'
          : comp.type === 'warehouse'
          ? 'storage_racks'
          : 'bakkie';
      if (validEquip.has(mapped)) nextEquip[mapped] = (nextEquip[mapped] || 0) + qty;
    }
  }

  return {
    ...comp,
    workers: nextWorkers,
    equipment: nextEquip,
  };
}

// --- 1. HELPER: COUNT TOTAL STAFF ---
export function getTotalWorkers(business: CompanyProfile | null | undefined): number {
  if (!business || !business.workers) return 0;
  return Object.values(business.workers).reduce(
    (sum, count) => sum + (Number(count) || 0),
    0
  );
}

// --- 2. CORE ELIGIBILITY CHECKER ---
export interface TenderPlayerContext {
  rulingPartyId: PartyId;
  sponsoredParties?: Partial<Record<PartyId, number>>;
  cash?: number;
  tenderMutiBonus?: number;
}

export function checkTenderEligibility(
  business: CompanyProfile | null | undefined,
  tender: TenderSpec,
  playerState: TenderPlayerContext
): TenderEligibilityResult {
  const missing: string[] = [];
  const checklist: TenderChecklistItem[] = [];
  const reqTypeSpec = COMPANY_TYPE_CATALOG.find((c) => c.id === tender.requiredType);
  const reqTypeName = reqTypeSpec?.name ?? tender.requiredType;

  if (!business) {
    return {
      eligible: false,
      canBypassWithSponsor: false,
      reasons: ['You do not own a registered business yet.'],
      checklist: [
        {
          label: 'Company Sector',
          met: false,
          detail: `Register a ${reqTypeName} in Firms`,
        },
      ],
    };
  }

  const ownTypeSpec = COMPANY_TYPE_CATALOG.find((c) => c.id === business.type);
  const ownTypeName = ownTypeSpec?.name ?? business.type;
  const typeMet = !tender.requiredType || business.type === tender.requiredType;
  checklist.push({
    label: 'Company Sector',
    met: typeMet,
    detail: typeMet ? reqTypeName : `Needs ${reqTypeName} (yours: ${ownTypeName})`,
  });
  if (!typeMet) {
    missing.push(`Requires a ${reqTypeName} (yours is ${ownTypeName}).`);
  }

  if (business.isBlacklisted) {
    checklist.push({
      label: 'Tender Standing',
      met: false,
      detail: `Blacklisted (${business.blacklistYearsLeft} yr left)`,
    });
    missing.push(
      `Company is blacklisted from government tenders (${business.blacklistYearsLeft} yr left).`
    );
  }

  if (tender.requiresTaxClearance) {
    checklist.push({
      label: 'Tax Clearance',
      met: business.taxCompliant,
      detail: business.taxCompliant ? 'Valid BURS Clearance' : 'Pay overdue business taxes',
    });
    if (!business.taxCompliant) {
      missing.push('Valid Tax Clearance Certificate required (pay overdue business taxes).');
    }
  }

  if (typeof tender.minReputation === 'number') {
    const repMet = business.reputation >= tender.minReputation;
    checklist.push({
      label: 'Reputation',
      met: repMet,
      detail: `${business.reputation}/${tender.minReputation}`,
    });
    if (!repMet) {
      missing.push(`Company reputation too low (${business.reputation}/${tender.minReputation}).`);
    }
  }

  const totalStaff = getTotalWorkers(business);
  if (tender.minWorkers) {
    const crewMet = totalStaff >= tender.minWorkers;
    checklist.push({
      label: 'Total Crew',
      met: crewMet,
      detail: `${totalStaff}/${tender.minWorkers} staff`,
    });
    if (!crewMet) {
      missing.push(`Need at least ${tender.minWorkers} total workers (you have ${totalStaff}).`);
    }
  }

  if (tender.requiredRoles) {
    for (const [role, needed] of Object.entries(tender.requiredRoles) as [WorkerRole, number][]) {
      const owned = (business.workers && business.workers[role]) || 0;
      const roleLabel = getWorkerRoleLabel(role, tender.requiredType);
      const met = owned >= needed;
      checklist.push({
        label: roleLabel,
        met,
        detail: `${owned}/${needed}`,
      });
      if (!met) missing.push(`Need ${needed}× ${roleLabel} (you have ${owned}).`);
    }
  }

  if (tender.requiredEquipment) {
    for (const [item, needed] of Object.entries(tender.requiredEquipment) as [
      EquipmentId,
      number,
    ][]) {
      const owned = (business.equipment && business.equipment[item]) || 0;
      const eqLabel = getEquipmentLabel(item, tender.requiredType);
      const met = owned >= needed;
      checklist.push({
        label: eqLabel,
        met,
        detail: `${owned}/${needed}`,
      });
      if (!met) missing.push(`Need ${needed}× ${eqLabel} (you have ${owned}).`);
    }
  }

  const sponsorsRulingParty =
    (playerState?.sponsoredParties?.[playerState.rulingPartyId] || 0) >= 50000;

  return {
    eligible: missing.length === 0,
    canBypassWithSponsor:
      missing.length > 0 &&
      !business.isBlacklisted &&
      business.type === tender.requiredType &&
      sponsorsRulingParty,
    reasons: missing,
    checklist,
  };
}

// Helper: find single missing equipment item for "Rent Missing Machine" shortcut
export function getSingleMissingEquipment(
  business: CompanyProfile | null | undefined,
  tender: TenderSpec
): { item: EquipmentId; rentCost: number; name: string } | null {
  if (!business || !tender.requiredEquipment || business.type !== tender.requiredType) {
    return null;
  }
  const missingItems: EquipmentId[] = [];
  for (const [item, needed] of Object.entries(tender.requiredEquipment) as [
    EquipmentId,
    number,
  ][]) {
    const owned = (business.equipment && business.equipment[item]) || 0;
    const deficit = needed - owned;
    if (deficit > 1) return null;
    if (deficit === 1) missingItems.push(item);
  }
  if (missingItems.length !== 1) return null;
  const spec = EQUIPMENT_CATALOG.find((e) => e.id === missingItems[0]);
  if (!spec) return null;
  return {
    item: spec.id,
    rentCost: spec.rentCost,
    name: getEquipmentLabel(spec.id, tender.requiredType),
  };
}

export interface TenderPricingPreview {
  estimatedBudget: number;
  bidPrice: number;
  minBidPrice: number;
  maxBidPrice: number;
  pricePct: number; // -30 to +25
  projectedProfit: number;
  winChanceModifier: number; // signed decimal e.g. +0.20 or -0.14
  isLowBall: boolean;
  isOverpriced: boolean;
  reputationBonusOnDelivery: number;
}

export function computeTenderBidPricingPreview(
  tender: TenderSpec,
  customBidPrice?: number,
  method: TenderBidMethod = 'honest'
): TenderPricingPreview {
  const estimatedBudget = tender.payout;
  const minBidPrice = Math.round(estimatedBudget * 0.7);
  const maxBidPrice = Math.round(estimatedBudget * 1.25);
  const bidPrice =
    customBidPrice !== undefined
      ? Math.max(minBidPrice, Math.min(maxBidPrice, Math.round(customBidPrice)))
      : estimatedBudget;
  const rawPct = estimatedBudget > 0 ? ((bidPrice - estimatedBudget) / estimatedBudget) * 100 : 0;
  const pricePct = Math.round(rawPct);
  const projectedProfit = bidPrice - tender.costToExecute;
  const isLowBall = pricePct <= -8;
  const isOverpriced = pricePct >= 6;

  // Undercutting strongly boosts honest win odds; overpricing sharply penalizes unless offset by bribe/sponsor
  let winChanceModifier = 0;
  if (pricePct < 0) {
    const undercutRatio = Math.min(1, Math.abs(pricePct) / 30);
    winChanceModifier = method === 'honest' ? undercutRatio * 0.28 : undercutRatio * 0.10;
  } else if (pricePct > 0) {
    const overRatio = Math.min(1, pricePct / 25);
    winChanceModifier = method === 'honest' ? -overRatio * 0.19 : -overRatio * 0.06;
  }

  const reputationBonusOnDelivery =
    pricePct <= -20 ? 16 : pricePct <= -12 ? 12 : pricePct <= -6 ? 7 : 0;

  return {
    estimatedBudget,
    bidPrice,
    minBidPrice,
    maxBidPrice,
    pricePct,
    projectedProfit,
    winChanceModifier: Number(winChanceModifier.toFixed(3)),
    isLowBall,
    isOverpriced,
    reputationBonusOnDelivery,
  };
}

export interface CompanyStaffQualityStats {
  namedCount: number;
  seniorCount: number;
  midCount: number;
  juniorCount: number;
  avgSkill: number; // 0-100
  avgExperience: number; // years
  bidScoreBonus: number; // decimal added to honest winChance
  progressSpeedMult: number; // multiplier on annual tender progress
  blunderRiskMult: number; // multiplier on operational setbacks/lawsuits
}

export function getCompanyStaffQualityStats(
  company: CompanyProfile | null | undefined
): CompanyStaffQualityStats {
  const employees = company?.employees ?? [];
  if (employees.length === 0) {
    return {
      namedCount: 0,
      seniorCount: 0,
      midCount: 0,
      juniorCount: 0,
      avgSkill: 50,
      avgExperience: 2,
      bidScoreBonus: 0,
      progressSpeedMult: 1,
      blunderRiskMult: 1,
    };
  }
  const seniorCount = employees.filter((e) => e.tier === 'senior').length;
  const midCount = employees.filter((e) => e.tier === 'mid').length;
  const juniorCount = employees.filter((e) => e.tier === 'junior').length;
  const avgSkill = Math.round(
    employees.reduce((s, e) => s + e.skillRating, 0) / employees.length
  );
  const avgExperience = Number(
    (employees.reduce((s, e) => s + e.yearsExperience, 0) / employees.length).toFixed(1)
  );
  const bidScoreBonus = Number(
    Math.min(0.14, Math.max(-0.04, (avgSkill - 55) * 0.002 + seniorCount * 0.02)).toFixed(3)
  );
  const progressSpeedMult = Number(
    Math.min(1.4, Math.max(0.78, 0.9 + avgSkill * 0.003 + seniorCount * 0.04 - juniorCount * 0.03)).toFixed(2)
  );
  const blunderRiskMult = Number(
    Math.min(1.5, Math.max(0.35, 1.15 - avgSkill * 0.007 - seniorCount * 0.08 + juniorCount * 0.08)).toFixed(2)
  );
  return {
    namedCount: employees.length,
    seniorCount,
    midCount,
    juniorCount,
    avgSkill,
    avgExperience,
    bidScoreBonus,
    progressSpeedMult,
    blunderRiskMult,
  };
}

// --- 3. BID RESOLUTION (Honest vs. Bribe vs. Political Sponsor + Custom Pricing) ---
export function submitTenderBid(params: {
  business: CompanyProfile | null | undefined;
  tender: TenderSpec;
  playerState: TenderPlayerContext;
  method: TenderBidMethod;
  bribeAmount?: number;
  customBidPrice?: number;
  rng?: EmpireRng;
}): TenderBidOutcome {
  const {
    business,
    tender,
    playerState,
    method,
    bribeAmount = 0,
    customBidPrice,
    rng = Math.random,
  } = params;
  const check = checkTenderEligibility(business, tender, playerState);

  if (!check.eligible && !(method === 'sponsor' && check.canBypassWithSponsor)) {
    return {
      won: false,
      blocked: true,
      exposed: false,
      message: `Bid rejected:\n• ${check.reasons.join('\n• ')}`,
    };
  }

  const pricing = computeTenderBidPricingPreview(tender, customBidPrice, method);
  const staffQuality = getCompanyStaffQualityStats(business);

  // Honest bids reflect reputation, equipment fit, staff quality, and custom bid pricing
  const repRatio = Math.min(1, Math.max(0, (business?.reputation ?? 0) / 100));
  const equipBonus = tender.requiredEquipment && check.eligible ? 0.04 : 0;
  let winChance = Math.min(
    0.58,
    Math.max(0.04, 0.10 + repRatio * 0.08 + equipBonus + staffQuality.bidScoreBonus + pricing.winChanceModifier)
  );
  let auditRisk = 0.03;

  if (method === 'bribe') {
    if ((playerState.cash || 0) < bribeAmount || bribeAmount <= 0) {
      return {
        won: false,
        blocked: true,
        exposed: false,
        message: 'Not enough personal cash for that bribe.',
      };
    }
    playerState.cash = (playerState.cash || 0) - bribeAmount;
    const bribeRatio = Math.min(1, bribeAmount / Math.max(5000, tender.payout * 0.12));
    // Bribe gives strong advantage: 55% - 80% win chance with serious DCEC/audit risk
    winChance = Math.min(
      0.88,
      Math.max(0.45, 0.55 + bribeRatio * 0.25 + pricing.winChanceModifier + staffQuality.bidScoreBonus * 0.5)
    );
    auditRisk = 0.34 + 0.26 * bribeRatio + (pricing.isOverpriced ? 0.1 : 0);
  }

  if (method === 'sponsor') {
    const donated = playerState?.sponsoredParties?.[playerState.rulingPartyId] || 0;
    if (donated < 50000) {
      return {
        won: false,
        blocked: true,
        exposed: false,
        message: 'Must sponsor the ruling party with at least P50,000 first.',
      };
    }
    const sponsorRatio = Math.min(1, (donated - 50000) / 150000);
    // Sponsor gives strong advantage: 58% - 78% win chance with high DCEC/favoritism risk
    winChance = Math.min(
      0.86,
      Math.max(0.48, 0.58 + sponsorRatio * 0.20 + pricing.winChanceModifier + staffQuality.bidScoreBonus * 0.4)
    );
    auditRisk = 0.40 + (pricing.isOverpriced ? 0.1 : 0);
  }

  winChance = Math.min(0.92, Math.max(0.05, winChance + (playerState.tenderMutiBonus ?? 0)));
  const won = rng() < winChance;
  const exposed = rng() < auditRisk;

  return {
    won,
    blocked: false,
    exposed,
    winChance: Math.round(winChance * 100),
    message: won
      ? `Won tender "${tender.title}" at ${fmt(pricing.bidPrice)} (${pricing.pricePct >= 0 ? '+' : ''}${pricing.pricePct}% vs est.)!`
      : `Lost tender "${tender.title}" to a rival bidder.`,
  };
}

// --- 5. ACTIVE BOARD ROTATION (7 fresh contracts every turn, no back-to-back repeats) ---
export function getActiveTenders(
  pool: TenderSpec[] = TENDER_POOL,
  rng: EmpireRng = Math.random,
  options?: { year?: number; excludeTemplateIds?: string[] }
): TenderSpec[] {
  const year = options?.year ?? 2026;
  const exclude = new Set(options?.excludeTemplateIds ?? []);

  const shuffle = (arr: TenderSpec[]) => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  const pickTier = (tier: TenderSpec['tier'], count: number): TenderSpec[] => {
    const allTier = pool.filter((t) => t.tier === tier);
    const freshTier = shuffle(
      allTier.filter((t) => !exclude.has(t.templateId ?? t.id))
    );
    if (freshTier.length >= count) {
      return freshTier.slice(0, count);
    }
    const pickedIds = new Set(freshTier.map((t) => t.templateId ?? t.id));
    const fallback = shuffle(
      allTier.filter((t) => !pickedIds.has(t.templateId ?? t.id))
    );
    return [...freshTier, ...fallback].slice(0, count);
  };

  const picked = [
    ...pickTier('Small', 2),
    ...pickTier('Medium', 3),
    ...pickTier('Emergency', 1),
    ...pickTier('Mega', 1),
  ];

  return picked.map((t) => {
    const tplId = t.templateId ?? t.id;
    return {
      ...t,
      templateId: tplId,
      id: generateUniqueTenderId(tplId, year, rng),
      requiredRoles: t.requiredRoles ? { ...t.requiredRoles } : undefined,
      requiredEquipment: t.requiredEquipment ? { ...t.requiredEquipment } : undefined,
      status: 'OPEN',
      locked: false,
      winningRival: null,
      lossReason: null,
      lossBreakdown: null,
      closedLost: false,
      awardedToCompany: undefined,
    };
  });
}

export function createInitialRivalTycoons(): RivalTycoon[] {
  return INITIAL_RIVAL_TYCOONS.map((r) => ({ ...r }));
}

export function getCompanyAnnualPayroll(company: CompanyProfile): number {
  const mult = company.wageTier === 'low' ? 0.72 : company.wageTier === 'generous' ? 1.25 : 1;
  const namedByRole: Partial<Record<WorkerRole, number>> = {};
  const namedSalarySum = (company.employees ?? []).reduce((sum, emp) => {
    namedByRole[emp.role] = (namedByRole[emp.role] ?? 0) + 1;
    return sum + emp.annualSalary * mult;
  }, 0);
  const anonSalarySum = WORKER_ROLE_CATALOG.reduce((sum, role) => {
    const totalCount = company.workers[role.id] || 0;
    const namedCount = namedByRole[role.id] || 0;
    const anonCount = Math.max(0, totalCount - namedCount);
    return sum + anonCount * role.annualWage * mult;
  }, 0);
  return Math.round(namedSalarySum + anonSalarySum);
}

export function getCompanyAssetValue(company: CompanyProfile): number {
  const spec = COMPANY_TYPE_CATALOG.find((c) => c.id === company.type);
  const startupCost = spec?.startCost ?? 100000;
  const investedCapital = company.investedCapital ?? startupCost;
  const starterEquip = spec?.defaultEquipment ?? {};
  // Count actual resale value of equipment ADDED beyond starter defaultEquipment (zero double-counting)
  const actualEquipmentResaleValue = EQUIPMENT_CATALOG.reduce((sum, eq) => {
    const owned = company.equipment[eq.id] || 0;
    const starter = starterEquip[eq.id] || 0;
    const added = Math.max(0, owned - starter);
    return sum + added * Math.round(eq.buyCost * 0.68 * (company.equipmentCondition / 100));
  }, 0);
  const completedTendersBonus = (company.tendersCompleted || 0) * 18000;
  const annualProfitBonus = Math.max(0, Math.round((company.lastNetProfit || 0) * 1.5));
  const unpaidDebts = (company.taxesOwed || 0) + (company.unpaidDebts || 0);
  const resale =
    investedCapital * 0.7 +
    actualEquipmentResaleValue +
    completedTendersBonus +
    annualProfitBonus -
    unpaidDebts;
  return Math.max(0, Math.round(resale * (company.isBlacklisted ? 0.65 : 1)));
}

export function getActiveCompany(state: GameState): CompanyProfile | null {
  if (!state.companies || state.companies.length === 0) return null;
  return (
    state.companies.find((c) => c.id === state.activeCompanyId) ?? state.companies[0]
  );
}

// --- COMPANY MANAGEMENT ACTIONS ---
export function registerCompany(
  state: GameState,
  sector: BusinessSectorId,
  customName?: string
): GameState {
  const spec = COMPANY_TYPE_CATALOG.find((c) => c.id === sector);
  if (!spec || state.inPrisonYears > 0 || state.actionPoints <= 0) return state;

  const insider = getSectorCompanyAdvantage(state, sector);
  const startupCost = Math.round(spec.startCost * (1 - insider.discountPct / 100));
  if (state.bankBalance < startupCost) return state;

  const cleanName =
    customName?.trim() ||
    `${state.playerName.split(' ')[0]} ${spec.name.split(' ')[0]} (Pty) Ltd`;

  const starterWorkers: Partial<Record<WorkerRole, number>> =
    sector === 'construction'
      ? { builders: 1, labourers: 2 }
      : sector === 'security'
      ? { security_guards: 4 }
      : sector === 'transport'
      ? { heavy_drivers: 1, loaders: 2 }
      : sector === 'warehouse'
      ? { warehouse_managers: 1, inventory_clerks: 2 }
      : sector === 'farming'
      ? { farm_managers: 1, herdboys: 2 }
      : sector === 'retail'
      ? { inventory_clerks: 2 }
      : { labourers: 2 };

  const startRep = Math.min(48, 18 + insider.reputationBonus);
  const company: CompanyProfile = {
    id: `cmp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: cleanName,
    type: sector,
    value: Math.round(startupCost * 0.7),
    investedCapital: startupCost,
    unpaidDebts: 0,
    reputation: startRep,
    taxCompliant: true,
    taxesOwed: 0,
    isBlacklisted: false,
    blacklistYearsLeft: 0,
    insured: false,
    securityGuarded: false,
    wageTier: 'fair',
    branches: 1,
    workers: starterWorkers,
    employees: [],
    equipment: { ...spec.defaultEquipment },
    equipmentCondition: 100,
    lastNetProfit: 0,
    tendersCompleted: 0,
    foundedYear: state.year,
  };
  company.candidates = generateCandidatesForCompany(company, state.year);

  const insiderNote =
    insider.discountPct > 0 || insider.reputationBonus > 0
      ? ` Applied ${sector} Insider Perk (-${insider.discountPct}% setup friction, ${startRep} Reputation).`
      : '';

  const createdState: GameState = {
    ...state,
    actionPoints: state.actionPoints - 1,
    bankBalance: state.bankBalance - startupCost,
    citizenPath: state.office === 0 ? 'business' : state.citizenPath,
    companies: [...state.companies, company],
    activeCompanyId: company.id,
    logs: [
      mkLog(
        state.age,
        state.year,
        'finance',
        `Registered ${company.name} (-${fmt(startupCost)})`,
        `Launched a ${spec.name} with starter crew & equipment.${insiderNote} Hire staff and bid on Government Tenders!`
      ),
      ...state.logs,
    ].slice(0, 80),
  };
  return checkDormantJudgmentOnAssetPurchase(createdState, company.name);
}

export function selectActiveCompany(state: GameState, companyId: string): GameState {
  if (!state.companies.some((c) => c.id === companyId)) return state;
  return { ...state, activeCompanyId: companyId };
}

export function hireWorker(
  state: GameState,
  companyId: string,
  role: WorkerRole,
  count = 1
): GameState {
  if (state.inPrisonYears > 0 || count <= 0) return state;
  const spec = WORKER_ROLE_CATALOG.find((w) => w.id === role);
  const comp = state.companies.find((c) => c.id === companyId);
  if (!spec || !comp || !spec.sectors.includes(comp.type)) return state;

  const hiringFee = Math.round(spec.annualWage * 0.15) * count;
  if (state.bankBalance < hiringFee) return state;

  const updated = state.companies.map((c) =>
    c.id === companyId
      ? {
          ...c,
          workers: { ...c.workers, [role]: (c.workers[role] || 0) + count },
        }
      : c
  );

  return {
    ...state,
    bankBalance: state.bankBalance - hiringFee,
    companies: updated,
    logs: [
      mkLog(
        state.age,
        state.year,
        'finance',
        `Hired ${count}× ${spec.singular} at ${comp.name}`,
        `Recruiting fee ${fmt(hiringFee)}. Adds ${fmt(spec.annualWage * count)}/yr payroll obligation.`
      ),
      ...state.logs,
    ].slice(0, 80),
  };
}

export function fireWorker(
  state: GameState,
  companyId: string,
  role: WorkerRole,
  count = 1
): GameState {
  if (state.inPrisonYears > 0 || count <= 0) return state;
  const comp = state.companies.find((c) => c.id === companyId);
  if (!comp || (comp.workers[role] || 0) < count) return state;

  return {
    ...state,
    companies: state.companies.map((c) =>
      c.id === companyId
        ? {
            ...c,
            reputation: clamp(c.reputation - 1),
            workers: { ...c.workers, [role]: Math.max(0, (c.workers[role] || 0) - count) },
          }
        : c
    ),
  };
}

const CANDIDATE_FIRST_NAMES = [
  'Kagiso', 'Lerato', 'Tshepo', 'Boitumelo', 'Kabelo', 'Mpho', 'Oatile', 'Tumi',
  'Gorata', 'Phenyo', 'Goitseone', 'Rethabile', 'Lesedi', 'Kelebogile', 'Tlotlo', 'Amantle',
];
const CANDIDATE_LAST_NAMES = [
  'Motsumi', 'Kgosiemang', 'Dintwa', 'Seleka', 'Naledi', 'Phiri', 'Rampa', 'Tau',
  'Moeng', 'Masire', 'Kebonang', 'Mogae', 'Khumalo', 'Moyo', 'Nkosi', 'Molefe',
];
const TIER_TRAITS: Record<ExperienceTier, string[]> = {
  junior: ['Eager learner', 'Fast on site', 'Needs supervision', 'Fresh graduate'],
  mid: ['Reliable steady hand', 'Good paperwork', 'Calm under pressure', 'Team coordinator'],
  senior: ['Zero-shortcut veteran', 'Ministry inspector favorite', 'Mentors juniors', 'Deadline fixer'],
};

export function generateCandidatesForCompany(
  company: CompanyProfile,
  year = 2026,
  rng: EmpireRng = Math.random
): EmployeeCandidate[] {
  const roles = getWorkerRolesForSector(company.type);
  if (roles.length === 0) return [];
  const tiers: ExperienceTier[] = ['junior', 'mid', 'senior', 'junior', 'mid', 'senior'];
  const pool: EmployeeCandidate[] = [];

  for (let i = 0; i < 6; i++) {
    const roleSpec = roles[i % roles.length];
    const tier = tiers[i];
    const yearsExperience =
      tier === 'junior'
        ? Math.floor(rng() * 2) // 0-1 yr
        : tier === 'mid'
        ? 2 + Math.floor(rng() * 4) // 2-5 yrs
        : 6 + Math.floor(rng() * 11); // 6-16 yrs
    const skillRating =
      tier === 'junior'
        ? 30 + Math.floor(rng() * 23) // 30-52
        : tier === 'mid'
        ? 55 + Math.floor(rng() * 21) // 55-75
        : 78 + Math.floor(rng() * 20); // 78-97
    const salaryMult =
      tier === 'junior' ? 0.62 + rng() * 0.14 : tier === 'mid' ? 0.95 + rng() * 0.2 : 1.55 + rng() * 0.4;
    const annualSalary = Math.max(4800, Math.round(roleSpec.annualWage * salaryMult));
    const hiringFee = Math.round(annualSalary * (tier === 'senior' ? 0.2 : 0.14));
    const fn = CANDIDATE_FIRST_NAMES[Math.floor(rng() * CANDIDATE_FIRST_NAMES.length)] ?? 'Kagiso';
    const ln = CANDIDATE_LAST_NAMES[Math.floor(rng() * CANDIDATE_LAST_NAMES.length)] ?? 'Motsumi';
    const traits = TIER_TRAITS[tier];
    const trait = traits[Math.floor(rng() * traits.length)] ?? 'Reliable';

    const reliability =
      tier === 'senior'
        ? 80 + Math.floor(rng() * 18)
        : tier === 'mid'
        ? 62 + Math.floor(rng() * 22)
        : 42 + Math.floor(rng() * 28);

    pool.push({
      id: `cand_${company.id}_${year}_${i}_${Math.floor(rng() * 9999)}`,
      name: `${fn} ${ln}`,
      role: roleSpec.id,
      sector: company.type,
      tier,
      yearsExperience,
      skillRating,
      reliability,
      annualSalary,
      hiringFee,
      trait,
    });
  }
  return pool;
}

export function refreshCompanyCandidates(
  state: GameState,
  companyId: string,
  rng: EmpireRng = Math.random
): GameState {
  return {
    ...state,
    companies: state.companies.map((c) =>
      c.id === companyId
        ? { ...c, candidates: generateCandidatesForCompany(c, state.year, rng) }
        : c
    ),
  };
}

export function hireNamedEmployee(
  state: GameState,
  companyId: string,
  candidateId: string
): { state: GameState; ok: boolean; message: string } {
  if (state.inPrisonYears > 0) {
    return { state, ok: false, message: 'Cannot hire staff while in prison.' };
  }
  const comp = state.companies.find((c) => c.id === companyId);
  const cand = comp?.candidates?.find((c) => c.id === candidateId);
  if (!comp || !cand) {
    return { state, ok: false, message: 'Candidate is no longer available.' };
  }
  if (state.bankBalance < cand.hiringFee) {
    return { state, ok: false, message: `Need ${fmt(cand.hiringFee)} hiring fee for ${cand.name}.` };
  }
  const emp: HiredEmployee = {
    id: `emp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: cand.name,
    role: cand.role,
    tier: cand.tier,
    yearsExperience: cand.yearsExperience,
    skillRating: cand.skillRating,
    annualSalary: cand.annualSalary,
    hiredYear: state.year,
    trait: cand.trait,
    morale: 82,
  };
  const roleLabel = getWorkerRoleLabel(cand.role, comp.type);

  return {
    state: {
      ...state,
      bankBalance: state.bankBalance - cand.hiringFee,
      companies: state.companies.map((c) =>
        c.id !== companyId
          ? c
          : {
              ...c,
              workers: { ...c.workers, [cand.role]: (c.workers[cand.role] || 0) + 1 },
              employees: [...(c.employees ?? []), emp],
              candidates: (c.candidates ?? []).filter((x) => x.id !== candidateId),
              reputation: clamp(c.reputation + (cand.tier === 'senior' ? 3 : 0)),
            }
      ),
      logs: [
        mkLog(
          state.age,
          state.year,
          'finance',
          `Hired ${cand.name} (${cand.tier.toUpperCase()} ${roleLabel}) at ${comp.name}`,
          `${cand.yearsExperience} yrs exp · ${cand.skillRating}% skill · ${fmt(cand.annualSalary)}/yr salary (fee ${fmt(cand.hiringFee)}).`
        ),
        ...state.logs,
      ].slice(0, 80),
    },
    ok: true,
    message: `Hired ${cand.name} (${cand.tier}, ${cand.skillRating}% skill) at ${fmt(cand.annualSalary)}/yr.`,
  };
}

export function promoteNamedEmployee(
  state: GameState,
  companyId: string,
  employeeId: string
): { state: GameState; ok: boolean; message: string } {
  if (state.inPrisonYears > 0) {
    return { state, ok: false, message: 'Cannot promote staff while in prison.' };
  }
  const comp = state.companies.find((c) => c.id === companyId);
  const emp = comp?.employees?.find((e) => e.id === employeeId);
  if (!comp || !emp) return { state, ok: false, message: 'Employee not found.' };

  const raiseBonus = Math.round(emp.annualSalary * 0.12);
  if (state.bankBalance < raiseBonus) {
    return { state, ok: false, message: `Need ${fmt(raiseBonus)} bonus cash to promote ${emp.name}.` };
  }

  const nextTier: ExperienceTier =
    emp.tier === 'junior' && emp.yearsExperience >= 1
      ? 'mid'
      : emp.tier === 'mid' && emp.yearsExperience >= 4
      ? 'senior'
      : emp.tier;
  const nextSalary = Math.round(emp.annualSalary * 1.18);
  const nextSkill = clamp(emp.skillRating + 8);
  const nextExp = emp.yearsExperience + 1;

  return {
    state: {
      ...state,
      bankBalance: state.bankBalance - raiseBonus,
      companies: state.companies.map((c) =>
        c.id !== companyId
          ? c
          : {
              ...c,
              reputation: clamp(c.reputation + 1),
              employees: (c.employees ?? []).map((e) =>
                e.id === employeeId
                  ? {
                      ...e,
                      tier: nextTier,
                      annualSalary: nextSalary,
                      skillRating: nextSkill,
                      yearsExperience: nextExp,
                      morale: clamp(e.morale + 18),
                    }
                  : e
              ),
            }
      ),
      logs: [
        mkLog(
          state.age,
          state.year,
          'finance',
          `Promoted ${emp.name} at ${comp.name}`,
          `New tier: ${nextTier.toUpperCase()} · ${nextSkill}% skill · ${fmt(nextSalary)}/yr (+${fmt(raiseBonus)} bonus).`
        ),
        ...state.logs,
      ].slice(0, 80),
    },
    ok: true,
    message: `${emp.name} promoted to ${nextTier.toUpperCase()} (${nextSkill}% skill, ${fmt(nextSalary)}/yr).`,
  };
}

export function fireNamedEmployee(
  state: GameState,
  companyId: string,
  employeeId: string,
  rng: EmpireRng = Math.random
): { state: GameState; ok: boolean; sued: boolean; message: string } {
  if (state.inPrisonYears > 0) {
    return { state, ok: false, sued: false, message: 'Cannot dismiss staff while in prison.' };
  }
  const comp = state.companies.find((c) => c.id === companyId);
  const emp = comp?.employees?.find((e) => e.id === employeeId);
  if (!comp || !emp) return { state, ok: false, sued: false, message: 'Employee not found.' };

  // Firing Senior staff without cause carries real unfair-dismissal lawsuit & reputation risk!
  const sued = emp.tier === 'senior' && rng() < 0.48;
  const repPenalty = emp.tier === 'senior' ? (sued ? 8 : 4) : 1;
  let nextLawsuit = state.businessLawsuit ?? null;
  if (sued && !nextLawsuit) {
    const claim = Math.max(15000, Math.round(emp.annualSalary * 0.9));
    nextLawsuit = {
      id: `law_dismiss_${Date.now()}`,
      companyId: comp.id,
      companyName: comp.name,
      kind: 'supplier_breach',
      title: `Unfair Dismissal Suit: ${emp.name}`,
      description: `Senior ${getWorkerRoleLabel(emp.role, comp.type)} filed an Industrial Court claim after dismissal without cause.`,
      claimAmount: claim,
      settlementAmount: Math.round(claim * 0.65),
      lawyerFee: Math.round(claim * 0.25),
      spawnedYear: state.year,
    };
  }

  return {
    state: {
      ...state,
      businessLawsuit: nextLawsuit,
      companies: state.companies.map((c) =>
        c.id !== companyId
          ? c
          : {
              ...c,
              reputation: clamp(c.reputation - repPenalty),
              workers: {
                ...c.workers,
                [emp.role]: Math.max(0, (c.workers[emp.role] || 0) - 1),
              },
              employees: (c.employees ?? []).filter((e) => e.id !== employeeId),
            }
      ),
      citizens: emp.sourceNpcId
        ? state.citizens?.map((p) =>
            p.id === emp.sourceNpcId ? { ...p, hiredCompanyId: undefined, trust: clamp(p.trust - 18) } : p
          )
        : state.citizens,
      politicians: emp.sourceNpcId
        ? state.politicians?.map((p) =>
            p.id === emp.sourceNpcId ? { ...p, hiredCompanyId: undefined, trust: clamp(p.trust - 18) } : p
          )
        : state.politicians,
      people: emp.sourceNpcId
        ? (state.people ?? []).map((p) =>
            p.id === emp.sourceNpcId ? { ...p, hiredCompanyId: undefined, trust: clamp(p.trust - 18) } : p
          )
        : state.people,
      logs: [
        mkLog(
          state.age,
          state.year,
          sued ? 'scandal' : 'finance',
          sued
            ? `Unfair Dismissal Lawsuit: ${emp.name} Sues ${comp.name}!`
            : `Fired ${emp.name} from ${comp.name}`,
          sued
            ? `Senior employee dragged ${comp.name} to the Industrial Court (-${repPenalty} Rep).`
            : `Removed from payroll (-${repPenalty} Rep).`
        ),
        ...state.logs,
      ].slice(0, 80),
    },
    ok: true,
    sued,
    message: sued
      ? `Fired ${emp.name} — Industrial Court unfair dismissal lawsuit filed (-${repPenalty} Rep)!`
      : `Dismissed ${emp.name} from ${comp.name} (-${repPenalty} Rep).`,
  };
}

export function setCompanyWageTier(
  state: GameState,
  companyId: string,
  tier: CompanyWageTier
): GameState {
  return {
    ...state,
    companies: state.companies.map((c) => (c.id === companyId ? { ...c, wageTier: tier } : c)),
  };
}

export function buyCompanyEquipment(
  state: GameState,
  companyId: string,
  item: EquipmentId
): GameState {
  if (state.inPrisonYears > 0) return state;
  const spec = EQUIPMENT_CATALOG.find((e) => e.id === item);
  const comp = state.companies.find((c) => c.id === companyId);
  if (!spec || !comp || !spec.sectors.includes(comp.type) || state.bankBalance < spec.buyCost) {
    return state;
  }

  const eqLabel = getEquipmentLabel(item, comp.type);
  const updated = state.companies.map((c) => {
    if (c.id !== companyId) return c;
    const nextEquip = { ...c.equipment, [item]: (c.equipment[item] || 0) + 1 };
    const next: CompanyProfile = {
      ...c,
      equipment: nextEquip,
      equipmentCondition: Math.min(100, c.equipmentCondition + 8),
    };
    return { ...next, value: getCompanyAssetValue(next) };
  });

  return {
    ...state,
    bankBalance: state.bankBalance - spec.buyCost,
    companies: updated,
    logs: [
      mkLog(
        state.age,
        state.year,
        'finance',
        `Bought ${eqLabel} for ${comp.name} (-${fmt(spec.buyCost)})`,
        `Boosts revenue & unlocks bigger Government Tenders (${spec.description}).`
      ),
      ...state.logs,
    ].slice(0, 80),
  };
}

export function toggleCompanyInsurance(state: GameState, companyId: string): GameState {
  return {
    ...state,
    companies: state.companies.map((c) =>
      c.id === companyId ? { ...c, insured: !c.insured } : c
    ),
  };
}

export function toggleCompanySecurity(state: GameState, companyId: string): GameState {
  return {
    ...state,
    companies: state.companies.map((c) =>
      c.id === companyId ? { ...c, securityGuarded: !c.securityGuarded } : c
    ),
  };
}

export function expandCompanyBranch(state: GameState, companyId: string): GameState {
  if (state.inPrisonYears > 0 || state.actionPoints <= 0) return state;
  const comp = state.companies.find((c) => c.id === companyId);
  if (!comp) return state;
  const cost = 22000 * comp.branches;
  if (state.bankBalance < cost) return state;

  return {
    ...state,
    actionPoints: state.actionPoints - 1,
    bankBalance: state.bankBalance - cost,
    companies: state.companies.map((c) => {
      if (c.id !== companyId) return c;
      const next: CompanyProfile = {
        ...c,
        branches: c.branches + 1,
        investedCapital: (c.investedCapital ?? COMPANY_TYPE_CATALOG.find((sp) => sp.id === c.type)?.startCost ?? 100000) + cost,
        reputation: clamp(c.reputation + 5),
      };
      return { ...next, value: getCompanyAssetValue(next) };
    }),
    logs: [
      mkLog(
        state.age,
        state.year,
        'victory',
        `Opened Branch #${comp.branches + 1} for ${comp.name} (-${fmt(cost)})`,
        'Expanded footprint boosted annual revenue & company reputation (+5).'
      ),
      ...state.logs,
    ].slice(0, 80),
  };
}

export function repairCompanyFleet(state: GameState, companyId: string): GameState {
  const comp = state.companies.find((c) => c.id === companyId);
  if (!comp || comp.equipmentCondition >= 100) return state;
  const repairCost = Math.round((100 - comp.equipmentCondition) * 180);
  if (state.bankBalance < repairCost) return state;

  return {
    ...state,
    bankBalance: state.bankBalance - repairCost,
    companies: state.companies.map((c) =>
      c.id === companyId ? { ...c, equipmentCondition: 100 } : c
    ),
    logs: [
      mkLog(
        state.age,
        state.year,
        'finance',
        `Serviced & Repaired ${comp.name} Fleet (-${fmt(repairCost)})`,
        'Equipment condition restored to 100%.'
      ),
      ...state.logs,
    ].slice(0, 80),
  };
}

export function payCompanyTaxes(state: GameState, companyId: string): GameState {
  const comp = state.companies.find((c) => c.id === companyId);
  if (!comp || comp.taxesOwed <= 0 || state.bankBalance < comp.taxesOwed) return state;
  const paid = comp.taxesOwed;
  return {
    ...state,
    bankBalance: state.bankBalance - paid,
    companies: state.companies.map((c) =>
      c.id === companyId
        ? { ...c, taxesOwed: 0, taxCompliant: true, reputation: clamp(c.reputation + 2) }
        : c
    ),
    logs: [
      mkLog(
        state.age,
        state.year,
        'finance',
        `Cleared Tax Arrears for ${comp.name} (-${fmt(paid)})`,
        'Valid Tax Clearance Certificate restored for Government Tenders.'
      ),
      ...state.logs,
    ].slice(0, 80),
  };
}

export function sellCompany(state: GameState, companyId: string): GameState {
  const comp = state.companies.find((c) => c.id === companyId);
  if (!comp || state.inPrisonYears > 0) return state;
  const saleValue = getCompanyAssetValue(comp);
  const remaining = state.companies.filter((c) => c.id !== companyId);

  return {
    ...state,
    bankBalance: state.bankBalance + saleValue,
    companies: remaining,
    activeCompanyId:
      state.activeCompanyId === companyId ? (remaining[0]?.id ?? null) : state.activeCompanyId,
    pendingTenders: state.pendingTenders.filter((pt) => pt.companyId !== companyId),
    unreadChronicle: (state.unreadChronicle ?? 0) + 1,
    logs: [
      mkLog(
        state.age,
        state.year,
        'finance',
        `Sold ${comp.name} for ${fmt(saleValue)}`,
        'Cashed out equity, equipment, and branch value into your personal bank balance.'
      ),
      ...state.logs,
    ].slice(0, 80),
  };
}

export function buyOutRivalTycoon(state: GameState, rivalId: string): GameState {
  if (state.inPrisonYears > 0 || state.actionPoints <= 0) return state;
  const rival = state.rivalTycoons.find((r) => r.id === rivalId && !r.acquired);
  if (!rival || state.bankBalance < rival.buyoutCost) return state;

  const acquiredComp: CompanyProfile = {
    id: `cmp_acq_${rival.id}_${state.year}`,
    name: rival.companyName,
    type: rival.sector,
    value: Math.round(rival.buyoutCost * 0.7),
    investedCapital: rival.buyoutCost,
    unpaidDebts: 0,
    reputation: 50,
    taxCompliant: true,
    taxesOwed: 0,
    isBlacklisted: false,
    blacklistYearsLeft: 0,
    insured: true,
    securityGuarded: true,
    wageTier: 'fair',
    branches: 2,
    workers:
      rival.sector === 'construction'
        ? { builders: 6, site_foremen: 1, engineers: 1, labourers: 4, accountants: 1 }
        : rival.sector === 'transport'
        ? { heavy_drivers: 5, loaders: 4, mechanics: 1, dispatch_clerks: 1, accountants: 1 }
        : rival.sector === 'warehouse'
        ? { warehouse_managers: 1, forklift_operators: 2, inventory_clerks: 4, drivers: 2, accountants: 1 }
        : { security_guards: 12, armed_response: 3, control_operators: 1, accountants: 1 },
    equipment:
      rival.sector === 'construction'
        ? { grader: 1, excavator: 1, tipper_truck: 2, bakkie: 1, concrete_mixer: 1 }
        : rival.sector === 'transport'
        ? { flatbed_truck: 3, bakkie: 2, gps_units: 2 }
        : rival.sector === 'warehouse'
        ? { storage_racks: 2, forklift: 2, delivery_van: 1 }
        : { patrol_bakkie: 2, cctv_kits: 1, two_way_radios: 2 },
    equipmentCondition: 88,
    lastNetProfit: rival.baseRevenue,
    tendersCompleted: 3,
    foundedYear: state.year,
  };

  return {
    ...state,
    actionPoints: state.actionPoints - 1,
    bankBalance: state.bankBalance - rival.buyoutCost,
    influence: clamp(state.influence + 5),
    rivalTycoons: state.rivalTycoons.map((r) =>
      r.id === rivalId ? { ...r, acquired: true } : r
    ),
    companies: [...state.companies, acquiredComp],
    activeCompanyId: acquiredComp.id,
    unreadChronicle: (state.unreadChronicle ?? 0) + 1,
    unreadWhatsApp: (state.unreadWhatsApp ?? 0) + 1,
    rumors: [
      mkRumor(
        state.year,
        `BUSINESS NEWS: ${state.playerName} just bought out rival tycoon ${rival.name}'s empire ${rival.companyName} for ${fmt(rival.buyoutCost)}!`,
        'positive'
      ),
      ...state.rumors,
    ].slice(0, 24),
    logs: [
      mkLog(
        state.age,
        state.year,
        'victory',
        `Acquired Rival: ${rival.companyName} (-${fmt(rival.buyoutCost)})`,
        `Absorbed ${rival.name}'s fleet, staff, and reputation (50/100) into your tycoon empire!`
      ),
      ...state.logs,
    ].slice(0, 80),
  };
}

// --- GOVERNMENT TENDERS: BID & EXECUTION ---
export function resolveTenderBidAction(params: {
  state: GameState;
  companyId: string;
  tenderId: string;
  method: TenderBidMethod;
  bribeAmount?: number;
  customBidPrice?: number;
  rentMissingMachine?: boolean;
  rng?: EmpireRng;
}): { state: GameState; outcome: TenderBidOutcome } {
  const {
    state,
    companyId,
    tenderId,
    method,
    bribeAmount = 0,
    customBidPrice,
    rentMissingMachine = false,
    rng = Math.random,
  } = params;
  const tender = state.activeTenders.find((t) => t.id === tenderId);
  const company = state.companies.find((c) => c.id === companyId);

  const isAlreadyLost =
    tender?.status === 'LOST' ||
    Boolean(tender?.locked) ||
    Boolean(tender?.closedLost) ||
    (tender ? (state.closedTenderIds ?? []).includes(tender.id) : false);

  if (
    !tender ||
    !company ||
    state.inPrisonYears > 0 ||
    state.actionPoints <= 0 ||
    isAlreadyLost
  ) {
    return {
      state,
      outcome: {
        won: false,
        blocked: true,
        exposed: false,
        message: isAlreadyLost
          ? `Tender already awarded to ${tender?.winningRival ?? tender?.awardedToCompany ?? 'a rival bidder'}.`
          : 'Check AP, prison status, and selected company.',
      },
    };
  }

  let rentalFeePaid = 0;
  let effectiveCompany: CompanyProfile = company;

  if (rentMissingMachine) {
    const missing = getSingleMissingEquipment(company, tender);
    if (missing) {
      rentalFeePaid = missing.rentCost;
      effectiveCompany = {
        ...company,
        equipment: {
          ...company.equipment,
          [missing.item]: (company.equipment[missing.item] || 0) + 1,
        },
      };
    }
  }

  const insiderTenderBonus =
    getSectorCompanyAdvantage(state, tender.requiredType).tenderBonusPct / 100;
  const leagueSponsorBonus = getLeagueSponsorTenderBonus(state);
  const playerProxy: TenderPlayerContext = {
    rulingPartyId: state.stateMetrics.rulingPartyId,
    sponsoredParties: state.sponsoredParties,
    cash: state.bankBalance,
    tenderMutiBonus:
      (state.tenderMutiActive ? state.tenderMutiBonus ?? 0 : 0) +
      insiderTenderBonus +
      leagueSponsorBonus,
  };

  const pricing = computeTenderBidPricingPreview(tender, customBidPrice, method);
  const outcome = submitTenderBid({
    business: effectiveCompany,
    tender,
    playerState: playerProxy,
    method,
    bribeAmount,
    customBidPrice: pricing.bidPrice,
    rng,
  });

  if (outcome.blocked) {
    return { state, outcome };
  }

  let nextBalance = playerProxy.cash ?? state.bankBalance;
  let nextIntegrity = state.stats.integrity;
  let nextApproval = state.stats.approval;
  let nextHeat = state.crimeHeat;
  let nextWonCount = state.totalTendersWon;
  let nextExposedCount = state.totalTendersExposed;
  let nextUnreadChron = state.unreadChronicle;
  let nextUnreadWa = state.unreadWhatsApp;
  const extraLogs: LifeLogEntry[] = [];
  const extraRumors: RumorItem[] = [];
  let nextCompanies = state.companies;
  let nextPending = state.pendingTenders;

  if (method === 'bribe') {
    nextIntegrity = clamp(nextIntegrity - 6);
    nextHeat = clamp(nextHeat + 14);
  }
  if (method === 'sponsor') {
    nextIntegrity = clamp(nextIntegrity - 3);
  }

  if (outcome.won) {
    nextWonCount += 1;
    const durationYears =
      tender.durationYears ??
      (tender.tier === 'Mega' ? 5 : tender.tier === 'Medium' ? 2 : 1);
    const payoutSchedule =
      tender.payoutSchedule ?? (durationYears > 1 ? 'milestone' : 'completion');
    const contract: ActiveTenderContract = {
      id: `cnt_${tender.id}_${state.year}_${Math.floor(rng() * 9999)}`,
      tenderId: tender.id,
      title: tender.title,
      tier: tender.tier,
      companyId: company.id,
      payout: pricing.bidPrice,
      estimatedBudget: tender.payout,
      bidPricePct: pricing.pricePct,
      isLowBall: pricing.isLowBall,
      costToExecute: tender.costToExecute,
      rentalFeePaid,
      method,
      bribePaid: method === 'bribe' ? bribeAmount : 0,
      exposedOnBid: outcome.exposed,
      wonYear: state.year,
      clientMinistry: tender.clientMinistry ?? 'Ministry of Public Works',
      durationYears,
      yearsElapsed: 0,
      deadlineYear: state.year + durationYears,
      payoutSchedule,
      payoutReceived: 0,
      budgetSpent: rentalFeePaid,
      status: 'On Track',
      requiredCrew: tender.minWorkers,
      assignedWorkers: Math.min(getTotalWorkers(company), tender.minWorkers),
      shiftSchedule: 'standard',
      shiftRotation: false,
      wageLevel:
        company.wageTier === 'low'
          ? 'below'
          : company.wageTier === 'generous'
          ? 'generous'
          : 'fair',
      morale: 78,
      fatigue: 15,
      strikeActive: false,
      materialsStocked: false,
      extensionRequested: false,
      tenderLoanDebt: 0,
      tenderLoanRate: 0.16,
      tenderLoanMissedYears: 0,
    };
    nextPending = [contract, ...nextPending];
    extraLogs.push(
      mkLog(
        state.age,
        state.year,
        'victory',
        `WON TENDER: ${tender.title} (${fmt(pricing.bidPrice)})`,
        `${company.name} secured the ${durationYears}-yr ${tender.tier} contract at ${pricing.pricePct >= 0 ? '+' : ''}${pricing.pricePct}% vs est.${pricing.isLowBall ? ' (Low-ball strategic bid — big Rep boost on delivery!)' : ''}${rentalFeePaid ? ` (rented machine ${fmt(rentalFeePaid)})` : ''}.`
      )
    );
  }
  let winnerName: string | undefined;
  let lossReasonText: string | null = null;
  let lossBreakdownObj: TenderSpec['lossBreakdown'] = null;

  if (!outcome.won) {
    const matchingTycoon = state.rivalTycoons.find(
      (r) => !r.acquired && r.sector === tender.requiredType
    );
    const pool = RIVAL_TENDER_WINNERS[tender.requiredType] ?? ['Kgosi Civil Works (Pty) Ltd', 'Tswana Builders Group'];
    const poolPick = pool[Math.floor(rng() * pool.length)] ?? pool[0];
    winnerName = matchingTycoon && rng() < 0.45 ? `${matchingTycoon.companyName} (Pty) Ltd` : poolPick;

    const winChancePct = outcome.winChance ?? 15;
    const playerScore = Math.round(
      clamp(
        company.reputation * 0.6 +
          winChancePct * 0.4 +
          (method === 'bribe' ? 14 : method === 'sponsor' ? 12 : 0),
        18,
        92
      )
    );
    const rivalScore = Math.max(
      playerScore + 4,
      Math.min(98, playerScore + 6 + Math.floor(rng() * 14))
    );
    const edgeDetail =
      pricing.isOverpriced && method === 'honest'
        ? `Overpriced bid (+${pricing.pricePct}% above est.) lost to a leaner rival tender`
        : method === 'bribe'
        ? 'Rival outbid your brown envelope and submitted a cleaner technical file'
        : method === 'sponsor'
        ? 'Rival matched political lobbying with a sharper unit price'
        : company.reputation < 40
        ? 'Rival held a stronger Ministry track record & lower unit pricing'
        : 'Rival undercut your bid pricing by 6% with deeper equipment backing';
    lossReasonText = `${winnerName} scored ${rivalScore}/100 vs your ${playerScore}/100 (${winChancePct}% win odds) — ${edgeDetail}.`;
    lossBreakdownObj = {
      playerScore,
      rivalScore,
      winChancePct,
      rivalName: winnerName,
      edgeDetail,
    };

    outcome.message = `Lost tender "${tender.title}" to ${winnerName} (${rivalScore} vs ${playerScore}).`;
    extraLogs.push(
      mkLog(
        state.age,
        state.year,
        'finance',
        `Lost Tender Bid: ${tender.title}`,
        `${company.name} lost to ${winnerName} (${winChancePct}% win odds) — ${edgeDetail}${method === 'bribe' ? `. Bribe of ${fmt(bribeAmount)} is gone!` : '.'}`
      )
    );
  }

  // Won tenders move to Active Tenders & Operations; Lost tenders stay visible on the Tender Board as LOST & locked until Next Year!
  const nextActiveTenders = outcome.won
    ? state.activeTenders.filter((t) => t.id !== tender.id)
    : state.activeTenders.map((t) =>
        t.id === tender.id
          ? {
              ...t,
              status: 'LOST' as const,
              locked: true,
              winningRival: winnerName ?? 'Kgosi Civil Works (Pty) Ltd',
              lossReason: lossReasonText,
              lossBreakdown: lossBreakdownObj,
              closedLost: true,
              awardedToCompany: winnerName,
            }
          : t
      );
  const nextClosedIds = outcome.won
    ? (state.closedTenderIds ?? [])
    : [...(state.closedTenderIds ?? []), tender.id];

  // Exposure explosion & DCEC prosecution risk!
  let nextAuditFreeze = state.auditFreezeYears;
  if (outcome.exposed) {
    nextExposedCount += 1;
    nextHeat = clamp(nextHeat + 20);
    nextApproval = clamp(nextApproval - 8);
    nextIntegrity = clamp(nextIntegrity - 10);
    nextUnreadChron += 1;
    nextUnreadWa += 1;

    const auditHit = method !== 'honest' && rng() < 0.65;
    const fineAmount = auditHit ? Math.max(15000, Math.round(tender.payout * 0.08)) : 0;
    if (auditHit) {
      nextBalance = Math.max(0, nextBalance - fineAmount);
      nextAuditFreeze = Math.max(nextAuditFreeze, 1);
      nextCompanies = nextCompanies.map((c) =>
        c.id === company.id
          ? {
              ...c,
              isBlacklisted: true,
              blacklistYearsLeft: 5,
              reputation: clamp(c.reputation - 18),
            }
          : c
      );
    }

    extraLogs.unshift(
      mkLog(
        state.age,
        state.year,
        'scandal',
        `DCEC PROSECUTION: ${company.name} Exposed Over "${tender.title}"!`,
        auditHit
          ? `Leaked ${method === 'bribe' ? 'bribe receipts' : 'ruling-party favoritism'} triggered a ${fmt(fineAmount)} fine, 1-year dividend freeze, and 5-year tender blacklist!`
          : `Whistleblowers leaked tender board whispers to the Chronicle (+20 Heat, -10% Integrity).`
      )
    );
    extraRumors.unshift(
      mkRumor(
        state.year,
        `TENDERPRENEUR ALERT: Leaked audio says ${company.name} used ${method === 'sponsor' ? 'State House sponsor links' : method === 'bribe' ? 'brown envelopes' : 'shady insiders'} on "${tender.title}"!!`,
        'scandal',
        rng
      )
    );
  }

  return {
    state: {
      ...state,
      actionPoints: state.actionPoints - 1,
      bankBalance: Math.max(0, nextBalance),
      crimeHeat: nextHeat,
      auditFreezeYears: nextAuditFreeze,
      stats: { ...state.stats, approval: nextApproval, integrity: nextIntegrity },
      companies: nextCompanies,
      activeTenders: nextActiveTenders,
      closedTenderIds: nextClosedIds,
      pendingTenders: nextPending,
      totalTendersWon: nextWonCount,
      totalTendersExposed: nextExposedCount,
      tenderMutiActive: false,
      tenderMutiBonus: 0,
      unreadChronicle: nextUnreadChron,
      unreadWhatsApp: nextUnreadWa,
      logs: [...extraLogs, ...state.logs].slice(0, 80),
      rumors: [...extraRumors, ...state.rumors].slice(0, 24),
    },
    outcome,
  };
}

export function getNextTenderMilestoneInfo(contract: ActiveTenderContract): {
  label: string;
  amount: number;
  expectedYear: number;
} {
  const dur = Math.max(1, contract.durationYears ?? 1);
  const elapsed = contract.yearsElapsed ?? 0;
  const received = contract.payoutReceived ?? 0;
  const sched = contract.payoutSchedule ?? (dur > 1 ? 'milestone' : 'completion');
  const deadline = contract.deadlineYear ?? contract.wonYear + dur;

  if (sched === 'completion' || dur <= 1) {
    return {
      label: 'Final Handover (100%)',
      amount: Math.max(0, contract.payout - received),
      expectedYear: deadline,
    };
  }
  const m1Cap = Math.round(contract.payout * 0.2);
  const m2Cap = Math.round(contract.payout * 0.5);
  if (received < m1Cap && elapsed < 1) {
    return {
      label: 'Mobilization (20%)',
      amount: Math.max(0, m1Cap - received),
      expectedYear: contract.wonYear + 1,
    };
  }
  if (received < m2Cap && elapsed < dur * 0.5) {
    return {
      label: 'Midway Milestone (30%)',
      amount: Math.max(0, m2Cap - received),
      expectedYear: contract.wonYear + Math.ceil(dur * 0.5),
    };
  }
  return {
    label: 'Final Handover (50%)',
    amount: Math.max(0, contract.payout - received),
    expectedYear: deadline,
  };
}

export function updateTenderOperations(
  state: GameState,
  contractId: string,
  patch: {
    shiftSchedule?: TenderShiftSchedule;
    wageLevel?: TenderWageLevel;
    toggleRotation?: boolean;
    adjustWorkers?: number;
    hireCrewForSite?: boolean;
    buyMaterials?: boolean;
    requestExtension?: boolean;
  }
): { state: GameState; message: string } {
  const contract = state.pendingTenders.find((p) => p.id === contractId);
  if (!contract || state.inPrisonYears > 0) {
    return { state, message: 'Contract unavailable.' };
  }
  const comp = state.companies.find((c) => c.id === contract.companyId);
  if (!comp) return { state, message: 'Owning company not found.' };

  const dur = Math.max(1, contract.durationYears ?? 1);
  const reqCrew = contract.requiredCrew ?? 4;
  let assigned = contract.assignedWorkers ?? Math.min(getTotalWorkers(comp), reqCrew);
  let shiftSchedule = contract.shiftSchedule ?? 'standard';
  let shiftRotation = Boolean(contract.shiftRotation);
  let wageLevel = contract.wageLevel ?? 'fair';
  let morale = contract.morale ?? 76;
  let fatigue = contract.fatigue ?? 15;
  let budgetSpent = contract.budgetSpent ?? 0;
  let materialsStocked = Boolean(contract.materialsStocked);
  let deadlineYear = contract.deadlineYear ?? contract.wonYear + dur;
  let extensionRequested = Boolean(contract.extensionRequested);
  let status: TenderOperationStatus = contract.status ?? 'On Track';
  let nextBalance = state.bankBalance;
  let nextCompanies = state.companies;
  let msg = 'Operations updated.';

  if (patch.hireCrewForSite) {
    const hireCost = 540; // 2 sector crew hiring fee
    if (nextBalance < hireCost) {
      return { state, message: `Need ${fmt(hireCost)} cash to hire 2 site crew.` };
    }
    const crewRole = getPrimaryCrewRole(comp.type);
    nextBalance -= hireCost;
    nextCompanies = nextCompanies.map((c) =>
      c.id === comp.id
        ? { ...c, workers: { ...c.workers, [crewRole]: (c.workers[crewRole] || 0) + 2 } }
        : c
    );
    assigned += 2;
    morale = clamp(morale + 4);
    msg = `Hired 2 ${getWorkerRoleLabel(crewRole, comp.type)} (-${fmt(hireCost)}). Assigned crew now ${assigned}.`;
  }

  if (typeof patch.adjustWorkers === 'number') {
    const maxStaff = getTotalWorkers(comp);
    assigned = Math.max(1, Math.min(maxStaff, assigned + patch.adjustWorkers));
    msg = `Assigned site crew set to ${assigned}/${reqCrew} required.`;
  }

  if (patch.shiftSchedule) {
    shiftSchedule = patch.shiftSchedule;
    msg =
      shiftSchedule === 'standard'
        ? 'Shift schedule set to Standard 8h (low fatigue).'
        : shiftSchedule === 'extended'
        ? 'Shift schedule set to Extended 12h (faster progress, higher fatigue).'
        : 'Shift schedule set to Overtime Crunch 14h+ (rapid progress, severe burnout risk!).';
  }

  if (patch.wageLevel) {
    wageLevel = patch.wageLevel;
    morale = clamp(
      morale + (wageLevel === 'generous' ? 6 : wageLevel === 'below' ? -8 : 2)
    );
    msg = `Site wage policy set to ${wageLevel.toUpperCase()}.`;
  }

  if (patch.toggleRotation) {
    if (!shiftRotation) {
      const neededForRotation = Math.ceil(reqCrew * 1.25);
      if (assigned < neededForRotation) {
        return {
          state,
          message: `Shift Rotation needs at least ${neededForRotation} assigned workers (have ${assigned}). Hire or assign extra crew first!`,
        };
      }
      shiftRotation = true;
      fatigue = clamp(fatigue - 12);
      morale = clamp(morale + 6);
      msg = 'Shift Rotation ENABLED — alternating crews cut fatigue while maintaining steady output (+25% site payroll).';
    } else {
      shiftRotation = false;
      msg = 'Shift Rotation disabled.';
    }
  }

  if (patch.buyMaterials) {
    if (materialsStocked) {
      return { state, message: 'Materials are already stocked for this year.' };
    }
    const matCost = Math.max(4000, Math.round((contract.costToExecute / dur) * 0.45));
    if (nextBalance < matCost) {
      return {
        state,
        message: `Need ${fmt(matCost)} to purchase site materials. Consider Tender Financing in the Bank modal.`,
      };
    }
    nextBalance -= matCost;
    budgetSpent += matCost;
    materialsStocked = true;
    if (status === 'Delayed' || status === 'Over Budget') status = 'On Track';
    msg = `Purchased year materials (-${fmt(matCost)}). Site supply chain secured!`;
  }

  if (patch.requestExtension) {
    if (extensionRequested) {
      return { state, message: 'Client already granted an extension on this contract.' };
    }
    extensionRequested = true;
    deadlineYear += 1;
    nextCompanies = nextCompanies.map((c) =>
      c.id === comp.id ? { ...c, reputation: clamp(c.reputation - 2) } : c
    );
    if (status === 'Delayed') status = 'On Track';
    msg = `Ministry granted a 1-year deadline extension to ${deadlineYear} (-2 Company Rep).`;
  }

  const nextPending = state.pendingTenders.map((p) =>
    p.id === contractId
      ? {
          ...p,
          assignedWorkers: assigned,
          shiftSchedule,
          shiftRotation,
          wageLevel,
          morale,
          fatigue,
          budgetSpent,
          materialsStocked,
          deadlineYear,
          extensionRequested,
          status,
        }
      : p
  );

  return {
    state: {
      ...state,
      bankBalance: nextBalance,
      companies: nextCompanies,
      pendingTenders: nextPending,
      logs: [
        mkLog(state.age, state.year, 'finance', `Tender Ops: ${contract.title}`, msg),
        ...state.logs,
      ].slice(0, 80),
    },
    message: msg,
  };
}

export function resolveTenderStrike(
  state: GameState,
  contractId: string,
  choice: 'raise_wages' | 'rotate_crew' | 'union_negotiate' | 'hire_scabs',
  rng: EmpireRng = Math.random
): GameState {
  const contract = state.pendingTenders.find((p) => p.id === contractId);
  if (!contract || !contract.strikeActive || state.inPrisonYears > 0) return state;
  const comp = state.companies.find((c) => c.id === contract.companyId);
  if (!comp) return state;

  const reqCrew = contract.requiredCrew ?? 4;
  let nextBalance = state.bankBalance;
  let nextApproval = state.stats.approval;
  let nextIntegrity = state.stats.integrity;
  let nextCompanies = state.companies;
  let nextLawsuit = state.businessLawsuit ?? null;
  let updated = { ...contract };
  let headline = '';
  let detail = '';

  if (choice === 'raise_wages') {
    const bonusCost = Math.max(2500, reqCrew * 700);
    if (nextBalance < bonusCost) return state;
    nextBalance -= bonusCost;
    updated = {
      ...updated,
      wageLevel: 'generous',
      morale: clamp((updated.morale ?? 30) + 32),
      fatigue: clamp((updated.fatigue ?? 60) - 10),
      strikeActive: false,
      strikeReason: undefined,
      status: 'On Track',
      budgetSpent: (updated.budgetSpent ?? 0) + bonusCost,
    };
    headline = `Strike Settled via Wage Hike & Bonus (${contract.title})`;
    detail = `Paid ${fmt(bonusCost)} settlement bonus and upgraded site wages to Generous. Work resumed!`;
  } else if (choice === 'rotate_crew') {
    const extraNeeded = Math.max(2, Math.ceil(reqCrew * 0.25));
    const hireCost = extraNeeded * 320;
    if (nextBalance < hireCost) return state;
    const crewRole = getPrimaryCrewRole(comp.type);
    nextBalance -= hireCost;
    nextCompanies = nextCompanies.map((c) =>
      c.id === comp.id
        ? { ...c, workers: { ...c.workers, [crewRole]: (c.workers[crewRole] || 0) + extraNeeded } }
        : c
    );
    updated = {
      ...updated,
      assignedWorkers: (updated.assignedWorkers ?? reqCrew) + extraNeeded,
      shiftSchedule: 'standard',
      shiftRotation: true,
      morale: clamp((updated.morale ?? 30) + 26),
      fatigue: clamp((updated.fatigue ?? 75) - 34),
      strikeActive: false,
      strikeReason: undefined,
      status: 'On Track',
      budgetSpent: (updated.budgetSpent ?? 0) + hireCost,
    };
    headline = `Strike Resolved with Shift Rotation (${contract.title})`;
    detail = `Hired ${extraNeeded} extra crew (-${fmt(hireCost)}) and enabled rotating 8h shifts. Fatigue plummeted and work resumed!`;
  } else if (choice === 'union_negotiate') {
    const won = rng() < 0.5;
    if (won) {
      const fee = 1800;
      nextBalance = Math.max(0, nextBalance - fee);
      updated = {
        ...updated,
        wageLevel: updated.wageLevel === 'below' ? 'fair' : updated.wageLevel,
        shiftSchedule: 'standard',
        morale: clamp((updated.morale ?? 25) + 20),
        fatigue: clamp((updated.fatigue ?? 70) - 18),
        strikeActive: false,
        strikeReason: undefined,
        status: 'On Track',
        budgetSpent: (updated.budgetSpent ?? 0) + fee,
      };
      headline = `Union Mediation Succeeded (${contract.title})`;
      detail = `Union brokered back-to-work agreement with standard hours & fair pay (-${fmt(fee)}).`;
    } else {
      updated = {
        ...updated,
        morale: clamp((updated.morale ?? 25) - 6),
        status: 'Strike Halted',
      };
      headline = `Union Talks Collapsed (${contract.title})`;
      detail = `Union walkout continues! Try raising wages, rotating shifts, or breaking the picket.`;
    }
  } else {
    // hire_scabs
    const scabCost = 1200;
    if (nextBalance < scabCost) return state;
    nextBalance -= scabCost;
    nextApproval = clamp(nextApproval - 8);
    nextIntegrity = clamp(nextIntegrity - 6);
    const sabotaged = rng() < 0.4;
    nextCompanies = nextCompanies.map((c) =>
      c.id === comp.id ? { ...c, reputation: clamp(c.reputation - 14) } : c
    );
    if (!nextLawsuit && rng() < 0.45) {
      nextLawsuit = {
        id: `law_scab_${state.year}_${Math.floor(rng() * 9999)}`,
        companyId: comp.id,
        companyName: comp.name,
        kind: 'injured_worker',
        title: 'Unfair Dismissal & Picket Injury Suit',
        description: `Fired union workers sued ${comp.name} for unlawful dismissal and unsafe replacement labor.`,
        claimAmount: 48000,
        settlementAmount: 26000,
        lawyerFee: 9500,
        spawnedYear: state.year,
      };
    }
    updated = {
      ...updated,
      morale: 45,
      fatigue: 30,
      strikeActive: false,
      strikeReason: undefined,
      status: sabotaged ? 'Delayed' : 'On Track',
      yearsElapsed: sabotaged ? Math.max(0, (updated.yearsElapsed ?? 0) - 0.5) : updated.yearsElapsed,
      budgetSpent: (updated.budgetSpent ?? 0) + scabCost,
    };
    headline = `Fired Strikers & Hired Replacement Labor (${contract.title})`;
    detail = `Site forced open (-14 Company Rep, -8% Approval)${sabotaged ? ' — angry ex-staff sabotaged equipment causing delays!' : '.'}`;
  }

  return {
    ...state,
    bankBalance: nextBalance,
    stats: { ...state.stats, approval: nextApproval, integrity: nextIntegrity },
    companies: nextCompanies,
    businessLawsuit: nextLawsuit,
    pendingTenders: state.pendingTenders.map((p) => (p.id === contractId ? updated : p)),
    unreadChronicle: (state.unreadChronicle ?? 0) + 1,
    logs: [mkLog(state.age, state.year, choice === 'hire_scabs' ? 'scandal' : 'finance', headline, detail), ...state.logs].slice(0, 80),
  };
}

export function executePendingTender(
  state: GameState,
  contractId: string,
  mode: 'honest' | 'skimp',
  rng: EmpireRng = Math.random
): GameState {
  const contract = state.pendingTenders.find((p) => p.id === contractId);
  if (!contract || state.inPrisonYears > 0) return state;

  if (contract.strikeActive) {
    return {
      ...state,
      logs: [
        mkLog(
          state.age,
          state.year,
          'crisis',
          `Site Halted by Worker Strike: ${contract.title}`,
          'Resolve the strike inside Active Tenders & Operations before work can proceed.'
        ),
        ...state.logs,
      ].slice(0, 80),
    };
  }

  const dur = Math.max(1, contract.durationYears ?? 1);
  const elapsed = contract.yearsElapsed ?? 0;
  const comp = state.companies.find((c) => c.id === contract.companyId);

  // If multi-year contract still has multiple years remaining (> 1 yr left), advance 1 operational stage instead of skipping all years!
  if (dur > 1 && elapsed + 1 < dur) {
    const stepCost = Math.round(
      ((mode === 'skimp' ? contract.costToExecute * 0.55 : contract.costToExecute) / dur) *
        (contract.materialsStocked ? 0.55 : 1)
    );
    const nextElapsed = Number((elapsed + 1).toFixed(2));
    const received = contract.payoutReceived ?? 0;
    let milestoneRelease = 0;
    if ((contract.payoutSchedule ?? 'milestone') === 'milestone') {
      const m1 = Math.round(contract.payout * 0.2);
      const m2 = Math.round(contract.payout * 0.5);
      if (nextElapsed >= 1 && received < m1) {
        milestoneRelease = m1 - received;
      } else if (nextElapsed >= dur * 0.5 && received < m2) {
        milestoneRelease = m2 - received;
      }
    }
    const nextBalance = Math.max(0, state.bankBalance - stepCost + milestoneRelease);
    const updated: ActiveTenderContract = {
      ...contract,
      yearsElapsed: nextElapsed,
      payoutReceived: received + milestoneRelease,
      budgetSpent: (contract.budgetSpent ?? 0) + stepCost,
      materialsStocked: false,
      status: 'On Track',
    };
    return {
      ...state,
      bankBalance: nextBalance,
      pendingTenders: state.pendingTenders.map((p) => (p.id === contractId ? updated : p)),
      logs: [
        mkLog(
          state.age,
          state.year,
          'finance',
          `Progress Year ${Math.ceil(nextElapsed)}/${dur}: ${contract.title}`,
          `Funded ${fmt(stepCost)} operations.${milestoneRelease > 0 ? ` Released ${fmt(milestoneRelease)} milestone payment!` : ' Final balance pays upon handover.'}`
        ),
        ...state.logs,
      ].slice(0, 80),
    };
  }

  const remainingExecShare = Math.max(0.25, (dur - elapsed) / dur);
  const fullModeCost =
    mode === 'skimp'
      ? Math.round(contract.costToExecute * 0.55) + contract.rentalFeePaid
      : contract.costToExecute + contract.rentalFeePaid;
  const remainingCost =
    dur > 1
      ? Math.round(fullModeCost * remainingExecShare)
      : fullModeCost;
  const remainingPayout = Math.max(0, contract.payout - (contract.payoutReceived ?? 0));
  const loanGarnish = Math.min(remainingPayout, contract.tenderLoanDebt ?? 0);
  const netProfit = remainingPayout - loanGarnish - remainingCost;
  const remaining = state.pendingTenders.filter((p) => p.id !== contractId);

  let nextBalance = state.bankBalance + netProfit;
  let nextHeat = state.crimeHeat;
  let nextIntegrity = state.stats.integrity;
  let nextApproval = state.stats.approval;
  let nextUnreadChron = state.unreadChronicle + 1;
  let nextUnreadWa = state.unreadWhatsApp;
  let nextCompanies = state.companies;
  const extraLogs: LifeLogEntry[] = [];
  const extraRumors: RumorItem[] = [];

  if (loanGarnish > 0) {
    extraLogs.push(
      mkLog(
        state.age,
        state.year,
        'finance',
        `Bank Garnished ${fmt(loanGarnish)} From Final Tender Payout`,
        `Cleared Tender Financing contract loan on "${contract.title}".`
      )
    );
  }

  if (mode === 'honest') {
    // Unexpected Tender Events scaled by staff quality (Senior staff sharply cut blunders!)
    const staffQ = getCompanyStaffQualityStats(comp);
    const setbackRoll = rng();
    if (setbackRoll < 0.30 * staffQ.blunderRiskMult) {
      const setbacks = [
        { label: 'Heavy Rains Washed Out Work', penaltyPct: 0.55 },
        { label: 'Material Price Spike', penaltyPct: 0.42 },
        { label: 'Heavy Machinery Breakdown', penaltyPct: 0.38 },
        { label: 'Site Worker Strike Delay', penaltyPct: 0.45 },
        { label: 'Late Government Payment Penalty', penaltyPct: 0.50 },
      ];
      const evt = setbacks[Math.floor(rng() * setbacks.length)] ?? setbacks[0];
      const extraCost = Math.round(contract.costToExecute * evt.penaltyPct);
      const adjustedProfit = netProfit - extraCost;
      nextBalance = Math.max(0, state.bankBalance + adjustedProfit);
      nextIntegrity = clamp(nextIntegrity + 2);
      const lowBallBonus = contract.isLowBall ? 10 : 0;
      nextCompanies = nextCompanies.map((c) => {
        if (c.id !== contract.companyId) return c;
        const updated: CompanyProfile = {
          ...c,
          reputation: clamp(c.reputation + 2 + lowBallBonus),
          tendersCompleted: c.tendersCompleted + 1,
          lastNetProfit: adjustedProfit,
        };
        return { ...updated, value: getCompanyAssetValue(updated) };
      });
      extraLogs.push(
        mkLog(
          state.age,
          state.year,
          'crisis',
          `Tender Setback: ${evt.label} on "${contract.title}"`,
          `Unexpected extra cost of ${fmt(extraCost)} hit delivery. Final result: ${fmt(adjustedProfit)}${lowBallBonus > 0 ? ` (+${lowBallBonus} Low-Ball Rep!)` : ''}.`
        )
      );
    } else {
      const lowBallBonus = contract.isLowBall
        ? (contract.bidPricePct ?? -10) <= -20
          ? 16
          : 12
        : 0;
      nextIntegrity = clamp(nextIntegrity + 4);
      nextCompanies = nextCompanies.map((c) => {
        if (c.id !== contract.companyId) return c;
        const updated: CompanyProfile = {
          ...c,
          reputation: clamp(c.reputation + (contract.tier === 'Mega' ? 12 : 6) + lowBallBonus),
          tendersCompleted: c.tendersCompleted + 1,
          lastNetProfit: netProfit,
        };
        return { ...updated, value: getCompanyAssetValue(updated) };
      });
      extraLogs.push(
        mkLog(
          state.age,
          state.year,
          'victory',
          `Completed & Handed Over: ${contract.title}`,
          `${comp?.name ?? 'Company'} passed final inspection! Net ${fmt(netProfit)} banked & Reputation boosted${lowBallBonus > 0 ? ` (+${lowBallBonus} Low-Ball Delivery Bonus!)` : ''}.`
        )
      );
    }
  } else {
    // Skimp on materials: huge cash boost, high washaway/collapse scandal risk!
    const collapseRoll = rng() < 0.42;
    if (collapseRoll) {
      const fine = Math.round(contract.payout * 0.35);
      nextBalance = Math.max(0, nextBalance - fine);
      nextHeat = clamp(nextHeat + 25);
      nextIntegrity = clamp(nextIntegrity - 14);
      nextApproval = clamp(nextApproval - 10);
      nextUnreadWa += 1;
      nextCompanies = nextCompanies.map((c) =>
        c.id === contract.companyId
          ? {
              ...c,
              isBlacklisted: true,
              blacklistYearsLeft: 5,
              reputation: clamp(c.reputation - 24),
            }
          : c
      );
      extraLogs.push(
        mkLog(
          state.age,
          state.year,
          'scandal',
          `DISASTER: "${contract.title}" Collapsed After First Rain!`,
          `Cheap materials washed away! Fined ${fmt(fine)}, blacklisted 5 years, & prosecutors opened a file (+25 Heat).`
        )
      );
      extraRumors.push(
        mkRumor(
          state.year,
          `VIRAL VIDEO: The brand new "${contract.title}" built by ${comp?.name ?? 'a tenderpreneur'} just cracked and washed away after 10 minutes of rain!!`,
          'scandal',
          rng
        )
      );
    } else {
      nextIntegrity = clamp(nextIntegrity - 5);
      nextHeat = clamp(nextHeat + 8);
      nextCompanies = nextCompanies.map((c) =>
        c.id === contract.companyId
          ? { ...c, tendersCompleted: c.tendersCompleted + 1, lastNetProfit: netProfit }
          : c
      );
      extraLogs.push(
        mkLog(
          state.age,
          state.year,
          'finance',
          `Cut Corners on "${contract.title}" (+${fmt(netProfit)})`,
          `Shoddy work passed quick inspection for now — pray heavy rains don't expose it later!`
        )
      );
    }
  }

  return {
    ...state,
    bankBalance: Math.max(0, nextBalance),
    crimeHeat: nextHeat,
    stats: { ...state.stats, integrity: nextIntegrity, approval: nextApproval },
    companies: nextCompanies,
    pendingTenders: remaining,
    unreadChronicle: nextUnreadChron,
    unreadWhatsApp: nextUnreadWa,
    logs: [...extraLogs, ...state.logs].slice(0, 80),
    rumors: [...extraRumors, ...state.rumors].slice(0, 24),
  };
}

// --- 3. POLITICAL SPONSORSHIP & KINGMAKER MECHANICS ---
export function sponsorParty(
  state: GameState,
  partyId: PartyId,
  kind: SponsorshipGiftKind,
  cashAmount = 50000,
  rng: EmpireRng = Math.random
): GameState {
  if (state.inPrisonYears > 0) return state;
  const giftValue =
    kind === 'car' ? 35000 : kind === 'plot' ? 85000 : Math.max(5000, Math.round(cashAmount));
  if (state.bankBalance < giftValue) return state;

  const nextSponsored = {
    ...state.sponsoredParties,
    [partyId]: (state.sponsoredParties[partyId] || 0) + giftValue,
  };

  const rulingId = state.stateMetrics.rulingPartyId;
  const isRuling = partyId === rulingId;
  const sponsoredRuling = (nextSponsored[rulingId] || 0) >= 25000;
  const sponsoredOpp = Object.entries(nextSponsored).some(
    ([pid, amt]) => pid !== rulingId && pid !== 'IND' && amt >= 25000
  );
  const hedging = sponsoredRuling && sponsoredOpp;

  let nextApproval = state.stats.approval;
  let nextIntegrity = state.stats.integrity;
  let nextHedgingExposed = state.sponsorHedgingExposed;
  let nextUnreadChron = state.unreadChronicle + 1;
  let nextUnreadWa = state.unreadWhatsApp;
  const extraLogs: LifeLogEntry[] = [
    mkLog(
      state.age,
      state.year,
      'finance',
      `Sponsored ${partyLabel(state, partyId)} with ${kind === 'car' ? 'Campaign Vehicle' : kind === 'plot' ? 'Commercial Plot/Warehouse' : fmt(giftValue)}`,
      isRuling
        ? `Total donated: ${fmt(nextSponsored[partyId])}. ${nextSponsored[partyId] >= 50000 ? 'Ruling Party INSIDER PERK unlocked for Government Tenders!' : 'Reach $50,000 to unlock Sponsor Tender Bypass.'}`
        : `Long-term kingmaker gamble! Total donated: ${fmt(nextSponsored[partyId])}. If ${partyLabel(state, partyId)} wins power, you become a Top Regime Insider!`
    ),
  ];
  const extraRumors: RumorItem[] = [];

  if (hedging && !nextHedgingExposed && rng() < 0.35) {
    nextHedgingExposed = true;
    nextApproval = clamp(nextApproval - 10);
    nextIntegrity = clamp(nextIntegrity - 12);
    nextUnreadWa += 1;
    extraLogs.unshift(
      mkLog(
        state.age,
        state.year,
        'scandal',
        `EXPOSED: ${state.playerName} Caught Secretly Funding BOTH Ruling & Opposition!`,
        `Both camps slammed your double-dealing (-10% Approval, -12% Integrity).`
      )
    );
    extraRumors.unshift(
      mkRumor(
        state.year,
        `SCANDAL: Bank slips show tycoon ${state.playerName} donated to BOTH ${partyLabel(state, rulingId)} AND the Opposition! Everyone is furious!`,
        'scandal',
        rng
      )
    );
  }

  return {
    ...state,
    bankBalance: state.bankBalance - giftValue,
    influence: clamp(state.influence + (giftValue >= 50000 ? 6 : 2)),
    stats: { ...state.stats, approval: nextApproval, integrity: nextIntegrity },
    sponsoredParties: nextSponsored,
    sponsorHedgingExposed: nextHedgingExposed,
    unreadChronicle: nextUnreadChron,
    unreadWhatsApp: nextUnreadWa,
    logs: [...extraLogs, ...state.logs].slice(0, 80),
    rumors: [...extraRumors, ...state.rumors].slice(0, 24),
  };
}

// --- 4. ANNUAL BUSINESS EMPIRE TURN ---
export function runAnnualBusinessEmpireTurn(
  state: GameState,
  nextAge: number,
  nextYear: number,
  rng: EmpireRng = Math.random
): {
  companies: CompanyProfile[];
  pendingTenders: ActiveTenderContract[];
  activeTenders: TenderSpec[];
  closedTenderIds: string[];
  recentTenderIds: string[];
  businessLawsuit: BusinessLawsuit | null;
  netCashDelta: number;
  auditFreezeYears: number;
  lastKnownRulingPartyId: PartyId;
  extraLogs: LifeLogEntry[];
  extraRumors: RumorItem[];
  heatDelta: number;
  approvalDelta: number;
} {
  const extraLogs: LifeLogEntry[] = [];
  const extraRumors: RumorItem[] = [];
  let netCashDelta = 0;
  let heatDelta = 0;
  let approvalDelta = 0;
  let auditFreezeDelta = 0;
  const currentRuling = state.stateMetrics.rulingPartyId;
  const prevRuling = state.lastKnownRulingPartyId || currentRuling;

  // Check if ruling party flipped since last year!
  if (prevRuling !== currentRuling && state.companies.length > 0) {
    const backedOld = (state.sponsoredParties[prevRuling] || 0) >= 50000;
    const backedNew = (state.sponsoredParties[currentRuling] || 0) >= 50000;
    if (backedNew) {
      netCashDelta += 120000;
      extraLogs.push(
        mkLog(
          nextAge,
          nextYear,
          'victory',
          `KINGMAKER PAYOFF! ${partyLabel(state, currentRuling)} Took Power!`,
          `Your early gamble paid off massively: Top Regime Insider status unlocked + $120,000 priority state lease bonus!`
        )
      );
      extraRumors.push(
        mkRumor(
          nextYear,
          `Word in the capital: ${state.playerName} bet big on ${partyLabel(state, currentRuling)} early — now State House doors are wide open!`,
          'positive',
          rng
        )
      );
    } else if (backedOld) {
      heatDelta += 18;
      extraLogs.push(
        mkLog(
          nextAge,
          nextYear,
          'scandal',
          `REGIME CHANGE RETALIATION: ${partyLabel(state, currentRuling)} Froze Your Contracts!`,
          `Because you heavily funded ousted ${partyLabel(state, prevRuling)}, the new government opened probes into your firms (+18 Heat).`
        )
      );
    }
  }

  let nextCompanies = state.companies.map((comp) => {
    const spec = COMPANY_TYPE_CATALOG.find((c) => c.id === comp.type);
    const baseRev = spec?.baseRevenue ?? 7500;
    const staffOutput = WORKER_ROLE_CATALOG.reduce(
      (sum, r) => sum + (comp.workers[r.id] || 0) * r.outputBonus,
      0
    );
    const equipOutput = EQUIPMENT_CATALOG.reduce(
      (sum, e) => sum + (comp.equipment[e.id] || 0) * e.outputBonus,
      0
    );
    const equipUpkeep = EQUIPMENT_CATALOG.reduce(
      (sum, e) => sum + (comp.equipment[e.id] || 0) * e.annualUpkeep,
      0
    );
    const payroll = getCompanyAnnualPayroll(comp);
    const branchMult = 1 + (comp.branches - 1) * 0.45;
    const insuranceCost = comp.insured ? Math.round(comp.value * 0.04) : 0;
    const securityCost = comp.securityGuarded ? 4500 : 0;

    let gross = Math.round(
      (baseRev + staffOutput + equipOutput) *
        branchMult *
        (0.85 + comp.equipmentCondition / 400)
    );

    // Strike risk if underpaid
    if (comp.wageTier === 'low' && getTotalWorkers(comp) >= 4 && rng() < 0.35) {
      gross = Math.round(gross * 0.55);
      extraLogs.push(
        mkLog(
          nextAge,
          nextYear,
          'crisis',
          `Workers Struck at ${comp.name}!`,
          'Underpaid staff halted sites (-45% annual output). Raise wages to avoid strikes.'
        )
      );
    }

    // Internal theft/fraud if no accountants
    const accountants = comp.workers.accountants || 0;
    if (accountants === 0 && getTotalWorkers(comp) >= 6 && rng() < 0.3) {
      const stolen = Math.round(gross * 0.14);
      gross -= stolen;
      extraLogs.push(
        mkLog(
          nextAge,
          nextYear,
          'finance',
          `Internal Theft at ${comp.name} (-${fmt(stolen)})`,
          'No accountant on payroll to audit fuel slips & petty cash.'
        )
      );
    }

    // Equipment breakdown or yard theft if uninsured / unguarded
    const ownedKeys = (Object.keys(comp.equipment) as EquipmentId[]).filter(
      (k) => (comp.equipment[k] || 0) > 0
    );
    let nextCondition = Math.max(
      35,
      comp.equipmentCondition - (comp.equipment.workshop ? 3 : 7)
    );
    let nextEquip = { ...comp.equipment };
    if (ownedKeys.length > 0 && !comp.insured && rng() < 0.22) {
      const repairBill = 6500;
      gross -= repairBill;
      nextCondition = Math.max(25, nextCondition - 10);
      extraLogs.push(
        mkLog(
          nextAge,
          nextYear,
          'finance',
          `Uninsured Machine Breakdown at ${comp.name} (-${fmt(repairBill)})`,
          'Emergency repair bill hit profits. Consider insuring your fleet!'
        )
      );
    }
    if (
      ownedKeys.length > 0 &&
      !comp.securityGuarded &&
      !(comp.equipment.cctv_kits || 0) &&
      rng() < 0.14
    ) {
      const stealable: EquipmentId[] = [
        'bakkie',
        'patrol_bakkie',
        'forklift',
        'delivery_van',
        'tractor',
        'generator',
      ];
      const victim = ownedKeys.find((k) => stealable.includes(k));
      if (victim && (nextEquip[victim] || 0) > 0) {
        nextEquip[victim] = (nextEquip[victim] || 0) - 1;
        const victimLabel = getEquipmentLabel(victim, comp.type);
        extraLogs.push(
          mkLog(
            nextAge,
            nextYear,
            'scandal',
            `Yard Theft: 1× ${victimLabel} Stolen from ${comp.name}!`,
            'Unguarded site had no private security or CCTV protection.'
          )
        );
      }
    }

    const totalExpenses = payroll + equipUpkeep + insuranceCost + securityCost;
    const preTax = gross - totalExpenses;
    const taxDue = preTax > 0 ? Math.round(preTax * 0.15) : 0;
    const sponsoredRuling = (state.sponsoredParties[currentRuling] || 0) >= 50000;
    const effectiveTax = sponsoredRuling ? Math.round(taxDue * 0.65) : taxDue;
    const netProfit = preTax - effectiveTax;
    netCashDelta += netProfit;

    let nextBlacklist = comp.isBlacklisted;
    let nextBlacklistYears = comp.blacklistYearsLeft;
    if (nextBlacklist && nextBlacklistYears > 0) {
      nextBlacklistYears -= 1;
      if (nextBlacklistYears <= 0) {
        nextBlacklist = false;
        extraLogs.push(
          mkLog(
            nextAge,
            nextYear,
            'career',
            `${comp.name} Blacklist Lifted`,
            'Your company is eligible to bid on Government Tenders again.'
          )
        );
      }
    }

    const updated: CompanyProfile = {
      ...comp,
      equipment: nextEquip,
      equipmentCondition: nextCondition,
      lastNetProfit: netProfit,
      isBlacklisted: nextBlacklist,
      blacklistYearsLeft: nextBlacklistYears,
    };
    return { ...updated, value: getCompanyAssetValue(updated) };
  });

  // Advance multi-year active tender contracts, deduct annual ops, check fatigue/strikes & milestones
  const nextPendingTenders: ActiveTenderContract[] = [];
  for (const contract of state.pendingTenders) {
    const dur = Math.max(1, contract.durationYears ?? 1);
    const comp = nextCompanies.find((c) => c.id === contract.companyId);
    const schedule = contract.shiftSchedule ?? 'standard';
    const wageLevel = contract.wageLevel ?? 'fair';
    const rotation = Boolean(contract.shiftRotation);
    const reqCrew = contract.requiredCrew ?? 4;
    const assigned = contract.assignedWorkers ?? reqCrew;

    // Interest on tender-backed loans is computed once in processAnnualLoansAndEnforcement (no compounding/double-charge)
    let loanDebt = contract.tenderLoanDebt ?? 0;

    const baseAnnualOps = Math.round((contract.costToExecute / dur) * (contract.materialsStocked ? 0.45 : 1));
    const wageMult = wageLevel === 'below' ? 0.72 : wageLevel === 'generous' ? 1.28 : 1;
    const rotMult = rotation ? 1.25 : 1;
    const crewBonusCost = Math.round(assigned * 950 * wageMult * rotMult);
    const annualOpsCost = contract.strikeActive ? Math.round(crewBonusCost * 0.4) : baseAnnualOps + crewBonusCost;
    netCashDelta -= annualOpsCost;

    let morale = contract.morale ?? 76;
    let fatigue = contract.fatigue ?? 15;
    if (!contract.strikeActive) {
      const fDelta =
        (schedule === 'overtime' ? 36 : schedule === 'extended' ? 22 : 6) -
        (rotation ? 18 : 0);
      const mDelta =
        (schedule === 'overtime' ? -14 : schedule === 'extended' ? -6 : 2) +
        (rotation ? 5 : 0) +
        (wageLevel === 'below' ? -16 : wageLevel === 'generous' ? 10 : 3);
      fatigue = clamp(fatigue + fDelta);
      morale = clamp(morale + mDelta);
    }

    let strikeActive = Boolean(contract.strikeActive);
    let strikeReason = contract.strikeReason;
    if (!strikeActive && (morale <= 22 || fatigue >= 88)) {
      strikeActive = true;
      strikeReason =
        morale <= 22
          ? 'Worker morale collapsed over low wages or unpaid conditions!'
          : 'Extreme fatigue from long shifts triggered an all-out site walkout!';
      extraLogs.push(
        mkLog(
          nextAge,
          nextYear,
          'crisis',
          `WORKER STRIKE HALTED: ${contract.title}`,
          `${strikeReason} Open Active Tenders & Operations in Firms to resolve.`
        )
      );
      extraRumors.push(
        mkRumor(
          nextYear,
          `SITE WALKOUT: Workers downed tools on ${comp?.name ?? 'contractor'}'s "${contract.title}" project — angry placards at the gate!`,
          'scandal',
          rng
        )
      );
    }

    if (strikeActive) {
      const missed =
        nextYear > (contract.deadlineYear ?? contract.wonYear + dur)
          ? (contract.tenderLoanMissedYears ?? 0) + 1
          : contract.tenderLoanMissedYears ?? 0;
      if (loanDebt > 0 && missed >= 2 && comp) {
        // Default: seize 1 machine & freeze account
        const seizable = (Object.keys(comp.equipment) as EquipmentId[]).find(
          (k) => (comp.equipment[k] || 0) > 0
        );
        nextCompanies = nextCompanies.map((c) => {
          if (c.id !== comp.id) return c;
          const nextEq = { ...c.equipment };
          if (seizable) nextEq[seizable] = Math.max(0, (nextEq[seizable] || 0) - 1);
          const updated: CompanyProfile = {
            ...c,
            equipment: nextEq,
            reputation: clamp(c.reputation - 20),
            unpaidDebts: (c.unpaidDebts ?? 0) + loanDebt,
          };
          return { ...updated, value: getCompanyAssetValue(updated) };
        });
        auditFreezeDelta = Math.max(auditFreezeDelta, 2);
        extraLogs.push(
          mkLog(
            nextAge,
            nextYear,
            'scandal',
            `TENDER LOAN DEFAULT: ${contract.title} Terminated!`,
            `Overdue strike & missed deadline triggered foreclosure: bank ${seizable ? `seized 1× ${seizable}, ` : ''}froze dividends 2 yrs, and recorded ${fmt(loanDebt)} unpaid debt.`
          )
        );
        continue;
      }
      nextPendingTenders.push({
        ...contract,
        morale,
        fatigue,
        strikeActive: true,
        strikeReason,
        status: 'Strike Halted',
        tenderLoanDebt: loanDebt,
        tenderLoanMissedYears: missed,
        budgetSpent: (contract.budgetSpent ?? 0) + annualOpsCost,
        materialsStocked: false,
      });
      continue;
    }

    const underStaffed = assigned < Math.ceil(reqCrew * 0.7);
    const compQuality = getCompanyStaffQualityStats(comp);
    const speed =
      (schedule === 'overtime' ? 1.35 : schedule === 'extended' ? 1.2 : 1.0) *
      (underStaffed ? 0.75 : 1.0) *
      compQuality.progressSpeedMult;
    const nextElapsed = Math.min(dur, Number(((contract.yearsElapsed ?? 0) + speed).toFixed(2)));
    let payoutReceived = contract.payoutReceived ?? 0;

    if ((contract.payoutSchedule ?? 'milestone') === 'milestone' && nextElapsed < dur) {
      const m1 = Math.round(contract.payout * 0.2);
      const m2 = Math.round(contract.payout * 0.5);
      let milestoneCash = 0;
      if (nextElapsed >= 1 && payoutReceived < m1) {
        milestoneCash = m1 - payoutReceived;
      } else if (nextElapsed >= dur * 0.5 && payoutReceived < m2) {
        milestoneCash = m2 - payoutReceived;
      }
      if (milestoneCash > 0) {
        payoutReceived += milestoneCash;
        netCashDelta += milestoneCash;
        extraLogs.push(
          mkLog(
            nextAge,
            nextYear,
            'finance',
            `Tender Milestone Paid: +${fmt(milestoneCash)} (${contract.title})`,
            `Inspector certified stage progress (${nextElapsed.toFixed(1)}/${dur} yrs).`
          )
        );
      }
    }

    if (nextElapsed >= dur) {
      const remainingPayout = Math.max(0, contract.payout - payoutReceived);
      const garnish = Math.min(remainingPayout, loanDebt);
      const netHandover = remainingPayout - garnish;
      netCashDelta += netHandover;
      if (comp) {
        const lowBallBonus = contract.isLowBall
          ? (contract.bidPricePct ?? -10) <= -20
            ? 16
            : 12
          : 0;
        nextCompanies = nextCompanies.map((c) => {
          if (c.id !== comp.id) return c;
          const updated: CompanyProfile = {
            ...c,
            reputation: clamp(c.reputation + (contract.tier === 'Mega' ? 10 : 5) + lowBallBonus),
            tendersCompleted: c.tendersCompleted + 1,
            lastNetProfit: netHandover - annualOpsCost,
          };
          return { ...updated, value: getCompanyAssetValue(updated) };
        });
      }
      extraLogs.push(
        mkLog(
          nextAge,
          nextYear,
          'victory',
          `Multi-Year Tender Completed: ${contract.title} (+${fmt(netHandover)})`,
          `Final handover approved!${garnish > 0 ? ` Bank garnished ${fmt(garnish)} to settle contract financing.` : ''}`
        )
      );
      continue;
    }

    const deadline = contract.deadlineYear ?? contract.wonYear + dur;
    const overdue = nextYear > deadline;
    const missed = overdue ? (contract.tenderLoanMissedYears ?? 0) + 1 : contract.tenderLoanMissedYears ?? 0;

    if (overdue && loanDebt > 0 && missed >= 2 && comp) {
      const seizable = (Object.keys(comp.equipment) as EquipmentId[]).find(
        (k) => (comp.equipment[k] || 0) > 0
      );
      nextCompanies = nextCompanies.map((c) => {
        if (c.id !== comp.id) return c;
        const nextEq = { ...c.equipment };
        if (seizable) nextEq[seizable] = Math.max(0, (nextEq[seizable] || 0) - 1);
        const updated: CompanyProfile = {
          ...c,
          equipment: nextEq,
          reputation: clamp(c.reputation - 20),
          unpaidDebts: (c.unpaidDebts ?? 0) + loanDebt,
        };
        return { ...updated, value: getCompanyAssetValue(updated) };
      });
      auditFreezeDelta = Math.max(auditFreezeDelta, 2);
      extraLogs.push(
        mkLog(
          nextAge,
          nextYear,
          'scandal',
          `DEADLINE DEFAULT: Bank Foreclosed on ${contract.title}`,
          `Missed deadline with active contract loan! Bank ${seizable ? `seized 1× ${seizable} & ` : ''}froze company dividends for 2 yrs.`
        )
      );
      continue;
    }

    const overBudget = (contract.budgetSpent ?? 0) + annualOpsCost > contract.costToExecute * 1.15;
    const nextStatus: TenderOperationStatus = overdue || underStaffed
      ? 'Delayed'
      : overBudget
      ? 'Over Budget'
      : 'On Track';

    nextPendingTenders.push({
      ...contract,
      yearsElapsed: nextElapsed,
      payoutReceived,
      budgetSpent: (contract.budgetSpent ?? 0) + annualOpsCost,
      materialsStocked: false,
      morale,
      fatigue,
      strikeActive: false,
      status: nextStatus,
      tenderLoanDebt: loanDebt,
      tenderLoanMissedYears: missed,
    });
  }

  // Rival tycoon worker poaching chance
  const activeRivals = state.rivalTycoons.filter((r) => !r.acquired);
  if (activeRivals.length > 0 && nextCompanies.length > 0 && rng() < 0.18) {
    const rival = activeRivals[Math.floor(rng() * activeRivals.length)];
    const target = nextCompanies.find((c) => {
      const role = getDriverOrFieldRole(c.type);
      return c.type === rival.sector && (c.workers[role] || 0) > 1;
    });
    if (target) {
      const role = getDriverOrFieldRole(target.type);
      nextCompanies = nextCompanies.map((c) =>
        c.id === target.id
          ? { ...c, workers: { ...c.workers, [role]: Math.max(0, (c.workers[role] || 0) - 1) } }
          : c
      );
      extraLogs.push(
        mkLog(
          nextAge,
          nextYear,
          'news',
          `Rival ${rival.name} Poached a ${getWorkerRoleLabel(role, target.type)} from ${target.name}`,
          `${rival.companyName} offered higher wages. Consider raising pay or buying them out!`
        )
      );
    }
  }

  // Occasional Business Lawsuit (when player owns companies and none active)
  let spawnedLawsuit: BusinessLawsuit | null = state.businessLawsuit ?? null;
  if (!spawnedLawsuit && nextCompanies.length > 0 && rng() < 0.22) {
    const target = nextCompanies[Math.floor(rng() * nextCompanies.length)];
    const templates: {
      kind: BusinessLawsuit['kind'];
      title: string;
      description: string;
      baseClaim: number;
    }[] = [
      {
        kind: 'injured_worker',
        title: 'Injured Worker Compensation Claim',
        description: `A site worker sued ${target.name} after an accident demanding medical & disability damages.`,
        baseClaim: 32000,
      },
      {
        kind: 'supplier_breach',
        title: 'Supplier Breach of Contract Suit',
        description: `A cement and parts distributor is suing ${target.name} for unpaid invoices and penalty interest.`,
        baseClaim: 45000,
      },
      {
        kind: 'shoddy_work',
        title: 'Client Suit Over Shoddy Workmanship',
        description: `An angry client filed court papers accusing ${target.name} of defective roofing and cracked slabs.`,
        baseClaim: 58000,
      },
      {
        kind: 'tax_penalty',
        title: 'BURS Compliance & Tax Penalty',
        description: `Tax auditors flagged irregular expense receipts at ${target.name} and demanded immediate penalty payment.`,
        baseClaim: 40000,
      },
      {
        kind: 'defective_goods',
        title: 'Defective Goods & Recall Claim',
        description: `Angry shoppers filed a group claim accusing ${target.name} of selling expired or defective stock.`,
        baseClaim: 36000,
      },
      {
        kind: 'customer_slip',
        title: 'Customer Slip & Injury Claim',
        description: `A customer slipped on a wet aisle at ${target.name} and is suing for hospital bills and damages.`,
        baseClaim: 28000,
      },
    ];
    const tpl = templates[Math.floor(rng() * templates.length)] ?? templates[0];
    const claim = Math.round(tpl.baseClaim * (1 + Math.min(2, target.branches - 1) * 0.35));
    spawnedLawsuit = {
      id: `law_${nextYear}_${Math.floor(rng() * 9999)}`,
      companyId: target.id,
      companyName: target.name,
      kind: tpl.kind,
      title: tpl.title,
      description: tpl.description,
      claimAmount: claim,
      settlementAmount: Math.round(claim * 0.55),
      lawyerFee: Math.round(claim * 0.2),
      spawnedYear: nextYear,
    };
    extraLogs.push(
      mkLog(
        nextAge,
        nextYear,
        'crisis',
        `LAWSUIT FILED: ${tpl.title} (${target.name})`,
        `Claim for ${fmt(claim)}. Open the Firms tab to Settle, Hire a Lawyer, or Ignore.`
      )
    );
  }

  // Full Reset on Next Year: purge ALL LOST/locked tenders and generate 7 brand-new OPEN tenders with unique IDs
  const prevTemplateIds = Array.from(
    new Set([
      ...(state.recentTenderIds ?? []),
      ...state.activeTenders.map((t) => t.templateId ?? t.id),
    ])
  ).slice(-28);
  const freshTenders = getActiveTenders(TENDER_POOL, rng, {
    year: nextYear,
    excludeTemplateIds: prevTemplateIds,
  });

  // Refresh named hiring candidates for every company each new year
  const refreshedCompanies = nextCompanies.map((c) => ({
    ...c,
    candidates: generateCandidatesForCompany(c, nextYear, rng),
  }));

  return {
    companies: refreshedCompanies,
    pendingTenders: nextPendingTenders,
    activeTenders: freshTenders,
    closedTenderIds: [],
    recentTenderIds: freshTenders.map((t) => t.templateId ?? t.id),
    businessLawsuit: spawnedLawsuit,
    netCashDelta,
    auditFreezeYears: auditFreezeDelta,
    lastKnownRulingPartyId: currentRuling,
    extraLogs,
    extraRumors,
    heatDelta,
    approvalDelta,
  };
}

export function resolveBusinessLawsuit(
  state: GameState,
  action: 'settle' | 'lawyer' | 'ignore' | 'blame_manager',
  rng: EmpireRng = Math.random
): GameState {
  const suit = state.businessLawsuit;
  if (!suit || state.inPrisonYears > 0) return state;

  if (action === 'blame_manager') {
    const opRec = state.businessOperations?.[suit.companyId];
    if (!opRec?.manager) return state;
    const mgrName = opRec.manager.name;
    const reducedSettlement = Math.round(suit.settlementAmount * 0.35);
    if (state.bankBalance < reducedSettlement) return state;
    const nextOps = {
      ...(state.businessOperations ?? {}),
      [suit.companyId]: {
        ...opRec,
        manager: null,
        statements: [
          {
            id: `bstmt_law_${state.year}_${Math.random().toString(36).slice(2, 6)}`,
            year: state.year,
            halfYear: state.halfYear ?? 0,
            kind: 'lawsuit' as const,
            label: `Lawsuit Blamed on ${mgrName} (Reduced Settlement)`,
            amount: -reducedSettlement,
          },
          ...opRec.statements,
        ].slice(0, 60),
      },
    };
    return {
      ...state,
      bankBalance: Math.max(0, state.bankBalance - reducedSettlement),
      businessOperations: nextOps,
      businessLawsuit: null,
      stats: { ...state.stats, integrity: clamp(state.stats.integrity - 4) },
      companies: state.companies.map((c) =>
        c.id === suit.companyId ? { ...c, reputation: clamp(c.reputation - 5) } : c
      ),
      logs: [
        mkLog(
          state.age,
          state.year,
          'scandal',
          `Blamed & Fired Manager ${mgrName} Over Lawsuit (-${fmt(reducedSettlement)})`,
          `Shifted blame for "${suit.title}" onto ${mgrName}, slashing payout to ${fmt(reducedSettlement)} (-5 Rep, -4 Integrity).`
        ),
        ...state.logs,
      ].slice(0, 80),
    };
  }

  if (action === 'settle') {
    if (state.bankBalance < suit.settlementAmount) return state;
    return {
      ...state,
      bankBalance: state.bankBalance - suit.settlementAmount,
      businessLawsuit: null,
      companies: state.companies.map((c) =>
        c.id === suit.companyId ? { ...c, reputation: clamp(c.reputation - 2) } : c
      ),
      logs: [
        mkLog(
          state.age,
          state.year,
          'finance',
          `Settled Lawsuit Out of Court (-${fmt(suit.settlementAmount)})`,
          `Closed "${suit.title}" against ${suit.companyName} quietly without a trial.`
        ),
        ...state.logs,
      ].slice(0, 80),
    };
  }

  if (action === 'lawyer') {
    if (state.bankBalance < suit.lawyerFee) return state;
    const winOdds = clamp(0.42 + state.stats.smarts * 0.002 + state.stats.integrity * 0.0015, 0.35, 0.72);
    const won = rng() < winOdds;
    const lostTotal = suit.lawyerFee + Math.round(suit.claimAmount * 1.15);
    return {
      ...state,
      bankBalance: Math.max(0, state.bankBalance - (won ? suit.lawyerFee : lostTotal)),
      businessLawsuit: null,
      companies: state.companies.map((c) =>
        c.id === suit.companyId
          ? { ...c, reputation: clamp(c.reputation + (won ? 5 : -10)) }
          : c
      ),
      logs: [
        mkLog(
          state.age,
          state.year,
          won ? 'victory' : 'scandal',
          won
            ? `Won Court Case: ${suit.title}!`
            : `Lost Court Case: ${suit.title} (-${fmt(lostTotal)})`,
          won
            ? `Your legal team beat the claim for ${fmt(suit.lawyerFee)} in fees (+5 Company Rep)!`
            : `Judge ordered ${fmt(Math.round(suit.claimAmount * 1.15))} damages on top of ${fmt(suit.lawyerFee)} legal fees!`
        ),
        ...state.logs,
      ].slice(0, 80),
    };
  }

  // Ignore lawsuit -> bank/asset freeze & reputation crash!
  return {
    ...state,
    businessLawsuit: null,
    auditFreezeYears: Math.max(state.auditFreezeYears, 2),
    stats: {
      ...state.stats,
      approval: clamp(state.stats.approval - 6),
      integrity: clamp(state.stats.integrity - 8),
    },
    companies: state.companies.map((c) =>
      c.id === suit.companyId
        ? {
            ...c,
            reputation: clamp(c.reputation - 22),
            unpaidDebts: (c.unpaidDebts ?? 0) + suit.claimAmount,
          }
        : c
    ),
    logs: [
      mkLog(
        state.age,
        state.year,
        'scandal',
        `DEFAULT JUDGMENT: ${suit.companyName} Assets Frozen!`,
        `Ignored "${suit.title}"! Court froze dividends for 2 yrs, recorded ${fmt(suit.claimAmount)} judgment debt & crashed reputation (-22).`
      ),
      ...state.logs,
    ].slice(0, 80),
  };
}
