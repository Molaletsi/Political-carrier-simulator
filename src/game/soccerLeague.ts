import { maybePublishPlayerStory } from './chronicleSystem';
import {
  checkDormantJudgmentOnAssetPurchase,
  logBankTransaction,
} from './loanUnderwriting';
import type {
  ClubTicketTier,
  CoachStyle,
  GameState,
  LeagueSponsorshipRecord,
  LeagueSponsorshipTier,
  LifeLogEntry,
  SoccerClub,
  SoccerCoach,
  SoccerLeagueState,
  SoccerPlayer,
  SoccerPosition,
  SoccerSeasonSummary,
  TeamSponsorKind,
  TeamSponsorshipRecord,
} from '../types/game';

export type SoccerRng = () => number;

const PLAYER_FIRST = [
  'Kabelo', 'Tshepo', 'Oatile', 'Thabo', 'Modise', 'Phenyo', 'Goitse', 'Tlotlo',
  'Tumelo', 'Dumisani', 'Kagiso', 'Onkemetse', 'Mothusi', 'Letlhogonolo', 'Puso', 'Bame',
  'Mogakolodi', 'Diphetogo', 'Segolame', 'Gape', 'Tebogo', 'Neo', 'Refilwe', 'Mpho',
];
const PLAYER_LAST = [
  'Motsumi', 'Kgosiemang', 'Seleka', 'Naledi', 'Phiri', 'Rampa', 'Tau', 'Moeng',
  'Masire', 'Kebonang', 'Mogae', 'Molefe', 'Khumalo', 'Moyo', 'Nkosi', 'Dintwa',
  'Ramoroka', 'Sebele', 'Chiepe', 'Gaolathe', 'Tshabang', 'Sechele', 'Bathoen', 'Koma',
];

const COACH_FIRST = ['Coach', 'Tshepiso', 'Kgotso', 'Sello', 'Motsamai', 'Luka', 'Drago', 'Sipho', 'Thulani', 'Boiki'];
const COACH_LAST = ['Nkoane', 'Kgomanyane', 'Mooki', 'Radebe', 'Modisane', 'Banda', 'Kovacs', 'Nkosi', 'Sebina', 'Setlhomo'];

export interface LeagueSponsorSpec {
  tier: LeagueSponsorshipTier;
  label: string;
  annualFee: number;
  tenderBonusPct: number;
  popularityBoost: number;
  privateJobBonus: number;
  description: string;
}

export const LEAGUE_SPONSOR_SPECS: LeagueSponsorSpec[] = [
  {
    tier: 'matchday',
    label: 'Matchday Partner',
    annualFee: 65000,
    tenderBonusPct: 5,
    popularityBoost: 4,
    privateJobBonus: 1,
    description: 'Pitch boards & stadium mentions — steady private leads + legal +5% honest tender edge.',
  },
  {
    tier: 'broadcast',
    label: 'Broadcast Sponsor',
    annualFee: 150000,
    tenderBonusPct: 9,
    popularityBoost: 8,
    privateJobBonus: 2,
    description: 'Live TV match logos nationwide — big surge of premium private clients + legal +9% honest tender edge.',
  },
  {
    tier: 'title',
    label: 'Official Title Sponsor',
    annualFee: 320000,
    tenderBonusPct: 14,
    popularityBoost: 14,
    privateJobBonus: 3,
    description: 'Name on the Premier League trophy — massive client magnet, national fame & +14% legal tender edge.',
  },
];

export const TEAM_SPONSOR_FEES: Record<TeamSponsorKind, { label: string; feeMult: number; desc: string }> = {
  kit: { label: 'Kit Deal', feeMult: 0.75, desc: 'Training & away gear branding.' },
  shirt: { label: 'Front-of-Shirt', feeMult: 1.0, desc: 'Primary matchday jersey logo.' },
  stadium: { label: 'Stadium Naming', feeMult: 1.45, desc: 'Arena signage & VIP hospitality box.' },
};

function clamp(n: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, n));
}

function fmt(n: number): string {
  return `P${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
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

function pick<T>(arr: readonly T[], rng: SoccerRng): T {
  return arr[Math.floor(rng() * arr.length)] ?? arr[0];
}

export function generateSoccerPlayer(
  position: SoccerPosition,
  targetRating: number,
  rng: SoccerRng = Math.random,
  idPrefix = 'sp'
): SoccerPlayer {
  const age = 18 + Math.floor(rng() * 14);
  const rating = clamp(Math.round(targetRating + (rng() * 10 - 5)), 48, 95);
  const marketValue = Math.round(Math.pow(rating / 50, 3.2) * 32000 * (age <= 24 ? 1.25 : age >= 30 ? 0.72 : 1));
  const annualWage = Math.round(marketValue * 0.24);
  return {
    id: `${idPrefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: `${pick(PLAYER_FIRST, rng)} ${pick(PLAYER_LAST, rng)}`,
    age,
    position,
    rating,
    marketValue,
    annualWage,
    morale: 72 + Math.floor(rng() * 16),
    goalsLastSeason: 0,
  };
}

