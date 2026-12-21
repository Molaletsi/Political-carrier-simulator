import {
  checkDormantJudgmentOnAssetPurchase,
  logBankTransaction,
} from './loanUnderwriting';
import type {
  GameState,
  LifeLogEntry,
  LogCategory,
  OfficialResidenceTier,
  ShowroomEstateId,
  ShowroomEstateSpec,
  ShowroomVehicleId,
  ShowroomVehicleSpec,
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
    id: `log-sr-${year}-${age}-${Math.random().toString(36).slice(2, 8)}`,
    age,
    year,
    category,
    headline,
    detail,
  };
}

export const SHOWROOM_VEHICLES: ShowroomVehicleSpec[] = [
  {
    id: 'veh_tshwaragano_compact',
    name: 'Tshwaragano Compact',
    tierLabel: 'Used Hatchback',
    price: 45000,
    monthlyUpkeep: 1200,
    annualUpkeep: 14400,
    influenceBonus: 0,
    approvalBonus: 2,
    protectionBonus: 0,
    collateralPct: 0.7,
    isLuxury: false,
    plateCode: 'B 109 TSH',
    tagline: 'Low prestige · Reliable daily transport',
    description:
      'Economical Gaborone 5-door hatchback. Keeps fuel costs low while getting you across wards reliably.',
  },
  {
    id: 'veh_kalahari_cruiser',
    name: 'Kalahari Cruiser',
    tierLabel: 'Used 4x4 Double-Cab Bakkie',
    price: 125000,
    monthlyUpkeep: 2500,
    annualUpkeep: 30000,
    influenceBonus: 4,
    approvalBonus: 4,
    protectionBonus: 5,
    collateralPct: 0.7,
    isLuxury: false,
    plateCode: 'B 212 KLR',
    tagline: 'Safari-ready pickup · Roll-bars & canopy',
    description:
      'Rugged 4x4 double-cab bakkie with steel bull-bars, chrome roll-bars, and rear canopy built for rural gravel roads.',
  },
  {
    id: 'veh_gaborone_sedan',
    name: 'Gaborone Executive Sedan',
    tierLabel: 'Modern Luxury Saloon',
    price: 340000,
    monthlyUpkeep: 4500,
    annualUpkeep: 54000,
    influenceBonus: 10,
    approvalBonus: 5,
    protectionBonus: 8,
    collateralPct: 0.7,
    isLuxury: true,
    plateCode: 'B 880 GBE',
    tagline: '+10% Influence · Executive saloon prestige',
    description:
      'Sleek dark metallic blue luxury saloon with tinted glass, chrome grille, and multi-spoke alloys.',
  },
  {
    id: 'veh_okavango_defender',
    name: 'Okavango Safari Defender 4x4',
    tierLabel: 'Rugged Expedition SUV',
    price: 680000,
    monthlyUpkeep: 6000,
    annualUpkeep: 72000,
    influenceBonus: 15,
    approvalBonus: 7,
    protectionBonus: 15,
    collateralPct: 0.7,
    isLuxury: true,
    plateCode: 'B 404 OKV',
    tagline: '+15% Influence · Off-road command SUV',
    description:
      'White expedition 4x4 SUV equipped with raised snorkel, roof rack, and heavy-duty brush guard.',
  },
  {
    id: 'veh_presidential_cruiser',
    name: 'Presidential State Cruiser',
    tierLabel: 'Armored VIP Luxury SUV',
    price: 1450000,
    monthlyUpkeep: 12000,
    annualUpkeep: 144000,
    influenceBonus: 30,
    approvalBonus: 12,
    protectionBonus: 30,
    collateralPct: 0.75,
    isLuxury: true,
    requiresSeniorOfficial: true,
    plateCode: 'BW PRES',
    tagline: '+30% Influence & Respect · Senior Officials Only',
    description:
      'Blacked-out armored VIP SUV featuring Botswana flag fender mounts and gold Presidential trim.',
  },
];

