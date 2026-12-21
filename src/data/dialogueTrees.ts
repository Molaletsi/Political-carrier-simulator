import { inferNpcGender } from '../game/avatarTraits';
import {
  borrowFromAlly,
  computeAllyBorrowOffer,
  getNpcGrudge,
  hasDefaultHistoryWithLender,
  isPlayerSpouse,
} from '../game/allyLoans';
import {
  formatPlayerDisplayName,
  getActiveRetiredRank,
  isServingInForce,
} from '../game/forceCareers';
import { getActiveLoans, logBankTransaction } from '../game/loanUnderwriting';
import { buildCyberHarassmentSummonsState } from '../game/smartphoneSystem';
import type {
  AllyWealthTier,
  DialogueChannel,
  DialogueChoice,
  DialogueGoal,
  DialogueMood,
  DialogueSession,
  DialogueTargetKind,
  DialogueTone,
  FacebookPost,
  GameState,
  LifeLogEntry,
  NpcCharacter,
  NpcGender,
  PhoneContact,
  SocialNpc,
} from '../types/game';

export type DialogueRng = () => number;

function clamp(n: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(n)));
}

function formatMoney(amount: number): string {
  const sign = amount < 0 ? '-' : '';
  return `${sign}P${Math.round(Math.abs(amount)).toLocaleString('en-US')}`;
}

function makeLog(
  age: number,
  year: number,
  category: LifeLogEntry['category'],
  headline: string,
  detail: string
): LifeLogEntry {
  return {
    id: `log-dlg-${year}-${age}-${Math.random().toString(36).slice(2, 8)}`,
    age,
    year,
    category,
    headline,
    detail,
  };
}

export const DIALOGUE_GOAL_LABELS: Record<DialogueGoal, string> = {
  chat: 'Friendly Conversation',
  ask_loan: 'Ask for Personal Loan',
  payment_extension: 'Request Payment Extension',
  settle_dispute: 'Settle Dispute / Apologize',
  political_support: 'Win Political Support',
  romance_flirt: 'Romance / Flirt',
  confront_manager: 'Interrogate Manager',
  give_orders: 'Issue Orders & Discipline',
};

export function scoreToDialogueMood(score: number): DialogueMood {
  const s = clamp(score);
  if (s <= 14) return 'Hostile';
  if (s <= 29) return 'Angry';
  if (s <= 44) return 'Annoyed';
  if (s <= 59) return 'Neutral';
  if (s <= 74) return 'Warm';
  if (s <= 88) return 'Happy';
  return 'Convinced';
}

function moodToNpcMood(mood: DialogueMood): NpcCharacter['mood'] {
  if (mood === 'Hostile' || mood === 'Angry') return 'Bitter';
  if (mood === 'Annoyed') return 'Ambivalent';
  if (mood === 'Warm' || mood === 'Happy' || mood === 'Convinced') return 'Loyal';
  return 'Neutral';
}

interface DialoguePoolLine {
  id: string;
  text: string;
}

