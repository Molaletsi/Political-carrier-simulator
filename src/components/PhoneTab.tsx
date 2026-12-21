import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Ban,
  Bell,
  BellOff,
  Flame,
  Handshake,
  Heart,
  MessageCircle,
  Phone,
  PhoneCall,
  PhoneIncoming,
  PhoneMissed,
  PhoneOutgoing,
  Send,
  Share2,
  ShieldAlert,
  Sparkles,
  ThumbsUp,
  TrendingUp,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
  Wallet,
} from 'lucide-react';
import {
  assaultPerson,
  boostFacebookPost,
  computeAllyBorrowOffer,
  demandNpcLoanPayment,
  formatPlayerDisplayName,
  getActiveLoans,
  getNpcGrudge,
  hasDefaultHistoryWithLender,
  initiateOutgoingCall,
  isPlayerSpouse,
  isServingInForce,
  performPhoneCall,
  policeAbusePower,
  policeArrestCitizen,
  policeStopAndSearch,
  postToFacebook,
  saveFacebookCommenterContact,
  sendWhatsAppMessage,
  startDialogueSession,
  sueNpcDebtorInCourt,
  toggleBlockContact,
  toggleMuteAllGroups,
  toggleMuteContact,
} from '../game/engine';
import type { GameState, PartyId, PhoneContact } from '../types/game';
import { PARTIES } from '../game/constants';
import { resolveAvatarMoodFromContext } from '../game/avatarTraits';
import { CharacterPortrait } from './CharacterPortrait';
import { CharacterAvatar } from './CharacterAvatar';

function formatPula(amount: number): string {
  const sign = amount < 0 ? '-' : '';
  return `${sign}P${Math.round(Math.abs(amount)).toLocaleString('en-US')}`;
}

type PhoneAppId = 'contacts' | 'whatsapp' | 'facebook' | 'calls';

interface PhoneTabProps {
  state: GameState;
  onUpdateState: (next: GameState) => void;
  onGoToPeople: () => void;
}

