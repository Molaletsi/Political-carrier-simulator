import {
  ANNUAL_HOUSE_RENT,
  LIFESTYLE_ASSETS,
  SECURITY_TIER_SPECS,
} from './constants';
import { inferJobSector } from './workplaceSystems';
import {
  checkDormantJudgmentOnAssetPurchase,
  getNonTenderDebtTotal,
  logBankTransaction,
} from './loanUnderwriting';
import {
  getActiveShowroomVehicleSpec,
  getPrimaryShowroomEstateSpec,
  getShowroomBillingSummary,
} from './showroomAssets';
import type {
  GameState,
  HousingPropertyId,
  HousingPropertySpec,
  LifeLogEntry,
  LogCategory,
  OfficialResidenceTier,
  ShowroomEstateSpec,
} from '../types/game';

function clamp(n: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(n)));
}

function formatMoney(amount: number): string {
  const sign = amount < 0 ? '-' : '';
  return `${sign}P${Math.round(Math.abs(amount)).toLocaleString('en-US')}`;
}

function makeLog(
  age: number,
  year: number,
  category: LogCategory,
  headline: string,
  detail: string
): LifeLogEntry {
  return {
    id: `log-h-${year}-${age}-${Math.random().toString(36).slice(2, 8)}`,
    age,
    year,
    category,
    headline,
    detail,
  };
}

export const HOUSING_CATALOG: HousingPropertySpec[] = [
  {
    id: 'house_single_room',
    name: 'Single Room / Backyard Flat',
    tierLevel: 1,
    rentMonthly: 800,
    rentAnnual: 9600,
    buyPrice: null,
    annualUpkeep: 0,
    approvalBonus: 1,
    protectionBonus: 2,
    features: ['Rent Only', 'Basic Privacy', 'Unlocks Home Security & Family'],
    description:
      'Compact backyard bachelor room. Low P800/mo rent with minimal upkeep.',
  },
  {
    id: 'house_rdp_starter',
    name: '2-Room Starter / RDP House',
    tierLevel: 2,
    rentMonthly: 1800,
    rentAnnual: 21600,
    buyPrice: 120000,
    annualUpkeep: 1800,
    approvalBonus: 2,
    protectionBonus: 4,
    features: ['Rent or Buy', 'Fenced Yard', 'Mortgage Eligible'],
    description:
      'Modest 2-room starter house on a fenced township plot.',
  },
  {
    id: 'house_townhouse',
    name: '2-Bedroom Townhouse / Flat',
    tierLevel: 3,
    rentMonthly: 3500,
    rentAnnual: 42000,
    buyPrice: 280000,
    annualUpkeep: 3800,
    approvalBonus: 4,
    protectionBonus: 6,
    legacyAssetId: 'asset_townhouse',
    features: ['Rent or Buy', 'Paved Driveway', 'Caucus Hosting'],
    description:
      'Modern urban townhouse near the capital; ideal for political entertaining.',
  },
  {
    id: 'house_suburban',
    name: '3-Bedroom Suburban House (Walled Plot)',
    tierLevel: 4,
    rentMonthly: 6500,
    rentAnnual: 78000,
    buyPrice: 580000,
    annualUpkeep: 7200,
    approvalBonus: 5,
    protectionBonus: 10,
    features: ['Rent or Buy', 'Walled Plot', 'Double Carport'],
    description:
      'Spacious 3-bedroom walled family home with electric gate and garden.',
  },
  {
    id: 'house_villa',
    name: 'Executive 4-Bed Villa / Modern Plot',
    tierLevel: 5,
    rentMonthly: 14000,
    rentAnnual: 168000,
    buyPrice: 1450000,
    annualUpkeep: 15000,
    approvalBonus: 7,
    protectionBonus: 14,
    features: ['Rent or Buy', 'Guest Wing', 'High Prestige'],
    description:
      'Architectural 4-bed executive residence favored by senior officials and tycoons.',
  },
  {
    id: 'house_mansion',
    name: 'Gated Mansion / Luxury Compound',
    tierLevel: 6,
    rentMonthly: null,
    rentAnnual: null,
    buyPrice: 3800000,
    annualUpkeep: 36000,
    approvalBonus: 10,
    protectionBonus: 20,
    legacyAssetId: 'asset_estate',
    features: ['Buy Only', 'Pool & Solar', 'Full Security Slots'],
    description:
      'Flagship gated compound with pool, solar microgrid, full security perimeter, and elite prestige.',
  },
];

export const OFFICIAL_RESIDENCE_SPECS: Record<
  Exclude<OfficialResidenceTier, 'none'>,
  {
    tier: Exclude<OfficialResidenceTier, 'none'>;
    title: string;
    shortLabel: string;
    subtitle: string;
    baseProtectionPct: number;
    securityLockedMax: boolean;
    features: string[];
  }