const POOL: Record<string, DialoguePoolLine[]> = {
  greet_warm: [
    { id: 'gw_1', text: 'Dumela {player}! Always good to hear from someone who actually checks in.' },
    { id: 'gw_2', text: 'Ah, {player}, welcome! Pull up a chair—what brings you to me today?' },
    { id: 'gw_3', text: 'Good timing, {player}. I was just thinking about what is happening in {ward}.' },
    { id: 'gw_4', text: 'Always respected how you carry yourself, {player}. Let us talk openly.' },
    { id: 'gw_5', text: 'Nice to catch up properly, {player}. Speak your mind.' },
  ],
  greet_neutral: [
    { id: 'gn_1', text: 'Dumela {player}. I only have a few minutes—what is on the agenda?' },
    { id: 'gn_2', text: 'I am listening, {player}. Make your point clearly.' },
    { id: 'gn_3', text: 'Let us keep this straightforward, {player}. What did you want to discuss?' },
    { id: 'gn_4', text: 'Alright, {player}. Tell me what you came to say.' },
  ],
  greet_angry: [
    { id: 'ga_1', text: 'Do not waste my time with sweet talk, {player}. You already know why I am upset.' },
    { id: 'ga_2', text: 'I am surprised you had the nerve to face me, {player}. Speak fast.' },
    { id: 'ga_3', text: 'Keep it brief, {player}. Patience in this room is running thin.' },
    { id: 'ga_4', text: 'After everything that happened? You owe me straight answers, not excuses.' },
  ],
  greet_loan: [
    { id: 'gl_1', text: 'Money is tight across Gaborone right now, {player}. Why should I lend to you?' },
    { id: 'gl_2', text: 'You are asking for Pula, {player}? Convince me I will actually get paid back.' },
    { id: 'gl_3', text: 'Personal loans break friendships fast. Show me a solid plan first.' },
  ],
  greet_extension: [
    { id: 'ge_1', text: 'That balance has been sitting overdue, {player}. Give me one good reason to extend.' },
    { id: 'ge_2', text: 'Our ledger is already flashing red on {amount}, {player}. Why wait another year?' },
    { id: 'ge_3', text: 'I expected payment by now, {player}. Talk carefully before this goes to court.' },
  ],
  greet_manager: [
    { id: 'gm_1', text: 'Boss! Those missing {amount} vouchers were... just petty cash delays, I swear!' },
    { id: 'gm_2', text: 'Wait—let me pull the receipts! Nobody stole anything intentionally!' },
    { id: 'gm_3', text: 'The suppliers charged extra freight! Surely we do not need lawyers over {amount}!' },
  ],
  greet_orders: [
    { id: 'go_1', text: 'Standing ready, {player}! Give your directive and we will execute on the double.' },
    { id: 'go_2', text: 'Team is assembled and waiting on your command, {player}. What are our priorities?' },
    { id: 'go_3', text: 'Awaiting instructions, {player}. Discipline needs tightening before inspection.' },
  ],
  reply_friendly_warm: [
    { id: 'rfw_1', text: 'I appreciate that tone, {player}. Truth be told, most people only bark orders.' },
    { id: 'rfw_2', text: 'You always know how to put people at ease. I am much more open to hearing you out now.' },
    { id: 'rfw_3', text: 'Now you are speaking like a true Motswana leader. That honesty counts for a lot.' },
    { id: 'rfw_4', text: 'Fair enough—when you put it respectfully like that, my guard drops.' },
  ],
  reply_friendly_stubborn: [
    { id: 'rfs_1', text: 'Polite words help a little, {player}, though I still need substance behind them.' },
    { id: 'rfs_2', text: 'That sounds nicer, yes, but let us get to the real issue on the table.' },
    { id: 'rfs_3', text: 'I hear the courtesy, {player}. Keep going—what are you actually offering?' },
  ],
  reply_persuade_warm: [
    { id: 'rpw_1', text: 'Alright, your logic makes sense—keep talking, you nearly have my full backing.' },
    { id: 'rpw_2', text: 'Look at the numbers and track record you laid out... you make a compelling case.' },
    { id: 'rpw_3', text: 'You have earned some real credibility here, {player}. One clear commitment and I am in.' },
  ],
  reply_persuade_reject: [
    { id: 'rpj_1', text: 'Nice speech, {player}, but the trust is not high enough for me to risk it yet.' },
    { id: 'rpj_2', text: 'You are pushing too fast before fixing the atmosphere between us.' },
    { id: 'rpj_3', text: 'Talk is cheap when tempers are sour, {player}. Warm the room first.' },
  ],
  reply_bribe_accept: [
    { id: 'rba_1', text: 'Ah... well, when you put practical support on the table, doors open quickly!' },
    { id: 'rba_2', text: 'That kind of generosity speaks louder than speeches, {player}. Let us shake on it.' },
    { id: 'rba_3', text: 'Consider that settled between friends. Quiet cooperation serves us both.' },
  ],
  reply_bribe_reject: [
    { id: 'rbj_1', text: 'Keep your envelope, {player}! Trying to buy me off just insulted my integrity!' },
    { id: 'rbj_2', text: 'Do I look like someone for sale?! That stunt just made things much worse!' },
    { id: 'rbj_3', text: 'Careful—DCEC loves stories about officials waving cash around like that!' },
  ],
  reply_assertive_work: [
    { id: 'raw_1', text: 'Understood, {player}. Your rank and authority carry real weight—we will fall in line.' },
    { id: 'raw_2', text: 'Sharp and decisive. Alright, I respect someone who does not flinch under pressure.' },
    { id: 'raw_3', text: 'Message received loud and clear! I will back down and cooperate.' },
  ],
  reply_assertive_fail: [
    { id: 'raf_1', text: 'Watch who you bark at, {player}! Bullying me will get you nowhere!' },
    { id: 'raf_2', text: 'Do not confuse volume with authority, {player}. I do not take threats kindly.' },
    { id: 'raf_3', text: 'Push me around again and this conversation is over right now!' },
  ],
  reply_insult_react: [
    { id: 'rir_1', text: 'Excuse me?! Speak to me like that one more time and I am walking straight out!' },
    { id: 'rir_2', text: 'Keep running your mouth like that, {player}—see what happens on Facebook and in court!' },
    { id: 'rir_3', text: 'Are you serious right now?! My patience is finished!' },
  ],
  end_agreed: [
    { id: 'ea_1', text: 'Deal agreed, {player}. You handled this with real skill—consider it done!' },
    { id: 'ea_2', text: 'You convinced me completely, {player}. Let us move forward together.' },
    { id: 'ea_3', text: 'Alright, you win! My word is final—everything is signed off.' },
  ],
  end_walked_out: [
    { id: 'ew_1', text: 'Enough! I am done listening to disrespect. Find someone else—goodbye!' },
    { id: 'ew_2', text: 'This conversation is over, {player}. Expect consequences for that attitude.' },
  ],
};

function pickUnusedPoolLine(
  state: GameState,
  poolKey: string,
  replacements: Record<string, string>,
  rng: DialogueRng
): { text: string; spokenDialogueHistory: Record<string, string[]> } {
  const lines = POOL[poolKey] ?? POOL.greet_neutral;
  const histMap = { ...(state.spokenDialogueHistory ?? {}) };
  const used = new Set(histMap[poolKey] ?? []);
  let fresh = lines.filter((l) => !used.has(l.id));
  if (fresh.length === 0) {
    histMap[poolKey] = [];
    fresh = lines;
  }
  const picked = fresh[Math.floor(rng() * fresh.length)] ?? lines[0];
  histMap[poolKey] = [...(histMap[poolKey] ?? []), picked.id];
  let text = picked.text;
  for (const [k, v] of Object.entries(replacements)) {
    text = text.replaceAll(`{${k}}`, v);
  }
  return { text, spokenDialogueHistory: histMap };
}

interface ResolvedTargetInfo {
  id: string;
  name: string;
  role: string;
  gender: NpcGender;
  kind: DialogueTargetKind;
  trust: number;
  affection: number;
  loyalty: number;
  integrity: number;
  relationshipStatus?: string;
  isAlly: boolean;
  isPartyMember: boolean;
  wealthTier?: AllyWealthTier;
  phoneNumber?: string;
  socialNpc?: SocialNpc;
  personnelNpc?: NpcCharacter;
  phoneContact?: PhoneContact;
}