export const PhoneTab: React.FC<PhoneTabProps> = ({
  state,
  onUpdateState,
  onGoToPeople,
}) => {
  const [activeApp, setActiveApp] = useState<PhoneAppId>('contacts');
  const [search, setSearch] = useState('');
  const [selectedContactId, setSelectedContactId] = useState<string | null>(
    () => state.phoneContacts?.[0]?.id ?? null
  );
  const [fbCategory, setFbCategory] = useState<'personal' | 'politics'>('politics');
  const [fbDraft, setFbDraft] = useState('');
  const [feedback, setFeedback] = useState<{
    tone: 'emerald' | 'amber' | 'rose';
    text: string;
  } | null>(null);

  const contacts = state.phoneContacts ?? [];
  const threads = state.whatsappThreads ?? {};
  const fbPosts = state.facebookPosts ?? [];
  const callLog = state.phoneCallLog ?? [];
  const activeLoans = getActiveLoans(state);
  const followers = state.facebookFollowers ?? Math.max(150, state.following ?? 120);
  const totalUnreadWa = Object.values(threads).reduce(
    (sum, t) => sum + (t.unreadCount ?? 0),
    0
  );

  const filteredContacts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return contacts;
    return contacts.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phoneNumber.toLowerCase().includes(q) ||
        c.roleTitle.toLowerCase().includes(q) ||
        c.town.toLowerCase().includes(q)
    );
  }, [contacts, search]);

  const activeContact: PhoneContact | null =
    contacts.find((c) => c.id === selectedContactId) ?? contacts[0] ?? null;

  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const activeThreadCount = activeContact
    ? threads[activeContact.id]?.messages.length ?? 0
    : 0;

  useEffect(() => {
    if (activeApp === 'whatsapp' && chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [activeApp, activeContact?.id, activeThreadCount]);

  const isLocked = state.inPrisonYears > 0 || state.activeModal.type !== 'none';

  const getRelBadge = (c: PhoneContact) => {
    if (c.relationshipStatus === 'married') {
      return {
        label: c.spouseName ? `Married (${c.spouseName})` : 'Married',
        cls: 'bg-rose-100 text-rose-700',
      };
    }
    if (c.relationshipStatus === 'in_relationship') {
      return { label: 'In Relationship', cls: 'bg-amber-100 text-amber-800' };
    }
    return { label: 'Single', cls: 'bg-emerald-100 text-[#15803D]' };
  };

  const findSavedByNameOrId = (idHint: string | undefined, name: string) => {
    const clean = name
      .replace(/\s+\((Exposed DMs|Leaked Chat)\)$/i, '')
      .trim()
      .toLowerCase();
    return contacts.find(
      (c) => (idHint && c.id === idHint) || c.name.toLowerCase() === clean
    );
  };

  return (
    <div className="space-y-3 p-3" data-testid="phone-tab-root">
      {/* Sleek Civic Smartphone Bezel Header */}
      <div className="rounded-3xl border-2 border-[#15803D]/30 bg-white p-3 shadow-sm space-y-2.5">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#15803D] text-[#FACC15]">
              <Phone className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-xs font-black uppercase tracking-wide text-[#1E293B]">
                Civic Smartphone
              </h2>
              <p className="text-[10px] font-semibold text-slate-500">
                {contacts.length} Saved Contacts · {followers.toLocaleString()} FB Followers
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {state.hasAffair && (
              <span className="rounded-md bg-rose-100 px-2 py-0.5 text-[9px] font-black uppercase text-rose-700">
                Affair Risk
              </span>
            )}
            <button
              type="button"
              onClick={onGoToPeople}
              className="btn-civic rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 text-[9.5px] font-extrabold text-[#15803D] hover:bg-emerald-100"
            >
              + Save More
            </button>
          </div>
        </div>

        {/* 4 App Dock */}
        <div className="grid grid-cols-4 gap-1 rounded-2xl bg-[#FAFAF9] p-1 border border-slate-200/80">
          {(
            [
              {
                id: 'contacts' as const,
                label: 'Contacts',
                icon: Users,
                badge: contacts.length > 0 ? String(contacts.length) : null,
              },
              {
                id: 'whatsapp' as const,
                label: 'WhatsApp',
                icon: MessageCircle,
                badge: totalUnreadWa > 0 ? String(totalUnreadWa) : null,
              },
              {
                id: 'facebook' as const,
                label: 'Facebook',
                icon: TrendingUp,
                badge: fbPosts.length > 0 ? String(fbPosts.length) : null,
              },
              {
                id: 'calls' as const,
                label: 'Calls',
                icon: Bell,
                badge: callLog.length > 0 ? String(callLog.length) : null,
              },
            ] as const
          ).map((app) => {
            const Icon = app.icon;
            const active = activeApp === app.id;
            return (
              <button
                key={app.id}
                type="button"
                data-testid={`phone-app-${app.id}`}
                onClick={() => {
                  setActiveApp(app.id);
                  setFeedback(null);
                }}
                className={`relative flex min-h-[44px] flex-col items-center justify-center rounded-xl px-1 py-1 text-[9.5px] font-extrabold transition ${
                  active
                    ? 'bg-[#15803D] text-white shadow-xs'
                    : 'text-slate-600 hover:bg-emerald-50'
                }`}
              >
                <Icon className="mb-0.5 h-3.5 w-3.5" />
                <span className="whitespace-nowrap">{app.label}</span>
                {app.badge && (
                  <span
                    className={`absolute right-1 top-1 rounded-full px-1 text-[8px] font-black leading-tight ${
                      active
                        ? 'bg-[#FACC15] text-[#1E293B]'
                        : 'bg-[#15803D]/15 text-[#15803D]'
                    }`}
                  >
                    {app.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {feedback && (
          <div
            data-testid="phone-feedback-banner"
            className={`rounded-xl border px-3 py-2 text-[10.5px] font-extrabold ${
              feedback.tone === 'emerald'
                ? 'border-emerald-300 bg-emerald-50 text-[#15803D]'
                : feedback.tone === 'amber'
                ? 'border-amber-300 bg-amber-50 text-amber-900'
                : 'border-rose-300 bg-rose-50 text-rose-700'
            }`}
          >
            {feedback.text}
          </div>
        )}
      </div>

      {/* APP 1: CONTACTS & DIALER */}
      {activeApp === 'contacts' && (
        <div className="space-y-2.5" data-testid="phone-contacts-panel">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search saved contacts by name, number, role or town..."
            aria-label="Search saved contacts"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] font-semibold text-[#1E293B] placeholder:text-slate-400 focus:border-[#15803D] focus:outline-none"
          />

          {contacts.length === 0 ? (
            <div
              data-testid="phone-contacts-empty"
              className="rounded-2xl border border-dashed border-emerald-300 bg-white p-5 text-center space-y-2"
            >
              <p className="text-xs font-bold text-slate-700">
                No phone numbers saved yet.
              </p>
              <p className="text-[11px] text-slate-500">
                Visit <strong>Allies → People</strong> and tap{' '}
                <strong>Save Number</strong> on citizens, allies, or politicians to keep them permanently — even after the city pool rotates.
              </p>
              <button
                type="button"
                onClick={onGoToPeople}
                className="btn-civic inline-flex items-center gap-1.5 rounded-xl bg-[#15803D] px-3 py-2 text-[11px] font-extrabold text-white"
              >
                <Users className="h-3.5 w-3.5" />
                Browse People Directory
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredContacts.map((contact) => {
                const rel = getRelBadge(contact);
                const isPolitician = contact.roleType === 'politician';
                const borrowOffer = computeAllyBorrowOffer(state, contact.id);
                const activeLoan = activeLoans.find(
                  (l) => l.creditorType === 'ally' && l.creditorId === contact.id
                );
                return (
                  <article
                    key={contact.id}
                    data-testid={`phone-contact-card-${contact.id}`}
                    className={`rounded-2xl border bg-white p-3 shadow-xs space-y-2 ${
                      contact.blocked ? 'border-slate-300 opacity-75' : 'border-slate-200'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <CharacterPortrait
                        kind={
                          contact.sourceTag === 'Bank'
                            ? 'bank'
                            : contact.sourceTag === 'Police'
                            ? 'police'
                            : isPolitician
                            ? 'rival'
                            : 'ally'
                        }
                        seed={contact.id}
                        gender={contact.gender}
                        role={
                          isPlayerSpouse(state, contact)
                            ? 'spouse'
                            : contact.sourceTag === 'Bank'
                            ? 'bank'
                            : contact.sourceTag === 'Police'
                            ? 'police'
                            : isPolitician
                            ? 'politician'
                            : 'ally'
                        }
                        mood={resolveAvatarMoodFromContext({
                          trust: contact.trust,
                          affection: contact.affection,
                          hasGrudge: Boolean(getNpcGrudge(state, contact)),
                          hasDefaulted: hasDefaultHistoryWithLender(state, contact.id, contact.name),
                        })}
                        wealthTier={contact.wealthTier}
                        partyColor={
                          contact.partyCode && PARTIES[contact.partyCode as Exclude<PartyId, 'CUSTOM'>]
                            ? PARTIES[contact.partyCode as Exclude<PartyId, 'CUSTOM'>].colorHex
                            : undefined
                        }
                        size={44}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1">
                          <h3 className="text-xs font-black text-[#1E293B]">
                            {contact.name}
                          </h3>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase ${
                              contact.gender === 'female'
                                ? 'bg-pink-50 text-pink-700'
                                : 'bg-sky-50 text-sky-700'
                            }`}
                          >
                            {contact.gender === 'female' ? '♀ Female' : '♂ Male'}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase ${rel.cls}`}
                          >
                            {rel.label}
                          </span>
                          {contact.sourceTag === 'Facebook Commenter' && (
                            <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase text-indigo-700">
                              Facebook Commenter
                            </span>
                          )}
                          {contact.activeAffair && (
                            <span className="rounded bg-rose-600 px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase text-white">
                              Secret Affair
                            </span>
                          )}
                          {contact.blocked && (
                            <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase text-white">
                              Blocked
                            </span>
                          )}
                          {isPlayerSpouse(state, contact) && (
                            <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase text-[#15803D]">
                              Spouse
                            </span>
                          )}
                          {getNpcGrudge(state, contact) && (
                            <span className="rounded bg-rose-700 px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase text-white">
                              Grudge
                            </span>
                          )}
                          {hasDefaultHistoryWithLender(state, contact.id, contact.name) && (
                            <span className="rounded bg-amber-600 px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase text-white">
                              Defaulted
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[10px] font-semibold text-slate-500">
                          <span className="font-mono-tabular font-bold text-[#15803D]">
                            {contact.phoneNumber}
                          </span>
                          <span>
                            {contact.roleTitle} · {contact.town}
                          </span>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[9.5px] font-bold">
                          <span className="text-[#15803D]">Trust {contact.trust}/100</span>
                          <span className="text-rose-600">Affection {contact.affection}/100</span>
                          <span className="text-amber-700">{contact.wealthTier}</span>
                          {activeLoan && (
                            <span className="text-rose-700">
                              Owe {formatPula(activeLoan.balance)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                      <button
                        type="button"
                        data-testid={`dial-call-${contact.id}`}
                        disabled={isLocked}
                        onClick={() => {
                          const res = initiateOutgoingCall(state, contact.id);
                          if (res.ok) {
                            onUpdateState(res.state);
                          } else {
                            setFeedback({ tone: 'amber', text: res.message });
                          }
                        }}
                        className="btn-civic inline-flex min-h-[36px] items-center justify-center gap-1 rounded-xl border border-[#15803D] bg-[#15803D] px-2 py-1 text-[10px] font-extrabold text-white hover:bg-[#166534] disabled:opacity-40"
                      >
                        <PhoneCall className="h-3 w-3" />
                        Call
                      </button>

                      <button
                        type="button"
                        data-testid={`dial-dialogue-${contact.id}`}
                        disabled={isLocked || Boolean(contact.blocked)}
                        onClick={() => {
                          const hasContactGrudge = Boolean(getNpcGrudge(state, contact));
                          const res = startDialogueSession(state, {
                            channel: 'phone',
                            goal: hasContactGrudge
                              ? 'settle_dispute'
                              : activeLoan
                              ? 'payment_extension'
                              : 'chat',
                            targetId: contact.id,
                            targetKind: isPolitician ? 'politician' : 'contact',
                            loanId: activeLoan?.id,
                            requestedAmount: activeLoan?.balance,
                          });
                          if (res.ok) onUpdateState(res.state);
                          else setFeedback({ tone: 'amber', text: res.message });
                        }}
                        className="btn-civic inline-flex min-h-[36px] items-center justify-center gap-1 rounded-xl border border-emerald-600 bg-emerald-50 px-2 py-1 text-[10px] font-extrabold text-[#15803D] hover:bg-emerald-100 disabled:opacity-40"
                      >
                        <Handshake className="h-3 w-3" />
                        {activeLoan ? 'Negotiate' : 'Branch Talk'}
                      </button>

                      {isPlayerSpouse(state, contact) ? (
                        <span
                          data-testid={`dial-spouse-loan-disabled-${contact.id}`}
                          className="inline-flex min-h-[36px] items-center justify-center rounded-xl border border-slate-200 bg-slate-100 px-2 py-1 text-center text-[9.5px] font-bold text-slate-500"
                        >
                          Spouse — Loans Unavailable
                        </span>
                      ) : (
                        <button
                          type="button"
                          data-testid={`dial-borrow-${contact.id}`}
                          disabled={
                            isLocked ||
                            Boolean(contact.blocked) ||
                            (!borrowOffer.eligible && !borrowOffer.grudgeBlocked && !borrowOffer.defaultRefused)
                          }
                          onClick={() => {
                            const amt = borrowOffer.suggestedAmounts[0] ?? 1000;
                            const res = performPhoneCall(state, contact.id, 'borrow', amt);
                            setFeedback({ tone: res.ok ? 'emerald' : 'rose', text: res.message });
                            onUpdateState(res.state);
                          }}
                          className="btn-civic inline-flex min-h-[36px] items-center justify-center gap-1 rounded-xl border border-[#1E293B]/30 bg-[#FACC15] px-2 py-1 text-[10px] font-extrabold text-[#1E293B] hover:brightness-105 disabled:opacity-40"
                        >
                          <Wallet className="h-3 w-3" />
                          {borrowOffer.grudgeBlocked
                            ? 'Refused (Grudge)'
                            : borrowOffer.defaultRefused
                            ? 'Refused (Default)'
                            : borrowOffer.eligible
                            ? `Borrow ${formatPula(borrowOffer.suggestedAmounts[0] ?? 1000)}`
                            : 'Borrow (Need 25+ Trust)'}
                        </button>
                      )}

                      <button
                        type="button"
                        data-testid={`dial-flirt-${contact.id}`}
                        disabled={isLocked || Boolean(contact.blocked) || isPolitician}
                        onClick={() => {
                          const res = performPhoneCall(state, contact.id, 'flirt');
                          setFeedback({
                            tone: res.message.includes('EXPOSED')
                              ? 'rose'
                              : res.ok
                              ? 'emerald'
                              : 'amber',
                            text: res.message,
                          });
                          onUpdateState(res.state);
                        }}
                        className="btn-civic inline-flex min-h-[36px] items-center justify-center gap-1 rounded-xl border border-rose-300 bg-rose-50 px-2 py-1 text-[10px] font-extrabold text-rose-700 hover:bg-rose-100 disabled:opacity-40"
                      >
                        <Heart className="h-3 w-3" />
                        {isPolitician ? 'No Dating (Pol)' : 'Flirt / Ask Out'}
                      </button>

                      <button
                        type="button"
                        data-testid={`dial-rubbish-${contact.id}`}
                        disabled={isLocked || Boolean(contact.blocked)}
                        onClick={() => {
                          const res = performPhoneCall(state, contact.id, 'talk_rubbish');
                          setFeedback({
                            tone: res.message.includes('leaked') ? 'rose' : 'amber',
                            text: res.message,
                          });
                          onUpdateState(res.state);
                        }}
                        className="btn-civic inline-flex min-h-[36px] items-center justify-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-2 py-1 text-[10px] font-extrabold text-amber-900 hover:bg-amber-100 disabled:opacity-40"
                      >
                        <Flame className="h-3 w-3" />
                        Talk Rubbish
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedContactId(contact.id);
                          setActiveApp('whatsapp');
                        }}
                        className="btn-civic inline-flex min-h-[36px] items-center justify-center gap-1 rounded-xl border border-emerald-300 bg-white px-2 py-1 text-[10px] font-extrabold text-[#15803D] hover:bg-emerald-50"
                      >
                        <MessageCircle className="h-3 w-3" />
                        WhatsApp
                      </button>

                      <button
                        type="button"
                        data-testid={`block-contact-${contact.id}`}
                        onClick={() => {
                          const res = toggleBlockContact(state, contact.id);
                          setFeedback({
                            tone: res.blocked ? 'amber' : 'emerald',
                            text: res.message,
                          });
                          onUpdateState(res.state);
                        }}
                        className={`btn-civic inline-flex min-h-[36px] items-center justify-center gap-1 rounded-xl border px-2 py-1 text-[10px] font-extrabold ${
                          contact.blocked
                            ? 'border-[#15803D] bg-[#15803D] text-white'
                            : 'border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <Ban className="h-3 w-3" />
                        {contact.blocked ? 'Unblock' : 'Block'}
                      </button>

                      {!isPlayerSpouse(state, contact) && (
                        <button
                          type="button"
                          data-testid={`dial-assault-${contact.id}`}
                          disabled={isLocked}
                          onClick={() => {
                            const res = assaultPerson(state, contact.id, contact.name);
                            setFeedback({
                              tone: res.reportedToPolice ? 'rose' : 'amber',
                              text: res.message,
                            });
                            onUpdateState(res.state);
                          }}
                          className="btn-civic inline-flex min-h-[36px] items-center justify-center gap-1 rounded-xl border border-rose-300 bg-rose-50 px-2 py-1 text-[10px] font-extrabold text-rose-700 hover:bg-rose-100 disabled:opacity-40"
                        >
                          <ShieldAlert className="h-3 w-3" />
                          Confront / Assault
                        </button>
                      )}
                    </div>

                    {isServingInForce(state, 'police') && (
                      <div
                        data-testid={`phone-police-powers-${contact.id}`}
                        className="grid grid-cols-2 gap-1.5 rounded-xl border border-blue-800/30 bg-blue-50/70 p-2 sm:grid-cols-4"
                      >
                        <button
                          type="button"
                          data-testid={`phone-police-search-${contact.id}`}
                          disabled={isLocked || contact.searchedYear === state.year}
                          onClick={() => {
                            const res = policeStopAndSearch(state, {
                              id: contact.id,
                              name: contact.name,
                              roleTitle: contact.roleTitle,
                              town: contact.town,
                              isPolitician: contact.roleType === 'politician',
                              phoneNumber: contact.phoneNumber,
                            });
                            setFeedback({
                              tone: res.foundContraband ? 'emerald' : res.ok ? 'amber' : 'rose',
                              text: res.message,
                            });
                            if (res.ok) onUpdateState(res.state);
                          }}
                          className="btn-civic rounded-lg border border-blue-700 bg-[#1E3A8A] px-1.5 py-1 text-[9.5px] font-extrabold text-white disabled:opacity-40"
                        >
                          Stop &amp; Search
                        </button>
                        <button
                          type="button"
                          data-testid={`phone-police-arrest-${contact.id}`}
                          disabled={isLocked || contact.arrestedYear === state.year}
                          onClick={() => {
                            const res = policeArrestCitizen(state, {
                              id: contact.id,
                              name: contact.name,
                              roleTitle: contact.roleTitle,
                              town: contact.town,
                              isPolitician: contact.roleType === 'politician',
                              phoneNumber: contact.phoneNumber,
                            });
                            setFeedback({
                              tone: res.validArrest ? 'emerald' : 'rose',
                              text: res.message,
                            });
                            if (res.ok) onUpdateState(res.state);
                          }}
                          className="btn-civic rounded-lg border border-[#1E293B] bg-[#FACC15] px-1.5 py-1 text-[9.5px] font-extrabold text-[#1E293B] disabled:opacity-40"
                        >
                          Arrest Citizen
                        </button>
                        <button
                          type="button"
                          data-testid={`phone-police-bribe-${contact.id}`}
                          disabled={isLocked}
                          onClick={() => {
                            const res = policeAbusePower(state, 'take_bribe', {
                              id: contact.id,
                              name: contact.name,
                              roleTitle: contact.roleTitle,
                              town: contact.town,
                            });
                            setFeedback({
                              tone: res.caughtByIA ? 'rose' : 'amber',
                              text: res.message,
                            });
                            if (res.ok) onUpdateState(res.state);
                          }}
                          className="btn-civic rounded-lg border border-amber-400 bg-amber-50 px-1.5 py-1 text-[9.5px] font-extrabold text-amber-900 disabled:opacity-40"
                        >
                          Take Bribe
                        </button>
                        <button
                          type="button"
                          data-testid={`phone-police-frame-${contact.id}`}
                          disabled={isLocked}
                          onClick={() => {
                            const res = policeAbusePower(state, 'plant_evidence', {
                              id: contact.id,
                              name: contact.name,
                              roleTitle: contact.roleTitle,
                              town: contact.town,
                            });
                            setFeedback({
                              tone: res.caughtByIA ? 'rose' : 'amber',
                              text: res.message,
                            });
                            if (res.ok) onUpdateState(res.state);
                          }}
                          className="btn-civic rounded-lg border border-rose-300 bg-rose-50 px-1.5 py-1 text-[9.5px] font-extrabold text-rose-700 disabled:opacity-40"
                        >
                          Plant Evidence
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}

          {/* TWO-WAY LENDING: MONEY OWED TO YOU BY CONTACTS */}
          {(state.npcLoanReceivables ?? []).filter((r) => r.status !== 'repaid' && r.status !== 'seized').length > 0 && (
            <section
              data-testid="phone-npc-receivables"
              className="rounded-2xl border-2 border-[#EAB308] bg-amber-50/70 p-3 space-y-2"
            >
              <div className="flex items-center justify-between text-[11px] font-extrabold text-[#1E293B]">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldAlert className="h-3.5 w-3.5 text-amber-700" />
                  <span>Money Owed to You</span>
                </span>
                <span className="font-mono-tabular text-[10px] text-amber-800">
                  {(state.npcLoanReceivables ?? []).filter((r) => r.status !== 'repaid' && r.status !== 'seized').length} Active
                </span>
              </div>
              <div className="space-y-1.5">
                {(state.npcLoanReceivables ?? [])
                  .filter((r) => r.status !== 'repaid' && r.status !== 'seized')
                  .map((rec) => (
                    <div
                      key={rec.id}
                      className="rounded-xl border border-amber-200 bg-white p-2 space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2 text-[10px]">
                        <div>
                          <div className="font-extrabold text-[#1E293B]">{rec.borrowerName}</div>
                          <div className="text-slate-500">
                            {rec.borrowerRole} · Due {rec.dueYear} ·{' '}
                            <strong className={rec.status === 'defaulted' ? 'text-rose-700' : 'text-[#15803D]'}>
                              {rec.status.toUpperCase()}
                            </strong>
                          </div>
                        </div>
                        <span className="font-mono-tabular font-extrabold text-[#15803D]">
                          {formatPula(rec.balance)}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          disabled={isLocked}
                          data-testid={`demand-npc-btn-${rec.id}`}
                          onClick={() => {
                            const res = demandNpcLoanPayment(state, rec.id);
                            setFeedback({ tone: res.paid ? 'emerald' : 'amber', text: res.message });
                            onUpdateState(res.state);
                          }}
                          className="btn-civic rounded-lg border border-[#15803D] bg-emerald-50 px-2 py-1 text-[9.5px] font-extrabold text-[#15803D] disabled:opacity-40"
                        >
                          Demand Payment
                        </button>
                        <button
                          type="button"
                          disabled={isLocked}
                          data-testid={`sue-npc-btn-${rec.id}`}
                          onClick={() => onUpdateState(sueNpcDebtorInCourt(state, rec.id))}
                          className="btn-civic rounded-lg border border-rose-600 bg-rose-600 px-2 py-1 text-[9.5px] font-extrabold text-white disabled:opacity-40"
                        >
                          Sue in Court
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* APP 2: WHATSAPP */}
      {activeApp === 'whatsapp' && (
        <div className="space-y-2.5" data-testid="phone-whatsapp-panel">
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2">
            <span className="text-[11px] font-extrabold text-[#15803D]">
              WhatsApp Chats ({contacts.length})
            </span>
            <button
              type="button"
              data-testid="toggle-mute-groups-btn"
              onClick={() => {
                const res = toggleMuteAllGroups(state);
                onUpdateState(res.state);
                setFeedback({
                  tone: 'amber',
                  text: res.muted
                    ? 'Muted Ward & National WhatsApp group notifications.'
                    : 'Unmuted WhatsApp group notifications.',
                });
              }}
              className="btn-civic inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-[#FAFAF9] px-2 py-1 text-[9.5px] font-extrabold text-slate-700 hover:bg-slate-100"
            >
              {state.mutedWhatsAppGroups ? (
                <>
                  <VolumeX className="h-3 w-3 text-rose-600" />
                  Groups Muted
                </>
              ) : (
                <>
                  <Volume2 className="h-3 w-3 text-[#15803D]" />
                  Mute Groups
                </>
              )}
            </button>
          </div>

          {contacts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-emerald-300 bg-white p-4 text-center text-xs text-slate-600">
              Save someone’s phone number in <strong>Allies → People</strong> first to unlock WhatsApp chats with them.
            </div>
          ) : (
            <>
              {/* Horizontal Contact Thread Picker */}
              <div className="flex gap-1.5 overflow-x-auto pb-1 thin-scroll">
                {contacts.map((c) => {
                  const th = threads[c.id];
                  const selected = activeContact?.id === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      data-testid={`wa-thread-tab-${c.id}`}
                      onClick={() => setSelectedContactId(c.id)}
                      className={`shrink-0 rounded-xl border px-2.5 py-1.5 text-[10px] font-extrabold whitespace-nowrap transition ${
                        selected
                          ? 'border-[#15803D] bg-[#15803D] text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-emerald-50'
                      }`}
                    >
                      {c.name.split(' ')[0]}
                      {(th?.unreadCount ?? 0) > 0 && (
                        <span className="ml-1 rounded-full bg-[#FACC15] px-1 text-[8px] text-[#1E293B]">
                          {th?.unreadCount}
                        </span>
                      )}
                      {c.muted && ' · Muted'}
                    </button>
                  );
                })}
              </div>

              {activeContact && (() => {
                const threadMsgs = threads[activeContact.id]?.messages ?? [];
                const activeLoan = activeLoans.find(
                  (l) => l.creditorType === 'ally' && l.creditorId === activeContact.id
                );
                const borrowOffer = computeAllyBorrowOffer(state, activeContact.id);
                const isPolitician = activeContact.roleType === 'politician';
                return (
                  <div className="rounded-2xl border border-emerald-700/20 bg-white p-3 shadow-xs space-y-2.5">
                    <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <CharacterAvatar
                          seed={activeContact.id}
                          gender={activeContact.gender}
                          role={
                            isPlayerSpouse(state, activeContact)
                              ? 'spouse'
                              : isPolitician
                              ? 'politician'
                              : 'ally'
                          }
                          mood={resolveAvatarMoodFromContext({
                            trust: activeContact.trust,
                            affection: activeContact.affection,
                            hasGrudge: Boolean(getNpcGrudge(state, activeContact)),
                            hasDefaulted: hasDefaultHistoryWithLender(state, activeContact.id, activeContact.name),
                          })}
                          wealthTier={activeContact.wealthTier}
                          size={38}
                          shape="rounded"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <h3 className="text-xs font-black text-[#1E293B] truncate">
                              {activeContact.name}
                            </h3>
                            <span className="text-[9px] font-mono-tabular font-bold text-[#15803D]">
                              {activeContact.phoneNumber}
                            </span>
                            {activeContact.sourceTag === 'Facebook Commenter' && (
                              <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[8.5px] font-extrabold text-indigo-700 uppercase">
                                Facebook Commenter
                              </span>
                            )}
                          </div>
                          <p className="text-[9.5px] font-semibold text-slate-500">
                            {getRelBadge(activeContact).label} · Trust {activeContact.trust}/100 · Affection {activeContact.affection}/100
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          data-testid={`wa-dialogue-btn-${activeContact.id}`}
                          disabled={isLocked || Boolean(activeContact.blocked)}
                          onClick={() => {
                            const hasContactGrudge = Boolean(getNpcGrudge(state, activeContact));
                            const res = startDialogueSession(state, {
                              channel: 'whatsapp',
                              goal: hasContactGrudge
                                ? 'settle_dispute'
                                : activeLoan
                                ? 'payment_extension'
                                : 'chat',
                              targetId: activeContact.id,
                              targetKind: isPolitician ? 'politician' : 'contact',
                              loanId: activeLoan?.id,
                              requestedAmount: activeLoan?.balance,
                            });
                            if (res.ok) onUpdateState(res.state);
                            else setFeedback({ tone: 'amber', text: res.message });
                          }}
                          title="Interactive WhatsApp Conversation"
                          className="btn-civic inline-flex items-center gap-1 rounded-lg border border-emerald-600 bg-emerald-50 px-2 py-1 text-[10px] font-extrabold text-[#15803D] hover:bg-emerald-100 disabled:opacity-40"
                        >
                          <Handshake className="h-3 w-3" />
                          <span>Live Talk</span>
                        </button>
                        <button
                          type="button"
                          data-testid={`wa-call-btn-${activeContact.id}`}
                          disabled={isLocked}
                          onClick={() => {
                            const res = initiateOutgoingCall(state, activeContact.id);
                            if (res.ok) onUpdateState(res.state);
                            else setFeedback({ tone: 'amber', text: res.message });
                          }}
                          title="Call Contact"
                          className="btn-civic inline-flex items-center gap-1 rounded-lg border border-[#15803D] bg-[#15803D] px-2 py-1 text-[10px] font-extrabold text-white hover:bg-[#166534] disabled:opacity-40"
                        >
                          <PhoneCall className="h-3 w-3" />
                          <span>Call</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const res = toggleMuteContact(state, activeContact.id);
                            onUpdateState(res.state);
                            setFeedback({ tone: 'amber', text: res.message });
                          }}
                          title={activeContact.muted ? 'Unmute Chat' : 'Mute Chat'}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                        >
                          {activeContact.muted ? (
                            <BellOff className="h-3.5 w-3.5 text-amber-600" />
                          ) : (
                            <Bell className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const res = toggleBlockContact(state, activeContact.id);
                            onUpdateState(res.state);
                            setFeedback({
                              tone: res.blocked ? 'amber' : 'emerald',
                              text: res.message,
                            });
                          }}
                          title={activeContact.blocked ? 'Unblock Contact' : 'Block Contact'}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                        >
                          <Ban
                            className={`h-3.5 w-3.5 ${
                              activeContact.blocked ? 'text-rose-600' : ''
                            }`}
                          />
                        </button>
                      </div>
                    </div>

                    {/* Chat History Bubbles */}
                    <div
                      ref={chatScrollRef}
                      data-testid={`wa-messages-${activeContact.id}`}
                      className="max-h-56 space-y-1.5 overflow-y-auto rounded-xl bg-[#FAFAF9] p-2.5 border border-slate-100"
                    >
                      {threadMsgs.length === 0 ? (
                        <p className="text-center text-[10px] text-slate-400 py-4">
                          No messages yet — send a quick WhatsApp below.
                        </p>
                      ) : (
                        threadMsgs.map((m) => (
                          <div
                            key={m.id}
                            className={`flex items-end gap-1.5 ${
                              m.sender === 'player' ? 'justify-end' : 'justify-start'
                            }`}
                          >
                            {m.sender !== 'player' && (
                              <CharacterAvatar
                                seed={activeContact.id}
                                gender={activeContact.gender}
                                role={
                                  isPlayerSpouse(state, activeContact)
                                    ? 'spouse'
                                    : isPolitician
                                    ? 'politician'
                                    : 'ally'
                                }
                                mood={resolveAvatarMoodFromContext({
                                  trust: activeContact.trust,
                                  affection: activeContact.affection,
                                  hasGrudge: Boolean(getNpcGrudge(state, activeContact)),
                                })}
                                wealthTier={activeContact.wealthTier}
                                size={24}
                              />
                            )}
                            <div
                              className={`max-w-[82%] rounded-2xl px-2.5 py-1.5 text-[10.5px] leading-snug shadow-2xs ${
                                m.sender === 'player'
                                  ? 'bg-[#15803D] text-white'
                                  : 'bg-white border border-slate-200 text-[#1E293B]'
                              }`}
                            >
                              <p>{m.text}</p>
                              <span
                                className={`mt-0.5 block text-[8px] ${
                                  m.sender === 'player'
                                    ? 'text-emerald-100 text-right'
                                    : 'text-slate-400'
                                }`}
                              >
                                {m.timestamp}
                              </span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    {/* Quick Reply Chips */}
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        data-testid={`wa-chip-greeting-${activeContact.id}`}
                        disabled={isLocked || Boolean(activeContact.blocked)}
                        onClick={() => {
                          const res = sendWhatsAppMessage(state, activeContact.id, 'greeting');
                          setFeedback({ tone: res.ok ? 'emerald' : 'rose', text: res.message });
                          onUpdateState(res.state);
                        }}
                        className="btn-civic rounded-xl border border-emerald-200 bg-emerald-50 px-2 py-1.5 text-[10px] font-extrabold text-[#15803D] hover:bg-emerald-100 disabled:opacity-40"
                      >
                        Send Greeting
                      </button>

                      {isPlayerSpouse(state, activeContact) ? (
                        <span
                          data-testid={`wa-spouse-loan-disabled-${activeContact.id}`}
                          className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-slate-100 px-2 py-1.5 text-center text-[9.5px] font-bold text-slate-500"
                        >
                          Spouse — Loans Unavailable
                        </span>
                      ) : (
                        <button
                          type="button"
                          data-testid={`wa-chip-loan-${activeContact.id}`}
                          disabled={
                            isLocked ||
                            Boolean(activeContact.blocked) ||
                            (!borrowOffer.eligible && !borrowOffer.grudgeBlocked && !borrowOffer.defaultRefused)
                          }
                          onClick={() => {
                            const amt = borrowOffer.suggestedAmounts[0] ?? 1000;
                            const res = sendWhatsAppMessage(state, activeContact.id, 'ask_loan', amt);
                            setFeedback({ tone: res.ok ? 'emerald' : 'rose', text: res.message });
                            onUpdateState(res.state);
                          }}
                          className="btn-civic rounded-xl border border-[#1E293B]/30 bg-[#FACC15] px-2 py-1.5 text-[10px] font-extrabold text-[#1E293B] hover:brightness-105 disabled:opacity-40"
                        >
                          {borrowOffer.grudgeBlocked
                            ? 'Loan Refused (Grudge)'
                            : borrowOffer.defaultRefused
                            ? 'Loan Refused (Default)'
                            : `Ask for Loan (${borrowOffer.eligible ? formatPula(borrowOffer.suggestedAmounts[0] ?? 1000) : 'Need 25+ Trust'})`}
                        </button>
                      )}

                      <button
                        type="button"
                        data-testid={`wa-chip-flirt-${activeContact.id}`}
                        disabled={isLocked || Boolean(activeContact.blocked) || isPolitician}
                        onClick={() => {
                          const res = sendWhatsAppMessage(state, activeContact.id, 'flirt');
                          setFeedback({
                            tone: res.message.includes('EXPOSED')
                              ? 'rose'
                              : res.ok
                              ? 'emerald'
                              : 'amber',
                            text: res.message,
                          });
                          onUpdateState(res.state);
                        }}
                        className="btn-civic rounded-xl border border-rose-300 bg-rose-50 px-2 py-1.5 text-[10px] font-extrabold text-rose-700 hover:bg-rose-100 disabled:opacity-40"
                      >
                        {isPolitician ? 'Flirt Blocked (Politician)' : 'Flirt'}
                      </button>

                      <button
                        type="button"
                        data-testid={`wa-chip-rubbish-${activeContact.id}`}
                        disabled={isLocked || Boolean(activeContact.blocked)}
                        onClick={() => {
                          const res = sendWhatsAppMessage(state, activeContact.id, 'talk_rubbish');
                          setFeedback({
                            tone: res.message.includes('leaked') ? 'rose' : 'amber',
                            text: res.message,
                          });
                          onUpdateState(res.state);
                        }}
                        className="btn-civic rounded-xl border border-amber-300 bg-amber-50 px-2 py-1.5 text-[10px] font-extrabold text-amber-900 hover:bg-amber-100 disabled:opacity-40"
                      >
                        Talk Rubbish / Insult
                      </button>

                      {activeLoan && (
                        <button
                          type="button"
                          data-testid={`wa-chip-repay-${activeContact.id}`}
                          disabled={isLocked || state.bankBalance <= 0}
                          onClick={() => {
                            const res = sendWhatsAppMessage(state, activeContact.id, 'repay_debt');
                            setFeedback({ tone: res.ok ? 'emerald' : 'rose', text: res.message });
                            onUpdateState(res.state);
                          }}
                          className="btn-civic rounded-xl border border-[#15803D] bg-[#15803D] px-2 py-1.5 text-[10px] font-extrabold text-white hover:bg-[#166534] disabled:opacity-40"
                        >
                          Pay Back Debt ({formatPula(activeLoan.balance)})
                        </button>
                      )}

                      <button
                        type="button"
                        data-testid={`wa-chip-apologize-${activeContact.id}`}
                        disabled={isLocked || Boolean(activeContact.blocked)}
                        onClick={() => {
                          const res = sendWhatsAppMessage(state, activeContact.id, 'apologize');
                          setFeedback({ tone: res.ok ? 'emerald' : 'amber', text: res.message });
                          onUpdateState(res.state);
                        }}
                        className="btn-civic rounded-xl border border-slate-200 bg-slate-50 px-2 py-1.5 text-[10px] font-extrabold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                      >
                        Apologize (+Trust)
                      </button>
                    </div>
                  </div>
                );
              })()}
            </>
          )}
        </div>
      )}

      {/* APP 3: FACEBOOK */}
      {activeApp === 'facebook' && (
        <div className="space-y-3" data-testid="phone-facebook-panel">
          <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-emerald-700/20 bg-white p-2.5 text-center">
            <div>
              <div className="text-[9px] font-bold uppercase text-slate-400">Followers</div>
              <div
                data-testid="fb-followers-count"
                className="font-mono-tabular text-xs font-black text-[#15803D]"
              >
                {followers.toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-[9px] font-bold uppercase text-slate-400">Influence</div>
              <div className="font-mono-tabular text-xs font-black text-[#1E293B]">
                {state.influence}/100
              </div>
            </div>
            <div>
              <div className="text-[9px] font-bold uppercase text-slate-400">Popularity</div>
              <div className="font-mono-tabular text-xs font-black text-amber-600">
                {state.popularityScore ?? 15}/100
              </div>
            </div>
          </div>

          {/* Post Composer */}
          <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-xs space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-black text-[#1E293B]">
                Create Facebook Update
              </span>
              <div className="flex gap-1">
                {(['politics', 'personal'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    data-testid={`fb-cat-${cat}`}
                    onClick={() => setFbCategory(cat)}
                    className={`rounded-lg px-2 py-1 text-[9.5px] font-extrabold capitalize ${
                      fbCategory === cat
                        ? 'bg-[#15803D] text-white'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              rows={2}
              value={fbDraft}
              onChange={(e) => setFbDraft(e.target.value)}
              placeholder={
                fbCategory === 'politics'
                  ? 'Share a ward plan, jobs update, or manifesto vision...'
                  : 'Share a weekend update, community dinner, or life milestone...'
              }
              aria-label="Facebook status draft"
              data-testid="fb-post-input"
              className="w-full rounded-xl border border-slate-200 bg-[#FAFAF9] px-3 py-2 text-[11px] font-medium text-[#1E293B] placeholder:text-slate-400 focus:border-[#15803D] focus:outline-none"
            />

            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <div className="flex flex-wrap gap-1">
                <button
                  type="button"
                  onClick={() =>
                    setFbDraft(
                      fbCategory === 'politics'
                        ? `Working hard in ${state.homeWard} on clean water, clinics, and youth jobs.`
                        : `Blessed weekend catching up with community leaders around ${state.homeVillage}!`
                    )
                  }
                  className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[9px] font-bold text-slate-600 hover:bg-slate-100"
                >
                  Quick Caption
                </button>
              </div>
              <button
                type="button"
                data-testid="fb-publish-btn"
                disabled={isLocked || fbDraft.trim().length < 4}
                onClick={() => {
                  const res = postToFacebook(state, fbCategory, fbDraft);
                  setFeedback({
                    tone: res.backlash ? 'rose' : 'emerald',
                    text: res.message,
                  });
                  if (res.ok) {
                    setFbDraft('');
                    onUpdateState(res.state);
                  }
                }}
                className="btn-civic inline-flex items-center gap-1 rounded-xl bg-[#15803D] px-3 py-1.5 text-[10.5px] font-extrabold text-white hover:bg-[#166534] disabled:opacity-40"
              >
                <Send className="h-3 w-3" />
                Publish Post
              </button>
            </div>
          </div>

          {/* Feed Posts */}
          <div className="space-y-2.5">
            {fbPosts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-4 text-center text-xs text-slate-500">
                No Facebook posts yet. Publish your first Politics or Personal update above to grow followers and Influence!
              </div>
            ) : (
              fbPosts.map((post) => (
                <article
                  key={post.id}
                  data-testid={`fb-post-card-${post.id}`}
                  className={`rounded-2xl border bg-white p-3 shadow-xs space-y-2 ${
                    post.category === 'leak' || post.backlash
                      ? 'border-rose-300 bg-rose-50/20'
                      : 'border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0">
                      <CharacterAvatar
                        seed={post.authorName === state.playerName ? state.playerName : post.authorId || post.authorName}
                        gender={
                          post.authorName === state.playerName
                            ? state.playerGender ?? post.authorGender
                            : post.authorGender
                        }
                        role={
                          post.authorName === state.playerName
                            ? state.office === 6
                              ? 'president'
                              : state.office >= 2
                              ? 'politician'
                              : 'citizen'
                            : post.category === 'leak'
                            ? 'rival'
                            : 'citizen'
                        }
                        mood={post.category === 'leak' ? 'smug' : post.backlash ? 'angry' : 'neutral'}
                        size={34}
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-black text-[#1E293B]">
                            {post.authorName === state.playerName
                              ? formatPlayerDisplayName(state)
                              : post.authorName}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0 text-[8.5px] font-extrabold uppercase ${
                              post.category === 'leak'
                                ? 'bg-rose-600 text-white'
                                : post.category === 'politics'
                                ? 'bg-emerald-100 text-[#15803D]'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {post.category === 'leak' ? 'Scandal Leak' : post.category}
                          </span>
                          {post.boosted && (
                            <span className="rounded bg-[#FACC15] px-1.5 py-0 text-[8.5px] font-black uppercase text-[#1E293B]">
                              Boosted
                            </span>
                          )}
                          {post.authorName !== state.playerName &&
                            (() => {
                              const savedAuthor = findSavedByNameOrId(
                                post.authorId,
                                post.authorName
                              );
                              return savedAuthor ? (
                                <button
                                  type="button"
                                  data-testid={`fb-post-call-${post.id}`}
                                  disabled={isLocked}
                                  onClick={() => {
                                    const res = initiateOutgoingCall(state, savedAuthor.id);
                                    if (res.ok) onUpdateState(res.state);
                                    else setFeedback({ tone: 'amber', text: res.message });
                                  }}
                                  className="inline-flex items-center gap-1 rounded-md border border-[#15803D] bg-emerald-50 px-1.5 py-0.5 text-[9px] font-extrabold text-[#15803D] hover:bg-emerald-100 disabled:opacity-40"
                                >
                                  <Phone className="h-2.5 w-2.5" />
                                  <span>Call · {savedAuthor.phoneNumber}</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  data-testid={`fb-post-get-number-${post.id}`}
                                  disabled={isLocked}
                                  onClick={() => {
                                    const res = saveFacebookCommenterContact(state, {
                                      idHint: post.authorId,
                                      name: post.authorName,
                                      authorRole:
                                        post.category === 'leak' ? 'Troll' : 'Citizen',
                                      phoneNumber: post.authorPhoneNumber,
                                      gender: post.authorGender,
                                    });
                                    setFeedback({ tone: 'emerald', text: res.message });
                                    setSelectedContactId(res.contactId);
                                    onUpdateState(res.state);
                                  }}
                                  className="inline-flex items-center gap-1 rounded-md border border-[#15803D]/35 bg-emerald-50 px-1.5 py-0.5 text-[9px] font-extrabold text-[#15803D] hover:bg-emerald-100 disabled:opacity-40"
                                >
                                  <UserPlus className="h-2.5 w-2.5" />
                                  <span>Get Number</span>
                                </button>
                              );
                            })()}
                        </div>
                        <span className="text-[9.5px] text-slate-400">{post.timestamp}</span>
                      </div>
                    </div>
                    {post.category === 'leak' && post.authorName !== state.playerName && (
                      <button
                        type="button"
                        data-testid={`fb-track-confront-${post.id}`}
                        disabled={isLocked}
                        onClick={() => {
                          const saved = findSavedByNameOrId(post.authorId, post.authorName);
                          const targetId = saved?.id ?? post.authorId ?? `troll_${post.id}`;
                          const res = assaultPerson(state, targetId, post.authorName);
                          setFeedback({
                            tone: res.reportedToPolice ? 'rose' : 'amber',
                            text: res.message,
                          });
                          onUpdateState(res.state);
                        }}
                        className="btn-civic inline-flex items-center gap-1 rounded-lg border border-rose-400 bg-rose-50 px-2 py-1 text-[9.5px] font-black text-rose-700 hover:bg-rose-100 disabled:opacity-40"
                      >
                        <ShieldAlert className="h-3 w-3" />
                        Track &amp; Confront
                      </button>
                    )}
                    {post.category !== 'leak' && !post.boosted && (
                      <button
                        type="button"
                        data-testid={`fb-boost-btn-${post.id}`}
                        disabled={isLocked || state.bankBalance < 2500}
                        onClick={() => {
                          const res = boostFacebookPost(state, post.id, 2500);
                          setFeedback({
                            tone: res.ok ? 'emerald' : 'rose',
                            text: res.message,
                          });
                          if (res.ok) onUpdateState(res.state);
                        }}
                        className="btn-civic inline-flex items-center gap-1 rounded-lg border border-[#1E293B]/30 bg-[#FACC15] px-2 py-1 text-[9.5px] font-black text-[#1E293B] hover:brightness-105 disabled:opacity-40"
                      >
                        <Sparkles className="h-3 w-3" />
                        Boost (P2,500)
                      </button>
                    )}
                  </div>

                  <p className="text-[11px] font-medium text-[#1E293B] leading-snug">
                    {post.text}
                  </p>

                  {isServingInForce(state, 'police') && post.authorName !== state.playerName && (
                    <div
                      data-testid={`fb-police-powers-${post.id}`}
                      className="flex flex-wrap items-center gap-1.5 rounded-xl border border-blue-800/30 bg-blue-50/70 px-2 py-1.5"
                    >
                      <span className="text-[9px] font-black uppercase text-[#1E3A8A]">
                        Police Action:
                      </span>
                      <button
                        type="button"
                        data-testid={`fb-police-search-${post.id}`}
                        disabled={isLocked}
                        onClick={() => {
                          const saved = findSavedByNameOrId(post.authorId, post.authorName);
                          const res = policeStopAndSearch(state, {
                            id: saved?.id ?? post.authorId ?? `fb_${post.id}`,
                            name: post.authorName,
                            phoneNumber: post.authorPhoneNumber,
                          });
                          setFeedback({
                            tone: res.foundContraband ? 'emerald' : res.ok ? 'amber' : 'rose',
                            text: res.message,
                          });
                          if (res.ok) onUpdateState(res.state);
                        }}
                        className="btn-civic rounded-lg border border-blue-700 bg-[#1E3A8A] px-2 py-0.5 text-[9px] font-extrabold text-white disabled:opacity-40"
                      >
                        Stop &amp; Search
                      </button>
                      <button
                        type="button"
                        data-testid={`fb-police-arrest-${post.id}`}
                        disabled={isLocked}
                        onClick={() => {
                          const saved = findSavedByNameOrId(post.authorId, post.authorName);
                          const res = policeArrestCitizen(state, {
                            id: saved?.id ?? post.authorId ?? `fb_${post.id}`,
                            name: post.authorName,
                            phoneNumber: post.authorPhoneNumber,
                          });
                          setFeedback({
                            tone: res.validArrest ? 'emerald' : 'rose',
                            text: res.message,
                          });
                          if (res.ok) onUpdateState(res.state);
                        }}
                        className="btn-civic rounded-lg border border-[#1E293B] bg-[#FACC15] px-2 py-0.5 text-[9px] font-extrabold text-[#1E293B] disabled:opacity-40"
                      >
                        Arrest Suspect
                      </button>
                    </div>
                  )}

                  <div className="flex items-center gap-3 border-y border-slate-100 py-1 text-[9.5px] font-bold text-slate-500">
                    <span className="inline-flex items-center gap-1 text-[#15803D]">
                      <ThumbsUp className="h-3 w-3" /> {post.likes}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Share2 className="h-3 w-3" /> {post.shares} shares
                    </span>
                    {post.followerDelta !== 0 && (
                      <span
                        className={
                          post.followerDelta > 0 ? 'text-[#15803D]' : 'text-rose-600'
                        }
                      >
                        {post.followerDelta > 0 ? '+' : ''}
                        {post.followerDelta} followers
                      </span>
                    )}
                  </div>

                  {/* NPC Comments */}
                  {post.comments.length > 0 && (
                    <div className="space-y-1">
                      {post.comments.map((cm) => {
                        const savedCm = findSavedByNameOrId(cm.authorId, cm.authorName);
                        return (
                          <div
                            key={cm.id}
                            className="flex items-start gap-2 rounded-xl bg-[#FAFAF9] px-2.5 py-1.5 text-[10px]"
                          >
                            <CharacterAvatar
                              seed={cm.authorId || cm.authorName}
                              gender={cm.authorGender}
                              role={
                                cm.authorRole === 'Rival'
                                  ? 'rival'
                                  : cm.authorRole === 'Ally'
                                  ? 'ally'
                                  : 'citizen'
                              }
                              mood={
                                cm.sentiment === 'hostile'
                                  ? 'angry'
                                  : cm.sentiment === 'snark'
                                  ? 'smug'
                                  : 'happy'
                              }
                              size={26}
                              className="mt-0.5"
                            />
                            <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-extrabold text-[#1E293B]">
                                {cm.authorName}
                              </span>
                              <span
                                className={`rounded px-1 text-[8px] font-extrabold uppercase ${
                                  cm.authorRole === 'Rival'
                                    ? 'bg-rose-100 text-rose-700'
                                    : cm.authorRole === 'Troll'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-emerald-100 text-[#15803D]'
                                }`}
                              >
                                {cm.authorRole}
                              </span>
                              {savedCm ? (
                                <button
                                  type="button"
                                  data-testid={`fb-call-commenter-${cm.id}`}
                                  disabled={isLocked}
                                  onClick={() => {
                                    const res = initiateOutgoingCall(state, savedCm.id);
                                    if (res.ok) onUpdateState(res.state);
                                    else setFeedback({ tone: 'amber', text: res.message });
                                  }}
                                  className="ml-auto inline-flex items-center gap-1 rounded-md border border-[#15803D] bg-emerald-50 px-1.5 py-0.5 text-[9px] font-extrabold text-[#15803D] hover:bg-emerald-100 disabled:opacity-40"
                                >
                                  <Phone className="h-2.5 w-2.5" />
                                  <span>Call · {savedCm.phoneNumber}</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  data-testid={`fb-get-number-${cm.id}`}
                                  disabled={isLocked}
                                  onClick={() => {
                                    const res = saveFacebookCommenterContact(state, {
                                      idHint: cm.authorId,
                                      name: cm.authorName,
                                      authorRole: cm.authorRole,
                                      phoneNumber: cm.authorPhoneNumber,
                                      gender: cm.authorGender,
                                    });
                                    setFeedback({ tone: 'emerald', text: res.message });
                                    setSelectedContactId(res.contactId);
                                    onUpdateState(res.state);
                                  }}
                                  className="ml-auto inline-flex items-center gap-1 rounded-md border border-[#15803D]/35 bg-emerald-50 px-1.5 py-0.5 text-[9px] font-extrabold text-[#15803D] hover:bg-emerald-100 disabled:opacity-40"
                                >
                                  <UserPlus className="h-2.5 w-2.5" />
                                  <span>Get Number</span>
                                </button>
                              )}
                            </div>
                            <p className="mt-0.5 text-slate-600">{cm.text}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </article>
              ))
            )}
          </div>
        </div>
      )}

      {/* APP 4: CALL LOG & NOTIFICATIONS */}
      {activeApp === 'calls' && (
        <div className="space-y-2" data-testid="phone-calls-panel">
          {callLog.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-5 text-center text-xs text-slate-500">
              No calls or notifications logged yet. Call saved contacts, or watch out for angry lenders and spouse warnings!
            </div>
          ) : (
            callLog.map((entry) => {
              const Icon =
                entry.direction === 'incoming'
                  ? PhoneIncoming
                  : entry.direction === 'missed'
                  ? PhoneMissed
                  : entry.direction === 'outgoing'
                  ? PhoneOutgoing
                  : ShieldAlert;
              return (
                <div
                  key={entry.id}
                  className={`flex items-start gap-2.5 rounded-2xl border bg-white p-3 shadow-xs ${
                    entry.isScandalOrDebt ? 'border-rose-300 bg-rose-50/30' : 'border-slate-200'
                  }`}
                >
                  <div className="relative shrink-0">
                    <CharacterAvatar
                      seed={entry.callerName}
                      role={
                        entry.callerName.toLowerCase().includes('sheriff')
                          ? 'sheriff'
                          : entry.callerName.toLowerCase().includes('police')
                          ? 'police'
                          : entry.callerName.toLowerCase().includes('bank')
                          ? 'bank'
                          : 'ally'
                      }
                      mood={entry.isScandalOrDebt ? 'angry' : 'neutral'}
                      size={36}
                      shape="rounded"
                    />
                    <span
                      className={`absolute -right-1 -bottom-1 flex h-4 w-4 items-center justify-center rounded-full border border-white ${
                        entry.isScandalOrDebt
                          ? 'bg-rose-600 text-white'
                          : 'bg-[#15803D] text-white'
                      }`}
                    >
                      <Icon className="h-2.5 w-2.5" />
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-[#1E293B]">
                        {entry.callerName}
                      </span>
                      <span className="text-[9.5px] font-semibold text-slate-400">
                        {entry.timestamp}
                      </span>
                    </div>
                    {entry.phoneNumber && (
                      <div className="text-[9.5px] font-mono-tabular font-bold text-[#15803D]">
                        {entry.phoneNumber}
                      </div>
                    )}
                    <p className="mt-0.5 text-[10.5px] text-slate-600 leading-snug">
                      {entry.summary}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
