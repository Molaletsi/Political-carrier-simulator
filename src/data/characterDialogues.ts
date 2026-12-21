import type { AllyWealthTier, GameState } from '../types/game';

export type CharacterKind = 'judge' | 'sheriff' | 'rival' | 'worker' | 'ally';

export type JudgeSituation =
  | 'luxury_debtor'
  | 'repeat_defaulter'
  | 'overdue_bank_loan'
  | 'ally_suing_you'
  | 'payment_extension_granted';

export type SheriffSituation =
  | 'seizing_house'
  | 'seizing_car'
  | 'seizing_company_or_club'
  | 'dormant_judgment_execution';

export type RivalSituation =
  | 'leading_pct'
  | 'trailing_pct'
  | 'close_race'
  | 'election_win'
  | 'election_loss';

export type WorkerSituation =
  | 'water_borehole'
  | 'road_needs'
  | 'clinic_school'
  | 'praised_leadership';

export type AllySituation =
  | 'friendly_reminder'
  | 'angry_call'
  | 'threatening_text'
  | 'taking_to_court'
  | 'relieved_repayment';

export type DialogueSituation =
  | JudgeSituation
  | SheriffSituation
  | RivalSituation
  | WorkerSituation
  | AllySituation;

export interface DialogueLine {
  id: string;
  text: string;
}

const makeLines = (prefix: string, texts: string[]): DialogueLine[] =>
  texts.map((text, idx) => ({ id: `${prefix}_${idx + 1}`, text }));

export const CHARACTER_DIALOGUE_POOLS: Record<
  CharacterKind,
  Record<string, DialogueLine[]>
