import React, { useId } from 'react';
import { getUniformInsigniaSpec } from '../game/engine';
import {
  resolveAvatarSizePx,
  resolveAvatarTraits,
  type AvatarMood,
  type AvatarRole,
  type AvatarSize,
  type ResolvedAvatarTraits,
} from '../game/avatarTraits';
import type {
  AllyWealthTier,
  ForceBadgeId,
  ForceBranch,
  NpcGender,
  OfficeId,
} from '../types/game';

export interface CharacterAvatarProps {
  seed?: string;
  gender?: NpcGender;
  age?: number;
  role?: AvatarRole;
  mood?: AvatarMood;
  wealthTier?: AllyWealthTier;
  partyColor?: string;
  forceBranch?: ForceBranch;
  forceRankIndex?: number;
  earnedBadges?: ForceBadgeId[];
  office?: OfficeId;
  size?: AvatarSize;
  shape?: 'circle' | 'rounded';
  ringColor?: string;
  className?: string;
  title?: string;
  testId?: string;
  dataBadges?: string;
}

const HeadPaths: React.FC<{ shape: ResolvedAvatarTraits['faceShape'] }> = ({ shape }) => {
  if (shape === 'square') {
    return (
      <path d="M 36 47 C 36 28, 46 21, 60 21 C 74 21, 84 28, 84 47 L 83 63 C 82 74, 71 80, 60 81 C 49 80, 38 74, 37 63 Z" />
    );
  }
  if (shape === 'soft') {
    return (
      <path d="M 36 49 C 36 28, 46 21, 60 21 C 74 21, 84 28, 84 49 C 84 67, 74 80, 60 81 C 46 80, 36 67, 36 49 Z" />
    );
  }
  return (
    <path d="M 36 48 C 36 28, 46 21, 60 21 C 74 21, 84 28, 84 48 C 84 66, 73 79, 60 81 C 47 79, 36 66, 36 48 Z" />
  );
};

