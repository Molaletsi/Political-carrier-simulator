import React, { useId } from 'react';
import type { ShowroomVehicleId } from '../types/game';

export type VehicleModelId =
  | ShowroomVehicleId
  | 'asset_sedan'
  | 'asset_suv'
  | (string & {});

interface VehicleIllustrationProps {
  modelId: VehicleModelId;
  className?: string;
  showPlate?: boolean;
  plateText?: string;
  label?: string;
}

type VehicleBodyStyle = 'compact' | 'bakkie' | 'sedan' | 'defender' | 'presidential';

interface ResolvedVehicleVisual {
  style: VehicleBodyStyle;
  title: string;
  plate: string;
  paintTop: string;
  paintMid: string;
  paintDark: string;
  trimColor: string;
  cladding: string;
  glassTop: string;
  glassBottom: string;
  caliper: string;
  backdropTop: string;
  backdropBottom: string;
  isGov?: boolean;
}

export function resolveVehicleVisual(modelId: VehicleModelId): ResolvedVehicleVisual {
  switch (modelId) {
    case 'veh_tshwaragano_compact':
      return {
        style: 'compact',
        title: 'Tshwaragano Compact Hatchback',
        plate: 'B 418 TSH',
        paintTop: '#38BDF8',
        paintMid: '#0284C7',
        paintDark: '#075985',
        trimColor: '#E2E8F0',
        cladding: '#1E293B',
        glassTop: '#1E293B',
        glassBottom: '#0F172A',
        caliper: '#38BDF8',
        backdropTop: '#F8FAFC',
        backdropBottom: '#E2E8F0',
      };
    case 'veh_kalahari_cruiser':
      return {
        style: 'bakkie',
        title: 'Kalahari Cruiser 4x4 Double-Cab',
        plate: 'B 702 KLC',
        paintTop: '#F5F5F4',
        paintMid: '#D6D3D1',
        paintDark: '#78716C',
        trimColor: '#CBD5E1',
        cladding: '#1C1917',
        glassTop: '#1E293B',
        glassBottom: '#0F172A',
        caliper: '#D97706',
        backdropTop: '#FFFBEB',
        backdropBottom: '#E7E5E4',
      };
    case 'veh_okavango_defender':
    case 'asset_suv':
      return {
        style: 'defender',
        title: 'Okavango Safari Defender 4x4',
        plate: 'B 889 OKV',
        paintTop: '#65A30D',
        paintMid: '#3F6212',
        paintDark: '#1A2E05',
        trimColor: '#D6D3D1',
        cladding: '#0F172A',
        glassTop: '#1E293B',
        glassBottom: '#09090B',
        caliper: '#EAB308',
        backdropTop: '#F7FEE7',
        backdropBottom: '#DCFCE7',
      };
    case 'veh_presidential_cruiser':
      return {
        style: 'presidential',
        title: 'Presidential State Cruiser (Armored VIP)',
        plate: 'BW 001 VIP',
        paintTop: '#334155',
        paintMid: '#0F172A',
        paintDark: '#020617',
        trimColor: '#FACC15',
        cladding: '#020617',
        glassTop: '#0F172A',
        glassBottom: '#020617',
        caliper: '#FACC15',
        backdropTop: '#EFF6FF',
        backdropBottom: '#E2E8F0',
        isGov: true,
      };
    case 'veh_gaborone_sedan':
    case 'asset_sedan':
    default:
      return {
        style: 'sedan',
        title: 'Gaborone Executive Sedan',
        plate: 'B 530 GBE',
        paintTop: '#475569',
        paintMid: '#1E293B',
        paintDark: '#0F172A',
        trimColor: '#E2E8F0',
        cladding: '#0F172A',
        glassTop: '#1E293B',
        glassBottom: '#09090B',
        caliper: '#15803D',
        backdropTop: '#F8FAFC',
        backdropBottom: '#E2E8F0',
      };
  }
}

