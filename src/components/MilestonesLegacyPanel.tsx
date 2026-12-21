import React from 'react';
import {
  FORCE_BADGE_SPECS,
  NATIONAL_MILESTONE_CATALOG,
  ensureMilestoneState,
  formatPlayerDisplayName,
  getActiveRetiredRank,
  getActiveShowroomVehicleSpec,
  getCurrentResidenceSummary,
} from '../game/engine';
import type { GameState } from '../types/game';
import { Award, Car, CheckCircle2, Crown, Home, Lock, Shield, Sparkles, Star } from 'lucide-react';
import { HouseIllustration, type HouseVisualId } from './HouseIllustration';
import { VehicleIllustration, type VehicleModelId } from './VehicleIllustration';

interface MilestonesLegacyPanelProps {
  state: GameState;
}

export const MilestonesLegacyPanel: React.FC<MilestonesLegacyPanelProps> = ({
  state,
}) => {
  const earned = state.nationalMilestones ?? [];
  const parental = state.parentalLegacyMilestones ?? [];
  const earnedIds = new Set(earned.map((m) => m.id));
  const msState = ensureMilestoneState(state);
  const fc = state.forceCareer;
  const retiredRank = getActiveRetiredRank(state);
  const earnedMedals = fc?.medals ?? [];
  const earnedBadges = (fc?.earnedBadges ?? [])
    .map((id) => FORCE_BADGE_SPECS[id])
    .filter((b): b is NonNullable<typeof b> => Boolean(b));
  const showServiceLegacy =
    Boolean(retiredRank) || earnedMedals.length > 0 || earnedBadges.length > 0;
  const res = getCurrentResidenceSummary(state);
  const activeShowroomVehicle = getActiveShowroomVehicleSpec(state);
  const residenceVisualId: HouseVisualId =
    res.officialTier === 'state_house'
      ? 'state_house'
      : res.officialTier === 'mp_residence'
      ? 'mp_residence'
      : res.officialTier === 'gov_house'
      ? 'gov_house'
      : res.mode === 'family_yard'
      ? 'family_yard'
      : res.activeProperty?.id ?? res.showroomEstate?.id ?? 'house_single_room';
  const legacyVehicleId: VehicleModelId | null = activeShowroomVehicle
    ? activeShowroomVehicle.id
    : state.ownedAssets.includes('asset_suv')
    ? 'asset_suv'
    : state.ownedAssets.includes('asset_sedan')
    ? 'asset_sedan'
    : null;

  return (
    <section
      data-testid="milestones-legacy-panel"
      className="rounded-2xl border-2 border-[#15803D]/30 bg-white p-3.5 shadow-xs space-y-2.5"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase text-[#15803D]">
          <Award className="h-4 w-4 text-[#EAB308]" />
          <span>National Milestones &amp; Legacy Hall</span>
        </div>
        <span className="rounded-full bg-amber-100 border border-amber-300 px-2 py-0.5 font-mono-tabular text-[9.5px] font-extrabold text-[#92400E]">
          {earned.length}/{NATIONAL_MILESTONE_CATALOG.length} Unlocked
        </span>
      </div>

      {/* Live Executive Progress Strip */}
      <div className="grid grid-cols-3 gap-1.5 text-center">
        <div className="rounded-xl border border-slate-200 bg-[#FAFAF9] px-1.5 py-1.5">
          <div className="text-[8.5px] font-bold uppercase text-slate-500">Clean Yrs</div>
          <div className="font-mono-tabular text-xs font-extrabold text-[#15803D]">
            {msState.cleanExecutiveYears}/5
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-[#FAFAF9] px-1.5 py-1.5">
          <div className="text-[8.5px] font-bold uppercase text-slate-500">Infra Built</div>
          <div className="font-mono-tabular text-xs font-extrabold text-[#1E293B]">
            {msState.infraProjectsCompleted}/4
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-[#FAFAF9] px-1.5 py-1.5">
          <div className="text-[8.5px] font-bold uppercase text-slate-500">Exec Terms</div>
          <div className="font-mono-tabular text-xs font-extrabold text-[#1E293B]">
            {msState.consecutiveExecutiveTerms}
          </div>
        </div>
      </div>

      {/* Unlocked Career Milestones */}
      <div className="space-y-1.5">
        {NATIONAL_MILESTONE_CATALOG.map((spec) => {
          const unlocked = earned.find((m) => m.id === spec.id);
          return (
            <div
              key={spec.id}
              data-testid={`milestone-row-${spec.id}`}
              className={`rounded-xl border px-2.5 py-2 ${
                unlocked
                  ? 'border-[#15803D]/50 bg-emerald-50/70'
                  : 'border-slate-200 bg-[#FAFAF9]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2 min-w-0">
                  {unlocked ? (
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#15803D]" />
                  ) : (
                    <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                  )}
                  <div className="min-w-0">
                    <div className="text-[11px] font-extrabold text-[#1E293B]">
                      {spec.title}
                    </div>
                    <div className="text-[9.5px] text-slate-600 leading-snug">
                      {unlocked ? unlocked.statHighlight : spec.requirementLabel}
                    </div>
                  </div>
                </div>
                {unlocked && (
                  <span className="shrink-0 rounded bg-[#FACC15] px-1.5 py-0.5 font-mono-tabular text-[8.5px] font-extrabold text-[#1E293B]">
                    {unlocked.achievedYear}
                  </span>
                )}
              </div>
              {unlocked && (
                <div className="mt-1 flex flex-wrap gap-1 pl-5 text-[8.5px] font-extrabold text-[#15803D]">
                  <span>+{unlocked.approvalBonus}% Appr</span>
                  <span>· +{unlocked.influenceBonus} Infl</span>
                  <span>· +{unlocked.followersBonus.toLocaleString('en-US')} Fol</span>
                  <span>· +{unlocked.trustBonus}% Trust</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Uniformed Service Record, Retained Courtesy Rank, Medals & Wings */}
      {showServiceLegacy && (
        <div
          data-testid="service-record-legacy-section"
          className="rounded-xl border border-[#15803D]/40 bg-emerald-50/60 p-2.5 space-y-1.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase text-[#15803D]">
              <Shield className="h-3.5 w-3.5" />
              <span>Uniformed Service Record</span>
            </div>
            {retiredRank && (
              <span className="rounded bg-[#FACC15] px-1.5 py-0.5 text-[8.5px] font-extrabold text-[#1E293B]">
                {formatPlayerDisplayName(state)}
              </span>
            )}
          </div>
          {retiredRank && (
            <div className="text-[9.5px] font-semibold text-slate-700">
              Retained Honour Title:{' '}
              <strong className="text-[#15803D]">
                {retiredRank.title} ({retiredRank.abbrev})
              </strong>{' '}
              · {retiredRank.service === 'police' ? 'Botswana Police Service' : 'Botswana Defence Force'}
            </div>
          )}
          {earnedMedals.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {earnedMedals.map((m) => (
                <span
                  key={m.id}
                  className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[9px] font-extrabold text-[#92400E]"
                >
                  <Star className="h-2.5 w-2.5 text-amber-600" />
                  {m.name} ({m.awardedYear})
                </span>
              ))}
            </div>
          )}
          {earnedBadges.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {earnedBadges.map((b) => (
                <span
                  key={b.id}
                  className="inline-flex items-center gap-1 rounded-md border border-[#15803D]/35 bg-white px-1.5 py-0.5 text-[9px] font-extrabold text-[#15803D]"
                >
                  <Award className="h-2.5 w-2.5" />
                  {b.name}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Parental Legacy (Preserved After Heir Succession) */}
      {parental.length > 0 && (
        <div
          data-testid="parental-legacy-section"
          className="rounded-xl border border-amber-300 bg-amber-50/70 p-2.5 space-y-1.5"
        >
          <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase text-[#92400E]">
            <Crown className="h-3.5 w-3.5" />
            <span>Parental Legacy ({parental.length})</span>
            <Sparkles className="h-3 w-3 ml-auto" />
          </div>
          <div className="space-y-1">
            {parental.slice(0, 8).map((pm) => (
              <div
                key={pm.uid}
                className="flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-white px-2 py-1 text-[9.5px]"
              >
                <div className="min-w-0">
                  <span className="font-extrabold text-[#1E293B]">{pm.title}</span>
                  <span className="ml-1 text-slate-500">
                    ({pm.leaderName}, Gen {pm.generation})
                  </span>
                </div>
                <span className="shrink-0 font-mono-tabular font-bold text-[#92400E]">
                  {pm.achievedYear}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Residence & Fleet Showcase */}
      <div
        data-testid="legacy-residence-fleet"
        className="rounded-xl border border-slate-200 bg-[#FAFAF9] p-2.5 space-y-2"
      >
        <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase text-[#15803D]">
          <Home className="h-3.5 w-3.5" />
          <span>Residence &amp; Fleet Record</span>
        </div>
        <div className={`grid gap-2 ${legacyVehicleId ? 'grid-cols-2' : 'grid-cols-1'}`}>
          <div className="space-y-1">
            <HouseIllustration propertyId={residenceVisualId} label={res.title} />
            <div className="truncate text-center text-[9.5px] font-extrabold text-[#1E293B]">
              {res.title}
            </div>
          </div>
          {legacyVehicleId && (
            <div className="space-y-1">
              <VehicleIllustration
                modelId={legacyVehicleId}
                label={activeShowroomVehicle?.name ?? 'Active Vehicle'}
              />
              <div className="flex items-center justify-center gap-1 truncate text-[9.5px] font-extrabold text-[#1E293B]">
                <Car className="h-3 w-3 shrink-0 text-[#15803D]" />
                <span className="truncate">
                  {activeShowroomVehicle?.name ??
                    (legacyVehicleId === 'asset_suv' ? 'Armored SUV' : 'Executive Sedan')}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {earnedIds.size === 0 && state.office < 4 && !state.isVicePresident && (
        <p className="text-center text-[9.5px] font-semibold text-slate-500">
          Reach Cabinet Minister, Vice President, or President to unlock historic national celebrations.
        </p>
      )}
    </section>
  );
};
