import React, { useEffect, useRef, useState } from 'react';
import {
  PARTY_BADGE_COLORS,
  formatMoney,
  formatPlayerDisplayName,
  getActiveContestStandings,
  getActiveShowroomVehicleSpec,
  getCurrentResidenceSummary,
  getOfficeTitle,
  getRigBallotParameters,
} from '../game/engine';
import type {
  BlackmailDemand,
  ElectionRiggingChallenge,
  ElectionTactic,
  GameState,
  ParliamentTactic,
  PressConferenceScenario,
} from '../types/game';
import {
  AlertTriangle,
  Coffee,
  Crown,
  Gavel,
  Mic,
  Radar,
  RotateCcw,
  Save,
  ShieldAlert,
  Siren,
  Skull,
  Timer,
  Vote,
  X,
} from 'lucide-react';
import { ElectionBallotArt, PartyBadge } from './GameArtwork';
import { ElectionPerformanceCard } from './ElectionPerformanceCard';
import { HouseIllustration, type HouseVisualId } from './HouseIllustration';
import { VehicleIllustration, type VehicleModelId } from './VehicleIllustration';

interface GameModalsProps {
  state: GameState;
  onResolveElection: (tactic: ElectionTactic) => void;
  onCloseModal: () => void;
  onResolveDilemma: (dilemmaId: string, choiceId: string) => void;
  onResolveAffair: (choice: 'deny' | 'confess' | 'hush_money') => void;
  onResolveCrackdown: (choice: 'stand_firm' | 'defect') => void;
  onResolveCoup: (choice: 'fight' | 'bribe' | 'exile') => void;
  onResolveTransfer: (
    decision: 'prosecute' | 'amnesty',
    formerPresident: string
  ) => void;
  onResolveParliamentBill: (tactic: ParliamentTactic) => void;
  onResolveNoConfidence: (
    choice: 'bribe_defectors' | 'rally_public' | 'concede_reforms'
  ) => void;
  onResolveInvestor: (choice: 'clean' | 'shady' | 'decline') => void;
  onResolvePressConference: (
    scenario: PressConferenceScenario,
    choice: 'smooth' | 'pivot' | 'snap' | 'timeout'
  ) => void;
  onResolveOppositionArrest: (
    choice: 'bail' | 'court' | 'observers' | 'martyr'
  ) => void;
  onResolveElectionRigging: (
    challenge: ElectionRiggingChallenge,
    choice: 'observers' | 'leak_tallies' | 'high_court' | 'mass_protests'
  ) => void;
  onResolvePlotRumour: (
    plotterId: string,
    choice: 'shuffle' | 'bribe_units' | 'deploy_loyalists' | 'flee'
  ) => void;
  onResolveBlackmail: (
    demand: BlackmailDemand,
    choice: 'pay' | 'refuse'
  ) => void;
  onResolveSovereignDefault: (
    choice: 'austerity' | 'print' | 'restructure'
  ) => void;
  onResolveByElection: (
    seatName: string,
    outgoingName: string,
    cost: number,
    choice: 'contest' | 'skip'
  ) => void;
  onManualSave: () => void;
  onResetGame: () => void;
  onContinueAsHeir: () => void;
}

