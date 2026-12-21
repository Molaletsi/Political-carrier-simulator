import React, { useId } from 'react';
import type { HousingPropertyId, OfficialResidenceTier, ShowroomEstateId } from '../types/game';

export type HouseVisualId =
  | ShowroomEstateId
  | HousingPropertyId
  | Exclude<OfficialResidenceTier, 'none'>
  | 'family_yard'
  | 'asset_townhouse'
  | 'asset_estate'
  | 'asset_plot'
  | (string & {});

interface HouseIllustrationProps {
  propertyId: HouseVisualId;
  className?: string;
  showSecurityFence?: boolean;
  showCctv?: boolean;
  showGuards?: boolean;
  label?: string;
}

type HouseElevationTier =
  | 'family_yard'
  | 'single_room'
  | 'rdp_starter'
  | 'self_built'
  | 'townhouse'
  | 'gov_house'
  | 'suburban'
  | 'mp_residence'
  | 'villa'
  | 'mansion'
  | 'state_house';

interface ResolvedHouseSpec {
  tier: HouseElevationTier;
  title: string;
  skyTop: string;
  skyBottom: string;
  lawnColor: string;
  lawnEdge: string;
  wallFill: string;
  roofFill: string;
  roofEdge: string;
  accentFill: string;
}

export function resolveHouseVisual(propertyId: HouseVisualId): ResolvedHouseSpec {
  switch (propertyId) {
    case 'family_yard':
      return {
        tier: 'family_yard',
        title: 'Shared Family Yard',
        skyTop: '#EFF6FF',
        skyBottom: '#F8FAFC',
        lawnColor: '#D6D3D1',
        lawnEdge: '#A8A29E',
        wallFill: '#F5F5F4',
        roofFill: '#78716C',
        roofEdge: '#44403C',
        accentFill: '#92400E',
      };
    case 'house_single_room':
      return {
        tier: 'single_room',
        title: 'Single Room / Backyard Flat',
        skyTop: '#E0F2FE',
        skyBottom: '#F8FAFC',
        lawnColor: '#BBF7D0',
        lawnEdge: '#86EFAC',
        wallFill: '#FEFCE8',
        roofFill: '#475569',
        roofEdge: '#1E293B',
        accentFill: '#78350F',
      };
    case 'house_rdp_starter':
      return {
        tier: 'rdp_starter',
        title: '2-Room Starter / RDP House',
        skyTop: '#E0F2FE',
        skyBottom: '#F8FAFC',
        lawnColor: '#BBF7D0',
        lawnEdge: '#4ADE80',
        wallFill: '#FFFFFF',
        roofFill: '#B91C1C',
        roofEdge: '#7F1D1D',
        accentFill: '#92400E',
      };
    case 'estate_self_built':
    case 'asset_plot':
      return {
        tier: 'self_built',
        title: 'Gaborone West Self-Built Plot House',
        skyTop: '#E0F2FE',
        skyBottom: '#F8FAFC',
        lawnColor: '#BBF7D0',
        lawnEdge: '#4ADE80',
        wallFill: '#FAF9F6',
        roofFill: '#334155',
        roofEdge: '#0F172A',
        accentFill: '#15803D',
      };
    case 'house_townhouse':
    case 'asset_townhouse':
      return {
        tier: 'townhouse',
        title: '2-Bedroom Modern Townhouse',
        skyTop: '#E0F2FE',
        skyBottom: '#F8FAFC',
        lawnColor: '#A7F3D0',
        lawnEdge: '#34D399',
        wallFill: '#F8FAFC',
        roofFill: '#1E293B',
        roofEdge: '#0F172A',
        accentFill: '#15803D',
      };
    case 'gov_house':
      return {
        tier: 'gov_house',
        title: 'Government Institutional House',
        skyTop: '#E0F2FE',
        skyBottom: '#F0FDF4',
        lawnColor: '#86EFAC',
        lawnEdge: '#22C55E',
        wallFill: '#FFFFFF',
        roofFill: '#15803D',
        roofEdge: '#14532D',
        accentFill: '#B45309',
      };
    case 'house_suburban':
    case 'estate_tlokweng_suburban':
      return {
        tier: 'suburban',
        title: 'Tlokweng / Suburban 3-Bed Residence',
        skyTop: '#E0F2FE',
        skyBottom: '#F8FAFC',
        lawnColor: '#86EFAC',
        lawnEdge: '#22C55E',
        wallFill: '#FFFFFF',
        roofFill: '#1E3A8A',
        roofEdge: '#0F172A',
        accentFill: '#D97706',
      };
    case 'mp_residence':
      return {
        tier: 'mp_residence',
        title: 'Official MP / Ministerial Residence',
        skyTop: '#DBEAFE',
        skyBottom: '#F0FDF4',
        lawnColor: '#4ADE80',
        lawnEdge: '#16A34A',
        wallFill: '#FFFFFF',
        roofFill: '#15803D',
        roofEdge: '#14532D',
        accentFill: '#FACC15',
      };
    case 'house_villa':
    case 'estate_phakalane_villa':
      return {
        tier: 'villa',
        title: 'Phakalane Executive Villa',
        skyTop: '#E0F2FE',
        skyBottom: '#FFFBEB',
        lawnColor: '#4ADE80',
        lawnEdge: '#16A34A',
        wallFill: '#FFFFFF',
        roofFill: '#0F172A',
        roofEdge: '#020617',
        accentFill: '#D97706',
      };
    case 'house_mansion':
    case 'asset_estate':
    case 'estate_gaborone_north':
      return {
        tier: 'mansion',
        title: 'Gaborone North Gated Mansion Estate',
        skyTop: '#E0F2FE',
        skyBottom: '#FEF9C3',
        lawnColor: '#4ADE80',
        lawnEdge: '#15803D',
        wallFill: '#FFFFFF',
        roofFill: '#1E293B',
        roofEdge: '#020617',
        accentFill: '#FACC15',
      };
    case 'state_house':
    default:
      return {
        tier: 'state_house',
        title: 'State House (Official Presidential Compound)',
        skyTop: '#BAE6FD',
        skyBottom: '#F0FDF4',
        lawnColor: '#22C55E',
        lawnEdge: '#15803D',
        wallFill: '#FFFFFF',
        roofFill: '#14532D',
        roofEdge: '#052E16',
        accentFill: '#FACC15',
      };
  }
}

