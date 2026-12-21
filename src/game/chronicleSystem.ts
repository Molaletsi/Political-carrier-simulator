import { PARTIES } from './constants';
import type {
  ChronicleArticle,
  ChronicleSection,
  GameState,
  LifeLogEntry,
  PartyId,
} from '../types/game';

export type ChronicleRng = () => number;

interface NationalStoryTemplate {
  section: Extract<ChronicleSection, 'economy' | 'parliament' | 'society' | 'rivals'>;
  kicker: string;
  headline: string;
  body: string;
}

const NATIONAL_STORY_BANK: NationalStoryTemplate[] = [
  // ECONOMY & MARKETS
  {
    section: 'economy',
    kicker: 'Markets & Trade',
    headline: 'Diamond Sales Rebound as Antwerp Buyers Lift Q3 Allocations',
    body: 'Global sightholders increased rough stone orders by 11% this quarter, giving Treasury officials modest relief after a sluggish export cycle.',
  },
  {
    section: 'economy',
    kicker: 'Central Bank',
    headline: 'Bank of Botswana Holds Benchmark Rate Amid Food Inflation Drift',
    body: 'Monetary policy hawks cited rising maize meal and diesel prices while manufacturers warned tighter borrowing costs could slow SME expansion.',
  },
  {
    section: 'economy',
    kicker: 'Energy & Power',
    headline: 'Morupule Unit Maintenance Triggers Rolling Evening Outages',
    body: 'Power utility engineers announced a phased six-week overhaul across major substations, urging households and plants to stagger peak loads.',
  },
  {
    section: 'economy',
    kicker: 'Agriculture',
    headline: 'BMC Opens Extra Abattoir Slots Following Strong Seasonal Rains',
    body: 'Ranchers from Ghanzi and Serowe welcomed restored EU beef quota shipments as grazing lands recovered across the central basin.',
  },
  {
    section: 'economy',
    kicker: 'Fiscal Watch',
    headline: 'Pula Edges Stronger Against Rand Ahead of Sovereign Bond Auction',
    body: 'Institutional pension funds are projected to oversubscribe next week’s five-year government bond despite lingering fiscal deficit concerns.',
  },
  {
    section: 'economy',
    kicker: 'Infrastructure',
    headline: 'Rail Freight Corridor Upgrade Secures Regional Transit Financing',
    body: 'Transport ministries signed a cross-border haulage pact expected to trim container delays between inland depots and coastal ports.',
  },
  {
    section: 'economy',
    kicker: 'Employment',
    headline: 'Retail & Construction Sectors Post Mixed Hiring Figures',
    body: 'New labour surveys show brisk demand for licensed electricians and heavy drivers while entry-level graduate placements remain competitive.',
  },
  {
    section: 'economy',
    kicker: 'Mining Desk',
    headline: 'Copper-Silver Exploration Consortia Expand Northwestern Drilling',
    body: 'Two international joint ventures committed fresh capital to feasibility studies after encouraging core samples near the Kalahari belt.',
  },
  // PARLIAMENT & STATE
  {
    section: 'parliament',
    kicker: 'National Assembly',
    headline: 'Heated Debate Over Procurement Thresholds Delays Oversight Bill',
    body: 'Backbenchers demanded stricter digital disclosure for direct-award contracts while committee chairs argued emergency repairs require speed.',
  },
  {
    section: 'parliament',
    kicker: 'Cabinet Desk',
    headline: 'Health Ministry Faces Questions Over Clinic Medicine Supply Delays',
    body: 'Auditor findings highlighted distribution bottlenecks at central medical stores, prompting pledges of third-party logistics reform.',
  },
  {
    section: 'parliament',
    kicker: 'Constitutional Bench',
    headline: 'High Court Upholds Independent Electoral Roll Inspection Rules',
    body: 'Judges affirmed that political agents retain full statutory access to preliminary voter registries prior to constituency nomination day.',
  },
  {
    section: 'parliament',
    kicker: 'Local Government',
    headline: 'District Councils Lobby for Greater Road Maintenance Allocations',
    body: 'Mayors and councillors warned pothole backlogs on rural feeder roads are hurting school buses, clinics, and agricultural market access.',
  },
  {
    section: 'parliament',
    kicker: 'Public Accounts',
    headline: 'Parliamentary Committee Flags Stalled Rural Water Projects',
    body: 'Lawmakers summoned three permanent secretaries to explain cost overruns on borehole reticulation schemes across dryland villages.',
  },
  {
    section: 'parliament',
    kicker: 'Foreign Affairs',
    headline: 'Regional Summit Ends With Accord on Cross-Border Trade Permits',
    body: 'Envoys agreed to digitize customs clearance certificates for hauliers, cutting border queues by an estimated thirty percent.',
  },
  // SOCIETY & INFRASTRUCTURE
  {
    section: 'society',
    kicker: 'Education',
    headline: 'University Enrolment Peaks as STEM Bursary Quotas Tighten',
    body: 'Admissions officers reported record applications for engineering, nursing, and IT diplomas as young citizens pivot toward technical trades.',
  },
  {
    section: 'society',
    kicker: 'Public Health',
    headline: 'Mobile Clinic Rollout Reaches 42 Remote Cattle-Post Settlements',
    body: 'District nursing teams paired maternal care with vaccination drives in a campaign backed by community trusts and local chiefs.',
  },
  {
    section: 'society',
    kicker: 'Transport',
    headline: 'Commuter Rank Expansion Eases Morning Congestion in Gaborone',
    body: 'New shaded loading bays and pedestrian crossings opened along the central corridor after months of commuter complaints.',
  },
  {
    section: 'society',
    kicker: 'Culture & Sport',
    headline: 'National Stadium Packs Out for Thrilling Derby Cup Final',
    body: 'More than twenty-five thousand supporters turned out under floodlights for a dramatic penalty shootout broadcast nationwide.',
  },
  {
    section: 'society',
    kicker: 'Weather Desk',
    headline: 'Meteorology Service Issues Early Flash-Flood Advisory for Lowlands',
    body: 'Heavy convective storms forecast through late month have prompted municipal crews to clear storm drains across low-lying wards.',
  },
  {
    section: 'society',
    kicker: 'Housing Watch',
    headline: 'Urban Rental Prices Climb as Youth Demand Outpaces Starter Units',
    body: 'Property analysts say mid-tier townhouses and secure flats within commuting distance of business hubs recorded the sharpest rent hikes.',
  },
  // RIVAL POLITICS
  {
    section: 'rivals',
    kicker: 'Party Congress',
    headline: 'Opposition Youth Leagues Debate Joint Constituency Strategy',
    body: 'Regional delegates floated a pact to avoid vote-splitting in swing urban wards ahead of the next general election cycle.',
  },
  {
    section: 'rivals',
    kicker: 'Political Beat',
    headline: 'Senior Backbenchers Trade Barbs Over Party Primary Rules',
    body: 'Disputes over delegate accreditation flared at weekend branch meetings, raising speculation of fresh independent candidacies.',
  },
  {
    section: 'rivals',
    kicker: 'Campaign Trail',
    headline: 'Veteran MPs Hold Packed Village Kgotla Tours on Drought Relief',
    body: 'Party strategists raced to secure rural endorsements with promises of borehole rehabilitation, seed packs, and livestock subsidies.',
  },
  {
    section: 'rivals',
    kicker: 'Opinion Poll',
    headline: 'Mid-Term Voter Survey Shows Jobs & Cost of Living Top Priorities',
    body: 'Polling across twelve districts revealed voters weigh household affordability and clean governance ahead of traditional party loyalty.',
  },
  {
    section: 'rivals',
    kicker: 'Coalition Watch',
    headline: 'Small Party Leaders Court Regional Business Chambers',
    body: 'Rising political figures pitched deregulation and SME credit guarantees at closed-door breakfast forums in Francistown and Maun.',
  },
];

