import React, { useEffect, useState } from 'react';
import {
  formatMoney,
  getNpcGrudge,
  hasDefaultHistoryWithLender,
  isPlayerSpouse,
  resolveActivePhoneCallAction,
  resolvePhoneTextChoice,
  startDialogueSession,
} from '../game/engine';
import type { GameState, IncomingCallState, PhoneTextState } from '../types/game';
import {
  AlertTriangle,
  Clock,
  Flame,
  Handshake,
  Heart,
  MessageCircle,
  MessageSquare,
  Phone,
  PhoneCall,
  PhoneOff,
  PhoneOutgoing,
  Scale,
  Wallet,
} from 'lucide-react';
import { CharacterPortrait } from './CharacterPortrait';

interface SmartphoneCallModalProps {
  state: GameState;
  call: IncomingCallState;
  onUpdateState: (next: GameState) => void;
}

export const SmartphoneCallModal: React.FC<SmartphoneCallModalProps> = ({
  state,
  call,
  onUpdateState,
}) => {
  const isOutgoing = call.direction === 'outgoing';
  const isConnected = call.phase === 'connected';
  const isRejected = call.phase === 'rejected';
  const isRinging = call.phase === 'ringing';
  const [seconds, setSeconds] = useState(0);

  const subject =
    call.callSubject ??
    (call.callerKind === 'bank'
      ? 'bank_collections'
      : call.callerKind === 'police'
      ? 'police_warning'
      : isOutgoing
      ? 'contact'
      : 'ally_debt');

  const contact = call.contactId
    ? (state.phoneContacts ?? []).find((c) => c.id === call.contactId) ?? null
    : null;
  const isPolitician = contact?.roleType === 'politician';
  const trustValue = contact?.trust ?? 0;

  // Live connected call duration timer
  useEffect(() => {
    if (!isConnected) {
      setSeconds(0);
      return;
    }
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [isConnected]);

  // Brief realistic ringing state on outgoing calls before connecting or voicemail
  useEffect(() => {
    if (!isOutgoing || !isRinging) return;
    const timer = window.setTimeout(() => {
      onUpdateState(resolveActivePhoneCallAction(state, 'connect_outgoing'));
    }, 850);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOutgoing, isRinging, call.loanId, call.contactId]);

  const mins = Math.floor(seconds / 60);
  const secs = String(seconds % 60).padStart(2, '0');
  const canPayFull = call.amountOwed > 0 && state.bankBalance >= call.amountOwed;
  const canAffordPartBank =
    subject === 'bank_collections' && call.amountOwed > 0 && state.bankBalance > 0;
  const isSpouseCall = isPlayerSpouse(state, contact ?? { id: call.contactId, name: call.callerName });
  const hasGrudge = Boolean(getNpcGrudge(state, contact ?? { id: call.contactId, name: call.callerName }));
  const hasDefaulted = hasDefaultHistoryWithLender(state, call.contactId, call.callerName);
  const canBorrowAlly = subject === 'contact' && trustValue >= 25 && !isSpouseCall && !hasGrudge && !hasDefaulted;

  const isPolice =
    subject === 'police_warning' ||
    subject === 'assault_arrest' ||
    call.callerKind === 'police';
  const isBank = subject === 'bank_collections' || call.callerKind === 'bank';

  const statusPillText = isConnected
    ? `Connected · ${mins}:${secs}`
    : isRejected
    ? 'Call Not Answered'
    : isOutgoing
    ? 'Calling... Ringing...'
    : 'Incoming Call...';

  const statusPillCls = isConnected
    ? 'bg-[#15803D] text-white'
    : isRejected
    ? 'bg-rose-600 text-white'
    : isPolice
    ? 'bg-rose-600 text-white animate-pulse'
    : 'bg-[#FACC15] text-[#1E293B] animate-pulse';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${isOutgoing ? 'Outgoing' : 'Incoming'} Call with ${call.callerName}`}
      data-testid="smartphone-call-modal"
      data-call-direction={isOutgoing ? 'outgoing' : 'incoming'}
      data-call-phase={call.phase}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
    >
      <div
        data-testid="smartphone-call-card"
        className="flex max-h-[85vh] w-full max-w-[360px] flex-col overflow-hidden rounded-3xl border-4 border-slate-900 bg-gradient-to-b from-[#061811] via-[#0B251B] to-[#04100B] text-white shadow-2xl"
      >
        {/* Top Status & Network Strip */}
        <div className="flex shrink-0 items-center justify-between border-b border-white/10 bg-black/25 px-4 py-2.5 text-[10.5px] font-bold text-emerald-200/80">
          <span>BW-Mobile · HD</span>
          <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[9.5px] font-extrabold uppercase tracking-wider text-[#FACC15]">
            {isOutgoing ? 'Outgoing Call' : 'Incoming Call'}
          </span>
          <span>5G</span>
        </div>

        {/* Center Caller Stage (scrollable if needed on small screens) */}
        <div className="thin-scroll flex flex-1 flex-col items-center overflow-y-auto px-4 py-4 text-center">
          <div
            data-testid="call-status-pill"
            className={`mb-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-wider shadow-md ${statusPillCls}`}
          >
            {isConnected ? (
              <>
                <PhoneCall className="h-3.5 w-3.5" />
                <span className="font-mono-tabular">{statusPillText}</span>
              </>
            ) : isRejected ? (
              <>
                <PhoneOff className="h-3.5 w-3.5" />
                <span>{statusPillText}</span>
              </>
            ) : isOutgoing ? (
              <>
                <PhoneOutgoing className="h-3.5 w-3.5" />
                <span>{statusPillText}</span>
              </>
            ) : (
              <>
                <Phone className="h-3.5 w-3.5" />
                <span>{statusPillText}</span>
              </>
            )}
          </div>

          <div
            className={`rounded-3xl p-1 transition-all ${
              isRinging
                ? isPolice
                  ? 'ring-4 ring-rose-500/70 animate-pulse'
                  : 'ring-4 ring-[#FACC15]/60 animate-pulse'
                : 'ring-2 ring-[#15803D]/70'
            }`}
          >
            <CharacterPortrait
              kind={call.callerKind}
              seed={contact?.id ?? call.contactId ?? call.callerName}
              gender={contact?.gender}
              role={
                isSpouseCall
                  ? 'spouse'
                  : isPolice
                  ? 'police'
                  : isBank
                  ? 'bank'
                  : call.callerKind === 'sheriff'
                  ? 'sheriff'
                  : isPolitician
                  ? 'politician'
                  : call.callerKind === 'worker'
                  ? 'worker'
                  : 'ally'
              }
              mood={
                isRejected ||
                hasGrudge ||
                subject === 'bank_collections' ||
                subject === 'sheriff_warning' ||
                subject === 'ally_debt' ||
                subject === 'scammed_client' ||
                subject === 'manager_confrontation' ||
                subject === 'spouse_affair' ||
                subject === 'npc_owed_demand'
                  ? 'angry'
                  : isPolice
                  ? 'stern'
                  : subject === 'npc_borrow_request' || hasDefaulted
                  ? 'worried'
                  : isConnected && (isSpouseCall || trustValue >= 65)
                  ? 'happy'
                  : 'neutral'
              }
              wealthTier={call.wealthTier ?? contact?.wealthTier}
              size={92}
            />
          </div>

          <h2
            data-testid="call-caller-name"
            className="mt-2.5 font-display text-xl font-extrabold tracking-tight text-white"
          >
            {call.callerName}
          </h2>

          <div className="mt-1 inline-flex flex-wrap items-center justify-center gap-1.5">
            <span className="rounded-lg bg-white/10 px-2 py-0.5 text-[11px] font-extrabold text-[#FACC15]">
              {call.roleTitle ?? call.callerBadge}
            </span>
            {call.phoneNumber && (
              <span className="rounded-lg border border-emerald-700/40 bg-emerald-950/80 px-2 py-0.5 font-mono-tabular text-[11px] font-bold text-emerald-200">
                {call.phoneNumber}
              </span>
            )}
          </div>

          {call.amountOwed > 0 && (
            <div className="mt-2 rounded-full border border-amber-400/35 bg-amber-500/15 px-3 py-0.5 font-mono-tabular text-[11px] font-extrabold text-[#FACC15]">
              {isPolice
                ? `Potential Fine: ${formatMoney(call.amountOwed)}`
                : `Owed: ${formatMoney(call.amountOwed)} · Due ${call.dueYear}`}
            </div>
          )}

          {/* Contextual Dialogue Bubble / Pre-Connect Prompt */}
          {isConnected || isRejected ? (
            <div
              data-testid="call-live-quote"
              className="mt-3 w-full rounded-2xl border-2 border-[#FACC15]/70 bg-[#FAFAF9] p-3 text-left text-xs font-semibold leading-relaxed text-[#1E293B] shadow-xl"
            >
              <p className="italic">&ldquo;{call.lineText}&rdquo;</p>
              {call.pendingPoliceReport && (
                <div className="mt-2 flex items-center gap-1.5 rounded-lg bg-rose-100 px-2.5 py-1.5 text-[10.5px] font-extrabold text-rose-800">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  <span>Call recorded! Police Cyber Unit is dialing you next...</span>
                </div>
              )}
            </div>
          ) : (
            <div className="mt-3 w-full rounded-2xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-xs font-semibold leading-relaxed text-emerald-100/90">
              {isOutgoing
                ? `Dialing ${call.callerName}${call.phoneNumber ? ` (${call.phoneNumber})` : ''}... Wait for them to pick up.`
                : isPolice
                ? 'Official Botswana Police Service call regarding a filed cyber-harassment complaint.'
                : isBank
                ? 'National Commercial Bank Collections Department calling about an overdue non-student loan.'
                : 'Personal call regarding an overdue loan. Answer to respond or decline.'}
            </div>
          )}
        </div>

        {/* Bottom Controls Stage */}
        <div className="shrink-0 space-y-2 border-t border-white/10 bg-black/20 px-4 py-3">
        {isRinging && !isOutgoing && (
          <div className="grid grid-cols-2 gap-4">
            <button
              type="button"
              data-testid="call-decline-btn"
              onClick={() =>
                onUpdateState(resolveActivePhoneCallAction(state, 'decline'))
              }
              className="btn-civic flex min-h-[58px] flex-col items-center justify-center gap-1 rounded-2xl bg-rose-600 py-3 text-xs font-extrabold text-white shadow-lg hover:bg-rose-500"
            >
              <PhoneOff className="h-5 w-5" />
              <span>Decline</span>
            </button>
            <button
              type="button"
              data-testid="call-answer-btn"
              onClick={() =>
                onUpdateState(resolveActivePhoneCallAction(state, 'answer'))
              }
              className="btn-civic flex min-h-[58px] flex-col items-center justify-center gap-1 rounded-2xl bg-[#15803D] py-3 text-xs font-extrabold text-white shadow-lg hover:bg-emerald-600"
            >
              <PhoneCall className="h-5 w-5" />
              <span>Answer</span>
            </button>
          </div>
        )}

        {isRinging && isOutgoing && (
          <button
            type="button"
            data-testid="call-cancel-btn"
            onClick={() =>
              onUpdateState(resolveActivePhoneCallAction(state, 'cancel_outgoing'))
            }
            className="btn-civic flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-rose-600 py-3 text-sm font-extrabold text-white shadow-lg hover:bg-rose-500"
          >
            <PhoneOff className="h-5 w-5" />
            <span>Cancel Call</span>
          </button>
        )}

        {isRejected && (
          <button
            type="button"
            data-testid="call-close-rejected-btn"
            onClick={() =>
              onUpdateState(resolveActivePhoneCallAction(state, 'cancel_outgoing'))
            }
            className="btn-civic flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-rose-600 py-3 text-sm font-extrabold text-white shadow-lg hover:bg-rose-500"
          >
            <PhoneOff className="h-5 w-5" />
            <span>End Call</span>
          </button>
        )}

        {isConnected && subject === 'bank_collections' && (
          <div className="space-y-2">
            <button
              type="button"
              data-testid="call-pay-now-btn"
              disabled={!canAffordPartBank}
              onClick={() =>
                onUpdateState(
                  resolveActivePhoneCallAction(state, 'pay_now', {
                    amount: Math.min(state.bankBalance, call.amountOwed),
                  })
                )
              }
              className="btn-civic flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-[#15803D] py-2.5 text-xs font-extrabold text-white hover:bg-emerald-600 disabled:opacity-40"
            >
              <Wallet className="h-4 w-4" />
              <span>
                {canPayFull
                  ? `Pay Full Debt (${formatMoney(call.amountOwed)})`
                  : canAffordPartBank
                  ? `Pay Available Cash (${formatMoney(state.bankBalance)})`
                  : `Need Funds (${formatMoney(call.amountOwed)})`}
              </span>
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="call-promise-later-btn"
                onClick={() =>
                  onUpdateState(resolveActivePhoneCallAction(state, 'promise_later'))
                }
                className="btn-civic flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border border-[#1E293B] bg-[#FACC15] py-2 text-xs font-extrabold text-[#1E293B] hover:brightness-105"
              >
                <Clock className="h-4 w-4" />
                <span>Promise to Pay Later</span>
              </button>
              <button
                type="button"
                data-testid="call-rubbish-btn"
                onClick={() =>
                  onUpdateState(resolveActivePhoneCallAction(state, 'talk_rubbish'))
                }
                className="btn-civic flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border border-amber-400/50 bg-amber-500/20 py-2 text-xs font-extrabold text-[#FACC15] hover:bg-amber-500/30"
              >
                <Flame className="h-4 w-4" />
                <span>Talk Rubbish</span>
              </button>
            </div>
            <button
              type="button"
              data-testid="call-negotiate-live-btn"
              onClick={() => {
                const res = startDialogueSession(state, {
                  channel: 'phone',
                  goal: 'payment_extension',
                  targetId: call.loanId || 'bank_collections',
                  targetKind: 'bank',
                  targetName: call.callerName,
                  targetRole: call.callerBadge,
                  loanId: call.loanId,
                  requestedAmount: call.amountOwed,
                });
                if (res.ok) onUpdateState(res.state);
              }}
              className="btn-civic flex min-h-[42px] w-full items-center justify-center gap-2 rounded-2xl border border-emerald-400/50 bg-emerald-600/25 py-2 text-xs font-extrabold text-emerald-100 hover:bg-emerald-600/40"
            >
              <Handshake className="h-4 w-4" />
              <span>Negotiate Live (Branching Dialogue)</span>
            </button>
            <button
              type="button"
              data-testid="call-hangup-btn"
              onClick={() =>
                onUpdateState(resolveActivePhoneCallAction(state, 'hang_up'))
              }
              className="btn-civic flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-rose-600 py-2.5 text-xs font-extrabold text-white hover:bg-rose-500"
            >
              <PhoneOff className="h-4 w-4" />
              <span>Hang Up</span>
            </button>
          </div>
        )}

        {isConnected && subject === 'ally_debt' && (
          <div className="space-y-2">
            <button
              type="button"
              data-testid="call-pay-now-btn"
              disabled={!canPayFull}
              onClick={() =>
                onUpdateState(resolveActivePhoneCallAction(state, 'pay_now'))
              }
              className="btn-civic flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-[#15803D] py-2.5 text-xs font-extrabold text-white hover:bg-emerald-600 disabled:opacity-40"
            >
              <Wallet className="h-4 w-4" />
              <span>
                {canPayFull
                  ? `Pay Now (${formatMoney(call.amountOwed)})`
                  : `Need ${formatMoney(call.amountOwed)} to Pay`}
              </span>
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="call-ask-time-btn"
                onClick={() =>
                  onUpdateState(resolveActivePhoneCallAction(state, 'promise_later'))
                }
                className="btn-civic flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border border-[#1E293B] bg-[#FACC15] py-2 text-xs font-extrabold text-[#1E293B] hover:brightness-105"
              >
                <Clock className="h-4 w-4" />
                <span>
                  {call.extensionAllowed ? 'Ask for More Time (+1 yr)' : 'Beg for Extension'}
                </span>
              </button>
              <button
                type="button"
                data-testid="call-rubbish-btn"
                onClick={() =>
                  onUpdateState(resolveActivePhoneCallAction(state, 'talk_rubbish'))
                }
                className="btn-civic flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border border-amber-400/50 bg-amber-500/20 py-2 text-xs font-extrabold text-[#FACC15] hover:bg-amber-500/30"
              >
                <Flame className="h-4 w-4" />
                <span>Talk Rubbish</span>
              </button>
            </div>
            <button
              type="button"
              data-testid="call-negotiate-live-btn"
              onClick={() => {
                const res = startDialogueSession(state, {
                  channel: 'phone',
                  goal: 'payment_extension',
                  targetId: call.contactId || call.loanId,
                  targetKind: 'ally',
                  targetName: call.callerName,
                  targetRole: call.callerBadge,
                  loanId: call.loanId,
                  requestedAmount: call.amountOwed,
                });
                if (res.ok) onUpdateState(res.state);
              }}
              className="btn-civic flex min-h-[42px] w-full items-center justify-center gap-2 rounded-2xl border border-emerald-400/50 bg-emerald-600/25 py-2 text-xs font-extrabold text-emerald-100 hover:bg-emerald-600/40"
            >
              <Handshake className="h-4 w-4" />
              <span>Negotiate Live (Branching Dialogue)</span>
            </button>
            <button
              type="button"
              data-testid="call-hangup-btn"
              onClick={() =>
                onUpdateState(resolveActivePhoneCallAction(state, 'hang_up'))
              }
              className="btn-civic flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-rose-600 py-2.5 text-xs font-extrabold text-white hover:bg-rose-500"
            >
              <PhoneOff className="h-4 w-4" />
              <span>Hang Up</span>
            </button>
          </div>
        )}

        {isConnected && subject === 'police_warning' && (
          <div className="space-y-2">
            <button
              type="button"
              data-testid="call-police-summons-btn"
              onClick={() =>
                onUpdateState(resolveActivePhoneCallAction(state, 'police_accept_summons'))
              }
              className="btn-civic flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-[#1E293B] bg-[#FACC15] py-2.5 text-xs font-extrabold text-[#1E293B] hover:brightness-105"
            >
              <Scale className="h-4 w-4" />
              <span>Accept Court Summons &amp; Appear Before Judge</span>
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="call-rubbish-btn"
                onClick={() =>
                  onUpdateState(resolveActivePhoneCallAction(state, 'talk_rubbish'))
                }
                className="btn-civic flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border border-amber-400/50 bg-amber-500/20 py-2 text-xs font-extrabold text-[#FACC15] hover:bg-amber-500/30"
              >
                <Flame className="h-4 w-4" />
                <span>Argue With Police</span>
              </button>
              <button
                type="button"
                data-testid="call-hangup-btn"
                onClick={() =>
                  onUpdateState(resolveActivePhoneCallAction(state, 'hang_up'))
                }
                className="btn-civic flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl bg-rose-600 py-2 text-xs font-extrabold text-white hover:bg-rose-500"
              >
                <PhoneOff className="h-4 w-4" />
                <span>Hang Up</span>
              </button>
            </div>
          </div>
        )}

        {isConnected && subject === 'contact' && (
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="call-chat-btn"
                onClick={() =>
                  onUpdateState(resolveActivePhoneCallAction(state, 'chat'))
                }
                className="btn-civic flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl bg-[#15803D] py-2 text-xs font-extrabold text-white hover:bg-emerald-600"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Chat / Catch Up</span>
              </button>
              {isSpouseCall ? (
                <div
                  data-testid="call-spouse-loan-disabled"
                  className="flex min-h-[44px] items-center justify-center rounded-2xl border border-white/15 bg-white/10 px-2 py-2 text-center text-[10px] font-bold text-emerald-100/80"
                >
                  Spouse — Loans Unavailable
                </div>
              ) : (
                <button
                  type="button"
                  data-testid="call-ask-loan-btn"
                  disabled={!canBorrowAlly && !hasGrudge && !hasDefaulted}
                  onClick={() =>
                    onUpdateState(resolveActivePhoneCallAction(state, 'ask_loan'))
                  }
                  className="btn-civic flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border border-[#1E293B] bg-[#FACC15] py-2 text-xs font-extrabold text-[#1E293B] hover:brightness-105 disabled:border-white/15 disabled:bg-white/10 disabled:text-emerald-100/70 disabled:opacity-100"
                >
                  <Wallet className="h-4 w-4" />
                  <span>
                    {hasGrudge
                      ? 'Refused (Grudge)'
                      : hasDefaulted
                      ? 'Refused (Default)'
                      : canBorrowAlly
                      ? 'Ask for Loan'
                      : 'Loan (Need 25+ Trust)'}
                  </span>
                </button>
              )}
              <button
                type="button"
                data-testid="call-flirt-btn"
                disabled={isPolitician}
                onClick={() =>
                  onUpdateState(resolveActivePhoneCallAction(state, 'flirt'))
                }
                className="btn-civic flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border border-rose-400/50 bg-rose-500/20 py-2 text-xs font-extrabold text-rose-100 hover:bg-rose-500/30 disabled:opacity-40"
              >
                <Heart className="h-4 w-4" />
                <span>{isPolitician ? 'No Dating (Pol)' : 'Flirt / Ask Out'}</span>
              </button>
              <button
                type="button"
                data-testid="call-rubbish-btn"
                onClick={() =>
                  onUpdateState(resolveActivePhoneCallAction(state, 'talk_rubbish'))
                }
                className="btn-civic flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border border-amber-400/50 bg-amber-500/20 py-2 text-xs font-extrabold text-[#FACC15] hover:bg-amber-500/30"
              >
                <Flame className="h-4 w-4" />
                <span>Talk Rubbish / Insult</span>
              </button>
            </div>
            <button
              type="button"
              data-testid="call-negotiate-live-btn"
              onClick={() => {
                const res = startDialogueSession(state, {
                  channel: 'phone',
                  goal: hasGrudge ? 'settle_dispute' : 'chat',
                  targetId: call.contactId || call.callerName,
                  targetKind: isPolitician ? 'politician' : 'contact',
                  targetName: call.callerName,
                  targetRole: call.roleTitle ?? call.callerBadge,
                });
                if (res.ok) onUpdateState(res.state);
              }}
              className="btn-civic flex min-h-[42px] w-full items-center justify-center gap-2 rounded-2xl border border-emerald-400/50 bg-emerald-600/25 py-2 text-xs font-extrabold text-emerald-100 hover:bg-emerald-600/40"
            >
              <Handshake className="h-4 w-4" />
              <span>Deep Conversation (Mood &amp; Choices)</span>
            </button>
            {call.amountOwed > 0 && (
              <button
                type="button"
                data-testid="call-pay-now-btn"
                disabled={!canPayFull}
                onClick={() =>
                  onUpdateState(resolveActivePhoneCallAction(state, 'pay_now'))
                }
                className="btn-civic flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl bg-[#15803D] py-2 text-xs font-extrabold text-white hover:bg-emerald-600 disabled:opacity-40"
              >
                <Wallet className="h-4 w-4" />
                <span>Pay Back Debt ({formatMoney(call.amountOwed)})</span>
              </button>
            )}
            <button
              type="button"
              data-testid="call-hangup-btn"
              onClick={() =>
                onUpdateState(resolveActivePhoneCallAction(state, 'hang_up'))
              }
              className="btn-civic flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-rose-600 py-2.5 text-sm font-extrabold text-white shadow-lg hover:bg-rose-500"
            >
              <PhoneOff className="h-5 w-5" />
              <span>Hang Up</span>
            </button>
          </div>
        )}

        {isConnected && subject === 'assault_arrest' && (
          <div className="space-y-2">
            <button
              type="button"
              data-testid="call-assault-bail-btn"
              disabled={state.bankBalance < call.amountOwed}
              onClick={() =>
                onUpdateState(resolveActivePhoneCallAction(state, 'pay_now'))
              }
              className="btn-civic flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-[#15803D] py-2 text-xs font-extrabold text-white hover:bg-emerald-600 disabled:opacity-40"
            >
              <Wallet className="h-4 w-4" />
              <span>Pay Police Bail ({formatMoney(call.amountOwed)})</span>
            </button>
            <button
              type="button"
              data-testid="call-assault-court-btn"
              onClick={() =>
                onUpdateState(resolveActivePhoneCallAction(state, 'police_accept_summons'))
              }
              className="btn-civic flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border border-[#1E293B] bg-[#FACC15] py-2 text-xs font-extrabold text-[#1E293B] hover:brightness-105"
            >
              <Scale className="h-4 w-4" />
              <span>Appear in Magistrate Court</span>
            </button>
          </div>
        )}

        {isConnected && subject === 'sheriff_warning' && (
          <div className="space-y-2">
            {call.amountOwed > 0 && (
              <button
                type="button"
                data-testid="call-sheriff-pay-btn"
                disabled={state.bankBalance <= 0}
                onClick={() =>
                  onUpdateState(resolveActivePhoneCallAction(state, 'pay_now'))
                }
                className="btn-civic flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-[#15803D] py-2 text-xs font-extrabold text-white hover:bg-emerald-600 disabled:opacity-40"
              >
                <Wallet className="h-4 w-4" />
                <span>Pay Toward Judgment ({formatMoney(Math.min(state.bankBalance, call.amountOwed))})</span>
              </button>
            )}
            <button
              type="button"
              data-testid="call-hangup-btn"
              onClick={() =>
                onUpdateState(resolveActivePhoneCallAction(state, 'hang_up'))
              }
              className="btn-civic flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl bg-rose-600 py-2 text-xs font-extrabold text-white hover:bg-rose-500"
            >
              <PhoneOff className="h-4 w-4" />
              <span>Acknowledge &amp; Hang Up</span>
            </button>
          </div>
        )}

        {isConnected && subject === 'npc_borrow_request' && (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              data-testid="call-lend-npc-btn"
              disabled={state.bankBalance < (call.borrowAmount ?? call.amountOwed)}
              onClick={() =>
                onUpdateState(resolveActivePhoneCallAction(state, 'pay_now'))
              }
              className="btn-civic flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl bg-[#15803D] py-2 text-xs font-extrabold text-white hover:bg-emerald-600 disabled:opacity-40"
            >
              <Wallet className="h-4 w-4" />
              <span>Lend {formatMoney(call.borrowAmount ?? call.amountOwed)}</span>
            </button>
            <button
              type="button"
              data-testid="call-decline-npc-btn"
              onClick={() =>
                onUpdateState(resolveActivePhoneCallAction(state, 'decline'))
              }
              className="btn-civic flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl bg-rose-600 py-2 text-xs font-extrabold text-white hover:bg-rose-500"
            >
              <PhoneOff className="h-4 w-4" />
              <span>Decline</span>
            </button>
          </div>
        )}

        {isConnected && subject === 'npc_owed_demand' && (
          <div className="space-y-2">
            <button
              type="button"
              data-testid="call-sue-npc-btn"
              onClick={() =>
                onUpdateState(resolveActivePhoneCallAction(state, 'police_accept_summons'))
              }
              className="btn-civic flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl border border-[#1E293B] bg-[#FACC15] py-2 text-xs font-extrabold text-[#1E293B] hover:brightness-105"
            >
              <Scale className="h-4 w-4" />
              <span>Sue {call.callerName} in Court</span>
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  onUpdateState(resolveActivePhoneCallAction(state, 'promise_later'))
                }
                className="btn-civic flex min-h-[42px] items-center justify-center gap-1 rounded-2xl bg-[#15803D] py-2 text-xs font-extrabold text-white"
              >
                <Wallet className="h-3.5 w-3.5" />
                <span>Demand Again</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateState(resolveActivePhoneCallAction(state, 'hang_up'))
                }
                className="btn-civic flex min-h-[42px] items-center justify-center gap-1 rounded-2xl bg-rose-600 py-2 text-xs font-extrabold text-white"
              >
                <PhoneOff className="h-3.5 w-3.5" />
                <span>Hang Up</span>
              </button>
            </div>
          </div>
        )}

        {isConnected && subject === 'scammed_client' && (
          <div className="space-y-2">
            <button
              type="button"
              data-testid="call-scammed-court-btn"
              onClick={() =>
                onUpdateState(resolveActivePhoneCallAction(state, 'police_accept_summons'))
              }
              className="btn-civic flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-[#1E293B] bg-[#FACC15] py-2.5 text-xs font-extrabold text-[#1E293B] hover:brightness-105"
            >
              <Scale className="h-4 w-4" />
              <span>Appear Before Judge (Small Claims)</span>
            </button>
          </div>
        )}

        {isConnected && subject === 'manager_confrontation' && (
          <div className="space-y-2">
            <button
              type="button"
              data-testid="call-sue-manager-btn"
              onClick={() =>
                onUpdateState(resolveActivePhoneCallAction(state, 'police_accept_summons'))
              }
              className="btn-civic flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl border border-[#1E293B] bg-[#FACC15] py-2 text-xs font-extrabold text-[#1E293B] hover:brightness-105"
            >
              <Scale className="h-4 w-4" />
              <span>Send Manager to Court</span>
            </button>
            <button
              type="button"
              data-testid="call-interrogate-manager-live-btn"
              onClick={() => {
                const res = startDialogueSession(state, {
                  channel: 'phone',
                  goal: 'confront_manager',
                  targetId: call.entityId || call.callerName,
                  targetKind: 'manager',
                  targetName: call.callerName,
                  targetRole: call.callerBadge,
                  entityId: call.entityId,
                  statementEntryId: call.statementEntryId,
                  requestedAmount: call.amountOwed,
                });
                if (res.ok) onUpdateState(res.state);
              }}
              className="btn-civic flex min-h-[42px] w-full items-center justify-center gap-2 rounded-2xl border border-emerald-400/50 bg-emerald-600/25 py-2 text-xs font-extrabold text-emerald-100 hover:bg-emerald-600/40"
            >
              <Handshake className="h-4 w-4" />
              <span>Interrogate Live for Restitution</span>
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="call-fire-manager-btn"
                onClick={() =>
                  onUpdateState(resolveActivePhoneCallAction(state, 'decline'))
                }
                className="btn-civic flex min-h-[42px] items-center justify-center gap-1 rounded-2xl bg-rose-600 py-2 text-xs font-extrabold text-white"
              >
                <Flame className="h-3.5 w-3.5" />
                <span>Fire Manager</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateState(resolveActivePhoneCallAction(state, 'hang_up'))
                }
                className="btn-civic flex min-h-[42px] items-center justify-center gap-1 rounded-2xl border border-white/25 bg-white/10 py-2 text-xs font-extrabold text-white"
              >
                <PhoneOff className="h-3.5 w-3.5" />
                <span>Hang Up</span>
              </button>
            </div>
          </div>
        )}
        </div>
      </div>
    </div>
  );
};

interface PhoneTextNotificationModalProps {
  state: GameState;
  message: PhoneTextState;
  onUpdateState: (next: GameState) => void;
}

export const PhoneTextNotificationModal: React.FC<PhoneTextNotificationModalProps> = ({
  state,
  message,
  onUpdateState,
}) => {
  const canPayFull = state.bankBalance >= message.amountOwed;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Text message from ${message.senderName}`}
      data-testid="phone-text-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#061811]/85 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-xs overflow-hidden rounded-[26px] border-2 border-[#FACC15] bg-[#1E293B] text-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 bg-[#0F172A] px-4 py-2 text-[10px] font-extrabold">
          <span className="inline-flex items-center gap-1.5 text-[#FACC15]">
            <MessageSquare className="h-3.5 w-3.5" />
            <span>NEW MESSAGE</span>
          </span>
          <span className="font-mono-tabular text-slate-400">{message.timestamp}</span>
        </div>

        <div className="space-y-3 p-4">
          <div className="flex items-center gap-2.5">
            <CharacterPortrait
              kind={message.senderKind}
              seed={message.senderName}
              mood={message.senderKind === 'sheriff' ? 'angry' : 'stern'}
              wealthTier={message.wealthTier}
              size={48}
            />
            <div className="min-w-0">
              <div className="truncate text-xs font-extrabold text-white">
                {message.senderName}
              </div>
              <div className="text-[10px] font-bold text-[#FACC15]">
                {message.senderBadge}
              </div>
              <div className="font-mono-tabular text-[9.5px] font-bold text-rose-300">
                Balance: {formatMoney(message.amountOwed)} · Due {message.dueYear}
              </div>
            </div>
          </div>

          <div className="rounded-2xl rounded-tl-sm bg-[#FAFAF9] px-3 py-2.5 text-xs font-semibold italic leading-snug text-[#1E293B]">
            &ldquo;{message.messageText}&rdquo;
          </div>

          <div className="space-y-1.5">
            <button
              type="button"
              disabled={!canPayFull}
              onClick={() =>
                onUpdateState(resolvePhoneTextChoice(state, message.loanId, 'pay_now'))
              }
              className="btn-civic w-full rounded-xl bg-[#15803D] py-2 text-xs font-extrabold text-white hover:bg-emerald-600 disabled:opacity-40"
            >
              {canPayFull
                ? `Pay Now (${formatMoney(message.amountOwed)})`
                : `Insufficient Cash (${formatMoney(message.amountOwed)})`}
            </button>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() =>
                  onUpdateState(resolvePhoneTextChoice(state, message.loanId, 'ask_time'))
                }
                className="btn-civic rounded-xl border border-[#1E293B] bg-[#FACC15] py-2 text-[11px] font-extrabold text-[#1E293B]"
              >
                Ask for Time
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateState(resolvePhoneTextChoice(state, message.loanId, 'ignore'))
                }
                className="btn-civic rounded-xl bg-rose-600 py-2 text-[11px] font-extrabold text-white"
              >
                Ignore
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
