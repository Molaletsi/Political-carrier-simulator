import {
  FIRST_NAMES,
  GRIEVANCE_TEMPLATES,
  INITIAL_DISTRICT_SEEDS,
  LAST_NAMES,
  MUTI_OPTIONS,
  PARTY_ASSET_CATALOG,
} from './constants';
import type {
  DistrictContest,
  GameState,
  GrievanceItem,
  LifeLogEntry,
  ManifestoPromiseId,
  MutiOptionId,
  MutiOutcome,
  PartyAssetKind,
  PartyAssetsState,
  PartyId,
  RumorItem,
} from '../types/game';
import { applyForJob, isActiveInPolitics } from './realismSystems';
import { clamp, formatMoney, makeLog, makeRumor, pickRandom, type Rng } from './engine';
import { resolvePlayerOfficeTitle, syncPoliticalRolesAndTitles } from './partyStructures';
import { syncSeatTotals } from './hardcoreSystems';
import { syncOfficialResidence } from './housingSystems';

const MAIN_PARTIES: Exclude<PartyId, 'IND' | 'CUSTOM'>[] = ['BDP', 'BNF', 'BCP', 'AP'];

export function createInitialDistricts(): DistrictContest[] {
  return INITIAL_DISTRICT_SEEDS.map((d) => ({
    ...d,
    support: { ...d.support },
  }));
}

export function getDistrictLeaderInfo(district: DistrictContest): {
  leader: PartyId;
  leaderShare: number;
  runnerUpShare: number;
  margin: number;
  status: 'Safe' | 'Lean' | 'Toss-Up';
} {
  const entries = (Object.entries(district.support) as [PartyId, number][])
    .filter(([, val]) => val > 0)
    .sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((sum, [, v]) => sum + v, 0) || 1;
  const leader = entries[0]?.[0] ?? 'BDP';
  const leaderShare = Math.round(((entries[0]?.[1] ?? 0) / total) * 100);
  const runnerUpShare = Math.round(((entries[1]?.[1] ?? 0) / total) * 100);
  const margin = leaderShare - runnerUpShare;
  const status: 'Safe' | 'Lean' | 'Toss-Up' =
    margin >= 14 ? 'Safe' : margin >= 6 ? 'Lean' : 'Toss-Up';
  return { leader, leaderShare, runnerUpShare, margin, status };
}

export function recomputeSeatsFromDistricts(
  districts: DistrictContest[],
  rulingPartyId: PartyId
): ReturnType<typeof syncSeatTotals> {
  const seats: Record<PartyId, number> = {
    BDP: 0,
    BNF: 0,
    BCP: 0,
    AP: 0,
    IND: 0,
    CUSTOM: 0,
  };
  for (const d of districts) {
    const total = (Object.values(d.support) as number[]).reduce((a, b) => a + b, 0) || 1;
    let allocated = 0;
    const sorted = (Object.entries(d.support) as [PartyId, number][])
      .filter(([, v]) => v > 0)
      .sort((a, b) => b[1] - a[1]);
    sorted.forEach(([pid, val], idx) => {
      const share =
        idx === sorted.length - 1
          ? Math.max(0, d.seats - allocated)
          : Math.round((val / total) * d.seats);
      seats[pid] = (seats[pid] ?? 0) + share;
      allocated += share;
    });
  }
  // Allocate 6 Specially Elected MPs (4-5 to leading/ruling party, 1-2 to official opposition)
  const ranked = (['BDP', 'BNF', 'BCP', 'AP', 'CUSTOM'] as PartyId[]).sort(
    (a, b) => (seats[b] ?? 0) - (seats[a] ?? 0)
  );
  const top = ranked[0] ?? rulingPartyId;
  const runnerUp = ranked.find((p) => p !== top) ?? 'BNF';
  if ((seats[top] ?? 0) >= 30) {
    seats[top] = (seats[top] ?? 0) + 5;
    seats[runnerUp] = (seats[runnerUp] ?? 0) + 1;
  } else {
    seats[top] = (seats[top] ?? 0) + 4;
    seats[runnerUp] = (seats[runnerUp] ?? 0) + 2;
  }
  return syncSeatTotals(seats, rulingPartyId);
}

export function getPartyRallyCapacity(assets: PartyAssetsState): number {
  return 1 + assets.sedans + assets.bakkies + assets.soundTrucks * 2 + assets.buses * 2;
}

export function getPartyRallyDiscount(assets: PartyAssetsState): number {
  const cut =
    assets.sedans * 0.04 +
    assets.bakkies * 0.05 +
    assets.buses * 0.1 +
    assets.rallyGrounds * 0.08;
  return Math.min(0.45, cut);
}

const PERSONAL_FAVOR_TEMPLATES: {
  title: string;
  description: string;
  cost: number;
  scamChance: number;
}[] = [
  {
    title: 'Hospital Bus Fare & Prescription',
    description: 'A family neighbor asks for small help covering return combi fare and pharmacy meds.',
    cost: 450,
    scamChance: 0.14,
  },
  {
    title: 'School Uniform & Books Help',
    description: 'A cousin asks if you can chip in for their child’s primary school uniform this term.',
    cost: 700,
    scamChance: 0.1,
  },
  {
    title: 'Emergency Electricity & Maize Meal',
    description: 'An old classmate hit a rough patch and asks for a quick grocery voucher.',
    cost: 550,
    scamChance: 0.18,
  },
  {
    title: 'Funeral Tent & Tea Contribution',
    description: 'Relatives from your home ward ask for a modest personal contribution toward a burial.',
    cost: 900,
    scamChance: 0.08,
  },
];

const JOB_REQUEST_TEMPLATES: {
  title: string;
  description: string;
  cost: number;
}[] = [
  {
    title: 'Driver / Yard Hand Job Request',
    description: 'A licensed young worker heard you own a business and asks for a chance on your crew.',
    cost: 1200,
  },
  {
    title: 'Bookkeeper / Admin Referral',
    description: 'A recent diploma graduate drops off their CV asking for an entry role at your company.',
    cost: 1600,
  },
  {
    title: 'Weekend Security Guard Inquiry',
    description: 'A trusted local elder recommends their nephew to guard your yard or warehouse.',
    cost: 950,
  },
];

