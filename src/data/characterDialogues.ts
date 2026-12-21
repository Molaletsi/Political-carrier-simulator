import type { AllyWealthTier, GameState } from '../types/game';

export type CharacterKind = 'judge' | 'sheriff' | 'rival' | 'worker' | 'ally' | 'bank' | 'police';

export type JudgeSituation =
  | 'luxury_debtor'
  | 'repeat_defaulter'
  | 'overdue_bank_loan'
  | 'ally_suing_you'
  | 'payment_extension_granted'
  | 'cyber_harassment_hearing';

export type SheriffSituation =
  | 'seizing_house'
  | 'seizing_car'
  | 'seizing_company_or_club'
  | 'dormant_judgment_execution'
  | 'threatening_warning';

export type PlayerRankDialogueTier =
  | 'citizen'
  | 'business'
  | 'councillor_mp'
  | 'minister_president'
  | 'police_commissioner'
  | 'defence_commander';

export function getPlayerRankDialogueTier(
  state: Pick<GameState, 'office' | 'companies' | 'businesses' | 'forceCareer'> & {
    isVicePresident?: boolean;
  }
): PlayerRankDialogueTier {
  if (state.office >= 4 || state.isVicePresident) return 'minister_president';
  if (state.forceCareer?.active) {
    if (state.forceCareer.branch === 'police' && state.forceCareer.rankIndex >= 12) {
      return 'police_commissioner';
    }
    if (state.forceCareer.branch === 'military' && state.forceCareer.rankIndex >= 16) {
      return 'defence_commander';
    }
  }
  if (state.office >= 1 && state.office <= 3) return 'councillor_mp';
  if ((state.companies?.length ?? 0) > 0 || (state.businesses?.length ?? 0) > 0) return 'business';
  return 'citizen';
}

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
    cyber_harassment_hearing: makeLines('jdg_cyb', [
      'A smartphone is not a constitutional shield for insulting citizens at midnight. Enter your plea.',
      'We have call recordings, WhatsApp screenshots, and one furious Gaborone commenter in Exhibit A.',
      'Running for public office while firing defamatory insults over WhatsApp is bold legal strategy.',
      'The Botswana Cybercrime & Defamation docket is full today—let us resolve yours briskly.',
      'Free speech covers debating policies, not calling voters clowns over text at 11 PM.',
      'My clerk printed all your voice-call quotes in 14-point bold. Care to apologize or pay the fine?',
      'A criminal defamation conviction stays on your vetting file. Choose your next words carefully.',
      'If you brought half this energy to constituency work, we would not be sitting in this courtroom.',
      'Facebook comment threads are not parliamentary privilege. Does the defense intend to settle or argue?',
      'You discovered the "Get Number" button and immediately used it for verbal chaos. Bold choice.',
      'The prosecutor highlighted your worst emojis in yellow marker. How would you like to proceed?',
      'Magistrates enjoy sharp debate, not unsolicited late-night heckling on a taxpayer schedule.',
    ]),
    perjury_caught: makeLines('jdg_prj', [
      'Did you truly walk into my courtroom, look me in the eye, and swear a fairy tale under oath? Contempt AND Perjury added!',
      'The prosecutor literally has timestamped receipts and you just told me your twin borrowed your hands? Doubled sentence!',
      'Perjury is not a campaign promise, Counsel—you cannot blame the opposition for your own lies under oath!',
      'I have sat on this bench for eighteen years and that is the boldest lie anyone has delivered before lunch. Perjury recorded!',
      'Lying straight to a Magistrate turns a manageable fine into a cell key turning loudly. Guards, update the charge sheet!',
      'My clerk nearly dropped the inkpot listening to that fabrication. Welcome to a Perjury conviction and extra prison time!',
      'You denied the screenshots, denied the witnesses, and denied the clock on the wall. The bench finds you guilty of Perjury!',
      'One honest plea would have saved your afternoon. That absurd story just added years to your sentence!',
      'Perjury under oath is an insult to the Republic and to everyone’s intelligence in this room. Extra time, no debate!',
      'Oh, so the WhatsApp messages typed themselves and the punch threw itself? Enjoy your Perjury record!',
    ]),
    perjury_escape: makeLines('jdg_pes', [
      'I do not buy a single syllable of that story, yet the state’s docket is too thin to prove perjury today. Dismissed.',
      'Somehow the prosecution forgot the decisive exhibit. You walk out lucky—do not test this bench twice.',
      'My eyebrow is raised high enough to scrape the ceiling, Counsel, but the law demands proof beyond doubt. Case reduced.',
      'That explanation had more holes than a gravel road after rain, yet the witness faltered. You dodge the charge—barely.',
      'Consider yourself blessed by sloppy filing and sharp legal footwork. Leave my courtroom before I change my mind.',
      'Your defense danced right along the cliff edge of perjury and survived. Next time, bring facts instead of luck.',
      'The clerk is muttering, the prosecutor is sighing, and I am reluctantly striking the charge. Walk briskly.',
      'That was either brilliant advocacy or spectacular bluffing. Either way, the state failed to rebut you today.',
      'I will remember your face if you ever return to this docket. For today, the benefit of doubt saves you.',
      'Somehow you spun gold out of thin air. Charge dropped—try keeping your hands and statements clean from now on.',
    ]),
    lawyer_win: makeLines('jdg_law', [
      'Counsel made a razor-sharp procedural objection the state cannot answer. Penalty sharply reduced.',
      'Your advocate cited three High Court precedents before the prosecutor opened the folder. The bench adjusts the ruling.',
      'Strong legal representation matters in this Republic. Fine slashed and sentencing mercy granted.',
      'Your lawyer dismantled the complainant’s timeline cleanly. The court enters a much lighter order.',
      'Well argued by the defense table. In light of mitigating counsel submissions, the court trims the penalty.',
      'Credit where due—your advocate actually read the statute book. Reduced sentence confirmed.',
      'The prosecution conceded your counsel’s point on evidentiary weight. Consider that fee well spent.',
      'Procedural discipline saves citizens from heavy-handed orders. The bench scales this penalty way down.',
      'Your senior advocate kept the courtroom quiet and the verdict merciful. Marked as resolved with lighter terms.',
      'Had you spoken for yourself, you would be packing a bag. Your lawyer just kept your record manageable.',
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
    threatening_warning: makeLines('shf_warn', [
      "Don't move that TV or park that car somewhere else—my van is fueled and I'm coming.",
      'I know your street, your gate color, and your spare key habit. Settle the judgment before Friday.',
      'Please do not try hiding the fridge at your cousin’s yard. My writ covers every corner of Gaborone.',
      'My towing chain is greased and the auctioneer just texted me asking for your registration plate.',
      'Consider this your courtesy knock by phone. Next knock will have a red sticker on your front door.',
      'Do not suddenly gift your bakkie to your uncle—fraudulent transfers make the Judge very creative.',
      'My assistant already printed the padlock inventory sheet with your name in bold letters.',
      'Pay or request a court plan today, because tomorrow my van stops idling outside your house.',
      'Do not pretend you moved out—I saw your laundry swaying on the line ten minutes ago.',
      'That sofa looks heavy, which is why I brought two extra deputies and a flatbed truck.',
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
    fb_rival_clapback: makeLines('riv_fb', [
      'Nice status update! Too bad the ward roads did not receive the same upgrade.',
      'Typing long paragraphs online will not fill the potholes in our constituency.',
      'Funny seeing this post right after voters asked where you were last weekend.',
      'Great photo angle! Notice how it cropped out the dry standpipe behind you.',
      'We love bold promises on Facebook—let us see the receipts in Parliament.',
      'Even your comment section is asking for real delivery instead of vibes.',
      'Posting from a VIP lounge while claiming grassroots hustle is peak comedy.',
      'Take notes from my ground campaign instead of refreshing your notifications.',
      'Strong post! Looking forward to debating your actual attendance record.',
      'Facebook likes do not cast ballots—see you at the polling station.',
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
    fb_fan_comment: makeLines('wrk_fan', [
      'Big respect! Keep pushing for the people on the ground!',
      'Shared this to the whole ward WhatsApp group—clean leadership.',
      'Love to see real energy and transparency from you!',
      'Now that is the update we have been waiting for. Pula!',
      'My whole family is backing your next campaign after seeing this.',
      'Hard work shows! Stay humble and keep delivering.',
      'Finally someone who talks to ordinary citizens without arrogance.',
      'Take my like and share—Botswana needs this focus.',
      'Looking sharp! Wishing you strength for the coming term.',
      'This post made my week—keep doing good work in our community.',
    ]),
    fb_troll_comment: makeLines('wrk_trl', [
      'Who wrote this caption for you? Definitely not someone living in our ward.',
      'Cute post, though my neighbor is still waiting on that water pipe from 2026.',
      'Imagine flexing online while dodging WhatsApp messages!',
      'Screenshots live forever, my friend—be careful what you brag about.',
      'Another speech, zero receipts. Classic political timeline energy.',
      'Nice shoes! Did the campaign budget pay for those too?',
      'Ratioed! Nobody in the combi rank believes a word of this.',
      'Bro thinks Facebook likes win constituencies. Try visiting the clinic!',
      'The audacity to post this while gossip is flying everywhere is unreal.',
      'Bookmarking this status for next election week.',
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
    whatsapp_chat: makeLines('aly_wa', [
      'Good hearing from you! Things in town are lively—how is the campaign looking?',
      'Always here if you keep it real. Let us grab tea near Main Mall soon.',
      'Busy day sorting invoices, though my line is always open for solid friends.',
      'Saw people talking about your ward work—keep the momentum going!',
      'Haha, you never run out of energy! Stay sharp out there.',
      'Just finished an errand in Phakalane. What is the latest play?',
      'Appreciate you checking in—most politicians disappear once they win a seat.',
      'All good on my side! Remember who backed you when things were quiet.',
      'Wait until you hear the gossip from Gaborone—remind me over coffee.',
      'Steady and thriving! Keep your finances clean and your allies close.',
    ]),
    trash_talk_comeback: makeLines('aly_rst', [
      'Whoa—save that attitude for your bank statement before I screenshot this!',
      'Big mouth for someone whose campaign signs are taped with masking tape.',
      'Keep talking rubbish and I will post these WhatsApp messages on Facebook before dinner!',
      'Funny how fast the charm vanishes when somebody asks for accountability.',
      'Bold of you to flex on me when I know half your creditors by first name.',
      'Say that again and watch how quickly your phone number gets muted across Gaborone.',
      'Talk all the trash you want—my lawyer reads screenshots faster than you think.',
      'You sound brave behind a keyboard. Let us see that energy at the kgotla.',
      'Screenshot saved! Let us see how voters like this tone.',
      'Imagine insulting the exact person holding your back together. Cute move.',
    ]),
    trash_talk_citizen: makeLines('aly_ttc', [
      'Relax, neighbor—you don’t even have a business card yet and you’re shouting on the phone?',
      'Save that big boss energy until you clear your own rent. Calling me for free to talk nonsense!',
      'Who do you think you are yelling at? You’re just a regular citizen with loud Wi-Fi.',
      'Bro, fix your own CV before insulting people around Gaborone. Blocked soon!',
      'Imagine talking like a minister when your airtime barely lasted this call.',
      'Funny—loudest person on the line with zero office and zero empire to back it up.',
      'Go apply for a job before dialing people to start neighborhood drama.',
      'Even the tuckshop cat doesn’t take that attitude seriously. Check your balance first!',
      'Loud voice, quiet bank statement. Call me back when you have real news.',
      'Are you really burning free minutes just to pick a fight with a friend?',
    ]),
    trash_talk_business: makeLines('aly_ttb', [
      'Oh, a little shop cash went straight to your head? Wait till your suppliers read these texts!',
      'Big tycoon talk from someone dodging staff complaints and invoice reminders!',
      'Careful, boss—one leaked WhatsApp thread and customers boycott your whole business tomorrow!',
      'Running a company doesn’t give you a license to insult people. Watch your reputation drop!',
      'Keep flexing that company account—let’s see how clients like your rude customer service.',
      'Arrogant businessman energy! Screenshots are already halfway to the local Facebook group.',
      'Better hope BURS and your accountants don’t see how recklessly you talk to partners.',
      'Imagine burning supplier goodwill over one petty phone call. Bold MBA strategy!',
      'Your logo is cute, your attitude is awful. Word travels fast in Gaborone retail.',
      'Keep talking like that and your next tender review panel will read this transcript.',
    ]),
    trash_talk_councillor_mp: makeLines('aly_ttp', [
      'Is this how an elected representative speaks to voters?! Wait till the ward committee sees this!',
      'Bold move insulting people while you still have to beg for ballots next election!',
      'Oh, a small chair in Council/Parliament made you forget who voted for you? Screenshots saved!',
      'The Chronicle reporters are going to eat this leaked audio alive before the rally on Saturday.',
      'Keep talking like that, Honourable, and watch your constituency swing right to the opposition!',
      'Imagine risking your ward seat over a late-night insult on WhatsApp. Classic politics.',
      'Wait until your primary challenger plays this exact voicemail at the kgotla meeting.',
      'Voters love potholes less than they hate rude MPs and councillors. Good luck!',
      'Your party whip is going to love reading how you speak to constituents after hours.',
      'One seat in the assembly and suddenly you forgot basic civic manners. Noted!',
    ]),
    trash_talk_minister_president: makeLines('aly_ttm', [
      'With respect, Excellency—you cannot bully citizens with State House arrogance! This stays saved!',
      'Even a Minister/President answers to the public! Do not think power hides abusive calls.',
      'Whoa—State House really changes people’s tone! If this leaks to Parliament, questions will fly!',
      'I know you hold high office, Sir/Madam, which makes this outburst ten times more scandalous!',
      'Careful! Cabinet rivals would pay good Pula to leak the exact words you just shouted at me.',
      'You sit at the top of the Republic and still have time to trash-talk me personally? Unbelievable.',
      'Every siren and motorcade in Gaborone won’t drown out this recording if I drop it online.',
      'High office demands composure, Excellency—not shouting matches on a private line.',
      'The Ombudsman and Opposition bench will have a field day with this screenshot!',
      'Power is temporary, Honorable Leader. Screenshots live forever on Facebook.',
    ]),
    trash_talk_police_commissioner: makeLines('aly_ttpc', [
      'Wait—Police Commissioner himself is shouting at me on this line?! Let me lower my voice, Chief... though please don’t abuse those badges!',
      'Easy, Commissioner! I didn’t realize Gaborone’s top cop reads private WhatsApps personally—I’m keeping my tone respectful, Sir/Madam!',
      'Whoa—if the Police Commissioner speaks like this, even Central Station’s recorder must be sweating! Calm down, Chief!',
      'Yes, Commissioner! Message received loud and clear, Sir/Madam—please don’t send a flying squad over a joke!',
      'Wait—the actual Police Commissioner?! Let me sit upright right now... though remember the Ombudsman watches even the top brass!',
      'Respect to the uniform, Commissioner, genuinely—let’s keep it cordial before both our names hit The State Chronicle!',
      'Copy that, Chief Commissioner! Dropping my volume immediately—nobody in this ward argues casually with the head of Botswana Police!',
      'Sir/Madam, my phone just stood up straight when it saw Police Commissioner on caller ID—let us cool down and talk like neighbours!',
      'I hear you, Commissioner! With every station in the country answering to you, I am definitely sticking strictly to polite civic language today.',
      'Hold on, Commissioner—even brass at the very top of Police HQ knows screenshots travel faster than patrol vans! Let us keep it civil!',
    ]),
    trash_talk_defence_commander: makeLines('aly_ttdc', [
      'Wait—the Defence Force Commander himself is calling me?! Let me lower my voice immediately, General—full respect to the BDF!',
      'Sir/Madam! I nearly dropped my tea—never expected the Commander of the Defence Force to raise their voice on my personal line!',
      'Copy that, Commander! Lowering my tone right now—nobody in Gaborone argues lightly with four-star brass!',
      'Whoa, Commander! Respect to the BDF uniform, genuinely—just don’t scramble a battalion over one heated message!',
      'Wait—the Defence Force Commander?! Let me apologize early and stand at attention, Sir/Madam—let’s talk peacefully!',
      'Message received, Commander! Even critics know better than to cross swords with the head of the Defence Force!',
      'At ease, Sir/Madam—I didn’t realize four-star BDF Command checks personal chats directly! Full respect, let’s cool the temperature!',
      'Yes, Commander! Putting down my sarcasm immediately—when the Defence Force Commander speaks, wise citizens listen quietly!',
      'Steady on, General! Botswana’s top military officer should not waste brass energy sparring on my phone—truce accepted!',
      'Salute to the uniform, Commander! Still, let us keep private disagreements off the front page of The State Chronicle!',
    ]),
    force_top_rank_greeting_police: makeLines('aly_ftgp', [
      'Wait—the Police Commissioner himself is calling me? Let me lower my voice! Dumela, Chief—how can I assist?',
      'Good day, Commissioner! Everyone in Gaborone respects the top badge—always honoured to hear from you.',
      'Dumela, Police Commissioner! The whole ward saw your crime crackdown—keep the streets safe, Sir/Madam!',
      'Sir/Madam! Calling personally from Police Headquarters? Always ready to cooperate with the Commissioner!',
      'Greetings, Chief Commissioner! My whole family appreciates how steady the Police Service looks under your command.',
      'Dumela, Commissioner! Never expected Gaborone’s highest-ranking officer in my inbox today—what is the word from HQ?',
      'Respect to Police Command, Sir/Madam! Let me know if our neighbourhood watch can help keep the ward peaceful.',
      'Good afternoon, Police Commissioner! Seeing the top crest on caller ID still catches me off guard—always happy to chat.',
      'Honoured to hear from you, Commissioner! Folks at the mall were just praising the clean patrols this week.',
      'Dumela, Chief! From Special Constables up to your office, Botswana Police visibility has been sharp—how are things at HQ?',
    ]),
    force_top_rank_greeting_military: makeLines('aly_ftgm', [
      'Wait—the Defence Force Commander himself is calling me? Let me lower my voice! Dumela, Commander!',
      'Good day, Commander! Huge respect across Botswana for how you lead the BDF—how are things at headquarters?',
      'Dumela, Defence Force Commander! Never thought four-star brass would check in on my line—honoured, Sir/Madam!',
      'Standing at attention, Commander! Botswana sleeps safer under your watch—always good to hear from you.',
      'Greetings, General! The whole district watched the BDF relief convoy—top-tier discipline under your leadership!',
      'Dumela, Commander! Calling from Defence Force HQ? Always a privilege to speak with Botswana’s senior general.',
      'Respect, Sir/Madam! Border patrols and SADC deployments have made the whole nation proud of our Defence Force.',
      'Good afternoon, Commander! My uncle served years ago and still talks about BDF brass—always respectful to hear from you!',
      'Salute, Defence Force Commander! Let me know how the community can back our uniformed men and women this year.',
      'Dumela, Chief Commander! From Gaborone barracks to the northern borders, everybody knows your uniform carries real weight.',
    ]),
    trash_talk_retired_military: makeLines('aly_ttrm', [
      'General, I know you left the force, but I’m not testing you — let us keep this respectful!',
      'Even out of uniform, Major, people still sit up straight when you call. Message received, Sir/Madam.',
      'Easy now, Commander — retired or not, nobody in Gaborone forgets how disciplined you ran the barracks.',
      'Respect to your service record, Sir/Madam! I’m lowering my voice right now — truce accepted.',
      'You hung up the camouflage, not the authority! Fine, I’ll keep my tone polite on your line.',
      'I heard you’re a civilian now, Colonel, though your voice still snaps like parade ground orders!',
      'Copy that, Brigadier! Retired brass still commands attention — let us cool down before this hits Facebook.',
      'Salute to your past uniform, Sir/Madam, genuinely — nobody picks a careless argument with a senior veteran.',
      'Even off the active roster, Colonel, half the ward still remembers your command presence. Peace!',
      'Loud and clear, Major! Let us keep private disagreements civil and leave the parade-ground tone at ease.',
    ]),
    trash_talk_retired_police: makeLines('aly_ttrp', [
      'Commissioner, I know you retired, but half the detectives at Central Station still answer your calls — let us keep it civil!',
      'Even out of uniform, Chief, nobody forgets your badge or your contacts in Police HQ. Calm down, Sir/Madam!',
      'Message received, Inspector! You may be in civilian clothes now, but you still talk like station command.',
      'Full respect to your years on the force, Sir/Madam — dropping my sarcasm immediately!',
      'Retired or active, a senior officer knows too many files for me to pick a fight over WhatsApp.',
      'Easy, Commissioner! I respect the uniform you earned — let us cool down before this lands in the Chronicle.',
      'Steady on, Chief! Even after leaving headquarters, your Police Service reputation keeps folks polite.',
      'No argument from me, Inspector — I know how sharp former station commanders stay after retirement!',
      'Sir/Madam, seeing a veteran Commissioner angry on my screen still makes me sit upright. Truce accepted!',
      'Copy that, Chief! You earned every pip on that old shoulder board, so let us keep this exchange neighbourly.',
    ]),
    retired_officer_greeting_military: makeLines('aly_rogm', [
      'Even out of uniform, people still sit up straight when you call! Dumela, Sir/Madam — how is civilian life?',
      'Good day, Commander! Gaborone still speaks warmly of your BDF service — honoured to hear from you.',
      'Dumela! I know you retired with honour, General, and that respect never expires in our ward.',
      'Greetings! Your medals and years in the Defence Force still open doors across Botswana.',
      'Always a privilege hearing from a decorated veteran officer — what is the latest, Sir/Madam?',
      'Respect to your service! Retired or running for office, your military discipline stands out.',
      'Good afternoon, Colonel! Folks at the kgotla still mention how steady your command was in the BDF.',
      'Dumela, Major! Leaving the barracks with honour is rare — always glad to stay in touch with you.',
      'Greetings, Sir/Madam! My uncle remembers serving alongside officers like you — wishing you a great year.',
      'Honoured to pick up your call, Commander! Retired officers carry real credibility in Gaborone politics.',
    ]),
    retired_officer_greeting_police: makeLines('aly_rogp', [
      'Dumela, Chief! Even out of uniform, everyone remembers the clean record you built in the Police Service.',
      'Good day, Commissioner! Folks around town still salute your years keeping Botswana safe.',
      'Honoured to hear from you, Sir/Madam! Leaving the station with honour says everything about your character.',
      'Greetings! You may wear civilian suits now, but your reputation across Police HQ still carries serious weight.',
      'Dumela! My family still appreciates your service on the beat and at headquarters — how are you keeping?',
      'Respect, Sir/Madam! A retired officer with a spotless record is always welcome in this neighbourhood.',
      'Good afternoon, Inspector! Even the mall patrol guys still mention how fair you ran the district.',
      'Dumela, Commissioner! Civilian life suits you, though everyone knows your word still carries badge weight.',
      'Always good hearing from a veteran of Botswana Police — let me know how our ward can back your next chapter!',
      'Greetings, Chief! Clean retirement, sharp instincts, zero scandals — that is how you finish a police career.',
    ]),
    manager_excuses: makeLines('mgr_exc', [
      'Boss, that missing Pula? Uh… a stray goat wandered into the storeroom and ate two receipt books!',
      'I moved those funds temporarily to buy emergency tea and loyalty motivation for the night shift.',
      'Oh that withdrawal? My banking app glitched and sneezed money straight toward my cousin’s garage.',
      'Relax, Chief! I was merely stress-testing our internal audit controls. Clearly they work!',
      'I swear on the till roll, Boss—that cash went to an urgent supplier named… Cash Only Holdings.',
      'Accounting is an art, not a science! Sometimes P10,000 drifts into my pocket by pure gravity.',
      'The ATM outside chewed the deposit slip and spat out my sister’s wedding contribution by mistake.',
      'Boss, inflation ate the petty cash overnight! Literally vanished faster than cold drinks in December.',
      'I borrowed it for three minutes to prove loyalty to a Nigerian prince who promised us double stock.',
      'Wait, you actually read the bank statement? I thought that PDF was just decorative!',
    ]),
    scammed_client: makeLines('cli_scm', [
      'You took my deposit and vanished with half my cables hanging out! Meet me in front of the Judge!',
      'Enjoy that quick Pula because my lawyer just filed papers at the Magistrate’s Court!',
      'Think I won’t drag you to court over a botched job? Check your phone—the summons is coming!',
      'Half my neighborhood saw you run off with my cash. Pay every thebe back or see the gavel!',
      'My ceiling is still leaking and your phone magically goes straight to voicemail. See you in court!',
      'I hired a pro and got a track star running away with my deposit. Summons on its way!',
      'Even the taxi driver saw you pack up before finishing the wiring. Refund me or face the Judge!',
      'Small claims court opens at eight and I’m sitting in the front row with your receipt.',
      'You think disappearing works in a town this small? My cousin is a court clerk!',
      'Pay back every thebe of that deposit or explain your disappearing act to the Magistrate!',
    ]),
    npc_borrow_request: makeLines('npc_brw', [
      'Hey friend, tight week over here—any chance you can lend me some Pula? I swear I’ll pay back next year!',
      'Sorry to bother you, boss, my bakkie broke down and I’m short on cash. Spot me a quick loan?',
      'You’re doing well lately! Could I borrow a little Pula to bridge my bills until next year?',
      'Family emergency came out of nowhere. Help me out with a short loan and I’ll owe you big time!',
      'Bank queue is crazy and payroll slipped a week. Lend me a quick bridge and I’m good for it!',
      'Don’t judge me, friend—school fees landed early! Can you hold me down until next year?',
      'Just need a tiny push to restock my stall before the weekend rush. Spot your pal?',
      'Landlord threatened to change the locks tonight. Help me out and I’ll pay back first thing next year!',
      'Short on Pula for a funeral contribution back in the village. Can I borrow from you briefly?',
      'You know I’m loyal! Lend me a hand this turn and I won’t forget you when things pick up.',
    ]),
    npc_default_excuse: makeLines('npc_def', [
      'Eish, about your money… my uncle’s cattle deal got delayed, give me one more turn!',
      'Hey, don’t rush me! I’ve been meaning to EFT it, my phone battery just died for six months.',
      'Look, I’m broke right now—surely friends don’t take each other to court over a few Pula?',
      'I promise I didn’t forget! Wait… how much did I borrow again?',
      'The bank app keeps rejecting my PIN whenever I type your account number. Weird glitch!',
      'My salary came in light because of mysterious deductions. Let’s talk after the next harvest!',
      'Don’t embarrass me with legal talk! You know I’m good for it… eventually… maybe next decade.',
      'I actually sent the money yesterday—oh wait, maybe I only dreamed about sending it.',
      'Things are tight around the yard! Give me breathing room before you start waving court papers.',
      'You’re rich enough to forget a tiny loan between friends, no? Okay fine, don’t shout!',
    ]),
    flirt_married_caught: makeLines('aly_flc', [
      'Are you serious?! I am MARRIED! Wait until I screenshot this and send it to my spouse!',
      'Excuse me?! You know I have a ring on my finger—stay out of my DMs!',
      'Did you really just shoot your shot at a married person? Oh, Facebook is going to love this!',
      'Bold and shameless! Do not be surprised when my spouse calls you tonight.',
      'Keep your romantic campaign speeches away from my household!',
      'Wow. Screenshot taken. Let us see how your voters enjoy homewrecker rumors.',
      'I respected your ambition, not this reckless chasing of married folks!',
      'Wrong number, wrong timing, wrong marriage to test. Goodbye!',
      'My spouse is literally standing next to me reading your message. Good luck!',
      'This is going straight to the group chat—maybe learn boundaries before asking for votes.',
    ]),
    angry_spouse_affair: makeLines('aly_spa', [
      'So YOU are the homewrecker sneaking around with my spouse?! Watch the headlines tomorrow!',
      'Do not pretend you do not recognize this number! You wrecked my marriage and everybody will know!',
      'Stay away from my family! I forwarded every screenshot to The State Chronicle and Facebook!',
      'You want to lead the public while destroying private homes? Shameless!',
      'Our divorce papers just got filed, and your name is circled in bold ink!',
      'Enjoy the gossip storm—Gaborone is already sharing your late-night messages!',
      'Think your career survives a homewrecking scandal? Pick up your phone and watch!',
      'My lawyer and the tabloids both have your number now. Congratulations!',
      'You chased somebody else’s marriage for sport—now face the public backlash!',
      'Keep looking over your shoulder at rallies—voters hate a homewrecker.',
    ]),
    police_report_threat: makeLines('aly_pol', [
      'That does it! I recorded this call and screenshotted every word—I am calling the Police RIGHT NOW!',
      'Keep talking! Botswana Police Cyber Crime Unit is getting these exact audio clips and screenshots!',
      'You just crossed into criminal defamation and harassment. Expect a call from Central Police Station!',
      'Thank you for putting that insult on record! Sending the file straight to Inspector Mogapi!',
      'Laugh all you want—I just forwarded the recording and your number to Botswana Police!',
      'Save that attitude for the magistrate! My cousin works the Cyber Desk and has every message now!',
      'First you insulted me on Facebook, now on my phone?! Botswana Police will hear all of it!',
      'I just tapped Record and uploaded the screenshots—good luck explaining that to Party HQ vetting!',
      'Harassing voters on WhatsApp ends today. Central Police Station is opening your docket right now!',
      'Smile for Exhibit B! Every single abusive message you sent is already backed up for the prosecutor!',
    ]),
    spouse_loan_blocked: makeLines('aly_spl', [
      'We share a roof, not a loan agreement! Go ask the bank or your allies.',
      'Wait—you want to sign a promissory note with the person sharing your electricity bill? Absolutely not.',
      'Marriage is for love and budgeting together, not collecting interest from each other in Magistrate Court!',
      'Imagine the Deputy Sheriff knocking on OUR own front door because you defaulted on ME. Go ask a bank!',
      'Sweetheart, if we need cash we discuss household finances—we do not issue personal loans across the dining table.',
      'No chance! Ask your wealthy campaign allies if you want a loan agreement, not your own spouse.',
      'Our wedding vows said "for richer or poorer," not "repay within two fiscal cycles at eight percent."',
      'Nice try! I love you, I share the grocery bill with you, and I am NOT becoming your loan officer.',
      'Do I look like National Commercial Bank? Close that loan menu and come talk like a partner!',
      'You can borrow my umbrella and my car keys, never a personal loan contract. Try your allies!',
    ]),
    betrayed_grudge: makeLines('aly_grd', [
      'Do NOT call my phone acting friendly! I still remember what you tried with my marriage.',
      'You really have the audacity to dial my number after wrecking my trust? Stay far away from me.',
      'We are NOT friends, NOT allies, and definitely NOT doing favors. Lose my number!',
      'The whole town saw what you pulled behind my back. Expect zero smiles and zero loans from me.',
      'Save your polite greetings for voters who do not know what you did to my spouse.',
      'I kept every screenshot from that mess. Ask literally anyone else—we are finished.',
      'Still sneaking around looking for favors after betraying my home? Unbelievable.',
      'My spouse told me everything. Every time your name pops up on my screen, my day gets worse.',
      'Keep your hand out of my pockets and your messages out of my household. Goodbye.',
      'Trust dies fast when somebody chases a married home. Do not expect a single thebe or favor from me.',
    ]),
    default_refusal: makeLines('aly_dfr', [
      'Fool me once with a bounced promise, shame on you. Ask me for another loan? Ask a brick wall instead!',
      'You defaulted on me last time and dragged us into court! My wallet is welded shut forever.',
      'Oh, you need Pula again? How about paying back the memory of the last time I had to call a lawyer!',
      'Not a single thebe! My accountant framed your old default order on the wall as a warning.',
      'I trusted you once and ended up chasing repayment like a Deputy Sheriff. Never again!',
      'Funny joke! Tell it at a rally—because everyone here remembers you did not pay me back.',
      'Even the bank laughs when your name prints on a loan form, and I remember the sting personally.',
      'Lost my trust AND nearly lost my money last time. Close that request before I hang up.',
      'You owe me dignity before you ever ask for Pula again. Try begging somebody with amnesia.',
      'Default history does not wash off because you cleared the balance. My pockets remember everything!',
    ]),
  },

  bank: {
    collections_call: makeLines('bnk_col', [
      'Good day from National Commercial Bank Collections. Your overdue loan requires immediate settlement before legal demand begins.',
      'Bank Collections calling. We noticed a missed annual installment on your facility—can we arrange payment today?',
      'Hello, this is the Bank Recoveries Desk. Please settle or confirm a payment commitment before we escalate to a formal Letter of Demand.',
      'Our ledger shows overdue arrears on your bank facility. Kindly clear the balance or promise a repayment plan now.',
      'Calling from Bank Credit Control: let us resolve these arrears amicably today before our legal department opens a Letter of Demand.',
      'National Commercial Bank Recoveries here—your account is overdue. Let us keep this off the High Court docket.',
      'Warm civic greetings from Bank Credit Control. Your repayment calendar blinked red this morning—shall we settle today?',
      'This is a courtesy collections call before registered mail goes out. One transfer today saves legal costs later.',
      'Bank Recoveries Desk calling regarding your overdue Pula facility. Would you like to clear it or request a grace commitment?',
      'Your bank statement is holding its breath, Honorable. Clear the arrears now and avoid our legal demand pipeline.',
    ]),
    talk_rubbish_response: makeLines('bnk_rub', [
      'Noted on our recorded line. Insulting a collections officer will look wonderful attached to your Letter of Demand!',
      'Brave speech for someone dodging a commercial credit file. Expect our formal legal notice next cycle.',
      'Recording this hostility for the Credit Bureau—your credit rating just felt that remark.',
      'We do not argue on recorded lines. Pay the Pula or tell it to the magistrate next.',
      'Thank you for that colorful comment. Updating your delinquency file right now.',
      'Interesting strategy—shouting at the bank instead of paying the bank. Let us see how the Judge rates it.',
      'That remark has been timestamped on your credit file. Our legal typist thanks you for the material.',
      'You can yell at Credit Control all afternoon, but compound interest still works night shifts.',
      'Splendid vocabulary. Zero Pula paid, however, so the Letter of Demand queue moves right along.',
      'Every word on this line is archived. Please expect formal written correspondence shortly.',
    ]),
    repayment_received: makeLines('bnk_pay', [
      'Payment received! Your bank facility is back in good standing—thank you for settling promptly.',
      'Transfer confirmed on our ledger. Legal escalation halted and credit standing improved!',
      'Thank you! Receipt logged on your Bank Statement and collections hold cleared.',
      'Pula cleared! Our collections file is closed and your Credit Bureau score breathes easier.',
      'Settlement confirmed in full. Always a pleasure doing clean business in Gaborone.',
      'Received with thanks! Your loan status just switched from red alerts back to green.',
      'Transfer verified immediately. Tell your staff the bank legal folder has been shelved.',
      'Payment cleared! That keeps the Letter of Demand tucked safely inside our shredder.',
      'Clean settlement! We updated your facility record and cleared the collections flag.',
      'Confirmed on our morning ledger—thank you for keeping your word and paying on time.',
    ]),
  },

  police: {
    cyber_harassment_warning: makeLines('pol_cyb', [
      'Inspector Mogapi, Botswana Police Service Cyber Unit. We received recorded calls and screenshots accusing you of harassment and defamation.',
      'This is Botswana Police Service. A citizen filed formal criminal harassment and cyber-defamation evidence linked to your phone number.',
      'Good day. Central Police Station Cyber Desk here—multiple abusive messages and call recordings under your number have triggered a summons docket.',
      'Botswana Police calling: repeated insulting calls and texts constitute an offense under the Cybercrime & Computer Related Crimes Act.',
      'Senior Inspector speaking. The complainant submitted verified WhatsApp screenshots and call audio—a magistrate hearing has been scheduled.',
      'Botswana Police Cyber Unit calling. Please acknowledge this official warning before our prosecutor enters a Magistrate Court summons.',
      'Inspector on the line from Gaborone Central. Your Facebook-to-WhatsApp insults crossed the statutory threshold for criminal harassment.',
      'Official Police notice: we matched your campaign phone number to repeated threatening remarks reported by a local citizen.',
      'Botswana Police Service Cyber Desk here. Cooperate with the court summons immediately—ignoring it worsens the charge.',
      'This is Central Police Station. The complainant brought audio recordings and timestamps; a Judge will review the matter shortly.',
    ]),
    defiance_escalation: makeLines('pol_def', [
      'Refusing to cooperate only strengthens the prosecutor’s filing. Report to the High Court docket immediately.',
      'Very well—the docket is locked and forwarded straight to the Presiding Judge.',
      'You just spoke defiance onto a recorded Botswana Police line. Expect the magistrate summons in full force.',
      'Inspector Mogapi noted "suspect uncooperative" in bold ink. Good luck before the Judge.',
      'Hanging up or snapping at Police officers does not erase the WhatsApp screenshots. Summons issued.',
      'That attitude just turned a cautionary docket into an urgent Magistrate Court hearing.',
      'Recorded and logged. The court prosecutor will quote that exact remark during sentencing considerations.',
      'We tried the polite warning route. Now let the Judge handle your phone manners.',
      'Your file just moved to the top of tomorrow’s Cybercrime & Defamation court roll.',
      'Acknowledged—file closed at the station and transmitted straight to the Magistrate’s Bench.',
    ]),
    assault_arrest: makeLines('pol_ass', [
      'Botswana Police Service! A complainant arrived with bruises and witnesses accusing you of common assault. Post bail or report to Magistrate Court!',
      'Central Police Station calling. Witnesses placed you at a physical altercation and a formal assault docket has been opened against you.',
      'Inspector Mogapi speaking—taking swings at citizens or Facebook critics is a criminal offense. Arrange Police Bail or face the Magistrate.',
      'Official arrest notice: a victim reported you for assault following a heated confrontation. Settle station bail or answer the summons in court.',
      'Botswana Police flying squad logged the assault report moments ago. Cooperate now—bail keeps you out of the holding cell until hearing.',
      'Public leaders do not settle comment-section arguments with fists. Central Station has opened an assault docket under your ID.',
      'Senior Inspector calling: the victim brought medical notes and two bystanders. Pay Police Bail or prepare your defense before the Magistrate.',
      'We have a sworn statement naming you as the aggressor in a public scuffle. Post bail immediately or go straight to the Magistrate docket.',
      'Gaborone Central Station: assault charges carry real prison time in Botswana. Choose bail or request your Magistrate Court date.',
      'This is Botswana Police Service. You are named in an active assault complaint—handle station bail now or proceed directly to court.',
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