const ArchWindow: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  frame?: string;
  mullion?: boolean;
}> = ({ x, y, w, h, frame = '#1E293B', mullion = true }) => (
  <g>
    <rect x={x} y={y} width={w} height={h} rx="0.8" fill="#BAE6FD" stroke={frame} strokeWidth="1" />
    <polygon
      points={`${x + 1},${y + 1} ${x + w * 0.48},${y + 1} ${x + 1},${y + h * 0.72}`}
      fill="#FFFFFF"
      opacity="0.45"
    />
    {mullion && (
      <line x1={x + w / 2} y1={y} x2={x + w / 2} y2={y + h} stroke={frame} strokeWidth="0.75" />
    )}
    <rect x={x - 1} y={y + h} width={w + 2} height="2" fill="#CBD5E1" stroke={frame} strokeWidth="0.5" />
  </g>
);

const AcaciaTree: React.FC<{ x: number; y: number; scale?: number }> = ({
  x,
  y,
  scale = 1,
}) => (
  <g transform={`translate(${x}, ${y}) scale(${scale})`}>
    <path d="M -2 0 L -1.5 -18 L -7 -25 M -1 -16 L 6 -23 M 0 0 L 0 -22" stroke="#78350F" strokeWidth="2.1" strokeLinecap="round" fill="none" />
    <ellipse cx="0" cy="-26" rx="22" ry="6.5" fill="#15803D" />
    <ellipse cx="-6" cy="-29" rx="13" ry="4.5" fill="#22C55E" opacity="0.85" />
  </g>
);