const PARTY_SPONSORSHIP_TEMPLATES: {
  title: string;
  description: string;
  cost: number;
}[] = [
  {
    title: 'Youth Rally Transport Appeal',
    description: 'Local party organizers ask if you can sponsor fuel and a hired minibus for a weekend rally.',
    cost: 3500,
  },
  {
    title: 'Branch T-Shirts & Sound Hire',
    description: 'Party fundraisers reach out seeking a private donation to print branch shirts and posters.',
    cost: 5000,
  },
  {
    title: 'Manifesto Flyers & Refreshments',
    description: 'Committee elders ask for sponsorship to host a constituency strategy breakfast.',
    cost: 4200,
  },
];

export interface GrievanceRoleContext {
  office?: number;
  inPolitics?: boolean;
  ownsBusiness?: boolean;
  bankBalance?: number;
  hasPartySupport?: boolean;
  playerPartyId?: PartyId;
}

export function filterGrievancesForRole(
  state: GameState,
  items: GrievanceItem[] = state.grievances
): GrievanceItem[] {
  const isWardOrHigher = state.office >= 2;
  const ownsBiz = state.companies.length > 0 || state.businesses.length > 0;
  const sponsoredTotal = Object.values(state.sponsoredParties ?? {}).reduce(
    (sum, v) => sum + (v ?? 0),
    0
  );
  const canSeePartySponsorship =
    state.bankBalance >= 25000 ||
    ownsBiz ||
    sponsoredTotal > 0 ||
    (state.enteredPolitics && state.playerPartyId !== 'IND');

  if (isWardOrHigher) {
    return items.filter((g) => {
      if (g.category === 'job_request') return ownsBiz;
      if (g.category === 'bribe_offer') return state.office >= 3;
      return true;
    });
  }

  // Ordinary Citizen / Pre-Ward Councillor: strictly BLOCK civic complaints & parliamentary bribe offers
  return items.filter((g) => {
    if (g.category === 'service' || g.category === 'hardship' || g.category === 'bribe_offer') return false;
    if (g.category === 'personal_favor') return true;
    if (g.category === 'job_request') return ownsBiz;
    if (g.category === 'party_sponsorship') return canSeePartySponsorship;
    return false;
  });
}

export function generateGrievances(
  year: number,
  location: string,
  count: number,
  rng: Rng = Math.random,
  ctx?: GrievanceRoleContext
): GrievanceItem[] {
  const office = ctx?.office ?? 2; // preserve default civic behavior when called directly without ctx in legacy tests
  const items: GrievanceItem[] = [];

  if (office < 2) {
    const allowedCategories: ('personal_favor' | 'job_request' | 'party_sponsorship')[] = [
      'personal_favor',
    ];
    if (ctx?.ownsBusiness) allowedCategories.push('job_request');
    if (
      (ctx?.bankBalance ?? 0) >= 25000 ||
      ctx?.ownsBusiness ||
      ctx?.hasPartySupport
    ) {
      allowedCategories.push('party_sponsorship');
    }

    for (let i = 0; i < count; i++) {
      const cat = pickRandom(allowedCategories, rng);
      const sender = `${pickRandom(FIRST_NAMES, rng)} ${pickRandom(LAST_NAMES, rng)}`;
      if (cat === 'job_request') {
        const tpl = pickRandom(JOB_REQUEST_TEMPLATES, rng);
        items.push({
          id: `grv_${year}_${i}_${Math.floor(rng() * 99999)}`,
          category: 'job_request',
          senderName: sender,
          location,
          title: tpl.title,
          description: tpl.description,
          cost: tpl.cost,
          isScam: false,
          verified: false,
          resolved: false,
          spawnedYear: year,
          scope: 'citizen',
        });
      } else if (cat === 'party_sponsorship') {
        const tpl = pickRandom(PARTY_SPONSORSHIP_TEMPLATES, rng);
        const targetParty: PartyId =
          ctx?.playerPartyId && ctx.playerPartyId !== 'IND'
            ? ctx.playerPartyId
            : pickRandom(MAIN_PARTIES, rng);
        items.push({
          id: `grv_${year}_${i}_${Math.floor(rng() * 99999)}`,
          category: 'party_sponsorship',
          senderName: `${sender} (${targetParty})`,
          location,
          title: `${targetParty}: ${tpl.title}`,
          description: tpl.description,
          cost: tpl.cost,
          isScam: false,
          verified: false,
          resolved: false,
          spawnedYear: year,
          scope: 'citizen',
          targetPartyId: targetParty,
        });
      } else {
        const tpl = pickRandom(PERSONAL_FAVOR_TEMPLATES, rng);
        const isScam = tpl.scamChance > 0 && rng() < tpl.scamChance;
        items.push({
          id: `grv_${year}_${i}_${Math.floor(rng() * 99999)}`,
          category: 'personal_favor',
          senderName: sender,
          location,
          title: tpl.title,
          description: tpl.description,
          cost: tpl.cost,
          isScam,
          verified: false,
          resolved: false,
          spawnedYear: year,
          scope: 'citizen',
        });
      }
    }
    return items;
  }

  const scopeLabel: GrievanceItem['scope'] =
    office === 2 ? 'ward' : office === 3 ? 'mp' : office === 4 ? 'minister' : 'national';

  const BRIBE_TEMPLATES = [
    {
      title: 'Offshore Kickback — Highway Tender',
      description: 'Push this P2.4M road tender quietly through committee and P250,000 hits your offshore account.',
      amount: 250000,
    },
    {
      title: 'Lobbyist Envelope — Mining Royalty Bill',
      description: 'Vote down the export tax amendment quietly and a mining syndicate transfers P180,000 today.',
      amount: 180000,
    },
    {
      title: 'Contractor Gift — Clinic Equipment Deal',
      description: 'Approve a sole-sourced procurement memo and receive P140,000 in unmarked cash.',
      amount: 140000,
    },
  ];

  for (let i = 0; i < count; i++) {
    // Parliamentary bribe offers appear occasionally for MP, Minister, Opposition Leader, or President (office >= 3)
    if (office >= 3 && i === 0 && rng() < 0.45) {
      const bTpl = pickRandom(BRIBE_TEMPLATES, rng);
      const sender = `${pickRandom(FIRST_NAMES, rng)} ${pickRandom(LAST_NAMES, rng)}`;
      items.push({
        id: `grv_bribe_${year}_${i}_${Math.floor(rng() * 99999)}`,
        category: 'bribe_offer',
        senderName: `${sender} (Fixer)`,
        location: 'Parliament / Private',
        title: bTpl.title,
        description: bTpl.description,
        cost: 0,
        bribeAmount: bTpl.amount,
        isScam: false,
        verified: false,
        resolved: false,
        spawnedYear: year,
        scope: scopeLabel,
      });
      continue;
    }
    const tpl = pickRandom(GRIEVANCE_TEMPLATES, rng);
    const sender = `${pickRandom(FIRST_NAMES, rng)} ${pickRandom(LAST_NAMES, rng)}`;
    const isScam = tpl.scamChance > 0 && rng() < tpl.scamChance;
    items.push({
      id: `grv_${year}_${i}_${Math.floor(rng() * 99999)}`,
      category: tpl.category,
      senderName: sender,
      location,
      title: tpl.title,
      description: tpl.description,
      cost: tpl.cost,
      isScam,
      verified: false,
      resolved: false,
      spawnedYear: year,
      scope: scopeLabel,
    });
  }
  return items;
}

