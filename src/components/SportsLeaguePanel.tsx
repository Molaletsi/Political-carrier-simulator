import { useState } from 'react';
import {
  LEAGUE_SPONSOR_SPECS,
  TEAM_SPONSOR_FEES,
  buySoccerClub,
  buySoccerPlayer,
  cancelLeagueSponsorshipWithFee,
  cancelTeamSponsorshipWithFee,
  createInitialSoccerLeague,
  donateToClubTreasury,
  foundLowerDivisionClub,
  getClubAnnualWageBill,
  getClubSquadRating,
  getLeagueSponsorTenderBonus,
  getOwnedSoccerClub,
  getTeamSponsorAnnualFee,
  hireClubCoach,
  injectCashIntoClub,
  repairClubStadium,
  sellSoccerClub,
  sellSoccerPlayer,
  setClubTicketTier,
  signLeagueSponsorship,
  sortStandings,
  sponsorSoccerTeam,
  toggleClubWageCut,
  withdrawFromClubTreasury,
} from '../game/engine';
import type {
  ClubTicketTier,
  GameState,
  LeagueSponsorshipTier,
  TeamSponsorKind,
} from '../types/game';
import {
  Award,
  CheckCircle2,
  Coins,
  Handshake,
  Shield,
  TrendingUp,
  Trophy,
  Users,
  Wrench,
} from 'lucide-react';

interface SportsLeaguePanelProps {
  state: GameState;
  onUpdateState: (next: GameState) => void;
  onClose?: () => void;
}

type SportsTab = 'table' | 'club' | 'team_sponsor' | 'league_sponsor';