> = {
  gov_house: {
    tier: 'gov_house',
    title: 'Government Institutional House',
    shortLabel: 'Govt House',
    subtitle: 'Modest 2–3 bedroom civil service residence · P0 rent · Basic maintenance covered by Government.',
    baseProtectionPct: 22,
    securityLockedMax: false,
    features: [
      'Zero Personal Rent (P0/yr)',
      'Gov-Covered Maintenance',
      'Unlocks Family & Optional Security',
    ],
  },
  mp_residence: {
    tier: 'mp_residence',
    title: 'Official MP / Ministerial Residence',
    shortLabel: 'MP / Ministerial Residence',
    subtitle: 'Executive walled 4-bedroom house with Government Guard Post · P0 personal rent.',
    baseProtectionPct: 55,
    securityLockedMax: false,
    features: [
      'Zero Personal Rent (P0/yr)',
      'Government Guard Post',
      'Unlocks Family & Security Upgrades',
    ],
  },
  state_house: {
    tier: 'state_house',
    title: 'State House (Official Presidential Compound)',
    shortLabel: 'State House',
    subtitle: 'Official Presidential & Vice-Presidential compound with 24/7 Special Force Presidential Guard.',
    baseProtectionPct: 100,
    securityLockedMax: true,
    features: [
      'Maximum Security (100% Locked & Free)',
      '24/7 Special Force Guard & Armored Perimeter',
      'CCTV Sweeps & Underground Bunker/Safe Room',
    ],
  },
};

export function getHousingSpec(id: HousingPropertyId | string | null | undefined): HousingPropertySpec | undefined {
  if (!id) return undefined;
  return HOUSING_CATALOG.find((h) => h.id === id);
}

/**
 * Resolves all privately owned homes, seamlessly bridging legacy `asset_townhouse`/`asset_estate`.
 */
export function getOwnedHousingIds(state: GameState): HousingPropertyId[] {
  const set = new Set<HousingPropertyId>(state.ownedHousingIds ?? []);
  if (state.ownedAssets.includes('asset_townhouse')) {
    set.add('house_townhouse');
  }
  if (state.ownedAssets.includes('asset_estate')) {
    set.add('house_mansion');
  }
  return Array.from(set);
}

export function getPrimaryOwnedHousingSpec(state: GameState): HousingPropertySpec | undefined {
  const owned = getOwnedHousingIds(state);
  if (owned.length === 0) return undefined;
  if (state.primaryHousingId && owned.includes(state.primaryHousingId)) {
    const spec = getHousingSpec(state.primaryHousingId);
    if (spec) return spec;
  }
  const specs = owned
    .map((id) => getHousingSpec(id))
    .filter((s): s is HousingPropertySpec => Boolean(s))
    .sort((a, b) => b.tierLevel - a.tierLevel);
  return specs[0];
}

export function getEligibleOfficialResidence(state: GameState): OfficialResidenceTier {
  if (state.inPrisonYears > 0) return 'none';
  if (state.office === 6 || (state.office === 5 && state.route === 'ruling')) return 'state_house';
  if (state.office >= 3) return 'mp_residence';
  if (state.job && inferJobSector(state) === 'Government/Civil Service') {
    return 'gov_house';
  }
  return 'none';
}

export function getActiveOfficialResidence(state: GameState): OfficialResidenceTier {
  return getEligibleOfficialResidence(state);
}

export function hasOwnedPrivateHome(state: GameState): boolean {
  return (
    getOwnedHousingIds(state).length > 0 ||
    (state.ownedShowroomEstates?.length ?? 0) > 0
  );
}

export function hasRentedPrivateHome(state: GameState): boolean {
  return !hasOwnedPrivateHome(state) && getActiveOfficialResidence(state) === 'none' && Boolean(state.isRentingHouse);
}

export function hasAnyHome(state: GameState): boolean {
  if (state.inPrisonYears > 0) return false;
  if (getActiveOfficialResidence(state) !== 'none') return true;
  if (hasOwnedPrivateHome(state)) return true;
  if (Boolean(state.isRentingHouse)) return true;
  return false;
}

export function getCurrentResidenceSummary(state: GameState): {
  mode: 'official' | 'owned' | 'rented' | 'family_yard';
  title: string;
  subtitle: string;
  officialTier: OfficialResidenceTier;
  activeProperty: HousingPropertySpec | undefined;
  showroomEstate?: ShowroomEstateSpec;
  annualRentCost: number;
  hasHome: boolean;
} {
  const officialTier = getActiveOfficialResidence(state);
  if (officialTier !== 'none') {
    const spec = OFFICIAL_RESIDENCE_SPECS[officialTier];
    return {
      mode: 'official',
      title: spec.title,
      subtitle: spec.subtitle,
      officialTier,
      activeProperty: undefined,
      annualRentCost: 0,
      hasHome: true,
    };
  }

  const showroomPrimary = getPrimaryShowroomEstateSpec(state);
  const ownedPrimary = getPrimaryOwnedHousingSpec(state);
  if (showroomPrimary && (!ownedPrimary || !state.primaryHousingId)) {
    return {
      mode: 'owned',
      title: showroomPrimary.name,
      subtitle: `Privately owned estate (${showroomPrimary.locationLabel}) · Upkeep ${formatMoney(showroomPrimary.monthlyUpkeep)}/mo (P0 rent).`,
      officialTier: 'none',
      activeProperty: undefined,
      showroomEstate: showroomPrimary,
      annualRentCost: 0,
      hasHome: true,
    };
  }
  if (ownedPrimary) {
    return {
      mode: 'owned',
      title: ownedPrimary.name,
      subtitle: `Privately owned residence · Upkeep ${formatMoney(ownedPrimary.annualUpkeep)}/yr (P0 rent).`,
      officialTier: 'none',
      activeProperty: ownedPrimary,
      annualRentCost: 0,
      hasHome: true,
    };
  }

  if (state.isRentingHouse) {
    const rentedSpec = getHousingSpec(state.rentedHousingId ?? 'house_single_room');
    const annualRent = state.annualRentCost ?? rentedSpec?.rentAnnual ?? ANNUAL_HOUSE_RENT;
    return {
      mode: 'rented',
      title: rentedSpec ? `${rentedSpec.name} (Rented)` : 'Rented House',
      subtitle: `Leased at ${formatMoney(Math.round(annualRent / 12))}/mo (${formatMoney(annualRent)}/yr).`,
      officialTier: 'none',
      activeProperty: rentedSpec,
      annualRentCost: annualRent,
      hasHome: true,
    };
  }

  return {
    mode: 'family_yard',
    title: 'Family Yard (No Own Home)',
    subtitle: 'Staying with family at P0/yr rent · Basic living upkeep P150/yr only if Cash > P0.',
    officialTier: 'none',
    activeProperty: undefined,
    annualRentCost: 0,
    hasHome: false,
  };
}

