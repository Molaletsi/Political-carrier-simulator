import React, { useMemo, useState } from 'react';
import {
  NPC_IDEOLOGIES,
  OPPOSITION_PORTFOLIOS,
  PORTFOLIO_LABELS,
  RULING_PORTFOLIOS,
} from '../game/constants';
import { canManagePartyAndCabinet, getPartyColorHex, getPartyShort } from '../game/engine';
import { inferNpcGender, resolveAvatarMoodFromContext } from '../game/avatarTraits';
import type {
  GameState,
  NpcIdeology,
  PartyId,
  PortfolioSlot,
} from '../types/game';
import { PartyBadge } from './GameArtwork';
import { CharacterAvatar } from './CharacterAvatar';
import {
  AlertTriangle,
  Banknote,
  Car,
  Eye,
  Filter,
  MapPin,
  Skull,
  UserCheck,
  UserX,
  Users,
  X,
} from 'lucide-react';

interface PersonnelModalProps {
  open: boolean;
  state: GameState;
  onClose: () => void;
  onGiftNpc: (npcId: string, gift: 'cash' | 'car' | 'plot') => void;
  onInvestigateNpc: (npcId: string) => void;
  onAppointNpc: (npcId: string, portfolio: PortfolioSlot) => void;
  onFireNpc: (npcId: string) => void;
  onKillNpc: (npcId: string) => void;
  onBuyNpcIntel: (npcId: string) => void;
  onBribeNpcToDefect: (npcId: string) => void;
}

