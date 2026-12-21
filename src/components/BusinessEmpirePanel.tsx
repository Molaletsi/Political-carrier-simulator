import React, { useEffect, useState } from 'react';
import {
  COMPANY_TYPE_CATALOG,
  PARTIES,
} from '../game/constants';
import {
  buyCompanyEquipment,
  buyOutRivalTycoon,
  checkTenderEligibility,
  computeTenderBidPricingPreview,
  executePendingTender,
  expandCompanyBranch,
  fireNamedEmployee,
  fireWorker,
  formatMoney,
  getActiveCompany,
  getCompanyAnnualPayroll,
  getCompanyAssetValue,
  getCompanyStaffQualityStats,
  getEquipmentForSector,
  getEquipmentLabel,
  getNextTenderMilestoneInfo,
  getSectorCompanyAdvantage,
  getSingleMissingEquipment,
  getTotalWorkers,
  getWorkerRoleLabel,
  getWorkerRolesForSector,
  hireNamedEmployee,
  hireWorker,
  payCompanyTaxes,
  promoteNamedEmployee,
  refreshCompanyCandidates,
  registerCompany,
  repairCompanyFleet,
  resolveBusinessLawsuit,
  resolveTenderBidAction,
  resolveTenderStrike,
  selectActiveCompany,
  sellCompany,
  setCompanyWageTier,
  sponsorParty,
  AD_CHANNELS,
  completeOrAcceptPrivateJob,
  generatePrivateJobsForCompany,
  runCompanyAdCampaign,
  toggleCompanyInsurance,
  toggleCompanySecurity,
  updateTenderOperations,
} from '../game/engine';
import { SportsLeaguePanel } from './SportsLeaguePanel';
import { BusinessManagerPanel } from './BusinessManagerPanel';
import { ShowroomPanel } from './ShowroomPanel';
import type {
  ActiveTenderContract,
  ExperienceTier,
  GameState,
  PartyId,
  TenderBidOutcome,
  TenderShiftSchedule,
  TenderTier,
  TenderWageLevel,
  WorkerRole,
} from '../types/game';
import {
  AlertTriangle,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  FileSignature,
  Handshake,
  Landmark,
  Megaphone,
  RefreshCw,
  Shield,
  ShieldCheck,
  TrendingUp,
  Trophy,
  Truck,
  UserPlus,
  Users,
  Wrench,
  XCircle,
} from 'lucide-react';

interface BusinessEmpirePanelProps {
  state: GameState;
  onUpdateState: (next: GameState) => void;
  firmsExtraContent?: React.ReactNode;
}

type EmpireTab =
  | 'companies'
  | 'active'
  | 'tenders'
  | 'clients'
  | 'seekers'
  | 'staff'
  | 'sponsor'
  | 'rivals'
  | 'showroom';

function tierBadgeClass(tier: TenderTier): string {
  if (tier === 'Mega') return 'bg-purple-100 text-purple-800 border-purple-300';
  if (tier === 'Emergency') return 'bg-rose-100 text-rose-800 border-rose-300';
  if (tier === 'Medium') return 'bg-amber-100 text-[#92400E] border-amber-300';
  return 'bg-emerald-100 text-[#15803D] border-emerald-300';
}

