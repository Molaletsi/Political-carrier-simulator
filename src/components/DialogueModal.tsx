import React, { useEffect, useRef } from 'react';
import {
  DIALOGUE_CATEGORY_LABELS,
  DIALOGUE_GOAL_LABELS,
  DIALOGUE_TOPIC_LABELS,
  advanceDialogueTurn,
  closeDialogueSession,
  continueDialogueAfterGoal,
  formatMoney,
  switchDialogueTopic,
} from '../game/engine';
import { resolveAvatarMoodFromContext } from '../game/avatarTraits';
import type {
  DialogueCategory,
  DialogueMood,
  DialogueSession,
  GameState,
} from '../types/game';
import { CharacterAvatar } from './CharacterAvatar';
import {
  CheckCircle2,
  Handshake,
  MessageCircle,
  Phone,
  PhoneOff,
  ShieldAlert,
  X,
} from 'lucide-react';

interface DialogueModalProps {
  state: GameState;
  session: DialogueSession;
  onUpdateState: (next: GameState) => void;
}

const MOOD_STYLE: Record<
  DialogueMood,
  { badge: string; bar: string; label: string }
> = {
  Furious: {
    badge: 'bg-rose-700 text-white border-rose-800',
    bar: 'bg-rose-600',
    label: 'Furious',
  },
  Hostile: {
    badge: 'bg-rose-700 text-white border-rose-800',
    bar: 'bg-rose-600',
    label: 'Furious',
  },
  Angry: {
    badge: 'bg-rose-100 text-rose-800 border-rose-300',
    bar: 'bg-rose-500',
    label: 'Angry',
  },
  Annoyed: {
    badge: 'bg-amber-100 text-[#92400E] border-amber-300',
    bar: 'bg-amber-500',
    label: 'Annoyed',
  },
  Guarded: {
    badge: 'bg-orange-100 text-orange-800 border-orange-300',
    bar: 'bg-orange-400',
    label: 'Guarded',
  },
  Neutral: {
    badge: 'bg-slate-100 text-slate-700 border-slate-300',
    bar: 'bg-slate-400',
    label: 'Neutral',
  },
  Warm: {
    badge: 'bg-emerald-50 text-[#15803D] border-emerald-300',
    bar: 'bg-emerald-400',
    label: 'Warm',
  },
  Happy: {
    badge: 'bg-emerald-100 text-[#15803D] border-emerald-400',
    bar: 'bg-[#15803D]',
    label: 'Happy',
  },
  Convinced: {
    badge: 'bg-[#FACC15] text-[#1E293B] border-amber-500',
    bar: 'bg-[#15803D]',
    label: 'Convinced',
  },
};

function getChoiceSurfaceClass(
  category: DialogueCategory,
  isPhone: boolean
): string {
  if (category === 'deal') {
    return isPhone
      ? 'border-amber-400/70 bg-[#FACC15] text-[#1E293B] hover:brightness-95'
      : 'border-amber-400 bg-[#FACC15] text-[#1E293B] hover:brightness-95';
  }
  if (category === 'trash_talk') {
    return isPhone
      ? 'border-rose-500/60 bg-rose-950/70 text-rose-100 hover:bg-rose-900/80'
      : 'border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100';
  }
  if (category === 'confront' || category === 'rank') {
    return isPhone
      ? 'border-blue-400/50 bg-slate-800 text-blue-100 hover:bg-slate-700'
      : 'border-blue-300 bg-blue-50/80 text-[#1E293B] hover:bg-blue-100';
  }
  if (category === 'negotiate' || category === 'stall') {
    return isPhone
      ? 'border-emerald-500/60 bg-emerald-900/60 text-emerald-50 hover:bg-emerald-800/80'
      : 'border-[#15803D] bg-[#15803D] text-white hover:bg-[#166534]';
  }
  return isPhone
    ? 'border-slate-700 bg-slate-800/90 text-slate-100 hover:bg-slate-700/90'
    : 'border-slate-200 bg-white text-[#1E293B] hover:border-emerald-400 hover:bg-emerald-50/50';
}

