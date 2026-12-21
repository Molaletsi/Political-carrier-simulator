import React, { useState } from 'react';
import {
  CUSTOM_PARTY_COLORS,
  FOREIGN_BACKERS,
  NPC_IDEOLOGIES,
} from '../game/constants';
import {
  canRegisterBreakawayParty,
  canUseForeignBacker,
  formatMoney,
  getPartyShort,
  getTierEarningCap,
} from '../game/engine';
import type {
  CustomPartyColor,
  ForeignBackerId,
  ForeignLeakState,
  GameState,
  NpcIdeology,
} from '../types/game';
import {
  AlertTriangle,
  Crosshair,
  Flame,
  Globe,
  Handshake,
  ShieldAlert,
  Skull,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { PartyBadge } from './GameArtwork';

interface SpecialModalsProps {
  state: GameState;
  onCloseModal: () => void;
  onResolveCoalition: (dealId: string) => void;
  onRegisterParty: (params: {
    name: string;
    shortCode: string;
    color: CustomPartyColor;
    ideology: NpcIdeology;
  }) => void;
  onRebelOp: (op: 'recruit' | 'smuggle' | 'sabotage' | 'takeover') => void;
  onRebelSecurityUpgrade: (action: 'train' | 'camp_security' | 'bribe_general' | 'bribe_intel' | 'bribe_border') => void;
  onSeekForeignFunding: (backerId: ForeignBackerId) => void;
  onResolveForeignLeak: (
    leak: ForeignLeakState,
    choice: 'deny' | 'scapegoat' | 'flee'
  ) => void;
}

export const SpecialModals: React.FC<SpecialModalsProps> = ({
  state,
  onCloseModal,
  onResolveCoalition,
  onRegisterParty,
  onRebelOp,
  onRebelSecurityUpgrade,
  onSeekForeignFunding,
  onResolveForeignLeak,
}) => {
  const modal = state.activeModal;
  const [partyName, setPartyName] = useState('New Civic Alliance');
  const [shortCode, setShortCode] = useState('NCA');
  const [partyColor, setPartyColor] = useState<CustomPartyColor>('emerald');
  const [ideology, setIdeology] = useState<NpcIdeology>('Reformist');

  const isHandledHere =
    modal.type === 'coalition_negotiation' ||
    modal.type === 'register_party' ||
    modal.type === 'rebel_hq' ||
    modal.type === 'foreign_backers' ||
    modal.type === 'foreign_leak';

  if (!isHandledHere) return null;

  const regCheck = canRegisterBreakawayParty(state);

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="absolute inset-0 z-50 flex items-center justify-center bg-[#1E293B]/65 p-4 backdrop-blur-xs"
    >
      {/* 1. HUNG PARLIAMENT / COALITION NEGOTIATION */}
      {modal.type === 'coalition_negotiation' && (
        <div className="w-full max-w-sm rounded-2xl border-2 border-[#15803D] bg-[#FAFAF9] p-4 text-[#1E293B] shadow-2xl space-y-3 max-h-[88dvh] overflow-y-auto thin-scroll">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[10px] font-extrabold tracking-widest text-[#15803D] uppercase">
                Hung Parliament Bargaining
              </span>
              <h2 className="font-display text-lg font-bold text-[#1E293B]">
                Negotiate Coalition Deal
              </h2>
            </div>
            <button
              type="button"
              onClick={onCloseModal}
              aria-label="Close Coalition Modal"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs">
            <span className="font-bold text-slate-600">
              {getPartyShort(modal.coalition.leadingParty, state.customParty)} Seats:{' '}
              <strong className="text-[#15803D]">
                {modal.coalition.currentSeats}
              </strong>
            </span>
            <span className="font-mono-tabular font-extrabold text-[#1E293B]">
              {modal.coalition.neededSeats} Majority
            </span>
          </div>

          <div className="space-y-2">
            {modal.coalition.options.map((opt) => {
              const dealCost =
                opt.id === 'deal_umbrella' || opt.id === 'deal_AP'
                  ? 20000
                  : opt.id === 'deal_BDP'
                  ? 18000
                  : opt.id === 'deal_BNF'
                  ? 15000
                  : 12000;
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={state.bankBalance < dealCost}
                  onClick={() => onResolveCoalition(opt.id)}
                  className="btn-civic w-full rounded-xl border border-slate-200 bg-white p-3 text-left hover:border-[#15803D] disabled:opacity-45 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <PartyBadge
                        partyId={opt.partnerParty}
                        customParty={state.customParty}
                      />
                      <span className="truncate text-xs font-extrabold text-[#1E293B]">
                        {opt.partnerName}
                      </span>
                    </div>
                    <span className="shrink-0 font-mono-tabular text-[11px] font-extrabold text-[#15803D]">
                      +{opt.seatsAdded} Seats
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600">{opt.conditionText}</p>
                  <div className="text-[10px] font-bold text-[#B45309]">
                    Terms: {opt.cabinetCost}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. REGISTER BREAKAWAY PARTY */}
      {modal.type === 'register_party' && (
        <div className="w-full max-w-sm rounded-2xl border-2 border-[#EAB308] bg-[#FAFAF9] p-4 text-[#1E293B] shadow-2xl space-y-3 max-h-[88dvh] overflow-y-auto thin-scroll">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[10px] font-extrabold tracking-widest text-[#B45309] uppercase">
                Electoral Commission Filing
              </span>
              <h2 className="font-display text-lg font-bold text-[#1E293B]">
                Register Breakaway Party
              </h2>
            </div>
            <button
              type="button"
              onClick={onCloseModal}
              aria-label="Close Register Party Modal"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-2.5">
            <div>
              <label
                htmlFor="breakaway-name"
                className="block text-xs font-bold text-[#1E293B] mb-1"
              >
                Party Name
              </label>
              <input
                id="breakaway-name"
                type="text"
                maxLength={32}
                value={partyName}
                onChange={(e) => setPartyName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#1E293B]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label
                  htmlFor="breakaway-code"
                  className="block text-xs font-bold text-[#1E293B] mb-1"
                >
                  Short Code (Max 5)
                </label>
                <input
                  id="breakaway-code"
                  type="text"
                  maxLength={5}
                  value={shortCode}
                  onChange={(e) => setShortCode(e.target.value.toUpperCase())}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-extrabold uppercase text-[#1E293B]"
                />
              </div>
              <div>
                <label
                  htmlFor="breakaway-ideology"
                  className="block text-xs font-bold text-[#1E293B] mb-1"
                >
                  Ideology
                </label>
                <select
                  id="breakaway-ideology"
                  value={ideology}
                  onChange={(e) => setIdeology(e.target.value as NpcIdeology)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-[#1E293B]"
                >
                  {NPC_IDEOLOGIES.map((id) => (
                    <option key={id} value={id}>
                      {id}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <span className="block text-xs font-bold text-[#1E293B] mb-1.5">
                Banner Color
              </span>
              <div className="grid grid-cols-5 gap-1.5">
                {(Object.keys(CUSTOM_PARTY_COLORS) as CustomPartyColor[]).map(
                  (col) => {
                    const spec = CUSTOM_PARTY_COLORS[col];
                    return (
                      <button
                        key={col}
                        type="button"
                        onClick={() => setPartyColor(col)}
                        className={`rounded-xl border-2 py-1.5 text-[10px] font-extrabold text-white ${
                          partyColor === col
                            ? 'border-[#1E293B] ring-2 ring-[#FACC15]'
                            : 'border-transparent opacity-80'
                        }`}
                        style={{ backgroundColor: spec.hex }}
                      >
                        {spec.label}
                      </button>
                    );
                  }
                )}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-amber-300 bg-amber-50 p-2.5 text-[11px] text-[#92400E] space-y-1">
            <div className="font-extrabold">
              Filing Fee: {formatMoney(regCheck.fee)} ({regCheck.reason})
            </div>
            <div>
              Warning: Your old party will wage a 3-year smear &amp; audit war
              against you (-5% Approval/yr &amp; Year-1 dividend freeze).
            </div>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onCloseModal}
              className="btn-civic flex-1 rounded-xl border border-slate-300 bg-white py-2.5 text-xs font-bold text-slate-700 min-h-[44px]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!regCheck.eligible || state.bankBalance < regCheck.fee}
              onClick={() =>
                onRegisterParty({
                  name: partyName,
                  shortCode,
                  color: partyColor,
                  ideology,
                })
              }
              className="btn-civic flex-1 rounded-xl border border-[#1E293B] bg-[#FACC15] py-2.5 text-xs font-extrabold text-[#1E293B] hover:brightness-105 disabled:opacity-45 min-h-[44px]"
            >
              Found Party
            </button>
          </div>
        </div>
      )}

      {/* 3. REBEL HQ / INSURGENCY MODAL (DEEP CRIMSON #DC2626 ALERT THEME) */}
      {modal.type === 'rebel_hq' && (
        <div className="w-full max-w-sm rounded-2xl border-2 border-[#DC2626] bg-[#FAFAF9] p-4 text-[#1E293B] shadow-2xl space-y-3 max-h-[88dvh] overflow-y-auto thin-scroll">
          <div className="flex items-start justify-between gap-2 rounded-xl bg-[#DC2626] px-3 py-2.5 text-white">
            <div className="flex items-center gap-2">
              <Crosshair className="h-5 w-5 shrink-0" />
              <div>
                <div className="text-[10px] font-extrabold tracking-widest uppercase text-red-100">
                  Clandestine Bush Network
                </div>
                <h2 className="font-display text-base font-bold leading-tight">
                  Underground Rebel HQ
                </h2>
              </div>
            </div>
            <button
              type="button"
              onClick={onCloseModal}
              aria-label="Close Rebel HQ"
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-800 text-white hover:bg-[#1E293B]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="rounded-xl border border-[#DC2626]/30 bg-white p-3 space-y-2 text-xs">
            <div className="flex justify-between font-extrabold">
              <span className="text-[#DC2626]">
                Insurgent Strength: {state.rebel.strength}%
              </span>
              <span className="text-slate-600">
                Cell Loyalty {state.rebel.loyalty}%
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 ring-1 ring-red-200">
              <div
                className="h-full rounded-full bg-[#DC2626] transition-all duration-300"
                style={{ width: `${state.rebel.strength}%` }}
              />
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-[10px] font-bold">
              <div className="rounded-lg bg-slate-50 px-2 py-1 border border-slate-200">
                Efficiency: <span className="text-[#15803D]">{state.rebel.efficiency ?? 15}%</span>
              </div>
              <div className="rounded-lg bg-slate-50 px-2 py-1 border border-slate-200">
                Camp Security: <span className="text-[#15803D]">{state.rebel.campSecurity ?? 15}%</span>
              </div>
              <div className="rounded-lg bg-slate-50 px-2 py-1 border border-slate-200">
                Raid Risk/yr: <span className="text-[#DC2626]">{state.rebel.discoveryRisk ?? 0}%</span>
              </div>
              <div className="rounded-lg bg-slate-50 px-2 py-1 border border-slate-200">
                Upkeep: <span className="text-rose-700">{formatMoney(state.rebel.annualUpkeep ?? 0)}/yr</span>
              </div>
            </div>
            <div className="flex justify-between text-[10px] font-semibold text-slate-500">
              <span>Sabotage Ops: {state.rebel.sabotageCount}</span>
              <span>Army Defense: {state.stateMetrics.militaryStrength}%</span>
            </div>
            {state.rebel.molesSuspected && (
              <div className="rounded-lg bg-rose-50 px-2 py-1 text-[11px] font-bold text-[#DC2626]">
                Warning: State intelligence moles compromised a cell (-18% takeover odds)!
              </div>
            )}
          </div>

          {/* Training, Security & Anti-Discovery Bribes */}
          <div className="space-y-1.5 rounded-xl border border-amber-300 bg-amber-50/70 p-2.5">
            <div className="text-[10px] font-extrabold uppercase text-[#1E293B]">
              Camp Upgrades &amp; Anti-Discovery Bribes
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                disabled={state.actionPoints <= 0 || state.bankBalance < 14000}
                onClick={() => onRebelSecurityUpgrade('train')}
                className="btn-civic rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-left text-[10px] font-extrabold text-[#1E293B] hover:border-[#15803D] disabled:opacity-40"
              >
                Train Rebels ($14k)
                <span className="block text-[9px] font-semibold text-slate-500">+18% Efficiency · +8% Str</span>
              </button>
              <button
                type="button"
                disabled={state.actionPoints <= 0 || state.bankBalance < 18000}
                onClick={() => onRebelSecurityUpgrade('camp_security')}
                className="btn-civic rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-left text-[10px] font-extrabold text-[#1E293B] hover:border-[#15803D] disabled:opacity-40"
              >
                Fortify Camps ($18k)
                <span className="block text-[9px] font-semibold text-slate-500">+20% Security · Clear moles</span>
              </button>
              <button
                type="button"
                disabled={state.actionPoints <= 0 || state.bankBalance < 32000 || state.rebel.bribedGeneral}
                onClick={() => onRebelSecurityUpgrade('bribe_general')}
                className="btn-civic rounded-lg border border-rose-300 bg-white px-2 py-1.5 text-left text-[10px] font-extrabold text-[#1E293B] hover:border-[#DC2626] disabled:opacity-40"
              >
                {state.rebel.bribedGeneral ? 'General Bribed' : 'Bribe General ($32k)'}
                <span className="block text-[9px] font-semibold text-rose-700">-18% Raid · Betrayal risk</span>
              </button>
              <button
                type="button"
                disabled={state.actionPoints <= 0 || state.bankBalance < 26000 || state.rebel.bribedIntel}
                onClick={() => onRebelSecurityUpgrade('bribe_intel')}
                className="btn-civic rounded-lg border border-rose-300 bg-white px-2 py-1.5 text-left text-[10px] font-extrabold text-[#1E293B] hover:border-[#DC2626] disabled:opacity-40"
              >
                {state.rebel.bribedIntel ? 'Intel Chief Bribed' : 'Bribe Intel ($26k)'}
                <span className="block text-[9px] font-semibold text-rose-700">-20% Raid · Kill wiretaps</span>
              </button>
            </div>
            <button
              type="button"
              disabled={state.actionPoints <= 0 || state.bankBalance < 18000 || state.rebel.bribedBorder}
              onClick={() => onRebelSecurityUpgrade('bribe_border')}
              className="btn-civic w-full rounded-lg border border-amber-400 bg-white px-2 py-1.5 text-left text-[10px] font-extrabold text-[#1E293B] hover:border-[#EAB308] disabled:opacity-40"
            >
              {state.rebel.bribedBorder ? 'Border & Media Fixers Bribed' : 'Bribe Border & Media Fixers ($18k)'}
              <span className="block text-[9px] font-semibold text-slate-600">-12% Raid · Protects smuggling routes &amp; buries leaks</span>
            </button>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              disabled={state.actionPoints <= 0 || state.bankBalance < 35000}
              onClick={() => onRebelOp('recruit')}
              className="btn-civic flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white p-2.5 text-left hover:border-[#DC2626] disabled:opacity-45 min-h-[46px]"
            >
              <div>
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#1E293B]">
                  <Users className="h-3.5 w-3.5 text-[#DC2626]" />
                  <span>Recruit Dissident Cells ($35,000)</span>
                </div>
                <div className="text-[10px] text-slate-600">
                  +14% Strength · +14 Heat · Mole &amp; Treason Warrant risk
                </div>
              </div>
              <span className="font-mono-tabular text-[10px] font-extrabold text-[#DC2626]">
                1 AP
              </span>
            </button>

            <button
              type="button"
              disabled={state.actionPoints <= 0 || state.bankBalance < 65000}
              onClick={() => onRebelOp('smuggle')}
              className="btn-civic flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white p-2.5 text-left hover:border-[#DC2626] disabled:opacity-45 min-h-[46px]"
            >
              <div>
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#1E293B]">
                  <ShieldAlert className="h-3.5 w-3.5 text-[#DC2626]" />
                  <span>Smuggle Heavy Arms Cache ($65,000)</span>
                </div>
                <div className="text-[10px] text-slate-600">
                  +22% Strength · 28% intercept risk (1yr jail + 30% account freeze)
                </div>
              </div>
              <span className="font-mono-tabular text-[10px] font-extrabold text-[#DC2626]">
                1 AP
              </span>
            </button>

            <button
              type="button"
              disabled={
                state.actionPoints <= 0 ||
                !state.rebel.active ||
                state.rebel.strength < 20 ||
                state.bankBalance < 25000
              }
              onClick={() => onRebelOp('sabotage')}
              className="btn-civic flex w-full items-center justify-between rounded-xl border border-amber-300 bg-amber-50 p-2.5 text-left hover:border-[#DC2626] disabled:opacity-45 min-h-[46px]"
            >
              <div>
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#1E293B]">
                  <Flame className="h-3.5 w-3.5 text-[#DC2626]" />
                  <span>Sabotage Power Grid &amp; Rail ($25,000)</span>
                </div>
                <div className="text-[10px] text-slate-600">
                  Req 20% Strength · -$280M Ruling Treasury · +1.5% Inflation
                </div>
              </div>
              <span className="font-mono-tabular text-[10px] font-extrabold text-[#DC2626]">
                1 AP
              </span>
            </button>

            <button
              type="button"
              disabled={!state.rebel.active || state.rebel.strength < 50}
              onClick={() => onRebelOp('takeover')}
              className="btn-civic flex w-full items-center justify-between rounded-xl border-2 border-[#DC2626] bg-[#DC2626] p-3 text-left text-white hover:brightness-110 disabled:opacity-45 min-h-[48px]"
            >
              <div>
                <div className="flex items-center gap-1.5 text-xs font-extrabold">
                  <Skull className="h-4 w-4" />
                  <span>Launch Armed Takeover of Capital</span>
                </div>
                <div className="text-[10px] text-red-100">
                  Req 50%+ Strength · Win: Revolutionary President · Loss: Execution / 5yr Prison
                </div>
              </div>
              <span className="shrink-0 rounded bg-white px-1.5 py-0.5 text-[10px] font-extrabold text-[#DC2626]">
                STRIKE
              </span>
            </button>
          </div>
        </div>
      )}

      {/* 4. FOREIGN FUNDING / OUTSIDE BACKERS */}
      {modal.type === 'foreign_backers' && (
        <div className="w-full max-w-sm rounded-2xl border-2 border-[#15803D] bg-[#FAFAF9] p-4 text-[#1E293B] shadow-2xl space-y-3 max-h-[88dvh] overflow-y-auto thin-scroll">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[10px] font-extrabold tracking-widest text-[#15803D] uppercase">
                Cross-Border War Chest
              </span>
              <h2 className="font-display text-lg font-bold text-[#1E293B]">
                Foreign &amp; Outside Backers
              </h2>
            </div>
            <button
              type="button"
              onClick={onCloseModal}
              aria-label="Close Foreign Backers"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs">
            <span className="flex items-center gap-1.5 font-bold text-slate-600">
              <Globe className="h-3.5 w-3.5 text-[#2563EB]" />
              Secret Exposure Risk
            </span>
            <span
              className={`font-mono-tabular font-extrabold ${
                state.foreignExposure >= 35 ? 'text-[#DC2626]' : 'text-[#15803D]'
              }`}
            >
              {state.foreignExposure}% (Leak at 35%+)
            </span>
          </div>

          <div className="space-y-2">
            {FOREIGN_BACKERS.map((b) => {
              const unlocked = canUseForeignBacker(state, b.id);
              const cap = getTierEarningCap(state.office, state.influence);
              const scaledPayout = Math.min(b.cashPersonal, cap);
              const lockHint =
                b.id === 'western_ngo'
                  ? 'Requires Ward Councillor+ or 35+ Influence'
                  : 'Requires Cabinet/Shadow Minister+ or 60+ Influence';

              return (
                <button
                  key={b.id}
                  type="button"
                  disabled={state.actionPoints <= 0 || !unlocked}
                  onClick={() => onSeekForeignFunding(b.id)}
                  className={`btn-civic w-full rounded-xl border p-3 text-left disabled:opacity-45 space-y-1 ${
                    b.id === 'rival_intel'
                      ? 'border-[#DC2626]/40 bg-rose-50/70 hover:border-[#DC2626]'
                      : b.id === 'mining_tycoon'
                      ? 'border-amber-300 bg-amber-50/70 hover:border-[#EAB308]'
                      : 'border-emerald-200 bg-white hover:border-[#15803D]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {b.id === 'western_ngo' ? (
                        <Sparkles className="h-3.5 w-3.5 text-[#15803D]" />
                      ) : b.id === 'mining_tycoon' ? (
                        <Handshake className="h-3.5 w-3.5 text-[#B45309]" />
                      ) : (
                        <AlertTriangle className="h-3.5 w-3.5 text-[#DC2626]" />
                      )}
                      <span className="text-xs font-extrabold text-[#1E293B]">
                        {b.name}
                      </span>
                    </div>
                    <span className="font-mono-tabular text-xs font-extrabold text-[#15803D]">
                      {unlocked ? `+${formatMoney(scaledPayout)}` : 'LOCKED'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600">
                    {unlocked ? b.sub : lockHint}
                  </p>
                  <div className="text-[10px] font-bold text-slate-700">
                    Catch: {b.catchText}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 5. FOREIGN LEAK SCANDAL MODAL (DEEP CRIMSON #DC2626) */}
      {modal.type === 'foreign_leak' && (
        <div className="w-full max-w-sm rounded-2xl border-2 border-[#DC2626] bg-[#FAFAF9] p-4 text-[#1E293B] shadow-2xl space-y-3.5">
          <div className="flex items-start justify-between gap-2 rounded-xl bg-[#DC2626] px-3 py-2.5 text-white">
            <div>
              <span className="text-[10px] font-extrabold tracking-widest uppercase text-red-100">
                National Security Scandal
              </span>
              <h2 className="font-display text-base font-bold leading-tight">
                Foreign Wire Transfers Leaked!
              </h2>
            </div>
            <AlertTriangle className="h-5 w-5 shrink-0" />
          </div>

          <p className="text-xs leading-relaxed text-slate-700">
            Leaked bank receipts expose{' '}
            <strong className="text-[#DC2626]">
              {formatMoney(modal.leak.amountExposed)}
            </strong>{' '}
            wired from <strong>{modal.leak.sourceLabel}</strong>. Headlines call
            you a &ldquo;Foreign Puppet / Traitor&rdquo;.
          </p>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => onResolveForeignLeak(modal.leak, 'deny')}
              className="btn-civic w-full rounded-xl border border-[#DC2626]/40 bg-rose-50 p-3 text-left hover:bg-rose-100 min-h-[48px]"
            >
              <div className="text-xs font-extrabold text-[#DC2626]">
                Deny &amp; Brave the Treason Warrant
              </div>
              <div className="text-[11px] text-rose-700">
                -35% Approval · Treason Warrant blocks future races · +2 Indictments
              </div>
            </button>

            <button
              type="button"
              disabled={state.bankBalance < 60000}
              onClick={() => onResolveForeignLeak(modal.leak, 'scapegoat')}
              className="btn-civic w-full rounded-xl border border-amber-300 bg-amber-50 p-3 text-left hover:bg-amber-100 disabled:opacity-45 min-h-[48px]"
            >
              <div className="text-xs font-extrabold text-[#B45309]">
                Pin It on Senior Campaign Aide ($60,000)
              </div>
              <div className="text-[11px] text-slate-600">
                -22% Approval · Avoids Treason Warrant · +1 Indictment
              </div>
            </button>

            <button
              type="button"
              onClick={() => onResolveForeignLeak(modal.leak, 'flee')}
              className="btn-civic w-full rounded-xl border border-slate-300 bg-white p-3 text-left hover:bg-slate-100 min-h-[48px]"
            >
              <div className="text-xs font-extrabold text-[#1E293B]">
                Flee Capital &amp; Resign Office
              </div>
              <div className="text-[11px] text-slate-600">
                Drop to Citizen · Keep 72% of cash · Clears foreign exposure
              </div>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
