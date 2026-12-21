import React, { useEffect, useState } from 'react';
import { BUSINESS_CATALOG, CRIME_CATALOG, DEGREE_CATALOG } from '../game/constants';
import {
  ActionId,
  EDUCATION_FIELDS,
  EDUCATION_LEVELS,
  FORCE_BADGE_SPECS,
  TRADE_CATALOG,
  applyForVacancy,
  canAccessRebelHQ,
  canUseCorporateLobbying,
  computeForceBoardScore,
  enrollInCourse,
  enrollInForceSpecialistCourse,
  enrollInTradeCourse,
  evaluateVacancyEligibility,
  filterGrievancesForRole,
  formatMoney,
  formatPlayerDisplayName,
  generateTradeHustleGigs,
  getCourseEligibility,
  getCourseSpec,
  getCoursesForBranch,
  getForcePromotionProgress,
  getTierEarningCap,
  getWorkContactPoliticalBonus,
  hasBlockingCriminalRecord,
  hasTradeQualification,
  inferJobSector,
  isActiveInPolitics,
  performWorkAction,
  resignFromJob,
  resolvePlayerOfficeTitle,
  retireForceWithHonour,
  runTuckshopHustle,
  syncOfficialResidence,
  workTradeHustleGig,
} from '../game/engine';
import { BusinessManagerPanel } from './BusinessManagerPanel';
import type {
  CitizenPath,
  CrimeType,
  DegreeField,
  EducationFieldId,
  EducationLevel,
  GameState,
  WorkActionId,
} from '../types/game';
import {
  Banknote,
  Briefcase,
  Building,
  CheckCircle2,
  Coffee,
  CreditCard,
  Crosshair,
  Flame,
  Globe,
  GraduationCap,
  Handshake,
  HeartPulse,
  Landmark,
  Lock,
  MapPin,
  Mic,
  Shield,
  ShieldAlert,
  Siren,
  Skull,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  ActionArtworkIcon,
  ForceRankInsigniaBadge,
  ForceSpecialistBadgeIcon,
  ForceUniformAvatar,
} from './GameArtwork';
import { CharacterAvatar } from './CharacterAvatar';
import { FORCE_OPS_CAP_PER_HALF } from '../game/forceCareers';
import { GrievancesPanel } from './GrievancesPanel';
import { BusinessEmpirePanel } from './BusinessEmpirePanel';

interface ActionsTabProps {
  state: GameState;
  onAction: (actionId: ActionId) => void;
  onBuyBusiness: (businessId: string) => void;
  onDefectToRuling: () => void;
  onAttendKgotla: () => void;
  onDonateVillage: (tier: 'clinic' | 'scholarship') => void;
  onOpenInvestorMeeting: () => void;
  onOpenPressConference: () => void;
  onOpenCoalitionModal: () => void;
  onOpenForeignBackers: () => void;
  onOpenRebelHQ: () => void;
  onOpenBankLoan: () => void;
  onSetCitizenPath: (path: CitizenPath) => void;
  onEnrollUniversity: (field: DegreeField) => void;
  onApplyJob: (jobId: string) => void;
  onCommitCrime: (crimeType: CrimeType) => void;
  onOpenMutiDoctor: () => void;
  onJoinPolitics: () => void;
  onResignPolitics: () => void;
  onUpdateState: (next: GameState) => void;
  navRequest?: { tab?: LifeSubTab; nonce: number } | null;
  onOpenMilitaryTab?: () => void;
}

type ActionsSubTab = 'citizen' | 'grievances' | 'campaign' | 'business' | 'crime';
type LifeSubTab = 'status' | 'school' | 'vacancies';

