import React from 'react';
import {
  getCurrentResidenceSummary,
  getEffectivePersonalProtectionPct,
} from '../game/engine';
import type { GameState } from '../types/game';
import { Shield, Lock, Flag } from 'lucide-react';

interface HomePlotDioramaProps {
  state: GameState;
}

export const HomePlotDiorama: React.FC<HomePlotDioramaProps> = ({ state }) => {
  const res = getCurrentResidenceSummary(state);
  const protectionPct = getEffectivePersonalProtectionPct(state);
  const secTier = state.personalSecurityTier;
  const hasSuv = state.ownedAssets.includes('asset_suv');

  const isStateHouse = res.officialTier === 'state_house';
  const isMpHouse = res.officialTier === 'mp_residence';
  const isGovHouse = res.officialTier === 'gov_house';
  const tierLevel = res.activeProperty?.tierLevel ?? 0;

  const isFamilyYard = res.mode === 'family_yard';
  const showSecurityFence =
    isStateHouse || isMpHouse || (!isFamilyYard && secTier >= 1);
  const showGuards =
    isStateHouse || isMpHouse || (!isFamilyYard && secTier >= 2);
  const showCctv = isStateHouse || (!isFamilyYard && secTier >= 1);
  const showPool = !isStateHouse && !isMpHouse && tierLevel >= 6;
  const showSolar = isStateHouse || tierLevel >= 6;

  const badgeLabel = isStateHouse
    ? 'MAX SECURITY · 100% FREE'
    : isMpHouse
    ? 'OFFICIAL RESIDENCE · P0 RENT'
    : isGovHouse
    ? 'GOVT HOUSE · P0 RENT'
    : res.mode === 'owned'
    ? 'PRIVATELY OWNED'
    : res.mode === 'rented'
    ? 'RENTED HOME'
    : 'NO OWN HOME · P0 RENT';

  return (
    <div
      data-testid="home-plot-diorama"
      className={`overflow-hidden rounded-xl border ${
        isStateHouse
          ? 'border-amber-400 bg-amber-50/40'
          : isMpHouse || isGovHouse
          ? 'border-emerald-400 bg-emerald-50/35'
          : isFamilyYard
          ? 'border-slate-200 bg-[#FAFAF9]'
          : 'border-emerald-200 bg-[#FAFAF9]'
      }`}
    >
      {/* Top Status Line */}
      <div className="flex items-center justify-between gap-2 px-2.5 pt-2 pb-1">
        <div className="flex items-center gap-1.5 min-w-0">
          {isStateHouse ? (
            <Flag className="h-3.5 w-3.5 text-[#15803D] shrink-0" />
          ) : isFamilyYard ? (
            <Lock className="h-3 w-3 text-slate-400 shrink-0" />
          ) : (
            <Shield className="h-3.5 w-3.5 text-[#15803D] shrink-0" />
          )}
          <span className="truncate text-[10px] font-extrabold tracking-wide text-[#1E293B]">
            Home Plot · {badgeLabel}
          </span>
        </div>
        <span
          className={`shrink-0 font-mono-tabular text-[10px] font-extrabold ${
            isStateHouse
              ? 'text-[#B45309]'
              : isFamilyYard
              ? 'text-slate-500'
              : 'text-[#15803D]'
          }`}
        >
          {isFamilyYard ? 'Locked' : `${protectionPct}% Safe`}
        </span>
      </div>

      {/* Crisp Cel-Shaded Isometric/Front SVG Residence Scene */}
      <svg
        viewBox="0 0 360 112"
        className="w-full h-auto block"
        role="img"
        aria-label={`Home Plot Diorama showing ${res.title}`}
      >
        {/* Sky */}
        <rect
          width="360"
          height="112"
          fill={isStateHouse ? '#E0F2FE' : isFamilyYard ? '#F1F5F9' : '#ECFDF5'}
        />
        {/* Sun */}
        <circle
          cx={isStateHouse ? 314 : 318}
          cy="22"
          r="11"
          fill="#FACC15"
          opacity={isFamilyYard ? 0.65 : 0.9}
        />

        {/* Ground lawn / yard */}
        <rect
          x="0"
          y="74"
          width="360"
          height="38"
          fill={isStateHouse ? '#15803D' : isFamilyYard ? '#D6D3D1' : '#86EFAC'}
        />
        <rect
          x="0"
          y="74"
          width="360"
          height="4"
          fill={isStateHouse ? '#166534' : isFamilyYard ? '#A8A29E' : '#4ADE80'}
        />

        {/* Driveway / Path */}
        <polygon
          points="154,112 206,112 192,76 168,76"
          fill={isFamilyYard ? '#E7E5E4' : '#CBD5E1'}
        />

        {/* === SCENE 1: FAMILY YARD (NO OWN HOME) === */}
        {isFamilyYard && (
          <g>
            {/* Traditional Family Yard Wall */}
            <rect x="38" y="64" width="284" height="12" rx="2" fill="#E7E5E4" stroke="#78716C" strokeWidth="1.5" />
            {/* Acacia Tree */}
            <rect x="64" y="48" width="6" height="28" fill="#78350F" />
            <ellipse cx="67" cy="44" rx="24" ry="10" fill="#15803D" />
            <ellipse cx="62" cy="40" rx="14" ry="6" fill="#22C55E" />
            {/* Family Main House */}
            <rect x="116" y="48" width="84" height="30" rx="2" fill="#F5F5F4" stroke="#57534E" strokeWidth="1.8" />
            <polygon points="110,48 158,31 206,48" fill="#78716C" stroke="#44403C" strokeWidth="1.6" />
            <rect x="150" y="59" width="16" height="19" fill="#92400E" stroke="#44403C" strokeWidth="1.2" />
            <rect x="125" y="56" width="15" height="12" fill="#BAE6FD" stroke="#44403C" strokeWidth="1.2" />
            <rect x="176" y="56" width="15" height="12" fill="#BAE6FD" stroke="#44403C" strokeWidth="1.2" />
            {/* Small Rondavel */}
            <rect x="220" y="54" width="46" height="24" fill="#FEF3C7" stroke="#78716C" strokeWidth="1.5" />
            <polygon points="214,54 243,35 272,54" fill="#B45309" stroke="#451A03" strokeWidth="1.4" />
            <rect x="237" y="62" width="12" height="16" fill="#78350F" />
            <text x="180" y="96" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#44403C">
              Shared Family Yard · P0 Rent
            </text>
          </g>
        )}

        {/* === SCENE 2: STATE HOUSE (VP / PRESIDENT — MAX SECURITY) === */}
        {isStateHouse && (
          <g>
            {/* Armored Perimeter Wall & Electric Wire */}
            <rect x="14" y="58" width="332" height="20" rx="2" fill="#F8FAFC" stroke="#1E293B" strokeWidth="1.8" />
            <line x1="14" y1="53" x2="346" y2="53" stroke="#FACC15" strokeWidth="2" strokeDasharray="6 4" />
            {/* Flagpole with National Flag */}
            <line x1="56" y1="16" x2="56" y2="74" stroke="#1E293B" strokeWidth="2.4" />
            <rect x="57" y="18" width="32" height="18" rx="1" fill="#15803D" stroke="#1E293B" strokeWidth="1.2" />
            <rect x="57" y="24" width="32" height="6" fill="#1E293B" />
            <line x1="57" y1="24" x2="89" y2="24" stroke="#FACC15" strokeWidth="1.4" />
            <line x1="57" y1="30" x2="89" y2="30" stroke="#FACC15" strokeWidth="1.4" />
            {/* Grand State House Main Building */}
            <rect x="96" y="34" width="168" height="44" rx="2" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
            {/* Gold Presidential Dome / Pediment */}
            <path d="M138 34 Q180 12 222 34 Z" fill="#FACC15" stroke="#1E293B" strokeWidth="1.8" />
            {/* Roof Solar Array */}
            <rect x="104" y="30" width="24" height="5" fill="#1D4ED8" stroke="#1E293B" strokeWidth="1" />
            <rect x="232" y="30" width="24" height="5" fill="#1D4ED8" stroke="#1E293B" strokeWidth="1" />
            {/* Colonnade Pillars */}
            {[114, 134, 154, 198, 218, 238].map((px) => (
              <rect key={px} x={px} y="42" width="7" height="36" fill="#F1F5F9" stroke="#1E293B" strokeWidth="1.1" />
            ))}
            {/* Grand Entrance */}
            <rect x="169" y="54" width="22" height="24" rx="2" fill="#15803D" stroke="#1E293B" strokeWidth="1.6" />
            {/* Left & Right Special Force Guard Posts */}
            <rect x="28" y="50" width="20" height="28" rx="2" fill="#1E293B" />
            <rect x="31" y="54" width="14" height="8" fill="#FACC15" />
            <rect x="312" y="50" width="20" height="28" rx="2" fill="#1E293B" />
            <rect x="315" y="54" width="14" height="8" fill="#FACC15" />
            {/* Special Force Guards Silhouettes */}
            <g fill="#0F172A">
              <circle cx="136" cy="83" r="3.2" />
              <rect x="132" y="86" width="8" height="10" rx="1.5" />
              <circle cx="224" cy="83" r="3.2" />
              <rect x="220" y="86" width="8" height="10" rx="1.5" />
            </g>
            {/* Armored Gate Badge */}
            <rect x="148" y="92" width="64" height="13" rx="6" fill="#FACC15" stroke="#1E293B" strokeWidth="1.2" />
            <text x="180" y="101.5" textAnchor="middle" fontSize="7.5" fontWeight="900" fill="#1E293B">
              STATE HOUSE
            </text>
          </g>
        )}

        {/* === SCENE 3: MP / MINISTERIAL OFFICIAL RESIDENCE === */}
        {isMpHouse && (
          <g>
            {/* Walled Perimeter */}
            <rect x="24" y="60" width="312" height="16" rx="2" fill="#F8FAFC" stroke="#15803D" strokeWidth="1.6" />
            {/* Flag */}
            <line x1="58" y1="24" x2="58" y2="74" stroke="#1E293B" strokeWidth="2" />
            <polygon points="59,25 82,30 59,36" fill="#15803D" stroke="#1E293B" strokeWidth="1" />
            {/* Executive 4-Bed Walled House */}
            <rect x="92" y="42" width="176" height="34" rx="2" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.8" />
            <rect x="108" y="28" width="144" height="16" rx="2" fill="#F8FAFC" stroke="#1E293B" strokeWidth="1.6" />
            <polygon points="84,42 180,20 276,42" fill="#15803D" stroke="#1E293B" strokeWidth="1.6" />
            {/* Windows & Door */}
            {[106, 134, 212, 238].map((wx) => (
              <rect key={wx} x={wx} y="50" width="18" height="12" rx="1" fill="#BAE6FD" stroke="#1E293B" strokeWidth="1.1" />
            ))}
            <rect x="169" y="54" width="22" height="22" fill="#FACC15" stroke="#1E293B" strokeWidth="1.4" />
            {/* Gov Guard Booth */}
            <rect x="282" y="52" width="24" height="26" rx="2" fill="#15803D" stroke="#1E293B" strokeWidth="1.5" />
            <rect x="286" y="56" width="16" height="9" fill="#DCFCE7" />
            <text x="180" y="96" textAnchor="middle" fontSize="9" fontWeight="800" fill="#1E293B">
              Official MP / Ministerial Residence · Guard Post
            </text>
          </g>
        )}

        {/* === SCENE 4: GOVERNMENT INSTITUTIONAL HOUSE === */}
        {isGovHouse && (
          <g>
            {/* Neat Fence */}
            <rect x="42" y="64" width="276" height="12" rx="1" fill="#DCFCE7" stroke="#15803D" strokeWidth="1.4" />
            {/* 2-3 Bed Institutional House */}
            <rect x="106" y="46" width="148" height="32" rx="2" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.6" />
            <polygon points="98,46 180,26 262,46" fill="#047857" stroke="#1E293B" strokeWidth="1.6" />
            <rect x="171" y="56" width="18" height="22" fill="#B45309" stroke="#1E293B" strokeWidth="1.2" />
            <rect x="120" y="54" width="24" height="13" fill="#BAE6FD" stroke="#1E293B" strokeWidth="1.2" />
            <rect x="216" y="54" width="24" height="13" fill="#BAE6FD" stroke="#1E293B" strokeWidth="1.2" />
            {/* Carport */}
            <line x1="254" y1="54" x2="292" y2="54" stroke="#1E293B" strokeWidth="2.5" />
            <line x1="288" y1="54" x2="288" y2="76" stroke="#1E293B" strokeWidth="2" />
            <text x="180" y="96" textAnchor="middle" fontSize="9" fontWeight="800" fill="#1E293B">
              Government Institutional House · P0 Rent
            </text>
          </g>
        )}

        {/* === SCENE 5: PRIVATE HOMES (TIERS 1-6) === */}
        {!isFamilyYard && !isStateHouse && !isMpHouse && !isGovHouse && (
          <g>
            {/* Garden Trees */}
            <circle cx="52" cy="54" r="14" fill="#16A34A" />
            <rect x="49" y="64" width="6" height="14" fill="#78350F" />
            {tierLevel >= 4 && (
              <>
                <circle cx="308" cy="54" r="14" fill="#15803D" />
                <rect x="305" y="64" width="6" height="14" fill="#78350F" />
              </>
            )}

            {/* Tier 1: Single Room / Backyard Flat */}
            {tierLevel === 1 && (
              <g>
                <rect x="136" y="52" width="88" height="26" rx="2" fill="#FEF9C3" stroke="#1E293B" strokeWidth="1.6" />
                <polygon points="130,52 180,38 230,52" fill="#475569" stroke="#1E293B" strokeWidth="1.5" />
                <rect x="172" y="60" width="16" height="18" fill="#92400E" stroke="#1E293B" strokeWidth="1.1" />
                <rect x="147" y="59" width="14" height="11" fill="#BAE6FD" stroke="#1E293B" strokeWidth="1.1" />
              </g>
            )}

            {/* Tier 2: 2-Room Starter / RDP House */}
            {tierLevel === 2 && (
              <g>
                <rect x="116" y="48" width="128" height="30" rx="2" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.6" />
                <polygon points="108,48 180,30 252,48" fill="#DC2626" stroke="#1E293B" strokeWidth="1.5" />
                <rect x="171" y="58" width="18" height="20" fill="#92400E" stroke="#1E293B" strokeWidth="1.2" />
                <rect x="128" y="56" width="22" height="12" fill="#BAE6FD" stroke="#1E293B" strokeWidth="1.1" />
                <rect x="210" y="56" width="22" height="12" fill="#BAE6FD" stroke="#1E293B" strokeWidth="1.1" />
              </g>
            )}

            {/* Tier 3: 2-Bedroom Townhouse */}
            {tierLevel === 3 && (
              <g>
                <rect x="108" y="42" width="144" height="36" rx="2" fill="#F8FAFC" stroke="#1E293B" strokeWidth="1.7" />
                <polygon points="100,42 180,22 260,42" fill="#15803D" stroke="#1E293B" strokeWidth="1.6" />
                <rect x="170" y="56" width="20" height="22" fill="#1E293B" />
                <rect x="122" y="51" width="26" height="14" fill="#BAE6FD" stroke="#1E293B" strokeWidth="1.1" />
                <rect x="212" y="51" width="26" height="14" fill="#BAE6FD" stroke="#1E293B" strokeWidth="1.1" />
              </g>
            )}

            {/* Tier 4: 3-Bedroom Suburban House (Walled Plot) */}
            {tierLevel === 4 && (
              <g>
                <rect x="74" y="61" width="212" height="15" rx="1" fill="#F1F5F9" stroke="#475569" strokeWidth="1.4" />
                <rect x="96" y="40" width="168" height="36" rx="2" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.7" />
                <polygon points="88,40 180,19 272,40" fill="#1E3A8A" stroke="#1E293B" strokeWidth="1.6" />
                <rect x="170" y="55" width="20" height="21" fill="#B45309" stroke="#1E293B" strokeWidth="1.2" />
                <rect x="112" y="49" width="24" height="13" fill="#BAE6FD" stroke="#1E293B" strokeWidth="1.1" />
                <rect x="224" y="49" width="24" height="13" fill="#BAE6FD" stroke="#1E293B" strokeWidth="1.1" />
              </g>
            )}

            {/* Tier 5: Executive 4-Bed Villa */}
            {tierLevel === 5 && (
              <g>
                <rect x="66" y="60" width="228" height="16" rx="1" fill="#FFFFFF" stroke="#15803D" strokeWidth="1.5" />
                <rect x="88" y="34" width="184" height="42" rx="2" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.8" />
                <rect x="112" y="20" width="136" height="18" rx="1" fill="#F8FAFC" stroke="#1E293B" strokeWidth="1.6" />
                <rect x="108" y="36" width="144" height="3" fill="#FACC15" />
                <rect x="169" y="54" width="22" height="22" fill="#15803D" stroke="#1E293B" strokeWidth="1.4" />
                {[102, 132, 206, 236].map((wx) => (
                  <rect key={wx} x={wx} y="46" width="20" height="14" fill="#BAE6FD" stroke="#1E293B" strokeWidth="1.1" />
                ))}
              </g>
            )}

            {/* Tier 6: Gated Mansion / Luxury Compound */}
            {tierLevel >= 6 && (
              <g>
                <rect x="44" y="59" width="272" height="17" rx="1" fill="#F8FAFC" stroke="#1E293B" strokeWidth="1.6" />
                <rect x="76" y="30" width="208" height="46" rx="2" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.9" />
                <rect x="116" y="16" width="128" height="18" rx="1" fill="#FEF9C3" stroke="#1E293B" strokeWidth="1.6" />
                {/* Grand Entrance */}
                <rect x="166" y="52" width="28" height="24" rx="2" fill="#FACC15" stroke="#1E293B" strokeWidth="1.6" />
                {[92, 126, 208, 242].map((wx) => (
                  <rect key={wx} x={wx} y="42" width="24" height="16" fill="#93C5FD" stroke="#1E293B" strokeWidth="1.2" />
                ))}
              </g>
            )}

            {/* Pool */}
            {showPool && (
              <ellipse cx="76" cy="92" rx="26" ry="9" fill="#38BDF8" stroke="#0284C7" strokeWidth="1.6" />
            )}

            {/* Solar Array */}
            {showSolar && (
              <g>
                <rect x="128" y="19" width="28" height="6" fill="#1D4ED8" stroke="#1E293B" strokeWidth="1" />
                <rect x="204" y="19" width="28" height="6" fill="#1D4ED8" stroke="#1E293B" strokeWidth="1" />
              </g>
            )}

            <text x="180" y="99" textAnchor="middle" fontSize="8.8" fontWeight="800" fill="#1E293B">
              {res.activeProperty?.name ?? res.title}
            </text>
          </g>
        )}

        {/* Security Overlays for Upgraded Non-State-House Residences */}
        {!isStateHouse && showSecurityFence && (
          <line x1="20" y1="58" x2="340" y2="58" stroke="#FACC15" strokeWidth="1.5" strokeDasharray="5 5" opacity="0.85" />
        )}
        {!isStateHouse && showCctv && (
          <g>
            <rect x="34" y="42" width="8" height="5" rx="1" fill="#1E293B" />
            <rect x="318" y="42" width="8" height="5" rx="1" fill="#1E293B" />
          </g>
        )}
        {!isStateHouse && showGuards && (
          <g fill="#1E293B">
            <circle cx="144" cy="83" r="3" />
            <rect x="141" y="86" width="6" height="8" rx="1" />
          </g>
        )}
        {hasSuv && (
          <g transform="translate(248, 82)">
            <rect width="34" height="12" rx="3" fill="#1E293B" />
            <rect x="6" y="-5" width="20" height="7" rx="2" fill="#334155" />
            <circle cx="8" cy="12" r="3.5" fill="#0F172A" />
            <circle cx="26" cy="12" r="3.5" fill="#0F172A" />
          </g>
        )}
      </svg>
    </div>
  );
};
