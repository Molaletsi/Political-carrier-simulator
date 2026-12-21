import React, { useEffect, useState } from 'react';
import {
  MINISTRY_LABELS,
  OFFICES,
  PARLIAMENT_ELECTED_SEATS,
  PARLIAMENT_MAJORITY_SEATS,
  PORTFOLIO_LABELS,
  SPECIALLY_ELECTED_SEATS,
  TOTAL_PARLIAMENT_SEATS,
} from '../game/constants';
import {
  ActionId,
  canManagePartyAndCabinet,
  canRegisterBreakawayParty,
  checkOfficeEligibility,
  computeCoupRiskPct,
  computePopulationElectionThresholds,
  createProtestCrisis,
  evaluateCabinetLobby,
  formatMoney,
  formatPlayerDisplayName,
  getDraftTeamCost,
  getDutiesForOffice,
  getGeneralElectionNominationFee,
  getGeneralElectionWindowStatus,
  getOfficeTitle,
  getParliamentLeadershipInfo,
  getPartyColorHex,
  getPartyShort,
  getPoachCost,
  getRequiredDutiesTarget,
  isActiveInPolitics,
  isPlayerLeaderOfOpposition,
  lobbyForCabinetMinistry,
  performDisOperation,
  resolvePlayerOfficeTitle,
  startDialogueSession,
} from '../game/engine';
import type { SecurityActionId } from './StateTab';
import type {
  BillEffectId,
  GameState,
  MinistryId,
  OfficeId,
  PartyId,
  SchoolAllowanceTier,
} from '../types/game';
import {
  ArrowUpRight,
  Briefcase,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Crown,
  Flame,
  Gavel,
  GraduationCap,
  Handshake,
  Lock,
  MessageCircle,
  Radar,
  Shield,
  ShieldAlert,
  Siren,
  Sparkles,
  TrendingUp,
  Users,
  Vote,
} from 'lucide-react';
import { ActionArtworkIcon, OfficeRankBadge, PartyEmblemIcon } from './GameArtwork';
import { CharacterAvatar } from './CharacterAvatar';
import { inferNpcGender } from '../game/avatarTraits';
import { PartyHQPanel } from './PartyHQPanel';
import { MilestonesLegacyPanel } from './MilestonesLegacyPanel';

interface PoliticsTabProps {
  state: GameState;
  onSwitchParty: (partyId: PartyId) => void;
  onOpenCoalitionModal: () => void;
  onOpenRegisterPartyModal: () => void;
  onRunForOffice: (targetOffice: OfficeId) => void;
  onStepDown: () => void;
  onAction: (actionId: ActionId) => void;
  onMinistryDuty: (mode: 'mandate' | 'skim') => void;
  onSetWage: (wage: number) => void;
  onSetAllowance: (tier: SchoolAllowanceTier) => void;
  onProposeBill: (billId: BillEffectId) => void;
  onLaunchNoConfidence: () => void;
  onAllocatePartyFunds: (tier: 'modest' | 'blitz') => void;
  onOrderMilitaryEscort: () => void;
  onPerformDuty: (dutyId: string) => void;
  onCounterRival: (rivalId: string, mode: 'debate' | 'dig_dirt' | 'truce') => void;
  onOpenPersonnelModal: () => void;
  onDraftTeamMember: (npcId: string) => void;
  onPoachMp: (npcId: string) => void;
  onManageSecurityApparatus: (action: SecurityActionId) => void;
  onResignPolitics: () => void;
  onUpdateState: (next: GameState) => void;
  navRequest?: {
    subTab: PoliticsSubTab;
    scrollToId?: string;
    nonce: number;
  } | null;
}

type PoliticsSubTab = 'ladder' | 'parliament' | 'party_hq' | 'executive';