export const ActionsTab: React.FC<ActionsTabProps> = ({
  state,
  onAction,
  onBuyBusiness,
  onDefectToRuling,
  onAttendKgotla,
  onDonateVillage,
  onOpenInvestorMeeting,
  onOpenPressConference,
  onOpenCoalitionModal,
  onOpenForeignBackers,
  onOpenRebelHQ,
  onOpenBankLoan,
  onSetCitizenPath,
  onEnrollUniversity,
  onApplyJob,
  onCommitCrime,
  onOpenMutiDoctor,
  onJoinPolitics,
  onResignPolitics,
  onUpdateState,
  navRequest,
  onOpenMilitaryTab,
}) => {
  const initialTab: ActionsSubTab =
    state.office === 0
      ? state.citizenPath === 'business'
        ? 'business'
        : state.citizenPath === 'crime'
        ? 'crime'
        : 'citizen'
      : 'campaign';
  const [subTab, setSubTab] = useState<ActionsSubTab>(initialTab);
  const [lifeTab, setLifeTab] = useState<LifeSubTab>('status');
  const [eduLevel, setEduLevel] = useState<EducationLevel>('diploma');
  const [eduField, setEduField] = useState<EducationFieldId>('law');
  const [eduPayMode, setEduPayMode] = useState<'cash' | 'student_loan'>('student_loan');
  const [vacancyNotice, setVacancyNotice] = useState<string | null>(null);
  const [workNotice, setWorkNotice] = useState<string | null>(null);
  const [tradeNotice, setTradeNotice] = useState<string | null>(null);
  const [hustleNotice, setHustleNotice] = useState<string | null>(null);

  const navNonce = navRequest?.nonce ?? 0;
  const navLifeTab = navRequest?.tab;
  useEffect(() => {
    if (navNonce > 0 && navLifeTab) {
      setSubTab('citizen');
      setLifeTab(navLifeTab);
    }
  }, [navNonce, navLifeTab]);

  const inPolitics = isActiveInPolitics(state);
  const activeSubTab: ActionsSubTab =
    !inPolitics && subTab === 'campaign' ? 'citizen' : subTab;

  const rebelUnlocked = canAccessRebelHQ(state);
  const corpUnlocked = canUseCorporateLobbying(state);
  const tierCap = getTierEarningCap(state.office, state.influence);
  const ap = state.actionPoints;
  const locked = state.inPrisonYears > 0;
  const rallyCost = 1800 + state.office * 3200;
  const kgotlaCost = 450 + state.office * 450;
  const bribeCost = 8500 + state.office * 12000;
  const policeBribeCost = 8000 + state.crimeHeat * 220;
  const selectedEduSpec = EDUCATION_LEVELS[eduLevel];
  const selectedCourseSpec = getCourseSpec(eduField, eduLevel);
  const selectedEduAnnual = selectedCourseSpec.annualInstallment;
  const effectiveEduPayMode: 'cash' | 'student_loan' =
    eduLevel === 'phd' ? 'cash' : eduPayMode;
  const phdInsufficientCash =
    eduLevel === 'phd' && state.bankBalance < selectedCourseSpec.tuition;
  const visibleInboxCount = filterGrievancesForRole(state).filter((g) => !g.resolved).length;
  const sectorExpEntries = Object.entries(state.sectorExperienceYears ?? {}).filter(
    ([, yrs]) => (yrs ?? 0) > 0
  );
  const jobContacts = state.jobContacts ?? [];
  const networkBonus = getWorkContactPoliticalBonus(state);
  const isMilitaryService = Boolean(
    state.job?.forceBranch === 'military' ||
      (state.forceCareer?.active && state.forceCareer.branch === 'military')
  );
  const showCivilianOrPoliceJob = Boolean(state.job && !isMilitaryService);

  const runWorkAction = (action: WorkActionId) => {
    const res = performWorkAction(state, action);
    setWorkNotice(res.message);
    onUpdateState(res.state);
  };

  return (
    <div className="space-y-3 p-3.5">
      {locked && (
        <div className="rounded-2xl border border-rose-300 bg-rose-50 p-3 text-xs font-bold text-rose-700">
          Incarcerated ({state.inPrisonYears} year left). Tap + Age Up to serve
          your sentence.
        </div>
      )}

      {/* Segmented Sub-Navigation (Rally hidden in Ordinary Life) */}
      <div
        className={`grid gap-1 rounded-xl border border-emerald-700/20 bg-white p-1 shadow-xs ${
          inPolitics ? 'grid-cols-5' : 'grid-cols-4'
        }`}
      >
        <button
          type="button"
          onClick={() => setSubTab('citizen')}
          className={`btn-civic rounded-lg py-2 text-[9.5px] font-extrabold transition-colors whitespace-nowrap ${
            activeSubTab === 'citizen'
              ? 'bg-[#15803D] text-white shadow-xs'
              : 'text-slate-600 hover:bg-emerald-50'
          }`}
        >
          Life
        </button>
        <button
          type="button"
          onClick={() => setSubTab('grievances')}
          className={`btn-civic rounded-lg py-2 text-[9.5px] font-extrabold transition-colors whitespace-nowrap ${
            activeSubTab === 'grievances'
              ? 'bg-[#15803D] text-white shadow-xs'
              : 'text-slate-600 hover:bg-emerald-50'
          }`}
        >
          Inbox ({visibleInboxCount})
        </button>
        {inPolitics && (
          <button
            type="button"
            onClick={() => setSubTab('campaign')}
            className={`btn-civic rounded-lg py-2 text-[9.5px] font-extrabold transition-colors whitespace-nowrap ${
              activeSubTab === 'campaign'
                ? 'bg-[#FACC15] text-[#1E293B] shadow-xs'
                : 'text-slate-600 hover:bg-amber-50'
            }`}
          >
            Rally
          </button>
        )}
        <button
          type="button"
          onClick={() => setSubTab('business')}
          className={`btn-civic rounded-lg py-2 text-[9.5px] font-extrabold transition-colors whitespace-nowrap ${
            activeSubTab === 'business'
              ? 'bg-[#15803D] text-white shadow-xs'
              : 'text-slate-600 hover:bg-emerald-50'
          }`}
        >
          Firms
        </button>
        <button
          type="button"
          onClick={() => setSubTab('crime')}
          className={`btn-civic rounded-lg py-2 text-[9.5px] font-extrabold transition-colors whitespace-nowrap ${
            activeSubTab === 'crime'
              ? 'bg-rose-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-rose-50'
          }`}
        >
          Secret
        </button>
      </div>

      {activeSubTab === 'grievances' && (
        <GrievancesPanel state={state} onUpdateState={onUpdateState} />
      )}

      {/* SUBTAB 0: DYNAMIC LIFE TAB (Ordinary: Work/Vacancies & Multi-Course Education | Politics: Status & Resign Only) */}
      {activeSubTab === 'citizen' && (
        <div className="space-y-3">
          {state.criminalRecord.length > 0 && (
            <div className="rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1.5 text-[10px] font-extrabold text-rose-800">
              Permanent Criminal Record: {state.criminalRecord.join(' · ')}
            </div>
          )}

          {state.leadershipSabotage?.active &&
            state.leadershipSabotage.partyId === state.playerPartyId && (
              <div className="flex items-start gap-2 rounded-2xl border-2 border-rose-300 bg-rose-50 px-3 py-2.5 text-[10.5px] text-rose-800">
                <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
                <div>
                  <div className="font-extrabold uppercase text-rose-900">
                    Leadership Sabotage Alert · {state.leadershipSabotage.yearsRemaining} yr left
                  </div>
                  <p className="mt-0.5 font-semibold">
                    {state.leadershipSabotage.offenderName} is blocking endorsements and slashing your campaign backing by{' '}
                    <span className="font-mono-tabular">
                      -{state.leadershipSabotage.backingPenaltyPct}%
                    </span>.
                  </p>
                  {state.leadershipSabotage.lastIncident && (
                    <p className="mt-1 font-bold text-rose-700">
                      {state.leadershipSabotage.lastIncident}
                    </p>
                  )}
                </div>
              </div>
            )}

          {inPolitics ? (
            <section className="rounded-2xl border-2 border-[#15803D]/35 bg-white p-3.5 shadow-sm space-y-2.5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[10px] font-extrabold uppercase text-[#15803D]">
                    Currently In Public Life
                  </div>
                  <h3 className="text-sm font-extrabold text-[#1E293B]">
                    {resolvePlayerOfficeTitle(state)}
                  </h3>
                </div>
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-mono-tabular text-[10px] font-extrabold text-[#15803D]">
                  {state.stats.approval}% Appr
                </span>
              </div>
              <p className="text-[11px] text-slate-600">
                Civilian Work &amp; Education menus are hidden while you are in politics. Open the <strong>Politics → Career</strong> tab for your Office Ladder, Duties, Term Countdown, and Primary status. Your businesses in <strong>Firms</strong> stay open and keep earning.
              </p>

              {(state.earnedQualifications ?? []).length > 0 && (
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {state.earnedQualifications.map((q) => (
                    <span
                      key={q.id}
                      className="rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[9.5px] font-bold text-[#15803D]"
                    >
                      {q.title}
                    </span>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  disabled={locked}
                  onClick={onOpenBankLoan}
                  className="btn-civic flex items-center justify-center gap-1.5 rounded-xl border border-blue-300 bg-blue-50 py-2 text-[11px] font-extrabold text-[#2563EB] hover:bg-blue-100 disabled:opacity-45"
                >
                  <CreditCard className="h-3.5 w-3.5" />
                  <span>Bank Loan</span>
                </button>
                <button
                  type="button"
                  disabled={locked || state.bankDebt <= 0}
                  onClick={onOpenBankLoan}
                  className="btn-civic rounded-xl border border-emerald-300 bg-emerald-50 py-2 text-[11px] font-extrabold text-[#15803D] hover:bg-emerald-100 disabled:opacity-45"
                >
                  Repay ({formatMoney(state.bankDebt)})
                </button>
              </div>

              <button
                type="button"
                disabled={locked}
                onClick={onResignPolitics}
                className="btn-civic w-full rounded-xl border border-rose-300 bg-rose-50 py-2.5 text-xs font-extrabold text-rose-700 hover:bg-rose-100 disabled:opacity-45"
              >
                Resign from Politics &amp; Return to Work
              </button>
            </section>
          ) : (
            <>
              {/* Life Inner Tabs: Education & Career Status | Enroll in School | Vacancies Board */}
              <div
                data-testid="life-subtabs"
                className="grid grid-cols-3 gap-1 rounded-xl border border-emerald-700/20 bg-white p-1 shadow-xs"
              >
                <button
                  type="button"
                  onClick={() => setLifeTab('status')}
                  className={`btn-civic flex items-center justify-center gap-1 rounded-lg py-1.5 text-[10px] font-extrabold transition-colors whitespace-nowrap ${
                    lifeTab === 'status'
                      ? 'bg-[#15803D] text-white shadow-xs'
                      : 'text-slate-600 hover:bg-emerald-50'
                  }`}
                >
                  <GraduationCap className="h-3 w-3 shrink-0" />
                  <span>Status &amp; Work</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLifeTab('school')}
                  className={`btn-civic flex items-center justify-center gap-1 rounded-lg py-1.5 text-[10px] font-extrabold transition-colors whitespace-nowrap ${
                    lifeTab === 'school'
                      ? 'bg-[#15803D] text-white shadow-xs'
                      : 'text-slate-600 hover:bg-emerald-50'
                  }`}
                >
                  <Sparkles className="h-3 w-3 shrink-0" />
                  <span>School</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLifeTab('vacancies')}
                  className={`btn-civic flex items-center justify-center gap-1 rounded-lg py-1.5 text-[10px] font-extrabold transition-colors whitespace-nowrap ${
                    lifeTab === 'vacancies'
                      ? 'bg-[#FACC15] text-[#1E293B] shadow-xs'
                      : 'text-slate-600 hover:bg-amber-50'
                  }`}
                >
                  <Briefcase className="h-3 w-3 shrink-0" />
                  <span>Vacancies ({(state.jobVacancies ?? []).length})</span>
                </button>
              </div>

              {/* TAB 1: EDUCATION & CAREER STATUS */}
              {lifeTab === 'status' && (
              <section
                data-testid="life-tab-status"
                className="rounded-2xl border border-slate-200 bg-white p-3 shadow-xs space-y-2"
              >
                <div className="flex items-center justify-between text-xs font-extrabold text-[#1E293B]">
                  <span className="flex items-center gap-1.5">
                    <GraduationCap className="h-4 w-4 text-[#15803D]" />
                    <span>Education &amp; Career Status</span>
                  </span>
                  {showCivilianOrPoliceJob && state.job ? (
                    <span className="font-mono-tabular text-[#15803D]">
                      P{state.job.salary.toLocaleString('en-US')}/yr
                    </span>
                  ) : isMilitaryService ? null : (
                    <span className="font-mono-tabular text-[#15803D]">
                      Unemployed
                    </span>
                  )}
                </div>

                {state.hasDoctorate && (
                  <div className="rounded-lg bg-amber-100 border border-amber-300 px-2.5 py-1 text-[10px] font-extrabold text-[#92400E]">
                    Doctorate Awarded — Official Title Active: {formatPlayerDisplayName(state)}
                  </div>
                )}

                {state.activeCourse && (
                  <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] font-bold text-[#92400E]">
                    Studying: {state.activeCourse.title} · {state.activeCourse.yearsRemaining}/{state.activeCourse.totalYears} yrs left ({state.activeCourse.paidViaLoan ? 'Student Loan' : 'Cash'} · P{state.activeCourse.annualInstallment.toLocaleString('en-US')}/yr). Tap +6 Mo to advance!
                  </div>
                )}

                {!state.activeCourse && state.studyingField && (
                  <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] font-bold text-[#92400E]">
                    Enrolled in {DEGREE_CATALOG.find((d) => d.id === state.studyingField)?.name} · {state.inSchoolYears} yr remaining.
                  </div>
                )}

                <div className="flex flex-wrap gap-1">
                  {(state.earnedQualifications ?? []).length === 0 && !state.degree ? (
                    <span className="text-[10px] font-semibold text-slate-500">
                      Qualifications: High School (No Diploma/Degree yet) · Experience: {(state.totalWorkExperienceYears ?? 0) + (state.job?.years ?? 0)} yr(s)
                    </span>
                  ) : (
                    <>
                      {(state.earnedQualifications ?? []).map((q) => (
                        <span
                          key={q.id}
                          className="rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[9.5px] font-extrabold text-[#15803D]"
                        >
                          {q.title} ({q.completedYear})
                        </span>
                      ))}
                      {state.degree && (state.earnedQualifications ?? []).length === 0 && (
                        <span className="rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[9.5px] font-extrabold text-[#15803D]">
                          {DEGREE_CATALOG.find((d) => d.id === state.degree)?.name}
                        </span>
                      )}
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[9.5px] font-bold text-slate-700">
                        Exp: {(state.totalWorkExperienceYears ?? 0) + (state.job?.years ?? 0)} yr(s)
                      </span>
                    </>
                  )}
                </div>

                {/* Military careers are managed exclusively inside the dedicated Military tab */}
                {isMilitaryService && (
                  <div
                    data-testid="military-tab-redirect"
                    className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-[10.5px] font-bold text-[#14532D]"
                  >
                    <span>Active service is managed in the Military tab.</span>
                    {onOpenMilitaryTab && (
                      <button
                        type="button"
                        data-testid="open-military-hq-btn"
                        onClick={onOpenMilitaryTab}
                        className="btn-civic shrink-0 inline-flex items-center gap-1 rounded-lg bg-[#15803D] px-2.5 py-1 text-[9.5px] font-extrabold text-white hover:bg-[#166534]"
                      >
                        <Shield className="h-3 w-3" />
                        <span>Open Military</span>
                      </button>
                    )}
                  </div>
                )}

                {/* AT WORK INTERACTIVE PANEL (Civilian & Police only; Military lives in Military tab) */}
                {showCivilianOrPoliceJob && state.job && (() => {
                  const perf = state.job.performance ?? 62;
                  const boss = state.job.bossApproval ?? 66;
                  const stress = state.job.stress ?? 20;
                  const coworker = state.job.coworkerRespect ?? 64;
                  const health = state.health ?? 88;
                  const sector = inferJobSector(state);
                  const workshopFee = Math.min(2500, Math.max(600, Math.round(state.job.salary * 0.04)));

                  return (
                    <div
                      data-testid="at-work-panel"
                      className="space-y-2.5 rounded-2xl border-2 border-[#15803D]/35 bg-[#FAFAF9] p-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1">
                            <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-[#15803D]">
                              At Work · {sector}
                            </span>
                            {state.job.salaryFrozen && (
                              <span className="rounded bg-amber-100 border border-amber-300 px-1.5 py-0 text-[8.5px] font-extrabold text-[#92400E]">
                                Salary Frozen
                              </span>
                            )}
                          </div>
                          <div className="truncate text-xs font-extrabold text-[#1E293B]">
                            {state.job.title} (Lv.{state.job.level}/{state.job.maxLevel})
                          </div>
                          <div className="text-[10px] font-semibold text-slate-600">
                            {state.job.employer ? `${state.job.employer} · ` : ''}
                            P{state.job.salary.toLocaleString('en-US')}/yr · {state.job.years}/{state.job.level + 1} yrs in role
                          </div>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1">
                          <span className="flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 font-mono-tabular text-[9.5px] font-extrabold text-[#15803D]">
                            <HeartPulse className="h-3 w-3" />
                            Health {health}%
                          </span>
                          <button
                            type="button"
                            disabled={locked}
                            onClick={() => {
                              setWorkNotice(`Resigned from ${state.job?.title}.`);
                              onUpdateState(resignFromJob(state, state.enteredPolitics));
                            }}
                            className="text-[9px] font-extrabold text-rose-700 underline hover:text-rose-900"
                          >
                            Quit Job
                          </button>
                        </div>
                      </div>

                      {state.forceCareer?.active && state.forceCareer.branch === 'police' && (() => {
                        const fc = state.forceCareer;
                        const prog = getForcePromotionProgress(state);
                        const blockedRecord = hasBlockingCriminalRecord(state);
                        const isPolice = true;
                        return (
                          <div
                            data-testid="force-career-status-card"
                            className={`rounded-xl border-2 p-2.5 space-y-2 ${
                              isPolice
                                ? 'border-blue-800/35 bg-blue-50/70'
                                : 'border-[#3F6212]/40 bg-lime-50/70'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <ForceUniformAvatar
                                  branch={fc.branch}
                                  rankIndex={fc.rankIndex}
                                  earnedBadges={fc.earnedBadges}
                                  seed={state.playerName}
                                  gender={state.playerGender}
                                  age={state.age}
                                  mood="stern"
                                  size={50}
                                  className="shrink-0"
                                />
                                <ForceRankInsigniaBadge
                                  branch={fc.branch}
                                  rankIndex={fc.rankIndex}
                                  className="h-8 w-8 shrink-0"
                                />
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-1">
                                    <span className="text-[11px] font-black text-[#1E293B] truncate">
                                      {fc.rankTitle}
                                    </span>
                                    <span
                                      className={`rounded px-1.5 py-0 text-[8.5px] font-extrabold uppercase ${
                                        fc.track === 'commissioned'
                                          ? 'bg-[#FACC15] text-[#1E293B]'
                                          : 'bg-slate-200 text-slate-700'
                                      }`}
                                    >
                                      {fc.track === 'commissioned' ? 'Commissioned Officer' : 'Non-Commissioned'}
                                    </span>
                                  </div>
                                  <div className="text-[9.5px] font-bold text-slate-600">
                                    Discipline {fc.discipline}% · Readiness {fc.readiness}% · Medals {fc.medals.length}
                                    {isPolice ? ` · Arrests ${fc.validArrests}` : ''}
                                  </div>
                                  {(fc.earnedBadges?.length ?? 0) > 0 && (
                                    <div
                                      data-testid="force-card-badges"
                                      className="mt-1 flex flex-wrap items-center gap-1"
                                    >
                                      {(fc.earnedBadges ?? []).map((bId) => (
                                        <span
                                          key={bId}
                                          className="inline-flex items-center gap-0.5 rounded border border-amber-300 bg-amber-50 px-1 py-0 text-[8px] font-extrabold text-[#92400E]"
                                        >
                                          <ForceSpecialistBadgeIcon badgeId={bId} className="h-3 w-3 shrink-0" />
                                          <span>{FORCE_BADGE_SPECS[bId]?.shortLabel ?? bId}</span>
                                        </span>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>

                            {prog && (
                              <div className="space-y-1">
                                <div className="flex flex-wrap justify-between gap-1 text-[9px] font-bold text-slate-700">
                                  <span>
                                    {prog.isTopRank
                                      ? 'Highest Command Rank Achieved'
                                      : `Next Rank: ${prog.nextRankTitle}`}
                                  </span>
                                  <span className="font-mono-tabular text-[#15803D]">
                                    Ops Cap {fc.countedOpsThisHalf ?? 0}/{FORCE_OPS_CAP_PER_HALF} ·{' '}
                                    {prog.requirements?.tierLabel
                                      ? `${prog.requirements.tierLabel}${
                                          prog.requirements.boardCompetitive
                                            ? ` · Base Board Odds ${prog.requirements.baseBoardPassPct}%`
                                            : ''
                                        } · `
                                      : ''}
                                    {prog.progressPct}%
                                  </span>
                                </div>
                                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/80">
                                  <div
                                    className={`h-full rounded-full transition-all ${
                                      isPolice ? 'bg-[#1E3A8A]' : 'bg-[#3F6212]'
                                    }`}
                                    style={{ width: `${prog.progressPct}%` }}
                                  />
                                </div>
                                {!prog.isTopRank && prog.checklist.length > 0 && (
                                  <div
                                    data-testid="police-promotion-checklist"
                                    className="grid grid-cols-1 gap-1 pt-0.5 sm:grid-cols-2"
                                  >
                                    {prog.checklist.map((item) => {
                                      const isRedLock =
                                        !item.met &&
                                        (item.label.includes('Clean Record') ||
                                          item.detail.includes('Frozen') ||
                                          item.detail.includes('cooldown'));
                                      return (
                                        <div
                                          key={item.label}
                                          className={`flex items-center justify-between gap-1 rounded border px-1.5 py-0.5 text-[8px] font-bold ${
                                            item.met
                                              ? 'border-emerald-300 bg-emerald-50 text-[#15803D]'
                                              : isRedLock
                                              ? 'border-rose-300 bg-rose-50 text-rose-700'
                                              : 'border-slate-200 bg-white text-slate-600'
                                          }`}
                                        >
                                          <span className="inline-flex items-center gap-1 min-w-0 truncate">
                                            {item.met ? (
                                              <CheckCircle2 className="h-2.5 w-2.5 shrink-0 text-[#15803D]" />
                                            ) : (
                                              <Lock
                                                className={`h-2.5 w-2.5 shrink-0 ${
                                                  isRedLock ? 'text-rose-600' : 'text-slate-400'
                                                }`}
                                              />
                                            )}
                                            <span className="truncate">{item.label}</span>
                                          </span>
                                          <span className="font-mono-tabular shrink-0">{item.detail}</span>
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                                {fc.boardCooldownUntilYear && fc.boardCooldownUntilYear > state.year && (
                                  <div className="rounded-lg border border-rose-300 bg-rose-50 px-2 py-1 text-[8.5px] font-extrabold text-rose-700">
                                    Board Cooldown Active — re-sit Promotion Board in {fc.boardCooldownUntilYear}.
                                  </div>
                                )}
                                {fc.lastPromotionBoardNote && (
                                  <div className="rounded-lg border border-amber-300 bg-amber-50 px-2 py-1 text-[8.5px] font-bold text-[#92400E]">
                                    {fc.lastPromotionBoardNote}
                                  </div>
                                )}
                                {!prog.isTopRank && prog.blockedReason && (
                                  <div className="text-[8.5px] font-semibold text-slate-600">
                                    {prog.blockedReason}
                                  </div>
                                )}
                              </div>
                            )}

                            {blockedRecord && (
                              <div className="rounded-lg border border-rose-300 bg-rose-50 px-2 py-1 text-[9px] font-extrabold text-rose-700">
                                Criminal record stalls promotions &amp; blocks Honourable Retirement.
                              </div>
                            )}

                            {isPolice && (
                              <div
                                data-testid="police-academy-section"
                                className="rounded-xl border border-blue-200 bg-white p-2 space-y-1.5"
                              >
                                <div className="flex items-center justify-between">
                                  <span className="text-[9.5px] font-extrabold uppercase text-[#1E3A8A]">
                                    Police Specialist Academy &amp; Wings
                                  </span>
                                  <span className="text-[9px] font-bold text-slate-500">
                                    {(fc.completedCourses ?? []).length}/5 Earned
                                  </span>
                                </div>
                                <div className="space-y-1">
                                  {getCoursesForBranch('police').map((course) => {
                                    const elig = getCourseEligibility(state, course.id);
                                    const activeTraining = fc.activeCourseTraining;
                                    const completedHalves =
                                      elig.isCurrentlyEnrolled && activeTraining
                                        ? activeTraining.halvesTotal - activeTraining.halvesRemaining
                                        : 0;
                                    const trainingPct =
                                      elig.isCurrentlyEnrolled && activeTraining
                                        ? Math.round((completedHalves / Math.max(1, activeTraining.halvesTotal)) * 100)
                                        : 0;
                                    return (
                                      <div
                                        key={course.id}
                                        data-testid={`police-course-${course.id}`}
                                        className={`flex items-start justify-between gap-2 rounded-lg border px-2 py-1.5 ${
                                          elig.completed
                                            ? 'border-emerald-300 bg-emerald-50/70'
                                            : elig.isCurrentlyEnrolled
                                            ? 'border-[#FACC15] bg-amber-50/70'
                                            : 'border-slate-200 bg-[#FAFAF9]'
                                        }`}
                                      >
                                        <div className="flex items-start gap-1.5 min-w-0 flex-1">
                                          <ForceSpecialistBadgeIcon
                                            badgeId={course.badgeId}
                                            className="h-6 w-6 shrink-0 mt-0.5"
                                          />
                                          <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-1">
                                              <span className="text-[10px] font-black leading-tight text-[#1E293B]">
                                                {course.title}
                                              </span>
                                              {course.requiredForSeniorCommand && (
                                                <span className="rounded bg-[#FACC15] px-1 text-[7.5px] font-extrabold uppercase text-[#1E293B]">
                                                  Req ACP+
                                                </span>
                                              )}
                                              <span className="rounded bg-slate-200/80 px-1 text-[7.5px] font-extrabold text-slate-700">
                                                {course.durationHalves * 6} mo
                                              </span>
                                              {elig.cooldownUntilYear && (
                                                <span className="rounded bg-rose-100 px-1 text-[7.5px] font-extrabold text-rose-700">
                                                  Reapply {elig.cooldownUntilYear}
                                                </span>
                                              )}
                                            </div>
                                            <div className="text-[8.5px] font-bold text-[#15803D]">
                                              {course.perkSummary}
                                            </div>
                                            {!elig.completed && (
                                              <div className="mt-0.5 flex flex-wrap gap-1">
                                                {elig.checklist.map((chk) => (
                                                  <span
                                                    key={chk.label}
                                                    className={`inline-flex items-center gap-0.5 rounded border px-1 text-[7.5px] font-bold ${
                                                      chk.met
                                                        ? 'border-emerald-300 bg-emerald-50 text-[#15803D]'
                                                        : 'border-slate-200 bg-white text-slate-500'
                                                    }`}
                                                  >
                                                    {chk.met ? (
                                                      <CheckCircle2 className="h-2.5 w-2.5" />
                                                    ) : (
                                                      <Lock className="h-2.5 w-2.5" />
                                                    )}
                                                    {chk.label}: {chk.detail}
                                                  </span>
                                                ))}
                                                <span className="rounded border border-amber-200 bg-amber-50 px-1 text-[7.5px] font-bold text-[#92400E]">
                                                  P{course.cost.toLocaleString('en-US')} · {course.examRequiredCorrect}/3 Exam
                                                </span>
                                              </div>
                                            )}
                                            {elig.isCurrentlyEnrolled && activeTraining && (
                                              <div className="mt-1 space-y-0.5">
                                                <div className="flex justify-between text-[8px] font-extrabold text-[#92400E]">
                                                  <span>
                                                    In Training: {completedHalves}/{activeTraining.halvesTotal} turns (
                                                    {Math.max(0, activeTraining.halvesRemaining * 6)} mo left)
                                                  </span>
                                                  <span>{trainingPct}%</span>
                                                </div>
                                                <div className="h-1.5 w-full overflow-hidden rounded-full bg-amber-200/70">
                                                  <div
                                                    className="h-full rounded-full bg-[#15803D] transition-all"
                                                    style={{ width: `${trainingPct}%` }}
                                                  />
                                                </div>
                                              </div>
                                            )}
                                          </div>
                                        </div>
                                        {elig.completed ? (
                                          <span className="shrink-0 rounded bg-[#15803D] px-1.5 py-0.5 text-[8.5px] font-extrabold text-white">
                                            Earned
                                          </span>
                                        ) : elig.isCurrentlyEnrolled ? (
                                          <span className="shrink-0 rounded bg-[#FACC15] px-1.5 py-0.5 text-[8.5px] font-extrabold text-[#1E293B]">
                                            Enrolled
                                          </span>
                                        ) : (
                                          <button
                                            type="button"
                                            data-testid={`enroll-police-course-${course.id}`}
                                            disabled={!elig.canEnroll}
                                            title={elig.blockedReason ?? undefined}
                                            onClick={() => {
                                              const res = enrollInForceSpecialistCourse(state, course.id);
                                              setWorkNotice(res.message);
                                              if (res.ok) onUpdateState(res.state);
                                            }}
                                            className="btn-civic shrink-0 rounded-lg border border-[#1E3A8A] bg-[#1E3A8A] px-2 py-1 text-[8.5px] font-extrabold text-white disabled:opacity-40"
                                          >
                                            Enroll ({course.apCost} AP)
                                          </button>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                                {(fc.earnedBadges?.length ?? 0) > 0 && (
                                  <div
                                    data-testid="police-badges-wall"
                                    className="flex flex-wrap gap-1 pt-1 border-t border-slate-100"
                                  >
                                    {(fc.earnedBadges ?? []).map((bId) => (
                                      <span
                                        key={bId}
                                        className="inline-flex items-center gap-1 rounded border border-blue-200 bg-blue-50 px-1.5 py-0.5 text-[8.5px] font-extrabold text-[#1E3A8A]"
                                      >
                                        <ForceSpecialistBadgeIcon badgeId={bId} className="h-3.5 w-3.5 shrink-0" />
                                        <span>{FORCE_BADGE_SPECS[bId]?.name ?? bId}</span>
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}

                            <div className="flex flex-wrap items-center gap-1.5">
                              {isPolice && (
                                <span className="text-[9px] font-bold text-[#1E3A8A]">
                                  Police Powers active in Allies, Phone Contacts &amp; Facebook
                                </span>
                              )}
                              <button
                                type="button"
                                data-testid="retire-force-honour-btn"
                                disabled={locked || blockedRecord}
                                onClick={() => {
                                  const res = retireForceWithHonour(state);
                                  setWorkNotice(res.message);
                                  if (res.ok) onUpdateState(res.state);
                                }}
                                className="btn-civic ml-auto rounded-lg border border-[#1E293B] bg-[#FACC15] px-2.5 py-1 text-[9.5px] font-extrabold text-[#1E293B] disabled:opacity-40"
                              >
                                Retire With Honour (Enter Politics)
                              </button>
                            </div>
                          </div>
                        );
                      })()}

                      {/* 3 Workplace Bars: Performance, Boss Relationship, Stress/Burnout */}
                      <div className="space-y-1.5 rounded-xl border border-slate-200 bg-white p-2">
                        <div>
                          <div className="flex justify-between text-[9.5px] font-bold">
                            <span className="text-slate-700">Performance / Standing</span>
                            <span className="font-mono-tabular text-[#15803D]">{perf}%</span>
                          </div>
                          <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-[#15803D] transition-all"
                              style={{ width: `${perf}%` }}
                            />
                          </div>
                        </div>

                        <div>
                          <div className="flex justify-between text-[9.5px] font-bold">
                            <span className="text-slate-700">Boss Relationship</span>
                            <span className="font-mono-tabular text-[#2563EB]">{boss}%</span>
                          </div>
                          <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-[#2563EB] transition-all"
                              style={{ width: `${boss}%` }}
                            />
                          </div>
                        </div>

                        <div>
                          <div className="flex justify-between text-[9.5px] font-bold">
                            <span className="text-slate-700">
                              Stress / Burnout{stress >= 80 ? ' (HIGH RISK!)' : ''}
                            </span>
                            <span
                              className={`font-mono-tabular ${
                                stress >= 80 ? 'text-rose-600' : 'text-amber-700'
                              }`}
                            >
                              {stress}%
                            </span>
                          </div>
                          <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              className={`h-full rounded-full transition-all ${
                                stress >= 80 ? 'bg-rose-600' : 'bg-[#FACC15]'
                              }`}
                              style={{ width: `${stress}%` }}
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-0.5 text-[9px] font-bold text-slate-500">
                          <span>Coworker Respect: {coworker}%</span>
                          <span>{ap} AP left</span>
                        </div>
                      </div>

                      {workNotice && (
                        <div className="rounded-xl border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[10px] font-bold text-[#92400E]">
                          {workNotice}
                        </div>
                      )}

                      {/* 7 Interactive Workplace Actions */}
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          disabled={locked || ap <= 0}
                          onClick={() => runWorkAction('work_hard')}
                          className="btn-civic rounded-xl border border-[#15803D] bg-emerald-50 px-2 py-2 text-left hover:bg-emerald-100 disabled:opacity-40"
                        >
                          <div className="text-[10px] font-extrabold text-[#15803D]">
                            Work Hard / Overtime
                          </div>
                          <div className="text-[8.5px] font-semibold text-slate-600">
                            +Perf · +8% Pay · +Stress
                          </div>
                        </button>

                        <button
                          type="button"
                          disabled={locked || ap <= 0}
                          onClick={() => runWorkAction('cruise')}
                          className="btn-civic rounded-xl border border-slate-300 bg-white px-2 py-2 text-left hover:bg-slate-50 disabled:opacity-40"
                        >
                          <div className="text-[10px] font-extrabold text-[#1E293B]">
                            Cruise / Do Minimum
                          </div>
                          <div className="text-[8.5px] font-semibold text-slate-600">
                            -22% Stress · +Health · -Boss
                          </div>
                        </button>

                        <button
                          type="button"
                          disabled={locked || ap <= 0}
                          onClick={() => runWorkAction('suck_up')}
                          className="btn-civic rounded-xl border border-blue-300 bg-blue-50 px-2 py-2 text-left hover:bg-blue-100 disabled:opacity-40"
                        >
                          <div className="text-[10px] font-extrabold text-[#2563EB]">
                            Suck Up / Network
                          </div>
                          <div className="text-[8.5px] font-semibold text-slate-600">
                            +11% Boss · Insider Gossip
                          </div>
                        </button>

                        <button
                          type="button"
                          disabled={locked || ap <= 0}
                          onClick={() => runWorkAction('ask_raise')}
                          className="btn-civic rounded-xl border border-[#1E293B] bg-[#FACC15] px-2 py-2 text-left hover:brightness-105 disabled:opacity-40"
                        >
                          <div className="text-[10px] font-extrabold text-[#1E293B]">
                            Ask Raise / Promotion
                          </div>
                          <div className="text-[8.5px] font-semibold text-[#1E293B]/80">
                            Negotiate Pay or Rank
                          </div>
                        </button>

                        <button
                          type="button"
                          disabled={locked || ap <= 0 || state.bankBalance < workshopFee}
                          onClick={() => runWorkAction('upskill')}
                          className="btn-civic rounded-xl border border-emerald-300 bg-white px-2 py-2 text-left hover:bg-emerald-50 disabled:opacity-40"
                        >
                          <div className="text-[10px] font-extrabold text-[#15803D]">
                            Work Workshop ({formatMoney(workshopFee)})
                          </div>
                          <div className="text-[8.5px] font-semibold text-slate-600">
                            +10% Perf · +1 Yr Sector Exp
                          </div>
                        </button>

                        <button
                          type="button"
                          disabled={locked || ap <= 0}
                          onClick={() => runWorkAction('whistleblow')}
                          className="btn-civic rounded-xl border border-amber-400 bg-amber-50 px-2 py-2 text-left hover:bg-amber-100 disabled:opacity-40"
                        >
                          <div className="text-[10px] font-extrabold text-[#92400E]">
                            Blow the Whistle
                          </div>
                          <div className="text-[8.5px] font-semibold text-amber-800">
                            +14% Integrity · Firing Risk
                          </div>
                        </button>

                        <button
                          type="button"
                          disabled={locked || ap <= 0}
                          onClick={() => runWorkAction('skim_funds')}
                          className="btn-civic col-span-2 rounded-xl border border-rose-300 bg-rose-50 px-2.5 py-2 text-left hover:bg-rose-100 disabled:opacity-40"
                        >
                          <div className="flex items-center justify-between text-[10px] font-extrabold text-rose-700">
                            <span>Skim Funds / Side Hustle</span>
                            <span>1 AP</span>
                          </div>
                          <div className="text-[8.5px] font-semibold text-rose-800/80">
                            Quick illicit cash · Audit risk: firing, criminal record &amp; permanent Gov Job ban
                          </div>
                        </button>
                      </div>
                    </div>
                  );
                })()}

                {/* Sector Experience & Revolving-Door Network Strip */}
                {(sectorExpEntries.length > 0 || jobContacts.length > 0 || state.bannedFromGovJobs) && (
                  <div
                    data-testid="career-network-card"
                    className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-2.5 space-y-1.5"
                  >
                    {state.bannedFromGovJobs && (
                      <div className="rounded-lg border border-rose-300 bg-rose-50 px-2 py-1 text-[9.5px] font-extrabold text-rose-800">
                        Permanent Ban: Disqualified from Government &amp; Civil Service vacancies.
                      </div>
                    )}

                    {sectorExpEntries.length > 0 && (
                      <div className="space-y-1">
                        <div className="flex items-center gap-1 text-[9.5px] font-extrabold uppercase text-[#15803D]">
                          <TrendingUp className="h-3 w-3" />
                          <span>Sector Experience (Cuts Startup Costs in Firms)</span>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {sectorExpEntries.map(([sec, yrs]) => (
                            <span
                              key={sec}
                              className="rounded-md border border-emerald-300 bg-white px-1.5 py-0.5 text-[9px] font-extrabold text-[#1E293B]"
                            >
                              {sec}: {yrs} yr{yrs === 1 ? '' : 's'}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {jobContacts.length > 0 && (
                      <div className="space-y-1 pt-0.5">
                        <div className="flex items-center justify-between text-[9.5px] font-extrabold uppercase text-[#15803D]">
                          <span className="flex items-center gap-1">
                            <Users className="h-3 w-3" />
                            <span>Career Network ({jobContacts.length})</span>
                          </span>
                          <span className="font-mono-tabular text-[9px] text-slate-700">
                            Politics: +{networkBonus.backingBonus}% Backing · +{networkBonus.influenceBonus} Infl
                          </span>
                        </div>
                        <div className="space-y-1">
                          {jobContacts.map((c) => (
                            <div
                              key={c.id}
                              className="rounded-lg border border-emerald-200 bg-white px-2 py-1 text-[9.5px]"
                            >
                              <div className="flex items-center justify-between font-extrabold text-[#1E293B]">
                                <span>{c.name}</span>
                                <span className="flex items-center gap-0.5 text-[8.5px] text-[#15803D]">
                                  <Sparkles className="h-2.5 w-2.5" />
                                  {c.sector}
                                </span>
                              </div>
                              <div className="text-[8.5px] font-semibold text-slate-600">
                                {c.roleTitle} — {c.perkSummary}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    disabled={locked}
                    onClick={onOpenBankLoan}
                    className="btn-civic flex items-center justify-center gap-1.5 rounded-xl border border-blue-300 bg-blue-50 py-2 text-[11px] font-extrabold text-[#2563EB] hover:bg-blue-100 disabled:opacity-45"
                  >
                    <CreditCard className="h-3.5 w-3.5" />
                    <span>Bank Loan</span>
                  </button>
                  <button
                    type="button"
                    disabled={locked || state.bankDebt <= 0}
                    onClick={onOpenBankLoan}
                    className="btn-civic rounded-xl border border-emerald-300 bg-emerald-50 py-2 text-[11px] font-extrabold text-[#15803D] hover:bg-emerald-100 disabled:opacity-45"
                  >
                    Repay ({formatMoney(state.bankDebt)})
                  </button>
                </div>
              </section>
              )}

              {/* TAB 2: ENROLL IN SCHOOL (Multi-Course Allowed) */}
              {lifeTab === 'school' && (
                <section
                  data-testid="life-tab-school"
                  className="rounded-2xl border border-[#15803D]/30 bg-white p-3 shadow-xs space-y-2.5"
                >
                  <div>
                    <h3 className="text-[11px] font-extrabold text-[#15803D] uppercase">
                      Enroll in School (Multi-Course Allowed)
                    </h3>
                    <p className="text-[10px] text-slate-600">
                      Earn multiple Diplomas, Degrees &amp; PhDs across any field. Any PhD grants the official <strong>&quot;Dr.&quot;</strong> title everywhere!
                    </p>
                  </div>

                  {state.hasDoctorate && (
                    <div className="rounded-lg bg-amber-100 border border-amber-300 px-2.5 py-1 text-[10px] font-extrabold text-[#92400E]">
                      Doctorate Awarded — Official Title Active: {formatPlayerDisplayName(state)}
                    </div>
                  )}

                  {(state.earnedQualifications ?? []).length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {state.earnedQualifications.map((q) => (
                        <span
                          key={q.id}
                          className="rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[9.5px] font-extrabold text-[#15803D]"
                        >
                          {q.title} ({q.completedYear})
                        </span>
                      ))}
                    </div>
                  )}

                  {state.activeCourse || state.studyingField ? (
                    <div className="space-y-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-[11px] font-bold text-[#92400E]">
                      {state.activeCourse ? (
                        <div>
                          Currently Studying: {state.activeCourse.title} · {state.activeCourse.yearsRemaining}/{state.activeCourse.totalYears} yrs left ({state.activeCourse.paidViaLoan ? 'Student Loan' : 'Cash'} · P{state.activeCourse.annualInstallment.toLocaleString('en-US')}/yr).
                        </div>
                      ) : (
                        <div>
                          Currently Enrolled in {DEGREE_CATALOG.find((d) => d.id === state.studyingField)?.name} · {state.inSchoolYears} yr remaining.
                        </div>
                      )}
                      <div className="text-[10px] font-semibold text-amber-800">
                        Finish your active course before enrolling in another program. Tap +6 Mo below to advance!
                      </div>
                    </div>
                  ) : (
                    <>

                  {/* Level Picker */}
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['diploma', 'degree', 'phd'] as EducationLevel[]).map((lvl) => {
                      const spec = EDUCATION_LEVELS[lvl];
                      return (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => {
                            setEduLevel(lvl);
                            if (lvl === 'phd') setEduPayMode('cash');
                          }}
                          className={`btn-civic rounded-xl border p-2 text-center ${
                            eduLevel === lvl
                              ? 'border-[#15803D] bg-emerald-50 text-[#15803D]'
                              : 'border-slate-200 bg-[#FAFAF9] text-slate-700'
                          }`}
                        >
                          <div className="text-[10.5px] font-extrabold">{spec.shortLabel}</div>
                          <div className="text-[9px] font-bold">From {spec.minYears} yrs</div>
                          <div className="font-mono-tabular text-[9px] font-extrabold">
                            From P{(spec.minTuition / 1000).toLocaleString('en-US')}k
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Field Picker (Shows unique duration & tuition cost for every single course) */}
                  <select
                    aria-label="Select Study Field"
                    value={eduField}
                    onChange={(e) => setEduField(e.target.value as EducationFieldId)}
                    className="w-full rounded-xl border border-slate-300 bg-[#FAFAF9] px-3 py-2 text-xs font-bold text-[#1E293B]"
                  >
                    {EDUCATION_FIELDS.map((f) => {
                      const cs = getCourseSpec(f.id, eduLevel);
                      return (
                        <option key={f.id} value={f.id}>
                          {cs.displayName} — {cs.years} yrs · P{cs.tuition.toLocaleString('en-US')}
                        </option>
                      );
                    })}
                  </select>

                  <div className="flex flex-wrap items-center justify-between gap-1 rounded-lg bg-emerald-50/70 border border-emerald-200 px-2.5 py-1.5 text-[10px] font-bold text-[#14532D]">
                    <span>
                      Duration: <strong>{selectedCourseSpec.years} yrs</strong>
                    </span>
                    <span className="font-mono-tabular">
                      Total Tuition: <strong>P{selectedCourseSpec.tuition.toLocaleString('en-US')}</strong>
                    </span>
                  </div>

                  {/* Payment Mode (Self-funded ONLY for PhD!) */}
                  {eduLevel === 'phd' ? (
                    <div
                      className={`rounded-xl border px-3 py-2 text-[10.5px] font-bold ${
                        phdInsufficientCash
                          ? 'border-rose-300 bg-rose-50 text-rose-700'
                          : 'border-emerald-300 bg-emerald-50 text-[#15803D]'
                      }`}
                    >
                      {phdInsufficientCash
                        ? 'PhD studies are strictly self-funded. Insufficient personal funds.'
                        : `Self-Funded Cash Verified (Need P${selectedCourseSpec.tuition.toLocaleString('en-US')} · You have P${state.bankBalance.toLocaleString('en-US')}). No scholarships or student loans allowed for PhD.`}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEduPayMode('student_loan')}
                        className={`btn-civic rounded-lg border py-1.5 text-[10px] font-extrabold ${
                          effectiveEduPayMode === 'student_loan'
                            ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]'
                            : 'border-slate-200 bg-white text-slate-600'
                        }`}
                      >
                        Student Loan (P{selectedEduAnnual.toLocaleString('en-US')}/yr)
                      </button>
                      <button
                        type="button"
                        onClick={() => setEduPayMode('cash')}
                        className={`btn-civic rounded-lg border py-1.5 text-[10px] font-extrabold ${
                          effectiveEduPayMode === 'cash'
                            ? 'border-[#15803D] bg-emerald-50 text-[#15803D]'
                            : 'border-slate-200 bg-white text-slate-600'
                        }`}
                      >
                        Pay Cash (P{selectedEduAnnual.toLocaleString('en-US')}/yr)
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={
                      locked ||
                      ap <= 0 ||
                      phdInsufficientCash ||
                      (effectiveEduPayMode === 'cash' && state.bankBalance < selectedEduAnnual)
                    }
                    onClick={() =>
                      onUpdateState(enrollInCourse(state, eduField, eduLevel, effectiveEduPayMode))
                    }
                    className="btn-civic w-full rounded-xl border border-[#1E293B] bg-[#FACC15] py-2 text-xs font-extrabold text-[#1E293B] hover:brightness-105 disabled:opacity-45"
                  >
                    {phdInsufficientCash
                      ? 'PhD studies are strictly self-funded. Insufficient personal funds.'
                      : `Enroll: ${selectedEduSpec.label} in ${selectedCourseSpec.displayName} (1 AP)`}
                  </button>
                    </>
                  )}

                  {/* TECHNICAL COLLEGE: 7 SKILLED TRADES */}
                  <div
                    data-testid="technical-college-panel"
                    className="mt-3 border-t border-emerald-200 pt-3 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="text-[11px] font-extrabold text-[#1E293B] uppercase">
                        Technical College (7 Skilled Trades)
                      </h4>
                      <span className="text-[9.5px] font-bold text-[#15803D]">
                        {(state.earnedTrades ?? []).length}/7 Earned
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-600">
                      Complete a 1-year trade certificate to unlock high-paying <strong>0 AP side-hustle gigs</strong> inside Vacancies!
                    </p>
                    {tradeNotice && (
                      <div className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[10px] font-bold text-[#92400E]">
                        {tradeNotice}
                      </div>
                    )}
                    {state.activeTradeCourse && (
                      <div className="rounded-xl border border-amber-300 bg-amber-50 p-2.5 text-[10.5px] font-bold text-[#92400E]">
                        Enrolled in Trade: {state.activeTradeCourse.title} · {state.activeTradeCourse.yearsRemaining} yr remaining ({state.activeTradeCourse.paidViaLoan ? '0% Student Loan' : 'Cash'}).
                      </div>
                    )}
                    <div className="grid gap-1.5">
                      {TRADE_CATALOG.map((trade) => {
                        const owned = hasTradeQualification(state, trade.id);
                        return (
                          <div
                            key={trade.id}
                            className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 ${
                              owned ? 'border-[#15803D]/50 bg-emerald-50/70' : 'border-slate-200 bg-[#FAFAF9]'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1">
                                <span className="text-[10.5px] font-extrabold text-[#1E293B]">
                                  {trade.title}
                                </span>
                                {owned && (
                                  <span className="rounded bg-[#15803D] px-1.5 py-0 text-[8.5px] font-bold text-white">
                                    Certified
                                  </span>
                                )}
                              </div>
                              <div className="text-[9.5px] font-semibold text-slate-600">
                                Tuition {formatMoney(trade.tuition)} · Base Gig Pay {formatMoney(trade.baseGigFee)}
                              </div>
                            </div>
                            {!owned && !state.activeTradeCourse && (
                              <div className="flex shrink-0 flex-col gap-1">
                                <button
                                  type="button"
                                  disabled={locked || ap <= 0 || state.bankBalance < trade.tuition}
                                  data-testid={`enroll-trade-cash-${trade.id}`}
                                  onClick={() => {
                                    const res = enrollInTradeCourse(state, trade.id, 'cash');
                                    setTradeNotice(res.message);
                                    if (res.ok) onUpdateState(res.state);
                                  }}
                                  className="btn-civic rounded-lg border border-[#15803D] bg-[#15803D] px-2 py-0.5 text-[9px] font-extrabold text-white disabled:opacity-40"
                                >
                                  Cash
                                </button>
                                <button
                                  type="button"
                                  disabled={locked || ap <= 0}
                                  data-testid={`enroll-trade-loan-${trade.id}`}
                                  onClick={() => {
                                    const res = enrollInTradeCourse(state, trade.id, 'student_loan');
                                    setTradeNotice(res.message);
                                    if (res.ok) onUpdateState(res.state);
                                  }}
                                  className="btn-civic rounded-lg border border-[#1E293B] bg-[#FACC15] px-2 py-0.5 text-[9px] font-extrabold text-[#1E293B] disabled:opacity-40"
                                >
                                  0% Loan
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </section>
              )}

              {/* TAB 3: FULL ROTATING JOB VACANCY BOARD */}
              {lifeTab === 'vacancies' && (
              <section data-testid="life-tab-vacancies" className="space-y-2">
                <div className="flex items-center justify-between px-0.5">
                  <h3 className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#1E293B] uppercase">
                    <Briefcase className="h-3.5 w-3.5 text-[#15803D]" />
                    <span>Vacancies Board ({(state.jobVacancies ?? []).length} Openings)</span>
                  </h3>
                  <span className="text-[9.5px] font-bold text-slate-500">
                    Rotates Yearly
                  </span>
                </div>

                {vacancyNotice && (
                  <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-[10.5px] font-bold text-[#92400E]">
                    {vacancyNotice}
                  </div>
                )}

                <div className="space-y-1.5">
                  {(state.jobVacancies ?? []).map((vac) => {
                    const check = evaluateVacancyEligibility(state, vac);
                    const reqFieldLabel = vac.preferredField
                      ? EDUCATION_FIELDS.find((f) => f.id === vac.preferredField)?.label ?? vac.preferredField
                      : 'Any';
                    const reqLabel =
                      vac.requiredLevel === 'none'
                        ? 'High School / None'
                        : `${EDUCATION_LEVELS[vac.requiredLevel].label} (${reqFieldLabel})`;

                    return (
                      <div
                        key={vac.id}
                        data-testid={`vacancy-card-${vac.id}`}
                        className={`rounded-xl border p-2.5 space-y-1.5 ${
                          vac.forceBranch === 'police'
                            ? 'border-blue-600/40 bg-blue-50/35'
                            : vac.forceBranch === 'military'
                            ? 'border-[#3F6212]/45 bg-lime-50/40'
                            : check.eligible
                            ? 'border-[#15803D]/40 bg-white'
                            : 'border-slate-200 bg-[#FAFAF9]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1">
                              <span className="text-xs font-extrabold text-[#1E293B]">
                                {vac.title}
                              </span>
                              <span className="rounded bg-slate-100 px-1.5 py-0 text-[8.5px] font-bold text-slate-600">
                                {vac.sector}
                              </span>
                              {vac.forceBranch && (
                                <span
                                  className={`rounded px-1.5 py-0 text-[8.5px] font-extrabold uppercase ${
                                    vac.commissioned
                                      ? 'bg-[#FACC15] text-[#1E293B]'
                                      : 'bg-slate-800 text-white'
                                  }`}
                                >
                                  {vac.commissioned ? 'Commissioned Entry' : 'Non-Commissioned'}
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] font-semibold text-slate-600">
                              {vac.employer} · <strong className="text-[#15803D]">P{vac.annualSalary.toLocaleString('en-US')}/yr</strong>
                            </div>
                          </div>
                          <button
                            type="button"
                            data-testid={`vacancy-apply-${vac.id}`}
                            disabled={locked || ap <= 0}
                            onClick={() => {
                              const res = applyForVacancy(state, vac.id);
                              setVacancyNotice(res.message);
                              onUpdateState(res.state);
                            }}
                            className={`btn-civic shrink-0 rounded-lg border px-2.5 py-1.5 text-[10px] font-extrabold disabled:opacity-40 ${
                              check.eligible
                                ? 'border-[#15803D] bg-[#15803D] text-white'
                                : 'border-slate-300 bg-white text-slate-600'
                            }`}
                          >
                            Apply
                          </button>
                        </div>

                        <div className="flex flex-wrap gap-x-2 gap-y-0.5 text-[9.5px] font-semibold text-slate-600">
                          <span>Qual: <strong>{reqLabel}</strong></span>
                          <span>· Exp: <strong>{vac.requiredExperienceYears}+ yrs</strong></span>
                          <span>· Smarts {vac.minSmarts}+</span>
                          <span>· Age {vac.minAge}+</span>
                          {vac.requiresCleanRecord && (
                            <span className="text-rose-700 font-bold">· Clean Record</span>
                          )}
                        </div>

                        {!check.eligible && (
                          <div className="text-[9.5px] font-bold text-rose-600">
                            Missing: {check.reasons.join(' · ')}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* SIDE-HUSTLE SERVICE GIGS (0 AP, STRESS COST) */}
                {(() => {
                  const gigs =
                    (state.hustleGigs ?? []).length > 0
                      ? state.hustleGigs ?? []
                      : generateTradeHustleGigs(state);
                  const stress = state.stress ?? 10;
                  return (
                    <div
                      data-testid="hustle-gigs-panel"
                      className="mt-3 rounded-2xl border-2 border-[#15803D]/35 bg-white p-3 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h4 className="text-[11px] font-extrabold text-[#15803D] uppercase">
                            Side-Hustle Service Gigs (0 AP)
                          </h4>
                          <p className="text-[9.5px] font-semibold text-slate-600">
                            Quick Pula fees with <strong>0 AP cost</strong> — spamming raises <strong>Stress</strong>. Repeat clients: {state.hustleRepeatClients ?? 0}
                          </p>
                        </div>
                        <span
                          className={`rounded-lg px-2 py-0.5 font-mono-tabular text-[10px] font-extrabold ${
                            stress >= 75
                              ? 'bg-rose-100 text-rose-700'
                              : stress >= 45
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-[#15803D]'
                          }`}
                        >
                          Stress {stress}%
                        </span>
                      </div>

                      {hustleNotice && (
                        <div className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[10px] font-bold text-[#92400E]">
                          {hustleNotice}
                        </div>
                      )}

                      <div className="space-y-1.5">
                        {gigs.map((gig) => {
                          const hasCert =
                            gig.tradeId === 'handyman' || hasTradeQualification(state, gig.tradeId);
                          return (
                            <div
                              key={gig.id}
                              className={`rounded-xl border p-2.5 space-y-1.5 ${
                                hasCert ? 'border-emerald-200 bg-emerald-50/40' : 'border-slate-200 bg-[#FAFAF9] opacity-80'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-start gap-2 min-w-0">
                                  <CharacterAvatar
                                    seed={gig.clientName}
                                    role="worker"
                                    mood="neutral"
                                    size={34}
                                    shape="rounded"
                                    className="mt-0.5"
                                  />
                                  <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-1">
                                      <span className="text-[11px] font-extrabold text-[#1E293B]">
                                        {gig.title}
                                      </span>
                                      {gig.tradeLabel && (
                                        <span className="rounded bg-white border border-slate-200 px-1.5 py-0 text-[8.5px] font-bold text-slate-600">
                                          {gig.tradeLabel}
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-[9.5px] font-semibold text-slate-600">
                                      Client: {gig.clientName} · Deposit {formatMoney(gig.scamDeposit)} · Full Fee{' '}
                                      <strong className="text-[#15803D]">{formatMoney(gig.fee)}</strong> · +{gig.stressCost} Stress
                                    </div>
                                  </div>
                                </div>
                              </div>
                              {hasCert ? (
                                <div className="grid grid-cols-2 gap-1.5">
                                  <button
                                    type="button"
                                    disabled={locked}
                                    data-testid={`gig-honest-${gig.id}`}
                                    onClick={() => {
                                      const res = workTradeHustleGig(state, gig.id, 'honest');
                                      setHustleNotice(res.message);
                                      onUpdateState(res.state);
                                    }}
                                    className="btn-civic rounded-lg border border-[#15803D] bg-[#15803D] px-2 py-1.5 text-[9.5px] font-extrabold text-white disabled:opacity-40"
                                  >
                                    Do Job Well (+{formatMoney(gig.fee)})
                                  </button>
                                  <button
                                    type="button"
                                    disabled={locked}
                                    data-testid={`gig-scam-${gig.id}`}
                                    onClick={() => {
                                      const res = workTradeHustleGig(state, gig.id, 'scam');
                                      setHustleNotice(res.message);
                                      onUpdateState(res.state);
                                    }}
                                    className="btn-civic rounded-lg border border-rose-400 bg-rose-50 px-2 py-1.5 text-[9.5px] font-extrabold text-rose-800 disabled:opacity-40"
                                  >
                                    Take Deposit &amp; Run (+{formatMoney(gig.scamDeposit)})
                                  </button>
                                </div>
                              ) : (
                                <div className="text-[9.5px] font-bold text-rose-700">
                                  Requires Technical College certification: {gig.tradeLabel}.
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}
              </section>
              )}

              <section className="rounded-2xl border-2 border-[#1E293B] bg-gradient-to-r from-[#FACC15] to-[#EAB308] p-3 shadow-sm">
                <button
                  type="button"
                  disabled={locked}
                  onClick={onJoinPolitics}
                  className="btn-civic flex w-full items-center justify-center gap-2 text-xs font-extrabold text-[#1E293B] min-h-[40px] disabled:opacity-50"
                >
                  <Landmark className="h-4 w-4" />
                  <span>
                    {state.job
                      ? `Join Politics (Resign from ${state.job.title} — Keep Businesses)`
                      : 'Join Politics & Enter Public Life'}
                  </span>
                </button>
              </section>
            </>
          )}
        </div>
      )}

      {/* SUBTAB 1: CAMPAIGN, HOME WARD, OPPOSITION OPS, INVESTORS, LOANS */}
      {activeSubTab === 'campaign' && inPolitics && (
        <div className="space-y-3">
          {!isActiveInPolitics(state) && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] font-bold text-[#92400E]">
              Ordinary Citizen Mode: You are outside politics right now. Personal political rumors &amp; rival attacks are paused until you run for office{state.job ? ` (requires resigning from ${state.job.title})` : ''}.
            </div>
          )}
          {/* Home Village / Ward Grassroots */}
          <section className="rounded-2xl border border-emerald-200 bg-white p-3 shadow-sm space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#15803D]">
                <MapPin className="h-4 w-4" />
                <span>
                  {state.homeWard}, {state.homeVillage}
                </span>
              </div>
              <span className="font-mono-tabular text-[11px] font-extrabold text-[#15803D]">
                {state.homeWardTrust}% Trust
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                disabled={locked || ap <= 0 || state.bankBalance < kgotlaCost}
                onClick={onAttendKgotla}
                className="btn-civic flex w-full items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-left hover:border-[#15803D] disabled:opacity-45 min-h-[44px]"
              >
                <div>
                  <div className="text-xs font-extrabold text-[#1E293B]">
                    Hold Kgotla Town Hall ({formatMoney(kgotlaCost)})
                  </div>
                  <div className="text-[11px] text-slate-600">
                    +10% Home Ward Trust · +4% Approval · +2% Integrity
                  </div>
                </div>
                <span className="shrink-0 font-mono-tabular text-[11px] font-extrabold text-[#15803D]">
                  1 AP
                </span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={locked || ap <= 0 || state.bankBalance < 3500}
                  onClick={() => onDonateVillage('clinic')}
                  className="btn-civic rounded-xl border border-slate-200 bg-[#FAFAF9] p-2 text-left hover:border-[#15803D] disabled:opacity-45 min-h-[44px]"
                >
                  <div className="text-[11px] font-extrabold text-[#1E293B]">
                    Clinic Aid ($3.5k)
                  </div>
                  <div className="text-[10px] text-slate-600">
                    +12% Ward Trust · +4% Appr
                  </div>
                </button>
                <button
                  type="button"
                  disabled={locked || ap <= 0 || state.bankBalance < 12000}
                  onClick={() => onDonateVillage('scholarship')}
                  className="btn-civic rounded-xl border border-slate-200 bg-[#FAFAF9] p-2 text-left hover:border-[#15803D] disabled:opacity-45 min-h-[44px]"
                >
                  <div className="text-[11px] font-extrabold text-[#1E293B]">
                    Scholarships ($12k)
                  </div>
                  <div className="text-[10px] text-slate-600">
                    +22% Ward Trust · +7% Appr
                  </div>
                </button>
              </div>
            </div>
          </section>

          {state.route === 'opposition' && (
            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-extrabold tracking-wider text-[#2563EB] uppercase">
                  Opposition Operations
                </h2>
                <span className="text-[11px] font-bold text-slate-600">
                  Incumbent {state.stateMetrics.rulingApproval}%
                </span>
              </div>

              {(state.stateMetrics.inflationRate > 11 ||
                state.stateMetrics.unemploymentRate > 25 ||
                state.stateMetrics.gdpGrowthRate < 1) && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] font-bold text-[#92400E]">
                  Economic Slump Ammo Active: High inflation/unemployment boosts
                  your protest impact &amp; election odds!
                </div>
              )}

              <button
                type="button"
                disabled={locked || ap <= 0}
                onClick={() => onAction('street_protest')}
                className="btn-civic flex w-full items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-white px-3 py-2.5 text-left shadow-xs hover:border-[#2563EB] disabled:opacity-45 min-h-[48px]"
              >
                <div className="flex items-center gap-2.5">
                  <ActionArtworkIcon kind="protest" className="h-8 w-8 shrink-0" />
                  <div>
                    <div className="text-xs font-extrabold text-[#1E293B]">
                      Organize Street Protests / Strikes
                    </div>
                    <div className="text-[11px] text-slate-600">
                      +8% Approval · Pressures regime · Crackdown risk
                    </div>
                  </div>
                </div>
                <span className="shrink-0 font-mono-tabular text-[11px] font-extrabold text-[#2563EB]">
                  1 AP
                </span>
              </button>

              <button
                type="button"
                disabled={locked || ap <= 0 || state.stats.smarts < 55}
                onClick={() => onAction('expose_scandal')}
                className="btn-civic flex w-full items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-white px-3 py-2.5 text-left shadow-xs hover:border-[#2563EB] disabled:opacity-45 min-h-[48px]"
              >
                <div className="flex items-center gap-2.5">
                  <ActionArtworkIcon kind="scandal" className="h-8 w-8 shrink-0" />
                  <div>
                    <div className="text-xs font-extrabold text-[#1E293B]">
                      Expose Ruling Party Scandal
                    </div>
                    <div className="text-[11px] text-slate-600">
                      Req: Smarts 55+ · +9% Approval · -14% Incumbent
                    </div>
                  </div>
                </div>
                <span className="shrink-0 font-mono-tabular text-[11px] font-extrabold text-[#2563EB]">
                  1 AP
                </span>
              </button>

              <button
                type="button"
                disabled={
                  locked ||
                  ap <= 0 ||
                  state.stateMetrics.coalitionFormed ||
                  state.office < 2
                }
                onClick={onOpenCoalitionModal}
                className="btn-civic flex w-full items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-white px-3 py-2.5 text-left shadow-xs hover:border-[#15803D] disabled:opacity-45 min-h-[48px]"
              >
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-[#1E293B] bg-emerald-100 text-[#15803D]">
                    <Handshake className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-xs font-extrabold text-[#1E293B]">
                      {state.stateMetrics.coalitionFormed
                        ? 'Coalition Pact Active'
                        : 'Negotiate Coalition Pact ($12k–$20k)'}
                    </div>
                    <div className="text-[11px] text-slate-600">
                      Req: Ward+ · Unlocks Presidency &amp; +13% odds
                    </div>
                  </div>
                </div>
                <span className="shrink-0 font-mono-tabular text-[11px] font-extrabold text-[#15803D]">
                  {state.stateMetrics.coalitionFormed ? 'ACTIVE' : 'NEGOTIATE'}
                </span>
              </button>

              <button
                type="button"
                disabled={locked}
                onClick={onDefectToRuling}
                className="btn-civic flex w-full items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-3 py-2 text-left hover:bg-amber-100 disabled:opacity-45 min-h-[44px]"
              >
                <div className="flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 text-[#B45309]" />
                  <div>
                    <div className="text-xs font-extrabold text-[#1E293B]">
                      Cross the Floor to Ruling Party
                    </div>
                    <div className="text-[11px] text-slate-600">
                      Trade grassroots status for Ruling seat & patronage
                    </div>
                  </div>
                </div>
                <span className="shrink-0 text-[11px] font-extrabold text-[#B45309]">
                  Switch
                </span>
              </button>
            </section>
          )}

          <section className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-extrabold tracking-wider text-slate-700 uppercase">
                Campaign &amp; Financing
              </h2>
              <div className="flex items-center gap-2 font-mono-tabular text-[10px] font-extrabold">
                <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[#92400E]">
                  Cap {formatMoney(tierCap)}
                </span>
                <span className="text-[#15803D]">{ap} AP left</span>
              </div>
            </div>

            <button
              type="button"
              disabled={locked || ap <= 0 || state.bankBalance < rallyCost}
              onClick={() => onAction('public_rally')}
              className="btn-civic flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-left shadow-xs hover:border-[#EAB308] disabled:opacity-45 min-h-[48px]"
            >
              <div className="flex items-center gap-2.5">
                <ActionArtworkIcon kind="rally" className="h-8 w-8 shrink-0" />
                <div>
                  <div className="text-xs font-extrabold text-[#1E293B]">
                    Hold Public Rally
                  </div>
                  <div className="text-[11px] text-slate-600">
                    Costs {formatMoney(rallyCost)} · +Followers · Needs real work for big Approval
                  </div>
                </div>
              </div>
              <span className="shrink-0 font-mono-tabular text-[11px] font-extrabold text-[#15803D]">
                1 AP
              </span>
            </button>

            <button
              type="button"
              disabled={locked || ap <= 0}
              onClick={onOpenInvestorMeeting}
              className="btn-civic flex w-full items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50/70 px-3 py-2.5 text-left shadow-xs hover:border-[#EAB308] disabled:opacity-45 min-h-[48px]"
            >
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-[#1E293B] bg-[#FACC15] text-[#1E293B]">
                  <Coffee className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-extrabold text-[#1E293B]">
                    Private Investor Breakfast Meeting
                  </div>
                  <div className="text-[11px] text-slate-600">
                    Pitch tycoons for clean sponsorship or lucrative off-book cash
                  </div>
                </div>
              </div>
              <span className="shrink-0 font-mono-tabular text-[11px] font-extrabold text-[#B45309]">
                1 AP
              </span>
            </button>

            <button
              type="button"
              disabled={locked || ap <= 0}
              onClick={() => onAction('media_debate')}
              className="btn-civic flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-left shadow-xs hover:border-[#2563EB] disabled:opacity-45 min-h-[48px]"
            >
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-[#1E293B] bg-purple-100 text-purple-700">
                  <Mic className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-extrabold text-[#1E293B]">
                    Televised Policy Debate
                  </div>
                  <div className="text-[11px] text-slate-600">
                    Free · +4–7 Smarts · Approval swing on Smarts
                  </div>
                </div>
              </div>
              <span className="shrink-0 font-mono-tabular text-[11px] font-extrabold text-[#15803D]">
                1 AP
              </span>
            </button>

            <button
              type="button"
              disabled={locked || state.pressConferenceUsedThisYear}
              onClick={onOpenPressConference}
              className="btn-civic flex w-full items-center justify-between gap-3 rounded-2xl border-2 border-[#EAB308] bg-amber-50/85 px-3 py-2.5 text-left shadow-xs hover:brightness-105 disabled:opacity-45 min-h-[48px]"
            >
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-[#1E293B] bg-[#FACC15] text-[#1E293B]">
                  <Mic className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-extrabold text-[#1E293B]">
                    Live Press Conference / Ambush Interview
                  </div>
                  <div className="text-[11px] text-slate-700">
                    {state.pressConferenceUsedThisYear
                      ? 'Already held this year (resets next year)'
                      : '10-second timer! Dodge trap questions or go viral'}
                  </div>
                </div>
              </div>
              <span className="shrink-0 rounded-lg bg-[#1E293B] px-2 py-1 font-mono-tabular text-[10px] font-extrabold text-[#FACC15]">
                10s LIVE
              </span>
            </button>

            <button
              type="button"
              disabled={locked || ap <= 0}
              onClick={onOpenForeignBackers}
              className="btn-civic flex w-full items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50/60 px-3 py-2.5 text-left shadow-xs hover:border-[#2563EB] disabled:opacity-45 min-h-[48px]"
            >
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-[#1E293B] bg-blue-100 text-[#2563EB]">
                  <Globe className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-extrabold text-[#1E293B]">
                    Seek Foreign / Outside Funding
                  </div>
                  <div className="text-[11px] text-slate-600">
                    NGO grants, Mining tycoons, or Rival Intel · Exposure {state.foreignExposure}%
                  </div>
                </div>
              </div>
              <span className="shrink-0 font-mono-tabular text-[11px] font-extrabold text-[#2563EB]">
                1 AP
              </span>
            </button>

            <button
              type="button"
              disabled={locked || ap <= 0}
              onClick={() => onAction('grassroots_fundraiser')}
              className="btn-civic flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-left shadow-xs hover:border-[#15803D] disabled:opacity-45 min-h-[48px]"
            >
              <div className="flex items-center gap-2.5">
                <ActionArtworkIcon kind="fundraiser" className="h-8 w-8 shrink-0" />
                <div>
                  <div className="text-xs font-extrabold text-[#1E293B]">
                    Grassroots Fundraiser Dinner
                  </div>
                  <div className="text-[11px] text-slate-600">
                    {state.stats.approval < 40
                      ? 'Approval < 40%: Donors dried up ($0–$220 trickle)!'
                      : 'Modest clean cash · +2% Approval · +1% Integrity'}
                  </div>
                </div>
              </div>
              <span className="shrink-0 font-mono-tabular text-[11px] font-extrabold text-[#15803D]">
                1 AP
              </span>
            </button>

            <button
              type="button"
              disabled={locked || ap <= 0 || !corpUnlocked}
              onClick={() => onAction('corporate_lobbying')}
              className="btn-civic flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-left shadow-xs hover:border-amber-500 disabled:opacity-45 min-h-[48px]"
            >
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-[#1E293B] bg-amber-100 text-[#B45309]">
                  <Landmark className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-extrabold text-[#1E293B]">
                    Corporate Lobbying Retainer
                  </div>
                  <div className="text-[11px] text-slate-600">
                    {corpUnlocked
                      ? `Up to ${formatMoney(tierCap)} · -8% Integrity · -3% Approval`
                      : 'Locked: Requires MP (Office 3+) or 52+ Influence'}
                  </div>
                </div>
              </div>
              <span className="shrink-0 font-mono-tabular text-[11px] font-extrabold text-[#15803D]">
                {corpUnlocked ? '1 AP' : 'LOCKED'}
              </span>
            </button>

            {/* Bank Loans & Underwriting */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                disabled={locked}
                onClick={onOpenBankLoan}
                className="btn-civic flex items-center justify-center gap-1.5 rounded-xl border border-blue-300 bg-blue-50 px-3 py-2.5 text-center shadow-xs hover:border-[#2563EB] disabled:opacity-45 min-h-[48px]"
              >
                <CreditCard className="h-4 w-4 text-[#2563EB]" />
                <span className="text-xs font-extrabold text-[#2563EB]">
                  Apply for Bank Loan
                </span>
              </button>

              <button
                type="button"
                disabled={locked || state.bankDebt <= 0}
                onClick={onOpenBankLoan}
                className="btn-civic flex flex-col items-center justify-center rounded-xl border border-emerald-300 bg-emerald-50 px-2 py-2 text-center hover:bg-emerald-100 disabled:opacity-40 min-h-[48px]"
              >
                <span className="text-[11px] font-extrabold text-[#15803D]">
                  Pay Loans
                </span>
                <span className="font-mono-tabular text-[10px] font-bold text-[#15803D]">
                  {formatMoney(state.bankDebt)}
                </span>
              </button>
            </div>
          </section>
        </div>
      )}

      {/* SUBTAB 2: PRIVATE BUSINESSES */}
      {activeSubTab === 'business' && (
        <div className="space-y-2.5">
          {state.auditFreezeYears > 0 && (
            <div className="rounded-2xl border border-[#DC2626] bg-rose-50 p-3 text-xs font-extrabold text-[#DC2626]">
              Tax Audit Freeze ({state.auditFreezeYears}yr): Business dividends
              are suspended by authorities!
            </div>
          )}
          {state.office >= 4 && (state.businesses.length > 0 || state.companies.length > 0) && (
            <div className="rounded-2xl border border-amber-300 bg-amber-50 p-3 text-[11px] font-bold text-[#92400E]">
              Conflict-of-Interest Risk: Owning private businesses while holding senior office adds annual Ombudsman audit scrutiny (+4 Heat/yr).
            </div>
          )}
          <BusinessEmpirePanel
            state={state}
            onUpdateState={onUpdateState}
            firmsExtraContent={
              <div className="space-y-2.5">
                <div className="rounded-2xl border border-emerald-200 bg-white p-3 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-[#15803D]">
                      Quick Side Investments (Legacy Portfolio)
                    </span>
                    <span className="font-mono-tabular text-[11px] font-extrabold text-[#15803D]">
                      {ap} AP left
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-600">
                    Salaries alone won&apos;t pay for national elections or luxury
                    upkeep. Invest in businesses for recurring dividends.
                  </p>
                </div>

                {BUSINESS_CATALOG.map((spec) => {
                  const owned = state.businesses.find((b) => b.id === spec.id);
                  const cost = owned
                    ? Math.round(spec.cost * 0.7 * owned.level)
                    : spec.cost;
                  const annualYield = owned ? spec.baseIncome * owned.level : spec.baseIncome;

                  return (
                    <div
                      key={spec.id}
                      className={`rounded-2xl border p-3 shadow-xs ${
                        owned
                          ? 'border-[#15803D]/50 bg-emerald-50/70'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <Building className="h-3.5 w-3.5 text-[#15803D]" />
                            <h3 className="text-xs font-extrabold text-[#1E293B]">
                              {spec.name}
                            </h3>
                            {owned && (
                              <span className="rounded bg-[#15803D] px-1.5 py-0 text-[10px] font-bold text-white">
                                Tier {owned.level}
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-[11px] text-slate-600">
                            {spec.description}
                          </p>
                          <div className="mt-1 font-mono-tabular text-[10px] font-bold text-[#15803D]">
                            Est. {formatMoney(annualYield)}/yr gross · 15% tax · {Math.round(spec.auditRisk * 100)}% setback/loss risk
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={locked || ap <= 0 || state.bankBalance < cost}
                          onClick={() => onBuyBusiness(spec.id)}
                          className="btn-civic shrink-0 rounded-xl border border-[#1E293B] bg-[#FACC15] px-3 py-2 text-[11px] font-extrabold text-[#1E293B] shadow-xs hover:brightness-105 disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400 min-h-[40px]"
                        >
                          {owned ? `Upgrade ${formatMoney(cost)}` : `Buy ${formatMoney(cost)}`}
                        </button>
                      </div>

                      {owned && spec.id === 'biz_tuckshop' && (
                        <div className="mt-2 grid grid-cols-2 gap-1.5 border-t border-emerald-200 pt-2">
                          <button
                            type="button"
                            disabled={locked}
                            data-testid="tuckshop-safe-btn"
                            onClick={() => {
                              const res = runTuckshopHustle(state, 'safe');
                              setHustleNotice(res.message);
                              onUpdateState(res.state);
                            }}
                            className="btn-civic rounded-lg border border-[#15803D] bg-white px-2 py-1.5 text-[9.5px] font-extrabold text-[#15803D] disabled:opacity-40"
                          >
                            Sell Snacks &amp; Airtime
                          </button>
                          <button
                            type="button"
                            disabled={locked}
                            data-testid="tuckshop-contraband-btn"
                            onClick={() => {
                              const res = runTuckshopHustle(state, 'contraband');
                              setHustleNotice(res.message);
                              onUpdateState(res.state);
                            }}
                            className="btn-civic rounded-lg border border-rose-400 bg-rose-50 px-2 py-1.5 text-[9.5px] font-extrabold text-rose-800 disabled:opacity-40"
                          >
                            Contraband Hustle (High Risk!)
                          </button>
                        </div>
                      )}

                      {owned && (spec.id === 'biz_tuckshop' || spec.id === 'biz_supermarket') && (
                        <BusinessManagerPanel
                          state={state}
                          entityId={spec.id}
                          entityName={spec.name}
                          entityKind={spec.id === 'biz_supermarket' ? 'supermarket' : 'tuckshop'}
                          onUpdateState={onUpdateState}
                          locked={locked}
                        />
                      )}
                    </div>
                  );
                })}
                {hustleNotice && (
                  <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-[10.5px] font-bold text-[#92400E]">
                    {hustleNotice}
                  </div>
                )}
              </div>
            }
          />
        </div>
      )}

      {/* SUBTAB 3: CRIME, SECRET MUTI, CORRUPTION & POLICE BRIBERY */}
      {activeSubTab === 'crime' && (
        <div className="space-y-2.5">
          {/* Traditional Doctor / Muti (NOT a crime — Scandal Risk) */}
          <section className="rounded-2xl border-2 border-[#EAB308] bg-amber-50/90 p-3 shadow-sm space-y-2">
            <div className="flex items-center justify-between">
              <div className="text-xs font-extrabold text-[#92400E] uppercase">
                Traditional Doctor / Sangoma (Muti)
              </div>
              <span className="rounded bg-[#FACC15] px-1.5 py-0.5 text-[9px] font-extrabold text-[#1E293B] uppercase">
                Not a Crime
              </span>
            </div>
            <p className="text-[10.5px] text-amber-900">
              Seek election charms, rival silencing, coup shields, or tender luck. Mostly a scam (70–80%) with severe Chronicle &amp; WhatsApp exposure scandal risk.
            </p>
            <button
              type="button"
              disabled={locked}
              onClick={onOpenMutiDoctor}
              className="btn-civic w-full rounded-xl border border-[#1E293B] bg-[#FACC15] py-2 text-xs font-extrabold text-[#1E293B] hover:brightness-105 disabled:opacity-40"
            >
              Visit Traditional Doctor / Sangoma
            </button>
          </section>

          <div className="rounded-2xl border border-rose-300 bg-rose-50/70 p-3 shadow-sm space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-rose-800">
                <Flame className="h-4 w-4 text-rose-600" />
                <span>Police Investigation Heat</span>
              </div>
              <span className="font-mono-tabular text-xs font-extrabold text-rose-800">
                {state.crimeHeat}% / 65% Raid
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-white ring-1 ring-rose-200">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  state.crimeHeat >= 55 ? 'bg-rose-600' : 'bg-amber-500'
                }`}
                style={{ width: `${state.crimeHeat}%` }}
              />
            </div>
            <button
              type="button"
              disabled={
                locked ||
                ap <= 0 ||
                state.crimeHeat <= 0 ||
                state.bankBalance < policeBribeCost
              }
              onClick={() => onAction('bribe_police')}
              className="btn-civic flex w-full items-center justify-between gap-3 rounded-xl border border-[#1E293B] bg-[#FACC15] px-3 py-2 text-left hover:brightness-105 disabled:opacity-40 min-h-[44px]"
            >
              <div>
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#1E293B]">
                  <Siren className="h-3.5 w-3.5" />
                  <span>Bribe Police Commissioners</span>
                </div>
                <div className="text-[11px] text-[#1E293B]/80">
                  Costs {formatMoney(policeBribeCost)} · Cuts Heat -48% · Buries files
                </div>
              </div>
              <span className="shrink-0 font-mono-tabular text-[11px] font-extrabold text-[#1E293B]">
                1 AP
              </span>
            </button>
          </div>

          {/* Underworld Operations (Get Away vs. Caught & Criminal Record) */}
          {state.criminalRecord.length > 0 && (
            <div className="rounded-xl border-2 border-rose-400 bg-rose-50 px-3 py-2 text-[11px] font-extrabold text-rose-800">
              Criminal Record: {state.criminalRecord.join(' · ')}
            </div>
          )}

          <div className="space-y-1.5">
            <h3 className="text-[11px] font-extrabold text-rose-800 uppercase px-0.5">
              Underworld &amp; Crime Path (Risk / Reward)
            </h3>
            {CRIME_CATALOG.map((c) => {
              const meetsTier = state.office >= c.minOffice;
              return (
                <button
                  key={c.id}
                  type="button"
                  disabled={locked || ap <= 0 || !meetsTier}
                  onClick={() => onCommitCrime(c.id)}
                  className="btn-civic flex w-full items-center justify-between gap-2 rounded-2xl border border-rose-200 bg-white px-3 py-2 text-left shadow-xs hover:border-rose-500 disabled:opacity-45"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-extrabold text-[#1E293B]">
                      {c.name}
                    </div>
                    <div className="text-[10px] text-slate-600">
                      {formatMoney(c.payoutMin)}–{formatMoney(c.payoutMax)} · {Math.round(c.caughtChance * 100)}% caught risk · +{c.heatGain} Heat
                    </div>
                  </div>
                  <span className="shrink-0 font-mono-tabular text-[10px] font-extrabold text-rose-700">
                    {meetsTier ? '1 AP' : `Off ${c.minOffice}+`}
                  </span>
                </button>
              );
            })}
          </div>

          {[
            {
              id: 'crime_ghost_workers' as ActionId,
              title: 'Ghost-Worker Payroll Scam',
              sub: `Up to ${formatMoney(Math.round(tierCap * 0.72))} · +16 Heat · -9% Integrity`,
              disabled: false,
            },
            {
              id: 'crime_smuggling' as ActionId,
              title: 'Border Customs Smuggling Syndicate',
              sub: `Up to ${formatMoney(tierCap)} · +24 Heat · -13% Integrity`,
              disabled: false,
            },
            {
              id: 'crime_land_grab' as ActionId,
              title: 'Public Land Grab & Zoning Bribes',
              sub: `Req: Ward+ · Up to ${formatMoney(tierCap)} · +26 Heat · -5% Appr`,
              disabled: state.office < 2,
            },
          ].map((c) => (
            <button
              key={c.id}
              type="button"
              disabled={locked || ap <= 0 || c.disabled}
              onClick={() => onAction(c.id)}
              className="btn-civic flex w-full items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-white px-3 py-2.5 text-left shadow-xs hover:border-rose-500 disabled:opacity-45 min-h-[48px]"
            >
              <div className="flex items-center gap-2.5">
                <ActionArtworkIcon kind="scandal" className="h-8 w-8 shrink-0" />
                <div>
                  <div className="text-xs font-extrabold text-[#1E293B]">
                    {c.title}
                  </div>
                  <div className="text-[11px] text-slate-600">{c.sub}</div>
                </div>
              </div>
              <span className="shrink-0 font-mono-tabular text-[11px] font-extrabold text-rose-700">
                1 AP
              </span>
            </button>
          ))}

          {state.route === 'ruling' && (
            <button
              type="button"
              disabled={locked || ap <= 0 || state.office < 1}
              onClick={() => onAction('tender_kickback')}
              className="btn-civic flex w-full items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-left shadow-xs hover:border-[#EAB308] disabled:opacity-45 min-h-[48px]"
            >
              <div className="flex items-center gap-2.5">
                <Banknote className="h-5 w-5 text-[#B45309] shrink-0" />
                <div>
                  <div className="text-xs font-extrabold text-[#1E293B]">
                    State Tender Kickbacks (Ruling Perk)
                  </div>
                  <div className="text-[11px] text-slate-700">
                    Req: VDC+ · Huge cash · +20 Heat · Audit sting risk
                  </div>
                </div>
              </div>
              <span className="shrink-0 font-mono-tabular text-[11px] font-extrabold text-[#B45309]">
                1 AP
              </span>
            </button>
          )}

          <button
            type="button"
            disabled={locked || ap <= 0 || state.bankBalance < bribeCost}
            onClick={() => onAction('bribe_officials')}
            className="btn-civic flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-left shadow-xs hover:border-rose-500 disabled:opacity-45 min-h-[48px]"
          >
            <div>
              <div className="text-xs font-extrabold text-[#1E293B]">
                Bribe Party Brokers & Kingmakers
              </div>
              <div className="text-[11px] text-slate-600">
                Costs {formatMoney(bribeCost)} · +12% Loyalty · +14 Heat
              </div>
            </div>
            <span className="shrink-0 font-mono-tabular text-[11px] font-extrabold text-rose-700">
              1 AP
            </span>
          </button>

          {/* Underground Rebel HQ Launcher (Deep Crimson #DC2626) */}
          <div className="rounded-2xl border-2 border-[#DC2626] bg-rose-50/80 p-3 shadow-sm space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#DC2626] uppercase">
                <Crosshair className="h-4 w-4" />
                <span>Armed Insurgency / Rebel HQ</span>
              </div>
              {state.rebel.active && (
                <span className="rounded bg-[#DC2626] px-1.5 py-0.5 font-mono-tabular text-[10px] font-extrabold text-white">
                  {state.rebel.strength}% Str
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-700">
              {rebelUnlocked
                ? 'Recruit bush cells, smuggle arms, sabotage state rails, or launch an armed takeover.'
                : 'Unlocks as Opposition/Independent Ward Councillor+ (Office 2+) or under a One-Party State.'}
            </p>
            <button
              type="button"
              disabled={!rebelUnlocked}
              onClick={onOpenRebelHQ}
              className="btn-civic flex w-full items-center justify-center gap-2 rounded-xl border border-[#DC2626] bg-[#DC2626] py-2.5 text-xs font-extrabold text-white hover:brightness-110 disabled:bg-slate-200 disabled:border-slate-300 disabled:text-slate-500 min-h-[44px]"
            >
              <Crosshair className="h-4 w-4" />
              <span>Open Underground Rebel HQ</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
