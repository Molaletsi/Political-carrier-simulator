import React, { useState } from 'react';
import { CUSTOM_PARTY_COLORS, PARTIES } from '../game/constants';
import { FORCE_BADGE_SPECS, getUniformInsigniaSpec } from '../game/engine';
import type {
  CustomPartyConfig,
  ForceBadgeId,
  ForceBranch,
  ForceCareerState,
  OfficeId,
  PartyId,
  RouteType,
} from '../types/game';
import {
  Briefcase,
  Crown,
  Flame,
  Landmark,
  Megaphone,
  ShieldAlert,
  User,
  Vote,
} from 'lucide-react';

const ASSET_PATHS = {
  youthVdc: '/src/assets/images/portrait_youth_vdc_1797592901735.jpg',
  mpMinister: '/src/assets/images/portrait_mp_minister_1797592901653.jpg',
  oppositionLeader: '/src/assets/images/portrait_opposition_leader_1797592901575.jpg',
  president: '/src/assets/images/portrait_president_1797592901545.jpg',
  presidentCrown: '/src/assets/images/badge_president_crown_1797592903691.jpg',
  electionBallot: '/src/assets/images/action_election_ballot_1797592904160.jpg',
};

export function getPortraitUrl(
  office: OfficeId,
  route: RouteType,
  age: number
): string {
  if (office === 6) return ASSET_PATHS.president;
  if (route === 'opposition' && office >= 2) return ASSET_PATHS.oppositionLeader;
  if (office >= 3 || age >= 32) return ASSET_PATHS.mpMinister;
  return ASSET_PATHS.youthVdc;
}

export const PartyEmblemIcon: React.FC<{
  partyId: PartyId;
  customParty?: CustomPartyConfig | null;
  className?: string;
}> = ({ partyId, customParty, className = 'h-4 w-4' }) => {
  const fill =
    partyId === 'CUSTOM'
      ? customParty
        ? CUSTOM_PARTY_COLORS[customParty.color].hex
        : '#0D9488'
      : PARTIES[partyId].colorHex;

  if (partyId === 'BDP') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path
          d="M12 2L20 6V12C20 17 16.5 20.5 12 22C7.5 20.5 4 17 4 12V6L12 2Z"
          fill={fill}
          stroke="#1E293B"
          strokeWidth="1.8"
        />
        <circle cx="12" cy="11.5" r="3.2" fill="#FACC15" stroke="#1E293B" strokeWidth="1.4" />
      </svg>
    );
  }

  if (partyId === 'BNF') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <circle cx="12" cy="12" r="9.5" fill={fill} stroke="#1E293B" strokeWidth="1.8" />
        <path
          d="M12 6C14 8.5 15 10.5 12 13.5C9 10.5 10 8.5 12 6ZM9 15H15V18H9V15Z"
          fill="#FEF08A"
          stroke="#1E293B"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (partyId === 'BCP') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="5" fill={fill} stroke="#1E293B" strokeWidth="1.8" />
        <path
          d="M7 8.5C9.5 8.5 11 9.5 12 10.5C13 9.5 14.5 8.5 17 8.5V16C14.5 16 13 16.8 12 17.5C11 16.8 9.5 16 7 16V8.5Z"
          fill="#FFFFFF"
          stroke="#1E293B"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (partyId === 'AP') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <polygon
          points="12,2.5 21.5,12 12,21.5 2.5,12"
          fill={fill}
          stroke="#1E293B"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <polygon
          points="12,7 15.5,14 12,12.5 8.5,14"
          fill="#FACC15"
          stroke="#1E293B"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (partyId === 'CUSTOM') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <circle cx="12" cy="12" r="9.5" fill={fill} stroke="#1E293B" strokeWidth="1.8" />
        <polygon
          points="12,6 13.8,10.2 18.2,10.6 14.8,13.5 15.8,17.8 12,15.4 8.2,17.8 9.2,13.5 5.8,10.6 10.2,10.2"
          fill="#FFFFFF"
          stroke="#1E293B"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" fill="#64748B" stroke="#1E293B" strokeWidth="1.8" />
      <line x1="7" y1="12" x2="17" y2="12" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
      <circle cx="12" cy="12" r="2.2" fill="#FACC15" stroke="#1E293B" strokeWidth="1.2" />
    </svg>
  );
};