export const GameModals: React.FC<GameModalsProps> = ({
  state,
  onResolveElection,
  onCloseModal,
  onResolveDilemma,
  onResolveAffair,
  onResolveCrackdown,
  onResolveCoup,
  onResolveTransfer,
  onResolveParliamentBill,
  onResolveNoConfidence,
  onResolveInvestor,
  onResolvePressConference,
  onResolveOppositionArrest,
  onResolveElectionRigging,
  onResolvePlotRumour,
  onResolveBlackmail,
  onResolveSovereignDefault,
  onResolveByElection,
  onManualSave,
  onResetGame,
  onContinueAsHeir,
}) => {
  const [tactic, setTactic] = useState<ElectionTactic>('honest');
  const [saveNotice, setSaveNotice] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(10);
  const timeoutHandledRef = useRef<string | null>(null);

  const modal = state.activeModal;
  const pressScenarioId =
    modal.type === 'press_conference' ? modal.scenario.id : null;

  useEffect(() => {
    if (!pressScenarioId) {
      timeoutHandledRef.current = null;
      return;
    }
    setSecondsLeft(10);
    timeoutHandledRef.current = null;
    const intervalId = window.setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, [pressScenarioId]);

  useEffect(() => {
    if (
      modal.type === 'press_conference' &&
      secondsLeft === 0 &&
      timeoutHandledRef.current !== modal.scenario.id
    ) {
      timeoutHandledRef.current = modal.scenario.id;
      onResolvePressConference(modal.scenario, 'timeout');
    }
  }, [modal, secondsLeft, onResolvePressConference]);

  const handledByGameModals =
    modal.type === 'election' ||
    modal.type === 'election_result' ||
    modal.type === 'parliament_vote' ||
    modal.type === 'no_confidence' ||
    modal.type === 'press_conference' ||
    modal.type === 'opposition_arrest' ||
    modal.type === 'election_rigging' ||
    modal.type === 'plot_rumour' ||
    modal.type === 'blackmail' ||
    modal.type === 'sovereign_default' ||
    modal.type === 'by_election' ||
    modal.type === 'investor_meeting' ||
    modal.type === 'dilemma' ||
    modal.type === 'affair_caught' ||
    modal.type === 'crackdown' ||
    modal.type === 'coup' ||
    modal.type === 'transfer_of_power' ||
    modal.type === 'save_menu' ||
    modal.type === 'legacy';

  if (!handledByGameModals) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="absolute inset-0 z-50 flex items-center justify-center bg-[#1E293B]/60 p-4 backdrop-blur-xs"
    >
      {/* 1. GENERAL ELECTION MODAL */}
      {modal.type === 'election' && (() => {
        const preview = modal.preview;
        const targetTier: 'vdc' | 'councillor' | 'mp' =
          preview.targetOffice <= 1 ? 'vdc' : preview.targetOffice === 2 ? 'councillor' : 'mp';
        const exactStandings = getActiveContestStandings(
          { ...state, activeContestedOffice: targetTier },
          targetTier
        );
        const rigParams = getRigBallotParameters(state, targetTier);
        const nomFee = preview.nominationFee ?? preview.cost;
        const isPartyPaid = (preview.nominationFeePayer ?? (state.playerPartyId === 'IND' ? 'player' : 'party')) === 'party';
        const buyExtra = Math.round(nomFee * 0.35);
        const rigExtra = rigParams.rigCost;
        const tacticExtra = tactic === 'buy_votes' ? buyExtra : tactic === 'rig_count' ? rigExtra : 0;
        const personalDue = isPartyPaid ? tacticExtra : nomFee + tacticExtra;
        const cantAffordPersonal = state.bankBalance < personalDue;
        return (
        <div className="w-full max-w-sm rounded-2xl border-2 border-[#15803D] bg-[#FAFAF9] p-4 text-[#1E293B] shadow-2xl space-y-3.5 max-h-[88dvh] overflow-y-auto thin-scroll">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[10px] font-extrabold tracking-widest text-[#15803D] uppercase">
                {state.playerPartyId === 'IND' ? 'General Ballot · Independent' : 'General Ballot · Party Nominee'}
              </span>
              <h2 className="font-display text-lg font-bold text-[#1E293B]">
                Race for {getOfficeTitle(preview.targetOffice, state.route)}
              </h2>
              {preview.areaName && (
                <div className="text-[10.5px] font-semibold text-slate-500">
                  {preview.areaName}
                  {preview.areaPopulation
                    ? ` · Pop ${preview.areaPopulation.toLocaleString('en-US')}`
                    : ''}
                </div>
              )}
            </div>
            <ElectionBallotArt className="h-11 w-11 shrink-0" />
          </div>

          <div
            className={`rounded-xl border px-3 py-2 text-[11px] font-bold ${
              isPartyPaid
                ? 'border-[#15803D]/40 bg-emerald-50 text-[#15803D]'
                : 'border-amber-400 bg-amber-50 text-[#92400E]'
            }`}
          >
            {isPartyPaid
              ? `Nomination Fee: ${formatMoney(nomFee)} — Paid by ${state.playerPartyId} Party Treasury`
              : `Nomination Fee: ${formatMoney(nomFee)} — Paid Personally from Bank (Ledger)`}
          </div>

          {preview.testTheWaters && (
            <div className="rounded-xl border-2 border-amber-400 bg-amber-50 px-3 py-2 text-[11px] font-bold text-amber-900 space-y-0.5">
              <div className="uppercase text-[10px] font-extrabold text-amber-800">
                Under-Qualified Bid — Heavy Penalty
              </div>
              <p>
                Odds heavily penalized until you build sufficient followers, influence, and standing.
              </p>
              {preview.eligibilityWarnings && preview.eligibilityWarnings.length > 0 && (
                <p className="text-[10px] font-semibold text-rose-700">
                  Missing: {preview.eligibilityWarnings.slice(0, 3).join(' · ')}
                </p>
              )}
            </div>
          )}

          <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-1.5 text-xs shadow-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Opponent</span>
              <span className="font-extrabold text-[#1E293B]">
                {preview.opponentName}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500">Ticket</span>
              <div className="flex items-center gap-1.5">
                <PartyBadge
                  partyId={preview.opponentPartyId}
                  customParty={state.customParty}
                />
                <span className="font-semibold text-slate-700 text-right">
                  {preview.opponentParty}
                </span>
              </div>
            </div>
            {preview.recommendedFollowers !== undefined && (
              <div className="flex justify-between">
                <span className="text-slate-500">Followers (You / Rec / Opp)</span>
                <span className="font-mono-tabular font-bold text-slate-700 text-[11px]">
                  {state.following.toLocaleString('en-US')} /{' '}
                  {preview.recommendedFollowers.toLocaleString('en-US')} /{' '}
                  {(preview.opponentFollowers ?? preview.recommendedFollowers).toLocaleString('en-US')}
                </span>
              </div>
            )}
            {preview.recommendedInfluence !== undefined && (
              <div className="flex justify-between">
                <span className="text-slate-500">Influence (You / Rec / Opp)</span>
                <span className="font-mono-tabular font-bold text-slate-700 text-[11px]">
                  {state.influence} / {preview.recommendedInfluence} /{' '}
                  {preview.opponentInfluence ?? preview.recommendedInfluence}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-slate-500">Opponent Approval</span>
              <span className="font-mono-tabular font-bold text-rose-600">
                {preview.opponentApproval}%
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Projected Turnout</span>
              <span className="font-mono-tabular font-bold text-slate-700">
                {preview.voterTurnout}%
              </span>
            </div>
            <div className="border-t border-slate-100 pt-1.5 space-y-1">
              <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                <span>Ballot Standings</span>
                <span className="text-[#15803D]">Highest % Wins</span>
              </div>
              {exactStandings.map((row, idx) => {
                const badgeColor =
                  PARTY_BADGE_COLORS[row.partyId as keyof typeof PARTY_BADGE_COLORS] ?? '#475569';
                return (
                  <div
                    key={row.id}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-2 py-1 text-[10.5px] ${
                      row.isPlayer
                        ? 'border-[#15803D] bg-emerald-50/80'
                        : 'border-slate-200 bg-[#FAFAF9]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-mono-tabular text-[9px] font-extrabold text-slate-500">
                        #{idx + 1}
                      </span>
                      <span
                        className="shrink-0 rounded px-1 py-0 text-[8.5px] font-extrabold text-white"
                        style={{ backgroundColor: badgeColor }}
                      >
                        {row.partyId}
                      </span>
                      <span className="truncate font-bold text-[#1E293B]">
                        {row.name}
                        {row.isPlayer ? ' (You)' : ''}
                      </span>
                    </div>
                    <span className="shrink-0 font-mono-tabular font-extrabold text-[#15803D]">
                      {row.supportPct}%
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-[11px] font-bold text-slate-700">
              Campaign Strategy
            </span>
            <button
              type="button"
              onClick={() => setTactic('honest')}
              className={`btn-civic w-full rounded-xl border-2 p-2.5 text-left text-xs ${
                tactic === 'honest'
                  ? 'border-[#15803D] bg-emerald-50'
                  : 'border-slate-200 bg-white text-slate-700'
              }`}
            >
              <div className="font-extrabold">
                Honest Grassroots ({isPartyPaid ? 'P0 Personal' : `${formatMoney(nomFee)} Fee`})
              </div>
              <div className="text-[11px] text-slate-600">
                Clean race · +3% Integrity · Zero indictment risk
              </div>
            </button>

            <button
              type="button"
              disabled={state.bankBalance < (isPartyPaid ? buyExtra : nomFee + buyExtra)}
              onClick={() => setTactic('buy_votes')}
              className={`btn-civic w-full rounded-xl border-2 p-2.5 text-left text-xs disabled:opacity-40 ${
                tactic === 'buy_votes'
                  ? 'border-[#EAB308] bg-amber-50'
                  : 'border-slate-200 bg-white text-slate-700'
              }`}
            >
              <div className="font-extrabold">
                Buy Votes ({formatMoney(isPartyPaid ? buyExtra : nomFee + buyExtra)} Personal)
              </div>
              <div className="text-[11px] text-slate-600">
                +14% Win Odds · -13% Integrity · Audit &amp; indictment risk
              </div>
            </button>

            <button
              type="button"
              disabled={state.bankBalance < (isPartyPaid ? rigExtra : nomFee + rigExtra)}
              onClick={() => setTactic('rig_count')}
              className={`btn-civic w-full rounded-xl border-2 p-2.5 text-left text-xs disabled:opacity-40 ${
                tactic === 'rig_count'
                  ? 'border-rose-500 bg-rose-50'
                  : 'border-slate-200 bg-white text-slate-700'
              }`}
            >
              <div className="font-extrabold text-rose-700">
                Attempt to Rig Election ({formatMoney(isPartyPaid ? rigExtra : nomFee + rigExtra)} Personal)
              </div>
              <div className="text-[11px] text-slate-600">
                +{rigParams.rigBoostPct}% secret boost · -{rigParams.rigInfluenceCost} Infl · {rigParams.rigRiskPct}% caught risk (DQ, expulsion, criminal record &amp; fine)
              </div>
            </button>
          </div>

          {cantAffordPersonal && (
            <div className="rounded-lg bg-rose-50 px-2.5 py-1.5 text-[10.5px] font-bold text-rose-700">
              Need {formatMoney(personalDue)} in your personal bank balance to contest this ballot.
            </div>
          )}

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onCloseModal}
              className="btn-civic flex-1 rounded-xl border border-slate-300 bg-white py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 min-h-[44px]"
            >
              Withdraw
            </button>
            <button
              type="button"
              disabled={cantAffordPersonal}
              onClick={() => {
                onResolveElection(tactic);
                setTactic('honest');
              }}
              className="btn-civic flex-1 rounded-xl border border-[#1E293B] bg-[#FACC15] py-2.5 text-xs font-extrabold text-[#1E293B] hover:brightness-105 disabled:opacity-45 min-h-[44px]"
            >
              Cast Ballots
            </button>
          </div>
        </div>
        );
      })()}

      {/* 1B. GENERAL ELECTION PERFORMANCE RESULT MODAL */}
      {modal.type === 'election_result' && (
        <div className="w-full max-w-sm rounded-2xl border-2 border-[#15803D] bg-[#FAFAF9] p-4 text-[#1E293B] shadow-2xl space-y-3 max-h-[90dvh] overflow-y-auto thin-scroll">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[10px] font-extrabold tracking-widest text-[#15803D] uppercase">
                {modal.result.year} General Election Result
              </span>
              <h2 className="font-display text-lg font-bold text-[#1E293B]">
                {modal.result.won
                  ? `Victory — ${modal.result.officeTitle}!`
                  : `Finished ${modal.result.rankLabel}`}
              </h2>
            </div>
            <Vote className="h-5 w-5 text-[#15803D] shrink-0" />
          </div>

          <ElectionPerformanceCard performance={modal.result} />

          {modal.result.feeNote && (
            <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-[10.5px] font-semibold text-slate-600">
              {modal.result.feeNote}
            </div>
          )}

          <button
            type="button"
            onClick={onCloseModal}
            className="btn-civic w-full rounded-xl border border-[#1E293B] bg-[#FACC15] py-2.5 text-xs font-extrabold text-[#1E293B] hover:brightness-105 min-h-[44px]"
          >
            Continue
          </button>
        </div>
      )}

      {/* 2. PARLIAMENTARY VOTE MODAL */}
      {modal.type === 'parliament_vote' && (
        <div className="w-full max-w-sm rounded-2xl border-2 border-[#15803D] bg-[#FAFAF9] p-4 text-[#1E293B] shadow-2xl space-y-3 max-h-[88dvh] overflow-y-auto thin-scroll">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[10px] font-extrabold tracking-widest text-[#15803D] uppercase">
                Parliamentary Floor Vote · {modal.bill.category}
              </span>
              <h2 className="font-display text-lg font-bold text-[#1E293B]">
                {modal.bill.title}
              </h2>
            </div>
            <Vote className="h-5 w-5 text-[#15803D] shrink-0" />
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            {modal.bill.description}
          </p>

          <div className="rounded-xl border border-slate-200 bg-white p-2.5 text-[11px] space-y-1">
            <div className="flex justify-between font-bold">
              <span className="text-[#15803D]">
                Ruling Whipped: {modal.bill.rulingSupport}
              </span>
              <span className="text-[#2563EB]">
                Opposition: {modal.bill.oppositionSupport}
              </span>
              <span className="text-rose-600">
                Rebels: {modal.bill.rebelVotes}
              </span>
            </div>
            {modal.bill.rebelReasons && (
              <div className="text-[10px] font-semibold text-rose-700">
                Rebellion: {modal.bill.rebelReasons}
              </div>
            )}
            <div className="text-center font-bold text-slate-500">
              {modal.bill.neededVotes} of {modal.bill.totalSeats} Seats Required
            </div>
          </div>

          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => onResolveParliamentBill('whip')}
              className="btn-civic w-full rounded-xl border border-slate-200 bg-white p-2.5 text-left hover:border-[#15803D] min-h-[44px]"
            >
              <div className="text-xs font-extrabold text-[#1E293B]">
                Enforce Party Whip Discipline
              </div>
              <div className="text-[10px] text-slate-600">
                Free · Relies on Party Unity ({state.stateMetrics.partyUnity}%)
              </div>
            </button>

            <button
              type="button"
              onClick={() => onResolveParliamentBill('compromise')}
              className="btn-civic w-full rounded-xl border border-blue-200 bg-blue-50/70 p-2.5 text-left hover:border-[#2563EB] min-h-[44px]"
            >
              <div className="text-xs font-extrabold text-[#2563EB]">
                Offer Policy Compromise (+12 Swing Votes)
              </div>
              <div className="text-[10px] text-slate-600">
                Wins moderate Reformists cleanly · +4% Integrity
              </div>
            </button>

            <button
              type="button"
              onClick={() => onResolveParliamentBill('promise_cabinet')}
              className="btn-civic w-full rounded-xl border border-amber-300 bg-amber-50 p-2.5 text-left hover:border-[#EAB308] min-h-[44px]"
            >
              <div className="text-xs font-extrabold text-[#B45309]">
                Promise Cabinet Seats (+15 Swing Votes)
              </div>
              <div className="text-[10px] text-slate-600">
                High pass chance · -6% Backing · -4% Integrity
              </div>
            </button>

            <button
              type="button"
              disabled={state.bankBalance < 35000}
              onClick={() => onResolveParliamentBill('bribe_mps')}
              className="btn-civic w-full rounded-xl border border-rose-300 bg-rose-50 p-2.5 text-left hover:border-rose-500 disabled:opacity-40 min-h-[44px]"
            >
              <div className="text-xs font-extrabold text-rose-700">
                Secretly Bribe MPs ($35,000) (+22 Votes)
              </div>
              <div className="text-[10px] text-rose-600">
                Buys floor majority · +16 Heat · +1 Indictment
              </div>
            </button>
          </div>
        </div>
      )}

      {/* 3. MOTION OF NO CONFIDENCE MODAL */}
      {modal.type === 'no_confidence' && (
        <div className="w-full max-w-sm rounded-2xl border-2 border-rose-500 bg-[#FAFAF9] p-4 text-[#1E293B] shadow-2xl space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[10px] font-extrabold tracking-widest text-rose-600 uppercase">
                Constitutional Showdown
              </span>
              <h2 className="font-display text-lg font-bold text-[#1E293B]">
                {modal.motion.target === 'incumbent'
                  ? 'Motion of No Confidence Against Government'
                  : `No Confidence Vote Led by ${modal.motion.sponsorName}`}
              </h2>
            </div>
            <Gavel className="h-5 w-5 text-rose-600 shrink-0" />
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            {modal.motion.target === 'incumbent'
              ? `Opposition holds ${modal.motion.oppositionVotes} seats with ${modal.motion.rulingDefectors} bitter ruling rebels. You need ${modal.motion.neededVotes} seats to topple the incumbent majority.`
              : `Bitter faction leader ${modal.motion.sponsorName} has united ${modal.motion.rulingDefectors} defectors with the Opposition (${modal.motion.oppositionVotes} seats) to strip your Presidency!`}
          </p>

          <div className="space-y-2">
            <button
              type="button"
              disabled={state.bankBalance < 45000}
              onClick={() => onResolveNoConfidence('bribe_defectors')}
              className="btn-civic w-full rounded-xl border border-rose-300 bg-rose-50 p-3 text-left hover:bg-rose-100 disabled:opacity-40 min-h-[48px]"
            >
              <div className="text-xs font-extrabold text-rose-700">
                Secretly Bribe Ruling MPs ($45,000)
              </div>
              <div className="text-[11px] text-rose-600">
                Huge vote swing · High scandal &amp; prosecution risk if caught!
              </div>
            </button>

            <button
              type="button"
              onClick={() => onResolveNoConfidence('concede_reforms')}
              className="btn-civic w-full rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-left hover:bg-emerald-100 min-h-[48px]"
            >
              <div className="text-xs font-extrabold text-[#15803D]">
                Concede Anti-Corruption &amp; Budget Reforms
              </div>
              <div className="text-[11px] text-slate-600">
                Wins moderate swing MPs safely
              </div>
            </button>

            <button
              type="button"
              onClick={() => onResolveNoConfidence('rally_public')}
              className="btn-civic w-full rounded-xl border border-slate-200 bg-white p-3 text-left hover:border-[#2563EB] min-h-[48px]"
            >
              <div className="text-xs font-extrabold text-[#2563EB]">
                Appeal Directly to Public Broadcast
              </div>
              <div className="text-[11px] text-slate-600">
                Strength depends on your Approval ({state.stats.approval}%)
              </div>
            </button>
          </div>
        </div>
      )}

      {/* 4. LIVE PRESS CONFERENCE / AMBUSH INTERVIEW (10s COUNTDOWN) */}
      {modal.type === 'press_conference' && (
        <div className="w-full max-w-sm rounded-2xl border-2 border-[#EAB308] bg-[#FAFAF9] p-4 text-[#1E293B] shadow-2xl space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1 rounded bg-rose-600 px-1.5 py-0.5 text-[9px] font-extrabold text-white uppercase">
                <Mic className="h-3 w-3" />
                Live Broadcast · {modal.scenario.outlet}
              </span>
              <h2 className="font-display mt-1 text-base font-bold text-[#1E293B]">
                Ambush Question from {modal.scenario.reporterName}
              </h2>
            </div>

            <div
              data-testid="press-countdown"
              className={`flex shrink-0 items-center gap-1 rounded-xl border px-2.5 py-1 font-mono-tabular text-xs font-extrabold ${
                secondsLeft <= 3
                  ? 'border-rose-500 bg-rose-600 text-white'
                  : 'border-[#1E293B] bg-[#FACC15] text-[#1E293B]'
              }`}
            >
              <Timer className="h-3.5 w-3.5" />
              <span>{secondsLeft}s</span>
            </div>
          </div>

          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className={`h-full transition-all duration-700 ${
                secondsLeft <= 3 ? 'bg-rose-600' : 'bg-[#15803D]'
              }`}
              style={{ width: `${(secondsLeft / 10) * 100}%` }}
            />
          </div>

          <blockquote className="rounded-xl border border-amber-200 bg-white p-3 text-xs font-bold italic leading-relaxed text-[#1E293B] shadow-xs">
            &ldquo;{modal.scenario.question}&rdquo;
          </blockquote>

          <div className="space-y-2">
            {modal.scenario.choices.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  timeoutHandledRef.current = modal.scenario.id;
                  onResolvePressConference(modal.scenario, c.id);
                }}
                className={`btn-civic w-full rounded-xl border-2 p-2.5 text-left min-h-[46px] ${
                  c.id === 'snap'
                    ? 'border-rose-200 bg-rose-50/70 hover:border-rose-500'
                    : 'border-emerald-200 bg-white hover:border-[#15803D]'
                }`}
              >
                <div className="text-xs font-extrabold text-[#1E293B]">
                  {c.label}
                </div>
                <div className="text-[10px] text-slate-600">{c.hint}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 5. ARBITRARY OPPOSITION ARREST MODAL */}
      {modal.type === 'opposition_arrest' && (
        <div className="w-full max-w-sm rounded-2xl border-2 border-[#2563EB] bg-[#FAFAF9] p-4 text-[#1E293B] shadow-2xl space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[10px] font-extrabold tracking-widest text-[#2563EB] uppercase">
                Regime Police Harassment
              </span>
              <h2 className="font-display text-lg font-bold text-[#1E293B]">
                Arbitrary Arrest Warrant
              </h2>
            </div>
            <Siren className="h-5 w-5 text-[#2563EB] shrink-0" />
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            State security detained <span className="font-bold text-[#1E293B]">{modal.arrest.detaineeName}</span> on charges of{' '}
            <span className="font-bold text-rose-700">{modal.arrest.charge}</span>.
          </p>

          <div className="space-y-1.5">
            <button
              type="button"
              disabled={state.bankBalance < modal.arrest.bailCost}
              onClick={() => onResolveOppositionArrest('bail')}
              className="btn-civic w-full rounded-xl border border-amber-300 bg-amber-50 p-2.5 text-left hover:bg-amber-100 disabled:opacity-45 min-h-[44px]"
            >
              <div className="text-xs font-extrabold text-[#B45309]">
                Pay Bail ({formatMoney(modal.arrest.bailCost)})
              </div>
              <div className="text-[10px] text-slate-600">
                Stay out of jail · +4% Approval
              </div>
            </button>

            <button
              type="button"
              onClick={() => onResolveOppositionArrest('court')}
              className="btn-civic w-full rounded-xl border border-slate-200 bg-white p-2.5 text-left hover:border-[#2563EB] min-h-[44px]"
            >
              <div className="text-xs font-extrabold text-[#2563EB]">
                Challenge Warrant in High Court
              </div>
              <div className="text-[10px] text-slate-600">
                Smarts check · Throw out charges &amp; embarrass regime
              </div>
            </button>

            <button
              type="button"
              onClick={() => onResolveOppositionArrest('observers')}
              className="btn-civic w-full rounded-xl border border-emerald-200 bg-emerald-50 p-2.5 text-left hover:bg-emerald-100 min-h-[44px]"
            >
              <div className="text-xs font-extrabold text-[#15803D]">
                Alert International Election Observers
              </div>
              <div className="text-[10px] text-slate-600">
                +10% Opp Trust · +9% Approval · Drops charges
              </div>
            </button>

            <button
              type="button"
              onClick={() => onResolveOppositionArrest('martyr')}
              className="btn-civic w-full rounded-xl border border-rose-300 bg-rose-50 p-2.5 text-left hover:bg-rose-100 min-h-[44px]"
            >
              <div className="text-xs font-extrabold text-rose-700">
                Refuse Bail &amp; Become a Martyr (1 yr Detention)
              </div>
              <div className="text-[10px] text-rose-600">
                +17% Approval · +10% Integrity nationwide
              </div>
            </button>
          </div>
        </div>
      )}

      {/* 6. ELECTION RIGGING CHALLENGE MODAL */}
      {modal.type === 'election_rigging' && (
        <div className="w-full max-w-sm rounded-2xl border-2 border-rose-500 bg-[#FAFAF9] p-4 text-[#1E293B] shadow-2xl space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[10px] font-extrabold tracking-widest text-rose-600 uppercase">
                Ballot Tampering Alert
              </span>
              <h2 className="font-display text-lg font-bold text-[#1E293B]">
                Ruling Machine Rigged the Count!
              </h2>
            </div>
            <ShieldAlert className="h-5 w-5 text-rose-600 shrink-0" />
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            You led exit polls, but officials claimed a{' '}
            <span className="font-bold text-rose-700">
              {modal.challenge.marginPoints}-point defeat
            </span>{' '}
            via {modal.challenge.riggedMethod}. Fight back right now:
          </p>

          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() =>
                onResolveElectionRigging(modal.challenge, 'observers')
              }
              className="btn-civic w-full rounded-xl border border-emerald-300 bg-emerald-50 p-2.5 text-left hover:bg-emerald-100 min-h-[44px]"
            >
              <div className="text-xs font-extrabold text-[#15803D]">
                Deploy Independent Poll Observers
              </div>
              <div className="text-[10px] text-slate-600">
                Parallel vote verification can overturn tampered tallies
              </div>
            </button>

            <button
              type="button"
              onClick={() =>
                onResolveElectionRigging(modal.challenge, 'leak_tallies')
              }
              className="btn-civic w-full rounded-xl border border-blue-200 bg-blue-50 p-2.5 text-left hover:bg-blue-100 min-h-[44px]"
            >
              <div className="text-xs font-extrabold text-[#2563EB]">
                Leak Signed Polling Forms on Social Media
              </div>
              <div className="text-[10px] text-slate-600">
                Scales with Smarts ({state.stats.smarts}%)
              </div>
            </button>

            <button
              type="button"
              onClick={() =>
                onResolveElectionRigging(modal.challenge, 'high_court')
              }
              className="btn-civic w-full rounded-xl border border-slate-200 bg-white p-2.5 text-left hover:border-[#15803D] min-h-[44px]"
            >
              <div className="text-xs font-extrabold text-[#1E293B]">
                File Urgent High Court Recount Petition
              </div>
              <div className="text-[10px] text-slate-600">
                Scales with Integrity ({state.stats.integrity}%)
              </div>
            </button>

            <button
              type="button"
              onClick={() =>
                onResolveElectionRigging(modal.challenge, 'mass_protests')
              }
              className="btn-civic w-full rounded-xl border border-amber-300 bg-amber-50 p-2.5 text-left hover:bg-amber-100 min-h-[44px]"
            >
              <div className="text-xs font-extrabold text-[#B45309]">
                Call Nationwide Street Protests
              </div>
              <div className="text-[10px] text-slate-600">
                Scales with public Approval ({state.stats.approval}%)
              </div>
            </button>
          </div>
        </div>
      )}

      {/* 7. LATE-NIGHT PLOT RUMOUR ALERT */}
      {modal.type === 'plot_rumour' && (
        <div className="w-full max-w-sm rounded-2xl border-2 border-amber-500 bg-[#FAFAF9] p-4 text-[#1E293B] shadow-2xl space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[10px] font-extrabold tracking-widest text-[#B45309] uppercase">
                2:00 AM Intelligence Flash
              </span>
              <h2 className="font-display text-lg font-bold text-[#1E293B]">
                Rumour of a Barracks Plot
              </h2>
            </div>
            <Radar className="h-5 w-5 text-[#B45309] shrink-0" />
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            <span className="font-bold text-[#1E293B]">
              {modal.plot.plotterName}
            </span>{' '}
            ({modal.plot.roleLabel}): {modal.plot.warningDetail}
          </p>

          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => onResolvePlotRumour(modal.plot.plotterId, 'shuffle')}
              className="btn-civic w-full rounded-xl border border-emerald-300 bg-emerald-50 p-2.5 text-left hover:bg-emerald-100 min-h-[44px]"
            >
              <div className="text-xs font-extrabold text-[#15803D]">
                Preemptively Shuffle Commanders
              </div>
              <div className="text-[10px] text-slate-600">
                Strips suspected plotter of command · +8% Guard Loyalty
              </div>
            </button>

            <button
              type="button"
              disabled={state.bankBalance < 45000}
              onClick={() =>
                onResolvePlotRumour(modal.plot.plotterId, 'bribe_units')
              }
              className="btn-civic w-full rounded-xl border border-amber-300 bg-amber-50 p-2.5 text-left hover:bg-amber-100 disabled:opacity-40 min-h-[44px]"
            >
              <div className="text-xs font-extrabold text-[#B45309]">
                Bribe Brigade Units Overnight ($45,000)
              </div>
              <div className="text-[10px] text-slate-600">
                +16% Guard Loyalty · -6% Integrity
              </div>
            </button>

            <button
              type="button"
              onClick={() =>
                onResolvePlotRumour(modal.plot.plotterId, 'deploy_loyalists')
              }
              className="btn-civic w-full rounded-xl border border-blue-200 bg-blue-50 p-2.5 text-left hover:bg-blue-100 min-h-[44px]"
            >
              <div className="text-xs font-extrabold text-[#2563EB]">
                Deploy Loyalist Armored Escort at Palace
              </div>
              <div className="text-[10px] text-slate-600">
                Activates armored convoy &amp; +10% Guard Loyalty
              </div>
            </button>

            <button
              type="button"
              onClick={() => onResolvePlotRumour(modal.plot.plotterId, 'flee')}
              className="btn-civic w-full rounded-xl border border-slate-200 bg-white p-2.5 text-left hover:bg-slate-100 min-h-[44px]"
            >
              <div className="text-xs font-extrabold text-slate-700">
                Evacuate Capital With 72% of Wealth
              </div>
              <div className="text-[10px] text-slate-500">
                Steps down safely before tanks mobilize
              </div>
            </button>
          </div>
        </div>
      )}

      {/* 8. BLACKMAIL TAPE MODAL */}
      {modal.type === 'blackmail' && (
        <div className="w-full max-w-sm rounded-2xl border-2 border-rose-500 bg-[#FAFAF9] p-4 text-[#1E293B] shadow-2xl space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[10px] font-extrabold tracking-widest text-rose-600 uppercase">
                Extortion Demand · {modal.demand.fixerAlias}
              </span>
              <h2 className="font-display text-lg font-bold text-[#1E293B]">
                Leaked Cash Audio Threat
              </h2>
            </div>
            <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0" />
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            {modal.demand.secretSummary}
          </p>

          <div className="space-y-2">
            <button
              type="button"
              disabled={state.bankBalance < modal.demand.hushCost}
              onClick={() => onResolveBlackmail(modal.demand, 'pay')}
              className="btn-civic w-full rounded-xl border border-amber-300 bg-amber-50 p-3 text-left hover:bg-amber-100 disabled:opacity-40 min-h-[46px]"
            >
              <div className="text-xs font-extrabold text-[#B45309]">
                Pay Hush Money ({formatMoney(modal.demand.hushCost)})
              </div>
              <div className="text-[10px] text-slate-600">
                Wipes leaked tape cleanly · -6% Integrity
              </div>
            </button>
            <button
              type="button"
              onClick={() => onResolveBlackmail(modal.demand, 'refuse')}
              className="btn-civic w-full rounded-xl border border-rose-200 bg-white p-3 text-left hover:border-rose-500 min-h-[46px]"
            >
              <div className="text-xs font-extrabold text-rose-700">
                Refuse &amp; Weather the Press Leak
              </div>
              <div className="text-[10px] text-slate-600">
                -9% Approval · +10 Crime Heat · +3% Integrity
              </div>
            </button>
          </div>
        </div>
      )}

      {/* 9. SOVEREIGN DEBT DEFAULT MODAL */}
      {modal.type === 'sovereign_default' && (
        <div className="w-full max-w-sm rounded-2xl border-2 border-red-600 bg-[#FAFAF9] p-4 text-[#1E293B] shadow-2xl space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[10px] font-extrabold tracking-widest text-red-600 uppercase">
                Treasury Insolvency
              </span>
              <h2 className="font-display text-lg font-bold text-[#1E293B]">
                Sovereign Debt Default!
              </h2>
            </div>
            <AlertTriangle className="h-5 w-5 text-red-600 shrink-0" />
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            Treasury ran empty trying to service{' '}
            <span className="font-mono-tabular font-bold text-rose-700">
              ${modal.interestDue}M
            </span>{' '}
            in annual bond interest. Choose an emergency stabilization path:
          </p>

          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => onResolveSovereignDefault('austerity')}
              className="btn-civic w-full rounded-xl border border-amber-300 bg-amber-50 p-2.5 text-left hover:bg-amber-100 min-h-[44px]"
            >
              <div className="text-xs font-extrabold text-[#B45309]">
                Sign IMF Austerity Bailout (+$350M)
              </div>
              <div className="text-[10px] text-slate-600">
                Cuts school stipends · -12% Approval
              </div>
            </button>
            <button
              type="button"
              onClick={() => onResolveSovereignDefault('print')}
              className="btn-civic w-full rounded-xl border border-rose-300 bg-rose-50 p-2.5 text-left hover:bg-rose-100 min-h-[44px]"
            >
              <div className="text-xs font-extrabold text-rose-700">
                Print Emergency Banknotes (+$500M)
              </div>
              <div className="text-[10px] text-rose-600">
                +12% Hyperinflation spike · -15% Approval
              </div>
            </button>
            <button
              type="button"
              onClick={() => onResolveSovereignDefault('restructure')}
              className="btn-civic w-full rounded-xl border border-slate-200 bg-white p-2.5 text-left hover:border-slate-400 min-h-[44px]"
            >
              <div className="text-xs font-extrabold text-[#1E293B]">
                Force Bondholder Haircut (-22% Debt)
              </div>
              <div className="text-[10px] text-slate-600">
                Junk credit rating · Triggers sanctions
              </div>
            </button>
          </div>
        </div>
      )}

      {/* 10. MID-TERM BY-ELECTION MODAL */}
      {modal.type === 'by_election' && (
        <div className="w-full max-w-sm rounded-2xl border-2 border-[#15803D] bg-[#FAFAF9] p-4 text-[#1E293B] shadow-2xl space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[10px] font-extrabold tracking-widest text-[#15803D] uppercase">
                Snap Parliamentary Seat
              </span>
              <h2 className="font-display text-lg font-bold text-[#1E293B]">
                Urgent By-Election in {modal.seatName}
              </h2>
            </div>
            <Vote className="h-5 w-5 text-[#15803D] shrink-0" />
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            {modal.outgoingName} vacated the {modal.seatName} seat. Contesting
            can flip 2 seats in the National Assembly.
          </p>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() =>
                onResolveByElection(
                  modal.seatName,
                  modal.outgoingName,
                  modal.cost,
                  'skip'
                )
              }
              className="btn-civic flex-1 rounded-xl border border-slate-300 bg-white py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 min-h-[44px]"
            >
              Sit Out
            </button>
            <button
              type="button"
              disabled={state.bankBalance < modal.cost}
              onClick={() =>
                onResolveByElection(
                  modal.seatName,
                  modal.outgoingName,
                  modal.cost,
                  'contest'
                )
              }
              className="btn-civic flex-1 rounded-xl border border-[#1E293B] bg-[#FACC15] py-2.5 text-xs font-extrabold text-[#1E293B] hover:brightness-105 disabled:opacity-40 min-h-[44px]"
            >
              Contest ({formatMoney(modal.cost)})
            </button>
          </div>
        </div>
      )}

      {/* 11. PRIVATE INVESTOR MEETING MODAL */}
      {modal.type === 'investor_meeting' && (
        <div className="w-full max-w-sm rounded-2xl border-2 border-[#EAB308] bg-[#FAFAF9] p-4 text-[#1E293B] shadow-2xl space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[10px] font-extrabold tracking-widest text-[#B45309] uppercase">
                Private Investor Breakfast · {modal.offer.sector}
              </span>
              <h2 className="font-display text-lg font-bold text-[#1E293B]">
                Meeting with {modal.offer.investorName}
              </h2>
            </div>
            <Coffee className="h-5 w-5 text-[#B45309] shrink-0" />
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            {modal.offer.description}
          </p>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => onResolveInvestor('clean')}
              className="btn-civic w-full rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-left hover:bg-emerald-100 min-h-[48px]"
            >
              <div className="text-xs font-extrabold text-[#15803D]">
                Accept Disclosed Sponsorship (+{formatMoney(modal.offer.cleanCash)})
              </div>
              <div className="text-[11px] text-slate-600">
                Legal campaign donation · -2% Integrity · +3% Loyalty
              </div>
            </button>

            <button
              type="button"
              onClick={() => onResolveInvestor('shady')}
              className="btn-civic w-full rounded-xl border border-rose-300 bg-rose-50 p-3 text-left hover:bg-rose-100 min-h-[48px]"
            >
              <div className="text-xs font-extrabold text-rose-700">
                Take Offshore Retainer (+{formatMoney(modal.offer.shadyCash)})
              </div>
              <div className="text-[11px] text-rose-600">
                Massive cash · +{modal.offer.shadyHeat} Heat · +1 Sealed Indictment
              </div>
            </button>

            <button
              type="button"
              onClick={() => onResolveInvestor('decline')}
              className="btn-civic w-full rounded-xl border border-slate-200 bg-white p-2.5 text-center text-xs font-bold text-slate-600 hover:bg-slate-100 min-h-[42px]"
            >
              Decline &amp; Walk Away (+3% Integrity)
            </button>
          </div>
        </div>
      )}

      {/* 12. ANNUAL DILEMMA MODAL */}
      {modal.type === 'dilemma' && (
        <div className="w-full max-w-sm rounded-2xl border-2 border-[#15803D] bg-[#FAFAF9] p-4 text-[#1E293B] shadow-2xl space-y-3.5">
          <div>
            <span className="text-[10px] font-extrabold tracking-widest text-[#15803D] uppercase">
              {modal.dilemma.kicker}
            </span>
            <h2 className="font-display mt-0.5 text-lg font-bold text-[#1E293B]">
              {modal.dilemma.title}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              {modal.dilemma.description}
            </p>
          </div>

          <div className="space-y-2">
            {modal.dilemma.choices.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onResolveDilemma(modal.dilemma.id, c.id)}
                className="btn-civic w-full rounded-xl border-2 border-slate-200 bg-white p-3 text-left hover:border-[#15803D] min-h-[48px]"
              >
                <div className="text-xs font-extrabold text-[#1E293B]">
                  {c.label}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-600">{c.hint}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 13. AFFAIR CONFRONTATION MODAL */}
      {modal.type === 'affair_caught' && (
        <div className="w-full max-w-sm rounded-2xl border-2 border-rose-500 bg-[#FAFAF9] p-4 text-[#1E293B] shadow-2xl space-y-3.5">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[10px] font-extrabold tracking-widest text-rose-600 uppercase">
                Private Crisis
              </span>
              <h2 className="font-display text-lg font-bold text-[#1E293B]">
                Secret Affair Uncovered
              </h2>
            </div>
            <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0" />
          </div>

          <p className="text-xs leading-relaxed text-slate-600">
            Tabloid photographers caught you leaving a hotel with{' '}
            <span className="font-bold text-[#1E293B]">{modal.partnerName}</span>.
            Your spouse {state.spouse?.name} demands answers before print.
          </p>

          <div className="space-y-2">
            <button
              type="button"
              disabled={state.bankBalance < 15000}
              onClick={() => onResolveAffair('hush_money')}
              className="btn-civic w-full rounded-xl border border-amber-400 bg-amber-50 p-3 text-left hover:bg-amber-100 disabled:opacity-40 min-h-[48px]"
            >
              <div className="text-xs font-extrabold text-[#B45309]">
                Pay $15,000 NDA Hush Money
              </div>
              <div className="text-[11px] text-slate-600">
                Kills the story before print · -10% Integrity
              </div>
            </button>

            <button
              type="button"
              onClick={() => onResolveAffair('confess')}
              className="btn-civic w-full rounded-xl border border-slate-200 bg-white p-3 text-left hover:border-slate-400 min-h-[48px]"
            >
              <div className="text-xs font-extrabold text-[#1E293B]">
                Confess &amp; Apologize Publicly
              </div>
              <div className="text-[11px] text-slate-600">
                -16% Approval · Divorce risk (40% asset split)
              </div>
            </button>

            <button
              type="button"
              onClick={() => onResolveAffair('deny')}
              className="btn-civic w-full rounded-xl border border-rose-200 bg-rose-50 p-3 text-left hover:border-rose-500 min-h-[48px]"
            >
              <div className="text-xs font-extrabold text-rose-700">
                Deny Everything as Fake News
              </div>
              <div className="text-[11px] text-rose-600">
                Guaranteed Divorce (40% asset split) · -16% Approval
              </div>
            </button>
          </div>
        </div>
      )}

      {/* 14. OPPOSITION CRACKDOWN / DEFECT MODAL */}
      {modal.type === 'crackdown' && (
        <div className="w-full max-w-sm rounded-2xl border-2 border-[#2563EB] bg-[#FAFAF9] p-4 text-[#1E293B] shadow-2xl space-y-3.5">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[10px] font-extrabold tracking-widest text-[#2563EB] uppercase">
                State Crackdown
              </span>
              <h2 className="font-display text-lg font-bold text-[#1E293B]">
                Security Forces Close In
              </h2>
            </div>
            <ShieldAlert className="h-5 w-5 text-[#2563EB] shrink-0" />
          </div>

          <p className="text-xs leading-relaxed text-slate-600">
            {modal.reason} Regime envoys quietly offer you a Cabinet seat and
            $40,000 if you cross the floor right now.
          </p>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => onResolveCrackdown('stand_firm')}
              className="btn-civic w-full rounded-xl border border-blue-300 bg-blue-50 p-3 text-left hover:bg-blue-100 min-h-[48px]"
            >
              <div className="text-xs font-extrabold text-[#2563EB]">
                Stand Firm &amp; Face Arrest
              </div>
              <div className="text-[11px] text-slate-600">
                55% risk of 1 yr prison · +10–15% Martyr Approval · +8% Integrity
              </div>
            </button>

            <button
              type="button"
              onClick={() => onResolveCrackdown('defect')}
              className="btn-civic w-full rounded-xl border border-amber-300 bg-amber-50 p-3 text-left hover:bg-amber-100 min-h-[48px]"
            >
              <div className="text-xs font-extrabold text-[#B45309]">
                Cross the Floor to Ruling Party
              </div>
              <div className="text-[11px] text-slate-600">
                +$40,000 &amp; Cabinet seat · -22% Approval · -24% Integrity
              </div>
            </button>
          </div>
        </div>
      )}

      {/* 15. COUP D'ETAT MODAL */}
      {modal.type === 'coup' && (
        <div className="w-full max-w-sm rounded-2xl border-2 border-red-600 bg-[#FAFAF9] p-4 text-[#1E293B] shadow-2xl space-y-3.5">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[10px] font-extrabold tracking-widest text-red-600 uppercase">
                Military Insurrection
              </span>
              <h2 className="font-display text-lg font-bold text-[#1E293B]">
                Coup d&apos;État Underway!
              </h2>
            </div>
            <AlertTriangle className="h-5 w-5 text-red-600 shrink-0" />
          </div>

          <p className="text-xs leading-relaxed text-slate-600">
            Guard Loyalty collapsed.{' '}
            <span className="font-bold text-[#1E293B]">{modal.generalName}</span>{' '}
            has encircled the Presidential Palace with armored units.
          </p>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => onResolveCoup('fight')}
              className="btn-civic w-full rounded-xl border border-red-300 bg-red-50 p-3 text-left hover:bg-red-100 min-h-[48px]"
            >
              <div className="text-xs font-extrabold text-red-700">
                Order Loyalists to Fight
              </div>
              <div className="text-[11px] text-slate-600">
                Military ({state.stateMetrics.militaryStrength}%) · Failure means
                execution
              </div>
            </button>

            <button
              type="button"
              disabled={state.bankBalance < 200000}
              onClick={() => onResolveCoup('bribe')}
              className="btn-civic w-full rounded-xl border border-amber-300 bg-amber-50 p-3 text-left hover:bg-amber-100 disabled:opacity-40 min-h-[48px]"
            >
              <div className="text-xs font-extrabold text-[#B45309]">
                Bribe {modal.generalName} ($200,000)
              </div>
              <div className="text-[11px] text-slate-600">
                Buys off the coup · +22% Guard Loyalty
              </div>
            </button>

            <button
              type="button"
              onClick={() => onResolveCoup('exile')}
              className="btn-civic w-full rounded-xl border border-slate-200 bg-white p-3 text-left hover:border-slate-400 min-h-[48px]"
            >
              <div className="text-xs font-extrabold text-[#1E293B]">
                Flee Into Exile
              </div>
              <div className="text-[11px] text-slate-600">
                Lose Presidency · Escape alive with 65% of wealth
              </div>
            </button>
          </div>
        </div>
      )}

      {/* 16. HISTORIC TRANSFER OF POWER MODAL */}
      {modal.type === 'transfer_of_power' && (
        <div className="w-full max-w-sm rounded-2xl border-2 border-[#EAB308] bg-[#FAFAF9] p-4 text-[#1E293B] shadow-2xl space-y-3.5">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[10px] font-extrabold tracking-widest text-[#15803D] uppercase">
                Historic Transfer of Power
              </span>
              <h2 className="font-display text-lg font-bold text-[#1E293B]">
                Opposition Sweeps the Presidency
              </h2>
            </div>
            <Gavel className="h-5 w-5 text-[#15803D] shrink-0" />
          </div>

          <p className="text-xs leading-relaxed text-slate-600">
            You toppled the old regime, inheriting a depleted Treasury (
            <span className="font-mono-tabular font-bold text-[#B45309]">
              ${state.stateMetrics.treasury}M
            </span>
            ) and skeptical generals. Former President{' '}
            <span className="font-bold text-[#1E293B]">
              {modal.formerPresident}
            </span>{' '}
            left sealed indictments on the desk.
          </p>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() =>
                onResolveTransfer('prosecute', modal.formerPresident)
              }
              className="btn-civic w-full rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-left hover:bg-emerald-100 min-h-[48px]"
            >
              <div className="text-xs font-extrabold text-[#15803D]">
                Unseal Indictments &amp; Prosecute
              </div>
              <div className="text-[11px] text-slate-600">
                Recover $420M Treasury · +12% Approval · -8% Guard Loyalty
              </div>
            </button>

            <button
              type="button"
              onClick={() => onResolveTransfer('amnesty', modal.formerPresident)}
              className="btn-civic w-full rounded-xl border border-slate-200 bg-white p-3 text-left hover:border-slate-400 min-h-[48px]"
            >
              <div className="text-xs font-extrabold text-[#1E293B]">
                Grant Transition Amnesty
              </div>
              <div className="text-[11px] text-slate-600">
                +14% Guard Loyalty · -9% Approval
              </div>
            </button>
          </div>
        </div>
      )}

      {/* 17. SAVE / RESET MENU MODAL */}
      {modal.type === 'save_menu' && (
        <div className="w-full max-w-sm rounded-2xl border-2 border-[#15803D] bg-[#FAFAF9] p-4 text-[#1E293B] shadow-2xl space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#1E293B]">
              Save &amp; Campaign Options
            </h2>
            <button
              type="button"
              onClick={onCloseModal}
              aria-label="Close Menu"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200 hover:text-[#1E293B]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <p className="text-xs text-slate-600">
            Progress auto-saves to your browser&apos;s localStorage after every
            action and year.
          </p>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => {
                onManualSave();
                setSaveNotice(true);
                setTimeout(() => setSaveNotice(false), 1800);
              }}
              className="btn-civic flex w-full items-center justify-center gap-2 rounded-xl border border-[#1E293B] bg-[#FACC15] py-3 text-xs font-extrabold text-[#1E293B] hover:brightness-105 min-h-[44px]"
            >
              <Save className="h-4 w-4" />
              <span>{saveNotice ? 'Saved to Browser Storage' : 'Save Now'}</span>
            </button>

            <button
              type="button"
              onClick={onResetGame}
              className="btn-civic flex w-full items-center justify-center gap-2 rounded-xl border border-rose-300 bg-rose-50 py-3 text-xs font-extrabold text-rose-700 hover:bg-rose-100 min-h-[44px]"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Reset &amp; Start New Dynasty</span>
            </button>
          </div>
        </div>
      )}

      {/* 18. LEGACY / TOMBSTONE SUMMARY MODAL */}
      {modal.type === 'legacy' && (
        <div className="w-full max-w-sm rounded-2xl border-2 border-[#15803D] bg-[#FAFAF9] p-5 text-[#1E293B] shadow-2xl space-y-4">
          <div className="flex flex-col items-center text-center">
            <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#1E293B] bg-slate-100 text-[#1E293B]">
              <Skull className="h-6 w-6" />
            </div>
            <span className="text-[10px] font-extrabold tracking-widest text-[#15803D] uppercase">
              State Obituary · Generation {modal.summary.generation}
            </span>
            <h2 className="font-display mt-1 text-xl font-bold text-[#1E293B]">
              {formatPlayerDisplayName(state)}
            </h2>
            <p className="mt-1 text-xs font-semibold text-rose-600">
              {modal.summary.cause}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Highest Office</span>
              <span className="font-extrabold text-[#15803D]">
                {modal.summary.highestOffice}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Political Party</span>
              <span className="font-semibold text-slate-700">
                {modal.summary.partyName}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Years as President</span>
              <span className="font-mono-tabular font-bold text-slate-700">
                {modal.summary.yearsInPower} yrs
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Final Net Worth</span>
              <span className="font-mono-tabular font-extrabold text-[#15803D]">
                {formatMoney(modal.summary.netWorth)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">GDP Legacy</span>
              <span className="font-mono-tabular font-bold text-slate-700">
                ${modal.summary.gdpLegacy.toFixed(1)}B
              </span>
            </div>
            <div className="flex justify-between border-t border-slate-100 pt-1.5">
              <span className="text-slate-500">Legal Record</span>
              <span
                className={
                  modal.summary.sealedIndictments > 0
                    ? 'text-rose-600 font-bold'
                    : 'text-[#15803D] font-bold'
                }
              >
                {modal.summary.indictmentVerdict}
              </span>
            </div>
          </div>

          {(() => {
            const res = getCurrentResidenceSummary(state);
            const activeVeh = getActiveShowroomVehicleSpec(state);
            const houseId: HouseVisualId =
              res.officialTier === 'state_house'
                ? 'state_house'
                : res.officialTier === 'mp_residence'
                ? 'mp_residence'
                : res.officialTier === 'gov_house'
                ? 'gov_house'
                : res.mode === 'family_yard'
                ? 'family_yard'
                : res.activeProperty?.id ?? res.showroomEstate?.id ?? 'house_single_room';
            const vehId: VehicleModelId | null = activeVeh
              ? activeVeh.id
              : state.ownedAssets.includes('asset_suv')
              ? 'asset_suv'
              : state.ownedAssets.includes('asset_sedan')
              ? 'asset_sedan'
              : null;
            return (
              <div className={`grid gap-2 ${vehId ? 'grid-cols-2' : 'grid-cols-1'}`}>
                <HouseIllustration propertyId={houseId} label={res.title} />
                {vehId && (
                  <VehicleIllustration
                    modelId={vehId}
                    label={activeVeh?.name ?? 'Active Vehicle'}
                  />
                )}
              </div>
            );
          })()}

          <div className="space-y-2">
            {!modal.summary.permanent && state.children.length > 0 ? (
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={onContinueAsHeir}
                  className="btn-civic flex w-full items-center justify-center gap-2 rounded-xl border border-[#1E293B] bg-[#FACC15] py-3 text-xs font-extrabold text-[#1E293B] hover:brightness-105 min-h-[48px]"
                >
                  <Crown className="h-4 w-4" />
                  <span>
                    Continue as Heir (Gen {state.generation + 1}
                    {state.stateMetrics.onePartyState ? ' · Inherits Presidency' : ''})
                  </span>
                </button>
                <p className="text-center text-[10px] font-medium text-slate-500">
                  Heir inherits 58% cash, 85% debt, and your bitter rivals.
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-[#DC2626]/40 bg-rose-50 px-3 py-2 text-center text-[11px] font-bold text-[#DC2626]">
                {modal.summary.permanent
                  ? 'Dynasty permanently extinguished — no heir succession permitted.'
                  : 'No eligible heir left — dynasty ends here.'}
              </div>
            )}

            <button
              type="button"
              data-start="true"
              onClick={onResetGame}
              className="btn-civic flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white py-3 text-xs font-extrabold text-[#1E293B] hover:bg-slate-100 min-h-[44px]"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Start New Dynasty</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
