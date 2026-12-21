import React, { useEffect, useState } from 'react';
import { PORTFOLIO_LABELS } from '../game/constants';
import {
  canAccessNationalBudget,
  formatMoney,
  isActiveInPolitics,
  performCommunityDevelopment,
} from '../game/engine';
import type { CommunityDevKind, GameState, TaxRateTier } from '../types/game';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Building2,
  Coins,
  Droplets,
  Globe,
  Hammer,
  Landmark,
  MapPin,
  Megaphone,
  Music,
  PackageCheck,
  SlidersHorizontal,
  TrendingDown,
  TrendingUp,
  Users,
} from 'lucide-react';
import { TerritoryViewCard } from './TerritoryViewCard';
import { DistrictsPanel } from './DistrictsPanel';
import { CampaignConsole } from './CampaignConsole';
import { RankNeedsPanel } from './RankNeedsPanel';
import { MilestonesLegacyPanel } from './MilestonesLegacyPanel';

export type EconomyActionId =
  | 'econ_infra'
  | 'econ_resource_fair'
  | 'econ_resource_kickback'
  | 'econ_crackdown_evasion'
  | 'econ_privatize'
  | 'econ_nationalize'
  | 'econ_trade_deal'
  | 'econ_imf_loan'
  | 'econ_print_money';

export type SecurityActionId =
  | 'expand_army_gear'
  | 'army_pay_raise'
  | 'army_pay_cut'
  | 'modernize_barracks'
  | 'expand_police_units'
  | 'police_pay_raise'
  | 'police_pay_cut';

interface StateTabProps {
  state: GameState;
  onCampaignSettlement: (settlementId: string) => void;
  onInvestSettlement: (settlementId: string) => void;
  onActOnWard: (wardId: string, mode: 'rally' | 'bribe_leaders') => void;
  onEconomyAction: (action: EconomyActionId) => void;
  onProposeTaxChange: (taxRate: TaxRateTier) => void;
  onPayOffDebt: (amountMillions: number) => void;
  onManageSecurityApparatus: (action: SecurityActionId) => void;
  onOpenPersonnelModal: () => void;
  onOpenBudget: (isRenegotiation: boolean) => void;
  onUpdateState: (next: GameState) => void;
  navRequest?: {
    subTab: StateSubTab;
    nonce: number;
  } | null;
}

type StateSubTab = 'settlements' | 'districts' | 'economy';

const CREDIT_BADGE: Record<string, string> = {
  AAA: 'bg-[#15803D] text-white',
  AA: 'bg-emerald-600 text-white',
  BBB: 'bg-[#FACC15] text-[#1E293B]',
  BB: 'bg-amber-500 text-white',
  B: 'bg-orange-600 text-white',
  Junk: 'bg-rose-700 text-white',
};