export const PersonnelModal: React.FC<PersonnelModalProps> = ({
  open,
  state,
  onClose,
  onGiftNpc,
  onInvestigateNpc,
  onAppointNpc,
  onFireNpc,
  onKillNpc,
  onBuyNpcIntel,
  onBribeNpcToDefect,
}) => {
  const [partyFilter, setPartyFilter] = useState<'all' | PartyId>('all');
  const [ideologyFilter, setIdeologyFilter] = useState<'all' | NpcIdeology>('all');
  const [sortBy, setSortBy] = useState<'popularity' | 'loyalty' | 'competence' | 'integrity'>('popularity');

  const availablePortfolios: PortfolioSlot[] = useMemo(() => {
    if (state.office === 6) return RULING_PORTFOLIOS;
    if (state.office >= 5 && state.route === 'opposition') {
      return OPPOSITION_PORTFOLIOS;
    }
    return [];
  }, [state.office, state.route]);

  const filteredNpcs = useMemo(() => {
    return state.personnel
      .filter((p) => p.alive && !p.retired)
      .filter((p) => partyFilter === 'all' || p.partyId === partyFilter)
      .filter((p) => ideologyFilter === 'all' || p.ideology === ideologyFilter)
      .sort((a, b) => b[sortBy] - a[sortBy]);
  }, [state.personnel, partyFilter, ideologyFilter, sortBy]);

  if (!open) return null;

  const apLeft = state.actionPoints;
  const isPres = state.office === 6;
  const canManageCabinet = canManagePartyAndCabinet(state);
  const canFire = canManageCabinet && (isPres || state.isPartyLeader || state.playerPartyId === 'CUSTOM');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Personnel & Cabinet Roster"
      className="absolute inset-0 z-50 flex flex-col bg-[#FAFAF9] text-[#1E293B]"
    >
      {/* Emerald Modal Header */}
      <div className="flex shrink-0 items-center justify-between bg-[#15803D] px-4 py-3 text-white shadow-md">
        <div className="flex items-center gap-2">
          <Users className="h-4.5 w-4.5 text-[#FACC15]" />
          <div>
            <h2 className="text-sm font-extrabold leading-tight">
              Political Roster ({filteredNpcs.length} Active)
            </h2>
            <p className="text-[10px] text-emerald-100">
              {apLeft} AP remaining · Appoint, bribe, wiretap, or purge rivals
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Personnel Roster"
          className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#14532D] text-white hover:bg-[#1E293B]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Filters Bar */}
      <div className="shrink-0 space-y-2 border-b border-slate-200 bg-white px-3.5 py-2.5">
        {!canManageCabinet && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-[10px] font-bold text-[#92400E]">
            Only the Party Leader can recruit candidates or appoint Cabinet members.
          </div>
        )}
        <div className="flex flex-wrap gap-1">
          {(
            (['all', 'BDP', 'BNF', 'BCP', 'AP', 'IND'] as const) as readonly ('all' | PartyId)[]
          )
            .concat(state.customParty ? ['CUSTOM'] : [])
            .map((pid) => (
              <button
                key={pid}
                type="button"
                onClick={() => setPartyFilter(pid)}
                className={`flex-1 min-w-[44px] rounded-lg py-1.5 text-[10px] font-extrabold ${
                  partyFilter === pid
                    ? 'bg-[#15803D] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-emerald-50'
                }`}
              >
                {pid === 'all' ? 'All' : getPartyShort(pid, state.customParty)}
              </button>
            ))}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700">
            <Filter className="h-3 w-3 text-[#15803D] shrink-0" />
            <select
              value={ideologyFilter}
              onChange={(e) => setIdeologyFilter(e.target.value as 'all' | NpcIdeology)}
              className="w-full rounded-lg border border-slate-300 bg-[#FAFAF9] px-2 py-1 text-[11px] font-semibold text-[#1E293B]"
            >
              <option value="all">All Ideologies</option>
              {NPC_IDEOLOGIES.map((id) => (
                <option key={id} value={id}>
                  {id}
                </option>
              ))}
            </select>
          </label>

          <select
            aria-label="Sort personnel by stat"
            value={sortBy}
            onChange={(e) =>
              setSortBy(
                e.target.value as 'popularity' | 'loyalty' | 'competence' | 'integrity'
              )
            }
            className="w-full rounded-lg border border-slate-300 bg-[#FAFAF9] px-2 py-1 text-[11px] font-semibold text-[#1E293B]"
          >
            <option value="popularity">Sort: Popularity</option>
            <option value="loyalty">Sort: Loyalty</option>
            <option value="competence">Sort: Competence</option>
            <option value="integrity">Sort: Integrity</option>
          </select>
        </div>
      </div>

      {/* Scrollable NPC List */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 thin-scroll">
        {filteredNpcs.map((npc) => (
          <div
            key={npc.id}
            className={`rounded-2xl border p-3 shadow-xs space-y-2 ${
              npc.plotDiscovered && npc.isPlotting
                ? 'border-rose-400 bg-rose-50/80'
                : npc.bitter
                ? 'border-amber-400 bg-amber-50/70'
                : npc.isFriend
                ? 'border-[#15803D]/50 bg-emerald-50/60'
                : 'border-slate-200 bg-white'
            }`}
          >
            <div className="flex items-start gap-2.5">
              <CharacterAvatar
                seed={npc.id}
                gender={inferNpcGender(npc.name, 'politician')}
                age={npc.age}
                role="politician"
                mood={resolveAvatarMoodFromContext({
                  trust: npc.loyalty,
                  isPlotting: npc.plotDiscovered && npc.isPlotting,
                  moodLabel: npc.mood,
                })}
                partyColor={getPartyColorHex(npc.partyId, state.customParty)}
                size={42}
                shape="rounded"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-extrabold text-[#1E293B]">
                    {npc.name}
                  </span>
                  <span className="text-[10px] font-bold text-slate-500">
                    Age {npc.age} · {npc.role}
                  </span>
                  <PartyBadge
                    partyId={npc.partyId}
                    customParty={state.customParty}
                  />
                  <span className="rounded bg-emerald-100 px-1.5 py-0 text-[9px] font-bold text-[#15803D]">
                    {npc.ideology}
                  </span>
                </div>

                <div className="mt-1 flex flex-wrap gap-x-2 text-[10px] font-bold text-slate-600 tabular-nums">
                  <span>Loy {npc.loyalty}%</span>
                  <span>· Smarts {npc.competence}%</span>
                  <span>· Integ {npc.integrity}%</span>
                  <span>· Pop {npc.popularity}%</span>
                  <span
                    className={
                      npc.mood === 'Plotting' || npc.mood === 'Bitter'
                        ? 'text-rose-600'
                        : 'text-[#15803D]'
                    }
                  >
                    · {npc.mood}
                  </span>
                </div>

                {npc.portfolio !== 'None' && (
                  <div className="mt-1 inline-block rounded bg-[#15803D] px-2 py-0.5 text-[10px] font-extrabold text-white">
                    {PORTFOLIO_LABELS[npc.portfolio]}
                  </div>
                )}

                <p className="mt-1 text-[11px] italic text-slate-600">
                  &ldquo;{npc.thought}&rdquo;
                </p>

                {npc.plotDiscovered && npc.isPlotting && (
                  <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-extrabold text-rose-700">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    <span>Confirmed plotting against leadership!</span>
                  </div>
                )}
              </div>
            </div>

            {/* Bribe/Gift + Spy + Fire + Kill Controls */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              <button
                type="button"
                disabled={apLeft <= 0 || state.bankBalance < 4000}
                onClick={() => onGiftNpc(npc.id, 'cash')}
                className="btn-civic inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-[#FAFAF9] px-2 py-1 text-[10px] font-extrabold text-[#15803D] hover:border-[#15803D] disabled:opacity-40 min-h-[34px]"
              >
                <Banknote className="h-3 w-3" />
                Bribe $4k
              </button>
              <button
                type="button"
                disabled={apLeft <= 0 || state.bankBalance < 22000}
                onClick={() => onGiftNpc(npc.id, 'car')}
                className="btn-civic inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-[#FAFAF9] px-2 py-1 text-[10px] font-extrabold text-[#2563EB] hover:border-[#2563EB] disabled:opacity-40 min-h-[34px]"
              >
                <Car className="h-3 w-3" />
                SUV $22k
              </button>
              <button
                type="button"
                disabled={apLeft <= 0 || state.bankBalance < 55000}
                onClick={() => onGiftNpc(npc.id, 'plot')}
                className="btn-civic inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-[#FAFAF9] px-2 py-1 text-[10px] font-extrabold text-[#B45309] hover:border-[#EAB308] disabled:opacity-40 min-h-[34px]"
              >
                <MapPin className="h-3 w-3" />
                Plot $55k
              </button>

              {!npc.plotDiscovered && (
                <button
                  type="button"
                  disabled={apLeft <= 0}
                  onClick={() => onInvestigateNpc(npc.id)}
                  className="btn-civic inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2 py-1 text-[10px] font-extrabold text-[#2563EB] hover:bg-blue-100 disabled:opacity-40 min-h-[34px]"
                >
                  <Eye className="h-3 w-3" />
                  Check Plot
                </button>
              )}

              <button
                type="button"
                disabled={apLeft <= 0 || state.bankBalance < 2500}
                onClick={() => onBuyNpcIntel(npc.id)}
                className="btn-civic inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2 py-1 text-[10px] font-extrabold text-[#15803D] hover:bg-emerald-100 disabled:opacity-40 min-h-[34px]"
              >
                <Eye className="h-3 w-3" />
                {npc.intelBought ? 'Intel ($2.5k)' : 'Buy Intel ($2.5k)'}
              </button>

              {npc.partyId !== state.playerPartyId && (
                <button
                  type="button"
                  disabled={apLeft <= 0 || state.bankBalance < 18000}
                  onClick={() => onBribeNpcToDefect(npc.id)}
                  className="btn-civic inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2 py-1 text-[10px] font-extrabold text-[#B45309] hover:bg-amber-100 disabled:opacity-40 min-h-[34px]"
                >
                  <UserCheck className="h-3 w-3" />
                  Bribe Defect ($18k)
                </button>
              )}

              {canFire && (
                <button
                  type="button"
                  disabled={apLeft <= 0}
                  onClick={() => onFireNpc(npc.id)}
                  className="btn-civic inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2 py-1 text-[10px] font-extrabold text-[#B45309] hover:bg-amber-100 disabled:opacity-40 min-h-[34px]"
                >
                  <UserX className="h-3 w-3" />
                  Fire
                </button>
              )}

              {isPres && (
                <button
                  type="button"
                  disabled={apLeft <= 0 || state.bankBalance < 15000}
                  onClick={() => onKillNpc(npc.id)}
                  className="btn-civic inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-2 py-1 text-[10px] font-extrabold text-rose-700 hover:bg-rose-100 disabled:opacity-40 min-h-[34px]"
                >
                  <Skull className="h-3 w-3" />
                  Eliminate ($15k)
                </button>
              )}
            </div>

            {/* Portfolio Appoint / Promote Dropdown */}
            {availablePortfolios.length > 0 && canManageCabinet && (
              <div className="pt-1 space-y-1">
                {isPres && npc.role !== 'MP' && npc.role !== 'Minister' && (
                  <div className="text-[9.5px] font-bold text-amber-700">
                    Non-MP ({npc.role}) — eligible for Army/Police/Intel command only (Ministries require sitting MPs).
                  </div>
                )}
                <select
                  aria-label={`Assign portfolio to ${npc.name}`}
                  disabled={apLeft <= 0}
                  value={npc.portfolio}
                  onChange={(e) =>
                    onAppointNpc(npc.id, e.target.value as PortfolioSlot)
                  }
                  className="w-full rounded-xl border border-emerald-300 bg-emerald-50/60 px-2.5 py-1.5 text-[11px] font-bold text-[#15803D] disabled:opacity-50"
                >
                  <option value="None">-- Appoint / Promote to Portfolio (1 AP) --</option>
                  {availablePortfolios
                    .filter((slot) => {
                      if (!isPres) return true;
                      const isCommandSlot =
                        slot === 'ArmyChief' || slot === 'IntelChief' || slot === 'PoliceChief';
                      return isCommandSlot || npc.role === 'MP' || npc.role === 'Minister';
                    })
                    .map((slot) => (
                      <option key={slot} value={slot}>
                        Appoint: {PORTFOLIO_LABELS[slot]}
                      </option>
                    ))}
                </select>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