export function generateSoccerCoach(
  style: CoachStyle,
  rng: SoccerRng = Math.random,
  idPrefix = 'sc'
): SoccerCoach {
  const base =
    style === 'Foreign Pro'
      ? { rating: 84, wage: 140000, bonus: 0.13 }
      : style === 'Veteran Winner'
      ? { rating: 78, wage: 95000, bonus: 0.1 }
      : style === 'Tactical Coach'
      ? { rating: 71, wage: 62000, bonus: 0.07 }
      : { rating: 62, wage: 34000, bonus: 0.04 };
  const rating = clamp(Math.round(base.rating + (rng() * 8 - 4)), 52, 95);
  const fn = pick(COACH_FIRST, rng);
  const ln = pick(COACH_LAST, rng);
  return {
    id: `${idPrefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: fn === 'Coach' ? `Coach ${ln}` : `${fn} ${ln}`,
    style,
    rating,
    annualWage: Math.round(base.wage * (0.9 + rng() * 0.22)),
    winRateBonus: base.bonus,
  };
}

function buildSquad(avgRating: number, rng: SoccerRng): SoccerPlayer[] {
  const positions: SoccerPosition[] = ['GK', 'DEF', 'DEF', 'DEF', 'MID', 'MID', 'MID', 'FWD', 'FWD', 'FWD'];
  return positions.map((pos, i) => generateSoccerPlayer(pos, avgRating, rng, `sq_${i}`));
}

export function getClubSquadRating(club: SoccerClub): number {
  if (club.squad.length === 0) return 45;
  const top = [...club.squad].sort((a, b) => b.rating - a.rating).slice(0, 8);
  const avg = top.reduce((s, p) => s + p.rating, 0) / top.length;
  const avgMorale = top.reduce((s, p) => s + p.morale, 0) / top.length;
  const moraleMod = (avgMorale - 65) * 0.12;
  const coachMod = club.coach.winRateBonus * 50;
  const stadiumMod = club.stadiumCondition < 40 ? -3 : 0;
  return Math.round(clamp(avg + moraleMod + coachMod + stadiumMod, 35, 99));
}

export function getClubAnnualWageBill(club: SoccerClub): number {
  const cutMult = club.wageBudgetCut ? 0.72 : 1;
  const players = club.squad.reduce((s, p) => s + p.annualWage, 0) * cutMult;
  return Math.round(players + club.coach.annualWage);
}

const PREMIER_CLUB_SEEDS: Array<{
  id: string;
  name: string;
  city: string;
  prestige: number;
  stadiumCapacity: number;
  purchasePrice: number;
  style: CoachStyle;
  titles: number;
}> = [
  { id: 'club_gab_giants', name: 'Gaborone Giants', city: 'Gaborone', prestige: 88, stadiumCapacity: 22000, purchasePrice: 2500000, style: 'Foreign Pro', titles: 9 },
  { id: 'club_serowe', name: 'Serowe Rollers', city: 'Serowe', prestige: 84, stadiumCapacity: 18500, purchasePrice: 2150000, style: 'Veteran Winner', titles: 7 },
  { id: 'club_francistown', name: 'Francistown City', city: 'Francistown', prestige: 79, stadiumCapacity: 15000, purchasePrice: 1750000, style: 'Tactical Coach', titles: 4 },
  { id: 'club_orapa', name: 'Orapa Diamonds', city: 'Orapa', prestige: 76, stadiumCapacity: 12000, purchasePrice: 1550000, style: 'Tactical Coach', titles: 3 },
  { id: 'club_maun', name: 'Maun United', city: 'Maun', prestige: 72, stadiumCapacity: 10500, purchasePrice: 1180000, style: 'Veteran Winner', titles: 1 },
  { id: 'club_mahalapye', name: 'Mahalapye Chiefs', city: 'Mahalapye', prestige: 69, stadiumCapacity: 9500, purchasePrice: 980000, style: 'Tactical Coach', titles: 2 },
  { id: 'club_lobatse', name: 'Lobatse United', city: 'Lobatse', prestige: 66, stadiumCapacity: 9000, purchasePrice: 840000, style: 'Youth Coach', titles: 1 },
  { id: 'club_selebi', name: 'Selebi Stars', city: 'Selebi-Phikwe', prestige: 64, stadiumCapacity: 8000, purchasePrice: 720000, style: 'Tactical Coach', titles: 0 },
  { id: 'club_palapye', name: 'Palapye Warriors', city: 'Palapye', prestige: 61, stadiumCapacity: 7500, purchasePrice: 640000, style: 'Youth Coach', titles: 0 },
  { id: 'club_kasane', name: 'Kasane Sporting', city: 'Kasane', prestige: 58, stadiumCapacity: 6200, purchasePrice: 540000, style: 'Youth Coach', titles: 0 },
  { id: 'club_kanye', name: 'Kanye Strikers', city: 'Kanye', prestige: 56, stadiumCapacity: 6000, purchasePrice: 490000, style: 'Youth Coach', titles: 0 },
  { id: 'club_molepolole', name: 'Molepolole Rangers', city: 'Molepolole', prestige: 54, stadiumCapacity: 5800, purchasePrice: 450000, style: 'Youth Coach', titles: 0 },
];

export function generateTransferMarket(rng: SoccerRng = Math.random): SoccerPlayer[] {
  const positions: SoccerPosition[] = ['GK', 'DEF', 'DEF', 'MID', 'MID', 'FWD', 'FWD', 'FWD'];
  return positions.map((pos, i) =>
    generateSoccerPlayer(pos, 60 + (i % 3) * 10, rng, `mkt_${i}`)
  );
}

export function generateCoachMarket(rng: SoccerRng = Math.random): SoccerCoach[] {
  const styles: CoachStyle[] = ['Youth Coach', 'Tactical Coach', 'Veteran Winner', 'Foreign Pro'];
  return styles.map((style, i) => generateSoccerCoach(style, rng, `cm_${i}`));
}

export function createInitialSoccerLeague(
  year = 2026,
  rng: SoccerRng = Math.random
): SoccerLeagueState {
  const clubs: SoccerClub[] = PREMIER_CLUB_SEEDS.map((seed) => {
    const squad = buildSquad(54 + seed.prestige * 0.3, rng);
    const coach = generateSoccerCoach(seed.style, rng, `c_${seed.id}`);
    return {
      id: seed.id,
      name: seed.name,
      city: seed.city,
      division: 'premier',
      prestige: seed.prestige,
      stadiumCapacity: seed.stadiumCapacity,
      stadiumCondition: 78,
      stadiumUpkeep: Math.round(seed.stadiumCapacity * 6.5),
      purchasePrice: seed.purchasePrice,
      bankBalance: Math.round(seed.purchasePrice * 0.14),
      ticketTier: 'fair',
      wageBudgetCut: false,
      fanMorale: 75,
      playerOwned: false,
      coach,
      squad,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      points: 0,
      form: [],
      lastMatchdayRevenue: 0,
      lastTvPrizeMoney: 0,
      lastMerchRevenue: 0,
      lastWageBill: 0,
      lastNetProfit: 0,
      leagueTitles: seed.titles,
    };
  });

  const lowerNames = [
    { id: 'club_lower_jwaneng', name: 'Jwaneng Rovers', city: 'Jwaneng' },
    { id: 'club_lower_mochudi', name: 'Mochudi FC', city: 'Mochudi' },
    { id: 'club_lower_ghanzi', name: 'Ghanzi Heat', city: 'Ghanzi' },
  ];
  const lowerDivisionClubs: SoccerClub[] = lowerNames.map((seed) => ({
    id: seed.id,
    name: seed.name,
    city: seed.city,
    division: 'lower',
    prestige: 42,
    stadiumCapacity: 3200,
    stadiumCondition: 65,
    stadiumUpkeep: 20000,
    purchasePrice: 220000,
    bankBalance: 60000,
    ticketTier: 'fair',
    wageBudgetCut: false,
    fanMorale: 68,
    playerOwned: false,
    coach: generateSoccerCoach('Youth Coach', rng, `c_${seed.id}`),
    squad: buildSquad(52, rng),
    played: 0,
    won: 0,
    drawn: 0,
    lost: 0,
    goalsFor: 0,
    goalsAgainst: 0,
    points: 0,
    form: [],
    lastMatchdayRevenue: 0,
    lastTvPrizeMoney: 0,
    lastMerchRevenue: 0,
    lastWageBill: 0,
    lastNetProfit: 0,
    leagueTitles: 0,
  }));

  return {
    seasonYear: year,
    clubs,
    lowerDivisionClubs,
    transferMarket: generateTransferMarket(rng),
    coachMarket: generateCoachMarket(rng),
    lastSeasonSummary: null,
    history: [],
  };
}

export function sortStandings(clubs: SoccerClub[]): SoccerClub[] {
  return [...clubs].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    const gdA = a.goalsFor - a.goalsAgainst;
    const gdB = b.goalsFor - b.goalsAgainst;
    if (gdB !== gdA) return gdB - gdA;
    if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
    return b.prestige - a.prestige;
  });
}

export function getOwnedSoccerClub(state: GameState): SoccerClub | null {
  const league = state.soccerLeague;
  if (!league) return null;
  return (
    league.clubs.find((c) => c.playerOwned) ??
    league.lowerDivisionClubs.find((c) => c.playerOwned) ??
    null
  );
}

export function getTeamSponsorAnnualFee(club: SoccerClub, kind: TeamSponsorKind): number {
  const base = Math.round(18000 + club.prestige * 550);
  return Math.round(base * TEAM_SPONSOR_FEES[kind].feeMult);
}

export function getLeagueSponsorTenderBonus(state: GameState): number {
  const ls = state.leagueSponsorship;
  if (!ls) return 0;
  return ls.tenderBonusPct / 100;
}

// --- OWNERSHIP ACTIONS ---
export function buySoccerClub(
  state: GameState,
  clubId: string
): { state: GameState; ok: boolean; message: string } {
  const league = state.soccerLeague;
  if (!league) return { state, ok: false, message: 'Soccer league unavailable.' };
  if (getOwnedSoccerClub(state)) {
    return { state, ok: false, message: 'You already own a soccer club.' };
  }
  const club = league.clubs.find((c) => c.id === clubId);
  if (!club) return { state, ok: false, message: 'Club not found.' };
  if (state.bankBalance < club.purchasePrice) {
    return { state, ok: false, message: `Need ${fmt(club.purchasePrice)} to purchase ${club.name}.` };
  }

  const boughtClubState: GameState = {
    ...state,
    bankBalance: state.bankBalance - club.purchasePrice,
    popularityScore: clamp((state.popularityScore ?? 15) + 10),
    soccerLeague: {
      ...league,
      clubs: league.clubs.map((c) =>
        c.id === clubId ? { ...c, playerOwned: true, fanMorale: clamp(c.fanMorale + 8) } : c
      ),
    },
    logs: [
      mkLog(
        state.age,
        state.year,
        'finance',
        `Bought Soccer Club: ${club.name} (-${fmt(club.purchasePrice)})`,
        `Took full ownership of ${club.name} (${club.stadiumCapacity.toLocaleString()} seats, Prestige ${club.prestige}).`
      ),
      ...state.logs,
    ].slice(0, 80),
  };

  return {
    state: checkDormantJudgmentOnAssetPurchase(boughtClubState, club.name),
    ok: true,
    message: `You are now the proud owner of ${club.name}!`,
  };
}

export function foundLowerDivisionClub(
  state: GameState,
  clubName: string,
  city: string,
  rng: SoccerRng = Math.random
): { state: GameState; ok: boolean; message: string } {
  const cost = 180000;
  const league = state.soccerLeague;
  if (!league) return { state, ok: false, message: 'Soccer league unavailable.' };
  if (getOwnedSoccerClub(state)) {
    return { state, ok: false, message: 'You already own a soccer club.' };
  }
  if (state.bankBalance < cost) {
    return { state, ok: false, message: `Need ${fmt(cost)} to found a lower-division club.` };
  }
  const cleanName = clubName.trim() || `${state.homeVillage} United FC`;
  const newClub: SoccerClub = {
    id: `club_player_${Date.now()}`,
    name: cleanName,
    city: city.trim() || state.homeVillage,
    division: 'lower',
    prestige: 46,
    stadiumCapacity: 3800,
    stadiumCondition: 74,
    stadiumUpkeep: 22000,
    purchasePrice: cost,
    bankBalance: 65000,
    ticketTier: 'fair',
    wageBudgetCut: false,
    fanMorale: 82,
    playerOwned: true,
    coach: generateSoccerCoach('Youth Coach', rng, 'c_new'),
    squad: buildSquad(55, rng),
    played: 0,
    won: 0,
    drawn: 0,
    lost: 0,
    goalsFor: 0,
    goalsAgainst: 0,
    points: 0,
    form: [],
    lastMatchdayRevenue: 0,
    lastTvPrizeMoney: 0,
    lastMerchRevenue: 0,
    lastWageBill: 0,
    lastNetProfit: 0,
    leagueTitles: 0,
  };

  const foundedState: GameState = {
    ...state,
    bankBalance: state.bankBalance - cost,
    popularityScore: clamp((state.popularityScore ?? 15) + 6),
    soccerLeague: {
      ...league,
      lowerDivisionClubs: [newClub, ...league.lowerDivisionClubs],
    },
    logs: [
      mkLog(
        state.age,
        state.year,
        'finance',
        `Founded ${newClub.name} (-${fmt(cost)})`,
        `Registered in the First Division with P65,000 starting club funds. Finish top to win promotion to the Premier League!`
      ),
      ...state.logs,
    ].slice(0, 80),
  };

  return {
    state: checkDormantJudgmentOnAssetPurchase(foundedState, newClub.name),
    ok: true,
    message: `Founded ${newClub.name} in the First Division!`,
  };
}

function updateOwnedClub(
  state: GameState,
  updater: (club: SoccerClub) => SoccerClub
): GameState {
  const league = state.soccerLeague;
  if (!league) return state;
  return {
    ...state,
    soccerLeague: {
      ...league,
      clubs: league.clubs.map((c) => (c.playerOwned ? updater(c) : c)),
      lowerDivisionClubs: league.lowerDivisionClubs.map((c) => (c.playerOwned ? updater(c) : c)),
    },
  };
}

export function setClubTicketTier(state: GameState, tier: ClubTicketTier): GameState {
  return updateOwnedClub(state, (c) => ({ ...c, ticketTier: tier }));
}

export function toggleClubWageCut(state: GameState): GameState {
  return updateOwnedClub(state, (c) => ({
    ...c,
    wageBudgetCut: !c.wageBudgetCut,
    fanMorale: clamp(c.fanMorale + (!c.wageBudgetCut ? -8 : 5)),
    squad: c.squad.map((p) => ({
      ...p,
      morale: clamp(p.morale + (!c.wageBudgetCut ? -16 : 8)),
    })),
  }));
}

export function injectCashIntoClub(
  state: GameState,
  amount: number
): { state: GameState; ok: boolean; message: string } {
  const club = getOwnedSoccerClub(state);
  const amt = Math.max(0, Math.round(amount));
  if (!club || amt <= 0) return { state, ok: false, message: 'No club or invalid amount.' };
  if (state.bankBalance < amt) return { state, ok: false, message: `Insufficient personal cash for ${fmt(amt)}.` };
  return {
    state: updateOwnedClub(
      { ...state, bankBalance: state.bankBalance - amt },
      (c) => ({ ...c, bankBalance: c.bankBalance + amt })
    ),
    ok: true,
    message: `Injected ${fmt(amt)} into ${club.name}'s bank account.`,
  };
}

