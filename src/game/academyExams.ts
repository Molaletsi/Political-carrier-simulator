import type {
  AcademyExamQuestion,
  AcademyExamState,
  ForceBadgeId,
  ForceBranch,
  ForceSpecialistCourseId,
  GameState,
} from '../types/game';

type Rng = () => number;

interface InstructorProfile {
  name: string;
  rankTitle: string;
  rankIndex: number;
  seed: string;
}

const INSTRUCTORS_BY_COURSE: Record<ForceSpecialistCourseId, InstructorProfile> = {
  mil_pilot: {
    name: 'Col. Kabelo Modise',
    rankTitle: 'Chief Flight Instructor',
    rankIndex: 12,
    seed: 'bdf_inst_kabelo_modise',
  },
  mil_paratrooper: {
    name: 'Maj. Tshepo Molefe',
    rankTitle: 'Airborne Jump Master',
    rankIndex: 10,
    seed: 'bdf_inst_tshepo_molefe',
  },
  mil_commando: {
    name: 'Lt Col. Oarabile Dube',
    rankTitle: 'Special Forces Commandant',
    rankIndex: 11,
    seed: 'bdf_inst_oarabile_dube',
  },
  mil_technical_corps: {
    name: 'Maj. Lorato Khumo',
    rankTitle: 'Armour & Engineering Director',
    rankIndex: 10,
    seed: 'bdf_inst_lorato_khumo',
  },
  mil_staff_college: {
    name: 'Brig. Moagi Kgotla',
    rankTitle: 'Defence Staff College Dean',
    rankIndex: 13,
    seed: 'bdf_inst_moagi_kgotla',
  },
  pol_cid: {
    name: 'Snr Supt. Neo Sebego',
    rankTitle: 'Chief Detective Examiner',
    rankIndex: 9,
    seed: 'bps_inst_neo_sebego',
  },
  pol_ssg: {
    name: 'Supt. Thabo Rammidi',
    rankTitle: 'SSG Tactical Commander',
    rankIndex: 8,
    seed: 'bps_inst_thabo_rammidi',
  },
  pol_traffic: {
    name: 'Ch Insp. Mpho Tladi',
    rankTitle: 'Highway Patrol Examiner',
    rankIndex: 6,
    seed: 'bps_inst_mpho_tladi',
  },
  pol_cyber_forensics: {
    name: 'Snr Supt. Lesedi Nko',
    rankTitle: 'Digital Forensics Head',
    rankIndex: 9,
    seed: 'bps_inst_lesedi_nko',
  },
  pol_command_college: {
    name: 'DCP Kgomotso Tau',
    rankTitle: 'Police Command Board Chair',
    rankIndex: 11,
    seed: 'bps_inst_kgomotso_tau',
  },
};

export const HARDEST_ACADEMY_COURSES: ReadonlySet<ForceSpecialistCourseId> = new Set([
  'mil_pilot',
  'mil_commando',
  'mil_staff_college',
  'pol_command_college',
]);

