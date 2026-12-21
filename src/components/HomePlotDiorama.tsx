import React from 'react';
import {
  getActiveShowroomVehicleSpec,
  getCurrentResidenceSummary,
  getEffectivePersonalProtectionPct,
} from '../game/engine';
import type { GameState } from '../types/game';
import { Flag, Lock, Shield, Car } from 'lucide-react';
import { HouseIllustration, type HouseVisualId } from './HouseIllustration';
import { VehicleIllustration, type VehicleModelId } from './VehicleIllustration';

interface HomePlotDioramaProps {
  state: GameState;
}

export const HomePlotDiorama: React.FC<HomePlotDioramaProps> = ({ state }) => {
  const res = getCurrentResidenceSummary(state);
  const protectionPct = getEffectivePersonalProtectionPct(state);
  const secTier = state.personalSecurityTier;
  const activeShowroomVehicle = getActiveShowroomVehicleSpec(state);
  const fallbackAssetVehicleId: VehicleModelId | null = activeShowroomVehicle
    ? activeShowroomVehicle.id
    : state.ownedAssets.includes('asset_suv')
    ? 'asset_suv'
    : state.ownedAssets.includes('asset_sedan')
    ? 'asset_sedan'
    : null;
  const activeVehicleLabel = activeShowroomVehicle
    ? activeShowroomVehicle.name
    : state.ownedAssets.includes('asset_suv')
    ? 'Armored Executive SUV'
    : state.ownedAssets.includes('asset_sedan')
    ? 'Executive Sedan'
    : null;

  const isStateHouse = res.officialTier === 'state_house';
  const isMpHouse = res.officialTier === 'mp_residence';
  const isGovHouse = res.officialTier === 'gov_house';
  const isFamilyYard = res.mode === 'family_yard';

  const resolvedHouseId: HouseVisualId = isStateHouse
    ? 'state_house'
    : isMpHouse
    ? 'mp_residence'
    : isGovHouse
    ? 'gov_house'
    : isFamilyYard
    ? 'family_yard'
    : res.activeProperty?.id ?? res.showroomEstate?.id ?? 'house_single_room';

  const houseLabel = isFamilyYard
    ? 'Shared Family Yard · P0 Rent'
    : isStateHouse
    ? 'State House · Official Compound'
    : isMpHouse
    ? 'Official MP / Ministerial Residence'
    : isGovHouse
    ? 'Government Institutional House · P0 Rent'
    : res.activeProperty?.name ?? res.showroomEstate?.name ?? res.title;

  const showSecurityFence =
    isStateHouse || isMpHouse || (!isFamilyYard && secTier >= 1);
  const showGuards =
    isStateHouse || isMpHouse || (!isFamilyYard && secTier >= 2);
  const showCctv = isStateHouse || (!isFamilyYard && secTier >= 1);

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
      <div className="flex items-center justify-between gap-2 px-2.5 pt-2 pb-1.5">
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

      {/* Unified Architectural Elevation */}
      <div className="px-2 pb-2 space-y-1.5">
        <HouseIllustration
          propertyId={resolvedHouseId}
          showSecurityFence={showSecurityFence}
          showCctv={showCctv}
          showGuards={showGuards}
          label={houseLabel}
        />

        {fallbackAssetVehicleId && activeVehicleLabel && (
          <div
            data-testid="home-plot-garage-vehicle"
            className="flex items-center gap-2 rounded-xl border border-slate-200/90 bg-white p-1.5"
          >
            <div className="w-28 shrink-0">
              <VehicleIllustration
                modelId={fallbackAssetVehicleId}
                showPlate={false}
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1 text-[9.5px] font-extrabold uppercase text-[#15803D]">
                <Car className="h-3 w-3 shrink-0" />
                <span>Driveway · Active Vehicle</span>
              </div>
              <div className="truncate text-[11px] font-extrabold text-[#1E293B]">
                {activeVehicleLabel}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