export const NO_HOME_CHILD_NOTICE =
  'You need to rent or buy your own home before starting a family.';

export function canHaveChildNow(state: GameState): {
  allowed: boolean;
  reason?: string;
} {
  if (!hasAnyHome(state)) {
    return { allowed: false, reason: NO_HOME_CHILD_NOTICE };
  }
  return { allowed: true };
}

export function canUpgradeHomeSecurityNow(state: GameState): {
  allowed: boolean;
  lockedReason?: string;
  isStateHouseMax: boolean;
} {
  if (state.inPrisonYears > 0) {
    return {
      allowed: false,
      lockedReason: 'Unavailable while incarcerated.',
      isStateHouseMax: false,
    };
  }
  const official = getActiveOfficialResidence(state);
  if (official === 'state_house') {
    return {
      allowed: false,
      lockedReason: 'State House comes pre-equipped with Maximum Security (100%) at no personal cost.',
      isStateHouseMax: true,
    };
  }
  if (!hasAnyHome(state)) {
    return {
      allowed: false,
      lockedReason:
        'Locked while living in the Family Yard — rent, buy a home, or hold an eligible Official Residence to unlock Personal Home Security.',
      isStateHouseMax: false,
    };
  }
  return { allowed: true, isStateHouseMax: false };
}

export function getEffectivePersonalProtectionPct(state: GameState): number {
  const official = getActiveOfficialResidence(state);
  if (official === 'state_house') {
    return 100;
  }

  if (!hasAnyHome(state)) {
    return 10;
  }

  const tierBase = SECURITY_TIER_SPECS[state.personalSecurityTier]?.protectionPct ?? 10;
  const suvBonus = Math.max(
    state.ownedAssets.includes('asset_suv') ? 12 : 0,
    getActiveShowroomVehicleSpec(state)?.protectionBonus ?? 0
  );
  const primaryOwned = getPrimaryOwnedHousingSpec(state);
  const showroomPrimary = getPrimaryShowroomEstateSpec(state);
  const rentedSpec = state.isRentingHouse ? getHousingSpec(state.rentedHousingId) : undefined;
  const privateHomeProt =
    showroomPrimary && (!primaryOwned || !state.primaryHousingId)
      ? showroomPrimary.protectionBonus
      : primaryOwned?.protectionBonus ?? rentedSpec?.protectionBonus ?? 0;
  const homeBonus =
    official === 'mp_residence'
      ? Math.max(45, tierBase) + (state.personalSecurityTier > 0 ? 15 : 0)
      : official === 'gov_house'
      ? Math.max(22, tierBase) + 6
      : tierBase + privateHomeProt;

  return Math.min(99, homeBonus + suvBonus);
}

export function getPrivateHomeRentalIncome(spec: HousingPropertySpec): number {
  if (spec.rentAnnual) return Math.round(spec.rentAnnual * 0.8);
  if (spec.buyPrice) return Math.round(spec.buyPrice * 0.065);
  return 0;
}

export function getHousingBillingSummary(state: GameState): {
  rentCharge: number;
  propertyUpkeep: number;
  rentalIncome: number;
  securityUpkeep: number;
  activelyRenting: boolean;
} {
  const official = getActiveOfficialResidence(state);
  const ownedIds = getOwnedHousingIds(state);
  const ownsHome = hasOwnedPrivateHome(state);

  // Actively renting only when not in prison, no official residence, no owned home, and renting flag on
  const activelyRenting =
    state.inPrisonYears === 0 &&
    official === 'none' &&
    !ownsHome &&
    Boolean(state.isRentingHouse);

  const rentedSpec = getHousingSpec(state.rentedHousingId);
  const rentCharge = activelyRenting
    ? state.annualRentCost ?? rentedSpec?.rentAnnual ?? ANNUAL_HOUSE_RENT
    : 0;

  const showroomBilling = getShowroomBillingSummary(state);

  // Property upkeep for owned houses & Showroom vehicles/estates
  const catalogUpkeep = ownedIds.reduce((sum, id) => {
    const spec = getHousingSpec(id);
    return sum + (spec ? spec.annualUpkeep : 0);
  }, 0);
  const propertyUpkeep =
    catalogUpkeep + showroomBilling.estateUpkeepAnnual + showroomBilling.vehicleUpkeepAnnual;

  // Rental income from privately owned houses while living in Official Residence (or spare houses)
  const primaryOwned = getPrimaryOwnedHousingSpec(state);
  const rentedOutIds = (state.rentedOutHousingIds ?? []).filter((id) =>
    ownedIds.includes(id)
  );
  const catalogRentalIncome = rentedOutIds.reduce((sum, id) => {
    // Only earn rent if living in Official Residence OR it's a secondary house not currently occupied
    if (official === 'none' && primaryOwned?.id === id) return sum;
    const spec = getHousingSpec(id);
    return sum + (spec ? getPrivateHomeRentalIncome(spec) : 0);
  }, 0);
  const rentalIncome = catalogRentalIncome + showroomBilling.estateRentalIncomeAnnual;

  // State House has 100% free security; Family Yard charges P0 security upkeep
  const secSpec = SECURITY_TIER_SPECS[state.personalSecurityTier];
  const securityUpkeep =
    official === 'state_house' || !hasAnyHome(state) ? 0 : secSpec.upkeep;

  return {
    rentCharge,
    propertyUpkeep,
    rentalIncome,
    securityUpkeep,
    activelyRenting,
  };
}