function partyShort(state: GameState, pid: PartyId): string {
  if (pid === 'CUSTOM' && state.customParty) return state.customParty.shortCode;
  if (pid === 'IND') return 'IND';
  return PARTIES[pid === 'CUSTOM' ? 'BDP' : pid].shortName;
}

function clamp(n: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, n));
}

function editionForYear(year: number): number {
  return Math.max(1, year - 2025);
}

function pickSectionStory(
  section: Extract<ChronicleSection, 'economy' | 'parliament' | 'society' | 'rivals'>,
  usedHeadlines: Set<string>,
  rng: ChronicleRng
): NationalStoryTemplate {
  const candidates = NATIONAL_STORY_BANK.filter((s) => s.section === section);
  const fresh = candidates.filter((s) => !usedHeadlines.has(s.headline));
  const pool = fresh.length > 0 ? fresh : candidates;
  return pool[Math.floor(rng() * pool.length)] ?? pool[0];
}

/**
 * Generates dynamic, live national front-page journalism tied to the country's actual
 * economic & parliamentary numbers regardless of whether the player did anything notable.
 */
export function generateAnnualChronicleEdition(
  state: GameState,
  rng: ChronicleRng = Math.random
): ChronicleArticle[] {
  const editionNumber = editionForYear(state.year);
  const existingHeadlines = new Set(
    (state.chronicleArticles ?? []).slice(0, 28).map((a) => a.headline)
  );
  const ruling = partyShort(state, state.stateMetrics.rulingPartyId);
  const m = state.stateMetrics;

  const econDynamic =
    m.inflationRate >= 8
      ? {
          section: 'economy' as const,
          kicker: 'Cost of Living',
          headline: `Inflation Hits ${m.inflationRate.toFixed(1)}% as Consumers Tighten Budgets`,
          body: `Economists point to elevated fuel and food baskets with unemployment standing at ${m.unemploymentRate.toFixed(1)}%. Treasury bonds traded cautiously after the morning CPI release.`,
        }
      : m.gdpGrowthRate >= 4.5
      ? {
          section: 'economy' as const,
          kicker: 'Economic Bulletin',
          headline: `National Output Expands ${m.gdpGrowthRate.toFixed(1)}% Amid Trade Momentum`,
          body: `GDP reached $${m.gdp.toFixed(1)}B while Treasury reserves sit at $${Math.round(m.treasury)}M. Private chambers urged sustained infrastructure rollout to lock in gains.`,
        }
      : pickSectionStory('economy', existingHeadlines, rng);

  const parlDynamic =
    m.governmentShutdown
      ? {
          section: 'parliament' as const,
          kicker: 'Statehouse Dispatch',
          headline: `Budget Deadlock Paralyzes Key Ministries Under ${ruling}`,
          body: `With ${m.rulingSeats} ruling seats facing ${m.oppositionSeats} opposition MPs, emergency talks resumed late into the night to restore public service disbursements.`,
        }
      : m.partyUnity < 45
      ? {
          section: 'parliament' as const,
          kicker: 'Parliamentary Desk',
          headline: `Internal Factions Test ${ruling} Majority Ahead of Assembly Vote`,
          body: `Ruling party unity slipped to ${Math.round(m.partyUnity)}%, forcing whips to huddle behind closed doors with swing backbenchers and ${m.independentSeats} independent MP(s).`,
        }
      : pickSectionStory('parliament', existingHeadlines, rng);

  const societyStory = pickSectionStory('society', existingHeadlines, rng);
  const rivalStory = pickSectionStory('rivals', existingHeadlines, rng);

  const raw: NationalStoryTemplate[] = [econDynamic, parlDynamic, societyStory, rivalStory];
  return raw.map((item, idx) => ({
    id: `chr_${state.year}_${editionNumber}_${item.section}_${idx}_${Math.floor(rng() * 9999)}`,
    year: state.year,
    editionNumber,
    section: item.section,
    kicker: item.kicker,
    headline: item.headline,
    body: item.body,
    isPlayerStory: false,
    isLead: idx === 0,
  }));
}

