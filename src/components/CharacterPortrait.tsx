import React from 'react';
import type { CharacterKind } from '../data/characterDialogues';
import {
  resolveAvatarRoleFromKind,
  type AvatarMood,
  type AvatarRole,
  type AvatarSize,
} from '../game/avatarTraits';
import type { AllyWealthTier, NpcGender } from '../types/game';
import { CharacterAvatar } from './CharacterAvatar';

interface CharacterPortraitProps {
  kind: CharacterKind;
  seed?: string;
  gender?: NpcGender;
  age?: number;
  role?: AvatarRole;
  mood?: AvatarMood;
  wealthTier?: AllyWealthTier;
  partyColor?: string;
  size?: AvatarSize;
  shape?: 'circle' | 'rounded';
  className?: string;
}

/**
 * Unified portrait wrapper delegating to the high-detail layered SVG CharacterAvatar.
 */
export const CharacterPortrait: React.FC<CharacterPortraitProps> = ({
  kind,
  seed,
  gender,
  age,
  role,
  mood,
  wealthTier = 'Comfortable',
  partyColor,
  size = 56,
  shape = 'rounded',
  className = '',
}) => {
  const effectiveRole = role ?? resolveAvatarRoleFromKind(kind);
  const effectiveMood: AvatarMood =
    mood ??
    (kind === 'judge'
      ? 'stern'
      : kind === 'sheriff'
      ? 'stern'
      : kind === 'rival'
      ? 'smug'
      : kind === 'police'
      ? 'stern'
      : 'neutral');

  return (
    <CharacterAvatar
      seed={seed ?? `${kind}_portrait`}
      gender={gender}
      age={age}
      role={effectiveRole}
      mood={effectiveMood}
      wealthTier={wealthTier}
      partyColor={partyColor}
      size={size}
      shape={shape}
      className={className}
    />
  );
};

interface CharacterSpeechCardProps {
  kind: CharacterKind;
  speakerName: string;
  speakerRole?: string;
  quote: string;
  seed?: string;
  gender?: NpcGender;
  mood?: AvatarMood;
  wealthTier?: AllyWealthTier;
  partyColor?: string;
  tone?: 'emerald' | 'amber' | 'rose' | 'slate';
  compact?: boolean;
}

export const CharacterSpeechCard: React.FC<CharacterSpeechCardProps> = ({
  kind,
  speakerName,
  speakerRole,
  quote,
  seed,
  gender,
  mood,
  wealthTier,
  partyColor,
  tone = 'emerald',
  compact = false,
}) => {
  const toneClasses =
    tone === 'rose'
      ? 'border-rose-300 bg-rose-50/90'
      : tone === 'amber'
      ? 'border-amber-300 bg-amber-50/90'
      : tone === 'slate'
      ? 'border-slate-300 bg-slate-100/90'
      : 'border-emerald-300 bg-emerald-50/90';

  const derivedMood: AvatarMood =
    mood ??
    (tone === 'rose'
      ? kind === 'rival'
        ? 'smug'
        : 'angry'
      : tone === 'amber'
      ? 'stern'
      : kind === 'worker'
      ? 'happy'
      : 'stern');

  return (
    <div
      data-testid={`character-speech-${kind}`}
      className={`flex items-start gap-2.5 rounded-2xl border p-2.5 ${toneClasses}`}
    >
      <CharacterPortrait
        kind={kind}
        seed={seed ?? speakerName}
        gender={gender}
        mood={derivedMood}
        wealthTier={wealthTier}
        partyColor={partyColor}
        size={compact ? 44 : 52}
      />
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-extrabold text-[#1E293B]">
            {speakerName}
          </span>
          {speakerRole && (
            <span className="rounded bg-white/90 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-slate-600 border border-slate-200">
              {speakerRole}
            </span>
          )}
        </div>
        <div className="relative rounded-xl border border-slate-200/80 bg-white px-2.5 py-1.5 text-[11px] italic font-semibold leading-snug text-[#1E293B] shadow-2xs">
          &ldquo;{quote}&rdquo;
        </div>
      </div>
    </div>
  );
};
