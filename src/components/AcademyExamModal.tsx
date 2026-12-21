import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronRight,
  Lock,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import type { AcademyExamState, GameState } from '../types/game';
import {
  FORCE_BADGE_SPECS,
  answerAcademyExamQuestion,
  dismissAcademyExamModal,
} from '../game/engine';
import { ForceSpecialistBadgeIcon, ForceUniformAvatar } from './GameArtwork';

interface AcademyExamModalProps {
  state: GameState;
  exam: AcademyExamState;
  onUpdateState: (next: GameState) => void;
}

export const AcademyExamModal: React.FC<AcademyExamModalProps> = ({
  state,
  exam,
  onUpdateState,
}) => {
  const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(null);
  const [submittedChoiceId, setSubmittedChoiceId] = useState<string | null>(null);
  const [pendingNextState, setPendingNextState] = useState<GameState | null>(null);

  const question = exam.questions[exam.currentIndex];
  const isMilitary = exam.branch === 'military';
  const badgeSpec = FORCE_BADGE_SPECS[exam.badgeId];

  useEffect(() => {
    setSelectedChoiceId(null);
    setSubmittedChoiceId(null);
    setPendingNextState(null);
  }, [exam.currentIndex, exam.courseId]);

  const handleSubmitAnswer = () => {
    if (!selectedChoiceId || submittedChoiceId) return;
    const res = answerAcademyExamQuestion(state, selectedChoiceId);
    setSubmittedChoiceId(selectedChoiceId);
    setPendingNextState(res.state);
  };

  const handleContinue = () => {
    if (!pendingNextState) return;
    onUpdateState(pendingNextState);
  };

  const submittedChoice = question?.choices.find((c) => c.id === submittedChoiceId) ?? null;
  const correctCount = exam.answers.filter((a) => a.correct).length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Academy Selection Exam: ${exam.courseTitle}`}
      data-testid="academy-exam-modal"
      className="absolute inset-0 z-50 flex items-center justify-center bg-[#0F172A]/85 p-3"
    >
      <div className="relative max-h-[92%] w-full max-w-md overflow-y-auto rounded-3xl border-2 border-[#FACC15] bg-[#FAFAF9] text-[#1E293B] shadow-2xl thin-scroll">
        {/* Header */}
        <div
          className={`px-4 pt-4 pb-3.5 text-white ${
            isMilitary
              ? 'bg-gradient-to-br from-[#3F6212] via-[#365314] to-[#1A2E05]'
              : 'bg-gradient-to-br from-[#1E3A8A] via-[#1E40AF] to-[#0F172A]'
          }`}
        >
          <div className="flex items-start gap-3">
            <div className="relative shrink-0 rounded-2xl border-2 border-[#FACC15] bg-black/20 p-1">
              <ForceUniformAvatar
                branch={exam.branch}
                rankIndex={exam.instructorRankIndex}
                earnedBadges={[exam.badgeId]}
                seed={exam.instructorSeed}
                age={48}
                mood={exam.completed && exam.passed ? 'neutral' : 'stern'}
                size={62}
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded bg-[#FACC15] px-1.5 py-0.5 text-[8.5px] font-black uppercase text-[#1E293B]">
                  {isMilitary ? 'BDF Selection Board' : 'BPS Selection Board'}
                </span>
                {!exam.completed && (
                  <span
                    data-testid="academy-exam-progress"
                    className="rounded bg-white/15 px-1.5 py-0.5 text-[8.5px] font-extrabold text-white"
                  >
                    Question {exam.currentIndex + 1} of {exam.questions.length}
                  </span>
                )}
              </div>
              <h2 className="mt-1 text-sm font-black leading-tight text-white">
                {exam.courseTitle}
              </h2>
              <div className="mt-0.5 text-[10px] font-semibold text-white/85">
                Examiner: <strong className="text-[#FACC15]">{exam.instructorName}</strong> ·{' '}
                {exam.instructorRankTitle}
              </div>
              <div className="mt-1 text-[9.5px] font-bold text-[#FACC15]">
                Pass Requirement: {exam.requiredCorrect}/{exam.questions.length} correct
                {exam.graceApplied ? ' (Elite Discipline/Readiness grace)' : ''}
              </div>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="space-y-3 p-4">
          {!exam.completed && question ? (
            <>
              <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-1.5">
                <div className="text-[9.5px] font-extrabold uppercase tracking-wider text-slate-500">
                  Field Scenario
                </div>
                <p className="text-xs font-medium leading-relaxed text-slate-700">
                  {question.scenario}
                </p>
                <div className="pt-1 text-xs font-black text-[#1E293B]">
                  {question.prompt}
                </div>
              </div>

              <div className="space-y-1.5">
                {question.choices.map((choice, idx) => {
                  const isSelected = selectedChoiceId === choice.id;
                  const isSubmitted = Boolean(submittedChoiceId);
                  const isChosenAfterSubmit = submittedChoiceId === choice.id;
                  const letter = ['A', 'B', 'C', 'D'][idx] ?? String(idx + 1);

                  let cardClass =
                    'border-slate-200 bg-white text-[#1E293B] hover:border-[#15803D]';
                  if (!isSubmitted && isSelected) {
                    cardClass =
                      'border-2 border-[#15803D] bg-emerald-50 text-[#14532D]';
                  } else if (isSubmitted && isChosenAfterSubmit) {
                    cardClass = choice.correct
                      ? 'border-2 border-[#15803D] bg-emerald-50 text-[#14532D]'
                      : 'border-2 border-rose-600 bg-rose-50 text-rose-900';
                  } else if (isSubmitted) {
                    cardClass = 'border-slate-200 bg-slate-50 text-slate-500 opacity-75';
                  }

                  return (
                    <button
                      key={choice.id}
                      type="button"
                      disabled={isSubmitted}
                      data-testid={`academy-exam-choice-${idx}`}
                      onClick={() => setSelectedChoiceId(choice.id)}
                      className={`w-full rounded-xl border p-2.5 text-left transition ${cardClass}`}
                    >
                      <div className="flex items-start gap-2">
                        <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-slate-900 text-[9.5px] font-black text-[#FACC15]">
                          {letter}
                        </span>
                        <span className="text-[11px] font-semibold leading-snug">
                          {choice.text}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {submittedChoice && (
                <div
                  data-testid="academy-exam-feedback"
                  className={`rounded-xl border p-2.5 text-[11px] font-bold flex items-start gap-2 ${
                    submittedChoice.correct
                      ? 'border-emerald-300 bg-emerald-50 text-[#15803D]'
                      : 'border-rose-300 bg-rose-50 text-rose-800'
                  }`}
                >
                  {submittedChoice.correct ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  )}
                  <span>{submittedChoice.feedback}</span>
                </div>
              )}

              {!submittedChoice ? (
                <button
                  type="button"
                  data-testid="academy-exam-submit-btn"
                  disabled={!selectedChoiceId}
                  onClick={handleSubmitAnswer}
                  className="btn-civic w-full rounded-xl border border-[#1E293B] bg-[#FACC15] py-2 text-xs font-black text-[#1E293B] hover:brightness-105 disabled:opacity-40"
                >
                  Submit Judgment Call
                </button>
              ) : (
                <button
                  type="button"
                  data-testid="academy-exam-next-btn"
                  onClick={handleContinue}
                  className="btn-civic w-full inline-flex items-center justify-center gap-1 rounded-xl border border-[#15803D] bg-[#15803D] py-2 text-xs font-black text-white hover:bg-[#166534]"
                >
                  <span>
                    {exam.currentIndex + 1 >= exam.questions.length
                      ? 'View Selection Board Verdict'
                      : 'Next Scenario'}
                  </span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              )}
            </>
          ) : (
            /* FINAL VERDICT & INSTRUCTOR DEBRIEF */
            <div className="space-y-3" data-testid="academy-exam-result">
              <div
                className={`rounded-2xl border-2 p-3 text-center ${
                  exam.passed
                    ? 'border-[#15803D] bg-emerald-50'
                    : 'border-rose-500 bg-rose-50'
                }`}
              >
                <div className="flex justify-center">
                  {exam.passed ? (
                    <div className="inline-flex items-center gap-2 rounded-full bg-[#15803D] px-3 py-1 text-white">
                      <ForceSpecialistBadgeIcon badgeId={exam.badgeId} className="h-5 w-5" />
                      <span className="text-[11px] font-black uppercase">
                        Graduated · {badgeSpec?.name}
                      </span>
                    </div>
                  ) : (
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-rose-700 px-3 py-1 text-white">
                      <ShieldAlert className="h-4 w-4" />
                      <span className="text-[11px] font-black uppercase">
                        Washed Out ({correctCount}/{exam.questions.length})
                      </span>
                    </div>
                  )}
                </div>

                <div className="mt-2 text-sm font-black text-[#1E293B]">
                  Score: {correctCount}/{exam.questions.length} (Required {exam.requiredCorrect})
                </div>
                <p className="mt-1 text-[11px] font-semibold text-slate-700">
                  {exam.summaryMessage}
                </p>
              </div>

              {!exam.passed && exam.washoutLine && (
                <div
                  data-testid="academy-washout-bubble"
                  className="rounded-2xl border border-amber-300 bg-amber-50 p-3 flex items-start gap-2.5"
                >
                  <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                  <div className="text-[11px] leading-snug text-[#92400E]">
                    <div className="font-black uppercase text-[9.5px]">
                      {exam.instructorName}
                    </div>
                    <p className="mt-0.5 font-semibold italic">“{exam.washoutLine}”</p>
                    <div className="mt-1 text-[10px] font-extrabold text-rose-700 inline-flex items-center gap-1">
                      <Lock className="h-3 w-3" />
                      <span>
                        Tuition P{Math.round(exam.tuitionForfeited ?? 0).toLocaleString('en-US')}{' '}
                        forfeited · {exam.cooldownYears ?? 1} yr reapply cooldown
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {exam.passed && (
                <div className="rounded-xl border border-emerald-200 bg-white p-2.5 flex items-center gap-2 text-[10.5px] font-bold text-[#15803D]">
                  <Award className="h-4 w-4 shrink-0" />
                  <span>
                    {badgeSpec?.name} is now pinned to your uniformed avatar, Service Record, and
                    published in the National Chronicle.
                  </span>
                </div>
              )}

              {/* Debrief of every judgment call */}
              <div className="space-y-1.5 rounded-2xl border border-slate-200 bg-white p-2.5">
                <div className="text-[9.5px] font-extrabold uppercase tracking-wider text-slate-500">
                  Board Debrief
                </div>
                {exam.answers.map((ans, idx) => (
                  <div
                    key={ans.questionId}
                    className={`rounded-lg border px-2.5 py-2 text-[10px] ${
                      ans.correct
                        ? 'border-emerald-200 bg-emerald-50/70 text-[#14532D]'
                        : 'border-rose-200 bg-rose-50/70 text-rose-900'
                    }`}
                  >
                    <div className="flex items-center gap-1 font-black">
                      {ans.correct ? (
                        <CheckCircle2 className="h-3 w-3 shrink-0 text-[#15803D]" />
                      ) : (
                        <XCircle className="h-3 w-3 shrink-0 text-rose-700" />
                      )}
                      <span>
                        Q{idx + 1}: {ans.correct ? 'Passed' : 'Failed'}
                      </span>
                    </div>
                    <div className="mt-0.5 font-semibold text-slate-700">{ans.feedback}</div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                data-testid="academy-exam-close-btn"
                onClick={() => onUpdateState(dismissAcademyExamModal(state))}
                className="btn-civic w-full rounded-xl border border-[#1E293B] bg-[#FACC15] py-2 text-xs font-black text-[#1E293B] hover:brightness-105"
              >
                {exam.passed ? 'Accept Badge & Dismiss Board' : 'Acknowledge Washout & Return'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