export function evaluateMortgageEligibility(
  state: GameState,
  houseId: HousingPropertyId
): {
  eligible: boolean;
  downPayment: number;
  loanAmount: number;
  reason?: string;
} {
  const spec = getHousingSpec(houseId);
  if (!spec || !spec.buyPrice) {
    return {
      eligible: false,
      downPayment: 0,
      loanAmount: 0,
      reason: 'This property is not available for purchase.',
    };
  }
  const downPayment = Math.round(spec.buyPrice * 0.2);
  const loanAmount = spec.buyPrice - downPayment;

  if (state.inPrisonYears > 0) {
    return {
      eligible: false,
      downPayment,
      loanAmount,
      reason: 'Mortgage unavailable while incarcerated.',
    };
  }
  if (state.bankBalance < downPayment) {
    return {
      eligible: false,
      downPayment,
      loanAmount,
      reason: `Need ${formatMoney(downPayment)} (20% deposit) in cash.`,
    };
  }
  const annualIncome =
    (state.job?.salary ?? 0) +
    (state.office > 0 ? 18000 * state.office : 0) +
    state.businesses.length * 10000 +
    state.companies.reduce((s, c) => s + Math.max(0, c.lastNetProfit), 0);
  const creditScore = state.creditScore ?? 650;
  if (creditScore < 500) {
    return {
      eligible: false,
      downPayment,
      loanAmount,
      reason: `Credit score (${creditScore}) is too low for a home mortgage (min 500).`,
    };
  }
  if (annualIncome <= 0 && state.bankBalance < spec.buyPrice * 0.5) {
    return {
      eligible: false,
      downPayment,
      loanAmount,
      reason: 'Bank requires verified job, business, or political income for a home mortgage.',
    };
  }
  if (state.bankDebt + loanAmount > Math.max(150000, annualIncome * 8 + state.bankBalance * 2)) {
    return {
      eligible: false,
      downPayment,
      loanAmount,
      reason: `Debt ceiling exceeded for a ${formatMoney(loanAmount)} mortgage on current income.`,
    };
  }
  return { eligible: true, downPayment, loanAmount };
}

export function rentHousingProperty(
  state: GameState,
  houseId: HousingPropertyId
): { state: GameState; ok: boolean; message: string } {
  if (state.inPrisonYears > 0) {
    return { state, ok: false, message: 'Cannot sign a lease while in prison.' };
  }
  const spec = getHousingSpec(houseId);
  if (!spec || !spec.rentAnnual || !spec.rentMonthly) {
    return { state, ok: false, message: 'This property is Buy Only and cannot be rented.' };
  }
  if (getActiveOfficialResidence(state) !== 'none') {
    return {
      state,
      ok: false,
      message: 'You already reside rent-free in an Official Residence.',
    };
  }
  if (hasOwnedPrivateHome(state)) {
    return {
      state,
      ok: false,
      message: 'You already own a private house and do not need to rent.',
    };
  }

  const msg = `Leased ${spec.name} at ${formatMoney(spec.rentMonthly)}/mo (${formatMoney(spec.rentAnnual)}/yr). Family & Home Security unlocked!`;
  return {
    state: {
      ...state,
      isRentingHouse: true,
      rentedHousingId: spec.id,
      annualRentCost: spec.rentAnnual,
      rentArrears: 0,
      housingNotice: msg,
      logs: [
        makeLog(
          state.age,
          state.year,
          'finance',
          `Rented ${spec.name} (${formatMoney(spec.rentMonthly)}/mo)`,
          `Annual rent ${formatMoney(spec.rentAnnual)}/yr applies. Personal Home Security and starting a family are now unlocked.`
        ),
        ...state.logs,
      ].slice(0, 80),
    },
    ok: true,
    message: msg,
  };
}

export function moveBackToFamilyYard(state: GameState): {
  state: GameState;
  ok: boolean;
  message: string;
} {
  if (state.inPrisonYears > 0) {
    return { state, ok: false, message: 'Unavailable while in prison.' };
  }
  if (getActiveOfficialResidence(state) !== 'none' || hasOwnedPrivateHome(state)) {
    return { state, ok: false, message: 'You currently hold an owned or official residence.' };
  }
  if (!state.isRentingHouse) {
    return { state, ok: false, message: 'Already staying in the Family Yard.' };
  }
  const msg = 'Moved back to Family Yard (P0/yr rent). Home Security locked until you rent or buy again.';
  return {
    state: {
      ...state,
      isRentingHouse: false,
      rentedHousingId: null,
      rentArrears: 0,
      personalSecurityTier: 0,
      housingNotice: msg,
      logs: [
        makeLog(
          state.age,
          state.year,
          'finance',
          'Moved Back to Family Yard (P0/yr Rent)',
          'Ended lease. Zero rent charged; personal home security and family expansion gated until you rent or buy.'
        ),
        ...state.logs,
      ].slice(0, 80),
    },
    ok: true,
    message: msg,
  };
}