export function repairClubStadium(
  state: GameState
): { state: GameState; ok: boolean; message: string } {
  const club = getOwnedSoccerClub(state);
  if (!club) return { state, ok: false, message: 'You do not own a club.' };
  const cost = Math.max(25000, Math.round((100 - club.stadiumCondition) * 900));
  if (club.bankBalance < cost && state.bankBalance < cost) {
    return { state, ok: false, message: `Need ${fmt(cost)} in club or personal cash.` };
  }
  const fromClub = club.bankBalance >= cost;
  return {
    state: updateOwnedClub(
      fromClub ? state : { ...state, bankBalance: state.bankBalance - cost },
      (c) => ({
        ...c,
        bankBalance: fromClub ? c.bankBalance - cost : c.bankBalance,
        stadiumCondition: 100,
        fanMorale: clamp(c.fanMorale + 10),
      })
    ),
    ok: true,
    message: `Renovated ${club.name}'s stadium to 100% (-${fmt(cost)})!`,
  };
}

export function hireClubCoach(
  state: GameState,
  coachId: string
): { state: GameState; ok: boolean; message: string } {
  const league = state.soccerLeague;
  const club = getOwnedSoccerClub(state);
  const coach = league?.coachMarket.find((c) => c.id === coachId);
  if (!league || !club || !coach) return { state, ok: false, message: 'Coach unavailable.' };
  const signFee = Math.round(coach.annualWage * 0.25);
  if (club.bankBalance < signFee && state.bankBalance < signFee) {
    return { state, ok: false, message: `Need ${fmt(signFee)} signing fee.` };
  }
  const useClub = club.bankBalance >= signFee;
  return {
    state: {
      ...state,
      bankBalance: useClub ? state.bankBalance : state.bankBalance - signFee,
      soccerLeague: {
        ...league,
        coachMarket: league.coachMarket.filter((c) => c.id !== coachId),
        clubs: league.clubs.map((c) =>
          c.playerOwned ? { ...c, coach, bankBalance: useClub ? c.bankBalance - signFee : c.bankBalance } : c
        ),
        lowerDivisionClubs: league.lowerDivisionClubs.map((c) =>
          c.playerOwned ? { ...c, coach, bankBalance: useClub ? c.bankBalance - signFee : c.bankBalance } : c
        ),
      },
    },
    ok: true,
    message: `Hired ${coach.name} (${coach.style}, Rating ${coach.rating})!`,
  };
}