export const PartyBadge: React.FC<{
  partyId: PartyId;
  customParty?: CustomPartyConfig | null;
  size?: 'sm' | 'md';
  showFull?: boolean;
}> = ({ partyId, customParty, size = 'sm', showFull = false }) => {
  const shortLabel =
    partyId === 'CUSTOM'
      ? customParty?.shortCode ?? 'NEW'
      : PARTIES[partyId].shortName;
  const fullLabel =
    partyId === 'CUSTOM'
      ? customParty?.name ?? 'Breakaway'
      : PARTIES[partyId].fullName;
  const hex =
    partyId === 'CUSTOM'
      ? customParty
        ? CUSTOM_PARTY_COLORS[customParty.color].hex
        : '#0D9488'
      : PARTIES[partyId].colorHex;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border border-[#1E293B]/30 font-extrabold whitespace-nowrap ${
        size === 'md' ? 'px-2 py-0.5 text-[11px]' : 'px-1.5 py-0 text-[10px]'
      }`}
      style={{ backgroundColor: `${hex}22`, color: '#1E293B' }}
      title={fullLabel}
    >
      <PartyEmblemIcon
        partyId={partyId}
        customParty={customParty}
        className={size === 'md' ? 'h-3.5 w-3.5 shrink-0' : 'h-3 w-3 shrink-0'}
      />
      <span>{showFull ? `${shortLabel} · ${fullLabel}` : shortLabel}</span>
    </span>
  );
};

export const ForceRankInsigniaBadge: React.FC<{
  branch: ForceBranch;
  rankIndex: number;
  className?: string;
}> = ({ branch, rankIndex, className = 'h-9 w-9' }) => {
  const spec = getUniformInsigniaSpec(branch, rankIndex);
  const bg = branch === 'police' ? '#1E3A8A' : '#3F6212';
  const rim = spec.tier === 'top_commander' || spec.tier === 'senior_command' ? '#FACC15' : '#E2E8F0';
  const accent = '#FACC15';

  return (
    <svg
      viewBox="0 0 40 40"
      className={className}
      aria-label={`${branch === 'police' ? 'Police' : 'Military'} rank insignia: ${spec.badgeLabel}`}
      data-testid={`force-rank-badge-${branch}-${rankIndex}`}
    >
      <rect x="2" y="2" width="36" height="36" rx="9" fill={bg} stroke="#1E293B" strokeWidth="2.4" />
      <rect x="4.5" y="4.5" width="31" height="31" rx="7" fill="none" stroke={rim} strokeWidth="1.2" opacity="0.6" />

      {spec.hasLaurel && (
        <path
          d="M10 29C7.5 24 8 16 12 12M30 29C32.5 24 32 16 28 12"
          stroke={accent}
          strokeWidth="2"
          strokeLinecap="round"
          fill="none"
        />
      )}

      {spec.hasCrossedSwords && (
        <g stroke="#F8FAFC" strokeWidth="2" strokeLinecap="round">
          <line x1="12" y1="29" x2="28" y2="12" />
          <line x1="28" y1="29" x2="12" y2="12" />
          <line x1="11" y1="26" x2="15" y2="30" stroke={accent} />
          <line x1="29" y1="26" x2="25" y2="30" stroke={accent} />
        </g>
      )}

      {spec.chevrons > 0 && (
        <g fill="none" stroke={accent} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          {Array.from({ length: Math.min(4, spec.chevrons) }).map((_, i) => {
            const yOffset = 15 + i * 4.2;
            return <polyline key={i} points={`11,${yOffset} 20,${yOffset + 4} 29,${yOffset}`} />;
          })}
        </g>
      )}

      {spec.bars > 0 && spec.chevrons === 0 && (
        <rect x="12" y="18" width="16" height="4.5" rx="2" fill={accent} stroke="#1E293B" strokeWidth="1.2" />
      )}

      {spec.hasCrownOrCoat && (
        <path
          d="M14 14L16.5 10L20 12.5L23.5 10L26 14V18H14V14Z"
          fill={accent}
          stroke="#1E293B"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      )}

      {spec.pips > 0 && (
        <g>
          {Array.from({ length: Math.min(3, spec.pips) }).map((_, i) => {
            const count = Math.min(3, spec.pips);
            const spacing = count === 1 ? 0 : count === 2 ? 9 : 7.5;
            const cx = 20 + (i - (count - 1) / 2) * spacing;
            const cy = spec.hasCrownOrCoat ? 24.5 : 20;
            return (
              <polygon
                key={i}
                points={`${cx},${cy - 3.6} ${cx + 1.2},${cy - 1.1} ${cx + 3.8},${cy - 0.8} ${cx + 1.8},${cy + 1.1} ${cx + 2.3},${cy + 3.7} ${cx},${cy + 2.4} ${cx - 2.3},${cy + 3.7} ${cx - 1.8},${cy + 1.1} ${cx - 3.8},${cy - 0.8} ${cx - 1.2},${cy - 1.1}`}
                fill={accent}
                stroke="#1E293B"
                strokeWidth="1"
              />
            );
          })}
        </g>
      )}
    </svg>
  );
};

export const ForceSpecialistBadgeIcon: React.FC<{
  badgeId: ForceBadgeId;
  className?: string;
}> = ({ badgeId, className = 'h-6 w-6' }) => {
  const spec = FORCE_BADGE_SPECS[badgeId];
  const isPol = spec?.branch === 'police';
  const bg = isPol ? '#EFF6FF' : '#ECFCCB';
  const rim = isPol ? '#1E3A8A' : '#3F6212';

  if (badgeId === 'pilot_wings') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-label={spec.name} data-testid={`force-specialist-badge-${badgeId}`}>
        <title>{spec.name}</title>
        <rect x="2" y="2" width="32" height="32" rx="8" fill="#1E293B" stroke="#FACC15" strokeWidth="2" />
        <path d="M5 17L15 15L18 11L21 15L31 17L25 22L21 20L18 25L15 20L11 22Z" fill="#FACC15" stroke="#FFFBEB" strokeWidth="1" strokeLinejoin="round" />
        <circle cx="18" cy="17.5" r="2.2" fill="#15803D" stroke="#FFFBEB" strokeWidth="0.9" />
      </svg>
    );
  }

  if (badgeId === 'jump_wings') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-label={spec.name} data-testid={`force-specialist-badge-${badgeId}`}>
        <title>{spec.name}</title>
        <rect x="2" y="2" width="32" height="32" rx="8" fill={bg} stroke={rim} strokeWidth="2" />
        <path d="M10 15C10 9.5 26 9.5 26 15Z" fill="#0F172A" stroke="#1E293B" strokeWidth="1.4" />
        <path d="M11 15L18 24L25 15" stroke="#475569" strokeWidth="1.2" fill="none" />
        <path d="M6 21L15 20L18 26L21 20L30 21L24 25H12Z" fill="#E2E8F0" stroke="#1E293B" strokeWidth="1.2" strokeLinejoin="round" />
      </svg>
    );
  }

  if (badgeId === 'commando_beret') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-label={spec.name} data-testid={`force-specialist-badge-${badgeId}`}>
        <title>{spec.name}</title>
        <rect x="2" y="2" width="32" height="32" rx="8" fill="#FEF2F2" stroke="#991B1B" strokeWidth="2" />
        <path d="M7 22C6 12 20 8 29 14C31 16 30 21 27 22Z" fill="#991B1B" stroke="#1E293B" strokeWidth="1.6" />
        <path d="M8 22H27" stroke="#FACC15" strokeWidth="2" />
        <polygon points="15,15 16.5,12.5 18,15 16.5,18" fill="#FACC15" />
      </svg>
    );
  }

  if (badgeId === 'technical_corps') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-label={spec.name} data-testid={`force-specialist-badge-${badgeId}`}>
        <title>{spec.name}</title>
        <rect x="2" y="2" width="32" height="32" rx="8" fill={bg} stroke={rim} strokeWidth="2" />
        <circle cx="18" cy="18" r="7.5" fill="none" stroke="#B45309" strokeWidth="3" strokeDasharray="3 2" />
        <circle cx="18" cy="18" r="4" fill="#FACC15" stroke="#1E293B" strokeWidth="1.4" />
      </svg>
    );
  }

  if (badgeId === 'psc_star') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-label={spec.name} data-testid={`force-specialist-badge-${badgeId}`}>
        <title>{spec.name}</title>
        <rect x="2" y="2" width="32" height="32" rx="8" fill="#3F6212" stroke="#FACC15" strokeWidth="2" />
        <path d="M9 25C7 20 7 13 12 10M27 25C29 20 29 13 24 10" stroke="#FACC15" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        <polygon points="18,8 20.5,14 27,14.5 22,18.8 23.5,25 18,21.5 12.5,25 14,18.8 9,14.5 15.5,14" fill="#FACC15" stroke="#1E293B" strokeWidth="1.3" />
      </svg>
    );
  }

  if (badgeId === 'detective_shield') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-label={spec.name} data-testid={`force-specialist-badge-${badgeId}`}>
        <title>{spec.name}</title>
        <rect x="2" y="2" width="32" height="32" rx="8" fill="#1E3A8A" stroke="#FACC15" strokeWidth="2" />
        <path d="M18 7L27 11V18C27 23.5 23 27.5 18 29C13 27.5 9 23.5 9 18V11Z" fill="#FACC15" stroke="#1E293B" strokeWidth="1.5" />
        <circle cx="17" cy="17" r="3.5" fill="#EFF6FF" stroke="#1E293B" strokeWidth="1.3" />
        <line x1="19.8" y1="19.8" x2="23" y2="23" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  if (badgeId === 'tactical_unit') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-label={spec.name} data-testid={`force-specialist-badge-${badgeId}`}>
        <title>{spec.name}</title>
        <rect x="2" y="2" width="32" height="32" rx="8" fill="#0F172A" stroke="#60A5FA" strokeWidth="2" />
        <polygon points="18,7 28,18 18,29 8,18" fill="#2563EB" stroke="#F8FAFC" strokeWidth="1.4" />
        <polygon points="19,10 14,19 18,19 17,26 22,17 18,17" fill="#FACC15" />
      </svg>
    );
  }

  if (badgeId === 'traffic_wings') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-label={spec.name} data-testid={`force-specialist-badge-${badgeId}`}>
        <title>{spec.name}</title>
        <rect x="2" y="2" width="32" height="32" rx="8" fill={bg} stroke={rim} strokeWidth="2" />
        <path d="M5 17L14 15L18 12L22 15L31 17L24 21H12Z" fill="#60A5FA" stroke="#1E3A8A" strokeWidth="1.3" strokeLinejoin="round" />
        <circle cx="18" cy="18" r="3.8" fill="#FACC15" stroke="#1E293B" strokeWidth="1.2" />
      </svg>
    );
  }

  if (badgeId === 'cyber_pin') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-label={spec.name} data-testid={`force-specialist-badge-${badgeId}`}>
        <title>{spec.name}</title>
        <rect x="2" y="2" width="32" height="32" rx="8" fill="#0F172A" stroke="#38BDF8" strokeWidth="2" />
        <rect x="11" y="11" width="14" height="14" rx="2.5" fill="#0284C7" stroke="#BAE6FD" strokeWidth="1.4" />
        <circle cx="18" cy="18" r="3" fill="#FACC15" />
        <path d="M14 7V11M22 7V11M14 25V29M22 25V29M7 14H11M7 22H11M25 14H29M25 22H29" stroke="#38BDF8" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }

  // command_ribbon
  return (
    <svg viewBox="0 0 36 36" className={className} aria-label={spec.name} data-testid={`force-specialist-badge-${badgeId}`}>
      <title>{spec.name}</title>
      <rect x="2" y="2" width="32" height="32" rx="8" fill="#1E3A8A" stroke="#FACC15" strokeWidth="2" />
      <rect x="8" y="13" width="20" height="10" rx="2" fill="#FACC15" stroke="#1E293B" strokeWidth="1.4" />
      <rect x="14" y="13" width="8" height="10" fill="#15803D" />
      <polygon points="18,14.5 19,17 21.5,17.3 19.6,18.8 20.1,21.2 18,19.8 15.9,21.2 16.4,18.8 14.5,17.3 17,17" fill="#FFFFFF" />
    </svg>
  );
};

export const ForceUniformAvatar: React.FC<{
  branch: ForceBranch;
  rankIndex: number;
  earnedBadges?: ForceBadgeId[];
  ringColor?: string;
  className?: string;
}> = ({ branch, rankIndex, earnedBadges = [], ringColor = '#FACC15', className = 'h-12 w-12' }) => {
  const spec = getUniformInsigniaSpec(branch, rankIndex);
  const isPolice = branch === 'police';
  const hasCommandoBeret = !isPolice && earnedBadges.includes('commando_beret');
  const hasPilotWings = earnedBadges.includes('pilot_wings');
  const hasJumpWings = earnedBadges.includes('jump_wings');
  const hasDetectiveShield = earnedBadges.includes('detective_shield');
  const hasCommandMedal =
    earnedBadges.includes('psc_star') || earnedBadges.includes('command_ribbon');
  const hasTacticalOrCyber =
    earnedBadges.includes('tactical_unit') ||
    earnedBadges.includes('cyber_pin') ||
    earnedBadges.includes('traffic_wings') ||
    earnedBadges.includes('technical_corps');
  const tunicColor = isPolice ? '#1E3A8A' : '#3F6212';
  const tunicShade = isPolice ? '#172554' : '#365314';
  const capColor = isPolice ? '#172554' : hasCommandoBeret ? '#991B1B' : '#166534';
  const isSenior = spec.tier === 'field_officer' || spec.tier === 'senior_command' || spec.tier === 'top_commander';

  return (
    <div
      data-testid={`force-uniform-avatar-${branch}`}
      data-badges={earnedBadges.join(',')}
      style={{ borderColor: ringColor }}
      className={`overflow-hidden rounded-full border-2 bg-[#FAFAF9] shadow-md ${className}`}
      title={`${isPolice ? 'Botswana Police Service' : 'Botswana Defence Force'} · ${spec.badgeLabel}${
        earnedBadges.length > 0
          ? ` · Badges: ${earnedBadges.map((b) => FORCE_BADGE_SPECS[b]?.name ?? b).join(', ')}`
          : ''
      }`}
    >
      <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
        {/* Background Shield Backdrop */}
        <rect width="64" height="64" fill={isPolice ? '#DBEAFE' : '#ECFCCB'} />
        <circle cx="32" cy="34" r="26" fill={isPolice ? '#BFDBFE' : '#D9F99D'} opacity="0.6" />

        {/* Uniform Tunic & Shoulders */}
        <path
          d="M8 64C10 47 18 43 32 43C46 43 54 47 56 64Z"
          fill={tunicColor}
          stroke="#1E293B"
          strokeWidth="2.2"
        />
        {/* Shirt & Tie */}
        <polygon points="27,43 37,43 32,57" fill={isPolice ? '#F8FAFC' : '#D9F99D'} stroke="#1E293B" strokeWidth="1.5" />
        <polygon points="30.5,45 33.5,45 33,57 31,57" fill={tunicShade} />

        {/* Shoulder Epaulettes (grow with rank!) */}
        <rect x="11" y="46" width="10" height="4.5" rx="1.8" fill={tunicShade} stroke="#FACC15" strokeWidth="1.2" />
        <rect x="43" y="46" width="10" height="4.5" rx="1.8" fill={tunicShade} stroke="#FACC15" strokeWidth="1.2" />
        {spec.chevrons > 0 && (
          <g stroke="#FACC15" strokeWidth="1.4" fill="none">
            <polyline points="14,53 16,55 18,53" />
            {spec.chevrons >= 2 && <polyline points="14,56 16,58 18,56" />}
            <polyline points="46,53 48,55 50,53" />
            {spec.chevrons >= 2 && <polyline points="46,56 48,58 50,56" />}
          </g>
        )}
        {spec.pips > 0 && (
          <g fill="#FACC15">
            <circle cx="15" cy="48.2" r="1.2" />
            <circle cx="49" cy="48.2" r="1.2" />
            {spec.pips >= 2 && (
              <>
                <circle cx="18" cy="48.2" r="1.2" />
                <circle cx="46" cy="48.2" r="1.2" />
              </>
            )}
          </g>
        )}
        {/* Chest Medal Ribbon / Command Badge */}
        {(isSenior || hasCommandMedal) && (
          <g>
            <rect x="39" y="53" width="9" height="3.2" rx="1" fill="#FACC15" stroke="#1E293B" strokeWidth="1" />
            <rect x="39" y="53" width="3" height="3.2" fill="#15803D" />
            {hasCommandMedal && (
              <circle cx="43.5" cy="59" r="2.2" fill="#FACC15" stroke="#1E293B" strokeWidth="0.9" />
            )}
          </g>
        )}

        {/* Specialist Wings, Detective Shield & Pins */}
        {hasPilotWings && (
          <path
            d="M12 52.5L17.5 51.5L19 49.5L20.5 51.5L26 52.5L21 54.5H17Z"
            fill="#FACC15"
            stroke="#1E293B"
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
        )}
        {hasJumpWings && (
          <path
            d="M13 58L18 57L19 55.5L20 57L25 58L21 60H17Z"
            fill="#F8FAFC"
            stroke="#1E293B"
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
        )}
        {hasDetectiveShield && (
          <path
            d="M19 50.5L23.5 52V55.2C23.5 57.5 21.5 59.2 19 60C16.5 59.2 14.5 57.5 14.5 55.2V52Z"
            fill="#FACC15"
            stroke="#1E293B"
            strokeWidth="1"
          />
        )}
        {hasTacticalOrCyber && (
          <circle cx="43.5" cy="58.5" r="2" fill="#38BDF8" stroke="#1E293B" strokeWidth="0.9" />
        )}

        {/* Neck & Face */}
        <rect x="27" y="36" width="10" height="8" rx="3" fill="#8D5524" stroke="#1E293B" strokeWidth="1.6" />
        <circle cx="32" cy="28" r="11" fill="#A5693D" stroke="#1E293B" strokeWidth="2" />
        {/* Eyes & Confident Expression */}
        <circle cx="28" cy="27.5" r="1.3" fill="#1E293B" />
        <circle cx="36" cy="27.5" r="1.3" fill="#1E293B" />
        <path d="M28.5 32.5Q32 34.5 35.5 32.5" stroke="#1E293B" strokeWidth="1.6" strokeLinecap="round" fill="none" />

        {/* Headgear: Police Peaked Cap vs Military Beret (Crimson when Commando) */}
        {isPolice ? (
          <g>
            <path d="M18 19C19 10 45 10 46 19Z" fill={capColor} stroke="#1E293B" strokeWidth="2" />
            <rect x="20" y="18" width="24" height="3.5" rx="1.2" fill="#FACC15" stroke="#1E293B" strokeWidth="1.3" />
            <path d="M20 21Q32 24 44 21Z" fill="#0F172A" />
            <circle cx="32" cy="14.5" r="2.6" fill="#FACC15" stroke="#1E293B" strokeWidth="1.2" />
          </g>
        ) : (
          <g>
            <path d="M19 20C18 11 33 7 45 13C47 15 46 19 43 20Z" fill={capColor} stroke="#1E293B" strokeWidth="2" />
            <path d="M20 19H43" stroke="#FACC15" strokeWidth="2" />
            <circle cx="27" cy="14.5" r="2.4" fill="#FACC15" stroke="#1E293B" strokeWidth="1.1" />
          </g>
        )}
      </svg>
    </div>
  );
};