export interface TenantInfo {
  name: string;
  occupation: string;
  familyProfile: string;
  monthlyRent: number;
  annualRent: number;
  leaseTerm: string;
  paymentStatus: string;
}

export function getTenantInfoForHouse(
  houseId: HousingPropertyId
): TenantInfo {
  const spec = getHousingSpec(houseId);
  const annualRent = spec ? getPrivateHomeRentalIncome(spec) : 10000;
  const monthlyRent = Math.round(annualRent / 12);

  switch (houseId) {
    case 'house_single_room':
      return {
        name: 'Kabo Mogorosi',
        occupation: 'Junior IT Technician & University Student',
        familyProfile: 'Single occupant',
        monthlyRent,
        annualRent,
        leaseTerm: '12-Month Lease',
        paymentStatus: 'Prompt auto-debit on the 1st',
      };
    case 'house_rdp_starter':
      return {
        name: 'Goitseone & Naledi Phiri',
        occupation: 'Civil Service Clerical Officer & Registered Nurse',
        familyProfile: 'Couple with 1 young child',
        monthlyRent,
        annualRent,
        leaseTerm: '24-Month Family Lease',
        paymentStatus: 'Verified 2-month security deposit held',
      };
    case 'house_townhouse':
      return {
        name: 'Dr. Kagiso Molosiwa',
        occupation: 'Senior Legal Consultant & University Law Lecturer',
        familyProfile: 'Single professional',
        monthlyRent,
        annualRent,
        leaseTerm: 'Corporate Retainer Lease',
        paymentStatus: 'Employer-guaranteed quarterly transfer',
      };
    case 'house_suburban':
      return {
        name: 'Tshepo & Lesego Modise',
        occupation: 'Commercial Bank Branch Manager & High School Principal',
        familyProfile: 'Family of 4 with garden pets',
        monthlyRent,
        annualRent,
        leaseTerm: 'Renewed 3-Year Residential Lease',
        paymentStatus: 'Flawless 100% on-time payment track record',
      };
    case 'house_villa':
      return {
        name: 'Mpho & Lerato Sechele',
        occupation: 'Mining Operations Director & Specialist Physician',
        familyProfile: 'Executive couple & domestic staff',
        monthlyRent,
        annualRent,
        leaseTerm: 'Executive Multi-Year Lease',
        paymentStatus: 'Direct corporate wire transfer',
      };
    case 'house_mansion':
    default:
      return {
        name: 'Ambassador Henrik & Clara Lindqvist',
        occupation: 'Diplomatic Trade Envoy & International Consultant',
        familyProfile: 'Diplomatic mission residence',
        monthlyRent,
        annualRent,
        leaseTerm: 'Diplomatic Mission Long-Term Lease',
        paymentStatus: 'Embassy-backed diplomatic payment protocol',
      };
  }
}

export function buyHousingProperty(
  state: GameState,
  houseId: HousingPropertyId,
  payMode: 'cash' | 'mortgage'
): { state: GameState; ok: boolean; message: string } {
  if (state.inPrisonYears > 0) {
    return { state, ok: false, message: 'Cannot purchase property while incarcerated.' };
  }
  const spec = getHousingSpec(houseId);
  if (!spec || !spec.buyPrice) {
    return { state, ok: false, message: 'This property is Rent Only.' };
  }
  const owned = getOwnedHousingIds(state);
  if (owned.includes(spec.id)) {
    return { state, ok: false, message: `You already own ${spec.name}.` };
  }

  let cashPaid = spec.buyPrice;
  let mortgageAdded = 0;

  if (payMode === 'cash') {
    if (state.bankBalance < spec.buyPrice) {
      return {
        state,
        ok: false,
        message: `Insufficient cash: need ${formatMoney(spec.buyPrice)} to buy outright.`,
      };
    }
  } else {
    const check = evaluateMortgageEligibility(state, spec.id);
    if (!check.eligible) {
      return {
        state,
        ok: false,
        message: check.reason ?? 'Mortgage application declined.',
      };
    }
    cashPaid = check.downPayment;
    mortgageAdded = check.loanAmount;
  }

  const nextOwned = [...owned, spec.id];
  const nextAssets =
    spec.legacyAssetId && !state.ownedAssets.includes(spec.legacyAssetId)
      ? [...state.ownedAssets, spec.legacyAssetId]
      : state.ownedAssets;
  const msg =
    payMode === 'cash'
      ? `Purchased ${spec.name} outright for ${formatMoney(cashPaid)}!`
      : `Bought ${spec.name} with ${formatMoney(cashPaid)} deposit + ${formatMoney(mortgageAdded)} mortgage loan!`;

  const nextLoans = Array.isArray(state.loans) ? state.loans.map((l) => ({ ...l })) : [];
  if (mortgageAdded > 0) {
    nextLoans.push({
      id: `loan_mortgage_${spec.id}_${state.year}_${Math.random().toString(36).slice(2, 6)}`,
      type: 'mortgage',
      label: `Mortgage: ${spec.name}`,
      principal: mortgageAdded,
      interestRate: 0.09,
      balance: mortgageAdded,
      annualInterestAdded: 0,
      totalInterestAccrued: 0,
      lastPaymentYear: state.year,
      originYear: state.year,
      yearsMissedPayment: 0,
      propertyId: spec.id,
    });
  }

  const intermediateState: GameState = {
    ...state,
    bankDebt: state.bankDebt + mortgageAdded,
    loans: nextLoans,
    ownedHousingIds: nextOwned,
    inheritedHousingIds: (state.inheritedHousingIds ?? []).filter((id) => id !== spec.id),
    inheritedAssetIds: (state.inheritedAssetIds ?? []).filter((a) => a !== spec.legacyAssetId),
    ownedAssets: nextAssets,
    primaryHousingId: spec.id,
    isRentingHouse: false,
    rentedHousingId: null,
    rentArrears: 0,
    housingNotice: msg,
    stats: {
      ...state.stats,
      approval: clamp(state.stats.approval + spec.approvalBonus),
      loyalty: clamp(state.stats.loyalty + 3),
    },
    logs: [
      makeLog(
        state.age,
        state.year,
        'finance',
        payMode === 'cash'
          ? `Bought ${spec.name} (${formatMoney(cashPaid)})`
          : `Mortgaged ${spec.name} (${formatMoney(cashPaid)} down + ${formatMoney(mortgageAdded)} loan @ 9% fixed)`,
        `Upkeep ${formatMoney(spec.annualUpkeep)}/yr · +${spec.approvalBonus}% Approval · +${spec.protectionBonus}% Security.`
      ),
      ...state.logs,
    ].slice(0, 80),
  };

  const finalState = checkDormantJudgmentOnAssetPurchase(
    logBankTransaction(
      intermediateState,
      cashPaid,
      'outflow',
      'property',
      payMode === 'cash'
        ? `Purchased Property: ${spec.name}`
        : `Mortgage Down Payment: ${spec.name}`
    ),
    spec.name
  );

  return {
    state: finalState,
    ok: true,
    message: msg,
  };
}

