import React, { useState } from 'react';
import {
  Award,
  CheckCircle2,
  ClipboardList,
  Compass,
  Lock,
  MessageCircle,
  Shield,
  ShieldAlert,
  Sparkles,
  Star,
} from 'lucide-react';
import {
  FORCE_BADGE_SPECS,
  MILITARY_OPERATIONS,
  MILITARY_RANKS,
  computeForceBoardScore,
  enrollInForceSpecialistCourse,
  formatPlayerDisplayName,
  getActiveRetiredRank,
  getCourseEligibility,
  getCoursesForBranch,
  getEnlistmentEntrySpec,
  getForcePromotionProgress,
  hasBlockingCriminalRecord,
  hasUniversityDegree,
  performMilitaryOperation,
  performWorkAction,
  resignFromJob,
  retireForceWithHonour,
  startDialogueSession,
} from '../game/engine';
import { FORCE_OPS_CAP_PER_HALF } from '../game/forceCareers';
import type { GameState } from '../types/game';
import {
  ForceRankInsigniaBadge,
  ForceSpecialistBadgeIcon,
  ForceUniformAvatar,
} from './GameArtwork';

function fmtPula(amount: number): string {
  return `P${Math.round(amount).toLocaleString('en-US')}`;
}

interface MilitaryTabProps {
  state: GameState;
  onUpdateState: (next: GameState) => void;
  onGoToVacancies: () => void;
  onGoToPolitics: () => void;
}