export const SHOWROOM_ESTATES: ShowroomEstateSpec[] = [
  {
    id: 'estate_self_built',
    name: 'Self-Built Plot / Modest 2-Bed Home',
    locationLabel: 'Village / Peri-Urban Plot',
    tierLevel: 1,
    price: 180000,
    monthlyUpkeep: 800,
    annualUpkeep: 9600,
    monthlyRentIncome: 1500,
    annualRentIncome: 18000,
    influenceBonus: 2,
    approvalBonus: 3,
    protectionBonus: 6,
    collateralPct: 0.75,
    isExecutive: false,
    tagline: 'Modest starter ownership · Unlocks Security & Family',
    description:
      'Neat cinder and face-brick 2-bedroom home with corrugated iron roof, satellite dish, and secure wire fence.',
    features: ['Corrugated Iron Roof', 'Satellite Dish', 'Fenced Yard'],
  },
  {
    id: 'estate_tlokweng_suburban',
    name: 'Tlokweng Suburban 3-Bed Family House',
    locationLabel: 'Tlokweng Residential',
    tierLevel: 2,
    price: 520000,
    monthlyUpkeep: 2200,
    annualUpkeep: 26400,
    monthlyRentIncome: 4200,
    annualRentIncome: 50400,
    influenceBonus: 6,
    approvalBonus: 5,
    protectionBonus: 12,
    collateralPct: 0.75,
    isExecutive: false,
    tagline: 'Comfortable family home · Brick wall & iron gate',
    description:
      'Spacious 3-bedroom brick house in Tlokweng featuring a perimeter brick wall, iron gate, carport, and paved driveway.',
    features: ['Perimeter Brick Wall', 'Paved Driveway', 'Iron Gate & Carport'],
  },
  {
    id: 'estate_phakalane_villa',
    name: 'Phakalane Modern Executive Villa',
    locationLabel: 'Phakalane Golf Estates',
    tierLevel: 3,
    price: 1350000,
    monthlyUpkeep: 5500,
    annualUpkeep: 66000,
    monthlyRentIncome: 11000,
    annualRentIncome: 132000,
    influenceBonus: 25,
    approvalBonus: 8,
    protectionBonus: 18,
    collateralPct: 0.75,
    isExecutive: true,
    tagline: '+25% Influence & Status · Pool & Balcony',
    description:
      '4-bedroom multi-story contemporary architectural villa with natural stone accents, glass balcony, carport, and swimming pool.',
    features: ['4-Bed Multi-Story', 'Swimming Pool', 'Stone Facade & Balcony'],
  },
  {
    id: 'estate_gaborone_north',
    name: 'Gaborone North Luxury Estate / Compound',
    locationLabel: 'Gaborone North Enclave',
    tierLevel: 4,
    price: 3800000,
    monthlyUpkeep: 11000,
    annualUpkeep: 132000,
    monthlyRentIncome: 26000,
    annualRentIncome: 312000,
    influenceBonus: 50,
    approvalBonus: 14,
    protectionBonus: 25,
    collateralPct: 0.8,
    isExecutive: true,
    tagline: '+50% Influence & Elite Social Status · Solar & Compound',
    description:
      'Elite multi-wing estate behind high walls and electric gate with palm-lined grounds, solar microgrid, and grand portico pillars.',
    features: ['Multi-Wing Compound', 'Electric Gate & Palms', 'Solar Microgrid'],
  },
];

export function getShowroomVehicleSpec(
  id: ShowroomVehicleId | string | null | undefined
): ShowroomVehicleSpec | undefined {
  if (!id) return undefined;
  return SHOWROOM_VEHICLES.find((v) => v.id === id);
}

export function getShowroomEstateSpec(
  id: ShowroomEstateId | string | null | undefined
): ShowroomEstateSpec | undefined {
  if (!id) return undefined;
  return SHOWROOM_ESTATES.find((e) => e.id === id);
}

export function isSeniorOfficialUnlockedForPresidentialCruiser(
  state: GameState
): boolean {
  if (state.office >= 3) return true;
  if (state.forceCareer?.active && state.forceCareer.rankIndex >= 11) return true;
  if (state.retirementStatus === 'honorable' && Boolean(state.retiredRankAbbrev)) {
    return true;
  }
  return false;
}

export function getActiveShowroomVehicleSpec(
  state: GameState
): ShowroomVehicleSpec | undefined {
  const owned = state.ownedVehicles ?? [];
  if (owned.length === 0) return undefined;
  if (state.activeVehicleId && owned.includes(state.activeVehicleId)) {
    return getShowroomVehicleSpec(state.activeVehicleId);
  }
  const specs = owned
    .map((id) => getShowroomVehicleSpec(id))
    .filter((s): s is ShowroomVehicleSpec => Boolean(s))
    .sort((a, b) => b.price - a.price);
  return specs[0];
}