function resolveDialogueTarget(
  state: GameState,
  targetId: string,
  targetKind: DialogueTargetKind,
  overrides?: { name?: string; role?: string; gender?: NpcGender }
): ResolvedTargetInfo {
  if (targetKind === 'bank') {
    return {
      id: targetId,
      name: overrides?.name ?? 'Bank Collections Officer',
      role: overrides?.role ?? 'Collections Department',
      gender: overrides?.gender ?? 'female',
      kind: 'bank',
      trust: 40,
      affection: 25,
      loyalty: 20,
      integrity: 82,
      isAlly: false,
      isPartyMember: false,
      phoneNumber: '390 4400',
    };
  }
  if (targetKind === 'police') {
    return {
      id: targetId,
      name: overrides?.name ?? 'Sgt. Kgosi Modise (BPS Cyber Unit)',
      role: overrides?.role ?? 'Botswana Police Service',
      gender: overrides?.gender ?? 'male',
      kind: 'police',
      trust: 45,
      affection: 20,
      loyalty: 30,
      integrity: 85,
      isAlly: false,
      isPartyMember: false,
      phoneNumber: '999',
    };
  }
  if (targetKind === 'manager') {
    const op = state.businessOperations?.[targetId] ??
      Object.values(state.businessOperations ?? {}).find((o) => o.manager?.id === targetId || o.entityId === targetId);
    const mgrName = overrides?.name ?? op?.manager?.name ?? 'Business Manager';
    return {
      id: op?.entityId ?? targetId,
      name: mgrName,
      role: overrides?.role ?? `${op?.entityName ?? 'Firm'} Manager`,
      gender: overrides?.gender ?? inferNpcGender(mgrName),
      kind: 'manager',
      trust: op?.manager?.trust ?? 42,
      affection: 30,
      loyalty: 35,
      integrity: op?.manager?.suspectFlag ? 24 : 52,
      isAlly: false,
      isPartyMember: false,
    };
  }
  if (targetKind === 'subordinate') {
    const isForce = isServingInForce(state);
    const name =
      overrides?.name ??
      (isForce
        ? state.forceCareer?.branch === 'police'
          ? 'Sgt. Lesedi Mokgosi'
          : 'Cpl. Thabo Kgosi'
        : 'Operations Team Lead');
    return {
      id: targetId,
      name,
      role:
        overrides?.role ??
        (isForce
          ? state.forceCareer?.branch === 'police'
            ? 'Station Duty Sergeant'
            : 'Platoon NCO'
          : 'Site Supervisor'),
      gender: overrides?.gender ?? inferNpcGender(name),
      kind: 'subordinate',
      trust: 62,
      affection: 45,
      loyalty: 66,
      integrity: 72,
      isAlly: true,
      isPartyMember: false,
    };
  }

  const social =
    (state.citizens ?? []).find((p) => p.id === targetId) ??
    (state.politicians ?? []).find((p) => p.id === targetId) ??
    (state.people ?? []).find((p) => p.id === targetId);
  const personnel = state.personnel.find((p) => p.id === targetId);
  const contact = (state.phoneContacts ?? []).find((c) => c.id === targetId);

  if (social) {
    const inferredWealthTier: ResolvedTargetInfo['wealthTier'] =
      social.wealthStandards >= 75
        ? 'Tycoon'
        : social.wealthStandards >= 45
        ? 'Wealthy'
        : 'Comfortable';
    return {
      id: social.id,
      name: social.name,
      role: social.roleTitle,
      gender: social.gender ?? inferNpcGender(social.name),
      kind: social.roleType === 'politician' ? 'politician' : targetKind,
      trust: social.trust,
      affection: social.affection,
      loyalty: social.trust,
      integrity: 55,
      relationshipStatus: social.relationshipStatus,
      isAlly: Boolean(social.isAlly),
      isPartyMember: Boolean(social.partyCode && social.partyCode === state.playerPartyId),
      wealthTier: inferredWealthTier,
      phoneNumber: social.phoneNumber,
      socialNpc: social,
    };
  }

  if (personnel) {
    return {
      id: personnel.id,
      name: personnel.name,
      role: personnel.portfolio !== 'None' ? `${personnel.portfolio} Minister` : personnel.role,
      gender: inferNpcGender(personnel.name),
      kind: 'ally',
      trust: personnel.loyalty,
      affection: Math.round(personnel.loyalty * 0.7),
      loyalty: personnel.loyalty,
      integrity: personnel.integrity,
      isAlly: personnel.isFriend || personnel.loyalty >= 60,
      isPartyMember: true,
      personnelNpc: personnel,
    };
  }

  if (contact) {
    return {
      id: contact.id,
      name: contact.name,
      role: contact.roleTitle,
      gender: contact.gender ?? inferNpcGender(contact.name),
      kind: contact.roleType === 'politician' ? 'politician' : 'contact',
      trust: contact.trust,
      affection: contact.affection,
      loyalty: contact.trust,
      integrity: 55,
      relationshipStatus: contact.relationshipStatus,
      isAlly: Boolean(contact.isAlly),
      isPartyMember: Boolean(contact.partyCode && contact.partyCode === state.playerPartyId),
      wealthTier: contact.wealthTier,
      phoneNumber: contact.phoneNumber,
      phoneContact: contact,
    };
  }

  if (state.spouse && (targetId === state.spouse.spouseNpcId || targetId === 'spouse')) {
    const happyScore = state.spouse.happiness ?? state.spouse.loyalty;
    return {
      id: state.spouse.spouseNpcId ?? 'spouse',
      name: state.spouse.name,
      role: 'Spouse',
      gender: inferNpcGender(state.spouse.name),
      kind: 'citizen',
      trust: happyScore,
      affection: happyScore,
      loyalty: state.spouse.loyalty,
      integrity: 70,
      relationshipStatus: 'married',
      isAlly: true,
      isPartyMember: false,
    };
  }

  const fallbackName = overrides?.name ?? 'Kabo Moeng';
  return {
    id: targetId,
    name: fallbackName,
    role: overrides?.role ?? 'Community Contact',
    gender: overrides?.gender ?? inferNpcGender(fallbackName),
    kind: targetKind,
    trust: 50,
    affection: 45,
    loyalty: 50,
    integrity: 55,
    isAlly: false,
    isPartyMember: false,
  };
}