// --- 1. RESIGN FROM POLITICS TO RETURN TO CIVILIAN JOB ---
export function resignFromPolitics(
  state: GameState,
  pendingJobId: string | null = null
): GameState {
  if (state.office === 0 && !state.isPartyLeader) {
    const returned = {
      ...state,
      enteredPolitics: false,
      playerPartyRole: null,
      logs: [
        makeLog(
          state.age,
          state.year,
          'career',
          'Returned to Ordinary Civilian Life',
          'Stepped back from active politics to focus on civilian work, education, and business.'
        ),
        ...state.logs,
      ].slice(0, 80),
    };
    return pendingJobId ? applyForJob(returned, pendingJobId) : returned;
  }

  const oldOfficeTitle = resolvePlayerOfficeTitle(state);
  const wasPresident = state.office === 6;
  const unsealedCount = wasPresident ? state.sealedIndictments : 0;

  let nextBalance = state.bankBalance;
  let nextPrison = state.inPrisonYears;
  let nextIntegrity = state.stats.integrity;
  let nextApproval = state.stats.approval;
  const extraLogs: LifeLogEntry[] = [
    makeLog(
      state.age,
      state.year,
      'career',
      `Resigned as ${oldOfficeTitle} to Return to Civilian Life`,
      `Stepped down cleanly from public office. Your ${state.businesses.length} business(es) and ${state.ownedAssets.length} personal asset(s) remain yours.`
    ),
  ];
  const extraRumors: RumorItem[] = [
    makeRumor(
      state.year,
      `NATIONAL NEWS: ${state.playerName} shocked the capital by resigning as ${oldOfficeTitle} to return to private work!`,
      'snark'
    ),
  ];

  if (unsealedCount > 0) {
    const fine = Math.min(nextBalance, unsealedCount * 22000);
    nextBalance = Math.max(0, nextBalance - fine);
    nextPrison = Math.max(nextPrison, unsealedCount >= 2 ? 2 : 1);
    nextIntegrity = clamp(nextIntegrity - 12);
    nextApproval = clamp(nextApproval - 14);
    extraLogs.unshift(
      makeLog(
        state.age,
        state.year,
        'scandal',
        `EX-PRESIDENT INDICTED: ${unsealedCount} Sealed Indictment(s) Unsealed!`,
        `Stepping down stripped presidential immunity. Prosecutors levied ${formatMoney(fine)} in penalties & ordered ${nextPrison} yr custody.`
      )
    );
    extraRumors.unshift(
      makeRumor(
        state.year,
        `BREAKING: Prosecutors unsealed ${unsealedCount} dormant files the moment ${state.playerName} left the State House!`,
        'scandal'
      )
    );
  }

  let nextState: GameState = syncPoliticalRolesAndTitles({
    ...state,
    office: 0,
    ministry: null,
    ministryWorkDoneThisYear: false,
    ministerQualified: true,
    isPartyLeader: false,
    playerPartyRole: null,
    yearsInCurrentOffice: 0,
    enteredPolitics: false,
    bankBalance: nextBalance,
    inPrisonYears: nextPrison,
    sealedIndictments: wasPresident ? 0 : state.sealedIndictments,
    stats: {
      ...state.stats,
      integrity: nextIntegrity,
      approval: nextApproval,
    },
    unreadChronicle: (state.unreadChronicle ?? 0) + extraLogs.length,
    unreadWhatsApp: (state.unreadWhatsApp ?? 0) + extraRumors.length,
    logs: [...extraLogs, ...state.logs].slice(0, 80),
    rumors: [...extraRumors, ...state.rumors].slice(0, 24),
  });

  if (pendingJobId && nextState.inPrisonYears === 0) {
    nextState = applyForJob({ ...nextState, actionPoints: Math.max(1, nextState.actionPoints) }, pendingJobId);
  }

  return syncOfficialResidence(state, nextState);
}

// --- 2. CONTESTED DISTRICTS, RALLIES, DEVELOPMENT & ENDORSEMENTS ---
export function campaignInDistrict(
  state: GameState,
  districtId: string,
  rng: Rng = Math.random
): GameState {
  if (state.inPrisonYears > 0 || state.actionPoints <= 0) return state;
  const district = state.districts.find((d) => d.id === districtId);
  if (!district) return state;

  const pAssets = state.partyAssets[state.playerPartyId];
  const cap = getPartyRallyCapacity(pAssets);
  if (pAssets.ralliesUsedThisHalf >= cap) return state;

  const discount = getPartyRallyDiscount(pAssets);
  const rawCost = 6500 + district.seats * 240;
  const cost = Math.round(rawCost * (1 - discount));
  if (state.bankBalance < cost) return state;

  const bakkieBonus = pAssets.bakkies > 0 ? 1.5 : 0;
  const truckBonus = pAssets.soundTrucks > 0 ? 2 : 0;
  const gain = Math.round(5 + bakkieBonus + truckBonus + rng() * 3);

  const nextSupport = { ...district.support };
  nextSupport[state.playerPartyId] = clamp((nextSupport[state.playerPartyId] ?? 0) + gain, 0, 90);
  const rivals = MAIN_PARTIES.filter((p) => p !== state.playerPartyId);
  const targetRival = rivals.sort((a, b) => (nextSupport[b] ?? 0) - (nextSupport[a] ?? 0))[0];
  if (targetRival) {
    nextSupport[targetRival] = Math.max(2, (nextSupport[targetRival] ?? 0) - Math.ceil(gain * 0.65));
  }

  const nextDistricts = state.districts.map((d) =>
    d.id === districtId
      ? { ...d, support: nextSupport, lastRalliedYear: state.year }
      : d
  );
  const synced = recomputeSeatsFromDistricts(nextDistricts, state.stateMetrics.rulingPartyId);

  return {
    ...state,
    actionPoints: state.actionPoints - 1,
    bankBalance: state.bankBalance - cost,
    influence: clamp(state.influence + 2),
    following: state.following + 550 + district.seats * 40,
    enteredPolitics: true,
    districts: nextDistricts,
    partyAssets: {
      ...state.partyAssets,
      [state.playerPartyId]: {
        ...pAssets,
        ralliesUsedThisHalf: pAssets.ralliesUsedThisHalf + 1,
      },
    },
    stateMetrics: {
      ...state.stateMetrics,
      ...synced,
    },
    unreadChronicle: (state.unreadChronicle ?? 0) + 1,
    logs: [
      makeLog(
        state.age,
        state.year,
        'career',
        `Held Battleground Rally in ${district.name} (-${formatMoney(cost)})`,
        `Shifted +${gain} poll pts for ${state.playerPartyId} (${discount > 0 ? `${Math.round(discount * 100)}% fleet discount` : 'no fleet discount — donate vehicles!'}).`
      ),
      ...state.logs,
    ].slice(0, 80),
  };
}