export function getPrimaryShowroomEstateSpec(
  state: GameState
): ShowroomEstateSpec | undefined {
  const owned = state.ownedShowroomEstates ?? [];
  if (owned.length === 0) return undefined;
  if (state.primaryShowroomEstateId && owned.includes(state.primaryShowroomEstateId)) {
    return getShowroomEstateSpec(state.primaryShowroomEstateId);
  }
  const specs = owned
    .map((id) => getShowroomEstateSpec(id))
    .filter((s): s is ShowroomEstateSpec => Boolean(s))
    .sort((a, b) => b.tierLevel - a.tierLevel);
  return specs[0];
}

function getCurrentOfficialTier(state: GameState): OfficialResidenceTier {
  if (state.inPrisonYears > 0) return 'none';
  if (state.office === 6 || (state.office === 5 && state.route === 'ruling')) return 'state_house';
  if (state.office >= 3) return 'mp_residence';
  if (state.officialResidence && state.officialResidence !== 'none') {
    return state.officialResidence;
  }
  return 'none';
}

export function getShowroomBillingSummary(state: GameState): {
  vehicleUpkeepAnnual: number;
  estateUpkeepAnnual: number;
  estateRentalIncomeAnnual: number;
  rentedOutEstateNames: string[];
} {
  const ownedVehicles = state.ownedVehicles ?? [];
  const vehicleUpkeepAnnual = ownedVehicles.reduce((sum, id) => {
    const spec = getShowroomVehicleSpec(id);
    return sum + (spec ? spec.annualUpkeep : 0);
  }, 0);

  const ownedEstates = state.ownedShowroomEstates ?? [];
  const estateUpkeepAnnual = ownedEstates.reduce((sum, id) => {
    const spec = getShowroomEstateSpec(id);
    return sum + (spec ? spec.annualUpkeep : 0);
  }, 0);

  const official = getCurrentOfficialTier(state);
  const hasCatalogPrimary = (state.ownedHousingIds ?? []).length > 0 && Boolean(state.primaryHousingId);
  const primaryEstate = getPrimaryShowroomEstateSpec(state);
  const rentedIds = (state.rentedOutShowroomEstates ?? []).filter((id) =>
    ownedEstates.includes(id)
  );
  let estateRentalIncomeAnnual = 0;
  const rentedOutEstateNames: string[] = [];
  for (const eid of rentedIds) {
    if (official === 'none' && !hasCatalogPrimary && primaryEstate?.id === eid) {
      continue;
    }
    const spec = getShowroomEstateSpec(eid);
    if (spec) {
      estateRentalIncomeAnnual += spec.annualRentIncome;
      rentedOutEstateNames.push(spec.name);
    }
  }

  return {
    vehicleUpkeepAnnual,
    estateUpkeepAnnual,
    estateRentalIncomeAnnual,
    rentedOutEstateNames,
  };
}

export function getShowroomCollateralValue(state: GameState): number {
  const vehicleVal = (state.ownedVehicles ?? []).reduce((sum, id) => {
    const spec = getShowroomVehicleSpec(id);
    return sum + (spec ? Math.round(spec.price * spec.collateralPct) : 0);
  }, 0);
  const estateVal = (state.ownedShowroomEstates ?? []).reduce((sum, id) => {
    const spec = getShowroomEstateSpec(id);
    return sum + (spec ? Math.round(spec.price * spec.collateralPct) : 0);
  }, 0);
  return vehicleVal + estateVal;
}

