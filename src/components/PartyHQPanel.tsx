import React, { useState } from 'react';
import {
  MANIFESTO_PROMISES,
  PARTY_ASSET_CATALOG,
  PARTY_REQUEST_CATALOG,
} from '../game/constants';
import {
  PARTY_BADGE_COLORS,
  PARTY_ROLE_DUTIES,
  PARTY_ROLE_REQUIREMENTS,
  applyForPartyMembership,
  applyForPrimary,
  appointNpcToPartyRole,
  buyPartyAssetFromTreasury,
  canEditPartyManifesto,
  canPlayerControlPartyTreasury,
  computePopulationElectionThresholds,
  decideMemberTreasuryRequest,
  donatePartyPropertyAsset,
  evaluateCongressRoleOdds,
  evaluatePartyMembershipChance,
  formatMoney,
  formatPlayerDisplayName,
  fundDistrictFromPartyTreasury,
  getActiveContestStandings,
  getActiveContestedOffice,
  getActiveNominationOffice,
  getEffectiveCampaignTier,
  getGeneralElectionNominationFee,
  getGeneralElectionWindowStatus,
  getOfficeTitle,
  getPartyHQStatsSnapshot,
  getPartyRallyCapacity,
  getPartyRallyDiscount,
  getPartyShort,
  getPrimaryWindowStatus,
  isDefendingIncumbentSeat,
  isPartyMember,
  isPlaceholderVpName,
  isPlayerLeaderOfOpposition,
  isPlayerPartyTreasurer,
  launchPartyRolePrimary,
  performPartyRoleDuty,
  requestFromPartyTreasury,
  requestPartyPropertyAsset,
  setPartyManifesto,
  skimPartyTreasury,
  startCampaignForTier,
  switchParty,
  withdrawActiveNomination,
  withdrawPrimaryApplication,
} from '../game/engine';
import type {
  GameState,
  ManifestoPromiseId,
  OfficeId,
  PartyAssetKind,
  PartyId,
  PartyStructureRoleId,
} from '../types/game';
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowUpRight,
  Building2,
  Car,
  CheckCircle2,
  Coins,
  Crown,
  Gift,
  HandCoins,
  Lock,
  ScrollText,
  Users,
  XCircle,
} from 'lucide-react';
import { getPartyColorHex } from '../game/engine';
import { PartyEmblemIcon } from './GameArtwork';
import { CharacterAvatar } from './CharacterAvatar';
import { inferNpcGender } from '../game/avatarTraits';

interface PartyHQPanelProps {
  state: GameState;
  onUpdateState: (next: GameState) => void;
  onRunForOffice?: (targetOffice: OfficeId) => void;
}