export function advocateDistrictDevelopment(
  state: GameState,
  districtId: string
): GameState {
  if (state.inPrisonYears > 0 || state.actionPoints <= 0) return state;
  const district = state.districts.find((d) => d.id === districtId);
  if (!district) return state;

  const usesTreasury = state.office >= 4 && state.stateMetrics.treasury >= 60;
  const cashCost = usesTreasury ? 0 : 9500;
  if (!usesTreasury && state.bankBalance < cashCost) return state;

  const nextSupport = { ...district.support };
  nextSupport[state.playerPartyId] = clamp((nextSupport[state.playerPartyId] ?? 0) + 7, 0, 90);
  const nextDistricts = state.districts.map((d) =>
    d.id === districtId
      ? { ...d, support: nextSupport, developmentPushed: true }
      : d
  );
  const synced = recomputeSeatsFromDistricts(nextDistricts, state.stateMetrics.rulingPartyId);

  return {
    ...state,
    actionPoints: state.actionPoints - 1,
    bankBalance: state.bankBalance - cashCost,
    influence: clamp(state.influence + 3),
    deliveriesCompleted: state.deliveriesCompleted + 1,
    stats: {
      ...state.stats,
      approval: clamp(state.stats.approval + 3),
      integrity: clamp(state.stats.integrity + 2),
    },
    stateMetrics: {
      ...state.stateMetrics,
      treasury: usesTreasury ? state.stateMetrics.treasury - 60 : state.stateMetrics.treasury,
      ...synced,
    },
    districts: nextDistricts,
    unreadChronicle: (state.unreadChronicle ?? 0) + 1,
    logs: [
      makeLog(
        state.age,
        state.year,
        'victory',
        `Pushed ${district.topNeed} Motion for ${district.name}`,
        usesTreasury
          ? `Allocated $60M Treasury to win lasting swing-voter trust (+7 poll pts, +3% Approval).`
          : `Funded grassroots advocacy (${formatMoney(cashCost)}) for ${district.topNeed} (+7 poll pts).`
      ),
      ...state.logs,
    ].slice(0, 80),
  };
}

export function endorseDistrictCandidate(
  state: GameState,
  districtId: string,
  npcId: string,
  fundAmount = 12000
): GameState {
  const canEndorse =
    state.isPartyLeader || state.office === 6 || state.playerPartyId === 'CUSTOM';
  if (!canEndorse || state.inPrisonYears > 0 || state.actionPoints <= 0) return state;
  if (state.bankBalance < fundAmount) return state;
  const district = state.districts.find((d) => d.id === districtId);
  const npc = state.personnel.find((p) => p.id === npcId && p.alive && !p.retired);
  if (!district || !npc) return state;

  const boost = 4 + Math.round((fundAmount / 12000) * 3) + Math.round(npc.popularity / 35);
  const nextSupport = { ...district.support };
  nextSupport[state.playerPartyId] = clamp((nextSupport[state.playerPartyId] ?? 0) + boost, 0, 92);

  const nextDistricts = state.districts.map((d) =>
    d.id === districtId
      ? {
          ...d,
          support: nextSupport,
          endorsedNpcId: npc.id,
          endorsedFunded: d.endorsedFunded + fundAmount,
        }
      : d
  );
  const synced = recomputeSeatsFromDistricts(nextDistricts, state.stateMetrics.rulingPartyId);

  return {
    ...state,
    actionPoints: state.actionPoints - 1,
    bankBalance: state.bankBalance - fundAmount,
    districts: nextDistricts,
    stateMetrics: { ...state.stateMetrics, ...synced },
    personnel: state.personnel.map((p) =>
      p.id === npcId ? { ...p, loyalty: clamp(p.loyalty + 10), isFriend: true } : p
    ),
    unreadChronicle: (state.unreadChronicle ?? 0) + 1,
    logs: [
      makeLog(
        state.age,
        state.year,
        'career',
        `Endorsed ${npc.name} in ${district.name} (${formatMoney(fundAmount)})`,
        `Backed candidate boosted ${district.name} support (+${boost} poll pts) & strengthened loyalty.`
      ),
      ...state.logs,
    ].slice(0, 80),
  };
}

export function runAnnualRivalDistrictPoaching(
  state: GameState,
  nextYear: number,
  rng: Rng = Math.random
): {
  districts: DistrictContest[];
  extraLogs: LifeLogEntry[];
} {
  if (!isActiveInPolitics(state)) {
    return { districts: state.districts, extraLogs: [] };
  }
  const extraLogs: LifeLogEntry[] = [];
  const pAssets = state.partyAssets[state.playerPartyId];
  const shield = pAssets.regionalOffices * 1;
  const rivals = MAIN_PARTIES.filter((p) => p !== state.playerPartyId);

  const updated = state.districts.map((d) => {
    // Unguarded districts (not rallied this past year) get poached by rivals
    if (d.lastRalliedYear >= state.year || rng() > 0.5) return d;
    const attacker = pickRandom(rivals, rng);
    const shift = Math.max(1, 3 + Math.floor(rng() * 3) - (shield > 0 ? 1 : 0));
    const nextSupport = { ...d.support };
    nextSupport[attacker] = clamp((nextSupport[attacker] ?? 0) + shift, 0, 90);
    if ((nextSupport[state.playerPartyId] ?? 0) > 6) {
      nextSupport[state.playerPartyId] = Math.max(4, nextSupport[state.playerPartyId] - Math.ceil(shift * 0.6));
    }
    extraLogs.push(
      makeLog(
        state.age + 1,
        nextYear,
        'news',
        `${attacker} Rallied in Unguarded ${d.name}`,
        `Rivals spent heavily where you were absent (${attacker} +${shift} poll pts). Defend it in Districts!`
      )
    );
    return { ...d, support: nextSupport };
  });

  return { districts: updated, extraLogs };
}

