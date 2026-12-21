import React, { useState } from 'react';
import {
  SHOWROOM_ESTATES,
  SHOWROOM_VEHICLES,
  buyShowroomEstate,
  buyShowroomVehicle,
  formatMoney,
  getActiveShowroomVehicleSpec,
  getCurrentResidenceSummary,
  getPrimaryShowroomEstateSpec,
  getShowroomBillingSummary,
  isSeniorOfficialUnlockedForPresidentialCruiser,
  sellShowroomEstate,
  sellShowroomVehicle,
  setActiveShowroomVehicle,
  setPrimaryShowroomEstate,
  toggleRentOutShowroomEstate,
} from '../game/engine';
import { ShowroomEstateArtwork, ShowroomVehicleArtwork } from './ShowroomArtwork';
import type { GameState, ShowroomEstateId, ShowroomVehicleId } from '../types/game';
import {
  Building2,
  Car,
  CheckCircle2,
  Crown,
  Home,
  KeyRound,
  Lock,
  Shield,
  Sparkles,
  Tag,
} from 'lucide-react';

interface ShowroomPanelProps {
  state: GameState;
  onUpdateState: (next: GameState) => void;
}

type ShowroomFilter = 'all' | 'vehicles' | 'estates';

export const ShowroomPanel: React.FC<ShowroomPanelProps> = ({
  state,
  onUpdateState,
}) => {
  const [filter, setFilter] = useState<ShowroomFilter>('all');
  const [feedback, setFeedback] = useState<{
    tone: 'emerald' | 'amber' | 'rose';
    text: string;
  } | null>(null);
  const [confirmSellVehicleId, setConfirmSellVehicleId] =
    useState<ShowroomVehicleId | null>(null);
  const [confirmSellEstateId, setConfirmSellEstateId] =
    useState<ShowroomEstateId | null>(null);

  const locked = state.inPrisonYears > 0;
  const ownedVehicles = state.ownedVehicles ?? [];
  const ownedEstates = state.ownedShowroomEstates ?? [];
  const rentedOutEstates = state.rentedOutShowroomEstates ?? [];
  const activeVehicle = getActiveShowroomVehicleSpec(state);
  const primaryEstate = getPrimaryShowroomEstateSpec(state);
  const residence = getCurrentResidenceSummary(state);
  const billing = getShowroomBillingSummary(state);
  const presidentialUnlocked = isSeniorOfficialUnlockedForPresidentialCruiser(state);

  const handleActionResult = (res: {
    state: GameState;
    ok: boolean;
    message: string;
  }) => {
    setFeedback({
      tone: res.ok ? 'emerald' : 'amber',
      text: res.message,
    });
    if (res.ok) {
      onUpdateState(res.state);
    }
  };

  return (
    <div data-testid="showroom-panel" className="space-y-3">
      {/* Showroom Portfolio Header & Filter */}
      <section className="rounded-2xl border-2 border-[#15803D]/30 bg-white p-3 shadow-xs space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#15803D] uppercase">
            <Sparkles className="h-4 w-4 text-[#D97706]" />
            <span>Showroom &amp; Real Estate</span>
          </div>
          <span className="font-mono-tabular text-[10.5px] font-extrabold text-slate-600">
            Cash {formatMoney(state.bankBalance)}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 text-[10.5px]">
          <div className="rounded-xl border border-slate-200 bg-[#FAFAF9] p-2">
            <div className="text-[9.5px] font-bold uppercase text-slate-500">
              Active Vehicle ({ownedVehicles.length}/5)
            </div>
            <div className="font-extrabold text-[#1E293B] truncate">
              {activeVehicle ? activeVehicle.name : 'None (Public Transport)'}
            </div>
            <div className="font-mono-tabular text-[9.5px] font-semibold text-slate-500">
              Fleet Upkeep: {formatMoney(Math.round(billing.vehicleUpkeepAnnual / 12))}/mo
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-[#FAFAF9] p-2">
            <div className="text-[9.5px] font-bold uppercase text-slate-500">
              Estates Portfolio ({ownedEstates.length}/4)
            </div>
            <div className="font-extrabold text-[#1E293B] truncate">
              {primaryEstate ? primaryEstate.name : 'No Showroom Estate'}
            </div>
            <div className="font-mono-tabular text-[9.5px] font-semibold text-[#15803D]">
              Rent Yield: +{formatMoney(Math.round(billing.estateRentalIncomeAnnual / 12))}/mo
            </div>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Showroom Market Filter"
          className="flex items-center gap-1 rounded-xl border border-emerald-700/15 bg-[#FAFAF9] p-1"
        >
          {(
            [
              { id: 'all' as ShowroomFilter, label: 'All (9)', icon: Sparkles },
              { id: 'vehicles' as ShowroomFilter, label: 'Pula Motors (5)', icon: Car },
              { id: 'estates' as ShowroomFilter, label: 'Estates (4)', icon: Building2 },
            ]
          ).map((tab) => {
            const Icon = tab.icon;
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`showroom-filter-${tab.id}`}
                onClick={() => setFilter(tab.id)}
                className={`btn-civic flex flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-lg px-1.5 py-1.5 text-[10px] font-extrabold transition-colors ${
                  active
                    ? 'bg-[#15803D] text-white shadow-xs'
                    : 'text-slate-600 hover:bg-emerald-50'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {feedback && (
          <div
            data-testid="showroom-feedback"
            className={`rounded-xl border px-3 py-2 text-[11px] font-bold ${
              feedback.tone === 'emerald'
                ? 'border-emerald-300 bg-emerald-50 text-[#15803D]'
                : feedback.tone === 'rose'
                ? 'border-rose-300 bg-rose-50 text-rose-800'
                : 'border-amber-300 bg-amber-50 text-[#92400E]'
            }`}
          >
            {feedback.text}
          </div>
        )}
      </section>

      {/* SECTION 1: PULA MOTORS (5 VEHICLES) */}
      {(filter === 'all' || filter === 'vehicles') && (
        <section
          data-testid="pula-motors-section"
          className="rounded-2xl border border-[#15803D]/30 bg-white p-3 shadow-xs space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#15803D] uppercase">
              <Car className="h-4 w-4" />
              <span>Pula Motors — Dealership</span>
            </div>
            <span className="text-[10px] font-bold text-slate-500">
              Drive, Influence &amp; Collateral
            </span>
          </div>

          <div className="space-y-3">
            {SHOWROOM_VEHICLES.map((vehicle) => {
              const isOwned = ownedVehicles.includes(vehicle.id);
              const isDriving = isOwned && activeVehicle?.id === vehicle.id;
              const isInherited =
                isOwned && (state.inheritedVehicleIds ?? []).includes(vehicle.id);
              const isLockedByRank =
                Boolean(vehicle.requiresSeniorOfficial) && !presidentialUnlocked;
              const collateralVal = Math.round(vehicle.price * vehicle.collateralPct);
              const resaleVal = Math.round(vehicle.price * 0.85);

              return (
                <div
                  key={vehicle.id}
                  data-testid={`showroom-vehicle-${vehicle.id}`}
                  className={`overflow-hidden rounded-2xl border p-2.5 space-y-2 transition-colors ${
                    isDriving
                      ? 'border-[#15803D] bg-emerald-50/75 ring-1 ring-[#15803D]/30'
                      : isOwned
                      ? 'border-emerald-300 bg-emerald-50/40'
                      : isLockedByRank
                      ? 'border-slate-300 bg-slate-50/80'
                      : 'border-slate-200 bg-[#FAFAF9]'
                  }`}
                >
                  <ShowroomVehicleArtwork vehicleId={vehicle.id} />

                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="text-xs font-extrabold text-[#1E293B]">
                          {vehicle.name}
                        </h3>
                        <span className="rounded bg-slate-200/80 px-1.5 py-0.5 text-[9px] font-bold text-slate-700">
                          {vehicle.tierLabel}
                        </span>
                        {isDriving && (
                          <span className="inline-flex items-center gap-1 rounded bg-[#15803D] px-1.5 py-0.5 text-[9.5px] font-black text-white">
                            <CheckCircle2 className="h-3 w-3" /> Driving
                          </span>
                        )}
                        {isOwned && !isDriving && (
                          <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[9.5px] font-extrabold text-[#15803D]">
                            In Garage
                          </span>
                        )}
                        {isInherited && (
                          <span className="rounded border border-amber-300 bg-amber-100 px-1.5 py-0.5 text-[9.5px] font-extrabold text-[#92400E]">
                            Inherited
                          </span>
                        )}
                        {vehicle.requiresSeniorOfficial && (
                          <span
                            className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[9px] font-extrabold ${
                              isLockedByRank
                                ? 'bg-amber-100 text-[#92400E] border border-amber-300'
                                : 'bg-[#FACC15] text-[#1E293B]'
                            }`}
                          >
                            {isLockedByRank ? (
                              <Lock className="h-2.5 w-2.5" />
                            ) : (
                              <Crown className="h-2.5 w-2.5" />
                            )}
                            Senior Officials
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[10.5px] text-slate-600">
                        {vehicle.description}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="font-mono-tabular text-xs font-black text-[#1E293B]">
                        {formatMoney(vehicle.price)}
                      </div>
                      <div className="font-mono-tabular text-[9.5px] font-bold text-slate-500">
                        {formatMoney(vehicle.monthlyUpkeep)}/mo
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 text-[9.5px] font-bold">
                    <span className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono-tabular text-slate-600">
                      Upkeep {formatMoney(vehicle.monthlyUpkeep)}/mo ({formatMoney(vehicle.annualUpkeep)}/yr)
                    </span>
                    <span className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono-tabular text-slate-600">
                      Collateral {formatMoney(collateralVal)}
                    </span>
                    {vehicle.influenceBonus > 0 && (
                      <span className="rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[#15803D]">
                        +{vehicle.influenceBonus}% Influence{vehicle.isLuxury ? ' & Respect' : ''}
                      </span>
                    )}
                    {vehicle.protectionBonus > 0 && (
                      <span className="inline-flex items-center gap-0.5 rounded border border-blue-200 bg-blue-50 px-1.5 py-0.5 text-[#2563EB]">
                        <Shield className="h-2.5 w-2.5" />+{vehicle.protectionBonus}% Sec
                      </span>
                    )}
                  </div>

                  {isOwned ? (
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      {!isDriving && (
                        <button
                          type="button"
                          disabled={locked}
                          onClick={() =>
                            handleActionResult(setActiveShowroomVehicle(state, vehicle.id))
                          }
                          className="btn-civic rounded-lg bg-[#15803D] px-3 py-1.5 text-[10.5px] font-extrabold text-white hover:bg-[#166534] disabled:opacity-45"
                        >
                          Drive / Use
                        </button>
                      )}
                      {confirmSellVehicleId === vehicle.id ? (
                        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 p-1">
                          <button
                            type="button"
                            onClick={() => {
                              handleActionResult(sellShowroomVehicle(state, vehicle.id));
                              setConfirmSellVehicleId(null);
                            }}
                            className="btn-civic rounded bg-rose-700 px-2.5 py-1 text-[10px] font-extrabold text-white hover:bg-rose-800"
                          >
                            Confirm Sell (+{formatMoney(resaleVal)})
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmSellVehicleId(null)}
                            className="btn-civic rounded border border-slate-300 bg-white px-2 py-1 text-[10px] font-bold text-slate-700"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={locked}
                          onClick={() => setConfirmSellVehicleId(vehicle.id)}
                          className="btn-civic rounded-lg border border-rose-300 bg-rose-50 px-3 py-1.5 text-[10.5px] font-extrabold text-rose-700 hover:bg-rose-100 disabled:opacity-45"
                        >
                          Sell Car (+{formatMoney(resaleVal)})
                        </button>
                      )}
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={
                        locked || isLockedByRank || state.bankBalance < vehicle.price
                      }
                      onClick={() =>
                        handleActionResult(buyShowroomVehicle(state, vehicle.id))
                      }
                      className="btn-civic w-full rounded-xl border border-[#1E293B] bg-[#FACC15] px-3 py-2 text-[11px] font-black text-[#1E293B] shadow-xs hover:brightness-105 disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400"
                    >
                      {isLockedByRank
                        ? 'Locked: Requires MP, Minister, VP, President, or Senior Officer'
                        : state.bankBalance < vehicle.price
                        ? `Need ${formatMoney(vehicle.price)} (${vehicle.name})`
                        : `Buy ${vehicle.name} — ${formatMoney(vehicle.price)}`}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* SECTION 2: BOTSWANA HOUSING & ESTATES (4 REAL ESTATE PROPERTIES) */}
      {(filter === 'all' || filter === 'estates') && (
        <section
          data-testid="botswana-estates-section"
          className="rounded-2xl border border-[#15803D]/30 bg-white p-3 shadow-xs space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#15803D] uppercase">
              <KeyRound className="h-4 w-4" />
              <span>Botswana Housing &amp; Estates</span>
            </div>
            <span className="text-[10px] font-bold text-slate-500">
              Residence, Rent Out &amp; Prestige
            </span>
          </div>

          <div className="space-y-3">
            {SHOWROOM_ESTATES.map((estate) => {
              const isOwned = ownedEstates.includes(estate.id);
              const isPrimary =
                isOwned &&
                primaryEstate?.id === estate.id &&
                !state.primaryHousingId;
              const isRentedOut = rentedOutEstates.includes(estate.id);
              const isInherited =
                isOwned &&
                (state.inheritedShowroomEstateIds ?? []).includes(estate.id);
              const collateralVal = Math.round(estate.price * estate.collateralPct);
              const canRentOut =
                isOwned &&
                (residence.officialTier !== 'none' || !isPrimary);

              return (
                <div
                  key={estate.id}
                  data-testid={`showroom-estate-${estate.id}`}
                  className={`overflow-hidden rounded-2xl border p-2.5 space-y-2 transition-colors ${
                    isPrimary
                      ? 'border-[#15803D] bg-emerald-50/75 ring-1 ring-[#15803D]/30'
                      : isOwned
                      ? 'border-emerald-300 bg-emerald-50/40'
                      : 'border-slate-200 bg-[#FAFAF9]'
                  }`}
                >
                  <ShowroomEstateArtwork estateId={estate.id} />

                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="text-xs font-extrabold text-[#1E293B]">
                          {estate.name}
                        </h3>
                        <span className="rounded bg-slate-200/80 px-1.5 py-0.5 text-[9px] font-bold text-slate-700">
                          {estate.locationLabel}
                        </span>
                        {isPrimary && (
                          <span className="inline-flex items-center gap-1 rounded bg-[#15803D] px-1.5 py-0.5 text-[9.5px] font-black text-white">
                            <Home className="h-3 w-3" /> Primary Residence
                          </span>
                        )}
                        {isOwned && !isPrimary && (
                          <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[9.5px] font-extrabold text-[#15803D]">
                            Owned Estate
                          </span>
                        )}
                        {isRentedOut && (
                          <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[9.5px] font-extrabold text-[#2563EB]">
                            Rented Out (+{formatMoney(estate.monthlyRentIncome)}/mo)
                          </span>
                        )}
                        {isInherited && (
                          <span className="rounded border border-amber-300 bg-amber-100 px-1.5 py-0.5 text-[9.5px] font-extrabold text-[#92400E]">
                            Inherited
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[10.5px] text-slate-600">
                        {estate.description}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="font-mono-tabular text-xs font-black text-[#1E293B]">
                        {formatMoney(estate.price)}
                      </div>
                      <div className="font-mono-tabular text-[9.5px] font-bold text-slate-500">
                        {formatMoney(estate.monthlyUpkeep)}/mo
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 text-[9.5px] font-bold">
                    <span className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono-tabular text-slate-600">
                      Upkeep {formatMoney(estate.monthlyUpkeep)}/mo ({formatMoney(estate.annualUpkeep)}/yr)
                    </span>
                    <span className="rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 font-mono-tabular text-[#15803D]">
                      Rent Yield +{formatMoney(estate.monthlyRentIncome)}/mo
                    </span>
                    <span className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono-tabular text-slate-600">
                      Collateral {formatMoney(collateralVal)}
                    </span>
                    <span className="rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[#92400E]">
                      +{estate.influenceBonus}% Influence{estate.isExecutive ? ' & Elite Status' : ''}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {estate.features.map((feat) => (
                      <span
                        key={feat}
                        className="inline-flex items-center gap-0.5 rounded bg-slate-200/70 px-1.5 py-0.5 text-[9px] font-bold text-slate-700"
                      >
                        <Tag className="h-2.5 w-2.5" />
                        {feat}
                      </span>
                    ))}
                  </div>

                  {isOwned ? (
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      {!isPrimary && (
                        <button
                          type="button"
                          disabled={locked}
                          onClick={() =>
                            handleActionResult(setPrimaryShowroomEstate(state, estate.id))
                          }
                          className="btn-civic rounded-lg bg-[#15803D] px-2.5 py-1.5 text-[10.5px] font-extrabold text-white hover:bg-[#166534] disabled:opacity-45"
                        >
                          Set Primary Residence
                        </button>
                      )}
                      {canRentOut && (
                        <button
                          type="button"
                          disabled={locked}
                          onClick={() =>
                            handleActionResult(toggleRentOutShowroomEstate(state, estate.id))
                          }
                          className={`btn-civic rounded-lg border px-2.5 py-1.5 text-[10.5px] font-extrabold ${
                            isRentedOut
                              ? 'border-blue-300 bg-blue-50 text-[#2563EB] hover:bg-blue-100'
                              : 'border-emerald-300 bg-white text-[#15803D] hover:bg-emerald-50'
                          }`}
                        >
                          {isRentedOut
                            ? 'End Lease'
                            : `Rent Out (+${formatMoney(estate.monthlyRentIncome)}/mo)`}
                        </button>
                      )}
                      {confirmSellEstateId === estate.id ? (
                        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 p-1">
                          <button
                            type="button"
                            onClick={() => {
                              handleActionResult(sellShowroomEstate(state, estate.id));
                              setConfirmSellEstateId(null);
                            }}
                            className="btn-civic rounded bg-rose-700 px-2.5 py-1 text-[10px] font-extrabold text-white hover:bg-rose-800"
                          >
                            Confirm Sell (+{formatMoney(estate.price)})
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmSellEstateId(null)}
                            className="btn-civic rounded border border-slate-300 bg-white px-2 py-1 text-[10px] font-bold text-slate-700"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={locked}
                          onClick={() => setConfirmSellEstateId(estate.id)}
                          className="btn-civic rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1.5 text-[10.5px] font-extrabold text-rose-700 hover:bg-rose-100 disabled:opacity-45"
                        >
                          Sell Property (+{formatMoney(estate.price)})
                        </button>
                      )}
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={locked || state.bankBalance < estate.price}
                      onClick={() =>
                        handleActionResult(buyShowroomEstate(state, estate.id))
                      }
                      className="btn-civic w-full rounded-xl border border-[#1E293B] bg-[#FACC15] px-3 py-2 text-[11px] font-black text-[#1E293B] shadow-xs hover:brightness-105 disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400"
                    >
                      {state.bankBalance < estate.price
                        ? `Need ${formatMoney(estate.price)} (${estate.name})`
                        : `Buy Property — ${formatMoney(estate.price)}`}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
