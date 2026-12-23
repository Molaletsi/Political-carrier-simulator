import { getPlayerRankDialogueTier, pickDialogueForState } from '../data/characterDialogues';
import type {
  ActiveAffairRecord,
  BankLoanRecord,
  FacebookComment,
  FacebookPost,
  GameState,
  LifeLogEntry,
  PhoneCallLogEntry,
  PhoneContact,
  SocialNpc,
  WhatsAppMessage,
  WhatsAppThread,
} from '../types/game';
import {
  borrowFromAlly,
  computeAllyBorrowOffer,
  demandNpcLoanPayment,
  getAllyWealthTier,
  getNpcGrudge,
  isPlayerSpouse,
  repayAllyLoan,
  resolveIncomingCallChoice,
  respondToNpcBorrowRequest,
  sueNpcDebtorInCourt,
} from './allyLoans';
import { fireBusinessManager, sueManagerInCourt } from './businessOperations';
import { maybePublishPlayerStory } from './chronicleSystem';
import {
  formatPlayerDisplayName,
  getBadgePrestigeSummary,
  getRetiredOfficerReactionLine,
  isRetiredSeniorOfficer,
} from './forceCareers';
import { resolveAssaultArrestCall } from './legalSystem';
import {
  getActiveLoans,
  getNonTenderDebtTotal,
  logBankTransaction,
  paySpecificLoan,
} from './loanUnderwriting';
import { startDialogueSession } from '../data/dialogueTrees';
import {
  isRestrictedFromRomance,
  normalizeNpcDemographics,
  recordBetrayedSpouseGrudge,
  shouldPromoteToAlly,
  syncPeoplePools,
} from './peopleSystem';

export type SmartphoneRng = () => number;

export function generateBotswanaPhone(seed: string): string {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h = h >>> 0;
  const prefixes = ['71', '72', '74', '75', '76'];
  const prefix = prefixes[h % prefixes.length] ?? '71';
  const mid = String(100 + ((h >>> 4) % 900));
  const tail = String(100 + ((h >>> 14) % 900));
  return `${prefix} ${mid} ${tail}`;
}

export type UnifiedCallActionId =
  | 'answer'
  | 'connect_outgoing'
  | 'decline'
  | 'cancel_outgoing'
  | 'hang_up'
  | 'chat'
  | 'ask_loan'
  | 'pay_now'
  | 'promise_later'
  | 'flirt'
  | 'talk_rubbish'
  | 'police_accept_summons';

export type PhoneCallActionId = 'chat' | 'borrow' | 'flirt' | 'talk_rubbish';
export type WhatsAppQuickActionId =
  | 'greeting'
  | 'ask_loan'
  | 'flirt'
  | 'talk_rubbish'
  | 'repay_debt'
  | 'apologize';

function clamp(n: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, n));
}