// --- 3. PEOPLE'S GRIEVANCES DESK ---
export function resolveGrievance(
  state: GameState,
  grievanceId: string,
  action: 'pay' | 'verify' | 'push' | 'empty_promise' | 'ignore' | 'accept_bribe' | 'refuse_bribe' | 'report_bribe',
  rng: Rng = Math.random
): GameState {
  if (state.inPrisonYears > 0 || state.actionPoints <= 0) return state;
  const g = state.grievances.find((x) => x.id === grievanceId && !x.resolved);
  if (!g) return state;

  let nextBalance = state.bankBalance;
  let nextApproval = state.stats.approval;
  let nextIntegrity = state.stats.integrity;
  let nextRecognition = state.nameRecognition;
  let nextBroken = state.brokenPromises;
  let resolved = true;
  let verified = g.verified;
  let outcomeNote = '';
  let headline = '';
  let rumorText = '';
  let logCat: LifeLogEntry['category'] = 'career';

  let nextSponsored = state.sponsoredParties;
  let nextElders = state.eldersGoodwill ?? 0;
  let nextLoyalty = state.stats.loyalty;
  let nextPrimaryBonus = state.primaryBackingBonus ?? 0;

  let nextHeat = state.crimeHeat;
  let nextCashLoyaltyYear = state.partyCashLoyaltyYear ?? state.year;
  let nextCashLoyaltyGained =
    nextCashLoyaltyYear === state.year ? (state.partyCashLoyaltyGained ?? 0) : 0;

  if (action === 'accept_bribe' && g.category === 'bribe_offer') {
    const bribeAmt = g.bribeAmount ?? 150000;
    nextBalance += bribeAmt;
    nextIntegrity = clamp(nextIntegrity - 14);
    nextHeat = clamp(nextHeat + 24);
    const leaked = rng() < 0.35;
    if (leaked) {
      logCat = 'scandal';
      nextApproval = clamp(nextApproval - 14);
      const fine = Math.round(bribeAmt * 0.4);
      nextBalance = Math.max(0, nextBalance - fine);
      outcomeNote = `LEAKED! DCEC opened a corruption docket over your ${formatMoney(bribeAmt)} bribe! Fined ${formatMoney(fine)} & approval plunged (-14%).`;
      headline = `DCEC BRIBE SCANDAL: ${g.title}!`;
      rumorText = `BOMBSHELL: Leaked WhatsApp bank slips expose ${state.playerName} accepting a ${formatMoney(bribeAmt)} parliamentary kickback!!`;
    } else {
      logCat = 'finance';
      outcomeNote = `Pocketed ${formatMoney(bribeAmt)} quietly (+24 Heat, -14% Integrity). Watch out for DCEC leaks!`;
      headline = `Accepted Kickback: ${g.title} (+${formatMoney(bribeAmt)})`;
    }
  } else if (action === 'refuse_bribe' && g.category === 'bribe_offer') {
    logCat = 'victory';
    nextIntegrity = clamp(nextIntegrity + 4);
    nextLoyalty = clamp(nextLoyalty + 2);
    outcomeNote = 'Quietly turned down the corrupt offer (+4% Integrity, +2% genuine Loyalty, zero legal risk).';
    headline = `Refused Bribe Quietly: ${g.title}`;
  } else if (action === 'report_bribe' && g.category === 'bribe_offer') {
    logCat = 'victory';
    nextIntegrity = clamp(nextIntegrity + 10);
    nextApproval = clamp(nextApproval + 8);
    nextRecognition = clamp(nextRecognition + 4);
    nextLoyalty = clamp(nextLoyalty - 3);
    outcomeNote = 'Handed evidence to DCEC & Speaker! Huge Integrity & public boost — but corrupt funders and elites are furious (-3% Loyalty).';
    headline = `Whistleblower! Reported Bribe to DCEC: ${g.title}`;
    rumorText = `BREAKING: ${state.playerName} just turned a ${formatMoney(g.bribeAmount ?? 150000)} Parliament bribe over to DCEC!`;
  } else if (action === 'verify') {
    resolved = false;
    verified = true;
    outcomeNote = g.isScam
      ? 'Verification caught forged invoices! This request is a SCAM — decline it safely.'
      : 'Verified genuine citizen in urgent need. Safe to help!';
    headline = `Verified Request: ${g.title} (${g.isScam ? 'Scam Caught' : 'Genuine'})`;
  } else if (action === 'pay') {
    if (nextBalance < g.cost) return state;
    nextBalance -= g.cost;
    if (g.isScam) {
      logCat = 'scandal';
      nextApproval = clamp(nextApproval - 2);
      outcomeNote = `Conned! ${g.senderName} vanished with your ${formatMoney(g.cost)}. Verify requests next time!`;
      headline = `Scammed on "${g.title}" (-${formatMoney(g.cost)})`;
      rumorText = `People laughing on WhatsApp: ${state.playerName} got conned by a fake receipt in ${g.location}!`;
    } else if (g.category === 'party_sponsorship') {
      const pid = g.targetPartyId ?? (state.playerPartyId !== 'IND' ? state.playerPartyId : 'BDP');
      nextSponsored = {
        ...nextSponsored,
        [pid]: (nextSponsored[pid] ?? 0) + g.cost,
      };
      nextElders = clamp(nextElders + 5);
      const loyBoost = Math.max(0, Math.min(1, 3 - nextCashLoyaltyGained));
      nextLoyalty = clamp(nextLoyalty + loyBoost);
      nextCashLoyaltyYear = state.year;
      nextCashLoyaltyGained += loyBoost;
      nextPrimaryBonus = Math.min(30, nextPrimaryBonus + 2);
      nextRecognition = clamp(nextRecognition + 3);
      logCat = 'victory';
      outcomeNote = `Sponsored ${pid} with ${formatMoney(g.cost)} (+${loyBoost}% Loyalty [cash cap ${nextCashLoyaltyGained}/3 this yr]).`;
      headline = `Sponsored ${pid}: ${g.title} (-${formatMoney(g.cost)})`;
      rumorText = `${pid} insiders praising ${state.playerName} for backing their latest campaign appeal!`;
    } else if (g.category === 'job_request') {
      logCat = 'victory';
      nextApproval = clamp(nextApproval + 3);
      nextIntegrity = clamp(nextIntegrity + 3);
      nextRecognition = clamp(nextRecognition + 2);
      outcomeNote = `Provided onboarding stipend & job opening for ${g.senderName}. Local goodwill jumped!`;
      headline = `Hired / Assisted Job Seeker: ${g.senderName}`;
    } else if (g.category === 'personal_favor') {
      logCat = 'victory';
      nextIntegrity = clamp(nextIntegrity + 3);
      nextRecognition = clamp(nextRecognition + 2);
      outcomeNote = `Quietly helped ${g.senderName} with ${formatMoney(g.cost)}. Neighbours appreciate your kindness.`;
      headline = `Personal Favor Granted: ${g.title} (-${formatMoney(g.cost)})`;
    } else {
      logCat = 'victory';
      nextApproval = clamp(nextApproval + 5);
      nextIntegrity = clamp(nextIntegrity + 4);
      nextRecognition = clamp(nextRecognition + 3);
      outcomeNote = `Paid ${formatMoney(g.cost)} out of pocket. Gratitude swept ${g.location}!`;
      headline = `Solved Grievance: ${g.title} (-${formatMoney(g.cost)})`;
      rumorText = `Citizens in ${g.location} praising ${state.playerName} for personally helping with ${g.title}!`;
    }
  } else if (action === 'push') {
    nextApproval = clamp(nextApproval + 3);
    nextIntegrity = clamp(nextIntegrity + 2);
    outcomeNote = 'Raised formally in Council / Parliament minutes.';
    headline = `Tabled Motion for ${g.title}`;
  } else if (action === 'empty_promise') {
    nextApproval = clamp(nextApproval + 2);
    nextIntegrity = clamp(nextIntegrity - 5);
    nextBroken += 1;
    outcomeNote = 'Crowd cheered briefly, but voters remember empty promises at Town Halls!';
    headline = `Made Empty Promise on ${g.title}`;
  } else if (g.verified && g.isScam) {
    logCat = 'victory';
    nextIntegrity = clamp(nextIntegrity + 2);
    outcomeNote = 'Smartly rejected a verified scammer — saved your cash and avoided a scandal!';
    headline = `Rejected Verified Scam: ${g.title}`;
  } else {
    if (g.category === 'service' || g.category === 'hardship') {
      nextApproval = clamp(nextApproval - 3);
    }
    outcomeNote =
      g.category === 'party_sponsorship' || g.category === 'job_request' || g.category === 'personal_favor'
        ? 'Politely declined request.'
        : 'Ignored citizen request — residents feel abandoned.';
    headline = `Declined: ${g.title}`;
  }

  return {
    ...state,
    actionPoints: state.actionPoints - 1,
    bankBalance: nextBalance,
    crimeHeat: nextHeat,
    nameRecognition: nextRecognition,
    brokenPromises: nextBroken,
    sponsoredParties: nextSponsored,
    eldersGoodwill: nextElders,
    primaryBackingBonus: nextPrimaryBonus,
    partyCashLoyaltyYear: nextCashLoyaltyYear,
    partyCashLoyaltyGained: nextCashLoyaltyGained,
    stats: { ...state.stats, approval: nextApproval, integrity: nextIntegrity, loyalty: nextLoyalty },
    grievances: state.grievances.map((x) =>
      x.id === grievanceId
        ? { ...x, resolved, verified, isEmptyPromise: action === 'empty_promise', outcomeNote }
        : x
    ),
    unreadChronicle: (state.unreadChronicle ?? 0) + 1,
    unreadWhatsApp: rumorText ? (state.unreadWhatsApp ?? 0) + 1 : state.unreadWhatsApp,
    rumors: rumorText
      ? [makeRumor(state.year, rumorText, g.isScam || action === 'accept_bribe' ? 'scandal' : 'positive', rng), ...state.rumors].slice(0, 24)
      : state.rumors,
    logs: [
      makeLog(state.age, state.year, logCat, headline, outcomeNote),
      ...state.logs,
    ].slice(0, 80),
  };
}

