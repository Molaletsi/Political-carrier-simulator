import React, { useMemo, useState } from 'react';
import {
  addressRankScopedNeed,
  buildRankScopedNeedsForState,
  formatMoney,
  isPlayerLeaderOfOpposition,
} from '../game/engine';
import type { GameState, RankScopedNeed } from '../types/game';
import {
  CheckCircle2,
  ClipboardList,
  Globe2,
  Landmark,
  MapPin,
  TrendingUp,
} from 'lucide-react';
import { CharacterSpeechCard } from './CharacterPortrait';
import { pickNonRepeatingDialogue } from '../data/characterDialogues';

interface RankNeedsPanelProps {
  state: GameState;
  onUpdateState: (next: GameState) => void;
  compact?: boolean;
}

type MpScopeFilter = 'all' | 'constituency' | 'national';

const URGENCY_BADGE: Record<1 | 2 | 3, { label: string; className: string }> = {
  3: { label: 'Urgent', className: 'bg-rose-100 text-rose-700' },
  2: { label: 'Priority', className: 'bg-amber-100 text-[#92400E]' },
  1: { label: 'Routine', className: 'bg-slate-100 text-slate-600' },
};

export const RankNeedsPanel: React.FC<RankNeedsPanelProps> = ({
  state,
  onUpdateState,
  compact = false,
}) => {
  const [mpFilter, setMpFilter] = useState<MpScopeFilter>('all');
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const needs = useMemo(() => buildRankScopedNeedsForState(state), [state]);
  const locked = state.inPrisonYears > 0;
  const ap = state.actionPoints;
  const m = state.stateMetrics;
  const isMp = state.office === 3;
  const isExecutiveOrOppLeader = state.office >= 4;
  const isOppLeader = isPlayerLeaderOfOpposition(state);

  const heading =
    state.office <= 1
      ? 'Community & Village Needs'
      : state.office === 2
      ? 'Ward-Level Needs & Services'
      : state.office === 3
      ? 'Constituency & National Needs'
      : isOppLeader
      ? 'National Oversight & Opposition Priorities'
      : 'National Priorities & Cabinet Briefing';

  const subtitle =
    state.office <= 1
      ? `VDC scope: ${state.homeWard}, ${state.homeVillage}`
      : state.office === 2
      ? `Municipal ward scope: ${state.homeWard}`
      : state.office === 3
      ? `${state.homeVillage} constituency + Republic of ${state.country.name}`
      : `Macroeconomic indicators, ministry delivery & ${state.homeVillage} link`;

  const constituencyNeeds = needs.filter((n) => n.scope === 'constituency');
  const nationalNeeds = needs.filter((n) => n.scope === 'national');
  const resolvedCount = needs.filter((n) => n.resolved).length;
  const citizenVoice = useMemo(() => {
    const unresolved = needs.find((n) => !n.resolved);
    if (!unresolved) {
      return pickNonRepeatingDialogue('worker', 'praised_leadership').line.text;
    }
    const text = `${unresolved.title} ${unresolved.description}`.toLowerCase();
    const sit =
      text.includes('water') || text.includes('borehole')
        ? 'water_borehole'
        : text.includes('road') || text.includes('pothole') || text.includes('tar')
        ? 'road_needs'
        : 'clinic_school';
    return pickNonRepeatingDialogue('worker', sit).line.text;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.year, resolvedCount]);

  const handleAddress = (need: RankScopedNeed) => {
    const res = addressRankScopedNeed(state, need.id);
    setNotice({ ok: res.ok, text: res.message });
    if (res.ok) onUpdateState(res.state);
  };

  const renderNeedRow = (need: RankScopedNeed) => {
    const urg = URGENCY_BADGE[need.urgency];
    const cantAffordCash = need.costCash > 0 && state.bankBalance < need.costCash;
    const cantAffordTreasury = Boolean(
      need.costTreasuryM && state.stateMetrics.treasury < need.costTreasuryM
    );
    const disabled =
      need.resolved || locked || ap <= 0 || cantAffordCash || cantAffordTreasury;
    const costLabel =
      need.costCash > 0
        ? formatMoney(need.costCash)
        : need.costTreasuryM
        ? `$${need.costTreasuryM}M`
        : 'Motion';

    return (
      <div
        key={need.id}
        className={`rounded-xl border p-2.5 space-y-1.5 ${
          need.resolved
            ? 'border-emerald-200 bg-emerald-50/55 opacity-80'
            : 'border-slate-200 bg-[#FAFAF9]'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1">
              <span
                className={`rounded px-1.5 py-0.5 text-[8.5px] font-extrabold uppercase ${urg.className}`}
              >
                {urg.label}
              </span>
              <span className="rounded bg-white border border-slate-200 px-1.5 py-0.5 text-[8.5px] font-bold text-slate-600">
                {need.metricTag}
              </span>
              {need.scope === 'national' && (
                <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[8.5px] font-extrabold text-[#2563EB] uppercase">
                  National
                </span>
              )}
              {need.scope === 'constituency' && (
                <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[8.5px] font-extrabold text-[#15803D] uppercase">
                  Constituency
                </span>
              )}
            </div>
            <div className="mt-1 text-[11px] font-extrabold text-[#1E293B]">
              {need.title}
            </div>
            {!compact && (
              <p className="mt-0.5 text-[10px] text-slate-600 leading-snug">
                {need.description}
              </p>
            )}
            <div className="mt-0.5 text-[9.5px] font-bold text-[#15803D]">
              {need.rewardSummary}
            </div>
          </div>

          <button
            type="button"
            disabled={disabled}
            onClick={() => handleAddress(need)}
            className={`btn-civic shrink-0 rounded-xl px-2.5 py-1.5 text-[10px] font-extrabold min-h-[34px] ${
              need.resolved
                ? 'border border-emerald-300 bg-white text-[#15803D]'
                : 'border border-[#1E293B] bg-[#FACC15] text-[#1E293B] hover:brightness-105 disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400'
            }`}
          >
            {need.resolved ? (
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3" />
                Done
              </span>
            ) : (
              <span>{costLabel}</span>
            )}
          </button>
        </div>
      </div>
    );
  };

  return (
    <section
      aria-label="Rank-Scoped Needs and Priorities"
      className="rounded-2xl border-2 border-[#15803D]/30 bg-white p-3.5 shadow-sm space-y-2.5"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[10px] font-extrabold tracking-wider text-[#15803D] uppercase">
            {isExecutiveOrOppLeader ? (
              <Landmark className="h-3.5 w-3.5" />
            ) : (
              <ClipboardList className="h-3.5 w-3.5" />
            )}
            <span>{heading}</span>
          </div>
          <p className="mt-0.5 text-[10px] font-semibold text-slate-500">
            {subtitle}
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 font-mono-tabular text-[10px] font-extrabold text-[#15803D]">
          {resolvedCount}/{needs.length}
        </span>
      </div>

      <CharacterSpeechCard
        kind="worker"
        seed={`${state.homeWard}_resident`}
        mood={resolvedCount === needs.length && needs.length > 0 ? 'happy' : 'worried'}
        speakerName="Ward Resident"
        speakerRole="Citizen Voice"
        quote={citizenVoice}
        tone={resolvedCount === needs.length && needs.length > 0 ? 'emerald' : 'amber'}
        compact
      />

      {/* Executive / Macro Snapshot Strip for Minister, VP, President, Opposition Leader */}
      {isExecutiveOrOppLeader && (
        <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/60 p-2 text-center">
          <div>
            <div className="text-[9px] font-bold uppercase text-slate-500">Inflation</div>
            <div className="font-mono-tabular text-[11px] font-extrabold text-[#1E293B]">
              {m.inflationRate}%
            </div>
          </div>
          <div>
            <div className="text-[9px] font-bold uppercase text-slate-500">Unemp.</div>
            <div className="font-mono-tabular text-[11px] font-extrabold text-[#1E293B]">
              {m.unemploymentRate}%
            </div>
          </div>
          <div>
            <div className="text-[9px] font-bold uppercase text-slate-500">GDP / Treas</div>
            <div className="font-mono-tabular text-[11px] font-extrabold text-[#15803D]">
              {m.gdpGrowthRate >= 0 ? '+' : ''}
              {m.gdpGrowthRate}% · ${m.treasury}M
            </div>
          </div>
        </div>
      )}

      {/* MP Two-Section Filter Toggle */}
      {isMp && (
        <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-0.5">
          {([
            { id: 'all', label: 'All Needs' },
            { id: 'constituency', label: 'Constituency' },
            { id: 'national', label: 'National' },
          ] as const).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setMpFilter(t.id)}
              className={`rounded-md py-1 text-[9.5px] font-extrabold transition-colors ${
                mpFilter === t.id
                  ? 'bg-white text-[#15803D] shadow-xs'
                  : 'text-slate-600 hover:text-[#1E293B]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}

      {notice && (
        <div
          className={`rounded-xl border px-2.5 py-1.5 text-[10.5px] font-bold ${
            notice.ok
              ? 'border-emerald-300 bg-emerald-50 text-[#15803D]'
              : 'border-rose-300 bg-rose-50 text-rose-700'
          }`}
        >
          {notice.text}
        </div>
      )}

      {isMp ? (
        <div className="space-y-2.5">
          {(mpFilter === 'all' || mpFilter === 'constituency') && (
            <div className="space-y-1.5">
              <div className="flex items-center gap-1 text-[10px] font-extrabold uppercase text-[#15803D]">
                <MapPin className="h-3 w-3" />
                <span>Constituency Priorities ({state.homeVillage})</span>
              </div>
              {constituencyNeeds.map(renderNeedRow)}
            </div>
          )}
          {(mpFilter === 'all' || mpFilter === 'national') && (
            <div className="space-y-1.5 pt-1 border-t border-slate-100">
              <div className="flex items-center gap-1 text-[10px] font-extrabold uppercase text-[#2563EB]">
                <Globe2 className="h-3 w-3" />
                <span>National Assembly Issues</span>
              </div>
              {nationalNeeds.map(renderNeedRow)}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-1.5">
          {(compact ? needs.slice(0, 3) : needs).map(renderNeedRow)}
          {compact && needs.length > 3 && (
            <div className="flex items-center justify-center gap-1 text-[10px] font-bold text-slate-500">
              <TrendingUp className="h-3 w-3 text-[#15803D]" />
              <span>Open Territory tab for all {needs.length} rank-scoped priorities.</span>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