export function buySoccerPlayer(
  state: GameState,
  playerId: string
): { state: GameState; ok: boolean; message: string } {
  const league = state.soccerLeague;
  const club = getOwnedSoccerClub(state);
  const player = league?.transferMarket.find((p) => p.id === playerId);
  if (!league || !club || !player) return { state, ok: false, message: 'Player unavailable.' };
  if (club.bankBalance < player.marketValue && state.bankBalance < player.marketValue) {
    return { state, ok: false, message: `Need ${fmt(player.marketValue)} transfer fee.` };
  }
  const useClub = club.bankBalance >= player.marketValue;
  return {
    state: {
      ...state,
      bankBalance: useClub ? state.bankBalance : state.bankBalance - player.marketValue,
      soccerLeague: {
        ...league,
        transferMarket: league.transferMarket.filter((p) => p.id !== playerId),
        clubs: league.clubs.map((c) =>
          c.playerOwned
            ? {
                ...c,
                bankBalance: useClub ? c.bankBalance - player.marketValue : c.bankBalance,
                squad: [...c.squad, player],
                fanMorale: clamp(c.fanMorale + (player.rating >= 75 ? 6 : 2)),
              }
            : c
        ),
        lowerDivisionClubs: league.lowerDivisionClubs.map((c) =>
          c.playerOwned
            ? {
                ...c,
                bankBalance: useClub ? c.bankBalance - player.marketValue : c.bankBalance,
                squad: [...c.squad, player],
                fanMorale: clamp(c.fanMorale + (player.rating >= 75 ? 6 : 2)),
              }
            : c
        ),
      },
    },
    ok: true,
    message: `Signed ${player.name} (${player.position}, OVR ${player.rating}) for ${fmt(player.marketValue)}!`,
  };
}

