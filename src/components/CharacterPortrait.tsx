import React from 'react';
import type { CharacterKind } from '../data/characterDialogues';
import type { AllyWealthTier } from '../types/game';

interface CharacterPortraitProps {
  kind: CharacterKind;
  wealthTier?: AllyWealthTier;
  size?: number;
  className?: string;
}

/**
 * Crisp inline SVG civic-style portrait avatars (no external URLs).
 */
export const CharacterPortrait: React.FC<CharacterPortraitProps> = ({
  kind,
  wealthTier = 'Comfortable',
  size = 56,
  className = '',
}) => {
  const allyAccent =
    wealthTier === 'Tycoon'
      ? '#FACC15'
      : wealthTier === 'Wealthy'
      ? '#15803D'
      : wealthTier === 'Comfortable'
      ? '#2563EB'
      : '#64748B';

  const bgColor =
    kind === 'judge'
      ? '#1E293B'
      : kind === 'sheriff'
      ? '#14532D'
      : kind === 'rival'
      ? '#991B1B'
      : kind === 'worker'
      ? '#D97706'
      : kind === 'bank'
      ? '#0F172A'
      : kind === 'police'
      ? '#172554'
      : '#0F172A';

  return (
    <div
      style={{ width: size, height: size }}
      className={`shrink-0 overflow-hidden rounded-2xl border-2 ${
        kind === 'ally' && wealthTier === 'Tycoon'
          ? 'border-[#FACC15]'
          : kind === 'judge' || kind === 'sheriff' || kind === 'bank' || kind === 'police'
          ? 'border-[#FACC15]/80'
          : 'border-white/80'
      } shadow-md ${className}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 64 64" width={size} height={size} className="block">
        {/* Background */}
        <rect width="64" height="64" fill={bgColor} />
        <circle cx="52" cy="12" r="18" fill="#FFFFFF" opacity="0.06" />

        {kind === 'judge' && (
          <g>
            {/* Robe */}
            <path d="M8 64 C10 46 20 42 32 42 C44 42 54 46 56 64 Z" fill="#0F172A" />
            {/* White judicial bib / collar */}
            <path d="M27 42 L32 54 L37 42 Z" fill="#FAFAF9" />
            <rect x="29" y="42" width="2.5" height="9" rx="1" fill="#E2E8F0" />
            <rect x="32.5" y="42" width="2.5" height="9" rx="1" fill="#E2E8F0" />
            {/* Neck & Face */}
            <rect x="27" y="34" width="10" height="9" rx="3" fill="#8D5524" />
            <ellipse cx="32" cy="27" rx="10.5" ry="11.5" fill="#A06133" />
            {/* Magistrate Wig */}
            <path
              d="M19 29 C17 16 23 11 32 11 C41 11 47 16 45 29 C46 34 45 39 42 40 L41 25 C40 19 37 17 32 17 C27 17 24 19 23 25 L22 40 C19 39 18 34 19 29 Z"
              fill="#F1F5F9"
            />
            <circle cx="20" cy="31" r="3" fill="#E2E8F0" />
            <circle cx="44" cy="31" r="3" fill="#E2E8F0" />
            {/* Glasses & expression */}
            <rect x="25.5" y="25" width="5.5" height="3.5" rx="1" fill="none" stroke="#1E293B" strokeWidth="1.2" />
            <rect x="33" y="25" width="5.5" height="3.5" rx="1" fill="none" stroke="#1E293B" strokeWidth="1.2" />
            <line x1="31" y1="26.5" x2="33" y2="26.5" stroke="#1E293B" strokeWidth="1.2" />
            <circle cx="28.2" cy="26.8" r="1" fill="#0F172A" />
            <circle cx="35.8" cy="26.8" r="1" fill="#0F172A" />
            <path d="M29 33 Q32 31.5 35 33" fill="none" stroke="#451A03" strokeWidth="1.4" strokeLinecap="round" />
            {/* Gold gavel corner accent */}
            <circle cx="52" cy="52" r="9" fill="#FACC15" />
            <rect x="47" y="49" width="8" height="3.5" rx="1" fill="#78350F" transform="rotate(-35 51 51)" />
            <line x1="51" y1="51" x2="56" y2="56" stroke="#78350F" strokeWidth="2" strokeLinecap="round" />
          </g>
        )}

        {kind === 'sheriff' && (
          <g>
            {/* Uniform shirt */}
            <path d="M8 64 C10 45 20 42 32 42 C44 42 54 45 56 64 Z" fill="#166534" />
            <path d="M26 42 L32 50 L38 42 Z" fill="#1E293B" />
            <path d="M32 43 L30.5 56 L32 58 L33.5 56 Z" fill="#0F172A" />
            {/* Epaulettes */}
            <rect x="14" y="44" width="8" height="3" rx="1" fill="#FACC15" />
            <rect x="42" y="44" width="8" height="3" rx="1" fill="#FACC15" />
            {/* Badge */}
            <polygon points="41,51 43,54 46.5,54 44,56.5 45,60 41,58 37,60 38,56.5 35.5,54 39,54" fill="#FACC15" />
            {/* Neck & Face */}
            <rect x="27" y="34" width="10" height="9" rx="3" fill="#7C4720" />
            <ellipse cx="32" cy="27" rx="10" ry="11" fill="#8D5524" />
            {/* Officer Cap */}
            <path d="M18 22 C20 12 44 12 46 22 Z" fill="#0F172A" />
            <rect x="18" y="21" width="28" height="4" rx="2" fill="#1E293B" />
            <circle cx="32" cy="17.5" r="2.2" fill="#FACC15" />
            {/* Eyes / Shades */}
            <rect x="24.5" y="25" width="6.5" height="4" rx="1.5" fill="#0F172A" />
            <rect x="33" y="25" width="6.5" height="4" rx="1.5" fill="#0F172A" />
            <line x1="31" y1="26.5" x2="33" y2="26.5" stroke="#0F172A" strokeWidth="1.3" />
            {/* Confident slight smirk */}
            <path d="M28.5 33 Q32 34.5 36 32.2" fill="none" stroke="#3B1D0A" strokeWidth="1.5" strokeLinecap="round" />
            {/* Clipboard corner */}
            <rect x="44" y="45" width="14" height="16" rx="2" fill="#FAFAF9" stroke="#78350F" strokeWidth="1.5" transform="rotate(8 51 53)" />
            <line x1="47" y1="50" x2="55" y2="51" stroke="#64748B" strokeWidth="1.2" />
            <line x1="47" y1="54" x2="54" y2="55" stroke="#64748B" strokeWidth="1.2" />
          </g>
        )}

        {kind === 'rival' && (
          <g>
            {/* Sharp suit */}
            <path d="M8 64 C10 45 20 42 32 42 C44 42 54 45 56 64 Z" fill="#1E293B" />
            <path d="M25 42 L32 56 L39 42 Z" fill="#FAFAF9" />
            {/* Rival sash / tie */}
            <path d="M32 43 L29.5 57 L32 61 L34.5 57 Z" fill="#DC2626" />
            {/* Rival party lapel pin */}
            <circle cx="40" cy="49" r="2.8" fill="#FACC15" stroke="#DC2626" strokeWidth="1" />
            {/* Neck & Face */}
            <rect x="27" y="34" width="10" height="9" rx="3" fill="#8D5524" />
            <ellipse cx="32" cy="27" rx="10" ry="11.2" fill="#9E5E31" />
            {/* Sharp fade hair */}
            <path d="M21.5 23 C21 14 43 14 42.5 23 C39 18 25 18 21.5 23 Z" fill="#0F172A" />
            {/* Eyebrows & smirk */}
            <line x1="25.5" y1="24" x2="30" y2="25" stroke="#0F172A" strokeWidth="1.5" strokeLinecap="round" />
            <line x1="34" y1="25" x2="38.5" y2="23.5" stroke="#0F172A" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="28" cy="27" r="1.2" fill="#0F172A" />
            <circle cx="36" cy="27" r="1.2" fill="#0F172A" />
            <path d="M28.5 33 Q33 35.5 36.5 32" fill="none" stroke="#451A03" strokeWidth="1.5" strokeLinecap="round" />
          </g>
        )}

        {kind === 'worker' && (
          <g>
            {/* Civic high-vis work shirt */}
            <path d="M8 64 C10 45 20 42 32 42 C44 42 54 45 56 64 Z" fill="#15803D" />
            <rect x="20" y="45" width="4" height="19" fill="#FACC15" opacity="0.9" />
            <rect x="40" y="45" width="4" height="19" fill="#FACC15" opacity="0.9" />
            {/* Neck & Face */}
            <rect x="27" y="34" width="10" height="9" rx="3" fill="#7C4720" />
            <ellipse cx="32" cy="27.5" rx="10" ry="11" fill="#8D5524" />
            {/* Safety Hard Hat */}
            <path d="M19 22 C19 11 45 11 45 22 Z" fill="#FACC15" />
            <rect x="16" y="21" width="32" height="4" rx="2" fill="#EAB308" />
            <rect x="30" y="13" width="4" height="8" rx="1" fill="#FEF08A" opacity="0.65" />
            {/* Honest eyes & warm grin */}
            <circle cx="28" cy="28" r="1.3" fill="#0F172A" />
            <circle cx="36" cy="28" r="1.3" fill="#0F172A" />
            <path d="M28 33.5 Q32 36.2 36 33.5" fill="none" stroke="#451A03" strokeWidth="1.5" strokeLinecap="round" />
          </g>
        )}

        {kind === 'ally' && (
          <g>
            {/* Styled jacket colored by ally wealth tier */}
            <path d="M8 64 C10 45 20 42 32 42 C44 42 54 45 56 64 Z" fill={allyAccent} />
            <path d="M26 42 L32 54 L38 42 Z" fill="#FAFAF9" />
            {/* Wealth tier sparkle/chain accent */}
            {(wealthTier === 'Wealthy' || wealthTier === 'Tycoon') && (
              <path d="M26 46 Q32 51 38 46" fill="none" stroke="#FACC15" strokeWidth="1.8" strokeLinecap="round" />
            )}
            {/* Neck & Face */}
            <rect x="27" y="34" width="10" height="9" rx="3" fill="#8D5524" />
            <ellipse cx="32" cy="27" rx="10" ry="11.2" fill="#A06133" />
            {/* Stylish hair */}
            <path d="M21 24 C20 13 44 13 43 24 C39 17 25 17 21 24 Z" fill="#1E293B" />
            {/* Stylish sunglasses for Tycoon / Wealthy */}
            {wealthTier === 'Tycoon' ? (
              <>
                <rect x="24" y="25" width="7" height="4.2" rx="1.5" fill="#0F172A" stroke="#FACC15" strokeWidth="0.9" />
                <rect x="33" y="25" width="7" height="4.2" rx="1.5" fill="#0F172A" stroke="#FACC15" strokeWidth="0.9" />
                <line x1="31" y1="27" x2="33" y2="27" stroke="#FACC15" strokeWidth="1" />
              </>
            ) : (
              <>
                <circle cx="28" cy="27" r="1.25" fill="#0F172A" />
                <circle cx="36" cy="27" r="1.25" fill="#0F172A" />
              </>
            )}
            <path d="M28 33.2 Q32 36 36 33.2" fill="none" stroke="#451A03" strokeWidth="1.5" strokeLinecap="round" />
            {wealthTier === 'Tycoon' && (
              <circle cx="52" cy="14" r="7" fill="#FACC15" />
            )}
            {wealthTier === 'Tycoon' && (
              <text x="52" y="17.5" textAnchor="middle" fontSize="9" fontWeight="900" fill="#1E293B">
                P
              </text>
            )}
          </g>
        )}

        {kind === 'bank' && (
          <g>
            {/* Bank navy suit + emerald tie */}
            <path d="M8 64 C10 45 20 42 32 42 C44 42 54 45 56 64 Z" fill="#1E293B" />
            <path d="M25 42 L32 56 L39 42 Z" fill="#FAFAF9" />
            <path d="M32 43 L29.5 57 L32 61 L34.5 57 Z" fill="#15803D" />
            {/* Neck & Face */}
            <rect x="27" y="34" width="10" height="9" rx="3" fill="#8D5524" />
            <ellipse cx="32" cy="27" rx="10" ry="11" fill="#A06133" />
            <path d="M21.5 23 C21 14 43 14 42.5 23 C39 18 25 18 21.5 23 Z" fill="#0F172A" />
            <rect x="25" y="25" width="6" height="3.5" rx="1" fill="none" stroke="#FACC15" strokeWidth="1.1" />
            <rect x="33" y="25" width="6" height="3.5" rx="1" fill="none" stroke="#FACC15" strokeWidth="1.1" />
            <line x1="31" y1="26.8" x2="33" y2="26.8" stroke="#FACC15" strokeWidth="1.1" />
            <circle cx="28" cy="26.8" r="1.1" fill="#0F172A" />
            <circle cx="36" cy="26.8" r="1.1" fill="#0F172A" />
            <path d="M28.5 33 Q32 32 35.5 33" fill="none" stroke="#451A03" strokeWidth="1.4" strokeLinecap="round" />
            {/* Gold Pula Coin Emblem */}
            <circle cx="51" cy="51" r="8.5" fill="#FACC15" />
            <text x="51" y="54.5" textAnchor="middle" fontSize="10" fontWeight="900" fill="#1E293B">
              P
            </text>
          </g>
        )}

        {kind === 'police' && (
          <g>
            {/* Police Dark Navy Uniform */}
            <path d="M8 64 C10 45 20 42 32 42 C44 42 54 45 56 64 Z" fill="#1E3A8A" />
            <path d="M26 42 L32 51 L38 42 Z" fill="#93C5FD" />
            <path d="M32 43 L30.5 56 L32 59 L33.5 56 Z" fill="#0F172A" />
            <rect x="13" y="44" width="8" height="3" rx="1" fill="#FACC15" />
            <rect x="43" y="44" width="8" height="3" rx="1" fill="#FACC15" />
            {/* Neck & Face */}
            <rect x="27" y="34" width="10" height="9" rx="3" fill="#7C4720" />
            <ellipse cx="32" cy="27" rx="10" ry="11" fill="#8D5524" />
            {/* Police Peaked Cap */}
            <path d="M18 22 C20 11 44 11 46 22 Z" fill="#0F172A" />
            <rect x="18" y="21" width="28" height="4" rx="2" fill="#1E3A8A" />
            <circle cx="32" cy="17" r="2.4" fill="#FACC15" />
            <circle cx="28" cy="27.2" r="1.25" fill="#0F172A" />
            <circle cx="36" cy="27.2" r="1.25" fill="#0F172A" />
            <path d="M28.5 33.2 Q32 32 35.5 33.2" fill="none" stroke="#3B1D0A" strokeWidth="1.4" strokeLinecap="round" />
            {/* Police Star Badge */}
            <polygon points="48,47 50,51 54,51 51,54 52,58 48,55.5 44,58 45,54 42,51 46,51" fill="#FACC15" />
          </g>
        )}
      </svg>
    </div>
  );
};

interface CharacterSpeechCardProps {
  kind: CharacterKind;
  speakerName: string;
  speakerRole?: string;
  quote: string;
  wealthTier?: AllyWealthTier;
  tone?: 'emerald' | 'amber' | 'rose' | 'slate';
  compact?: boolean;
}

export const CharacterSpeechCard: React.FC<CharacterSpeechCardProps> = ({
  kind,
  speakerName,
  speakerRole,
  quote,
  wealthTier,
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

  return (
    <div
      data-testid={`character-speech-${kind}`}
      className={`flex items-start gap-2.5 rounded-2xl border p-2.5 ${toneClasses}`}
    >
      <CharacterPortrait
        kind={kind}
        wealthTier={wealthTier}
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
