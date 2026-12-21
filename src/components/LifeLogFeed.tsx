import React, { useState } from 'react';
import type {
  ChronicleArticle,
  ChronicleSection,
  FeedOverlay,
  LifeLogEntry,
  LogCategory,
  RumorItem,
} from '../types/game';
import {
  ArrowLeft,
  CheckCheck,
  ClipboardList,
  MessageCircle,
  Newspaper,
  Radio,
  Shield,
} from 'lucide-react';

interface LifeLogFeedProps {
  logs: LifeLogEntry[];
  rumors: RumorItem[];
  chronicleArticles?: ChronicleArticle[];
  pressTies?: number;
  editorBribedYears?: number;
  bankBalance?: number;
  year: number;
  halfYear: 0 | 1;
  generation: number;
  countryName: string;
  unreadChronicle: number;
  unreadWhatsApp: number;
  activeOverlay: FeedOverlay;
  onOpenOverlay: (overlay: FeedOverlay) => void;
  onBribeEditor?: () => void;
}

const CATEGORY_META: Record<
  LogCategory,
  { label: string; badgeClass: string; borderClass: string }
> = {
  victory: {
    label: 'TRIUMPH',
    badgeClass: 'bg-[#15803D] text-white',
    borderClass: 'border-emerald-300 bg-emerald-50/70',
  },
  career: {
    label: 'POLITICS',
    badgeClass: 'bg-emerald-100 text-[#15803D]',
    borderClass: 'border-slate-200 bg-white',
  },
  finance: {
    label: 'ECONOMY',
    badgeClass: 'bg-[#FACC15] text-[#1E293B]',
    borderClass: 'border-amber-200 bg-amber-50/50',
  },
  news: {
    label: 'BREAKING',
    badgeClass: 'bg-[#EAB308] text-[#1E293B]',
    borderClass: 'border-amber-300 bg-amber-50/80',
  },
  family: {
    label: 'DYNASTY',
    badgeClass: 'bg-[#2563EB] text-white',
    borderClass: 'border-blue-200 bg-blue-50/60',
  },
  scandal: {
    label: 'SCANDAL',
    badgeClass: 'bg-rose-600 text-white',
    borderClass: 'border-rose-300 bg-rose-50/85',
  },
  crisis: {
    label: 'CRISIS',
    badgeClass: 'bg-red-700 text-white',
    borderClass: 'border-red-400 bg-red-50/90',
  },
};

const SECTION_META: Record<
  ChronicleSection,
  { label: string; badgeClass: string; borderClass: string }
> = {
  economy: {
    label: 'ECONOMY',
    badgeClass: 'bg-[#FACC15] text-[#1E293B]',
    borderClass: 'border-amber-200 bg-white',
  },
  parliament: {
    label: 'PARLIAMENT',
    badgeClass: 'bg-[#15803D] text-white',
    borderClass: 'border-emerald-200 bg-white',
  },
  society: {
    label: 'SOCIETY',
    badgeClass: 'bg-[#2563EB] text-white',
    borderClass: 'border-blue-200 bg-white',
  },
  rivals: {
    label: 'POLITICS',
    badgeClass: 'bg-slate-800 text-white',
    borderClass: 'border-slate-200 bg-white',
  },
  scandal: {
    label: 'LEAK / TABLOID',
    badgeClass: 'bg-rose-600 text-white',
    borderClass: 'border-rose-300 bg-rose-50/85',
  },
  investigation: {
    label: 'INVESTIGATION',
    badgeClass: 'bg-red-700 text-white',
    borderClass: 'border-red-400 bg-red-50/90',
  },
  milestone: {
    label: 'HISTORIC',
    badgeClass: 'bg-[#15803D] text-[#FACC15]',
    borderClass: 'border-[#15803D] bg-emerald-50/80',
  },
};