function buildChoicesForTurn(
  state: GameState,
  session: DialogueSession,
  target: ResolvedTargetInfo
): DialogueChoice[] {
  const hasSeniorRank =
    state.office >= 3 ||
    Boolean(getActiveRetiredRank(state)) ||
    (state.forceCareer?.active && state.forceCareer.rankIndex >= 9);
  const rankDisplay = formatPlayerDisplayName(state);
  const canAffordBribe = state.bankBalance >= 5000;
  const bribeAmount =
    session.goal === 'political_support' || session.goal === 'payment_extension' ? 8000 : 4000;

  const choices: DialogueChoice[] = [];

  if (session.goal === 'settle_dispute') {
    choices.push({
      id: 'ch_friendly',
      tone: 'friendly',
      label: 'Own up sincerely & apologize respectfully',
      hint: 'High mood & trust boost · Best path to clear grudges',
    });
  } else if (session.goal === 'romance_flirt') {
    choices.push({
      id: 'ch_friendly',
      tone: 'friendly',
      label: 'Compliment them warmly & share a genuine laugh',
      hint: 'Builds Warm/Happy mood & Affection',
    });
  } else {
    choices.push({
      id: 'ch_friendly',
      tone: 'friendly',
      label: 'Build warm rapport & ask how they are doing',
      hint: '+Mood & +Trust · Softens resistance',
    });
  }

  const persuadeLabel =
    session.goal === 'ask_loan'
      ? `Promise strict repayment for ${formatMoney(session.requestedAmount ?? 5000)}`
      : session.goal === 'payment_extension'
      ? 'Present cashflow plan & request 1-year extension'
      : session.goal === 'settle_dispute'
      ? 'Ask to put past drama behind us and reset'
      : session.goal === 'political_support'
      ? `Pitch your ${state.homeWard} vision & seek backing`
      : session.goal === 'romance_flirt'
      ? 'Ask to spend real quality time together'
      : session.goal === 'confront_manager'
      ? 'Demand full invoice breakdown & immediate restitution'
      : session.goal === 'give_orders'
      ? `Brief squad clearly as ${rankDisplay}`
      : 'Share your plans & seek genuine rapport';

  choices.push({
    id: 'ch_persuade',
    tone: 'persuade',
    label: persuadeLabel,
    hint:
      session.moodScore >= 58 || hasSeniorRank
        ? 'Strong chance to convince right now'
        : 'Works best once mood is Warm or higher',
  });

  if (
    session.goal !== 'give_orders' &&
    session.goal !== 'confront_manager' &&
    target.kind !== 'police'
  ) {
    choices.push({
      id: 'ch_bribe',
      tone: 'bribe',
      label: `Slip ${formatMoney(bribeAmount)} "appreciation" favor`,
      hint:
        target.integrity >= 75
          ? 'High risk! Principled person may feel insulted'
          : 'Can flip stubborn contacts — risks scandal if honest',
      cost: bribeAmount,
      disabled: !canAffordBribe || state.bankBalance < bribeAmount,
      disabledReason: state.bankBalance < bribeAmount ? `Need ${formatMoney(bribeAmount)}` : undefined,
    });
  }

  choices.push({
    id: 'ch_assertive',
    tone: 'assertive',
    label:
      session.goal === 'confront_manager'
        ? 'Threaten immediate High Court prosecution & audit'
        : session.goal === 'give_orders'
        ? 'Enforce strict inspection & zero excuses'
        : hasSeniorRank
        ? `Pull rank (${rankDisplay}) & insist firmly`
        : 'Be blunt and press your demand directly',
    hint:
      hasSeniorRank || session.goal === 'confront_manager' || session.goal === 'give_orders'
        ? 'Authority bonus applies'
        : 'May annoy proud people if mood is low',
  });

  choices.push({
    id: 'ch_insult',
    tone: 'insult',
    label: 'Snap & talk rubbish to their face',
    hint: 'Massive mood drop · May end talk & trigger grudge/leak',
  });

  return choices;
}

function updateNpcById(
  state: GameState,
  targetId: string,
  updater: (npc: SocialNpc) => SocialNpc
): Partial<GameState> {
  const citizens = (state.citizens ?? []).map((p) => (p.id === targetId ? updater(p) : p));
  const politicians = (state.politicians ?? []).map((p) => (p.id === targetId ? updater(p) : p));
  const people = (state.people ?? []).map((p) => (p.id === targetId ? updater(p) : p));
  return { citizens, politicians, people };
}