export const CharacterPortrait: React.FC<{
  office: OfficeId;
  route: RouteType;
  age: number;
  playerPartyId?: PartyId;
  customParty?: CustomPartyConfig | null;
  forceCareer?: ForceCareerState | null;
  className?: string;
}> = ({ office, route, age, playerPartyId, customParty, forceCareer, className = 'h-12 w-12' }) => {
  const [failed, setFailed] = useState(false);
  const src = getPortraitUrl(office, route, age);
  const ringColor = forceCareer?.active
    ? forceCareer.branch === 'police'
      ? '#60A5FA'
      : '#FACC15'
    : playerPartyId
    ? playerPartyId === 'CUSTOM'
      ? customParty
        ? CUSTOM_PARTY_COLORS[customParty.color].hex
        : '#0D9488'
      : PARTIES[playerPartyId].colorHex
    : '#FACC15';

  if (forceCareer?.active) {
    return (
      <ForceUniformAvatar
        branch={forceCareer.branch}
        rankIndex={forceCareer.rankIndex}
        earnedBadges={forceCareer.earnedBadges}
        ringColor={ringColor}
        className={className}
      />
    );
  }

  if (failed) {
    return (
      <div
        style={{ borderColor: ringColor }}
        className={`flex items-center justify-center rounded-full border-2 bg-[#166534] text-[#FACC15] ${className}`}
      >
        <User className="h-6 w-6" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt="Character Portrait"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      style={{ borderColor: ringColor }}
      className={`rounded-full border-2 bg-white object-cover shadow-md ${className}`}
    />
  );
};

export const ElectionBallotArt: React.FC<{ className?: string }> = ({
  className = 'h-10 w-10',
}) => {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div
        className={`flex items-center justify-center rounded-xl border-2 border-[#1E293B] bg-[#FACC15] text-[#1E293B] ${className}`}
      >
        <Vote className="h-5 w-5" />
      </div>
    );
  }
  return (
    <img
      src={ASSET_PATHS.electionBallot}
      alt="Election Ballot"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`rounded-xl border-2 border-[#1E293B] bg-white object-cover shadow-sm ${className}`}
    />
  );
};