export const LifeLogFeed: React.FC<LifeLogFeedProps> = ({
  logs,
  rumors,
  chronicleArticles = [],
  pressTies = 22,
  editorBribedYears = 0,
  bankBalance = 0,
  year,
  halfYear,
  generation,
  countryName,
  unreadChronicle,
  unreadWhatsApp,
  activeOverlay,
  onOpenOverlay,
  onBribeEditor,
}) => {
  const [chronView, setChronView] = useState<'newspaper' | 'ledger'>('newspaper');
  const tickerParts = [
    ...(chronicleArticles.length > 0
      ? chronicleArticles.slice(0, 3).map((a) => `${a.kicker.toUpperCase()}: ${a.headline}`)
      : [`${year}: National Assembly prepares annual economic review`]),
    ...rumors.slice(0, 2).map((r) => `${r.handle}: ${r.text}`),
  ];
  const tickerHeadlines = tickerParts.join('   ★   ');
  const termTag = halfYear === 1 ? 'H2 (Jul–Dec)' : 'H1 (Jan–Jun)';

  return (
    <>
      {/* Persistent Slim Ticker & Full-Page Chronicle / WhatsApp Switcher Bar */}
      <section aria-label="Chronicle Newspaper and WhatsApp Feed Bar" className="shrink-0 border-b border-slate-200 bg-white">
        {/* Live Breaking Ticker */}
        <div className="flex items-center overflow-hidden bg-[#1E293B] py-1 text-[10px] font-bold text-[#FACC15]">
          <div className="z-10 flex shrink-0 items-center gap-1 bg-[#EAB308] px-2 py-0.5 text-[#1E293B] uppercase">
            <Radio className="h-3 w-3" />
            <span>Live</span>
          </div>
          <div className="relative flex-1 overflow-hidden whitespace-nowrap pl-2">
            <div className="animate-ticker">
              <span className="pr-10">{tickerHeadlines}</span>
              <span className="pr-10">{tickerHeadlines}</span>
            </div>
          </div>
        </div>

        {/* Full-Page Chronicle & WhatsApp Buttons with Red Circle Unread Badges */}
        <div className="grid grid-cols-2 gap-1.5 bg-[#F3F6F4] px-3 py-1.5">
          <button
            type="button"
            onClick={() =>
              onOpenOverlay(activeOverlay === 'chronicle' ? 'none' : 'chronicle')
            }
            className={`btn-civic relative flex items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-extrabold transition-colors ${
              activeOverlay === 'chronicle'
                ? 'border-[#15803D] bg-[#15803D] text-white shadow-xs'
                : 'border-slate-300 bg-white text-[#1E293B] hover:border-[#15803D]'
            }`}
          >
            <Newspaper className="h-3.5 w-3.5" />
            <span>Chronicle Newspaper</span>
            {unreadChronicle > 0 && activeOverlay !== 'chronicle' && (
              <span
                aria-label={`${unreadChronicle} unread Chronicle headlines`}
                className="absolute -top-1.5 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-extrabold text-white shadow-sm ring-2 ring-white"
              >
                {unreadChronicle > 99 ? '99+' : unreadChronicle}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() =>
              onOpenOverlay(activeOverlay === 'whatsapp' ? 'none' : 'whatsapp')
            }
            className={`btn-civic relative flex items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-extrabold transition-colors ${
              activeOverlay === 'whatsapp'
                ? 'border-[#15803D] bg-[#15803D] text-white shadow-xs'
                : 'border-emerald-300 bg-emerald-50 text-[#15803D] hover:bg-emerald-100'
            }`}
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span>WhatsApp Groups</span>
            {unreadWhatsApp > 0 && activeOverlay !== 'whatsapp' && (
              <span
                aria-label={`${unreadWhatsApp} unread WhatsApp messages`}
                className="absolute -top-1.5 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-extrabold text-white shadow-sm ring-2 ring-white"
              >
                {unreadWhatsApp > 99 ? '99+' : unreadWhatsApp}
              </span>
            )}
          </button>
        </div>
      </section>

      {/* FULL-PAGE CHRONICLE NEWSPAPER VIEW */}
      {activeOverlay === 'chronicle' && (
        <main className="h-full w-full flex-1 overflow-y-auto bg-[#F8F6F0] text-[#1E293B] thin-scroll">
          {/* Masthead */}
          <div className="sticky top-0 z-10 border-b-4 border-double border-[#1E293B] bg-[#FAFAF9] px-4 py-3 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => onOpenOverlay('none')}
                className="btn-civic inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[10px] font-extrabold text-[#1E293B] hover:bg-slate-100"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </button>
              <span className="font-mono-tabular text-[10px] font-bold uppercase tracking-widest text-slate-600">
                Vol. {generation} · {year} {termTag}
              </span>
            </div>
            <h2 className="mt-2 text-center font-display text-2xl font-black tracking-tight text-[#1E293B] uppercase">
              The State Chronicle
            </h2>
            <div className="mt-1 flex items-center justify-between border-y border-slate-300 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-[#15803D]">
              <span>{countryName} Daily Edition</span>
              <span>National Press &amp; Investigations</span>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              <button
                type="button"
                data-testid="chronicle-tab-newspaper"
                onClick={() => setChronView('newspaper')}
                className={`btn-civic inline-flex items-center justify-center gap-1 rounded-lg border py-1.5 text-[10.5px] font-extrabold ${
                  chronView === 'newspaper'
                    ? 'border-[#1E293B] bg-[#1E293B] text-[#FACC15]'
                    : 'border-slate-300 bg-white text-slate-600'
                }`}
              >
                <Newspaper className="h-3.5 w-3.5" />
                <span>Front Page ({chronicleArticles.length})</span>
              </button>
              <button
                type="button"
                data-testid="chronicle-tab-ledger"
                onClick={() => setChronView('ledger')}
                className={`btn-civic inline-flex items-center justify-center gap-1 rounded-lg border py-1.5 text-[10.5px] font-extrabold ${
                  chronView === 'ledger'
                    ? 'border-[#15803D] bg-[#15803D] text-white'
                    : 'border-slate-300 bg-white text-slate-600'
                }`}
              >
                <ClipboardList className="h-3.5 w-3.5" />
                <span>Activity Ledger ({logs.length})</span>
              </button>
            </div>
          </div>

          {chronView === 'newspaper' ? (
            <div className="space-y-3 p-3.5" data-testid="chronicle-front-page">
              {/* Press Relations & Editor Retainer Strip */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[10px]">
                <div className="flex items-center gap-1.5 font-bold text-slate-700">
                  <Shield className="h-3.5 w-3.5 text-[#15803D]" />
                  <span>
                    Press Ties: <strong className="text-[#15803D]">{pressTies}%</strong>
                    {editorBribedYears > 0 && (
                      <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-extrabold text-[#92400E]">
                        Editors Paid ({editorBribedYears} yr)
                      </span>
                    )}
                  </span>
                </div>
                {onBribeEditor && (
                  <button
                    type="button"
                    data-testid="bribe-editor-btn"
                    disabled={bankBalance < 18000}
                    onClick={onBribeEditor}
                    className="btn-civic rounded-lg border border-amber-400 bg-amber-50 px-2 py-1 text-[9.5px] font-extrabold text-[#92400E] hover:bg-amber-100 disabled:opacity-40"
                  >
                    Retain Editor ($18,000)
                  </button>
                )}
              </div>

              {/* Lead National / Major Player Front-Page Story */}
              {chronicleArticles[0] && (() => {
                const lead = chronicleArticles[0];
                const meta = SECTION_META[lead.section];
                return (
                  <article className={`rounded-2xl border-2 p-4 shadow-sm ${lead.isPlayerStory ? 'border-rose-600 bg-rose-50/40' : 'border-[#1E293B] bg-white'}`}>
                    <div className="flex flex-wrap items-center justify-between gap-1 text-[10px]">
                      <span className={`rounded px-2 py-0.5 font-extrabold uppercase ${meta.badgeClass}`}>
                        {lead.isPlayerStory ? 'Exclusive' : 'Lead'} · {meta.label}
                      </span>
                      <span className="font-mono-tabular font-bold text-slate-500">
                        Ed. #{lead.editionNumber} · {lead.year}
                      </span>
                    </div>
                    <div className="mt-1.5 text-[9.5px] font-extrabold uppercase tracking-wider text-slate-500">
                      {lead.kicker}
                    </div>
                    <h3 className="mt-0.5 font-display text-lg font-black leading-snug text-[#1E293B]">
                      {lead.headline}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                      {lead.body}
                    </p>
                  </article>
                );
              })()}

              <div className="text-[10px] font-extrabold uppercase tracking-widest text-slate-500 px-0.5">
                National Desk &amp; Breaking Dispatches ({Math.max(0, chronicleArticles.length - 1)})
              </div>

              <div className="space-y-2 pb-4">
                {chronicleArticles.slice(1).map((article) => {
                  const meta = SECTION_META[article.section];
                  return (
                    <article
                      key={article.id}
                      className={`rounded-xl border p-3 shadow-xs ${meta.borderClass}`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px]">
                        <span className={`rounded px-1.5 py-0.5 text-[9px] font-extrabold uppercase ${meta.badgeClass}`}>
                          {meta.label}
                        </span>
                        <span className="font-mono-tabular font-semibold text-slate-500">
                          {article.kicker} · {article.year}
                        </span>
                      </div>
                      <h4 className="mt-1 text-xs font-extrabold leading-snug text-[#1E293B]">
                        {article.headline}
                      </h4>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">
                        {article.body}
                      </p>
                    </article>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-2 p-3.5 pb-6" data-testid="activity-ledger-view">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-[10.5px] font-semibold text-[#15803D]">
                Personal &amp; Company Activity Ledger — routine rent, upkeep, jobs, wages, and small bids live here (kept out of the national newspaper).
              </div>
              {logs.map((entry) => {
                const meta = CATEGORY_META[entry.category];
                return (
                  <article
                    key={entry.id}
                    className={`rounded-xl border p-3 shadow-xs ${meta.borderClass}`}
                  >
                    <div className="flex items-center justify-between text-[10px]">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[9px] font-extrabold uppercase ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                      <span className="font-mono-tabular font-semibold text-slate-500">
                        Age {entry.age} · {entry.year}
                      </span>
                    </div>
                    <h4 className="mt-1 text-xs font-extrabold leading-snug text-[#1E293B]">
                      {entry.headline}
                    </h4>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">
                      {entry.detail}
                    </p>
                  </article>
                );
              })}
            </div>
          )}
        </main>
      )}

      {/* FULL-PAGE WHATSAPP GROUP CHAT VIEW */}
      {activeOverlay === 'whatsapp' && (
        <main className="h-full w-full flex-1 overflow-y-auto bg-[#ECE5DD] thin-scroll">
          {/* Emerald WhatsApp Header */}
          <div className="sticky top-0 z-10 flex items-center justify-between gap-2 bg-[#15803D] px-3.5 py-2.5 text-white shadow-md">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenOverlay('none')}
                aria-label="Back from WhatsApp"
                className="btn-civic flex h-8 w-8 items-center justify-center rounded-lg bg-[#14532D] text-white hover:bg-[#1E293B]"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div>
                <h2 className="text-xs font-extrabold leading-tight">
                  Civic WhatsApp &amp; Ward Chats
                </h2>
                <p className="text-[10px] text-emerald-100">
                  {rumors.length} messages · {year} {halfYear === 1 ? 'H2' : 'H1'}
                </p>
              </div>
            </div>
            <span className="rounded-full bg-[#FACC15] px-2 py-0.5 text-[9px] font-extrabold text-[#1E293B] uppercase">
              Live Feed
            </span>
          </div>

          {/* Chat Bubbles */}
          <div className="space-y-2.5 p-3 pb-6">
            {rumors.length === 0 ? (
              <div className="rounded-2xl bg-white p-4 text-center text-xs font-bold text-slate-500 shadow-xs">
                No messages yet. Advance time to see citizen chatter and national buzz.
              </div>
            ) : (
              rumors.map((r) => {
                const bubbleTone =
                  r.sentiment === 'scandal'
                    ? 'border-l-4 border-l-rose-600 bg-rose-50'
                    : r.sentiment === 'positive'
                    ? 'border-l-4 border-l-[#15803D] bg-[#DCF8C6]'
                    : 'border-l-4 border-l-[#EAB308] bg-white';
                return (
                  <article
                    key={r.id}
                    className={`rounded-2xl rounded-tl-xs border border-slate-200/80 p-3 shadow-xs ${bubbleTone}`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[10px]">
                      <span className="font-extrabold text-[#15803D]">
                        {r.handle}
                      </span>
                      <span className="rounded bg-black/5 px-1.5 py-0.5 text-[9px] font-bold text-slate-600">
                        {r.channel}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed font-medium text-[#1E293B]">
                      {r.text}
                    </p>
                    <div className="mt-1 flex items-center justify-end gap-1 font-mono-tabular text-[9px] font-bold text-slate-500">
                      <span>{r.year}</span>
                      <span>·</span>
                      <span>
                        {r.sentiment === 'scandal'
                          ? 'Viral Scandal'
                          : r.sentiment === 'positive'
                          ? 'Praise'
                          : 'Street Buzz'}
                      </span>
                      <CheckCheck className="h-3 w-3 text-[#2563EB]" />
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </main>
      )}
    </>
  );
};