const QUESTION_BANK: Record<ForceSpecialistCourseId, AcademyExamQuestion[]> = {
  mil_pilot: [
    {
      id: 'pilot_q1',
      scenario: 'During a night border patrol near Kasane, your port engine oil pressure drops to zero while crossing low over a village.',
      prompt: 'What is your immediate aviator judgment call?',
      choices: [
        {
          id: 'a',
          text: 'Declare emergency, shut down the failing engine, climb/turn clear of dwellings, and fly the single-engine checklist to the nearest lit strip.',
          correct: true,
          feedback: 'Correct — fly the aircraft first, protect civilians on the ground, and execute disciplined single-engine procedures.',
        },
        {
          id: 'b',
          text: 'Push full throttle on both engines to race straight back to Thebephatshwa before the gauge worsens.',
          correct: false,
          feedback: 'Dangerous — running a starved engine at max power risks seizure and catastrophic fire mid-air.',
        },
        {
          id: 'c',
          text: 'Turn off the radio warning alarm and continue the surveillance orbit until dawn.',
          correct: false,
          feedback: 'Unacceptable — ignoring an oil-pressure failure turns a manageable emergency into a hull loss.',
        },
        {
          id: 'd',
          text: 'Immediately bail out over the river without confirming whether the starboard engine holds thrust.',
          correct: false,
          feedback: 'Premature — abandoning a controllable aircraft puts crew and villages below at needless risk.',
        },
      ],
    },
    {
      id: 'pilot_q2',
      scenario: 'You are on final approach to Maun with a 28-knot gusting crosswind, low reserve fuel, and a VIP convoy waiting on the apron.',
      prompt: 'How do you handle the landing?',
      choices: [
        {
          id: 'a',
          text: 'Brief a strict go-around gate, fly the crab-and-kick stabilized approach, and divert to Francistown only if wind exceeds aircraft limits.',
          correct: true,
          feedback: 'Correct — discipline around stabilized approach gates and hard crosswind limits beats VIP pressure every time.',
        },
        {
          id: 'b',
          text: 'Dive steeply past the threshold without flaps to force the nose wheel down early.',
          correct: false,
          feedback: 'Reckless — unstabilized dive landings collapse landing gear and risk runway excursion.',
        },
        {
          id: 'c',
          text: 'Shut off fuel balance checks and promise tower you will land on the first pass regardless of gusts.',
          correct: false,
          feedback: 'Failure — get-there-itis for VIPs is one of the deadliest causes of military aviation crashes.',
        },
        {
          id: 'd',
          text: 'Hover low over the terminal taxiway to scatter dust and test wind direction visually.',
          correct: false,
          feedback: 'Violates flight safety and damages apron assets.',
        },
      ],
    },
    {
      id: 'pilot_q3',
      scenario: 'A senior political aide radios demanding you cut straight through restricted civil airspace above Gaborone to shave eight minutes off a VIP flight.',
      prompt: 'What order do you give your co-pilot?',
      choices: [
        {
          id: 'a',
          text: 'Refuse the unauthorized shortcut, maintain the cleared air corridor, and log the request with Air Traffic Control.',
          correct: true,
          feedback: 'Correct — aviation safety and sovereign airspace separation outrank political impatience.',
        },
        {
          id: 'b',
          text: 'Drop beneath radar height and sneak through the restricted zone without squawking.',
          correct: false,
          feedback: 'Court-martial offence — flying dark in civil airspace risks mid-air collision.',
        },
        {
          id: 'c',
          text: 'Mute the tower frequency until you clear the city skyline.',
          correct: false,
          feedback: 'Severe breach of flight discipline and international aviation rules.',
        },
        {
          id: 'd',
          text: 'Hand the controls to the aide so they take responsibility if questioned.',
          correct: false,
          feedback: 'Completely illegal and violates pilot-in-command responsibility.',
        },
      ],
    },
  ],
  mil_paratrooper: [
    {
      id: 'para_q1',
      scenario: 'High-altitude wind shear pushes your stick away from the cleared Kalahari drop zone toward a line of acacia thorns and power pylons.',
      prompt: 'How do you direct yourself and the stick?',
      choices: [
        {
          id: 'a',
          text: 'Check canopy clearance, slip perpendicular away from the pylons, prepare a tight Parachute Landing Fall (PLF), and regroup at the downwind rally point.',
          correct: true,
          feedback: 'Correct — avoiding electrical lines takes top priority, followed by controlled PLF and squad accountability.',
        },
        {
          id: 'b',
          text: 'Cut your main risers immediately at 80 metres hoping to land shorter of the pylons.',
          correct: false,
          feedback: 'Fatal error — never cut a functioning canopy at low altitude without reserve clearance.',
        },
        {
          id: 'c',
          text: 'Lock your legs rigidly together to punch straight through the thorn branches.',
          correct: false,
          feedback: 'Stiff legs guarantee broken ankles or femurs instead of rolling out the shock.',
        },
        {
          id: 'd',
          text: 'Unclip your rifle sling and wave both hands to signal the transport pilot to pick you up.',
          correct: false,
          feedback: 'Releases steering toggles when you need full canopy control.',
        },
      ],
    },
    {
      id: 'para_q2',
      scenario: 'Your chute suffers a partial canopy collapse right below exit while a jumper floats close beneath you.',
      prompt: 'Which drill saves both lives?',
      choices: [
        {
          id: 'a',
          text: 'Maintain situational awareness, steer clear of the lower canopy, pull vigorously on risers to clear the twist, and deploy reserve if unresolved by decision altitude.',
          correct: true,
          feedback: 'Correct — disciplined altitude awareness prevents mid-air entanglement and fatal hesitation.',
        },
        {
          id: 'b',
          text: 'Drop your helmet to signal distress and wait passively for the wind to untangle it.',
          correct: false,
          feedback: 'Waiting wastes critical altitude and endangers troops below.',
        },
        {
          id: 'c',
          text: 'Dive directly toward the lower parachute to kick yourself free.',
          correct: false,
          feedback: 'Causes catastrophic double canopy collapse.',
        },
        {
          id: 'd',
          text: 'Pull your reserve chute while keeping your hands crossed over your boots.',
          correct: false,
          feedback: 'Poor body position risks fouling the reserve deployment lines.',
        },
      ],
    },
    {
      id: 'para_q3',
      scenario: 'After a night jump, three troopers land separated from the heavy mortar crate and radio batteries.',
      prompt: 'What is your priority on the ground?',
      choices: [
        {
          id: 'a',
          text: 'Recover and silence parachutes, establish 360-degree security with available troops, send a stealth pair to the beacon, and verify headcount before moving.',
          correct: true,
          feedback: 'Correct — discipline, concealment, and accountability come before hauling heavy kit blindly.',
        },
        {
          id: 'b',
          text: 'Switch on every headlamp and shout names across the bush until everyone replies.',
          correct: false,
          feedback: 'Destroys night security and alerts hostile elements immediately.',
        },
        {
          id: 'c',
          text: 'Leave the missing troopers behind permanently so you reach the ridge early.',
          correct: false,
          feedback: 'Never abandon accountability after an airborne drop.',
        },
        {
          id: 'd',
          text: 'Light a flare next to the abandoned chutes to mark the crate.',
          correct: false,
          feedback: 'Exposes the entire landing zone to counter-attack.',
        },
      ],
    },
  ],
  mil_commando: [
    {
      id: 'cmd_q1',
      scenario: 'Your 6-man team enters a blackout canyon near the northern border; your lead scout spots an armed syndicate ambush line 90 metres ahead before they see you.',
      prompt: 'What is the textbook Special Forces call?',
      choices: [
        {
          id: 'a',
          text: 'Freeze silently, signal hands-down, break contact along the shaded reverse slope, and relay exact coordinates for a deliberate flank or containment.',
          correct: true,
          feedback: 'Correct — surprise belongs to whoever dictates contact; breaking out cleanly beats walking into a kill zone.',
        },
        {
          id: 'b',
          text: 'Order an immediate frontal sprint straight down the canyon floor firing on full auto.',
          correct: false,
          feedback: 'Suicidal — charging an elevated prepared ambush wastes your entire unit.',
        },
        {
          id: 'c',
          text: 'Split the team into six solo runners heading in random compass directions.',
          correct: false,
          feedback: 'Destroys command-and-control and guarantees piecemeal casualties.',
        },
        {
          id: 'd',
          text: 'Radio headquarters on an unencrypted channel loudly arguing about who owns the sector.',
          correct: false,
          feedback: 'Violates radio discipline and broadcasts your position.',
        },
      ],
    },
    {
      id: 'cmd_q2',
      scenario: 'Midnight extraction approaches with a wounded operator, jammed primary radio, and enemy pickups closing in on the dry riverbed.',
      prompt: 'How do you preserve the team?',
      choices: [
        {
          id: 'a',
          text: 'Assign two shooters to bounding overwatch, move the casualty via buddy carry to the pre-briefed backup LZ, and fire the coded IR strobe only during the extraction window.',
          correct: true,
          feedback: 'Correct — PACE communications, bounding security, and strict light discipline bring every operator home.',
        },
        {
          id: 'b',
          text: 'Stand in the open riverbed waving a bright white flashlight until helicopters spot you.',
          correct: false,
          feedback: 'Turns the extraction zone into an illuminated shooting gallery.',
        },
        {
          id: 'c',
          text: 'Leave the wounded operator behind with one magazine so the rest sprint faster.',
          correct: false,
          feedback: 'Immediate Commando washout — unit ethos never abandons a wounded comrade.',
        },
        {
          id: 'd',
          text: 'Throw away your compass and map to lighten load before retreating into thick scrub.',
          correct: false,
          feedback: 'Losing navigation tools in hostile terrain traps the squad.',
        },
      ],
    },
    {
      id: 'cmd_q3',
      scenario: 'Your raid successfully secures a poacher camp, but unarmed village trackers hired by the syndicate are hiding inside the storeroom.',
      prompt: 'What order do you give?',
      choices: [
        {
          id: 'a',
          text: 'Secure and separate combatants from unarmed civilians, apply minimal restraint, render medical aid, and preserve evidence for lawful transfer.',
          correct: true,
          feedback: 'Correct — lethal skill paired with iron restraint under rules of engagement defines true special forces.',
        },
        {
          id: 'b',
          text: 'Treat everyone in the room as an armed threat and clear it with grenades.',
          correct: false,
          feedback: 'War crime and catastrophic breach of Botswana Defence Force rules of engagement.',
        },
        {
          id: 'c',
          text: 'Destroy all documents and let the syndicate boss walk free in exchange for cash.',
          correct: false,
          feedback: 'Treasonous corruption; destroys months of intelligence.',
        },
        {
          id: 'd',
          text: 'Film detainees on a personal smartphone to brag in a WhatsApp group.',
          correct: false,
          feedback: 'Massive OPSEC leak and disciplinary offence.',
        },
      ],
    },
  ],
  mil_technical_corps: [
    {
      id: 'tech_q1',
      scenario: 'Two armoured patrol vehicles break down simultaneously 40 km from depot during heavy rain with one towing winch and limited spare injectors.',
      prompt: 'How do you manage recovery?',
      choices: [
        {
          id: 'a',
          text: 'Establish perimeter security, diagnose fault codes first to repair the lightest fault on site, then tow the immobilized chassis to hardstanding with scheduled convoy escort.',
          correct: true,
          feedback: 'Correct — field triage restores maximum mobility while keeping recovery crews protected.',
        },
        {
          id: 'b',
          text: 'Abandon both vehicles overnight with unlocked hatches and walk back to barracks.',
          correct: false,
          feedback: 'Unacceptable loss of sovereign military assets and sensitive equipment.',
        },
        {
          id: 'c',
          text: 'Swap untested homemade wiring into both engines to force them to crank.',
          correct: false,
          feedback: 'Causes electrical fires and permanent powertrain damage.',
        },
        {
          id: 'd',
          text: 'Leave one crew with zero water while pulling only the commander’s jeep back.',
          correct: false,
          feedback: 'Poor logistics leadership endangers soldiers.',
        },
      ],
    },
    {
      id: 'tech_q2',
      scenario: 'While auditing artillery ammunition crates, you find faded lot numbers and minor moisture damage on three propellant charges.',
      prompt: 'What is the proper engineering directive?',
      choices: [
        {
          id: 'a',
          text: 'Quarantine the affected lot immediately, halt live firing from those crates, tag them clearly, and submit a formal ordnance inspection report.',
          correct: true,
          feedback: 'Correct — unstable propellant causes breech explosions; strict lot quarantine saves gun crews.',
        },
        {
          id: 'b',
          text: 'Load them first during tomorrow’s drill to clear the storage shelf quickly.',
          correct: false,
          feedback: 'Catastrophic safety violation that kills artillery crews.',
        },
        {
          id: 'c',
          text: 'Repaint fresh lot numbers over the faded labels so inspectors pass the magazine.',
          correct: false,
          feedback: 'Falsifying ordnance logs is a serious criminal offence.',
        },
        {
          id: 'd',
          text: 'Burn the damp charges inside the unit trash pit behind the canteen.',
          correct: false,
          feedback: 'Extremely hazardous unauthorized disposal.',
        },
      ],
    },
    {
      id: 'tech_q3',
      scenario: 'A contractor offers an unofficial rebate if you sign off on substandard bridge decking bolts for a rural flood-relief Bailey bridge.',
      prompt: 'What action do you take?',
      choices: [
        {
          id: 'a',
          text: 'Reject the shipment, withhold the completion certificate, document tensile test failures, and escalate through procurement oversight.',
          correct: true,
          feedback: 'Correct — structural integrity protects both soldiers and rural citizens crossing in floodwater.',
        },
        {
          id: 'b',
          text: 'Sign off quietly as long as only light pickup trucks cross first.',
          correct: false,
          feedback: 'Guarantees collapse under supply convoys and civilians.',
        },
        {
          id: 'c',
          text: 'Pocket the rebate and instruct drivers to pray while crossing slowly.',
          correct: false,
          feedback: 'Corruption and criminal negligence.',
        },
        {
          id: 'd',
          text: 'Hide the test sheet and blame the local council if the span shears.',
          correct: false,
          feedback: 'Severe breach of engineering ethics.',
        },
      ],
    },
  ],
  mil_staff_college: [
    {
      id: 'staff_q1',
      scenario: 'Intelligence warns of rising border tension, yet the Treasury slashes fuel reserves by 20% and Parliament demands a public defence brief.',
      prompt: 'What staff recommendation earns the PSC Star?',
      choices: [
        {
          id: 'a',
          text: 'Present a prioritized force-posture plan protecting critical border sectors with combined air-ground surveillance, honest fuel risk trade-offs, and measurable cost controls.',
          correct: true,
          feedback: 'Correct — general staff officers balance operational realism, fiscal honesty, and political accountability.',
        },
        {
          id: 'b',
          text: 'Hide the fuel shortfall completely and guarantee total coverage across every district.',
          correct: false,
          feedback: 'Hollow promises collapse the moment a real border crisis erupts.',
        },
        {
          id: 'c',
          text: 'Threaten publicly to bypass Cabinet if Parliament refuses extra funding.',
          correct: false,
          feedback: 'Violates constitutional civilian oversight of the military.',
        },
        {
          id: 'd',
          text: 'Stand down every border patrol immediately in protest of the budget cut.',
          correct: false,
          feedback: 'Reckless dereliction of national defence.',
        },
      ],
    },
    {
      id: 'staff_q2',
      scenario: 'A charismatic Cabinet Minister privately asks you to deploy BDF trucks to intimidate opposition voters during a heated weekend rally.',
      prompt: 'How does a Staff College graduate respond?',
      choices: [
        {
          id: 'a',
          text: 'Refuse the unlawful partisan order politely but firmly, cite the Defence Force Act, and notify the Commander & Attorney General through written channels.',
          correct: true,
          feedback: 'Correct — the BDF answers to the Constitution and Republic, never to partisan election intimidation.',
        },
        {
          id: 'b',
          text: 'Send unmarked military trucks out of uniform to avoid press cameras.',
          correct: false,
          feedback: 'Unconstitutional abuse of armed force against citizens.',
        },
        {
          id: 'c',
          text: 'Agree on the condition that your battalion receives an unscheduled cash bonus.',
          correct: false,
          feedback: 'Turns the officer corps into a politicized mercenary faction.',
        },
        {
          id: 'd',
          text: 'Leak troop movements onto Facebook to force a street standoff.',
          correct: false,
          feedback: 'Destroys national stability and violates operational security.',
        },
      ],
    },
    {
      id: 'staff_q3',
      scenario: 'Two rival brigade commanders give conflicting casualty and ammunition counts after a joint disaster-relief and security operation.',
      prompt: 'What is your executive command move?',
      choices: [
        {
          id: 'a',
          text: 'Halt premature press releases, dispatch an independent joint audit team to reconcile logs on the ground, and issue one verified factual brief.',
          correct: true,
          feedback: 'Correct — senior command credibility depends on verified facts, never guesswork or favouritism.',
        },
        {
          id: 'b',
          text: 'Pick the report from the commander who is your personal friend and bury the other.',
          correct: false,
          feedback: 'Corrodes institutional trust across the brigade.',
        },
        {
          id: 'c',
          text: 'Average the two numbers randomly and publish them as exact truth.',
          correct: false,
          feedback: 'Unacceptable staff work in life-and-death reporting.',
        },
        {
          id: 'd',
          text: 'Blame the junior clerk publicly before investigating either commander.',
          correct: false,
          feedback: 'Cowardly leadership undermines command accountability.',
        },
      ],
    },
  ],
  pol_cid: [
    {
      id: 'cid_q1',
      scenario: 'You seize a stolen laptop containing bank-transfer records inside a suspect’s flat, while two onlookers shout for immediate inspection.',
      prompt: 'How do you handle the evidence?',
      choices: [
        {
          id: 'a',
          text: 'Wear gloves, photograph in situ, seal inside a tamper-evident bag with serial log & timestamp, and maintain uninterrupted chain of custody.',
          correct: true,
          feedback: 'Correct — broken chain of custody gets ironclad theft cases thrown out in Magistrate Court.',
        },
        {
          id: 'b',
          text: 'Boot up the laptop on the couch and pass it around the onlookers to confirm passwords.',
          correct: false,
          feedback: 'Contaminates digital timestamps and ruins forensic admissibility.',
        },
        {
          id: 'c',
          text: 'Keep the laptop unlocked in your personal car boot over the weekend.',
          correct: false,
          feedback: 'Severe breach of evidence security and prosecutorial standards.',
        },
        {
          id: 'd',
          text: 'Upload screenshots of private emails straight onto social media.',
          correct: false,
          feedback: 'Illegal leak that prejudices the trial.',
        },
      ],
    },
    {
      id: 'cid_q2',
      scenario: 'The prime suspect’s wealthy uncle quietly slides P15,000 into your docket folder and whispers to "lose two witness statements."',
      prompt: 'What is the only professional CID response?',
      choices: [
        {
          id: 'a',
          text: 'Refuse and secure the cash immediately as exhibit evidence, summon a second officer to witness, and add an attempted bribery charge to the docket.',
          correct: true,
          feedback: 'Correct — integrity in the interrogation room keeps Botswana’s courts respected.',
        },
        {
          id: 'b',
          text: 'Take half so the uncle stops bothering you while still asking for a fine.',
          correct: false,
          feedback: 'Bribery and corruption — immediate dismissal and prosecution.',
        },
        {
          id: 'c',
          text: 'Pocket the cash and tell the victim there wasn’t enough proof.',
          correct: false,
          feedback: 'Betrays the badge and obstructs justice.',
        },
        {
          id: 'd',
          text: 'Return the money off-record and advise him to bribe the clerk instead.',
          correct: false,
          feedback: 'Complicity in defeating the ends of justice.',
        },
      ],
    },
    {
      id: 'cid_q3',
      scenario: 'Two eyewitnesses give sharply contradicting descriptions of the getaway car colour and time of a commercial robbery.',
      prompt: 'How do you advance the investigation?',
      choices: [
        {
          id: 'a',
          text: 'Separate witnesses for fresh recorded statements, cross-check CCTV, ANPR cameras, and phone-tower pings before locking onto a suspect.',
          correct: true,
          feedback: 'Correct — human memory fades under stress; objective corroboration builds airtight convictions.',
        },
        {
          id: 'b',
          text: 'Pressure the weaker witness to sign the exact wording of the stronger witness.',
          correct: false,
          feedback: 'Fabricates testimony and collapses under cross-examination.',
        },
        {
          id: 'c',
          text: 'Arrest the nearest bystander wearing a similar jacket to close the quota fast.',
          correct: false,
          feedback: 'Wrongful arrest exposing the Police Service to damages and IA probes.',
        },
        {
          id: 'd',
          text: 'Close the docket as unsolved before requesting nearby shop CCTV.',
          correct: false,
          feedback: 'Gross investigative negligence.',
        },
      ],
    },
  ],
  pol_ssg: [
    {
      id: 'ssg_q1',
      scenario: 'An armed suspect holding two shop clerks hostage refuses to open the steel shutter while a curious crowd gathers across the street.',
      prompt: 'What is the SSG tactical sequence?',
      choices: [
        {
          id: 'a',
          text: 'Cordon a wide perimeter to move civilians out of the line of fire, establish hostage negotiation first, and hold an assault entry strictly as a last resort.',
          correct: true,
          feedback: 'Correct — containment, civilian safety, and de-escalation always precede kinetic entry.',
        },
        {
          id: 'b',
          text: 'Fire blindly through the shutter to scare the suspect into unlocking it.',
          correct: false,
          feedback: 'Catastrophic risk of killing innocent hostages and bystanders.',
        },
        {
          id: 'c',
          text: 'Invite bystanders closer so they can film the standoff live.',
          correct: false,
          feedback: 'Exposes the public to lethal crossfire and broadcasts tactical positions.',
        },
        {
          id: 'd',
          text: 'Charge solo through the front glass door without backup or shields.',
          correct: false,
          feedback: 'Breaks team discipline and leaves hostages unprotected.',
        },
      ],
    },
    {
      id: 'ssg_q2',
      scenario: 'A tense wage protest outside a municipal hall includes mostly peaceful families, plus six agitators throwing rocks near the back gate.',
      prompt: 'What force posture do you order?',
      choices: [
        {
          id: 'a',
          text: 'Maintain a calm shield line, use loudhailer warnings to direct peaceful marchers clear, and isolate/arrest only the specific violent offenders.',
          correct: true,
          feedback: 'Correct — proportional restraint neutralizes agitators without turning an entire community hostile.',
        },
        {
          id: 'b',
          text: 'Deploy heavy tear gas and batons indiscriminately across families and elders.',
          correct: false,
          feedback: 'Excessive force sparks riots, injuries, and constitutional lawsuits.',
        },
        {
          id: 'c',
          text: 'Withdraw every officer completely and let the hall burn.',
          correct: false,
          feedback: 'Abandons public safety duty.',
        },
        {
          id: 'd',
          text: 'Fire live warning shots into the crowd skyward from the roof.',
          correct: false,
          feedback: 'Falling rounds maim or kill innocent bystanders.',
        },
      ],
    },
    {
      id: 'ssg_q3',
      scenario: 'Your tactical team breaches a warehouse only to discover it is empty except for a terrified night guard armed with a wooden broom.',
      prompt: 'What immediate action do you take?',
      choices: [
        {
          id: 'a',
          text: 'Hold fire immediately, clearly identify as Police, lower weapons once safe, verify his ID, and log an after-action review of the faulty intel.',
          correct: true,
          feedback: 'Correct — muzzle discipline and target identification prevent tragic mistaken shootings.',
        },
        {
          id: 'b',
          text: 'Arrest him for obstructing a raid and charge him with possession of a weapon.',
          correct: false,
          feedback: 'Unlawful abuse of authority and wrongful arrest.',
        },
        {
          id: 'c',
          text: 'Plant a spare pocketknife to justify the breached door.',
          correct: false,
          feedback: 'Criminal conspiracy and corruption.',
        },
        {
          id: 'd',
          text: 'Order the team to break every crate inside out of frustration.',
          correct: false,
          feedback: 'Unprofessional conduct triggering Internal Affairs charges.',
        },
      ],
    },
  ],
  pol_traffic: [
    {
      id: 'trf_q1',
      scenario: 'At a night A1 highway roadblock, a speeding sedan blows past the cone line without slowing while an ambulance approaches from behind.',
      prompt: 'What is the safest highway patrol action?',
      choices: [
        {
          id: 'a',
          text: 'Yield the clear lane immediately for the ambulance, broadcast vehicle plates ahead to the next checkpoint, and avoid a reckless high-speed chase through town.',
          correct: true,
          feedback: 'Correct — emergency medical access and coordinated interception protect innocent motorists.',
        },
        {
          id: 'b',
          text: 'Block both lanes horizontally with your patrol van, trapping the ambulance too.',
          correct: false,
          feedback: 'Endangers patients and risks a fatal multi-vehicle pile-up.',
        },
        {
          id: 'c',
          text: 'Step straight into the fast lane waving a baton at the oncoming bumper.',
          correct: false,
          feedback: 'Likely fatal for the officer.',
        },
        {
          id: 'd',
          text: 'Race wrong-way down the highway shoulder with lights off.',
          correct: false,
          feedback: 'Violates pursuit safety doctrine.',
        },
      ],
    },
    {
      id: 'trf_q2',
      scenario: 'A visibly intoxicated VIP driver clips a barrier, hands you his card, and demands you let him drive home unescorted.',
      prompt: 'How do you enforce the Road Traffic Act?',
      choices: [
        {
          id: 'a',
          text: 'Administer a documented breathalyzer test, prevent him from driving further, arrange safe booking/processing, and record body/dash details professionally.',
          correct: true,
          feedback: 'Correct — traffic law protects every family on the road equally, regardless of rank or connections.',
        },
        {
          id: 'b',
          text: 'Salute and send him back onto the highway so you avoid paperwork.',
          correct: false,
          feedback: 'Complicit in any fatal crash he causes minutes later.',
        },
        {
          id: 'c',
          text: 'Accept P800 "fuel money" and tear up the alcohol test slip.',
          correct: false,
          feedback: 'Direct bribery offence.',
        },
        {
          id: 'd',
          text: 'Trade insults on the roadside and smash his windscreen.',
          correct: false,
          feedback: 'Unlawful damage to property and disciplinary breach.',
        },
      ],
    },
    {
      id: 'trf_q3',
      scenario: 'You arrive first at a multi-car collision leaking petrol onto hot tarmac at a busy junction.',
      prompt: 'What comes first on scene?',
      choices: [
        {
          id: 'a',
          text: 'Set warning triangles upwind, shut off ignitions if safe, call Fire/EMS immediately, keep smokers back, and preserve scene marks for crash investigators.',
          correct: true,
          feedback: 'Correct — life safety and fire prevention always precede issuing traffic citations.',
        },
        {
          id: 'b',
          text: 'Begin lecturing both injured drivers about licence renewal fees before calling EMS.',
          correct: false,
          feedback: 'Reckless delay of life-saving care.',
        },
        {
          id: 'c',
          text: 'Drag all wrecked cars onto the footpath before photographing skid marks.',
          correct: false,
          feedback: 'Destroys critical crash reconstruction evidence.',
        },
        {
          id: 'd',
          text: 'Light a flare right inside the leaking fuel puddle to warn traffic.',
          correct: false,
          feedback: 'Causes an immediate explosion.',
        },
      ],
    },
  ],
  pol_cyber_forensics: [
    {
      id: 'cyb_q1',
      scenario: 'A viral leaked screenshot accuses a magistrate of accepting bribes, sparking outrage before prosecutors ask you to authenticate it.',
      prompt: 'What forensic procedure must you run first?',
      choices: [
        {
          id: 'a',
          text: 'Obtain the original source device or server logs lawfully, generate cryptographic SHA-256 hashes, inspect metadata/compression artifacts, and trace origin IP headers.',
          correct: true,
          feedback: 'Correct — viral screenshots are trivial to fake; hashing original data establishes truth in court.',
        },
        {
          id: 'b',
          text: 'Count how many angry Facebook comments agree and declare the screenshot authentic.',
          correct: false,
          feedback: 'Public outrage is never forensic proof.',
        },
        {
          id: 'c',
          text: 'Forward the unverified file to reporters to gauge who reacts nervously.',
          correct: false,
          feedback: 'Unlawful defamation and breaches active investigative confidentiality.',
        },
        {
          id: 'd',
          text: 'Edit the contrast on the original file without making a read-only forensic image.',
          correct: false,
          feedback: 'Destroys source integrity and metadata.',
        },
      ],
    },
    {
      id: 'cyb_q2',
      scenario: 'You confiscate a live suspect’s unlocked smartphone suspected of housing encrypted extortion chats scheduled to auto-wipe.',
      prompt: 'How do you preserve the evidence?',
      choices: [
        {
          id: 'a',
          text: 'Isolate it immediately inside a Faraday bag or Airplane Mode, document screen state, photograph unlock details, and hand off to a write-blocked extraction rig.',
          correct: true,
          feedback: 'Correct — cutting network signals stops remote wipe commands while preserving volatile evidence.',
        },
        {
          id: 'b',
          text: 'Leave Wi-Fi and mobile data active and reply to the extortionist pretending to be the suspect.',
          correct: false,
          feedback: 'Invites immediate remote wiping and violates unauthorized-access rules.',
        },
        {
          id: 'c',
          text: 'Factory-reset the phone first to remove viruses before copying chats.',
          correct: false,
          feedback: 'Permanently destroys every piece of evidence.',
        },
        {
          id: 'd',
          text: 'Power it off and mail it unwrapped to the complainant.',
          correct: false,
          feedback: 'Breaches chain of custody and risks data loss.',
        },
      ],
    },
    {
      id: 'cyb_q3',
      scenario: 'A whistleblower sends anonymized ministry bank-transfer CSVs alleging payroll ghost workers, asking you to keep their name secret.',
      prompt: 'What is the proper cybercrime step?',
      choices: [
        {
          id: 'a',
          text: 'Corroborate the CSV entries independently via court-authorized bank subpoenas and audit logs while safeguarding the whistleblower’s identity.',
          correct: true,
          feedback: 'Correct — independent corroboration turns a tip into prosecutable evidence while protecting sources.',
        },
        {
          id: 'b',
          text: 'Email the whistleblower’s raw IP address straight to the suspected ministry director.',
          correct: false,
          feedback: 'Severe breach exposing the whistleblower to retaliation and tipping off suspects.',
        },
        {
          id: 'c',
          text: 'Delete the CSV file because anonymous tips take too much work.',
          correct: false,
          feedback: 'Dereliction of anti-corruption duty.',
        },
        {
          id: 'd',
          text: 'Hack into personal bank accounts without any warrant or judicial authorization.',
          correct: false,
          feedback: 'Illegal evidence gathering ruins the eventual prosecution.',
        },
      ],
    },
  ],
  pol_command_college: [
    {
      id: 'pcmd_q1',
      scenario: 'On the eve of a high-stakes constituency by-election, a ruling-party official pressures you to arrest an opposition rally speaker without a warrant or docket.',
      prompt: 'What is the lawful executive policing decision?',
      choices: [
        {
          id: 'a',
          text: 'Decline any warrantless political arrest, insist on verifiable evidence and DPP/magistrate review, and record the directive in the official command log.',
          correct: true,
          feedback: 'Correct — Police Commissioner-level officers uphold constitutional neutrality under political pressure.',
        },
        {
          id: 'b',
          text: 'Detain the speaker over the weekend until ballots close, then release quietly.',
          correct: false,
          feedback: 'Unconstitutional abuse of state policing power.',
        },
        {
          id: 'c',
          text: 'Hand the speaker over to party youth activists off the record.',
          correct: false,
          feedback: 'Extreme criminal abdication of policing duty.',
        },
        {
          id: 'd',
          text: 'Suspend patrols in that entire constituency until after voting.',
          correct: false,
          feedback: 'Leaves voters exposed to intimidation and violence.',
        },
      ],
    },
    {
      id: 'pcmd_q2',
      scenario: 'A whistleblower exposes widespread evidence-locker theft inside a regional station commanded by your longtime academy friend.',
      prompt: 'How do you handle the scandal?',
      choices: [
        {
          id: 'a',
          text: 'Recuse yourself from personal influence, appoint an independent Internal Affairs & Auditor-General investigation, protect the whistleblower, and suspend affected custody access.',
          correct: true,
          feedback: 'Correct — institutional integrity outranks personal loyalty every single time.',
        },
        {
          id: 'b',
          text: 'Transfer the whistleblower to a remote post and warn your friend privately to restock the locker.',
          correct: false,
          feedback: 'Obstruction of justice and complicity in corruption.',
        },
        {
          id: 'c',
          text: 'Burn the inventory register to eliminate discrepancies before inspection.',
          correct: false,
          feedback: 'Destroying state records is a serious felony.',
        },
        {
          id: 'd',
          text: 'Ignore it unless a newspaper prints the story first.',
          correct: false,
          feedback: 'Reactive cover-up destroys public faith in the Police Service.',
        },
      ],
    },
    {
      id: 'pcmd_q3',
      scenario: 'Violent robberies surge in Gaborone while overtime funds are exhausted, forcing tough resource trade-offs.',
      prompt: 'What strategic command plan wins the Board?',
      choices: [
        {
          id: 'a',
          text: 'Reallocate desk posts into intelligence-led hotspot patrols, strengthen CID clearance partnerships, publish honest weekly crime metrics, and request targeted supplemental funding.',
          correct: true,
          feedback: 'Correct — data-driven deployment and transparent reporting stretch scarce resources effectively.',
        },
        {
          id: 'b',
          text: 'Stop recording burglary dockets so official crime statistics appear to fall.',
          correct: false,
          feedback: 'Falsifying crime stats deceives the public and leaves victims unprotected.',
        },
        {
          id: 'c',
          text: 'Authorize officers to shake down nightclubs off-ledger to pay fuel bills.',
          correct: false,
          feedback: 'Turns the Police Service into a protection racket.',
        },
        {
          id: 'd',
          text: 'Freeze all emergency response calls after 8 PM nationwide.',
          correct: false,
          feedback: 'Abandons the citizens you swore to protect.',
        },
      ],
    },
  ],
};