const AlloyWheel: React.FC<{
  cx: number;
  cy: number;
  r: number;
  spokes?: number;
  caliperColor: string;
  uid: string;
  tireWidth?: number;
}> = ({ cx, cy, r, spokes = 5, caliperColor, uid }) => {
  const rimR = r * 0.66;
  const hubR = r * 0.22;
  const angles = Array.from({ length: spokes }, (_, i) => (i * 360) / spokes);

  return (
    <g>
      {/* Wheel-well dark arch shadow */}
      <circle cx={cx} cy={cy - 1} r={r + 3.2} fill="#09090B" opacity="0.92" />
      {/* Matte rubber tire */}
      <circle cx={cx} cy={cy} r={r} fill={`url(#tire_${uid})`} stroke="#020617" strokeWidth="1" />
      {/* Sidewall groove */}
      <circle cx={cx} cy={cy} r={r * 0.84} fill="none" stroke="#334155" strokeWidth="0.7" opacity="0.7" />
      {/* Brake rotor + caliper */}
      <circle cx={cx} cy={cy} r={rimR * 0.85} fill="#1E293B" />
      <path
        d={`M ${cx + rimR * 0.35} ${cy - rimR * 0.52} A ${rimR * 0.65} ${rimR * 0.65} 0 0 1 ${cx + rimR * 0.68} ${cy - rimR * 0.08}`}
        fill="none"
        stroke={caliperColor}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Outer alloy rim lip */}
      <circle cx={cx} cy={cy} r={rimR} fill="none" stroke="#CBD5E1" strokeWidth="1.6" />
      <circle cx={cx} cy={cy} r={rimR - 1.2} fill="none" stroke="#64748B" strokeWidth="0.7" />
      {/* Multi-spoke alloy blades */}
      {angles.map((deg) => {
        const rad = (deg * Math.PI) / 180;
        const x1 = cx + Math.cos(rad) * hubR;
        const y1 = cy + Math.sin(rad) * hubR;
        const x2 = cx + Math.cos(rad) * (rimR - 0.8);
        const y2 = cy + Math.sin(rad) * (rimR - 0.8);
        return (
          <line
            key={deg}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke="#E2E8F0"
            strokeWidth={spokes > 6 ? '1.35' : '1.75'}
            strokeLinecap="round"
          />
        );
      })}
      {/* Center hub cap */}
      <circle cx={cx} cy={cy} r={hubR} fill="#475569" stroke="#E2E8F0" strokeWidth="0.8" />
      <circle cx={cx} cy={cy} r={hubR * 0.45} fill={caliperColor} />
    </g>
  );
};

