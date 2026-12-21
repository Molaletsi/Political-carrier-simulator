import React, { useMemo, useState } from 'react';
import {
  CAMPAIGN_BUDGET_PRESETS,
  CAMPAIGN_CAR_COST,
  FLIER_TIERS,
  MAX_CAMPAIGN_CARS,
  PARTY_BADGE_COLORS,
  commitWardCampaignBudget,
  computeCampaignEffortBonus,
  deployCampaignCar,
  distributeCampaignFliers,
  ensureWardCampaignState,
  formatMoney,
  getActiveContestStandings,
  getActiveContestTier,
  getActiveContestedOffice,
  getActiveNominationOffice,
  getEffectiveCampaignTier,
  getOfficeTitle,
  isDefendingIncumbentSeat,
  startCampaignForTier,
  withdrawActiveNomination,
} from '../game/engine';
import type { CampaignTier, FlierTierId, GameState } from '../types/game';
import { CharacterSpeechCard } from './CharacterPortrait';
import { pickNonRepeatingDialogue } from '../data/characterDialogues';
import {
  ArrowUpRight,
  Car,
  FileText,
  MapPin,
  Megaphone,
  ShieldAlert,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';

interface CampaignConsoleProps {
  state: GameState;
  onUpdateState: (next: GameState) => void;
}

type TierFilter = 'all' | 'vdc' | 'councillor' | 'mp';

const TIER_BADGE_LABEL: Record<CampaignTier, string> = {
  vdc: 'VDC',
  councillor: 'Councillor',
  mp: 'MP',
  national: 'National',
};

export const CampaignConsole: React.FC<CampaignConsoleProps> = ({
  state,
  onUpdateState,
}) => {
  const [budgetDraft, setBudgetDraft] = useState<number>(5000);
  const [tierFilter, setTierFilter] = useState<TierFilter>('all');
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const campaign = useMemo(
    () => state.wardCampaign ?? ensureWardCampaignState(state),
    [state]
  );
  const activeTier = getEffectiveCampaignTier(state);
  const activeNominationOffice = getActiveNominationOffice(state);
  const lockedContestTier = getActiveContestTier(state);
  const councillorUnlocked = activeTier !== 'vdc';
  const mpUnlocked = activeTier === 'mp' || activeTier === 'national';
  const effort = computeCampaignEffortBonus(campaign);
  const locked = state.inPrisonYears > 0;
  const sabotageActive =
    Boolean(state.leadershipSabotage?.active) &&
    state.leadershipSabotage?.partyId === state.playerPartyId;

  const isNominatedLocked = activeNominationOffice !== null;
  const activeNomTitle = isNominatedLocked
    ? getOfficeTitle(activeNominationOffice, state.route)
    : null;

  // Strict single contest-tier filter: when nominated (or active), NEVER mix tiers
  const displayTier: Exclude<CampaignTier, 'national'> = isNominatedLocked
    ? lockedContestTier
    : tierFilter === 'vdc' || tierFilter === 'councillor' || tierFilter === 'mp'
    ? (tierFilter === 'councillor' && !councillorUnlocked) ||
      (tierFilter === 'mp' && !mpUnlocked)
      ? lockedContestTier
      : tierFilter
    : lockedContestTier;

  const activeContested = getActiveContestedOffice(state);
  const isDefendingDisplayTier = isDefendingIncumbentSeat(state, displayTier);
  const standings = getActiveContestStandings(state, displayTier).filter(
    (r) => !r.isPlayer || activeContested === displayTier
  );
  const availableFilters: TierFilter[] = isNominatedLocked
    ? [lockedContestTier]
    : ['vdc', ...(councillorUnlocked ? (['councillor'] as const) : []), ...(mpUnlocked ? (['mp'] as const) : [])];

  const townName =
    state.settlements.find((s) => s.kind === 'Town')?.name ??
    state.settlements.find((s) => s.id !== state.settlements[0]?.id)?.name ??
    'Regional Town';

  const topRival = standings.find((r) => !r.isPlayer) ?? null;
  const playerRow = standings.find((r) => r.isPlayer) ?? null;
  const rivalDiff = playerRow && topRival ? playerRow.supportPct - topRival.supportPct : -10;
  const rivalSit =
    Math.abs(rivalDiff) <= 3
      ? 'close_race'
      : rivalDiff > 3
      ? 'trailing_pct'
      : 'leading_pct';
  const rivalQuote = useMemo(() => {
    if (!topRival) return '';
    return pickNonRepeatingDialogue('rival', rivalSit).line.text;
  }, [topRival?.id, rivalSit, state.year]);

  const handleCommitBudget = () => {
    const res = commitWardCampaignBudget(state, budgetDraft);
    setNotice({ ok: res.ok, text: res.message });
    if (res.ok) onUpdateState(res.state);
  };

  const handleDeployCar = () => {
    const res = deployCampaignCar(state, 1);
    setNotice({ ok: res.ok, text: res.message });
    if (res.ok) onUpdateState(res.state);
  };

  const handleDistributeFliers = (tierId: Exclude<FlierTierId, 'none'>) => {
    const res = distributeCampaignFliers(state, tierId);
    setNotice({ ok: res.ok, text: res.message });
    if (res.ok) onUpdateState(res.state);
  };

  const handleUnlockTier = (targetTier: 'councillor' | 'mp') => {
    const res = startCampaignForTier(state, targetTier);
    setNotice({ ok: true, text: res.message });
    onUpdateState(res.state);
  };

  return (
    <section className="rounded-2xl border-2 border-[#15803D]/35 bg-white p-3.5 shadow-sm space-y-3">
      {/* Header & Effort Summary */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[10px] font-extrabold tracking-wider text-[#15803D] uppercase">
            <Megaphone className="h-3.5 w-3.5" />
            <span>Ward Campaign Console</span>
          </div>
          <h3 className="truncate text-xs font-extrabold text-[#1E293B]">
            {state.homeWard}, {state.homeVillage} · {townName}
          </h3>
          <div className="mt-0.5 text-[9.5px] font-bold text-slate-500">
            Active Stage: <span className="text-[#15803D] uppercase">{TIER_BADGE_LABEL[activeTier]}</span>
          </div>
        </div>
        <div className="shrink-0 text-right">
          <div className="rounded-lg bg-emerald-100 px-2 py-0.5 font-mono-tabular text-[10px] font-extrabold text-[#15803D]">
            +{effort.totalOddsBonus}% Vote Odds
          </div>
          <div className="mt-0.5 font-mono-tabular text-[9.5px] font-bold text-slate-500">
            Spent {formatMoney(effort.totalSpend)}
          </div>
        </div>
      </div>

      {/* Breakdown Strip */}
      <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/60 p-2 text-center">
        <div>
          <div className="text-[9px] font-bold uppercase text-slate-500">Budget</div>
          <div className="font-mono-tabular text-[11px] font-extrabold text-[#15803D]">
            +{effort.budgetBonus}%
          </div>
        </div>
        <div>
          <div className="text-[9px] font-bold uppercase text-slate-500">
            Cars ({campaign.carsDeployed}/{MAX_CAMPAIGN_CARS})
          </div>
          <div className="font-mono-tabular text-[11px] font-extrabold text-[#15803D]">
            +{effort.carBonus}%
          </div>
        </div>
        <div>
          <div className="text-[9px] font-bold uppercase text-slate-500">Fliers</div>
          <div className="font-mono-tabular text-[11px] font-extrabold text-[#15803D]">
            +{effort.flierBonus}%
          </div>
        </div>
      </div>

      {effort.diminishingReturnsActive && (
        <div className="flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[10px] font-bold text-[#92400E]">
          <TrendingUp className="h-3.5 w-3.5 shrink-0" />
          <span>
            Diminishing returns active — extra cash still helps, but money alone cannot guarantee 100%.
          </span>
        </div>
      )}

      {sabotageActive && state.leadershipSabotage && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-300 bg-rose-50 px-2.5 py-2 text-[10px] font-bold text-rose-800">
          <ShieldAlert className="h-3.5 w-3.5 shrink-0 mt-0.5 text-rose-600" />
          <div>
            <span className="font-extrabold">Leadership Sabotage Active:</span>{' '}
            {state.leadershipSabotage.offenderName} is slashing your backing by{' '}
            <span className="font-mono-tabular">-{state.leadershipSabotage.backingPenaltyPct}%</span>{' '}
            ({state.leadershipSabotage.yearsRemaining} yr left). Endorsements blocked.
          </div>
        </div>
      )}

      {notice && (
        <div
          className={`rounded-xl border px-2.5 py-1.5 text-[10.5px] font-bold ${
            notice.ok
              ? 'border-emerald-300 bg-emerald-50 text-[#15803D]'
              : 'border-rose-300 bg-rose-50 text-rose-700'
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* 1. Set Campaign Budget */}
      <div className="rounded-xl border border-slate-200 bg-[#FAFAF9] p-2.5 space-y-2">
        <div className="flex items-center justify-between text-[11px] font-extrabold text-[#1E293B]">
          <span className="inline-flex items-center gap-1">
            <Wallet className="h-3.5 w-3.5 text-[#15803D]" />
            Set Campaign Budget
          </span>
          <span className="font-mono-tabular text-[#15803D]">
            {formatMoney(budgetDraft)}
          </span>
        </div>
        <input
          type="range"
          min={1000}
          max={100000}
          step={1000}
          value={budgetDraft}
          disabled={locked}
          onChange={(e) => setBudgetDraft(Number(e.target.value))}
          aria-label="Campaign Budget Slider"
          className="w-full accent-[#15803D]"
        />
        <div className="flex flex-wrap gap-1">
          {CAMPAIGN_BUDGET_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setBudgetDraft(preset)}
              className={`rounded-lg border px-2 py-1 font-mono-tabular text-[9.5px] font-extrabold transition-colors ${
                budgetDraft === preset
                  ? 'border-[#15803D] bg-[#15803D] text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:border-[#15803D]'
              }`}
            >
              {formatMoney(preset)}
            </button>
          ))}
        </div>
        <button
          type="button"
          disabled={locked || state.bankBalance < budgetDraft}
          onClick={handleCommitBudget}
          className="btn-civic w-full rounded-xl border border-[#1E293B] bg-[#FACC15] py-2 text-[11px] font-extrabold text-[#1E293B] hover:brightness-105 disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400"
        >
          Commit {formatMoney(budgetDraft)} (Ledger Deducted)
        </button>
      </div>

      {/* 2. Deploy Campaign Cars */}
      <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#FAFAF9] p-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-1 text-[11px] font-extrabold text-[#1E293B]">
            <Car className="h-3.5 w-3.5 text-[#15803D]" />
            <span>Deploy Campaign Cars</span>
          </div>
          <div className="text-[10px] text-slate-600">
            {campaign.carsDeployed}/{MAX_CAMPAIGN_CARS} active · Door-to-door &amp; convoy reach
          </div>
        </div>
        <button
          type="button"
          disabled={
            locked ||
            campaign.carsDeployed >= MAX_CAMPAIGN_CARS ||
            state.bankBalance < CAMPAIGN_CAR_COST
          }
          onClick={handleDeployCar}
          className="btn-civic shrink-0 rounded-xl border border-[#15803D] bg-emerald-50 px-3 py-1.5 text-[10.5px] font-extrabold text-[#15803D] hover:bg-emerald-100 disabled:opacity-45"
        >
          {campaign.carsDeployed >= MAX_CAMPAIGN_CARS
            ? 'Fleet Full'
            : `+1 Car (${formatMoney(CAMPAIGN_CAR_COST)})`}
        </button>
      </div>

      {/* 3. Print & Distribute Fliers */}
      <div className="rounded-xl border border-slate-200 bg-[#FAFAF9] p-2.5 space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-extrabold text-[#1E293B]">
          <span className="inline-flex items-center gap-1">
            <FileText className="h-3.5 w-3.5 text-[#15803D]" />
            Print &amp; Distribute Fliers
          </span>
          <span className="text-[9.5px] font-bold uppercase text-slate-500">
            Tier: {campaign.flierTier === 'none' ? 'None' : campaign.flierTier.replace('_', ' ')}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {FLIER_TIERS.map((tier) => (
            <button
              key={tier.id}
              type="button"
              disabled={locked || state.bankBalance < tier.cost}
              onClick={() => handleDistributeFliers(tier.id)}
              className="btn-civic rounded-xl border border-slate-300 bg-white p-2 text-left hover:border-[#15803D] disabled:opacity-45"
            >
              <div className="text-[10px] font-extrabold text-[#1E293B]">
                {tier.label}
              </div>
              <div className="font-mono-tabular text-[10px] font-extrabold text-[#15803D]">
                {formatMoney(tier.cost)}
              </div>
              <div className="text-[9px] text-slate-500">{tier.printCount}</div>
            </button>
          ))}
        </div>
      </div>

      {/* 4. Strict Contest-Tier Named Local Party Rivals + Player Standings */}
      <div className="space-y-2 pt-1 border-t border-slate-200">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 text-[11px] font-extrabold text-[#1E293B]">
            <Users className="h-3.5 w-3.5 text-[#15803D]" />
            <span>Named Local Party Rivals</span>
          </div>
          <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-mono-tabular text-[9px] font-extrabold text-[#15803D] uppercase">
            {TIER_BADGE_LABEL[displayTier]} Race · Sorted %
          </span>
        </div>

        {isNominatedLocked && activeNomTitle && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[10px] font-bold text-[#92400E]">
            <span>
              Locked to your active <strong>{activeNomTitle}</strong> nomination (1 office at a time).
            </span>
            <button
              type="button"
              disabled={locked}
              onClick={() => {
                const res = withdrawActiveNomination(state);
                setNotice({ ok: res.ok, text: res.message });
                if (res.ok) onUpdateState(res.state);
              }}
              className="shrink-0 rounded-md border border-amber-500 bg-white px-2 py-0.5 text-[9.5px] font-extrabold text-[#92400E] hover:bg-amber-100 disabled:opacity-45"
            >
              Withdraw
            </button>
          </div>
        )}

        <p className="text-[10px] text-slate-500">
          {activeContested === displayTier
            ? `Showing ONLY ${TIER_BADGE_LABEL[displayTier]} contenders alongside your support % (sorted highest first).`
            : state.playerPartyId === 'IND'
            ? `Not contesting ${TIER_BADGE_LABEL[displayTier]} — showing NPC rivals only. Register as an Independent in Party HQ to enter.`
            : `Not nominated for ${TIER_BADGE_LABEL[displayTier]} — showing NPC rivals only. Win a primary in Party HQ to appear on this race.`}
        </p>

        {availableFilters.length > 1 && (
          <div
            className={`grid gap-1 rounded-lg bg-slate-100 p-0.5 ${
              availableFilters.length === 3 ? 'grid-cols-3' : 'grid-cols-2'
            }`}
          >
            {availableFilters.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setTierFilter(f)}
                className={`rounded-md py-1 text-[9.5px] font-extrabold transition-colors ${
                  displayTier === f
                    ? 'bg-white text-[#15803D] shadow-xs'
                    : 'text-slate-600 hover:text-[#1E293B]'
                }`}
              >
                {f === 'all' ? 'All' : TIER_BADGE_LABEL[f]}
              </button>
            ))}
          </div>
        )}

        <div className="space-y-1.5">
          {standings.map((row, idx) => {
            const badgeColor =
              PARTY_BADGE_COLORS[
                row.partyId as keyof typeof PARTY_BADGE_COLORS
              ] ?? '#475569';
            const isLeader = idx === 0;
            return (
              <div
                key={row.id}
                className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 ${
                  row.isPlayer
                    ? 'border-[#15803D] bg-emerald-50/80 ring-1 ring-[#15803D]/25'
                    : 'border-slate-200 bg-[#FAFAF9]'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono-tabular text-[9.5px] font-extrabold text-slate-500">
                      #{idx + 1}
                    </span>
                    <span
                      className="shrink-0 rounded px-1.5 py-0.5 text-[9px] font-extrabold text-white"
                      style={{ backgroundColor: badgeColor }}
                    >
                      {row.partyId}
                    </span>
                    <span className="truncate text-[11px] font-extrabold text-[#1E293B]">
                      {row.name}
                      {row.isPlayer ? ' (You)' : ''}
                    </span>
                    {row.isPlayer && isDefendingDisplayTier && (
                      <span className="rounded bg-[#FACC15] px-1.5 py-0.5 text-[8.5px] font-extrabold text-[#1E293B] uppercase">
                        Defending Seat
                      </span>
                    )}
                    {isLeader && (
                      <span className="rounded bg-[#FACC15] px-1.5 py-0.5 text-[8.5px] font-extrabold text-[#1E293B] uppercase">
                        Leading
                      </span>
                    )}
                    <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[8.5px] font-extrabold text-[#15803D] uppercase">
                      {TIER_BADGE_LABEL[row.officeTier]}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-1 text-[9.5px] text-slate-500">
                    <MapPin className="h-2.5 w-2.5" />
                    <span className="truncate font-semibold">
                      {row.roleLabel} · {row.areaName}
                    </span>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="font-mono-tabular text-[11px] font-extrabold text-[#1E293B]">
                    {row.supportPct}%
                  </div>
                  <div className="h-1.5 w-14 overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(100, row.supportPct)}%`,
                        backgroundColor: row.isPlayer ? '#15803D' : badgeColor,
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {topRival && (
          <CharacterSpeechCard
            kind="rival"
            seed={topRival.id || topRival.name}
            mood={rivalDiff > 3 ? 'worried' : 'smug'}
            speakerName={topRival.name}
            speakerRole={`${topRival.partyId} Rival`}
            quote={rivalQuote}
            tone={rivalDiff > 3 ? 'emerald' : 'rose'}
            compact
          />
        )}

        {/* Progressive Campaign Tier Unlock Controls */}
        {!isNominatedLocked && (!councillorUnlocked || !mpUnlocked) && (
          <div className="grid gap-1.5 pt-1">
            {!councillorUnlocked && (
              <button
                type="button"
                disabled={locked}
                onClick={() => handleUnlockTier('councillor')}
                className="btn-civic flex items-center justify-center gap-1.5 rounded-xl border border-[#15803D] bg-emerald-50 py-2 text-[10.5px] font-extrabold text-[#15803D] hover:bg-emerald-100 disabled:opacity-45"
              >
                <span>Start Ward Councillor Campaign (Unlock Ward Rivals)</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            )}
            {councillorUnlocked && !mpUnlocked && (
              <button
                type="button"
                disabled={locked}
                onClick={() => handleUnlockTier('mp')}
                className="btn-civic flex items-center justify-center gap-1.5 rounded-xl border border-[#1E293B] bg-[#FACC15] py-2 text-[10.5px] font-extrabold text-[#1E293B] hover:brightness-105 disabled:opacity-45"
              >
                <span>Start MP Campaign (Unlock Constituency Rivals)</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
