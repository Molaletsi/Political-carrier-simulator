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
import {
  DORMANT_JUDGMENT_CASH_THRESHOLD,
  executeDeputySheriffSeizure,
  getActiveLoans,
  hasSeizableAssets,
  logBankTransaction,
  paySpecificLoan,
} from '../game/loanUnderwriting';
import { buildCyberHarassmentSummonsState } from '../game/smartphoneSystem';
import type {
  AllyWealthTier,
  BankLoanRecord,
  ChronicleArticle,
  ChronicleSection,
  DialogueCategory,
  DialogueChannel,
  DialogueChoice,
  DialogueGoal,
  DialogueMood,
  DialogueSession,
  DialogueTargetKind,
  DialogueTone,
  DialogueTopic,
  FacebookPost,
  GameState,
  GrievanceItem,
  LifeLogEntry,
  NpcCharacter,
  NpcGender,
  PhoneCallLogEntry,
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

function makeCallChronicle(
  year: number,
  section: ChronicleSection,
  kicker: string,
  headline: string,
  body: string
): ChronicleArticle {
  return {
    id: `chron_dlg_${year}_${Math.random().toString(36).slice(2, 7)}`,
    year,
    editionNumber: Math.max(1, year - 2025),
    section,
    kicker,
    headline,
    body,
    isPlayerStory: true,
    isLead: false,
  };
}

function appendCallLog(
  state: GameState,
  callerName: string,
  phoneNumber: string,
  direction: 'incoming' | 'outgoing',
  summary: string,
  isScandalOrDebt: boolean,
  contactId?: string
): PhoneCallLogEntry[] {
  const entry: PhoneCallLogEntry = {
    id: `call_dlg_${state.year}_${Math.random().toString(36).slice(2, 8)}`,
    contactId,
    callerName,
    phoneNumber,
    direction,
    summary,
    year: state.year,
    timestamp: `Yr ${state.year}`,
    isScandalOrDebt,
  };
  return [entry, ...(state.phoneCallLog ?? [])].slice(0, 50);
}

export const DIALOGUE_GOAL_LABELS: Record<DialogueGoal, string> = {
  chat: 'Open Conversation',
  ask_loan: 'Ask for Personal Loan',
  payment_extension: 'Negotiate Repayment',
  settle_dispute: 'Settle Dispute & Repair Trust',
  political_support: 'Win Political Support',
  romance_flirt: 'Personal & Romance',
  confront_manager: 'Interrogate Manager',
  give_orders: 'Issue Orders & Discipline',
  bank_collections: 'Bank Collections Call',
  sheriff_warning: 'Deputy Sheriff Call',
};

export const DIALOGUE_TOPIC_LABELS: Record<DialogueTopic, string> = {
  casual: 'Casual Chat',
  negotiate: 'Ask / Negotiate',
  money: 'Money / Debt',
  romance: 'Personal / Romance',
  politics: 'Politics / Favor',
  confront: 'Confront',
  apologize_explain: 'Apologize & Explain',
  stall_time: 'Stall / Buy Time',
  strike_deal: 'Strike a Deal',
  pull_rank: 'Pull Rank / Argue',
  trash_talk: 'Push Back / Trash Talk',
};

export const DIALOGUE_CATEGORY_LABELS: Record<DialogueCategory, string> = {
  small_talk: 'Small Talk',
  compliment: 'Compliment',
  gossip: 'Share News / Gossip',
  apologize: 'Apologize',
  vent: 'Vent Together',
  joke: 'Joke / Tease',
  question: 'Direct Question',
  negotiate: 'Pitch / Negotiate',
  deal: 'Make a Deal',
  rank: 'Pull Rank / Firm',
  confront: 'Call Out',
  trash_talk: 'Push Back / Trash Talk',
  explain: 'Explain Situation',
  stall: 'Stall / Buy Time',
};

export function scoreToDialogueMood(score: number): DialogueMood {
  const s = clamp(score);
  if (s <= 12) return 'Furious';
  if (s <= 25) return 'Angry';
  if (s <= 38) return 'Annoyed';
  if (s <= 47) return 'Guarded';
  if (s <= 59) return 'Neutral';
  if (s <= 73) return 'Warm';
  if (s <= 87) return 'Happy';
  return 'Convinced';
}

function moodToNpcMood(mood: DialogueMood): NpcCharacter['mood'] {
  if (mood === 'Furious' || mood === 'Hostile' || mood === 'Angry') return 'Bitter';
  if (mood === 'Annoyed' || mood === 'Guarded') return 'Ambivalent';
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
    { id: 'gw_2', text: 'Ah, {player}, welcome! Pull up a chair—what is on your mind today?' },
    { id: 'gw_3', text: 'Good timing, {player}. I was just thinking about what is happening in {ward}.' },
    { id: 'gw_4', text: 'Always respected how you carry yourself, {player}. Let us talk openly.' },
    { id: 'gw_5', text: 'Nice to catch up properly, {player}. No rush—speak your mind.' },
  ],
  greet_neutral: [
    { id: 'gn_1', text: 'Dumela {player}. I have a few minutes—what did you want to talk about?' },
    { id: 'gn_2', text: 'I am listening, {player}. Take your time and let me know what is up.' },
    { id: 'gn_3', text: 'Let us keep this straightforward, {player}. What brings you by today?' },
    { id: 'gn_4', text: 'Alright, {player}. Good to connect—where should we start?' },
  ],
  greet_angry: [
    { id: 'ga_1', text: 'Do not waste my time with empty sweet talk, {player}. You already know why I am upset.' },
    { id: 'ga_2', text: 'I am surprised you had the nerve to call after what happened, {player}. Speak fast.' },
    { id: 'ga_3', text: 'Keep it straight, {player}. Patience in this room is already thin.' },
    { id: 'ga_4', text: 'After all that drama? You owe me honest answers, not campaign slogans.' },
  ],
  greet_loan: [
    { id: 'gl_1', text: 'Cash is tight across Gaborone right now, {player}. Tell me plainly why you need {amount}.' },
    { id: 'gl_2', text: 'You are asking for {amount}, {player}? Talk to me—show me why I can trust the timeline.' },
    { id: 'gl_3', text: 'Personal loans test friendships fast, {player}. Let us talk through your plan properly.' },
  ],
  greet_extension: [
    { id: 'ge_1', text: 'That {amount} balance has been sitting overdue, {player}. Tell me what your plan is.' },
    { id: 'ge_2', text: 'Our ledger has been flashing red on {amount}, {player}. Why should I hold off right now?' },
    { id: 'ge_3', text: 'We expected payment by now, {player}. Let us talk numbers before this goes further.' },
  ],
  greet_bank_collections: [
    { id: 'gbc_1', text: 'National Commercial Bank Credit Control here, {player}. Your {loan} balance ({amount}) is overdue—how are we resolving this today?' },
    { id: 'gbc_2', text: 'Good day, {player}. Bank Collections calling regarding {loan} ({amount} owed). Talk to me before a formal Letter of Demand goes out.' },
    { id: 'gbc_3', text: 'This is the Recoveries Desk at NCB, {player}. Your account shows {amount} in arrears on {loan}. Let us work out a concrete step today.' },
  ],
  greet_sheriff_warning: [
    { id: 'gsh_1', text: 'Deputy Sheriff Kgosietsile Mpho speaking, {player}. I have an active High Court writ on {loan} for {amount}. Do not move any assets—let us talk.' },
    { id: 'gsh_2', text: 'High Court Execution Desk, {player}. My flatbed keys are on the table for {loan} ({amount} judgment). Give me a solid reason not to dispatch today.' },
    { id: 'gsh_3', text: 'Deputy Sheriff Mpho here, {player}. We are tracking {amount} under High Court enforcement on {loan}. How do you intend to settle this?' },
  ],
  greet_manager: [
    { id: 'gm_1', text: 'Boss! Those missing {amount} vouchers were... just petty cash delays, I swear!' },
    { id: 'gm_2', text: 'Wait—let me pull the receipts! Nobody took anything intentionally!' },
    { id: 'gm_3', text: 'The suppliers charged extra freight! Surely we do not need High Court over {amount}!' },
  ],
  greet_orders: [
    { id: 'go_1', text: 'Standing ready, {player}! Give your directive and we will execute on the double.' },
    { id: 'go_2', text: 'Team is assembled and waiting on your command, {player}. What are our priorities?' },
    { id: 'go_3', text: 'Awaiting instructions, {player}. Let us tighten discipline and check readiness.' },
  ],
  reply_small_talk: [
    { id: 'rst_1', text: 'Haha, honestly it feels good just talking like normal people for a minute, {player}. Things at home are steady, just dodging Gaborone heat.' },
    { id: 'rst_2', text: 'You know how it goes—fuel prices up, combi queues long, everyone hustling from sunrise. Glad you asked though.' },
    { id: 'rst_3', text: 'Family is keeping well! My aunt back in the village still asks about politics in {ward} every Sunday.' },
    { id: 'rst_4', text: 'Appreciate the check-in, {player}. Most people only reach out when they need a signature or a favor.' },
    { id: 'rst_5', text: 'Weekend was quiet—a little football on TV, some rooibos tea, catching breath before Monday hits again.' },
  ],
  reply_compliment: [
    { id: 'rcm_1', text: 'Alright, now you are trying to make me smile—thank you, {player}. I do put real pride into my work.' },
    { id: 'rcm_2', text: 'That is actually kind of you to notice, {player}. Most folks walk right past without saying a word.' },
    { id: 'rcm_3', text: 'Coming from {player}, that compliment carries weight! You have got sharp eyes yourself.' },
    { id: 'rcm_4', text: 'Flattery works better when it sounds genuine, and honestly, yours does. Appreciate you saying that.' },
  ],
  reply_gossip: [
    { id: 'rgs_1', text: 'Eish, yes! Everybody at Main Mall was forwarding screenshots of that mess before lunch.' },
    { id: 'rgs_2', text: 'Do not even get me started on Parliament tea-room drama—those people make soap operas look quiet.' },
    { id: 'rgs_3', text: 'Funny you mention that! I heard the exact same story from two ward coordinators yesterday.' },
    { id: 'rgs_4', text: 'Honestly, Gaborone is too small for secrets. Half the town knows before the ink dries in the Chronicle.' },
  ],
  reply_gossip_guarded: [
    { id: 'rgg_1', text: 'We do not act on Facebook gossip here, {player}. Stick to the account and the numbers.' },
    { id: 'rgg_2', text: 'Interesting rumor, {player}, though I prefer dealing with verified facts on my desk.' },
  ],
  reply_apologize: [
    { id: 'rap_1', text: 'Hearing you own up to it directly actually means something, {player}. Let us keep things respectful from here.' },
    { id: 'rap_2', text: 'Alright—nobody is perfect, and it takes spine to apologize straight up without spinning excuses.' },
    { id: 'rap_3', text: 'Thank you for saying that, {player}. My shoulders dropped a little just hearing you mean it.' },
    { id: 'rap_4', text: 'Fine, I accept that apology for now. Just back those words up with clean action.' },
  ],
  reply_vent: [
    { id: 'rvn_1', text: 'Tell me about it! Everything from council permits to interest fees feels twice as slow and twice as expensive.' },
    { id: 'rvn_2', text: 'Finally somebody says it out loud! Ordinary people are carrying all the weight while paperwork piles up.' },
    { id: 'rvn_3', text: 'You are preaching to the choir, {player}. My patience with red tape ran out three months ago.' },
    { id: 'rvn_4', text: 'Honestly, venting for two minutes beats holding it in all week. At least we see the same reality.' },
  ],
  reply_joke_warm: [
    { id: 'rjk_1', text: 'Haha! Okay, that actually cracked me up—Gaborone traffic really deserves its own ministry.' },
    { id: 'rjk_2', text: 'Alright, I needed that laugh today! You have got sharper timing than half the radio hosts.' },
    { id: 'rjk_3', text: 'Careful, {player}, keep cracking jokes like that and I might forget why I was grumpy earlier.' },
    { id: 'rjk_4', text: 'Now that is funny—maybe rooibos tea really should replace half our committee budgets!' },
  ],
  reply_joke_stiff: [
    { id: 'rjs_1', text: 'This is not a comedy show, {player}. We are talking about overdue money and legal papers.' },
    { id: 'rjs_2', text: 'Save the jokes for a campaign rally, {player}. My ledger does not laugh at arrears.' },
    { id: 'rjs_3', text: 'Not in the mood for banter while an active file is sitting on my desk, {player}.' },
  ],
  reply_question: [
    { id: 'rqn_1', text: 'Since you asked straight up: I actually respect you, I just need to know I will not get burned.' },
    { id: 'rqn_2', text: 'If you want the honest truth, {player}, people around here watch actions more than big speeches.' },
    { id: 'rqn_3', text: 'Fair question. Right now my position is simple: show consistency and keep your word.' },
    { id: 'rqn_4', text: 'To be completely candid with you—I am single and focused on my own lane, though I enjoy talking with you.' },
  ],
  reply_question_debt: [
    { id: 'rqd_1', text: 'Here is the plain truth: we have {amount} overdue on {loan}. Put down real Pula or lock a credible date, and legal steps pause.' },
    { id: 'rqd_2', text: 'Straight answer: nobody wants to send bailiffs or letters if you show good-faith payment or genuine restructuring today.' },
    { id: 'rqd_3', text: 'Look at the math on my screen—{amount} remaining on {loan}. Give me certainty instead of vague promises.' },
  ],
  reply_persuade_warm: [
    { id: 'rpw_1', text: 'Your logic actually makes sense, {player}. Keep talking—you are very close to convincing me.' },
    { id: 'rpw_2', text: 'Looking at your track record and how clearly you laid this out, I am warming up to the idea.' },
    { id: 'rpw_3', text: 'You make a strong case, {player}. Give me one more solid assurance and we can shake on it.' },
  ],
  reply_persuade_reject: [
    { id: 'rpj_1', text: 'Nice pitch, {player}, though the atmosphere between us is not warm enough for me to say yes yet.' },
    { id: 'rpj_2', text: 'Hold on—you are rushing the ask before earning real comfort here.' },
    { id: 'rpj_3', text: 'I hear your plan, {player}, but trust needs a bit more care before I sign off.' },
  ],
  reply_bribe_accept: [
    { id: 'rba_1', text: 'Ah... well, practical support on the table definitely changes the conversation! Let us call it settled.' },
    { id: 'rba_2', text: 'That kind of gesture clears away a lot of hesitation, {player}. Consider it done between us.' },
    { id: 'rba_3', text: 'Quiet cooperation works wonders in Gaborone. You have my backing—keep this discreet.' },
  ],
  reply_bribe_reject: [
    { id: 'rbj_1', text: 'Keep your envelope, {player}! Trying to wave cash at me just insulted everything I stand for!' },
    { id: 'rbj_2', text: 'Do I look like someone you can buy off?! Put that away before I call DCEC!' },
    { id: 'rbj_3', text: 'Bad move, {player}. Offering under-the-table money just torched a lot of goodwill.' },
  ],
  reply_rank_work: [
    { id: 'raw_1', text: 'Understood, {player}. Your rank and standing carry genuine weight—we will give this proper consideration.' },
    { id: 'raw_2', text: 'Fair enough, {player}. When leadership speaks clearly and firmly, people listen.' },
    { id: 'raw_3', text: 'Copy that, {player}. Nobody takes your position lightly—let us keep things constructive.' },
  ],
  reply_rank_fail: [
    { id: 'raf_1', text: 'Do not try pulling weight you have not backed up, {player}. Talking down to me will not work.' },
    { id: 'raf_2', text: 'Watch the tone, {player}. Titles do not intimidate me when the ledger is still unpaid.' },
    { id: 'raf_3', text: 'Push me around again and I am closing this conversation right now!' },
  ],
  reply_confront_react: [
    { id: 'rcf_1', text: 'Whoa—alright, you are coming in hot! If we are putting cards on the table, let us check every fact carefully.' },
    { id: 'rcf_2', text: 'Wait a second, do not pin all of that on me! Look at the full timeline before pointing fingers.' },
    { id: 'rcf_3', text: 'Okay, I hear you calling it out directly. At least you say things to my face instead of whispering online.' },
    { id: 'rcf_4', text: 'Careful, {player}—if you want a confrontation, we can audit every single number on that sheet right now.' },
  ],
  reply_explain_bank: [
    { id: 'reb_1', text: 'Look, {player}, we understand salaries and business cashflow slip sometimes—especially with prices right now. Tell us what concrete step you can take.' },
    { id: 'reb_2', text: 'Thank you for not dodging our call and explaining honestly. Credit Control notes cooperation—now let us talk dates or a partial transfer.' },
    { id: 'reb_3', text: 'Fair enough, I hear the strain you are under. If you stay constructive, we can talk about delaying formal demand.' },
  ],
  reply_explain_sheriff: [
    { id: 'res_1', text: 'Look, {player}, I hear the hardship—every household in Gaborone feels the squeeze. My writ stays in force, though talking calmly buys you breathing room.' },
    { id: 'res_2', text: 'Appreciate you speaking straight instead of hiding the car at your cousin’s yard. Keep talking sense and maybe I hold the flatbed keys today.' },
    { id: 'res_3', text: 'I am an enforcement officer, not a robot. If your explanation is genuine, show me either a partial payment or a serious hold request.' },
  ],
  reply_stall_ok: [
    { id: 'rso_1', text: 'Alright, {player}—since you kept this respectful and laid out a real date, we will hold off action for one cycle. Do not miss it.' },
    { id: 'rso_2', text: 'Fine. I am logging a temporary one-cycle pause on enforcement. Make sure real Pula lands before the clock runs out.' },
  ],
  reply_stall_pushback: [
    { id: 'rsp_1', text: 'Promises alone do not clear arrears, {player}. Warm us up with sincerity or put some Pula down first.' },
    { id: 'rsp_2', text: 'My supervisor has heard "next month" ten times this week. Give me a genuine payment or a real reason to trust the hold.' },
    { id: 'rsp_3', text: 'Hold off for what? Right now you have not given me enough confidence to pause the file.' },
  ],
  reply_partial_deal: [
    { id: 'rpd_1', text: 'Transfer verified—{paid} received on {loan}! That shows real good faith, and we are pushing back immediate enforcement.' },
    { id: 'rpd_2', text: 'Thank you, {player}. Receiving {paid} right now cuts {loan} down and cools the legal desk immediately.' },
    { id: 'rpd_3', text: 'Payment of {paid} posted! Balance is now {remaining}. Stay on track and you keep the Sheriff off your driveway.' },
  ],
  reply_repeat_warn: [
    { id: 'rrw_1', text: 'You already said that—get to the point, {player}.' },
    { id: 'rrw_2', text: 'Stop repeating the exact same line, {player}. My patience is wearing thin!' },
    { id: 'rrw_3', text: 'We just went over that a moment ago. Try saying something new or making a real offer.' },
  ],
  reply_insult_react: [
    { id: 'rir_1', text: 'Excuse me?! Speak to me like that again and I am ending this conversation immediately!' },
    { id: 'rir_2', text: 'Keep talking rubbish like that, {player}, and see how quickly this lands on Facebook and in court!' },
    { id: 'rir_3', text: 'You think yelling insults solves anything? Watch your tone—my patience is nearly zero!' },
    { id: 'rir_4', text: 'Bold mouth on a recorded line, {player}. One more crack like that and I am done!' },
  ],
  end_agreed: [
    { id: 'ea_1', text: 'Deal agreed, {player}. You handled this with real skill—consider it done!' },
    { id: 'ea_2', text: 'You convinced me completely, {player}. Let us move forward on those terms.' },
    { id: 'ea_3', text: 'Alright, you have my word—it is settled and logged.' },
  ],
  end_walked_out: [
    { id: 'ew_1', text: 'Enough! I am furious and done listening to disrespect. Do not call back—goodbye!' },
    { id: 'ew_2', text: 'That is the last straw, {player}! I am walking out right now—expect consequences!' },
    { id: 'ew_3', text: 'Furious! Click—this call is over and I am pushing your file straight to enforcement!' },
  ],
};