export const PartyHQPanel: React.FC<PartyHQPanelProps> = ({
  state,
  onUpdateState,
  onRunForOffice,
}) => {
  const [reqNotice, setReqNotice] = useState<string | null>(null);
  const [propNotice, setPropNotice] = useState<string | null>(null);
  const [membershipNotice, setMembershipNotice] = useState<string | null>(null);
  const [roleNotice, setRoleNotice] = useState<{
    role: PartyStructureRoleId;
    title: string;
    ok: boolean;
    text: string;
  } | null>(null);
  const [roleAlertOpen, setRoleAlertOpen] = useState(false);
  const [dutyNotice, setDutyNotice] = useState<string | null>(null);
  const [applyTarget, setApplyTarget] = useState<PartyId>(
    state.playerPartyId === 'IND' ? 'BDP' : state.playerPartyId
  );
  const [selectedRoleForSwap, setSelectedRoleForSwap] =
    useState<PartyStructureRoleId | null>(null);
  const [pendingFloorCross, setPendingFloorCross] = useState<PartyId | null>(null);

  const pShort = getPartyShort(state.playerPartyId, state.customParty);
  const assets = state.partyAssets[state.playerPartyId];
  const structure = state.partyStructures[state.playerPartyId] ?? [];
  const rallyCap = getPartyRallyCapacity(assets);
  const discount = getPartyRallyDiscount(assets);
  const canSetManifesto = canEditPartyManifesto(state);
  const isTreasurer = isPlayerPartyTreasurer(state);
  const controlsTreasury = canPlayerControlPartyTreasury(state);
  const ap = state.actionPoints;
  const locked = state.inPrisonYears > 0;
  const isInd = state.playerPartyId === 'IND';
  const registeredMember = isPartyMember(state, state.playerPartyId);

  const pendingRequests = state.treasuryRequests.filter(
    (r) => r.status === 'pending'
  );
  const partyMembers = state.personnel.filter(
    (p) => p.alive && !p.retired && p.partyId === state.playerPartyId
  );
  const swapCandidates = partyMembers.slice(0, 6);
  const vpSlot = structure.find((s) => s.role === 'vice_president');
  const rulingVpMissing =
    state.route === 'ruling' &&
    (!vpSlot || (!vpSlot.isPlayer && isPlaceholderVpName(vpSlot.holderName)));

  const togglePromise = (pid: ManifestoPromiseId) => {
    if (!canSetManifesto) return;
    const current = assets.manifestoPromises;
    const next = current.includes(pid)
      ? current.filter((x) => x !== pid)
      : current.length < 3
      ? [...current, pid]
      : [...current.slice(1), pid];
    onUpdateState(setPartyManifesto(state, next));
  };

  const getOwnedCount = (kind: PartyAssetKind): number => {
    if (kind === 'sedan') return assets.sedans;
    if (kind === 'bakkie') return assets.bakkies;
    if (kind === 'sound_truck') return assets.soundTrucks;
    if (kind === 'bus') return assets.buses;
    if (kind === 'regional_office') return assets.regionalOffices;
    if (kind === 'rally_ground') return assets.rallyGrounds;
    return 0;
  };

  // MEMBERSHIP APPLICATION GATE (Must be registered member to enter Party HQ)
  if (!isInd && !registeredMember) {
    const evalRes = evaluatePartyMembershipChance(state, applyTarget);
    const cooldownUntil = state.membershipCooldownUntilYear?.[applyTarget] ?? 0;
    const onCooldown = state.year < cooldownUntil;
    const alreadyMemberOfTarget = isPartyMember(state, applyTarget);

    return (
      <div className="space-y-3">
        <section className="rounded-2xl border-2 border-[#EAB308] bg-white p-4 shadow-sm space-y-3">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#1E293B] bg-[#FACC15] text-[#1E293B]">
              <Lock className="h-4 w-4" />
            </div>
            <div>
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#92400E]">
                Party HQ Locked — Membership Required
              </div>
              <h2 className="text-sm font-extrabold text-[#1E293B]">
                Apply for Party Membership
              </h2>
            </div>
          </div>

          <p className="text-[11px] leading-relaxed text-slate-600">
            You cannot walk straight into Party HQ without vetting. Satisfy <strong>all 4 prerequisites</strong> below to qualify for {applyTarget} membership:
          </p>

          <div className="grid grid-cols-4 gap-1.5">
            {(['BDP', 'BNF', 'BCP', 'AP'] as PartyId[]).map((pid) => (
              <button
                key={pid}
                type="button"
                onClick={() => {
                  setApplyTarget(pid);
                  setMembershipNotice(null);
                }}
                className={`btn-civic rounded-xl border py-2 text-xs font-extrabold ${
                  applyTarget === pid
                    ? 'border-[#15803D] bg-[#15803D] text-white'
                    : 'border-slate-200 bg-[#FAFAF9] text-slate-700'
                }`}
              >
                {pid}
              </button>
            ))}
          </div>

          {/* 5-Gate Prerequisite Checklist */}
          <div className="rounded-xl border border-slate-200 bg-[#FAFAF9] p-3 space-y-2">
            <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-slate-700">
              <span>{applyTarget} Membership Checklist</span>
              <span
                className={
                  evalRes.eligible ? 'text-[#15803D]' : 'text-rose-700'
                }
              >
                {evalRes.checks.filter((c) => c.met).length}/{evalRes.checks.length} Met
              </span>
            </div>
            <div className="space-y-1.5">
              {evalRes.checks.map((chk) => (
                <div
                  key={chk.id}
                  data-testid={`membership-check-${chk.id}`}
                  className={`flex items-start gap-2 rounded-lg border px-2.5 py-2 text-[10.5px] ${
                    chk.met
                      ? 'border-emerald-200 bg-emerald-50/70 text-[#15803D]'
                      : 'border-rose-200 bg-rose-50/60 text-rose-800'
                  }`}
                >
                  {chk.met ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-[#15803D]" />
                  ) : (
                    <XCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-1 font-extrabold">
                      <span>{chk.label}</span>
                      <span className="font-mono-tabular text-[10px]">
                        {chk.currentLabel} / {chk.requiredLabel}
                      </span>
                    </div>
                    {!chk.met && (
                      <div className="mt-0.5 text-[9.5px] font-semibold opacity-90">
                        {chk.hint}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-extrabold">
              <span className="text-[#1E293B]">
                {applyTarget} Approval Odds
              </span>
              <span className="font-mono-tabular text-[#15803D]">
                {evalRes.chance}%
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-white ring-1 ring-emerald-200">
              <div
                className="h-full rounded-full bg-[#15803D] transition-all duration-300"
                style={{ width: `${evalRes.chance}%` }}
              />
            </div>
            <div className="flex flex-wrap gap-1 pt-0.5">
              {evalRes.breakdown.map((b) => (
                <span
                  key={b}
                  className="rounded bg-white px-1.5 py-0.5 text-[9.5px] font-bold text-slate-700"
                >
                  {b}
                </span>
              ))}
            </div>
          </div>

          {membershipNotice && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] font-bold text-[#92400E]">
              {membershipNotice}
            </div>
          )}

          {onCooldown && !alreadyMemberOfTarget && (
            <div className="rounded-lg bg-rose-50 px-3 py-1.5 text-[10.5px] font-bold text-rose-700">
              Cooldown Active: You may re-apply to {applyTarget} in {cooldownUntil}.
            </div>
          )}

          <button
            type="button"
            disabled={locked || ap <= 0 || onCooldown || !evalRes.eligible}
            onClick={() => {
              const res = applyForPartyMembership(state, applyTarget);
              setMembershipNotice(res.message);
              onUpdateState(res.state);
            }}
            className="btn-civic w-full rounded-xl border border-[#1E293B] bg-[#FACC15] py-2.5 text-xs font-extrabold text-[#1E293B] hover:brightness-105 disabled:opacity-45"
          >
            {onCooldown
              ? `Re-apply to ${applyTarget} in ${cooldownUntil}`
              : !evalRes.eligible
              ? `Meet All 5 Requirements to Apply (${evalRes.checks.filter((c) => c.met).length}/5)`
              : `Submit ${applyTarget} Membership Form (1 AP)`}
          </button>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {isInd && (
        <section className="flex items-start gap-2.5 rounded-2xl border-2 border-[#EAB308] bg-amber-50 p-3.5 text-[11px] text-[#92400E] shadow-xs">
          <Lock className="h-4 w-4 shrink-0 mt-0.5 text-[#B45309]" />
          <div className="space-y-1">
            <div className="text-[11px] font-extrabold uppercase text-[#1E293B]">
              Independent Candidate Restrictions
            </div>
            <p className="font-semibold leading-relaxed">
              As an Independent, you can only contest <strong>VDC Member</strong>,{' '}
              <strong>Ward Councillor</strong>, and <strong>MP</strong> elections.{' '}
              <strong>Party Leadership</strong>, <strong>Vice President</strong>,{' '}
              <strong>President</strong>, and <strong>Leader of the Opposition</strong> are
              locked until you join a political party below.
            </p>
          </div>
        </section>
      )}

      {/* Party Fleet & Treasury Banner */}
      <section className="rounded-2xl border-2 border-[#15803D]/30 bg-white p-3.5 shadow-xs space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Car className="h-4 w-4 text-[#15803D]" />
            <h2 className="text-xs font-extrabold text-[#15803D] uppercase">
              {pShort} HQ &amp; Treasury
            </h2>
          </div>
          <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-mono-tabular text-[10px] font-extrabold text-[#15803D]">
            {rallyCap} Rallies / 6m
          </span>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#1E293B]">
            <Coins className="h-4 w-4 text-[#EAB308]" />
            <span>{pShort} Party Treasury</span>
          </div>
          <span
            className={`font-mono-tabular text-sm font-black ${
              assets.partyTreasury < 15000 ? 'text-rose-600' : 'text-[#15803D]'
            }`}
          >
            {formatMoney(assets.partyTreasury)}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-semibold text-slate-600">
          <span>
            Members: <strong className="text-[#15803D]">{(assets.partyMembersCount ?? 1200).toLocaleString()}</strong>
          </span>
          <span>
            Branches: <strong className="text-[#15803D]">{assets.partyBranchesCount ?? 14}</strong>
          </span>
          <span>
            Elders: <strong className="text-[#15803D]">{state.eldersGoodwill ?? 35}%</strong>
          </span>
          <span>
            HQ: <strong>{assets.headOffice ? 'Owned' : 'Leased'}</strong> · Disc{' '}
            <strong className="text-[#15803D]">{Math.round(discount * 100)}%</strong>
          </span>
        </div>

        {assets.partyDebt > 0 && (
          <div className="rounded-lg bg-rose-50 px-2.5 py-1 text-[10px] font-bold text-rose-700">
            Party Campaign Debt: {formatMoney(assets.partyDebt)} (default risks sheriff auction!)
          </div>
        )}

        {/* FULL POLITICAL PARTY STATS PANEL */}
        {(() => {
          const snap = getPartyHQStatsSnapshot(state);
          const statRows: { label: string; value: string; tone?: string }[] = [
            { label: 'Party ID', value: snap.partyId },
            { label: 'Your Role', value: snap.playerPartyRole },
            { label: 'Party Leader', value: snap.isPartyLeader ? 'Yes' : 'No', tone: snap.isPartyLeader ? 'text-[#15803D]' : undefined },
            { label: 'HQ Status', value: snap.headOfficeOwned ? 'Owned' : 'Leased' },
            { label: 'Treasury', value: formatMoney(snap.treasury), tone: snap.treasury < 15000 ? 'text-rose-700' : 'text-[#15803D]' },
            { label: 'Party Debt', value: formatMoney(snap.debt), tone: snap.debt > 0 ? 'text-rose-700' : undefined },
            { label: 'Members', value: snap.membersCount.toLocaleString('en-US') },
            { label: 'Branches', value: String(snap.branchesCount) },
            { label: 'Confidence', value: `${snap.partyConfidence}%` },
            { label: 'Tenure', value: `${snap.partyMembershipYears} yrs` },
            { label: 'Elders Goodwill', value: `${snap.eldersGoodwill}%` },
            { label: 'Primary Bonus', value: `+${snap.primaryBackingBonus}%` },
            { label: 'Your Loyalty', value: `${snap.playerLoyalty}%` },
            { label: 'Rallies Used', value: `${snap.ralliesUsedThisHalf}/${snap.rallyCap}` },
            { label: 'Rally Discount', value: `${snap.rallyDiscountPct}%` },
            { label: 'Manifesto Pledges', value: `${snap.manifestoCount}/3` },
            { label: 'Sedans', value: String(snap.sedans) },
            { label: 'Bakkies', value: String(snap.bakkies) },
            { label: 'Sound Trucks', value: String(snap.soundTrucks) },
            { label: 'Campaign Buses', value: String(snap.buses) },
            { label: 'Regional Offices', value: String(snap.regionalOffices) },
            { label: 'Rally Grounds', value: String(snap.rallyGrounds) },
            { label: 'Your Donations', value: formatMoney(snap.playerSponsoredTotal), tone: 'text-[#15803D]' },
            { label: 'Embezzled Total', value: formatMoney(snap.treasurerEmbezzledTotal), tone: snap.treasurerEmbezzledTotal > 0 ? 'text-rose-700' : undefined },
          ];
          return (
            <div
              data-testid="party-hq-full-stats"
              className="rounded-xl border border-emerald-200 bg-[#FAFAF9] p-2.5 space-y-2"
            >
              <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-[#15803D]">
                <span>Full Political Party Statistics</span>
                <span className="font-mono-tabular text-slate-500">{statRows.length} Stats</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
                {statRows.map((row) => (
                  <div
                    key={row.label}
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1"
                  >
                    <div className="truncate text-[8.5px] font-bold uppercase text-slate-500">
                      {row.label}
                    </div>
                    <div className={`truncate font-mono-tabular text-[10.5px] font-extrabold ${row.tone ?? 'text-[#1E293B]'}`}>
                      {row.value}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}
      </section>

      {/* DEDICATED PARTY PROPERTY & FLEET PANEL (Request & Donate buttons next to every asset!) */}
      {!isInd && (
        <section className="rounded-2xl border-2 border-[#15803D]/35 bg-white p-3.5 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#1E293B] uppercase">
              <Building2 className="h-4 w-4 text-[#15803D]" />
              <span>Party Property &amp; Fleet</span>
            </div>
            <span className="font-mono-tabular text-[10px] font-bold text-[#15803D]">
              Cash {formatMoney(state.bankBalance)}
            </span>
          </div>

          <p className="text-[10px] text-slate-600">
            <strong>Request</strong> allocates an asset from the treasury for your ward/district. <strong>Donate</strong> funds one personally to boost Loyalty, Elders Goodwill, and Primary backing.
          </p>

          {propNotice && (
            <div className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-[10px] font-bold text-[#92400E]">
              {propNotice}
            </div>
          )}

          {/* Head Office status row */}
          <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/50 px-2.5 py-2 text-[11px]">
            <div>
              <div className="font-extrabold text-[#1E293B]">Party Head Office</div>
              <div className="text-[9.5px] text-slate-600">
                {assets.headOffice ? 'Permanent National HQ Building' : 'Leased Offices'}
              </div>
            </div>
            <span className="rounded-md bg-white px-2 py-0.5 text-[10px] font-extrabold text-[#15803D]">
              {assets.headOffice ? 'OWNED' : 'LEASED'}
            </span>
          </div>

          <div className="space-y-1.5">
            {PARTY_ASSET_CATALOG.map((item) => {
              const ownedCount = getOwnedCount(item.id);
              const canDonate = !locked && ap > 0 && state.bankBalance >= item.cost;
              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-200 bg-[#FAFAF9] p-2.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {item.category === 'vehicle' ? (
                        <Car className="h-3.5 w-3.5 shrink-0 text-[#15803D]" />
                      ) : (
                        <Building2 className="h-3.5 w-3.5 shrink-0 text-[#2563EB]" />
                      )}
                      <div className="min-w-0">
                        <div className="truncate text-[11px] font-extrabold text-[#1E293B]">
                          {item.name}
                        </div>
                        <div className="truncate text-[9px] text-slate-500">
                          {item.effect}
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-md bg-white border border-slate-200 px-1.5 py-0.5 font-mono-tabular text-[10px] font-black text-[#1E293B]">
                      ×{ownedCount}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      disabled={locked || ap <= 0}
                      onClick={() => {
                        const res = requestPartyPropertyAsset(state, item.id);
                        setPropNotice(res.message);
                        onUpdateState(res.state);
                      }}
                      className="btn-civic flex items-center justify-center gap-1 rounded-lg border border-[#15803D] bg-emerald-50 py-1.5 text-[10px] font-extrabold text-[#15803D] hover:bg-emerald-100 disabled:opacity-40"
                    >
                      <HandCoins className="h-3 w-3" />
                      <span>Request ({formatMoney(Math.round(item.cost * 0.35))})</span>
                    </button>
                    <button
                      type="button"
                      disabled={!canDonate}
                      onClick={() => {
                        onUpdateState(donatePartyPropertyAsset(state, item.id));
                        setPropNotice(
                          `Donated ${item.name} to ${pShort}! +Loyalty, +Elders Goodwill, +Primary Backing.`
                        );
                      }}
                      className="btn-civic flex items-center justify-center gap-1 rounded-lg border border-[#1E293B] bg-[#FACC15] py-1.5 text-[10px] font-extrabold text-[#1E293B] hover:brightness-105 disabled:opacity-40"
                    >
                      <Gift className="h-3 w-3" />
                      <span>Donate ({formatMoney(item.cost)})</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* REQUEST CASH / STIPEND FROM PARTY TREASURY */}
      {!isInd && (
        <section className="rounded-2xl border border-[#EAB308]/70 bg-white p-3.5 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#1E293B] uppercase">
              <HandCoins className="h-4 w-4 text-[#EAB308]" />
              <span>Campaign Stipends &amp; Materials</span>
            </div>
            <span className="text-[9.5px] font-extrabold text-[#15803D]">
              Loyalty {state.stats.loyalty}% · Inf {state.influence}
            </span>
          </div>
          {reqNotice && (
            <div className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-[10px] font-bold text-[#92400E]">
              {reqNotice}
            </div>
          )}
          <div className="space-y-1.5">
            {PARTY_REQUEST_CATALOG.map((item) => (
              <div
                key={item.kind}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#FAFAF9] p-2"
              >
                <div className="min-w-0">
                  <div className="truncate text-[11px] font-extrabold text-[#1E293B]">
                    {item.label}
                  </div>
                  <div className="text-[9px] text-slate-600">{item.effectHint}</div>
                </div>
                <button
                  type="button"
                  disabled={locked || ap <= 0}
                  onClick={() => {
                    const res = requestFromPartyTreasury(state, item.kind);
                    setReqNotice(res.message);
                    onUpdateState(res.state);
                  }}
                  className="btn-civic shrink-0 rounded-lg border border-[#15803D] bg-emerald-50 px-2.5 py-1.5 text-[9.5px] font-extrabold text-[#15803D] hover:bg-emerald-100 disabled:opacity-40"
                >
                  Request ({formatMoney(item.cost)})
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* PLAYABLE PARTY TREASURER COMMAND DESK */}
      {!isInd && controlsTreasury && (
        <section className="rounded-2xl border-2 border-[#15803D] bg-emerald-50/70 p-3.5 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#15803D] uppercase">
              <Crown className="h-4 w-4 text-[#EAB308]" />
              <span>{isTreasurer ? 'Treasurer Control Desk' : 'Leader Treasury Oversight'}</span>
            </div>
            <span className="font-mono-tabular text-[10px] font-extrabold text-[#15803D]">
              {formatMoney(assets.partyTreasury)}
            </span>
          </div>

          {assets.partyTreasury < 15000 && (
            <div className="flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1.5 text-[10px] font-extrabold text-rose-700">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span>DANGER: Treasury below P15,000! Chairman may fire &amp; expel you at year-end.</span>
            </div>
          )}

          <div className="space-y-1.5">
            <div className="text-[10px] font-extrabold uppercase text-slate-600">
              Pending Member Requests ({pendingRequests.length})
            </div>
            {pendingRequests.length === 0 ? (
              <div className="rounded-lg bg-white px-2.5 py-2 text-[10px] font-semibold text-slate-500">
                No pending member requests. Advance time for new submissions.
              </div>
            ) : (
              pendingRequests.map((req) => (
                <div
                  key={req.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-white p-2"
                >
                  <div className="min-w-0">
                    <div className="truncate text-[10.5px] font-extrabold text-[#1E293B]">
                      {req.requesterName} — {req.label}
                    </div>
                    <div className="text-[9.5px] text-slate-500">
                      {formatMoney(req.cost)} · +{req.loyaltyBonus}% Loyalty on approval
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button
                      type="button"
                      disabled={locked || assets.partyTreasury < req.cost}
                      onClick={() =>
                        onUpdateState(decideMemberTreasuryRequest(state, req.id, 'approve'))
                      }
                      className="rounded-lg border border-[#15803D] bg-emerald-50 px-2 py-1 text-[9.5px] font-extrabold text-[#15803D] disabled:opacity-40"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      disabled={locked}
                      onClick={() =>
                        onUpdateState(decideMemberTreasuryRequest(state, req.id, 'deny'))
                      }
                      className="rounded-lg border border-slate-300 bg-[#FAFAF9] px-2 py-1 text-[9.5px] font-bold text-slate-600"
                    >
                      Deny
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {state.districts[0] && (
              <button
                type="button"
                disabled={locked || assets.partyTreasury < 15000}
                onClick={() =>
                  onUpdateState(
                    fundDistrictFromPartyTreasury(state, state.districts[0].id, 15000)
                  )
                }
                className="btn-civic rounded-lg border border-[#15803D] bg-white px-2 py-1.5 text-[9.5px] font-extrabold text-[#15803D] disabled:opacity-40"
              >
                Fund {state.districts[0].name} (P15k)
              </button>
            )}
            <button
              type="button"
              disabled={locked || assets.partyTreasury < 28000}
              onClick={() => onUpdateState(buyPartyAssetFromTreasury(state, 'bakkie'))}
              className="btn-civic rounded-lg border border-[#1E293B] bg-[#FACC15] px-2 py-1.5 text-[9.5px] font-extrabold text-[#1E293B] disabled:opacity-40"
            >
              Buy Party Bakkie (P28k)
            </button>
          </div>

          {isTreasurer && (
            <button
              type="button"
              disabled={locked || assets.partyTreasury < 10000}
              onClick={() => onUpdateState(skimPartyTreasury(state, 10000))}
              className="btn-civic w-full rounded-lg border border-rose-400 bg-rose-50 py-1.5 text-[10px] font-extrabold text-rose-700 hover:bg-rose-100 disabled:opacity-40"
            >
              Secretly Skim P10,000 to Personal Bank (High Firing &amp; Expulsion Risk!)
            </button>
          )}
        </section>
      )}

      {/* ACTIVE PARTY STRUCTURE ROLE DUTIES + TOPPLING RISK */}
      {!isInd && state.playerPartyRole && (
        <section className="rounded-2xl border-2 border-[#15803D] bg-emerald-50/70 p-3.5 shadow-xs space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#15803D] uppercase">
                <Crown className="h-4 w-4" />
                <span>
                  Your Role Duties ({state.playerPartyRole.replace('_', ' ')})
                </span>
              </div>
              <div className="text-[10px] font-bold text-slate-600">
                Party Confidence:{' '}
                <span
                  className={
                    (state.partyConfidence ?? 70) < 40
                      ? 'text-rose-700 font-extrabold'
                      : 'text-[#15803D] font-extrabold'
                  }
                >
                  {state.partyConfidence ?? 70}%
                </span>{' '}
                · Tenure {state.partyMembershipYears ?? 0} yr(s)
                {state.office >= 3 && isPlayerLeaderOfOpposition(state) && (
                  <span className="ml-1.5 rounded bg-[#FACC15] px-1.5 py-0.5 text-[8.5px] font-extrabold text-[#1E293B] uppercase">
                    Leader of the Opposition
                  </span>
                )}
              </div>
            </div>
          </div>
          <p className="text-[9.5px] text-slate-600">
            Complete role duties to grow party membership, treasury, branches &amp; national approval — and keep confidence above 25% so rivals cannot topple you!
          </p>
          {dutyNotice && (
            <div className="rounded-xl border border-[#15803D]/40 bg-white px-2.5 py-1.5 text-[10px] font-extrabold text-[#15803D]">
              {dutyNotice}
            </div>
          )}
          <div className="grid gap-1.5">
            {PARTY_ROLE_DUTIES.filter((d) => d.role === state.playerPartyRole).map((duty) => {
              const done = (state.partyDutiesDoneThisYear ?? []).includes(duty.id);
              const gainLine = `+${duty.membersGain} Members · +${formatMoney(duty.treasuryGain)} Treasury${
                duty.branchesGain > 0 ? ` · +${duty.branchesGain} Branch` : ''
              } · +${duty.approvalGain}% Approval · +${duty.loyaltyGain}% Loy`;
              return (
                <button
                  key={duty.id}
                  type="button"
                  disabled={locked || ap <= 0 || done}
                  onClick={() => {
                    onUpdateState(performPartyRoleDuty(state, duty.id));
                    setDutyNotice(`${duty.label}: ${gainLine}`);
                  }}
                  className={`btn-civic flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-left text-[10px] disabled:opacity-50 ${
                    done
                      ? 'border-emerald-300 bg-white text-slate-500'
                      : 'border-[#15803D]/40 bg-white hover:bg-emerald-50 text-[#1E293B]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-extrabold">
                      {duty.label} {done ? '✓' : ''}
                    </div>
                    <div className="text-[9px] text-slate-500">{duty.description}</div>
                    <div className="mt-0.5 text-[8.5px] font-extrabold text-[#15803D]">
                      {gainLine}
                    </div>
                  </div>
                  <span className="shrink-0 font-mono-tabular text-[9px] font-extrabold text-[#15803D]">
                    {done ? 'DONE' : '1 AP'}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Leadership Sabotage Warning above 10-Role Structure */}
      {!isInd &&
        state.leadershipSabotage?.active &&
        state.leadershipSabotage.partyId === state.playerPartyId && (
          <div className="flex items-start gap-2 rounded-2xl border-2 border-rose-300 bg-rose-50 p-3 text-[10.5px] text-rose-800">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
            <div>
              <div className="font-extrabold uppercase text-rose-900">
                Retaliation &amp; Sabotage ({state.leadershipSabotage.yearsRemaining} yr left)
              </div>
              <p className="mt-0.5 font-semibold">
                {state.leadershipSabotage.offenderName} is blocking endorsements and cutting campaign backing by{' '}
                <span className="font-mono-tabular">
                  -{state.leadershipSabotage.backingPenaltyPct}%
                </span>{' '}
                after your failed <strong>{state.leadershipSabotage.challengedRoleTitle}</strong> challenge.
              </p>
              {state.leadershipSabotage.lastIncident && (
                <p className="mt-1 text-[10px] font-bold text-rose-700">
                  {state.leadershipSabotage.lastIncident}
                </p>
              )}
            </div>
          </div>
        )}

      {/* STAGE-GATED PARTY NOMINATIONS & PRIMARIES (True Same-Party Selection) */}
      {(() => {
        const activeTier = getEffectiveCampaignTier(state);
        const councillorUnlocked = activeTier !== 'vdc';
        const mpUnlocked = activeTier === 'mp' || activeTier === 'national';
        const activeContested = getActiveContestedOffice(state);
        const activeNomOffice = getActiveNominationOffice(state);
        const activeNomTitle =
          activeNomOffice !== null
            ? getOfficeTitle(activeNomOffice, state.route)
            : null;
        const vdcStandings = getActiveContestStandings(state, 'vdc').filter(
          (r) => !r.isPlayer || activeContested === 'vdc'
        );
        const wcStandings = getActiveContestStandings(state, 'councillor').filter(
          (r) => !r.isPlayer || activeContested === 'councillor'
        );
        const mpStandings = getActiveContestStandings(state, 'mp').filter(
          (r) => !r.isPlayer || activeContested === 'mp'
        );
        const vdcThresholds = computePopulationElectionThresholds(state, 1);
        const wcThresholds = computePopulationElectionThresholds(state, 2);
        const mpThresholds = computePopulationElectionThresholds(state, 3);
        const vdcFee = getGeneralElectionNominationFee(1);
        const wcFee = getGeneralElectionNominationFee(2);
        const mpFee = getGeneralElectionNominationFee(3);
        const isIncumbentHoldingOffice =
          state.office >= 1 && state.office <= 3 && activeNomOffice === state.office;
        const vdcLockedByOther =
          activeNomOffice !== null && activeNomOffice !== 1 && !isIncumbentHoldingOffice;
        const wcLockedByOther =
          activeNomOffice !== null && activeNomOffice !== 2 && !isIncumbentHoldingOffice;
        const mpLockedByOther =
          activeNomOffice !== null && activeNomOffice !== 3 && !isIncumbentHoldingOffice;
        const vdcNominated = activeNomOffice === 1;
        const wcNominated = activeNomOffice === 2;
        const mpNominated = activeNomOffice === 3;
        const defendingVdc = isDefendingIncumbentSeat(state, 'vdc');
        const defendingWc = isDefendingIncumbentSeat(state, 'councillor');
        const defendingMp = isDefendingIncumbentSeat(state, 'mp');
        const genWindow = getGeneralElectionWindowStatus(state);
        const primaryWindow = getPrimaryWindowStatus(state);
        const pendingApps = state.pendingPrimaryApplications ?? [];
        const playerApp = pendingApps.find((a) => a.isPlayer);
        const npcChallenges = pendingApps.filter((a) => !a.isPlayer && a.isIncumbentChallenge);

        const renderStandingsRows = (
          rows: ReturnType<typeof getActiveContestStandings>,
          tier: 'vdc' | 'councillor' | 'mp'
        ) => {
          const guardedRows = rows.filter((r) => !r.isPlayer || activeContested === tier);
          return (
          <div className="space-y-1">
            {guardedRows.map((row, idx) => {
              const badgeColor =
                PARTY_BADGE_COLORS[row.partyId as keyof typeof PARTY_BADGE_COLORS] ?? '#475569';
              const isLeader = idx === 0;
              return (
                <div
                  key={row.id}
                  className={`rounded-lg border px-2 py-1.5 text-[10.5px] ${
                    row.isPlayer
                      ? 'border-[#15803D] bg-emerald-50/80 ring-1 ring-[#15803D]/25'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-mono-tabular text-[9px] font-extrabold text-slate-500">
                        #{idx + 1}
                      </span>
                      <span
                        className="shrink-0 rounded px-1.5 py-0.5 text-[8.5px] font-extrabold text-white"
                        style={{ backgroundColor: badgeColor }}
                      >
                        {row.partyId}
                      </span>
                      <span className="truncate font-extrabold text-[#1E293B]">
                        {row.name}
                        {row.isPlayer ? ' (You)' : ''}
                      </span>
                      {isLeader && (
                        <span className="shrink-0 rounded bg-[#FACC15] px-1 py-0 text-[8px] font-extrabold text-[#1E293B] uppercase">
                          Lead
                        </span>
                      )}
                    </div>
                    <span className="shrink-0 font-mono-tabular text-[10px] font-extrabold text-[#15803D]">
                      {row.supportPct}%
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(100, row.supportPct)}%`,
                        backgroundColor: row.isPlayer ? '#15803D' : badgeColor,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          );
        };

        return (
          <section
            id="party-hq-primaries"
            className="rounded-2xl border-2 border-[#EAB308]/75 bg-white p-3.5 shadow-xs space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-extrabold text-[#1E293B] uppercase">
                {isInd ? 'Independent Elections (No Primaries)' : 'Primaries & Party Nominations'}
              </div>
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[9.5px] font-extrabold text-[#15803D] uppercase">
                Stage: {activeTier}
              </span>
            </div>
            <div
              className={`flex flex-wrap items-center justify-between gap-1.5 rounded-xl border px-2.5 py-1.5 text-[10px] font-extrabold ${
                genWindow.isOpen
                  ? 'border-[#15803D] bg-emerald-50 text-[#15803D]'
                  : 'border-blue-200 bg-blue-50 text-[#2563EB]'
              }`}
            >
              <span>{genWindow.label}</span>
              {!isInd && (
                <span className={primaryWindow.isOpen ? 'text-[#15803D]' : 'text-amber-700'}>
                  {primaryWindow.label}
                </span>
              )}
            </div>

            {!isInd && npcChallenges.length > 0 && (
              <div className="rounded-xl border border-rose-300 bg-rose-50 px-2.5 py-2 text-[10px] font-bold text-rose-800 space-y-1">
                <div className="font-extrabold uppercase">Incumbent Seat Challenge Alert</div>
                {npcChallenges.map((c) => (
                  <div key={c.id}>
                    <strong>{c.applicantName}</strong> ({c.partyId}) filed to challenge your{' '}
                    <strong>{c.officeTier.toUpperCase()}</strong> seat in {c.areaName} ({c.declaredYear}).
                  </div>
                ))}
              </div>
            )}

            {!isInd && playerApp && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-[10px] font-bold text-[#15803D]">
                <span>
                  Declared Intent: <strong>{playerApp.officeTier.toUpperCase()}</strong> ({playerApp.areaName}, queued {playerApp.declaredYear})
                </span>
                <button
                  type="button"
                  disabled={locked}
                  onClick={() => onUpdateState(withdrawPrimaryApplication(state).state)}
                  className="shrink-0 rounded-md border border-[#15803D] bg-white px-2 py-0.5 text-[9.5px] font-extrabold text-[#15803D] hover:bg-emerald-100 disabled:opacity-45"
                >
                  Cancel Intent
                </button>
              </div>
            )}

            {state.office === 6 && (
              <div
                data-testid="incumbent-president-defense-banner"
                className="rounded-xl border-2 border-[#FACC15] bg-gradient-to-r from-[#15803D] to-[#166534] px-3 py-2 text-[10.5px] font-bold text-white shadow-sm"
              >
                <span className="font-extrabold text-[#FACC15] uppercase">
                  Incumbent President · Defending National Majority:{' '}
                </span>
                As leader of {pShort}, you contest the national parliamentary majority ({state.stateMetrics.rulingSeats}/67 seats) directly on Election Night — no ward or MP primary required.
              </div>
            )}

            {activeNomOffice !== null && activeNomTitle && (
              <div
                data-testid="active-nomination-lock-banner"
                className="flex items-center justify-between gap-2 rounded-xl border border-amber-400 bg-amber-50 px-2.5 py-2 text-[10px] font-bold text-[#92400E]"
              >
                <div className="min-w-0">
                  <span className="font-extrabold uppercase">
                    {isIncumbentHoldingOffice ? 'Defending Seat: ' : 'Single Active Nomination: '}
                  </span>
                  {isIncumbentHoldingOffice
                    ? `Incumbent slated to defend ${activeNomTitle}. You may still enter a primary for a different office.`
                    : `Nominated for ${activeNomTitle}. Withdraw or finish this election before contesting a different office.`}
                </div>
                <button
                  type="button"
                  disabled={locked}
                  onClick={() => onUpdateState(withdrawActiveNomination(state).state)}
                  className="shrink-0 rounded-lg border border-amber-500 bg-white px-2.5 py-1 text-[9.5px] font-extrabold text-[#92400E] hover:bg-amber-100 disabled:opacity-45"
                >
                  Withdraw
                </button>
              </div>
            )}

            <p className="text-[10px] text-slate-600">
              {isInd
                ? 'Independents bypass party primaries completely and contest General Elections during the General Election window. You pay the nomination fee personally (recorded in your Bank Statement).'
                : `Party members can declare intent for a ${pShort} primary anytime of the year; formal primary ballots open in the 4-year window before each General Election. Winning a primary is the only way to earn nomination.`}
            </p>

            {/* VDC Member Entry */}
            <div className="rounded-xl border border-slate-200 bg-[#FAFAF9] p-2.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-extrabold text-[#1E293B]">
                    <span>VDC Member ({state.homeWard})</span>
                    {defendingVdc && (
                      <span className="rounded bg-[#FACC15] px-1.5 py-0.5 text-[8.5px] font-extrabold text-[#1E293B] uppercase">
                        Incumbent · Defending Seat
                      </span>
                    )}
                  </div>
                  <div className="text-[9.5px] text-slate-600">
                    Pop {vdcThresholds.areaPopulation.toLocaleString('en-US')} · Rec Fol{' '}
                    {vdcThresholds.recommendedFollowers.toLocaleString('en-US')} (You:{' '}
                    {state.following.toLocaleString('en-US')}) · Fee {formatMoney(vdcFee)}{' '}
                    ({isInd ? 'Self' : pShort})
                  </div>
                </div>
                {(state.office < 1 || defendingVdc) && onRunForOffice && (() => {
                  const vdcChallenged = npcChallenges.some((c) => c.officeTier === 'vdc');
                  const vdcIntentFiled = playerApp?.officeTier === 'vdc';
                  const vdcCanLaunchPrimary = primaryWindow.isOpen;
                  const vdcNeedsPrimaryRun = !isInd && (!vdcNominated || vdcChallenged);
                  return (
                    <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                      {!isInd && (
                        <button
                          type="button"
                          disabled={locked || vdcIntentFiled}
                          onClick={() => onUpdateState(applyForPrimary(state, 1).state)}
                          className={`shrink-0 rounded-lg border px-2 py-1.5 text-[9.5px] font-extrabold transition-colors disabled:opacity-60 ${
                            vdcIntentFiled
                              ? 'border-[#15803D] bg-emerald-100 text-[#15803D]'
                              : 'border-[#15803D] bg-white text-[#15803D] hover:bg-emerald-50'
                          }`}
                        >
                          {vdcIntentFiled ? 'Intent Filed' : 'Declare Intent'}
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={
                          locked ||
                          vdcLockedByOther ||
                          ((isInd || (vdcNominated && !vdcChallenged)) && !genWindow.isOpen) ||
                          (vdcNeedsPrimaryRun && !vdcCanLaunchPrimary)
                        }
                        onClick={() => onRunForOffice(1)}
                        className="btn-civic shrink-0 rounded-lg border border-[#1E293B] bg-[#FACC15] px-2.5 py-1.5 text-[9.5px] font-extrabold text-[#1E293B] hover:brightness-105 disabled:opacity-45"
                      >
                        {vdcLockedByOther
                          ? 'Locked'
                          : isInd
                          ? genWindow.isOpen
                            ? 'Run (General)'
                            : `Awaiting ${genWindow.nextYear}`
                          : vdcChallenged
                          ? vdcCanLaunchPrimary
                            ? 'Defend Primary'
                            : `Opens ${primaryWindow.opensYear}`
                          : vdcNominated
                          ? genWindow.isOpen
                            ? 'General Ballot'
                            : `Awaiting ${genWindow.nextYear}`
                          : vdcCanLaunchPrimary
                          ? `Run ${pShort} Primary`
                          : `Opens ${primaryWindow.opensYear}`}
                      </button>
                    </div>
                  );
                })()}
              </div>
              {vdcLockedByOther && activeNomTitle && (
                <div className="text-[9.5px] font-bold text-amber-800">
                  Withdraw from {activeNomTitle} first to contest VDC.
                </div>
              )}
              {!isInd && vdcNominated && (
                <div className="rounded-md bg-emerald-100 px-2 py-1 text-[9.5px] font-extrabold text-[#15803D]">
                  Ticket Held: {pShort} nominee for {state.primaryNominationSeat?.areaName || state.homeWard}
                  {state.primaryNominationSeat?.wonYear ? ` (Won ${state.primaryNominationSeat.wonYear})` : ''}
                  {!genWindow.isOpen ? ` · Awaiting ${genWindow.nextYear} General Election` : ' · Ready for General Ballot!'}
                </div>
              )}
              <div className="text-[9px] font-extrabold uppercase tracking-wider text-slate-500">
                {activeContested === 'vdc'
                  ? 'VDC Standings · You vs Rivals (Sorted %)'
                  : 'VDC Standings · NPC Rivals Only (Not Contesting)'}
              </div>
              {renderStandingsRows(vdcStandings, 'vdc')}
            </div>

            {/* Ward Councillor Seat Block */}
            <div className="rounded-xl border border-slate-200 bg-[#FAFAF9] p-2.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-extrabold text-[#1E293B]">
                    <span>Ward (Council): {state.homeWard}</span>
                    {defendingWc && (
                      <span className="rounded bg-[#FACC15] px-1.5 py-0.5 text-[8.5px] font-extrabold text-[#1E293B] uppercase">
                        Incumbent · Defending Seat
                      </span>
                    )}
                  </div>
                  <div className="text-[9.5px] text-slate-600">
                    Pop {wcThresholds.areaPopulation.toLocaleString('en-US')} · Rec Fol{' '}
                    {wcThresholds.recommendedFollowers.toLocaleString('en-US')} · Rec Infl{' '}
                    {wcThresholds.recommendedInfluence} · Fee {formatMoney(wcFee)}{' '}
                    ({isInd ? 'Self' : pShort})
                  </div>
                </div>
                {(councillorUnlocked || isInd || defendingWc) && (state.office < 2 || defendingWc) && onRunForOffice && (() => {
                  const wcChallenged = npcChallenges.some((c) => c.officeTier === 'councillor');
                  const wcIntentFiled = playerApp?.officeTier === 'councillor';
                  const wcCanLaunchPrimary = primaryWindow.isOpen;
                  const wcNeedsPrimaryRun = !isInd && (!wcNominated || wcChallenged);
                  return (
                    <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                      {!isInd && (
                        <button
                          type="button"
                          disabled={locked || wcIntentFiled}
                          onClick={() => onUpdateState(applyForPrimary(state, 2).state)}
                          className={`shrink-0 rounded-lg border px-2 py-1.5 text-[9.5px] font-extrabold transition-colors disabled:opacity-60 ${
                            wcIntentFiled
                              ? 'border-[#15803D] bg-emerald-100 text-[#15803D]'
                              : 'border-[#15803D] bg-white text-[#15803D] hover:bg-emerald-50'
                          }`}
                        >
                          {wcIntentFiled ? 'Intent Filed' : 'Declare Intent'}
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={
                          locked ||
                          wcLockedByOther ||
                          ((isInd || (wcNominated && !wcChallenged)) && !genWindow.isOpen) ||
                          (wcNeedsPrimaryRun && !wcCanLaunchPrimary)
                        }
                        onClick={() => onRunForOffice(2)}
                        className="btn-civic shrink-0 rounded-lg border border-[#1E293B] bg-[#FACC15] px-2.5 py-1.5 text-[9.5px] font-extrabold text-[#1E293B] hover:brightness-105 disabled:opacity-45"
                      >
                        {wcLockedByOther
                          ? 'Locked'
                          : isInd
                          ? genWindow.isOpen
                            ? 'Run (General)'
                            : `Awaiting ${genWindow.nextYear}`
                          : wcChallenged
                          ? wcCanLaunchPrimary
                            ? 'Defend Primary'
                            : `Opens ${primaryWindow.opensYear}`
                          : wcNominated
                          ? genWindow.isOpen
                            ? 'General Ballot'
                            : `Awaiting ${genWindow.nextYear}`
                          : wcCanLaunchPrimary
                          ? `Run ${pShort} Primary`
                          : `Opens ${primaryWindow.opensYear}`}
                      </button>
                    </div>
                  );
                })()}
              </div>
              {wcLockedByOther && activeNomTitle && (
                <div className="text-[9.5px] font-bold text-amber-800">
                  Withdraw from {activeNomTitle} first to contest Ward Councillor.
                </div>
              )}
              {!isInd && wcNominated && (
                <div className="rounded-md bg-emerald-100 px-2 py-1 text-[9.5px] font-extrabold text-[#15803D]">
                  Ticket Held: {pShort} nominee for {state.primaryNominationSeat?.areaName || state.homeWard}
                  {state.primaryNominationSeat?.wonYear ? ` (Won ${state.primaryNominationSeat.wonYear})` : ''}
                  {!genWindow.isOpen ? ` · Awaiting ${genWindow.nextYear} General Election` : ' · Ready for General Ballot!'}
                </div>
              )}
              {!councillorUnlocked ? (
                <div className="space-y-1.5">
                  <div className="text-[10px] text-slate-500">
                    Opposing Ward Councillor rivals stay hidden until you start campaigning for Ward Councillor.
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={locked || wcLockedByOther}
                      onClick={() => onUpdateState(startCampaignForTier(state, 'councillor').state)}
                      className="btn-civic inline-flex items-center gap-1 rounded-lg border border-[#15803D] bg-emerald-50 px-2.5 py-1.5 text-[10px] font-extrabold text-[#15803D] hover:bg-emerald-100 disabled:opacity-45"
                    >
                      <span>Start Ward Councillor Campaign</span>
                      <ArrowUpRight className="h-3 w-3" />
                    </button>
                    {!isInd && state.office < 2 && (
                      <button
                        type="button"
                        disabled={locked || playerApp?.officeTier === 'councillor'}
                        onClick={() => onUpdateState(applyForPrimary(state, 2).state)}
                        className={`rounded-lg border px-2.5 py-1.5 text-[10px] font-extrabold transition-colors disabled:opacity-60 ${
                          playerApp?.officeTier === 'councillor'
                            ? 'border-[#15803D] bg-emerald-100 text-[#15803D]'
                            : 'border-[#15803D] bg-white text-[#15803D] hover:bg-emerald-50'
                        }`}
                      >
                        {playerApp?.officeTier === 'councillor' ? 'Intent Filed' : 'Declare Intent'}
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-1">
                  <div className="text-[9px] font-extrabold uppercase tracking-wider text-slate-500">
                    {activeContested === 'councillor'
                      ? 'Ward Councillor Standings · You vs Rivals (Synced w/ Territory)'
                      : 'Ward Councillor Standings · NPC Rivals Only (Not Contesting)'}
                  </div>
                  {renderStandingsRows(wcStandings, 'councillor')}
                </div>
              )}
            </div>

            {/* MP Constituency Seat Block */}
            <div className="rounded-xl border border-slate-200 bg-[#FAFAF9] p-2.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-extrabold text-[#1E293B]">
                    <span>Constituency (Parliament): {mpThresholds.areaName}</span>
                    {defendingMp && (
                      <span className="rounded bg-[#FACC15] px-1.5 py-0.5 text-[8.5px] font-extrabold text-[#1E293B] uppercase">
                        Incumbent · Defending Seat
                      </span>
                    )}
                  </div>
                  <div className="text-[9.5px] text-slate-600">
                    Pop {mpThresholds.areaPopulation.toLocaleString('en-US')} · Rec Fol{' '}
                    {mpThresholds.recommendedFollowers.toLocaleString('en-US')} · Rec Infl{' '}
                    {mpThresholds.recommendedInfluence} · Fee {formatMoney(mpFee)}{' '}
                    ({isInd ? 'Self' : pShort})
                  </div>
                </div>
                {(mpUnlocked || isInd || defendingMp) && (state.office < 3 || defendingMp) && onRunForOffice && (() => {
                  const mpChallenged = npcChallenges.some((c) => c.officeTier === 'mp');
                  const mpIntentFiled = playerApp?.officeTier === 'mp';
                  const mpCanLaunchPrimary = primaryWindow.isOpen;
                  const mpNeedsPrimaryRun = !isInd && (!mpNominated || mpChallenged);
                  return (
                    <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                      {!isInd && (
                        <button
                          type="button"
                          disabled={locked || mpIntentFiled}
                          onClick={() => onUpdateState(applyForPrimary(state, 3).state)}
                          className={`shrink-0 rounded-lg border px-2 py-1.5 text-[9.5px] font-extrabold transition-colors disabled:opacity-60 ${
                            mpIntentFiled
                              ? 'border-[#15803D] bg-emerald-100 text-[#15803D]'
                              : 'border-[#15803D] bg-white text-[#15803D] hover:bg-emerald-50'
                          }`}
                        >
                          {mpIntentFiled ? 'Intent Filed' : 'Declare Intent'}
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={
                          locked ||
                          mpLockedByOther ||
                          ((isInd || (mpNominated && !mpChallenged)) && !genWindow.isOpen) ||
                          (mpNeedsPrimaryRun && !mpCanLaunchPrimary)
                        }
                        onClick={() => onRunForOffice(3)}
                        className="btn-civic shrink-0 rounded-lg border border-[#1E293B] bg-[#FACC15] px-2.5 py-1.5 text-[9.5px] font-extrabold text-[#1E293B] hover:brightness-105 disabled:opacity-45"
                      >
                        {mpLockedByOther
                          ? 'Locked'
                          : isInd
                          ? genWindow.isOpen
                            ? 'Run (General)'
                            : `Awaiting ${genWindow.nextYear}`
                          : mpChallenged
                          ? mpCanLaunchPrimary
                            ? 'Defend Primary'
                            : `Opens ${primaryWindow.opensYear}`
                          : mpNominated
                          ? genWindow.isOpen
                            ? 'General Ballot'
                            : `Awaiting ${genWindow.nextYear}`
                          : mpCanLaunchPrimary
                          ? `Run ${pShort} Primary`
                          : `Opens ${primaryWindow.opensYear}`}
                      </button>
                    </div>
                  );
                })()}
              </div>
              {mpLockedByOther && activeNomTitle && (
                <div className="text-[9.5px] font-bold text-amber-800">
                  Withdraw from {activeNomTitle} first to contest MP.
                </div>
              )}
              {!isInd && mpNominated && (
                <div className="rounded-md bg-emerald-100 px-2 py-1 text-[9.5px] font-extrabold text-[#15803D]">
                  Ticket Held: {pShort} nominee for {state.primaryNominationSeat?.areaName || mpThresholds.areaName}
                  {state.primaryNominationSeat?.wonYear ? ` (Won ${state.primaryNominationSeat.wonYear})` : ''}
                  {!genWindow.isOpen ? ` · Awaiting ${genWindow.nextYear} General Election` : ' · Ready for General Ballot!'}
                </div>
              )}
              {!mpUnlocked ? (
                <div className="space-y-1.5">
                  <div className="text-[10px] text-slate-500">
                    Opposing MP rivals stay hidden until you start campaigning for MP.
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={locked || mpLockedByOther}
                      onClick={() => onUpdateState(startCampaignForTier(state, 'mp').state)}
                      className="btn-civic inline-flex items-center gap-1 rounded-lg border border-[#15803D] bg-emerald-50 px-2.5 py-1.5 text-[10px] font-extrabold text-[#15803D] hover:bg-emerald-100 disabled:opacity-45"
                    >
                      <span>Start MP Campaign</span>
                      <ArrowUpRight className="h-3 w-3" />
                    </button>
                    {!isInd && state.office < 3 && (
                      <button
                        type="button"
                        disabled={locked || playerApp?.officeTier === 'mp'}
                        onClick={() => onUpdateState(applyForPrimary(state, 3).state)}
                        className={`rounded-lg border px-2.5 py-1.5 text-[10px] font-extrabold transition-colors disabled:opacity-60 ${
                          playerApp?.officeTier === 'mp'
                            ? 'border-[#15803D] bg-emerald-100 text-[#15803D]'
                            : 'border-[#15803D] bg-white text-[#15803D] hover:bg-emerald-50'
                        }`}
                      >
                        {playerApp?.officeTier === 'mp' ? 'Intent Filed' : 'Declare Intent'}
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-1">
                  <div className="text-[9px] font-extrabold uppercase tracking-wider text-slate-500">
                    {activeContested === 'mp'
                      ? 'MP Standings · You vs Rivals (Synced w/ Territory)'
                      : 'MP Standings · NPC Rivals Only (Not Contesting)'}
                  </div>
                  {renderStandingsRows(mpStandings, 'mp')}
                </div>
              )}
            </div>
          </section>
        );
      })()}

      {/* FULL 10-ROLE PARTY STRUCTURE HIERARCHY (EASIEST -> HARDEST) */}
      {!isInd && (
        <section className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#1E293B] uppercase">
              <Users className="h-4 w-4 text-[#15803D]" />
              <span>{pShort} Leadership Structure (10 Roles)</span>
            </div>
            <span className="text-[9px] font-extrabold text-slate-500">
              Your Loyalty: {state.stats.loyalty}% · {state.partyMembershipYears ?? 0}y
            </span>
          </div>
          <p className="text-[9.5px] text-slate-500">
            All 10 positions require an Elective Congress Primary. Hold at least <strong>Additional Member</strong> to contest Parliament. Losing a challenge for Chairman, Vice President, or Party President slashes Loyalty by -25% to -45%!
          </p>
          {state.isPartyLeader && rulingVpMissing && (
            <div
              data-testid="appoint-ruling-vp-banner"
              className="rounded-xl border-2 border-[#FACC15] bg-amber-50 p-2.5 space-y-1.5"
            >
              <div className="text-[10.5px] font-extrabold text-[#92400E]">
                National Vice President Vacant — Appoint a {pShort} Member
              </div>
              <p className="text-[9.5px] text-slate-700">
                By constitutional rule, the Vice President of Botswana must be the Ruling Party&apos;s Vice President (party members only).
              </p>
              {partyMembers.length > 0 ? (
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {partyMembers.slice(0, 5).map((npc) => (
                    <button
                      key={npc.id}
                      type="button"
                      onClick={() =>
                        onUpdateState(appointNpcToPartyRole(state, 'vice_president', npc.id))
                      }
                      className="btn-civic rounded-lg border border-[#15803D] bg-white px-2 py-1 text-[9.5px] font-extrabold text-[#15803D] hover:bg-emerald-50"
                    >
                      Appoint {npc.name}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-[9.5px] font-bold text-rose-700">
                  No active {pShort} members available in roster to appoint right now.
                </p>
              )}
            </div>
          )}

          {roleNotice && (
            <div
              data-testid="party-role-alert"
              className={`rounded-xl border px-2.5 py-2 text-[10.5px] font-extrabold ${
                roleNotice.ok
                  ? 'border-[#15803D] bg-emerald-50 text-[#15803D]'
                  : 'border-rose-300 bg-rose-50 text-rose-800'
              }`}
            >
              {roleNotice.text}
            </div>
          )}

          <div className="space-y-1.5">
            {structure.map((slot) => {
              const req = PARTY_ROLE_REQUIREMENTS.find((r) => r.role === slot.role);
              const congressOdds = !slot.isPlayer
                ? evaluateCongressRoleOdds(state, slot.role)
                : null;
              const oddsTone =
                congressOdds?.difficulty === 'Favored'
                  ? 'bg-emerald-100 text-[#15803D]'
                  : congressOdds?.difficulty === 'Competitive'
                  ? 'bg-amber-100 text-[#92400E]'
                  : congressOdds?.difficulty === 'Tough Uphill'
                  ? 'bg-orange-100 text-orange-800'
                  : 'bg-rose-100 text-rose-800';
              return (
                <div
                  key={slot.role}
                  className={`rounded-xl border p-2.5 space-y-1 ${
                    slot.isPlayer
                      ? 'border-[#15803D] bg-emerald-50/70'
                      : 'border-slate-200 bg-[#FAFAF9]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0">
                      <CharacterAvatar
                        seed={slot.isPlayer ? state.playerName : slot.npcId || slot.holderName}
                        gender={
                          slot.isPlayer
                            ? state.playerGender
                            : state.people?.find((p) => p.id === slot.npcId)?.gender ??
                              state.politicians?.find((p) => p.id === slot.npcId)?.gender ??
                              inferNpcGender(slot.holderName, 'politician')
                        }
                        role={slot.isPlayer && state.office === 6 ? 'president' : 'politician'}
                        mood={slot.loyalty < 45 ? 'angry' : slot.isPlayer ? 'neutral' : 'stern'}
                        partyColor={getPartyColorHex(state.playerPartyId, state.customParty)}
                        size={36}
                        shape="rounded"
                        className="mt-0.5"
                      />
                      <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {req && (
                          <span className="rounded bg-slate-200 px-1 py-0 text-[8.5px] font-extrabold text-slate-700">
                            #{req.order}
                          </span>
                        )}
                        <span className="text-[11px] font-extrabold text-[#1E293B]">
                          {slot.title}
                        </span>
                        {slot.role === 'vice_president' && state.route === 'ruling' && (
                          <span className="rounded bg-[#FACC15] px-1.5 py-0 text-[8.5px] font-extrabold text-[#1E293B] uppercase">
                            National VP
                          </span>
                        )}
                        {slot.isPlayer && (
                          <span className="rounded bg-[#15803D] px-1.5 py-0 text-[8.5px] font-extrabold text-white uppercase">
                            You
                          </span>
                        )}
                        {congressOdds && (
                          <span
                            className={`rounded px-1.5 py-0 text-[8.5px] font-extrabold uppercase ${oddsTone}`}
                          >
                            {congressOdds.difficulty} · {congressOdds.winChancePct}%
                          </span>
                        )}
                      </div>
                      <div className="text-[10.5px] font-bold text-[#15803D]">
                        {slot.isPlayer ? formatPlayerDisplayName(state) : slot.holderName}
                      </div>
                      <div className="text-[9px] text-slate-500">{slot.description}</div>
                      {req && !slot.isPlayer && (
                        <div className="text-[8.5px] font-bold text-slate-500">
                          Req: {req.minLoyalty}% Loy · {req.minInfluence} Inf · Office {req.minOffice}+ · {req.minPartyYears}y in party
                        </div>
                      )}
                      {congressOdds && (
                        <div className="text-[8.5px] font-semibold text-slate-600">
                          Congress Odds Weight: Tenure {state.partyMembershipYears ?? 0}y · Donated{' '}
                          {formatMoney(congressOdds.donationsTotal)} · Trust -{congressOdds.immediateTrustDrop}% on challenge
                          {congressOdds.isNewcomer ? ' · Newcomer penalty active' : ''}
                        </div>
                      )}
                    </div>
                    </div>
                    <div className="flex shrink-0 flex-col gap-1">
                      {!slot.isPlayer && (
                        <button
                          type="button"
                          onClick={() => {
                            const res = launchPartyRolePrimary(state, slot.role);
                            if (res.ok) {
                              setRoleNotice(null);
                              setRoleAlertOpen(false);
                            } else {
                              setRoleNotice({
                                role: slot.role,
                                title: slot.title,
                                ok: false,
                                text: res.message,
                              });
                              setRoleAlertOpen(true);
                            }
                            onUpdateState(res.state);
                          }}
                          className="btn-civic rounded-lg border border-[#1E293B] bg-[#FACC15] px-2 py-1 text-[9px] font-extrabold text-[#1E293B] hover:brightness-105"
                        >
                          Run (1 AP)
                        </button>
                      )}
                      {state.isPartyLeader && !slot.isPlayer && (
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedRoleForSwap(
                              selectedRoleForSwap === slot.role ? null : slot.role
                            )
                          }
                          className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-[9px] font-extrabold text-slate-700"
                        >
                          Swap
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-x-2.5 text-[9px] font-mono-tabular font-bold text-slate-600">
                    <span>Loy {slot.loyalty}%</span>
                    <span>Smarts {slot.smarts}</span>
                    <span>Int {slot.integrity}</span>
                    <span>Pop {slot.popularity}</span>
                  </div>

                  {roleNotice && !roleNotice.ok && roleNotice.role === slot.role && (
                    <div
                      data-testid="party-role-alert-inline"
                      className="rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1.5 text-[10px] font-extrabold text-rose-800"
                    >
                      {roleNotice.text}
                    </div>
                  )}

                  {selectedRoleForSwap === slot.role && (
                    <div className="flex flex-wrap gap-1 pt-1">
                      {swapCandidates.length > 0 ? (
                        swapCandidates.map((npc) => (
                          <button
                            key={npc.id}
                            type="button"
                            onClick={() => {
                              onUpdateState(appointNpcToPartyRole(state, slot.role, npc.id));
                              setSelectedRoleForSwap(null);
                            }}
                            className="rounded-md border border-[#15803D] bg-white px-2 py-0.5 text-[9px] font-extrabold text-[#15803D] hover:bg-emerald-50"
                          >
                            {npc.name}
                          </button>
                        ))
                      ) : (
                        <span className="text-[9px] font-semibold text-slate-500">
                          No eligible {pShort} members found.
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Party Manifesto (3 Core Promises) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#1E293B] uppercase">
            <ScrollText className="h-4 w-4 text-[#2563EB]" />
            <span>{pShort} Election Manifesto</span>
          </div>
          <div className="flex items-center gap-1.5">
            {!canSetManifesto && (
              <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-slate-700">
                Read-Only
              </span>
            )}
            <span className="font-mono-tabular text-[10px] font-extrabold text-[#2563EB]">
              {assets.manifestoPromises.length}/3 Chosen
            </span>
          </div>
        </div>
        {!canSetManifesto && (
          <div className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[10px] font-bold text-[#92400E]">
            Manifesto drafting is restricted to the Party President and Vice President.
          </div>
        )}
        <div className="grid grid-cols-1 gap-1.5">
          {MANIFESTO_PROMISES.map((m) => {
            const active = assets.manifestoPromises.includes(m.id);
            return (
              <button
                key={m.id}
                type="button"
                disabled={!canSetManifesto}
                onClick={() => togglePromise(m.id)}
                className={`btn-civic flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-[11px] disabled:opacity-65 ${
                  active
                    ? 'border-[#15803D] bg-emerald-50 font-extrabold text-[#15803D]'
                    : 'border-slate-200 bg-[#FAFAF9] font-semibold text-[#1E293B]'
                }`}
              >
                <div>
                  <div>{m.label}</div>
                  <div className="text-[9.5px] font-normal text-slate-500">{m.targetHint}</div>
                </div>
                {active && <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" />}
              </button>
            );
          })}
        </div>
      </section>

      {/* DEDICATED FLOOR CROSSING & PARTY PANEL (Inside Party HQ Only) */}
      {state.office < 6 && (
        <section className="rounded-2xl border-2 border-[#EAB308]/70 bg-white p-3.5 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <ArrowLeftRight className="h-4 w-4 text-[#15803D]" />
              <h2 className="text-xs font-extrabold tracking-wider text-[#15803D] uppercase">
                Floor Crossing &amp; Party
              </h2>
            </div>
            <span className="text-[10.5px] font-bold text-slate-500">
              {pShort} ({state.route})
            </span>
          </div>
          <p className="text-[10px] text-slate-600">
            Switching parties requires confirmation. Crossing the floor strips any party structure seat you hold in {pShort} and angers former allies.
          </p>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              (['BDP', 'BNF', 'BCP', 'AP', 'IND'] as PartyId[]).concat(
                state.customParty ? ['CUSTOM'] : []
              )
            ).map((pid) => {
              const active = state.playerPartyId === pid;
              const lockedByOneParty =
                state.stateMetrics.onePartyState &&
                pid !== state.stateMetrics.rulingPartyId;
              return (
                <button
                  key={pid}
                  type="button"
                  disabled={active || lockedByOneParty || locked}
                  onClick={() => setPendingFloorCross(pid)}
                  className={`btn-civic inline-flex items-center justify-center gap-1 rounded-xl px-2 py-2 text-[11px] font-extrabold min-h-[38px] whitespace-nowrap border ${
                    active
                      ? 'border-[#1E293B] bg-[#FACC15] text-[#1E293B]'
                      : lockedByOneParty
                      ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                      : 'border-slate-200 bg-[#FAFAF9] text-slate-700 hover:border-emerald-500'
                  }`}
                >
                  <PartyEmblemIcon
                    partyId={pid}
                    customParty={state.customParty}
                    className="h-3.5 w-3.5 shrink-0"
                  />
                  <span>{getPartyShort(pid, state.customParty)}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* CONFIRMATION MODAL: FLOOR CROSSING & LOSING PARTY STRUCTURE ROLE */}
      {pendingFloorCross && (() => {
        const heldSlot = structure.find(
          (slot) => slot.isPlayer || (state.playerPartyRole && slot.role === state.playerPartyRole)
        );
        const roleLabel = heldSlot?.title ?? null;
        const newPartyShort = getPartyShort(pendingFloorCross, state.customParty);
        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Confirm Floor Crossing"
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E293B]/75 p-4"
          >
            <div className="w-full max-w-sm rounded-2xl border-2 border-[#15803D] bg-[#FAFAF9] p-4 text-[#1E293B] shadow-2xl space-y-3">
              <div className="text-[10px] font-extrabold tracking-widest text-rose-700 uppercase">
                Defection &amp; Structure Warning
              </div>
              <h3 className="font-display text-lg font-bold text-[#1E293B]">
                Cross the Floor: {pShort} → {newPartyShort}?
              </h3>
              <div className="flex items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white py-2.5 px-3">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-700">
                  <PartyEmblemIcon partyId={state.playerPartyId} customParty={state.customParty} className="h-5 w-5" />
                  <span>{pShort}</span>
                </div>
                <ArrowLeftRight className="h-4 w-4 text-rose-600" />
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#15803D]">
                  <PartyEmblemIcon partyId={pendingFloorCross} customParty={state.customParty} className="h-5 w-5" />
                  <span>{newPartyShort}</span>
                </div>
              </div>
              <p className="text-xs leading-relaxed text-slate-700">
                Crossing the floor from <strong>{pShort}</strong> to <strong>{newPartyShort}</strong> will immediately strip you of your position as{' '}
                <strong>{roleLabel ?? 'Member (No Executive Role)'}</strong> and anger your former allies. Do you want to continue?
              </p>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPendingFloorCross(null)}
                  className="btn-civic rounded-xl border border-slate-300 bg-white py-2.5 text-xs font-extrabold text-slate-700 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateState(switchParty(state, pendingFloorCross));
                    setPendingFloorCross(null);
                  }}
                  className="btn-civic rounded-xl border border-rose-700 bg-rose-600 py-2.5 text-xs font-extrabold text-white hover:bg-rose-700"
                >
                  Confirm Floor Crossing
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* MISSING REQUIREMENTS ALERT DIALOG (Impossible to miss regardless of scroll position) */}
      {roleAlertOpen && roleNotice && !roleNotice.ok && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-label={`Requirements Missing for ${roleNotice.title}`}
          data-testid="party-role-alert-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E293B]/75 p-4"
        >
          <div className="w-full max-w-sm rounded-2xl border-2 border-rose-500 bg-[#FAFAF9] p-4 text-[#1E293B] shadow-2xl space-y-3">
            <div className="flex items-center gap-2 text-[10.5px] font-extrabold tracking-widest text-rose-700 uppercase">
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
              <span>Requirements Lacking</span>
            </div>
            <h3 className="font-display text-base font-bold text-[#1E293B]">
              Cannot Run for {roleNotice.title}
            </h3>
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-bold leading-relaxed text-rose-900">
              {roleNotice.text}
            </div>
            <p className="text-[10.5px] font-medium text-slate-600">
              Build up your <strong>Party Loyalty</strong>, <strong>Influence</strong>, <strong>Political Office</strong>, and <strong>Party Years</strong> (and ensure you have at least <strong>1 AP</strong>) before challenging for this seat.
            </p>
            <button
              type="button"
              onClick={() => setRoleAlertOpen(false)}
              className="btn-civic w-full rounded-xl border border-[#1E293B] bg-[#FACC15] py-2.5 text-xs font-extrabold text-[#1E293B] hover:brightness-105"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