export function startDialogueSession(
  state: GameState,
  params: {
    channel: DialogueChannel;
    goal: DialogueGoal;
    targetId: string;
    targetKind: DialogueTargetKind;
    targetName?: string;
    targetRole?: string;
    targetGender?: NpcGender;
    loanId?: string;
    entityId?: string;
    statementEntryId?: string;
    receivableId?: string;
    requestedAmount?: number;
  },
  rng: DialogueRng = Math.random
): { state: GameState; ok: boolean; message: string } {
  const target = resolveDialogueTarget(state, params.targetId, params.targetKind, {
    name: params.targetName,
    role: params.targetRole,
    gender: params.targetGender,
  });

  // Strict Romance Guard: NEVER allow romance/flirt with politicians
  if (params.goal === 'romance_flirt' && target.kind === 'politician') {
    return {
      state,
      ok: false,
      message: `${target.name} is in the Politicians pool — romance is restricted strictly to Citizens.`,
    };
  }

  // Strict Spouse Loan Guard
  const isSpouse = isPlayerSpouse(state, {
    id: target.id,
    name: target.name,
    relationshipType: target.socialNpc?.relationshipType,
  });
  const hasDefaultHist = hasDefaultHistoryWithLender(state, target.id, target.name);
  const grudge = getNpcGrudge(state, {
    id: target.id,
    name: target.name,
    grudges: target.socialNpc?.grudges,
  });

  if (params.goal === 'ask_loan' && isSpouse) {
    return {
      state,
      ok: false,
      message: `Cannot ask your spouse (${target.name}) for personal loans. Ask allies or contacts instead.`,
    };
  }

  const playerDisplay = formatPlayerDisplayName(state);
  const hasCourtesyRank = Boolean(getActiveRetiredRank(state)) || state.office >= 4;

  // Compute starting mood score from trust, relationship, courtesy rank, and grudges/defaults
  let initialScore = 44 + Math.round((target.trust - 50) * 0.45);
  if (target.isAlly) initialScore += 10;
  if (hasCourtesyRank) initialScore += 6;
  if (grudge?.betrayedByPlayer) {
    initialScore = params.goal === 'settle_dispute' ? 22 : 12;
  }
  if (params.goal === 'ask_loan' && hasDefaultHist) {
    initialScore = Math.min(initialScore, 18);
  }
  if (params.goal === 'confront_manager') {
    initialScore = 26;
  }
  if (params.goal === 'payment_extension') {
    initialScore = Math.min(initialScore, 36);
  }
  initialScore = clamp(initialScore, 5, 95);

  const mood = scoreToDialogueMood(initialScore);
  const poolKey =
    params.goal === 'ask_loan'
      ? 'greet_loan'
      : params.goal === 'payment_extension'
      ? 'greet_extension'
      : params.goal === 'confront_manager'
      ? 'greet_manager'
      : params.goal === 'give_orders'
      ? 'greet_orders'
      : initialScore <= 29
      ? 'greet_angry'
      : initialScore >= 60
      ? 'greet_warm'
      : 'greet_neutral';

  let openingLine = pickUnusedPoolLine(
    state,
    poolKey,
    {
      player: playerDisplay,
      ward: state.homeWard,
      amount: formatMoney(params.requestedAmount ?? 5000),
    },
    rng
  );

  let earlyBlockedMsg: string | undefined;
  if (params.goal === 'ask_loan' && hasDefaultHist) {
    openingLine = {
      ...openingLine,
      text: `You defaulted on our last personal loan, ${playerDisplay}. No more credit—settle trust first!`,
    };
    earlyBlockedMsg = `${target.name} remembers your past default and refuses new personal loans.`;
  }

  const session: DialogueSession = {
    id: `dlg_${state.year}_${Date.now().toString(36)}`,
    channel: params.channel,
    goal: params.goal,
    targetId: target.id,
    targetName: target.name,
    targetRole: target.role,
    targetKind: target.kind,
    npcGender: target.gender,
    mood,
    moodScore: initialScore,
    turn: 1,
    maxTurns: 4,
    insultCount: 0,
    outcome: 'ongoing',
    npcLine: openingLine.text,
    history: [
      {
        id: `msg_0`,
        speaker: 'npc',
        text: openingLine.text,
        moodAfter: mood,
      },
    ],
    choices: [],
    outcomeSummary: earlyBlockedMsg,
    loanId: params.loanId,
    entityId: params.entityId,
    statementEntryId: params.statementEntryId,
    receivableId: params.receivableId,
    requestedAmount: params.requestedAmount,
  };

  session.choices = buildChoicesForTurn(state, session, target);

  return {
    state: {
      ...state,
      spokenDialogueHistory: openingLine.spokenDialogueHistory,
      activeModal: {
        type: 'dialogue',
        session,
      },
    },
    ok: true,
    message: `Started ${params.channel} conversation with ${target.name}.`,
  };
}