const WASHOUT_LINES_MILITARY: string[] = [
  'Dismissed, recruit! The uniform does not hand out wings for guesswork. Back to the line and earn your standards.',
  'Not good enough for my squadron. In the field a single bad call gets soldiers killed—come back sharper.',
  'Take that beret off the wish list. Your judgment cracked under pressure. Log more field time before reapplying.',
  'Selection board verdict: WASHED OUT. Study the doctrine, tighten your discipline, and do not waste my roster next time.',
  'You failed the tactical brief. Pride won’t save a patrol in the bush—earn it from the dirt up.',
  'Negative, officer. Until your instincts match Botswana Defence Force standards, those badges stay locked in my desk.',
];

const WASHOUT_LINES_POLICE: string[] = [
  'Step out of my boardroom. A shield means nothing if your procedure falls apart under pressure.',
  'Washed out! That call would get a clean citizen sued or a rock-solid docket thrown out of court.',
  'Turn in your exam sheet. Botswana Police Service badges are earned by disciplined judgment, never shortcuts.',
  'Not passing on my watch. Go back to the beat, tighten your casework, and face the board when you are ready.',
  'Disappointing showing. One reckless decision in uniform tarnishes every honest officer in the station.',
  'Rejected by the selection panel. Build your field record and clear your head before asking for this pin again.',
];