function mapDialogueMoodToAvatarMood(mood: DialogueMood) {
  if (mood === 'Furious' || mood === 'Hostile' || mood === 'Angry') {
    return resolveAvatarMoodFromContext({ moodLabel: 'Bitter' });
  }
  if (mood === 'Annoyed' || mood === 'Guarded') {
    return resolveAvatarMoodFromContext({ trust: 24 });
  }
  if (mood === 'Warm') return resolveAvatarMoodFromContext({ trust: 75 });
  if (mood === 'Happy' || mood === 'Convinced') {
    return resolveAvatarMoodFromContext({ trust: 90, affection: 80 });
  }
  return resolveAvatarMoodFromContext({ trust: 50 });
}

export const DialogueModal: React.FC<DialogueModalProps> = ({
  state,
  session,
  onUpdateState,
}) => {
  const isPhone = session.channel === 'phone' || session.channel === 'whatsapp';
  const moodSpec = MOOD_STYLE[session.mood] ?? MOOD_STYLE.Neutral;
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const historyLength = session.history.length;

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [historyLength]);

  const avatarRole =
    session.targetKind === 'sheriff'
      ? 'sheriff'
      : session.targetKind === 'bank'
      ? 'bank'
      : session.targetKind === 'police'
      ? 'police'
      : session.targetKind === 'politician'
      ? 'politician'
      : session.targetKind === 'ally'
      ? 'ally'
      : session.targetKind === 'manager' || session.targetKind === 'subordinate'
      ? 'worker'
      : 'citizen';

  const avatarMood = mapDialogueMoodToAvatarMood(session.mood);
  const walkedOutOrEnded =
    session.outcome === 'walked_out' || session.outcome === 'ended';
  const goalAgreedPendingChoice = session.outcome === 'agreed';
  const patiencePct = Math.max(0, Math.min(100, session.patience ?? 100));
  const patienceColor =
    patiencePct <= 25
      ? 'bg-rose-500'
      : patiencePct <= 55
      ? 'bg-amber-400'
      : 'bg-sky-400';

  return (
    <div
      data-testid="dialogue-modal-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Conversation with ${session.targetName}`}
    >
      <div
        data-testid="dialogue-modal-card"
        className={`flex max-h-[92vh] w-full flex-col overflow-hidden shadow-2xl ${
          isPhone
            ? 'max-w-[360px] rounded-[28px] border-4 border-slate-800 bg-[#0F172A] text-white'
            : 'max-w-md rounded-2xl border-2 border-[#15803D] bg-[#FAFAF9] text-[#1E293B]'
        }`}
      >
        {/* Header Bar */}
        <div
          className={`flex shrink-0 items-center justify-between gap-2 px-3.5 py-2.5 ${
            isPhone
              ? 'border-b border-slate-700 bg-slate-900'
              : 'border-b border-emerald-200 bg-[#15803D] text-white'
          }`}
        >
          <div className="flex min-w-0 items-center gap-1.5">
            {session.channel === 'whatsapp' ? (
              <MessageCircle className="h-4 w-4 shrink-0 text-emerald-400" />
            ) : session.channel === 'phone' ? (
              <Phone className="h-4 w-4 shrink-0 text-[#FACC15]" />
            ) : (
              <Handshake className="h-4 w-4 shrink-0 text-[#FACC15]" />
            )}
            <div className="min-w-0">
              <div className="truncate text-[11px] font-black uppercase tracking-wide">
                {session.channel === 'whatsapp'
                  ? 'WhatsApp Live Chat'
                  : session.channel === 'phone'
                  ? session.callDirection === 'outgoing'
                    ? 'Outgoing Call · Connected'
                    : 'Phone Call · Connected'
                  : 'In-Person Conversation'}
              </div>
              <div className="truncate text-[9.5px] font-semibold opacity-85">
                {DIALOGUE_GOAL_LABELS[session.goal]} · Turn {session.turn}
                {(session.amountOwed ?? 0) > 0
                  ? ` · Owed ${formatMoney(session.amountOwed!)}`
                  : ''}
              </div>
            </div>
          </div>

          <button
            type="button"
            data-testid="dialogue-hangup-btn"
            onClick={() => onUpdateState(closeDialogueSession(state))}
            className={`btn-civic inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-black ${
              isPhone
                ? 'bg-rose-600 text-white hover:bg-rose-700'
                : 'bg-white/15 text-white hover:bg-white/25'
            }`}
          >
            {isPhone ? (
              <>
                <PhoneOff className="h-3 w-3" />
                <span>Hang Up</span>
              </>
            ) : (
              <>
                <X className="h-3 w-3" />
                <span>End Chat</span>
              </>
            )}
          </button>
        </div>

        {/* NPC Portrait + Live 8-Level Mood & Patience Meter */}
        <div
          className={`flex shrink-0 items-center gap-3 px-3.5 py-2.5 ${
            isPhone
              ? 'border-b border-slate-800 bg-slate-900/60'
              : 'border-b border-slate-200 bg-white'
          }`}
        >
          <CharacterAvatar
            seed={session.targetId}
            gender={session.npcGender}
            role={avatarRole}
            mood={avatarMood}
            size="md"
            shape="rounded"
            testId="dialogue-npc-avatar"
          />
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-start justify-between gap-1.5">
              <div className="min-w-0">
                <h2 className="truncate text-sm font-black leading-tight">
                  {session.targetName}
                </h2>
                <div
                  className={`truncate text-[10px] font-semibold ${
                    isPhone ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  {session.targetRole}
                  {session.phoneNumber ? ` · ${session.phoneNumber}` : ''}
                </div>
              </div>
              <span
                data-testid="dialogue-mood-badge"
                className={`shrink-0 rounded-full border px-2 py-0.5 text-[9.5px] font-black ${moodSpec.badge}`}
              >
                {moodSpec.label} ({session.moodScore}%)
              </span>
            </div>

            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/30">
              <div
                className={`h-full transition-all duration-300 ${moodSpec.bar}`}
                style={{ width: `${session.moodScore}%` }}
              />
            </div>

            <div className="flex items-center gap-2 pt-0.5">
              <span
                className={`text-[9px] font-bold uppercase tracking-wide ${
                  isPhone ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                Patience
              </span>
              <div className="h-1 flex-1 overflow-hidden rounded-full bg-slate-200/25">
                <div
                  data-testid="dialogue-patience-bar"
                  className={`h-full transition-all duration-300 ${patienceColor}`}
                  style={{ width: `${patiencePct}%` }}
                />
              </div>
              <span
                data-testid="dialogue-patience-value"
                className={`font-mono-tabular text-[9px] font-bold ${
                  patiencePct <= 25
                    ? 'text-rose-400'
                    : isPhone
                    ? 'text-slate-300'
                    : 'text-slate-600'
                }`}
              >
                {patiencePct}%
              </span>
            </div>
          </div>
        </div>

        {/* Topic Switcher Bar */}
        {!walkedOutOrEnded && (
          <div
            data-testid="dialogue-topic-switcher"
            className={`flex shrink-0 gap-1 overflow-x-auto px-3 py-2 thin-scroll ${
              isPhone
                ? 'border-b border-slate-800 bg-slate-900/90'
                : 'border-b border-slate-200 bg-emerald-50/40'
            }`}
          >
            {session.availableTopics.map((topic) => {
              const active = session.activeTopic === topic;
              return (
                <button
                  key={topic}
                  type="button"
                  data-testid={`dialogue-topic-${topic}`}
                  onClick={() => onUpdateState(switchDialogueTopic(state, topic))}
                  className={`shrink-0 rounded-lg border px-2 py-1 text-[10px] font-extrabold whitespace-nowrap transition-colors ${
                    active
                      ? 'border-[#FACC15] bg-[#15803D] text-white shadow-2xs'
                      : isPhone
                      ? 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-400 hover:text-[#15803D]'
                  }`}
                >
                  {DIALOGUE_TOPIC_LABELS[topic]}
                </button>
              );
            })}
          </div>
        )}

        {/* Scrollable Live Chat Transcript */}
        <div
          ref={scrollRef}
          data-testid="dialogue-transcript"
          className="thin-scroll min-h-[120px] flex-1 space-y-2 overflow-y-auto px-3.5 py-2.5"
        >
          {session.history.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${
                msg.speaker === 'player' ? 'justify-end' : 'justify-start'
              }`}
            >
              <div
                className={`max-w-[88%] rounded-2xl px-3 py-2 text-[11px] font-semibold leading-snug shadow-2xs ${
                  msg.speaker === 'player'
                    ? 'bg-[#15803D] text-white'
                    : isPhone
                    ? 'border border-slate-700 bg-slate-800 text-slate-100'
                    : 'border border-slate-200 bg-white text-[#1E293B]'
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))}
        </div>

        {/* Outcome Summary Banner */}
        {session.outcomeSummary && (
          <div className="shrink-0 px-3.5 pb-2">
            <div
              data-testid="dialogue-outcome-banner"
              className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-[10.5px] font-bold ${
                session.outcome === 'agreed' || session.goalCompleted
                  ? 'border-emerald-300 bg-emerald-50 text-[#15803D]'
                  : session.outcome === 'walked_out'
                  ? 'border-rose-300 bg-rose-50 text-rose-800'
                  : 'border-amber-300 bg-amber-50 text-[#92400E]'
              }`}
            >
              {session.outcome === 'agreed' || session.goalCompleted ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span>{session.outcomeSummary}</span>
            </div>
          </div>
        )}

        {/* Choice Buttons / Post-Agreement Options / Close Button */}
        <div
          className={`shrink-0 space-y-1.5 px-3.5 py-2.5 ${
            isPhone
              ? 'border-t border-slate-800 bg-slate-900'
              : 'border-t border-slate-200 bg-white'
          }`}
        >
          {walkedOutOrEnded ? (
            <button
              type="button"
              data-testid="dialogue-finish-btn"
              onClick={() => onUpdateState(closeDialogueSession(state))}
              className="btn-civic w-full rounded-xl bg-rose-600 py-2.5 text-xs font-black text-white shadow-xs hover:bg-rose-700"
            >
              {isPhone ? 'End Call' : 'Close Conversation'}
            </button>
          ) : goalAgreedPendingChoice ? (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="dialogue-keep-chatting-btn"
                onClick={() => onUpdateState(continueDialogueAfterGoal(state))}
                className="btn-civic rounded-xl border border-[#15803D] bg-emerald-50 py-2.5 text-xs font-black text-[#15803D] hover:bg-emerald-100"
              >
                Keep Chatting
              </button>
              <button
                type="button"
                data-testid="dialogue-finish-btn"
                onClick={() => onUpdateState(closeDialogueSession(state))}
                className="btn-civic rounded-xl bg-[#15803D] py-2.5 text-xs font-black text-white shadow-xs hover:bg-[#166534]"
              >
                {isPhone ? 'Hang Up' : 'Say Goodbye'}
              </button>
            </div>
          ) : (
            <div className="thin-scroll max-h-[210px] space-y-1.5 overflow-y-auto pr-0.5">
              {session.choices.map((choice) => {
                const surfaceCls = getChoiceSurfaceClass(choice.category, isPhone);
                return (
                  <button
                    key={choice.id}
                    type="button"
                    data-testid={`dialogue-choice-${choice.id}`}
                    data-choice-category={choice.category}
                    data-choice-tone={choice.tone}
                    disabled={choice.disabled}
                    onClick={() => onUpdateState(advanceDialogueTurn(state, choice.id))}
                    className={`btn-civic flex w-full items-start justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-all disabled:opacity-45 ${surfaceCls}`}
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="text-[11px] font-bold leading-snug">
                        {choice.label}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 text-[9px] font-semibold opacity-80">
                        <span>{DIALOGUE_CATEGORY_LABELS[choice.category]}</span>
                        {choice.hint && (
                          <span>
                            ·{' '}
                            {choice.disabled && choice.disabledReason
                              ? choice.disabledReason
                              : choice.hint}
                          </span>
                        )}
                      </div>
                    </div>
                    {typeof choice.cost === 'number' && choice.cost > 0 && (
                      <span className="shrink-0 rounded-md bg-black/15 px-1.5 py-0.5 font-mono-tabular text-[9.5px] font-black">
                        {formatMoney(choice.cost)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
