import React from 'react';
import { PARTY_BADGE_COLORS } from '../game/engine';
import type { GeneralElectionPerformanceBreakdown } from '../types/game';
import { Award, TrendingDown, TrendingUp } from 'lucide-react';

interface ElectionPerformanceCardProps {
  performance: GeneralElectionPerformanceBreakdown;
}

export const ElectionPerformanceCard: React.FC<ElectionPerformanceCardProps> = ({
  performance,
}) => {
  const positiveMargin = performance.marginPct >= 0;
  const marginLabel = positiveMargin
    ? `+${performance.marginPct}% ahead (+${performance.marginVotes.toLocaleString('en-US')} votes)`
    : `${performance.marginPct}% behind leader (${performance.marginVotes.toLocaleString('en-US')} votes)`;

  return (
    <div
      data-testid="general-election-performance"
      className={`rounded-xl border-2 p-2.5 space-y-2 ${
        performance.won
          ? 'border-[#15803D] bg-emerald-50/70'
          : 'border-amber-400 bg-amber-50/60'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1 text-[9.5px] font-extrabold uppercase tracking-wider text-[#15803D]">
            <Award className="h-3.5 w-3.5 shrink-0" />
            <span>Your Ballot Performance · {performance.officeTitle}</span>
          </div>
          <div className="text-[10.5px] font-bold text-slate-700 truncate">
            {performance.areaName} · Pop {performance.areaPopulation.toLocaleString('en-US')} ·{' '}
            {performance.turnoutPct}% Turnout
          </div>
        </div>
        <span
          className={`shrink-0 rounded-lg px-2 py-0.5 text-[9.5px] font-extrabold uppercase ${
            performance.won
              ? 'bg-[#15803D] text-white'
              : 'bg-[#FACC15] text-[#1E293B]'
          }`}
        >
          {performance.rankLabel}
        </span>
      </div>

      {/* Headline metrics */}
      <div className="grid grid-cols-3 gap-1.5 text-center">
        <div className="rounded-lg border border-slate-200 bg-white px-2 py-1.5">
          <div className="text-[8.5px] font-bold uppercase text-slate-500">Vote Share</div>
          <div className="font-mono-tabular text-sm font-extrabold text-[#15803D]">
            {performance.playerVoteSharePct}%
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white px-2 py-1.5">
          <div className="text-[8.5px] font-bold uppercase text-slate-500">Raw Votes</div>
          <div className="font-mono-tabular text-sm font-extrabold text-[#1E293B]">
            {performance.playerVotes.toLocaleString('en-US')}
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white px-2 py-1.5">
          <div className="text-[8.5px] font-bold uppercase text-slate-500">Total Cast</div>
          <div className="font-mono-tabular text-sm font-extrabold text-slate-700">
            {performance.totalVotesCast.toLocaleString('en-US')}
          </div>
        </div>
      </div>

      <div
        className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-extrabold ${
          positiveMargin
            ? 'bg-emerald-100 text-[#15803D]'
            : 'bg-rose-100 text-rose-800'
        }`}
      >
        {positiveMargin ? (
          <TrendingUp className="h-3.5 w-3.5 shrink-0" />
        ) : (
          <TrendingDown className="h-3.5 w-3.5 shrink-0" />
        )}
        <span>Margin: {marginLabel}</span>
      </div>

      {/* Side-by-side comparison rows sorted highest % first */}
      <div className="space-y-1">
        <div className="text-[9px] font-extrabold uppercase tracking-wider text-slate-500">
          Final Standings (Highest % Wins)
        </div>
        {performance.rows.map((row, idx) => {
          const badgeColor =
            PARTY_BADGE_COLORS[row.partyId as keyof typeof PARTY_BADGE_COLORS] ?? '#475569';
          const isWinner = idx === 0;
          return (
            <div
              key={row.id}
              className={`rounded-lg border px-2 py-1.5 ${
                row.isPlayer
                  ? 'border-[#15803D] bg-white ring-1 ring-[#15803D]/30'
                  : 'border-slate-200 bg-white/80'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-[10.5px]">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="font-mono-tabular text-[9.5px] font-extrabold text-slate-500 w-4 shrink-0">
                    #{row.rank ?? idx + 1}
                  </span>
                  <span
                    className="shrink-0 rounded px-1.5 py-0.5 text-[8.5px] font-extrabold text-white"
                    style={{ backgroundColor: badgeColor }}
                  >
                    {row.partyId}
                  </span>
                  <span className="truncate font-extrabold text-[#1E293B]">
                    {row.name}
                    {row.isPlayer ? ' (You)' : ''}
                  </span>
                  {isWinner && (
                    <span className="shrink-0 rounded bg-[#FACC15] px-1 py-0 text-[8px] font-extrabold text-[#1E293B] uppercase">
                      Won
                    </span>
                  )}
                </div>
                <div className="shrink-0 text-right font-mono-tabular">
                  <span className="font-extrabold text-[#1E293B]">{row.supportPct}%</span>
                  <span className="ml-1 text-[9.5px] font-semibold text-slate-500">
                    ({(row.votes ?? 0).toLocaleString('en-US')})
                  </span>
                </div>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.min(100, row.supportPct)}%`,
                    backgroundColor: row.isPlayer ? '#15803D' : badgeColor,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
