import React, { useEffect, useState } from 'react';
import { formatMoney } from '../game/engine';
import type { BudgetAllocations, BudgetVoteState, GameState } from '../types/game';
import {
  AlertTriangle,
  CheckCircle2,
  Coins,
  Scale,
  SlidersHorizontal,
  Vote,
  X,
} from 'lucide-react';

interface BudgetModalProps {
  state: GameState;
  onCloseModal: () => void;
  onSubmitBudget: (allocations: BudgetAllocations, isRenegotiation: boolean) => void;
  onResolveBudgetVote: (
    vote: BudgetVoteState,
    tactic: 'floor_vote' | 'sweeten_welfare' | 'bribe_whips'
  ) => void;
}

const SLIDER_META: {
  key: keyof BudgetAllocations;
  label: string;
  hint: string;
  accent: string;
}[] = [
  {
    key: 'health',
    label: 'Health & Clinics',
    hint: '20%+ boosts public Approval',
    accent: 'accent-[#15803D]',
  },
  {
    key: 'education',
    label: 'Education & Grants',
    hint: '20%+ lifts Smarts & cuts Unemp',
    accent: 'accent-[#2563EB]',
  },
  {
    key: 'infrastructure',
    label: 'Roads, Rail & Power',
    hint: '22%+ drives GDP & Ward Trust',
    accent: 'accent-[#D97706]',
  },
  {
    key: 'security',
    label: 'Army & Police',
    hint: '22%+ boosts Loyalty (<12% angers)',
    accent: 'accent-[#475569]',
  },
  {
    key: 'welfare',
    label: 'Social Welfare',
    hint: '20%+ wins BNF & Approval (+CPI)',
    accent: 'accent-[#EA580C]',
  },
  {
    key: 'debt',
    label: 'Debt Service',
    hint: 'Retires debt & pleases AP/BCP',
    accent: 'accent-[#7C3AED]',
  },
];

function rebalanceSliders(
  prev: BudgetAllocations,
  changedKey: keyof BudgetAllocations,
  nextVal: number
): BudgetAllocations {
  const clampedVal = Math.max(5, Math.min(60, Math.round(nextVal)));
  const keys = SLIDER_META.map((m) => m.key);
  const others = keys.filter((k) => k !== changedKey);
  const remaining = 100 - clampedVal;
  const currentOthersSum = others.reduce((acc, k) => acc + prev[k], 0);

  const next: BudgetAllocations = { ...prev, [changedKey]: clampedVal };

  if (currentOthersSum <= 0) {
    const share = Math.floor(remaining / others.length);
    others.forEach((k) => {
      next[k] = share;
    });
  } else {
    others.forEach((k) => {
      const scaled = Math.round((prev[k] / currentOthersSum) * remaining);
      next[k] = Math.max(5, Math.min(60, scaled));
    });
  }

  let total = keys.reduce((acc, k) => acc + next[k], 0);
  let guard = 0;
  while (total !== 100 && guard < 40) {
    guard++;
    const diff = 100 - total;
    const candidates = [...others].sort((a, b) =>
      diff > 0 ? next[a] - next[b] : next[b] - next[a]
    );
    const pick = candidates.find((k) =>
      diff > 0 ? next[k] < 60 : next[k] > 5
    );
    if (!pick) break;
    next[pick] += diff > 0 ? 1 : -1;
    total = keys.reduce((acc, k) => acc + next[k], 0);
  }
  return next;
}

const HemicycleSvg: React.FC<{ vote: BudgetVoteState }> = ({ vote }) => {
  const cx = 140;
  const cy = 128;
  const radius = 92;
  const circumference = Math.PI * radius;

  let offsetAcc = 0;
  const partySegments = vote.partyBreakdown.map((p) => {
    const len = (p.seats / 67) * circumference;
    const seg = {
      ...p,
      len,
      dashOffset: -offsetAcc,
    };
    offsetAcc += len;
    return seg;
  });

  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox="0 0 280 144"
        className="w-full max-w-[260px]"
        aria-label="National Assembly Hemicycle Seat Chart"
      >
        {/* Background track */}
        <path
          d={`M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy}`}
          fill="none"
          stroke="#E2E8F0"
          strokeWidth="26"
        />
        {partySegments.map((seg) => (
          <path
            key={seg.partyId}
            d={`M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy}`}
            fill="none"
            stroke={seg.colorHex}
            strokeWidth="26"
            strokeDasharray={`${seg.len} ${circumference}`}
            strokeDashoffset={seg.dashOffset}
          />
        ))}
        {/* Majority 34 marker line */}
        <line
          x1={cx}
          y1={cy - radius - 17}
          x2={cx}
          y2={cy - radius + 17}
          stroke="#1E293B"
          strokeWidth="2"
          strokeDasharray="3 2"
        />
        <text
          x={cx}
          y={cy - 34}
          textAnchor="middle"
          className="fill-[#1E293B] text-[22px] font-extrabold"
          style={{ fontFamily: 'monospace' }}
        >
          {vote.yesVotes}/67
        </text>
        <text
          x={cx}
          y={cy - 14}
          textAnchor="middle"
          className="fill-slate-500 text-[10px] font-bold"
        >
          Projected Yes ({vote.neededVotes} needed)
        </text>
      </svg>
    </div>
  );
};