function fmt(n: number): string {
  return `P${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
}

function mkLog(
  age: number,
  year: number,
  category: LifeLogEntry['category'],
  headline: string,
  detail: string
): LifeLogEntry {
  return {
    id: `log_${year}_${Math.random().toString(36).slice(2, 9)}`,
    age,
    year,
    category,
    headline,
    detail,
  };
}

function findNpcInPools(state: GameState, npcId: string): SocialNpc | null {
  return (
    state.citizens?.find((p) => p.id === npcId) ??
    state.politicians?.find((p) => p.id === npcId) ??
    state.people?.find((p) => p.id === npcId) ??
    null
  );
}

export function contactToSyntheticNpc(c: PhoneContact): SocialNpc {
  return {
    id: c.id,
    name: c.name,
    archetype:
      c.wealthTier === 'Tycoon' || c.wealthTier === 'Wealthy'
        ? 'Businessperson'
        : c.roleType === 'politician'
        ? 'Party Activist'
        : 'Professional',
    roleTitle: c.roleTitle,
    age: 30,
    town: c.town,
    gender: c.gender,
    relationshipStatus: c.relationshipStatus,
    spouseName: c.spouseName,
    phoneNumber: c.phoneNumber,
    activeSecretAffair: c.activeAffair,
    relationshipType: c.relationshipType ?? 'acquaintance',
    affection: c.affection,
    trust: c.trust,
    popularity: c.popularity ?? 50,
    looks: c.looks ?? 70,
    wealthStandards: c.wealthStandards ?? 45,
    expectedSalary: c.expectedSalary ?? 26000,
    bio: `${c.roleTitle} saved in Phone Contacts.`,
    roleType: c.roleType,
    directoryCategory: c.roleType,
    isAlly: c.isAlly,
    partyCode: c.partyCode,
  };
}

function resolveContactOrNpc(
  state: GameState,
  contactId: string
): { contact: PhoneContact | null; poolNpc: SocialNpc | null } {
  const poolNpcRaw = findNpcInPools(state, contactId);
  const poolNpc = poolNpcRaw ? normalizeNpcDemographics(poolNpcRaw) : null;
  const saved = (state.phoneContacts ?? []).find((c) => c.id === contactId) ?? null;
  if (saved && poolNpc) {
    return {
      contact: {
        ...saved,
        gender: poolNpc.gender ?? saved.gender,
        relationshipStatus: poolNpc.relationshipStatus ?? saved.relationshipStatus,
        spouseName: poolNpc.spouseName ?? saved.spouseName,
        phoneNumber: poolNpc.phoneNumber ?? saved.phoneNumber,
        trust: poolNpc.trust,
        affection: poolNpc.affection,
        relationshipType: poolNpc.relationshipType,
        isAlly: poolNpc.isAlly,
        activeAffair: poolNpc.activeSecretAffair ?? saved.activeAffair,
      },
      poolNpc,
    };
  }
  return { contact: saved, poolNpc };
}

function applyContactAndPoolPatch(
  state: GameState,
  contactId: string,
  patch: {
    trust?: number;
    affection?: number;
    relationshipType?: SocialNpc['relationshipType'];
    activeAffair?: boolean;
    blocked?: boolean;
    muted?: boolean;
    insultCount?: number;
    sourceTag?: PhoneContact['sourceTag'];
    exposedPlayerOnFacebook?: boolean;
    isAlly?: boolean;
  }
): Partial<GameState> {
  const patchNpc = (p: SocialNpc): SocialNpc => {
    if (p.id !== contactId) return p;
    const nextTrust = patch.trust !== undefined ? clamp(patch.trust) : p.trust;
    const nextAff = patch.affection !== undefined ? clamp(patch.affection) : p.affection;
    const updated: SocialNpc = {
      ...p,
      trust: nextTrust,
      affection: nextAff,
      relationshipType: patch.relationshipType ?? p.relationshipType,
      activeSecretAffair:
        patch.activeAffair !== undefined ? patch.activeAffair : p.activeSecretAffair,
      exposedPlayerOnFacebook:
        patch.exposedPlayerOnFacebook !== undefined
          ? patch.exposedPlayerOnFacebook
          : p.exposedPlayerOnFacebook,
      lastInteractionYear: state.year,
    };
    return {
      ...updated,
      isAlly: patch.isAlly !== undefined ? patch.isAlly : shouldPromoteToAlly(updated),
    };
  };

  const synced = syncPeoplePools(
    (state.citizens ?? []).map(patchNpc),
    (state.politicians ?? []).map(patchNpc)
  );

  const nextContacts = (state.phoneContacts ?? []).map((c) =>
    c.id === contactId
      ? {
          ...c,
          trust: patch.trust !== undefined ? clamp(patch.trust) : c.trust,
          affection: patch.affection !== undefined ? clamp(patch.affection) : c.affection,
          relationshipType: patch.relationshipType ?? c.relationshipType,
          activeAffair:
            patch.activeAffair !== undefined ? patch.activeAffair : c.activeAffair,
          blocked: patch.blocked !== undefined ? patch.blocked : c.blocked,
          muted: patch.muted !== undefined ? patch.muted : c.muted,
          insultCount:
            patch.insultCount !== undefined ? patch.insultCount : c.insultCount,
          sourceTag: patch.sourceTag ?? c.sourceTag,
          exposedPlayerOnFacebook:
            patch.exposedPlayerOnFacebook !== undefined
              ? patch.exposedPlayerOnFacebook
              : c.exposedPlayerOnFacebook,
          ...(patch.isAlly !== undefined ? { isAlly: patch.isAlly } : {}),
        }
      : c
  );

  return {
    citizens: synced.citizens,
    politicians: synced.politicians,
    people: synced.people,
    phoneContacts: nextContacts,
  };
}

function appendWhatsAppMessages(
  threads: Record<string, WhatsAppThread> | undefined,
  contactId: string,
  newMsgs: WhatsAppMessage[],
  resetUnread = true
): Record<string, WhatsAppThread> {
  const map = { ...(threads ?? {}) };
  const existing = map[contactId] ?? { contactId, unreadCount: 0, messages: [] };
  map[contactId] = {
    ...existing,
    unreadCount: resetUnread ? 0 : existing.unreadCount + 1,
    messages: [...existing.messages, ...newMsgs].slice(-40),
  };
  return map;
}

export function savePhoneContact(
  state: GameState,
  npcId: string
): { state: GameState; ok: boolean; alreadySaved?: boolean; message: string } {
  const existing = (state.phoneContacts ?? []).find((c) => c.id === npcId);
  if (existing) {
    return {
      state,
      ok: true,
      alreadySaved: true,
      message: `${existing.name} (${existing.phoneNumber}) is already saved in Phone Contacts.`,
    };
  }
  const rawNpc = findNpcInPools(state, npcId);
  if (!rawNpc) {
    return { state, ok: false, message: 'Person not found in directory.' };
  }
  const npc = normalizeNpcDemographics(rawNpc);
  const contact: PhoneContact = {
    id: npc.id,
    name: npc.name,
    gender: npc.gender ?? 'female',
    relationshipStatus: npc.relationshipStatus ?? 'single',
    spouseName: npc.spouseName ?? null,
    wealthTier: getAllyWealthTier(npc),
    trust: npc.trust,
    affection: npc.affection,
    roleType: (npc.roleType ?? npc.directoryCategory ?? 'citizen') === 'politician' ? 'politician' : 'citizen',
    roleTitle: npc.roleTitle,
    town: npc.town,
    partyCode: npc.partyCode,
    phoneNumber: npc.phoneNumber ?? generateBotswanaPhone(`${npc.id}:${npc.name}`),
    savedYear: state.year,
    blocked: false,
    muted: false,
    isAlly: Boolean(npc.isAlly),
    relationshipType: npc.relationshipType,
    activeAffair: Boolean(npc.activeSecretAffair),
    insultCount: 0,
    sourceTag: 'People Directory',
    expectedSalary: npc.expectedSalary,
    wealthStandards: npc.wealthStandards,
    looks: npc.looks,
    popularity: npc.popularity,
  };

  const nextThreads = appendWhatsAppMessages(
    state.whatsappThreads,
    npc.id,
    [
      {
        id: `wa_init_${state.year}_${npc.id}`,
        sender: 'contact',
        text: `Hey ${state.playerName.split(' ')[0]}! Saved my number (${contact.phoneNumber}) — ping me anytime.`,
        year: state.year,
        timestamp: `Yr ${state.year}`,
      },
    ],
    false
  );

  return {
    state: {
      ...state,
      phoneContacts: [contact, ...(state.phoneContacts ?? [])],
      whatsappThreads: nextThreads,
      unreadWhatsApp: (state.unreadWhatsApp ?? 0) + 1,
      logs: [
        mkLog(
          state.age,
          state.year,
          'career',
          `Saved Number: ${contact.name} (${contact.phoneNumber})`,
          `${contact.roleTitle} (${contact.town}) permanently saved to your Smartphone Contacts.`
        ),
        ...state.logs,
      ].slice(0, 80),
    },
    ok: true,
    message: `Saved ${contact.name} (${contact.phoneNumber}) permanently to your Phone app!`,
  };
}

export function saveFacebookCommenterContact(
  state: GameState,
  payload: {
    idHint?: string;
    name: string;
    authorRole?: FacebookComment['authorRole'];
    phoneNumber?: string;
    gender?: 'male' | 'female';
  }
): {
  state: GameState;
  ok: boolean;
  alreadySaved?: boolean;
  contactId: string;
  message: string;
} {
  const cleanName = payload.name.replace(/\s+\((Exposed DMs|Leaked Chat)\)$/i, '').trim();
  const normalizedSlug = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  const fallbackId = payload.idHint?.trim() || `fb_contact_${normalizedSlug || 'user'}`;

  // 1. Check if already in saved contacts by id, phoneNumber, or name
  const existing = (state.phoneContacts ?? []).find(
    (c) =>
      c.id === fallbackId ||
      c.name.toLowerCase() === cleanName.toLowerCase() ||
      (payload.phoneNumber && c.phoneNumber === payload.phoneNumber)
  );
  if (existing) {
    return {
      state,
      ok: true,
      alreadySaved: true,
      contactId: existing.id,
      message: `${existing.name} (${existing.phoneNumber}) is already saved in Phone Contacts.`,
    };
  }

  // 2. Match against existing directory citizens/politicians first
  const allPool = [
    ...(state.citizens ?? []),
    ...(state.politicians ?? []),
    ...(state.people ?? []),
  ];
  const poolMatch = allPool.find(
    (p) => p.id === fallbackId || p.name.toLowerCase() === cleanName.toLowerCase()
  );
  if (poolMatch) {
    const saved = savePhoneContact(state, poolMatch.id);
    if (saved.ok) {
      const taggedContacts = (saved.state.phoneContacts ?? []).map((c) =>
        c.id === poolMatch.id
          ? { ...c, sourceTag: c.sourceTag ?? ('Facebook Commenter' as const) }
          : c
      );
      return {
        state: { ...saved.state, phoneContacts: taggedContacts },
        ok: true,
        contactId: poolMatch.id,
        message: saved.message,
      };
    }
  }

  // 3. Create permanent Contact from Facebook profile/commenter
  let h = 0;
  for (let i = 0; i < cleanName.length; i++) {
    h = (h * 31 + cleanName.charCodeAt(i)) >>> 0;
  }
  const phone = payload.phoneNumber ?? generateBotswanaPhone(`fb:${cleanName}`);
  const isRival = payload.authorRole === 'Rival';
  const isTroll = payload.authorRole === 'Troll';
  const isFan = payload.authorRole === 'Fan';
  const gender: 'male' | 'female' = payload.gender ?? (h % 2 === 0 ? 'female' : 'male');
  const relStatuses: ('single' | 'in_relationship' | 'married')[] = [
    'single',
    'in_relationship',
    'married',
  ];
  const relStatus = relStatuses[h % relStatuses.length] ?? 'single';

  const newContact: PhoneContact = {
    id: fallbackId,
    name: cleanName,
    gender,
    relationshipStatus: relStatus,
    spouseName: relStatus === 'married' ? (gender === 'female' ? 'Kabo M.' : 'Naledi K.') : null,
    wealthTier: isRival ? 'Wealthy' : isFan ? 'Comfortable' : 'Modest',
    trust: isFan ? 56 : isRival ? 18 : isTroll ? 22 : 34,
    affection: isFan ? 52 : isRival ? 14 : isTroll ? 18 : 30,
    roleType: isRival ? 'politician' : 'citizen',
    roleTitle: 'Facebook Commenter',
    sourceTag: 'Facebook Commenter',
    town: state.homeVillage || 'Gaborone',
    phoneNumber: phone,
    savedYear: state.year,
    blocked: false,
    muted: false,
    isAlly: false,
    relationshipType: 'acquaintance',
    insultCount: 0,
    expectedSalary: isRival ? 85000 : 28000,
    wealthStandards: isRival ? 65 : 35,
    looks: 68,
    popularity: isRival ? 60 : 35,
  };

  const opener = isTroll
    ? `So you grabbed my number (${phone}) from the comments? Talk nicely or watch this screenshot go viral.`
    : isRival
    ? `Saw you saved my number from Facebook. Keep it civil or settle this on the ballot.`
    : `Dumela ${state.playerName.split(' ')[0]}! Thanks for grabbing my number (${phone}) off Facebook.`;

  const nextThreads = appendWhatsAppMessages(
    state.whatsappThreads,
    newContact.id,
    [
      {
        id: `wa_fb_${state.year}_${newContact.id}`,
        sender: 'contact',
        text: opener,
        year: state.year,
        timestamp: `Yr ${state.year}`,
      },
    ],
    false
  );

  return {
    state: {
      ...state,
      phoneContacts: [newContact, ...(state.phoneContacts ?? [])],
      whatsappThreads: nextThreads,
      unreadWhatsApp: (state.unreadWhatsApp ?? 0) + 1,
      logs: [
        mkLog(
          state.age,
          state.year,
          'career',
          `Grabbed Number: ${newContact.name} (${phone})`,
          `Saved ${newContact.name} [Facebook Commenter] directly to Phone Contacts & WhatsApp.`
        ),
        ...state.logs,
      ].slice(0, 80),
    },
    ok: true,
    contactId: newContact.id,
    message: `Saved ${newContact.name} (${phone}) [Facebook Commenter] to Contacts & WhatsApp!`,
  };
}

export function toggleBlockContact(
  state: GameState,
  contactId: string
): { state: GameState; blocked: boolean; message: string } {
  const target = (state.phoneContacts ?? []).find((c) => c.id === contactId);
  if (!target) {
    return { state, blocked: false, message: 'Contact not found.' };
  }
  const nextBlocked = !target.blocked;
  return {
    state: {
      ...state,
      phoneContacts: (state.phoneContacts ?? []).map((c) =>
        c.id === contactId ? { ...c, blocked: nextBlocked } : c
      ),
    },
    blocked: nextBlocked,
    message: nextBlocked
      ? `Blocked ${target.name} — calls & WhatsApp texts paused.`
      : `Unblocked ${target.name} — communication restored.`,
  };
}

export function toggleMuteContact(
  state: GameState,
  contactId: string
): { state: GameState; muted: boolean; message: string } {
  const target = (state.phoneContacts ?? []).find((c) => c.id === contactId);
  if (!target) {
    return { state, muted: false, message: 'Contact not found.' };
  }
  const nextMuted = !target.muted;
  const threads = { ...(state.whatsappThreads ?? {}) };
  if (threads[contactId]) {
    threads[contactId] = { ...threads[contactId], muted: nextMuted };
  }
  return {
    state: {
      ...state,
      phoneContacts: (state.phoneContacts ?? []).map((c) =>
        c.id === contactId ? { ...c, muted: nextMuted } : c
      ),
      whatsappThreads: threads,
    },
    muted: nextMuted,
    message: nextMuted
      ? `Muted WhatsApp notifications from ${target.name}.`
      : `Unmuted WhatsApp notifications from ${target.name}.`,
  };
}

export function toggleMuteAllGroups(state: GameState): { state: GameState; muted: boolean } {
  const next = !state.mutedWhatsAppGroups;
  return {
    state: { ...state, mutedWhatsAppGroups: next },
    muted: next,
  };
}

function handlePhoneFlirtOutcome(
  state: GameState,
  contact: PhoneContact,
  poolNpc: SocialNpc | null,
  sourceChannel: 'call' | 'whatsapp',
  rng: SmartphoneRng
): { state: GameState; ok: boolean; accepted: boolean; message: string; replyText: string } {
  const synthetic = poolNpc ?? contactToSyntheticNpc(contact);
  const restriction = isRestrictedFromRomance(state, synthetic);
  if (contact.roleType === 'politician' || restriction.blocked) {
    const reason =
      restriction.reason ??
      `${contact.name} is a political figure — you can only date or marry everyday citizens.`;
    return {
      state,
      ok: false,
      accepted: false,
      message: reason,
      replyText: 'Keep it strictly political — I do not mix campaigns with romance.',
    };
  }

  if (getNpcGrudge(state, contact)) {
    const dlg = pickDialogueForState(state, 'ally', 'betrayed_grudge', rng);
    const patch = applyContactAndPoolPatch(state, contact.id, {
      trust: clamp(contact.trust - 10),
      affection: clamp(contact.affection - 10),
    });
    return {
      state: { ...state, ...patch, spokenDialogueHistory: dlg.spokenDialogueHistory },
      ok: false,
      accepted: false,
      message: `${contact.name}: "${dlg.text}"`,
      replyText: dlg.text,
    };
  }

  const isMarried =
    contact.relationshipStatus === 'married' && state.spouse?.spouseNpcId !== contact.id;
  const isInRel = contact.relationshipStatus === 'in_relationship';
  const badgePrestige = getBadgePrestigeSummary(state);
  const baseOdds =
    45 +
    (contact.affection - 30) * 0.65 +
    Math.round(badgePrestige.prestigeBonus * 0.6) -
    (isMarried ? 24 : isInRel ? 10 : 0);
  const accepted = rng() * 100 < clamp(baseOdds, 12, 88);

  if (accepted) {
    const nextAff = clamp(contact.affection + 12);
    const nextTrust = clamp(contact.trust + 4);
    const nextRel =
      contact.relationshipType === 'dating' || nextAff >= 65 ? 'partner' : 'dating';
    const nextAffairs: ActiveAffairRecord[] = [...(state.activeAffairs ?? [])];
    if (isMarried && !nextAffairs.some((a) => a.contactId === contact.id && !a.marriageWrecked)) {
      nextAffairs.push({
        contactId: contact.id,
        partnerName: contact.name,
        spouseName: contact.spouseName ?? 'Spouse',
        startedYear: state.year,
        exposed: false,
        marriageWrecked: false,
      });
    }
    const patch = applyContactAndPoolPatch(state, contact.id, {
      affection: nextAff,
      trust: nextTrust,
      relationshipType: nextRel,
      activeAffair: isMarried ? true : contact.activeAffair,
    });
    const replyText = isMarried
      ? `Haha... keep this between us. ${contact.spouseName ?? 'My spouse'} must NEVER see these texts.`
      : `Stop making me smile like this! Maybe we can meet up away from the cameras soon.`;
    let nextState: GameState = {
      ...state,
      ...patch,
      hasAffair: isMarried || Boolean(state.spouse && state.spouse.name !== contact.name) ? true : state.hasAffair,
      affairPartner:
        isMarried || Boolean(state.spouse && state.spouse.name !== contact.name)
          ? contact.name
          : state.affairPartner,
      activeAffairs: nextAffairs,
      logs: [
        mkLog(
          state.age,
          state.year,
          'family',
          isMarried
            ? `Secret Affair With Married ${contact.name}`
            : `Flirted Over ${sourceChannel === 'call' ? 'Phone' : 'WhatsApp'} With ${contact.name}`,
          replyText
        ),
        ...state.logs,
      ].slice(0, 80),
    };
    if (isMarried && contact.spouseName) {
      nextState = {
        ...nextState,
        ...recordBetrayedSpouseGrudge(nextState, contact.spouseName, 'affair', contact.name),
      };
    }
    return {
      state: nextState,
      ok: true,
      accepted: true,
      message: isMarried
        ? `Secret affair active with married ${contact.name}! High risk of marriage-wrecking scandal.`
        : `${contact.name} flirted back! Affection ${nextAff}/100 (${nextRel}).`,
      replyText,
    };
  }

  // Rejected — check married screenshot exposure backlash!
  if (isMarried && rng() < 0.52) {
    const dlg = pickDialogueForState(state, 'ally', 'flirt_married_caught', rng);
    const patch = applyContactAndPoolPatch(state, contact.id, {
      trust: clamp(contact.trust - 22),
      affection: clamp(contact.affection - 18),
      exposedPlayerOnFacebook: true,
    });
    const leakPost: FacebookPost = {
      id: `fb_married_flirt_${state.year}_${Math.random().toString(36).slice(2, 7)}`,
      category: 'leak',
      authorName: `${contact.name} (Exposed DMs)`,
      text: `"${dlg.text}" — ${state.playerName} tried sliding into my DMs despite knowing I am married!`,
      year: state.year,
      timestamp: `Yr ${state.year} · Exposed`,
      likes: 185 + Math.floor(rng() * 210),
      shares: 65 + Math.floor(rng() * 90),
      followerDelta: 0,
      influenceDelta: -2,
      backlash: true,
      comments: [
        {
          id: `fmc_${Date.now()}_1`,
          authorName: contact.spouseName ?? 'Angry Spouse',
          authorRole: 'Citizen',
          text: 'Unbelievable! Stay out of my marriage or face the press.',
          sentiment: 'hostile',
        },
        {
          id: `fmc_${Date.now()}_2`,
          authorName: '@CivicTrollBW',
          authorRole: 'Troll',
          text: 'Receipts in 4K! Somebody take their smartphone away.',
          sentiment: 'snark',
        },
      ],
    };
    const callAlert: PhoneCallLogEntry = {
      id: `call_caught_${state.year}_${Math.random().toString(36).slice(2, 7)}`,
      contactId: contact.id,
      callerName: `${contact.spouseName ?? 'Furious Spouse'}`,
      phoneNumber: contact.phoneNumber,
      direction: 'incoming',
      summary: `CAUGHT FLIRTING: ${contact.name} forwarded screenshots to their spouse & Facebook!`,
      year: state.year,
      timestamp: `Yr ${state.year}`,
      isScandalOrDebt: true,
    };
    let nextState: GameState = {
      ...state,
      ...patch,
      spokenDialogueHistory: dlg.spokenDialogueHistory,
      facebookPosts: [leakPost, ...(state.facebookPosts ?? [])].slice(0, 40),
      phoneCallLog: [callAlert, ...(state.phoneCallLog ?? [])].slice(0, 50),
      stats: {
        ...state.stats,
        approval: clamp(state.stats.approval - 6),
        integrity: clamp(state.stats.integrity - 5),
      },
      popularityScore: clamp((state.popularityScore ?? 15) - 2),
      logs: [
        mkLog(
          state.age,
          state.year,
          'scandal',
          `EXPOSED: Caught Flirting With Married ${contact.name}`,
          `"${dlg.text}" (-6 Approval, -5 Integrity, -22 Trust).`
        ),
        ...state.logs,
      ].slice(0, 80),
    };
    const news = maybePublishPlayerStory(nextState, {
      section: 'scandal',
      kicker: 'Screenshot Leak',
      headline: `Viral Screenshots Embarrass ${state.playerName} After Unwelcome Advances`,
      body: `Public reaction sharpened after ${contact.name} exposed persistent flirting messages online.`,
      baseLeakChance: 0.78,
      rng,
    });
    nextState = news.state;
    return {
      state: nextState,
      ok: true,
      accepted: false,
      message: `EXPOSED! ${contact.name} screenshotted your advance and posted it! (-6 Approval, -22 Trust).`,
      replyText: dlg.text,
    };
  }

  const patch = applyContactAndPoolPatch(state, contact.id, {
    affection: clamp(contact.affection - 4),
  });
  const replyText = isMarried
    ? `Please respect my marriage to ${contact.spouseName ?? 'my spouse'}. Let us keep it friendly.`
    : `Flattering, though I am not feeling that vibe right now.`;
  return {
    state: { ...state, ...patch },
    ok: true,
    accepted: false,
    message: `${contact.name} turned down your flirt: "${replyText}"`,
    replyText,
  };
}

function triggerPoliceCyberHarassmentCall(
  state: GameState,
  complainant: PhoneContact,
  channel: 'call' | 'whatsapp',
  rng: SmartphoneRng
): GameState {
  const threatDlg = pickDialogueForState(state, 'ally', 'police_report_threat', rng);
  const policeDlg = pickDialogueForState(
    { spokenDialogueHistory: threatDlg.spokenDialogueHistory },
    'police',
    'cyber_harassment_warning',
    rng
  );
  const offenseCount = (state.harassmentReportedCount ?? 0) + 1;
  const fineAmount = 4500 + (offenseCount - 1) * 2000;
  const evidenceNote =
    channel === 'whatsapp'
      ? `Screenshots of repeated WhatsApp insults submitted by ${complainant.name}.`
      : `Recorded abusive phone calls submitted by ${complainant.name}.`;

  const callEntry: PhoneCallLogEntry = {
    id: `call_police_${state.year}_${Math.random().toString(36).slice(2, 8)}`,
    contactId: complainant.id,
    callerName: 'Botswana Police Service',
    phoneNumber: '999 / 395 1161',
    direction: 'incoming',
    summary: `Police Warning (${complainant.name} Complaint): "${policeDlg.text}"`,
    year: state.year,
    timestamp: `Yr ${state.year}`,
    isScandalOrDebt: true,
  };

  let nextState: GameState = {
    ...state,
    harassmentReportedCount: offenseCount,
    spokenDialogueHistory: policeDlg.spokenDialogueHistory,
    phoneCallLog: [callEntry, ...(state.phoneCallLog ?? [])].slice(0, 50),
    logs: [
      mkLog(
        state.age,
        state.year,
        'scandal',
        `POLICE REPORT: ${complainant.name} Reported Harassment!`,
        `${evidenceNote} Botswana Police Service Cyber Unit is calling with an official warning & summons.`
      ),
      ...state.logs,
    ].slice(0, 80),
    activeModal: {
      type: 'incoming_call',
      call: {
        loanId: `cyber_${complainant.id}_${state.year}`,
        contactId: complainant.id,
        callerKind: 'police',
        callerName: 'Botswana Police Service',
        callerBadge: `Cyber Crime Unit · Re: ${complainant.name}`,
        roleTitle: `Complainant: ${complainant.name}`,
        phoneNumber: '999 / 395 1161',
        direction: 'incoming',
        callSubject: 'police_warning',
        amountOwed: fineAmount,
        dueYear: state.year,
        lineText: policeDlg.text,
        situation: 'cyber_harassment_warning',
        phase: 'ringing',
        extensionAllowed: false,
      },
    },
  };

  const pub = maybePublishPlayerStory(nextState, {
    section: 'investigation',
    kicker: 'Police Cyber Docket',
    headline: `${complainant.name} Files Cyber-Harassment Complaint Against ${state.playerName}`,
    body: `${evidenceNote} Police Cyber Unit opened an official criminal/civil defamation docket.`,
    baseLeakChance: 0.75,
    rng,
  });
  nextState = pub.state;
  return nextState;
}

function handleTrashTalkOutcome(
  state: GameState,
  contact: PhoneContact,
  channel: 'call' | 'whatsapp',
  rng: SmartphoneRng
): {
  state: GameState;
  comeback: string;
  leaked: boolean;
  insultCount: number;
  reportedToPolice: boolean;
  message: string;
} {
  const rankTier = getPlayerRankDialogueTier(state);
  const retiredTier =
    rankTier !== 'minister_president' &&
    rankTier !== 'police_commissioner' &&
    rankTier !== 'defence_commander'
      ? isRetiredSeniorOfficer(state)
      : null;
  const rankSituation =
    retiredTier === 'military_general' || retiredTier === 'military_field'
      ? 'trash_talk_retired_military'
      : retiredTier === 'police_command' || retiredTier === 'police_inspector'
      ? 'trash_talk_retired_police'
      : `trash_talk_${rankTier}`;
  const dlg = pickDialogueForState(state, 'ally', rankSituation, rng);
  const displayName = formatPlayerDisplayName(state);
  const nextTrust = clamp(contact.trust - 16);
  const nextAff = clamp(contact.affection - 14);
  const nextInsultCount = (contact.insultCount ?? 0) + 1;
  const patch = applyContactAndPoolPatch(state, contact.id, {
    trust: nextTrust,
    affection: nextAff,
    insultCount: nextInsultCount,
  });

  const leaked = rng() < 0.38;
  const reportThreshold = nextInsultCount >= 3 ? 0.85 : nextInsultCount === 2 ? 0.58 : 0;
  const reportedToPolice = nextInsultCount >= 2 && rng() < reportThreshold;
  let nextFacebookPosts = [...(state.facebookPosts ?? [])];
  let approvalDelta = 0;
  let integrityDelta = 0;

  if (leaked) {
    approvalDelta = -4;
    integrityDelta = -3;
    const leakPost: FacebookPost = {
      id: `fb_rubbish_leak_${state.year}_${Math.random().toString(36).slice(2, 7)}`,
      category: 'leak',
      authorId: contact.id,
      authorName: `${contact.name} (Leaked Chat)`,
      authorPhoneNumber: contact.phoneNumber,
      authorGender: contact.gender,
      text: `Look at how ${displayName} talks to people in private! "${dlg.text}"`,
      year: state.year,
      timestamp: `Yr ${state.year} · Leaked`,
      likes: 160 + Math.floor(rng() * 190),
      shares: 55 + Math.floor(rng() * 80),
      followerDelta: 0,
      influenceDelta: -2,
      backlash: true,
      comments: [
        {
          id: `trl_${Date.now()}_1`,
          authorName: '@BotsNewsWatch',
          authorRole: 'Troll',
          authorPhoneNumber: generateBotswanaPhone('@BotsNewsWatch'),
          text: 'Arrogance caught in HD! Wait until the ward elders read this.',
          sentiment: 'hostile',
        },
        {
          id: `trl_${Date.now()}_2`,
          authorName: 'Rival Campaign',
          authorRole: 'Rival',
          authorPhoneNumber: generateBotswanaPhone('Rival Campaign'),
          text: 'This is the temperament they want to bring to Parliament? Embarrassing.',
          sentiment: 'hostile',
        },
      ],
    };
    nextFacebookPosts = [leakPost, ...nextFacebookPosts].slice(0, 40);
  }

  let nextState: GameState = {
    ...state,
    ...patch,
    spokenDialogueHistory: dlg.spokenDialogueHistory,
    facebookPosts: nextFacebookPosts,
    stats: {
      ...state.stats,
      approval: clamp(state.stats.approval + approvalDelta),
      integrity: clamp(state.stats.integrity + integrityDelta),
    },
    logs: [
      mkLog(
        state.age,
        state.year,
        leaked ? 'scandal' : 'news',
        leaked
          ? `Chat Leaked! ${contact.name} Exposed Your Trash Talk`
          : `Heated ${channel === 'call' ? 'Call' : 'WhatsApp'} With ${contact.name}`,
        `Trust dropped to ${nextTrust}/100. Reply: "${dlg.text}"`
      ),
      ...state.logs,
    ].slice(0, 80),
  };

  if (leaked) {
    if (contact.spouseName) {
      nextState = {
        ...nextState,
        ...recordBetrayedSpouseGrudge(nextState, contact.spouseName, 'flirted', contact.name),
      };
    }
    const pub = maybePublishPlayerStory(nextState, {
      section: 'scandal',
      kicker: 'Leaked Audio/Chat',
      headline: `Insulting Messages Leak After ${state.playerName} Clashes With ${contact.name}`,
      body: `Circulating screenshots of sharp trash talk triggered public debate (-4% Approval).`,
      baseLeakChance: 0.72,
      rng,
    });
    nextState = pub.state;
  }

  return {
    state: nextState,
    comeback: dlg.text,
    leaked,
    insultCount: nextInsultCount,
    reportedToPolice,
    message: reportedToPolice
      ? `${contact.name} saved the evidence and REPORTED YOU TO POLICE! (-16 Trust): "${dlg.text}"`
      : leaked
      ? `${contact.name} snapped back AND leaked screenshots to Facebook! (-16 Trust, -4 Approval): "${dlg.text}"`
      : `${contact.name} fired back (-16 Trust): "${dlg.text}"`,
  };
}

export function performPhoneCall(
  state: GameState,
  contactId: string,
  action: PhoneCallActionId,
  borrowAmount?: number,
  rng: SmartphoneRng = Math.random
): { state: GameState; ok: boolean; quote?: string; message: string } {
  const { contact, poolNpc } = resolveContactOrNpc(state, contactId);
  if (!contact) {
    return { state, ok: false, message: 'Contact not found in Phone Contacts.' };
  }
  if (contact.blocked) {
    return {
      state,
      ok: false,
      message: `${contact.name} is blocked — unblock them in Contacts first.`,
    };
  }
  if (state.inPrisonYears > 0) {
    return { state, ok: false, message: 'Phone calls are restricted while incarcerated.' };
  }

  const addCallEntry = (s: GameState, summary: string, isAlert = false): GameState => ({
    ...s,
    phoneCallLog: [
      {
        id: `call_${s.year}_${Math.random().toString(36).slice(2, 8)}`,
        contactId: contact.id,
        callerName: contact.name,
        phoneNumber: contact.phoneNumber,
        direction: 'outgoing' as const,
        summary,
        year: s.year,
        timestamp: `Yr ${s.year}`,
        isScandalOrDebt: isAlert,
      },
      ...(s.phoneCallLog ?? []),
    ].slice(0, 50),
  });

  if (action === 'chat') {
    if (getNpcGrudge(state, contact)) {
      const dlg = pickDialogueForState(state, 'ally', 'betrayed_grudge', rng);
      const patch = applyContactAndPoolPatch(state, contact.id, {
        trust: clamp(contact.trust - 6),
      });
      const nextState = addCallEntry(
        {
          ...state,
          ...patch,
          spokenDialogueHistory: dlg.spokenDialogueHistory,
        },
        `Hostile grudge call (${contact.phoneNumber}): "${dlg.text}"`,
        true
      );
      return {
        state: nextState,
        ok: false,
        quote: dlg.text,
        message: `${contact.name}: "${dlg.text}" (-6 Trust)`,
      };
    }
    const topBranch =
      state.forceCareer?.active && state.forceCareer.branch === 'police' && state.forceCareer.rankIndex >= 12
        ? 'force_top_rank_greeting_police'
        : state.forceCareer?.active && state.forceCareer.branch === 'military' && state.forceCareer.rankIndex >= 16
        ? 'force_top_rank_greeting_military'
        : null;
    const retiredTier = !topBranch ? isRetiredSeniorOfficer(state) : null;
    const retiredBranch =
      retiredTier === 'military_general' || retiredTier === 'military_field'
        ? 'retired_officer_greeting_military'
        : retiredTier === 'police_command' || retiredTier === 'police_inspector'
        ? 'retired_officer_greeting_police'
        : null;
    const retiredReaction = retiredBranch ? getRetiredOfficerReactionLine(state) : null;
    const badgePrestige = getBadgePrestigeSummary(state);
    const hasBadgeBoost = !topBranch && badgePrestige.prestigeBonus >= 4;
    const badgeMention =
      hasBadgeBoost && badgePrestige.reactionLine && rng() < 0.45
        ? ` · ${badgePrestige.reactionLine}`
        : retiredReaction && rng() < 0.5
        ? ` · ${retiredReaction}`
        : '';
    const dlg = pickDialogueForState(state, 'ally', topBranch ?? retiredBranch ?? 'whatsapp_chat', rng);
    const trustGain = topBranch ? 6 : retiredBranch ? 5 : hasBadgeBoost ? 5 : 4;
    const nextTrust = clamp(contact.trust + trustGain);
    const nextAff = clamp(contact.affection + 4);
    const patch = applyContactAndPoolPatch(state, contact.id, {
      trust: nextTrust,
      affection: nextAff,
    });
    const nextState = addCallEntry(
      {
        ...state,
        ...patch,
        spokenDialogueHistory: dlg.spokenDialogueHistory,
        popularityScore: clamp((state.popularityScore ?? 15) + ((contact.popularity ?? 40) >= 75 || topBranch ? 1 : 0)),
      },
      `Friendly call (${contact.phoneNumber}): "${dlg.text}"`
    );
    return {
      state: nextState,
      ok: true,
      quote: dlg.text,
      message: `${contact.name}: "${dlg.text}" (+${trustGain} Trust, +4 Affection)${badgeMention}`,
    };
  }

  if (action === 'borrow') {
    const offer = computeAllyBorrowOffer(state, contact.id);
    const targetAmt = borrowAmount ?? offer.suggestedAmounts[0] ?? 1000;
    const res = borrowFromAlly(state, contact.id, targetAmt, rng);
    const nextState = addCallEntry(
      res.state,
      res.ok ? `Borrowed ${fmt(targetAmt)} on call.` : `Loan call declined: ${res.message}`,
      !res.ok
    );
    return { state: nextState, ok: res.ok, message: res.message };
  }

  if (action === 'flirt') {
    const res = handlePhoneFlirtOutcome(state, contact, poolNpc, 'call', rng);
    if (!res.ok) {
      return { state: res.state, ok: false, quote: res.replyText, message: res.message };
    }
    const nextState = addCallEntry(
      res.state,
      `Flirted on call: ${res.replyText}`,
      !res.accepted
    );
    return { state: nextState, ok: true, quote: res.replyText, message: res.message };
  }

  // 'talk_rubbish'
  const res = handleTrashTalkOutcome(state, contact, 'call', rng);
  let nextState = addCallEntry(
    res.state,
    `Heated trash-talk call: "${res.comeback}"`,
    res.leaked || res.reportedToPolice
  );
  if (res.reportedToPolice) {
    const refreshed =
      (nextState.phoneContacts ?? []).find((c) => c.id === contact.id) ?? contact;
    nextState = triggerPoliceCyberHarassmentCall(nextState, refreshed, 'call', rng);
  }
  return { state: nextState, ok: true, quote: res.comeback, message: res.message };
}

export function sendWhatsAppMessage(
  state: GameState,
  contactId: string,
  action: WhatsAppQuickActionId,
  amount?: number,
  rng: SmartphoneRng = Math.random
): { state: GameState; ok: boolean; message: string } {
  const { contact, poolNpc } = resolveContactOrNpc(state, contactId);
  if (!contact) {
    return { state, ok: false, message: 'Contact not found.' };
  }
  if (contact.blocked) {
    return {
      state,
      ok: false,
      message: `${contact.name} is blocked — unblock them to send WhatsApp messages.`,
    };
  }
  if (state.inPrisonYears > 0) {
    return { state, ok: false, message: 'WhatsApp is disabled while in prison.' };
  }

  const ts = `Yr ${state.year}`;
  const mkPlayerMsg = (text: string): WhatsAppMessage => ({
    id: `wa_p_${state.year}_${Math.random().toString(36).slice(2, 8)}`,
    sender: 'player',
    text,
    year: state.year,
    timestamp: ts,
  });
  const mkReplyMsg = (text: string): WhatsAppMessage => ({
    id: `wa_c_${state.year}_${Math.random().toString(36).slice(2, 8)}`,
    sender: 'contact',
    text,
    year: state.year,
    timestamp: ts,
  });

  if (action === 'greeting') {
    if (getNpcGrudge(state, contact)) {
      const dlg = pickDialogueForState(state, 'ally', 'betrayed_grudge', rng);
      const patch = applyContactAndPoolPatch(state, contact.id, {
        trust: clamp(contact.trust - 6),
      });
      const nextThreads = appendWhatsAppMessages(state.whatsappThreads, contact.id, [
        mkPlayerMsg(`Dumela ${contact.name.split(' ')[0]}! Checking in — how are things?`),
        mkReplyMsg(dlg.text),
      ]);
      return {
        state: {
          ...state,
          ...patch,
          spokenDialogueHistory: dlg.spokenDialogueHistory,
          whatsappThreads: nextThreads,
        },
        ok: false,
        message: `${contact.name}: "${dlg.text}" (-6 Trust)`,
      };
    }
    const topBranch =
      state.forceCareer?.active && state.forceCareer.branch === 'police' && state.forceCareer.rankIndex >= 12
        ? 'force_top_rank_greeting_police'
        : state.forceCareer?.active && state.forceCareer.branch === 'military' && state.forceCareer.rankIndex >= 16
        ? 'force_top_rank_greeting_military'
        : null;
    const retiredTier = !topBranch ? isRetiredSeniorOfficer(state) : null;
    const retiredBranch =
      retiredTier === 'military_general' || retiredTier === 'military_field'
        ? 'retired_officer_greeting_military'
        : retiredTier === 'police_command' || retiredTier === 'police_inspector'
        ? 'retired_officer_greeting_police'
        : null;
    const retiredReaction = retiredBranch ? getRetiredOfficerReactionLine(state) : null;
    const badgePrestige = getBadgePrestigeSummary(state);
    const hasBadgeBoost = !topBranch && badgePrestige.prestigeBonus >= 4;
    const showBadgeReaction = hasBadgeBoost && Boolean(badgePrestige.reactionLine) && rng() < 0.5;
    const dlg = pickDialogueForState(state, 'ally', topBranch ?? retiredBranch ?? 'whatsapp_chat', rng);
    const trustGain = topBranch ? 5 : retiredBranch ? 4 : hasBadgeBoost ? 4 : 3;
    const patch = applyContactAndPoolPatch(state, contact.id, {
      trust: clamp(contact.trust + trustGain),
      affection: clamp(contact.affection + 3),
    });
    const replyText = showBadgeReaction
      ? `${dlg.text} (${badgePrestige.reactionLine})`
      : retiredReaction && rng() < 0.5
      ? `${dlg.text} (${retiredReaction})`
      : dlg.text;
    const nextThreads = appendWhatsAppMessages(state.whatsappThreads, contact.id, [
      mkPlayerMsg(`Dumela ${contact.name.split(' ')[0]}! Checking in — how are things in ${contact.town}?`),
      mkReplyMsg(replyText),
    ]);
    return {
      state: {
        ...state,
        ...patch,
        spokenDialogueHistory: dlg.spokenDialogueHistory,
        whatsappThreads: nextThreads,
      },
      ok: true,
      message: `${contact.name} replied on WhatsApp (+${trustGain} Trust, +3 Affection).`,
    };
  }

  if (action === 'apologize') {
    const trustGain = contact.trust < 70 ? 8 : 3;
    const affGain = contact.affection < 70 ? 5 : 2;
    const patch = applyContactAndPoolPatch(state, contact.id, {
      trust: clamp(contact.trust + trustGain),
      affection: clamp(contact.affection + affGain),
    });
    const reply = `Alright, apology accepted. Let us keep things respectful going forward.`;
    const nextThreads = appendWhatsAppMessages(state.whatsappThreads, contact.id, [
      mkPlayerMsg(`Hey ${contact.name.split(' ')[0]}, I crossed the line earlier — genuinely sorry.`),
      mkReplyMsg(reply),
    ]);
    return {
      state: {
        ...state,
        ...patch,
        whatsappThreads: nextThreads,
      },
      ok: true,
      message: `${contact.name} accepted your apology (+${trustGain} Trust).`,
    };
  }

  if (action === 'ask_loan') {
    const offer = computeAllyBorrowOffer(state, contact.id);
    const reqAmt = amount ?? offer.suggestedAmounts[0] ?? 1000;
    const res = borrowFromAlly(state, contact.id, reqAmt, rng);
    const replyLine = res.ok
      ? `Sent ${fmt(reqAmt)} to your bank account. Just do not vanish by ${offer.dueYear}!`
      : res.message;
    const nextThreads = appendWhatsAppMessages(res.state.whatsappThreads, contact.id, [
      mkPlayerMsg(
        offer.isSpouseBlocked
          ? `Hey, could I sign a personal loan from you for ${fmt(reqAmt)}?`
          : `Quick favor — could you spot me ${fmt(reqAmt)} until next cycle?`
      ),
      mkReplyMsg(replyLine),
    ]);
    return {
      state: { ...res.state, whatsappThreads: nextThreads },
      ok: res.ok,
      message: res.message,
    };
  }

  if (action === 'repay_debt') {
    const activeLoan: BankLoanRecord | undefined = getActiveLoans(state).find(
      (l) => l.creditorType === 'ally' && l.creditorId === contact.id
    );
    if (!activeLoan) {
      return { state, ok: false, message: `You do not owe ${contact.name} any money.` };
    }
    const res = repayAllyLoan(state, activeLoan.id, amount, rng);
    const nextThreads = appendWhatsAppMessages(res.state.whatsappThreads, contact.id, [
      mkPlayerMsg(`Just transferred ${fmt(res.paid || activeLoan.balance)} toward our personal loan!`),
      mkReplyMsg(res.ok ? res.quote ?? 'Received cleanly, thank you!' : res.message),
    ]);
    return {
      state: { ...res.state, whatsappThreads: nextThreads },
      ok: res.ok,
      message: res.message,
    };
  }

  if (action === 'flirt') {
    const res = handlePhoneFlirtOutcome(state, contact, poolNpc, 'whatsapp', rng);
    if (!res.ok) {
      const nextThreads = appendWhatsAppMessages(res.state.whatsappThreads, contact.id, [
        mkPlayerMsg(`You always stand out in a room... free for a private drink tonight?`),
        mkReplyMsg(res.replyText),
      ]);
      return {
        state: { ...res.state, whatsappThreads: nextThreads },
        ok: false,
        message: res.message,
      };
    }
    const nextThreads = appendWhatsAppMessages(res.state.whatsappThreads, contact.id, [
      mkPlayerMsg(`Been thinking about you all week... let us link up privately tonight?`),
      mkReplyMsg(res.replyText),
    ]);
    return {
      state: { ...res.state, whatsappThreads: nextThreads },
      ok: true,
      message: res.message,
    };
  }

  // 'talk_rubbish'
  const res = handleTrashTalkOutcome(state, contact, 'whatsapp', rng);
  const nextThreads = appendWhatsAppMessages(res.state.whatsappThreads, contact.id, [
    mkPlayerMsg(`Honestly, stay in your lane — you are irrelevant in this town anyway.`),
    mkReplyMsg(
      res.reportedToPolice
        ? `${res.comeback} Screenshots saved — I am calling the Botswana Police Cyber Unit on you right now!`
        : res.comeback
    ),
  ]);
  let finalState: GameState = { ...res.state, whatsappThreads: nextThreads };
  if (res.reportedToPolice) {
    const refreshed =
      (finalState.phoneContacts ?? []).find((c) => c.id === contact.id) ?? contact;
    finalState = triggerPoliceCyberHarassmentCall(finalState, refreshed, 'whatsapp', rng);
  }
  return {
    state: finalState,
    ok: true,
    message: res.message,
  };
}

export function buildCyberHarassmentSummonsState(
  state: GameState,
  call: Extract<GameState['activeModal'], { type: 'incoming_call' }>['call'],
  extraFine = 0
): GameState {
  const complainant =
    (call.contactId
      ? (state.phoneContacts ?? []).find((c) => c.id === call.contactId)?.name
      : undefined) ?? 'Citizen Complainant';
  const totalFine = Math.max(2500, (call.amountOwed || 4500) + extraFine);
  const legalFees = 1200;
  return {
    ...state,
    logs: [
      mkLog(
        state.age,
        state.year,
        'scandal',
        `COURT SUMMONS: Cyber-Harassment & Defamation (${complainant})`,
        `Botswana Police Cyber Unit escalated ${complainant}'s complaint to the Magistrate's Court (Fine ${fmt(totalFine)} + ${fmt(legalFees)} fees).`
      ),
      ...state.logs,
    ].slice(0, 80),
    activeModal: {
      type: 'court_summons',
      summonsKind: 'cyber_harassment',
      chargeTitle: 'Insult, Cyber-Harassment & Criminal Defamation',
      complainantName: complainant,
      contactId: call.contactId,
      loanId: call.loanId || `cyber_${call.contactId ?? 'case'}_${state.year}`,
      loanLabel: `Cyber-Harassment & Defamation Charge (${complainant})`,
      amountDue: totalFine,
      legalFees,
      extensionDeadlineYear: state.year,
      seizureRiskText: `Complainant ${complainant} submitted call recordings & WhatsApp screenshots. Settle with a public apology to keep a Clean Record, or risk a Criminal/Civil Harassment Conviction blocking Party HQ offices.`,
    },
  };
}

export function initiateOutgoingCall(
  state: GameState,
  contactId: string,
  rng: SmartphoneRng = Math.random
): { state: GameState; ok: boolean; message: string } {
  if (state.inPrisonYears > 0) {
    return { state, ok: false, message: 'Phone calls are restricted while incarcerated.' };
  }
  if (state.activeModal.type !== 'none') {
    return { state, ok: false, message: 'Finish the active screen before placing a call.' };
  }
  const { contact } = resolveContactOrNpc(state, contactId);
  if (!contact) {
    return { state, ok: false, message: 'Contact not found in Phone Contacts.' };
  }

  const existingLoan = getActiveLoans(state).find(
    (l) => l.creditorType === 'ally' && l.creditorId === contact.id
  );
  const existingOwed = existingLoan ? Math.round(existingLoan.balance) : 0;
  const willReject = Boolean(contact.blocked || (contact.trust <= 8 && rng() < 0.7));

  const nextState: GameState = {
    ...state,
    activeModal: {
      type: 'incoming_call',
      call: {
        loanId: existingLoan?.id ?? `call_out_${contact.id}_${state.year}`,
        contactId: contact.id,
        callerKind: contact.roleType === 'politician' ? 'rival' : 'ally',
        callerName: contact.name,
        callerBadge:
          contact.sourceTag === 'Facebook Commenter'
            ? `Facebook Commenter · ${contact.roleTitle}`
            : contact.roleTitle,
        roleTitle: contact.roleTitle,
        phoneNumber: contact.phoneNumber,
        direction: 'outgoing',
        callSubject: 'contact',
        wealthTier: contact.wealthTier,
        amountOwed: existingOwed,
        dueYear: existingLoan?.dueYear ?? state.year + 1,
        lineText: contact.blocked
          ? `${contact.name} has blocked your number.`
          : getNpcGrudge(state, contact)
          ? pickDialogueForState(state, 'ally', 'betrayed_grudge', rng).text
          : state.forceCareer?.active && state.forceCareer.branch === 'police' && state.forceCareer.rankIndex >= 12
          ? pickDialogueForState(state, 'ally', 'force_top_rank_greeting_police', rng).text
          : state.forceCareer?.active && state.forceCareer.branch === 'military' && state.forceCareer.rankIndex >= 16
          ? pickDialogueForState(state, 'ally', 'force_top_rank_greeting_military', rng).text
          : `Connected with ${contact.name} (${contact.phoneNumber}). Choose how to open the conversation.`,
        situation: getNpcGrudge(state, contact) ? 'betrayed_grudge' : 'outgoing_call',
        phase: 'ringing',
        extensionAllowed: false,
        willReject,
        insultCountThisCall: 0,
        pendingPoliceReport: false,
      },
    },
  };

  return {
    state: nextState,
    ok: true,
    message: `Dialing ${contact.name} (${contact.phoneNumber})...`,
  };
}

export function resolveActivePhoneCallAction(
  state: GameState,
  action: UnifiedCallActionId,
  payload?: { amount?: number },
  rng: SmartphoneRng = Math.random
): GameState {
  if (state.activeModal.type !== 'incoming_call') {
    return state;
  }
  const call = state.activeModal.call;
  const subject =
    call.callSubject ??
    (call.callerKind === 'bank'
      ? 'bank_collections'
      : call.callerKind === 'police'
      ? 'police_warning'
      : call.direction === 'outgoing'
      ? 'contact'
      : 'ally_debt');

  const addCallEntry = (s: GameState, summary: string, isAlert = false): GameState => ({
    ...s,
    phoneCallLog: [
      {
        id: `call_${s.year}_${Math.random().toString(36).slice(2, 8)}`,
        contactId: call.contactId,
        callerName: call.callerName,
        phoneNumber: call.phoneNumber,
        direction: call.direction === 'outgoing' ? ('outgoing' as const) : ('incoming' as const),
        summary,
        year: s.year,
        timestamp: `Yr ${s.year}`,
        isScandalOrDebt: isAlert,
      },
      ...(s.phoneCallLog ?? []),
    ].slice(0, 50),
  });

  if (action === 'answer') {
    if (subject === 'bank_collections' || subject === 'sheriff_warning') {
      const targetKind = subject === 'sheriff_warning' ? 'sheriff' : 'bank';
      const goal = subject === 'sheriff_warning' ? 'sheriff_warning' : 'bank_collections';
      const res = startDialogueSession(
        state,
        {
          channel: 'phone',
          callDirection: call.direction ?? 'incoming',
          goal,
          targetId: call.loanId || subject,
          targetKind,
          targetName: call.callerName,
          targetRole: call.roleTitle ?? call.callerBadge,
          phoneNumber: call.phoneNumber,
          loanId: call.loanId,
          requestedAmount: call.amountOwed,
          openingLineText: call.lineText,
        },
        rng
      );
      if (res.ok) return res.state;
    }
    return {
      ...state,
      activeModal: {
        type: 'incoming_call',
        call: { ...call, phase: 'connected' },
      },
    };
  }

  if (action === 'connect_outgoing') {
    if (call.willReject) {
      const rejectedText =
        call.contactId &&
        (state.phoneContacts ?? []).find((c) => c.id === call.contactId)?.blocked
          ? 'Call failed — this contact is blocked. Unblock them in Contacts first.'
          : `${call.callerName} declined your call and sent you straight to voicemail.`;
      return addCallEntry(
        {
          ...state,
          activeModal: {
            type: 'incoming_call',
            call: { ...call, phase: 'rejected', lineText: rejectedText },
          },
        },
        `No answer (${call.phoneNumber}): sent to voicemail.`,
        false
      );
    }
    if (subject === 'bank_collections' || subject === 'sheriff_warning') {
      const targetKind = subject === 'sheriff_warning' ? 'sheriff' : 'bank';
      const goal = subject === 'sheriff_warning' ? 'sheriff_warning' : 'bank_collections';
      const res = startDialogueSession(
        state,
        {
          channel: 'phone',
          callDirection: 'outgoing',
          goal,
          targetId: call.loanId || subject,
          targetKind,
          targetName: call.callerName,
          targetRole: call.roleTitle ?? call.callerBadge,
          phoneNumber: call.phoneNumber,
          loanId: call.loanId,
          requestedAmount: call.amountOwed,
          openingLineText: call.lineText,
        },
        rng
      );
      if (res.ok) return res.state;
    }
    return {
      ...state,
      activeModal: {
        type: 'incoming_call',
        call: { ...call, phase: 'connected' },
      },
    };
  }

  if (action === 'cancel_outgoing') {
    return { ...state, activeModal: { type: 'none' } };
  }

  // Extended call actions for Sheriff warning, NPC borrow/demand, Scammed client, Manager confrontation
  if (subject === 'npc_borrow_request' && call.contactId) {
    if (action === 'pay_now' || action === 'decline' || action === 'hang_up') {
      const res = respondToNpcBorrowRequest(
        state,
        {
          id: call.contactId,
          name: call.callerName,
          phone: call.phoneNumber ?? '72 301 914',
          role: call.roleTitle ?? 'Contact',
        },
        call.borrowAmount ?? call.amountOwed,
        action === 'pay_now'
      );
      return res.state;
    }
    return { ...state, activeModal: { type: 'none' } };
  }

  if (subject === 'npc_owed_demand' && call.receivableId) {
    if (action === 'police_accept_summons') {
      return sueNpcDebtorInCourt(state, call.receivableId);
    }
    if (action === 'promise_later') {
      return demandNpcLoanPayment(state, call.receivableId, rng).state;
    }
    return { ...state, activeModal: { type: 'none' } };
  }

  if (subject === 'scammed_client') {
    if (action === 'police_accept_summons' || action === 'hang_up') {
      return {
        ...state,
        activeModal: {
          type: 'court_summons',
          summonsKind: 'client_scam',
          chargeTitle: 'Contractor Deposit Fraud & Breach',
          complainantName: call.callerName,
          loanId: call.loanId,
          loanLabel: `Small Claims Suit (${call.callerName})`,
          amountDue: call.amountOwed,
          legalFees: 650,
          extensionDeadlineYear: state.year,
          seizureRiskText: `${call.callerName} sued after you took the deposit without finishing the job. Repay plus fine, or risk a Clean Record breach!`,
          gigId: call.gigId,
        },
      };
    }
    return { ...state, activeModal: { type: 'none' } };
  }

  if (subject === 'manager_confrontation' && call.entityId && call.statementEntryId) {
    if (action === 'police_accept_summons') {
      return sueManagerInCourt(state, call.entityId, call.statementEntryId);
    }
    if (action === 'decline') {
      return {
        ...fireBusinessManager(state, call.entityId).state,
        activeModal: { type: 'none' },
      };
    }
    return { ...state, activeModal: { type: 'none' } };
  }

  if (subject === 'sheriff_warning' && call.loanId) {
    if (action === 'pay_now') {
      const paid = paySpecificLoan(state, call.loanId, Math.min(state.bankBalance, call.amountOwed));
      return { ...paid.state, activeModal: { type: 'none' } };
    }
    if (action === 'decline') {
      return addCallEntry(
        { ...state, activeModal: { type: 'none' } },
        `Declined Deputy Sheriff warning call (${fmt(call.amountOwed)} owed).`,
        true
      );
    }
    return { ...state, activeModal: { type: 'none' } };
  }

  if (subject === 'assault_arrest') {
    if (action === 'pay_now') {
      return resolveAssaultArrestCall(state, 'pay_bail', rng);
    }
    if (action === 'police_accept_summons' || action === 'decline' || action === 'hang_up') {
      return resolveAssaultArrestCall(state, 'go_to_court', rng);
    }
    return state;
  }

  if (action === 'decline') {
    if (subject === 'police_warning') {
      return buildCyberHarassmentSummonsState(state, call, 1000);
    }
    if (subject === 'bank_collections') {
      return addCallEntry(
        {
          ...state,
          creditScore: clamp((state.creditScore ?? 650) - 10, 300, 850),
          activeModal: { type: 'none' },
          logs: [
            mkLog(
              state.age,
              state.year,
              'finance',
              `Declined Bank Collections Call (${fmt(call.amountOwed)})`,
              'National Commercial Bank Collections logged your refusal to answer. A formal Letter of Demand is next if unpaid.'
            ),
            ...state.logs,
          ].slice(0, 80),
        },
        `Declined Bank Collections call (${fmt(call.amountOwed)} overdue).`,
        true
      );
    }
    if (subject === 'ally_debt' && call.loanId) {
      return resolveIncomingCallChoice(state, call.loanId, 'decline', rng);
    }
    if (subject === 'sheriff_warning') {
      return addCallEntry(
        { ...state, activeModal: { type: 'none' } },
        `Declined Deputy Sheriff warning call (${fmt(call.amountOwed)} owed).`,
        true
      );
    }
    return { ...state, activeModal: { type: 'none' } };
  }

  if (action === 'hang_up') {
    if (subject === 'police_warning') {
      return buildCyberHarassmentSummonsState(state, call);
    }
    if (subject === 'contact' && call.pendingPoliceReport && call.contactId) {
      const complainant = (state.phoneContacts ?? []).find((c) => c.id === call.contactId);
      if (complainant) {
        return triggerPoliceCyberHarassmentCall(
          { ...state, activeModal: { type: 'none' } },
          complainant,
          'call',
          rng
        );
      }
    }
    if (subject === 'ally_debt' && call.loanId) {
      return resolveIncomingCallChoice(state, call.loanId, 'hang_up', rng);
    }
    return { ...state, activeModal: { type: 'none' } };
  }

  if (action === 'police_accept_summons') {
    return buildCyberHarassmentSummonsState(state, call);
  }

  if (action === 'pay_now') {
    if (subject === 'bank_collections' && call.loanId) {
      const payAmt = payload?.amount ?? call.amountOwed;
      const res = paySpecificLoan(state, call.loanId, payAmt);
      if (res.paid <= 0) return state;
      const dlg = pickDialogueForState(res.state, 'bank', 'repayment_received', rng);
      return addCallEntry(
        {
          ...res.state,
          spokenDialogueHistory: dlg.spokenDialogueHistory,
          activeModal: { type: 'none' },
        },
        `Paid ${fmt(res.paid)} on Bank Collections call: "${dlg.text}"`,
        false
      );
    }
    const targetLoan = getActiveLoans(state).find(
      (l) =>
        (call.loanId && l.id === call.loanId) ||
        (call.contactId && l.creditorType === 'ally' && l.creditorId === call.contactId)
    );
    if (!targetLoan) return { ...state, activeModal: { type: 'none' } };
    const res = repayAllyLoan(state, targetLoan.id, payload?.amount, rng);
    return addCallEntry(
      res.state,
      res.ok ? `Repaid ${fmt(res.paid)} on phone call.` : res.message,
      !res.ok
    );
  }

  if (action === 'promise_later') {
    if (subject === 'bank_collections' && call.loanId) {
      const nextLoans = (state.loans ?? []).map((l) =>
        l.id === call.loanId ? { ...l, extensionUsed: true } : l
      );
      return addCallEntry(
        {
          ...state,
          loans: nextLoans,
          activeModal: { type: 'none' },
          logs: [
            mkLog(
              state.age,
              state.year,
              'finance',
              `Promised Bank Collections to Pay Later (${fmt(call.amountOwed)})`,
              'Bank noted your promise to pay, but if the balance stays unpaid next year a formal Letter of Demand will issue.'
            ),
            ...state.logs,
          ].slice(0, 80),
        },
        `Promised to pay ${fmt(call.amountOwed)} before next cycle.`,
        false
      );
    }
    if (call.loanId) {
      return resolveIncomingCallChoice(state, call.loanId, 'ask_time', rng);
    }
    return { ...state, activeModal: { type: 'none' } };
  }

  // Actions below happen while connected with a contact (or talk_rubbish on Bank/Police)
  if (action === 'talk_rubbish') {
    if (subject === 'bank_collections') {
      const dlg = pickDialogueForState(state, 'bank', 'talk_rubbish_response', rng);
      const nextScore = clamp((state.creditScore ?? 650) - 10, 300, 850);
      return addCallEntry(
        {
          ...state,
          creditScore: nextScore,
          spokenDialogueHistory: dlg.spokenDialogueHistory,
          stats: {
            ...state.stats,
            approval: clamp(state.stats.approval - 2),
          },
          activeModal: {
            type: 'incoming_call',
            call: { ...call, lineText: dlg.text },
          },
        },
        `Insulted Bank Collections officer (-10 Credit Score): "${dlg.text}"`,
        true
      );
    }
    if (subject === 'police_warning') {
      return buildCyberHarassmentSummonsState(
        {
          ...state,
          stats: {
            ...state.stats,
            approval: clamp(state.stats.approval - 5),
            integrity: clamp(state.stats.integrity - 3),
          },
        },
        call,
        1500
      );
    }
    const targetId = call.contactId;
    const { contact } = targetId ? resolveContactOrNpc(state, targetId) : { contact: null };
    if (!contact) return state;
    const res = handleTrashTalkOutcome(state, contact, 'call', rng);
    const updatedLine = res.reportedToPolice
      ? `${res.comeback} — THAT'S IT! I recorded this call and I'm reporting you to the Police right now!`
      : res.comeback;
    return addCallEntry(
      {
        ...res.state,
        activeModal: {
          type: 'incoming_call',
          call: {
            ...call,
            lineText: updatedLine,
            insultCountThisCall: (call.insultCountThisCall ?? 0) + 1,
            pendingPoliceReport: Boolean(call.pendingPoliceReport || res.reportedToPolice),
          },
        },
      },
      `Heated trash-talk call: "${res.comeback}"`,
      res.leaked || res.reportedToPolice
    );
  }

  // Remaining contact actions: 'chat', 'ask_loan', 'flirt'
  if (!call.contactId) return state;
  const { contact, poolNpc } = resolveContactOrNpc(state, call.contactId);
  if (!contact) return state;

  if (action === 'chat') {
    if (getNpcGrudge(state, contact)) {
      const dlg = pickDialogueForState(state, 'ally', 'betrayed_grudge', rng);
      const patch = applyContactAndPoolPatch(state, contact.id, {
        trust: clamp(contact.trust - 6),
      });
      return addCallEntry(
        {
          ...state,
          ...patch,
          spokenDialogueHistory: dlg.spokenDialogueHistory,
          activeModal: {
            type: 'incoming_call',
            call: { ...call, lineText: dlg.text },
          },
        },
        `Grudge confrontation call (${contact.phoneNumber}): "${dlg.text}"`,
        true
      );
    }
    const dlg = pickDialogueForState(state, 'ally', 'whatsapp_chat', rng);
    const patch = applyContactAndPoolPatch(state, contact.id, {
      trust: clamp(contact.trust + 4),
      affection: clamp(contact.affection + 4),
    });
    return addCallEntry(
      {
        ...state,
        ...patch,
        spokenDialogueHistory: dlg.spokenDialogueHistory,
        popularityScore: clamp(
          (state.popularityScore ?? 15) + ((contact.popularity ?? 40) >= 75 ? 1 : 0)
        ),
        activeModal: {
          type: 'incoming_call',
          call: { ...call, lineText: dlg.text },
        },
      },
      `Friendly call (${contact.phoneNumber}): "${dlg.text}"`,
      false
    );
  }

  if (action === 'ask_loan') {
    const offer = computeAllyBorrowOffer(state, contact.id);
    const reqAmt = payload?.amount ?? offer.suggestedAmounts[0] ?? 1000;
    const res = borrowFromAlly(state, contact.id, reqAmt, rng);
    const nextLoan = getActiveLoans(res.state).find(
      (l) => l.creditorType === 'ally' && l.creditorId === contact.id
    );
    const replyLine = res.ok
      ? `Transferred ${fmt(reqAmt)} to your bank account. Do not miss our ${offer.dueYear} deadline!`
      : res.message;
    return addCallEntry(
      {
        ...res.state,
        activeModal: {
          type: 'incoming_call',
          call: {
            ...call,
            loanId: nextLoan?.id ?? call.loanId,
            amountOwed: nextLoan ? Math.round(nextLoan.balance) : call.amountOwed,
            dueYear: nextLoan?.dueYear ?? call.dueYear,
            lineText: replyLine,
          },
        },
      },
      res.ok ? `Borrowed ${fmt(reqAmt)} on call.` : `Loan request declined: ${res.message}`,
      !res.ok
    );
  }

  if (action === 'flirt') {
    const res = handlePhoneFlirtOutcome(state, contact, poolNpc, 'call', rng);
    return addCallEntry(
      {
        ...res.state,
        activeModal: {
          type: 'incoming_call',
          call: { ...call, lineText: res.replyText },
        },
      },
      `Flirted on call: ${res.replyText}`,
      !res.accepted
    );
  }

  return state;
}

export function resolveCyberHarassmentCourtChoice(
  state: GameState,
  choice: 'pay_apologize' | 'pay_fine' | 'contest_ignore',
  rng: SmartphoneRng = Math.random
): GameState {
  if (
    state.activeModal.type !== 'court_summons' ||
    state.activeModal.summonsKind !== 'cyber_harassment'
  ) {
    return { ...state, activeModal: { type: 'none' } };
  }
  const modal = state.activeModal;
  const complainant = modal.complainantName ?? 'Complainant';

  if (choice === 'pay_apologize') {
    const fine = Math.round(modal.amountDue * 0.7);
    if (state.bankBalance < fine) return state;
    const afterCash = logBankTransaction(
      state,
      fine,
      'outflow',
      'legal_settlement',
      `Court Settlement & Apology Fine (${complainant})`
    );
    const apologyPost: FacebookPost = {
      id: `fb_apology_${state.year}_${Math.random().toString(36).slice(2, 7)}`,
      category: 'personal',
      authorName: state.playerName,
      text: `Public Apology: I sincerely apologize to ${complainant} for heated remarks made privately. I respect the Magistrate's order and Botswana's cyber-conduct laws.`,
      year: state.year,
      timestamp: `Yr ${state.year} · Court Order`,
      likes: 64 + Math.floor(rng() * 40),
      shares: 18,
      followerDelta: -15,
      influenceDelta: 0,
      backlash: false,
      comments: [
        {
          id: `ap_c_${Date.now()}`,
          authorName: complainant,
          authorRole: 'Citizen',
          authorPhoneNumber: generateBotswanaPhone(complainant),
          text: 'Apology noted. Keep my phone number out of your outbursts.',
          sentiment: 'snark',
        },
      ],
    };
    const nextContacts = (state.phoneContacts ?? []).map((c) =>
      c.id === modal.contactId ? { ...c, insultCount: 0 } : c
    );
    return {
      ...afterCash,
      phoneContacts: nextContacts,
      facebookPosts: [apologyPost, ...(state.facebookPosts ?? [])].slice(0, 40),
      stats: {
        ...afterCash.stats,
        approval: clamp(afterCash.stats.approval - 5),
        integrity: clamp(afterCash.stats.integrity - 2),
      },
      activeModal: { type: 'none' },
      logs: [
        mkLog(
          state.age,
          state.year,
          'finance',
          `Settled Cyber-Harassment Summons (${fmt(fine)} + Public Apology)`,
          `Magistrate accepted your settlement with ${complainant}. Your criminal record remains CLEAN.`
        ),
        ...afterCash.logs,
      ].slice(0, 80),
    };
  }

  if (choice === 'pay_fine') {
    const totalFine = modal.amountDue + modal.legalFees;
    if (state.bankBalance < totalFine) return state;
    const afterCash = logBankTransaction(
      state,
      totalFine,
      'outflow',
      'legal_fine',
      `Magistrate Court Fine: Cyber-Harassment (${complainant})`
    );
    const offenseLabel =
      (state.harassmentReportedCount ?? 1) >= 2
        ? 'Cyber-Harassment & Defamation Conviction'
        : 'Cyber-Harassment Fine (Official Caution)';
    return {
      ...afterCash,
      criminalRecord: [...afterCash.criminalRecord, offenseLabel],
      stats: {
        ...afterCash.stats,
        approval: clamp(afterCash.stats.approval - 8),
        integrity: clamp(afterCash.stats.integrity - 4),
      },
      activeModal: { type: 'none' },
      logs: [
        mkLog(
          state.age,
          state.year,
          'scandal',
          `Paid Court Fine (${fmt(totalFine)}) — ${offenseLabel}`,
          `Magistrate recorded "${offenseLabel}" on your legal record after ${complainant}'s complaint.`
        ),
        ...afterCash.logs,
      ].slice(0, 80),
    };
  }

  // 'contest_ignore': Guilty / Contempt conviction recorded onto criminalRecord
  const totalFine = modal.amountDue + modal.legalFees + 1500;
  const paidCash = Math.min(Math.round(state.bankBalance), totalFine);
  const shortfall = Math.max(0, totalFine - paidCash);
  const afterCash =
    paidCash > 0
      ? logBankTransaction(
          state,
          paidCash,
          'outflow',
          'legal_fine',
          `Court Conviction Penalty: Cyber-Harassment (${complainant})`
        )
      : state;
  let nextLoans = getActiveLoans(afterCash);
  if (shortfall > 0) {
    nextLoans = [
      ...nextLoans,
      {
        id: `loan_cyber_fine_${state.year}_${Math.random().toString(36).slice(2, 6)}`,
        type: 'overdraft',
        label: `Court Fine Arrears (${complainant})`,
        principal: shortfall,
        interestRate: 0.12,
        balance: shortfall,
        annualInterestAdded: 0,
        totalInterestAccrued: 0,
        lastPaymentYear: null,
        originYear: state.year,
        yearsMissedPayment: 0,
        collectionStage: 'none',
      },
    ];
  }
  const conviction = 'Cyber-Harassment & Defamation Conviction';
  return {
    ...afterCash,
    loans: nextLoans,
    bankDebt: getNonTenderDebtTotal(nextLoans),
    criminalRecord: [...afterCash.criminalRecord, conviction],
    influence: clamp(afterCash.influence - 5),
    stats: {
      ...afterCash.stats,
      approval: clamp(afterCash.stats.approval - 12),
      integrity: clamp(afterCash.stats.integrity - 8),
    },
    chronicleArticles: [
      {
        id: `chr_cyber_conv_${state.year}_${Math.random().toString(36).slice(2, 7)}`,
        year: state.year,
        editionNumber: Math.max(1, state.year - 2025),
        section: 'scandal' as const,
        kicker: 'MAGISTRATE VERDICT',
        headline: `${state.playerName} Convicted of Cyber-Harassment After ${complainant} Court Case`,
        body: `Court entered a conviction after defying the summons. Party HQ clean-record eligibility is now compromised.`,
        isPlayerStory: true,
        isLead: true,
      },
      ...(afterCash.chronicleArticles ?? []),
    ].slice(0, 64),
    activeModal: { type: 'none' },
    logs: [
      mkLog(
        state.age,
        state.year,
        'scandal',
        `CRIMINAL CONVICTION: ${conviction}`,
        `Defying the Magistrate's Court resulted in a conviction (${fmt(totalFine)} penalty) — Party HQ clean-record eligibility affected!`
      ),
      ...afterCash.logs,
    ].slice(0, 80),
  };
}

