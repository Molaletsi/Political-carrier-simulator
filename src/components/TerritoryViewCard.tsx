import React, { useEffect, useState } from 'react';
import { isActiveInPolitics } from '../game/engine';
import type { GameState, WardNode } from '../types/game';
import {
  AlertTriangle,
  Banknote,
  Building2,
  Droplets,
  Flame,
  GraduationCap,
  Map as MapIcon,
  Megaphone,
  Shield,
  Stethoscope,
  Trees,
} from 'lucide-react';

interface TerritoryViewCardProps {
  state: GameState;
  onActOnWard: (wardId: string, mode: 'rally' | 'bribe_leaders') => void;
}

type TerritoryTier = 'village' | 'town' | 'national';

function defaultTierForOffice(office: number): TerritoryTier {
  if (office <= 2) return 'village';
  if (office <= 4) return 'town';
  return 'national';
}

export const TerritoryViewCard: React.FC<TerritoryViewCardProps> = ({
  state,
  onActOnWard,
}) => {
  const [tier, setTier] = useState<TerritoryTier>(() =>
    defaultTierForOffice(state.office)
  );
  const [selectedWardId, setSelectedWardId] = useState<string>(
    state.wards[0]?.id ?? 'w_home'
  );

  useEffect(() => {
    setTier(defaultTierForOffice(state.office));
  }, [state.office]);

  const ap = state.actionPoints;
  const locked = state.inPrisonYears > 0;
  const homeSettlement =
    state.settlements.find((s) =>
      s.name.toLowerCase().includes(state.homeVillage.toLowerCase())
    ) ?? state.settlements[0];

  const devScore = Math.round(
    (state.homeWardTrust + (homeSettlement?.development ?? 30)) / 2
  );
  const boreholeModern = devScore >= 42;
  const tarredRoads = devScore >= 52;
  const clinicModern = devScore >= 58;
  const schoolModern = devScore >= 68;
  const hasNeglectOrGraft = state.crimeHeat >= 35 || state.homeWardTrust < 36;

  const selectedWard: WardNode | undefined =
    state.wards.find((w) => w.id === selectedWardId) ?? state.wards[0];

  const m = state.stateMetrics;
  const skyscraperCount = Math.min(7, Math.max(2, Math.floor(m.gdp / 20) + 1));
  const unhappyTowns = state.settlements.filter(
    (s) => s.unemployment >= 28 || s.opposition > s.loyalists
  );

  return (
    <section
      aria-label="Living Territory View"
      className="rounded-2xl border-2 border-[#15803D]/30 bg-white p-3 shadow-sm space-y-2.5"
    >
      {/* Header + Zoom Tier Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <MapIcon className="h-4 w-4 text-[#15803D]" />
          <div>
            <h2 className="text-xs font-extrabold text-[#1E293B] leading-tight">
              Territory View
            </h2>
            <p className="text-[10px] font-semibold text-slate-500">
              {tier === 'village'
                ? `${state.homeWard} · ${state.homeVillage}`
                : tier === 'town'
                ? 'Constituency & Ward Map (Tap a Ward)'
                : `${state.country.flag} ${state.country.name} · National Map`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-0.5">
          {(
            [
              { id: 'village', label: 'Ward' },
              { id: 'town', label: 'Towns' },
              { id: 'national', label: 'Nation' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTier(t.id)}
              className={`rounded-md px-2 py-1 text-[10px] font-extrabold transition-colors ${
                tier === t.id
                  ? 'bg-[#15803D] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#1E293B]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* TIER 1: VILLAGE / WARD TOP-DOWN VIEW */}
      {tier === 'village' && (
        <div className="space-y-2">
          <div className="relative overflow-hidden rounded-xl border border-emerald-200 bg-[#ECFDF5] p-2">
            <svg
              viewBox="0 0 360 175"
              className="w-full h-auto rounded-lg"
              role="img"
              aria-label="Top-down Village and Ward Map"
            >
              {/* Ground */}
              <rect width="360" height="175" rx="10" fill="#DDF3E4" />
              {/* Dirt vs Tarred Main Road */}
              <rect
                x="0"
                y="74"
                width="360"
                height="26"
                fill={tarredRoads ? '#334155' : '#D97706'}
                opacity={tarredRoads ? 1 : 0.65}
              />
              <rect
                x="166"
                y="0"
                width="26"
                height="175"
                fill={tarredRoads ? '#334155' : '#D97706'}
                opacity={tarredRoads ? 1 : 0.65}
              />
              {tarredRoads && (
                <>
                  <line
                    x1="6"
                    y1="87"
                    x2="354"
                    y2="87"
                    stroke="#FACC15"
                    strokeWidth="2"
                    strokeDasharray="10 8"
                  />
                  <line
                    x1="179"
                    y1="6"
                    x2="179"
                    y2="169"
                    stroke="#FACC15"
                    strokeWidth="2"
                    strokeDasharray="10 8"
                  />
                </>
              )}

              {/* Potholes if funds stolen or heat high */}
              {hasNeglectOrGraft && (
                <g>
                  <ellipse cx="75" cy="87" rx="9" ry="5" fill="#78350F" />
                  <ellipse cx="265" cy="84" rx="11" ry="5" fill="#78350F" />
                  <ellipse cx="179" cy="134" rx="7" ry="6" fill="#78350F" />
                </g>
              )}

              {/* Clinic (Top Left) */}
              <g transform="translate(18, 12)">
                <rect
                  width="124"
                  height="50"
                  rx="8"
                  fill={clinicModern ? '#FFFFFF' : '#E7E5E4'}
                  stroke={clinicModern ? '#15803D' : '#78716C'}
                  strokeWidth="2"
                />
                <rect
                  x="8"
                  y="10"
                  width="18"
                  height="18"
                  rx="4"
                  fill={clinicModern ? '#DC2626' : '#A8A29E'}
                />
                <rect x="15" y="13" width="4" height="12" fill="#FFFFFF" />
                <rect x="11" y="17" width="12" height="4" fill="#FFFFFF" />
                <text
                  x="33"
                  y="22"
                  fontSize="10"
                  fontWeight="800"
                  fill="#1E293B"
                >
                  Ward Clinic
                </text>
                <text
                  x="33"
                  y="36"
                  fontSize="9"
                  fontWeight="700"
                  fill={clinicModern ? '#15803D' : '#B45309'}
                >
                  {clinicModern ? 'Modern Wing' : 'Run-Down'}
                </text>
              </g>

              {/* Borehole (Top Right) */}
              <g transform="translate(216, 12)">
                <rect
                  width="126"
                  height="50"
                  rx="8"
                  fill={boreholeModern && !hasNeglectOrGraft ? '#EFF6FF' : '#FEF3C7'}
                  stroke={
                    hasNeglectOrGraft
                      ? '#DC2626'
                      : boreholeModern
                      ? '#2563EB'
                      : '#D97706'
                  }
                  strokeWidth="2"
                />
                <circle
                  cx="20"
                  cy="24"
                  r="11"
                  fill={
                    hasNeglectOrGraft
                      ? '#FEE2E2'
                      : boreholeModern
                      ? '#2563EB'
                      : '#F59E0B'
                  }
                />
                {hasNeglectOrGraft ? (
                  <text
                    x="16"
                    y="28"
                    fontSize="12"
                    fontWeight="800"
                    fill="#DC2626"
                  >
                    !
                  </text>
                ) : (
                  <path
                    d="M20 17 C23 22 25 25 20 29 C15 25 17 22 20 17 Z"
                    fill="#FFFFFF"
                  />
                )}
                <text
                  x="37"
                  y="22"
                  fontSize="10"
                  fontWeight="800"
                  fill="#1E293B"
                >
                  Borehole Pump
                </text>
                <text
                  x="37"
                  y="36"
                  fontSize="9"
                  fontWeight="700"
                  fill={
                    hasNeglectOrGraft
                      ? '#DC2626'
                      : boreholeModern
                      ? '#2563EB'
                      : '#B45309'
                  }
                >
                  {hasNeglectOrGraft
                    ? 'Dry Taps!'
                    : boreholeModern
                    ? 'Modern Solar'
                    : 'Run-Down'}
                </text>
              </g>

              {/* Primary School (Bottom Left) */}
              <g transform="translate(18, 112)">
                <rect
                  width="124"
                  height="50"
                  rx="8"
                  fill={schoolModern ? '#FEF9C3' : '#E7E5E4'}
                  stroke={schoolModern ? '#EAB308' : '#78716C'}
                  strokeWidth="2"
                />
                <rect
                  x="10"
                  y="12"
                  width="18"
                  height="24"
                  rx="3"
                  fill={schoolModern ? '#15803D' : '#78716C'}
                />
                <text
                  x="34"
                  y="22"
                  fontSize="10"
                  fontWeight="800"
                  fill="#1E293B"
                >
                  Primary School
                </text>
                <text
                  x="34"
                  y="36"
                  fontSize="9"
                  fontWeight="700"
                  fill={schoolModern ? '#15803D' : '#B45309'}
                >
                  {schoolModern ? 'Modern Blocks' : 'Run-Down'}
                </text>
              </g>

              {/* Kgotla Meeting Tree (Bottom Right) */}
              <g transform="translate(216, 112)">
                <rect
                  width="126"
                  height="50"
                  rx="8"
                  fill="#FFFFFF"
                  stroke="#15803D"
                  strokeWidth="2"
                />
                <circle cx="22" cy="24" r="12" fill="#15803D" />
                <circle cx="17" cy="20" r="6" fill="#22C55E" />
                <text
                  x="40"
                  y="22"
                  fontSize="10"
                  fontWeight="800"
                  fill="#1E293B"
                >
                  Kgotla Tree
                </text>
                <text
                  x="40"
                  y="36"
                  fontSize="9"
                  fontWeight="700"
                  fill={hasNeglectOrGraft ? '#DC2626' : '#15803D'}
                >
                  {hasNeglectOrGraft
                    ? 'Angry Villagers!'
                    : `${state.homeWardTrust}% Ward Trust`}
                </text>
              </g>
            </svg>
          </div>

          <div className="grid grid-cols-4 gap-1 text-center text-[10px]">
            <div className="rounded-lg bg-[#FAFAF9] border border-slate-200 p-1.5">
              <Stethoscope className="mx-auto h-3.5 w-3.5 text-[#15803D]" />
              <div className="font-bold text-[#1E293B] mt-0.5">Clinic</div>
              <div className={clinicModern ? 'text-[#15803D] font-extrabold' : 'text-amber-700 font-bold'}>
                {clinicModern ? 'Modern' : 'Run-Down'}
              </div>
            </div>
            <div className="rounded-lg bg-[#FAFAF9] border border-slate-200 p-1.5">
              <Droplets className="mx-auto h-3.5 w-3.5 text-[#2563EB]" />
              <div className="font-bold text-[#1E293B] mt-0.5">Borehole</div>
              <div className={hasNeglectOrGraft ? 'text-rose-600 font-extrabold' : boreholeModern ? 'text-[#2563EB] font-extrabold' : 'text-amber-700 font-bold'}>
                {hasNeglectOrGraft ? 'Dry Tap' : boreholeModern ? 'Modern' : 'Run-Down'}
              </div>
            </div>
            <div className="rounded-lg bg-[#FAFAF9] border border-slate-200 p-1.5">
              <GraduationCap className="mx-auto h-3.5 w-3.5 text-[#B45309]" />
              <div className="font-bold text-[#1E293B] mt-0.5">School</div>
              <div className={schoolModern ? 'text-[#15803D] font-extrabold' : 'text-amber-700 font-bold'}>
                {schoolModern ? 'Modern' : 'Run-Down'}
              </div>
            </div>
            <div className="rounded-lg bg-[#FAFAF9] border border-slate-200 p-1.5">
              <Trees className="mx-auto h-3.5 w-3.5 text-[#15803D]" />
              <div className="font-bold text-[#1E293B] mt-0.5">Roads</div>
              <div className={hasNeglectOrGraft ? 'text-rose-600 font-extrabold' : tarredRoads ? 'text-[#15803D] font-extrabold' : 'text-amber-700 font-bold'}>
                {hasNeglectOrGraft ? 'Potholes' : tarredRoads ? 'Tarred' : 'Dirt'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TIER 2: TOWN / CONSTITUENCY INTERACTIVE WARDS VIEW */}
      {tier === 'town' && (
        <div className="space-y-2.5">
          <div className="grid grid-cols-3 gap-1.5">
            {state.wards.map((ward) => {
              const statusColor =
                ward.loyaltyPct >= 58
                  ? 'border-[#15803D] bg-emerald-100 text-[#14532D]'
                  : ward.loyaltyPct >= 45
                  ? 'border-[#EAB308] bg-amber-100 text-[#78350F]'
                  : 'border-rose-500 bg-rose-100 text-rose-900';
              const isSelected = selectedWard?.id === ward.id;

              return (
                <button
                  key={ward.id}
                  type="button"
                  onClick={() => setSelectedWardId(ward.id)}
                  className={`btn-civic rounded-xl border-2 p-2 text-left transition-all min-h-[62px] ${statusColor} ${
                    isSelected ? 'ring-2 ring-[#1E293B] shadow-md' : 'opacity-90 hover:opacity-100'
                  }`}
                >
                  <div className="truncate text-[10px] font-extrabold">
                    {ward.name}
                  </div>
                  <div className="mt-1 font-mono-tabular text-xs font-extrabold">
                    {ward.loyaltyPct}% Loyal
                  </div>
                  <div className="text-[9px] font-bold opacity-80">
                    {ward.loyaltyPct >= 58
                      ? 'Stronghold'
                      : ward.loyaltyPct >= 45
                      ? 'Swing Ward'
                      : 'Opposition'}
                  </div>
                </button>
              );
            })}
          </div>

          {selectedWard && (
            <div className="rounded-xl border border-slate-200 bg-[#FAFAF9] p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-extrabold text-[#1E293B]">
                    {selectedWard.name}
                  </div>
                  <div className="text-[10.5px] font-bold text-slate-600 tabular-nums">
                    Pop {(selectedWard.population || Math.round(selectedWard.voters / 0.65)).toLocaleString('en-US')} · {selectedWard.voters.toLocaleString('en-US')} voters
                  </div>
                  <div className="text-[11px] text-slate-600">
                    Mood: {selectedWard.mood}
                  </div>
                </div>
                <span className="font-mono-tabular text-xs font-extrabold text-[#15803D]">
                  {selectedWard.loyaltyPct}%
                </span>
              </div>

              {isActiveInPolitics(state) ? (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={locked || ap <= 0 || state.bankBalance < 1400}
                    onClick={() => onActOnWard(selectedWard.id, 'rally')}
                    className="btn-civic inline-flex items-center justify-center gap-1 rounded-xl border border-[#1E293B] bg-[#FACC15] py-2 text-[11px] font-extrabold text-[#1E293B] hover:brightness-105 disabled:opacity-45 min-h-[38px]"
                  >
                    <Megaphone className="h-3.5 w-3.5" />
                    <span>Run Rally ($1.4k)</span>
                  </button>
                  <button
                    type="button"
                    disabled={locked || ap <= 0 || state.bankBalance < 3800}
                    onClick={() => onActOnWard(selectedWard.id, 'bribe_leaders')}
                    className="btn-civic inline-flex items-center justify-center gap-1 rounded-xl border border-amber-400 bg-white py-2 text-[11px] font-extrabold text-[#B45309] hover:bg-amber-50 disabled:opacity-45 min-h-[38px]"
                  >
                    <Banknote className="h-3.5 w-3.5" />
                    <span>Bribe Brokers ($3.8k)</span>
                  </button>
                </div>
              ) : (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-2.5 py-1.5 text-[10.5px] font-semibold text-[#15803D]">
                  Community Mode: Campaign rallies and broker bribes are hidden until you enter politics. Use the development projects below to uplift your home village.
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TIER 3: NATIONAL CITY & MAP VIEW */}
      {tier === 'national' && (
        <div className="space-y-2">
          <div className="relative overflow-hidden rounded-xl border border-emerald-300 bg-[#EBF7EF] p-2">
            <svg
              viewBox="0 0 360 175"
              className="w-full h-auto rounded-lg"
              role="img"
              aria-label="National Capital City and Borders Map"
            >
              {/* Country Border */}
              <rect
                x="8"
                y="8"
                width="344"
                height="159"
                rx="22"
                fill="#DCFCE7"
                stroke={m.sanctionsActive ? '#DC2626' : '#15803D'}
                strokeWidth="3"
                strokeDasharray={m.sanctionsActive ? '8 5' : undefined}
              />

              {/* GDP Skyscrapers Cluster in Capital */}
              <g transform="translate(26, 48)">
                {Array.from({ length: skyscraperCount }).map((_, idx) => {
                  const h = 24 + (idx % 3) * 14 + Math.min(18, Math.floor(m.gdp / 18));
                  return (
                    <rect
                      key={idx}
                      x={idx * 14}
                      y={65 - h}
                      width="11"
                      height={h}
                      rx="2"
                      fill={idx % 2 === 0 ? '#15803D' : '#2563EB'}
                      opacity="0.88"
                    />
                  );
                })}
                <text x="0" y="79" fontSize="9" fontWeight="800" fill="#1E293B">
                  Capital CBD (${m.gdp.toFixed(1)}B)
                </text>
              </g>

              {/* Parliament Dome */}
              <g transform="translate(146, 18)">
                <rect
                  width="78"
                  height="48"
                  rx="8"
                  fill="#FFFFFF"
                  stroke="#1E293B"
                  strokeWidth="2"
                />
                <path d="M22 14 Q39 3 56 14 Z" fill="#FACC15" stroke="#1E293B" strokeWidth="1.5" />
                <text x="39" y="29" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#1E293B">
                  Parliament
                </text>
                <text x="39" y="40" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#15803D">
                  {m.rulingSeats}R / {m.oppositionSeats}O
                </text>
              </g>

              {/* Presidential Palace */}
              <g transform="translate(145, 96)">
                <rect
                  width="82"
                  height="44"
                  rx="8"
                  fill="#FEF9C3"
                  stroke="#B45309"
                  strokeWidth="2"
                />
                <text x="11" y="20" fontSize="9" fontWeight="800" fill="#1E293B">
                  State Palace
                </text>
                <text x="12" y="34" fontSize="8" fontWeight="700" fill="#B45309">
                  {state.militaryEscortActive ? 'Convoy Guarded' : 'Standard Guard'}
                </text>
              </g>

              {/* Military Barracks */}
              <g transform="translate(254, 48)">
                <rect
                  width="82"
                  height="46"
                  rx="8"
                  fill="#E2E8F0"
                  stroke="#1E293B"
                  strokeWidth="2"
                />
                <text x="12" y="21" fontSize="9" fontWeight="800" fill="#1E293B">
                  Barracks
                </text>
                <text x="12" y="34" fontSize="8" fontWeight="700" fill="#15803D">
                  Force {m.militaryStrength}%
                </text>
              </g>

              {/* Armored Convoy Route if Military Escort Active */}
              {state.militaryEscortActive && (
                <g>
                  <line
                    x1="254"
                    y1="78"
                    x2="227"
                    y2="115"
                    stroke="#1E293B"
                    strokeWidth="3"
                    strokeDasharray="6 4"
                  />
                  <rect x="234" y="88" width="14" height="9" rx="2" fill="#FACC15" stroke="#1E293B" strokeWidth="1.5" />
                </g>
              )}

              {/* Live Protest Flames in Unhappy Towns */}
              {unhappyTowns.slice(0, 3).map((t, i) => (
                <g key={t.id} transform={`translate(${255 + i * 26}, 122)`}>
                  <circle cx="10" cy="10" r="10" fill="#FEE2E2" />
                  <path
                    d="M10 3 C13 8 15 11 10 16 C5 11 7 8 10 3 Z"
                    fill="#EA580C"
                  />
                </g>
              ))}
            </svg>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold">
            <span className="inline-flex items-center gap-1 text-[#15803D]">
              <Building2 className="h-3.5 w-3.5" />
              GDP Towers: {skyscraperCount}
            </span>
            <span className="inline-flex items-center gap-1 text-orange-600">
              <Flame className="h-3.5 w-3.5" />
              Restless Towns: {unhappyTowns.length}
            </span>
            <span className="inline-flex items-center gap-1 text-[#1E293B]">
              {state.militaryEscortActive ? (
                <>
                  <Shield className="h-3.5 w-3.5 text-[#15803D]" />
                  <span>Armored Convoy Active</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                  <span>{m.sanctionsActive ? 'Border Sanctions' : 'Open Borders'}</span>
                </>
              )}
            </span>
          </div>
        </div>
      )}
    </section>
  );
};
