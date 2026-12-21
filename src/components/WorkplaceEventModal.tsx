import React from 'react';
import { Briefcase } from 'lucide-react';
import { resolveWorkplaceEvent } from '../game/engine';
import type { GameState } from '../types/game';

interface WorkplaceEventModalProps {
  state: GameState;
  onUpdateState: (next: GameState) => void;
}

export const WorkplaceEventModal: React.FC<WorkplaceEventModalProps> = ({
  state,
  onUpdateState,
}) => {
  if (state.activeModal.type !== 'workplace_event') return null;
  const { event } = state.activeModal;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={event.title}
      data-testid="workplace-event-modal"
      className="absolute inset-0 z-50 flex items-center justify-center bg-[#1E293B]/75 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-sm rounded-2xl border-2 border-[#15803D] bg-[#FAFAF9] p-4 text-[#1E293B] shadow-2xl space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="text-[10px] font-extrabold tracking-widest text-[#15803D] uppercase">
              Workplace Drama · {event.sector}
            </span>
            <h2 className="font-display text-lg font-bold text-[#1E293B]">
              {event.title}
            </h2>
            <div className="text-[10.5px] font-bold text-slate-500">
              {event.employer}
            </div>
          </div>
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-emerald-300 bg-emerald-50 text-[#15803D]">
            <Briefcase className="h-4 w-4" />
          </div>
        </div>

        <p className="rounded-xl border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-700">
          {event.description}
        </p>

        <div className="space-y-2">
          {event.choices.map((choice) => (
            <button
              key={choice.id}
              type="button"
              onClick={() =>
                onUpdateState(resolveWorkplaceEvent(state, event, choice.id))
              }
              className="btn-civic w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-left transition-colors hover:border-[#15803D] hover:bg-emerald-50/70"
            >
              <div className="text-xs font-extrabold text-[#1E293B]">
                {choice.label}
              </div>
              <div className="mt-0.5 text-[10px] font-semibold text-slate-600">
                {choice.hint}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