export function sellSoccerPlayer(
  state: GameState,
  playerId: string
): { state: GameState; ok: boolean; message: string } {
  const club = getOwnedSoccerClub(state);
  if (!club) return { state, ok: false, message: 'No owned club.' };
  if (club.squad.length <= 6) {
    return { state, ok: false, message: 'Must keep at least 6 squad players.' };
  }
  const player = club.squad.find((p) => p.id === playerId);
  if (!player) return { state, ok: false, message: 'Player not found.' };

  const salePrice = Math.round(player.marketValue * 0.92);
  return {
    state: updateOwnedClub(state, (c) => ({
      ...c,
      bankBalance: c.bankBalance + salePrice,
      squad: c.squad.filter((p) => p.id !== playerId),
      fanMorale: clamp(c.fanMorale - (player.rating >= 78 ? 5 : 1)),
    })),
    ok: true,
    message: `Sold ${player.name} for ${fmt(salePrice)} to club funds.`,
  };
}

// --- SPONSORSHIP ACTIONS ---
export function sponsorSoccerTeam(
  state: GameState,
  clubId: string,
  kind: TeamSponsorKind
): { state: GameState; ok: boolean; message: string } {
  const league = state.soccerLeague;
  const club = league?.clubs.find((c) => c.id === clubId);
  if (!league || !club) return { state, ok: false, message: 'Club not found.' };
  const existing = (state.teamSponsorships ?? []).some((s) => s.clubId === clubId);
  if (existing) return { state, ok: false, message: `Already sponsoring ${club.name}.` };

  const annualFee = getTeamSponsorAnnualFee(club, kind);
  if (state.bankBalance < annualFee) {
    return { state, ok: false, message: `Need ${fmt(annualFee)} to sponsor ${club.name}.` };
  }
  const activeComp = state.companies.find((c) => c.id === state.activeCompanyId) ?? state.companies[0];
  const rec: TeamSponsorshipRecord = {
    id: `ts_${clubId}_${Date.now()}`,
    clubId: club.id,
    clubName: club.name,
    kind,
    companyId: activeComp?.id,
    annualFee,
    startedYear: state.year,
  };

  return {
    state: {
      ...state,
      bankBalance: state.bankBalance - annualFee,
      teamSponsorships: [...(state.teamSponsorships ?? []), rec],
      logs: [
        mkLog(
          state.age,
          state.year,
          'finance',
          `Sponsored ${club.name} (${TEAM_SPONSOR_FEES[kind].label})`,
          `Committed ${fmt(annualFee)}/yr. Big profit payout if ${club.name} finishes Top 3 or wins the Premier League!`
        ),
        ...state.logs,
      ].slice(0, 80),
    },
    ok: true,
    message: `Signed ${TEAM_SPONSOR_FEES[kind].label} deal with ${club.name} (${fmt(annualFee)}/yr).`,
  };
}

export function sellSoccerClub(
  state: GameState
): { state: GameState; ok: boolean; message: string } {
  const club = getOwnedSoccerClub(state);
  if (!club) return { state, ok: false, message: 'You do not own a soccer club.' };
  const valuation = club.purchasePrice;
  const treasury = club.bankBalance;
  const totalPayout = valuation + Math.max(0, treasury);

  let cur = logBankTransaction(
    state,
    totalPayout,
    'inflow',
    'business',
    `Sold Club: ${club.name} (Valuation ${fmt(valuation)} + Treasury ${fmt(treasury)})`
  );

  const league = cur.soccerLeague;
  if (!league) return { state: cur, ok: true, message: `Sold ${club.name} for ${fmt(totalPayout)}!` };

  const updatedLeague = {
    ...league,
    clubs: league.clubs.map((c) => (c.id === club.id ? { ...c, playerOwned: false, bankBalance: 0 } : c)),
    lowerDivisionClubs: league.lowerDivisionClubs.map((c) => (c.id === club.id ? { ...c, playerOwned: false, bankBalance: 0 } : c)),
  };

  return {
    state: {
      ...cur,
      soccerLeague: updatedLeague,
      popularityScore: clamp((cur.popularityScore ?? 15) - 5),
      logs: [
        mkLog(
          cur.age,
          cur.year,
          'finance',
          `Sold Soccer Club: ${club.name} (+${fmt(totalPayout)})`,
          `Transferred club ownership. Credited valuation and club treasury to your bank account.`
        ),
        ...cur.logs,
      ].slice(0, 80),
    },
    ok: true,
    message: `Sold ${club.name} for ${fmt(totalPayout)}!`,
  };
}

export function withdrawFromClubTreasury(
  state: GameState,
  amount: number
): { state: GameState; ok: boolean; message: string } {
  const club = getOwnedSoccerClub(state);
  const amt = Math.max(0, Math.round(amount));
  if (!club || amt <= 0) return { state, ok: false, message: 'No owned club or invalid amount.' };
  if (club.bankBalance < amt) {
    return { state, ok: false, message: `Club treasury only has ${fmt(club.bankBalance)} available.` };
  }

  let cur = logBankTransaction(
    state,
    amt,
    'inflow',
    'business',
    `Club Treasury Withdrawal: ${club.name} (+${fmt(amt)})`
  );

  const updatedState = updateOwnedClub(cur, (c) => ({
    ...c,
    bankBalance: c.bankBalance - amt,
  }));

  return {
    state: {
      ...updatedState,
      logs: [
        mkLog(
          updatedState.age,
          updatedState.year,
          'finance',
          `Withdrew ${fmt(amt)} from ${club.name} Treasury`,
          `Transferred club treasury funds to personal bank account.`
        ),
        ...updatedState.logs,
      ].slice(0, 80),
    },
    ok: true,
    message: `Withdrew ${fmt(amt)} from ${club.name}'s treasury.`,
  };
}

export function donateToClubTreasury(
  state: GameState,
  amount: number
): { state: GameState; ok: boolean; message: string } {
  const club = getOwnedSoccerClub(state);
  const amt = Math.max(0, Math.round(amount));
  if (!club || amt <= 0) return { state, ok: false, message: 'No owned club or invalid amount.' };
  if (state.bankBalance < amt) {
    return { state, ok: false, message: `Insufficient personal cash for ${fmt(amt)}.` };
  }

  let cur = logBankTransaction(
    state,
    amt,
    'outflow',
    'business',
    `Club Treasury Donation: ${club.name} (-${fmt(amt)})`
  );

  const updatedState = updateOwnedClub(cur, (c) => ({
    ...c,
    bankBalance: c.bankBalance + amt,
  }));

  return {
    state: {
      ...updatedState,
      logs: [
        mkLog(
          updatedState.age,
          updatedState.year,
          'finance',
          `Donated ${fmt(amt)} to ${club.name} Treasury`,
          `Transferred personal bank funds into club treasury.`
        ),
        ...updatedState.logs,
      ].slice(0, 80),
    },
    ok: true,
    message: `Donated ${fmt(amt)} to ${club.name}'s treasury.`,
  };
}