export function postToFacebook(
  state: GameState,
  category: 'personal' | 'politics',
  rawText: string,
  rng: SmartphoneRng = Math.random
): { state: GameState; ok: boolean; backlash: boolean; message: string } {
  const cleanText = rawText.trim();
  if (cleanText.length < 4) {
    return { state, ok: false, backlash: false, message: 'Write at least a few words before posting.' };
  }
  if (state.inPrisonYears > 0) {
    return { state, ok: false, backlash: false, message: 'Facebook access is restricted in prison.' };
  }

  const lower = cleanText.toLowerCase();
  const hasActiveJudgment = getActiveLoans(state).some(
    (l) => l.delinquencyStage === 'court_summons' || l.delinquencyStage === 'dormant_judgment' || l.delinquencyStage === 'sheriff_seizure'
  );
  const flexingWhileIndebted =
    /(luxury|rich|champagne|villa|suv|million|richer|balling|cash|pula)/i.test(lower) &&
    (state.bankDebt > 50000 || hasActiveJudgment);
  const preachingWhileScandal =
    /(clean|integrity|honest|moral|family|faithful|never corrupt)/i.test(lower) &&
    (state.crimeHeat >= 40 || state.hasAffair || (state.activeAffairs?.some((a) => a.exposed) ?? false));
  const recklessAttack = /(fools|idiots|rubbish|losers|shut up|useless)/i.test(lower);

  const backlash = flexingWhileIndebted || preachingWhileScandal || recklessAttack;

  let history = { ...(state.spokenDialogueHistory ?? {}) };
  const fanDlg = pickDialogueForState({ spokenDialogueHistory: history }, 'worker', 'fb_fan_comment', rng);
  history = fanDlg.spokenDialogueHistory;
  const trollDlg = pickDialogueForState({ spokenDialogueHistory: history }, 'worker', 'fb_troll_comment', rng);
  history = trollDlg.spokenDialogueHistory;
  const rivalDlg = pickDialogueForState({ spokenDialogueHistory: history }, 'rival', 'fb_rival_clapback', rng);
  history = rivalDlg.spokenDialogueHistory;

  const currentFollowers = state.facebookFollowers ?? Math.max(150, state.following ?? 120);
  const influenceBonus = Math.round((state.influence ?? 8) * 3.5);
  const popBonus = Math.round((state.popularityScore ?? 15) * 2.2);

  const followerDelta = backlash
    ? -(25 + Math.floor(rng() * 45))
    : 45 + influenceBonus + popBonus + Math.floor(rng() * 65);
  const influenceDelta = backlash ? -2 : category === 'politics' ? 2 : 1;
  const approvalDelta = backlash ? -3 : category === 'politics' && state.stats.approval < 80 ? 1 : 0;
  const likes = backlash
    ? 28 + Math.floor(rng() * 55)
    : 65 + Math.round(currentFollowers * 0.08) + Math.floor(rng() * 90);
  const shares = backlash ? 22 + Math.floor(rng() * 40) : Math.max(4, Math.round(likes * 0.22));

  const rivalAuthor = state.rivals?.[0]?.name ?? 'Opposition Rival';
  const rivalPhone = generateBotswanaPhone(`rival:${rivalAuthor}`);
  const fanName = 'Mpho KG';
  const comments: FacebookComment[] = backlash
    ? [
        {
          id: `fbc_${Date.now()}_1`,
          authorId: state.rivals?.[0]?.id ?? 'fb_rival_1',
          authorName: rivalAuthor,
          authorRole: 'Rival',
          authorPhoneNumber: rivalPhone,
          text: flexingWhileIndebted
            ? 'Talking luxury while creditors and court clerks are looking for you? Bold!'
            : preachingWhileScandal
            ? 'Moral lectures from someone dodging scandals? The comments remember everything.'
            : rivalDlg.text,
          sentiment: 'hostile',
        },
        {
          id: `fbc_${Date.now()}_2`,
          authorId: 'fb_troll_kgosi_tea',
          authorName: '@KgosiTea',
          authorRole: 'Troll',
          authorPhoneNumber: generateBotswanaPhone('@KgosiTea'),
          text: trollDlg.text,
          sentiment: 'snark',
        },
        {
          id: `fbc_${Date.now()}_3`,
          authorId: 'fb_fan_ward_supporter',
          authorName: 'Ward Supporter',
          authorRole: 'Fan',
          authorPhoneNumber: generateBotswanaPhone('Ward Supporter'),
          text: 'Careful how you phrase this online, boss — trolls are taking screenshots.',
          sentiment: 'snark',
        },
      ]
    : [
        {
          id: `fbc_${Date.now()}_1`,
          authorId: 'fb_fan_mpho_kg',
          authorName: fanName,
          authorRole: 'Fan',
          authorPhoneNumber: generateBotswanaPhone(fanName),
          text: fanDlg.text,
          sentiment: 'positive',
        },
        {
          id: `fbc_${Date.now()}_2`,
          authorId: state.rivals?.[0]?.id ?? 'fb_rival_1',
          authorName: rivalAuthor,
          authorRole: 'Rival',
          authorPhoneNumber: rivalPhone,
          text: rivalDlg.text,
          sentiment: 'hostile',
        },
        {
          id: `fbc_${Date.now()}_3`,
          authorId: 'fb_troll_gabs_comments',
          authorName: '@GabsComments',
          authorRole: 'Troll',
          authorPhoneNumber: generateBotswanaPhone('@GabsComments'),
          text: trollDlg.text,
          sentiment: 'snark',
        },
      ];

  const newPost: FacebookPost = {
    id: `fb_post_${state.year}_${Math.random().toString(36).slice(2, 8)}`,
    category,
    authorName: state.playerName,
    text: cleanText,
    year: state.year,
    timestamp: `Yr ${state.year} · Just now`,
    likes,
    shares,
    followerDelta,
    influenceDelta,
    backlash,
    comments,
  };

  const nextFollowers = Math.max(50, currentFollowers + followerDelta);
  const nextState: GameState = {
    ...state,
    spokenDialogueHistory: history,
    facebookFollowers: nextFollowers,
    following: Math.max(0, state.following + followerDelta),
    influence: clamp(state.influence + influenceDelta),
    stats: {
      ...state.stats,
      approval: clamp(state.stats.approval + approvalDelta),
    },
    facebookPosts: [newPost, ...(state.facebookPosts ?? [])].slice(0, 40),
    logs: [
      mkLog(
        state.age,
        state.year,
        backlash ? 'scandal' : 'news',
        backlash
          ? `Facebook Post Backfired! (${followerDelta} followers)`
          : `Posted on Facebook (${category === 'politics' ? 'Politics' : 'Personal'})`,
        backlash
          ? `Critics & rivals roasted your post (${approvalDelta} Approval, ${followerDelta} Followers).`
          : `Gained +${followerDelta} Facebook followers & +${influenceDelta} Influence!`
      ),
      ...state.logs,
    ].slice(0, 80),
  };

  return {
    state: nextState,
    ok: true,
    backlash,
    message: backlash
      ? `Backlash in the comments! ${followerDelta} followers, ${approvalDelta}% Approval.`
      : `Published! +${followerDelta} followers, +${influenceDelta} Influence (${likes} likes).`,
  };
}