function pickUnusedPoolLine(
  state: GameState,
  session: Pick<DialogueSession, 'usedNpcLineIds'> | null,
  poolKey: string,
  replacements: Record<string, string>,
  rng: DialogueRng
): { text: string; lineId: string; spokenDialogueHistory: Record<string, string[]> } {
  const lines = POOL[poolKey] ?? POOL.greet_neutral;
  const histMap = { ...(state.spokenDialogueHistory ?? {}) };
  const sessionUsed = new Set(session?.usedNpcLineIds ?? []);
  const globalUsed = new Set(histMap[poolKey] ?? []);

  let fresh = lines.filter((l) => !sessionUsed.has(l.id) && !globalUsed.has(l.id));
  if (fresh.length === 0) {
    fresh = lines.filter((l) => !sessionUsed.has(l.id));
  }
  if (fresh.length === 0) {
    histMap[poolKey] = [];
    fresh = lines;
  }
  const picked = fresh[Math.floor(Math.max(0, Math.min(0.9999, rng())) * fresh.length)] ?? lines[0];
  histMap[poolKey] = [...(histMap[poolKey] ?? []), picked.id].slice(-8);
  let text = picked.text;
  for (const [k, v] of Object.entries(replacements)) {
    text = text.replaceAll(`{${k}}`, v);
  }
  return { text, lineId: picked.id, spokenDialogueHistory: histMap };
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
      name: overrides?.name ?? 'Bank Collections Department',
      role: overrides?.role ?? 'National Commercial Bank Credit Control',
      gender: overrides?.gender ?? 'female',
      kind: 'bank',
      trust: 36,
      affection: 20,
      loyalty: 20,
      integrity: 86,
      isAlly: false,
      isPartyMember: false,
      phoneNumber: '390 4400',
    };
  }
  if (targetKind === 'sheriff') {
    return {
      id: targetId,
      name: overrides?.name ?? 'Deputy Sheriff Kgosietsile Mpho',
      role: overrides?.role ?? 'High Court Execution Officer',
      gender: overrides?.gender ?? 'male',
      kind: 'sheriff',
      trust: 28,
      affection: 15,
      loyalty: 20,
      integrity: 90,
      isAlly: false,
      isPartyMember: false,
      phoneNumber: '391 7740',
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
    const op =
      state.businessOperations?.[targetId] ??
      Object.values(state.businessOperations ?? {}).find(
        (o) => o.manager?.id === targetId || o.entityId === targetId
      );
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
      kind: contact.roleType === 'politician' ? 'politician' : targetKind === 'spouse' ? 'spouse' : 'contact',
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
      kind: 'spouse',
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

function getAvailableTopicsForTarget(
  goal: DialogueGoal,
  target: ResolvedTargetInfo
): DialogueTopic[] {
  if (target.kind === 'bank' || target.kind === 'sheriff') {
    return ['apologize_explain', 'stall_time', 'strike_deal', 'pull_rank', 'trash_talk'];
  }
  const canRomance =
    target.kind !== 'politician' &&
    target.kind !== 'police' &&
    target.kind !== 'manager' &&
    target.kind !== 'subordinate';
  const topics: DialogueTopic[] = ['casual', 'negotiate', 'money'];
  if (canRomance) topics.push('romance');
  topics.push('politics', 'confront');
  void goal;
  return topics;
}

function getInitialTopicForGoal(
  goal: DialogueGoal,
  target: ResolvedTargetInfo
): DialogueTopic {
  if (target.kind === 'bank' || target.kind === 'sheriff') {
    return 'apologize_explain';
  }
  switch (goal) {
    case 'ask_loan':
    case 'payment_extension':
      return 'money';
    case 'romance_flirt':
      return target.kind === 'politician' ? 'casual' : 'romance';
    case 'political_support':
    case 'give_orders':
      return 'politics';
    case 'settle_dispute':
    case 'confront_manager':
      return 'confront';
    default:
      return 'casual';
  }
}

function getActiveLoanForSession(
  state: GameState,
  session: Pick<DialogueSession, 'loanId' | 'targetId' | 'targetKind'>
): BankLoanRecord | undefined {
  const active = getActiveLoans(state);
  if (session.loanId) {
    const exact = active.find((l) => l.id === session.loanId);
    if (exact) return exact;
  }
  if (session.targetKind === 'bank' || session.targetKind === 'sheriff') {
    return active.find((l) => l.type !== 'student' && l.interestRate > 0);
  }
  return active.find(
    (l) => l.creditorType === 'ally' && l.creditorId === session.targetId
  );
}

interface ChoiceTemplate {
  id: string;
  topic: DialogueTopic[];
  tone: DialogueTone;
  category: DialogueCategory;
  label: string;
  hint: string;
  cost?: number;
  dealKind?: DialogueChoice['dealKind'];
  disabled?: boolean;
  disabledReason?: string;
}

function buildChoicePool(
  state: GameState,
  session: DialogueSession,
  target: ResolvedTargetInfo
): ChoiceTemplate[] {
  const rankDisplay = formatPlayerDisplayName(state);
  const hasSeniorRank =
    state.office >= 3 ||
    Boolean(getActiveRetiredRank(state)) ||
    (state.forceCareer?.active && state.forceCareer.rankIndex >= 9);
  const ward = state.homeWard || 'Gaborone';
  const isDebtCall = target.kind === 'bank' || target.kind === 'sheriff';
  const activeLoan = getActiveLoanForSession(state, session);
  const loanLabel = activeLoan?.label ?? 'your loan';
  const owed = Math.round(activeLoan?.balance ?? session.amountOwed ?? session.requestedAmount ?? 5000);
  const reqAmt = Math.round(session.requestedAmount ?? 5000);
  const recentFb = (state.facebookPosts ?? [])[0];
  const fbAuthor = recentFb?.authorName && recentFb.authorName !== target.name
    ? recentFb.authorName
    : 'some ward loudmouth';
  const mutualPolitician =
    (state.politicians ?? []).find((p) => p.id !== target.id)?.name ?? 'Hon. Motsepe';
  const isMarriedTarget = target.relationshipStatus === 'married';
  const firstName = target.name.split(' ')[0];

  const pool: ChoiceTemplate[] = [];

  if (isDebtCall) {
    const isSheriff = target.kind === 'sheriff';
    // 1. Apologize & Explain
    pool.push(
      {
        id: 'debt_exp_salary',
        topic: ['apologize_explain'],
        tone: 'friendly',
        category: 'explain',
        label: '"My salary and council allowances got delayed this cycle—I am not dodging you."',
        hint: 'Honest explanation · Warms mood & builds patience',
      },
      {
        id: 'debt_exp_biz',
        topic: ['apologize_explain'],
        tone: 'friendly',
        category: 'explain',
        label: '"Business turnover was brutal this quarter with fuel and stock costs climbing—work with me."',
        hint: 'Relatable cashflow explanation · Softens tone',
      },
      {
        id: 'debt_exp_ownup',
        topic: ['apologize_explain'],
        tone: 'friendly',
        category: 'apologize',
        label: `"I owe you a straight apology over ${loanLabel}. I take responsibility and want to fix it cleanly."`,
        hint: 'Strong sincerity boost · Restores patience',
      },
      {
        id: 'debt_exp_family',
        topic: ['apologize_explain'],
        tone: 'friendly',
        category: 'explain',
        label: '"Unexpected family expenses hit hard recently—I am reorganizing my budget right now."',
        hint: 'Appeals to empathy · Improves mood',
      },
      {
        id: 'debt_exp_respect',
        topic: ['apologize_explain'],
        tone: 'friendly',
        category: 'small_talk',
        label: `"I appreciate you calling personally instead of showing up unannounced, ${firstName}. How is your week going?"`,
        hint: 'De-escalates tension · Slight mood boost',
      },
      {
        id: 'debt_exp_question',
        topic: ['apologize_explain'],
        tone: 'friendly',
        category: 'question',
        label: `"Give me the exact figure on ${loanLabel} that pauses legal trouble today."`,
        hint: 'Clarifies exact repayment terms',
      }
    );

    // 2. Stall / Buy Time
    const holdDisabled = isSheriff && Boolean(session.seizureHeldOff);
    const extDisabled = !isSheriff && Boolean(session.extensionGranted);
    pool.push(
      {
        id: 'debt_stl_nextmonth',
        topic: ['stall_time'],
        tone: 'persuade',
        category: 'stall',
        label: isSheriff
          ? '"Hold off the tow truck for one cycle—my next invoice clears shortly and I will settle."'
          : '"Give me one cycle grace before issuing a Demand Letter—fresh funds land next month."',
        hint: isSheriff
          ? 'Attempt 1-cycle seizure hold (needs calm mood & patience)'
          : 'Attempt 1-cycle collection extension',
        dealKind: isSheriff ? 'hold_seizure' : 'extension',
        disabled: holdDisabled || extDisabled,
        disabledReason: holdDisabled
          ? 'Sheriff already paused once this call'
          : extDisabled
          ? 'Extension already granted'
          : undefined,
      },
      {
        id: 'debt_stl_clearing',
        topic: ['stall_time'],
        tone: 'persuade',
        category: 'stall',
        label: '"My accountant is finalizing bank transfers right now—pause enforcement for 30 days."',
        hint: 'Buys time if mood is Guarded/Warm or higher',
        dealKind: isSheriff ? 'hold_seizure' : 'extension',
        disabled: holdDisabled || extDisabled,
        disabledReason: holdDisabled ? 'Hold already granted' : extDisabled ? 'Already extended' : undefined,
      },
      {
        id: 'debt_stl_auction_warn',
        topic: ['stall_time'],
        tone: 'persuade',
        category: 'negotiate',
        label: isSheriff
          ? '"Auctioning assets at scrap value hurts recovery—give me one cycle and you get real Pula."'
          : '"Legal fees only shrink what I can pay you—hold the demand queue and let me clear arrears cleanly."',
        hint: 'Practical financial pitch · Works well when Guarded+',
        dealKind: isSheriff ? 'hold_seizure' : 'extension',
        disabled: holdDisabled || extDisabled,
        disabledReason: holdDisabled ? 'Hold already granted' : extDisabled ? 'Already extended' : undefined,
      },
      {
        id: 'debt_stl_check_date',
        topic: ['stall_time'],
        tone: 'friendly',
        category: 'question',
        label: '"Wait—what is the absolute latest deadline before the next enforcement step triggers?"',
        hint: 'Buys conversation room & checks terms',
      },
      {
        id: 'debt_stl_joke',
        topic: ['stall_time'],
        tone: 'friendly',
        category: 'joke',
        label: '"At least I answered on the first ring! Half of Gaborone changes SIM cards when you dial."',
        hint: 'Light banter · Risky if officer is already Angry!',
      }
    );

    // 3. Strike a Deal (Dynamic partial/full amounts)
    const cash = Math.max(0, Math.floor(state.bankBalance));
    const halfAmt = Math.min(owed, Math.max(500, Math.round(owed * 0.5)));
    const quarterAmt = Math.min(owed, Math.max(500, Math.round(owed * 0.25)));
    const availPartial = Math.min(owed, cash);

    if (owed > 0) {
      pool.push({
        id: `debt_deal_full_${owed}`,
        topic: ['strike_deal'],
        tone: 'persuade',
        category: 'deal',
        label: `"Let us finish this right now—I am paying the full ${formatMoney(owed)} on ${loanLabel} immediately."`,
        hint: `Clears ${loanLabel} completely from Bank Balance`,
        cost: owed,
        dealKind: 'pay_full',
        disabled: cash < owed,
        disabledReason: cash < owed ? `Need ${formatMoney(owed)} (have ${formatMoney(cash)})` : undefined,
      });

      if (halfAmt < owed) {
        pool.push({
          id: `debt_deal_half_${halfAmt}`,
          topic: ['strike_deal'],
          tone: 'persuade',
          category: 'deal',
          label: `"Accept ${formatMoney(halfAmt)} right now (50%) and let us lock a gentle plan for the remainder."`,
          hint: 'Cuts debt in half & secures immediate enforcement pause',
          cost: halfAmt,
          dealKind: 'pay_partial',
          disabled: cash < halfAmt,
          disabledReason: cash < halfAmt ? `Need ${formatMoney(halfAmt)}` : undefined,
        });
      }

      if (quarterAmt < halfAmt) {
        pool.push({
          id: `debt_deal_qtr_${quarterAmt}`,
          topic: ['strike_deal'],
          tone: 'persuade',
          category: 'deal',
          label: `"I can wire ${formatMoney(quarterAmt)} today as an earnest installment if you waive penalty pressure."`,
          hint: 'Lowers balance & boosts officer mood immediately',
          cost: quarterAmt,
          dealKind: 'pay_partial',
          disabled: cash < quarterAmt,
          disabledReason: cash < quarterAmt ? `Need ${formatMoney(quarterAmt)}` : undefined,
        });
      } else if (availPartial >= 500 && availPartial < owed) {
        pool.push({
          id: `debt_deal_avail_${availPartial}`,
          topic: ['strike_deal'],
          tone: 'persuade',
          category: 'deal',
          label: `"Take ${formatMoney(availPartial)} right now—every Pula I have on hand—and pause collections."`,
          hint: 'Applies all available bank balance toward debt',
          cost: availPartial,
          dealKind: 'pay_partial',
        });
      }
    }

    pool.push(
      {
        id: 'debt_deal_installment',
        topic: ['strike_deal'],
        tone: 'persuade',
        category: 'negotiate',
        label: isSheriff
          ? '"Put me on a structured monthly schedule and waive extra sheriff fees—I will stick to it."'
          : '"Move me onto structured installments and hold off the Demand Letter while I pay down arrears."',
        hint: 'Works when Mood is Warm or higher',
        dealKind: isSheriff ? 'hold_seizure' : 'extension',
      },
      {
        id: 'debt_deal_vent',
        topic: ['strike_deal'],
        tone: 'friendly',
        category: 'vent',
        label: '"Interest rates are suffocating everyone this year—meet me halfway so we both get paid cleanly."',
        hint: 'Builds common ground before making an offer',
      }
    );

    // 4. Pull Rank / Argue
    const rankLine =
      state.office >= 5
        ? `"You are speaking to ${rankDisplay}, President of the Republic. Show proper courtesy and keep this professional."`
        : hasSeniorRank
        ? `"This is ${rankDisplay}. Do not bark threats at my office—let us review this file calmly like professionals."`
        : `"I am a citizen and taxpayer who knows my rights—stop treating this like a criminal interrogation."`;

    pool.push(
      {
        id: 'debt_rnk_status',
        topic: ['pull_rank'],
        tone: 'assertive',
        category: 'rank',
        label: rankLine,
        hint: hasSeniorRank
          ? 'Authority weight · Respect bonus if not reckless'
          : 'Firm stance · May annoy officer if mood is low',
      },
      {
        id: 'debt_rnk_math',
        topic: ['pull_rank'],
        tone: 'assertive',
        category: 'confront',
        label: `"Check your own arithmetic on ${loanLabel}—your penalty figures look inflated to me."`,
        hint: 'Challenges charges directly',
      },
      {
        id: 'debt_rnk_writ',
        topic: ['pull_rank'],
        tone: 'assertive',
        category: 'confront',
        label: isSheriff
          ? '"Show me the stamped court notice date—nobody touches my driveway without strict due process."'
          : '"Did you even send registered notice before threatening a Demand Letter? Follow procedure."',
        hint: 'Procedural pushback · Risky when officer is Angry',
      },
      {
        id: 'debt_rnk_quiet',
        topic: ['pull_rank'],
        tone: 'assertive',
        category: 'negotiate',
        label: '"Keep my name out of gossip and Chronicle leaks—let us handle this quietly between offices."',
        hint: 'Pressures discretion',
      }
    );

    // 5. Push Back / Trash Talk
    pool.push(
      {
        id: 'debt_tt_harass',
        topic: ['trash_talk'],
        tone: 'insult',
        category: 'trash_talk',
        label: '"Stop harassing my phone like an amateur loan shark—go find real work to do!"',
        hint: 'Drops mood sharply · Risks Furious hang-up & escalation!',
      },
      {
        id: 'debt_tt_regulator',
        topic: ['trash_talk'],
        tone: 'insult',
        category: 'trash_talk',
        label: isSheriff
          ? '"Bring your rusted flatbed if you want—you will just look foolish outside my gate!"'
          : '"I will report your shady desk to the banking regulator before you even lick a stamp!"',
        hint: 'Provokes severe retaliation & escalation!',
      },
      {
        id: 'debt_tt_laugh',
        topic: ['trash_talk'],
        tone: 'insult',
        category: 'trash_talk',
        label: '"Oh, look who thinks a clipboard makes them scary. Call someone who cares!"',
        hint: 'Pushes officer toward Furious / Hung Up!',
      },
      {
        id: 'debt_tt_hang',
        topic: ['trash_talk'],
        tone: 'insult',
        category: 'trash_talk',
        label: '"You are wasting my airtime and my patience—fix your own broke ledger first!"',
        hint: 'Triggers immediate hostility & enforcement!',
      },
      {
        id: 'debt_tt_sarcasm',
        topic: ['trash_talk'],
        tone: 'insult',
        category: 'trash_talk',
        label: '"Sure, put me on hold while I print Monopoly Pula for your collection bonus."',
        hint: 'Heavy sarcasm · Massive mood & patience drop',
      }
    );

    return pool;
  }

  // ==================== STANDARD CONVERSATION POOL (12+ CATEGORIES) ====================
  // Topic: casual
  pool.push(
    {
      id: 'cas_st_family',
      topic: ['casual'],
      tone: 'friendly',
      category: 'small_talk',
      label: `"How is the family holding up lately, ${firstName}? Everyone back home keeping well?"`,
      hint: 'Warm small talk · Raises Mood & Trust',
    },
    {
      id: 'cas_st_heat',
      topic: ['casual'],
      tone: 'friendly',
      category: 'small_talk',
      label: `"This ${ward} afternoon heat is relentless—how have you been surviving the week?"`,
      hint: 'Easy opener · Boosts Mood',
    },
    {
      id: 'cas_st_football',
      topic: ['casual'],
      tone: 'friendly',
      category: 'small_talk',
      label: '"Did you catch the weekend football match, or were you buried in errands all Sunday?"',
      hint: 'Casual banter · Raises Mood',
    },
    {
      id: 'cas_st_prices',
      topic: ['casual'],
      tone: 'friendly',
      category: 'vent',
      label: '"Groceries and fuel at Main Mall keep climbing every month—nobody catches a break lately."',
      hint: 'Vent together · Builds common ground',
    },
    {
      id: 'cas_cmp_style',
      topic: ['casual', 'romance'],
      tone: 'friendly',
      category: 'compliment',
      label: `"Honestly ${firstName}, looking sharp today—you always carry yourself with real class."`,
      hint: 'Compliment · Strong Mood & Affection boost',
    },
    {
      id: 'cas_cmp_hustle',
      topic: ['casual', 'politics'],
      tone: 'friendly',
      category: 'compliment',
      label: `"People around ${ward} really respect how hard you work—you never cut corners."`,
      hint: 'Respectful praise · Raises Trust & Mood',
    },
    {
      id: 'cas_gos_fb',
      topic: ['casual', 'politics'],
      tone: 'friendly',
      category: 'gossip',
      label: `"Did you see what ${fbAuthor} posted on Facebook this week? The whole comment section went wild!"`,
      hint: 'Share gossip · Sparks lively reply',
    },
    {
      id: 'cas_gos_town',
      topic: ['casual'],
      tone: 'friendly',
      category: 'gossip',
      label: `"Ran into ${mutualPolitician} near Phakalane yesterday—still promising two roads and a stadium before lunch."`,
      hint: 'Town gossip · Keeps chat lively',
    },
    {
      id: 'cas_jok_traffic',
      topic: ['casual'],
      tone: 'friendly',
      category: 'joke',
      label: '"Gaborone traffic moved so slowly today I almost built a tuckshop right between two combis."',
      hint: 'Light joke · Fun mood boost (risky with Police)',
    },
    {
      id: 'cas_jok_tea',
      topic: ['casual'],
      tone: 'friendly',
      category: 'joke',
      label: '"If rooibos tea solved Botswana’s paperwork queues, we would be done by breakfast."',
      hint: 'Playful humor · Boosts Warm/Happy mood',
    },
    {
      id: 'cas_apo_smooth',
      topic: ['casual', 'confront'],
      tone: 'friendly',
      category: 'apologize',
      label: '"Look, if things felt tense between us before, I want a clean slate—let me buy coffee soon."',
      hint: 'Smooths over tension · Restores Patience & Mood',
    }
  );

  // Topic: negotiate
  pool.push(
    {
      id: 'neg_q_feel',
      topic: ['negotiate', 'casual'],
      tone: 'friendly',
      category: 'question',
      label: `"Be straight with me, ${firstName}—where do we honestly stand right now?"`,
      hint: 'Direct question · Checks real feelings',
    },
    {
      id: 'neg_q_why',
      topic: ['negotiate'],
      tone: 'friendly',
      category: 'question',
      label: '"Help me understand what is holding you back so we can solve it properly."',
      hint: 'Uncovers concerns cleanly',
    },
    {
      id: 'neg_pitch_plan',
      topic: ['negotiate'],
      tone: 'persuade',
      category: 'negotiate',
      label:
        session.goal === 'ask_loan'
          ? `"Spot me ${formatMoney(reqAmt)} to bridge this cycle—I have steady income and will repay cleanly."`
          : session.goal === 'payment_extension'
          ? '"Give me one extra cycle to sort cashflow—my receipts clear shortly and I will honor every Pula."'
          : session.goal === 'settle_dispute'
          ? '"Let us put the past behind us, respect clear boundaries, and rebuild trust going forward."'
          : session.goal === 'confront_manager'
          ? `"Hand over the full invoice trail for ${formatMoney(reqAmt)} and return the missing funds now."`
          : session.goal === 'give_orders'
          ? `"As ${rankDisplay}, I expect tight discipline, clean drills, and sharp execution starting today."`
          : `"Back my plan in ${ward} and let us build real momentum together this cycle."`,
      hint:
        session.moodScore >= 55 || hasSeniorRank
          ? 'Strong chance to lock in agreement!'
          : 'Pitch works best once Mood is Warm or higher',
    },
    {
      id: 'neg_pitch_future',
      topic: ['negotiate', 'politics'],
      tone: 'persuade',
      category: 'negotiate',
      label: '"Stand with me on this now and I will remember your loyalty when bigger opportunities open."',
      hint: 'Mutual-benefit deal · Can close goal when Warm+',
    },
    {
      id: 'neg_apo_humble',
      topic: ['negotiate'],
      tone: 'friendly',
      category: 'apologize',
      label: '"I hear your hesitation and I respect it—let me prove I am good for my word step by step."',
      hint: 'Patient persuasion · Raises Mood & Patience',
    }
  );

  // Topic: money
  const allowQuietBribe =
    session.goal !== 'give_orders' &&
    session.goal !== 'confront_manager' &&
    target.kind !== 'police' &&
    target.kind !== 'spouse';
  const favorAmt = session.goal === 'political_support' ? 8000 : 4000;

  pool.push(
    {
      id: 'mon_vent_costs',
      topic: ['money'],
      tone: 'friendly',
      category: 'vent',
      label: '"Bank charges and living costs are squeezing everyone right now—you have to plan every Pula twice."',
      hint: 'Relate over finances · Softens money talk',
    },
    {
      id: 'mon_q_terms',
      topic: ['money'],
      tone: 'friendly',
      category: 'question',
      label: '"What kind of repayment terms or collateral makes you feel 100% comfortable?"',
      hint: 'Direct financial question',
    },
    {
      id: 'mon_neg_loan',
      topic: ['money'],
      tone: 'persuade',
      category: 'negotiate',
      label:
        session.goal === 'ask_loan'
          ? `"I only need ${formatMoney(reqAmt)} on clear written terms—repayment guaranteed next cycle."`
          : session.goal === 'payment_extension'
          ? '"Give me one cycle breathing room on the balance and I will keep interest covered."'
          : `"If money ever gets tight around ${ward}, let us keep transparency between us."`,
      hint: 'Formal money proposal',
    }
  );

  if (allowQuietBribe) {
    pool.push({
      id: 'mon_deal_favor',
      topic: ['money', 'politics'],
      tone: 'bribe',
      category: 'deal',
      label: `"Let me cover ${formatMoney(favorAmt)} toward your expenses as a quiet token of goodwill."`,
      hint:
        target.integrity >= 75
          ? 'High risk! Principled people may reject cash favors'
          : 'Can flip stubborn contacts — small integrity risk',
      cost: favorAmt,
      dealKind: 'bribe',
      disabled: state.bankBalance < favorAmt,
      disabledReason: state.bankBalance < favorAmt ? `Need ${formatMoney(favorAmt)}` : undefined,
    });
  }

  pool.push({
    id: 'mon_deal_coffee',
    topic: ['money', 'casual'],
    tone: 'friendly',
    category: 'deal',
    label: '"Next time we meet at Main Mall, lunch and tea are completely on my tab—no strings attached."',
    hint: 'Warm gesture · Zero scandal risk',
  });

  // Topic: romance (Citizens / Spouse / Citizen contacts only — never Politicians)
  if (target.kind !== 'politician' && target.kind !== 'police') {
    pool.push(
      {
        id: 'rom_cmp_smile',
        topic: ['romance'],
        tone: 'friendly',
        category: 'compliment',
        label: `"Talking with you is honestly the best part of my week, ${firstName}—your smile changes the whole room."`,
        hint: 'Romantic compliment · Boosts Affection & Mood',
      },
      {
        id: 'rom_q_seeing',
        topic: ['romance'],
        tone: 'friendly',
        category: 'question',
        label: isMarriedTarget
          ? '"I should ask respectfully—how are things really going at home for you these days?"'
          : `"Can I ask you straight up, ${firstName}—are you seeing anyone right now?"`,
        hint: 'Direct personal question',
      },
      {
        id: 'rom_jok_tease',
        topic: ['romance'],
        tone: 'friendly',
        category: 'joke',
        label: '"Careful—keep laughing at my terrible jokes and I might start taking you to dinner every Friday."',
        hint: 'Playful flirtation · Boosts Warm/Happy mood',
      },
      {
        id: 'rom_neg_date',
        topic: ['romance'],
        tone: 'persuade',
        category: 'negotiate',
        label: `"Let us stop texting in snippets and actually spend a proper evening together this weekend, ${firstName}."`,
        hint: 'Make a romantic move (works best when Warm+)',
      },
      {
        id: 'rom_apo_care',
        topic: ['romance'],
        tone: 'friendly',
        category: 'apologize',
        label: '"I know life gets chaotic with schedules—thank you for still making time for us to talk."',
        hint: 'Tender reassurance · Builds trust & affection',
      }
    );
  }

  // Topic: politics
  pool.push(
    {
      id: 'pol_pitch_ward',
      topic: ['politics'],
      tone: 'persuade',
      category: 'negotiate',
      label: `"Help me champion boreholes, clinics, and jobs in ${ward}—together we shift real votes."`,
      hint: 'Policy & ward pitch · Builds backing',
    },
    {
      id: 'pol_gos_parl',
      topic: ['politics'],
      tone: 'friendly',
      category: 'gossip',
      label: '"Word from the National Assembly corridor is that half the backbench is sweating over next primaries."',
      hint: 'Political insider banter',
    },
    {
      id: 'pol_vent_gov',
      topic: ['politics'],
      tone: 'friendly',
      category: 'vent',
      label: '"Endless committees, slow tenders, and potholes outside the kgotla—voters want delivery, not noise."',
      hint: 'Shared civic frustration · Builds rapport',
    },
    {
      id: 'pol_q_stance',
      topic: ['politics'],
      tone: 'friendly',
      category: 'question',
      label: `"What single issue in ${ward} would win your full backing if I put my weight behind it?"`,
      hint: 'Smart political question',
    },
    {
      id: 'pol_rnk_authority',
      topic: ['politics', 'negotiate'],
      tone: 'assertive',
      category: 'rank',
      label: hasSeniorRank
        ? `"As ${rankDisplay}, I am asking directly for disciplined alignment—not half-measures."`
        : `"I earned every supporter I have in ${ward}—treat my platform seriously."`,
      hint: hasSeniorRank ? 'Senior rank bonus applies' : 'Direct assertion',
    }
  );

  // Topic: confront
  pool.push(
    {
      id: 'cnf_callout_rumor',
      topic: ['confront'],
      tone: 'assertive',
      category: 'confront',
      label: '"Do not act innocent—I heard the rumors making rounds on Facebook. Tell me the truth right now."',
      hint: 'Calls out gossip/lies directly',
    },
    {
      id: 'cnf_callout_word',
      topic: ['confront'],
      tone: 'assertive',
      category: 'confront',
      label:
        session.goal === 'confront_manager'
          ? `"Those invoices do not add up at all—return the missing ${formatMoney(reqAmt)} before I file criminal charges."`
          : '"You made commitments last cycle and went quiet when it counted. Explain yourself."',
      hint:
        session.goal === 'confront_manager'
          ? 'High pressure! Forces restitution'
          : 'Firm confrontation · Lowers mood unless justified',
    },
    {
      id: 'cnf_apo_reset',
      topic: ['confront'],
      tone: 'friendly',
      category: 'apologize',
      label: '"Look, enough circling around it—I own my part of the tension. Can we clear the air now?"',
      hint: 'De-escalate confrontation cleanly',
    },
    {
      id: 'cnf_tt_1',
      topic: ['confront'],
      tone: 'insult',
      category: 'trash_talk',
      label: '"Save the fake smiles—everyone in Gaborone knows you fold the moment pressure shows up!"',
      hint: 'Sharp trash talk · Massive mood drop & grudge risk',
    },
    {
      id: 'cnf_tt_2',
      topic: ['confront'],
      tone: 'insult',
      category: 'trash_talk',
      label: '"Are you seriously wasting my time with that weak excuse? Grow a backbone!"',
      hint: 'Sarcastic pushback · Pushes toward Furious / Walked Out',
    },
    {
      id: 'cnf_tt_3',
      topic: ['confront'],
      tone: 'insult',
      category: 'trash_talk',
      label: '"No wonder nobody trusts you around serious work—all noise and zero delivery!"',
      hint: 'Blunt insult · Risks Facebook leak & Cyber report on phone!',
    }
  );

  return pool;
}

function buildChoicesForTurn(
  state: GameState,
  session: DialogueSession,
  target: ResolvedTargetInfo
): DialogueChoice[] {
  const fullPool = buildChoicePool(state, session, target);
  const used = new Set(session.usedChoiceIds ?? []);
  const topic = session.activeTopic;

  // Prefer unused choices matching the active topic
  let topicCandidates = fullPool.filter(
    (c) => c.topic.includes(topic) && !used.has(c.id)
  );
  // If topic pool is running dry (e.g., after 8+ turns on the same chip), pull fresh unused choices from adjacent topics
  if (topicCandidates.length < 4) {
    const others = fullPool.filter(
      (c) =>
        !c.topic.includes(topic) &&
        !used.has(c.id) &&
        !(target.kind === 'politician' && c.topic.includes('romance'))
    );
    topicCandidates = [...topicCandidates, ...others];
  }
  // Last resort if the entire 35+ line pool was exhausted in a marathon 20+ turn chat
  if (topicCandidates.length === 0) {
    topicCandidates = fullPool.filter((c) => c.topic.includes(topic));
  }
  if (topicCandidates.length === 0) {
    topicCandidates = fullPool;
  }

  // Diversify categories so every turn offers varied options; prioritize apologize when tense, and rotate away from lastCategory at top
  const priorCategory = session.lastCategory;
  const preferApologyFirst =
    session.moodScore <= 42 || session.goal === 'settle_dispute';
  const sorted = [...topicCandidates].sort((a, b) => {
    const aSameLast = priorCategory && a.category === priorCategory ? 1 : 0;
    const bSameLast = priorCategory && b.category === priorCategory ? 1 : 0;
    if (aSameLast !== bSameLast) return aSameLast - bSameLast;
    if (preferApologyFirst) {
      const aApo = a.category === 'apologize' ? 0 : 1;
      const bApo = b.category === 'apologize' ? 0 : 1;
      if (aApo !== bApo) return aApo - bApo;
    }
    return 0;
  });

  const diverseFresh: ChoiceTemplate[] = [];
  const seenCategories = new Set<DialogueCategory>();
  const priorUnused: ChoiceTemplate[] = [];
  const overflow: ChoiceTemplate[] = [];
  for (const item of sorted) {
    if (priorCategory && item.category === priorCategory) {
      priorUnused.push(item);
      continue;
    }
    if (!seenCategories.has(item.category)) {
      seenCategories.add(item.category);
      diverseFresh.push(item);
    } else {
      overflow.push(item);
    }
  }
  const topFresh = diverseFresh.slice(0, priorUnused.length > 0 ? 4 : 5);
  const selected = [
    ...topFresh,
    ...(priorUnused.length > 0 ? [priorUnused[0]] : []),
    ...diverseFresh.slice(topFresh.length),
    ...overflow,
    ...priorUnused.slice(1),
  ].slice(0, 5);
  return selected.map((c) => ({
    id: c.id,
    tone: c.tone,
    category: c.category,
    label: c.label,
    hint: c.hint,
    cost: c.cost,
    dealKind: c.dealKind,
    disabled: c.disabled,
    disabledReason: c.disabledReason,
  }));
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
    callDirection?: 'incoming' | 'outgoing';
    goal: DialogueGoal;
    targetId: string;
    targetKind: DialogueTargetKind;
    targetName?: string;
    targetRole?: string;
    targetGender?: NpcGender;
    phoneNumber?: string;
    loanId?: string;
    entityId?: string;
    statementEntryId?: string;
    receivableId?: string;
    requestedAmount?: number;
    openingLineText?: string;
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

  // Student loan exemption guard on bank/sheriff calls
  if (
    (target.kind === 'bank' || target.kind === 'sheriff' || params.goal === 'bank_collections' || params.goal === 'sheriff_warning') &&
    params.loanId
  ) {
    const loan = getActiveLoans(state).find((l) => l.id === params.loanId);
    if (loan && (loan.type === 'student' || loan.interestRate <= 0)) {
      return {
        state,
        ok: false,
        message: 'Student Loans are 0% interest and strictly exempt from collections or Sheriff calls.',
      };
    }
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
  const activeLoan = getActiveLoanForSession(state, {
    loanId: params.loanId,
    targetId: target.id,
    targetKind: target.kind,
  });
  const amountOwed = activeLoan
    ? Math.round(activeLoan.balance)
    : Math.round(params.requestedAmount ?? 0);

  let initialScore = 48 + Math.round((target.trust - 50) * 0.42);
  if (target.isAlly) initialScore += 9;
  if (hasCourtesyRank) initialScore += 6;
  if (grudge?.betrayedByPlayer) {
    initialScore = params.goal === 'settle_dispute' ? 22 : 14;
  }
  if (params.goal === 'ask_loan' && hasDefaultHist) {
    initialScore = Math.min(initialScore, 18);
  }
  if (params.goal === 'confront_manager') {
    initialScore = 24;
  }
  if (params.goal === 'payment_extension') {
    initialScore = Math.min(initialScore, 38);
  }
  if (target.kind === 'bank' || params.goal === 'bank_collections') {
    initialScore = hasCourtesyRank ? 36 : 30;
  }
  if (target.kind === 'sheriff' || params.goal === 'sheriff_warning') {
    initialScore = hasCourtesyRank ? 28 : 22;
  }
  initialScore = clamp(initialScore, 5, 95);

  const initialPatience =
    target.kind === 'sheriff'
      ? 70
      : target.kind === 'bank'
      ? 80
      : grudge?.betrayedByPlayer
      ? 65
      : 100;

  const mood = scoreToDialogueMood(initialScore);
  const poolKey =
    target.kind === 'sheriff' || params.goal === 'sheriff_warning'
      ? 'greet_sheriff_warning'
      : target.kind === 'bank' || params.goal === 'bank_collections'
      ? 'greet_bank_collections'
      : params.goal === 'ask_loan'
      ? 'greet_loan'
      : params.goal === 'payment_extension'
      ? 'greet_extension'
      : params.goal === 'confront_manager'
      ? 'greet_manager'
      : params.goal === 'give_orders'
      ? 'greet_orders'
      : initialScore <= 25
      ? 'greet_angry'
      : initialScore >= 60
      ? 'greet_warm'
      : 'greet_neutral';

  let openingLine = pickUnusedPoolLine(
    state,
    null,
    poolKey,
    {
      player: playerDisplay,
      ward: state.homeWard,
      amount: formatMoney(amountOwed || params.requestedAmount || 5000),
      loan: activeLoan?.label ?? 'your loan',
    },
    rng
  );

  if (params.openingLineText) {
    openingLine = {
      ...openingLine,
      text: params.openingLineText,
    };
  }

  let earlyBlockedMsg: string | undefined;
  if (params.goal === 'ask_loan' && hasDefaultHist) {
    openingLine = {
      ...openingLine,
      text: `You defaulted on our last personal loan, ${playerDisplay}. No more credit—rebuild trust first!`,
    };
    earlyBlockedMsg = `${target.name} remembers your past default and refuses new personal loans.`;
  }

  const availableTopics = getAvailableTopicsForTarget(params.goal, target);
  const activeTopic = getInitialTopicForGoal(params.goal, target);

  const session: DialogueSession = {
    id: `dlg_${state.year}_${Date.now().toString(36)}`,
    channel: params.channel,
    callDirection: params.callDirection,
    goal: params.goal,
    targetId: target.id,
    targetName: target.name,
    targetRole: target.role,
    targetKind: target.kind,
    npcGender: target.gender,
    phoneNumber: params.phoneNumber ?? target.phoneNumber,
    mood,
    moodScore: initialScore,
    patience: initialPatience,
    patienceMax: 100,
    activeTopic,
    availableTopics,
    turn: 1,
    insultCount: 0,
    goalCompleted: false,
    continuingAfterGoal: false,
    outcome: 'ongoing',
    npcLine: openingLine.text,
    history: [
      {
        id: 'msg_0',
        speaker: 'npc',
        text: openingLine.text,
        moodAfter: mood,
      },
    ],
    choices: [],
    usedChoiceIds: [],
    usedNpcLineIds: [openingLine.lineId],
    categoryUsageCount: {},
    outcomeSummary: earlyBlockedMsg,
    loanId: activeLoan?.id ?? params.loanId,
    entityId: params.entityId,
    statementEntryId: params.statementEntryId,
    receivableId: params.receivableId,
    requestedAmount: params.requestedAmount,
    amountOwed,
    partialPaidTotal: 0,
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

export function startBankOrSheriffCall(
  state: GameState,
  kind: 'bank' | 'sheriff',
  loanId?: string,
  direction: 'incoming' | 'outgoing' = 'outgoing',
  openingLineText?: string,
  rng: DialogueRng = Math.random
): { state: GameState; ok: boolean; message: string } {
  const allActive = getActiveLoans(state);
  const eligible = allActive.filter(
    (l) => l.type !== 'student' && l.interestRate > 0
  );
  if (loanId) {
    const requested = allActive.find((l) => l.id === loanId);
    if (requested && (requested.type === 'student' || requested.interestRate <= 0)) {
      return {
        state,
        ok: false,
        message: 'Student Loans are 0% interest and strictly exempt from collections or Sheriff calls.',
      };
    }
  }
  const targetLoan =
    (loanId ? eligible.find((l) => l.id === loanId) : undefined) ?? eligible[0];
  if (!targetLoan) {
    return {
      state,
      ok: false,
      message: 'No active non-student commercial or personal bank loans.',
    };
  }
  return startDialogueSession(
    state,
    {
      channel: 'phone',
      callDirection: direction,
      goal: kind === 'bank' ? 'bank_collections' : 'sheriff_warning',
      targetId: targetLoan.id,
      targetKind: kind,
      targetName:
        kind === 'bank'
          ? 'Bank Collections Department'
          : 'Deputy Sheriff Kgosietsile Mpho',
      targetRole:
        kind === 'bank'
          ? 'National Commercial Bank Credit Control'
          : 'High Court Execution Officer',
      phoneNumber: kind === 'bank' ? '390 4400' : '391 7740',
      loanId: targetLoan.id,
      requestedAmount: Math.round(targetLoan.balance),
      openingLineText,
    },
    rng
  );
}

export function switchDialogueTopic(
  state: GameState,
  topic: DialogueTopic
): GameState {
  if (state.activeModal.type !== 'dialogue') return state;
  const session = state.activeModal.session;
  if (session.outcome === 'walked_out' || session.outcome === 'ended') {
    return state;
  }
  if (!session.availableTopics.includes(topic)) {
    return state;
  }
  const target = resolveDialogueTarget(state, session.targetId, session.targetKind, {
    name: session.targetName,
    role: session.targetRole,
    gender: session.npcGender,
  });
  const nextSession: DialogueSession = {
    ...session,
    activeTopic: topic,
    outcome: session.outcome === 'agreed' ? 'ongoing' : session.outcome,
    continuingAfterGoal: session.goalCompleted ? true : session.continuingAfterGoal,
  };
  nextSession.choices = buildChoicesForTurn(state, nextSession, target);
  return {
    ...state,
    activeModal: {
      type: 'dialogue',
      session: nextSession,
    },
  };
}

export function continueDialogueAfterGoal(state: GameState): GameState {
  if (state.activeModal.type !== 'dialogue') return state;
  const session = state.activeModal.session;
  if (session.outcome === 'walked_out' || session.outcome === 'ended') {
    return state;
  }
  const target = resolveDialogueTarget(state, session.targetId, session.targetKind, {
    name: session.targetName,
    role: session.targetRole,
    gender: session.npcGender,
  });
  const nextSession: DialogueSession = {
    ...session,
    outcome: 'ongoing',
    continuingAfterGoal: true,
    goalCompleted: true,
  };
  nextSession.choices = buildChoicesForTurn(state, nextSession, target);
  return {
    ...state,
    activeModal: {
      type: 'dialogue',
      session: nextSession,
    },
  };
}

function makeDemandNoticeGrievance(
  loanId: string,
  title: string,
  description: string,
  amount: number,
  year: number
): GrievanceItem {
  return {
    id: `grv_bnk_${loanId}_${year}_${Math.random().toString(36).slice(2, 6)}`,
    category: 'hardship',
    senderName: 'National Commercial Bank — Legal Dept',
    location: 'Gaborone HQ',
    title,
    description,
    cost: Math.round(amount),
    isScam: false,
    verified: true,
    resolved: false,
    spawnedYear: year,
  };
}

function executeGoalSuccess(
  state: GameState,
  session: DialogueSession,
  target: ResolvedTargetInfo,
  tone: DialogueTone,
  rng: DialogueRng
): { state: GameState; summary: string; extensionGranted?: boolean; seizureHeldOff?: boolean } {
  let nextState = { ...state };
  let summary = `${target.name} agreed!`;
  const playerDisplay = formatPlayerDisplayName(nextState);
  let extensionGranted = session.extensionGranted;
  let seizureHeldOff = session.seizureHeldOff;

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
  } else if (
    session.goal === 'payment_extension' ||
    session.goal === 'bank_collections' ||
    session.goal === 'sheriff_warning'
  ) {
    const targetLoan = getActiveLoanForSession(nextState, session);
    if (targetLoan && targetLoan.type !== 'student' && targetLoan.interestRate > 0) {
      if (target.kind === 'sheriff' || session.goal === 'sheriff_warning') {
        seizureHeldOff = true;
        const holdSummary = `Held Off Seizure (1 Cycle) on "${targetLoan.label}" (${formatMoney(targetLoan.balance)}).`;
        nextState = {
          ...nextState,
          loans: (nextState.loans ?? []).map((l) =>
            l.id === targetLoan.id
              ? {
                  ...l,
                  seizureHoldUntilYear: nextState.year + 1,
                  seizureHoldCount: (l.seizureHoldCount ?? 0) + 1,
                  courtExtensionDeadlineYear: Math.max(l.courtExtensionDeadlineYear ?? nextState.year, nextState.year) + 1,
                }
              : l
          ),
          phoneCallLog: appendCallLog(
            nextState,
            target.name,
            session.phoneNumber ?? '391 7740',
            session.callDirection ?? 'incoming',
            `Sheriff Call Outcome: Held Off Seizure 1 Cycle (${formatMoney(targetLoan.balance)})`,
            true,
            session.contactId
          ),
          chronicleArticles: [
            makeCallChronicle(
              nextState.year,
              'economy',
              'WRIT STAYED',
              `Deputy Sheriff Pauses Seizure Against ${playerDisplay} (${formatMoney(targetLoan.balance)})`,
              `Following live phone negotiation, Deputy Sheriff Mpho granted a temporary one-cycle hold on executing "${targetLoan.label}".`
            ),
            ...(nextState.chronicleArticles ?? []),
          ].slice(0, 60),
          logs: [
            makeLog(
              nextState.age,
              nextState.year,
              'finance',
              `Sheriff Held Off Seizure (${targetLoan.label})`,
              `Deputy Sheriff granted ${playerDisplay} a 1-cycle enforcement pause on ${formatMoney(targetLoan.balance)}.`
            ),
            ...nextState.logs,
          ].slice(0, 80),
        };
        summary = holdSummary;
      } else {
        extensionGranted = true;
        nextState = {
          ...nextState,
          loans: (nextState.loans ?? []).map((l) =>
            l.id === targetLoan.id
              ? {
                  ...l,
                  extensionUsed: true,
                  extensionGraceUntilYear: nextState.year + 1,
                  monthsExtended: (l.monthsExtended ?? 0) + 2,
                  dueYear: (l.dueYear ?? nextState.year) + 1,
                  demandDeadlineYear: Math.max(l.demandDeadlineYear ?? nextState.year, nextState.year) + 1,
                }
              : l
          ),
          phoneCallLog: appendCallLog(
            nextState,
            target.name,
            session.phoneNumber ?? '390 4400',
            session.callDirection ?? 'incoming',
            `Bank Call Outcome: Grace Extension (1 Cycle) on ${targetLoan.label}`,
            false,
            session.contactId
          ),
          chronicleArticles: [
            makeCallChronicle(
              nextState.year,
              'economy',
              'CREDIT EXTENSION',
              `${playerDisplay} Secures Bank Grace Extension on ${formatMoney(targetLoan.balance)} Debt`,
              `National Commercial Bank agreed to pause Demand/Summons progression on "${targetLoan.label}" for one cycle.`
            ),
            ...(nextState.chronicleArticles ?? []),
          ].slice(0, 60),
          logs: [
            makeLog(
              nextState.age,
              nextState.year,
              'finance',
              `Payment Extension Granted (${targetLoan.label})`,
              `${target.name} granted ${playerDisplay} a grace period delaying collections by 1 cycle.`
            ),
            ...nextState.logs,
          ].slice(0, 80),
        };
        summary = `Grace extension granted on "${targetLoan.label}" — collections paused for 1 cycle.`;
      }
    } else if (targetLoan) {
      extensionGranted = true;
      nextState = {
        ...nextState,
        loans: (nextState.loans ?? []).map((l) =>
          l.id === targetLoan.id
            ? {
                ...l,
                extensionUsed: true,
                dueYear: (l.dueYear ?? nextState.year) + 1,
              }
            : l
        ),
        logs: [
          makeLog(
            nextState.age,
            nextState.year,
            'finance',
            `Payment Extension Granted (${targetLoan.label})`,
            `${target.name} granted ${playerDisplay} a 1-year grace period.`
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
  return { state: nextState, summary, extensionGranted, seizureHeldOff };
}

function handleFuriousDebtCallWalkout(
  state: GameState,
  session: DialogueSession,
  target: ResolvedTargetInfo
): { state: GameState; summary: string; pendingSheriffSeizure: boolean } {
  const playerDisplay = formatPlayerDisplayName(state);
  const loan = getActiveLoanForSession(state, session);
  let nextState = { ...state };
  let pendingSheriffSeizure = false;

  if (!loan || loan.type === 'student' || loan.interestRate <= 0) {
    return {
      state: nextState,
      summary: `${target.name} hung up furious!`,
      pendingSheriffSeizure: false,
    };
  }

  if (target.kind === 'bank') {
    const curStage = loan.collectionStage ?? 'called';
    let escalatedStageLabel = 'Demand Warning Logged';
    let nextCredit = clamp((nextState.creditScore ?? 650) - 18, 300, 850);

    if (curStage === 'none' || (curStage === 'called' && !loan.demandNoticeSent)) {
      escalatedStageLabel = 'Letter of Demand Issued';
      const msg = `Final Letter of Demand on "${loan.label}" (${formatMoney(loan.balance)}) after collections call broke down. Settle or arrange payment before High Court Summons.`;
      nextState = {
        ...nextState,
        creditScore: nextCredit,
        loans: (nextState.loans ?? []).map((l) =>
          l.id === loan.id
            ? {
                ...l,
                collectionStage: 'demand_sent',
                demandNoticeSent: true,
                delinquencyStage: 'letter_of_demand',
                demandDeadlineYear: nextState.year + 1,
                extensionGraceUntilYear: undefined,
              }
            : l
        ),
        grievances: [
          makeDemandNoticeGrievance(
            loan.id,
            `URGENT: Letter of Demand (${formatMoney(loan.balance)})`,
            msg,
            loan.balance,
            nextState.year
          ),
          ...nextState.grievances,
        ].slice(0, 40),
        chronicleArticles: [
          makeCallChronicle(
            nextState.year,
            'economy',
            'LEGAL NOTICE',
            `Bank Issues Letter of Demand After ${playerDisplay} Hangs Up Furious`,
            msg
          ),
          ...(nextState.chronicleArticles ?? []),
        ].slice(0, 60),
      };
    } else if (!loan.courtSummonsIssued) {
      escalatedStageLabel = 'High Court Summons Issued';
      nextCredit = clamp((nextState.creditScore ?? 650) - 25, 300, 850);
      nextState = {
        ...nextState,
        creditScore: nextCredit,
        loans: (nextState.loans ?? []).map((l) =>
          l.id === loan.id
            ? {
                ...l,
                collectionStage: 'summons_issued',
                demandNoticeSent: true,
                courtSummonsIssued: true,
                delinquencyStage: 'court_summons',
                extensionGraceUntilYear: undefined,
              }
            : l
        ),
        chronicleArticles: [
          makeCallChronicle(
            nextState.year,
            'scandal',
            'HIGH COURT SUMMONS',
            `Bank Files Court Summons Against ${playerDisplay} (${formatMoney(loan.balance)})`,
            `Following a hostile collections call breakdown, National Commercial Bank escalated "${loan.label}" to High Court Summons.`
          ),
          ...(nextState.chronicleArticles ?? []),
        ].slice(0, 60),
      };
    }

    nextState = {
      ...nextState,
      phoneCallLog: appendCallLog(
        nextState,
        target.name,
        session.phoneNumber ?? '390 4400',
        session.callDirection ?? 'incoming',
        `Bank Call Outcome: Refused & Hung Up — ${escalatedStageLabel} (${formatMoney(loan.balance)})`,
        true,
        session.contactId
      ),
      logs: [
        makeLog(
          nextState.age,
          nextState.year,
          'scandal',
          `Collections Escalated: ${escalatedStageLabel}`,
          `${target.name} hung up furious on "${loan.label}" (${formatMoney(loan.balance)}).`
        ),
        ...nextState.logs,
      ].slice(0, 80),
    };

    return {
      state: nextState,
      summary: `${target.name} hung up furious! Collections advanced: ${escalatedStageLabel}.`,
      pendingSheriffSeizure: false,
    };
  }

  // Deputy Sheriff Furious / Hung Up
  const canSeizeNow =
    nextState.bankBalance >= DORMANT_JUDGMENT_CASH_THRESHOLD ||
    hasSeizableAssets(nextState);
  pendingSheriffSeizure = canSeizeNow;

  nextState = {
    ...nextState,
    creditScore: clamp((nextState.creditScore ?? 650) - 20, 300, 850),
    loans: (nextState.loans ?? []).map((l) =>
      l.id === loan.id
        ? {
            ...l,
            seizureHoldUntilYear: undefined,
            courtOrderActive: true,
          }
        : l
    ),
    phoneCallLog: appendCallLog(
      nextState,
      target.name,
      session.phoneNumber ?? '391 7740',
      session.callDirection ?? 'incoming',
      canSeizeNow
        ? `Sheriff Call Outcome: Refused & Hung Up — Immediate Seizure (${formatMoney(loan.balance)})`
        : `Sheriff Call Outcome: Refused & Hung Up — Dormant Writ Watch (${formatMoney(loan.balance)})`,
      true,
      session.contactId
    ),
    chronicleArticles: [
      makeCallChronicle(
        nextState.year,
        'scandal',
        'SHERIFF ENFORCEMENT',
        `Deputy Sheriff Dispatches Writ After Furious Call With ${playerDisplay}`,
        canSeizeNow
          ? `After talks collapsed, Deputy Sheriff Mpho dispatched immediate execution against "${loan.label}" (${formatMoney(loan.balance)}).`
          : `Deputy Sheriff logged a hostile breakdown on "${loan.label}" (${formatMoney(loan.balance)}); account stays under dormant judgment watch (< P10,000 & assetless).`
      ),
      ...(nextState.chronicleArticles ?? []),
    ].slice(0, 60),
    logs: [
      makeLog(
        nextState.age,
        nextState.year,
        'scandal',
        canSeizeNow ? 'SHERIFF DISPATCHED: Immediate Seizure' : 'Sheriff Call Hung Up (Dormant Watch)',
        canSeizeNow
          ? `Deputy Sheriff hung up furious and dispatched execution on "${loan.label}".`
          : `Deputy Sheriff hung up furious; cash is below P10,000 with no seizable assets (dormant judgment active).`
      ),
      ...nextState.logs,
    ].slice(0, 80),
  };

  return {
    state: nextState,
    summary: canSeizeNow
      ? `${target.name} hung up furious! Asset Seizure executes when call ends.`
      : `${target.name} hung up furious! Judgment remains on dormant watch until cash passes P10,000 or assets are acquired.`,
    pendingSheriffSeizure,
  };
}

export function advanceDialogueTurn(
  state: GameState,
  choiceId: string,
  rng: DialogueRng = Math.random
): GameState {
  if (state.activeModal.type !== 'dialogue') return state;
  const session = state.activeModal.session;
  if (session.outcome === 'walked_out' || session.outcome === 'ended') {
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
  const activeLoan = getActiveLoanForSession(state, session);

  let nextState = { ...state };
  let nextScore = session.moodScore;
  let nextPatience = session.patience;
  let nextInsultCount = session.insultCount;
  let nextGoalCompleted = Boolean(session.goalCompleted);
  let nextContinuingAfterGoal = Boolean(session.continuingAfterGoal);
  let nextOutcome: DialogueSession['outcome'] = 'ongoing';
  let nextPoolKey = 'reply_small_talk';
  let outcomeSummary = session.outcomeSummary;
  let extensionGranted = session.extensionGranted;
  let seizureHeldOff = session.seizureHeldOff;
  let partialPaidTotal = session.partialPaidTotal ?? 0;
  let nextAmountOwed = session.amountOwed ?? (activeLoan ? Math.round(activeLoan.balance) : 0);
  let pendingSheriffSeizureOnClose = Boolean(session.pendingSheriffSeizureOnClose);

  // Track category repetition & patience
  const catCount = (session.categoryUsageCount?.[choice.category] ?? 0) + 1;
  const nextCategoryCounts = {
    ...(session.categoryUsageCount ?? {}),
    [choice.category]: catCount,
  };
  const isSpammingSameCategory =
    choice.category !== 'deal' &&
    choice.category !== 'trash_talk' &&
    ((session.lastCategory === choice.category && catCount >= 2) || catCount >= 3);

  let customReplyText: string | null = null;
  let repeatedWarningTriggered = false;

  if (isSpammingSameCategory) {
    nextPatience = clamp(nextPatience - 26);
    nextScore = clamp(nextScore - 8);
    nextPoolKey = 'reply_repeat_warn';
    repeatedWarningTriggered = true;
  }

  // Handle Bank/Sheriff partial & full payments cleanly before regular tone branches
  if (
    !repeatedWarningTriggered &&
    (target.kind === 'bank' || target.kind === 'sheriff') &&
    (choice.dealKind === 'pay_full' || choice.dealKind === 'pay_partial') &&
    activeLoan
  ) {
    const payAmt = Math.min(
      Math.max(0, Math.floor(nextState.bankBalance)),
      choice.cost ?? Math.round(activeLoan.balance)
    );
    if (payAmt > 0) {
      const paidRes = paySpecificLoan(nextState, activeLoan.id, payAmt);
      nextState = paidRes.state;
      const actualPaid = Math.round(paidRes.paid);
      partialPaidTotal += actualPaid;
      const updatedLoan = getActiveLoans(nextState).find((l) => l.id === activeLoan.id);
      const remaining = updatedLoan ? Math.round(updatedLoan.balance) : 0;
      nextAmountOwed = remaining;

      if (remaining <= 0) {
        // Settled in full / Warrant settled
        nextScore = Math.max(92, nextScore + 35);
        nextPatience = clamp(nextPatience + 25);
        nextGoalCompleted = true;
        nextOutcome = 'agreed';
        seizureHeldOff = true;
        extensionGranted = true;
        nextState = {
          ...nextState,
          creditScore: clamp((nextState.creditScore ?? 650) + (target.kind === 'sheriff' ? 18 : 14), 300, 850),
          phoneCallLog: appendCallLog(
            nextState,
            target.name,
            session.phoneNumber ?? (target.kind === 'sheriff' ? '391 7740' : '390 4400'),
            session.callDirection ?? 'incoming',
            target.kind === 'sheriff'
              ? `Sheriff Call Outcome: Warrant Settled (${formatMoney(actualPaid)})`
              : `Bank Call Outcome: Paid in Full (${formatMoney(actualPaid)})`,
            false,
            session.contactId
          ),
          chronicleArticles: [
            makeCallChronicle(
              nextState.year,
              'economy',
              target.kind === 'sheriff' ? 'WARRANT SETTLED' : 'DEBT CLEARED',
              `${playerDisplay} Clears ${formatMoney(actualPaid)} ${target.kind === 'sheriff' ? 'Judgment Warrant' : 'Bank Debt'}`,
              `On a live phone call with ${target.name}, ${playerDisplay} paid ${formatMoney(actualPaid)} to settle "${activeLoan.label}" completely.`
            ),
            ...(nextState.chronicleArticles ?? []),
          ].slice(0, 60),
        };
        outcomeSummary =
          target.kind === 'sheriff'
            ? `Warrant settled! Paid ${formatMoney(actualPaid)} in full on "${activeLoan.label}".`
            : `Account cleared! Paid ${formatMoney(actualPaid)} in full on "${activeLoan.label}".`;
        nextPoolKey = 'end_agreed';
      } else {
        // Partial payment accepted -> pause next stage / seizure hold if meaningful
        const meaningful = actualPaid >= Math.max(500, Math.round(activeLoan.balance * 0.1));
        nextScore = clamp(nextScore + (meaningful ? 24 : 14));
        nextPatience = clamp(nextPatience + 20);
        if (meaningful) {
          if (target.kind === 'sheriff') {
            seizureHeldOff = true;
            nextState = {
              ...nextState,
              loans: (nextState.loans ?? []).map((l) =>
                l.id === activeLoan.id
                  ? {
                      ...l,
                      seizureHoldUntilYear: nextState.year + 1,
                      seizureHoldCount: (l.seizureHoldCount ?? 0) + 1,
                      courtExtensionDeadlineYear: Math.max(l.courtExtensionDeadlineYear ?? nextState.year, nextState.year) + 1,
                    }
                  : l
              ),
            };
          } else {
            extensionGranted = true;
            nextState = {
              ...nextState,
              loans: (nextState.loans ?? []).map((l) =>
                l.id === activeLoan.id
                  ? {
                      ...l,
                      extensionUsed: true,
                      extensionGraceUntilYear: nextState.year + 1,
                      monthsExtended: (l.monthsExtended ?? 0) + 2,
                      demandDeadlineYear: Math.max(l.demandDeadlineYear ?? nextState.year, nextState.year) + 1,
                    }
                  : l
              ),
            };
          }
          nextGoalCompleted = true;
          nextOutcome = 'agreed';
        }
        nextState = {
          ...nextState,
          creditScore: clamp((nextState.creditScore ?? 650) + 6, 300, 850),
          phoneCallLog: appendCallLog(
            nextState,
            target.name,
            session.phoneNumber ?? (target.kind === 'sheriff' ? '391 7740' : '390 4400'),
            session.callDirection ?? 'incoming',
            `${target.kind === 'sheriff' ? 'Sheriff' : 'Bank'} Call Outcome: Partial Payment ${formatMoney(actualPaid)} (${formatMoney(remaining)} left)`,
            false,
            session.contactId
          ),
          chronicleArticles: [
            makeCallChronicle(
              nextState.year,
              'economy',
              'PARTIAL SETTLEMENT',
              `${playerDisplay} Wires ${formatMoney(actualPaid)} Partial Payment Toward ${activeLoan.label}`,
              `Creditors credited ${formatMoney(actualPaid)} via Bank Statement, bringing "${activeLoan.label}" down to ${formatMoney(remaining)}.`
            ),
            ...(nextState.chronicleArticles ?? []),
          ].slice(0, 60),
        };
        outcomeSummary = `Partial payment ${formatMoney(actualPaid)} accepted! Remaining balance: ${formatMoney(remaining)}.`;
        nextPoolKey = 'reply_partial_deal';
        const pickedCustom = pickUnusedPoolLine(
          nextState,
          session,
          'reply_partial_deal',
          {
            player: playerDisplay,
            ward: nextState.homeWard,
            paid: formatMoney(actualPaid),
            remaining: formatMoney(remaining),
            loan: activeLoan.label,
          },
          rng
        );
        nextState.spokenDialogueHistory = pickedCustom.spokenDialogueHistory;
        customReplyText = pickedCustom.text;
      }
    }
  } else if (!repeatedWarningTriggered) {
    // Standard category-driven resolution
    switch (choice.category) {
      case 'small_talk': {
        const delta = target.kind === 'sheriff' || target.kind === 'bank' ? 6 : 10 + (target.isAlly ? 2 : 0);
        nextScore = clamp(nextScore + delta);
        nextPatience = clamp(nextPatience + 5);
        nextPoolKey = 'reply_small_talk';
        nextState = {
          ...nextState,
          ...updateNpcById(nextState, target.id, (n) => ({
            ...n,
            trust: clamp(n.trust + 2),
          })),
        };
        break;
      }
      case 'compliment': {
        const delta = session.activeTopic === 'romance' ? 14 : 11;
        nextScore = clamp(nextScore + delta);
        nextPatience = clamp(nextPatience + 5);
        nextPoolKey = 'reply_compliment';
        nextState = {
          ...nextState,
          ...updateNpcById(nextState, target.id, (n) => ({
            ...n,
            trust: clamp(n.trust + 2),
            affection: clamp(n.affection + (session.activeTopic === 'romance' ? 5 : 2)),
          })),
        };
        break;
      }
      case 'gossip': {
        if (target.kind === 'bank' || target.kind === 'sheriff' || target.kind === 'police') {
          nextScore = clamp(nextScore - 2);
          nextPatience = clamp(nextPatience - 6);
          nextPoolKey = 'reply_gossip_guarded';
        } else {
          nextScore = clamp(nextScore + 8);
          nextPatience = clamp(nextPatience + 3);
          nextPoolKey = 'reply_gossip';
        }
        break;
      }
      case 'apologize': {
        const delta =
          session.goal === 'settle_dispute' || target.kind === 'bank' || target.kind === 'sheriff'
            ? 17
            : 14;
        nextScore = clamp(nextScore + delta);
        nextPatience = clamp(nextPatience + 12);
        nextPoolKey = 'reply_apologize';
        nextState = {
          ...nextState,
          ...updateNpcById(nextState, target.id, (n) => ({
            ...n,
            trust: clamp(n.trust + 4),
            affection: clamp(n.affection + 3),
          })),
        };
        break;
      }
      case 'explain': {
        nextScore = clamp(nextScore + 14);
        nextPatience = clamp(nextPatience + 8);
        nextPoolKey = target.kind === 'sheriff' ? 'reply_explain_sheriff' : 'reply_explain_bank';
        break;
      }
      case 'vent': {
        nextScore = clamp(nextScore + (target.kind === 'sheriff' ? 5 : 8));
        nextPatience = clamp(nextPatience + 3);
        nextPoolKey = 'reply_vent';
        break;
      }
      case 'joke': {
        if (
          (target.kind === 'bank' || target.kind === 'sheriff' || target.kind === 'police') &&
          nextScore < 48
        ) {
          nextScore = clamp(nextScore - 7);
          nextPatience = clamp(nextPatience - 10);
          nextPoolKey = 'reply_joke_stiff';
        } else {
          nextScore = clamp(nextScore + 10);
          nextPatience = clamp(nextPatience + 4);
          nextPoolKey = 'reply_joke_warm';
        }
        break;
      }
      case 'question': {
        nextScore = clamp(nextScore + 4);
        nextPoolKey =
          target.kind === 'bank' || target.kind === 'sheriff' || session.activeTopic === 'money'
            ? 'reply_question_debt'
            : 'reply_question';
        break;
      }
      case 'stall': {
        if (
          (target.kind === 'sheriff' && session.seizureHeldOff) ||
          (target.kind === 'bank' && session.extensionGranted) ||
          nextPatience < 35
        ) {
          nextPatience = clamp(nextPatience - 25);
          nextScore = clamp(nextScore - 10);
          nextPoolKey = 'reply_stall_pushback';
        } else {
          const rankBoost = hasSeniorRank ? 10 : 0;
          const threshold = target.kind === 'sheriff' ? 52 : 48;
          if (nextScore + rankBoost >= threshold) {
            nextScore = Math.max(76, nextScore + 18);
            nextPoolKey = 'reply_stall_ok';
            if (!nextGoalCompleted) {
              nextGoalCompleted = true;
              nextOutcome = 'agreed';
              const exec = executeGoalSuccess(nextState, session, target, choice.tone, rng);
              nextState = exec.state;
              outcomeSummary = exec.summary;
              extensionGranted = exec.extensionGranted ?? extensionGranted;
              seizureHeldOff = exec.seizureHeldOff ?? seizureHeldOff;
            }
          } else {
            nextPatience = clamp(nextPatience - 10);
            nextScore = clamp(nextScore + 4);
            nextPoolKey = 'reply_stall_pushback';
          }
        }
        break;
      }
      case 'negotiate': {
        const rankBoost = hasSeniorRank ? 12 : 0;
        const infBoost = Math.round(nextState.influence * 0.12);
        const defaultBlocked =
          session.goal === 'ask_loan' &&
          hasDefaultHistoryWithLender(nextState, target.id, target.name);
        const threshold =
          session.goal === 'chat'
            ? 52
            : session.goal === 'give_orders'
            ? 45
            : session.goal === 'settle_dispute'
            ? 48
            : session.goal === 'confront_manager'
            ? 54
            : target.kind === 'sheriff'
            ? 56
            : target.kind === 'bank'
            ? 52
            : 58;

        if (!nextGoalCompleted && !defaultBlocked && nextScore + rankBoost + infBoost >= threshold) {
          nextScore = Math.max(88, nextScore + 22);
          nextGoalCompleted = true;
          nextOutcome = 'agreed';
          nextPoolKey = 'end_agreed';
          const exec = executeGoalSuccess(nextState, session, target, choice.tone, rng);
          nextState = exec.state;
          outcomeSummary = exec.summary;
          extensionGranted = exec.extensionGranted ?? extensionGranted;
          seizureHeldOff = exec.seizureHeldOff ?? seizureHeldOff;
        } else {
          nextScore = clamp(nextScore + (defaultBlocked ? -6 : 7));
          nextPoolKey = nextGoalCompleted ? 'reply_persuade_warm' : 'reply_persuade_reject';
        }
        break;
      }
      case 'deal': {
        if (choice.dealKind === 'bribe') {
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
              nextPatience = clamp(nextPatience - 20);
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
              nextPoolKey = 'reply_bribe_accept';
              nextState = {
                ...nextState,
                crimeHeat: clamp(nextState.crimeHeat + 3),
              };
              if (!nextGoalCompleted) {
                nextGoalCompleted = true;
                nextOutcome = 'agreed';
                const exec = executeGoalSuccess(nextState, session, target, choice.tone, rng);
                nextState = exec.state;
                outcomeSummary = exec.summary;
                extensionGranted = exec.extensionGranted ?? extensionGranted;
                seizureHeldOff = exec.seizureHeldOff ?? seizureHeldOff;
              }
            }
          }
        } else {
          // Friendly non-bribe deal (e.g. lunch/tea)
          nextScore = clamp(nextScore + 11);
          nextPatience = clamp(nextPatience + 8);
          nextPoolKey = 'reply_compliment';
        }
        break;
      }
      case 'rank': {
        if (hasSeniorRank || session.goal === 'confront_manager' || session.goal === 'give_orders') {
          nextScore = clamp(nextScore + (target.kind === 'sheriff' || target.kind === 'bank' ? 10 : 16));
          if (
            !nextGoalCompleted &&
            (session.goal === 'confront_manager' ||
              session.goal === 'give_orders' ||
              nextScore >= 68)
          ) {
            nextScore = Math.max(88, nextScore);
            nextGoalCompleted = true;
            nextOutcome = 'agreed';
            nextPoolKey = 'end_agreed';
            const exec = executeGoalSuccess(nextState, session, target, choice.tone, rng);
            nextState = exec.state;
            outcomeSummary = exec.summary;
            extensionGranted = exec.extensionGranted ?? extensionGranted;
            seizureHeldOff = exec.seizureHeldOff ?? seizureHeldOff;
          } else {
            nextPoolKey = 'reply_rank_work';
          }
        } else {
          nextScore = clamp(nextScore - 9);
          nextPatience = clamp(nextPatience - 10);
          nextPoolKey = 'reply_rank_fail';
        }
        break;
      }
      case 'confront': {
        if (session.goal === 'confront_manager') {
          nextScore = clamp(nextScore + 14);
          if (!nextGoalCompleted && nextScore >= 52) {
            nextGoalCompleted = true;
            nextOutcome = 'agreed';
            nextPoolKey = 'end_agreed';
            const exec = executeGoalSuccess(nextState, session, target, choice.tone, rng);
            nextState = exec.state;
            outcomeSummary = exec.summary;
          } else {
            nextPoolKey = 'reply_confront_react';
          }
        } else {
          nextScore = clamp(nextScore - 7);
          nextPatience = clamp(nextPatience - 8);
          nextPoolKey = 'reply_confront_react';
        }
        break;
      }
      case 'trash_talk': {
        nextInsultCount += 1;
        const drop = nextInsultCount === 1 ? 18 : 28;
        nextScore = clamp(nextScore - drop);
        if (nextInsultCount === 1 && session.moodScore > 12 && nextScore <= 12) {
          // Give one stern warning before hanging up on the very first insult
          nextScore = 14;
        }
        nextPatience = clamp(nextPatience - (nextInsultCount === 1 ? 26 : 36));
        if (target.kind === 'bank') {
          nextState = {
            ...nextState,
            creditScore: clamp((nextState.creditScore ?? 650) - 10, 300, 850),
            stats: {
              ...nextState.stats,
              approval: clamp(nextState.stats.approval - 2),
            },
          };
        } else {
          nextState = {
            ...nextState,
            ...updateNpcById(nextState, target.id, (n) => ({
              ...n,
              trust: clamp(n.trust - 12),
              affection: clamp(n.affection - 10),
            })),
          };
        }
        nextPoolKey = 'reply_insult_react';
        break;
      }
    }
  }

  // Check if patience exhaustion pushes mood to Furious
  if (nextPatience <= 0 && nextScore > 12) {
    nextScore = clamp(nextScore - 18);
  }

  // Check Furious / Walked Out threshold
  if (nextScore <= 12 || (choice.category === 'trash_talk' && nextInsultCount >= 2 && nextScore <= 20)) {
    nextScore = Math.min(12, nextScore);
    nextOutcome = 'walked_out';
    nextPoolKey = 'end_walked_out';

    if (target.kind === 'bank' || target.kind === 'sheriff') {
      const debtRes = handleFuriousDebtCallWalkout(nextState, session, target);
      nextState = debtRes.state;
      outcomeSummary = debtRes.summary;
      pendingSheriffSeizureOnClose = debtRes.pendingSheriffSeizure;
    } else {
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
    }
  }

  const nextMood = scoreToDialogueMood(nextScore);
  let replyLineId = `rep_${session.turn}`;
  let replyText = customReplyText;

  if (!replyText) {
    const picked = pickUnusedPoolLine(
      nextState,
      session,
      nextPoolKey,
      {
        player: playerDisplay,
        ward: nextState.homeWard,
        amount: formatMoney(nextAmountOwed || session.requestedAmount || 5000),
        loan: activeLoan?.label ?? 'your loan',
      },
      rng
    );
    nextState.spokenDialogueHistory = picked.spokenDialogueHistory;
    replyText = picked.text;
    replyLineId = picked.lineId;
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

  // Cyber harassment warning if repeated insults on phone/whatsapp (non-bank/sheriff/police)
  if (
    nextOutcome === 'walked_out' &&
    (session.channel === 'phone' || session.channel === 'whatsapp') &&
    target.kind !== 'bank' &&
    target.kind !== 'sheriff' &&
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

  const nextUsedChoiceIds = [...(session.usedChoiceIds ?? []), choice.id];
  const nextUsedNpcLineIds = [...(session.usedNpcLineIds ?? []), replyLineId];

  const nextSession: DialogueSession = {
    ...session,
    mood: nextMood,
    moodScore: nextScore,
    patience: nextPatience,
    turn: session.turn + 1,
    insultCount: nextInsultCount,
    goalCompleted: nextGoalCompleted,
    continuingAfterGoal: nextContinuingAfterGoal,
    outcome: nextOutcome,
    outcomeSummary,
    npcLine: replyText,
    extensionGranted,
    seizureHeldOff,
    partialPaidTotal,
    amountOwed: nextAmountOwed,
    pendingSheriffSeizureOnClose,
    usedChoiceIds: nextUsedChoiceIds,
    usedNpcLineIds: nextUsedNpcLineIds,
    categoryUsageCount: nextCategoryCounts,
    lastCategory: choice.category,
    history: [
      ...session.history,
      {
        id: `msg_p_${session.turn}_${Math.random().toString(36).slice(2, 6)}`,
        speaker: 'player',
        text: choice.label,
        tone: choice.tone,
        category: choice.category,
        topic: session.activeTopic,
      },
      {
        id: `msg_n_${session.turn}_${Math.random().toString(36).slice(2, 6)}`,
        speaker: 'npc',
        text: replyText,
        moodAfter: nextMood,
      },
    ],
    choices: [],
  };

  nextSession.choices =
    nextOutcome === 'walked_out'
      ? []
      : buildChoicesForTurn(nextState, nextSession, target);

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
  let nextState: GameState = { ...state, activeModal: { type: 'none' } };

  // Log debt call wrap-up to Phone Call Log if player wraps up without already recording a specific deal/escalation
  if (
    (session.targetKind === 'bank' || session.targetKind === 'sheriff') &&
    session.outcome !== 'walked_out' &&
    !session.extensionGranted &&
    !session.seizureHeldOff &&
    (session.partialPaidTotal ?? 0) === 0
  ) {
    const label =
      session.targetKind === 'sheriff'
        ? `Sheriff Call Ended (${formatMoney(session.amountOwed ?? 0)} owed — ${session.mood})`
        : `Bank Call Ended (${formatMoney(session.amountOwed ?? 0)} owed — ${session.mood})`;
    nextState = {
      ...nextState,
      phoneCallLog: appendCallLog(
        nextState,
        session.targetName,
        session.phoneNumber ?? (session.targetKind === 'sheriff' ? '391 7740' : '390 4400'),
        session.callDirection ?? 'incoming',
        label,
        session.mood === 'Angry' || session.mood === 'Furious',
        session.contactId
      ),
    };
  }

  // Trigger immediate Asset Seizure popup if Sheriff hung up furious and player has > P10k or assets
  if (
    session.targetKind === 'sheriff' &&
    session.outcome === 'walked_out' &&
    session.pendingSheriffSeizureOnClose &&
    session.loanId
  ) {
    return executeDeputySheriffSeizure(nextState, session.loanId);
  }

  // Escalate to Police Cyber Summons if player harassed someone over phone/whatsapp until they walked out
  if (
    session.outcome === 'walked_out' &&
    session.insultCount >= 1 &&
    (session.channel === 'phone' || session.channel === 'whatsapp') &&
    session.targetKind !== 'bank' &&
    session.targetKind !== 'sheriff' &&
    session.targetKind !== 'police'
  ) {
    return buildCyberHarassmentSummonsState(nextState, {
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
    });
  }

  return nextState;
}