function fmt(n: number): string {
  const sign = n < 0 ? '-' : '';
  return `${sign}P${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
}

export function SportsLeaguePanel({
  state,
  onUpdateState,
  onClose,
}: SportsLeaguePanelProps) {
  const [subTab, setSubTab] = useState<SportsTab>('table');
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [foundName, setFoundName] = useState('');
  const [foundCity, setFoundCity] = useState(state.homeVillage || 'Gaborone');
  const [sponsorKind, setSponsorKind] = useState<TeamSponsorKind>('shirt');
  const [injectAmount, setInjectAmount] = useState(50000);

  const league = state.soccerLeague ?? createInitialSoccerLeague(state.year);
  const standings = sortStandings(league.clubs);
  const ownedClub = getOwnedSoccerClub({ ...state, soccerLeague: league });
  const leagueSponsor = state.leagueSponsorship ?? null;
  const teamSponsors = state.teamSponsorships ?? [];
  const tenderEdgePct = getLeagueSponsorTenderBonus(state);

  const applyResult = (res: { state: GameState; ok: boolean; message: string }) => {
    setNotice({ ok: res.ok, text: res.message });
    if (res.ok) onUpdateState(res.state);
  };

  return (
    <div className="space-y-3">
      {/* Header Banner */}
      <div className="rounded-xl bg-[#15803D] p-3.5 text-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#FACC15] text-stone-900">
              <Trophy className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-black tracking-tight sm:text-base">
                Botswana Premier League
              </h2>
              <p className="text-[11px] font-medium text-emerald-100">
                Season {league.seasonYear} · 12 Clubs · Cash {fmt(state.bankBalance)}
              </p>
            </div>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-white/15 px-2.5 py-1 text-xs font-bold text-white hover:bg-white/25"
            >
              Back
            </button>
          )}
        </div>

        {(leagueSponsor || ownedClub || tenderEdgePct > 0) && (
          <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px] font-bold">
            {ownedClub && (
              <span className="rounded-md bg-white/15 px-2 py-0.5 text-[#FACC15]">
                Owner: {ownedClub.name} ({ownedClub.division === 'premier' ? 'Premier' : 'Lower Div'})
              </span>
            )}
            {leagueSponsor && (
              <span className="rounded-md bg-[#FACC15] px-2 py-0.5 text-stone-900">
                Official {leagueSponsor.tier.toUpperCase()} Sponsor · +{tenderEdgePct}% Legal Tender Edge
              </span>
            )}
          </div>
        )}
      </div>

      {notice && (
        <div
          className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs font-semibold ${
            notice.ok
              ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
              : 'border-amber-300 bg-amber-50 text-amber-900'
          }`}
        >
          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{notice.text}</span>
        </div>
      )}

      {/* Sub-navigation */}
      <div className="grid grid-cols-2 gap-1.5">
        {(
          [
            { id: 'table', label: 'League Table', icon: Trophy },
            { id: 'club', label: ownedClub ? 'My Club' : 'Buy / Found', icon: Shield },
            { id: 'team_sponsor', label: 'Team Sponsor', icon: Handshake },
            { id: 'league_sponsor', label: 'League Sponsor', icon: Award },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-xs font-extrabold transition ${
                active
                  ? 'border-[#15803D] bg-[#15803D] text-white shadow-sm'
                  : 'border-stone-200 bg-white text-stone-700 hover:border-emerald-400'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. LEAGUE TABLE */}
      {subTab === 'table' && (
        <div className="space-y-3">
          {league.lastSeasonSummary && (
            <div className="rounded-xl border border-amber-300 bg-amber-50/70 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] font-black uppercase tracking-wider text-amber-800">
                    {league.lastSeasonSummary.year} Season Recap
                  </div>
                  <div className="text-sm font-black text-stone-900">
                    {league.lastSeasonSummary.titleRaceHeadline}
                  </div>
                </div>
                <span className="rounded-md bg-[#FACC15] px-2 py-0.5 text-[11px] font-black text-stone-900">
                  Champion: {league.lastSeasonSummary.championName}
                </span>
              </div>
              <div className="mt-2 grid grid-cols-1 gap-1.5 text-[11px] text-stone-700 sm:grid-cols-3">
                <div>
                  <strong>Golden Boot:</strong> {league.lastSeasonSummary.topScorerName} (
                  {league.lastSeasonSummary.topScorerClub}, {league.lastSeasonSummary.topScorerGoals}g)
                </div>
                <div>
                  <strong>Runner-Up:</strong> {league.lastSeasonSummary.runnerUpName}
                </div>
                <div>
                  <strong>Relegation Zone:</strong>{' '}
                  {league.lastSeasonSummary.relegatedNames.join(', ')}
                </div>
              </div>
            </div>
          )}

          <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
            <table className="w-full min-w-[460px] text-left text-xs">
              <thead className="border-b border-stone-200 bg-stone-50 text-[10px] font-black uppercase tracking-wide text-stone-500">
                <tr>
                  <th className="px-2.5 py-2">#</th>
                  <th className="px-2 py-2">Club</th>
                  <th className="px-1.5 py-2 text-center">P</th>
                  <th className="px-1.5 py-2 text-center">W</th>
                  <th className="px-1.5 py-2 text-center">D</th>
                  <th className="px-1.5 py-2 text-center">L</th>
                  <th className="px-1.5 py-2 text-center">GD</th>
                  <th className="px-2 py-2 text-center">Pts</th>
                  <th className="px-2 py-2 text-right">Form</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {standings.map((club, idx) => {
                  const pos = idx + 1;
                  const gd = club.goalsFor - club.goalsAgainst;
                  const isSponsored = teamSponsors.some((s) => s.clubId === club.id);
                  return (
                    <tr
                      key={club.id}
                      className={
                        club.playerOwned
                          ? 'bg-emerald-50/80 font-bold'
                          : pos <= 3
                          ? 'bg-amber-50/25'
                          : pos >= 11
                          ? 'bg-red-50/35'
                          : ''
                      }
                    >
                      <td className="px-2.5 py-2 font-black text-stone-600">{pos}</td>
                      <td className="px-2 py-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-bold text-stone-900">{club.name}</span>
                          {club.playerOwned && (
                            <span className="rounded bg-[#15803D] px-1.5 py-0.5 text-[9px] font-black text-white">
                              YOURS
                            </span>
                          )}
                          {isSponsored && (
                            <span className="rounded bg-[#FACC15] px-1.5 py-0.5 text-[9px] font-black text-stone-900">
                              SPONSOR
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-stone-500">
                          {club.city} · OVR {getClubSquadRating(club)}
                        </div>
                      </td>
                      <td className="px-1.5 py-2 text-center text-stone-600">{club.played}</td>
                      <td className="px-1.5 py-2 text-center text-stone-600">{club.won}</td>
                      <td className="px-1.5 py-2 text-center text-stone-600">{club.drawn}</td>
                      <td className="px-1.5 py-2 text-center text-stone-600">{club.lost}</td>
                      <td className="px-1.5 py-2 text-center text-stone-600">
                        {gd >= 0 ? `+${gd}` : gd}
                      </td>
                      <td className="px-2 py-2 text-center font-black text-stone-900">
                        {club.points}
                      </td>
                      <td className="px-2 py-2 text-right">
                        <div className="inline-flex gap-0.5">
                          {club.form.slice(-5).map((r, i) => (
                            <span
                              key={`${club.id}_f_${i}`}
                              className={`inline-flex h-4 w-4 items-center justify-center rounded text-[9px] font-black ${
                                r === 'W'
                                  ? 'bg-[#15803D] text-white'
                                  : r === 'D'
                                  ? 'bg-stone-300 text-stone-800'
                                  : 'bg-red-500 text-white'
                              }`}
                            >
                              {r}
                            </span>
                          ))}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-stone-500">
            Advance the year to simulate all 22 fixtures per club. Top 3 earn title-race prestige;
            bottom 2 risk relegation.
          </p>
        </div>
      )}

      {/* 2. MY CLUB / BUY OR FOUND */}
      {subTab === 'club' && !ownedClub && (
        <div className="space-y-3">
          {/* Found Lower-Division Club */}
          <div className="rounded-xl border border-emerald-200 bg-white p-3.5">
            <h3 className="text-sm font-black text-stone-900">
              Found a New Lower-Division Club (P180,000)
            </h3>
            <p className="mt-0.5 text-xs text-stone-600">
              Launch from scratch and climb into the Botswana Premier League via promotion!
            </p>
            <div className="mt-2.5 grid grid-cols-1 gap-2">
              <input
                type="text"
                placeholder="Club name (e.g. Serowe Legends)"
                value={foundName}
                onChange={(e) => setFoundName(e.target.value)}
                className="rounded-lg border border-stone-300 px-2.5 py-2 text-xs font-medium text-stone-900 focus:border-[#15803D] focus:outline-none"
              />
              <input
                type="text"
                placeholder="Home town"
                value={foundCity}
                onChange={(e) => setFoundCity(e.target.value)}
                className="rounded-lg border border-stone-300 px-2.5 py-2 text-xs font-medium text-stone-900 focus:border-[#15803D] focus:outline-none"
              />
              <button
                type="button"
                disabled={state.bankBalance < 180000}
                onClick={() =>
                  applyResult(
                    foundLowerDivisionClub(
                      state,
                      foundName || `${state.playerName.split(' ')[0]} FC`,
                      foundCity || state.homeVillage || 'Gaborone'
                    )
                  )
                }
                className="rounded-lg bg-[#15803D] px-3 py-2 text-xs font-black text-white hover:bg-emerald-800 disabled:opacity-45"
              >
                Found Club · P180,000
              </button>
            </div>
          </div>

          {/* Buy Existing Premier League Club */}
          <div className="space-y-2">
            <h3 className="text-xs font-black uppercase tracking-wider text-stone-600">
              Buy an Existing Premier League Club
            </h3>
            <div className="grid grid-cols-1 gap-2">
              {standings.map((club) => (
                <div
                  key={club.id}
                  className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-3"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-black text-stone-900">{club.name}</div>
                        <div className="text-[11px] text-stone-500">
                          {club.city} · {club.city} Arena ({club.stadiumCapacity.toLocaleString()})
                        </div>
                      </div>
                      <span className="rounded bg-stone-100 px-1.5 py-0.5 text-[10px] font-black text-stone-700">
                        OVR {getClubSquadRating(club)}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-stone-600">
                      <span>Prestige: {club.prestige}</span>
                      <span>·</span>
                      <span>Titles: {club.leagueTitles}</span>
                      <span>·</span>
                      <span>Wages: {fmt(getClubAnnualWageBill(club))}/yr</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={state.bankBalance < club.purchasePrice}
                    onClick={() => applyResult(buySoccerClub(state, club.id))}
                    className="mt-2.5 w-full rounded-lg bg-[#15803D] px-3 py-1.5 text-xs font-black text-white hover:bg-emerald-800 disabled:opacity-45"
                  >
                    Buy Club · {fmt(club.purchasePrice)}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {subTab === 'club' && ownedClub && (
        <div className="space-y-3">
          {/* Finances Dashboard */}
          <div className="rounded-xl border border-emerald-200 bg-white p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-black text-stone-900">{ownedClub.name}</h3>
                <p className="text-[11px] text-stone-500">
                  {ownedClub.division === 'premier' ? 'Premier League' : 'Lower Division'} ·{' '}
                  {ownedClub.city} Arena · Squad OVR {getClubSquadRating(ownedClub)}
                </p>
              </div>
              <div
                className={`rounded-lg px-2.5 py-1 text-xs font-black ${
                  ownedClub.bankBalance >= 0
                    ? 'bg-emerald-50 text-[#15803D]'
                    : 'bg-red-50 text-red-700'
                }`}
              >
                Club Bank: {fmt(ownedClub.bankBalance)}
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
              <div className="rounded-lg bg-stone-50 p-2">
                <div className="text-[10px] font-bold text-stone-500">Matchday Rev</div>
                <div className="font-black text-stone-900">
                  {fmt(ownedClub.lastMatchdayRevenue)}
                </div>
              </div>
              <div className="rounded-lg bg-stone-50 p-2">
                <div className="text-[10px] font-bold text-stone-500">TV &amp; Prize</div>
                <div className="font-black text-stone-900">{fmt(ownedClub.lastTvPrizeMoney)}</div>
              </div>
              <div className="rounded-lg bg-stone-50 p-2">
                <div className="text-[10px] font-bold text-stone-500">Annual Wages</div>
                <div className="font-black text-red-700">
                  -{fmt(getClubAnnualWageBill(ownedClub))}
                </div>
              </div>
              <div className="rounded-lg bg-stone-50 p-2">
                <div className="text-[10px] font-bold text-stone-500">Fan Morale</div>
                <div className="font-black text-stone-900">{ownedClub.fanMorale}%</div>
              </div>
            </div>

            {/* Club Controls */}
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-stone-100 pt-3">
              <div className="flex items-center gap-1">
                <span className="text-[11px] font-bold text-stone-600">Tickets:</span>
                {(['cheap', 'fair', 'premium'] as ClubTicketTier[]).map((tier) => (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => onUpdateState(setClubTicketTier(state, tier))}
                    className={`rounded px-2 py-1 text-[11px] font-bold capitalize ${
                      ownedClub.ticketTier === tier
                        ? 'bg-[#15803D] text-white'
                        : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                    }`}
                  >
                    {tier}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => onUpdateState(toggleClubWageCut(state))}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                  ownedClub.wageBudgetCut
                    ? 'bg-red-600 text-white'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                }`}
              >
                {ownedClub.wageBudgetCut ? 'Wage Cut: ON (-15%)' : 'Wage Cut: OFF'}
              </button>
              <button
                type="button"
                onClick={() => applyResult(repairClubStadium(state))}
                className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-900 hover:bg-amber-200"
              >
                <Wrench className="h-3 w-3" /> Repair Stadium ({ownedClub.stadiumCondition}%)
              </button>
              <div className="flex items-center gap-1">
                <select
                  value={injectAmount}
                  onChange={(e) => setInjectAmount(Number(e.target.value))}
                  className="rounded border border-stone-300 bg-white px-2 py-1 text-[11px] font-bold"
                >
                  <option value={25000}>P25,000</option>
                  <option value={50000}>P50,000</option>
                  <option value={100000}>P100,000</option>
                  <option value={250000}>P250,000</option>
                </select>
                <button
                  type="button"
                  disabled={state.bankBalance < injectAmount}
                  onClick={() => applyResult(injectCashIntoClub(state, injectAmount))}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#15803D] px-2.5 py-1 text-[11px] font-bold text-white disabled:opacity-45"
                >
                  <Coins className="h-3 w-3" /> Inject Cash
                </button>
              </div>
            </div>

            {/* Club Treasury Access & Sell Club Controls */}
            <div className="mt-2.5 grid grid-cols-1 gap-2 border-t border-stone-100 pt-2.5 sm:grid-cols-3">
              <button
                type="button"
                disabled={ownedClub.bankBalance <= 0}
                onClick={() => applyResult(withdrawFromClubTreasury(state, injectAmount))}
                className="rounded-lg bg-emerald-100 px-2.5 py-1.5 text-[11px] font-bold text-[#15803D] hover:bg-emerald-200 disabled:opacity-45"
              >
                Withdraw Treasury ({fmt(injectAmount)})
              </button>
              <button
                type="button"
                disabled={state.bankBalance < injectAmount}
                onClick={() => applyResult(donateToClubTreasury(state, injectAmount))}
                className="rounded-lg bg-stone-100 px-2.5 py-1.5 text-[11px] font-bold text-stone-700 hover:bg-stone-200 disabled:opacity-45"
              >
                Donate to Club ({fmt(injectAmount)})
              </button>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm(`Are you sure you want to sell ${ownedClub.name}? You will receive valuation (${fmt(ownedClub.purchasePrice)}) plus club treasury (${fmt(ownedClub.bankBalance)}).`)) {
                    applyResult(sellSoccerClub(state));
                  }
                }}
                className="rounded-lg bg-red-600 px-3 py-1.5 text-[11px] font-black text-white hover:bg-red-700"
              >
                Sell Club ({fmt(ownedClub.purchasePrice + ownedClub.bankBalance)})
              </button>
            </div>
          </div>

          {/* Coach Hiring */}
          <div className="rounded-xl border border-stone-200 bg-white p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-xs font-black uppercase tracking-wider text-stone-700">
                Head Coach
              </h4>
              <span className="text-xs font-bold text-[#15803D]">
                Current: {ownedClub.coach.name} ({ownedClub.coach.style} · {ownedClub.coach.rating} OVR ·{' '}
                {fmt(ownedClub.coach.annualWage)}/yr)
              </span>
            </div>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {league.coachMarket.map((coach) => (
                <div
                  key={coach.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-stone-200 bg-stone-50 p-2"
                >
                  <div>
                    <div className="text-xs font-black text-stone-900">{coach.name}</div>
                    <div className="text-[10px] text-stone-600">
                      {coach.style} · {coach.rating} OVR · {fmt(coach.annualWage)}/yr
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => applyResult(hireClubCoach(state, coach.id))}
                    className="rounded bg-[#15803D] px-2 py-1 text-[11px] font-bold text-white hover:bg-emerald-800"
                  >
                    Hire ({fmt(Math.round(coach.annualWage * 0.25))})
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Squad & Transfer Market */}
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <div className="rounded-xl border border-stone-200 bg-white p-3.5">
              <h4 className="mb-2 flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-stone-700">
                <Users className="h-3.5 w-3.5" /> Your Squad ({ownedClub.squad.length})
              </h4>
              <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
                {ownedClub.squad.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-stone-100 bg-stone-50 px-2.5 py-1.5 text-xs"
                  >
                    <div>
                      <span className="mr-1.5 rounded bg-stone-200 px-1 py-0.5 text-[9px] font-black text-stone-700">
                        {p.position}
                      </span>
                      <span className="font-bold text-stone-900">{p.name}</span>
                      <span className="ml-1.5 text-[10px] text-stone-500">
                        {p.age}y · {p.rating} OVR · {p.goalsLastSeason}g
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => applyResult(sellSoccerPlayer(state, p.id))}
                      className="rounded border border-stone-300 bg-white px-2 py-0.5 text-[10px] font-bold text-stone-700 hover:bg-stone-100"
                    >
                      Sell {fmt(Math.round(p.marketValue * 0.9))}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-stone-200 bg-white p-3.5">
              <h4 className="mb-2 flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-stone-700">
                <TrendingUp className="h-3.5 w-3.5" /> Transfer Market
              </h4>
              <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
                {league.transferMarket.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-stone-100 bg-stone-50 px-2.5 py-1.5 text-xs"
                  >
                    <div>
                      <span className="mr-1.5 rounded bg-emerald-100 px-1 py-0.5 text-[9px] font-black text-[#15803D]">
                        {p.position}
                      </span>
                      <span className="font-bold text-stone-900">{p.name}</span>
                      <span className="ml-1.5 text-[10px] text-stone-500">
                        {p.age}y · {p.rating} OVR · {fmt(p.annualWage)}/yr
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => applyResult(buySoccerPlayer(state, p.id))}
                      className="rounded bg-[#15803D] px-2 py-0.5 text-[10px] font-bold text-white hover:bg-emerald-800"
                    >
                      Buy {fmt(p.marketValue)}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. TEAM SPONSORSHIP */}
      {subTab === 'team_sponsor' && (
        <div className="space-y-3">
          <div className="rounded-xl border border-stone-200 bg-white p-3">
            <div className="text-xs font-black text-stone-900">Choose Sponsorship Package</div>
            <p className="text-[11px] text-stone-600">
              Title winners pay out <strong>2.8×</strong> your annual fee + big Company Reputation &amp;
              private client growth. Relegation-zone teams return minimal value.
            </p>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {(['kit', 'shirt', 'stadium'] as TeamSponsorKind[]).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() => setSponsorKind(kind)}
                  className={`rounded-lg border px-2 py-1.5 text-left text-xs ${
                    sponsorKind === kind
                      ? 'border-[#15803D] bg-emerald-50 font-black text-[#15803D]'
                      : 'border-stone-200 bg-white font-semibold text-stone-700'
                  }`}
                >
                  <div>{TEAM_SPONSOR_FEES[kind].label}</div>
                  <div className="text-[10px] font-normal text-stone-500">
                    {TEAM_SPONSOR_FEES[kind].desc}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {standings.map((club) => {
              const fee = getTeamSponsorAnnualFee(club, sponsorKind);
              const active = teamSponsors.find((s) => s.clubId === club.id);
              return (
                <div
                  key={club.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-stone-200 bg-white p-3"
                >
                  <div>
                    <div className="text-xs font-black text-stone-900">{club.name}</div>
                    <div className="text-[10px] text-stone-500">
                      {club.city} · OVR {getClubSquadRating(club)} · Prestige {club.prestige}
                    </div>
                    {active && (
                      <div className="mt-1 text-[10px] font-bold text-[#15803D]">
                        Active: {TEAM_SPONSOR_FEES[active.kind].label} ({fmt(active.annualFee)}/yr)
                      </div>
                    )}
                  </div>
                  {active ? (
                    <button
                      type="button"
                      onClick={() => applyResult(cancelTeamSponsorshipWithFee(state, active.id))}
                      className="rounded-lg border border-red-300 bg-red-50 px-2.5 py-1.5 text-[11px] font-bold text-red-700"
                    >
                      Cancel (15% Fee)
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={state.bankBalance < fee}
                      onClick={() => applyResult(sponsorSoccerTeam(state, club.id, sponsorKind))}
                      className="rounded-lg bg-[#15803D] px-2.5 py-1.5 text-[11px] font-black text-white hover:bg-emerald-800 disabled:opacity-45"
                    >
                      Sponsor · {fmt(fee)}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. OFFICIAL LEAGUE SPONSORSHIP */}
      {subTab === 'league_sponsor' && (
        <div className="space-y-3">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
            <h3 className="text-sm font-black text-stone-900">
              Official Premier League Sponsorship (100% Legal Civic Edge)
            </h3>
            <p className="mt-0.5 text-xs text-stone-700">
              Legitimately boosts <strong>private customer inquiries</strong>,{' '}
              <strong>national fame &amp; popularity</strong>, and gives a{' '}
              <strong>zero-DCEC-risk boost to honest tender win odds</strong>.
            </p>
            {leagueSponsor && (
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 text-xs">
                <span className="font-bold text-[#15803D]">
                  Active Tier: {leagueSponsor.tier.toUpperCase()} (+{leagueSponsor.tenderBonusPct}%
                  Honest Tender Edge)
                </span>
                <button
                  type="button"
                  onClick={() => applyResult(cancelLeagueSponsorshipWithFee(state))}
                  className="rounded border border-red-300 bg-red-50 px-2 py-0.5 text-[11px] font-bold text-red-700"
                >
                  Cancel Deal (15% Fee)
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-2.5">
            {LEAGUE_SPONSOR_SPECS.map((spec) => {
              const isCurrent = leagueSponsor?.tier === spec.tier;
              return (
                <div
                  key={spec.tier}
                  className={`flex flex-col justify-between rounded-xl border p-3.5 ${
                    isCurrent
                      ? 'border-[#15803D] bg-emerald-50/50 shadow-sm'
                      : 'border-stone-200 bg-white'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <div className="text-sm font-black text-stone-900">{spec.label}</div>
                      {isCurrent && (
                        <span className="rounded bg-[#15803D] px-1.5 py-0.5 text-[9px] font-black text-white">
                          ACTIVE
                        </span>
                      )}
                    </div>
                    <div className="mt-1 text-lg font-black text-[#15803D]">
                      {fmt(spec.annualFee)}
                      <span className="text-xs font-semibold text-stone-500">/yr</span>
                    </div>
                    <p className="mt-1.5 text-[11px] text-stone-600">{spec.description}</p>
                    <ul className="mt-2.5 space-y-1 text-[11px] font-bold text-stone-800">
                      <li>• +{spec.tenderBonusPct}% legal tender win chance</li>
                      <li>• +{spec.popularityBoost} national fame / yr</li>
                      <li>• +{spec.privateJobBonus} bonus private leads / yr</li>
                    </ul>
                  </div>
                  <button
                    type="button"
                    disabled={isCurrent || state.bankBalance < spec.annualFee}
                    onClick={() =>
                      applyResult(signLeagueSponsorship(state, spec.tier as LeagueSponsorshipTier))
                    }
                    className="mt-3 w-full rounded-lg bg-[#15803D] px-3 py-2 text-xs font-black text-white hover:bg-emerald-800 disabled:opacity-45"
                  >
                    {isCurrent ? 'Current Partnership' : `Sign ${spec.label}`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