export function cancelTeamSponsorship(state: GameState, sponsorId: string): GameState {
  return {
    ...state,
    teamSponsorships: (state.teamSponsorships ?? []).filter((s) => s.id !== sponsorId),
  };
}

export function cancelTeamSponsorshipWithFee(
  state: GameState,
  sponsorId: string
): { state: GameState; ok: boolean; message: string } {
  const rec = (state.teamSponsorships ?? []).find((s) => s.id === sponsorId);
  if (!rec) return { state, ok: false, message: 'Sponsorship contract not found.' };
  const exitFee = Math.round(rec.annualFee * 0.15);

  let cur = state;
  if (exitFee > 0 && state.bankBalance >= exitFee) {
    cur = logBankTransaction(
      state,
      exitFee,
      'outflow',
      'misc',
      `Team Sponsorship Exit Fee: ${rec.clubName} (-${fmt(exitFee)})`
    );
  } else if (exitFee > 0) {
    cur = { ...state, bankBalance: Math.max(0, state.bankBalance - exitFee) };
  }

  const nextSponsors = (cur.teamSponsorships ?? []).filter((s) => s.id !== sponsorId);
  return {
    state: {
      ...cur,
      teamSponsorships: nextSponsors,
      logs: [
        mkLog(
          cur.age,
          cur.year,
          'finance',
          `Cancelled Team Sponsorship: ${rec.clubName}`,
          `Terminated contract early (Early-exit fee: ${fmt(exitFee)}). Payouts stopped.`
        ),
        ...cur.logs,
      ].slice(0, 80),
    },
    ok: true,
    message: `Cancelled sponsorship with ${rec.clubName} (Fee: ${fmt(exitFee)}).`,
  };
}

export function cancelLeagueSponsorshipWithFee(
  state: GameState
): { state: GameState; ok: boolean; message: string } {
  const rec = state.leagueSponsorship;
  if (!rec) return { state, ok: false, message: 'Active league partnership not found.' };
  const exitFee = Math.round(rec.annualFee * 0.15);

  let cur = state;
  if (exitFee > 0 && state.bankBalance >= exitFee) {
    cur = logBankTransaction(
      state,
      exitFee,
      'outflow',
      'misc',
      `League Sponsorship Exit Fee: ${rec.tier} (-${fmt(exitFee)})`
    );
  } else if (exitFee > 0) {
    cur = { ...state, bankBalance: Math.max(0, state.bankBalance - exitFee) };
  }

  return {
    state: {
      ...cur,
      leagueSponsorship: null,
      logs: [
        mkLog(
          cur.age,
          cur.year,
          'victory',
          `Cancelled Official League Partnership (${rec.tier})`,
          `Terminated league partnership early (Fee: ${fmt(exitFee)}). Tender edge and perks removed.`
        ),
        ...cur.logs,
      ].slice(0, 80),
    },
    ok: true,
    message: `Cancelled league partnership (Fee: ${fmt(exitFee)}).`,
  };
}

export function signLeagueSponsorship(
  state: GameState,
  tier: LeagueSponsorshipTier
): { state: GameState; ok: boolean; message: string } {
  const spec = LEAGUE_SPONSOR_SPECS.find((s) => s.tier === tier);
  if (!spec) return { state, ok: false, message: 'Tier not found.' };
  if (state.bankBalance < spec.annualFee) {
    return { state, ok: false, message: `Need ${fmt(spec.annualFee)} for ${spec.label}.` };
  }
  const activeComp = state.companies.find((c) => c.id === state.activeCompanyId) ?? state.companies[0];
  const rec: LeagueSponsorshipRecord = {
    tier: spec.tier,
    companyId: activeComp?.id,
    annualFee: spec.annualFee,
    startedYear: state.year,
    tenderBonusPct: spec.tenderBonusPct,
    popularityBoost: spec.popularityBoost,
  };
  return {
    state: {
      ...state,
      bankBalance: state.bankBalance - spec.annualFee,
      leagueSponsorship: rec,
      popularityScore: clamp((state.popularityScore ?? 15) + Math.round(spec.popularityBoost * 0.6)),
      companies: activeComp
        ? state.companies.map((c) =>
            c.id === activeComp.id ? { ...c, reputation: clamp(c.reputation + 5) } : c
          )
        : state.companies,
      logs: [
        mkLog(
          state.age,
          state.year,
          'victory',
          `Official League ${spec.label} (-${fmt(spec.annualFee)})`,
          `Unlocks legal +${spec.tenderBonusPct}% honest tender win edge, ongoing private client surge & fame boost!`
        ),
        ...state.logs,
      ].slice(0, 80),
    },
    ok: true,
    message: `Now Official League ${spec.label}! (+${spec.tenderBonusPct}% legal tender edge & client surge)`,
  };
}

export function cancelLeagueSponsorship(state: GameState): GameState {
  return { ...state, leagueSponsorship: null };
}