export const BudgetModal: React.FC<BudgetModalProps> = ({
  state,
  onCloseModal,
  onSubmitBudget,
  onResolveBudgetVote,
}) => {
  const modal = state.activeModal;
  const [alloc, setAlloc] = useState<BudgetAllocations>(
    state.stateMetrics.budgetAllocations
  );
  const [autoBalance, setAutoBalance] = useState(true);

  useEffect(() => {
    if (modal.type === 'national_budget') {
      setAlloc(state.stateMetrics.budgetAllocations);
    }
  }, [modal.type, state.stateMetrics.budgetAllocations]);

  if (modal.type !== 'national_budget' && modal.type !== 'budget_vote') {
    return null;
  }

  const totalPct =
    alloc.health +
    alloc.education +
    alloc.infrastructure +
    alloc.security +
    alloc.welfare +
    alloc.debt;

  const projectedMillions = Math.round(
    Math.max(480, state.stateMetrics.treasury * 0.42 + state.stateMetrics.gdp * 14)
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={
        modal.type === 'national_budget'
          ? 'National Budget Sliders'
          : 'Parliamentary Budget Vote'
      }
      className="absolute inset-0 z-50 flex items-center justify-center bg-[#1E293B]/65 p-4 backdrop-blur-xs"
    >
      {modal.type === 'national_budget' && (
        <div className="w-full max-w-sm rounded-2xl border-2 border-[#15803D] bg-[#FAFAF9] p-4 text-[#1E293B] shadow-2xl space-y-3 max-h-[88dvh] overflow-y-auto thin-scroll">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[10px] font-extrabold tracking-widest text-[#15803D] uppercase">
                {modal.isRenegotiation
                  ? 'Emergency Shutdown Renegotiation'
                  : 'Annual Fiscal Bill'}
              </span>
              <h2 className="font-display text-lg font-bold text-[#1E293B]">
                National Budget Allocation
              </h2>
            </div>
            <button
              type="button"
              onClick={onCloseModal}
              aria-label="Close Budget Sliders"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200 hover:text-[#1E293B]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-white px-2.5 py-2 text-[11px]">
            <div className="flex items-center gap-1.5 min-w-0">
              <SlidersHorizontal className="h-3.5 w-3.5 shrink-0 text-[#15803D]" />
              <span className="font-bold text-slate-700 truncate">
                Env: ${projectedMillions}M
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span
                className={`font-mono-tabular font-extrabold ${
                  totalPct === 100 ? 'text-[#15803D]' : 'text-[#DC2626]'
                }`}
              >
                {totalPct}% / 100%
              </span>
              <button
                type="button"
                onClick={() => setAutoBalance((v) => !v)}
                className={`rounded-lg border px-2 py-0.5 text-[10px] font-extrabold ${
                  autoBalance
                    ? 'border-[#15803D] bg-emerald-100 text-[#15803D]'
                    : 'border-slate-300 bg-slate-100 text-slate-600'
                }`}
              >
                Auto: {autoBalance ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            {SLIDER_META.map((item) => {
              const pct = alloc[item.key];
              const millions = Math.round((pct / 100) * projectedMillions);
              return (
                <div
                  key={item.key}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 space-y-1"
                >
                  <div className="flex items-center justify-between text-xs">
                    <label
                      htmlFor={`budget-${item.key}`}
                      className="font-extrabold text-[#1E293B]"
                    >
                      {item.label}
                    </label>
                    <span className="font-mono-tabular font-extrabold text-[#15803D]">
                      {pct}% (${millions}M)
                    </span>
                  </div>
                  <input
                    id={`budget-${item.key}`}
                    type="range"
                    min={5}
                    max={60}
                    step={1}
                    value={pct}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setAlloc((prev) =>
                        autoBalance
                          ? rebalanceSliders(prev, item.key, val)
                          : { ...prev, [item.key]: val }
                      );
                    }}
                    className={`w-full ${item.accent}`}
                  />
                  <div className="text-[10px] text-slate-500">{item.hint}</div>
                </div>
              );
            })}
          </div>

          {totalPct !== 100 && (
            <div className="rounded-xl border border-[#DC2626]/40 bg-rose-50 px-3 py-2 text-[11px] font-bold text-[#DC2626]">
              Allocations must total exactly 100% before submitting (currently{' '}
              {totalPct}%).
            </div>
          )}

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onCloseModal}
              className="btn-civic flex-1 rounded-xl border border-slate-300 bg-white py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 min-h-[44px]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={totalPct !== 100}
              onClick={() => onSubmitBudget(alloc, modal.isRenegotiation)}
              className="btn-civic flex-1 rounded-xl border border-[#1E293B] bg-[#FACC15] py-2.5 text-xs font-extrabold text-[#1E293B] hover:brightness-105 disabled:opacity-45 min-h-[44px]"
            >
              Submit to Parliament
            </button>
          </div>
        </div>
      )}

      {modal.type === 'budget_vote' && (
        <div className="w-full max-w-sm rounded-2xl border-2 border-[#15803D] bg-[#FAFAF9] p-4 text-[#1E293B] shadow-2xl space-y-3 max-h-[88dvh] overflow-y-auto thin-scroll">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[10px] font-extrabold tracking-widest text-[#15803D] uppercase">
                National Assembly Floor Vote
              </span>
              <h2 className="font-display text-lg font-bold text-[#1E293B]">
                Budget Appropriation Vote
              </h2>
            </div>
            <Vote className="h-5 w-5 text-[#15803D] shrink-0" />
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-2.5">
            <HemicycleSvg vote={modal.vote} />
            <div className="mt-2 space-y-1 border-t border-slate-100 pt-2">
              {modal.vote.partyBreakdown.map((b) => (
                <div
                  key={b.partyId}
                  className="flex items-center justify-between gap-2 text-[11px]"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full border border-[#1E293B]/30"
                      style={{ backgroundColor: b.colorHex }}
                    />
                    <span className="font-extrabold text-[#1E293B]">{b.name}</span>
                    <span className="truncate text-[10px] text-slate-500">
                      · {b.stance}
                    </span>
                  </div>
                  <span className="shrink-0 font-mono-tabular font-extrabold text-[#15803D]">
                    {b.yesVotes}/{b.seats}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {modal.vote.yesVotes < modal.vote.neededVotes && (
            <div className="flex items-center gap-2 rounded-xl border border-[#DC2626]/40 bg-rose-50 px-3 py-2 text-[11px] font-bold text-[#DC2626]">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>
                Short of {modal.vote.neededVotes} votes! Defeat triggers a Government Shutdown.
              </span>
            </div>
          )}

          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => onResolveBudgetVote(modal.vote, 'floor_vote')}
              className="btn-civic flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white p-2.5 text-left hover:border-[#15803D] min-h-[44px]"
            >
              <div>
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#1E293B]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#15803D]" />
                  <span>Hold Standard Floor Vote</span>
                </div>
                <div className="text-[10px] text-slate-600">
                  No extra cost · Uses projected {modal.vote.yesVotes} caucus votes
                </div>
              </div>
              <span className="font-mono-tabular text-[10px] font-extrabold text-[#15803D]">
                1 AP
              </span>
            </button>

            <button
              type="button"
              disabled={state.stateMetrics.treasury < 45}
              onClick={() => onResolveBudgetVote(modal.vote, 'sweeten_welfare')}
              className="btn-civic flex w-full items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 p-2.5 text-left hover:border-[#15803D] disabled:opacity-45 min-h-[44px]"
            >
              <div>
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#15803D]">
                  <Scale className="h-3.5 w-3.5" />
                  <span>Sweeten Rural Clinic &amp; Welfare Grants (-$45M)</span>
                </div>
                <div className="text-[10px] text-slate-600">
                  +9 swing votes · +2% Integrity
                </div>
              </div>
              <span className="font-mono-tabular text-[10px] font-extrabold text-[#15803D]">
                1 AP
              </span>
            </button>

            <button
              type="button"
              disabled={state.bankBalance < 35000}
              onClick={() => onResolveBudgetVote(modal.vote, 'bribe_whips')}
              className="btn-civic flex w-full items-center justify-between rounded-xl border border-rose-300 bg-rose-50 p-2.5 text-left hover:border-[#DC2626] disabled:opacity-45 min-h-[44px]"
            >
              <div>
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#DC2626]">
                  <Coins className="h-3.5 w-3.5" />
                  <span>Bribe Caucus Whips ({formatMoney(35000)})</span>
                </div>
                <div className="text-[10px] text-rose-700">
                  +15 whipped votes · +16 Crime Heat · +1 Indictment
                </div>
              </div>
              <span className="font-mono-tabular text-[10px] font-extrabold text-[#DC2626]">
                1 AP
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
