import React from 'react';
import {
  filterGrievancesForRole,
  formatMoney,
  hostTownHallQA,
  resolveGrievance,
} from '../game/engine';
import type { GameState, GrievanceCategory } from '../types/game';
import { CheckCircle2, HelpCircle, Inbox, Mic, ShieldAlert } from 'lucide-react';

interface GrievancesPanelProps {
  state: GameState;
  onUpdateState: (next: GameState) => void;
}

const BADGE_META: Record<GrievanceCategory, { label: string; className: string }> = {
  hardship: { label: 'Hardship', className: 'bg-amber-100 text-[#92400E]' },
  service: { label: 'Service Dispute', className: 'bg-blue-100 text-[#2563EB]' },
  personal_favor: { label: 'Personal Favor', className: 'bg-emerald-100 text-[#15803D]' },
  job_request: { label: 'Job / Work Request', className: 'bg-purple-100 text-purple-800' },
  party_sponsorship: { label: 'Party Sponsorship', className: 'bg-[#FACC15] text-[#1E293B]' },
  bribe_offer: { label: 'Bribe Offer', className: 'bg-rose-600 text-white' },
};

export const GrievancesPanel: React.FC<GrievancesPanelProps> = ({
  state,
  onUpdateState,
}) => {
  const isWardOrHigher = state.office >= 2;
  const visibleItems = filterGrievancesForRole(state);
  const openItems = visibleItems.filter((g) => !g.resolved);
  const resolvedItems = visibleItems.filter((g) => g.resolved).slice(-3).reverse();
  const ap = state.actionPoints;
  const locked = state.inPrisonYears > 0;
  const scopeLabel =
    state.office >= 6
      ? 'National & Global'
      : state.office === 4
      ? 'Ministry / National'
      : state.office === 3
      ? 'Constituency (MP)'
      : state.office === 2
      ? 'Ward Councillor'
      : 'Ordinary Citizen';

  return (
    <div className="space-y-3">
      {/* Header / Scope Card */}
      <section className="rounded-2xl border-2 border-[#15803D]/30 bg-white p-3 shadow-xs space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#15803D] uppercase">
            <Inbox className="h-4 w-4" />
            <span>
              {isWardOrHigher ? "People's Grievances" : 'Personal Inbox'} ({openItems.length} Open)
            </span>
          </div>
          <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[9.5px] font-extrabold text-[#15803D]">
            {scopeLabel}
          </span>
        </div>
        <p className="text-[10px] text-slate-600">
          {isWardOrHigher
            ? `Showing ${scopeLabel} citizen complaints, service disputes, and requests. Always verify suspicious hardship letters!`
            : 'Ordinary Citizen Mode: Public council complaints (boreholes, clinics, roads) are blocked. Showing only personal favors, business job inquiries (if you own a firm), and party sponsorship appeals.'}
        </p>
        {isWardOrHigher && (
          <button
            type="button"
            disabled={locked || ap <= 0 || state.bankBalance < 1500}
            onClick={() => onUpdateState(hostTownHallQA(state))}
            className="btn-civic flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#1E293B] bg-[#FACC15] py-2 text-[11px] font-extrabold text-[#1E293B] hover:brightness-105 disabled:opacity-40"
          >
            <Mic className="h-3.5 w-3.5" />
            Host Live Town Hall / Open Mic Q&amp;A ($1,500 · 1 AP)
          </button>
        )}
      </section>

      {openItems.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 text-center text-xs font-bold text-slate-500">
          {isWardOrHigher
            ? 'All citizen grievances cleared! Advance time for new incoming letters.'
            : 'No personal messages right now. Advance time for new requests.'}
        </div>
      ) : (
        openItems.map((g) => {
          const badge = BADGE_META[g.category] ?? BADGE_META.hardship;
          const isCitizenType =
            g.category === 'personal_favor' ||
            g.category === 'job_request' ||
            g.category === 'party_sponsorship';
          return (
            <section
              key={g.id}
              className="rounded-2xl border border-slate-200 bg-white p-3 shadow-xs space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`rounded px-1.5 py-0 text-[9px] font-extrabold uppercase ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                    {g.verified && (
                      <span
                        className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0 text-[9px] font-extrabold uppercase ${
                          g.isScam ? 'bg-rose-600 text-white' : 'bg-[#15803D] text-white'
                        }`}
                      >
                        {g.isScam ? (
                          <>
                            <ShieldAlert className="h-2.5 w-2.5" /> SCAM!
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="h-2.5 w-2.5" /> Verified
                          </>
                        )}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1 text-xs font-extrabold text-[#1E293B]">{g.title}</h3>
                  <div className="text-[10px] font-semibold text-slate-500">
                    From {g.senderName} · {g.location} · {g.spawnedYear}
                  </div>
                </div>
                <span className={`shrink-0 font-mono-tabular text-[11px] font-extrabold ${g.category === 'bribe_offer' ? 'text-rose-700' : 'text-[#B45309]'}`}>
                  {g.category === 'bribe_offer'
                    ? `+${formatMoney(g.bribeAmount ?? 150000)}`
                    : formatMoney(g.cost)}
                </span>
              </div>

              <p className="text-[11px] leading-relaxed text-slate-700">{g.description}</p>
              {g.outcomeNote && (
                <div className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-[10px] font-bold text-[#92400E]">
                  {g.outcomeNote}
                </div>
              )}

              {g.category === 'bribe_offer' ? (
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    disabled={locked || ap <= 0}
                    onClick={() => onUpdateState(resolveGrievance(state, g.id, 'accept_bribe'))}
                    className="btn-civic rounded-lg border border-rose-400 bg-rose-50 px-2 py-1.5 text-[9.5px] font-extrabold text-rose-800 hover:bg-rose-100 disabled:opacity-40"
                  >
                    Accept Bribe
                  </button>
                  <button
                    type="button"
                    disabled={locked || ap <= 0}
                    onClick={() => onUpdateState(resolveGrievance(state, g.id, 'refuse_bribe'))}
                    className="btn-civic rounded-lg border border-slate-300 bg-[#FAFAF9] px-2 py-1.5 text-[9.5px] font-extrabold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                  >
                    Refuse Quietly
                  </button>
                  <button
                    type="button"
                    disabled={locked || ap <= 0}
                    onClick={() => onUpdateState(resolveGrievance(state, g.id, 'report_bribe'))}
                    className="btn-civic rounded-lg border border-[#15803D] bg-emerald-50 px-2 py-1.5 text-[9.5px] font-extrabold text-[#15803D] hover:bg-emerald-100 disabled:opacity-40"
                  >
                    Report DCEC
                  </button>
                </div>
              ) : g.category === 'hardship' || g.category === 'personal_favor' ? (
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    disabled={locked || ap <= 0 || state.bankBalance < g.cost || (g.verified && g.isScam)}
                    onClick={() => onUpdateState(resolveGrievance(state, g.id, 'pay'))}
                    className="btn-civic rounded-lg border border-[#15803D] bg-emerald-50 px-2 py-1.5 text-[10px] font-extrabold text-[#15803D] hover:bg-emerald-100 disabled:opacity-40"
                  >
                    {g.category === 'personal_favor' ? 'Help' : 'Pay'} ({formatMoney(g.cost)})
                  </button>
                  <button
                    type="button"
                    disabled={locked || ap <= 0 || g.verified}
                    onClick={() => onUpdateState(resolveGrievance(state, g.id, 'verify'))}
                    className="btn-civic inline-flex items-center justify-center gap-0.5 rounded-lg border border-blue-300 bg-blue-50 px-2 py-1.5 text-[10px] font-extrabold text-[#2563EB] hover:bg-blue-100 disabled:opacity-40"
                  >
                    <HelpCircle className="h-3 w-3" />
                    Verify
                  </button>
                  <button
                    type="button"
                    disabled={locked || ap <= 0}
                    onClick={() => onUpdateState(resolveGrievance(state, g.id, 'ignore'))}
                    className={`btn-civic rounded-lg border px-2 py-1.5 text-[10px] font-bold disabled:opacity-40 ${
                      g.verified && g.isScam
                        ? 'border-rose-300 bg-rose-50 font-extrabold text-rose-700 hover:bg-rose-100'
                        : 'border-slate-200 bg-[#FAFAF9] text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {g.verified && g.isScam ? 'Decline Scam' : 'Decline'}
                  </button>
                </div>
              ) : isCitizenType ? (
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    disabled={locked || ap <= 0 || state.bankBalance < g.cost}
                    onClick={() => onUpdateState(resolveGrievance(state, g.id, 'pay'))}
                    className="btn-civic rounded-lg border border-[#15803D] bg-emerald-50 px-2 py-1.5 text-[10px] font-extrabold text-[#15803D] hover:bg-emerald-100 disabled:opacity-40"
                  >
                    {g.category === 'party_sponsorship'
                      ? `Sponsor (${formatMoney(g.cost)})`
                      : `Assist / Hire (${formatMoney(g.cost)})`}
                  </button>
                  <button
                    type="button"
                    disabled={locked || ap <= 0}
                    onClick={() => onUpdateState(resolveGrievance(state, g.id, 'ignore'))}
                    className="btn-civic rounded-lg border border-slate-200 bg-[#FAFAF9] px-2 py-1.5 text-[10px] font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                  >
                    Decline
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    disabled={locked || ap <= 0 || state.bankBalance < g.cost}
                    onClick={() => onUpdateState(resolveGrievance(state, g.id, 'pay'))}
                    className="btn-civic rounded-lg border border-[#15803D] bg-emerald-50 px-2 py-1.5 text-[10px] font-extrabold text-[#15803D] hover:bg-emerald-100 disabled:opacity-40"
                  >
                    Fix Properly ({formatMoney(g.cost)})
                  </button>
                  <button
                    type="button"
                    disabled={locked || ap <= 0}
                    onClick={() => onUpdateState(resolveGrievance(state, g.id, 'push'))}
                    className="btn-civic rounded-lg border border-blue-300 bg-blue-50 px-2 py-1.5 text-[10px] font-extrabold text-[#2563EB] hover:bg-blue-100 disabled:opacity-40"
                  >
                    Push to Council
                  </button>
                  <button
                    type="button"
                    disabled={locked || ap <= 0}
                    onClick={() => onUpdateState(resolveGrievance(state, g.id, 'empty_promise'))}
                    className="btn-civic rounded-lg border border-amber-300 bg-amber-50 px-2 py-1.5 text-[10px] font-extrabold text-[#92400E] hover:bg-amber-100 disabled:opacity-40"
                  >
                    Empty Promise
                  </button>
                  <button
                    type="button"
                    disabled={locked || ap <= 0}
                    onClick={() => onUpdateState(resolveGrievance(state, g.id, 'ignore'))}
                    className="btn-civic rounded-lg border border-slate-200 bg-[#FAFAF9] px-2 py-1.5 text-[10px] font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                  >
                    Ignore
                  </button>
                </div>
              )}
            </section>
          );
        })
      )}

      {resolvedItems.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-[10px] font-extrabold uppercase text-slate-500 px-0.5">
            Recently Handled
          </div>
          {resolvedItems.map((r) => (
            <div
              key={r.id}
              className="rounded-xl border border-slate-200 bg-white/70 px-3 py-2 text-[10px] text-slate-600"
            >
              <strong className="text-[#1E293B]">{r.title}</strong> — {r.outcomeNote}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