export const OfficeRankBadge: React.FC<{
  officeId: OfficeId;
  className?: string;
}> = ({ officeId, className = 'h-9 w-9' }) => {
  const [crownFailed, setCrownFailed] = useState(false);

  if (officeId === 6 && !crownFailed) {
    return (
      <img
        src={ASSET_PATHS.presidentCrown}
        alt="President Rank Badge"
        referrerPolicy="no-referrer"
        onError={() => setCrownFailed(true)}
        className={`rounded-xl border-2 border-[#1E293B] bg-white object-cover shadow-sm ${className}`}
      />
    );
  }

  // Cohesive cel-shaded inline SVG rank emblems (bold charcoal outlines, emerald/gold/royal blue accents)
  if (officeId === 6) {
    return (
      <div
        className={`flex items-center justify-center rounded-xl border-2 border-[#1E293B] bg-[#FACC15] text-[#1E293B] ${className}`}
      >
        <Crown className="h-5 w-5" />
      </div>
    );
  }

  if (officeId === 5) {
    return (
      <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
        <rect x="2" y="2" width="36" height="36" rx="9" fill="#FEF08A" stroke="#1E293B" strokeWidth="2.5" />
        <path d="M12 27C9 22 9 14 14 11M28 27C31 22 31 14 26 11" stroke="#15803D" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        <polygon points="20,9 22.8,15.5 29.8,16 24.4,20.5 26,27.5 20,23.8 14,27.5 15.6,20.5 10.2,16 17.2,15.5" fill="#EAB308" stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    );
  }

  if (officeId === 4) {
    return (
      <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
        <rect x="2" y="2" width="36" height="36" rx="9" fill="#DBEAFE" stroke="#1E293B" strokeWidth="2.5" />
        <rect x="9" y="14" width="22" height="16" rx="3" fill="#EAB308" stroke="#1E293B" strokeWidth="2.2" />
        <path d="M15 14V11C15 9.8 16 9 17.2 9H22.8C24 9 25 9.8 25 11V14" stroke="#1E293B" strokeWidth="2.2" fill="none" />
        <rect x="17" y="19" width="6" height="4" rx="1" fill="#15803D" stroke="#1E293B" strokeWidth="1.5" />
      </svg>
    );
  }

  if (officeId === 3) {
    return (
      <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
        <rect x="2" y="2" width="36" height="36" rx="9" fill="#E0F2FE" stroke="#1E293B" strokeWidth="2.5" />
        <path d="M8 16L20 9L32 16H8Z" fill="#2563EB" stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
        <rect x="11" y="17" width="4" height="11" fill="#F8FAFC" stroke="#1E293B" strokeWidth="1.8" />
        <rect x="18" y="17" width="4" height="11" fill="#F8FAFC" stroke="#1E293B" strokeWidth="1.8" />
        <rect x="25" y="17" width="4" height="11" fill="#F8FAFC" stroke="#1E293B" strokeWidth="1.8" />
        <rect x="8" y="28" width="24" height="4" rx="1" fill="#15803D" stroke="#1E293B" strokeWidth="1.8" />
      </svg>
    );
  }

  if (officeId === 2) {
    return (
      <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
        <rect x="2" y="2" width="36" height="36" rx="9" fill="#DCFCE7" stroke="#1E293B" strokeWidth="2.5" />
        <rect x="10" y="16" width="20" height="14" rx="2" fill="#94A3B8" stroke="#1E293B" strokeWidth="2" />
        <line x1="14" y1="20" x2="26" y2="20" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" />
        <rect x="16" y="9" width="8" height="10" fill="#FACC15" stroke="#1E293B" strokeWidth="1.8" />
      </svg>
    );
  }

  // Office 1: VDC Bronze Village Sunrise Emblem
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <rect x="2" y="2" width="36" height="36" rx="9" fill="#FEF3C7" stroke="#1E293B" strokeWidth="2.5" />
      <circle cx="20" cy="18" r="6" fill="#F59E0B" stroke="#1E293B" strokeWidth="2" />
      <path d="M8 29C12 24 28 24 32 29" fill="#15803D" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
      <path d="M13 28L17 21L21 28" fill="#D97706" stroke="#1E293B" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
};