export function pickNonRepeatingWashoutLine(
  state: Pick<GameState, 'spokenDialogueHistory'>,
  branch: ForceBranch,
  rng: Rng = Math.random
): { line: string; spokenDialogueHistory: Record<string, string[]> } {
  const key = branch === 'military' ? 'academy_washout_military' : 'academy_washout_police';
  const pool = branch === 'military' ? WASHOUT_LINES_MILITARY : WASHOUT_LINES_POLICE;
  const history = state.spokenDialogueHistory ?? {};
  const seen = history[key] ?? [];
  const unseen = pool.filter((l) => !seen.includes(l));
  const candidates = unseen.length > 0 ? unseen : pool;
  const idx = Math.min(candidates.length - 1, Math.floor(rng() * candidates.length));
  const line = candidates[idx];
  const nextSeen = unseen.length > 0 ? [...seen, line] : [line];
  return {
    line,
    spokenDialogueHistory: {
      ...history,
      [key]: nextSeen.slice(-pool.length),
    },
  };
}

function shuffleArray<T>(items: T[], rng: Rng): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function createAcademyExamState(params: {
  courseId: ForceSpecialistCourseId;
  branch: ForceBranch;
  courseTitle: string;
  badgeId: ForceBadgeId;
  discipline: number;
  readiness: number;
  stress: number;
  rng?: Rng;
}): AcademyExamState {
  const rng = params.rng ?? Math.random;
  const instructor = INSTRUCTORS_BY_COURSE[params.courseId];
  const baseQuestions = QUESTION_BANK[params.courseId] ?? QUESTION_BANK.mil_paratrooper;

  // Shuffle both choice order (mandatory so A/B/C/D cannot be memorized)
  const shuffledQuestions: AcademyExamQuestion[] = baseQuestions.map((q) => ({
    ...q,
    choices: shuffleArray(q.choices, rng),
  }));

  const isHardest = HARDEST_ACADEMY_COURSES.has(params.courseId);
  const elitePrepGrace =
    isHardest && params.discipline >= 92 && params.readiness >= 88 && params.stress < 40;
  const requiredCorrect = isHardest ? (elitePrepGrace ? 2 : 3) : 2;

  return {
    courseId: params.courseId,
    branch: params.branch,
    courseTitle: params.courseTitle,
    badgeId: params.badgeId,
    instructorName: instructor.name,
    instructorRankTitle: instructor.rankTitle,
    instructorRankIndex: instructor.rankIndex,
    instructorSeed: instructor.seed,
    requiredCorrect,
    graceApplied: elitePrepGrace,
    questions: shuffledQuestions,
    currentIndex: 0,
    answers: [],
    completed: false,
    passed: false,
    washoutLine: null,
    summaryMessage: null,
  };
}
