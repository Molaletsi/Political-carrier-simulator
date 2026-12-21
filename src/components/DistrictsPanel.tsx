import React, { useState } from 'react';
import {
  advocateDistrictDevelopment,
  campaignInDistrict,
  canManagePartyAndCabinet,
  endorseDistrictCandidate,
  formatMoney,
  getDistrictLeaderInfo,
  getPartyColorHex,
  getPartyRallyCapacity,
  getPartyRallyDiscount,
  getPartyShort,
} from '../game/engine';
import type { GameState, PartyId } from '../types/game';
import { Hammer, Megaphone, Shield, UserCheck } from 'lucide-react';

interface DistrictsPanelProps {
  state: GameState;
  onUpdateState: (next: GameState) => void;
}

export const DistrictsPanel: React.FC<DistrictsPanelProps> = ({
  state,
  onUpdateState,
}) => {
  const [selectedNpcByDistrict, setSelectedNpcByDistrict] = useState<Record<string, string>>({});
  const pAssets = state.partyAssets[state.playerPartyId];
  const rallyCap = getPartyRallyCapacity(pAssets);
  const ralliesLeft = Math.max(0, rallyCap - pAssets.ralliesUsedThisHalf);
  const discount = getPartyRallyDiscount(pAssets);
  const canEndorse = canManagePartyAndCabinet(state);
  const locked = state.inPrisonYears > 0;
  const ap = state.actionPoints;

  const eligibleNpcs = state.personnel.filter((p) => p.alive && !p.retired);

  return (
    <div className="space-y-3">
      {/* Fleet & Battleground Summary */}
      <div className="rounded-2xl border-2 border-[#15803D]/30 bg-white p-3 shadow-xs space-y-1.5">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-extrabold text-[#15803D] uppercase">
            Districts &amp; Battlegrounds (61 + 6 Spec = 67 Seats)
          </h2>
          <span className="rounded-full bg-[#FACC15] px-2 py-0.5 font-mono-tabular text-[10px] font-extrabold text-[#1E293B]">
            Rallies {ralliesLeft}/{rallyCap}
          </span>
        </div>
        <p className="text-[10px] text-slate-600">
          Every district is contested by BDP, BNF, BCP &amp; AP. Fleet discount:{' '}
          <strong className="text-[#15803D]">{Math.round(discount * 100)}%</strong>. Defend unguarded strongholds or rivals will poach seats!
        </p>
      </div>

      {state.districts.map((dist) => {
        const info = getDistrictLeaderInfo(dist);
        const rallyCost = Math.round((6500 + dist.seats * 240) * (1 - discount));
        const devTreasury = state.office >= 4 && state.stateMetrics.treasury >= 60;
        const devCost = devTreasury ? 0 : 9500;
        const endorsedNpc = dist.endorsedNpcId
          ? state.personnel.find((p) => p.id === dist.endorsedNpcId)
          : null;
        const pickId = selectedNpcByDistrict[dist.id] ?? eligibleNpcs[0]?.id ?? '';

        const statusBadge =
          info.status === 'Safe'
            ? 'bg-emerald-100 text-[#15803D]'
            : info.status === 'Lean'
            ? 'bg-amber-100 text-[#92400E]'
            : 'bg-rose-100 text-rose-700';

        const totalWeight = (Object.values(dist.support) as number[]).reduce((a, b) => a + b, 0) || 1;

        return (
          <section
            key={dist.id}
            className="rounded-2xl border border-slate-200 bg-white p-3 shadow-xs space-y-2"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-xs font-extrabold text-[#1E293B]">{dist.name}</h3>
                  <span className={`rounded px-1.5 py-0 text-[9px] font-extrabold uppercase ${statusBadge}`}>
                    {info.status}
                  </span>
                </div>
                <div className="text-[10px] text-slate-500">
                  {dist.region} · <strong>{dist.seats} Seats</strong> · Need: <strong className="text-[#1E293B]">{dist.topNeed}</strong>
                </div>
              </div>
              <div className="text-right font-mono-tabular text-[10px]">
                <div className="font-extrabold text-[#1E293B]">
                  {getPartyShort(info.leader, state.customParty)} {info.leaderShare}%
                </div>
                <div className="text-slate-500">+{info.margin}% lead</div>
              </div>
            </div>

            {/* Multi-Party Contest Bar */}
            <div className="flex h-2.5 w-full overflow-hidden rounded-full border border-slate-200">
              {(['BDP', 'BNF', 'BCP', 'AP', 'CUSTOM', 'IND'] as PartyId[]).map((pid) => {
                const w = ((dist.support[pid] ?? 0) / totalWeight) * 100;
                if (w < 1) return null;
                return (
                  <div
                    key={pid}
                    style={{
                      width: `${w}%`,
                      backgroundColor: getPartyColorHex(pid, state.customParty),
                    }}
                    title={`${getPartyShort(pid, state.customParty)}: ${Math.round(w)}%`}
                  />
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[9.5px] font-bold text-slate-600">
              {(['BDP', 'BNF', 'BCP', 'AP', 'CUSTOM'] as PartyId[])
                .filter((p) => (dist.support[p] ?? 0) > 0)
                .map((pid) => (
                  <span key={pid} className="inline-flex items-center gap-1">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: getPartyColorHex(pid, state.customParty) }}
                    />
                    {getPartyShort(pid, state.customParty)} {Math.round(((dist.support[pid] ?? 0) / totalWeight) * 100)}%
                  </span>
                ))}
            </div>

            {endorsedNpc && (
              <div className="flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-[10px] font-bold text-[#15803D]">
                <Shield className="h-3 w-3" />
                Endorsed: {endorsedNpc.name} ({formatMoney(dist.endorsedFunded)} backed)
              </div>
            )}

            {/* District Action Buttons */}
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                disabled={locked || ap <= 0 || ralliesLeft <= 0 || state.bankBalance < rallyCost}
                onClick={() => onUpdateState(campaignInDistrict(state, dist.id))}
                className="btn-civic flex items-center justify-center gap-1 rounded-lg border border-[#1E293B] bg-[#FACC15] px-2 py-1.5 text-[10px] font-extrabold text-[#1E293B] hover:brightness-105 disabled:opacity-40"
              >
                <Megaphone className="h-3 w-3" />
                Rally ({formatMoney(rallyCost)})
              </button>

              <button
                type="button"
                disabled={locked || ap <= 0 || (!devTreasury && state.bankBalance < devCost)}
                onClick={() => onUpdateState(advocateDistrictDevelopment(state, dist.id))}
                className="btn-civic flex items-center justify-center gap-1 rounded-lg border border-[#15803D] bg-emerald-50 px-2 py-1.5 text-[10px] font-extrabold text-[#15803D] hover:bg-emerald-100 disabled:opacity-40"
              >
                <Hammer className="h-3 w-3" />
                {devTreasury ? 'Push ($60M)' : `Push (${formatMoney(devCost)})`}
              </button>
            </div>

            {/* Endorse Candidate (Party Leader / President Only) */}
            {canEndorse ? (
              <div className="flex items-center gap-1.5 pt-1 border-t border-slate-100">
                <select
                  aria-label={`Select candidate for ${dist.name}`}
                  value={pickId}
                  onChange={(e) =>
                    setSelectedNpcByDistrict((prev) => ({
                      ...prev,
                      [dist.id]: e.target.value,
                    }))
                  }
                  className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-[#FAFAF9] px-2 py-1 text-[10px] font-bold text-[#1E293B]"
                >
                  {eligibleNpcs.slice(0, 12).map((npc) => (
                    <option key={npc.id} value={npc.id}>
                      {npc.name} (Pop {npc.popularity}%)
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={locked || ap <= 0 || !pickId || state.bankBalance < 12000}
                  onClick={() =>
                    onUpdateState(endorseDistrictCandidate(state, dist.id, pickId, 12000))
                  }
                  className="btn-civic shrink-0 inline-flex items-center gap-1 rounded-lg border border-blue-300 bg-blue-50 px-2 py-1 text-[10px] font-extrabold text-[#2563EB] hover:bg-blue-100 disabled:opacity-40"
                >
                  <UserCheck className="h-3 w-3" />
                  Endorse ($12k)
                </button>
              </div>
            ) : (
              <div className="text-[9.5px] font-semibold text-slate-400">
                Only Party Leader / President can endorse &amp; fund district candidates.
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
};