export function hostTownHallQA(state: GameState, rng: Rng = Math.random): GameState {
  if (state.inPrisonYears > 0 || state.actionPoints <= 0) return state;
  const cost = 1500;
  if (state.bankBalance < cost) return state;

  const angry = state.brokenPromises > 0;
  const approvalDelta = angry ? -Math.min(10, state.brokenPromises * 3) + 2 : 6;
  const nextBroken = angry ? Math.max(0, state.brokenPromises - 1) : 0;

  return {
    ...state,
    actionPoints: state.actionPoints - 1,
    bankBalance: state.bankBalance - cost,
    brokenPromises: nextBroken,
    nameRecognition: clamp(state.nameRecognition + 3),
    stats: {
      ...state.stats,
      approval: clamp(state.stats.approval + approvalDelta),
      integrity: clamp(state.stats.integrity + (angry ? 1 : 3)),
    },
    unreadChronicle: (state.unreadChronicle ?? 0) + 1,
    unreadWhatsApp: (state.unreadWhatsApp ?? 0) + 1,
    rumors: [
      makeRumor(
        state.year,
        angry
          ? `HEATED OPEN MIC: Angry residents grilled ${state.playerName} over ${state.brokenPromises} broken promise(s)!`
          : `Residents praised ${state.playerName} for facing tough questions at the live Town Hall!`,
        angry ? 'scandal' : 'positive',
        rng
      ),
      ...state.rumors,
    ].slice(0, 24),
    logs: [
      makeLog(
        state.age,
        state.year,
        angry ? 'scandal' : 'victory',
        angry ? 'Tough Open-Mic Town Hall Q&A' : 'Successful Live Town Hall Q&A',
        angry
          ? `Faced backlash over ${state.brokenPromises} unkept promise(s) (${approvalDelta >= 0 ? '+' : ''}${approvalDelta}% Approval). Cleared 1 grievance.`
          : `Open transparency boosted Approval +6%, Integrity +3%, and Name Recognition +3.`
      ),
      ...state.logs,
    ].slice(0, 80),
  };
}

