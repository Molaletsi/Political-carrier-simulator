import React, { useState } from 'react';
import { MUTI_OPTIONS } from '../game/constants';
import { consultTraditionalDoctor, formatMoney, getMutiOptionCost } from '../game/engine';
import type { GameState, MutiOptionId, MutiOutcome } from '../types/game';
import { AlertTriangle, EyeOff, Flame, Sparkles, X } from 'lucide-react';

interface TraditionalDoctorModalProps {
  state: GameState;
  onClose: () => void;
  onUpdateState: (next: GameState) => void;
}

export const TraditionalDoctorModal: React.FC<TraditionalDoctorModalProps> = ({
  state,
  onClose,
  onUpdateState,
}) => {
  const [lastOutcome, setLastOutcome] = useState<MutiOutcome | null>(null);
  const apLeft = state.actionPoints;
  const locked = state.inPrisonYears > 0;

  const handleConsult = (optionId: MutiOptionId) => {
    const res = consultTraditionalDoctor(state, optionId);
    setLastOutcome(res.outcome);
    onUpdateState(res.state);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Traditional Doctor and Muti"
      className="absolute inset-0 z-50 flex items-center justify-center bg-[#1E293B]/75 p-4"
    >
      <div className="w-full max-w-sm rounded-2xl border-2 border-[#EAB308] bg-[#FAFAF9] p-4 text-[#1E293B] shadow-2xl space-y-3 max-h-[88dvh] overflow-y-auto thin-scroll">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="text-[10px] font-extrabold tracking-widest text-[#B45309] uppercase">
              Secret Consultation · Not a Crime
            </span>
            <h2 className="font-display text-lg font-black text-[#1E293B]">
              Traditional Doctor / Sangoma
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Traditional Doctor Modal"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-[#92400E]">
          <div className="flex items-center gap-1.5 font-extrabold">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            <span>No Jail Risk — High Scam &amp; Scandal Risk</span>
          </div>
          <p className="mt-0.5 text-[10px]">
            Using muti is <strong>NOT illegal</strong>. However, <strong>70–80% of charms are complete scams</strong>, and if leaked photos hit the Chronicle or WhatsApp, Approval &amp; Integrity crash brutally.
          </p>
        </div>

        <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[10px] font-bold">
          <span>Cash: <strong className="text-[#15803D]">{formatMoney(state.bankBalance)}</strong></span>
          <span>Visits: <strong>{state.mutiVisits ?? 0}</strong></span>
          <span>AP: <strong>{apLeft}</strong></span>
        </div>

        {lastOutcome && (
          <div
            className={`rounded-xl border-2 p-3 text-[11px] space-y-1 ${
              lastOutcome.exposed
                ? 'border-rose-500 bg-rose-50 text-rose-900'
                : lastOutcome.worked
                ? 'border-emerald-400 bg-emerald-50 text-emerald-900'
                : 'border-amber-300 bg-white text-slate-800'
            }`}
          >
            <div className="flex items-center gap-1.5 font-extrabold uppercase text-[10px]">
              {lastOutcome.exposed ? (
                <Flame className="h-3.5 w-3.5 text-rose-600" />
              ) : lastOutcome.worked ? (
                <Sparkles className="h-3.5 w-3.5 text-[#15803D]" />
              ) : (
                <EyeOff className="h-3.5 w-3.5 text-amber-600" />
              )}
              <span>
                {lastOutcome.exposed
                  ? 'EXPOSED ON CHRONICLE & WHATSAPP!'
                  : lastOutcome.worked
                  ? 'Eerie Coincidence'
                  : 'Complete Scam — Money Wasted'}
              </span>
            </div>
            <p className="leading-relaxed">{lastOutcome.summary}</p>
          </div>
        )}

        {state.tenderMutiActive && (
          <div
            data-testid="modal-tender-muti-badge"
            className="flex items-center justify-between rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-[10px] font-extrabold text-[#92400E]"
          >
            <span>Muti Charm Active — Effects Unknown</span>
            <span>Applies to next tender bid</span>
          </div>
        )}

        <div className="space-y-2">
          {MUTI_OPTIONS.map((opt) => {
            const cost = getMutiOptionCost(state, opt.id);
            const canAfford = state.bankBalance >= cost && apLeft > 0 && !locked;
            return (
              <div
                key={opt.id}
                className="rounded-xl border border-slate-200 bg-white p-3 shadow-xs space-y-1.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-extrabold text-[#1E293B]">
                      {opt.name}
                    </div>
                    <p className="mt-0.5 text-[10px] text-slate-600">{opt.claim}</p>
                  </div>
                  <span className="shrink-0 font-mono-tabular text-[11px] font-extrabold text-[#B45309]">
                    {formatMoney(cost)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[9.5px] font-bold text-slate-500">
                  <span>
                    {opt.id === 'tender_luck'
                      ? '~75% scam · ~10% tiny luck'
                      : `~${Math.round((1 - opt.coincidenceChance) * 100)}% scam chance`}
                  </span>
                  <span className="text-rose-600">
                    {opt.id === 'tender_luck'
                      ? '~15% gossip backfire'
                      : `~${Math.round(opt.exposureBase * 100)}% leak risk`}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => handleConsult(opt.id)}
                  className="btn-civic w-full rounded-lg border border-[#1E293B] bg-[#FACC15] py-1.5 text-[11px] font-extrabold text-[#1E293B] hover:brightness-105 disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400"
                >
                  Pay {formatMoney(cost)} &amp; Consult (1 AP)
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
