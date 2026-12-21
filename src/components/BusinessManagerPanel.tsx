import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  FileSpreadsheet,
  Gavel,
  MessageCircle,
  PhoneCall,
  UserCheck,
  UserMinus,
  UserPlus,
} from 'lucide-react';
import {
  confrontBusinessManager,
  fireBusinessManager,
  formatMoney,
  getManagerCandidates,
  getOrCreateBusinessOpRecord,
  hireBusinessManager,
  startDialogueSession,
  sueManagerInCourt,
} from '../game/engine';
import type { BusinessOperationRecord, GameState } from '../types/game';
import { CharacterAvatar } from './CharacterAvatar';

interface BusinessManagerPanelProps {
  state: GameState;
  entityId: string;
  entityName: string;
  entityKind: BusinessOperationRecord['entityKind'];
  onUpdateState: (next: GameState) => void;
  locked?: boolean;
}

export const BusinessManagerPanel: React.FC<BusinessManagerPanelProps> = ({
  state,
  entityId,
  entityName,
  entityKind,
  onUpdateState,
  locked = false,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const op = getOrCreateBusinessOpRecord(state, entityId, entityName, entityKind);
  const candidates = useMemo(
    () => getManagerCandidates(entityKind, state.year),
    [entityKind, state.year]
  );

  const flaggedEntry = op.statements.find((s) => s.suspicious && !s.resolved);

  return (
    <div
      data-testid={`business-manager-panel-${entityId}`}
      className="mt-2 rounded-xl border border-emerald-200 bg-[#FAFAF9] p-2.5 space-y-2"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold text-[#1E293B]">
          <FileSpreadsheet className="h-3.5 w-3.5 text-[#15803D]" />
          <span>Operations &amp; Account Statements</span>
          {flaggedEntry && (
            <span className="inline-flex items-center gap-0.5 rounded bg-rose-100 px-1.5 py-0.5 text-[9px] font-extrabold text-rose-700">
              <AlertTriangle className="h-2.5 w-2.5" /> Missing Funds!
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="btn-civic rounded-lg border border-[#15803D]/40 bg-white px-2 py-1 text-[9.5px] font-extrabold text-[#15803D] hover:bg-emerald-50"
        >
          {expanded ? 'Hide Ledger & Manager' : 'Manager & Statements'}
        </button>
      </div>

      {/* Compact financial breakdown always visible */}
      <div className="grid grid-cols-3 gap-1.5 text-[9.5px]">
        <div className="rounded-lg border border-slate-200 bg-white px-2 py-1">
          <div className="font-bold text-slate-500">Monthly Rev</div>
          <div className="font-mono-tabular font-extrabold text-[#15803D]">
            {formatMoney(op.monthlyRevenue)}
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white px-2 py-1">
          <div className="font-bold text-slate-500">Stock &amp; Exp</div>
          <div className="font-mono-tabular font-extrabold text-rose-700">
            -{formatMoney(op.supplierExpenses)}
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white px-2 py-1">
          <div className="font-bold text-slate-500">Payroll</div>
          <div className="font-mono-tabular font-extrabold text-amber-700">
            -{formatMoney(op.payrollExpenses)}
          </div>
        </div>
      </div>

      {notice && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[10px] font-bold text-[#92400E]">
          {notice}
        </div>
      )}

      {expanded && (
        <div className="space-y-2.5 border-t border-slate-200 pt-2">
          {/* MANAGER ASSIGNMENT / STATUS */}
          {op.manager ? (
            <div className="rounded-xl border border-[#15803D]/40 bg-white p-2.5 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2 min-w-0">
                  <CharacterAvatar
                    seed={op.manager.id || op.manager.name}
                    role="worker"
                    mood={op.manager.suspectFlag ? 'smug' : op.manager.trust < 55 ? 'stern' : 'happy'}
                    size={40}
                    shape="rounded"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1 text-[11px] font-extrabold text-[#1E293B]">
                      <UserCheck className="h-3.5 w-3.5 text-[#15803D]" />
                      <span>Manager: {op.manager.name}</span>
                    </div>
                    <div className="mt-0.5 text-[9.5px] font-semibold text-slate-600">
                      {op.manager.trait} · {formatMoney(op.manager.annualSalary)}/yr
                    </div>
                    <div className="mt-1 flex flex-wrap gap-2 text-[9.5px] font-extrabold">
                      <span className={op.manager.trust < 55 ? 'text-rose-700' : 'text-[#15803D]'}>
                        Trust {op.manager.trust}%
                      </span>
                      <span className="text-slate-700">Competence {op.manager.competence}%</span>
                      {op.manager.suspectFlag && (
                        <span className="text-rose-700">Flagged: Missing Funds</span>
                      )}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={locked}
                  onClick={() => {
                    const res = fireBusinessManager(state, entityId);
                    setNotice(res.message);
                    if (res.ok) onUpdateState(res.state);
                  }}
                  className="btn-civic inline-flex shrink-0 items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-2 py-1 text-[9.5px] font-extrabold text-rose-700 disabled:opacity-40"
                >
                  <UserMinus className="h-3 w-3" />
                  Fire
                </button>
              </div>
              {flaggedEntry && (
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    disabled={locked}
                    data-testid={`interrogate-manager-${entityId}`}
                    onClick={() => {
                      const res = startDialogueSession(state, {
                        channel: 'in_person',
                        goal: 'confront_manager',
                        targetId: entityId,
                        targetKind: 'manager',
                        targetName: op.manager?.name,
                        entityId,
                        statementEntryId: flaggedEntry.id,
                        requestedAmount: Math.abs(flaggedEntry.amount),
                      });
                      if (res.ok) onUpdateState(res.state);
                    }}
                    className="btn-civic inline-flex items-center justify-center gap-1 rounded-lg border border-[#15803D] bg-[#15803D] px-2 py-1.5 text-[9.5px] font-extrabold text-white hover:bg-[#166534] disabled:opacity-40"
                  >
                    <MessageCircle className="h-3 w-3" />
                    Interrogate
                  </button>
                  <button
                    type="button"
                    disabled={locked}
                    data-testid={`confront-manager-${entityId}`}
                    onClick={() => {
                      onUpdateState(confrontBusinessManager(state, entityId, flaggedEntry.id));
                    }}
                    className="btn-civic inline-flex items-center justify-center gap-1 rounded-lg border border-[#1E293B] bg-[#FACC15] px-2 py-1.5 text-[9.5px] font-extrabold text-[#1E293B] disabled:opacity-40"
                  >
                    <PhoneCall className="h-3 w-3" />
                    Call
                  </button>
                  <button
                    type="button"
                    disabled={locked}
                    data-testid={`sue-manager-${entityId}`}
                    onClick={() => {
                      onUpdateState(sueManagerInCourt(state, entityId, flaggedEntry.id));
                    }}
                    className="btn-civic inline-flex items-center justify-center gap-1 rounded-lg border border-rose-600 bg-rose-600 px-2 py-1.5 text-[9.5px] font-extrabold text-white disabled:opacity-40"
                  >
                    <Gavel className="h-3 w-3" />
                    Court
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-1.5">
              <div className="flex items-center gap-1 text-[10px] font-extrabold uppercase text-slate-600">
                <UserPlus className="h-3 w-3 text-[#15803D]" />
                <span>Hire a Manager (Trust vs. Wage)</span>
              </div>
              <div className="grid gap-1.5">
                {candidates.map((cand) => {
                  const signFee = Math.round(cand.annualSalary * 0.15);
                  return (
                    <div
                      key={cand.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <CharacterAvatar
                          seed={cand.id || cand.name}
                          role="worker"
                          mood={cand.trust < 55 ? 'stern' : 'neutral'}
                          size={32}
                          shape="rounded"
                        />
                        <div className="min-w-0">
                          <div className="truncate text-[10.5px] font-extrabold text-[#1E293B]">
                            {cand.name}
                          </div>
                          <div className="text-[9px] font-semibold text-slate-600">
                            {cand.trait} · Trust{' '}
                            <strong className={cand.trust < 55 ? 'text-rose-700' : 'text-[#15803D]'}>
                              {cand.trust}%
                            </strong>{' '}
                            · Skill <strong>{cand.competence}%</strong> · {formatMoney(cand.annualSalary)}/yr
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={locked || state.bankBalance < signFee}
                        data-testid={`hire-manager-${entityId}-${cand.id}`}
                        onClick={() => {
                          const res = hireBusinessManager(
                            state,
                            entityId,
                            entityName,
                            entityKind,
                            cand
                          );
                          setNotice(res.message);
                          if (res.ok) onUpdateState(res.state);
                        }}
                        className="btn-civic shrink-0 rounded-lg border border-[#15803D] bg-[#15803D] px-2 py-1 text-[9.5px] font-extrabold text-white disabled:opacity-40"
                      >
                        Hire ({formatMoney(signFee)})
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ACCOUNT STATEMENTS LEDGER */}
          <div className="space-y-1">
            <div className="text-[10px] font-extrabold uppercase text-slate-600">
              Company Account Statements ({op.statements.length})
            </div>
            {op.statements.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 bg-white p-2 text-center text-[9.5px] font-semibold text-slate-500">
                No annual statements posted yet. Advance a year to generate revenue, stock, payroll, and audit lines.
              </div>
            ) : (
              <div className="max-h-48 space-y-1 overflow-y-auto thin-scroll pr-0.5">
                {op.statements.map((entry) => {
                  const isNeg = entry.amount < 0;
                  const isSus = Boolean(entry.suspicious && !entry.resolved);
                  return (
                    <div
                      key={entry.id}
                      className={`rounded-lg border px-2 py-1.5 text-[9.5px] ${
                        isSus
                          ? 'border-rose-400 bg-rose-50'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="font-mono-tabular font-bold text-slate-400">
                            {entry.year}{' '}
                          </span>
                          <span className={isSus ? 'font-extrabold text-rose-800' : 'font-semibold text-[#1E293B]'}>
                            {entry.label}
                          </span>
                        </div>
                        <span
                          className={`shrink-0 font-mono-tabular font-extrabold ${
                            isSus || isNeg ? 'text-rose-700' : 'text-[#15803D]'
                          }`}
                        >
                          {isNeg ? '-' : '+'}
                          {formatMoney(Math.abs(entry.amount))}
                        </span>
                      </div>
                      {isSus && (
                        <div className="mt-1 flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            disabled={locked}
                            onClick={() => {
                              onUpdateState(confrontBusinessManager(state, entityId, entry.id));
                            }}
                            className="btn-civic rounded border border-[#1E293B] bg-[#FACC15] px-1.5 py-0.5 text-[8.5px] font-extrabold text-[#1E293B]"
                          >
                            Confront
                          </button>
                          <button
                            type="button"
                            disabled={locked}
                            onClick={() => {
                              const res = fireBusinessManager(state, entityId);
                              setNotice(res.message);
                              if (res.ok) onUpdateState(res.state);
                            }}
                            className="btn-civic rounded border border-rose-300 bg-white px-1.5 py-0.5 text-[8.5px] font-extrabold text-rose-700"
                          >
                            Fire
                          </button>
                          <button
                            type="button"
                            disabled={locked}
                            onClick={() => {
                              onUpdateState(sueManagerInCourt(state, entityId, entry.id));
                            }}
                            className="btn-civic rounded border border-rose-700 bg-rose-700 px-1.5 py-0.5 text-[8.5px] font-extrabold text-white"
                          >
                            Send to Court
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