export function setPrimaryOwnedHouse(
  state: GameState,
  houseId: HousingPropertyId
): { state: GameState; ok: boolean; message: string } {
  const owned = getOwnedHousingIds(state);
  if (!owned.includes(houseId)) {
    return { state, ok: false, message: 'You do not own this property.' };
  }
  const spec = getHousingSpec(houseId);
  if (!spec) return { state, ok: false, message: 'Property not found.' };

  const currentPrimary = getPrimaryOwnedHousingSpec(state);
  if (currentPrimary?.id === houseId) {
    return { state, ok: false, message: `${spec.name} is already your active primary residence.` };
  }

  // If this house was previously rented out to tenants, moving in terminates that lease
  const nextRentedOut = (state.rentedOutHousingIds ?? []).filter((id) => id !== houseId);
  const msg = `Moved into ${spec.name} as your primary residence.`;

  return {
    state: {
      ...state,
      primaryHousingId: houseId,
      rentedOutHousingIds: nextRentedOut,
      isRentingHouse: false,
      rentedHousingId: null,
      rentArrears: 0,
      housingNotice: msg,
      logs: [
        makeLog(
          state.age,
          state.year,
          'finance',
          `Moved into ${spec.name}`,
          `Set ${spec.name} as your active primary residence. You can now sell or lease other owned properties.`
        ),
        ...state.logs,
      ].slice(0, 80),
    },
    ok: true,
    message: msg,
  };
}

export function toggleRentOutPrivateHome(
  state: GameState,
  houseId: HousingPropertyId
): { state: GameState; ok: boolean; message: string } {
  const owned = getOwnedHousingIds(state);
  if (!owned.includes(houseId)) {
    return { state, ok: false, message: 'You do not own this property.' };
  }
  const official = getActiveOfficialResidence(state);
  const primary = getPrimaryOwnedHousingSpec(state);
  if (official === 'none' && primary?.id === houseId) {
    return {
      state,
      ok: false,
      message: 'You are currently living in this house. Set another owned home as your primary residence first (or reside in an Official Residence) to rent this out.',
    };
  }
  const spec = getHousingSpec(houseId);
  if (!spec) return { state, ok: false, message: 'Property not found.' };

  const current = state.rentedOutHousingIds ?? [];
  const isRentedOut = current.includes(houseId);
  const next = isRentedOut
    ? current.filter((id) => id !== houseId)
    : [...current, houseId];
  const annualYield = getPrivateHomeRentalIncome(spec);
  const msg = isRentedOut
    ? `Ended tenant lease on ${spec.name}.`
    : `Rented out ${spec.name} for +${formatMoney(annualYield)}/yr passive income.`;

  return {
    state: {
      ...state,
      rentedOutHousingIds: next,
      housingNotice: msg,
      logs: [
        makeLog(
          state.age,
          state.year,
          'finance',
          isRentedOut ? `Ended Rental on ${spec.name}` : `Rented Out ${spec.name} (+${formatMoney(annualYield)}/yr)`,
          msg
        ),
        ...state.logs,
      ].slice(0, 80),
    },
    ok: true,
    message: msg,
  };
}

