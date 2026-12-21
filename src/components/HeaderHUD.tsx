import React from 'react';
import { OFFICES } from '../game/constants';
import {
  formatMoney,
  formatPlayerDisplayName,
  getPartyShort,
  isPlayerLeaderOfParty,
  isPlayerVicePresident,
  resolvePlayerOfficeTitle,
} from '../game/engine';
import type { GameState } from '../types/game';
import { Flame, Lock, MapPin, Save } from 'lucide-react';
import {
  CharacterPortrait,
  ForceRankInsigniaBadge,
  ForceSpecialistBadgeIcon,
  PartyEmblemIcon,
} from './GameArtwork';

interface HeaderHUDProps {
  state: GameState;
  onOpenSaveMenu: () => void;
}

export const HeaderHUD: React.FC<HeaderHUDProps> = ({ state, onOpenSaveMenu }) => {
  const officeTitle = resolvePlayerOfficeTitle(state);
  const partyShort = getPartyShort(state.playerPartyId, state.customParty);
  const minTerm = OFFICES[state.office].minTermYears;

  const partyStyle =
    state.route === 'ruling'
      ? 'bg-[#FACC15] text-[#1E293B] border-[#EAB308]'
      : state.route === 'opposition'
      ? 'bg-[#2563EB] text-white border-blue-400'
      : 'bg-white text-[#15803D] border-emerald-200';

  const stats = [
    {
      label: 'Approval',
      value: state.stats.approval,
      bar: 'bg-[#FACC15]',
    },
    {
      label: 'Integrity',
      value: state.stats.integrity,
      bar: 'bg-[#38BDF8]',
    },
    {
      label: 'Smarts',
      value: state.stats.smarts,
      bar: 'bg-[#A78BFA]',
    },
    {
      label: state.office === 6 ? 'Guards' : 'Loyalty',
      value: state.stats.loyalty,
      bar: state.stats.loyalty < 45 ? 'bg-[#FB7185]' : 'bg-[#4ADE80]',
    },
  ];

  return (
    <header className="shrink-0 bg-gradient-to-b from-[#15803D] to-[#166534] px-3.5 pt-3 pb-2.5 text-white shadow-md">
      {/* Top Identity Row */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="relative shrink-0">
            <CharacterPortrait
              seed={state.playerName}
              gender={state.playerGender}
              office={state.office}
              route={state.route}
              age={state.age}
              mood={
                state.inPrisonYears > 0
                  ? 'worried'
                  : state.crimeHeat >= 60
                  ? 'stern'
                  : state.stats.approval >= 70
                  ? 'happy'
                  : 'neutral'
              }
              playerPartyId={state.playerPartyId}
              customParty={state.customParty}
              forceCareer={state.forceCareer}
              size={48}
            />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span
                className="shrink-0 text-sm leading-none"
                aria-label={state.country.name}
                title={state.country.name}
              >
                {state.country.flag}
              </span>
              <h1 className="truncate text-sm font-extrabold text-white leading-tight">
                {formatPlayerDisplayName(state)}
              </h1>
              {isPlayerLeaderOfParty(state, state.playerPartyId) && (
                <span className="shrink-0 rounded bg-[#FACC15] px-1 py-0 text-[9px] font-extrabold text-[#1E293B] uppercase">
                  Leader
                </span>
              )}
              {isPlayerVicePresident(state) && (
                <span
                  data-testid="hud-vp-badge"
                  className="shrink-0 rounded bg-[#FACC15] px-1 py-0 text-[9px] font-extrabold text-[#1E293B] uppercase"
                >
                  VP
                </span>
              )}
            </div>

            <div className="mt-0.5 flex flex-wrap items-center gap-x-1 gap-y-0.5 text-[10px] sm:text-[11px] leading-tight text-emerald-50">
              <span
                className={`inline-flex shrink-0 items-center gap-1 rounded border px-1.5 py-0 text-[9.5px] font-extrabold whitespace-nowrap ${partyStyle}`}
              >
                <PartyEmblemIcon
                  partyId={state.playerPartyId}
                  customParty={state.customParty}
                  className="h-3 w-3 shrink-0"
                />
                <span>{partyShort}</span>
              </span>
              <span className="font-bold text-white whitespace-nowrap">{officeTitle}</span>
              {state.forceCareer?.active && (
                <span
                  data-testid="hud-force-rank-pill"
                  className={`inline-flex shrink-0 items-center gap-1 rounded border px-1.5 py-0 text-[9.5px] font-extrabold whitespace-nowrap ${
                    state.forceCareer.branch === 'police'
                      ? 'border-blue-300 bg-[#1E3A8A] text-[#FACC15]'
                      : 'border-[#FACC15] bg-[#3F6212] text-[#FACC15]'
                  }`}
                >
                  <ForceRankInsigniaBadge
                    branch={state.forceCareer.branch}
                    rankIndex={state.forceCareer.rankIndex}
                    className="h-3.5 w-3.5 shrink-0"
                  />
                  <span>{state.forceCareer.rankTitle}</span>
                </span>
              )}
              {state.forceCareer?.active &&
                (state.forceCareer.earnedBadges?.length ?? 0) > 0 && (
                  <span
                    data-testid="hud-force-badges"
                    className="inline-flex shrink-0 items-center gap-0.5 rounded border border-amber-300/60 bg-black/25 px-1 py-0"
                    title="Earned Force Wings & Specialist Badges"
                  >
                    {(state.forceCareer.earnedBadges ?? []).slice(0, 4).map((bId) => (
                      <ForceSpecialistBadgeIcon
                        key={bId}
                        badgeId={bId}
                        className="h-3.5 w-3.5 shrink-0"
                      />
                    ))}
                    {(state.forceCareer.earnedBadges?.length ?? 0) > 4 && (
                      <span className="text-[8.5px] font-extrabold text-[#FACC15]">
                        +{(state.forceCareer.earnedBadges?.length ?? 0) - 4}
                      </span>
                    )}
                  </span>
                )}
              <span className="tabular-nums whitespace-nowrap">· Age {state.age}</span>
              {state.office >= 1 && state.office < 6 && (
                <span className="tabular-nums whitespace-nowrap text-emerald-100">
                  · Term {state.yearsInCurrentOffice}/{minTerm}y
                </span>
              )}
              <span className="tabular-nums whitespace-nowrap">· Gen {state.generation}</span>
              {state.inPrisonYears > 0 && (
                <span className="inline-flex items-center gap-0.5 rounded bg-[#DC2626] px-1 text-[10px] font-bold text-white whitespace-nowrap">
                  <Lock className="h-2.5 w-2.5" />
                  Prison ({state.inPrisonYears}y)
                </span>
              )}
              {state.treasonWarrantActive && (
                <span className="inline-flex items-center rounded bg-[#DC2626] px-1 text-[9px] font-extrabold text-white uppercase whitespace-nowrap">
                  Treason Warrant
                </span>
              )}
              {state.rebel.active && (
                <span className="inline-flex items-center rounded bg-[#DC2626] px-1 text-[9px] font-extrabold text-white uppercase whitespace-nowrap">
                  Rebel {state.rebel.strength}%
                </span>
              )}
            </div>

            <div className="mt-0.5 flex flex-wrap items-center gap-x-1 gap-y-0.5 text-[10px] leading-tight text-emerald-100/95">
              <span className="inline-flex items-center gap-1 min-w-0">
                <MapPin className="h-2.5 w-2.5 shrink-0 text-[#FACC15]" />
                <span className="truncate">
                  {state.homeWard} ({state.homeWardTrust}%)
                </span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular font-bold text-[#FACC15] whitespace-nowrap">
                Infl {state.influence}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular font-semibold text-emerald-50 whitespace-nowrap">
                {state.following.toLocaleString('en-US')} Fol
              </span>
            </div>
          </div>
        </div>

        {/* Bank Balance + Save Menu Button */}
        <div className="flex shrink-0 items-center gap-1.5">
          <div className="text-right">
            <div className="font-mono-tabular text-xs font-extrabold text-[#FACC15]">
              {formatMoney(state.bankBalance)}
            </div>
            <div className="flex items-center justify-end gap-1 font-mono-tabular text-[10px] text-emerald-100">
              <span>{state.year} {state.halfYear === 1 ? 'H2' : 'H1'}</span>
              <span>·</span>
              <span className="font-bold text-white">
                AP {state.actionPoints}/{state.maxActionPoints}
              </span>
              {state.crimeHeat > 0 && (
                <span className="inline-flex items-center gap-0.5 rounded bg-[#DC2626] px-1 font-bold text-white">
                  <Flame className="h-2.5 w-2.5" />
                  {state.crimeHeat}%
                </span>
              )}
            </div>
            {state.bankDebt > 0 && (
              <div className="font-mono-tabular text-[9px] font-bold text-rose-200">
                Debt {formatMoney(state.bankDebt)}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onOpenSaveMenu}
            aria-label="Save or Reset Game"
            className="btn-civic flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-200/35 bg-[#14532D] text-white hover:bg-[#1E293B]"
          >
            <Save className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* 4 Animated Stat Bars */}
      <div className="mt-2.5 grid grid-cols-4 gap-2">
        {stats.map((stat) => (
          <div key={stat.label} className="min-w-0">
            <div className="mb-1 flex items-center justify-between text-[10px]">
              <span className="truncate font-bold text-emerald-50">
                {stat.label}
              </span>
              <span className="font-mono-tabular font-extrabold text-white">
                {stat.value}%
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#14532D] ring-1 ring-white/20">
              <div
                className={`h-full rounded-full transition-all duration-300 ease-out ${stat.bar}`}
                style={{ width: `${stat.value}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </header>
  );
};