export function generateInitialChronicle(
  state: GameState,
  rng: ChronicleRng = Math.random
): ChronicleArticle[] {
  return generateAnnualChronicleEdition(state, rng);
}

/**
 * Computes whether a private scandal/tabloid/leak actually hits print.
 * Lowered by editor bribes, State House media control, and strong press ties;
 * spiked by high crime heat, rival opposition pressure, or whistleblower exposure.
 */
export function rollPlayerLeak(
  state: GameState,
  baseChance: number,
  rng: ChronicleRng = Math.random
): { leaked: boolean; finalChance: number; suppressedBy?: string } {
  const pressTies = state.pressTies ?? 20;
  const editorBribed = (state.editorBribedYears ?? 0) > 0;
  const stateHouseMedia =
    state.office === 6 || (state.office === 5 && state.route === 'ruling');

  let modifier = 1.0;
  let suppressedBy: string | undefined;

  if (editorBribed) {
    modifier *= 0.25;
    suppressedBy = 'bribed newsroom editor';
  }
  if (stateHouseMedia) {
    modifier *= 0.55;
    suppressedBy = suppressedBy ?? 'State House media desk';
  }
  // Press ties give up to -35% leak reduction
  modifier *= 1 - clamp(pressTies, 0, 100) * 0.0035;

  // High heat or rival intel pressure spikes leak chance
  const heatSpike = (state.crimeHeat ?? 0) >= 55 ? 0.22 : (state.crimeHeat ?? 0) >= 35 ? 0.1 : 0;
  const rivalSpike = (state.rivals?.length ?? 0) > 0 && state.enteredPolitics ? 0.06 : 0;

  const finalChance = Math.min(0.95, Math.max(0.04, baseChance * modifier + heatSpike + rivalSpike));
  const leaked = rng() < finalChance;
  return { leaked, finalChance: Number(finalChance.toFixed(2)), suppressedBy };
}