export function sellHousingProperty(
  state: GameState,
  houseId: HousingPropertyId
): { state: GameState; ok: boolean; message: string; netProceeds: number } {
  const owned = getOwnedHousingIds(state);
  if (!owned.includes(houseId)) {
    return { state, ok: false, message: 'You do not own this property.', netProceeds: 0 };
  }
  const spec = getHousingSpec(houseId);
  if (!spec) return { state, ok: false, message: 'Property not found.', netProceeds: 0 };

  const grossPrice = spec.buyPrice ?? (spec.rentAnnual ? spec.rentAnnual * 10 : 100000);

  // Check and settle any active mortgage on this house
  const loans = Array.isArray(state.loans) ? state.loans.map((l) => ({ ...l })) : [];
  const mortgageIndex = loans.findIndex(
    (l) => l.propertyId === houseId && l.balance > 0
  );
  let mortgagePayoff = 0;
  let nextLoans = loans;
  if (mortgageIndex !== -1) {
    mortgagePayoff = Math.round(loans[mortgageIndex].balance);
    nextLoans = loans.filter((_, idx) => idx !== mortgageIndex);
  }

  const netProceeds = Math.max(0, grossPrice - mortgagePayoff);
  const nextBankDebt = getNonTenderDebtTotal(nextLoans);

  const nextOwnedHousing = owned.filter((id) => id !== houseId);
  const nextOwnedAssets = state.ownedAssets.filter((a) => {
    if (houseId === 'house_townhouse' && a === 'asset_townhouse') return false;
    if (houseId === 'house_mansion' && a === 'asset_estate') return false;
    if (spec.legacyAssetId && a === spec.legacyAssetId) return false;
    return true;
  });
  const nextInheritedHousing = (state.inheritedHousingIds ?? []).filter((id) => id !== houseId);
  const nextInheritedAssets = (state.inheritedAssetIds ?? []).filter((a) => {
    if (houseId === 'house_townhouse' && a === 'asset_townhouse') return false;
    if (houseId === 'house_mansion' && a === 'asset_estate') return false;
    if (spec.legacyAssetId && a === spec.legacyAssetId) return false;
    return true;
  });
  const nextRentedOut = (state.rentedOutHousingIds ?? []).filter((id) => id !== houseId);

  // Re-evaluate primary residence
  let nextPrimaryId: HousingPropertyId | null = state.primaryHousingId ?? null;
  if (nextPrimaryId === houseId || getPrimaryOwnedHousingSpec(state)?.id === houseId) {
    if (nextOwnedHousing.length > 0) {
      const remainingSpecs = nextOwnedHousing
        .map((id) => getHousingSpec(id))
        .filter((s): s is HousingPropertySpec => Boolean(s))
        .sort((a, b) => b.tierLevel - a.tierLevel);
      nextPrimaryId = remainingSpecs[0]?.id ?? null;
    } else {
      nextPrimaryId = null;
    }
  }

  const intermediateState: GameState = {
    ...state,
    loans: nextLoans,
    bankDebt: nextBankDebt,
    ownedHousingIds: nextOwnedHousing,
    inheritedHousingIds: nextInheritedHousing,
    inheritedAssetIds: nextInheritedAssets,
    ownedAssets: nextOwnedAssets,
    rentedOutHousingIds: nextRentedOut,
    primaryHousingId: nextPrimaryId,
    stats: {
      ...state.stats,
      approval: clamp(state.stats.approval - Math.round(spec.approvalBonus * 0.5)),
    },
  };

  const note = mortgagePayoff > 0
    ? `Sold ${spec.name} for ${formatMoney(grossPrice)} (Mortgage settled: -${formatMoney(mortgagePayoff)}, Net: +${formatMoney(netProceeds)})`
    : `Sold Property: ${spec.name} (+${formatMoney(grossPrice)})`;

  let curState = netProceeds > 0
    ? logBankTransaction(intermediateState, netProceeds, 'inflow', 'property', note)
    : {
        ...intermediateState,
        bankStatement: [
          {
            id: `stmt_${state.year}_${state.halfYear ?? 0}_${Math.random().toString(36).slice(2, 7)}`,
            year: state.year,
            halfYear: state.halfYear ?? 0,
            category: 'property',
            type: 'inflow' as const,
            amount: 0,
            balanceAfter: intermediateState.bankBalance,
            note,
          },
          ...(intermediateState.bankStatement ?? []),
        ].slice(0, 200),
      };

  const msg = mortgagePayoff > 0
    ? `Sold ${spec.name} for ${formatMoney(grossPrice)}! Mortgage of ${formatMoney(mortgagePayoff)} settled in full; net ${formatMoney(netProceeds)} credited to your bank account.`
    : `Sold ${spec.name} for ${formatMoney(grossPrice)}! Net ${formatMoney(netProceeds)} credited to your bank account.`;

  curState = {
    ...curState,
    housingNotice: msg,
    logs: [
      makeLog(
        state.age,
        state.year,
        'finance',
        `Sold Property: ${spec.name} (+${formatMoney(netProceeds)})`,
        msg
      ),
      ...curState.logs,
    ].slice(0, 80),
  };

  return { state: curState, ok: true, message: msg, netProceeds };
}