export function buyShowroomVehicle(
  state: GameState,
  vehicleId: ShowroomVehicleId
): { state: GameState; ok: boolean; message: string } {
  if (state.inPrisonYears > 0) {
    return { state, ok: false, message: 'Cannot purchase vehicles while incarcerated.' };
  }
  const spec = getShowroomVehicleSpec(vehicleId);
  if (!spec) {
    return { state, ok: false, message: 'Vehicle model not found in Pula Motors.' };
  }
  const owned = state.ownedVehicles ?? [];
  if (owned.includes(vehicleId)) {
    return { state, ok: false, message: `You already own a ${spec.name} in your garage.` };
  }
  if (spec.requiresSeniorOfficial && !isSeniorOfficialUnlockedForPresidentialCruiser(state)) {
    return {
      state,
      ok: false,
      message: `${spec.name} is restricted to Senior Officials (MP, Minister, Vice President, President, or Senior Force Officer).`,
    };
  }
  if (state.bankBalance < spec.price) {
    return {
      state,
      ok: false,
      message: `Insufficient cash: need ${formatMoney(spec.price)} to buy ${spec.name}.`,
    };
  }

  const nextOwned = [...owned, vehicleId];
  const intermediate: GameState = {
    ...state,
    ownedVehicles: nextOwned,
    activeVehicleId: vehicleId,
    inheritedVehicleIds: (state.inheritedVehicleIds ?? []).filter((id) => id !== vehicleId),
    influence: clamp(state.influence + spec.influenceBonus),
    stats: {
      ...state.stats,
      approval: clamp(state.stats.approval + spec.approvalBonus),
      loyalty: clamp(state.stats.loyalty + (spec.isLuxury ? 3 : 1)),
    },
    logs: [
      makeLog(
        state.age,
        state.year,
        'finance',
        `Bought ${spec.name} (${formatMoney(spec.price)})`,
        `Upkeep ${formatMoney(spec.monthlyUpkeep)}/mo (${formatMoney(spec.annualUpkeep)}/yr)${
          spec.influenceBonus > 0 ? ` · +${spec.influenceBonus}% Influence` : ''
        }. Now driving as your active primary vehicle.`
      ),
      ...state.logs,
    ].slice(0, 80),
  };

  const billed = checkDormantJudgmentOnAssetPurchase(
    logBankTransaction(
      intermediate,
      spec.price,
      'outflow',
      'property',
      `Pula Motors Purchase: ${spec.name} (${spec.plateCode})`
    ),
    spec.name
  );

  return {
    state: billed,
    ok: true,
    message: `Bought ${spec.name} for ${formatMoney(spec.price)}! Monthly upkeep: ${formatMoney(spec.monthlyUpkeep)}/mo.`,
  };
}

export function setActiveShowroomVehicle(
  state: GameState,
  vehicleId: ShowroomVehicleId
): { state: GameState; ok: boolean; message: string } {
  const owned = state.ownedVehicles ?? [];
  if (!owned.includes(vehicleId)) {
    return { state, ok: false, message: 'You do not own this vehicle yet.' };
  }
  const spec = getShowroomVehicleSpec(vehicleId);
  if (!spec) {
    return { state, ok: false, message: 'Vehicle not found.' };
  }
  if (state.activeVehicleId === vehicleId) {
    return { state, ok: false, message: `Already driving your ${spec.name}.` };
  }

  return {
    state: {
      ...state,
      activeVehicleId: vehicleId,
      logs: [
        makeLog(
          state.age,
          state.year,
          'finance',
          `Switched Primary Vehicle to ${spec.name}`,
          `Now arriving at official events in your ${spec.name} (${spec.plateCode}).`
        ),
        ...state.logs,
      ].slice(0, 80),
    },
    ok: true,
    message: `Now driving your ${spec.name} (${spec.plateCode}) as primary vehicle.`,
  };
}

export function sellShowroomVehicle(
  state: GameState,
  vehicleId: ShowroomVehicleId
): { state: GameState; ok: boolean; message: string } {
  const owned = state.ownedVehicles ?? [];
  if (!owned.includes(vehicleId)) {
    return { state, ok: false, message: 'You do not own this vehicle.' };
  }
  const spec = getShowroomVehicleSpec(vehicleId);
  if (!spec) {
    return { state, ok: false, message: 'Vehicle not found.' };
  }

  const resaleValue = Math.round(spec.price * 0.85);
  const nextOwned = owned.filter((id) => id !== vehicleId);
  const nextActive =
    state.activeVehicleId === vehicleId ? nextOwned[0] ?? null : state.activeVehicleId ?? null;

  const intermediate: GameState = {
    ...state,
    ownedVehicles: nextOwned,
    activeVehicleId: nextActive,
    inheritedVehicleIds: (state.inheritedVehicleIds ?? []).filter((id) => id !== vehicleId),
    influence: clamp(state.influence - Math.round(spec.influenceBonus * 0.8)),
    stats: {
      ...state.stats,
      approval: clamp(state.stats.approval - Math.round(spec.approvalBonus * 0.5)),
    },
    logs: [
      makeLog(
        state.age,
        state.year,
        'finance',
        `Sold ${spec.name} (+${formatMoney(resaleValue)})`,
        `Relieved ${formatMoney(spec.monthlyUpkeep)}/mo fuel & maintenance upkeep.`
      ),
      ...state.logs,
    ].slice(0, 80),
  };

  const credited = logBankTransaction(
    intermediate,
    resaleValue,
    'inflow',
    'property',
    `Sold Vehicle: ${spec.name} (+${formatMoney(resaleValue)})`
  );

  return {
    state: credited,
    ok: true,
    message: `Sold ${spec.name} for ${formatMoney(resaleValue)} (relieved ${formatMoney(spec.monthlyUpkeep)}/mo upkeep).`,
  };
}