/**
 * Strict filter for The Chronicle:
 * NEVER publishes routine diary logs (living upkeep, buying a bakkie, attending a lecture,
 * adjusting wages, hiring a worker, winning/losing a small routine tender, minor duties).
 */
export function isChronicleWorthyHeadline(
  category: LifeLogEntry['category'],
  headline: string
): { worthy: boolean; section: ChronicleSection; kicker: string; alwaysPublish: boolean } | null {
  const h = headline.toLowerCase();

  // Explicit routine exclusions — NEVER belong in a national newspaper
  const routinePatterns = [
    'living upkeep',
    'paid rent',
    'hired ',
    'fired ',
    'registered ',
    'purchased ',
    'bought ',
    'enrolled in',
    'attended ',
    'upskill',
    'worked harder',
    'cruised at work',
    'networked with management',
    'salary raise',
    'progress year',
    'loan payment',
    'repaid ',
    'moved to ',
    'moved back',
    'bakkie',
    'wage tier',
    'won tender:',
    'lost tender bid:',
    'duty completed',
    'stockpile',
    'assigned crew',
    'party loyalty',
    'gym',
    'sangoma',
  ];
  // Allow major scandals/raids/exposure even if mentioning words like tender or sangoma
  const isMajorOverride =
    h.includes('exposed') ||
    h.includes('dcec') ||
    h.includes('raid') ||
    h.includes('indict') ||
    h.includes('impeach') ||
    h.includes('arrest') ||
    h.includes('court summons') ||
    h.includes('seized') ||
    h.includes('repossession') ||
    h.includes('disaster:') ||
    h.includes('collapse') ||
    h.includes('fake degree') ||
    h.includes('leaked') ||
    h.includes('whistleblow') ||
    h.includes('affair') ||
    h.includes('tabloid') ||
    h.includes('muti scandal') ||
    h.includes('president') ||
    h.includes('vice president') ||
    h.includes('general election') ||
    h.includes('leader of the opposition') ||
    h.includes('cabinet') ||
    h.includes('appointed minister') ||
    h.includes('survived coup') ||
    h.includes('coup') ||
    h.includes('sabotage') ||
    h.includes('retaliation') ||
    h.includes('leadership feud') ||
    h.includes('expulsion warning') ||
    h.includes('crossed the floor');

  if (!isMajorOverride && routinePatterns.some((p) => h.includes(p))) {
    return null;
  }

  // Historic constitutional milestones (always publish)
  if (
    h.includes('sworn in as president') ||
    h.includes('sworn in as vice president') ||
    h.includes('became president') ||
    h.includes('won general election') ||
    h.includes('leader of the opposition') ||
    h.includes('appointed minister') ||
    h.includes('cabinet appointment') ||
    h.includes('survived coup') ||
    h.includes('crossed the floor') ||
    h.includes('major defection') ||
    h.includes('impeach')
  ) {
    return { worthy: true, section: 'milestone', kicker: 'Historic Edition', alwaysPublish: true };
  }

  // Leadership retaliation & sabotage (always publish)
  if (
    h.includes('sabotage') ||
    h.includes('expulsion warning') ||
    h.includes('leadership feud') ||
    h.includes('leaked brief')
  ) {
    return { worthy: true, section: 'scandal', kicker: 'Party Crisis', alwaysPublish: true };
  }

  // Investigations & lawsuits
  if (
    h.includes('dcec') ||
    h.includes('raid') ||
    h.includes('court summons') ||
    h.includes('garnishee') ||
    h.includes('asset seizure') ||
    h.includes('repossess') ||
    h.includes('indict') ||
    h.includes('kickback') ||
    h.includes('default') ||
    h.includes('disaster:') ||
    h.includes('arrest') ||
    h.includes('lawsuit') ||
    h.includes('audit')
  ) {
    return { worthy: true, section: 'investigation', kicker: 'Investigations Desk', alwaysPublish: true };
  }

  // Private-life tabloids & leaks (gated behind leak probability roll)
  if (
    category === 'scandal' ||
    h.includes('affair') ||
    h.includes('nightlife') ||
    h.includes('tabloid') ||
    h.includes('leaked') ||
    h.includes('whistleblow') ||
    h.includes('fake degree') ||
    h.includes('alimony') ||
    h.includes('child dispute') ||
    h.includes('muti') ||
    h.includes('exposed')
  ) {
    return { worthy: true, section: 'scandal', kicker: 'Tabloid Leak', alwaysPublish: false };
  }

  return null;
}

