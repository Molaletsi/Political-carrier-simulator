import React, { useState } from 'react';
import { CUSTOM_PARTY_COLORS, PARTIES } from '../game/constants';
import type {
  CustomPartyConfig,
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

export const CharacterPortrait: React.FC<{
  office: OfficeId;
  route: RouteType;
  age: number;
  playerPartyId?: PartyId;
  customParty?: CustomPartyConfig | null;
  className?: string;
}> = ({ office, route, age, playerPartyId, customParty, className = 'h-12 w-12' }) => {
  const [failed, setFailed] = useState(false);
  const src = getPortraitUrl(office, route, age);
  const ringColor = playerPartyId
    ? playerPartyId === 'CUSTOM'
      ? customParty
        ? CUSTOM_PARTY_COLORS[customParty.color].hex
        : '#0D9488'
      : PARTIES[playerPartyId].colorHex
    : '#FACC15';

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