// --- ANNUAL SEASON SIMULATION ---
export function runAnnualSoccerSeason(
  state: GameState,
  nextYear: number,
  nextAge: number,
  rng: SoccerRng = Math.random
): {
  soccerLeague: SoccerLeagueState;
  teamSponsorships: TeamSponsorshipRecord[];
  leagueSponsorship: LeagueSponsorshipRecord | null;
  cashDelta: number;
  popularityDelta: number;
  companyRepBoost: number;
  extraLogs: LifeLogEntry[];
  chronicleStory?: { headline: string; body: string; wasUpset: boolean };
} {
  const league = state.soccerLeague ?? createInitialSoccerLeague(nextYear, rng);
  let cashDelta = 0;
  let popularityDelta = 0;
  let companyRepBoost = 0;
  const extraLogs: LifeLogEntry[] = [];

  // Reset standings stats & simulate double round-robin (22 matches per team)
  const simClubs = league.clubs.map((c) => ({
    ...c,
    played: 0,
    won: 0,
    drawn: 0,
    lost: 0,
    goalsFor: 0,
    goalsAgainst: 0,
    points: 0,
    form: [] as Array<'W' | 'D' | 'L'>,
    squad: c.squad.map((p) => ({ ...p, goalsLastSeason: 0 })),
  }));

  for (let i = 0; i < simClubs.length; i++) {
    for (let j = i + 1; j < simClubs.length; j++) {
      const a = simClubs[i];
      const b = simClubs[j];
      for (let leg = 0; leg < 2; leg++) {
        const home = leg === 0 ? a : b;
        const away = leg === 0 ? b : a;
        const hPow = getClubSquadRating(home) + 3.5 + (rng() * 14 - 7);
        const aPow = getClubSquadRating(away) + (rng() * 14 - 7);
        const hGoals = Math.max(0, Math.round(1.3 + (hPow - aPow) * 0.065 + (rng() - 0.35) * 1.4));
        const aGoals = Math.max(0, Math.round(1.0 + (aPow - hPow) * 0.065 + (rng() - 0.35) * 1.4));
        home.played += 1;
        away.played += 1;
        home.goalsFor += hGoals;
        home.goalsAgainst += aGoals;
        away.goalsFor += aGoals;
        away.goalsAgainst += hGoals;
        if (hGoals > aGoals) {
          home.won += 1; home.points += 3; home.form.push('W');
          away.lost += 1; away.form.push('L');
        } else if (aGoals > hGoals) {
          away.won += 1; away.points += 3; away.form.push('W');
          home.lost += 1; home.form.push('L');
        } else {
          home.drawn += 1; home.points += 1; home.form.push('D');
          away.drawn += 1; away.points += 1; away.form.push('D');
        }
        // Assign goals to attackers/midfielders
        const hScorers = home.squad.filter((p) => p.position === 'FWD' || p.position === 'MID');
        const aScorers = away.squad.filter((p) => p.position === 'FWD' || p.position === 'MID');
        for (let g = 0; g < hGoals && hScorers.length > 0; g++) pick(hScorers, rng).goalsLastSeason += 1;
        for (let g = 0; g < aGoals && aScorers.length > 0; g++) pick(aScorers, rng).goalsLastSeason += 1;
      }
    }
  }

  const ranked = sortStandings(simClubs.map((c) => ({ ...c, form: c.form.slice(-5) })));
  const champion = ranked[0];
  const runnerUp = ranked[1];
  const thirdPlace = ranked[2];
  const relegated = ranked.slice(-2);

  // Top scorer across league
  let topScorerName = 'Tshepo Motsumi';
  let topScorerClub = champion.name;
  let topScorerGoals = 0;
  for (const club of ranked) {
    for (const p of club.squad) {
      if (p.goalsLastSeason > topScorerGoals) {
        topScorerGoals = p.goalsLastSeason;
        topScorerName = p.name;
        topScorerClub = club.name;
      }
    }
  }

  // Update finances, player aging, morale & risk checks for every club
  const updatedClubs = ranked.map((club, idx) => {
    const pos = idx + 1;
    const ticketMult = club.ticketTier === 'cheap' ? 0.8 : club.ticketTier === 'premium' ? 1.32 : 1;
    const boycottPenalty = club.fanMorale < 35 ? 0.52 : club.ticketTier === 'premium' && pos > 6 ? 0.78 : 1;
    const matchdayRev = Math.round(
      club.stadiumCapacity * (0.45 + club.fanMorale * 0.004) * 14 * ticketMult * boycottPenalty
    );
    const tvPrize = Math.round(Math.max(45000, 420000 - idx * 32000) + (pos === 1 ? 180000 : 0));
    const merchRev = Math.round((club.prestige * 900 + club.fanMorale * 350) * (pos <= 3 ? 1.35 : 1));
    const wageBill = getClubAnnualWageBill(club);
    const upkeep = club.stadiumUpkeep;
    const netProfit = matchdayRev + tvPrize + merchRev - wageBill - upkeep;
    const nextBank = club.bankBalance + netProfit;

    let nextFanMorale = clamp(club.fanMorale + (pos <= 3 ? 8 : pos >= 11 ? -10 : 0) + (club.stadiumCondition < 40 ? -12 : 0));
    const nextCondition = Math.max(25, club.stadiumCondition - 8);
    let nextSquad = club.squad.map((p) => {
      const growth = p.age <= 24 ? 1 : p.age >= 31 ? -1 : 0;
      return {
        ...p,
        age: p.age + 1,
        rating: clamp(p.rating + growth, 46, 97),
        morale: clamp(p.morale + (club.wageBudgetCut ? -8 : pos <= 4 ? 5 : -2)),
      };
    });

    // Owned club risks: low morale forced transfer & bankruptcy warning
    if (club.playerOwned) {
      if (nextBank < -120000) {
        extraLogs.push(
          mkLog(
            nextAge,
            nextYear,
            'crisis',
            `Club Financial Crisis: ${club.name} (${fmt(nextBank)})`,
            'Deep club losses risk forced sale & fan boycotts. Inject cash, cut high wages, or sell a star player!'
          )
        );
        nextFanMorale = clamp(nextFanMorale - 15);
      }
      const mutiny = nextSquad.find((p) => p.morale <= 26);
      if (mutiny && nextSquad.length > 6) {
        nextSquad = nextSquad.filter((p) => p.id !== mutiny.id);
        extraLogs.push(
          mkLog(
            nextAge,
            nextYear,
            'scandal',
            `${mutiny.name} Forced Transfer Out of ${club.name}!`,
            'Low wages and morale pushed the star player to walk out on a discounted transfer.'
          )
        );
      }
      if (pos === 1) {
        popularityDelta += 14;
        extraLogs.push(
          mkLog(
            nextAge,
            nextYear,
            'victory',
            `CHAMPIONS! ${club.name} Won the Premier League!`,
            `Prize & TV money ${fmt(tvPrize)} banked! Your popularity surged (+14).`
          )
        );
      } else {
        extraLogs.push(
          mkLog(
            nextAge,
            nextYear,
            'finance',
            `${club.name} Finished #${pos} (${netProfit >= 0 ? '+' : ''}${fmt(netProfit)})`,
            `Matchday ${fmt(matchdayRev)} · TV/Prize ${fmt(tvPrize)} · Wages ${fmt(wageBill)}.`
          )
        );
      }
    }

    return {
      ...club,
      bankBalance: nextBank,
      stadiumCondition: nextCondition,
      fanMorale: nextFanMorale,
      squad: nextSquad,
      lastMatchdayRevenue: matchdayRev,
      lastTvPrizeMoney: tvPrize,
      lastMerchRevenue: merchRev,
      lastWageBill: wageBill,
      lastNetProfit: netProfit,
      leagueTitles: pos === 1 ? club.leagueTitles + 1 : club.leagueTitles,
    };
  });

  // Check player-owned lower-division promotion!
  let finalClubs = updatedClubs;
  let finalLower = league.lowerDivisionClubs.map((c) => {
    if (!c.playerOwned) return c;
    const avg = getClubSquadRating(c);
    const promoted = avg >= 64 || rng() < 0.35;
    if (promoted) {
      extraLogs.push(
        mkLog(
          nextAge,
          nextYear,
          'victory',
          `PROMOTED! ${c.name} Earned Premier League Spot!`,
          `Your lower-division club climbed up into the Botswana Premier League for ${nextYear}!`
        )
      );
      popularityDelta += 10;
    }
    return promoted ? { ...c, division: 'premier' as const, prestige: 58 } : c;
  });

  const promotedClub = finalLower.find((c) => c.playerOwned && c.division === 'premier');
  if (promotedClub) {
    const dropped = finalClubs[finalClubs.length - 1];
    finalClubs = [...finalClubs.slice(0, -1), promotedClub];
    finalLower = [
      ...finalLower.filter((c) => c.id !== promotedClub.id),
      { ...dropped, division: 'lower' as const, playerOwned: false },
    ];
  }

  // Team Sponsorship payouts (Big bonus on Championship / Top 3!)
  const nextTeamSponsors: TeamSponsorshipRecord[] = [];
  for (const sp of state.teamSponsorships ?? []) {
    const pos = finalClubs.findIndex((c) => c.id === sp.clubId) + 1;
    let payout = 0;
    if (pos === 1) {
      payout = Math.round(sp.annualFee * 2.8);
      companyRepBoost += 10;
      popularityDelta += 6;
      extraLogs.push(
        mkLog(
          nextAge,
          nextYear,
          'victory',
          `JACKPOT SPONSORSHIP: ${sp.clubName} Won the League (+${fmt(payout)})`,
          `Championship bonus paid out! +10 Company Reputation & surge of new private customers.`
        )
      );
    } else if (pos === 2 || pos === 3) {
      payout = Math.round(sp.annualFee * 1.65);
      companyRepBoost += 5;
      extraLogs.push(
        mkLog(
          nextAge,
          nextYear,
          'finance',
          `Top-3 Sponsor Bonus: ${sp.clubName} Finished #${pos} (+${fmt(payout)})`,
          `Strong season returned profit and +5 Company Reputation.`
        )
      );
    } else if (pos >= 11 || pos === 0) {
      payout = Math.round(sp.annualFee * 0.2);
      extraLogs.push(
        mkLog(
          nextAge,
          nextYear,
          'finance',
          `Weak Sponsor Return: ${sp.clubName} Finished #${pos || 12} (+${fmt(payout)})`,
          'Relegation-zone campaign delivered minimal brand return.'
        )
      );
    } else {
      payout = Math.round(sp.annualFee * 0.75);
    }
    cashDelta += payout;
    // Only auto-renew if player can afford fee after payout
    if (state.bankBalance + cashDelta >= sp.annualFee) {
      cashDelta -= sp.annualFee;
      nextTeamSponsors.push({ ...sp, lastPayout: payout });
    }
  }

  // Official League Sponsorship annual renewal & fame boost
  let nextLeagueSponsor = state.leagueSponsorship ?? null;
  if (nextLeagueSponsor) {
    popularityDelta += nextLeagueSponsor.popularityBoost;
    companyRepBoost += 4;
    if (state.bankBalance + cashDelta >= nextLeagueSponsor.annualFee) {
      cashDelta -= nextLeagueSponsor.annualFee;
    } else {
      extraLogs.push(
        mkLog(
          nextAge,
          nextYear,
          'finance',
          `Official League Sponsorship Lapsed`,
          `Insufficient cash to renew annual ${nextLeagueSponsor.tier} league partnership.`
        )
      );
      nextLeagueSponsor = null;
    }
  }

  const wasUpset = champion.prestige < 72 || champion.playerOwned;
  const summary: SoccerSeasonSummary = {
    year: nextYear,
    championId: champion.id,
    championName: champion.name,
    runnerUpName: runnerUp.name,
    thirdPlaceName: thirdPlace.name,
    relegatedNames: relegated.map((c) => c.name),
    topScorerName,
    topScorerClub,
    topScorerGoals,
    titleRaceHeadline: wasUpset
      ? `STUNNER: ${champion.name} Shock Giants to Lift ${nextYear} Premier League!`
      : `${champion.name} Edge ${runnerUp.name} to Claim ${nextYear} Title`,
    wasUpset,
  };

  return {
    soccerLeague: {
      seasonYear: nextYear,
      clubs: finalClubs,
      lowerDivisionClubs: finalLower,
      transferMarket: generateTransferMarket(rng),
      coachMarket: generateCoachMarket(rng),
      lastSeasonSummary: summary,
      history: [summary, ...league.history].slice(0, 12),
    },
    teamSponsorships: nextTeamSponsors,
    leagueSponsorship: nextLeagueSponsor,
    cashDelta,
    popularityDelta,
    companyRepBoost,
    extraLogs,
    chronicleStory: {
      headline: summary.titleRaceHeadline,
      body: `${champion.name} finished top on ${champion.points} pts ahead of ${runnerUp.name} (${runnerUp.points} pts). ${topScorerName} (${topScorerClub}) won the Golden Boot with ${topScorerGoals} goals.`,
      wasUpset,
    },
  };
}

export function publishTitleStoryIfNotable(
  state: GameState,
  story: { headline: string; body: string; wasUpset: boolean }
): GameState {
  if (!story.wasUpset && !getOwnedSoccerClub(state)) return state;
  return maybePublishPlayerStory(state, {
    section: 'milestone',
    kicker: 'Premier League',
    headline: story.headline,
    body: story.body,
    alwaysPublish: true,
  }).state;
}