export const StateTab: React.FC<StateTabProps> = ({
  state,
  onCampaignSettlement,
  onInvestSettlement,
  onActOnWard,
  onEconomyAction,
  onProposeTaxChange,
  onPayOffDebt,
  onOpenBudget,
  onUpdateState,
  navRequest,
}) => {
  const inPolitics = isActiveInPolitics(state);
  const [subTab, setSubTab] = useState<StateSubTab>(
    navRequest?.subTab ?? (inPolitics ? 'districts' : 'settlements')
  );
  const [payDraft, setPayDraft] = useState<number>(150);
  const canBudget = canAccessNationalBudget(state);
  const activeSubTab: StateSubTab =
    !inPolitics && subTab === 'districts' ? 'settlements' : subTab;
  const navNonce = navRequest?.nonce ?? 0;
  const navSubTab = navRequest?.subTab ?? null;

  useEffect(() => {
    if (!navNonce || !navSubTab) return;
    setSubTab(navSubTab);
  }, [navNonce, navSubTab]);

  const m = state.stateMetrics;
  const ap = state.actionPoints;
  const locked = state.inPrisonYears > 0;
  const canManageEconomy = state.office >= 4 && !locked;
  const visibleSettlements =
    state.office >= 6
      ? state.settlements
      : state.settlements.filter((s) =>
          s.name.toLowerCase().includes(state.homeVillage.toLowerCase())
        );

  const treasuryDelta = m.treasury - m.previousTreasury;
  const inflDelta = Number((m.inflationRate - m.previousInflation).toFixed(1));
  const unempDelta = Number((m.unemploymentRate - m.previousUnemployment).toFixed(1));
  const estAnnualInterest = Math.round(m.nationalDebt * (m.interestRate / 100) * 0.45);
  const maxPayableDebt = Math.max(0, Math.min(m.treasury, m.nationalDebt));
  const safePayAmount = Math.min(payDraft, maxPayableDebt);

  const finMinister = state.personnel.find(
    (p) => p.alive && !p.retired && p.portfolio === 'Finance'
  );
  const devProjects = state.communityDevProjects ?? {
    musicShows: 0,
    foodMedicineDrives: 0,
    boreholesBuilt: 0,
  };

  return (
    <div className="space-y-3 p-3.5">
      {/* Sub-Navigation (Battlegrounds hidden in Ordinary Life; Security moved inside Politics -> Ministry) */}
      <div
        className={`grid gap-1 rounded-xl border border-emerald-700/20 bg-white p-1 shadow-xs ${
          inPolitics ? 'grid-cols-3' : 'grid-cols-2'
        }`}
      >
        {inPolitics && (
          <button
            type="button"
            onClick={() => setSubTab('districts')}
            className={`btn-civic rounded-lg py-2 text-[10px] font-extrabold transition-colors whitespace-nowrap ${
              activeSubTab === 'districts'
                ? 'bg-[#15803D] text-white shadow-xs'
                : 'text-slate-600 hover:bg-emerald-50'
            }`}
          >
            Battlegrounds
          </button>
        )}
        <button
          type="button"
          onClick={() => setSubTab('settlements')}
          className={`btn-civic rounded-lg py-2 text-[10px] font-extrabold transition-colors whitespace-nowrap ${
            activeSubTab === 'settlements'
              ? 'bg-[#15803D] text-white shadow-xs'
              : 'text-slate-600 hover:bg-emerald-50'
          }`}
        >
          Territory
        </button>
        <button
          type="button"
          onClick={() => setSubTab('economy')}
          className={`btn-civic rounded-lg py-2 text-[10px] font-extrabold transition-colors whitespace-nowrap ${
            activeSubTab === 'economy'
              ? 'bg-[#FACC15] text-[#1E293B] shadow-xs'
              : 'text-slate-600 hover:bg-amber-50'
          }`}
        >
          Economy
        </button>
      </div>

      {activeSubTab === 'districts' && (
        <DistrictsPanel state={state} onUpdateState={onUpdateState} />
      )}

      {/* SUBTAB 1: TERRITORY VIEW CARD + OWN VILLAGE/WARD (ALL IF PRESIDENT) */}
      {activeSubTab === 'settlements' && (
        <div className="space-y-2.5">
          <TerritoryViewCard state={state} onActOnWard={onActOnWard} />
          <CampaignConsole state={state} onUpdateState={onUpdateState} />
          <RankNeedsPanel state={state} onUpdateState={onUpdateState} />

          <div className="rounded-2xl border border-emerald-200 bg-white p-3 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-[#15803D]">
                {state.office >= 6
                  ? `${state.country.flag} All National Constituencies`
                  : `${state.homeWard}, ${state.homeVillage} (Your Area)`}
              </span>
              <span className="font-mono-tabular text-[11px] font-extrabold text-[#15803D]">
                {ap} AP left
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-slate-600">
              {state.office >= 6
                ? 'As President, you oversee every village and town across the Republic.'
                : 'Focused strictly on your own Village / Ward / Constituency. National territories unlock when you become President.'}
            </p>
          </div>

          {visibleSettlements.map((s) => {
            const total = Math.max(1, s.loyalists + s.opposition);
            const loyalPct = Math.round((s.loyalists / total) * 100);
            const oppPct = 100 - loyalPct;
            const campCost = s.kind === 'Village' ? 1200 : 3500;
            const usesTreasury = state.office >= 4;
            const isHome = s.name
              .toLowerCase()
              .includes(state.homeVillage.toLowerCase());
            const investLabel = usesTreasury
              ? `Invest $${s.kind === 'Village' ? 65 : 160}M`
              : `Develop ${formatMoney(s.kind === 'Village' ? 2800 : 8500)}`;

            return (
              <div
                key={s.id}
                className={`rounded-2xl border p-3 shadow-xs space-y-2 ${
                  isHome
                    ? 'border-[#EAB308] bg-amber-50/50'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {s.kind === 'Village' ? (
                        <MapPin className="h-3.5 w-3.5 text-[#15803D]" />
                      ) : (
                        <Building2 className="h-3.5 w-3.5 text-[#2563EB]" />
                      )}
                      <h3 className="text-xs font-extrabold text-[#1E293B]">
                        {s.name}
                      </h3>
                      <span className="text-[10px] font-bold text-slate-500">
                        · {s.kind}
                      </span>
                      {isHome && (
                        <span className="rounded bg-[#FACC15] px-1.5 py-0 text-[9px] font-extrabold text-[#1E293B]">
                          Home Root
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 flex flex-wrap gap-x-2 text-[10px] font-medium text-slate-600 tabular-nums">
                      <span>Pop {s.population.toLocaleString('en-US')}</span>
                      <span>· Dev {s.development}%</span>
                      <span>· Unemp {s.unemployment}%</span>
                    </div>
                  </div>
                </div>

                {/* Loyalists vs Opposition Split Bar */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] font-mono-tabular">
                    <span className="font-extrabold text-[#15803D]">
                      Loyalists: {s.loyalists.toLocaleString('en-US')} ({loyalPct}%)
                    </span>
                    <span className="font-extrabold text-[#2563EB]">
                      Opposition: {s.opposition.toLocaleString('en-US')} ({oppPct}%)
                    </span>
                  </div>
                  <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100 ring-1 ring-slate-200">
                    <div
                      className="h-full bg-[#15803D] transition-all duration-300"
                      style={{ width: `${loyalPct}%` }}
                    />
                    <div
                      className="h-full bg-[#2563EB] transition-all duration-300"
                      style={{ width: `${oppPct}%` }}
                    />
                  </div>
                </div>

                {inPolitics ? (
                  <div className="grid grid-cols-2 gap-2 pt-0.5">
                    <button
                      type="button"
                      disabled={locked || ap <= 0 || state.bankBalance < campCost}
                      onClick={() => onCampaignSettlement(s.id)}
                      className="btn-civic inline-flex items-center justify-center gap-1 rounded-xl border border-[#1E293B] bg-[#FACC15] py-1.5 text-[11px] font-extrabold text-[#1E293B] hover:brightness-105 disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400 min-h-[38px]"
                    >
                      <Megaphone className="h-3 w-3" />
                      <span>Campaign {formatMoney(campCost)}</span>
                    </button>

                    <button
                      type="button"
                      disabled={
                        locked ||
                        ap <= 0 ||
                        (usesTreasury
                          ? state.stateMetrics.treasury <
                            (s.kind === 'Village' ? 65 : 160)
                          : state.bankBalance <
                            (s.kind === 'Village' ? 2800 : 8500))
                      }
                      onClick={() => onInvestSettlement(s.id)}
                      className="btn-civic inline-flex items-center justify-center gap-1 rounded-xl border border-[#15803D] bg-emerald-50 py-1.5 text-[11px] font-extrabold text-[#15803D] hover:bg-emerald-100 disabled:opacity-40 min-h-[38px]"
                    >
                      <Hammer className="h-3 w-3" />
                      <span>{investLabel}</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-1.5 pt-1 border-t border-amber-200/70">
                    <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] font-bold text-[#15803D]">
                      <span>Community Development Actions (No Campaigning)</span>
                      <span className="font-mono-tabular text-slate-600">
                        Shows {devProjects.musicShows} · Drives {devProjects.foodMedicineDrives} · Boreholes {devProjects.boreholesBuilt}
                      </span>
                    </div>
                    {(
                      [
                        {
                          kind: 'music_show' as CommunityDevKind,
                          title: 'Host Music Show / Artist Festival',
                          sub: '+7% Trust · +10 Recog · +900 Followers',
                          cost: 8500,
                          icon: Music,
                        },
                        {
                          kind: 'food_medicine' as CommunityDevKind,
                          title: 'Donate Food Parcels & Clinic Medicine',
                          sub: '+12% Trust · +8% Appr · +7% Integrity',
                          cost: 14000,
                          icon: PackageCheck,
                        },
                        {
                          kind: 'borehole_solar' as CommunityDevKind,
                          title: 'Drill Solar Borehole & Water Pump',
                          sub: '+20% Trust · +14% Dev · +14 Recog · +10% Int',
                          cost: 45000,
                          icon: Droplets,
                        },
                      ] as const
                    ).map((dev) => {
                      const DevIcon = dev.icon;
                      return (
                        <button
                          key={dev.kind}
                          type="button"
                          disabled={locked || ap <= 0 || state.bankBalance < dev.cost}
                          onClick={() =>
                            onUpdateState(performCommunityDevelopment(state, dev.kind))
                          }
                          className="btn-civic flex w-full items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-white px-2.5 py-2 text-left hover:border-[#15803D] disabled:opacity-45 min-h-[42px]"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <DevIcon className="h-4 w-4 shrink-0 text-[#15803D]" />
                            <div className="min-w-0">
                              <div className="truncate text-[11px] font-extrabold text-[#1E293B]">
                                {dev.title}
                              </div>
                              <div className="text-[10px] text-slate-600">{dev.sub}</div>
                            </div>
                          </div>
                          <span className="shrink-0 rounded-lg bg-[#FACC15] px-2 py-1 font-mono-tabular text-[10px] font-extrabold text-[#1E293B]">
                            P{dev.cost.toLocaleString('en-US')}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* SUBTAB 2: NATIONAL ECONOMY, REVENUE & DEBT MANAGEMENT */}
      {activeSubTab === 'economy' && (
        <div className="space-y-3">
          {/* Header + Credit Rating */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-extrabold tracking-wider text-[#15803D] uppercase">
              {state.country.flag} Treasury &amp; Macro Dashboard
            </h2>
            <div className="flex items-center gap-1.5">
              {m.sanctionsActive && (
                <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-extrabold text-rose-700">
                  Sanctions
                </span>
              )}
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                  CREDIT_BADGE[m.creditRating] ?? 'bg-slate-200 text-slate-800'
                }`}
              >
                Credit {m.creditRating} ({m.interestRate}%)
              </span>
            </div>
          </div>

          {/* 4 Live Macro Cards with YoY Trend Arrows */}
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-2.5 shadow-xs">
              <div className="flex items-center justify-between text-[10px] font-bold text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Landmark className="h-3.5 w-3.5 text-[#15803D]" />
                  Treasury Cash
                </span>
                <span
                  className={`inline-flex items-center font-mono-tabular ${
                    treasuryDelta >= 0 ? 'text-[#15803D]' : 'text-rose-600'
                  }`}
                >
                  {treasuryDelta >= 0 ? (
                    <ArrowUpRight className="h-3 w-3" />
                  ) : (
                    <ArrowDownRight className="h-3 w-3" />
                  )}
                  {treasuryDelta >= 0 ? '+' : ''}
                  {treasuryDelta}M
                </span>
              </div>
              <div className="font-mono-tabular mt-1 text-sm font-extrabold text-[#1E293B]">
                ${m.treasury.toLocaleString('en-US')}M
              </div>
              <div className="text-[10px] text-slate-500">
                Enterprises: {m.stateEnterprises.replace('_', ' ')}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-2.5 shadow-xs">
              <div className="flex items-center justify-between text-[10px] font-bold text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Globe className="h-3.5 w-3.5 text-[#2563EB]" />
                  National GDP
                </span>
                <span
                  className={`inline-flex items-center font-mono-tabular ${
                    m.gdpGrowthRate >= 0 ? 'text-[#15803D]' : 'text-rose-600'
                  }`}
                >
                  {m.gdpGrowthRate >= 0 ? (
                    <TrendingUp className="h-3 w-3 mr-0.5" />
                  ) : (
                    <TrendingDown className="h-3 w-3 mr-0.5" />
                  )}
                  {m.gdpGrowthRate >= 0 ? '+' : ''}
                  {m.gdpGrowthRate}%
                </span>
              </div>
              <div className="font-mono-tabular mt-1 text-sm font-extrabold text-[#1E293B]">
                ${m.gdp.toFixed(1)}B
              </div>
              <div className="text-[10px] text-slate-500">
                Min Wage ${m.minimumWage}/mo
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-2.5 shadow-xs">
              <div className="flex items-center justify-between text-[10px] font-bold text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <AlertTriangle className="h-3.5 w-3.5 text-orange-600" />
                  National Debt
                </span>
                <span className="font-mono-tabular text-orange-700">
                  ~${estAnnualInterest}M/yr
                </span>
              </div>
              <div className="font-mono-tabular mt-1 text-sm font-extrabold text-[#1E293B]">
                ${m.nationalDebt.toLocaleString('en-US')}M
              </div>
              <div className="text-[10px] text-slate-500">
                Ratio {((m.nationalDebt / (m.gdp * 1000)) * 100).toFixed(0)}% of GDP
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-2.5 shadow-xs">
              <div className="flex items-center justify-between text-[10px] font-bold text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3.5 w-3.5 text-[#2563EB]" />
                  Inflation / Jobs
                </span>
                <span
                  className={`font-mono-tabular ${
                    inflDelta > 0 || unempDelta > 0
                      ? 'text-rose-600'
                      : 'text-[#15803D]'
                  }`}
                >
                  {inflDelta >= 0 ? `+${inflDelta}` : inflDelta}% CPI
                </span>
              </div>
              <div className="font-mono-tabular mt-1 text-sm font-extrabold text-[#1E293B]">
                {m.inflationRate}% / {m.unemploymentRate}%
              </div>
              <div className="text-[10px] text-slate-500">
                {m.austerityActive ? 'IMF Austerity Active' : `School: ${m.schoolAllowance}`}
              </div>
            </div>
          </div>

          {/* Finance Minister Performance Impact */}
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-2.5 text-[11px]">
            <div className="flex items-center justify-between font-extrabold text-[#15803D]">
              <span>Finance Minister Desk</span>
              <span>
                {finMinister
                  ? `${finMinister.name} (${finMinister.competence}% Smarts)`
                  : 'Vacant'}
              </span>
            </div>
            <p className="mt-0.5 text-slate-600">
              {finMinister
                ? finMinister.integrity < 45
                  ? `Warning: Low Integrity (${finMinister.integrity}%) causes annual Treasury skim! Fire them in Roster.`
                  : `Clean tax collection efficiency active (Integrity ${finMinister.integrity}%).`
                : 'Appoint a high-competence, high-integrity Finance Minister in the Personnel Roster to boost tax intake.'}
            </p>
          </div>

          {m.governmentShutdown && (
            <div className="rounded-2xl border-2 border-[#DC2626] bg-rose-50 p-3 text-xs space-y-2">
              <div className="flex items-center justify-between font-extrabold text-[#DC2626]">
                <span>GOVERNMENT SHUTDOWN ACTIVE</span>
                <span>-1.4% GDP/yr</span>
              </div>
              <p className="text-[11px] text-rose-800">
                Parliament rejected the budget. Ministries are frozen until you
                pass a compromise allocation!
              </p>
              {canBudget && (
                <button
                  type="button"
                  onClick={() => onOpenBudget(true)}
                  className="btn-civic w-full rounded-xl bg-[#DC2626] py-2 text-xs font-extrabold text-white hover:brightness-110 min-h-[40px]"
                >
                  Renegotiate National Budget
                </button>
              )}
            </div>
          )}

          {/* National Budget Allocation Sliders Card */}
          <section className="rounded-2xl border-2 border-[#15803D]/35 bg-white p-3 shadow-sm space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#15803D]">
                <SlidersHorizontal className="h-4 w-4" />
                <span>National Budget Allocation (100%)</span>
              </div>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                  m.budgetSubmittedThisYear
                    ? 'bg-emerald-100 text-[#15803D]'
                    : 'bg-amber-100 text-[#B45309]'
                }`}
              >
                {m.budgetSubmittedThisYear ? 'Passed' : 'Pending'}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1 text-[10px] font-bold text-slate-600 tabular-nums">
              <span>Health {m.budgetAllocations.health}%</span>
              <span>Edu {m.budgetAllocations.education}%</span>
              <span>Infra {m.budgetAllocations.infrastructure}%</span>
              <span>Sec {m.budgetAllocations.security}%</span>
              <span>Welf {m.budgetAllocations.welfare}%</span>
              <span>Debt {m.budgetAllocations.debt}%</span>
            </div>
            <button
              type="button"
              disabled={!canBudget}
              onClick={() => onOpenBudget(m.governmentShutdown)}
              className="btn-civic flex w-full items-center justify-center gap-2 rounded-xl border border-[#1E293B] bg-[#FACC15] py-2 text-xs font-extrabold text-[#1E293B] hover:brightness-105 disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400 min-h-[42px]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>
                {canBudget
                  ? 'Open National Budget Sliders'
                  : 'Requires Finance Minister, VP/Opp Leader, or President'}
              </span>
            </button>
          </section>

          {!canManageEconomy && (
            <div className="rounded-2xl border border-amber-300 bg-amber-50 p-3 text-[11px] font-semibold text-[#92400E]">
              National fiscal controls unlock at <span className="font-extrabold">Cabinet Minister (Office 4+)</span>. Opposition &amp; junior lawmakers can track economic distress above to gain protest/debate leverage.
            </div>
          )}

          {/* Taxation Tier Selector */}
          <section className="rounded-2xl border border-slate-200 bg-white p-3 shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-[#1E293B]">
                National Tax Policy
              </span>
              <span className="text-[10px] font-bold uppercase text-[#15803D]">
                Current: {m.taxRate}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(['low', 'balanced', 'high'] as TaxRateTier[]).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  disabled={!canManageEconomy || m.taxRate === tier}
                  onClick={() => onProposeTaxChange(tier)}
                  className={`btn-civic rounded-xl border py-2 text-[11px] font-extrabold capitalize min-h-[38px] ${
                    m.taxRate === tier
                      ? 'border-[#1E293B] bg-[#FACC15] text-[#1E293B]'
                      : 'border-slate-200 bg-[#FAFAF9] text-slate-700 hover:border-[#15803D] disabled:opacity-45'
                  }`}
                >
                  {tier === 'high' ? 'High (Vote)' : tier}
                </button>
              ))}
            </div>
          </section>

          {/* Revenue & GDP Growth Actions */}
          <section className="space-y-1.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold tracking-wider text-slate-700 uppercase">
                Revenue &amp; Growth Levers
              </h3>
              <span className="font-mono-tabular text-[11px] font-bold text-[#15803D]">
                {ap} AP left
              </span>
            </div>

            {[
              {
                id: 'econ_infra' as EconomyActionId,
                title: 'Roads, Power & Rail Corridor (-$260M)',
                sub: '+4.5% GDP · -1.4% Unemp · +6% Approval',
                disabled: m.treasury < 260,
                tone: 'border-emerald-200 bg-white',
              },
              {
                id: 'econ_resource_fair' as EconomyActionId,
                title: 'Fair Energy & Mining Royalties (-$180M)',
                sub: '+$440M Gross Treasury · +3.5% GDP · +4% Integrity',
                disabled: m.treasury < 180,
                tone: 'border-emerald-200 bg-white',
              },
              {
                id: 'econ_resource_kickback' as EconomyActionId,
                title: 'Secret Resource Concession Kickback (-$120M)',
                sub: '+Personal Cash Cut · Lowball Treasury return · +18 Heat',
                disabled: m.treasury < 120,
                tone: 'border-rose-200 bg-rose-50/70',
              },
              {
                id: 'econ_crackdown_evasion' as EconomyActionId,
                title: 'Tax Evasion & Anti-Graft Crackdown',
                sub: '+$280M Treasury · +10% Integrity · Angers corrupt elites',
                disabled: false,
                tone: 'border-blue-200 bg-white',
              },
              {
                id: 'econ_trade_deal' as EconomyActionId,
                title: 'Regional Trade & Export Pact',
                sub: '+$180M–$300M Treasury · +3% GDP · Clears sanctions',
                disabled: false,
                tone: 'border-emerald-200 bg-white',
              },
              {
                id: 'econ_privatize' as EconomyActionId,
                title: 'Privatize State Utilities',
                sub: '+$520M Windfall · +GDP Efficiency · -4% Approval',
                disabled: m.stateEnterprises === 'privatized',
                tone: 'border-amber-200 bg-white',
              },
              {
                id: 'econ_nationalize' as EconomyActionId,
                title: 'Nationalize Strategic Industries (-$240M)',
                sub: 'Steady +$75M/yr state income · -1.1% Unemp',
                disabled: m.stateEnterprises === 'state_owned' || m.treasury < 240,
                tone: 'border-emerald-200 bg-white',
              },
            ].map((act) => (
              <button
                key={act.id}
                type="button"
                disabled={!canManageEconomy || ap <= 0 || act.disabled}
                onClick={() => onEconomyAction(act.id)}
                className={`btn-civic flex w-full items-center justify-between gap-2 rounded-2xl border px-3 py-2 text-left shadow-xs hover:border-[#15803D] disabled:opacity-45 min-h-[44px] ${act.tone}`}
              >
                <div>
                  <div className="text-xs font-extrabold text-[#1E293B]">
                    {act.title}
                  </div>
                  <div className="text-[10px] text-slate-600">{act.sub}</div>
                </div>
                <span className="shrink-0 font-mono-tabular text-[10px] font-extrabold text-[#15803D]">
                  1 AP
                </span>
              </button>
            ))}
          </section>

          {/* Debt & Lending Panel with Slider */}
          <section className="rounded-2xl border-2 border-[#EAB308] bg-white p-3 shadow-sm space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#1E293B]">
                <Coins className="h-4 w-4 text-[#B45309]" />
                <span>National Debt &amp; Lending</span>
              </div>
              <span className="font-mono-tabular text-[11px] font-extrabold text-orange-700">
                ${m.nationalDebt.toLocaleString('en-US')}M Owed
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-[11px] font-bold text-slate-600">
                <label htmlFor="debt-pay-slider">Pay Off Debt Amount</label>
                <span className="font-mono-tabular text-[#15803D]">
                  ${safePayAmount.toLocaleString('en-US')}M
                </span>
              </div>
              <input
                id="debt-pay-slider"
                type="range"
                min={0}
                max={Math.max(10, maxPayableDebt)}
                step={10}
                value={safePayAmount}
                disabled={!canManageEconomy || maxPayableDebt <= 0}
                onChange={(e) => setPayDraft(Number(e.target.value))}
                className="w-full accent-[#15803D]"
              />
              <div className="grid grid-cols-4 gap-1.5">
                {[0.1, 0.25, 0.5, 1].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    disabled={!canManageEconomy || maxPayableDebt <= 0}
                    onClick={() =>
                      setPayDraft(Math.round(maxPayableDebt * pct))
                    }
                    className="rounded-lg border border-slate-200 bg-[#FAFAF9] py-1 text-[10px] font-extrabold text-slate-700 hover:border-[#15803D] disabled:opacity-40"
                  >
                    {pct === 1 ? 'Max' : `${pct * 100}%`}
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={!canManageEconomy || safePayAmount <= 0}
                onClick={() => onPayOffDebt(safePayAmount)}
                className="btn-civic w-full rounded-xl border border-[#1E293B] bg-[#FACC15] py-2 text-xs font-extrabold text-[#1E293B] hover:brightness-105 disabled:opacity-45 min-h-[40px]"
              >
                Pay Off ${safePayAmount.toLocaleString('en-US')}M Debt
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                disabled={!canManageEconomy || ap <= 0}
                onClick={() => onEconomyAction('econ_imf_loan')}
                className="btn-civic rounded-xl border border-blue-200 bg-blue-50 p-2 text-left hover:bg-blue-100 disabled:opacity-45 min-h-[44px]"
              >
                <div className="text-[11px] font-extrabold text-[#2563EB]">
                  IMF Loan (Vote)
                </div>
                <div className="text-[10px] text-slate-600">
                  +$900M · Requires Austerity
                </div>
              </button>

              <button
                type="button"
                disabled={!canManageEconomy || ap <= 0}
                onClick={() => onEconomyAction('econ_print_money')}
                className="btn-civic rounded-xl border border-rose-300 bg-rose-50 p-2 text-left hover:bg-rose-100 disabled:opacity-45 min-h-[44px]"
              >
                <div className="text-[11px] font-extrabold text-rose-700">
                  Print Money (+$600M)
                </div>
                <div className="text-[10px] text-rose-600">
                  +9.5% Inflation · -14% Appr
                </div>
              </button>
            </div>
          </section>

          <MilestonesLegacyPanel state={state} />
        </div>
      )}
    </div>
  );
};