function executeGoalSuccess(
  state: GameState,
  session: DialogueSession,
  target: ResolvedTargetInfo,
  tone: DialogueTone,
  rng: DialogueRng
): { state: GameState; summary: string } {
  let nextState = { ...state };
  let summary = `${target.name} agreed!`;
  const playerDisplay = formatPlayerDisplayName(nextState);

  if (session.goal === 'ask_loan') {
    const offer = computeAllyBorrowOffer(nextState, target.id);
    const reqAmt = session.requestedAmount ?? (offer.suggestedAmounts[0] || 5000);
    if (!offer.eligible) {
      summary = offer.reason;
    } else {
      const amt = Math.min(reqAmt, offer.maxAmount || reqAmt);
      const borrowRes = borrowFromAlly(nextState, target.id, amt);
      nextState = borrowRes.state;
      summary = borrowRes.message;
    }
  } else if (session.goal === 'payment_extension') {
    const activeLoans = getActiveLoans(nextState);
    const targetLoan =
      (session.loanId && activeLoans.find((l) => l.id === session.loanId)) ||
      activeLoans.find(
        (l) =>
          (l.creditorId && l.creditorId === target.id) ||
          (target.kind === 'bank' && l.creditorType !== 'ally')
      );
    if (targetLoan) {
      nextState = {
        ...nextState,
        loans: (nextState.loans ?? []).map((l) =>
          l.id === targetLoan.id
            ? {
                ...l,
                extensionUsed: true,
                dueYear: (l.dueYear ?? nextState.year) + 1,
                demandDeadlineYear: (l.demandDeadlineYear ?? nextState.year) + 1,
              }
            : l
        ),
        logs: [
          makeLog(
            nextState.age,
            nextState.year,
            'finance',
            `Payment Extension Granted (${targetLoan.label})`,
            `${target.name} granted ${playerDisplay} a 1-year grace period after face-to-face negotiation.`
          ),
          ...nextState.logs,
        ].slice(0, 80),
      };
      summary = `1-year payment extension granted on "${targetLoan.label}".`;
    } else {
      summary = `${target.name} agreed to hold off enforcement for now.`;
    }
  } else if (session.goal === 'settle_dispute') {
    const nameKey = target.name.trim().toLowerCase();
    const nextGrudges = { ...(nextState.betrayedSpouseGrudges ?? {}) };
    delete nextGrudges[nameKey];

    nextState = {
      ...nextState,
      betrayedSpouseGrudges: nextGrudges,
      ...updateNpcById(nextState, target.id, (n) => ({
        ...n,
        trust: clamp(n.trust + 16),
        affection: clamp(n.affection + 12),
        grudges: undefined,
      })),
      phoneContacts: (nextState.phoneContacts ?? []).map((c) =>
        c.id === target.id
          ? { ...c, trust: clamp(c.trust + 16), affection: clamp(c.affection + 12), grudges: undefined }
          : c
      ),
      spouse:
        nextState.spouse && isPlayerSpouse(nextState, { id: target.id, name: target.name })
          ? {
              ...nextState.spouse,
              happiness: clamp((nextState.spouse.happiness ?? nextState.spouse.loyalty) + 18),
            }
          : nextState.spouse,
      stats: {
        ...nextState.stats,
        approval: clamp(nextState.stats.approval + 2),
      },
      logs: [
        makeLog(
          nextState.age,
          nextState.year,
          'family',
          `Settled Dispute With ${target.name}`,
          `Cleared bad blood and restored trust (+16 Trust, +12 Affection).`
        ),
        ...nextState.logs,
      ].slice(0, 80),
    };
    summary = `Dispute settled! Grudge cleared with ${target.name} (+16 Trust, +12 Affection).`;
  } else if (session.goal === 'political_support') {
    nextState = {
      ...nextState,
      ...updateNpcById(nextState, target.id, (n) => ({
        ...n,
        trust: clamp(n.trust + 10),
        isAlly: true,
      })),
      personnel: nextState.personnel.map((p) =>
        p.id === target.id ? { ...p, loyalty: clamp(p.loyalty + 12), isFriend: true, mood: 'Loyal' } : p
      ),
      homeWardTrust: clamp(nextState.homeWardTrust + 4),
      primaryBackingBonus: clamp((nextState.primaryBackingBonus ?? 0) + 3, 0, 30),
      partyConfidence: clamp((nextState.partyConfidence ?? 65) + 4),
      following: nextState.following + 150,
      influence: clamp(nextState.influence + 2),
      logs: [
        makeLog(
          nextState.age,
          nextState.year,
          'career',
          `Won Political Backing From ${target.name}`,
          `${target.name} endorsed your leadership (+4 Ward Trust, +3 Primary Backing, +150 Followers).`
        ),
        ...nextState.logs,
      ].slice(0, 80),
    };
    summary = `${target.name} pledged political backing (+4 Ward Trust, +3 Primary Backing, +150 Followers)!`;
  } else if (session.goal === 'romance_flirt') {
    const curAff = target.affection;
    const becomeDating =
      target.socialNpc &&
      target.socialNpc.relationshipType === 'acquaintance' &&
      curAff >= 50;
    nextState = {
      ...nextState,
      ...updateNpcById(nextState, target.id, (n) => ({
        ...n,
        affection: clamp(n.affection + 14),
        trust: clamp(n.trust + 8),
        relationshipType: becomeDating ? 'dating' : n.relationshipType,
      })),
      popularityScore: clamp((nextState.popularityScore ?? 15) + 1),
      logs: [
        makeLog(
          nextState.age,
          nextState.year,
          'family',
          becomeDating ? `Started Dating ${target.name}` : `Romantic Spark With ${target.name}`,
          `Heart-to-heart conversation boosted affection (+14 Affection, +8 Trust).`
        ),
        ...nextState.logs,
      ].slice(0, 80),
    };
    summary = becomeDating
      ? `${target.name} agreed to date you (+14 Affection)!`
      : `Warm chemistry with ${target.name} (+14 Affection, +8 Trust).`;
  } else if (session.goal === 'confront_manager') {
    const entityId = session.entityId ?? target.id;
    const op = nextState.businessOperations?.[entityId];
    const entry = op?.statements.find((s) => s.id === session.statementEntryId);
    const missingAmt = entry ? Math.abs(entry.amount) : session.requestedAmount ?? 6000;
    const recoveryPct = tone === 'assertive' ? 0.9 : 0.7;
    const recovered = Math.max(500, Math.round(missingAmt * recoveryPct));

    nextState = logBankTransaction(
      nextState,
      recovered,
      'inflow',
      'business',
      `Manager Restitution (${target.name}): +${formatMoney(recovered)}`
    );
    if (op) {
      nextState = {
        ...nextState,
        businessOperations: {
          ...(nextState.businessOperations ?? {}),
          [entityId]: {
            ...op,
            manager: op.manager ? { ...op.manager, suspectFlag: false } : null,
            statements: [
              {
                id: `bstmt_dlgrec_${nextState.year}_${Math.random().toString(36).slice(2, 6)}`,
                year: nextState.year,
                halfYear: nextState.halfYear ?? 0,
                kind: 'embezzlement_recovery' as const,
                label: `Recovered via Interrogation (${target.name})`,
                amount: recovered,
                resolved: true,
              },
              ...op.statements.map((s) =>
                s.id === session.statementEntryId ? { ...s, resolved: true } : s
              ),
            ].slice(0, 60),
          },
        },
      };
    }
    nextState = {
      ...nextState,
      logs: [
        makeLog(
          nextState.age,
          nextState.year,
          'victory',
          `Recovered ${formatMoney(recovered)} From Manager ${target.name}`,
          `Interrogation pressured ${target.name} into returning missing funds.`
        ),
        ...nextState.logs,
      ].slice(0, 80),
    };
    summary = `Manager confessed and returned ${formatMoney(recovered)} directly into your bank account!`;
  } else if (session.goal === 'give_orders') {
    if (nextState.forceCareer?.active) {
      nextState = {
        ...nextState,
        forceCareer: {
          ...nextState.forceCareer,
          discipline: clamp(nextState.forceCareer.discipline + 4),
          readiness: clamp(nextState.forceCareer.readiness + 5),
        },
        logs: [
          makeLog(
            nextState.age,
            nextState.year,
            'career',
            `Command Briefing Complete (${playerDisplay})`,
            `Squad responded sharply (+4 Discipline, +5 Readiness).`
          ),
          ...nextState.logs,
        ].slice(0, 80),
      };
      summary = 'Orders executed crisply! (+4 Discipline, +5 Readiness).';
    } else {
      nextState = {
        ...nextState,
        companies: nextState.companies.map((c) => ({
          ...c,
          reputation: clamp(c.reputation + 2),
        })),
        logs: [
          makeLog(
            nextState.age,
            nextState.year,
            'career',
            `Staff Briefing Complete (${playerDisplay})`,
            'Workforce aligned on targets (+2 Company Reputation).'
          ),
          ...nextState.logs,
        ].slice(0, 80),
      };
      summary = 'Workforce aligned on your directive (+2 Company Reputation).';
    }
  } else {
    // 'chat'
    nextState = {
      ...nextState,
      ...updateNpcById(nextState, target.id, (n) => ({
        ...n,
        trust: clamp(n.trust + 7),
        affection: clamp(n.affection + 6),
      })),
      popularityScore: clamp((nextState.popularityScore ?? 15) + 1),
      logs: [
        makeLog(
          nextState.age,
          nextState.year,
          'family',
          `Good Conversation With ${target.name}`,
          `Strengthened bond (+7 Trust, +6 Affection).`
        ),
        ...nextState.logs,
      ].slice(0, 80),
    };
    summary = `Great talk with ${target.name}! (+7 Trust, +6 Affection).`;
  }

  void rng;
  return { state: nextState, summary };
}