export function boostFacebookPost(
  state: GameState,
  postId: string,
  spendAmount = 2500,
  rng: SmartphoneRng = Math.random
): { state: GameState; ok: boolean; message: string } {
  const cost = Math.max(500, Math.round(spendAmount));
  if (state.bankBalance < cost) {
    return { state, ok: false, message: `Need ${fmt(cost)} to boost this Facebook post.` };
  }
  const post = (state.facebookPosts ?? []).find((p) => p.id === postId);
  if (!post) {
    return { state, ok: false, message: 'Facebook post not found.' };
  }
  if (post.boosted) {
    return { state, ok: false, message: 'This post is already boosted.' };
  }

  const boostScale = cost >= 5000 ? 2.1 : cost >= 2500 ? 1.4 : 1.0;
  const gainedFollowers = Math.round((220 + (state.influence ?? 10) * 6 + rng() * 140) * boostScale);
  const gainedInfluence = cost >= 5000 ? 3 : cost >= 2500 ? 2 : 1;
  const gainedPop = cost >= 5000 ? 3 : 2;
  const gainedLikes = Math.round(240 * boostScale);
  const gainedShares = Math.round(65 * boostScale);

  const currentFollowers = state.facebookFollowers ?? Math.max(150, state.following ?? 120);
  const nextFollowers = currentFollowers + gainedFollowers;

  const updatedPosts = (state.facebookPosts ?? []).map((p) =>
    p.id === postId
      ? {
          ...p,
          boosted: true,
          likes: p.likes + gainedLikes,
          shares: p.shares + gainedShares,
          followerDelta: p.followerDelta + gainedFollowers,
          influenceDelta: p.influenceDelta + gainedInfluence,
        }
      : p
  );

  const intermediate: GameState = {
    ...state,
    bankBalance: state.bankBalance - cost,
    facebookFollowers: nextFollowers,
    following: state.following + gainedFollowers,
    influence: clamp(state.influence + gainedInfluence),
    popularityScore: clamp((state.popularityScore ?? 15) + gainedPop),
    facebookPosts: updatedPosts,
    logs: [
      mkLog(
        state.age,
        state.year,
        'career',
        `Boosted Facebook Post (-${fmt(cost)})`,
        `Viral reach! +${gainedFollowers} followers, +${gainedInfluence} Influence, +${gainedPop} Popularity.`
      ),
      ...state.logs,
    ].slice(0, 80),
  };

  const withStmt = logBankTransaction(
    intermediate,
    cost,
    'outflow',
    'political',
    `Facebook Viral Post Boost (+${gainedFollowers} followers)`
  );

  return {
    state: withStmt,
    ok: true,
    message: `Post went viral! +${gainedFollowers} followers, +${gainedInfluence} Influence (-${fmt(cost)}).`,
  };
}