export type ActionArtKind =
  | 'rally'
  | 'protest'
  | 'scandal'
  | 'fundraiser'
  | 'coup'
  | 'ballot';

export const ActionArtworkIcon: React.FC<{
  kind: ActionArtKind;
  className?: string;
}> = ({ kind, className = 'h-8 w-8' }) => {
  if (kind === 'ballot') {
    return <ElectionBallotArt className={className} />;
  }

  if (kind === 'rally') {
    return (
      <div
        className={`flex items-center justify-center rounded-xl border-2 border-[#1E293B] bg-[#FACC15] text-[#1E293B] shadow-sm ${className}`}
      >
        <Megaphone className="h-4.5 w-4.5" />
      </div>
    );
  }

  if (kind === 'protest') {
    return (
      <div
        className={`flex items-center justify-center rounded-xl border-2 border-[#1E293B] bg-[#2563EB] text-white shadow-sm ${className}`}
      >
        <Landmark className="h-4.5 w-4.5" />
      </div>
    );
  }

  if (kind === 'scandal') {
    return (
      <div
        className={`flex items-center justify-center rounded-xl border-2 border-[#1E293B] bg-[#FEE2E2] text-[#DC2626] shadow-sm ${className}`}
      >
        <Flame className="h-4.5 w-4.5" />
      </div>
    );
  }

  if (kind === 'coup') {
    return (
      <div
        className={`flex items-center justify-center rounded-xl border-2 border-[#1E293B] bg-[#FEF2F2] text-[#B91C1C] shadow-sm ${className}`}
      >
        <ShieldAlert className="h-4.5 w-4.5" />
      </div>
    );
  }

  // fundraiser
  return (
    <div
      className={`flex items-center justify-center rounded-xl border-2 border-[#1E293B] bg-[#DCFCE7] text-[#15803D] shadow-sm ${className}`}
    >
      <Briefcase className="h-4.5 w-4.5" />
    </div>
  );
};
