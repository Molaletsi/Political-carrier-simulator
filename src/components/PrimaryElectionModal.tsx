import React from 'react';
import type {
  GameState,
  PartyId,
  PrimaryElectionState,
  PrimaryTactic,
} from '../types/game';
import {
  applyPrimaryTactic,
  resolvePrimaryBallot,
} from '../game/partyStructures';
import { getGeneralElectionWindowStatus, getOfficeTitle } from '../game/engine';
import { CheckCircle2, Flame, Vote, X, XCircle } from 'lucide-react';

interface PrimaryElectionModalProps {
  state: GameState;
  primary: PrimaryElectionState;
  onUpdateState: (next: GameState) => void;
  onProceedGeneral: () => void;
  onRunIndependent: () => void;
  onDefectParty: (partyId: Exclude<PartyId, 'IND' | 'CUSTOM'>) => void;
  onClose: () => void;
}

const TACTICS: { id: PrimaryTactic; label: string; sub: string; tone: string }[] = [
  {
    id: 'door_to_door',
    label: 'Grassroots Door-to-Door',
    sub: '$800 · Reliable delegate boost',
    tone: 'border-[#15803D] bg-emerald-50 text-[#15803D]',
  },
  {
    id: 'promise_projects',
    label: 'Promise Local Projects',
    sub: 'Free · Big boost · -4% Integrity',
    tone: 'border-amber-300 bg-amber-50 text-[#92400E]',
  },
  {
    id: 'treasurer_funding',
    label: 'Request Treasurer Funding',
    sub: '$5,000 from Party Treasury · Loyalty check',
    tone: 'border-blue-300 bg-blue-50 text-[#2563EB]',
  },
  {
    id: 'wing_endorsement',
    label: "Youth / Women's Wing Endorsement",
    sub: 'Boost scales with wing heads Loyalty',
    tone: 'border-emerald-300 bg-emerald-50 text-[#15803D]',
  },
  {
    id: 'bribe_delegates',
    label: 'Bribe Delegates',
    sub: '$3,500 · Huge swing · 34% Disqualification!',
    tone: 'border-rose-300 bg-rose-50 text-rose-700',
  },
];