export const PoliticsTab: React.FC<PoliticsTabProps> = ({
  state,
  onSwitchParty,
  onOpenCoalitionModal,
  onOpenRegisterPartyModal,
  onRunForOffice,
  onStepDown,
  onAction,
  onMinistryDuty,
  onSetWage,
  onSetAllowance,
  onProposeBill,
  onLaunchNoConfidence,
  onAllocatePartyFunds,
  onOrderMilitaryEscort,
  onPerformDuty,
  onOpenPersonnelModal,
  onDraftTeamMember,
  onPoachMp,
  onManageSecurityApparatus,
  onResignPolitics,
  onUpdateState,
  navRequest,
}) => {
  const inPolitics = isActiveInPolitics(state);
  const canSeeSecurity =
    state.office === 6 || (state.office === 4 && state.ministry === 'defense');
  const [subTab, setSubTab] = useState<PoliticsSubTab>(
    navRequest?.subTab ?? (inPolitics ? 'ladder' : 'parliament')
  );
  const [ministryView, setMinistryView] = useState<'powers' | 'security'>('powers');
  const [disTargetId, setDisTargetId] = useState<string>('');
  const activeSubTab: PoliticsSubTab = inPolitics ? subTab : 'parliament';
  const navNonce = navRequest?.nonce ?? 0;
  const navSubTab = navRequest?.subTab ?? null;
  const navScrollToId = navRequest?.scrollToId ?? null;

  useEffect(() => {
    if (!navNonce || !navSubTab || !inPolitics) return;
    setSubTab(navSubTab);
    if (!navScrollToId) return;
    const rafId = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        const el = document.getElementById(navScrollToId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [navNonce, navSubTab, navScrollToId, inPolitics]);
  const eligibility = checkOfficeEligibility(state);
  const breakaway = canRegisterBreakawayParty(state);
  const apLeft = state.actionPoints;
  const isPres = state.office === 6;
  const canManageParty = canManagePartyAndCabinet(state);
  const officeDuties = getDutiesForOffice(state.office, state.ministry);
  const draftCost = getDraftTeamCost(state);
  const poachCost = getPoachCost(state);
  const draftCandidates = state.personnel
    .filter((p) => p.alive && !p.retired && !state.draftedTeamIds.includes(p.id))
    .slice(0, 4);
  const poachableMps = state.personnel
    .filter((p) => p.alive && !p.retired && p.role === 'MP' && p.partyId !== state.playerPartyId)
    .slice(0, 4);
  const dutiesTarget = getRequiredDutiesTarget(state.office);
  const dutiesDoneCount = state.dutiesDoneThisYear.length;
  const coupRiskPct = computeCoupRiskPct(state);
  const m = state.stateMetrics;
  const armyChief = state.personnel.find(
    (p) => p.alive && !p.retired && p.portfolio === 'ArmyChief'
  );
  const policeChief = state.personnel.find(
    (p) => p.alive && !p.retired && p.portfolio === 'PoliceChief'
  );
  const intelChief = state.personnel.find(
    (p) => p.alive && !p.retired && p.portfolio === 'IntelChief'
  );

  const appointedRoster = state.personnel.filter(
    (p) => p.alive && !p.retired && p.portfolio !== 'None'
  );
  const bitterCount = state.personnel.filter(
    (p) => p.alive && !p.retired && (p.bitter || p.isPlotting)
  ).length;

  return (
    <div className="space-y-3 p-3.5">
      {/* Ordinary Citizen Banner (Parliament Only) */}
      {!inPolitics ? (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-3 text-[11px] font-bold text-[#92400E]">
          Ordinary Citizen View: Showing the National Assembly hemicycle, party in power ({getPartyShort(m.rulingPartyId, state.customParty)}), and active bills. Enter politics from the <strong>Life</strong> tab to unlock Career, Party HQ &amp; Ministry.
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-1 rounded-xl border border-emerald-700/20 bg-white p-1 shadow-xs">
          <button
            type="button"
            onClick={() => setSubTab('ladder')}
            className={`btn-civic rounded-lg py-2 text-[10px] font-extrabold transition-colors whitespace-nowrap ${
              activeSubTab === 'ladder'
                ? 'bg-[#15803D] text-white shadow-xs'
                : 'text-slate-600 hover:bg-emerald-50 hover:text-[#15803D]'
            }`}
          >
            Career
          </button>
          <button
            type="button"
            onClick={() => setSubTab('parliament')}
            className={`btn-civic rounded-lg py-2 text-[10px] font-extrabold transition-colors whitespace-nowrap ${
              activeSubTab === 'parliament'
                ? 'bg-[#FACC15] text-[#1E293B] shadow-xs'
                : 'text-slate-600 hover:bg-amber-50 hover:text-[#1E293B]'
            }`}
          >
            Parliament
          </button>
          <button
            type="button"
            onClick={() => setSubTab('party_hq')}
            className={`btn-civic rounded-lg py-2 text-[10px] font-extrabold transition-colors whitespace-nowrap ${
              activeSubTab === 'party_hq'
                ? 'bg-[#15803D] text-white shadow-xs'
                : 'text-slate-600 hover:bg-emerald-50 hover:text-[#15803D]'
            }`}
          >
            Party HQ
          </button>
          <button
            type="button"
            onClick={() => setSubTab('executive')}
            className={`btn-civic rounded-lg py-2 text-[10px] font-extrabold transition-colors whitespace-nowrap ${
              activeSubTab === 'executive'
                ? 'bg-[#2563EB] text-white shadow-xs'
                : 'text-slate-600 hover:bg-blue-50 hover:text-[#2563EB]'
            }`}
          >
            Ministry
          </button>
        </div>
      )}

      {activeSubTab === 'party_hq' && inPolitics && (
        <PartyHQPanel
          state={state}
          onUpdateState={onUpdateState}
          onRunForOffice={onRunForOffice}
        />
      )}

      {/* SUBTAB 1: POLITICAL CAREER LADDER, TERM, PRIMARY STATUS & RESIGN */}
      {activeSubTab === 'ladder' && inPolitics && (
        <div className="space-y-3">
          {state.playerPartyId === 'IND' && (
            <div className="flex items-start gap-2 rounded-2xl border-2 border-[#EAB308] bg-amber-50 p-3 text-[11px] font-bold text-[#92400E]">
              <Lock className="h-4 w-4 shrink-0 mt-0.5 text-[#B45309]" />
              <div>
                <div className="font-extrabold uppercase text-[#1E293B]">
                  Independent Candidate Ballot Limits
                </div>
                <p className="mt-0.5 font-semibold text-[#92400E]">
                  Independent candidates may only contest <strong>VDC Member</strong>,{' '}
                  <strong>Ward Councillor</strong>, and <strong>MP</strong>.{' '}
                  <strong>Party Leadership</strong>, <strong>Vice President</strong>,{' '}
                  <strong>President</strong>, and <strong>Leader of the Opposition</strong>{' '}
                  require a registered political party.
                </p>
              </div>
            </div>
          )}

          {state.leadershipSabotage?.active &&
            state.leadershipSabotage.partyId === state.playerPartyId && (
              <div className="flex items-start gap-2 rounded-2xl border-2 border-rose-300 bg-rose-50 p-3 text-[11px] text-rose-800">
                <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
                <div>
                  <div className="font-extrabold uppercase text-rose-900">
                    Leadership Sabotage Active ({state.leadershipSabotage.yearsRemaining} yr left)
                  </div>
                  <p className="mt-0.5 font-semibold">
                    {state.leadershipSabotage.offenderName} is retaliating after your failed{' '}
                    <strong>{state.leadershipSabotage.challengedRoleTitle}</strong> bid — endorsements blocked and backing slashed by{' '}
                    <span className="font-mono-tabular">
                      -{state.leadershipSabotage.backingPenaltyPct}%
                    </span>.
                  </p>
                  {state.leadershipSabotage.lastIncident && (
                    <p className="mt-1 text-[10px] font-bold text-rose-700">
                      Latest: {state.leadershipSabotage.lastIncident}
                    </p>
                  )}
                </div>
              </div>
            )}

          {/* Primary / Election Status & Term Countdown */}
          <section className="rounded-2xl border-2 border-[#EAB308] bg-white p-3 shadow-xs space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-[10px] font-extrabold uppercase text-[#15803D]">
                  Political Career Status
                </div>
                <div className="text-xs font-extrabold text-[#1E293B]">
                  {resolvePlayerOfficeTitle(state)} · {getPartyShort(state.playerPartyId, state.customParty)}
                </div>
              </div>
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-mono-tabular text-[10px] font-extrabold text-[#15803D]">
                {state.office > 0 && state.office < 6
                  ? `Term ${state.yearsInCurrentOffice}/${OFFICES[state.office].minTermYears}y`
                  : state.office === 6
                  ? `Pres. Yr ${state.yearsAsPresident}`
                  : 'Candidate'}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-700">
                Primary Ticket:{' '}
                {state.primaryNominationSeat
                  ? `${getOfficeTitle(state.primaryNominationSeat.office, state.route)} · ${state.primaryNominationSeat.areaName}`
                  : state.primaryWonForOffice
                  ? getOfficeTitle(state.primaryWonForOffice, state.route)
                  : 'None'}
              </span>
              <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[#15803D]">
                Primaries: Open Anytime
              </span>
              <span className={`rounded-md px-2 py-0.5 ${
                getGeneralElectionWindowStatus(state).isOpen
                  ? 'bg-[#15803D] text-white'
                  : 'bg-blue-50 text-[#2563EB]'
              }`}>
                {getGeneralElectionWindowStatus(state).label}
              </span>
              {state.primaryBlockedOffice && (
                <span className="rounded-md bg-rose-100 px-2 py-0.5 text-rose-700">
                  Blocked: {getOfficeTitle(state.primaryBlockedOffice, state.route)} (This Cycle)
                </span>
              )}
              <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[#92400E]">
                Primary Bonus +{state.primaryBackingBonus ?? 0}
              </span>
            </div>
            <button
              type="button"
              disabled={state.inPrisonYears > 0}
              onClick={onResignPolitics}
              className="btn-civic w-full rounded-xl border border-rose-300 bg-rose-50 py-2 text-[11px] font-extrabold text-rose-700 hover:bg-rose-100 disabled:opacity-45"
            >
              Resign from Politics &amp; Return to Work
            </button>
          </section>

          {/* Sitting Ruling MP: Lobby / Apply for Cabinet Ministry */}
          {state.office === 3 && state.route === 'ruling' && (
            <section className="rounded-2xl border-2 border-[#2563EB]/40 bg-white p-3 shadow-xs space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Briefcase className="h-4 w-4 text-[#2563EB]" />
                  <h2 className="text-xs font-extrabold text-[#2563EB] uppercase">
                    Lobby for Cabinet Ministry
                  </h2>
                </div>
                <span className="rounded-full bg-blue-50 px-2 py-0.5 font-mono-tabular text-[10px] font-extrabold text-[#2563EB]">
                  Min. 1 AP
                </span>
              </div>
              <p className="text-[10.5px] text-slate-600">
                As a sitting Ruling Party MP, pitch yourself to State House for a Cabinet portfolio. Relevant Diploma, Degree, or PhD credentials dramatically raise your odds.
              </p>
              <div className="grid grid-cols-1 gap-1.5">
                {(['finance', 'defense', 'education', 'health', 'justice', 'mines'] as MinistryId[]).map(
                  (minId) => {
                    const evalRes = evaluateCabinetLobby(state, minId);
                    const label = MINISTRY_LABELS[minId];
                    return (
                      <div
                        key={minId}
                        className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#FAFAF9] px-2.5 py-2"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-extrabold text-[#1E293B]">
                            <span>{label.name}</span>
                            <span
                              className={`rounded px-1.5 py-0 text-[9px] font-extrabold ${
                                evalRes.qualified
                                  ? 'bg-emerald-100 text-[#15803D]'
                                  : 'bg-rose-100 text-rose-700'
                              }`}
                            >
                              {evalRes.qualified ? 'Qualified' : 'Unqualified'}
                            </span>
                          </div>
                          <div className="text-[9.5px] text-slate-600">
                            {evalRes.reason}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={
                            apLeft <= 0 ||
                            state.inPrisonYears > 0 ||
                            state.bankBalance < evalRes.cost
                          }
                          onClick={() => onUpdateState(lobbyForCabinetMinistry(state, minId))}
                          className="btn-civic shrink-0 rounded-lg border border-[#1E293B] bg-[#FACC15] px-2.5 py-1.5 text-[10px] font-extrabold text-[#1E293B] hover:brightness-105 disabled:opacity-40"
                        >
                          Lobby ({formatMoney(evalRes.cost)})
                        </button>
                      </div>
                    );
                  }
                )}
              </div>
            </section>
          )}

          {/* Mandatory Yearly Office Duties (Every Tier 0-6) */}
          <section className="rounded-2xl border-2 border-[#15803D]/30 bg-white p-3 shadow-sm space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <ClipboardCheck className="h-4 w-4 shrink-0 text-[#15803D]" />
                <h2 className="truncate text-xs font-extrabold text-[#15803D] uppercase">
                  Yearly Office Duties ({resolvePlayerOfficeTitle(state)})
                </h2>
              </div>
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 font-mono-tabular text-[10px] font-extrabold ${
                  dutiesDoneCount >= dutiesTarget
                    ? 'bg-emerald-100 text-[#15803D]'
                    : 'bg-amber-100 text-[#B45309]'
                }`}
              >
                {dutiesDoneCount}/{dutiesTarget} {state.office >= 1 ? 'Req' : 'Goal'}
              </span>
            </div>

            <p className="text-[10px] font-medium text-slate-600">
              Deliveries: <strong className="text-[#1E293B]">{state.deliveriesCompleted}</strong> · Check WhatsApp buzz to spot what citizens actually demand before choosing duties.
            </p>

            <div className="space-y-1.5">
              {officeDuties.map((duty) => {
                const done = state.dutiesDoneThisYear.includes(duty.id);
                const cantAfford =
                  state.bankBalance < duty.costCash ||
                  (duty.costTreasuryM ? state.stateMetrics.treasury < duty.costTreasuryM : false);
                return (
                  <button
                    key={duty.id}
                    type="button"
                    disabled={
                      done ||
                      apLeft <= 0 ||
                      state.inPrisonYears > 0 ||
                      cantAfford
                    }
                    onClick={() => onPerformDuty(duty.id)}
                    className={`btn-civic flex w-full items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-left min-h-[44px] ${
                      done
                        ? 'border-emerald-200 bg-emerald-50/70 opacity-75'
                        : 'border-slate-200 bg-[#FAFAF9] hover:border-[#15803D] disabled:opacity-45'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#1E293B]">
                        {duty.scopeLabel && (
                          <span className="rounded bg-slate-800 px-1 py-0 text-[8px] font-extrabold uppercase text-[#FACC15]">
                            {duty.scopeLabel}
                          </span>
                        )}
                        <span className="truncate">{duty.title}</span>
                      </div>
                      <div className="text-[10px] text-slate-600">
                        {duty.subtitle} · +{duty.influenceGain} Infl · +
                        {duty.followingGain.toLocaleString('en-US')} Fol
                        {duty.costCash > 0 ? ` · -${formatMoney(duty.costCash)}` : ''}
                      </div>
                    </div>
                    <span className="shrink-0 rounded-lg bg-emerald-100 px-1.5 py-1 font-mono-tabular text-[10px] font-extrabold text-[#15803D]">
                      {done ? 'DONE' : '1 AP'}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 px-3 py-2 text-[10.5px] font-bold text-[#15803D]">
            To switch parties or cross the floor, open <strong>Party HQ → Floor Crossing &amp; Party</strong>.
          </div>

          {!state.customParty && state.office < 6 && (
            <section className="rounded-2xl border border-amber-300 bg-amber-50/75 p-3 shadow-xs space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#1E293B]">
                  <Sparkles className="h-4 w-4 text-[#B45309]" />
                  <span>Register Breakaway Party</span>
                </div>
                <button
                  type="button"
                  disabled={!breakaway.eligible}
                  onClick={onOpenRegisterPartyModal}
                  className="btn-civic rounded-xl border border-[#1E293B] bg-[#FACC15] px-2.5 py-1 text-[11px] font-extrabold text-[#1E293B] disabled:opacity-45 min-h-[32px]"
                >
                  Found Party
                </button>
              </div>
              <p className="text-[10px] font-medium text-slate-600">
                {breakaway.eligible
                  ? `Eligible (${breakaway.reason}) · Fee ${formatMoney(breakaway.fee)}`
                  : breakaway.reason}
              </p>
            </section>
          )}

          {/* Party Leader Controls (Office 5+) */}
          {(state.isPartyLeader ||
            state.playerPartyRole === 'leader' ||
            Boolean(
              state.partyStructures?.[state.playerPartyId]?.some(
                (s) => s.role === 'leader' && s.isPlayer
              )
            )) && (
            <section className="rounded-2xl border-2 border-[#EAB308] bg-amber-50/70 p-3 shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Crown className="h-4 w-4 text-[#B45309]" />
                  <h2 className="text-xs font-extrabold text-[#1E293B] uppercase">
                    Party Leader War Chest
                  </h2>
                </div>
                <span className="font-mono-tabular text-[11px] font-bold text-[#15803D]">
                  Unity {state.stateMetrics.partyUnity}%
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={apLeft <= 0 || state.bankBalance < 25000}
                  onClick={() => onAllocatePartyFunds('modest')}
                  className="btn-civic rounded-xl border border-amber-300 bg-white px-2.5 py-2 text-left hover:bg-amber-50 disabled:opacity-45 min-h-[44px]"
                >
                  <div className="text-[11px] font-extrabold text-[#1E293B]">
                    Fund Drive ($25k)
                  </div>
                  <div className="text-[10px] text-slate-600">
                    +8% Unity · Swing voters
                  </div>
                </button>
                <button
                  type="button"
                  disabled={apLeft <= 0 || state.bankBalance < 75000}
                  onClick={() => onAllocatePartyFunds('blitz')}
                  className="btn-civic rounded-xl border border-[#1E293B] bg-[#FACC15] px-2.5 py-2 text-left hover:brightness-105 disabled:opacity-45 min-h-[44px]"
                >
                  <div className="text-[11px] font-extrabold text-[#1E293B]">
                    National Blitz ($75k)
                  </div>
                  <div className="text-[10px] text-[#1E293B]/80">
                    +16% Unity · +12% Backing
                  </div>
                </button>
              </div>
            </section>
          )}

          {/* Career Ladder with Cel-Shaded Badges */}
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-extrabold tracking-wider text-slate-700 uppercase">
                Career Ladder
              </h2>
              {state.office > 0 && (
                <button
                  type="button"
                  onClick={onStepDown}
                  className="text-[11px] font-bold text-rose-600 hover:text-rose-700 underline"
                >
                  Step Down / Retire
                </button>
              )}
            </div>

            <div className="space-y-2">
              {([1, 2, 3, 4, 5, 6] as OfficeId[]).map((officeId) => {
                const spec = OFFICES[officeId];
                const title =
                  officeId === state.office
                    ? resolvePlayerOfficeTitle(state)
                    : getOfficeTitle(officeId, state.route);
                const isCurrent = state.office === officeId;
                const isPassed = state.office > officeId;
                const isNext = state.office + 1 === officeId;
                const isDirectBallotTier = officeId <= 3;
                const isInd = state.playerPartyId === 'IND';
                const thresholds = isDirectBallotTier
                  ? computePopulationElectionThresholds(state, officeId)
                  : null;
                const nomFee = isDirectBallotTier
                  ? getGeneralElectionNominationFee(officeId)
                  : 0;

                return (
                  <div
                    key={officeId}
                    className={`rounded-2xl border p-3 shadow-xs ${
                      isCurrent
                        ? 'border-[#15803D] bg-emerald-50'
                        : isNext && isDirectBallotTier
                        ? 'border-[#EAB308] bg-white shadow-sm'
                        : 'border-slate-200 bg-white/85 opacity-85'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <OfficeRankBadge officeId={officeId} className="h-9 w-9 shrink-0" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono-tabular text-[11px] font-extrabold text-[#15803D]">
                              0{officeId}
                            </span>
                            <h3 className="truncate text-xs font-extrabold text-[#1E293B]">
                              {title}
                            </h3>
                            {isCurrent && (
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#15803D]" />
                            )}
                            {isCurrent && officeId < 6 && (
                              <span className="rounded bg-emerald-100 px-1.5 py-0 text-[9px] font-extrabold text-[#15803D]">
                                Term {state.yearsInCurrentOffice}/{spec.minTermYears}y
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 flex flex-wrap gap-x-2 gap-y-0.5 text-[10px] font-medium text-slate-600 tabular-nums">
                            <span>Salary {formatMoney(spec.salary)}/yr</span>
                            <span>· Age {spec.minAge}+</span>
                            <span>· Term {spec.minTermYears}y</span>
                            {isDirectBallotTier && thresholds && (
                              <>
                                <span>· Pop {thresholds.areaPopulation.toLocaleString('en-US')}</span>
                                <span>· Rec Fol {thresholds.recommendedFollowers.toLocaleString('en-US')}</span>
                                <span>· Rec Infl {thresholds.recommendedInfluence}</span>
                                <span>· Appr {spec.minApproval}%</span>
                                <span>· Ward {spec.minWardTrust}%</span>
                                <span>· Deliv {spec.minDeliveries}</span>
                                <span className="font-bold text-[#1E293B]">
                                  · Fee {formatMoney(nomFee)} ({isInd ? 'Self' : 'Party'})
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      {officeId > state.office && isDirectBallotTier && (
                        isInd ? (
                          <button
                            type="button"
                            disabled={
                              state.inPrisonYears > 0 ||
                              state.treasonWarrantActive ||
                              !getGeneralElectionWindowStatus(state).isOpen
                            }
                            onClick={() => onRunForOffice(officeId)}
                            className="btn-civic inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#1E293B] bg-[#FACC15] px-2.5 py-2 text-[10.5px] font-extrabold text-[#1E293B] shadow-xs min-h-[40px] hover:brightness-105 disabled:opacity-40"
                          >
                            <span>
                              {getGeneralElectionWindowStatus(state).isOpen
                                ? 'Run (General)'
                                : `Awaiting ${getGeneralElectionWindowStatus(state).nextYear}`}
                            </span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setSubTab('party_hq')}
                            className="btn-civic inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#15803D] bg-emerald-50 px-2.5 py-2 text-[10.5px] font-extrabold text-[#15803D] shadow-xs min-h-[40px] hover:bg-emerald-100"
                          >
                            <span>Party HQ</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </button>
                        )
                      )}

                      {officeId > state.office && !isDirectBallotTier && (
                        <span className="shrink-0 rounded-xl border border-slate-300 bg-slate-100 px-2 py-1 text-right text-[9.5px] font-extrabold text-slate-700">
                          {isInd
                            ? 'Requires Party'
                            : officeId === 4
                            ? state.route === 'ruling'
                              ? 'Cabinet Lobby'
                              : 'Party Appointment'
                            : officeId === 5
                            ? state.route === 'ruling'
                              ? 'Ruling Party VP Rule'
                              : state.office >= 3 && isPlayerLeaderOfOpposition(state)
                              ? 'Majority Opp Leader'
                              : 'Party / Opp Role'
                            : 'Party Leader + Gen Win'}
                        </span>
                      )}

                      {isPassed && (
                        <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-[#15803D]">
                          Held
                        </span>
                      )}
                    </div>

                    {isNext && isDirectBallotTier && !eligibility.eligible && (
                      <p className="mt-2 rounded-lg bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700">
                        Needs: {eligibility.reasons.join(' · ')}
                      </p>
                    )}
                    {isDirectBallotTier && officeId > state.office && (
                      <p className="mt-1.5 text-[10px] font-semibold text-slate-600">
                        {isInd
                          ? `Independent ballot: bypasses party primaries. Personal nomination fee: ${formatMoney(nomFee)} (recorded in Bank Statement).`
                          : officeId === 1
                          ? `Enter via Party HQ → Nominations. ${getPartyShort(state.playerPartyId, state.customParty)} covers the ${formatMoney(nomFee)} nomination fee.`
                          : `Win the internal ${getPartyShort(state.playerPartyId, state.customParty)} nominee primary in Party HQ first. ${getPartyShort(state.playerPartyId, state.customParty)} covers the ${formatMoney(nomFee)} general election fee.`}
                      </p>
                    )}
                    {officeId === 4 && officeId > state.office && (
                      <p className="mt-1.5 text-[10px] font-semibold text-slate-600">
                        No direct ballot — win an MP seat first, then lobby State House for a Cabinet Ministry.
                      </p>
                    )}
                    {officeId === 5 && officeId > state.office && (
                      <p className="mt-1.5 text-[10px] font-semibold text-slate-600">
                        Party-derived — the Ruling Party&apos;s Vice President unconditionally becomes Vice President of Botswana, or lead the largest opposition party in Parliament.
                      </p>
                    )}
                    {officeId === 6 && officeId > state.office && (
                      <p className="mt-1.5 text-[10px] font-semibold text-slate-600">
                        Party-derived — cannot be won via standalone vote. Become Party President / Leader and win a National General Election majority.
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* SUBTAB 2: PARLIAMENTARY VOTING, NO CONFIDENCE & 32+ PERSONNEL ROSTER */}
      {activeSubTab === 'parliament' && (
        <div className="space-y-3">
          {/* Personnel Roster Launcher Card (Politics Mode only) */}
          {inPolitics && (
          <section className="rounded-2xl border-2 border-[#15803D]/30 bg-white p-3.5 shadow-sm space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-xs font-extrabold text-[#15803D] uppercase">
                  Personnel & Shadow Cabinet Roster
                </h2>
                <p className="mt-0.5 text-[11px] text-slate-600">
                  Manage {state.personnel.filter((p) => p.alive && !p.retired).length}{' '}
                  living MPs, Ministers, Generals & Strategists. Appoint allies,
                  run wiretaps, or fire bitter rivals.
                </p>
              </div>
              <span className="shrink-0 rounded-lg bg-emerald-100 px-2 py-1 font-mono-tabular text-[11px] font-extrabold text-[#15803D]">
                {appointedRoster.length} Active
              </span>
            </div>

            {bitterCount > 0 && (
              <div className="rounded-lg bg-rose-50 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700">
                Alert: {bitterCount} bitter or plotting figure(s) inside Parliament!
              </div>
            )}

            <button
              type="button"
              onClick={onOpenPersonnelModal}
              className="btn-civic flex w-full items-center justify-center gap-2 rounded-xl border border-[#1E293B] bg-[#FACC15] py-2.5 text-xs font-extrabold text-[#1E293B] shadow-xs hover:brightness-105 min-h-[44px]"
            >
              <Users className="h-4 w-4" />
              <span>Open Full Personnel Roster (32+ NPCs)</span>
            </button>

            {appointedRoster.length > 0 && (
              <div className="space-y-1 pt-1">
                <div className="text-[10px] font-bold uppercase text-slate-500">
                  Current Key Appointments
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  {appointedRoster.slice(0, 5).map((npc) => (
                    <div
                      key={npc.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-[#FAFAF9] px-2.5 py-1.5 text-[11px]"
                    >
                      <span className="font-bold text-[#1E293B] truncate">
                        {npc.name}
                      </span>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <span className="font-semibold text-[#15803D]">
                          {PORTFOLIO_LABELS[npc.portfolio]} ({npc.loyalty}%)
                        </span>
                        <button
                          type="button"
                          data-testid={`parliament-talk-btn-${npc.id}`}
                          disabled={state.inPrisonYears > 0}
                          onClick={() => {
                            const res = startDialogueSession(state, {
                              channel: 'in_person',
                              goal: 'political_support',
                              targetId: npc.id,
                              targetKind: 'politician',
                            });
                            if (res.ok) onUpdateState(res.state);
                          }}
                          className="btn-civic inline-flex items-center gap-0.5 rounded-md border border-[#15803D] bg-[#15803D] px-1.5 py-0.5 text-[9.5px] font-extrabold text-white hover:bg-[#166534] disabled:opacity-40"
                        >
                          <MessageCircle className="h-2.5 w-2.5" />
                          <span>Talk</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
          )}

          {/* Draft Election Team & High-Roller MP Poaching (Politics Mode only) */}
          {inPolitics && (
          <section className="rounded-2xl border-2 border-[#EAB308]/60 bg-white p-3.5 shadow-sm space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-xs font-extrabold text-[#1E293B] uppercase">
                  Draft Election Team &amp; Poach Sitting MPs
                </h2>
                <p className="text-[10px] text-slate-600">
                  Recruit loyal operatives (+2.5% odds each) or poach sitting MPs from rival parties. Reaching {PARLIAMENT_MAJORITY_SEATS} seats as Party President / Leader or custom founder commands a Parliamentary majority and wins the Presidency!
                </p>
              </div>
              <span className="shrink-0 rounded-lg bg-amber-100 px-2 py-0.5 font-mono-tabular text-[10px] font-extrabold text-amber-900">
                Team {state.draftedTeamIds.length} · Recog {state.nameRecognition}
              </span>
            </div>

            {!canManageParty && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] font-bold text-[#92400E]">
                Only the Party Leader can recruit candidates or appoint Cabinet members.
              </div>
            )}

            <div className="space-y-1.5">
              <div className="text-[10px] font-extrabold uppercase text-[#15803D]">
                Draft Campaign Operatives ({formatMoney(draftCost)} each)
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {draftCandidates.map((npc) => (
                  <div
                    key={npc.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-[#FAFAF9] px-2.5 py-1.5 text-[11px]"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-bold text-[#1E293B]">{npc.name}</div>
                      <div className="text-[9px] text-slate-500">{npc.role} · {npc.partyId} · Loy {npc.loyalty}%</div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        data-testid={`draft-talk-btn-${npc.id}`}
                        disabled={state.inPrisonYears > 0}
                        onClick={() => {
                          const res = startDialogueSession(state, {
                            channel: 'in_person',
                            goal: 'political_support',
                            targetId: npc.id,
                            targetKind: 'politician',
                          });
                          if (res.ok) onUpdateState(res.state);
                        }}
                        className="btn-civic inline-flex items-center gap-0.5 rounded-lg border border-slate-300 bg-white px-2 py-1 text-[10px] font-extrabold text-[#1E293B] hover:border-[#15803D] disabled:opacity-40"
                      >
                        <MessageCircle className="h-3 w-3" />
                        <span>Talk</span>
                      </button>
                      <button
                        type="button"
                        disabled={!canManageParty || state.actionPoints <= 0 || state.bankBalance < draftCost}
                        onClick={() => onDraftTeamMember(npc.id)}
                        className="btn-civic shrink-0 rounded-lg border border-[#15803D] bg-emerald-50 px-2 py-1 text-[10px] font-extrabold text-[#15803D] hover:bg-emerald-100 disabled:opacity-40"
                      >
                        Draft
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-1.5 pt-1 border-t border-slate-100">
              <div className="flex items-center justify-between text-[10px] font-extrabold uppercase text-rose-700">
                <span>Poach Rival MPs ({formatMoney(poachCost)})</span>
                <span className="font-mono-tabular text-[#1E293B]">
                  {getPartyShort(state.playerPartyId, state.customParty)} Seats: {state.stateMetrics.partySeats[state.playerPartyId] ?? 0}/{PARLIAMENT_MAJORITY_SEATS}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {poachableMps.map((mp) => (
                  <div
                    key={mp.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50/50 px-2.5 py-1.5 text-[11px]"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-bold text-[#1E293B]">{mp.name}</div>
                      <div className="text-[9px] text-slate-600">From {mp.partyId} · Integrity {mp.integrity}% · Pop {mp.popularity}%</div>
                    </div>
                    <button
                      type="button"
                      disabled={!canManageParty || state.actionPoints <= 0 || state.bankBalance < poachCost}
                      onClick={() => onPoachMp(mp.id)}
                      className="btn-civic shrink-0 rounded-lg border border-[#1E293B] bg-[#FACC15] px-2 py-1 text-[10px] font-extrabold text-[#1E293B] hover:brightness-105 disabled:opacity-40"
                    >
                      Poach (+1 Seat)
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </section>
          )}

          {/* Multi-Party Parliament Seat Balance */}
          <section className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Vote className="h-4 w-4 text-[#15803D]" />
                <h2 className="text-xs font-extrabold text-[#1E293B] uppercase">
                  National Assembly ({TOTAL_PARLIAMENT_SEATS} Seats)
                </h2>
              </div>
              <span className="font-mono-tabular text-[11px] font-bold text-slate-600">
                {PARLIAMENT_MAJORITY_SEATS} Majority
              </span>
            </div>
            <div className="text-[10px] font-semibold text-slate-500">
              {PARLIAMENT_ELECTED_SEATS} Elected Constituencies + {SPECIALLY_ELECTED_SEATS} Specially Elected MPs · Next Election: {state.nextGeneralElectionYear ?? 2034}
            </div>

            <div className="flex h-3.5 w-full overflow-hidden rounded-full border border-slate-200">
              {(['BDP', 'BNF', 'BCP', 'AP', 'IND', 'CUSTOM'] as PartyId[]).map(
                (pid) => {
                  const seats = state.stateMetrics.partySeats[pid] ?? 0;
                  if (seats <= 0) return null;
                  return (
                    <div
                      key={pid}
                      style={{
                        width: `${(seats / TOTAL_PARLIAMENT_SEATS) * 100}%`,
                        backgroundColor: getPartyColorHex(pid, state.customParty),
                      }}
                      title={`${getPartyShort(pid, state.customParty)}: ${seats} seats`}
                    />
                  );
                }
              )}
            </div>

            <div className="flex flex-wrap gap-x-2.5 gap-y-1 text-[10px] font-bold tabular-nums">
              {(['BDP', 'BNF', 'BCP', 'AP', 'IND', 'CUSTOM'] as PartyId[]).map(
                (pid) => {
                  const seats = state.stateMetrics.partySeats[pid] ?? 0;
                  if (seats <= 0) return null;
                  return (
                    <span
                      key={pid}
                      className="inline-flex items-center gap-1 text-[#1E293B]"
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{
                          backgroundColor: getPartyColorHex(pid, state.customParty),
                        }}
                      />
                      <span>
                        {getPartyShort(pid, state.customParty)}: {seats}
                      </span>
                    </span>
                  );
                }
              )}
            </div>

            {(() => {
              const leadership = getParliamentLeadershipInfo(state);
              const presIsPlayer = leadership.presidentName === state.playerName;
              const vpIsPlayer =
                leadership.hasNamedVicePresident &&
                leadership.vicePresidentName === state.playerName;
              const oppIsPlayer = leadership.leaderOfOppositionName === state.playerName;
              return (
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/75 px-2.5 py-2 text-[10.5px]">
                    <CharacterAvatar
                      seed={leadership.presidentName}
                      gender={
                        presIsPlayer
                          ? state.playerGender
                          : state.politicians?.find((p) => p.name === leadership.presidentName)?.gender ??
                            state.people?.find((p) => p.name === leadership.presidentName)?.gender ??
                            inferNpcGender(leadership.presidentName, 'president')
                      }
                      role="president"
                      office={6}
                      mood={presIsPlayer && state.stats.approval >= 60 ? 'happy' : 'stern'}
                      partyColor={getPartyColorHex(leadership.rulingPartyId, state.customParty)}
                      size={40}
                    />
                    <div className="min-w-0">
                      <div className="text-[9.5px] font-extrabold uppercase text-[#15803D]">
                        Ruling Party &amp; State House
                      </div>
                      <div className="font-extrabold text-[#1E293B]">
                        {getPartyShort(leadership.rulingPartyId, state.customParty)} ({leadership.rulingSeats} seats)
                      </div>
                      <div className="text-slate-600 truncate">
                        Pres:{' '}
                        <strong>
                          {presIsPlayer ? formatPlayerDisplayName(state) : leadership.presidentName}
                        </strong>
                        {presIsPlayer && (
                          <span className="ml-1 rounded bg-[#FACC15] px-1 py-0 text-[9px] font-extrabold text-[#1E293B]">
                            You
                          </span>
                        )}
                      </div>
                      <div
                        data-testid="parliament-vp-row"
                        className="text-slate-600 truncate"
                      >
                        VP:{' '}
                        {leadership.hasNamedVicePresident && leadership.vicePresidentName ? (
                          <>
                            <strong>
                              {vpIsPlayer
                                ? formatPlayerDisplayName(state)
                                : leadership.vicePresidentName}
                            </strong>
                            {vpIsPlayer && (
                              <span className="ml-1 rounded bg-[#FACC15] px-1 py-0 text-[9px] font-extrabold text-[#1E293B]">
                                You
                              </span>
                            )}
                          </>
                        ) : (
                          <>
                            <span className="italic text-amber-800">Vacant</span>
                            {state.isPartyLeader && state.route === 'ruling' && (
                              <button
                                type="button"
                                onClick={() => setSubTab('party_hq')}
                                className="ml-1 rounded bg-[#FACC15] px-1.5 py-0 text-[8.5px] font-extrabold text-[#1E293B] hover:brightness-105"
                              >
                                Appoint in Party HQ
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 rounded-xl border border-blue-200 bg-blue-50/75 px-2.5 py-2 text-[10.5px]">
                    <CharacterAvatar
                      seed={leadership.leaderOfOppositionName}
                      gender={
                        oppIsPlayer
                          ? state.playerGender
                          : state.politicians?.find((p) => p.name === leadership.leaderOfOppositionName)?.gender ??
                            state.people?.find((p) => p.name === leadership.leaderOfOppositionName)?.gender ??
                            inferNpcGender(leadership.leaderOfOppositionName, 'rival')
                      }
                      role={oppIsPlayer ? 'politician' : 'rival'}
                      mood="stern"
                      partyColor={getPartyColorHex(leadership.officialOppositionPartyId, state.customParty)}
                      size={40}
                    />
                    <div className="min-w-0">
                      <div className="text-[9.5px] font-extrabold uppercase text-[#2563EB]">
                        Official Opposition
                      </div>
                      <div className="font-extrabold text-[#1E293B]">
                        {getPartyShort(leadership.officialOppositionPartyId, state.customParty)} ({leadership.officialOppositionSeats} seats)
                      </div>
                      <div className="text-slate-600 truncate">
                        Leader:{' '}
                        <strong>
                          {oppIsPlayer
                            ? formatPlayerDisplayName(state)
                            : leadership.leaderOfOppositionName}
                        </strong>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}

            <MilestonesLegacyPanel state={state} />

            <div className="rounded-xl border border-slate-200 bg-[#FAFAF9] px-2.5 py-1.5 text-[10.5px] font-bold text-slate-700">
              Tax Tier: <span className="uppercase">{m.taxRate}</span> · Min Wage: ${m.minimumWage}/mo ·{' '}
              {m.rulingSeats >= PARLIAMENT_MAJORITY_SEATS
                ? 'Majority Government'
                : 'Minority / Coalition Territory'}
            </div>

            {inPolitics && state.office >= 2 && !state.stateMetrics.coalitionFormed && (
              <button
                type="button"
                disabled={state.inPrisonYears > 0}
                onClick={onOpenCoalitionModal}
                className="btn-civic flex w-full items-center justify-center gap-2 rounded-xl border border-[#15803D] bg-emerald-50 py-2 text-xs font-extrabold text-[#15803D] hover:bg-emerald-100 disabled:opacity-45 min-h-[42px]"
              >
                <Handshake className="h-4 w-4" />
                <span>Negotiate Coalition Pact (Hung Parliament)</span>
              </button>
            )}

            {/* Motion of No Confidence button for MP+ */}
            {inPolitics && state.office >= 3 && state.office < 6 && (
              <button
                type="button"
                disabled={state.inPrisonYears > 0}
                onClick={onLaunchNoConfidence}
                className="btn-civic mt-1 flex w-full items-center justify-center gap-2 rounded-xl border border-rose-300 bg-rose-50 py-2.5 text-xs font-extrabold text-rose-700 hover:bg-rose-100 disabled:opacity-45 min-h-[44px]"
              >
                <Gavel className="h-4 w-4" />
                <span>Launch Motion of No Confidence</span>
              </button>
            )}
          </section>

          {/* Parliamentary Bills (Read-only order paper for Ordinary Citizens, interactive for MP+) */}
          <section className="space-y-2">
            <h2 className="text-xs font-extrabold tracking-wider text-slate-700 uppercase">
              {inPolitics
                ? 'Introduce Parliamentary Legislation (MP+ Required)'
                : 'Active Bills & Laws on the Order Paper'}
            </h2>

            {(
              [
                {
                  id: 'jobs_bill' as BillEffectId,
                  title: 'Industrial Jobs & Works Bill',
                  sub: '-$240M Treasury · -3.5% Unemp · +4% GDP',
                },
                {
                  id: 'wage_hike' as BillEffectId,
                  title: 'National Living Wage Act ($550/mo)',
                  sub: 'Raises minimum wage · Unions cheer',
                },
                {
                  id: 'school_grant' as BillEffectId,
                  title: 'Universal Student Allowance Act',
                  sub: 'Free school stipends (-$160M/yr Treasury)',
                },
                {
                  id: 'infra_bill' as BillEffectId,
                  title: 'Power Grid Modernization Bill',
                  sub: '-$290M Treasury · +6% GDP growth',
                },
                {
                  id: 'anti_corruption_bill' as BillEffectId,
                  title: 'Independent Procurement Audit Act',
                  sub: '+$220M recovered · +Integrity · +Approval',
                },
                {
                  id: 'stimulus_budget_bill' as BillEffectId,
                  title: 'National Economic Stimulus Package',
                  sub: '-$320M Treasury · +4.5% GDP · -2.5% Unemp',
                },
                {
                  id: 'tax_hike_bill' as BillEffectId,
                  title: 'High-Bracket Revenue Tax Bill',
                  sub: '+$90M/yr Treasury revenue · -5% Approval',
                },
              ] as const
            ).map((bill) => (
              <button
                key={bill.id}
                type="button"
                disabled={state.office < 3 || apLeft <= 0 || state.inPrisonYears > 0}
                onClick={() => onProposeBill(bill.id)}
                className="btn-civic flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3 text-left shadow-xs hover:border-[#15803D] disabled:opacity-45 min-h-[48px]"
              >
                <div className="flex items-center gap-2.5">
                  <ActionArtworkIcon kind="ballot" className="h-8 w-8 shrink-0" />
                  <div>
                    <div className="text-xs font-extrabold text-[#1E293B]">
                      {bill.title}
                    </div>
                    <div className="text-[11px] text-slate-600">{bill.sub}</div>
                  </div>
                </div>
                <span className="shrink-0 rounded-lg bg-emerald-100 px-2 py-1 font-mono-tabular text-[10px] font-extrabold text-[#15803D]">
                  {inPolitics ? 'Vote · 1 AP' : 'In Debate'}
                </span>
              </button>
            ))}
          </section>
        </div>
      )}

      {/* SUBTAB 3: MINISTRY DUTIES, PRESIDENTIAL EXECUTIVE & CONDITIONAL SECURITY */}
      {activeSubTab === 'executive' && inPolitics && (
        <div className="space-y-3">
          {canSeeSecurity && (
            <div className="grid grid-cols-2 gap-1 rounded-xl border border-blue-200 bg-white p-1 shadow-xs">
              <button
                type="button"
                onClick={() => setMinistryView('powers')}
                className={`btn-civic rounded-lg py-1.5 text-[10.5px] font-extrabold ${
                  ministryView === 'powers'
                    ? 'bg-[#2563EB] text-white'
                    : 'text-slate-600 hover:bg-blue-50'
                }`}
              >
                Ministry &amp; Decrees
              </button>
              <button
                type="button"
                onClick={() => setMinistryView('security')}
                className={`btn-civic rounded-lg py-1.5 text-[10.5px] font-extrabold ${
                  ministryView === 'security'
                    ? 'bg-[#1E293B] text-[#FACC15]'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                Security &amp; Coup Radar
              </button>
            </div>
          )}

          {canSeeSecurity && ministryView === 'security' && (
            <div className="space-y-3">
              <section className="rounded-2xl border-2 border-slate-200 bg-white p-3 shadow-sm space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#1E293B]">
                    <Radar
                      className={`h-4 w-4 ${
                        coupRiskPct >= 60
                          ? 'text-rose-600'
                          : coupRiskPct >= 38
                          ? 'text-amber-600'
                          : 'text-[#15803D]'
                      }`}
                    />
                    <span>Live Coup Risk Radar</span>
                  </div>
                  <span
                    className={`font-mono-tabular rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                      coupRiskPct >= 60
                        ? 'bg-rose-100 text-rose-700'
                        : coupRiskPct >= 38
                        ? 'bg-amber-100 text-[#B45309]'
                        : 'bg-emerald-100 text-[#15803D]'
                    }`}
                  >
                    {coupRiskPct}% Risk
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 ring-1 ring-slate-200">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      coupRiskPct >= 60
                        ? 'bg-rose-600'
                        : coupRiskPct >= 38
                        ? 'bg-amber-500'
                        : 'bg-[#15803D]'
                    }`}
                    style={{ width: `${coupRiskPct}%` }}
                  />
                </div>
                <div className="flex flex-wrap justify-between text-[10px] font-bold text-slate-600 tabular-nums">
                  <span>Army: {m.militaryStrength}% ({m.armyPayTier} pay)</span>
                  <span>Police: {m.policeStrength}% ({m.policePayTier} pay)</span>
                  <span>Guard Loy: {state.stats.loyalty}%</span>
                </div>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-3 shadow-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-[#1E293B]">
                    High Command &amp; Intelligence
                  </span>
                  <button
                    type="button"
                    onClick={onOpenPersonnelModal}
                    className="text-[11px] font-extrabold text-[#15803D] underline"
                  >
                    Swap Chiefs in Roster
                  </button>
                </div>
                {[
                  { slot: 'ArmyChief', label: 'Army Commander', npc: armyChief },
                  { slot: 'PoliceChief', label: 'Police Chief', npc: policeChief },
                  { slot: 'IntelChief', label: 'Intel Director', npc: intelChief },
                ].map((item) => (
                  <div
                    key={item.slot}
                    className={`flex items-center justify-between rounded-xl border px-2.5 py-2 text-[11px] ${
                      item.npc && (item.npc.loyalty < 48 || item.npc.isPlotting)
                        ? 'border-rose-300 bg-rose-50/75'
                        : 'border-slate-200 bg-[#FAFAF9]'
                    }`}
                  >
                    <div>
                      <div className="font-extrabold text-[#1E293B]">
                        {item.npc ? item.npc.name : 'Vacant Slot'}
                      </div>
                      <div className="text-[10px] text-slate-600">
                        {item.npc
                          ? `${PORTFOLIO_LABELS[item.npc.portfolio]} · ${item.npc.ideology} · ${item.npc.mood}`
                          : `${item.label} unassigned`}
                      </div>
                    </div>
                    <span
                      className={`font-mono-tabular font-extrabold ${
                        item.npc && item.npc.loyalty < 48
                          ? 'text-rose-600'
                          : 'text-[#15803D]'
                      }`}
                    >
                      {item.npc ? `${item.npc.loyalty}% Loy` : '--'}
                    </span>
                  </div>
                ))}
              </section>

              <section className="space-y-1.5">
                {[
                  {
                    id: 'expand_army_gear' as SecurityActionId,
                    title: 'Procure Army Armored Gear (-$180M)',
                    sub: '+10% Military Strength · +4% Guard Loyalty',
                    icon: Shield,
                    disabled: m.treasury < 180,
                  },
                  {
                    id: 'modernize_barracks' as SecurityActionId,
                    title: 'Modernize Military Barracks (-$140M)',
                    sub: '+10% Guard Loyalty · +5% Military Strength',
                    icon: Flame,
                    disabled: m.treasury < 140,
                  },
                  {
                    id: 'army_pay_raise' as SecurityActionId,
                    title: 'Raise Military Pay & Allowances',
                    sub: 'HIGH pay · +8% Guard Loyalty',
                    icon: Crown,
                    disabled: m.armyPayTier === 'high',
                  },
                  {
                    id: 'army_pay_cut' as SecurityActionId,
                    title: 'Slash Military Allowances',
                    sub: 'Saves $30M/yr · -10% Loyalty (Coup risk!)',
                    icon: Lock,
                    disabled: m.armyPayTier === 'low',
                  },
                  {
                    id: 'expand_police_units' as SecurityActionId,
                    title: 'Expand National Police Patrols (-$150M)',
                    sub: '+11% Police Strength',
                    icon: Siren,
                    disabled: m.treasury < 150,
                  },
                  {
                    id: 'police_pay_raise' as SecurityActionId,
                    title: 'Boost National Police Pay Tier',
                    sub: 'HIGH pay · +4% Loyalty',
                    icon: Siren,
                    disabled: m.policePayTier === 'high',
                  },
                  {
                    id: 'police_pay_cut' as SecurityActionId,
                    title: 'Freeze Police Overtime Pay',
                    sub: 'LOW pay · Saves $20M/yr',
                    icon: Siren,
                    disabled: m.policePayTier === 'low',
                  },
                ].map((act) => {
                  const Icon = act.icon;
                  return (
                    <button
                      key={act.id}
                      type="button"
                      disabled={!isPres || apLeft <= 0 || act.disabled}
                      onClick={() => onManageSecurityApparatus(act.id)}
                      className="btn-civic flex w-full items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-left shadow-xs hover:border-[#2563EB] disabled:opacity-45 min-h-[44px]"
                    >
                      <div className="flex items-center gap-2">
                        <Icon className="h-4 w-4 shrink-0 text-[#2563EB]" />
                        <div>
                          <div className="text-xs font-extrabold text-[#1E293B]">
                            {act.title}
                          </div>
                          <div className="text-[10px] text-slate-600">{act.sub}</div>
                        </div>
                      </div>
                      <span className="shrink-0 font-mono-tabular text-[10px] font-extrabold text-[#2563EB]">
                        1 AP
                      </span>
                    </button>
                  );
                })}
              </section>

              {/* Presidential Intelligence Service (DIS) & Crowd Control */}
              {isPres && (
                <section className="rounded-2xl border-2 border-[#1E293B]/30 bg-white p-3 shadow-xs space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <ShieldAlert className="h-4 w-4 text-rose-700" />
                      <h3 className="text-xs font-extrabold text-[#1E293B] uppercase">
                        Presidential Intelligence (DIS) &amp; Police Powers
                      </h3>
                    </div>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[9.5px] font-extrabold text-slate-700">
                      Police {m.policeStrength}%
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <button
                      type="button"
                      disabled={apLeft <= 0 || state.bankBalance < 12000}
                      onClick={() => onUpdateState(performDisOperation(state, 'wiretap_rival'))}
                      className="btn-civic flex w-full items-center justify-between rounded-xl border border-slate-200 bg-[#FAFAF9] px-2.5 py-2 text-left hover:border-[#1E293B] disabled:opacity-45"
                    >
                      <div>
                        <div className="text-xs font-extrabold text-[#1E293B]">
                          DIS Wiretap &amp; Signal Sweep (P12,000)
                        </div>
                        <div className="text-[10px] text-slate-600">
                          Unmasks barracks plotters &amp; exposes rival dirt (+4 Heat, 14% leak risk)
                        </div>
                      </div>
                      <span className="font-mono-tabular text-[10px] font-extrabold text-[#15803D]">
                        1 AP
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={apLeft <= 0 || state.bankBalance < 18000}
                      onClick={() => onUpdateState(performDisOperation(state, 'harass_critic'))}
                      className="btn-civic flex w-full items-center justify-between rounded-xl border border-amber-300 bg-amber-50/70 px-2.5 py-2 text-left hover:border-amber-500 disabled:opacity-45"
                    >
                      <div>
                        <div className="text-xs font-extrabold text-[#92400E]">
                          DIS Audit &amp; Harass Critics (P18,000)
                        </div>
                        <div className="text-[10px] text-slate-600">
                          Weakens rival attacks (-16 Hostility, -10% Opp Trust, +12 Heat)
                        </div>
                      </div>
                      <span className="font-mono-tabular text-[10px] font-extrabold text-[#92400E]">
                        1 AP
                      </span>
                    </button>

                    <div className="rounded-xl border border-rose-300 bg-rose-50/75 p-2.5 space-y-1.5">
                      <div className="text-xs font-extrabold text-rose-800">
                        Covert Threat Elimination (P45,000 · Extreme Risk)
                      </div>
                      <div className="flex items-center gap-1.5">
                        <select
                          aria-label="Select DIS elimination target"
                          value={
                            disTargetId ||
                            state.personnel.find(
                              (p) => p.alive && !p.retired && (p.isPlotting || p.bitter || p.faction === 'opposition')
                            )?.id ||
                            ''
                          }
                          onChange={(e) => setDisTargetId(e.target.value)}
                          className="min-w-0 flex-1 rounded-lg border border-rose-200 bg-white px-2 py-1 text-[10.5px] font-bold text-[#1E293B]"
                        >
                          {state.personnel
                            .filter((p) => p.alive && !p.retired)
                            .slice(0, 16)
                            .map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name} ({p.partyId} · {p.isPlotting ? 'Plotting' : p.mood})
                              </option>
                            ))}
                        </select>
                        <button
                          type="button"
                          disabled={apLeft <= 0 || state.bankBalance < 45000}
                          onClick={() =>
                            onUpdateState(
                              performDisOperation(
                                state,
                                'eliminate_threat',
                                disTargetId || undefined
                              )
                            )
                          }
                          className="btn-civic shrink-0 rounded-lg border border-rose-600 bg-rose-600 px-2.5 py-1 text-[10px] font-extrabold text-white hover:bg-rose-700 disabled:opacity-45"
                        >
                          Execute
                        </button>
                      </div>
                      <div className="text-[9.5px] text-rose-700">
                        45% exposure triggers international sanctions &amp; mass street protests (+24 Heat).
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onUpdateState({
                          ...state,
                          activeModal: {
                            type: 'protest_crisis',
                            crisis: createProtestCrisis(state),
                          },
                        })
                      }
                      className="btn-civic flex w-full items-center justify-between rounded-xl border border-blue-200 bg-blue-50/75 px-2.5 py-2 text-left hover:border-[#2563EB]"
                    >
                      <div>
                        <div className="text-xs font-extrabold text-[#2563EB]">
                          Handle Active Street Unrest / Crowd Control
                        </div>
                        <div className="text-[10px] text-slate-600">
                          Deploy dialogue, riot police, or curfew orders
                        </div>
                      </div>
                      <span className="font-mono-tabular text-[10px] font-extrabold text-[#2563EB]">
                        Open
                      </span>
                    </button>
                  </div>
                </section>
              )}
            </div>
          )}

          {(!canSeeSecurity || ministryView === 'powers') && (
            <>
          {state.office === 4 && state.ministry && (
            <section className="rounded-2xl border-2 border-[#2563EB]/40 bg-white p-3.5 shadow-sm space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Briefcase className="h-4 w-4 text-[#2563EB]" />
                  <h2 className="text-xs font-extrabold text-[#2563EB] uppercase">
                    {MINISTRY_LABELS[state.ministry].name}
                  </h2>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                    state.ministryWorkDoneThisYear
                      ? 'bg-emerald-100 text-[#15803D]'
                      : 'bg-amber-100 text-[#B45309]'
                  }`}
                >
                  {state.ministryWorkDoneThisYear ? 'Completed' : 'Due'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                    state.ministerQualified !== false
                      ? 'bg-emerald-100 text-[#15803D]'
                      : 'bg-rose-100 text-rose-700'
                  }`}
                >
                  {state.ministerQualified !== false
                    ? 'Qualified Portfolio'
                    : 'Unqualified — Scandal/Firing Risk'}
                </span>
              </div>
              <p className="text-[11px] text-slate-600">
                {MINISTRY_LABELS[state.ministry].focus}. Skipping annual duties
                hurts Approval & Backing.
              </p>

              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  disabled={apLeft <= 0}
                  onClick={() => onMinistryDuty('mandate')}
                  className="btn-civic flex items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50/70 px-3 py-2.5 text-left hover:border-[#2563EB] disabled:opacity-45 min-h-[46px]"
                >
                  <div>
                    <div className="text-xs font-extrabold text-[#1E293B]">
                      Execute Ministerial Reform Mandate
                    </div>
                    <div className="text-[11px] text-slate-600">
                      Boosts sector performance · +5% Approval · +6% Backing
                    </div>
                  </div>
                  <span className="shrink-0 font-mono-tabular text-[11px] font-extrabold text-[#15803D]">
                    1 AP
                  </span>
                </button>

                <button
                  type="button"
                  disabled={apLeft <= 0}
                  onClick={() => onMinistryDuty('skim')}
                  className="btn-civic flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50/70 px-3 py-2.5 text-left hover:border-rose-500 disabled:opacity-45 min-h-[46px]"
                >
                  <div>
                    <div className="text-xs font-extrabold text-rose-800">
                      Skim Ministerial Procurement Budget
                    </div>
                    <div className="text-[11px] text-rose-700">
                      +$38k–$62k cash · +18 Crime Heat · +1 Indictment
                    </div>
                  </div>
                  <span className="shrink-0 font-mono-tabular text-[11px] font-extrabold text-rose-700">
                    1 AP
                  </span>
                </button>
              </div>
            </section>
          )}

          {isPres ? (
            <div className="space-y-3">
              {/* Presidential Perks: Escort + Policies */}
              <section className="rounded-2xl border-2 border-[#EAB308] bg-white p-3.5 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Crown className="h-4 w-4 text-[#B45309]" />
                    <h2 className="text-xs font-extrabold text-[#1E293B] uppercase">
                      Presidential Policy & Perks
                    </h2>
                  </div>
                  <span className="font-mono-tabular text-[11px] font-extrabold text-[#15803D]">
                    Treasury ${state.stateMetrics.treasury}M
                  </span>
                </div>

                {/* Military Escort Perk */}
                <button
                  type="button"
                  disabled={
                    state.militaryEscortActive ||
                    apLeft <= 0 ||
                    state.stateMetrics.treasury < 30
                  }
                  onClick={onOrderMilitaryEscort}
                  className={`btn-civic flex w-full items-center justify-between gap-3 rounded-xl border p-2.5 text-left min-h-[46px] ${
                    state.militaryEscortActive
                      ? 'border-emerald-300 bg-emerald-50'
                      : 'border-amber-300 bg-amber-50/80 hover:bg-amber-100'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#1E293B]">
                      <Shield className="h-4 w-4 text-[#15803D]" />
                      <span>
                        {state.militaryEscortActive
                          ? 'Military Escort Active'
                          : 'Order Presidential Military Escort ($30M)'}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-600">
                      Blocks motorcade assassination plots · +6% Guard Loyalty
                    </div>
                  </div>
                  <span className="shrink-0 font-mono-tabular text-[10px] font-extrabold text-[#15803D]">
                    {state.militaryEscortActive ? 'ACTIVE' : '1 AP'}
                  </span>
                </button>

                {/* Minimum Wage */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px]">
                    <span className="font-bold text-slate-700">
                      National Minimum Wage
                    </span>
                    <span className="font-mono-tabular font-extrabold text-[#15803D]">
                      ${state.stateMetrics.minimumWage}/mo
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[150, 250, 500, 850].map((w) => (
                      <button
                        key={w}
                        type="button"
                        onClick={() => onSetWage(w)}
                        className={`btn-civic rounded-lg border py-1.5 font-mono-tabular text-[11px] font-extrabold min-h-[36px] ${
                          state.stateMetrics.minimumWage === w
                            ? 'border-[#1E293B] bg-[#FACC15] text-[#1E293B]'
                            : 'border-slate-200 bg-[#FAFAF9] text-slate-700 hover:border-emerald-500'
                        }`}
                      >
                        ${w}
                      </button>
                    ))}
                  </div>
                </div>

                {/* School Allowances */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="inline-flex items-center gap-1 font-bold text-slate-700">
                      <GraduationCap className="h-3.5 w-3.5 text-[#2563EB]" />
                      School Allowances
                    </span>
                    <span className="font-extrabold text-[#2563EB] uppercase">
                      {state.stateMetrics.schoolAllowance}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['none', 'basic', 'generous'] as SchoolAllowanceTier[]).map(
                      (tier) => (
                        <button
                          key={tier}
                          type="button"
                          onClick={() => onSetAllowance(tier)}
                          className={`btn-civic rounded-lg border py-1.5 text-[11px] font-extrabold capitalize min-h-[36px] ${
                            state.stateMetrics.schoolAllowance === tier
                              ? 'border-[#2563EB] bg-[#2563EB] text-white'
                              : 'border-slate-200 bg-[#FAFAF9] text-slate-700 hover:border-blue-500'
                          }`}
                        >
                          {tier}
                        </button>
                      )
                    )}
                  </div>
                </div>
              </section>

              {/* Executive Actions */}
              <section className="space-y-2">
                <h2 className="text-xs font-extrabold tracking-wider text-slate-700 uppercase">
                  Executive Decrees
                </h2>

                {[
                  {
                    id: 'exec_create_jobs' as ActionId,
                    title: 'Create Jobs & Industrial Works',
                    sub: '-$250M Treasury · -3.5% Unemp · +4% GDP',
                    icon: Briefcase,
                    disabled: state.stateMetrics.treasury < 250,
                    tone: 'border-emerald-200 bg-white',
                  },
                  {
                    id: 'exec_infrastructure' as ActionId,
                    title: 'Build Power Grid & Highways',
                    sub: '-$300M Treasury · +6% GDP · +7% Approval',
                    icon: Building2,
                    disabled: state.stateMetrics.treasury < 300,
                    tone: 'border-emerald-200 bg-white',
                  },
                  {
                    id: 'exec_world_bank' as ActionId,
                    title: 'Borrow from World Bank',
                    sub: '+$800M Treasury · +$950M National Debt',
                    icon: TrendingUp,
                    disabled: false,
                    tone: 'border-blue-200 bg-white',
                  },
                  {
                    id: 'exec_pay_guards' as ActionId,
                    title: 'Expand Military & Pay Guards',
                    sub: '-$220M Treasury · +10% Military · +14% Guards',
                    icon: Shield,
                    disabled: state.stateMetrics.treasury < 220,
                    tone: 'border-amber-200 bg-white',
                  },
                  {
                    id: 'exec_expand_police' as ActionId,
                    title: 'Expand National Police Force',
                    sub: '-$180M Treasury · +12% Police · +5% Loyalty',
                    icon: ShieldAlert,
                    disabled: state.stateMetrics.treasury < 180,
                    tone: 'border-blue-200 bg-white',
                  },
                  {
                    id: 'exec_crackdown' as ActionId,
                    title: 'Crack Down on Opposition & Press',
                    sub: '-18% Opp Trust · +1 Indictment · Sanctions risk',
                    icon: Gavel,
                    disabled: false,
                    tone: 'border-rose-200 bg-rose-50/70',
                  },
                  {
                    id: 'exec_embezzle' as ActionId,
                    title: 'Embezzle State Treasury',
                    sub: '+$320k personal · -$150M Treasury · +1 Indictment',
                    icon: Lock,
                    disabled: state.stateMetrics.treasury < 150,
                    tone: 'border-rose-200 bg-rose-50/70',
                  },
                  {
                    id: 'exec_war' as ActionId,
                    title: 'Attack Neighboring Nation',
                    sub: '-$400M Treasury · War gamble & sanctions',
                    icon: Flame,
                    disabled: state.stateMetrics.treasury < 400,
                    tone: 'border-orange-300 bg-orange-50/70',
                  },
                ].map((act) => {
                  const Icon = act.icon;
                  return (
                    <button
                      key={act.id}
                      type="button"
                      disabled={apLeft <= 0 || act.disabled}
                      onClick={() => onAction(act.id)}
                      className={`btn-civic flex w-full items-center justify-between gap-3 rounded-2xl border px-3 py-2.5 text-left shadow-xs hover:border-[#15803D] disabled:opacity-45 min-h-[46px] ${act.tone}`}
                    >
                      <div>
                        <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#1E293B]">
                          <Icon className="h-3.5 w-3.5 text-[#15803D]" />
                          <span>{act.title}</span>
                        </div>
                        <div className="text-[11px] text-slate-600">{act.sub}</div>
                      </div>
                      <span className="shrink-0 font-mono-tabular text-[11px] font-extrabold text-[#15803D]">
                        1 AP
                      </span>
                    </button>
                  );
                })}

                <button
                  type="button"
                  disabled={
                    apLeft <= 0 ||
                    state.stateMetrics.onePartyState ||
                    state.stats.loyalty < 75 ||
                    state.stats.approval < 60
                  }
                  onClick={() => onAction('exec_one_party')}
                  className="btn-civic flex w-full items-center justify-between gap-3 rounded-2xl border-2 border-[#EAB308] bg-[#FEF9C3] px-3 py-2.5 text-left hover:brightness-105 disabled:opacity-45 min-h-[46px]"
                >
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#1E293B]">
                      <Crown className="h-3.5 w-3.5 text-[#B45309]" />
                      <span>
                        {state.stateMetrics.onePartyState
                          ? 'One-Party State Active'
                          : 'Declare One-Party State'}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-700">
                      Req: 75% Guards & 60% Approval · Heir inherits Presidency
                    </div>
                  </div>
                  <span className="shrink-0 font-mono-tabular text-[11px] font-extrabold text-[#1E293B]">
                    {state.stateMetrics.onePartyState ? 'ACTIVE' : '1 AP'}
                  </span>
                </button>
              </section>
            </div>
          ) : (
            state.office !== 4 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-4 text-xs text-slate-700 shadow-sm space-y-1.5">
                <div className="font-extrabold text-[#15803D]">
                  Ministry & Presidential Powers Locked
                </div>
                <p className="text-[11px] leading-relaxed text-slate-600">
                  Reach <span className="font-bold text-[#2563EB]">Cabinet Minister</span>{' '}
                  to run your Ministry mandate, or win the{' '}
                  <span className="font-bold text-[#15803D]">Presidency</span> to
                  unlock Minimum Wage, Student Allowances, Military Escort, and
                  Executive Decrees.
                </p>
              </div>
            )
          )}
            </>
          )}
        </div>
      )}
    </div>
  );
};