export function advanceDialogueTurn(
  state: GameState,
  choiceId: string,
  rng: DialogueRng = Math.random
): GameState {
  if (state.activeModal.type !== 'dialogue') return state;
  const session = state.activeModal.session;
  if (session.outcome !== 'ongoing') {
    return closeDialogueSession(state);
  }

  const choice = session.choices.find((c) => c.id === choiceId);
  if (!choice || choice.disabled) return state;

  const target = resolveDialogueTarget(state, session.targetId, session.targetKind, {
    name: session.targetName,
    role: session.targetRole,
    gender: session.npcGender,
  });

  const playerDisplay = formatPlayerDisplayName(state);
  const hasSeniorRank =
    state.office >= 3 ||
    Boolean(getActiveRetiredRank(state)) ||
    (state.forceCareer?.active && state.forceCareer.rankIndex >= 9);

  let nextState = { ...state };
  let nextScore = session.moodScore;
  let nextInsultCount = session.insultCount;
  let nextOutcome: DialogueSession['outcome'] = 'ongoing';
  let nextPoolKey = 'reply_friendly_warm';
  let outcomeSummary = session.outcomeSummary;

  if (choice.tone === 'friendly') {
    const delta =
      (session.goal === 'settle_dispute' ? 18 : 14) + (target.isAlly ? 3 : 0);
    nextScore = clamp(nextScore + delta);
    nextPoolKey = nextScore >= 55 ? 'reply_friendly_warm' : 'reply_friendly_stubborn';
    nextState = {
      ...nextState,
      ...updateNpcById(nextState, target.id, (n) => ({
        ...n,
        trust: clamp(n.trust + 4),
        affection: clamp(n.affection + 4),
      })),
    };
  } else if (choice.tone === 'persuade') {
    const rankBoost = hasSeniorRank ? 12 : 0;
    const infBoost = Math.round(state.influence * 0.12);
    const defaultBlocked = session.goal === 'ask_loan' && hasDefaultHistoryWithLender(state, target.id, target.name);
    const threshold =
      session.goal === 'chat'
        ? 52
        : session.goal === 'give_orders'
        ? 45
        : session.goal === 'settle_dispute'
        ? 48
        : session.goal === 'confront_manager'
        ? 54
        : 60;
    if (!defaultBlocked && nextScore + rankBoost + infBoost >= threshold) {
      nextScore = Math.max(89, nextScore + 22);
      nextOutcome = 'agreed';
      nextPoolKey = 'end_agreed';
    } else {
      nextScore = clamp(nextScore + (defaultBlocked ? -6 : 6));
      nextPoolKey = 'reply_persuade_reject';
    }
  } else if (choice.tone === 'bribe') {
    const cost = choice.cost ?? 4000;
    if (nextState.bankBalance >= cost) {
      nextState = logBankTransaction(
        nextState,
        cost,
        'outflow',
        'political',
        `Favor / Bribe to ${target.name} (-${formatMoney(cost)})`
      );
      if (target.integrity >= 75 || (target.integrity >= 62 && rng() < 0.45)) {
        nextScore = clamp(nextScore - 34);
        nextPoolKey = 'reply_bribe_reject';
        nextState = {
          ...nextState,
          crimeHeat: clamp(nextState.crimeHeat + 4),
          stats: {
            ...nextState.stats,
            integrity: clamp(nextState.stats.integrity - 4),
          },
        };
      } else {
        nextScore = 92;
        nextOutcome = 'agreed';
        nextPoolKey = 'reply_bribe_accept';
        nextState = {
          ...nextState,
          crimeHeat: clamp(nextState.crimeHeat + 3),
        };
      }
    }
  } else if (choice.tone === 'assertive') {
    if (hasSeniorRank || session.goal === 'confront_manager' || session.goal === 'give_orders') {
      nextScore = clamp(nextScore + 18);
      if (nextScore >= 68 || session.goal === 'confront_manager' || session.goal === 'give_orders') {
        nextScore = Math.max(89, nextScore);
        nextOutcome = 'agreed';
        nextPoolKey = 'end_agreed';
      } else {
        nextPoolKey = 'reply_assertive_work';
      }
    } else {
      nextScore = clamp(nextScore - 10);
      nextPoolKey = 'reply_assertive_fail';
    }
  } else if (choice.tone === 'insult') {
    nextInsultCount += 1;
    nextScore = clamp(nextScore - 34);
    nextState = {
      ...nextState,
      ...updateNpcById(nextState, target.id, (n) => ({
        ...n,
        trust: clamp(n.trust - 12),
        affection: clamp(n.affection - 10),
      })),
    };
    if (nextInsultCount >= 2 || nextScore <= 12) {
      nextOutcome = 'walked_out';
      nextPoolKey = 'end_walked_out';
      const nameKey = target.name.trim().toLowerCase();
      nextState = {
        ...nextState,
        betrayedSpouseGrudges: {
          ...(nextState.betrayedSpouseGrudges ?? {}),
          [nameKey]: {
            betrayedByPlayer: true,
            incidentType: 'flirted',
            year: nextState.year,
          },
        },
        facebookPosts: [
          {
            id: `fb_dlg_${nextState.year}_${Math.random().toString(36).slice(2, 7)}`,
            authorName: target.name,
            authorGender: target.gender,
            text: `Just walked out on ${playerDisplay} after rude insults. Voters should see how they treat people behind closed doors!`,
            year: nextState.year,
            timestamp: `Year ${nextState.year}`,
            likes: 18 + Math.floor(rng() * 45),
            shares: 4,
            followerDelta: -25,
            influenceDelta: -1,
            comments: [
              {
                id: `fbc_${Math.random().toString(36).slice(2, 6)}`,
                authorName: 'Gaborone Watch',
                authorRole: 'Citizen' as const,
                authorGender: 'female' as const,
                text: 'Eish! Respect goes both ways.',
                sentiment: 'snark' as const,
              },
            ],
            category: 'leak' as const,
          } satisfies FacebookPost,
          ...(nextState.facebookPosts ?? []),
        ].slice(0, 40),
      };
      outcomeSummary = `${target.name} walked out furious and vented on Facebook!`;
    } else {
      nextPoolKey = 'reply_insult_react';
    }
  }

  const nextMood = scoreToDialogueMood(nextScore);
  const picked = pickUnusedPoolLine(
    nextState,
    nextPoolKey,
    {
      player: playerDisplay,
      ward: nextState.homeWard,
      amount: formatMoney(session.requestedAmount ?? 5000),
    },
    rng
  );
  nextState.spokenDialogueHistory = picked.spokenDialogueHistory;

  if (nextOutcome === 'agreed') {
    const exec = executeGoalSuccess(nextState, session, target, choice.tone, rng);
    nextState = exec.state;
    outcomeSummary = exec.summary;
  } else if (nextOutcome === 'ongoing' && session.turn >= session.maxTurns) {
    if (nextMood === 'Warm' || nextMood === 'Happy' || nextMood === 'Convinced') {
      nextOutcome = 'agreed';
      const exec = executeGoalSuccess(nextState, session, target, choice.tone, rng);
      nextState = exec.state;
      outcomeSummary = exec.summary;
    } else {
      nextOutcome = 'ended';
      outcomeSummary = outcomeSummary ?? `${target.name} wrapped up the talk without an agreement.`;
    }
  }

  // Sync NPC mood on social/personnel records
  const npcMood = moodToNpcMood(nextMood);
  nextState = {
    ...nextState,
    ...updateNpcById(nextState, target.id, (n) => ({ ...n, mood: npcMood })),
    personnel: nextState.personnel.map((p) =>
      p.id === target.id ? { ...p, mood: npcMood } : p
    ),
  };

  // Cyber harassment warning if repeated insults on phone/whatsapp
  if (
    nextOutcome === 'walked_out' &&
    (session.channel === 'phone' || session.channel === 'whatsapp') &&
    target.kind !== 'bank' &&
    target.kind !== 'police'
  ) {
    nextState = {
      ...nextState,
      logs: [
        makeLog(
          nextState.age,
          nextState.year,
          'scandal',
          `Cyber Harassment Warning Logged (${target.name})`,
          `Botswana Police Cyber Crime Unit flagged repeated hostile insults sent over ${session.channel}.`
        ),
        ...nextState.logs,
      ].slice(0, 80),
    };
  }

  const nextSession: DialogueSession = {
    ...session,
    mood: nextMood,
    moodScore: nextScore,
    turn: Math.min(session.maxTurns, session.turn + 1),
    insultCount: nextInsultCount,
    outcome: nextOutcome,
    outcomeSummary,
    npcLine: picked.text,
    history: [
      ...session.history,
      {
        id: `msg_p_${session.turn}`,
        speaker: 'player',
        text: choice.label,
        tone: choice.tone,
      },
      {
        id: `msg_n_${session.turn}`,
        speaker: 'npc',
        text: picked.text,
        moodAfter: nextMood,
      },
    ],
    choices: [],
  };
  nextSession.choices =
    nextOutcome === 'ongoing' ? buildChoicesForTurn(nextState, nextSession, target) : [];

  return {
    ...nextState,
    activeModal: {
      type: 'dialogue',
      session: nextSession,
    },
  };
}

