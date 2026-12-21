import React from 'react';
import type { GameState, NationalMilestoneRecord } from '../types/game';
import { Award, CheckCircle2, MessageSquareHeart, Sparkles, TrendingUp, Users } from 'lucide-react';
import { CharacterPortrait } from './GameArtwork';
import { CharacterAvatar } from './CharacterAvatar';

interface NationalMilestoneModalProps {
  state: GameState;
  milestone: NationalMilestoneRecord;
  onClose: () => void;
}

export const NationalMilestoneModal: React.FC<NationalMilestoneModalProps> = ({
  state,
  milestone,
  onClose,
}) => {
  const isExecutiveSash =
    state.office === 6 || state.office === 5 || Boolean(state.isVicePresident);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`National Milestone: ${milestone.title}`}
      data-testid="national-milestone-modal"
      className="absolute inset-0 z-50 flex items-center justify-center bg-[#0F172A]/80 p-3.5"
    >
      <div className="relative max-h-[92%] w-full max-w-sm overflow-y-auto rounded-3xl border-2 border-[#FACC15] bg-[#FAFAF9] text-[#1E293B] shadow-2xl thin-scroll">
        {/* Emerald & Gold Celebration Banner */}
        <div className="relative overflow-hidden bg-gradient-to-br from-[#15803D] via-[#166534] to-[#14532D] px-4 pt-4 pb-5 text-center text-white">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#FACC15]/70 bg-[#FACC15]/20 px-3 py-0.5 text-[9.5px] font-extrabold tracking-widest text-[#FACC15] uppercase">
            <Sparkles className="h-3 w-3" />
            <span>{milestone.kicker}</span>
            <Sparkles className="h-3 w-3" />
          </div>

          <h2 className="mt-2 font-display text-xl font-bold leading-tight text-white">
            {milestone.title}
          </h2>
          <div className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-[#FACC15] px-3 py-0.5 text-[10.5px] font-extrabold text-[#1E293B]">
            <Award className="h-3.5 w-3.5" />
            <span>{milestone.statHighlight}</span>
          </div>

          {/* Player Detailed Avatar with Presidential/Executive Sash */}
          <div className="relative mx-auto mt-3.5 inline-flex flex-col items-center">
            <div className="relative rounded-full p-1 ring-4 ring-[#FACC15] shadow-lg bg-[#14532D]">
              <CharacterPortrait
                seed={state.playerName}
                gender={state.playerGender}
                office={isExecutiveSash ? 6 : Math.max(state.office, 4) as GameState['office']}
                route="ruling"
                age={state.age}
                mood="happy"
                playerPartyId={state.playerPartyId}
                customParty={state.customParty}
                size={84}
              />
              <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-[#1E293B] bg-[#FACC15] px-2.5 py-0.5 text-[8.5px] font-black uppercase text-[#1E293B] shadow-xs">
                {milestone.officeTitle}
              </span>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="space-y-3 p-4">
          <p className="text-center text-xs font-semibold leading-relaxed text-slate-700">
            {milestone.summary}
          </p>

          {/* Concrete Rewards Grid */}
          <div className="grid grid-cols-2 gap-1.5">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 px-2.5 py-2 text-center">
              <div className="text-[9px] font-extrabold uppercase text-[#15803D]">Approval</div>
              <div className="font-mono-tabular text-sm font-black text-[#14532D]">
                +{milestone.approvalBonus}%
              </div>
            </div>
            <div className="rounded-xl border border-amber-300 bg-amber-50/90 px-2.5 py-2 text-center">
              <div className="text-[9px] font-extrabold uppercase text-[#92400E]">Influence</div>
              <div className="font-mono-tabular text-sm font-black text-[#1E293B]">
                +{milestone.influenceBonus}
              </div>
            </div>
            <div className="rounded-xl border border-blue-200 bg-blue-50/80 px-2.5 py-2 text-center">
              <div className="flex items-center justify-center gap-1 text-[9px] font-extrabold uppercase text-[#2563EB]">
                <Users className="h-3 w-3" />
                <span>FB Followers</span>
              </div>
              <div className="font-mono-tabular text-sm font-black text-[#1E3A8A]">
                +{milestone.followersBonus.toLocaleString('en-US')}
              </div>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 px-2.5 py-2 text-center">
              <div className="flex items-center justify-center gap-1 text-[9px] font-extrabold uppercase text-[#15803D]">
                <TrendingUp className="h-3 w-3" />
                <span>Public Trust</span>
              </div>
              <div className="font-mono-tabular text-sm font-black text-[#14532D]">
                +{milestone.trustBonus}%
              </div>
            </div>
          </div>

          {/* Cheering Citizens & Workers Speech Bubbles */}
          <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-2.5">
            <div className="flex items-center gap-1.5 text-[9.5px] font-extrabold uppercase tracking-wider text-[#15803D]">
              <MessageSquareHeart className="h-3.5 w-3.5" />
              <span>Across Botswana Right Now</span>
            </div>
            <div className="space-y-2">
              {milestone.citizenBubbles.map((bubble) => (
                <div key={bubble.id} className="flex items-start gap-2">
                  <CharacterAvatar
                    seed={bubble.speakerName}
                    role="citizen"
                    mood="happy"
                    size={30}
                    className="shrink-0 mt-0.5"
                  />
                  <div className="min-w-0 flex-1 rounded-2xl rounded-tl-xs border border-emerald-200 bg-emerald-50/60 px-2.5 py-1.5">
                    <div className="flex items-center gap-1.5 text-[9px] font-extrabold text-[#14532D]">
                      <span>{bubble.speakerName}</span>
                      <span className="rounded bg-white/90 px-1 text-[8px] font-bold text-[#15803D]">
                        {bubble.speakerRole}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[10.5px] leading-snug text-slate-700">
                      &ldquo;{bubble.line}&rdquo;
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Auto-posted Chronicle & Facebook Notice */}
          <div className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-[10px] font-bold text-[#92400E]">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" />
            <span>
              Saved to <strong>Milestones / Legacy Hall</strong>. Published in <strong>The State Chronicle</strong> &amp; trending #1 on <strong>Facebook</strong>!
            </span>
          </div>

          <button
            type="button"
            data-testid="dismiss-milestone-btn"
            onClick={onClose}
            className="btn-civic w-full rounded-2xl border-2 border-[#1E293B] bg-gradient-to-b from-[#FACC15] to-[#EAB308] py-3 text-xs font-black uppercase tracking-wide text-[#1E293B] shadow-md hover:brightness-105"
          >
            Celebrate Pula!
          </button>
        </div>
      </div>
    </div>
  );
};