export const MilitaryTab: React.FC<MilitaryTabProps> = ({
  state,
  onUpdateState,
  onGoToVacancies,
  onGoToPolitics,
}) => {
  const [notice, setNotice] = useState<{
    tone: 'emerald' | 'amber' | 'rose';
    text: string;
  } | null>(null);

  const fc = state.forceCareer;
  const isServingMilitary = Boolean(fc?.active && fc.branch === 'military');
  const isLocked = state.inPrisonYears > 0;
  const hasDeg = hasUniversityDegree(state);
  const hasCrimeBlock = hasBlockingCriminalRecord(state);
  const entrySpec = getEnlistmentEntrySpec('military', hasDeg);

  if (!isServingMilitary) {
    return (
      <div className="space-y-3 p-3" data-testid="military-preview-card">
        <section className="rounded-2xl border-2 border-[#3F6212]/35 bg-gradient-to-br from-[#FAFAF9] via-white to-lime-50/70 p-3.5 shadow-xs space-y-3">
          <div className="flex items-start gap-3">
            <ForceUniformAvatar
              branch="military"
              rankIndex={entrySpec.index}
              seed={state.playerName}
              gender={state.playerGender}
              age={state.age}
              mood="stern"
              size={64}
              className="shrink-0"
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded bg-[#3F6212] px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-[#FACC15]">
                  Botswana Defence Force
                </span>
                {fc?.branch === 'police' && fc.active && (
                  <span className="rounded bg-[#1E3A8A] px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-white">
                    Currently Police: {fc.rankTitle}
                  </span>
                )}
                {getActiveRetiredRank(state) && (
                  <span className="rounded bg-[#FACC15] px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-[#1E293B]">
                    {formatPlayerDisplayName(state)}
                  </span>
                )}
                {fc?.courtMartialed && (
                  <span className="rounded bg-rose-700 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-white">
                    Court Martialed
                  </span>
                )}
              </div>
              <h2 className="mt-1 text-sm font-black text-[#1E293B]">
                BDF Military Command Center
              </h2>
              <p className="text-[11px] font-medium text-slate-600 leading-snug">
                Serve Botswana from enlisted Private or fast-track as a Commissioned Officer up to{' '}
                <strong>Defence Force Commander</strong>, lead tactical operations, and retire into
                national politics with unmatched prestige.
              </p>
            </div>
          </div>

          {/* Entry Track & Clean Record Gate */}
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="rounded-xl border border-[#3F6212]/25 bg-white p-2.5 space-y-1">
              <div className="text-[9.5px] font-extrabold uppercase text-[#3F6212]">
                Your Enlistment Track
              </div>
              <div className="text-xs font-black text-[#1E293B]">
                {hasDeg
                  ? `Commissioned Officer: ${entrySpec.title}`
                  : `Non-Commissioned Enlisted: ${entrySpec.title}`}
              </div>
              <div className="text-[10px] font-semibold text-slate-600">
                Starting Pay:{' '}
                <strong className="text-[#15803D]">{fmtPula(entrySpec.salary)}/yr</strong>{' '}
                ({fmtPula(Math.round(entrySpec.salary / 12))}/mo)
              </div>
              <div className="text-[9.5px] text-slate-500">
                {hasDeg
                  ? 'University degree detected — skips all 7 enlisted ranks straight into officer command.'
                  : 'Earn any University Degree later to fast-track straight into Officer ranks.'}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-2.5 space-y-1">
              <div className="text-[9.5px] font-extrabold uppercase text-slate-600">
                Clean Service Gate
              </div>
              <div
                className={`text-xs font-black ${
                  hasCrimeBlock ? 'text-rose-700' : 'text-[#15803D]'
                }`}
              >
                {hasCrimeBlock
                  ? 'Blocked: Active Criminal Record'
                  : 'Verified Clean Criminal Record'}
              </div>
              <p className="text-[9.5px] text-slate-600">
                {hasCrimeBlock
                  ? 'Criminal convictions disqualify candidates from joining the Police Service or Botswana Defence Force.'
                  : 'Zero convictions on file. Eligible to apply inside Life → Vacancies.'}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-2.5 space-y-1">
            <div className="text-[9.5px] font-extrabold uppercase text-[#15803D]">
              17-Rank BDF Progression Ladder
            </div>
            <div className="flex flex-wrap gap-1">
              {MILITARY_RANKS.map((r) => (
                <span
                  key={r.index}
                  className={`rounded px-1.5 py-0.5 text-[8.5px] font-bold ${
                    r.index === entrySpec.index
                      ? 'bg-[#3F6212] text-[#FACC15]'
                      : r.track === 'commissioned'
                      ? 'border border-amber-300 bg-amber-50 text-[#92400E]'
                      : 'border border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  {r.index + 1}. {r.title}
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              data-testid="military-go-vacancies-btn"
              onClick={onGoToVacancies}
              className="btn-civic flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#1E293B] bg-[#FACC15] px-3 py-2 text-xs font-extrabold text-[#1E293B] hover:brightness-105"
            >
              <Shield className="h-4 w-4" />
              <span>Enlist at Vacancies</span>
            </button>
            {fc?.retiredWithHonor && (
              <button
                type="button"
                onClick={onGoToPolitics}
                className="btn-civic inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#15803D] bg-[#15803D] px-3 py-2 text-xs font-extrabold text-white hover:bg-[#166534]"
              >
                <Sparkles className="h-4 w-4" />
                <span>Party HQ &amp; Elections</span>
              </button>
            )}
          </div>
        </section>

        {fc && (fc.medals.length > 0 || (fc.earnedBadges?.length ?? 0) > 0 || fc.serviceLog.length > 0) && (
          <section className="rounded-2xl border border-slate-200 bg-white p-3 space-y-2">
            <h3 className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase text-[#1E293B]">
              <Award className="h-3.5 w-3.5 text-[#15803D]" />
              <span>
                Past Uniformed Service Record ({fc.medals.length} Medals
                {(fc.earnedBadges?.length ?? 0) > 0 ? ` · ${fc.earnedBadges!.length} Wings/Badges` : ''})
              </span>
            </h3>
            {fc.medals.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {fc.medals.map((m) => (
                  <span
                    key={m.id}
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2 py-1 text-[9.5px] font-extrabold text-[#92400E]"
                  >
                    <Star className="h-3 w-3 text-amber-600" />
                    {m.name} ({m.awardedYear})
                  </span>
                ))}
              </div>
            )}
            {(fc.earnedBadges?.length ?? 0) > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {fc.earnedBadges!.map((badgeId) => {
                  const spec = FORCE_BADGE_SPECS[badgeId];
                  if (!spec) return null;
                  return (
                    <span
                      key={badgeId}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#15803D]/35 bg-emerald-50 px-2 py-1 text-[9.5px] font-extrabold text-[#15803D]"
                    >
                      <Award className="h-3 w-3" />
                      {spec.name}
                    </span>
                  );
                })}
              </div>
            )}
            <div className="space-y-1">
              {fc.serviceLog.slice(0, 5).map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-lg border border-slate-100 bg-[#FAFAF9] px-2.5 py-1.5 text-[10px]"
                >
                  <div className="font-extrabold text-[#1E293B]">
                    {entry.year} · {entry.headline}
                  </div>
                  <div className="text-slate-600">{entry.detail}</div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  // ACTIVE BDF MILITARY COMMAND CENTER
  const career = fc!;
  const progress = getForcePromotionProgress(state);
  const annualPay = state.job?.salary ?? MILITARY_RANKS[career.rankIndex].salary;
  const monthlyPay = Math.round(annualPay / 12);
  const stress = state.stress ?? 10;

  return (
    <div className="space-y-3 p-3" data-testid="military-command-center">
      {notice && (
        <div
          data-testid="military-notice-banner"
          className={`rounded-xl border px-3 py-2 text-[11px] font-bold ${
            notice.tone === 'emerald'
              ? 'border-emerald-300 bg-emerald-50 text-[#15803D]'
              : notice.tone === 'rose'
              ? 'border-rose-300 bg-rose-50 text-rose-800'
              : 'border-amber-300 bg-amber-50 text-[#92400E]'
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Top Command Card */}
      <section
        data-testid="military-command-card"
        className="rounded-2xl border-2 border-[#3F6212]/45 bg-gradient-to-br from-lime-50/70 via-white to-[#FAFAF9] p-3.5 shadow-xs space-y-3"
      >
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <ForceUniformAvatar
              branch="military"
              rankIndex={career.rankIndex}
              earnedBadges={career.earnedBadges}
              seed={state.playerName}
              gender={state.playerGender}
              age={state.age}
              mood={stress >= 75 ? 'worried' : career.discipline >= 75 ? 'stern' : 'neutral'}
              size={72}
              className="shrink-0"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1">
                <span className="rounded bg-[#3F6212] px-1.5 py-0.5 text-[8.5px] font-extrabold uppercase text-[#FACC15]">
                  BDF Active Duty
                </span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[8.5px] font-extrabold uppercase ${
                    career.track === 'commissioned'
                      ? 'bg-[#FACC15] text-[#1E293B]'
                      : 'bg-slate-800 text-white'
                  }`}
                >
                  {career.track === 'commissioned' ? 'Commissioned Officer' : 'Non-Commissioned'}
                </span>
              </div>
              <h2 className="mt-1 truncate text-sm font-black text-[#1E293B]">
                {career.rankTitle}
              </h2>
              <div className="font-mono-tabular text-[10.5px] font-extrabold text-[#15803D]">
                {fmtPula(monthlyPay)}/mo · {fmtPula(annualPay)}/yr
              </div>
              <div className="text-[9.5px] font-semibold text-slate-600">
                Service: {career.yearsServed} yr(s) · Rank Tenure: {career.yearsInRank} yr(s) ·
                Commendations: {career.commendations}
              </div>
              {(career.earnedBadges?.length ?? 0) > 0 && (
                <div
                  data-testid="military-avatar-badges"
                  className="mt-1 flex flex-wrap items-center gap-1"
                >
                  {(career.earnedBadges ?? []).map((bId) => {
                    const spec = FORCE_BADGE_SPECS[bId];
                    return (
                      <span
                        key={bId}
                        className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[8.5px] font-extrabold text-[#92400E]"
                      >
                        <ForceSpecialistBadgeIcon badgeId={bId} className="h-3.5 w-3.5 shrink-0" />
                        <span>{spec?.shortLabel ?? bId}</span>
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <ForceRankInsigniaBadge
            branch="military"
            rankIndex={career.rankIndex}
            className="h-11 w-11 shrink-0"
          />
        </div>

        {/* Readiness / Discipline / Stress Bars */}
        <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-200 bg-white p-2.5">
          <div>
            <div className="flex justify-between text-[9.5px] font-bold">
              <span className="text-slate-600">Readiness</span>
              <span className="font-mono-tabular text-[#15803D]">{career.readiness}%</span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-[#15803D]"
                style={{ width: `${career.readiness}%` }}
              />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-[9.5px] font-bold">
              <span className="text-slate-600">Discipline</span>
              <span className="font-mono-tabular text-[#3F6212]">{career.discipline}%</span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-[#3F6212]"
                style={{ width: `${career.discipline}%` }}
              />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-[9.5px] font-bold">
              <span className="text-slate-600">Stress</span>
              <span
                className={`font-mono-tabular ${
                  stress >= 75 ? 'text-rose-600' : 'text-amber-700'
                }`}
              >
                {stress}%
              </span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full ${
                  stress >= 75 ? 'bg-rose-600' : 'bg-[#FACC15]'
                }`}
                style={{ width: `${stress}%` }}
              />
            </div>
          </div>
        </div>

        {/* Promotion Bar & Steep Selection Checklist */}
        {progress && (
          <div className="rounded-xl border border-emerald-200 bg-white p-2.5 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] font-extrabold text-[#1E293B]">
              <span>
                {progress.isTopRank
                  ? 'Supreme BDF Command Achieved'
                  : `Promotion Target: ${progress.nextRankTitle} (${career.rankIndex + 2}/${MILITARY_RANKS.length})`}
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  data-testid="military-ops-cap-badge"
                  className="rounded bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-[8.5px] font-extrabold text-[#15803D]"
                >
                  Counted Ops This Half: {career.countedOpsThisHalf ?? 0} / {FORCE_OPS_CAP_PER_HALF}
                </span>
                {progress.requirements && (
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[8.5px] font-extrabold text-slate-700">
                    {progress.requirements.tierLabel}
                    {progress.requirements.boardCompetitive
                      ? ` · Base Board Odds ${progress.requirements.baseBoardPassPct}%`
                      : ''}
                  </span>
                )}
                <span className="font-mono-tabular text-[#15803D]">{progress.progressPct}%</span>
              </div>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-[#3F6212] transition-all"
                style={{ width: `${progress.progressPct}%` }}
              />
            </div>
            {!progress.isTopRank && progress.checklist.length > 0 && (
              <div
                data-testid="military-promotion-checklist"
                className="grid grid-cols-1 gap-1 pt-0.5 sm:grid-cols-2"
              >
                {progress.checklist.map((item) => {
                  const isRedLock =
                    !item.met &&
                    (item.label.includes('Clean Record') ||
                      item.detail.includes('Frozen') ||
                      item.detail.includes('cooldown'));
                  return (
                    <div
                      key={item.label}
                      className={`flex items-center justify-between gap-1.5 rounded-lg border px-2 py-1 text-[8.5px] font-bold ${
                        item.met
                          ? 'border-emerald-300 bg-emerald-50 text-[#15803D]'
                          : isRedLock
                          ? 'border-rose-300 bg-rose-50 text-rose-700'
                          : 'border-slate-200 bg-[#FAFAF9] text-slate-600'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1 min-w-0 truncate">
                        {item.met ? (
                          <CheckCircle2 className="h-3 w-3 shrink-0 text-[#15803D]" />
                        ) : (
                          <Lock
                            className={`h-3 w-3 shrink-0 ${
                              isRedLock ? 'text-rose-600' : 'text-slate-400'
                            }`}
                          />
                        )}
                        <span className="truncate">{item.label}</span>
                      </span>
                      <span className="font-mono-tabular shrink-0 text-[8px]">{item.detail}</span>
                    </div>
                  );
                })}
              </div>
            )}
            {career.boardCooldownUntilYear && career.boardCooldownUntilYear > state.year && (
              <div className="rounded-lg border border-rose-300 bg-rose-50 px-2 py-1 text-[9px] font-extrabold text-rose-700">
                Board Cooldown Active — re-sit Promotion Board in {career.boardCooldownUntilYear}.
              </div>
            )}
            {career.lastPromotionBoardNote && (
              <div
                data-testid="military-board-note"
                className={`rounded-lg border px-2 py-1 text-[9px] font-bold ${
                  career.lastPromotionBoardNote.includes('PASSED OVER')
                    ? 'border-amber-300 bg-amber-50 text-[#92400E]'
                    : 'border-emerald-200 bg-emerald-50 text-[#15803D]'
                }`}
              >
                {career.lastPromotionBoardNote}
              </div>
            )}
            {!progress.isTopRank && progress.blockedReason && (
              <div className="text-[9.5px] font-semibold text-slate-600">
                Requirements: {progress.blockedReason}
              </div>
            )}
            {!progress.isTopRank && (
              <button
                type="button"
                data-testid="military-promote-btn"
                disabled={isLocked || state.actionPoints <= 0 || !progress.canPromoteNow}
                onClick={() => {
                  const res = performWorkAction(state, 'ask_raise');
                  setNotice({
                    tone: res.message.includes('Promoted') || res.message.includes('COMMAND') ? 'emerald' : 'amber',
                    text: res.message,
                  });
                  onUpdateState(res.state);
                }}
                className="btn-civic w-full rounded-xl border border-[#1E293B] bg-[#FACC15] py-1.5 text-[10.5px] font-extrabold text-[#1E293B] hover:brightness-105 disabled:opacity-40"
              >
                {progress.canPromoteNow
                  ? progress.requirements?.boardCompetitive
                    ? `Appear Before Selection Board for ${progress.nextRankTitle} (1 AP)`
                    : `Accept Promotion to ${progress.nextRankTitle} (1 AP)`
                  : `Promotion Review Locked (${progress.progressPct}%)`}
              </button>
            )}
          </div>
        )}
      </section>

      {/* BDF Specialist Academy Courses */}
      <section
        data-testid="military-academy-section"
        className="rounded-2xl border border-[#3F6212]/35 bg-white p-3 space-y-2 shadow-2xs"
      >
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase text-[#3F6212]">
            <Award className="h-3.5 w-3.5" />
            <span>BDF Specialist Academy &amp; Wings</span>
          </h3>
          <span className="text-[9.5px] font-bold text-slate-500">
            {(career.completedCourses ?? []).length}/5 Earned
          </span>
        </div>
        <div className="space-y-1.5">
          {getCoursesForBranch('military').map((course) => {
            const elig = getCourseEligibility(state, course.id);
            const activeTraining = career.activeCourseTraining;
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
                data-testid={`academy-course-${course.id}`}
                className={`rounded-xl border p-2.5 space-y-1.5 ${
                  elig.completed
                    ? 'border-emerald-300 bg-emerald-50/60'
                    : elig.isCurrentlyEnrolled
                    ? 'border-[#FACC15] bg-amber-50/60'
                    : 'border-slate-200 bg-[#FAFAF9]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2 min-w-0">
                    <ForceSpecialistBadgeIcon
                      badgeId={course.badgeId}
                      className="h-7 w-7 shrink-0 mt-0.5"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="text-[11px] font-black text-[#1E293B]">
                          {course.title}
                        </span>
                        {course.requiredForSeniorCommand && (
                          <span className="rounded bg-[#FACC15] px-1 py-0 text-[8px] font-extrabold uppercase text-[#1E293B]">
                            Required Col+
                          </span>
                        )}
                        <span className="rounded bg-slate-200/80 px-1 py-0 text-[8px] font-extrabold text-slate-700">
                          {course.durationHalves * 6} mo ({course.durationHalves} turns)
                        </span>
                        {elig.cooldownUntilYear && (
                          <span className="rounded bg-rose-100 px-1 py-0 text-[8px] font-extrabold text-rose-700">
                            Reapply {elig.cooldownUntilYear}
                          </span>
                        )}
                      </div>
                      <div className="text-[9.5px] font-bold text-[#15803D]">
                        {course.perkSummary}
                      </div>
                      <div className="text-[9px] text-slate-600">{course.description}</div>
                      {!elig.completed && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {elig.checklist.map((chk) => (
                            <span
                              key={chk.label}
                              className={`inline-flex items-center gap-0.5 rounded border px-1 py-0 text-[8px] font-bold ${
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
                          <span className="rounded border border-amber-200 bg-amber-50 px-1 py-0 text-[8px] font-bold text-[#92400E]">
                            +{course.stressCost} Stress · {course.examRequiredCorrect}/3 Exam
                          </span>
                        </div>
                      )}
                      {elig.isCurrentlyEnrolled && activeTraining && (
                        <div className="mt-1.5 space-y-1">
                          <div className="flex justify-between text-[8.5px] font-extrabold text-[#92400E]">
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
                  <div className="shrink-0 text-right">
                    <div className="font-mono-tabular text-[10px] font-extrabold text-[#1E293B]">
                      {fmtPula(course.cost)}
                    </div>
                    {elig.completed ? (
                      <span className="mt-1 inline-flex items-center gap-0.5 rounded-lg bg-[#15803D] px-2 py-0.5 text-[9px] font-extrabold text-white">
                        <CheckCircle2 className="h-2.5 w-2.5" />
                        Earned
                      </span>
                    ) : elig.isCurrentlyEnrolled ? (
                      <span className="mt-1 inline-flex items-center gap-0.5 rounded-lg bg-[#FACC15] px-2 py-0.5 text-[9px] font-extrabold text-[#1E293B]">
                        Enrolled
                      </span>
                    ) : (
                      <button
                        type="button"
                        data-testid={`enroll-course-${course.id}`}
                        disabled={!elig.canEnroll}
                        title={elig.blockedReason ?? undefined}
                        onClick={() => {
                          const res = enrollInForceSpecialistCourse(state, course.id);
                          setNotice({
                            tone: res.ok ? 'emerald' : 'amber',
                            text: res.message,
                          });
                          if (res.ok) onUpdateState(res.state);
                        }}
                        className="btn-civic mt-1 rounded-lg border border-[#3F6212] bg-[#3F6212] px-2 py-1 text-[9px] font-extrabold text-white hover:brightness-110 disabled:opacity-40"
                      >
                        Enroll ({course.apCost} AP)
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Military Operations */}
      <section className="space-y-2" data-testid="military-ops-list">
        <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
          <h3 className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase text-[#1E293B]">
            <Compass className="h-3.5 w-3.5 text-[#3F6212]" />
            <span>Field Missions &amp; Command Operations (0 AP)</span>
          </h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="military-give-orders-btn"
              disabled={isLocked}
              onClick={() => {
                const res = startDialogueSession(state, {
                  channel: 'in_person',
                  goal: 'give_orders',
                  targetId: 'bdf_platoon_nco',
                  targetKind: 'subordinate',
                });
                if (res.ok) onUpdateState(res.state);
              }}
              className="btn-civic inline-flex items-center gap-1 rounded-lg border border-[#3F6212] bg-[#3F6212] px-2 py-1 text-[9.5px] font-extrabold text-white hover:brightness-110 disabled:opacity-40"
            >
              <MessageCircle className="h-3 w-3" />
              <span>Brief Squad / Give Orders</span>
            </button>
            <span className="text-[9.5px] font-bold text-slate-500">
              Resets Each Half-Year
            </span>
          </div>
        </div>

        <div className="space-y-2">
          {MILITARY_OPERATIONS.map((op) => {
            const hasReqBadge =
              !op.requiredBadge || (career.earnedBadges ?? []).includes(op.requiredBadge);
            const unlocked = career.rankIndex >= op.minRankIndex && hasReqBadge;
            const opKey = `${op.id}:${state.year}:${state.halfYear ?? 0}`;
            const doneThisHalf = (career.operationsDoneThisHalf ?? []).includes(opKey);
            const isBudgetOp = op.id === 'defence_budget';

            return (
              <div
                key={op.id}
                data-testid={`mil-op-card-${op.id}`}
                className={`rounded-2xl border p-3 space-y-2 ${
                  unlocked
                    ? 'border-[#3F6212]/35 bg-white shadow-2xs'
                    : 'border-slate-200 bg-[#FAFAF9] opacity-80'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-black text-[#1E293B]">{op.title}</span>
                      <span
                        className={`rounded px-1.5 py-0 text-[8.5px] font-extrabold uppercase ${
                          unlocked
                            ? 'bg-lime-100 text-[#3F6212]'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {op.minRankLabel}
                      </span>
                      {doneThisHalf && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-emerald-100 px-1.5 py-0 text-[8.5px] font-extrabold text-[#15803D]">
                          <CheckCircle2 className="h-2.5 w-2.5" />
                          Done
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[10px] text-slate-600 leading-snug">
                      {op.summary}
                    </p>
                    <div className="mt-1 text-[9.5px] font-bold text-slate-500">
                      Reward: {op.rewardHint} · +{op.stressCost} Stress
                    </div>
                  </div>
                </div>

                {!unlocked ? (
                  <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-[9.5px] font-bold text-slate-500">
                    <Lock className="h-3 w-3" />
                    <span>
                      {op.requiredBadge && !(career.earnedBadges ?? []).includes(op.requiredBadge)
                        ? `Requires ${op.requiredBadgeLabel ?? op.requiredBadge} from BDF Academy`
                        : `Unlocks at ${op.minRankLabel}`}
                    </span>
                  </div>
                ) : isBudgetOp ? (
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      data-testid="mil-op-defence_budget-clean"
                      disabled={isLocked || doneThisHalf}
                      onClick={() => {
                        const res = performMilitaryOperation(state, 'defence_budget', 'clean_audit');
                        setNotice({ tone: res.ok ? 'emerald' : 'amber', text: res.message });
                        if (res.ok) onUpdateState(res.state);
                      }}
                      className="btn-civic rounded-xl border border-[#15803D] bg-[#15803D] px-2.5 py-1.5 text-[10px] font-extrabold text-white hover:bg-[#166534] disabled:opacity-40"
                    >
                      Sign Clean Audit
                    </button>
                    <button
                      type="button"
                      data-testid="mil-op-defence_budget-skim"
                      disabled={isLocked || doneThisHalf}
                      onClick={() => {
                        const res = performMilitaryOperation(state, 'defence_budget', 'skim_funds');
                        setNotice({
                          tone: res.courtMartialed ? 'rose' : 'amber',
                          text: res.message,
                        });
                        if (res.ok) onUpdateState(res.state);
                      }}
                      className="btn-civic rounded-xl border border-rose-300 bg-rose-50 px-2.5 py-1.5 text-[10px] font-extrabold text-rose-700 hover:bg-rose-100 disabled:opacity-40"
                    >
                      Skim Funds (Court Martial Risk)
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    data-testid={`mil-op-${op.id}`}
                    disabled={isLocked || doneThisHalf}
                    onClick={() => {
                      const res = performMilitaryOperation(state, op.id);
                      setNotice({
                        tone: res.ok ? 'emerald' : 'amber',
                        text: res.message,
                      });
                      if (res.ok) onUpdateState(res.state);
                    }}
                    className="btn-civic w-full rounded-xl border border-[#3F6212] bg-[#3F6212] px-3 py-1.5 text-[10.5px] font-extrabold text-white hover:brightness-110 disabled:opacity-40"
                  >
                    {doneThisHalf ? 'Completed This Half-Year' : `Deploy: ${op.title}`}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Senior Command & Political Crossover */}
      <section className="rounded-2xl border border-[#15803D]/30 bg-white p-3 space-y-2">
        <h3 className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase text-[#15803D]">
          <ShieldAlert className="h-3.5 w-3.5" />
          <span>Retirement &amp; Political Crossover</span>
        </h3>
        <p className="text-[10px] text-slate-600">
          Retire with full military honours to receive a lump-sum pension gratuity, Influence,
          Approval, and Followers to launch a political career.
        </p>
        {hasCrimeBlock && (
          <div className="rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1.5 text-[9.5px] font-bold text-rose-700">
            Active criminal conviction blocks Honourable Retirement.
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            data-testid="military-retire-honour-btn"
            disabled={isLocked || hasCrimeBlock}
            onClick={() => {
              const res = retireForceWithHonour(state);
              setNotice({ tone: res.ok ? 'emerald' : 'rose', text: res.message });
              if (res.ok) onUpdateState(res.state);
            }}
            className="btn-civic flex-1 rounded-xl border border-[#1E293B] bg-[#FACC15] px-3 py-2 text-[10.5px] font-extrabold text-[#1E293B] hover:brightness-105 disabled:opacity-40"
          >
            Retire With Honour (Enter Politics)
          </button>
          <button
            type="button"
            disabled={isLocked}
            onClick={() => {
              setNotice({ tone: 'amber', text: `Resigned commission as ${career.rankTitle}.` });
              onUpdateState(resignFromJob(state, state.enteredPolitics));
            }}
            className="btn-civic rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-[10.5px] font-extrabold text-rose-700 hover:bg-rose-100 disabled:opacity-40"
          >
            Resign
          </button>
        </div>
      </section>

      {/* Medals, Wings & Service Log */}
      <section className="rounded-2xl border border-slate-200 bg-white p-3 space-y-2">
        <h3 className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase text-[#1E293B]">
          <ClipboardList className="h-3.5 w-3.5 text-[#15803D]" />
          <span>
            Wings, Medals &amp; Service Log ({(career.earnedBadges ?? []).length} Badges ·{' '}
            {career.medals.length} Medals)
          </span>
        </h3>
        {(career.earnedBadges?.length ?? 0) > 0 && (
          <div data-testid="military-badges-wall" className="flex flex-wrap gap-1.5">
            {(career.earnedBadges ?? []).map((bId) => {
              const bSpec = FORCE_BADGE_SPECS[bId];
              return (
                <span
                  key={bId}
                  title={bSpec?.description}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#3F6212]/35 bg-lime-50 px-2 py-1 text-[9.5px] font-extrabold text-[#3F6212]"
                >
                  <ForceSpecialistBadgeIcon badgeId={bId} className="h-4 w-4 shrink-0" />
                  <span>{bSpec?.name ?? bId}</span>
                </span>
              );
            })}
          </div>
        )}
        {career.medals.length === 0 ? (
          <p className="text-[10px] text-slate-500">
            No medals awarded yet. Complete SADC Peacekeeping, Commando Raids, 5+ years of service, or reach General Staff to earn honours.
          </p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {career.medals.map((m) => (
              <span
                key={m.id}
                title={m.description}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2 py-1 text-[9.5px] font-extrabold text-[#92400E]"
              >
                <Award className="h-3 w-3 text-amber-600" />
                {m.name} ({m.awardedYear})
              </span>
            ))}
          </div>
        )}
        <div className="space-y-1 max-h-48 overflow-y-auto thin-scroll">
          {career.serviceLog.slice(0, 8).map((entry) => (
            <div
              key={entry.id}
              className="rounded-lg border border-slate-100 bg-[#FAFAF9] px-2.5 py-1.5 text-[10px]"
            >
              <div className="font-extrabold text-[#1E293B]">
                {entry.year} · {entry.headline}
              </div>
              <div className="text-slate-600">{entry.detail}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