export function closeDialogueSession(state: GameState): GameState {
  if (state.activeModal.type !== 'dialogue') {
    return { ...state, activeModal: { type: 'none' } };
  }
  const session = state.activeModal.session;

  // Escalate to Police Cyber Summons if player harassed someone over phone/whatsapp until they walked out
  if (
    session.outcome === 'walked_out' &&
    session.insultCount >= 1 &&
    (session.channel === 'phone' || session.channel === 'whatsapp') &&
    session.targetKind !== 'bank' &&
    session.targetKind !== 'police'
  ) {
    return buildCyberHarassmentSummonsState(
      { ...state, activeModal: { type: 'none' } },
      {
        loanId: `dlg_cyber_${session.targetId}`,
        contactId: session.targetId,
        callerKind: 'police',
        callerName: 'Sgt. Kgosi Modise',
        callerBadge: 'Botswana Police Cyber Unit',
        roleTitle: 'Cyber Unit Investigator',
        phoneNumber: '999',
        direction: 'incoming',
        callSubject: 'police_warning',
        amountOwed: 0,
        dueYear: state.year,
        lineText: `${session.targetName} filed a formal Cyber Harassment complaint over your abusive messages.`,
        situation: 'cyber_warning',
        phase: 'connected',
      }
    );
  }

  return {
    ...state,
    activeModal: { type: 'none' },
  };
}