export function sellLifestyleAsset(
  state: GameState,
  assetId: string
): { state: GameState; ok: boolean; message: string } {
  if (!state.ownedAssets.includes(assetId)) {
    return { state, ok: false, message: 'You do not own this asset.' };
  }

  // If selling a legacy townhouse or estate, route to sellHousingProperty
  if (assetId === 'asset_townhouse') {
    const res = sellHousingProperty(state, 'house_townhouse');
    return { state: res.state, ok: res.ok, message: res.message };
  }
  if (assetId === 'asset_estate') {
    const res = sellHousingProperty(state, 'house_mansion');
    return { state: res.state, ok: res.ok, message: res.message };
  }

  const spec = LIFESTYLE_ASSETS.find((a) => a.id === assetId);
  if (!spec) return { state, ok: false, message: 'Asset not found.' };

  const nextOwnedAssets = state.ownedAssets.filter((a) => a !== assetId);
  const nextInheritedAssets = (state.inheritedAssetIds ?? []).filter((a) => a !== assetId);
  const nextWardTrust = assetId === 'asset_plot'
    ? clamp(state.homeWardTrust - 10)
    : state.homeWardTrust;

  const intermediateState: GameState = {
    ...state,
    ownedAssets: nextOwnedAssets,
    inheritedAssetIds: nextInheritedAssets,
    homeWardTrust: nextWardTrust,
    stats: {
      ...state.stats,
      approval: clamp(state.stats.approval - spec.approvalBonus),
      loyalty: clamp(state.stats.loyalty - (spec.category === 'RealEstate' ? 3 : 2)),
    },
  };

  const curState = logBankTransaction(
    intermediateState,
    spec.cost,
    'inflow',
    'property',
    `Sold Asset: ${spec.name} (+${formatMoney(spec.cost)})`
  );

  const msg = `Sold ${spec.name} for ${formatMoney(spec.cost)}! Annual upkeep of ${formatMoney(spec.upkeep)}/yr relieved.`;

  return {
    state: {
      ...curState,
      logs: [
        makeLog(
          state.age,
          state.year,
          'finance',
          `Sold Asset: ${spec.name} (+${formatMoney(spec.cost)})`,
          msg
        ),
        ...curState.logs,
      ].slice(0, 80),
    },
    ok: true,
    message: msg,
  };
}

/**
 * Synchronizes Official Residence grants and vacates across all job/office transitions.
 */
export function syncOfficialResidence(
  prevState: GameState,
  nextState: GameState
): GameState {
  const prevOfficial = prevState.officialResidence ?? getEligibleOfficialResidence(prevState);
  const nextOfficial = getEligibleOfficialResidence(nextState);

  if (prevOfficial === nextOfficial) {
    return {
      ...nextState,
      officialResidence: nextOfficial,
    };
  }

  // Case 1: Granted or upgraded to an Official Residence
  if (nextOfficial !== 'none') {
    const spec = OFFICIAL_RESIDENCE_SPECS[nextOfficial];
    const headline =
      nextOfficial === 'state_house'
        ? 'Assigned State House (Official Presidential Compound)'
        : nextOfficial === 'mp_residence'
        ? 'Assigned Official MP / Ministerial Residence'
        : 'Assigned Government Institutional House';
    const detail =
      nextOfficial === 'state_house'
        ? 'Includes 24/7 Special Force Guard, armored perimeter, CCTV sweeps, and safe bunker at P0 personal cost (Maximum Security 100%).'
        : `${spec.subtitle} Any private homes remain safely yours (you may rent them out for income).`;

    return {
      ...nextState,
      officialResidence: nextOfficial,
      // Pause/end any private lease cleanly while housed by the state
      isRentingHouse: false,
      rentedHousingId: null,
      rentArrears: 0,
      housingNotice: headline,
      logs: [
        makeLog(nextState.age, nextState.year, 'career', headline, detail),
        ...nextState.logs,
      ].slice(0, 80),
    };
  }

  // Case 2: Leaving Official Residence (prevOfficial !== 'none' && nextOfficial === 'none')
  const ownedPrimary = getPrimaryOwnedHousingSpec(nextState);
  const hadOfficeHousing = prevOfficial === 'state_house' || prevOfficial === 'mp_residence';
  const vacateNotice = hadOfficeHousing
    ? 'You have vacated the Official Residence / State House upon leaving office.'
    : 'You have vacated the Official Residence / Government Institutional House upon leaving your post.';

  if (ownedPrimary) {
    // Move back into privately owned house; stop renting out primary residence so player lives there
    const nextRentedOut = (nextState.rentedOutHousingIds ?? []).filter(
      (id) => id !== ownedPrimary.id
    );
    return {
      ...nextState,
      officialResidence: 'none',
      stateGuardBeefedUp: false,
      militaryEscortActive: false,
      rentedOutHousingIds: nextRentedOut,
      housingNotice: `${vacateNotice} Moved back into your ${ownedPrimary.name}.`,
      logs: [
        makeLog(
          nextState.age,
          nextState.year,
          'career',
          vacateNotice,
          `Returned to your privately owned ${ownedPrimary.name}. Government security detail stood down.`
        ),
        ...nextState.logs,
      ].slice(0, 80),
    };
  }

  // No private home -> Move back to Family Yard (P0 rent, re-apply children & security gates)
  return {
    ...nextState,
    officialResidence: 'none',
    stateGuardBeefedUp: false,
    militaryEscortActive: false,
    isRentingHouse: false,
    rentedHousingId: null,
    rentArrears: 0,
    personalSecurityTier: 0,
    housingNotice: `${vacateNotice} Returned to the Family Yard.`,
    logs: [
      makeLog(
        nextState.age,
        nextState.year,
        'career',
        vacateNotice,
        'Moved back to the Family Yard (P0/yr rent). Government security revoked; rent or buy a home to unlock security and starting a family.'
      ),
      ...nextState.logs,
    ].slice(0, 80),
  };
}

export function getUnusedLifestyleAssetSpecs(state: GameState) {
  void state;
  return LIFESTYLE_ASSETS.filter(
    (a) => a.id !== 'asset_townhouse' && a.id !== 'asset_estate'
  );
}