> = {
  judge: {
    luxury_debtor: makeLines('jdg_lux', [
      'You live a luxurious life while you owe someone. The bench is impressed—now pay up.',
      'Interesting strategy: imported SUV in the driveway, empty envelope in the courtroom.',
      'I see your Gala photos made the papers. Unfortunately, your creditors also read the papers.',
      'Champagne taste on an unpaid court order does not constitute a legal defense, Counsel.',
      'The court admires your villa’s square footage. The Deputy Sheriff admires it even more.',
      'You have two cars and zero receipts. Let us balance that equation today.',
      'Your watch could settle the court filing fee and still buy lunch for the clerk.',
      'Lifestyle inflation is not force majeure. Settle the debt before I gavel again.',
      'Nice suit. Was it financed by the very creditor standing at Exhibit A?',
      'High living with unpaid judgments is a bold hobby. My pen is hovering over the writ.',
      'In this court, marble floors at home do not soften a default on paper.',
      'The bench has seen creative excuses, but "I needed the pool heated first" is new.',
    ]),
    repeat_defaulter: makeLines('jdg_rep', [
      'Welcome back. Should we reserve this chair with your name engraved on it?',
      'Third appearance, same file, same empty promises. This bench remembers faces.',
      'You treat court summonses like birthday invitations—late, optional, and ignored.',
      'At this point, the bailiff knows your middle name and your coffee order.',
      'My calendar has more dates with you than with my own accountant.',
      'Another "final chance"? We are running out of synonyms for final in this courtroom.',
      'Defaulting once is misfortune. Defaulting repeatedly is a business model I will end.',
      'Even the court stenographer sighed when your name appeared on the docket.',
      'You promised payment last year, the year before, and possibly in a past cabinet.',
      'Let us skip the dramatic apology and jump straight to the execution order.',
      'Your credit history reads like a tragedy in four consecutive volumes.',
      'If excuses were legal tender, you would be the richest citizen in Gaborone.',
    ]),
    overdue_bank_loan: makeLines('jdg_bnk', [
      'The bank says you borrowed Pula politely and repaid them with complete silence.',
      'Contracts are two-way streets. You drove down the borrowing lane and abandoned the car.',
      'Interest waited patiently for you. Unfortunately, the magistrate is less patient.',
      'A bank loan is not a retirement gift from the commercial sector.',
      'The teller remembers your smile on loan day. They would like to see it on payday.',
      'Unpaid bank arrears accrue two things: interest and my undivided attention.',
      'You signed the dotted line in clear ink. Now the judgment is typed in clear ink.',
      'Silence in response to a Letter of Demand rarely clears a balance.',
      'The ledger does not accept charisma as collateral. Pay, arrange a plan, or face execution.',
      'Your file smells like fresh bank paper and missed deadlines.',
      'This court is not a restructuring buffet. Pick a payment option that actually pays.',
      'Even generous grace periods eventually expire—and today is expiration day.',
    ]),
    ally_suing_you: makeLines('jdg_ally', [
      'Even your own ally got tired of hearing "next month, my friend." Pay up.',
      'Friendship ends exactly where a bounced repayment begins. Look at your former ally.',
      'When a loyal supporter hires a lawyer to talk to you, the tea has definitely cooled.',
      'The claimant stood by you at rallies and got rewarded with an overdue IOU.',
      'Trust is priceless until you borrow Pula on it and forget the due date.',
      'Your ally brought screenshots of your messages. Would you like them read aloud?',
      'A personal loan between friends turns into a courtroom drama remarkably fast.',
      'I rarely see a plaintiff look this betrayed—and I hear divorces on Thursdays.',
      'You borrowed from your inner circle and left them waiting outside the circle.',
      'The law treats unpaid ally debts the same as bank debts: due in full.',
      'Maybe next time borrow an umbrella instead of Pula you will not return.',
      'Your friend lent you cash out of faith. Now they are collecting out of statute.',
    ]),
    payment_extension_granted: makeLines('jdg_ext', [
      'Very well—one final extension. Do not make me regret having a soft gavel.',
      'I am granting a strict payment plan. Frame the deadline on your fridge.',
      'One year of breathing room. Use it to earn Pula, not excuses.',
      'Extension approved. Miss it by a single turn and the Deputy Sheriff drives over.',
      'Consider this judicial mercy with a stopwatch attached.',
      'You get a calendar reprieve—not amnesia. Next year, bring receipts.',
      'Fine. A structured deadline beats a dramatic auction, for now.',
      'My clerk is circling your deadline in thick red marker. Do not test that marker.',
      'Pay on schedule and we never meet again. That benefits both of us.',
      'Granted. Show the court that your promise weighs more than the paper it sits on.',
      'One extra cycle on the clock. Please spend it wisely—or spend it repaying.',
      'The bench believes in second chances. Third chances are called sheriff seizures.',
    ]),
  },

  sheriff: {
    seizing_house: makeLines('shf_hse', [
      'Nice house, nice driveway... I will be taking the keys to help your memory.',
      'Lovely verandah. The auction crowd is going to fight over this view.',
      'Do not worry about the lawn—the new owner can water it after settlement.',
      'Big front door, bigger judgment order. Step aside while I paste the writ.',
      'I brought a fresh padlock and zero sympathy. Just following High Court orders.',
      'Your neighbors suddenly found a lot of reasons to sweep their driveways today.',
      'That chandelier really screams "I owed P100,000 three years ago."',
      'Property auctions move fast. Faster than your repayments, certainly.',
      'Keep the photo frames; the bricks belong to the creditor now.',
      'Nice tiles. Shame they are listed on page two of my execution schedule.',
      'I have seen mansions turn into memory faster than a cabinet reshuffle.',
      'Sign the handover sheet—my pen works better than a payment promise.',
    ]),
    seizing_car: makeLines('shf_car', [
      'Nice car, shiny rims... I will be taking the keys to help your memory.',
      'Tow truck is already reversing outside. Should I grab your sunglasses from the glovebox?',
      'Love the engine purr—sounds just like a debt being partially recovered.',
      'Leather seats feel amazing. Too bad the bank preferred regular installments.',
      'You can still wave at it from the combi stop next week.',
      'The odometer reads low, and the arrears read painfully high.',
      'Nice horn. Mind if I test it on the way to the auction yard?',
      'No hard feelings—the sedan is just relocating to someone who answers bank calls.',
      'Fuel tank is half full, just like my patience with overdue writs.',
      'I brought the flatbed so you would not have to drive it to the yard yourself.',
      'Fresh wax job! That will fetch an extra few thousand at Saturday’s auction.',
      'Hand over the spare fob too—bailiffs hate doing second trips.',
    ]),
    seizing_company_or_club: makeLines('shf_biz', [
      'We are taking the company seal, the trucks, and the coffee machine.',
      'Nice logo on the signboard. Mind if I slap an "Under Judicial Auction" sticker over it?',
      'Your football club’s trophies are great, though the judgment wants the club ledger.',
      'Do not worry about the boardroom table—I will be listing it by noon.',
      'Running a business empire while skipping court orders is bold choreography.',
      'Receivership looks surprisingly crisp in your office colors.',
      'The fans will miss you. The creditors are thrilled to finally meet you.',
      'I told the gate guard we are the new temporary management—very temporary.',
      'Equipment inventory is complete. That grader alone buys a big slice of peace.',
      'Even your mascot looks worried about this writ of execution.',
      'Nice trophy cabinet. Let us see what the auctioneer thinks of the valuation.',
      'Companies rise, empires shine, and unpaid court orders bring me right through reception.',
    ]),
    dormant_judgment_execution: makeLines('shf_drm', [
      'Remember that old judgment? Turns out it was only napping—and your new purchase woke it up.',
      'Surprise! That dormant court file had better memory than you did.',
      'The moment your ink dried on the new deed, my clipboard buzzed.',
      'Debt collectors never really leave; we just wait patiently for your comeback arc.',
      'Congratulations on the new asset! Unfortunately, it is already reserved for an old creditor.',
      'You thought that old court paper disappeared? It was simply aging like fine vinegar.',
      'I kept your file in the front drawer for this exact happy milestone.',
      'New purchase, old judgment. Let us introduce the two of them properly.',
      'Years passed, you got back on your feet, and my writ put its boots right back on.',
      'Glad to see business picking up again—the creditor sends their warmest regards.',
      'Dormant does not mean forgiven. It just means we waited until payday.',
      'Enjoyed the quiet years? Same here. Now let us finish this paperwork.',
    ]),
  },

  rival: {
    leading_pct: makeLines('riv_lead', [
      'Keep printing fliers, I hear your ward enjoys the paper.',
      'I would offer to share my podium, but I do not want to lose the momentum.',
      'Even your cousin asked me for a bumper sticker at the kgotla yesterday.',
      'Nice billboard! It makes my lead look even more dramatic in the polling chart.',
      'Do you need directions to second place, or are you already comfortable there?',
      'Keep practicing your concession speech—I can give you notes on the opening line.',
      'My rally had dancers, sound systems, and actual voters. How was your tent?',
      'Numbers do not lie, and right now they are practically singing my campaign jingle.',
      'If enthusiasm paid for votes, you would still be buying airtime.',
      'Tell your campaign manager the map is turning my color faster than expected.',
      'I brought a bigger megaphone today—mostly so you can hear the crowd from behind.',
      'Don’t worry, runner-up medals are very shiny this season.',
    ]),
    trailing_pct: makeLines('riv_trl', [
      'Enjoy the early poll bounce—elections are won at the ballot box, not in whispers.',
      'The crowd loves a comeback story, and I am just warming up my voice.',
      'Laugh all you want today. Wait until the rural wards report their numbers.',
      'Your lead is thinner than a borrowed manifesto. Watch closely.',
      'Polls are snapshots, not verdicts. My boots are still dusty on the trail.',
      'You peaked early—my team saved our best speeches for the final stretch.',
      'Keep smiling for the cameras while I shake every hand in the constituency.',
      'Being ahead on paper is easy. Holding a ward when the sun gets hot is harder.',
      'I have overturned bigger gaps than this before breakfast.',
      'Enjoy the view from the front—I am checking my mirrors less and accelerating more.',
      'Your margin looks cozy, right up until turnout wakes up.',
      'Save a chair for the recount; I intend to make it very interesting.',
    ]),
    close_race: makeLines('riv_cls', [
      'Neck and neck! One extra rally could tip this entire ward tonight.',
      'Do not blink—even a single undecided taxi rank decides this contest.',
      'Tight race! My campaign team is surviving purely on rooibos tea and hope.',
      'Every handshake counts now. I saw you sweating near the polling tent.',
      'We are separated by fewer votes than fit in one combi.',
      'Photo finish ahead! Hope your counting agents brought sharp eyes.',
      'This race is so close the pundits stopped pretending they know the winner.',
      'One sharp speech away from victory—may the better ward plan win.',
      'You brought the crowd, I brought the hustle. Let the ballot box settle it.',
      'We are both losing sleep over two percentage points. Respect.',
      'Razor-thin margin! Better double-check who actually showed up at the tent.',
      'If this gets any closer we will have to share the microphone.',
    ]),
    election_win: makeLines('riv_win', [
      'Congratulations on the victory—enjoy the office chair before the budget complaints start.',
      'You won fair and square. Do not forget the voters who carried you in.',
      'Good campaign. I will be watching your ward delivery scorecard with a red pen.',
      'The crowd spoke today. See you at the next primary—sharper and louder.',
      'Respect! You out-hustled the field this cycle. Try not to forget the boreholes.',
      'Enjoy the headline tonight. Tomorrow the constituency inbox opens.',
      'I tip my hat for this cycle. Next time I am bringing two sound trucks.',
      'Well fought. Deliver on those promises before I borrow them for my next speech.',
      'Victory looks sharp on you—hope your desk handles the pothole petitions.',
      'You beat me cleanly this round. Take care of the people.',
      'Credit where due: your ground game carried the day.',
      'Not the result I wanted, yet a worthy contest. Keep the campaign clean.',
    ]),
    election_loss: makeLines('riv_los', [
      'Better luck next cycle! My manifesto clearly had better font size.',
      'Chin up—opposition benches have surprisingly decent air conditioning.',
      'Thanks for keeping the debate lively. I will send you a postcard from the chamber.',
      'Your fliers really decorated the ward nicely! Sorry about the tally.',
      'Democracy works in mysterious ways—mostly in my favor today.',
      'Do not retire yet; I enjoy having familiar competition across the aisle.',
      'It was a good run. Maybe next time promise the borehole *before* election week.',
      'The ballot spoke loudly. I am happy to lend you a tissue or a copy of my win.',
      'No shame in losing to a well-oiled ward machine.',
      'Keep your signs in storage—saves money for the rematch.',
      'My team already framed the results sheet. Want a copy?',
      'Today belongs to my voters. Rest up and sharpen your speech for next cycle.',
    ]),
  },

  worker: {
    water_borehole: makeLines('wrk_wtr', [
      'We asked for a borehole, not another selfie at the kgotla.',
      'Our buckets have walked further than your campaign convoy this month.',
      'The taps whispered again today—mostly air, zero water.',
      'We love a crisp slogan, though a working pump would hydrate the cattle better.',
      'Still waiting on that borehole pipe you pointed at with dramatic flair.',
      'Clean water first, glossy posters second. Fair trade?',
      'My grandmother remembers the promise of water. She is now advising my children.',
      'If speeches pumped water, our ward would have an Olympic swimming pool.',
      'Fix the borehole and we will cheer louder than any hired choir.',
      'A tank with actual water inside beats ten ribbons cut at an empty standpipe.',
      'The dust is happy—nobody has splashed a drop on it since last rally.',
      'Please send a plumber instead of a photographer next visit.',
    ]),
    road_needs: makeLines('wrk_rd', [
      'That pothole near the taxi rank just earned its own postcode.',
      'Our tires are filing formal complaints faster than our councillors.',
      'You said the grader was "on the way." Is it walking from Francistown?',
      'The gravel road shakes my lunch box into soup before I reach work.',
      'We do not need a highway to Mars—just tar over the three craters by the clinic.',
      'Rainy season turned our main street into a surprise fishing pond.',
      'If you drive a sedan here, bring a chiropractor on speed dial.',
      'Nice campaign SUV! Notice how easy it floats over our forgotten potholes?',
      'Smooth out the tar and even the combi drivers will write poems about you.',
      'That speed bump was actually just the road giving up.',
      'Patching the ward road would win more hearts than twenty tent lunches.',
      'We love fresh paint on banners, though fresh tarmac lasts longer.',
    ]),
    clinic_school: makeLines('wrk_cls', [
      'The clinic queue starts at sunrise and finishes sometime next Tuesday.',
      'Our children are sharing textbooks like they are rare collector cards.',
      'A roof that keeps rain outside the classroom would be a solid start.',
      'We applauded the ribbon cutting—now we are waiting for the actual nurses.',
      'The pharmacy shelf looks very minimalist today. Almost empty, in fact.',
      'Chalkboards should not need umbrellas during a thunderstorm.',
      'Invest in the ward clinic and we will defend your record at every market stall.',
      'Good leaders remember the school desk before the VIP tent.',
      'Our kids have big dreams and tiny desks—help them match.',
      'Please put bandages in the clinic before putting logos on the ambulances.',
      'Teachers here deserve medals, chalk, and a working fan.',
      'Build the classroom block and watch the whole village turn out to vote.',
    ]),
    praised_leadership: makeLines('wrk_ok', [
      'Respect! The borehole actually works and the buckets are smiling.',
      'For once a politician said "next month" and meant an actual calendar month.',
      'Our clinic is stocked and the tar is smooth—you earned that applause.',
      'Keep delivering like this and the whole ward will protect your seat.',
      'Not bad at all! My uncle stopped grumbling during the evening news.',
      'You brought results instead of just loud speakers. Thank you.',
      'Even the taxi drivers are nodding with approval this season.',
      'Clean work in the ward—promises turned into real bricks and pipes.',
      'We noticed the difference immediately. Do not slow down now.',
      'The kids walked into a fresh classroom today. That matters.',
      'Real progress speaks quieter than a rally, and everyone still hears it.',
      'Solid leadership! Bring this same energy next year.',
    ]),
  },

  ally: {
    friendly_reminder: makeLines('aly_rem', [
      'Hey friend! Just nudging you about the Pula I lent you—still on track?',
      'Hope campaigning is going well! Do not forget our little loan due soon.',
      'Quick friendly check-in on the loan before my accountant starts squinting at me.',
      'No rush, just keeping us both organized so we stay smiling allies.',
      'Saw your rally pics—looking sharp! Drop me a note on our repayment date.',
      'Trust runs both ways, my friend. Let me know when you can send a slice back.',
      'Just waving at you regarding the cash from earlier—still friends, just checking.',
      'My spouse asked where that Pula went, so I am politely asking you.',
      'Friendly ping: our repayment window is waving from the horizon.',
      'I backed you because I trust you—keep me posted on the loan.',
      'Checking in before the calendar turns—coffee and a repayment chat soon?',
      'All love! Just drop a payment when you are able so my ledger breathes.',
    ]),
    angry_call: makeLines('aly_ang', [
      'You were ignoring my calls but posting champagne? Pay my money or we meet in court!',
      'Oh, NOW your phone has signal? Where is my Pula?!',
      'I watched you buy a shiny ride while dodging my voicemails. Explain that.',
      'Do not hang up on me! I lent you real money, not Monopoly notes.',
      'Every time my number rings you suddenly enter a "cabinet meeting." Enough!',
      'My patience just drove off the cliff. I need my repayment today.',
      'You had energy for three rallies this week and zero energy to wire my money?',
      'I stood by you when nobody did. This is how you repay loyalty—with voicemail?',
      'Do not force me to trade friendship for a High Court file number.',
      'Funny how fast you answer donors and how slow you answer creditors.',
      'Stop rehearsing excuses and start rehearsing a bank transfer.',
      'If I hear "things are tight" while you eat at VIP tables again, I am filing papers.',
    ]),
    threatening_text: makeLines('aly_txt', [
      'Check your inbox: my lawyer drafted a demand letter while you left me on read.',
      'Seen at 14:02. Yet still P0 received. Bold move.',
      'Pay my balance soon or the next "hey" comes stamped by the High Court.',
      'You can ignore a text. Let us see you ignore a Deputy Sheriff at your gate.',
      'Final text from a friend. Next message is from legal counsel.',
      'Blue ticks do not clear debt balances. Send the Pula.',
      'Saw your status update. Nice watch—looks suspiciously like my overdue money.',
      'I kept every transfer slip and every broken promise. Tick tock.',
      'No more "call you later." Wire it or we debate it before a magistrate.',
      'Friendship discount officially expired. Full balance expected.',
      'Do not make me post the receipts next to your campaign poster.',
      'Last friendly warning before this moves straight to the court docket.',
    ]),
    taking_to_court: makeLines('aly_crt', [
      'That is it—I filed the summons. You can explain the silence to the Judge.',
      'My lawyer just stamped your file. See you under the courthouse roof.',
      'I tried being patient, I tried calling, I tried texting. Now the bench calls.',
      'No more favors. The High Court can collect what loyalty could not.',
      'Hope you saved a good suit—you are on the civil docket now.',
      'It did not have to come to this, yet you left me no choice.',
      'Court summons dispatched. Maybe the Deputy Sheriff gets better pickup rates than I did.',
      'You broke the promise; the law handles the rest.',
      'Filing fee paid. Ironically, my lawyer is faster at replying than you were.',
      'We are officially moving from Allies to Plaintiff and Defendant.',
      'Read the summons carefully—it is the only message you cannot leave on read.',
      'Good luck telling the magistrate why you bought luxuries before paying me back.',
    ]),
    relieved_repayment: makeLines('aly_rel', [
      'Pula received! Faith restored—you actually came through.',
      'Now that is the leader I backed! Account cleared and smile returned.',
      'Thank you! My accountant just stopped breathing fire.',
      'Debt settled, friendship saved, coffee is on me next time.',
      'Respect for paying back cleanly. Trust goes right back up.',
      'Receipt confirmed—glad we kept it classy without calling a single lawyer.',
      'You kept your word! Rare currency in politics these days.',
      'Balance zero, relief 100%. Always good doing business with people who deliver.',
      'Received with gratitude. My blood pressure sends its warmest thanks.',
      'All squared up! You proved why you belong in my inner circle.',
      'Cleared in full! Now I can delete the lawyer’s number from favorites.',
      'That is how solid allies handle things. Much appreciated!',
    ]),
  },
};