export const VehicleIllustration: React.FC<VehicleIllustrationProps> = ({
  modelId,
  className = '',
  showPlate = true,
  plateText,
  label,
}) => {
  const uid = useId().replace(/:/g, '_');
  const spec = resolveVehicleVisual(modelId);
  const plate = plateText ?? spec.plate;

  // True-to-life 3/4 side-profile orthographic proportions inside 320x140
  const rearX = spec.style === 'compact' ? 86 : spec.style === 'sedan' ? 82 : 80;
  const frontX = spec.style === 'compact' ? 232 : spec.style === 'sedan' ? 238 : 238;
  const wheelY = spec.style === 'bakkie' || spec.style === 'defender' || spec.style === 'presidential' ? 105 : 107;
  const wheelR =
    spec.style === 'compact'
      ? 16.5
      : spec.style === 'sedan'
      ? 17.5
      : spec.style === 'presidential'
      ? 19.5
      : 19;

  return (
    <div className={`overflow-hidden rounded-xl border border-slate-200/90 bg-white ${className}`}>
      <svg
        viewBox="0 0 320 140"
        className="block h-auto w-full"
        role="img"
        aria-label={label ?? spec.title}
        data-testid={`vehicle-illustration-${modelId}`}
      >
        <defs>
          <linearGradient id={`bg_${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={spec.backdropTop} />
            <stop offset="100%" stopColor={spec.backdropBottom} />
          </linearGradient>
          <linearGradient id={`paint_${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={spec.paintTop} />
            <stop offset="48%" stopColor={spec.paintMid} />
            <stop offset="100%" stopColor={spec.paintDark} />
          </linearGradient>
          <linearGradient id={`glass_${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={spec.glassTop} />
            <stop offset="100%" stopColor={spec.glassBottom} />
          </linearGradient>
          <radialGradient id={`tire_${uid}`} cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor="#1E293B" />
            <stop offset="75%" stopColor="#0F172A" />
            <stop offset="100%" stopColor="#020617" />
          </radialGradient>
          <linearGradient id={`ground_${uid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#94A3B8" stopOpacity="0" />
            <stop offset="18%" stopColor="#64748B" stopOpacity="0.45" />
            <stop offset="82%" stopColor="#64748B" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#94A3B8" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Studio / Civic Architectural Background */}
        <rect width="320" height="140" fill={`url(#bg_${uid})`} />
        {/* Subtle studio horizon line */}
        <rect x="0" y="114" width="320" height="26" fill="#E2E8F0" opacity="0.45" />
        <line x1="18" y1="114" x2="302" y2="114" stroke={`url(#ground_${uid})`} strokeWidth="1" />

        {/* Subtle Botswana architectural studio grid ticks */}
        <line x1="20" y1="18" x2="54" y2="18" stroke="#94A3B8" strokeWidth="0.7" opacity="0.45" />
        <line x1="20" y1="22" x2="40" y2="22" stroke="#15803D" strokeWidth="1.2" opacity="0.55" />

        {/* Ground Contact Shadow */}
        <ellipse
          cx="160"
          cy={wheelY + wheelR + 1.5}
          rx="126"
          ry="5.5"
          fill="#0F172A"
          opacity="0.22"
        />
        <ellipse
          cx="160"
          cy={wheelY + wheelR + 1}
          rx="106"
          ry="2.6"
          fill="#020617"
          opacity="0.34"
        />

        {/* === 1. COMPACT HATCHBACK === */}
        {spec.style === 'compact' && (
          <g>
            {/* Chassis & 3/4 side body */}
            <path
              d="M 48 99 L 47 83 C 47 76, 51 64, 59 54 L 84 44 C 102 38, 134 38, 166 40 L 204 60 L 254 67 C 266 69, 274 75, 275 84 L 274 99 C 272 103, 267 105, 258 105 L 252 105 A 20 20 0 0 0 212 105 L 106 105 A 20 20 0 0 0 66 105 L 55 105 C 50 105, 48 103, 48 99 Z"
              fill={`url(#paint_${uid})`}
              stroke="#0F172A"
              strokeWidth="1.15"
              strokeLinejoin="round"
            />
            {/* Lower black splitter & sill */}
            <path d="M 106 103 H 212" stroke={spec.cladding} strokeWidth="2.8" />
            <path d="M 49 101 H 66 M 252 101 H 273" stroke={spec.cladding} strokeWidth="2.6" strokeLinecap="round" />

            {/* Greenhouse Windows */}
            <path
              d="M 67 61 L 87 48 C 106 43, 136 43, 162 45 L 195 62 L 67 63 Z"
              fill={`url(#glass_${uid})`}
              stroke="#0F172A"
              strokeWidth="1"
            />
            {/* B-pillar & C-pillar */}
            <line x1="126" y1="44" x2="124" y2="63" stroke="#0F172A" strokeWidth="3.2" />
            <line x1="88" y1="48" x2="84" y2="63" stroke="#0F172A" strokeWidth="2.2" />
            {/* Glass reflection streaks */}
            <polygon points="134,47 148,47 137,61 128,61" fill="#FFFFFF" opacity="0.16" />
            <polygon points="154,47 162,47 152,61 146,61" fill="#FFFFFF" opacity="0.12" />

            {/* 1px Body shoulder crease & door shut lines */}
            <path d="M 55 72 Q 140 69 245 73" fill="none" stroke="#FFFFFF" strokeWidth="0.9" opacity="0.35" />
            <path d="M 131 64 V 100 M 189 64 C 191 78, 190 92, 188 100" fill="none" stroke="#0F172A" strokeWidth="0.85" opacity="0.5" />
            {/* Flush door handles */}
            <rect x="111" y="71" width="9" height="2" rx="1" fill={spec.trimColor} />
            <rect x="168" y="71" width="9" height="2" rx="1" fill={spec.trimColor} />
            {/* Wing mirror */}
            <path d="M 183 60 L 192 57 L 194 62 L 185 63 Z" fill={spec.paintDark} stroke="#0F172A" strokeWidth="0.8" />
            {/* Projector headlight & LED DRL */}
            <path d="M 254 74 L 272 78 L 270 84 L 252 81 Z" fill="#F8FAFC" stroke="#0F172A" strokeWidth="0.8" />
            <line x1="255" y1="81" x2="269" y2="83.5" stroke="#38BDF8" strokeWidth="1.2" />
            {/* Rear taillight */}
            <path d="M 49 71 L 60 72 L 58 79 L 48 78 Z" fill="#DC2626" stroke="#7F1D1D" strokeWidth="0.7" />
            {/* Front bumper grille */}
            <path d="M 262 88 H 274 L 272 97 H 260 Z" fill="#0F172A" />
          </g>
        )}

        {/* === 2. DOUBLE-CAB 4X4 BAKKIE (KALAHARI CRUISER) === */}
        {spec.style === 'bakkie' && (
          <g>
            {/* Sports Rollbar & Load Bed Rail */}
            <path
              d="M 118 60 L 106 43 H 84"
              fill="none"
              stroke="#475569"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <line x1="115" y1="44" x2="115" y2="60" stroke="#94A3B8" strokeWidth="1.4" />

            {/* Main Bakkie Chassis + Bed + Cab */}
            <path
              d="M 38 94 L 38 64 L 116 64 L 122 38 C 145 36, 178 36, 198 40 L 222 61 L 269 65 C 279 67, 285 73, 285 83 L 283 96 C 280 99, 274 101, 260 101 A 22 22 0 0 0 216 101 L 102 101 A 22 22 0 0 0 58 101 L 44 101 C 40 101, 38 98, 38 94 Z"
              fill={`url(#paint_${uid})`}
              stroke="#1C1917"
              strokeWidth="1.15"
              strokeLinejoin="round"
            />

            {/* Matte fender flares & side running board */}
            <path
              d="M 55 101 A 24 24 0 0 1 105 101"
              fill="none"
              stroke={spec.cladding}
              strokeWidth="3.8"
            />
            <path
              d="M 213 101 A 24 24 0 0 1 263 101"
              fill="none"
              stroke={spec.cladding}
              strokeWidth="3.8"
            />
            <rect x="108" y="99" width="102" height="3.5" rx="1.5" fill="#1C1917" stroke="#57534E" strokeWidth="0.6" />

            {/* Cab Windows */}
            <path
              d="M 126 60 L 130 42 C 150 40, 177 41, 193 43 L 214 61 Z"
              fill={`url(#glass_${uid})`}
              stroke="#1C1917"
              strokeWidth="1"
            />
            <line x1="168" y1="41" x2="167" y2="61" stroke="#0F172A" strokeWidth="3.2" />
            <polygon points="173,44 185,44 176,59 169,59" fill="#FFFFFF" opacity="0.16" />

            {/* 1px Crease, bed gap & doors */}
            <line x1="40" y1="73" x2="262" y2="73" stroke="#57534E" strokeWidth="0.85" opacity="0.55" />
            <line x1="120" y1="64" x2="120" y2="98" stroke="#1C1917" strokeWidth="1.2" />
            <line x1="166" y1="62" x2="166" y2="98" stroke="#1C1917" strokeWidth="0.85" opacity="0.55" />
            <line x1="210" y1="62" x2="208" y2="96" stroke="#1C1917" strokeWidth="0.85" opacity="0.55" />
            <rect x="150" y="69" width="9" height="2" rx="0.8" fill="#1C1917" />
            <rect x="193" y="69" width="9" height="2" rx="0.8" fill="#1C1917" />
            {/* Mirror */}
            <rect x="200" y="54" width="10" height="6" rx="1.5" fill="#1C1917" />
            {/* 4x4 Badge & Headlight */}
            <rect x="44" y="77" width="18" height="4" rx="1" fill="#D97706" opacity="0.85" />
            <path d="M 267 71 L 283 74 L 281 81 L 265 79 Z" fill="#F8FAFC" stroke="#1C1917" strokeWidth="0.8" />
            <path d="M 38 68 H 45 V 78 H 38 Z" fill="#DC2626" stroke="#7F1D1D" strokeWidth="0.7" />
            {/* Front nudge bar */}
            <path d="M 278 86 H 287 V 98 H 272" fill="none" stroke="#334155" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        )}

        {/* === 3. EXECUTIVE SEDAN === */}
        {spec.style === 'sedan' && (
          <g>
            {/* Three-box Executive Silhouette */}
            <path
              d="M 38 97 L 39 76 C 41 70, 48 67, 68 65 L 106 43 C 128 38, 168 38, 194 45 L 224 63 L 268 68 C 279 70, 285 77, 285 88 L 282 101 C 279 104, 272 106, 260 106 A 20.5 20.5 0 0 0 216 106 L 104 106 A 20.5 20.5 0 0 0 60 106 L 46 106 C 41 106, 38 103, 38 97 Z"
              fill={`url(#paint_${uid})`}
              stroke="#020617"
              strokeWidth="1.15"
              strokeLinejoin="round"
            />
            {/* Lower chrome & sill */}
            <line x1="104" y1="103" x2="216" y2="103" stroke={spec.trimColor} strokeWidth="1.2" opacity="0.7" />
            <line x1="104" y1="105" x2="216" y2="105" stroke="#020617" strokeWidth="2.2" />

            {/* Greenhouse & Chrome Window Surround */}
            <path
              d="M 78 63 L 111 46 C 132 42, 166 42, 189 48 L 215 64 Z"
              fill={`url(#glass_${uid})`}
              stroke={spec.trimColor}
              strokeWidth="1.25"
            />
            <line x1="149" y1="43" x2="147" y2="64" stroke="#020617" strokeWidth="3.2" />
            <line x1="103" y1="51" x2="100" y2="63" stroke="#020617" strokeWidth="2.2" />
            {/* Glazing reflections */}
            <polygon points="156,46 172,47 161,62 150,62" fill="#FFFFFF" opacity="0.18" />
            <polygon points="178,48 186,49 175,62 169,62" fill="#FFFFFF" opacity="0.1" />

            {/* 1px Crisp Shoulder Line & Shut Lines */}
            <path d="M 44 74 Q 155 70 274 75" fill="none" stroke="#FFFFFF" strokeWidth="0.9" opacity="0.32" />
            <path d="M 103 65 C 101 80, 102 91, 105 99 M 150 65 V 101 M 212 65 C 214 78, 213 91, 211 101" fill="none" stroke="#020617" strokeWidth="0.8" opacity="0.55" />
            <rect x="133" y="72" width="10" height="2" rx="0.8" fill={spec.trimColor} />
            <rect x="193" y="72" width="10" height="2" rx="0.8" fill={spec.trimColor} />
            {/* Mirror */}
            <path d="M 199 61 L 209 58 L 210 63 L 201 64 Z" fill={spec.paintTop} stroke="#020617" strokeWidth="0.8" />
            {/* LED Headlight & Tailight */}
            <path d="M 264 74 L 283 78 L 280 84 L 261 81 Z" fill="#F8FAFC" stroke="#020617" strokeWidth="0.8" />
            <line x1="264" y1="81" x2="279" y2="83" stroke="#E0F2FE" strokeWidth="1.2" />
            <path d="M 40 73 L 54 74 L 51 80 L 39 79 Z" fill="#DC2626" stroke="#7F1D1D" strokeWidth="0.7" />
            {/* Front executive grille */}
            <path d="M 271 87 H 284 L 282 97 H 269 Z" fill="#09090B" />
            <line x1="272" y1="90" x2="283" y2="90" stroke={spec.trimColor} strokeWidth="0.8" />
            <line x1="271" y1="93" x2="282" y2="93" stroke={spec.trimColor} strokeWidth="0.8" />
          </g>
        )}

        {/* === 4. SAFARI DEFENDER 4X4 & PRESIDENTIAL ARMORED CRUISER === */}
        {(spec.style === 'defender' || spec.style === 'presidential') && (
          <g>
            {/* Roof Rack (Defender) or Low-profile Roof Rails (Presidential) */}
            {spec.style === 'defender' ? (
              <g>
                <rect x="64" y="31" width="128" height="3.5" rx="1" fill="#0F172A" />
                <line x1="76" y1="34" x2="76" y2="38" stroke="#0F172A" strokeWidth="2" />
                <line x1="126" y1="34" x2="126" y2="38" stroke="#0F172A" strokeWidth="2" />
                <line x1="176" y1="34" x2="176" y2="38" stroke="#0F172A" strokeWidth="2" />
                {/* Rear-mounted spare wheel profile */}
                <rect x="33" y="54" width="9" height="29" rx="3" fill="#0F172A" stroke="#334155" strokeWidth="1" />
              </g>
            ) : (
              <g>
                {/* Chrome roof rail & VIP beacon */}
                <line x1="68" y1="35" x2="188" y2="35" stroke={spec.trimColor} strokeWidth="1.5" />
                {/* Botswana Sky-Blue Presidential Pennant Flag on front fender */}
                <line x1="262" y1="53" x2="262" y2="66" stroke="#FACC15" strokeWidth="1.4" />
                <rect x="262.5" y="53" width="14" height="8.5" rx="0.8" fill="#38BDF8" stroke="#0F172A" strokeWidth="0.6" />
                <rect x="262.5" y="56.1" width="14" height="2.3" fill="#0F172A" stroke="#FFFFFF" strokeWidth="0.45" />
              </g>
            )}

            {/* Full-Size Upright SUV / Armored Cruiser Body */}
            <path
              d="M 42 94 L 44 63 C 46 53, 52 40, 61 36 L 191 36 C 201 38, 214 52, 224 62 L 269 65 C 279 67, 285 74, 285 84 L 283 98 C 280 102, 274 103, 260 103 A 22.5 22.5 0 0 0 216 103 L 102 103 A 22.5 22.5 0 0 0 58 103 L 46 103 C 43 103, 42 99, 42 94 Z"
              fill={`url(#paint_${uid})`}
              stroke="#020617"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />

            {/* Lower cladding & side step */}
            <path
              d="M 55 103 A 24.5 24.5 0 0 1 105 103"
              fill="none"
              stroke={spec.cladding}
              strokeWidth="3.5"
            />
            <path
              d="M 213 103 A 24.5 24.5 0 0 1 263 103"
              fill="none"
              stroke={spec.cladding}
              strokeWidth="3.5"
            />
            <rect x="106" y="100" width="106" height="3.2" rx="1.2" fill="#1E293B" stroke={spec.trimColor} strokeWidth="0.5" />

            {/* Panoramic SUV Windows */}
            <path
              d="M 58 60 L 65 41 H 188 L 214 61 Z"
              fill={`url(#glass_${uid})`}
              stroke={spec.style === 'presidential' ? spec.trimColor : '#0F172A'}
              strokeWidth={spec.style === 'presidential' ? '1.2' : '1'}
            />
            {/* A, B, C, D pillars */}
            <line x1="106" y1="40" x2="104" y2="61" stroke="#020617" strokeWidth="3" />
            <line x1="158" y1="40" x2="157" y2="61" stroke="#020617" strokeWidth="3.4" />
            <polygon points="164,43 180,43 170,59 160,59" fill="#FFFFFF" opacity="0.16" />
            <polygon points="114,43 128,43 118,59 109,59" fill="#FFFFFF" opacity="0.1" />

            {/* 1px Shoulder Crease & Doors */}
            <path d="M 46 69 H 268" stroke="#FFFFFF" strokeWidth="0.85" opacity="0.3" />
            <path d="M 110 62 V 99 M 160 62 V 99 M 208 62 C 210 77, 209 91, 207 99" fill="none" stroke="#020617" strokeWidth="0.85" opacity="0.55" />
            <rect x="142" y="68" width="10" height="2.2" rx="0.8" fill={spec.trimColor} />
            <rect x="191" y="68" width="10" height="2.2" rx="0.8" fill={spec.trimColor} />
            {/* Side mirror */}
            <rect x="199" y="53" width="10" height="6.5" rx="1.6" fill={spec.paintDark} stroke={spec.trimColor} strokeWidth="0.6" />

            {/* Headlights, Grille & Bash Plate */}
            <path d="M 267 70 L 284 73 L 282 81 L 265 79 Z" fill="#F8FAFC" stroke="#020617" strokeWidth="0.8" />
            <line x1="268" y1="79" x2="281" y2="80.5" stroke={spec.style === 'presidential' ? '#FACC15' : '#38BDF8'} strokeWidth="1.2" />
            <path d="M 43 68 H 50 V 79 H 43 Z" fill="#DC2626" stroke="#7F1D1D" strokeWidth="0.7" />
            <path d="M 271 84 H 284 L 282 96 H 269 Z" fill="#09090B" />
            {spec.style === 'presidential' && (
              <>
                <line x1="272" y1="87" x2="283" y2="87" stroke="#FACC15" strokeWidth="1" />
                <line x1="271" y1="91" x2="282" y2="91" stroke="#FACC15" strokeWidth="1" />
              </>
            )}
            {/* Front bash plate */}
            <path d="M 266 99 H 281 L 278 103 H 264 Z" fill="#94A3B8" />
          </g>
        )}

        {/* Wheels (Proportional Alloys) */}
        <AlloyWheel
          cx={rearX}
          cy={wheelY}
          r={wheelR}
          spokes={spec.style === 'presidential' ? 8 : spec.style === 'defender' ? 6 : 5}
          caliperColor={spec.caliper}
          uid={`${uid}_r`}
        />
        <AlloyWheel
          cx={frontX}
          cy={wheelY}
          r={wheelR}
          spokes={spec.style === 'presidential' ? 8 : spec.style === 'defender' ? 6 : 5}
          caliperColor={spec.caliper}
          uid={`${uid}_f`}
        />

        {/* Botswana License Plate Strip */}
        {showPlate && (
          <g transform="translate(16, 118)">
            <rect
              x="0"
              y="0"
              width="70"
              height="14"
              rx="2.5"
              fill={spec.isGov ? '#0F172A' : '#FFFFFF'}
              stroke={spec.isGov ? '#FACC15' : '#1E293B'}
              strokeWidth="0.9"
            />
            <rect x="0.8" y="0.8" width="11" height="12.4" rx="1.8" fill={spec.isGov ? '#FACC15' : '#38BDF8'} />
            <text
              x="6.3"
              y="9.6"
              textAnchor="middle"
              fontSize="5.5"
              fontWeight="900"
              fill="#0F172A"
            >
              BW
            </text>
            <text
              x="41"
              y="9.8"
              textAnchor="middle"
              fontSize="7"
              fontWeight="800"
              fontFamily="ui-monospace, SFMono-Regular, monospace"
              fill={spec.isGov ? '#FACC15' : '#0F172A'}
            >
              {plate}
            </text>
          </g>
        )}

        {/* Model Spec Tag */}
        <text
          x="304"
          y="128"
          textAnchor="end"
          fontSize="7.5"
          fontWeight="800"
          fill="#475569"
          letterSpacing="0.3"
        >
          {spec.title.toUpperCase()}
        </text>
      </svg>
    </div>
  );
};