export function buyShowroomEstate(
  state: GameState,
  estateId: ShowroomEstateId
): { state: GameState; ok: boolean; message: string } {
  if (state.inPrisonYears > 0) {
    return { state, ok: false, message: 'Cannot purchase property while incarcerated.' };
  }
  const spec = getShowroomEstateSpec(estateId);
  if (!spec) {
    return { state, ok: false, message: 'Property not found in Botswana Estates.' };
  }
  const owned = state.ownedShowroomEstates ?? [];
  if (owned.includes(estateId)) {
    return { state, ok: false, message: `You already own ${spec.name}.` };
  }
  if (state.bankBalance < spec.price) {
    return {
      state,
      ok: false,
      message: `Insufficient cash: need ${formatMoney(spec.price)} to buy ${spec.name}.`,
    };
  }

  const nextOwned = [...owned, estateId];
  const hadPrimaryCatalog = (state.ownedHousingIds ?? []).length > 0;
  const setAsPrimary = !hadPrimaryCatalog && !state.primaryShowroomEstateId ? estateId : estateId;
  const msg = `Purchased ${spec.name} for ${formatMoney(spec.price)}! Monthly upkeep: ${formatMoney(spec.monthlyUpkeep)}/mo${
    spec.influenceBonus >= 10 ? ` · +${spec.influenceBonus}% Influence` : ''
  }.`;

  const intermediate: GameState = {
    ...state,
    ownedShowroomEstates: nextOwned,
    primaryShowroomEstateId: setAsPrimary,
    inheritedShowroomEstateIds: (state.inheritedShowroomEstateIds ?? []).filter(
      (id) => id !== estateId
    ),
    isRentingHouse: false,
    rentedHousingId: null,
    rentArrears: 0,
    housingNotice: msg,
    influence: clamp(state.influence + spec.influenceBonus),
    stats: {
      ...state.stats,
      approval: clamp(state.stats.approval + spec.approvalBonus),
      loyalty: clamp(state.stats.loyalty + (spec.isExecutive ? 4 : 2)),
    },
    logs: [
      makeLog(
        state.age,
        state.year,
        'finance',
        `Bought Estate: ${spec.name} (${formatMoney(spec.price)})`,
        `Upkeep ${formatMoney(spec.monthlyUpkeep)}/mo · Rental potential +${formatMoney(spec.monthlyRentIncome)}/mo · +${spec.influenceBonus}% Influence.`
      ),
      ...state.logs,
    ].slice(0, 80),
  };

  const billed = checkDormantJudgmentOnAssetPurchase(
    logBankTransaction(
      intermediate,
      spec.price,
      'outflow',
      'property',
      `Real Estate Purchase: ${spec.name}`
    ),
    spec.name
  );

  return {
    state: billed,
    ok: true,
    message: msg,
  };
}

export function setPrimaryShowroomEstate(
  state: GameState,
  estateId: ShowroomEstateId
): { state: GameState; ok: boolean; message: string } {
  const owned = state.ownedShowroomEstates ?? [];
  if (!owned.includes(estateId)) {
    return { state, ok: false, message: 'You do not own this property.' };
  }
  const spec = getShowroomEstateSpec(estateId);
  if (!spec) return { state, ok: false, message: 'Property not found.' };

  const nextRentedOut = (state.rentedOutShowroomEstates ?? []).filter((id) => id !== estateId);
  const msg = `Set ${spec.name} as your Primary Residence.`;

  return {
    state: {
      ...state,
      primaryShowroomEstateId: estateId,
      primaryHousingId: null,
      rentedOutShowroomEstates: nextRentedOut,
      isRentingHouse: false,
      rentedHousingId: null,
      rentArrears: 0,
      housingNotice: msg,
      logs: [
        makeLog(
          state.age,
          state.year,
          'finance',
          `Primary Residence: ${spec.name}`,
          `Moved into ${spec.name}. Secondary properties may be rented out for monthly Pula income.`
        ),
        ...state.logs,
      ].slice(0, 80),
    },
    ok: true,
    message: msg,
  };
}