const MAX_HISTORY_PER_KEY = 8;

// Lightweight fallback ring buffer for pure UI renders that don't mutate GameState directly
const uiDialogueBuffer: Record<string, string[]> = {};

function bufferKey(character: CharacterKind, situation: string): string {
  return `${character}:${situation}`;
}

/**
 * Picks a non-repeating dialogue line from the character's pool.
 * Avoids repeating the last 8 spoken line IDs until the pool is exhausted.
 */
export function pickNonRepeatingDialogue(
  character: CharacterKind,
  situation: string,
  history?: Record<string, string[]>,
  rng: () => number = Math.random
): { line: DialogueLine; nextHistory: Record<string, string[]> } {
  const pool =
    CHARACTER_DIALOGUE_POOLS[character]?.[situation] ??
    Object.values(CHARACTER_DIALOGUE_POOLS[character] ?? {})[0] ?? [
      { id: `${character}_fallback`, text: 'We will settle this shortly.' },
    ];

  const key = bufferKey(character, situation);
  const baseHistory = history ? { ...history } : { ...uiDialogueBuffer };
  const recent = baseHistory[key] ?? [];

  let candidates = pool.filter((l) => !recent.includes(l.id));
  if (candidates.length === 0) {
    // Pool exhausted; allow anything except the very last spoken line
    const lastId = recent[recent.length - 1];
    candidates = pool.filter((l) => l.id !== lastId);
    if (candidates.length === 0) candidates = pool;
  }

  const chosen = candidates[Math.floor(Math.max(0, Math.min(0.9999, rng())) * candidates.length)];
  const updatedRecent = [...recent, chosen.id].slice(-MAX_HISTORY_PER_KEY);
  baseHistory[key] = updatedRecent;

  if (!history) {
    uiDialogueBuffer[key] = updatedRecent;
  }

  return { line: chosen, nextHistory: baseHistory };
}

/**
 * Convenience helper for state-updating engine calls so spoken quotes persist across turns.
 */
export function pickDialogueForState(
  state: Pick<GameState, 'spokenDialogueHistory'>,
  character: CharacterKind,
  situation: string,
  rng: () => number = Math.random
): { text: string; lineId: string; spokenDialogueHistory: Record<string, string[]> } {
  const res = pickNonRepeatingDialogue(character, situation, state.spokenDialogueHistory, rng);
  return {
    text: res.line.text,
    lineId: res.line.id,
    spokenDialogueHistory: res.nextHistory,
  };
}

export function getAllyWealthBadgeLabel(tier: AllyWealthTier): string {
  switch (tier) {
    case 'Tycoon':
      return 'Tycoon';
    case 'Wealthy':
      return 'Wealthy';
    case 'Comfortable':
      return 'Comfortable';
    default:
      return 'Modest';
  }
}