export const BusinessEmpirePanel: React.FC<BusinessEmpirePanelProps> = ({
  state,
  onUpdateState,
  firmsExtraContent,
}) => {
  const [empireTab, setEmpireTab] = useState<EmpireTab>(
    state.companies.length > 0 ? 'tenders' : 'companies'
  );
  const [showSports, setShowSports] = useState(false);
  const [newName, setNewName] = useState('');
  const [bribeAmounts, setBribeAmounts] = useState<Record<string, number>>({});
  const [customBidPrices, setCustomBidPrices] = useState<Record<string, number>>({});
  const [staffNotice, setStaffNotice] = useState<{ tone: 'emerald' | 'amber' | 'rose'; text: string } | null>(null);
  const [clientNotice, setClientNotice] = useState<{ tone: 'emerald' | 'amber' | 'rose'; text: string } | null>(null);
  const [seekerTierFilter, setSeekerTierFilter] = useState<'all' | ExperienceTier>('all');
  const [seekerRoleFilter, setSeekerRoleFilter] = useState<'all' | WorkerRole>('all');
  const [bidNotice, setBidNotice] = useState<{
    tenderId: string;
    outcome: TenderBidOutcome;
  } | null>(null);
  const [sponsorAmount, setSponsorAmount] = useState(50000);
  const [opsNotice, setOpsNotice] = useState<string | null>(null);

  useEffect(() => {
    setBidNotice(null);
    setCustomBidPrices({});
  }, [state.year]);

  const handleOpsUpdate = (contractId: string, patch: Parameters<typeof updateTenderOperations>[2]) => {
    const res = updateTenderOperations(state, contractId, patch);
    setOpsNotice(res.message);
    onUpdateState(res.state);
  };

  const statusBadgeClass = (status: ActiveTenderContract['status']) => {
    if (status === 'Strike Halted') return 'bg-rose-600 text-white';
    if (status === 'Delayed') return 'bg-amber-100 text-[#92400E] border border-amber-300';
    if (status === 'Over Budget') return 'bg-orange-100 text-orange-800 border border-orange-300';
    return 'bg-emerald-100 text-[#15803D] border border-emerald-300';
  };

  const locked = state.inPrisonYears > 0;
  const ap = state.actionPoints;
  const activeComp = getActiveCompany(state);
  const rulingId = state.stateMetrics.rulingPartyId;
  const rulingSponsored = state.sponsoredParties[rulingId] || 0;
  const isRulingInsider = rulingSponsored >= 50000;
  const oppSponsored = Object.entries(state.sponsoredParties).some(
    ([pid, amt]) => pid !== rulingId && pid !== 'IND' && amt >= 25000
  );
  const isHedging = rulingSponsored >= 25000 && oppSponsored;

  const partyIds: PartyId[] = ['BDP', 'BNF', 'BCP', 'AP'];
  if (state.customParty) partyIds.push('CUSTOM');

  const getPartyShortName = (pid: PartyId) =>
    pid === 'CUSTOM' && state.customParty
      ? state.customParty.shortCode
      : pid === 'IND'
      ? 'IND'
      : PARTIES[pid === 'CUSTOM' ? 'BDP' : pid].shortName;

  const handleBid = (
    tenderId: string,
    method: 'honest' | 'bribe' | 'sponsor',
    rentMissingMachine = false
  ) => {
    if (!activeComp) return;
    const tender = state.activeTenders.find((t) => t.id === tenderId);
    if (!tender) return;
    const defaultBribe = Math.max(5000, Math.round(tender.payout * 0.08));
    const bribe = bribeAmounts[tenderId] ?? defaultBribe;
    const bidPrice = customBidPrices[tenderId] ?? tender.payout;

    const result = resolveTenderBidAction({
      state,
      companyId: activeComp.id,
      tenderId,
      method,
      bribeAmount: method === 'bribe' ? bribe : 0,
      customBidPrice: bidPrice,
      rentMissingMachine,
    });
    setBidNotice({ tenderId, outcome: result.outcome });
    onUpdateState(result.state);
  };

  useEffect(() => {
    if (empireTab !== 'clients' || !activeComp) return;
    if ((activeComp.privateJobs?.length ?? 0) === 0) {
      const fresh = generatePrivateJobsForCompany(activeComp, {
        adBoostStrength: activeComp.adBoostStrength ?? 0,
        leagueSponsorActive: Boolean(state.leagueSponsorship),
      });
      onUpdateState({
        ...state,
        companies: state.companies.map((c) =>
          c.id === activeComp.id ? { ...c, privateJobs: fresh } : c
        ),
      });
    }
  }, [empireTab, activeComp?.id]);

  if (showSports) {
    return (
      <SportsLeaguePanel
        state={state}
        onUpdateState={onUpdateState}
        onClose={() => setShowSports(false)}
      />
    );
  }

  return (
    <div className="space-y-3">
      {/* Empire Header + Sports Toggle + 6-Tab Sub-nav */}
      <section className="rounded-2xl border-2 border-[#15803D]/30 bg-white p-3 shadow-xs space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#15803D] uppercase">
            <Building2 className="h-4 w-4" />
            <span>Firms &amp; Tenders</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono-tabular text-[10px] font-extrabold text-slate-600">
              {state.companies.length} Firm{state.companies.length === 1 ? '' : 's'} · {state.totalTendersWon} Won
            </span>
            <button
              type="button"
              data-testid="firms-open-sports-btn"
              onClick={() => setShowSports(true)}
              className="btn-civic inline-flex items-center gap-1 rounded-full bg-[#FACC15] px-2.5 py-1 text-[10px] font-black text-[#1E293B] shadow-xs hover:brightness-95"
            >
              <Trophy className="h-3 w-3" />
              <span>Sports / Soccer</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-1 rounded-xl border border-emerald-700/15 bg-[#FAFAF9] p-1">
          {(
            [
              { id: 'companies' as EmpireTab, label: 'Plot & Fleet', icon: Building2 },
              {
                id: 'active' as EmpireTab,
                label: `Active (${state.pendingTenders.length})`,
                icon: Clock,
              },
              {
                id: 'tenders' as EmpireTab,
                label: `Board (${state.activeTenders.length})`,
                icon: FileSignature,
              },
              { id: 'clients' as EmpireTab, label: 'Private & Ads', icon: Megaphone },
              { id: 'seekers' as EmpireTab, label: 'Job Seekers', icon: UserPlus },
              { id: 'staff' as EmpireTab, label: 'Staff', icon: Users },
            ]
          ).map((tab) => {
            const Icon = tab.icon;
            const active = empireTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                data-testid={`empire-tab-${tab.id}`}
                onClick={() => setEmpireTab(tab.id)}
                className={`btn-civic flex items-center justify-center gap-1 rounded-lg px-1 py-1.5 text-[9.5px] font-extrabold whitespace-nowrap ${
                  active
                    ? tab.id === 'tenders'
                      ? 'bg-[#FACC15] text-[#1E293B] shadow-xs'
                      : 'bg-[#15803D] text-white shadow-xs'
                    : 'text-slate-600 hover:bg-emerald-50'
                }`}
              >
                <Icon className="h-3 w-3 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-1.5 pt-0.5">
          <button
            type="button"
            onClick={() => setEmpireTab('sponsor')}
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[9.5px] font-extrabold ${
              empireTab === 'sponsor'
                ? 'border-[#15803D] bg-emerald-50 text-[#15803D]'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Handshake className="h-2.5 w-2.5" /> Political Sponsor
          </button>
          <button
            type="button"
            onClick={() => setEmpireTab('rivals')}
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[9.5px] font-extrabold ${
              empireTab === 'rivals'
                ? 'border-[#15803D] bg-emerald-50 text-[#15803D]'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <TrendingUp className="h-2.5 w-2.5" /> Rival Tycoons
          </button>
          <button
            type="button"
            data-testid="empire-tab-showroom"
            onClick={() => setEmpireTab('showroom')}
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[9.5px] font-extrabold ${
              empireTab === 'showroom'
                ? 'border-[#15803D] bg-[#15803D] text-[#FACC15]'
                : 'border-emerald-200 bg-emerald-50/60 text-[#15803D] hover:bg-emerald-50'
            }`}
          >
            <Landmark className="h-2.5 w-2.5" /> Showroom &amp; Real Estate
          </button>
        </div>
      </section>

      {/* ACTIVE BUSINESS LAWSUIT ALERT */}
      {state.businessLawsuit && (
        <section className="rounded-2xl border-2 border-rose-500 bg-rose-50 p-3 shadow-xs space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-rose-700 uppercase">
                <AlertTriangle className="h-4 w-4" />
                <span>Business Lawsuit: {state.businessLawsuit.companyName}</span>
              </div>
              <h3 className="mt-0.5 text-xs font-extrabold text-[#1E293B]">
                {state.businessLawsuit.title}
              </h3>
              <p className="mt-0.5 text-[10.5px] text-slate-700">
                {state.businessLawsuit.description}
              </p>
            </div>
            <span className="shrink-0 font-mono-tabular text-[11px] font-extrabold text-rose-700">
              {formatMoney(state.businessLawsuit.claimAmount)}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            <button
              type="button"
              disabled={locked || state.bankBalance < state.businessLawsuit.settlementAmount}
              onClick={() => onUpdateState(resolveBusinessLawsuit(state, 'settle'))}
              className="btn-civic rounded-lg border border-[#15803D] bg-white px-2 py-1.5 text-[9.5px] font-extrabold text-[#15803D] disabled:opacity-40"
            >
              Settle ({formatMoney(state.businessLawsuit.settlementAmount)})
            </button>
            <button
              type="button"
              disabled={locked || state.bankBalance < state.businessLawsuit.lawyerFee}
              onClick={() => onUpdateState(resolveBusinessLawsuit(state, 'lawyer'))}
              className="btn-civic rounded-lg border border-[#1E293B] bg-[#FACC15] px-2 py-1.5 text-[9.5px] font-extrabold text-[#1E293B] disabled:opacity-40"
            >
              Fight ({formatMoney(state.businessLawsuit.lawyerFee)})
            </button>
            <button
              type="button"
              data-testid="lawsuit-blame-manager-btn"
              disabled={locked || !state.businessOperations?.[state.businessLawsuit.companyId]?.manager}
              onClick={() => onUpdateState(resolveBusinessLawsuit(state, 'blame_manager'))}
              className="btn-civic rounded-lg border border-amber-500 bg-amber-100 px-2 py-1.5 text-[9.5px] font-extrabold text-amber-900 disabled:opacity-40"
            >
              Blame Manager
            </button>
            <button
              type="button"
              disabled={locked}
              onClick={() => onUpdateState(resolveBusinessLawsuit(state, 'ignore'))}
              className="btn-civic rounded-lg border border-rose-400 bg-rose-100 px-2 py-1.5 text-[9.5px] font-extrabold text-rose-800 disabled:opacity-40"
            >
              Ignore
            </button>
          </div>
        </section>
      )}

      {/* SUBTAB: ACTIVE TENDERS & OPERATIONS */}
      {empireTab === 'active' && (
        <div className="space-y-3">
          {state.pendingTenders.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 text-center text-xs text-slate-600">
              No active government contracts yet. Bid and win contracts on the{' '}
              <button
                type="button"
                onClick={() => setEmpireTab('tenders')}
                className="font-extrabold text-[#15803D] underline"
              >
                Tender Board
              </button>
              .
            </div>
          ) : (
            <section
              data-testid="active-tenders-ops"
              className="rounded-2xl border-2 border-[#15803D] bg-emerald-50/60 p-3 shadow-xs space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase text-[#15803D]">
                  <Clock className="h-4 w-4" />
                  <span>Active Tenders &amp; Operations ({state.pendingTenders.length})</span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateState({ ...state, activeModal: { type: 'bank_loan' } })
                  }
                  className="btn-civic flex items-center gap-1 rounded-lg border border-[#1E293B] bg-[#FACC15] px-2 py-1 text-[9.5px] font-extrabold text-[#1E293B]"
                >
                  <Landmark className="h-3 w-3" />
                  <span>Tender Loan</span>
                </button>
              </div>

              {opsNotice && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[10px] font-bold text-[#92400E]">
                  {opsNotice}
                </div>
              )}

              {state.pendingTenders.map((cnt) => {
                const dur = Math.max(1, cnt.durationYears ?? 1);
                const elapsed = Math.min(dur, cnt.yearsElapsed ?? 0);
                const pct = Math.min(100, Math.round((elapsed / dur) * 100));
                const reqCrew = cnt.requiredCrew ?? 4;
                const assigned = cnt.assignedWorkers ?? reqCrew;
                const morale = cnt.morale ?? 76;
                const fatigue = cnt.fatigue ?? 15;
                const status = cnt.status ?? 'On Track';
                const schedule = cnt.shiftSchedule ?? 'standard';
                const wage = cnt.wageLevel ?? 'fair';
                const nextMile = getNextTenderMilestoneInfo(cnt);
                const matCost = Math.max(4000, Math.round((cnt.costToExecute / dur) * 0.45));
                const isFinalStep = dur === 1 || elapsed + 1 >= dur;

                return (
                  <div
                    key={cnt.id}
                    className="rounded-2xl border border-[#15803D]/35 bg-white p-3 space-y-2.5 shadow-2xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`rounded px-1.5 py-0.5 text-[9px] font-extrabold uppercase ${statusBadgeClass(status)}`}>
                            {status}
                          </span>
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold text-slate-600">
                            {cnt.clientMinistry ?? 'Ministry of Infrastructure'}
                          </span>
                        </div>
                        <h3 className="mt-1 text-xs font-extrabold text-[#1E293B]">
                          {cnt.title}
                        </h3>
                      </div>
                      <span className="shrink-0 font-mono-tabular text-[10px] font-extrabold text-[#15803D]">
                        Year {elapsed.toFixed(1)} of {dur}
                      </span>
                    </div>

                    {/* Project Progress Bar */}
                    <div className="space-y-1">
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            cnt.strikeActive ? 'bg-rose-500' : 'bg-[#15803D]'
                          }`}
                          style={{ width: `${Math.max(6, pct)}%` }}
                        />
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-1 text-[9.5px] font-semibold text-slate-600 font-mono-tabular">
                        <span>Crew: {assigned}/{reqCrew} req</span>
                        <span>Due: {cnt.deadlineYear ?? cnt.wonYear + dur}</span>
                        <span>Spent {formatMoney(cnt.budgetSpent ?? 0)} / Pay {formatMoney(cnt.payout)}</span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-1 text-[9.5px] font-bold text-[#15803D]">
                        <span>Next Milestone: {nextMile.label}</span>
                        <span>Received: {formatMoney(cnt.payoutReceived ?? 0)}</span>
                      </div>
                      {(cnt.tenderLoanDebt ?? 0) > 0 && (
                        <div className="text-[9.5px] font-extrabold text-rose-700 font-mono-tabular">
                          Contract Loan Owed: {formatMoney(cnt.tenderLoanDebt ?? 0)} ({Math.round((cnt.tenderLoanRate ?? 0.16) * 100)}% APR — garnished from payout)
                        </div>
                      )}
                    </div>

                    {/* Morale & Fatigue Meters */}
                    <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#FAFAF9] p-2 border border-slate-200">
                      <div>
                        <div className="flex justify-between text-[9.5px] font-extrabold">
                          <span className="text-slate-600">Morale</span>
                          <span className={morale <= 25 ? 'text-rose-600' : 'text-[#15803D]'}>{morale}%</span>
                        </div>
                        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                          <div
                            className={`h-full rounded-full ${morale <= 25 ? 'bg-rose-500' : 'bg-[#15803D]'}`}
                            style={{ width: `${morale}%` }}
                          />
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-[9.5px] font-extrabold">
                          <span className="text-slate-600">Fatigue</span>
                          <span className={fatigue >= 80 ? 'text-rose-600' : 'text-[#92400E]'}>{fatigue}%</span>
                        </div>
                        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                          <div
                            className={`h-full rounded-full ${fatigue >= 80 ? 'bg-rose-500' : 'bg-[#EAB308]'}`}
                            style={{ width: `${fatigue}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* WORKER STRIKE RESOLUTION PANEL (Whenever strikeActive is true) */}
                    {cnt.strikeActive && (
                      <div className="rounded-xl border-2 border-rose-500 bg-rose-50 p-2.5 space-y-2">
                        <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase text-rose-700">
                          <AlertTriangle className="h-4 w-4 shrink-0" />
                          <span>Strike Halted Progress!</span>
                        </div>
                        <p className="text-[10px] font-semibold text-rose-900">
                          {cnt.strikeReason ?? 'Workers walked off site! Resolve the strike to resume construction.'}
                        </p>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            disabled={locked || state.bankBalance < Math.max(2500, reqCrew * 700)}
                            onClick={() =>
                              onUpdateState(resolveTenderStrike(state, cnt.id, 'raise_wages'))
                            }
                            className="btn-civic rounded-lg border border-[#15803D] bg-white px-2 py-1.5 text-[9.5px] font-extrabold text-[#15803D] disabled:opacity-40"
                          >
                            Raise Wages + Bonus ({formatMoney(Math.max(2500, reqCrew * 700))})
                          </button>
                          <button
                            type="button"
                            disabled={locked || state.bankBalance < Math.max(2, Math.ceil(reqCrew * 0.25)) * 320}
                            onClick={() =>
                              onUpdateState(resolveTenderStrike(state, cnt.id, 'rotate_crew'))
                            }
                            className="btn-civic rounded-lg border border-[#1E293B] bg-[#FACC15] px-2 py-1.5 text-[9.5px] font-extrabold text-[#1E293B] disabled:opacity-40"
                          >
                            Hire Crew &amp; Rotate Shifts
                          </button>
                          <button
                            type="button"
                            disabled={locked}
                            onClick={() =>
                              onUpdateState(resolveTenderStrike(state, cnt.id, 'union_negotiate'))
                            }
                            className="btn-civic rounded-lg border border-blue-300 bg-blue-50 px-2 py-1.5 text-[9.5px] font-extrabold text-[#2563EB] disabled:opacity-40"
                          >
                            Union Talks (50/50)
                          </button>
                          <button
                            type="button"
                            disabled={locked || state.bankBalance < 1200}
                            onClick={() =>
                              onUpdateState(resolveTenderStrike(state, cnt.id, 'hire_scabs'))
                            }
                            className="btn-civic rounded-lg border border-rose-400 bg-rose-100 px-2 py-1.5 text-[9.5px] font-extrabold text-rose-800 disabled:opacity-40"
                          >
                            Fire Strikers &amp; Scabs (Rep Hit)
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Shift Schedule & Rotation Toggle */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[9.5px] font-extrabold uppercase text-slate-500">
                        <span>Shift Schedule</span>
                        <button
                          type="button"
                          disabled={locked}
                          onClick={() => handleOpsUpdate(cnt.id, { toggleRotation: true })}
                          className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[9px] font-extrabold border ${
                            cnt.shiftRotation
                              ? 'border-[#15803D] bg-emerald-50 text-[#15803D]'
                              : 'border-slate-300 bg-white text-slate-600'
                          }`}
                        >
                          <RefreshCw className="h-2.5 w-2.5" />
                          <span>{cnt.shiftRotation ? 'Rotation ON (+25% Pay)' : 'Enable Rotation'}</span>
                        </button>
                      </div>
                      <div className="grid grid-cols-3 gap-1">
                        {(
                          [
                            { id: 'standard' as TenderShiftSchedule, label: 'Standard 8h' },
                            { id: 'extended' as TenderShiftSchedule, label: 'Extended 12h' },
                            { id: 'overtime' as TenderShiftSchedule, label: 'Crunch 14h+' },
                          ]
                        ).map((sh) => (
                          <button
                            key={sh.id}
                            type="button"
                            disabled={locked}
                            onClick={() => handleOpsUpdate(cnt.id, { shiftSchedule: sh.id })}
                            className={`btn-civic rounded-lg border py-1 text-[9.5px] font-extrabold ${
                              schedule === sh.id
                                ? sh.id === 'overtime'
                                  ? 'border-rose-500 bg-rose-50 text-rose-700'
                                  : 'border-[#15803D] bg-emerald-50 text-[#15803D]'
                                : 'border-slate-200 bg-[#FAFAF9] text-slate-600'
                            }`}
                          >
                            {sh.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Site Wage Policy */}
                    <div className="space-y-1">
                      <div className="text-[9.5px] font-extrabold uppercase text-slate-500">
                        Site Wage Level
                      </div>
                      <div className="grid grid-cols-3 gap-1">
                        {(
                          [
                            { id: 'below' as TenderWageLevel, label: 'Below Min' },
                            { id: 'fair' as TenderWageLevel, label: 'Fair Market' },
                            { id: 'generous' as TenderWageLevel, label: 'Generous' },
                          ]
                        ).map((wl) => (
                          <button
                            key={wl.id}
                            type="button"
                            disabled={locked}
                            onClick={() => handleOpsUpdate(cnt.id, { wageLevel: wl.id })}
                            className={`btn-civic rounded-lg border py-1 text-[9.5px] font-extrabold ${
                              wage === wl.id
                                ? wl.id === 'below'
                                  ? 'border-rose-500 bg-rose-50 text-rose-700'
                                  : 'border-[#15803D] bg-emerald-50 text-[#15803D]'
                                : 'border-slate-200 bg-[#FAFAF9] text-slate-600'
                            }`}
                          >
                            {wl.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Quick Ops Actions */}
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        disabled={locked || state.bankBalance < 540}
                        onClick={() => handleOpsUpdate(cnt.id, { hireCrewForSite: true })}
                        className="btn-civic rounded-lg border border-[#15803D] bg-emerald-50 px-2 py-1.5 text-[9.5px] font-extrabold text-[#15803D] disabled:opacity-40"
                      >
                        Hire Crew +2 ($540)
                      </button>
                      <div className="grid grid-cols-2 gap-1">
                        <button
                          type="button"
                          disabled={locked || assigned <= 1}
                          onClick={() => handleOpsUpdate(cnt.id, { adjustWorkers: -1 })}
                          className="btn-civic rounded-lg border border-slate-300 bg-white px-1 py-1.5 text-[9.5px] font-extrabold text-slate-700 disabled:opacity-40"
                        >
                          Crew -1
                        </button>
                        <button
                          type="button"
                          disabled={locked}
                          onClick={() => handleOpsUpdate(cnt.id, { adjustWorkers: 1 })}
                          className="btn-civic rounded-lg border border-slate-300 bg-white px-1 py-1.5 text-[9.5px] font-extrabold text-slate-700 disabled:opacity-40"
                        >
                          Crew +1
                        </button>
                      </div>
                      <button
                        type="button"
                        disabled={locked || cnt.materialsStocked || state.bankBalance < matCost}
                        onClick={() => handleOpsUpdate(cnt.id, { buyMaterials: true })}
                        className="btn-civic rounded-lg border border-blue-300 bg-blue-50 px-2 py-1.5 text-[9.5px] font-extrabold text-[#2563EB] disabled:opacity-40"
                      >
                        {cnt.materialsStocked ? 'Materials Stocked ✓' : `Buy Materials (${formatMoney(matCost)})`}
                      </button>
                      <button
                        type="button"
                        disabled={locked || Boolean(cnt.extensionRequested)}
                        onClick={() => handleOpsUpdate(cnt.id, { requestExtension: true })}
                        className="btn-civic rounded-lg border border-amber-300 bg-amber-50 px-2 py-1.5 text-[9.5px] font-extrabold text-[#92400E] disabled:opacity-40"
                      >
                        {cnt.extensionRequested ? 'Extended (+1y)' : 'Request Extension'}
                      </button>
                    </div>

                    {/* Stage Execution / Handover */}
                    <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                      <button
                        type="button"
                        disabled={locked || Boolean(cnt.strikeActive)}
                        onClick={() =>
                          onUpdateState(executePendingTender(state, cnt.id, 'honest'))
                        }
                        className="btn-civic rounded-lg border border-[#15803D] bg-[#15803D] px-2 py-1.5 text-[9.5px] font-extrabold text-white hover:bg-[#166534] disabled:opacity-40"
                      >
                        {isFinalStep ? 'Complete Honestly' : 'Advance Year (Honest)'}
                      </button>
                      <button
                        type="button"
                        disabled={locked || Boolean(cnt.strikeActive)}
                        onClick={() =>
                          onUpdateState(executePendingTender(state, cnt.id, 'skimp'))
                        }
                        className="btn-civic rounded-lg border border-rose-400 bg-rose-50 px-2 py-1.5 text-[9.5px] font-extrabold text-rose-700 hover:bg-rose-100 disabled:opacity-40"
                      >
                        {isFinalStep ? 'Skimp & Handover' : 'Skimp Stage'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </section>
          )}
        </div>
      )}

      {/* SUBTAB 1: PLOT & FLEET (COMPANIES, EQUIPMENT & FACILITIES) */}
      {empireTab === 'companies' && (
        <div className="space-y-3">
          {state.companies.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {state.companies.map((c) => {
                const isActive = activeComp?.id === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onUpdateState(selectActiveCompany(state, c.id))}
                    className={`btn-civic rounded-xl border-2 px-2.5 py-1.5 text-[10px] font-extrabold ${
                      isActive
                        ? 'border-[#15803D] bg-emerald-50 text-[#15803D]'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-300'
                    }`}
                  >
                    {c.name} ({c.type})
                  </button>
                );
              })}
            </div>
          )}

          {activeComp && (
            <section className="rounded-2xl border border-[#15803D]/40 bg-white p-3 shadow-xs space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h3 className="text-xs font-extrabold text-[#1E293B]">
                      {activeComp.name}
                    </h3>
                    <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-[#15803D]">
                      {activeComp.type}
                    </span>
                    {activeComp.isBlacklisted && (
                      <span className="rounded bg-rose-600 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-white">
                        Blacklisted ({activeComp.blacklistYearsLeft}y)
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 text-[10px] text-slate-600">
                    Rep {activeComp.reputation}/100 · Branches {activeComp.branches} · Staff {getTotalWorkers(activeComp)} · Fleet Cond {activeComp.equipmentCondition}%
                  </div>
                  <div className="mt-0.5 font-mono-tabular text-[10px] font-bold text-[#15803D]">
                    Val {formatMoney(getCompanyAssetValue(activeComp))} · Payroll {formatMoney(getCompanyAnnualPayroll(activeComp))}/yr · Last Net {formatMoney(activeComp.lastNetProfit)}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={locked}
                  onClick={() => onUpdateState(sellCompany(state, activeComp.id))}
                  className="btn-civic shrink-0 rounded-lg border border-rose-300 bg-rose-50 px-2 py-1 text-[9.5px] font-extrabold text-rose-700 hover:bg-rose-100 disabled:opacity-40"
                >
                  Sell Firm
                </button>
              </div>

              {/* Operations Quick Buttons */}
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  disabled={locked}
                  onClick={() => onUpdateState(toggleCompanyInsurance(state, activeComp.id))}
                  className={`btn-civic flex items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-[10px] font-extrabold ${
                    activeComp.insured
                      ? 'border-[#15803D] bg-emerald-50 text-[#15803D]'
                      : 'border-slate-200 bg-[#FAFAF9] text-slate-600'
                  }`}
                >
                  <ShieldCheck className="h-3 w-3" />
                  {activeComp.insured ? 'Insured (ON)' : 'Insure Fleet (4%/yr)'}
                </button>
                <button
                  type="button"
                  disabled={locked}
                  onClick={() => onUpdateState(toggleCompanySecurity(state, activeComp.id))}
                  className={`btn-civic flex items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-[10px] font-extrabold ${
                    activeComp.securityGuarded
                      ? 'border-[#15803D] bg-emerald-50 text-[#15803D]'
                      : 'border-slate-200 bg-[#FAFAF9] text-slate-600'
                  }`}
                >
                  <Shield className="h-3 w-3" />
                  {activeComp.securityGuarded ? 'Yard Guards (ON)' : 'Hire Guards ($4.5k/yr)'}
                </button>
                <button
                  type="button"
                  disabled={locked || ap <= 0 || state.bankBalance < 22000 * activeComp.branches}
                  onClick={() => onUpdateState(expandCompanyBranch(state, activeComp.id))}
                  className="btn-civic rounded-lg border border-[#1E293B] bg-[#FACC15] px-2 py-1.5 text-[10px] font-extrabold text-[#1E293B] hover:brightness-105 disabled:opacity-40"
                >
                  New Branch ({formatMoney(22000 * activeComp.branches)})
                </button>
                <button
                  type="button"
                  disabled={
                    locked ||
                    activeComp.equipmentCondition >= 100 ||
                    state.bankBalance < Math.round((100 - activeComp.equipmentCondition) * 180)
                  }
                  onClick={() => onUpdateState(repairCompanyFleet(state, activeComp.id))}
                  className="btn-civic flex items-center justify-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2 py-1.5 text-[10px] font-extrabold text-[#92400E] hover:bg-amber-100 disabled:opacity-40"
                >
                  <Wrench className="h-3 w-3" />
                  Repair Fleet ({formatMoney(Math.round((100 - activeComp.equipmentCondition) * 180))})
                </button>
              </div>

              <BusinessManagerPanel
                state={state}
                entityId={activeComp.id}
                entityName={activeComp.name}
                entityKind={activeComp.type === 'retail' ? 'supermarket' : 'company'}
                onUpdateState={onUpdateState}
                locked={locked}
              />

              {!activeComp.taxCompliant && activeComp.taxesOwed > 0 && (
                <button
                  type="button"
                  disabled={locked || state.bankBalance < activeComp.taxesOwed}
                  onClick={() => onUpdateState(payCompanyTaxes(state, activeComp.id))}
                  className="btn-civic w-full rounded-lg border border-rose-400 bg-rose-50 py-1.5 text-[10px] font-extrabold text-rose-800 hover:bg-rose-100 disabled:opacity-40"
                >
                  Pay Overdue Taxes ({formatMoney(activeComp.taxesOwed)}) to Restore Tax Clearance
                </button>
              )}

              {/* Wage Tier */}
              <div className="space-y-1">
                <div className="text-[10px] font-extrabold uppercase text-slate-500">
                  Worker Wage Policy (Low risks strikes)
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {(['low', 'fair', 'generous'] as const).map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      onClick={() =>
                        onUpdateState(setCompanyWageTier(state, activeComp.id, tier))
                      }
                      className={`btn-civic rounded-lg border py-1 text-[10px] font-extrabold capitalize ${
                        activeComp.wageTier === tier
                          ? tier === 'low'
                            ? 'border-rose-500 bg-rose-50 text-rose-700'
                            : 'border-[#15803D] bg-emerald-50 text-[#15803D]'
                          : 'border-slate-200 bg-[#FAFAF9] text-slate-600'
                      }`}
                    >
                      {tier}
                    </button>
                  ))}
                </div>
              </div>

              {/* Compact Staff & Job Seekers Shortcut */}
              <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/50 p-2">
                <button
                  type="button"
                  onClick={() => setEmpireTab('staff')}
                  className="btn-civic flex items-center justify-center gap-1.5 rounded-lg bg-white px-2 py-2 text-[10px] font-extrabold text-[#15803D] border border-emerald-200 hover:bg-emerald-50"
                >
                  <Users className="h-3.5 w-3.5" />
                  <span>Manage Staff ({(activeComp.employees ?? []).length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEmpireTab('seekers')}
                  className="btn-civic flex items-center justify-center gap-1.5 rounded-lg bg-[#15803D] px-2 py-2 text-[10px] font-extrabold text-white hover:bg-emerald-800"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  <span>Job Seekers ({(activeComp.candidates ?? []).length})</span>
                </button>
              </div>

              {/* Company-Specific Equipment & Gear */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[10px] font-extrabold uppercase text-[#92400E]">
                  <div className="flex items-center gap-1">
                    <Truck className="h-3 w-3" />
                    <span>{activeComp.type} Fleet, Machinery &amp; Gear</span>
                  </div>
                  <span className="text-[9px] text-slate-500">Company-specific</span>
                </div>
                <div className="grid grid-cols-1 gap-1" data-testid="company-equipment-list">
                  {getEquipmentForSector(activeComp.type).map((eq) => {
                    const owned = activeComp.equipment[eq.id] || 0;
                    const eqLabel = getEquipmentLabel(eq.id, activeComp.type);
                    return (
                      <div
                        key={eq.id}
                        data-testid={`equipment-row-${eq.id}`}
                        className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#FAFAF9] px-2.5 py-1.5"
                      >
                        <div className="min-w-0">
                          <div className="text-[10.5px] font-extrabold text-[#1E293B]">
                            {eqLabel}{' '}
                            <span className="font-mono-tabular text-[#15803D]">×{owned}</span>
                          </div>
                          <div className="truncate text-[9px] text-slate-500">
                            {eq.category} · Upkeep {formatMoney(eq.annualUpkeep)}/yr · +{formatMoney(eq.outputBonus)} out
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={locked || state.bankBalance < eq.buyCost}
                          onClick={() =>
                            onUpdateState(buyCompanyEquipment(state, activeComp.id, eq.id))
                          }
                          className="btn-civic shrink-0 rounded-lg border border-[#1E293B] bg-[#FACC15] px-2 py-1 text-[9.5px] font-extrabold text-[#1E293B] hover:brightness-105 disabled:opacity-40"
                        >
                          Buy {formatMoney(eq.buyCost)}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          )}

          {/* Register New Company (8 Sectors) */}
          <section className="rounded-2xl border border-slate-200 bg-white p-3 shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-extrabold uppercase text-[#15803D]">
                Register a New Company (8 Sectors)
              </h3>
              <span className="font-mono-tabular text-[10px] font-bold text-slate-500">
                1 AP
              </span>
            </div>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Optional company name (e.g. Kalahari Builders)"
              className="w-full rounded-xl border border-slate-300 bg-[#FAFAF9] px-3 py-1.5 text-xs font-semibold text-[#1E293B] outline-none focus:border-[#15803D]"
            />
            <div className="grid grid-cols-1 gap-1.5">
              {COMPANY_TYPE_CATALOG.map((spec) => {
                const adv = getSectorCompanyAdvantage(state, spec.id);
                const finalCost = Math.round(spec.startCost * (1 - adv.discountPct / 100));
                return (
                  <button
                    key={spec.id}
                    type="button"
                    disabled={locked || ap <= 0 || state.bankBalance < finalCost}
                    onClick={() => {
                      onUpdateState(registerCompany(state, spec.id, newName));
                      setNewName('');
                    }}
                    className="btn-civic flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#FAFAF9] px-3 py-2 text-left hover:border-[#15803D] disabled:opacity-45"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="truncate text-xs font-extrabold text-[#1E293B]">
                          {spec.name}
                        </span>
                        {adv.label && (
                          <span className="rounded bg-emerald-100 border border-emerald-300 px-1.5 py-0 text-[8.5px] font-extrabold text-[#15803D]">
                            {adv.label}
                          </span>
                        )}
                      </div>
                      <div className="text-[9.5px] text-slate-600">{spec.description}</div>
                    </div>
                    <div className="shrink-0 text-right font-mono-tabular">
                      <div className="text-[10px] font-extrabold text-[#15803D]">
                        {formatMoney(finalCost)}
                      </div>
                      {adv.discountPct > 0 && (
                        <div className="text-[8.5px] font-bold text-slate-400 line-through">
                          {formatMoney(spec.startCost)}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
          {firmsExtraContent}
        </div>
      )}

      {/* SUBTAB: PRIVATE CLIENTS & ADVERTISING */}
      {empireTab === 'clients' && (
        <div className="space-y-3" data-testid="private-clients-panel">
          {!activeComp ? (
            <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs font-bold text-[#92400E]">
              Register a company in <strong>Plot &amp; Fleet</strong> first to advertise and serve private clients.
            </div>
          ) : (
            <>
              {clientNotice && (
                <div
                  className={`rounded-xl border px-3 py-2 text-[11px] font-extrabold ${
                    clientNotice.tone === 'emerald'
                      ? 'border-emerald-300 bg-emerald-50 text-[#15803D]'
                      : clientNotice.tone === 'amber'
                      ? 'border-amber-300 bg-amber-50 text-[#92400E]'
                      : 'border-rose-300 bg-rose-50 text-rose-700'
                  }`}
                >
                  {clientNotice.text}
                </div>
              )}

              {/* Advertising Menu */}
              <section className="rounded-2xl border border-emerald-200 bg-white p-3 shadow-xs space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase text-[#15803D]">
                    <Megaphone className="h-4 w-4" />
                    <span>Advertising Menu ({activeComp.name})</span>
                  </div>
                  {(activeComp.adBoostYears ?? 0) > 0 && (
                    <span className="rounded bg-[#FACC15] px-2 py-0.5 text-[9.5px] font-black text-[#1E293B]">
                      Ad Boost Active ({activeComp.adBoostYears} yr left)
                    </span>
                  )}
                </div>
                <p className="text-[10.5px] text-slate-600">
                  Run campaigns across local Newspaper, Radio, or national TV to attract better-paying private customers.
                </p>
                <div className="grid grid-cols-1 gap-2">
                  {AD_CHANNELS.map((ad) => (
                    <div
                      key={ad.id}
                      className="flex flex-col justify-between rounded-xl border border-slate-200 bg-[#FAFAF9] p-2.5"
                    >
                      <div>
                        <div className="text-xs font-black text-[#1E293B]">{ad.label}</div>
                        <div className="text-[10px] font-bold text-[#15803D]">{ad.reachLabel}</div>
                        <p className="mt-0.5 text-[10px] text-slate-600">{ad.description}</p>
                      </div>
                      <button
                        type="button"
                        disabled={locked || state.bankBalance < ad.cost}
                        onClick={() => {
                          const res = runCompanyAdCampaign(state, activeComp.id, ad.id);
                          setClientNotice({ tone: res.ok ? 'emerald' : 'rose', text: res.message });
                          if (res.ok) onUpdateState(res.state);
                        }}
                        className="mt-2 w-full rounded-lg bg-[#15803D] px-2.5 py-1.5 text-[10px] font-black text-white hover:bg-emerald-800 disabled:opacity-45"
                      >
                        Run Ad · {formatMoney(ad.cost)}
                      </button>
                    </div>
                  ))}
                </div>
              </section>

              {/* Ongoing Active Private Contracts */}
              {(activeComp.activePrivateContracts?.length ?? 0) > 0 && (
                <section className="rounded-2xl border-2 border-[#15803D]/30 bg-emerald-50/50 p-3 space-y-2">
                  <div className="text-xs font-extrabold uppercase text-[#15803D]">
                    Ongoing Private Contracts ({activeComp.activePrivateContracts?.length})
                  </div>
                  {(activeComp.activePrivateContracts ?? []).map((ct) => (
                    <div
                      key={ct.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-white p-2.5 text-xs"
                    >
                      <div>
                        <div className="font-black text-[#1E293B]">{ct.title}</div>
                        <div className="text-[10px] text-slate-600">
                          {ct.clientName} · {ct.yearsRemaining ?? 1} yr left · Quality {ct.qualityScore ?? 75}%
                        </div>
                      </div>
                      <span className="font-mono-tabular text-[11px] font-black text-[#15803D]">
                        +{formatMoney(ct.payout - ct.costToExecute)}/yr profit
                      </span>
                    </div>
                  ))}
                </section>
              )}

              {/* Available Once-Off & Contract Leads */}
              <section className="rounded-2xl border border-slate-200 bg-white p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase text-[#1E293B]">
                    <Briefcase className="h-3.5 w-3.5 text-[#15803D]" />
                    <span>Available Private Client Requests ({(activeComp.privateJobs ?? []).length})</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const fresh = generatePrivateJobsForCompany(activeComp, {
                        adBoostStrength: activeComp.adBoostStrength ?? 0,
                        leagueSponsorActive: Boolean(state.leagueSponsorship),
                      });
                      onUpdateState({
                        ...state,
                        companies: state.companies.map((c) =>
                          c.id === activeComp.id ? { ...c, privateJobs: fresh } : c
                        ),
                      });
                    }}
                    className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-0.5 text-[9.5px] font-extrabold text-slate-700"
                  >
                    <RefreshCw className="h-2.5 w-2.5" /> Refresh Leads
                  </button>
                </div>

                {(activeComp.privateJobs ?? []).length === 0 ? (
                  <div className="rounded-xl bg-stone-50 p-3 text-xs text-slate-600">
                    No client requests right now — advertise or refresh leads.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {(activeComp.privateJobs ?? []).map((job) => {
                      const goodProfit = job.payout - job.costToExecute;
                      const cheapProfit = job.payout - Math.round(job.costToExecute * 0.55);
                      return (
                        <div
                          key={job.id}
                          className="rounded-xl border border-slate-200 bg-[#FAFAF9] p-2.5 space-y-2"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-xs font-black text-[#1E293B]">{job.title}</span>
                                <span
                                  className={`rounded px-1.5 py-0 text-[9px] font-extrabold uppercase ${
                                    job.kind === 'ongoing'
                                      ? 'bg-blue-100 text-[#2563EB]'
                                      : 'bg-emerald-100 text-[#15803D]'
                                  }`}
                                >
                                  {job.kind === 'ongoing' ? `Ongoing · ${job.yearsRemaining ?? 2}yr` : 'Once-Off'}
                                </span>
                              </div>
                              <div className="text-[10px] text-slate-600">
                                Client: {job.clientName} · Payout {formatMoney(job.payout)}
                                {job.kind === 'ongoing' ? '/yr' : ''} · Cost {formatMoney(job.costToExecute)}
                              </div>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            <button
                              type="button"
                              disabled={locked}
                              onClick={() => {
                                const res = completeOrAcceptPrivateJob(state, activeComp.id, job.id, 'good');
                                setClientNotice({ tone: res.ok ? 'emerald' : 'rose', text: res.message });
                                if (res.ok) onUpdateState(res.state);
                              }}
                              className="btn-civic rounded-lg border border-[#15803D] bg-emerald-50 px-2 py-1.5 text-[10px] font-extrabold text-[#15803D] hover:bg-emerald-100"
                            >
                              {job.kind === 'ongoing' ? 'Accept (Quality)' : `Good Service (+${formatMoney(goodProfit)})`}
                            </button>
                            <button
                              type="button"
                              disabled={locked}
                              onClick={() => {
                                const res = completeOrAcceptPrivateJob(state, activeComp.id, job.id, 'cheap');
                                setClientNotice({ tone: res.ok ? 'amber' : 'rose', text: res.message });
                                if (res.ok) onUpdateState(res.state);
                              }}
                              className="btn-civic rounded-lg border border-amber-400 bg-amber-50 px-2 py-1.5 text-[10px] font-extrabold text-amber-900 hover:bg-amber-100"
                            >
                              {job.kind === 'ongoing' ? 'Accept (Cheap Risk)' : `Cut Corners (+${formatMoney(cheapProfit)})`}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      )}

      {/* SUBTAB: JOB SEEKERS (FILTERABLE BY ROLE & EXPERIENCE LEVEL) */}
      {empireTab === 'seekers' && (
        <div className="space-y-3" data-testid="job-seekers-panel">
          {!activeComp ? (
            <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs font-bold text-[#92400E]">
              Register a company in <strong>Plot &amp; Fleet</strong> first to browse and hire job seekers.
            </div>
          ) : (() => {
            const roles = getWorkerRolesForSector(activeComp.type);
            const allCands = activeComp.candidates ?? [];
            const filtered = allCands.filter((c) => {
              if (seekerTierFilter !== 'all' && c.tier !== seekerTierFilter) return false;
              if (seekerRoleFilter !== 'all' && c.role !== seekerRoleFilter) return false;
              return true;
            });
            return (
              <section className="rounded-2xl border border-slate-200 bg-white p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase text-[#15803D]">
                    <UserPlus className="h-4 w-4" />
                    <span>Job Seekers Pool ({filtered.length}/{allCands.length})</span>
                  </div>
                  <button
                    type="button"
                    disabled={locked}
                    onClick={() => onUpdateState(refreshCompanyCandidates(state, activeComp.id))}
                    className="btn-civic inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1 text-[10px] font-extrabold text-slate-700"
                  >
                    <RefreshCw className="h-3 w-3" /> Refresh Pool
                  </button>
                </div>

                {/* Filters */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['all', 'junior', 'mid', 'senior'] as const).map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      data-testid={`seeker-filter-${tier}`}
                      onClick={() => setSeekerTierFilter(tier)}
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold capitalize ${
                        seekerTierFilter === tier
                          ? 'border-[#15803D] bg-[#15803D] text-white'
                          : 'border-slate-200 bg-[#FAFAF9] text-slate-600'
                      }`}
                    >
                      {tier === 'all' ? 'All Levels' : tier === 'senior' ? 'Senior / Expert' : tier}
                    </button>
                  ))}
                  <select
                    value={seekerRoleFilter}
                    onChange={(e) => setSeekerRoleFilter(e.target.value as 'all' | WorkerRole)}
                    className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-[10px] font-bold text-slate-700"
                  >
                    <option value="all">All Roles</option>
                    {roles.map((r) => (
                      <option key={r.id} value={r.id}>
                        {getWorkerRoleLabel(r.id, activeComp.type)}
                      </option>
                    ))}
                  </select>
                </div>

                {staffNotice && (
                  <div
                    className={`rounded-lg px-2.5 py-1.5 text-[10px] font-extrabold ${
                      staffNotice.tone === 'emerald'
                        ? 'bg-emerald-50 text-[#15803D]'
                        : staffNotice.tone === 'amber'
                        ? 'bg-amber-50 text-[#92400E]'
                        : 'bg-rose-50 text-rose-700'
                    }`}
                  >
                    {staffNotice.text}
                  </div>
                )}

                {filtered.length === 0 ? (
                  <div className="rounded-xl bg-[#FAFAF9] p-3 text-xs text-slate-600">
                    No matching job seekers — clear filters or refresh the pool.
                  </div>
                ) : (
                  <div className="space-y-1.5" data-testid="candidate-pool-list">
                    {filtered.map((cand) => (
                      <div
                        key={cand.id}
                        data-testid={`candidate-card-${cand.tier}`}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#FAFAF9] px-3 py-2"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1">
                            <span className="text-xs font-extrabold text-[#1E293B]">{cand.name}</span>
                            <span
                              className={`rounded px-1.5 py-0 text-[8.5px] font-extrabold uppercase ${
                                cand.tier === 'senior'
                                  ? 'bg-[#FACC15] text-[#1E293B]'
                                  : cand.tier === 'mid'
                                  ? 'bg-emerald-100 text-[#15803D]'
                                  : 'bg-slate-200 text-slate-700'
                              }`}
                            >
                              {cand.tier} · {cand.yearsExperience}yr
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-600">
                            {getWorkerRoleLabel(cand.role, activeComp.type)} · Skill <strong>{cand.skillRating}%</strong> · Reliability <strong>{cand.reliability ?? 72}%</strong>
                          </div>
                          <div className="text-[9.5px] text-slate-500">
                            Expected {formatMoney(cand.annualSalary)}/yr · {cand.trait}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={locked || state.bankBalance < cand.hiringFee}
                          onClick={() => {
                            const res = hireNamedEmployee(state, activeComp.id, cand.id);
                            setStaffNotice({ tone: res.ok ? 'emerald' : 'rose', text: res.message });
                            if (res.ok) onUpdateState(res.state);
                          }}
                          className="btn-civic shrink-0 rounded-lg bg-[#15803D] px-3 py-1.5 text-[10px] font-extrabold text-white hover:bg-emerald-800 disabled:opacity-40"
                        >
                          Hire ({formatMoney(cand.hiringFee)})
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            );
          })()}
        </div>
      )}

      {/* SUBTAB: NAMED STAFF ROSTER & BULK HEADCOUNT */}
      {empireTab === 'staff' && (
        <div className="space-y-3" data-testid="named-staff-panel">
          {!activeComp ? (
            <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs font-bold text-[#92400E]">
              Register a company in <strong>Plot &amp; Fleet</strong> first to manage your staff roster.
            </div>
          ) : (() => {
            const quality = getCompanyStaffQualityStats(activeComp);
            const hired = activeComp.employees ?? [];
            return (
              <section className="rounded-2xl border border-slate-200 bg-white p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold uppercase text-[#15803D]">
                  <div className="flex items-center gap-1.5">
                    <Users className="h-4 w-4" />
                    <span>{activeComp.name} Staff ({hired.length} Named · {getTotalWorkers(activeComp)} Total)</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEmpireTab('seekers')}
                    className="rounded-lg bg-[#15803D] px-2.5 py-1 text-[10px] font-extrabold text-white"
                  >
                    + Hire Job Seekers
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-1 rounded-xl border border-emerald-200 bg-emerald-50/70 px-2.5 py-1.5 text-[10px] font-bold text-[#1E293B]">
                  <div>Avg Skill: <span className="text-[#15803D]">{quality.avgSkill}%</span></div>
                  <div>Speed: <span className="text-[#15803D]">{quality.progressSpeedMult}x</span></div>
                  <div>Risk: <span className={quality.blunderRiskMult <= 0.85 ? 'text-[#15803D]' : 'text-rose-700'}>{quality.blunderRiskMult}x</span></div>
                </div>

                {staffNotice && (
                  <div
                    className={`rounded-lg px-2.5 py-1.5 text-[10px] font-extrabold ${
                      staffNotice.tone === 'emerald'
                        ? 'bg-emerald-50 text-[#15803D]'
                        : staffNotice.tone === 'amber'
                        ? 'bg-amber-50 text-[#92400E]'
                        : 'bg-rose-50 text-rose-700'
                    }`}
                  >
                    {staffNotice.text}
                  </div>
                )}

                {hired.length === 0 ? (
                  <div className="rounded-xl bg-[#FAFAF9] p-3 text-xs text-slate-600">
                    No named key staff yet. Visit <strong>Job Seekers</strong> to recruit experienced staff.
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {hired.map((emp) => (
                      <div
                        key={emp.id}
                        data-testid="hired-employee-card"
                        className="rounded-xl border border-emerald-200 bg-[#FAFAF9] p-2.5 space-y-1.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-1">
                              <span className="text-xs font-extrabold text-[#1E293B]">{emp.name}</span>
                              <span
                                className={`rounded px-1.5 py-0 text-[8.5px] font-extrabold uppercase ${
                                  emp.tier === 'senior'
                                    ? 'bg-[#FACC15] text-[#1E293B]'
                                    : emp.tier === 'mid'
                                    ? 'bg-emerald-100 text-[#15803D]'
                                    : 'bg-slate-200 text-slate-700'
                                }`}
                              >
                                {emp.tier}
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-600">
                              {getWorkerRoleLabel(emp.role, activeComp.type)} · {emp.yearsExperience} yr exp · Skill {emp.skillRating}% · {emp.trait}
                            </div>
                          </div>
                          <div className="shrink-0 font-mono-tabular text-[10px] font-extrabold text-[#1E293B]">
                            {formatMoney(emp.annualSalary)}/yr
                          </div>
                        </div>
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={locked || state.bankBalance < Math.round(emp.annualSalary * 0.12)}
                            onClick={() => {
                              const res = promoteNamedEmployee(state, activeComp.id, emp.id);
                              setStaffNotice({ tone: res.ok ? 'emerald' : 'rose', text: res.message });
                              if (res.ok) onUpdateState(res.state);
                            }}
                            className="btn-civic rounded-lg border border-[#15803D] bg-emerald-50 px-2 py-1 text-[9.5px] font-extrabold text-[#15803D] disabled:opacity-40"
                          >
                            Promote / Raise ({formatMoney(Math.round(emp.annualSalary * 0.12))})
                          </button>
                          <button
                            type="button"
                            disabled={locked}
                            onClick={() => {
                              const res = fireNamedEmployee(state, activeComp.id, emp.id);
                              setStaffNotice({ tone: res.sued ? 'rose' : 'amber', text: res.message });
                              if (res.ok) onUpdateState(res.state);
                            }}
                            className="btn-civic rounded-lg border border-rose-300 bg-rose-50 px-2 py-1 text-[9.5px] font-extrabold text-rose-700 disabled:opacity-40"
                          >
                            Fire{emp.tier === 'senior' ? ' (Suit Risk)' : ''}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Bulk Role Headcount */}
                <details className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5">
                  <summary className="cursor-pointer text-[10px] font-extrabold uppercase text-slate-600">
                    Bulk Crew Headcount Adjustments ({getTotalWorkers(activeComp)} total)
                  </summary>
                  <div className="mt-2 space-y-1" data-testid="company-workers-list">
                    {getWorkerRolesForSector(activeComp.type).map((role) => {
                      const count = activeComp.workers[role.id] || 0;
                      const hireFee = Math.round(role.annualWage * 0.15);
                      const roleLabel = getWorkerRoleLabel(role.id, activeComp.type);
                      return (
                        <div
                          key={role.id}
                          data-testid={`worker-row-${role.id}`}
                          className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-[#FAFAF9] px-2 py-1"
                        >
                          <div className="min-w-0">
                            <div className="text-[10px] font-extrabold text-[#1E293B]">
                              {roleLabel}: <span className="text-[#15803D]">{count}</span>
                            </div>
                            <div className="truncate text-[8.5px] text-slate-500">
                              {formatMoney(role.annualWage)}/yr
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              disabled={locked || count <= 0}
                              onClick={() => onUpdateState(fireWorker(state, activeComp.id, role.id, 1))}
                              className="btn-civic rounded border border-slate-300 bg-white px-1.5 py-0.5 text-[9.5px] font-extrabold text-slate-700 disabled:opacity-40"
                            >
                              -1
                            </button>
                            <button
                              type="button"
                              disabled={locked || state.bankBalance < hireFee}
                              onClick={() => onUpdateState(hireWorker(state, activeComp.id, role.id, 1))}
                              className="btn-civic rounded border border-[#15803D] bg-emerald-50 px-1.5 py-0.5 text-[9.5px] font-extrabold text-[#15803D] disabled:opacity-40"
                            >
                              +1 ({formatMoney(hireFee)})
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </details>
              </section>
            );
          })()}
        </div>
      )}

      {/* SUBTAB 2: GOVERNMENT TENDERS (7 ACTIVE ROTATED CONTRACTS) */}
      {empireTab === 'tenders' && (
        <div className="space-y-3">
          {/* Active Won Contracts Waiting for Execution */}
          {state.pendingTenders.length > 0 && (
            <section className="rounded-2xl border-2 border-[#EAB308] bg-amber-50/90 p-3 shadow-xs space-y-2">
              <div className="text-xs font-extrabold uppercase text-[#92400E]">
                Active Won Contracts — Execute Delivery ({state.pendingTenders.length})
              </div>
              {state.pendingTenders.map((cnt) => {
                const honestProfit = cnt.payout - cnt.costToExecute - cnt.rentalFeePaid;
                const skimpProfit =
                  cnt.payout - Math.round(cnt.costToExecute * 0.55) - cnt.rentalFeePaid;
                return (
                  <div
                    key={cnt.id}
                    className="rounded-xl border border-amber-300 bg-white p-2.5 space-y-1.5"
                  >
                    <div className="text-[11px] font-extrabold text-[#1E293B]">
                      {cnt.title}
                    </div>
                    <div className="text-[10px] text-slate-600">
                      Payout {formatMoney(cnt.payout)} · Exec {formatMoney(cnt.costToExecute)}
                      {cnt.rentalFeePaid > 0 ? ` · Rental ${formatMoney(cnt.rentalFeePaid)}` : ''}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        disabled={locked}
                        onClick={() =>
                          onUpdateState(executePendingTender(state, cnt.id, 'honest'))
                        }
                        className="btn-civic rounded-lg border border-[#15803D] bg-emerald-50 px-2 py-1.5 text-[10px] font-extrabold text-[#15803D] hover:bg-emerald-100 disabled:opacity-40"
                      >
                        Deliver Honestly (+{formatMoney(honestProfit)})
                      </button>
                      <button
                        type="button"
                        disabled={locked}
                        onClick={() =>
                          onUpdateState(executePendingTender(state, cnt.id, 'skimp'))
                        }
                        className="btn-civic rounded-lg border border-rose-400 bg-rose-50 px-2 py-1.5 text-[10px] font-extrabold text-rose-700 hover:bg-rose-100 disabled:opacity-40"
                      >
                        Skimp Materials (+{formatMoney(skimpProfit)})
                      </button>
                    </div>
                  </div>
                );
              })}
            </section>
          )}

          {/* Company Picker */}
          {state.companies.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-extrabold uppercase text-slate-500">
                Bidding As:
              </span>
              {state.companies.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onUpdateState(selectActiveCompany(state, c.id))}
                  className={`btn-civic rounded-lg border px-2 py-1 text-[10px] font-extrabold ${
                    activeComp?.id === c.id
                      ? 'border-[#15803D] bg-[#15803D] text-white'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  {c.name} ({c.type})
                </button>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs font-bold text-[#92400E]">
              Register a company in the <strong>Firms</strong> tab first to qualify and bid on Government Tenders.
            </div>
          )}

          {/* Active Tender Muti Charm Notice */}
          {state.tenderMutiActive && (
            <div
              data-testid="tender-muti-active-badge"
              className="flex items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-[10.5px] font-extrabold text-[#92400E]"
            >
              <span>Muti Charm Active — Effects Unknown</span>
              <span className="text-[9.5px] font-bold">Clears after next bid</span>
            </div>
          )}

          {/* Active & Closed-Lost Tender Cards */}
          {state.activeTenders.map((tender) => {
            const tenderStatus = tender.status ?? (tender.closedLost ? 'LOST' : 'OPEN');
            const isClosedLost = Boolean(
              tenderStatus === 'LOST' ||
                tender.locked ||
                tender.closedLost ||
                (state.closedTenderIds ?? []).includes(tender.id)
            );
            const isOpen = tenderStatus === 'OPEN' && !isClosedLost;
            const check = checkTenderEligibility(activeComp, tender, {
              rulingPartyId: rulingId,
              sponsoredParties: state.sponsoredParties,
              cash: state.bankBalance,
            });
            const estProfit = tender.payout - tender.costToExecute;
            const singleMissing = getSingleMissingEquipment(activeComp, tender);
            const defaultBribe = Math.max(5000, Math.round(tender.payout * 0.08));
            const bribeVal = bribeAmounts[tender.id] ?? defaultBribe;
            const notice = isOpen && bidNotice?.tenderId === tender.id ? bidNotice.outcome : null;
            const sectorLabel =
              COMPANY_TYPE_CATALOG.find((c) => c.id === tender.requiredType)?.name ??
              tender.requiredType;
            const winnerLabel =
              tender.winningRival ?? tender.awardedToCompany ?? 'Kgosi Civil Works (Pty) Ltd';

            return (
              <section
                key={tender.id}
                data-testid={isClosedLost ? 'tender-card-closed-lost' : 'tender-card-open'}
                className={`rounded-2xl border p-3 shadow-xs space-y-2 ${
                  isClosedLost
                    ? 'border-slate-300 bg-slate-100/90 opacity-90'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {isClosedLost && (
                        <span
                          data-testid="tender-closed-lost-badge"
                          className="rounded bg-slate-700 px-1.5 py-0 text-[9px] font-extrabold uppercase text-white"
                        >
                          CLOSED — LOST
                        </span>
                      )}
                      <span
                        className={`rounded border px-1.5 py-0 text-[9px] font-extrabold uppercase ${tierBadgeClass(
                          tender.tier
                        )}`}
                      >
                        {tender.tier}
                      </span>
                      <span className="rounded bg-slate-100 px-1.5 py-0 text-[9px] font-bold uppercase text-slate-600">
                        {sectorLabel}
                      </span>
                      <span className="rounded bg-emerald-50 px-1.5 py-0 text-[9px] font-extrabold text-[#15803D]">
                        {tender.durationYears ?? 1} yr{(tender.durationYears ?? 1) > 1 ? 's' : ''}
                      </span>
                    </div>
                    <h3 className="mt-1 text-xs font-extrabold text-[#1E293B]">
                      {tender.title}
                    </h3>
                    {tender.description && isOpen && (
                      <p className="mt-0.5 text-[10px] text-slate-600 leading-snug">
                        {tender.description}
                      </p>
                    )}
                    <div className="text-[9.5px] font-semibold text-slate-500">
                      {tender.clientMinistry ?? 'Ministry of Works'} ·{' '}
                      {tender.payoutSchedule === 'milestone'
                        ? 'Milestones (20% / 30% / 50%)'
                        : 'Paid Upon Completion'}
                    </div>
                  </div>
                  <div className="shrink-0 text-right font-mono-tabular">
                    <div
                      className={`text-[11px] font-extrabold ${
                        isClosedLost ? 'text-slate-500 line-through' : 'text-[#15803D]'
                      }`}
                    >
                      +{formatMoney(estProfit)} Est.
                    </div>
                    <div className="text-[9px] text-slate-500">
                      Pay {formatMoney(tender.payout)}
                    </div>
                  </div>
                </div>

                {!isOpen ? (
                  <div
                    data-testid="tender-awarded-rival"
                    className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 space-y-1.5"
                  >
                    <div className="text-[10.5px] font-extrabold text-rose-700">
                      Awarded to: {winnerLabel}
                    </div>
                    <div
                      data-testid="tender-loss-breakdown"
                      className="rounded-lg border border-rose-200 bg-rose-50/70 px-2.5 py-1.5 space-y-1"
                    >
                      <div className="text-[9.5px] font-extrabold uppercase text-rose-800">
                        How You Lost
                      </div>
                      {tender.lossBreakdown ? (
                        <>
                          <div className="flex flex-wrap items-center gap-2 font-mono-tabular text-[10px] font-bold text-[#1E293B]">
                            <span>Your Score: {tender.lossBreakdown.playerScore}/100</span>
                            <span>vs</span>
                            <span className="text-rose-700">
                              Rival: {tender.lossBreakdown.rivalScore}/100
                            </span>
                            <span className="text-slate-500">
                              ({tender.lossBreakdown.winChancePct}% odds)
                            </span>
                          </div>
                          <div className="text-[10px] font-semibold text-slate-700">
                            {tender.lossBreakdown.edgeDetail}.
                          </div>
                        </>
                      ) : (
                        <div className="text-[10px] font-semibold text-slate-700">
                          {tender.lossReason ??
                            `${winnerLabel} outscored your bid in final tender adjudication.`}
                        </div>
                      )}
                    </div>
                    <div className="text-[9.5px] font-semibold text-slate-500">
                      Bidding locked for the rest of {state.year}. Removed &amp; replaced with fresh tenders next year.
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#FAFAF9] px-2.5 py-1.5 text-[9.5px] font-semibold text-slate-600 font-mono-tabular">
                      <div>Payout: {formatMoney(tender.payout)}</div>
                      <div>Cost: {formatMoney(tender.costToExecute)}</div>
                      <div className="text-[#15803D] font-extrabold">
                        Profit: {formatMoney(estProfit)}
                      </div>
                    </div>

                    {/* Requirement Checklist (Green check if owned, Red X if missing) */}
                    <div
                      data-testid="tender-requirement-checklist"
                      className={`rounded-lg border px-2.5 py-2 space-y-1.5 ${
                        check.eligible
                          ? 'border-emerald-200 bg-emerald-50/70'
                          : 'border-amber-200 bg-amber-50/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`flex items-center gap-1 text-[9.5px] font-extrabold uppercase ${
                            check.eligible ? 'text-[#15803D]' : 'text-[#92400E]'
                          }`}
                        >
                          {check.eligible ? (
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                          ) : (
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                          )}
                          <span>
                            {check.eligible
                              ? 'All Requirements Met — Ready to Bid'
                              : 'Tender Requirement Checklist'}
                          </span>
                        </span>
                        {activeComp && activeComp.type !== tender.requiredType && (
                          <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[8.5px] font-extrabold uppercase text-rose-700">
                            Wrong Sector
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-1">
                        {check.checklist.map((item, idx) => {
                          const isWide =
                            item.detail.length > 16 ||
                            item.label === 'Company Sector' ||
                            item.label === 'Tax Clearance';
                          return (
                            <div
                              key={`${item.label}_${idx}`}
                              className={`flex items-start justify-between gap-1.5 rounded-md border px-2 py-1 text-[9.5px] font-semibold ${
                                isWide ? 'col-span-2' : ''
                              } ${
                                item.met
                                  ? 'border-emerald-200 bg-white text-[#15803D]'
                                  : 'border-rose-200 bg-rose-50/80 text-rose-700'
                              }`}
                            >
                              <span className={`flex items-center gap-1 ${isWide ? 'shrink-0' : 'min-w-0'}`}>
                                {item.met ? (
                                  <CheckCircle2 className="h-3 w-3 shrink-0 text-[#15803D]" />
                                ) : (
                                  <XCircle className="h-3 w-3 shrink-0 text-rose-600" />
                                )}
                                <span className={isWide ? 'font-bold' : 'truncate font-bold'}>
                                  {item.label}
                                </span>
                              </span>
                              <span
                                className={`${
                                  isWide ? 'min-w-0 break-words' : 'shrink-0'
                                } text-right font-mono-tabular text-[9px] leading-tight`}
                              >
                                {item.detail}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {notice && (
                      <div
                        className={`rounded-lg px-2.5 py-1.5 text-[10px] font-extrabold whitespace-pre-line ${
                          notice.won
                            ? 'bg-emerald-100 text-[#15803D]'
                            : notice.blocked
                            ? 'bg-slate-100 text-slate-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {notice.message}
                        {notice.exposed && ' (EXPOSED to Chronicle & WhatsApp!)'}
                      </div>
                    )}

                    {/* Rent Missing Machine Shortcut */}
                    {!check.eligible && singleMissing && (
                      <button
                        type="button"
                        disabled={locked || ap <= 0}
                        onClick={() => handleBid(tender.id, 'honest', true)}
                        className="btn-civic flex w-full items-center justify-center gap-1.5 rounded-lg border border-blue-300 bg-blue-50 py-1.5 text-[10px] font-extrabold text-[#2563EB] hover:bg-blue-100 disabled:opacity-40"
                      >
                        <Truck className="h-3 w-3" />
                        Rent Missing {singleMissing.name} ({formatMoney(singleMissing.rentCost)} fee) &amp; Bid
                      </button>
                    )}

                    {/* Custom Tender Pricing Slider & Numeric Input (-30% to +25%) */}
                    {(() => {
                      const bidPriceVal = customBidPrices[tender.id] ?? tender.payout;
                      const preview = computeTenderBidPricingPreview(tender, bidPriceVal, 'honest');
                      const modPct = Math.round(preview.winChanceModifier * 100);
                      return (
                        <div
                          data-testid="custom-tender-pricing"
                          className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-2.5 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2 text-[10px] font-extrabold text-[#1E293B]">
                            <span>Custom Bid Price (-30% to +25%)</span>
                            <span
                              className={`font-mono-tabular ${
                                preview.pricePct < 0
                                  ? 'text-[#15803D]'
                                  : preview.pricePct > 0
                                  ? 'text-rose-700'
                                  : 'text-slate-600'
                              }`}
                            >
                              {preview.pricePct >= 0 ? '+' : ''}
                              {preview.pricePct}% vs est.
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <input
                              type="range"
                              aria-label={`Custom bid price slider for ${tender.title}`}
                              min={preview.minBidPrice}
                              max={preview.maxBidPrice}
                              step={Math.max(500, Math.round(tender.payout * 0.01))}
                              value={preview.bidPrice}
                              onChange={(e) =>
                                setCustomBidPrices((prev) => ({
                                  ...prev,
                                  [tender.id]: Number(e.target.value),
                                }))
                              }
                              className="flex-1 accent-[#15803D]"
                            />
                            <input
                              type="number"
                              aria-label={`Custom bid price input for ${tender.title}`}
                              min={preview.minBidPrice}
                              max={preview.maxBidPrice}
                              value={preview.bidPrice}
                              onChange={(e) => {
                                const raw = Number(e.target.value);
                                if (!Number.isNaN(raw)) {
                                  setCustomBidPrices((prev) => ({
                                    ...prev,
                                    [tender.id]: raw,
                                  }));
                                }
                              }}
                              className="w-24 rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono-tabular text-[10px] font-extrabold text-[#1E293B]"
                            />
                          </div>
                          <div className="grid grid-cols-3 gap-1 text-[9.5px] font-mono-tabular">
                            <div>
                              <span className="text-slate-500 block text-[8.5px]">Bid Price</span>
                              <strong className="text-[#1E293B]">{formatMoney(preview.bidPrice)}</strong>
                            </div>
                            <div>
                              <span className="text-slate-500 block text-[8.5px]">Proj. Profit</span>
                              <strong className={preview.projectedProfit >= 0 ? 'text-[#15803D]' : 'text-rose-700'}>
                                {formatMoney(preview.projectedProfit)}
                              </strong>
                            </div>
                            <div className="text-right">
                              <span className="text-slate-500 block text-[8.5px]">Honest Odds Mod</span>
                              <strong className={modPct > 0 ? 'text-[#15803D]' : modPct < 0 ? 'text-rose-700' : 'text-slate-600'}>
                                {modPct > 0 ? `+${modPct}%` : `${modPct}%`}
                              </strong>
                            </div>
                          </div>
                          {preview.isLowBall && (
                            <div className="rounded bg-[#15803D]/10 px-2 py-0.5 text-[9px] font-extrabold text-[#15803D]">
                              Low-ball sacrifice bid: boosts honest odds &amp; awards +{preview.reputationBonusOnDelivery} Rep on delivery!
                            </div>
                          )}
                          {preview.isOverpriced && (
                            <div className="rounded bg-rose-100 px-2 py-0.5 text-[9px] font-extrabold text-rose-700">
                              Overpriced: sharply reduces honest odds (needs bribe or ruling-party sponsor).
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    {/* Bribe Cash Selector */}
                    <div className="flex items-center gap-1.5 text-[9.5px]">
                      <span className="font-bold text-slate-500">Bribe:</span>
                      {[0.04, 0.08, 0.12].map((pct) => {
                        const amt = Math.max(5000, Math.round(tender.payout * pct));
                        return (
                          <button
                            key={pct}
                            type="button"
                            onClick={() =>
                              setBribeAmounts((prev) => ({ ...prev, [tender.id]: amt }))
                            }
                            className={`rounded border px-1.5 py-0.5 font-mono-tabular font-extrabold ${
                              bribeVal === amt
                                ? 'border-rose-500 bg-rose-50 text-rose-700'
                                : 'border-slate-200 bg-[#FAFAF9] text-slate-600'
                            }`}
                          >
                            {formatMoney(amt)}
                          </button>
                        );
                      })}
                    </div>

                    {/* 3 Bid Buttons (ONLY rendered when status === 'OPEN' && !locked) */}
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        disabled={locked || ap <= 0 || !check.eligible}
                        onClick={() => handleBid(tender.id, 'honest')}
                        className="btn-civic rounded-lg border border-[#15803D] bg-emerald-50 px-1.5 py-2 text-[9.5px] font-extrabold text-[#15803D] hover:bg-emerald-100 disabled:opacity-40"
                      >
                        Honest Bid
                      </button>
                      <button
                        type="button"
                        disabled={
                          locked ||
                          ap <= 0 ||
                          !check.eligible ||
                          state.bankBalance < bribeVal
                        }
                        onClick={() => handleBid(tender.id, 'bribe')}
                        className="btn-civic rounded-lg border border-rose-400 bg-rose-50 px-1.5 py-2 text-[9.5px] font-extrabold text-rose-700 hover:bg-rose-100 disabled:opacity-40"
                      >
                        Bribe Board
                      </button>
                      <button
                        type="button"
                        disabled={locked || ap <= 0 || !check.canBypassWithSponsor}
                        onClick={() => handleBid(tender.id, 'sponsor')}
                        className="btn-civic rounded-lg border border-[#1E293B] bg-[#FACC15] px-1.5 py-2 text-[9.5px] font-extrabold text-[#1E293B] hover:brightness-105 disabled:opacity-40"
                      >
                        Use Sponsor
                      </button>
                    </div>
                  </>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* SUBTAB 3: POLITICAL SPONSORSHIP & KINGMAKER */}
      {empireTab === 'sponsor' && (
        <div className="space-y-3">
          <section className="rounded-2xl border-2 border-[#EAB308] bg-white p-3 shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase text-[#1E293B]">
                Political Sponsorship &amp; Kingmaker
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase ${
                  isRulingInsider
                    ? 'bg-[#15803D] text-white'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {isRulingInsider ? 'Insider Active' : 'No Insider Perk'}
              </span>
            </div>
            <p className="text-[10.5px] text-slate-600">
              Donate cash, vehicles, or plots to any party. Reach <strong>$50,000</strong> with the ruling party (<strong>{getPartyShortName(rulingId)}</strong>) to unlock Tender Sponsor Bypass &amp; 35% tax relief—or gamble on an opposition party before they win power!
            </p>
            {isHedging && (
              <div className="rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1.5 text-[10px] font-extrabold text-rose-700">
                Hedging Risk: You are backing BOTH the Ruling Party &amp; Opposition. Huge backlash if exposed!
              </div>
            )}

            <div className="flex items-center gap-1.5 pt-1">
              <span className="text-[10px] font-extrabold text-slate-500">Cash Tier:</span>
              {[15000, 50000, 100000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setSponsorAmount(amt)}
                  className={`rounded-lg border px-2 py-1 font-mono-tabular text-[10px] font-extrabold ${
                    sponsorAmount === amt
                      ? 'border-[#15803D] bg-emerald-50 text-[#15803D]'
                      : 'border-slate-200 bg-[#FAFAF9] text-slate-600'
                  }`}
                >
                  {formatMoney(amt)}
                </button>
              ))}
            </div>
          </section>

          {partyIds.map((pid) => {
            const donated = state.sponsoredParties[pid] || 0;
            const isRuling = pid === rulingId;
            return (
              <section
                key={pid}
                className="rounded-2xl border border-slate-200 bg-white p-3 shadow-xs space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-extrabold text-[#1E293B]">
                        {getPartyShortName(pid)}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0 text-[9px] font-extrabold uppercase ${
                          isRuling
                            ? 'bg-emerald-100 text-[#15803D]'
                            : 'bg-blue-100 text-[#2563EB]'
                        }`}
                      >
                        {isRuling ? 'Ruling Party' : 'Opposition Gamble'}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-600">
                      Total Sponsored: <strong className="font-mono-tabular">{formatMoney(donated)}</strong>
                      {isRuling && donated >= 50000 && ' · Insider Perk UNLOCKED'}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    disabled={locked || state.bankBalance < sponsorAmount}
                    onClick={() =>
                      onUpdateState(sponsorParty(state, pid, 'cash', sponsorAmount))
                    }
                    className="btn-civic rounded-lg border border-[#15803D] bg-emerald-50 py-1.5 text-[9.5px] font-extrabold text-[#15803D] hover:bg-emerald-100 disabled:opacity-40"
                  >
                    Cash {formatMoney(sponsorAmount)}
                  </button>
                  <button
                    type="button"
                    disabled={locked || state.bankBalance < 35000}
                    onClick={() => onUpdateState(sponsorParty(state, pid, 'car'))}
                    className="btn-civic rounded-lg border border-[#1E293B] bg-[#FACC15] py-1.5 text-[9.5px] font-extrabold text-[#1E293B] hover:brightness-105 disabled:opacity-40"
                  >
                    Gift Car ($35k)
                  </button>
                  <button
                    type="button"
                    disabled={locked || state.bankBalance < 85000}
                    onClick={() => onUpdateState(sponsorParty(state, pid, 'plot'))}
                    className="btn-civic rounded-lg border border-blue-300 bg-blue-50 py-1.5 text-[9.5px] font-extrabold text-[#2563EB] hover:bg-blue-100 disabled:opacity-40"
                  >
                    Plot/Depot ($85k)
                  </button>
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* SUBTAB 4: RIVAL TYCOONS & BUYOUTS */}
      {empireTab === 'rivals' && (
        <div className="space-y-2.5">
          {state.rivalTycoons.map((rival) => (
            <section
              key={rival.id}
              className={`rounded-2xl border p-3 shadow-xs space-y-1.5 ${
                rival.acquired
                  ? 'border-[#15803D]/40 bg-emerald-50/70'
                  : 'border-slate-200 bg-white'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-xs font-extrabold text-[#1E293B]">
                      {rival.companyName}
                    </h3>
                    <span className="rounded bg-slate-100 px-1.5 py-0 text-[9px] font-bold uppercase text-slate-600">
                      {rival.sector}
                    </span>
                  </div>
                  <div className="text-[10px] font-semibold text-slate-600">
                    Owner: {rival.name} · Strength {rival.strength}/100 · Rev ~{formatMoney(rival.baseRevenue)}/yr
                  </div>
                </div>
                {rival.acquired ? (
                  <span className="rounded bg-[#15803D] px-2 py-1 text-[9.5px] font-extrabold text-white uppercase">
                    Acquired
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={locked || ap <= 0 || state.bankBalance < rival.buyoutCost}
                    onClick={() => onUpdateState(buyOutRivalTycoon(state, rival.id))}
                    className="btn-civic shrink-0 rounded-lg border border-[#1E293B] bg-[#FACC15] px-2.5 py-1.5 text-[10px] font-extrabold text-[#1E293B] hover:brightness-105 disabled:opacity-40"
                  >
                    Buy Out {formatMoney(rival.buyoutCost)}
                  </button>
                )}
              </div>
              <p className="text-[10px] text-slate-600">{rival.description}</p>
            </section>
          ))}
        </div>
      )}

      {/* SUBTAB 5: SHOWROOM & REAL ESTATE */}
      {empireTab === 'showroom' && (
        <ShowroomPanel state={state} onUpdateState={onUpdateState} />
      )}
    </div>
  );
};