export function publishChronicleArticle(
  state: GameState,
  article: Omit<ChronicleArticle, 'id' | 'editionNumber'>
): GameState {
  const editionNumber = editionForYear(article.year);
  const full: ChronicleArticle = {
    ...article,
    id: `chr_p_${article.year}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    editionNumber,
  };
  return {
    ...state,
    chronicleArticles: [full, ...(state.chronicleArticles ?? [])].slice(0, 60),
    unreadChronicle: (state.unreadChronicle ?? 0) + 1,
  };
}

export function maybePublishPlayerStory(
  state: GameState,
  params: {
    section: Extract<ChronicleSection, 'scandal' | 'investigation' | 'milestone'>;
    kicker: string;
    headline: string;
    body: string;
    baseLeakChance?: number;
    alwaysPublish?: boolean;
    rng?: ChronicleRng;
  }
): { state: GameState; published: boolean; suppressedBy?: string } {
  const {
    section,
    kicker,
    headline,
    body,
    baseLeakChance = 0.65,
    alwaysPublish = false,
    rng = Math.random,
  } = params;

  if (!alwaysPublish) {
    const check = rollPlayerLeak(state, baseLeakChance, rng);
    if (!check.leaked) {
      return { state, published: false, suppressedBy: check.suppressedBy };
    }
  }

  return {
    state: publishChronicleArticle(state, {
      year: state.year,
      section,
      kicker,
      headline,
      body,
      isPlayerStory: true,
      isLead: section === 'milestone' || section === 'investigation',
    }),
    published: true,
  };
}

/**
 * Bribe an editor for 2 years of suppressed tabloid leak probability & stronger press ties.
 */
export function bribeChronicleEditor(
  state: GameState,
  cost = 18000
): { state: GameState; ok: boolean; message: string } {
  if (state.inPrisonYears > 0) {
    return { state, ok: false, message: 'Cannot meet newsroom editors while in prison.' };
  }
  if (state.bankBalance < cost) {
    return { state, ok: false, message: `Need ${cost.toLocaleString('en-US')} to retain a friendly editor.` };
  }
  return {
    state: {
      ...state,
      bankBalance: state.bankBalance - cost,
      editorBribedYears: Math.max(state.editorBribedYears ?? 0, 2),
      pressTies: clamp((state.pressTies ?? 20) + 18),
      crimeHeat: clamp(state.crimeHeat + 6),
      logs: [
        {
          id: `log_${state.year}_${Math.random().toString(36).slice(2, 9)}`,
          age: state.age,
          year: state.year,
          category: 'finance' as const,
          headline: `Quiet Press Retainer Paid (-$${cost.toLocaleString('en-US')})`,
          detail: 'Friendly editors agreed to spike gossip tips for 2 years (+18 Press Ties, +6 Heat).',
        },
        ...state.logs,
      ].slice(0, 80),
    },
    ok: true,
    message: 'Editors retained for 2 years — tabloid leak odds sharply reduced.',
  };
}