export function toggleRentOutShowroomEstate(
  state: GameState,
  estateId: ShowroomEstateId
): { state: GameState; ok: boolean; message: string } {
  const owned = state.ownedShowroomEstates ?? [];
  if (!owned.includes(estateId)) {
    return { state, ok: false, message: 'You do not own this property.' };
  }
  const spec = getShowroomEstateSpec(estateId);
  if (!spec) return { state, ok: false, message: 'Property not found.' };

  const official = getCurrentOfficialTier(state);
  const hasCatalogPrimary =
    (state.ownedHousingIds ?? []).length > 0 && Boolean(state.primaryHousingId);
  const primaryEstate = getPrimaryShowroomEstateSpec(state);

  if (official === 'none' && !hasCatalogPrimary && primaryEstate?.id === estateId) {
    return {
      state,
      ok: false,
      message:
        'You live in this home as your Primary Residence. Switch to another property (or hold an Official Residence) before renting it out.',
    };
  }

  const current = state.rentedOutShowroomEstates ?? [];
  const isRentedOut = current.includes(estateId);
  const next = isRentedOut
    ? current.filter((id) => id !== estateId)
    : [...current, estateId];

  const msg = isRentedOut
    ? `Ended tenant lease at ${spec.name}.`
    : `Rented out ${spec.name} for +${formatMoney(spec.monthlyRentIncome)}/mo (+${formatMoney(spec.annualRentIncome)}/yr) into your Bank Statement!`;

  return {
    state: {
      ...state,
      rentedOutShowroomEstates: next,
      housingNotice: msg,
      logs: [
        makeLog(
          state.age,
          state.year,
          'finance',
          isRentedOut
            ? `Ended Lease: ${spec.name}`
            : `Rented Out ${spec.name} (+${formatMoney(spec.monthlyRentIncome)}/mo)`,
          msg
        ),
        ...state.logs,
      ].slice(0, 80),
    },
    ok: true,
    message: msg,
  };
}

export function sellShowroomEstate(
  state: GameState,
  estateId: ShowroomEstateId
): { state: GameState; ok: boolean; message: string } {
  const owned = state.ownedShowroomEstates ?? [];
  if (!owned.includes(estateId)) {
    return { state, ok: false, message: 'You do not own this property.' };
  }
  const spec = getShowroomEstateSpec(estateId);
  if (!spec) return { state, ok: false, message: 'Property not found.' };

  const saleProceeds = spec.price;
  const nextOwned = owned.filter((id) => id !== estateId);
  const nextRentedOut = (state.rentedOutShowroomEstates ?? []).filter((id) => id !== estateId);
  const nextPrimary =
    state.primaryShowroomEstateId === estateId
      ? nextOwned[0] ?? null
      : state.primaryShowroomEstateId ?? null;

  const intermediate: GameState = {
    ...state,
    ownedShowroomEstates: nextOwned,
    rentedOutShowroomEstates: nextRentedOut,
    primaryShowroomEstateId: nextPrimary,
    inheritedShowroomEstateIds: (state.inheritedShowroomEstateIds ?? []).filter(
      (id) => id !== estateId
    ),
    influence: clamp(state.influence - Math.round(spec.influenceBonus * 0.8)),
    stats: {
      ...state.stats,
      approval: clamp(state.stats.approval - Math.round(spec.approvalBonus * 0.5)),
    },
    logs: [
      makeLog(
        state.age,
        state.year,
        'finance',
        `Sold Property: ${spec.name} (+${formatMoney(saleProceeds)})`,
        `Proceeds credited to Bank Statement. Monthly upkeep of ${formatMoney(spec.monthlyUpkeep)}/mo relieved.`
      ),
      ...state.logs,
    ].slice(0, 80),
  };

  const credited = logBankTransaction(
    intermediate,
    saleProceeds,
    'inflow',
    'property',
    `Sold Real Estate: ${spec.name} (+${formatMoney(saleProceeds)})`
  );

  return {
    state: credited,
    ok: true,
    message: `Sold ${spec.name} for ${formatMoney(saleProceeds)}! Credited to your bank account.`,
  };
}
