import React from 'react';
import {
  DIALOGUE_GOAL_LABELS,
  advanceDialogueTurn,
  closeDialogueSession,
} from '../game/engine';
import { resolveAvatarMoodFromContext } from '../game/avatarTraits';
import type { DialogueMood, DialogueSession, DialogueTone, GameState } from '../types/game';
import { CharacterAvatar } from './CharacterAvatar';
import {
  Banknote,
  CheckCircle2,
  Flame,
  Handshake,
  MessageCircle,
  Phone,
  PhoneOff,
  ShieldAlert,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';

interface DialogueModalProps {
  state: GameState;
  session: DialogueSession;
  onUpdateState: (next: GameState) => void;
}

const MOOD_STYLE: Record<
  DialogueMood,
  { badge: string; bar: string; emojiLabel: string }
> = {
  Hostile: {
    badge: 'bg-rose-700 text-white border-rose-800',
    bar: 'bg-rose-600',
    emojiLabel: 'Hostile',
  },
  Angry: {
    badge: 'bg-rose-100 text-rose-800 border-rose-300',
    bar: 'bg-rose-500',
    emojiLabel: 'Angry',
  },
  Annoyed: {
    badge: 'bg-amber-100 text-[#92400E] border-amber-300',
    bar: 'bg-amber-500',
    emojiLabel: 'Annoyed',
  },
  Neutral: {
    badge: 'bg-slate-100 text-slate-700 border-slate-300',
    bar: 'bg-slate-400',
    emojiLabel: 'Neutral',
  },
  Warm: {
    badge: 'bg-emerald-50 text-[#15803D] border-emerald-300',
    bar: 'bg-emerald-400',
    emojiLabel: 'Warm',
  },
  Happy: {
    badge: 'bg-emerald-100 text-[#15803D] border-emerald-400',
    bar: 'bg-[#15803D]',
    emojiLabel: 'Happy',
  },
  Convinced: {
    badge: 'bg-[#FACC15] text-[#1E293B] border-amber-500',
    bar: 'bg-[#15803D]',
    emojiLabel: 'Convinced',
  },
};

const TONE_META: Record<
  DialogueTone,
  { tag: string; style: string; icon: React.ComponentType<{ className?: string }> }
> = {
  friendly: {
    tag: 'Friendly / Charm',
    style: 'border-emerald-300 bg-emerald-50/70 text-[#15803D] hover:bg-emerald-100',
    icon: Sparkles,
  },
  persuade: {
    tag: 'Persuade / Negotiate',
    style: 'border-[#15803D] bg-[#15803D] text-white hover:bg-[#166534]',
    icon: Handshake,
  },
  bribe: {
    tag: 'Bribe / Offer Favor',
    style: 'border-amber-400 bg-[#FACC15] text-[#1E293B] hover:brightness-95',
    icon: Banknote,
  },
  assertive: {
    tag: 'Blunt / Assertive',
    style: 'border-blue-300 bg-blue-50 text-[#2563EB] hover:bg-blue-100',
    icon: UserCheck,
  },
  insult: {
    tag: 'Insult / Rubbish',
    style: 'border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100',
    icon: Flame,
  },
};

function mapDialogueMoodToAvatarMood(mood: DialogueMood) {
  if (mood === 'Hostile' || mood === 'Angry') return resolveAvatarMoodFromContext({ moodLabel: 'Bitter' });
  if (mood === 'Annoyed') return resolveAvatarMoodFromContext({ trust: 24 });
  if (mood === 'Warm') return resolveAvatarMoodFromContext({ trust: 75 });
  if (mood === 'Happy' || mood === 'Convinced') return resolveAvatarMoodFromContext({ trust: 90, affection: 80 });
  return resolveAvatarMoodFromContext({ trust: 50 });
}

export const DialogueModal: React.FC<DialogueModalProps> = ({
  state,
  session,
  onUpdateState,
}) => {
  const isPhone = session.channel === 'phone' || session.channel === 'whatsapp';
  const moodSpec = MOOD_STYLE[session.mood];
  const avatarRole =
    session.targetKind === 'bank'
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
  const finished = session.outcome !== 'ongoing';

  return (
    <div
      data-testid="dialogue-modal-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-3"
      role="dialog"
      aria-modal="true"
      aria-label={`Conversation with ${session.targetName}`}
    >
      <div
        data-testid="dialogue-modal-card"
        className={`w-full overflow-hidden shadow-2xl ${
          isPhone
            ? 'max-w-[360px] rounded-[28px] border-4 border-slate-800 bg-[#0F172A] text-white'
            : 'max-w-md rounded-2xl border-2 border-[#15803D] bg-[#FAFAF9] text-[#1E293B]'
        }`}
      >
        {/* Header Bar */}
        <div
          className={`flex items-center justify-between gap-2 px-3.5 py-2.5 ${
            isPhone
              ? 'border-b border-slate-700 bg-slate-900'
              : 'border-b border-emerald-200 bg-[#15803D] text-white'
          }`}
        >
          <div className="flex items-center gap-1.5 min-w-0">
            {session.channel === 'whatsapp' ? (
              <MessageCircle className="h-4 w-4 text-emerald-400 shrink-0" />
            ) : session.channel === 'phone' ? (
              <Phone className="h-4 w-4 text-[#FACC15] shrink-0" />
            ) : (
              <Handshake className="h-4 w-4 text-[#FACC15] shrink-0" />
            )}
            <div className="min-w-0">
              <div className="truncate text-[11px] font-black uppercase tracking-wide">
                {session.channel === 'whatsapp'
                  ? 'WhatsApp Live Chat'
                  : session.channel === 'phone'
                  ? 'Phone Call Connected'
                  : 'In-Person Meeting'}
              </div>
              <div className="truncate text-[9.5px] font-semibold opacity-85">
                {DIALOGUE_GOAL_LABELS[session.goal]} · Turn {session.turn}/{session.maxTurns}
              </div>
            </div>
          </div>

          <button
            type="button"
            data-testid="dialogue-hangup-btn"
            onClick={() => onUpdateState(closeDialogueSession(state))}
            className={`btn-civic inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-black ${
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
                <span>End</span>
              </>
            )}
          </button>
        </div>

        {/* NPC Portrait + Live Mood Meter */}
        <div
          className={`flex items-center gap-3 px-4 py-3 ${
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
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <div className="min-w-0">
                <h2 className="truncate text-sm font-black">{session.targetName}</h2>
                <div
                  className={`truncate text-[10.5px] font-semibold ${
                    isPhone ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  {session.targetRole} · {session.npcGender === 'female' ? 'Female' : 'Male'}
                </div>
              </div>
              <span
                data-testid="dialogue-mood-badge"
                className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-black ${moodSpec.badge}`}
              >
                {moodSpec.emojiLabel} ({session.moodScore}%)
              </span>
            </div>

            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/30">
              <div
                className={`h-full transition-all duration-300 ${moodSpec.bar}`}
                style={{ width: `${session.moodScore}%` }}
              />
            </div>
          </div>
        </div>

        {/* Speech History + Active Bubble */}
        <div className="max-h-56 space-y-2 overflow-y-auto px-4 py-3">
          {session.history.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.speaker === 'player' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[88%] rounded-2xl px-3 py-2 text-[11.5px] font-semibold leading-snug shadow-2xs ${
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
          <div className="px-4 pb-2">
            <div
              data-testid="dialogue-outcome-banner"
              className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-[11px] font-bold ${
                session.outcome === 'agreed'
                  ? 'border-emerald-300 bg-emerald-50 text-[#15803D]'
                  : session.outcome === 'walked_out'
                  ? 'border-rose-300 bg-rose-50 text-rose-800'
                  : 'border-amber-300 bg-amber-50 text-[#92400E]'
              }`}
            >
              {session.outcome === 'agreed' ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span>{session.outcomeSummary}</span>
            </div>
          </div>
        )}

        {/* Choice Buttons OR Close Button */}
        <div
          className={`space-y-1.5 px-4 py-3 ${
            isPhone
              ? 'border-t border-slate-800 bg-slate-900'
              : 'border-t border-slate-200 bg-white'
          }`}
        >
          {finished ? (
            <button
              type="button"
              data-testid="dialogue-finish-btn"
              onClick={() => onUpdateState(closeDialogueSession(state))}
              className="btn-civic w-full rounded-xl bg-[#15803D] py-2.5 text-xs font-black text-white shadow-xs hover:bg-[#166534]"
            >
              {isPhone ? 'End Call' : 'Close Conversation'}
            </button>
          ) : (
            session.choices.map((choice) => {
              const meta = TONE_META[choice.tone];
              const Icon = meta.icon;
              return (
                <button
                  key={choice.id}
                  type="button"
                  data-testid={`dialogue-choice-${choice.tone}`}
                  disabled={choice.disabled}
                  onClick={() => onUpdateState(advanceDialogueTurn(state, choice.id))}
                  className={`btn-civic flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-all disabled:opacity-45 ${meta.style}`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[10px] font-black uppercase opacity-90">
                      <Icon className="h-3 w-3 shrink-0" />
                      <span>{meta.tag}</span>
                    </div>
                    <div className="text-[11px] font-extrabold leading-tight">
                      {choice.label}
                    </div>
                    {choice.hint && (
                      <div className="text-[9.5px] font-semibold opacity-80">
                        {choice.disabled && choice.disabledReason
                          ? choice.disabledReason
                          : choice.hint}
                      </div>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