export const CharacterAvatar: React.FC<CharacterAvatarProps> = ({
  seed,
  gender,
  age,
  role,
  mood,
  wealthTier,
  partyColor,
  forceBranch,
  forceRankIndex = 0,
  earnedBadges = [],
  office,
  size = 'lg',
  shape = 'circle',
  ringColor,
  className = '',
  title,
  testId,
  dataBadges,
}) => {
  const rawUid = useId();
  const uid = rawUid.replace(/[^a-zA-Z0-9_-]/g, '');

  const traits = resolveAvatarTraits({
    seed,
    gender,
    age,
    role,
    mood,
    wealthTier,
    partyColor,
    forceBranch,
    forceRankIndex,
    earnedBadges,
    office,
    ringColor,
  });

  const pxSize = resolveAvatarSizePx(size);
  const effectiveRing = ringColor ?? traits.ringColor;

  const isPolice = traits.role === 'police';
  const isMilitary = traits.role === 'military';
  const uniformBranch: ForceBranch = isPolice ? 'police' : 'military';
  const rankSpec =
    isPolice || isMilitary ? getUniformInsigniaSpec(uniformBranch, forceRankIndex) : null;

  const hasPilotWings = earnedBadges.includes('pilot_wings');
  const hasJumpWings = earnedBadges.includes('jump_wings');
  const hasDetectiveShield = earnedBadges.includes('detective_shield');
  const hasPscStar = earnedBadges.includes('psc_star');
  const hasCommandMedal =
    earnedBadges.includes('psc_star') ||
    earnedBadges.includes('command_ribbon') ||
    (rankSpec && (rankSpec.tier === 'senior_command' || rankSpec.tier === 'top_commander'));
  const hasTechGear = earnedBadges.includes('technical_corps');
  const hasPolicePin =
    earnedBadges.includes('tactical_unit') ||
    earnedBadges.includes('traffic_wings') ||
    earnedBadges.includes('cyber_pin');

  const frameRadiusClass = shape === 'circle' ? 'rounded-full' : 'rounded-2xl';

  return (
    <div
      data-testid={testId}
      data-avatar-role={traits.role}
      data-avatar-gender={traits.gender}
      data-avatar-mood={traits.mood}
      data-badges={dataBadges}
      title={title}
      style={{
        width: pxSize,
        height: pxSize,
        borderColor: effectiveRing,
      }}
      className={`relative shrink-0 overflow-hidden border-2 bg-[#FAFAF9] shadow-sm select-none ${frameRadiusClass} ${className}`}
    >
      <svg
        viewBox="0 0 120 120"
        width="100%"
        height="100%"
        className="block h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`bg_${uid}`} cx="50%" cy="40%" r="70%">
            <stop offset="0%" stopColor={traits.bgInner} />
            <stop offset="100%" stopColor={traits.bgOuter} />
          </radialGradient>

          <radialGradient id={`skin_${uid}`} cx="46%" cy="38%" r="62%">
            <stop offset="0%" stopColor={traits.skin.highlight} />
            <stop offset="58%" stopColor={traits.skin.mid} />
            <stop offset="100%" stopColor={traits.skin.shadow} />
          </radialGradient>

          <linearGradient id={`neck_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={traits.skin.neckShadow} />
            <stop offset="55%" stopColor={traits.skin.mid} />
            <stop offset="100%" stopColor={traits.skin.shadow} />
          </linearGradient>

          <linearGradient id={`hair_${uid}`} x1="25%" y1="0%" x2="75%" y2="100%">
            <stop offset="0%" stopColor={traits.hairPalette.highlight} />
            <stop offset="45%" stopColor={traits.hairPalette.base} />
            <stop offset="100%" stopColor={traits.hairPalette.shadow} />
          </linearGradient>

          <linearGradient id={`suit_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={traits.suitColor} />
            <stop offset="100%" stopColor={traits.suitShade} />
          </linearGradient>

          <linearGradient id={`gold_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="45%" stopColor="#FACC15" />
            <stop offset="100%" stopColor="#CA8A04" />
          </linearGradient>

          <linearGradient id={`police_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#2563EB" />
            <stop offset="35%" stopColor="#1E3A8A" />
            <stop offset="100%" stopColor="#172554" />
          </linearGradient>

          <linearGradient id={`military_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#4D7C0F" />
            <stop offset="40%" stopColor="#3F6212" />
            <stop offset="100%" stopColor="#263B0A" />
          </linearGradient>

          <linearGradient id={`robe_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1E293B" />
            <stop offset="55%" stopColor="#0F172A" />
            <stop offset="100%" stopColor="#020617" />
          </linearGradient>

          <linearGradient id={`casual_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={traits.casualPrimary} />
            <stop offset="100%" stopColor="#0F172A" stopOpacity="0.88" />
          </linearGradient>
        </defs>

        {/* 1. STUDIO & CIVIC BACKDROP */}
        <rect width="120" height="120" fill={`url(#bg_${uid})`} />

        {/* Subtle Role Motif */}
        {traits.role === 'president' && (
          <g opacity="0.24">
            <circle cx="60" cy="48" r="44" fill="none" stroke="#FACC15" strokeWidth="1.5" strokeDasharray="3 3" />
            <circle cx="60" cy="48" r="36" fill="#FACC15" opacity="0.22" />
          </g>
        )}
        {(isPolice || isMilitary) && (
          <path
            d="M 60 8 L 100 22 V 56 C 100 84, 82 102, 60 112 C 38 102, 20 84, 20 56 V 22 Z"
            fill="#FFFFFF"
            opacity="0.14"
          />
        )}
        {traits.role === 'judge' && (
          <g opacity="0.16" stroke="#FACC15" strokeWidth="1.8" fill="none">
            <line x1="22" y1="16" x2="22" y2="105" />
            <line x1="98" y1="16" x2="98" y2="105" />
            <path d="M 34 26 H 86" />
          </g>
        )}
        {traits.role === 'bank' && (
          <circle cx="60" cy="52" r="44" fill="none" stroke="#FACC15" strokeWidth="1.4" opacity="0.18" strokeDasharray="5 3" />
        )}

        {/* 2. BACK HAIR / WIG LAYER (behind shoulders & ears) */}
        {traits.showHeadgear === 'judge_wig' && (
          <g>
            <path
              d="M 27 56 C 24 24, 38 13, 60 13 C 82 13, 96 24, 93 56 C 95 69, 91 81, 82 83 L 78 44 C 75 30, 69 25, 60 25 C 51 25, 45 30, 42 44 L 38 83 C 29 81, 25 69, 27 56 Z"
              fill="#E2E8F0"
              stroke="#475569"
              strokeWidth="1.4"
            />
            {[46, 56, 66, 76].map((cy) => (
              <g key={cy} fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1">
                <circle cx="32" cy={cy} r="5.2" />
                <circle cx="88" cy={cy} r="5.2" />
              </g>
            ))}
          </g>
        )}
        {traits.showHeadgear === 'none' && traits.hairStyle === 'low_afro' && (
          <circle
            cx="60"
            cy="40"
            r="27"
            fill={`url(#hair_${uid})`}
            stroke={traits.hairPalette.shadow}
            strokeWidth="1.3"
          />
        )}
        {traits.showHeadgear === 'none' && traits.gender === 'female' && traits.hairStyle === 'afro_puff' && (
          <g fill={`url(#hair_${uid})`} stroke={traits.hairPalette.shadow} strokeWidth="1.4">
            <circle cx="60" cy="18" r="15.5" />
            <circle cx="60" cy="40" r="27" />
          </g>
        )}
        {traits.showHeadgear === 'none' && traits.gender === 'female' && traits.hairStyle === 'locs' && (
          <g fill={`url(#hair_${uid})`} stroke={traits.hairPalette.shadow} strokeWidth="1.1">
            {[29, 34, 39, 81, 86, 91].map((lx, idx) => (
              <rect
                key={lx}
                x={lx - 3}
                y={34 + (idx % 2) * 3}
                width="6"
                height="48"
                rx="3"
              />
            ))}
          </g>
        )}
        {traits.showHeadgear === 'none' && traits.gender === 'female' && traits.hairStyle === 'twists' && (
          <g fill={`url(#hair_${uid})`} stroke={traits.hairPalette.shadow} strokeWidth="1">
            {[30, 35, 40, 80, 85, 90].map((tx, idx) => (
              <rect
                key={tx}
                x={tx - 2.6}
                y={34 + (idx % 2) * 2.5}
                width="5.2"
                height="42"
                rx="2.6"
              />
            ))}
          </g>
        )}
        {traits.showHeadgear === 'none' && traits.gender === 'female' && traits.hairStyle === 'braids' && (
          <g fill={`url(#hair_${uid})`} stroke={traits.hairPalette.shadow} strokeWidth="1">
            {[28, 33, 38, 82, 87, 92].map((bx, idx) => (
              <rect
                key={bx}
                x={bx - 2.4}
                y={33 + (idx % 2) * 2}
                width="4.8"
                height="52"
                rx="2.4"
              />
            ))}
          </g>
        )}
        {traits.showHeadgear === 'none' && traits.gender === 'female' && traits.hairStyle === 'bob_waves' && (
          <path
            d="M 29 52 C 28 24, 42 16, 60 16 C 78 16, 92 24, 91 52 C 92 68, 87 79, 81 82 L 77 45 L 43 45 L 39 82 C 33 79, 28 68, 29 52 Z"
            fill={`url(#hair_${uid})`}
            stroke={traits.hairPalette.shadow}
            strokeWidth="1.4"
          />
        )}

        {/* 3. SHOULDERS, NECK & ROLE GARMENTS */}
        <g>
          {/* Neck */}
          <rect
            x="49"
            y="69"
            width="22"
            height="22"
            rx="6"
            fill={`url(#neck_${uid})`}
            stroke="#1E293B"
            strokeWidth="1.2"
          />

          {/* Role Outfit Layer */}
          {traits.role === 'citizen' && (
            <g>
              <path
                d="M 12 120 C 16 91, 33 83, 60 83 C 87 83, 104 91, 108 120 Z"
                fill={`url(#casual_${uid})`}
                stroke="#1E293B"
                strokeWidth="1.6"
              />
              {/* Collar & Botswana weave placket */}
              <path d="M 46 83 L 60 97 L 74 83" fill="#FAFAF9" stroke="#1E293B" strokeWidth="1.2" />
              <rect x="57.5" y="94" width="5" height="26" fill={traits.casualAccent} opacity="0.9" />
              <circle cx="60" cy="101" r="1.2" fill="#1E293B" />
              <circle cx="60" cy="109" r="1.2" fill="#1E293B" />
            </g>
          )}

          {traits.role === 'worker' && (
            <g>
              <path
                d="M 12 120 C 16 91, 33 83, 60 83 C 87 83, 104 91, 108 120 Z"
                fill="#1E3A8A"
                stroke="#1E293B"
                strokeWidth="1.6"
              />
              <path d="M 48 83 L 60 97 L 72 83 Z" fill="#E2E8F0" stroke="#1E293B" strokeWidth="1.1" />
              {/* High-vis vest panels */}
              <path d="M 24 91 L 47 84 L 47 120 L 18 120 Z" fill="#FACC15" stroke="#1E293B" strokeWidth="1.3" />
              <path d="M 96 91 L 73 84 L 73 120 L 102 120 Z" fill="#FACC15" stroke="#1E293B" strokeWidth="1.3" />
              {/* Reflective strips */}
              <rect x="20" y="104" width="26" height="4.5" fill="#F8FAFC" opacity="0.92" />
              <rect x="74" y="104" width="26" height="4.5" fill="#F8FAFC" opacity="0.92" />
              {/* Chest pocket + wrench/pen accent */}
              <rect x="77" y="93" width="12" height="9" rx="1.5" fill="#EAB308" stroke="#1E293B" strokeWidth="1" />
              <line x1="81" y1="89" x2="81" y2="96" stroke="#1E293B" strokeWidth="1.6" strokeLinecap="round" />
            </g>
          )}

          {(traits.role === 'politician' ||
            traits.role === 'rival' ||
            traits.role === 'bank' ||
            traits.role === 'ally' ||
            traits.role === 'spouse' ||
            traits.role === 'president') && (
            <g>
              <path
                d="M 12 120 C 16 91, 33 83, 60 83 C 87 83, 104 91, 108 120 Z"
                fill={`url(#suit_${uid})`}
                stroke="#1E293B"
                strokeWidth="1.6"
              />
              {/* Crisp shirt V */}
              <path
                d="M 46 83 L 60 112 L 74 83 Z"
                fill="#FAFAF9"
                stroke="#CBD5E1"
                strokeWidth="1"
              />
              {/* Suit lapels */}
              <path
                d="M 46 83 L 55 110 L 44 114 L 37 94 Z"
                fill={traits.suitShade}
                stroke="#0F172A"
                strokeWidth="1.1"
              />
              <path
                d="M 74 83 L 65 110 L 76 114 L 83 94 Z"
                fill={traits.suitShade}
                stroke="#0F172A"
                strokeWidth="1.1"
              />
              {/* Silk tie (or subtle pendant for female modest/comfortable) */}
              {traits.gender === 'female' &&
              (traits.role === 'ally' || traits.role === 'spouse') &&
              traits.wealthTier !== 'Tycoon' ? (
                <path
                  d="M 48 86 Q 60 97 72 86"
                  fill="none"
                  stroke="#FACC15"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              ) : (
                <g>
                  <polygon points="56,84 64,84 62,90 58,90" fill={traits.tieColor} stroke="#0F172A" strokeWidth="0.9" />
                  <polygon points="58,90 62,90 63.5,113 60,118 56.5,113" fill={traits.tieColor} stroke="#0F172A" strokeWidth="0.9" />
                </g>
              )}

              {/* Pocket square */}
              {(traits.role === 'politician' ||
                traits.role === 'president' ||
                traits.role === 'bank' ||
                traits.wealthTier === 'Wealthy' ||
                traits.wealthTier === 'Tycoon') && (
                <polygon
                  points="76,108 84,103 88,109 77,111"
                  fill={traits.role === 'president' || traits.wealthTier === 'Tycoon' ? '#FACC15' : traits.tieColor}
                  stroke="#0F172A"
                  strokeWidth="0.8"
                />
              )}

              {/* Party lapel pin */}
              {(traits.role === 'politician' || traits.role === 'rival') && (
                <circle
                  cx="42"
                  cy="99"
                  r="3.4"
                  fill={traits.partyColor}
                  stroke="#FACC15"
                  strokeWidth="1.2"
                />
              )}

              {/* Bank gold P emblem */}
              {traits.role === 'bank' && (
                <g>
                  <circle cx="42" cy="99" r="4.2" fill={`url(#gold_${uid})`} stroke="#0F172A" strokeWidth="1" />
                  <text x="42" y="101.6" textAnchor="middle" fontSize="6.5" fontWeight="900" fill="#0F172A">
                    P
                  </text>
                </g>
              )}

              {/* Tycoon gold trim & watch/chain */}
              {(traits.role === 'ally' || traits.role === 'spouse') &&
                (traits.wealthTier === 'Tycoon' || traits.wealthTier === 'Wealthy') && (
                  <path
                    d="M 48 86 Q 60 95 72 86"
                    fill="none"
                    stroke={`url(#gold_${uid})`}
                    strokeWidth="2.1"
                    strokeLinecap="round"
                  />
                )}

              {/* Presidential Golden Sash & Crest */}
              {traits.role === 'president' && (
                <g>
                  <path
                    d="M 80 85 L 94 88 L 43 120 L 25 120 Z"
                    fill={`url(#gold_${uid})`}
                    stroke="#713F12"
                    strokeWidth="1.2"
                  />
                  <circle cx="62" cy="106" r="6" fill="#15803D" stroke="#FEF08A" strokeWidth="1.4" />
                  <polygon
                    points="62,101.5 63.3,104.5 66.5,104.8 64,106.8 64.7,110 62,108.3 59.3,110 60,106.8 57.5,104.8 60.7,104.5"
                    fill="#FACC15"
                  />
                </g>
              )}
            </g>
          )}

          {traits.role === 'judge' && (
            <g>
              <path
                d="M 12 120 C 16 91, 33 83, 60 83 C 87 83, 104 91, 108 120 Z"
                fill={`url(#robe_${uid})`}
                stroke="#020617"
                strokeWidth="1.6"
              />
              {/* Draped robe folds */}
              <path d="M 33 88 Q 37 104 34 120" fill="none" stroke="#334155" strokeWidth="1.5" />
              <path d="M 87 88 Q 83 104 86 120" fill="none" stroke="#334155" strokeWidth="1.5" />
              {/* Judicial white collar & twin bands */}
              <path d="M 48 83 L 60 95 L 72 83 Z" fill="#FAFAF9" stroke="#CBD5E1" strokeWidth="1" />
              <rect x="54.5" y="86" width="4.5" height="17" rx="1.2" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="0.9" />
              <rect x="61" y="86" width="4.5" height="17" rx="1.2" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="0.9" />
              {/* Gold judicial scales pin */}
              <circle cx="79" cy="102" r="5" fill={`url(#gold_${uid})`} stroke="#451A03" strokeWidth="1" />
              <path d="M 76 102 H 82 M 79 99 V 105" stroke="#451A03" strokeWidth="1.2" strokeLinecap="round" />
            </g>
          )}

          {traits.role === 'sheriff' && (
            <g>
              <path
                d="M 12 120 C 16 91, 33 83, 60 83 C 87 83, 104 91, 108 120 Z"
                fill="#166534"
                stroke="#052E16"
                strokeWidth="1.6"
              />
              <path d="M 47 83 L 60 97 L 73 83 Z" fill="#1E293B" />
              <polygon points="58,86 62,86 63,112 60,117 57,112" fill="#0F172A" />
              {/* Gold Epaulettes */}
              <rect x="20" y="87" width="16" height="5.5" rx="2" fill="#052E16" stroke="#FACC15" strokeWidth="1.3" />
              <rect x="84" y="87" width="16" height="5.5" rx="2" fill="#052E16" stroke="#FACC15" strokeWidth="1.3" />
              {/* Sheriff 6-point star badge */}
              <polygon
                points="41,97 43.2,101.2 47.8,101.5 44.3,104.5 45.4,109 41,106.5 36.6,109 37.7,104.5 34.2,101.5 38.8,101.2"
                fill={`url(#gold_${uid})`}
                stroke="#451A03"
                strokeWidth="1"
              />
              {/* Clipboard hint */}
              <rect x="75" y="99" width="17" height="19" rx="2" fill="#FAFAF9" stroke="#78350F" strokeWidth="1.3" transform="rotate(6 83 108)" />
              <line x1="78" y1="105" x2="88" y2="106" stroke="#64748B" strokeWidth="1.2" />
              <line x1="78" y1="110" x2="87" y2="111" stroke="#64748B" strokeWidth="1.2" />
            </g>
          )}

          {(isPolice || isMilitary) && (
            <g>
              <path
                d="M 12 120 C 16 91, 33 83, 60 83 C 87 83, 104 91, 108 120 Z"
                fill={isPolice ? `url(#police_${uid})` : `url(#military_${uid})`}
                stroke="#0F172A"
                strokeWidth="1.6"
              />
              {/* Shirt Collar & Tie */}
              <path
                d="M 47 83 L 60 107 L 73 83 Z"
                fill={isPolice ? '#EFF6FF' : '#D9F99D'}
                stroke="#1E293B"
                strokeWidth="1.1"
              />
              <polygon
                points="56.5,84 63.5,84 62,90 58,90"
                fill={isPolice ? '#1E3A8A' : '#14532D'}
                stroke="#0F172A"
                strokeWidth="0.9"
              />
              <polygon
                points="58,90 62,90 63.2,113 60,118 56.8,113"
                fill={isPolice ? '#172554' : '#14532D'}
                stroke="#0F172A"
                strokeWidth="0.9"
              />
              {/* Tunic pockets & brass buttons */}
              <rect
                x="30"
                y="102"
                width="18"
                height="13"
                rx="2"
                fill="none"
                stroke={isPolice ? '#1E40AF' : '#365314'}
                strokeWidth="1.2"
              />
              <rect
                x="72"
                y="102"
                width="18"
                height="13"
                rx="2"
                fill="none"
                stroke={isPolice ? '#1E40AF' : '#365314'}
                strokeWidth="1.2"
              />

              {/* Shoulder Epaulettes + Dynamic Rank Insignia */}
              {[
                { x: 18, dir: 1 },
                { x: 83, dir: -1 },
              ].map((ep) => (
                <g key={ep.x}>
                  <rect
                    x={ep.x}
                    y="87"
                    width="19"
                    height="6.5"
                    rx="2"
                    fill={isPolice ? '#172554' : '#1A2E05'}
                    stroke={`url(#gold_${uid})`}
                    strokeWidth="1.2"
                  />
                  {/* Pips / Stars on Epaulette */}
                  {rankSpec && rankSpec.pips > 0 && (
                    <g fill="#FACC15">
                      {Array.from({ length: Math.min(3, rankSpec.pips) }).map((_, idx) => (
                        <circle
                          key={idx}
                          cx={ep.x + 5 + idx * 4.5}
                          cy="90.2"
                          r="1.4"
                        />
                      ))}
                    </g>
                  )}
                  {/* Crossed swords/crown indicator for senior command */}
                  {rankSpec && rankSpec.hasCrossedSwords && (
                    <line
                      x1={ep.x + 3}
                      y1="90.2"
                      x2={ep.x + 16}
                      y2="90.2"
                      stroke="#FACC15"
                      strokeWidth="1.6"
                      strokeDasharray="2 1.5"
                    />
                  )}
                </g>
              ))}

              {/* Sleeve / Shoulder Chevrons for Enlisted/NCO */}
              {rankSpec && rankSpec.chevrons > 0 && (
                <g stroke="#FACC15" strokeWidth="1.8" fill="none" strokeLinecap="round">
                  {Array.from({ length: Math.min(3, rankSpec.chevrons) }).map((_, i) => (
                    <g key={i}>
                      <polyline points={`21,${98 + i * 3.8} 25,${100.5 + i * 3.8} 29,${98 + i * 3.8}`} />
                      <polyline points={`91,${98 + i * 3.8} 95,${100.5 + i * 3.8} 99,${98 + i * 3.8}`} />
                    </g>
                  ))}
                </g>
              )}

              {/* Specialist Chest Wings & Badges */}
              {hasPilotWings && (
                <g>
                  <path
                    d="M 27 97 L 36.5 95.5 L 39 92.5 L 41.5 95.5 L 51 97 L 43 100 H 35 Z"
                    fill={`url(#gold_${uid})`}
                    stroke="#1E293B"
                    strokeWidth="0.9"
                    strokeLinejoin="round"
                  />
                  <circle cx="39" cy="97" r="1.6" fill="#15803D" />
                </g>
              )}
              {hasJumpWings && (
                <path
                  d="M 29 106 L 36.5 104.5 L 39 102 L 41.5 104.5 L 49 106 L 42 108.5 H 36 Z"
                  fill="#F8FAFC"
                  stroke="#1E293B"
                  strokeWidth="0.9"
                  strokeLinejoin="round"
                />
              )}
              {hasDetectiveShield && (
                <path
                  d="M 39 95 L 45 97.5 V 102.5 C 45 106, 42 108.5, 39 109.5 C 36 108.5, 33 106, 33 102.5 V 97.5 Z"
                  fill={`url(#gold_${uid})`}
                  stroke="#1E293B"
                  strokeWidth="1"
                />
              )}

              {/* Right Chest Medal Ribbons & Command Star */}
              {hasCommandMedal && (
                <g>
                  <rect x="73" y="95.5" width="16" height="4.5" rx="1" fill="#FACC15" stroke="#0F172A" strokeWidth="0.9" />
                  <rect x="78" y="95.5" width="6" height="4.5" fill="#15803D" />
                  <rect x="85" y="95.5" width="4" height="4.5" fill="#DC2626" />
                </g>
              )}
              {hasPscStar && (
                <polygon
                  points="81,102 82.5,105.2 86,105.6 83.4,108 84.1,111.5 81,109.6 77.9,111.5 78.6,108 76,105.6 79.5,105.2"
                  fill={`url(#gold_${uid})`}
                  stroke="#0F172A"
                  strokeWidth="0.8"
                />
              )}
              {hasTechGear && (
                <circle cx="75" cy="107" r="3" fill="#D97706" stroke="#FEF08A" strokeWidth="1" />
              )}
              {hasPolicePin && (
                <circle cx="81" cy="106.5" r="3.2" fill="#38BDF8" stroke="#0F172A" strokeWidth="1" />
              )}
            </g>
          )}
        </g>

        {/* 4. EARS & EARRINGS */}
        <g>
          <ellipse cx="35.5" cy="54" rx="4.2" ry="6.6" fill={traits.skin.mid} stroke={traits.skin.shadow} strokeWidth="1.2" />
          <path d="M 35 51 Q 33.5 54 35.5 57" fill="none" stroke={traits.skin.shadow} strokeWidth="1.1" />
          <ellipse cx="84.5" cy="54" rx="4.2" ry="6.6" fill={traits.skin.mid} stroke={traits.skin.shadow} strokeWidth="1.2" />
          <path d="M 85 51 Q 86.5 54 84.5 57" fill="none" stroke={traits.skin.shadow} strokeWidth="1.1" />
          {traits.gender === 'female' && traits.hasEarrings && (
            <g fill={`url(#gold_${uid})`} stroke="#713F12" strokeWidth="0.7">
              <circle cx="34.5" cy="61" r="2.1" />
              <circle cx="85.5" cy="61" r="2.1" />
            </g>
          )}
        </g>

        {/* 5. SCULPTED HEAD CONTOUR & SKIN SHADING */}
        <g fill={`url(#skin_${uid})`} stroke={traits.skin.shadow} strokeWidth="1.4">
          <HeadPaths shape={traits.faceShape} />
        </g>

        {/* Cheek & Forehead Highlights */}
        <ellipse cx="44" cy="60" rx="5.5" ry="3.2" fill={traits.skin.cheek} opacity={traits.gender === 'female' ? '0.36' : '0.26'} />
        <ellipse cx="76" cy="60" rx="5.5" ry="3.2" fill={traits.skin.cheek} opacity={traits.gender === 'female' ? '0.36' : '0.26'} />
        <ellipse cx="60" cy="34" rx="11" ry="4.5" fill="#FFFFFF" opacity="0.08" />

        {/* 6. FACIAL HAIR (STRICTLY MALE ONLY) */}
        {traits.gender === 'male' && traits.facialHair === 'trimmed_beard' && (
          <g fill={`url(#hair_${uid})`} opacity="0.92">
            <path d="M 37 58 C 38 71, 47 81, 60 82 C 73 81, 82 71, 83 58 C 81 66, 75 71, 67 72 C 63 70, 57 70, 53 72 C 45 71, 39 66, 37 58 Z" />
            <path d="M 50 67 Q 60 64 70 67 Q 65 69.5 60 68.5 Q 55 69.5 50 67 Z" />
          </g>
        )}
        {traits.gender === 'male' && traits.facialHair === 'goatee' && (
          <g fill={`url(#hair_${uid})`} opacity="0.92">
            <path d="M 52 74 C 52 80, 56 83, 60 83 C 64 83, 68 80, 68 74 Q 60 76 52 74 Z" />
            <path d="M 50 67 Q 60 64.2 70 67 Q 65 69 60 68.2 Q 55 69 50 67 Z" />
          </g>
        )}
        {traits.gender === 'male' && traits.facialHair === 'neat_mustache' && (
          <path
            d="M 49 67.5 Q 60 63.8 71 67.5 Q 65 69.2 60 68.2 Q 55 69.2 49 67.5 Z"
            fill={`url(#hair_${uid})`}
          />
        )}

        {/* 7. SCULPTED NOSE */}
        <g>
          <path d="M 60 47 L 58.5 61" stroke="#FFFFFF" strokeWidth="1.4" opacity="0.22" strokeLinecap="round" />
          <path d="M 62 49 L 63.5 60.5" stroke={traits.skin.shadow} strokeWidth="1.3" opacity="0.5" strokeLinecap="round" />
          <path
            d="M 54.5 62.5 Q 60 66 65.5 62.5"
            fill="none"
            stroke={traits.skin.shadow}
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </g>

        {/* 8. LAYERED ANATOMICAL EYES (Sclera + Iris + Pupil + Catchlight + Eyelids) */}
        {[47.5, 72.5].map((ex, idx) => {
          const isAngryOrStern = traits.mood === 'angry' || traits.mood === 'stern';
          const eyeSquintY = isAngryOrStern ? 48.8 : 47.4;
          return (
            <g key={ex}>
              {/* Subtle eye socket */}
              <ellipse cx={ex} cy="50.5" rx="6.6" ry="4.4" fill={traits.skin.shadow} opacity="0.18" />
              {/* Sclera */}
              <path
                d={`M ${ex - 6} 50.5 Q ${ex} ${eyeSquintY - 1.8} ${ex + 6} 50.5 Q ${ex} 54.4 ${ex - 6} 50.5 Z`}
                fill="#FAF9F6"
              />
              {/* Iris */}
              <circle cx={ex} cy="50.6" r="3.1" fill={traits.irisColor} />
              {/* Pupil */}
              <circle cx={ex} cy="50.6" r="1.55" fill="#09090B" />
              {/* Specular Catchlights */}
              <circle cx={ex + 1.1} cy="49.5" r="0.95" fill="#FFFFFF" />
              <circle cx={ex - 1.0} cy="51.4" r="0.45" fill="#FFFFFF" opacity="0.7" />
              {/* Upper Eyelid Line & Female Lashes */}
              <path
                d={`M ${ex - 6.3} 50.4 Q ${ex} ${eyeSquintY - 2.3} ${ex + 6.3} 50.4`}
                fill="none"
                stroke="#18181B"
                strokeWidth={traits.gender === 'female' ? '1.9' : '1.5'}
                strokeLinecap="round"
              />
              {traits.gender === 'female' && (
                <g stroke="#18181B" strokeWidth="1.2" strokeLinecap="round">
                  <line x1={ex - 6.1} y1="49.7" x2={ex - 7.8} y2="48.1" />
                  <line x1={ex + 6.1} y1="49.7" x2={ex + 7.8} y2="48.1" />
                </g>
              )}
              {idx === 0 && isAngryOrStern && (
                <path d="M 58.2 42 L 58.8 46 M 61.8 42 L 61.2 46" stroke={traits.skin.shadow} strokeWidth="1.1" strokeLinecap="round" />
              )}
            </g>
          );
        })}

        {/* 9. DYNAMIC MOOD EYEBROWS (SOFTER ARCH FOR FEMALES) */}
        <g
          fill="none"
          stroke={traits.hairPalette.shadow}
          strokeWidth={traits.gender === 'female' ? '1.55' : '2.25'}
          strokeLinecap="round"
        >
          {traits.mood === 'neutral' && (
            <>
              <path d="M 41 44.5 Q 47.5 42 54 44" />
              <path d="M 66 44 Q 72.5 42 79 44.5" />
            </>
          )}
          {traits.mood === 'happy' && (
            <>
              <path d="M 41 43.2 Q 47.5 39.8 54 42.8" />
              <path d="M 66 42.8 Q 72.5 39.8 79 43.2" />
            </>
          )}
          {traits.mood === 'angry' && (
            <>
              <path d="M 41 41.5 L 54.5 46" />
              <path d="M 79 41.5 L 65.5 46" />
            </>
          )}
          {traits.mood === 'smug' && (
            <>
              <path d="M 41 44.8 Q 47.5 43.5 54 44.5" />
              <path d="M 66 42.2 Q 72.5 38.6 79 42.5" />
            </>
          )}
          {traits.mood === 'worried' && (
            <>
              <path d="M 41 45.5 Q 47.5 43.8 54 41.2" />
              <path d="M 66 41.2 Q 72.5 43.8 79 45.5" />
            </>
          )}
          {traits.mood === 'stern' && (
            <>
              <path d="M 41 44 L 54.5 44.8" />
              <path d="M 65.5 44.8 L 79 44" />
            </>
          )}
        </g>

        {/* 10. DYNAMIC MOOD MOUTH */}
        <g>
          {traits.mood === 'neutral' && (
            <>
              <path
                d="M 51 70.5 Q 60 73.8 69 70.5"
                fill="none"
                stroke={traits.skin.lipUpper}
                strokeWidth="2"
                strokeLinecap="round"
              />
              <path d="M 55 73.8 Q 60 75 65 73.8" fill="none" stroke={traits.skin.lipLower} strokeWidth="1.2" opacity="0.65" strokeLinecap="round" />
            </>
          )}
          {traits.mood === 'happy' && (
            <>
              <path
                d="M 49.5 69.2 Q 60 77.8 70.5 69.2 Q 60 71.2 49.5 69.2 Z"
                fill="#FFFDF9"
                stroke={traits.skin.lipUpper}
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <path d="M 54 74.8 Q 60 76.8 66 74.8" fill="none" stroke={traits.skin.lipLower} strokeWidth="1.2" opacity="0.7" strokeLinecap="round" />
            </>
          )}
          {traits.mood === 'angry' && (
            <>
              <path
                d="M 50 73.2 Q 60 68.5 70 73.2"
                fill="none"
                stroke={traits.skin.lipUpper}
                strokeWidth="2.1"
                strokeLinecap="round"
              />
              <path d="M 55.5 74.6 Q 60 73.6 64.5 74.6" fill="none" stroke={traits.skin.shadow} strokeWidth="1.1" strokeLinecap="round" />
            </>
          )}
          {traits.mood === 'smug' && (
            <path
              d="M 51 71.2 Q 62 74.5 71 67.8"
              fill="none"
              stroke={traits.skin.lipUpper}
              strokeWidth="2"
              strokeLinecap="round"
            />
          )}
          {traits.mood === 'worried' && (
            <path
              d="M 51 72.8 Q 60 69.4 69 72.8"
              fill="none"
              stroke={traits.skin.lipUpper}
              strokeWidth="1.9"
              strokeLinecap="round"
            />
          )}
          {traits.mood === 'stern' && (
            <>
              <path
                d="M 50.5 71.2 Q 60 70.3 69.5 71.2"
                fill="none"
                stroke={traits.skin.lipUpper}
                strokeWidth="2.1"
                strokeLinecap="round"
              />
              <path d="M 55 73.6 Q 60 74.4 65 73.6" fill="none" stroke={traits.skin.shadow} strokeWidth="1.1" opacity="0.6" strokeLinecap="round" />
            </>
          )}
        </g>

        {/* 11. FRONT HAIR & HEADGEAR */}
        {traits.showHeadgear === 'none' && (
          <g>
            {(traits.hairStyle === 'short_fade' || traits.hairStyle === 'elder_cropped') && (
              <g>
                <path
                  d="M 35.5 44 C 35 23, 46 16, 60 16 C 74 16, 85 23, 84.5 44 C 81 33, 73 29, 60 29 C 47 29, 39 33, 35.5 44 Z"
                  fill={`url(#hair_${uid})`}
                  stroke={traits.hairPalette.shadow}
                  strokeWidth="1.2"
                />
                <path d="M 46 23 Q 60 19 74 23" fill="none" stroke="#FFFFFF" strokeWidth="1.3" opacity="0.16" strokeLinecap="round" />
              </g>
            )}
            {traits.hairStyle === 'buzz_cut' && (
              <path
                d="M 36.2 43 C 36 25, 46 19, 60 19 C 74 19, 84 25, 83.8 43 C 80 33, 72 30, 60 30 C 48 30, 40 33, 36.2 43 Z"
                fill={`url(#hair_${uid})`}
                opacity="0.88"
              />
            )}
            {traits.hairStyle === 'waves' && (
              <g>
                <path
                  d="M 35.5 44 C 35 23, 46 17, 60 17 C 74 17, 85 23, 84.5 44 C 81 33, 73 29, 60 29 C 47 29, 39 33, 35.5 44 Z"
                  fill={`url(#hair_${uid})`}
                  stroke={traits.hairPalette.shadow}
                  strokeWidth="1.2"
                />
                <path d="M 43 24 Q 52 21 60 24 T 77 24" fill="none" stroke={traits.hairPalette.highlight} strokeWidth="1.3" strokeLinecap="round" />
                <path d="M 41 28 Q 51 25 60 28 T 79 28" fill="none" stroke={traits.hairPalette.highlight} strokeWidth="1.2" strokeLinecap="round" opacity="0.85" />
              </g>
            )}
            {traits.hairStyle === 'neat_part' && (
              <g>
                <path
                  d="M 35.5 44 C 35 22, 46 15, 60 15 C 75 15, 85 23, 84.5 44 C 81 34, 71 27, 50 30 C 42 31, 38 37, 35.5 44 Z"
                  fill={`url(#hair_${uid})`}
                  stroke={traits.hairPalette.shadow}
                  strokeWidth="1.2"
                />
                <path d="M 47 24 L 54 30" stroke={traits.skin.mid} strokeWidth="1.1" opacity="0.6" />
              </g>
            )}
            {traits.hairStyle === 'low_afro' && (
              <path
                d="M 36 41 C 41 30, 50 27, 60 27 C 70 27, 79 30, 84 41 C 80 29, 70 24, 60 24 C 50 24, 40 29, 36 41 Z"
                fill={`url(#hair_${uid})`}
              />
            )}
            {traits.gender === 'female' && traits.hairStyle === 'short_cut' && (
              <g>
                <path
                  d="M 35 45 C 35 22, 46 16, 60 16 C 74 16, 85 22, 85 45 C 80 34, 72 28, 60 28 C 48 28, 40 34, 35 45 Z"
                  fill={`url(#hair_${uid})`}
                  stroke={traits.hairPalette.shadow}
                  strokeWidth="1.2"
                />
                <path d="M 44 26 Q 53 20 64 23" fill="none" stroke={traits.hairPalette.highlight} strokeWidth="1.4" strokeLinecap="round" />
              </g>
            )}
            {traits.gender === 'female' && traits.hairStyle === 'cornrows' && (
              <g>
                <path
                  d="M 36 42 C 36 22, 46 16, 60 16 C 74 16, 84 22, 84 42 C 79 32, 70 28, 60 28 C 50 28, 41 32, 36 42 Z"
                  fill={`url(#hair_${uid})`}
                />
                {[44, 50, 56, 64, 70, 76].map((cx) => (
                  <path
                    key={cx}
                    d={`M ${cx} 30 Q ${cx + (cx < 60 ? -3 : 3)} 21 ${60 + (cx - 60) * 0.6} 16`}
                    fill="none"
                    stroke={traits.hairPalette.highlight}
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                ))}
              </g>
            )}
            {traits.gender === 'female' && (traits.hairStyle === 'locs' || traits.hairStyle === 'braids' || traits.hairStyle === 'bob_waves' || traits.hairStyle === 'twists') && (
              <path
                d="M 35.5 43 C 36 21, 47 16, 60 16 C 73 16, 84 21, 84.5 43 C 80 32, 71 27, 60 27 C 49 27, 40 32, 35.5 43 Z"
                fill={`url(#hair_${uid})`}
                stroke={traits.hairPalette.shadow}
                strokeWidth="1.2"
              />
            )}
            {traits.gender === 'female' && traits.hairStyle === 'afro_puff' && (
              <g>
                <path
                  d="M 36 41 C 41 30, 50 27, 60 27 C 70 27, 79 30, 84 41 C 80 29, 70 24, 60 24 C 50 24, 40 29, 36 41 Z"
                  fill={`url(#hair_${uid})`}
                />
                {/* Gold hairband at puff base */}
                <path d="M 48 25 Q 60 29 72 25" fill="none" stroke="#FACC15" strokeWidth="2.1" strokeLinecap="round" />
              </g>
            )}
            {traits.hairStyle === 'clean_shaven' && (
              <path
                d="M 46 27 Q 60 22 74 27"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.2"
                opacity="0.16"
                strokeLinecap="round"
              />
            )}
            {traits.gender === 'female' && traits.hairStyle === 'doek_headwrap' && (
              <g>
                <path
                  d="M 33 43 C 31 18, 44 10, 60 10 C 76 10, 89 18, 87 43 C 81 33, 72 30, 60 30 C 48 30, 39 33, 33 43 Z"
                  fill={traits.headwrapColor}
                  stroke="#0F172A"
                  strokeWidth="1.4"
                />
                {/* Pleat folds & decorative knot */}
                <path d="M 37 28 Q 60 20 83 28" fill="none" stroke={traits.headwrapTrim} strokeWidth="2.1" />
                <path d="M 40 34 Q 60 26 80 34" fill="none" stroke="#0F172A" strokeWidth="1" opacity="0.35" />
                <ellipse cx="60" cy="20" rx="8.5" ry="5.5" fill={traits.headwrapColor} stroke={traits.headwrapTrim} strokeWidth="1.3" />
              </g>
            )}
          </g>
        )}

        {/* Police Peaked Cap */}
        {traits.showHeadgear === 'police_cap' && (
          <g>
            {/* Side hairline under cap */}
            <path d="M 36 37 V 44 M 84 37 V 44" stroke={traits.hairPalette.base} strokeWidth="2.6" strokeLinecap="round" />
            <path
              d="M 31 31 C 33 11, 87 11, 89 31 Z"
              fill="#1E3A8A"
              stroke="#0F172A"
              strokeWidth="1.5"
            />
            <rect x="33" y="28.5" width="54" height="5.5" rx="1.5" fill={`url(#gold_${uid})`} stroke="#0F172A" strokeWidth="1.2" />
            <path d="M 33 34 Q 60 41 87 34 Q 60 35.5 33 34 Z" fill="#0F172A" />
            {/* Cap Badge Crest */}
            <circle cx="60" cy="21" r="4.8" fill={`url(#gold_${uid})`} stroke="#0F172A" strokeWidth="1.1" />
            <polygon points="60,17.8 61.1,20 63.5,20.3 61.7,22 62.2,24.3 60,23 57.8,24.3 58.3,22 56.5,20.3 58.9,20" fill="#1E3A8A" />
          </g>
        )}

        {/* Military Beret (Forest Green or Crimson Commando) */}
        {(traits.showHeadgear === 'military_beret' || traits.showHeadgear === 'commando_beret') && (
          <g>
            <path d="M 36 37 V 44 M 84 37 V 44" stroke={traits.hairPalette.base} strokeWidth="2.6" strokeLinecap="round" />
            <path
              d="M 33 33 C 31 15, 58 9, 86 19 C 92 22, 89 31, 84 33 Z"
              fill={traits.showHeadgear === 'commando_beret' ? '#991B1B' : '#14532D'}
              stroke="#0F172A"
              strokeWidth="1.5"
            />
            <path d="M 34 32.5 Q 60 30 85 32.5" fill="none" stroke="#0F172A" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M 34 32.5 Q 60 30 85 32.5" fill="none" stroke="#FACC15" strokeWidth="1.2" strokeLinecap="round" />
            {/* Beret Flash Crest */}
            <polygon
              points="46,19 52,21 50,27 44,25"
              fill={`url(#gold_${uid})`}
              stroke="#0F172A"
              strokeWidth="1"
            />
          </g>
        )}

        {/* Sheriff Enforcement Cap */}
        {traits.showHeadgear === 'sheriff_cap' && (
          <g>
            <path d="M 32 32 C 35 13, 85 13, 88 32 Z" fill="#0F172A" stroke="#020617" strokeWidth="1.5" />
            <rect x="33" y="29" width="54" height="5" rx="2" fill="#1E293B" stroke="#FACC15" strokeWidth="1" />
            <path d="M 34 34 Q 60 40 86 34 Z" fill="#020617" />
            <circle cx="60" cy="22" r="4.3" fill={`url(#gold_${uid})`} stroke="#0F172A" strokeWidth="1" />
          </g>
        )}

        {/* Safety Hard Hat (Worker) */}
        {traits.showHeadgear === 'hard_hat' && (
          <g>
            <path d="M 33 34 C 34 14, 86 14, 87 34 Z" fill="#FACC15" stroke="#713F12" strokeWidth="1.4" />
            <rect x="55" y="16" width="10" height="17" rx="3" fill="#FEF08A" opacity="0.65" />
            <rect x="28" y="32" width="64" height="5" rx="2.5" fill="#EAB308" stroke="#713F12" strokeWidth="1.2" />
          </g>
        )}

        {/* 12. EYEWEAR */}
        {traits.eyewear === 'gold_rim' && (
          <g fill="#FFFFFF" fillOpacity="0.12" stroke="#D97706" strokeWidth="1.5">
            <rect x="40.5" y="46.5" width="14" height="8.5" rx="3" />
            <rect x="65.5" y="46.5" width="14" height="8.5" rx="3" />
            <line x1="54.5" y1="50" x2="65.5" y2="50" />
          </g>
        )}
        {traits.eyewear === 'tortoise' && (
          <g fill="#FFFFFF" fillOpacity="0.1" stroke="#78350F" strokeWidth="1.8">
            <rect x="40" y="46" width="14.5" height="9" rx="2.5" />
            <rect x="65.5" y="46" width="14.5" height="9" rx="2.5" />
            <line x1="54.5" y1="49.5" x2="65.5" y2="49.5" />
          </g>
        )}
        {traits.eyewear === 'shades' && (
          <g>
            <rect x="39.5" y="46" width="15.5" height="9.5" rx="3.2" fill="#0F172A" stroke="#FACC15" strokeWidth="1.1" />
            <rect x="65" y="46" width="15.5" height="9.5" rx="3.2" fill="#0F172A" stroke="#FACC15" strokeWidth="1.1" />
            <line x1="55" y1="49.5" x2="65" y2="49.5" stroke="#FACC15" strokeWidth="1.2" />
            <line x1="42" y1="48" x2="46" y2="53" stroke="#FFFFFF" strokeWidth="1.2" opacity="0.4" strokeLinecap="round" />
            <line x1="67.5" y1="48" x2="71.5" y2="53" stroke="#FFFFFF" strokeWidth="1.2" opacity="0.4" strokeLinecap="round" />
          </g>
        )}
      </svg>
    </div>
  );
};