// --- 4. PARTY HQ, DONATIONS & MANIFESTOS ---
export function donateAssetToParty(
  state: GameState,
  kind: PartyAssetKind
): GameState {
  if (state.inPrisonYears > 0 || state.actionPoints <= 0) return state;
  const spec = PARTY_ASSET_CATALOG.find((a) => a.id === kind);
  if (!spec || state.bankBalance < spec.cost) return state;

  const pAssets = { ...state.partyAssets[state.playerPartyId] };
  if (kind === 'sedan') pAssets.sedans += 1;
  else if (kind === 'bakkie') pAssets.bakkies += 1;
  else if (kind === 'sound_truck') pAssets.soundTrucks += 1;
  else if (kind === 'bus') pAssets.buses += 1;
  else if (kind === 'regional_office') pAssets.regionalOffices += 1;
  else if (kind === 'rally_ground') pAssets.rallyGrounds += 1;

  const loyGain = Math.min(18, Math.max(5, Math.round(spec.cost / 4500)));

  return {
    ...state,
    actionPoints: state.actionPoints - 1,
    bankBalance: state.bankBalance - spec.cost,
    influence: clamp(state.influence + 4),
    stats: {
      ...state.stats,
      loyalty: clamp(state.stats.loyalty + loyGain),
    },
    partyAssets: {
      ...state.partyAssets,
      [state.playerPartyId]: pAssets,
    },
    unreadChronicle: (state.unreadChronicle ?? 0) + 1,
    logs: [
      makeLog(
        state.age,
        state.year,
        'victory',
        `Donated ${spec.name} to ${state.playerPartyId} (-${formatMoney(spec.cost)})`,
        `Party Elders praised your sacrifice (+${loyGain}% Party Loyalty, +4 Influence). ${spec.effect}.`
      ),
      ...state.logs,
    ].slice(0, 80),
  };
}

export function setPartyManifesto(
  state: GameState,
  promises: ManifestoPromiseId[]
): GameState {
  const canSet =
    state.playerPartyId !== 'IND' &&
    (state.playerPartyId === 'CUSTOM' ||
      state.isPartyLeader ||
      state.playerPartyRole === 'leader' ||
      state.playerPartyRole === 'vice_president');
  if (!canSet) return state;
  const unique = Array.from(new Set(promises)).slice(0, 3);
  return {
    ...state,
    partyAssets: {
      ...state.partyAssets,
      [state.playerPartyId]: {
        ...state.partyAssets[state.playerPartyId],
        manifestoPromises: unique,
      },
    },
    logs: [
      makeLog(
        state.age,
        state.year,
        'career',
        `Published ${state.playerPartyId} Manifesto (${unique.length}/3 Core Promises)`,
        'Voters will judge your term against these promises at the next General Election.'
      ),
      ...state.logs,
    ].slice(0, 80),
  };
}

export function getMutiOptionCost(state: GameState, optionId: MutiOptionId): number {
  const spec = MUTI_OPTIONS.find((m) => m.id === optionId)!;
  if (optionId === 'tender_luck') {
    const hasMegaTender =
      state.activeTenders.some((t) => !t.closedLost && t.tier === 'Mega') ||
      state.pendingTenders.some((p) => p.tier === 'Mega');
    const raw =
      5000 +
      state.office * 2200 +
      (hasMegaTender ? 7500 : Math.min(3, state.companies.length) * 2000);
    return clamp(Math.round(raw / 500) * 500, 5000, 25000);
  }
  const scale = 1 + state.office * 0.45;
  return Math.round(spec.baseCost * scale);
}

