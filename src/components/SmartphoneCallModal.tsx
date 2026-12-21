import React, { useEffect, useState } from 'react';
import {
  formatMoney,
  resolveIncomingCallChoice,
  resolvePhoneTextChoice,
} from '../game/engine';
import type { GameState, IncomingCallState, PhoneTextState } from '../types/game';
import {
  Clock,
  MessageSquare,
  Phone,
  PhoneCall,
  PhoneOff,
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
  const isConnected = call.phase === 'connected';
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!isConnected) {
      setSeconds(0);
      return;
    }
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [isConnected]);

  const mins = Math.floor(seconds / 60);
  const secs = String(seconds % 60).padStart(2, '0');
  const canPayFull = state.bankBalance >= call.amountOwed;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Incoming Call from ${call.callerName}`}
      data-testid="smartphone-call-modal"
      className="absolute inset-0 z-50 flex items-center justify-center bg-[#0F172A]/85 p-4 backdrop-blur-xs"
    >
      {/* Sleek Smartphone Frame */}
      <div className="w-full max-w-[300px] overflow-hidden rounded-[34px] border-[5px] border-[#1E293B] bg-gradient-to-b from-[#0F172A] via-[#1E293B] to-[#064E3B] text-white shadow-2xl">
        {/* Top Notch & Status */}
        <div className="flex items-center justify-between px-5 pt-2.5 pb-1 text-[9.5px] font-bold text-slate-300">
          <span>BW-Mobile</span>
          <div className="h-3.5 w-16 rounded-full bg-black/70" />
          <span>5G</span>
        </div>

        {/* Caller Header */}
        <div className="flex flex-col items-center px-5 pt-4 pb-3 text-center space-y-2">
          <div
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
              isConnected
                ? 'bg-[#15803D] text-white'
                : 'bg-[#FACC15] text-[#1E293B] animate-pulse'
            }`}
          >
            {isConnected ? (
              <>
                <PhoneCall className="h-3 w-3" />
                <span className="font-mono-tabular">Connected · {mins}:{secs}</span>
              </>
            ) : (
              <>
                <Phone className="h-3 w-3" />
                <span>Incoming Call...</span>
              </>
            )}
          </div>

          <div className={isConnected ? '' : 'ring-4 ring-[#FACC15]/50 rounded-2xl animate-pulse'}>
            <CharacterPortrait
              kind={call.callerKind}
              wealthTier={call.wealthTier}
              size={84}
            />
          </div>

          <div>
            <h2 className="font-display text-lg font-extrabold leading-tight text-white">
              {call.callerName}
            </h2>
            <div className="text-[11px] font-bold text-[#FACC15]">
              {call.callerBadge}
            </div>
            <div className="mt-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-mono-tabular font-bold text-emerald-200">
              Owed: {formatMoney(call.amountOwed)} · Due {call.dueYear}
            </div>
          </div>
        </div>

        {/* Connected Speech Bubble or Ringing Prompt */}
        <div className="px-4 pb-4">
          {!isConnected ? (
            <div className="space-y-4">
              <div className="rounded-2xl border border-white/15 bg-white/10 px-3 py-2 text-center text-[11px] font-semibold text-slate-200">
                Personal call regarding an overdue loan. Answer to talk or decline at a heavy trust penalty.
              </div>
              <div className="grid grid-cols-2 gap-4 pt-1">
                <button
                  type="button"
                  data-testid="call-decline-btn"
                  onClick={() =>
                    onUpdateState(resolveIncomingCallChoice(state, call.loanId, 'decline'))
                  }
                  className="btn-civic flex flex-col items-center justify-center gap-1 rounded-2xl bg-rose-600 py-3 text-xs font-extrabold text-white hover:bg-rose-500"
                >
                  <PhoneOff className="h-5 w-5" />
                  <span>Decline</span>
                </button>
                <button
                  type="button"
                  data-testid="call-answer-btn"
                  onClick={() =>
                    onUpdateState(resolveIncomingCallChoice(state, call.loanId, 'answer'))
                  }
                  className="btn-civic flex flex-col items-center justify-center gap-1 rounded-2xl bg-[#15803D] py-3 text-xs font-extrabold text-white hover:bg-emerald-600"
                >
                  <PhoneCall className="h-5 w-5" />
                  <span>Answer</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div
                data-testid="call-live-quote"
                className="rounded-2xl border border-[#FACC15]/50 bg-[#FAFAF9] p-3 text-xs font-semibold italic leading-relaxed text-[#1E293B] shadow-md"
              >
                &ldquo;{call.lineText}&rdquo;
              </div>
              <div className="space-y-1.5">
                <button
                  type="button"
                  data-testid="call-pay-now-btn"
                  disabled={!canPayFull}
                  onClick={() =>
                    onUpdateState(resolveIncomingCallChoice(state, call.loanId, 'pay_now'))
                  }
                  className="btn-civic flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#15803D] py-2.5 text-xs font-extrabold text-white hover:bg-emerald-600 disabled:opacity-40"
                >
                  <Wallet className="h-4 w-4" />
                  <span>
                    {canPayFull
                      ? `Pay Now (${formatMoney(call.amountOwed)})`
                      : `Need ${formatMoney(call.amountOwed)} to Pay`}
                  </span>
                </button>
                <button
                  type="button"
                  data-testid="call-ask-time-btn"
                  onClick={() =>
                    onUpdateState(resolveIncomingCallChoice(state, call.loanId, 'ask_time'))
                  }
                  className="btn-civic flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#1E293B] bg-[#FACC15] py-2 text-xs font-extrabold text-[#1E293B] hover:brightness-105"
                >
                  <Clock className="h-3.5 w-3.5" />
                  <span>
                    {call.extensionAllowed ? 'Ask for More Time (+1 yr)' : 'Beg for Extension'}
                  </span>
                </button>
                <button
                  type="button"
                  data-testid="call-hangup-btn"
                  onClick={() =>
                    onUpdateState(resolveIncomingCallChoice(state, call.loanId, 'hang_up'))
                  }
                  className="btn-civic flex w-full items-center justify-center gap-1.5 rounded-xl bg-rose-600/90 py-2 text-xs font-extrabold text-white hover:bg-rose-500"
                >
                  <PhoneOff className="h-3.5 w-3.5" />
                  <span>Hang Up</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Home indicator bar */}
        <div className="flex justify-center pb-2">
          <div className="h-1 w-24 rounded-full bg-white/30" />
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
      className="absolute inset-0 z-50 flex items-center justify-center bg-[#0F172A]/75 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-xs overflow-hidden rounded-[26px] border-2 border-[#FACC15] bg-[#1E293B] text-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 bg-[#0F172A] px-4 py-2 text-[10px] font-extrabold">
          <span className="inline-flex items-center gap-1.5 text-[#FACC15]">
            <MessageSquare className="h-3.5 w-3.5" />
            <span>NEW MESSAGE</span>
          </span>
          <span className="font-mono-tabular text-slate-400">{message.timestamp}</span>
        </div>

        <div className="p-4 space-y-3">
          <div className="flex items-center gap-2.5">
            <CharacterPortrait
              kind={message.senderKind}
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
              <div className="text-[9.5px] font-mono-tabular text-rose-300 font-bold">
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