/**
 * High-risk "Confront / Assault" action usable on People, Saved Contacts, or Facebook trolls.
 * - Immediately vents stress (-18) & shifts street-rep/following slightly
 * - Hurts trust, affection, approval, integrity, and bumps crimeHeat (+18)
 * - High chance (72% citizen / 85% politician) victim reports to Botswana Police Service,
 *   opening the compact Police Arrest call UI (Pay Bail or Appear in Magistrate Court).
 */
export function assaultPerson(
  state: GameState,
  targetId: string,
  targetNameHint?: string,
  rng: SmartphoneRng = Math.random
): { state: GameState; ok: boolean; reportedToPolice: boolean; message: string } {
  if (state.inPrisonYears > 0) {
    return {
      state,
      ok: false,
      reportedToPolice: false,
      message: 'You cannot confront people on the street while in prison.',
    };
  }
  const { contact, poolNpc } = resolveContactOrNpc(state, targetId);
  const targetName = contact?.name ?? poolNpc?.name ?? targetNameHint ?? 'Online Troll';
  const targetRole = contact?.roleType ?? poolNpc?.roleType ?? 'citizen';
  const phoneNumber = contact?.phoneNumber ?? poolNpc?.phoneNumber ?? generateBotswanaPhone(targetName);

  if (contact && isPlayerSpouse(state, contact)) {
    return {
      state,
      ok: false,
      reportedToPolice: false,
      message: 'Action unavailable on your spouse.',
    };
  }

  const nextStress = clamp((state.stress ?? 15) - 18, 0, 100);
  const nextCrimeHeat = clamp((state.crimeHeat ?? 0) + 18, 0, 100);
  const nextPop = clamp((state.popularityScore ?? 15) + 2, 0, 100);
  const nextApproval = clamp(state.stats.approval - (targetRole === 'politician' ? 8 : 5));
  const nextIntegrity = clamp(state.stats.integrity - 8);
  const nextTrust = contact ? clamp(contact.trust - 45) : 0;
  const nextAff = contact ? clamp(contact.affection - 45) : 0;

  const patch = contact
    ? applyContactAndPoolPatch(state, contact.id, {
        trust: nextTrust,
        affection: nextAff,
        isAlly: false,
        relationshipType: 'acquaintance',
      })
    : {};

  const reportChance = targetRole === 'politician' ? 0.85 : 0.72;
  const reportedToPolice = rng() < reportChance;
  const bailAmount = targetRole === 'politician' ? 6500 : 3500;

  let nextState: GameState = {
    ...state,
    ...patch,
    stress: nextStress,
    crimeHeat: nextCrimeHeat,
    popularityScore: nextPop,
    stats: {
      ...state.stats,
      approval: nextApproval,
      integrity: nextIntegrity,
    },
    facebookPosts: [
      {
        id: `fb_assault_${state.year}_${Math.random().toString(36).slice(2, 7)}`,
        category: 'leak' as const,
        authorName: '@GabsStreetNews',
        text: `BREAKING: ${state.playerName} allegedly confronted and assaulted ${targetName} in public! Witnesses say tempers boiled over.`,
        year: state.year,
        timestamp: `Yr ${state.year} · Breaking`,
        likes: 220 + Math.floor(rng() * 240),
        shares: 95 + Math.floor(rng() * 120),
        followerDelta: 0,
        influenceDelta: -2,
        backlash: true,
        comments: [
          {
            id: `ca_${Date.now()}_1`,
            authorName: 'Civic Watch BW',
            authorRole: 'Citizen' as const,
            text: 'Violence never solves a debate or comment thread. Arrest imminent?',
            sentiment: 'hostile' as const,
          },
          {
            id: `ca_${Date.now()}_2`,
            authorName: '@MzansiStreet',
            authorRole: 'Troll' as const,
            text: 'Honestly the troll pushed too far, though the police are definitely coming.',
            sentiment: 'snark' as const,
          },
        ],
      },
      ...(state.facebookPosts ?? []),
    ].slice(0, 40),
    logs: [
      mkLog(
        state.age,
        state.year,
        'scandal',
        `Confronted & Assaulted ${targetName}!`,
        `Vented anger (-18 Stress, +2 Street Buzz, +18 Crime Heat, -8 Integrity).${reportedToPolice ? ' Victim filed a Police assault report!' : ' Somehow no police report filed this time.'}`
      ),
      ...state.logs,
    ].slice(0, 80),
  };

  if (reportedToPolice) {
    const dlg = pickDialogueForState(nextState, 'police', 'assault_arrest', rng);
    nextState = {
      ...nextState,
      spokenDialogueHistory: dlg.spokenDialogueHistory,
      phoneCallLog: [
        {
          id: `call_polass_${state.year}_${Math.random().toString(36).slice(2, 7)}`,
          contactId: contact?.id,
          callerName: 'Botswana Police Service',
          phoneNumber: '999',
          direction: 'incoming' as const,
          summary: `ARREST CALL: ${targetName} reported you for common assault (Bail ${fmt(bailAmount)}).`,
          year: state.year,
          timestamp: `Yr ${state.year} · Urgent`,
          isScandalOrDebt: true,
        },
        ...(nextState.phoneCallLog ?? []),
      ].slice(0, 50),
      activeModal: {
        type: 'incoming_call',
        call: {
          loanId: `assault_${targetId}_${state.year}`,
          contactId: contact?.id,
          callerKind: 'police',
          callerName: 'Botswana Police Service',
          callerBadge: 'Central Station · Assault Arrest',
          roleTitle: 'Station Commander',
          phoneNumber: '999',
          direction: 'incoming',
          callSubject: 'assault_arrest',
          complainantName: targetName,
          amountOwed: bailAmount,
          dueYear: state.year,
          lineText: dlg.text,
          situation: 'assault_arrest',
          phase: 'ringing',
          extensionAllowed: false,
        },
      },
    };
  }

  return {
    state: nextState,
    ok: true,
    reportedToPolice,
    message: reportedToPolice
      ? `Confronted ${targetName} (-18 Stress). POLICE CALLED! Answer the arrest call (Bail ${fmt(bailAmount)} or Magistrate Court).`
      : `Confronted ${targetName} (-18 Stress, +18 Crime Heat, -8 Integrity). ${phoneNumber} stayed quiet for now.`,
  };
}