// --- 5. TRADITIONAL DOCTOR / MUTI (NOT A CRIME — EXPOSURE & SCAM RISK) ---
export function consultTraditionalDoctor(
  state: GameState,
  optionId: MutiOptionId,
  rng: Rng = Math.random
): { state: GameState; outcome: MutiOutcome } {
  const spec = MUTI_OPTIONS.find((m) => m.id === optionId)!;
  const cost = getMutiOptionCost(state, optionId);

  if (state.inPrisonYears > 0 || state.actionPoints <= 0 || state.bankBalance < cost) {
    return {
      state,
      outcome: {
        optionId,
        title: spec.name,
        cost,
        worked: false,
        scamUpsellOffered: false,
        upsellCost: 0,
        exposed: false,
        summary: 'Cannot consult right now (check AP, cash, or prison status).',
      },
    };
  }

  let nextBalance = state.bankBalance - cost;
  let nextLuck = state.mutiLuckBonus ?? 0;
  let nextShield = state.mutiCoupShieldYears ?? 0;
  let nextRivals = state.rivals;
  let nextApproval = state.stats.approval;
  let nextIntegrity = state.stats.integrity;
  let nextExposedCount = state.mutiExposedCount ?? 0;
  let nextCompanies = state.companies;
  let nextTenderMutiActive = state.tenderMutiActive ?? false;
  let nextTenderMutiBonus = state.tenderMutiBonus ?? 0;
  const nextVisits = (state.mutiVisits ?? 0) + 1;

  const extraLogs: LifeLogEntry[] = [];
  const extraRumors: RumorItem[] = [];

  if (optionId === 'tender_luck') {
    const roll = rng();
    const isScam = roll < 0.75;
    const isBackfire = roll >= 0.75 && roll < 0.90;
    const isLuckyBump = roll >= 0.90;
    const scamUpsellOffered = isScam && rng() < 0.45;
    const upsellCost = Math.round(cost * 0.6);

    nextTenderMutiActive = true;
    let summary = '';

    if (isLuckyBump) {
      const boostPct = 5 + Math.floor(rng() * 4); // +5% to +8%
      nextTenderMutiBonus = boostPct / 100;
      summary = `Strange confidence boost! You leave with a lucky charm (+${boostPct}% hidden odds on your very next tender bid).`;
      extraLogs.push(
        makeLog(
          state.age,
          state.year,
          'finance',
          `Sangoma Visit: Tender Luck Charm (-${formatMoney(cost)})`,
          `Obtained a Contract Luck Charm. Effects will test on your next tender bid.`
        )
      );
    } else if (isBackfire) {
      nextTenderMutiBonus = 0;
      nextExposedCount += 1;
      nextIntegrity = clamp(nextIntegrity - 6);
      nextApproval = clamp(nextApproval - 5);
      nextCompanies = nextCompanies.map((c, idx) =>
        idx === 0 || c.id === state.activeCompanyId
          ? { ...c, reputation: clamp(c.reputation - 5) }
          : c
      );
      summary =
        'Backfire! Rival bidders spotted you leaving the Sangoma hut—gossip leaked to the Chronicle (-6% Integrity, -5% Approval, -5 Firm Rep).';
      extraLogs.unshift(
        makeLog(
          state.age,
          state.year,
          'scandal',
          'Bidding War Turns Mystical: Local Boss Spotted at Sangoma',
          `Word leaked around the procurement board that ${state.playerName} bought a contract charm (-${formatMoney(cost)}). Competitors are mocking the move (-6% Integrity, -5% Approval).`
        )
      );
      extraRumors.unshift(
        makeRumor(
          state.year,
          `Bidding War Turns Mystical: Sources say ${state.playerName} visited a Sangoma hoping to sway the next tender board!`,
          'snark',
          rng
        )
      );
    } else {
      nextTenderMutiBonus = 0;
      summary =
        'The Sangoma gave you river water and burned herbs promising the tender board would only see your name — complete placebo (+0% real effect).' +
        (scamUpsellOffered
          ? ` He also demands ${formatMoney(upsellCost)} more for "goat fat".`
          : '');
      extraLogs.push(
        makeLog(
          state.age,
          state.year,
          'finance',
          `Bought Tender Luck Muti (-${formatMoney(cost)})`,
          'The Sangoma handed you river water and burned herbs promising tender board luck.'
        )
      );
    }

    const nextState: GameState = {
      ...state,
      actionPoints: state.actionPoints - 1,
      bankBalance: nextBalance,
      mutiVisits: nextVisits,
      mutiExposedCount: nextExposedCount,
      tenderMutiActive: nextTenderMutiActive,
      tenderMutiBonus: nextTenderMutiBonus,
      companies: nextCompanies,
      stats: {
        ...state.stats,
        approval: nextApproval,
        integrity: nextIntegrity,
      },
      unreadChronicle: (state.unreadChronicle ?? 0) + (isBackfire ? 1 : 0),
      unreadWhatsApp: (state.unreadWhatsApp ?? 0) + (isBackfire ? 1 : 0),
      rumors: [...extraRumors, ...state.rumors].slice(0, 24),
      logs: [...extraLogs, ...state.logs].slice(0, 80),
    };

    return {
      state: nextState,
      outcome: {
        optionId,
        title: spec.name,
        cost,
        worked: isLuckyBump,
        scamUpsellOffered,
        upsellCost,
        exposed: isBackfire,
        summary,
      },
    };
  }

  // 72-78% complete scam / nothing happens!
  const worked = rng() < spec.coincidenceChance;
  const scamUpsellOffered = !worked && rng() < 0.48;
  const upsellCost = Math.round(cost * 0.65);

  let summary = '';

  if (worked) {
    if (optionId === 'election_luck') {
      nextLuck = Math.min(12, nextLuck + 7);
      summary = 'Strange coincidence! Crowds suddenly surged to your rallies (+7% next election luck).';
    } else if (optionId === 'silence_rival') {
      const target = nextRivals[0];
      if (target) {
        nextRivals = nextRivals.map((r, i) =>
          i === 0
            ? { ...r, power: clamp(r.power - 22, 10, 95), lastAttackSummary: 'Fell mysteriously ill and paused campaigning.' }
            : r
        );
        summary = `Eerie coincidence: ${target.name} abruptly fell ill and suspended public speeches (-22 Rival Power)!`;
      } else {
        summary = 'No rival was active, though rumors spooked challengers.';
      }
    } else if (optionId === 'coup_shield') {
      nextShield = nextShield + 2;
      summary = 'Oddly, nervous loyalists stayed silent for 2 years (+2 yr coup shield coincidence).';
    } else {
      const windfall = Math.round(cost * 2.1);
      nextBalance += windfall;
      summary = `Lucky break! A forgotten tender/bonus paid out ${formatMoney(windfall)}.`;
    }
    extraLogs.push(
      makeLog(state.age, state.year, 'career', `Sangoma Visit: Eerie Coincidence`, summary)
    );
  } else {
    summary = scamUpsellOffered
      ? `Complete scam! Nothing happened — the sangoma insists you pay ${formatMoney(upsellCost)} more for a "stronger batch".`
      : `Complete scam! You paid ${formatMoney(cost)} for bitter herbs and ashes that did nothing.`;
    extraLogs.push(
      makeLog(state.age, state.year, 'finance', `Visited Traditional Doctor (-${formatMoney(cost)})`, summary)
    );
  }

  // Secret Exposure Risk (NOT a crime, NO jail — massive scandal!)
  const loyalAides = state.personnel.filter((p) => p.alive && p.loyalty >= 65).length;
  const lowLoyaltyPenalty = state.personnel.some((p) => p.alive && p.loyalty < 40) ? 0.14 : 0;
  const exposureRisk = clamp(
    Math.round(
      (spec.exposureBase +
        nextVisits * 0.08 +
        (cost > 10000 ? 0.08 : 0) +
        lowLoyaltyPenalty -
        (loyalAides >= 4 ? 0.06 : 0)) *
        100
    ),
    12,
    88
  );
  const exposed = rng() * 100 < exposureRisk;

  if (exposed) {
    nextExposedCount += 1;
    nextApproval = clamp(nextApproval - 18);
    nextIntegrity = clamp(nextIntegrity - 16);
    nextRivals = nextRivals.map((r) => ({ ...r, hostility: clamp(r.hostility + 10, 0, 99) }));

    const headline = `MUTI SCANDAL: Leaked Photos Show ${state.playerName} Leaving Sangoma Hut!`;
    const detail = `No crime was committed, but religious elders & voters are furious (-18% Approval, -16% Integrity). Rivals are roasting you on national TV.`;
    extraLogs.unshift(makeLog(state.age, state.year, 'scandal', headline, detail));
    extraRumors.unshift(
      makeRumor(
        state.year,
        `VIRAL ON WHATSAPP: Receipt & blurry video of ${state.playerName} paying ${formatMoney(cost)} to a witchdoctor just leaked! Memes everywhere!!`,
        'scandal',
        rng
      )
    );
    summary += ' EXPOSED! Massive Chronicle & WhatsApp scandal (-18% Approval, -16% Integrity)!';
  }

  const nextState: GameState = {
    ...state,
    actionPoints: state.actionPoints - 1,
    bankBalance: nextBalance,
    mutiVisits: nextVisits,
    mutiLuckBonus: nextLuck,
    mutiCoupShieldYears: nextShield,
    mutiExposedCount: nextExposedCount,
    rivals: nextRivals,
    stats: {
      ...state.stats,
      approval: nextApproval,
      integrity: nextIntegrity,
    },
    unreadChronicle: (state.unreadChronicle ?? 0) + (exposed ? 2 : 1),
    unreadWhatsApp: (state.unreadWhatsApp ?? 0) + (exposed ? 2 : 0),
    rumors: [...extraRumors, ...state.rumors].slice(0, 24),
    logs: [...extraLogs, ...state.logs].slice(0, 80),
  };

  return {
    state: nextState,
    outcome: {
      optionId,
      title: spec.name,
      cost,
      worked,
      scamUpsellOffered,
      upsellCost,
      exposed,
      summary,
    },
  };
}