export const PrimaryElectionModal: React.FC<PrimaryElectionModalProps> = ({
  state,
  primary,
  onUpdateState,
  onProceedGeneral,
  onRunIndependent,
  onDefectParty,
  onClose,
}) => {
  const totalStr = primary.candidates.reduce((s, c) => s + c.strength, 0) || 1;
  const isPartyRole = primary.kind === 'party_role';
  const targetTitle = isPartyRole
    ? primary.roleTitle ?? 'Party Position'
    : getOfficeTitle(primary.targetOffice, state.route);
  const rivalParties = (['BDP', 'BNF', 'BCP', 'AP'] as const).filter(
    (p) => p !== state.playerPartyId
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E293B]/65 p-3">
      <div className="w-full max-w-[410px] max-h-[88dvh] overflow-y-auto rounded-3xl border-2 border-[#15803D] bg-[#FAFAF9] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-2 bg-gradient-to-r from-[#15803D] to-[#166534] px-4 py-3.5 text-white">
          <div>
            <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#FACC15]">
              <Vote className="h-3.5 w-3.5" />
              <span>
                {isPartyRole
                  ? 'Elective Party Congress · Internal Ballot'
                  : `${primary.levelLabel ?? 'Seat'} · Single Nominee Selection`}
              </span>
            </div>
            <h2 className="text-base font-extrabold leading-tight mt-0.5">
              {primary.partyId ?? state.playerPartyId} {isPartyRole ? 'Congress' : 'Primary'}: {targetTitle}
            </h2>
            <p className="text-[10.5px] text-emerald-100">
              {primary.wardLabel}
              {primary.areaPopulation
                ? ` · Pop ${primary.areaPopulation.toLocaleString('en-US')}`
                : ''}
              {primary.partyMemberPool
                ? ` · Party Voters ~${primary.partyMemberPool.toLocaleString('en-US')}`
                : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-white/15 p-1 text-white hover:bg-white/25"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 p-4">
          {/* Status Banner */}
          <div
            className={`rounded-xl border px-3 py-2 text-[11px] font-bold ${
              primary.finished
                ? primary.won
                  ? 'border-[#15803D] bg-emerald-50 text-[#15803D]'
                  : 'border-rose-300 bg-rose-50 text-rose-700'
                : 'border-amber-300 bg-amber-50 text-[#92400E]'
            }`}
          >
            {primary.summary}
          </div>

          {!isPartyRole && (
            <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-[10px] font-bold text-[#15803D]">
              <span>All contenders are {primary.partyId ?? state.playerPartyId} members</span>
              <span className="uppercase">1 Nominee Advances</span>
            </div>
          )}

          {/* Candidate Share Bars (Sorted Highest % First) */}
          <div className="space-y-2">
            {[...primary.candidates]
              .sort((a, b) =>
                primary.finished && !primary.disqualified
                  ? b.votes - a.votes || b.strength - a.strength
                  : b.strength - a.strength
              )
              .map((c, idx) => {
                const totalVotes = Math.max(
                  1,
                  primary.candidates.reduce((s, x) => s + x.votes, 0)
                );
                const pct =
                  primary.finished && !primary.disqualified
                    ? Math.round((c.votes / totalVotes) * 100)
                    : Math.round((c.strength / totalStr) * 100);
                const cParty = c.partyId ?? primary.partyId ?? state.playerPartyId;
                const isWinnerRow = primary.finished && !primary.disqualified && idx === 0;
                return (
                  <div
                    key={c.id}
                    className={`rounded-xl border p-2.5 ${
                      c.isPlayer
                        ? 'border-[#15803D] bg-emerald-50/60'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-extrabold text-[#1E293B]">
                      <span className="flex items-center gap-1.5 min-w-0">
                        <span className="font-mono-tabular text-[10px] text-slate-500">
                          #{idx + 1}
                        </span>
                        <span className="shrink-0 rounded bg-[#15803D] px-1.5 py-0.5 text-[8.5px] font-extrabold text-white">
                          {cParty}
                        </span>
                        <span className="truncate">
                          {c.name} {c.isPlayer && '(You)'}
                        </span>
                        {isWinnerRow && (
                          <span className="shrink-0 rounded bg-[#FACC15] px-1.5 py-0.5 text-[8px] font-extrabold text-[#1E293B] uppercase">
                            Winner
                          </span>
                        )}
                      </span>
                      <span className="shrink-0 font-mono-tabular text-[#15803D]">
                        {pct}%{primary.finished && !primary.disqualified ? ` (${c.votes} v)` : ''}
                      </span>
                    </div>
                    {(c.intraPartyFollowers !== undefined || c.partyStanding !== undefined) && (
                      <div className="mt-1 flex flex-wrap gap-2 text-[9.5px] font-bold text-slate-600 tabular-nums">
                        {c.intraPartyFollowers !== undefined && (
                          <span>
                            Party Followers:{' '}
                            <strong className="text-[#1E293B]">
                              {c.intraPartyFollowers.toLocaleString('en-US')}
                            </strong>
                          </span>
                        )}
                        {c.partyStanding !== undefined && (
                          <span>
                            Standing:{' '}
                            <strong className="text-[#15803D]">{c.partyStanding}%</strong>
                          </span>
                        )}
                      </div>
                    )}
                    <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          c.isPlayer ? 'bg-[#15803D]' : 'bg-[#2563EB]'
                        }`}
                        style={{ width: `${Math.min(100, pct)}%` }}
                      />
                    </div>
                    <div className="mt-0.5 text-[9.5px] text-slate-500">{c.note}</div>
                  </div>
                );
              })}
          </div>

          {/* Tactics before ballot */}
          {!primary.finished && (
            <>
              <div className="space-y-1.5">
                <div className="text-[10px] font-extrabold uppercase text-slate-600">
                  Primary Campaign Tactics (1 use each)
                </div>
                {TACTICS.map((t) => {
                  const used = primary.tacticsUsed.includes(t.id);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      disabled={used}
                      onClick={() => {
                        const res = applyPrimaryTactic(state, primary, t.id);
                        onUpdateState(res.state);
                      }}
                      className={`btn-civic flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-[11px] disabled:opacity-45 ${t.tone}`}
                    >
                      <div>
                        <div className="font-extrabold">{t.label}</div>
                        <div className="text-[9.5px] opacity-85">{t.sub}</div>
                      </div>
                      <span className="text-[9.5px] font-extrabold uppercase">
                        {used ? 'Used' : 'Apply'}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => onUpdateState(resolvePrimaryBallot(state, primary))}
                className="btn-civic flex w-full items-center justify-center gap-2 rounded-xl border-2 border-[#1E293B] bg-[#FACC15] py-2.5 text-xs font-extrabold text-[#1E293B] hover:brightness-105"
              >
                <Vote className="h-4 w-4" />
                Cast Delegate Ballot
              </button>
            </>
          )}

          {/* Post-Ballot Outcomes */}
          {primary.finished && isPartyRole && (
            <button
              type="button"
              onClick={onClose}
              className={`btn-civic flex w-full items-center justify-center gap-2 rounded-xl border-2 py-2.5 text-xs font-extrabold ${
                primary.won
                  ? 'border-[#1E293B] bg-[#15803D] text-white'
                  : 'border-rose-400 bg-rose-50 text-rose-800'
              }`}
            >
              {primary.won ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
              <span>{primary.won ? 'Assume Office in Party HQ' : 'Return to Party HQ'}</span>
            </button>
          )}

          {primary.finished && !isPartyRole && primary.won && (() => {
            const genWin = getGeneralElectionWindowStatus(state);
            return genWin.isOpen ? (
              <button
                type="button"
                onClick={onProceedGeneral}
                className="btn-civic flex w-full items-center justify-center gap-2 rounded-xl border-2 border-[#1E293B] bg-[#15803D] py-2.5 text-xs font-extrabold text-white hover:brightness-110"
              >
                <CheckCircle2 className="h-4 w-4" />
                Proceed to General Ballot ({primary.partyId ?? state.playerPartyId} Pays Fee)
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="btn-civic flex w-full items-center justify-center gap-2 rounded-xl border-2 border-[#1E293B] bg-emerald-50 py-2.5 text-xs font-extrabold text-[#15803D] hover:bg-emerald-100"
              >
                <CheckCircle2 className="h-4 w-4" />
                Ticket Saved — Awaiting {genWin.nextYear} General Election ({genWin.yearsRemaining}y left)
              </button>
            );
          })()}

          {primary.finished && !isPartyRole && !primary.won && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold text-rose-700">
                <XCircle className="h-4 w-4" />
                <span>Blocked from {state.playerPartyId} ticket this cycle. Choose your move:</span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="btn-civic w-full rounded-xl border border-slate-300 bg-white py-2 text-xs font-extrabold text-[#1E293B] hover:bg-slate-50"
              >
                Swallow Pride &amp; Wait Until Next Year
              </button>
              <button
                type="button"
                onClick={onRunIndependent}
                className="btn-civic flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#1E293B] bg-[#FACC15] py-2 text-xs font-extrabold text-[#1E293B] hover:brightness-105"
              >
                <Flame className="h-3.5 w-3.5" />
                Run as Independent (Pay Own Fee)
              </button>
              <div className="grid grid-cols-3 gap-1.5">
                {rivalParties.map((rp) => (
                  <button
                    key={rp}
                    type="button"
                    onClick={() => onDefectParty(rp)}
                    className="btn-civic rounded-lg border border-blue-300 bg-blue-50 py-1.5 text-[10px] font-extrabold text-[#2563EB] hover:bg-blue-100"
                  >
                    Defect → {rp}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