export const HouseIllustration: React.FC<HouseIllustrationProps> = ({
  propertyId,
  className = '',
  showSecurityFence = false,
  showCctv = false,
  showGuards = false,
  label,
}) => {
  const uid = useId().replace(/:/g, '_');
  const spec = resolveHouseVisual(propertyId);
  const t = spec.tier;

  return (
    <div className={`overflow-hidden rounded-xl border border-slate-200/90 bg-white ${className}`}>
      <svg
        viewBox="0 0 320 160"
        className="block h-auto w-full"
        role="img"
        aria-label={label ?? spec.title}
        data-testid={`house-illustration-${propertyId}`}
      >
        <defs>
          <linearGradient id={`sky_${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={spec.skyTop} />
            <stop offset="100%" stopColor={spec.skyBottom} />
          </linearGradient>
          <linearGradient id={`wall_${uid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={spec.wallFill} />
            <stop offset="85%" stopColor="#F1F5F9" />
            <stop offset="100%" stopColor="#E2E8F0" />
          </linearGradient>
        </defs>

        {/* Consistent Front-Facing Horizon & Botswana Sunlight */}
        <rect width="320" height="160" fill={`url(#sky_${uid})`} />
        <circle cx="42" cy="24" r="10" fill="#FACC15" opacity="0.85" />
        <circle cx="42" cy="24" r="15" fill="#FEF08A" opacity="0.25" />

        {/* Distant Kalahari/Gaborone Horizon Hills */}
        <path d="M 0 120 Q 70 108 155 117 T 320 115 V 126 H 0 Z" fill="#CBD5E1" opacity="0.32" />

        {/* Ground Horizon Plane (Uniform y=126 across ALL tiers) */}
        <rect x="0" y="126" width="320" height="34" fill={spec.lawnColor} />
        <rect x="0" y="126" width="320" height="3" fill={spec.lawnEdge} />

        {/* Consistent Architectural Walkway / Driveway */}
        <polygon points="142,160 178,160 170,126 150,126" fill="#CBD5E1" />
        <line x1="142" y1="160" x2="150" y2="126" stroke="#94A3B8" strokeWidth="0.7" />
        <line x1="178" y1="160" x2="170" y2="126" stroke="#94A3B8" strokeWidth="0.7" />

        {/* 1. FAMILY YARD */}
        {t === 'family_yard' && (
          <g>
            <AcaciaTree x={50} y={126} scale={1} />
            <rect x="26" y="114" width="268" height="12" fill="#E7E5E4" stroke="#78716C" strokeWidth="1" />
            {/* Main Brick Family House */}
            <rect x="92" y="88" width="96" height="38" fill={spec.wallFill} stroke="#44403C" strokeWidth="1.2" />
            <polygon points="84,88 140,66 196,88" fill={spec.roofFill} stroke={spec.roofEdge} strokeWidth="1.2" />
            <rect x="92" y="88" width="96" height="3" fill="#44403C" opacity="0.22" />
            <rect x="133" y="102" width="14" height="24" fill="#92400E" stroke="#44403C" strokeWidth="1" />
            <ArchWindow x={103} y={98} w={18} h={14} frame="#44403C" />
            <ArchWindow x={159} y={98} w={18} h={14} frame="#44403C" />
            {/* Traditional Thatched Rondavel */}
            <rect x="204" y="96" width="52" height="30" fill="#FEF3C7" stroke="#78716C" strokeWidth="1.1" />
            <polygon points="196,96 230,71 264,96" fill="#B45309" stroke="#451A03" strokeWidth="1.2" />
            <rect x="223" y="104" width="13" height="22" fill="#78350F" stroke="#451A03" strokeWidth="0.9" />
          </g>
        )}

        {/* 2. SINGLE ROOM FLAT */}
        {t === 'single_room' && (
          <g>
            <AcaciaTree x={64} y={126} scale={0.82} />
            <rect x="108" y="86" width="104" height="40" fill={`url(#wall_${uid})`} stroke="#1E293B" strokeWidth="1.2" />
            {/* Corrugated Lean-to / Gable Roof */}
            <polygon points="100,86 160,67 220,86" fill={spec.roofFill} stroke={spec.roofEdge} strokeWidth="1.2" />
            <rect x="108" y="86" width="104" height="3" fill="#0F172A" opacity="0.2" />
            {/* Door & Casement Window */}
            <rect x="150" y="98" width="16" height="28" fill="#78350F" stroke="#1E293B" strokeWidth="1" />
            <circle cx="163" cy="112" r="1.1" fill="#FACC15" />
            <ArchWindow x={120} y={96} w={20} h={15} />
            <ArchWindow x={176} y={96} w={22} h={15} />
            <rect x="142" y="122" width="32" height="4" fill="#CBD5E1" stroke="#475569" strokeWidth="0.7" />
          </g>
        )}

        {/* 3. 2-ROOM RDP STARTER HOUSE */}
        {t === 'rdp_starter' && (
          <g>
            <AcaciaTree x={52} y={126} scale={0.9} />
            <rect x="88" y="82" width="144" height="44" fill={`url(#wall_${uid})`} stroke="#1E293B" strokeWidth="1.2" />
            <polygon points="80,82 160,57 240,82" fill={spec.roofFill} stroke={spec.roofEdge} strokeWidth="1.2" />
            <rect x="88" y="82" width="144" height="3" fill="#0F172A" opacity="0.2" />
            {/* Front Porch Stoep */}
            <rect x="145" y="96" width="30" height="30" fill="#F1F5F9" stroke="#64748B" strokeWidth="0.9" />
            <rect x="152" y="100" width="16" height="26" fill="#92400E" stroke="#1E293B" strokeWidth="1" />
            <ArchWindow x={103} y={94} w={26} h={16} />
            <ArchWindow x={191} y={94} w={26} h={16} />
            {/* Low Boundary Kerb */}
            <rect x="34" y="121" width="252" height="5" fill="#E2E8F0" stroke="#64748B" strokeWidth="0.8" />
          </g>
        )}

        {/* 4. SELF-BUILT PLOT HOUSE */}
        {t === 'self_built' && (
          <g>
            <AcaciaTree x={42} y={126} scale={0.88} />
            {/* Precast Perimeter Wall & Gate */}
            <rect x="26" y="108" width="268" height="18" fill="#E2E8F0" stroke="#475569" strokeWidth="1" />
            <rect x="144" y="106" width="32" height="20" fill="#334155" stroke="#0F172A" strokeWidth="1" />
            <line x1="152" y1="106" x2="152" y2="126" stroke="#94A3B8" strokeWidth="0.8" />
            <line x1="160" y1="106" x2="160" y2="126" stroke="#94A3B8" strokeWidth="0.8" />
            <line x1="168" y1="106" x2="168" y2="126" stroke="#94A3B8" strokeWidth="0.8" />
            {/* Main 2-Bed Self-Built Structure */}
            <rect x="82" y="75" width="156" height="45" fill={`url(#wall_${uid})`} stroke="#1E293B" strokeWidth="1.2" />
            <polygon points="72,75 160,48 248,75" fill={spec.roofFill} stroke={spec.roofEdge} strokeWidth="1.2" />
            <rect x="82" y="75" width="156" height="3" fill="#0F172A" opacity="0.22" />
            <rect x="150" y="92" width="20" height="28" fill="#15803D" stroke="#0F172A" strokeWidth="1" />
            <ArchWindow x={96} y={87} w={28} h={17} />
            <ArchWindow x={196} y={87} w={28} h={17} />
          </g>
        )}

        {/* 5. TOWNHOUSE */}
        {t === 'townhouse' && (
          <g>
            {/* Modern Skillion-Roof Townhouse + Carport */}
            <rect x="66" y="70" width="144" height="56" fill={`url(#wall_${uid})`} stroke="#1E293B" strokeWidth="1.2" />
            <polygon points="60,70 214,54 214,68 60,74" fill={spec.roofFill} stroke={spec.roofEdge} strokeWidth="1.2" />
            {/* Stone Architectural Accent Column */}
            <rect x="130" y="71" width="16" height="55" fill="#CBD5E1" stroke="#475569" strokeWidth="0.9" />
            {/* Aluminum Patio Slider & Windows */}
            <ArchWindow x={80} y={83} w={36} h={26} />
            <rect x="155" y="92" width="18" height="34" fill="#1E293B" stroke="#0F172A" strokeWidth="1" />
            <ArchWindow x={182} y={83} w={20} h={18} />
            {/* Integrated Carport Wing */}
            <rect x="210" y="84" width="48" height="4" fill="#1E293B" />
            <line x1="254" y1="88" x2="254" y2="126" stroke="#1E293B" strokeWidth="2.4" />
            <rect x="212" y="88" width="40" height="38" fill="#E2E8F0" opacity="0.45" />
          </g>
        )}

        {/* 6. GOVERNMENT INSTITUTIONAL HOUSE */}
        {t === 'gov_house' && (
          <g>
            <AcaciaTree x={44} y={126} scale={0.95} />
            {/* Neat White Official Fence */}
            <rect x="30" y="112" width="260" height="14" fill="#F8FAFC" stroke="#15803D" strokeWidth="1" />
            {/* Crisp Hipped-Roof Institutional Bungalow */}
            <rect x="78" y="72" width="152" height="48" fill={`url(#wall_${uid})`} stroke="#1E293B" strokeWidth="1.2" />
            <polygon points="70,72 96,51 212,51 238,72" fill={spec.roofFill} stroke={spec.roofEdge} strokeWidth="1.2" />
            <rect x="78" y="72" width="152" height="3" fill="#0F172A" opacity="0.2" />
            <rect x="145" y="92" width="18" height="28" fill="#B45309" stroke="#1E293B" strokeWidth="1" />
            <ArchWindow x={94} y={84} w={30} h={17} />
            <ArchWindow x={184} y={84} w={30} h={17} />
            {/* Covered Carport */}
            <rect x="230" y="84" width="42" height="4" fill="#15803D" stroke="#1E293B" strokeWidth="0.9" />
            <line x1="268" y1="88" x2="268" y2="126" stroke="#1E293B" strokeWidth="2.2" />
          </g>
        )}

        {/* 7. SUBURBAN 3-BED RESIDENCE (TLOKWENG / SUBURBAN) */}
        {t === 'suburban' && (
          <g>
            <AcaciaTree x={36} y={126} scale={0.9} />
            {/* Perimeter Wall */}
            <rect x="22" y="109" width="276" height="17" fill="#F8FAFC" stroke="#475569" strokeWidth="1" />
            <rect x="144" y="107" width="32" height="19" fill="#1E293B" />
            {/* Main House + Garage Wing */}
            <rect x="64" y="68" width="142" height="48" fill={`url(#wall_${uid})`} stroke="#1E293B" strokeWidth="1.2" />
            <polygon points="56,68 135,40 214,68" fill={spec.roofFill} stroke={spec.roofEdge} strokeWidth="1.2" />
            {/* Attached Double Garage */}
            <rect x="206" y="80" width="58" height="36" fill="#F8FAFC" stroke="#1E293B" strokeWidth="1.2" />
            <polygon points="204,80 235,62 268,80" fill={spec.roofFill} stroke={spec.roofEdge} strokeWidth="1.2" />
            <rect x="214" y="90" width="42" height="26" fill="#CBD5E1" stroke="#475569" strokeWidth="1" />
            {[95, 100, 105, 110].map((ly) => (
              <line key={ly} x1="214" y1={ly} x2="256" y2={ly} stroke="#64748B" strokeWidth="0.7" />
            ))}
            {/* Entrance & Veranda */}
            <rect x="125" y="88" width="20" height="28" fill="#B45309" stroke="#1E293B" strokeWidth="1.1" />
            <ArchWindow x={80} y={82} w={28} h={18} />
            <ArchWindow x={162} y={82} w={28} h={18} />
          </g>
        )}

        {/* 8. MP / MINISTERIAL OFFICIAL RESIDENCE */}
        {t === 'mp_residence' && (
          <g>
            {/* Perimeter Compound Wall */}
            <rect x="20" y="106" width="280" height="20" fill="#FFFFFF" stroke="#15803D" strokeWidth="1.2" />
            {/* Botswana Flag Mast */}
            <line x1="46" y1="32" x2="46" y2="126" stroke="#1E293B" strokeWidth="2" />
            <rect x="47" y="34" width="24" height="14" fill="#38BDF8" stroke="#1E293B" strokeWidth="0.9" />
            <rect x="47" y="39" width="24" height="4" fill="#0F172A" stroke="#FFFFFF" strokeWidth="0.6" />
            {/* Two-Storey Center + Wings */}
            <rect x="74" y="66" width="172" height="48" fill={`url(#wall_${uid})`} stroke="#1E293B" strokeWidth="1.25" />
            <rect x="102" y="42" width="116" height="26" fill="#F8FAFC" stroke="#1E293B" strokeWidth="1.2" />
            <polygon points="94,42 160,24 226,42" fill={spec.roofFill} stroke={spec.roofEdge} strokeWidth="1.2" />
            <polygon points="68,66 102,52 218,52 252,66" fill={spec.roofFill} stroke={spec.roofEdge} strokeWidth="1.1" />
            {/* Upper & Lower Glazing */}
            <ArchWindow x={116} y={48} w={20} h={13} />
            <ArchWindow x={150} y={48} w={20} h={13} />
            <ArchWindow x={184} y={48} w={20} h={13} />
            <ArchWindow x={88} y={78} w={24} h={17} />
            <ArchWindow x={208} y={78} w={24} h={17} />
            <rect x="148" y="84" width="24" height="30" fill="#FACC15" stroke="#1E293B" strokeWidth="1.2" />
            {/* Security Guard Post */}
            <rect x="262" y="90" width="22" height="36" fill="#15803D" stroke="#0F172A" strokeWidth="1.1" />
            <rect x="266" y="95" width="14" height="10" fill="#DCFCE7" stroke="#0F172A" strokeWidth="0.8" />
          </g>
        )}

        {/* 9. EXECUTIVE VILLA (PHAKALANE VILLA) */}
        {t === 'villa' && (
          <g>
            {/* Landscaped Perimeter */}
            <rect x="24" y="108" width="272" height="18" fill="#FFFFFF" stroke="#475569" strokeWidth="1" />
            {/* Ground Volume */}
            <rect x="60" y="72" width="200" height="44" fill={`url(#wall_${uid})`} stroke="#0F172A" strokeWidth="1.25" />
            {/* Cantilevered Upper Floor + Glass Balcony */}
            <rect x="86" y="38" width="148" height="36" fill="#F8FAFC" stroke="#0F172A" strokeWidth="1.25" />
            <rect x="80" y="34" width="160" height="5" fill={spec.roofFill} />
            <rect x="94" y="64" width="132" height="9" fill="#BAE6FD" fillOpacity="0.45" stroke="#1E293B" strokeWidth="0.8" />
            {/* Warm Timber Louver Accent */}
            <rect x="60" y="72" width="22" height="44" fill="#B45309" opacity="0.85" />
            <rect x="238" y="72" width="22" height="44" fill="#B45309" opacity="0.85" />
            {/* Floor-to-ceiling glazing */}
            <ArchWindow x={98} y={44} w={30} h={18} />
            <ArchWindow x={145} y={44} w={30} h={18} />
            <ArchWindow x={192} y={44} w={30} h={18} />
            <ArchWindow x={94} y={82} w={34} h={24} />
            <ArchWindow x={192} y={82} w={34} h={24} />
            <rect x="148" y="84" width="24" height="32" fill="#0F172A" stroke="#D97706" strokeWidth="1.1" />
            {/* Courtyard Reflection Pool Strip */}
            <rect x="34" y="131" width="66" height="9" rx="2" fill="#38BDF8" stroke="#0284C7" strokeWidth="0.9" />
          </g>
        )}

        {/* 10. GATED MANSION / GABORONE NORTH ESTATE */}
        {t === 'mansion' && (
          <g>
            <AcaciaTree x={30} y={126} scale={0.9} />
            <AcaciaTree x={290} y={126} scale={0.9} />
            {/* Ornate Gated Compound Wall */}
            <rect x="16" y="106" width="288" height="20" fill="#F8FAFC" stroke="#1E293B" strokeWidth="1.2" />
            <rect x="140" y="102" width="40" height="24" fill="#0F172A" stroke="#FACC15" strokeWidth="1" />
            {/* Symmetrical Wings + Grand Two-Storey Core */}
            <rect x="46" y="74" width="228" height="42" fill={`url(#wall_${uid})`} stroke="#0F172A" strokeWidth="1.25" />
            <rect x="86" y="38" width="148" height="38" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.25" />
            <polygon points="80,38 160,18 240,38" fill={spec.roofFill} stroke={spec.roofEdge} strokeWidth="1.2" />
            {/* Rooftop Solar Array */}
            <rect x="108" y="29" width="24" height="6" fill="#1D4ED8" stroke="#0F172A" strokeWidth="0.7" />
            <rect x="188" y="29" width="24" height="6" fill="#1D4ED8" stroke="#0F172A" strokeWidth="0.7" />
            {/* Grand Portico Columns */}
            {[136, 146, 174, 184].map((cx) => (
              <rect key={cx} x={cx} y="74" width="4" height="42" fill="#F1F5F9" stroke="#475569" strokeWidth="0.7" />
            ))}
            <rect x="150" y="84" width="20" height="32" fill="#FACC15" stroke="#0F172A" strokeWidth="1.1" />
            {/* Windows */}
            <ArchWindow x={100} y={47} w={24} h={17} />
            <ArchWindow x={148} y={47} w={24} h={17} />
            <ArchWindow x={196} y={47} w={24} h={17} />
            <ArchWindow x={58} y={84} w={28} h={18} />
            <ArchWindow x={100} y={84} w={24} h={18} />
            <ArchWindow x={196} y={84} w={24} h={18} />
            <ArchWindow x={234} y={84} w={28} h={18} />
            {/* Pool */}
            <ellipse cx="64" cy="138" rx="28" ry="6.5" fill="#38BDF8" stroke="#0284C7" strokeWidth="1" />
          </g>
        )}

        {/* 11. STATE HOUSE (PRESIDENTIAL COMPOUND) */}
        {t === 'state_house' && (
          <g>
            {/* Armored Perimeter Wall & Electric Top Strand */}
            <rect x="10" y="104" width="300" height="22" fill="#F8FAFC" stroke="#0F172A" strokeWidth="1.3" />
            <line x1="10" y1="100" x2="310" y2="100" stroke="#FACC15" strokeWidth="1.6" strokeDasharray="5 4" />
            {/* National Botswana Flag Mast */}
            <line x1="42" y1="22" x2="42" y2="126" stroke="#0F172A" strokeWidth="2.2" />
            <rect x="43" y="24" width="28" height="16" fill="#38BDF8" stroke="#0F172A" strokeWidth="1" />
            <rect x="43" y="29.5" width="28" height="5" fill="#0F172A" stroke="#FFFFFF" strokeWidth="0.7" />
            {/* Grand State House Facade */}
            <rect x="74" y="54" width="172" height="58" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.4" />
            <path d="M 118 54 Q 160 28 202 54 Z" fill="#FACC15" stroke="#0F172A" strokeWidth="1.3" />
            {/* Roof Solar Array */}
            <rect x="82" y="49" width="26" height="5" fill="#1D4ED8" stroke="#0F172A" strokeWidth="0.8" />
            <rect x="212" y="49" width="26" height="5" fill="#1D4ED8" stroke="#0F172A" strokeWidth="0.8" />
            {/* Colonnade */}
            {[88, 108, 128, 190, 210, 230].map((px) => (
              <rect key={px} x={px} y="62" width="6" height="50" fill="#F1F5F9" stroke="#1E293B" strokeWidth="0.9" />
            ))}
            <rect x="148" y="78" width="24" height="34" fill="#15803D" stroke="#0F172A" strokeWidth="1.3" />
            {/* Twin Guardhouses */}
            <rect x="18" y="88" width="20" height="38" fill="#0F172A" />
            <rect x="21" y="93" width="14" height="9" fill="#FACC15" />
            <rect x="282" y="88" width="20" height="38" fill="#0F172A" />
            <rect x="285" y="93" width="14" height="9" fill="#FACC15" />
          </g>
        )}

        {/* Optional Live Security Overlays (used by HomePlotDiorama) */}
        {showSecurityFence && t !== 'state_house' && (
          <line x1="18" y1="104" x2="302" y2="104" stroke="#FACC15" strokeWidth="1.4" strokeDasharray="5 4" />
        )}
        {showCctv && t !== 'state_house' && (
          <g>
            <rect x="28" y="88" width="8" height="4.5" rx="1" fill="#0F172A" />
            <rect x="284" y="88" width="8" height="4.5" rx="1" fill="#0F172A" />
          </g>
        )}
        {showGuards && t !== 'state_house' && (
          <g fill="#0F172A">
            <circle cx="132" cy="126" r="2.8" />
            <rect x="129.5" y="129" width="5" height="8" rx="1" />
            <circle cx="188" cy="126" r="2.8" />
            <rect x="185.5" y="129" width="5" height="8" rx="1" />
          </g>
        )}

        {/* Crisp Architectural Elevation Label */}
        <text
          x="160"
          y="153"
          textAnchor="middle"
          fontSize="7.8"
          fontWeight="800"
          fill="#334155"
          letterSpacing="0.3"
        >
          {(label ?? spec.title).toUpperCase()}
        </text>
      </svg>
    </div>
  );
};
