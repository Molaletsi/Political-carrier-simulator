import { getCompanyStaffQualityStats } from './businessEmpire';
import type {
  AdChannelId,
  BusinessSectorId,
  CompanyProfile,
  GameState,
  LifeLogEntry,
  PrivateClientJob,
  PrivateJobKind,
} from '../types/game';

export type PrivateRng = () => number;

export interface AdChannelSpec {
  id: AdChannelId;
  label: string;
  cost: number;
  durationYears: number;
  boostStrength: number; // extra jobs & payout lift
  reachLabel: string;
  description: string;
}

export const AD_CHANNELS: AdChannelSpec[] = [
  {
    id: 'newspaper',
    label: 'Local Newspaper',
    cost: 4500,
    durationYears: 1,
    boostStrength: 1,
    reachLabel: 'Moderate Local Reach',
    description: 'Affordable classified & quarter-page ads for neighborhood homeowners and shops.',
  },
  {
    id: 'radio',
    label: 'Radio Station',
    cost: 14000,
    durationYears: 2,
    boostStrength: 2,
    reachLabel: 'Wide Regional Reach',
    description: 'Drive-time spots reaching commuters, estates, and small commercial buyers.',
  },
  {
    id: 'tv',
    label: 'Television (TV)',
    cost: 38000,
    durationYears: 2,
    boostStrength: 3,
    reachLabel: 'Massive National Reach',
    description: 'Prime-time ads attracting malls, corporate estates, and premium high-paying clients.',
  },
];

const PRIVATE_JOB_TEMPLATES: Record<
  BusinessSectorId,
  { onceOff: string[]; ongoing: string[] }
> = {
  construction: {
    onceOff: ['Boundary Wall & Gate Build', 'House Electrical Rewiring', 'Backyard Paving & Roof Fix'],
    ongoing: ['Private Estate Maintenance', 'Office Park Repairs Retainer'],
  },
  security: {
    onceOff: ['Home Alarm & CCTV Install', 'Wedding Event VIP Security'],
    ongoing: ['Mall Security Patrol Contract', 'Gated Estate 24/7 Guarding'],
  },
  transport: {
    onceOff: ['Cross-Town Furniture Haul', 'Event Sound & Gear Delivery'],
    ongoing: ['Supermarket Supply Run', 'School Staff Shuttle Contract'],
  },
  warehouse: {
    onceOff: ['Cold-Chain Stock Sort', 'Palletizing Retail Shipment'],
    ongoing: ['Distributor Storage Lease', 'FMCG Fulfillment Retainer'],
  },
  farming: {
    onceOff: ['Borehole Pump Fix & Trough', 'Bulk Grain Delivery Lot'],
    ongoing: ['Hotel Fresh Produce Supply', 'Butchery Weekly Livestock Contract'],
  },
  tourism: {
    onceOff: ['Corporate Away-Day Safari', 'Private Airport Transfer Group'],
    ongoing: ['Lodge Shuttle Retainer', 'Tour Agency Booking Partnership'],
  },
  retail: {
    onceOff: ['Wedding Bulk Hampers', 'Office Pantry Restock'],
    ongoing: ['Corporate Stationery & Supplies', 'Guesthouse Weekly Restock'],
  },
  mining: {
    onceOff: ['Quarry Aggregate Haul', 'Core Sample Transport'],
    ongoing: ['Regional Gravel Supply', 'Plant Support Retainer'],
  },
};

const PRIVATE_CLIENTS = [
  'Phakalane Estates HOA', 'Kgosi Family Trust', 'Naledi Retail Park', 'Botswana Fresh Mart',
  'Tlotlo Medical Centre', 'Sebele Business Hub', 'Maun River Lodge', 'Gabs Auto Plaza',
  'Letlhakane Ranchers', 'Chobe Villa Group', 'Modise Hardware', 'Broadway Mall Mgmt',
];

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

export function generatePrivateJobsForCompany(
  company: CompanyProfile,
  options?: {
    count?: number;
    adBoostStrength?: number;
    leagueSponsorActive?: boolean;
    rng?: PrivateRng;
  }
): PrivateClientJob[] {
  const rng = options?.rng ?? Math.random;
  const adStrength = options?.adBoostStrength ?? (company.adBoostStrength ?? 0);
  const leagueBoost = options?.leagueSponsorActive ? 2 : 0;
  const repFactor = 0.75 + (company.reputation / 100) * 0.9;
  const baseCount = options?.count ?? 3 + Math.min(3, adStrength) + leagueBoost;

  const tplSet = PRIVATE_JOB_TEMPLATES[company.type] ?? PRIVATE_JOB_TEMPLATES.construction;
  const jobs: PrivateClientJob[] = [];

  for (let i = 0; i < baseCount; i++) {
    const isOngoing = i % 3 === 1;
    const kind: PrivateJobKind = isOngoing ? 'ongoing' : 'once_off';
    const titles = isOngoing ? tplSet.ongoing : tplSet.onceOff;
    const title = titles[Math.floor(rng() * titles.length)] ?? titles[0];
    const clientName = PRIVATE_CLIENTS[Math.floor(rng() * PRIVATE_CLIENTS.length)] ?? 'Local Homeowner';
    const isPremium = (adStrength >= 2 || leagueBoost > 0 || company.reputation >= 55) && rng() < 0.45;

    const basePay = isOngoing ? 22000 + Math.floor(rng() * 28000) : 12000 + Math.floor(rng() * 24000);
    const payout = Math.round(basePay * repFactor * (isPremium ? 1.55 : 1));
    const costToExecute = Math.round(payout * (0.48 + rng() * 0.14));

    jobs.push({
      id: `pj_${company.id}_${Date.now()}_${i}_${Math.floor(rng() * 9999)}`,
      companyId: company.id,
      sector: company.type,
      kind,
      clientName,
      title,
      description: isOngoing
        ? `Multi-year recurring private contract (${2 + Math.floor(rng() * 2)} yrs). Pays every year while staffed.`
        : `Quick one-time private service job for ${clientName}.`,
      payout,
      costToExecute,
      yearsRemaining: isOngoing ? 2 + Math.floor(rng() * 2) : undefined,
      minWorkers: isOngoing ? 3 : 2,
      minReputation: isPremium ? 35 : 0,
      isPremium,
      source: leagueBoost > 0 && i >= 3 ? 'league_sponsor' : adStrength > 0 && i >= 2 ? 'ad' : 'organic',
    });
  }
  return jobs;
}

export function runCompanyAdCampaign(
  state: GameState,
  companyId: string,
  channelId: AdChannelId,
  rng: PrivateRng = Math.random
): { state: GameState; ok: boolean; message: string } {
  const spec = AD_CHANNELS.find((a) => a.id === channelId);
  const comp = state.companies.find((c) => c.id === companyId);
  if (!spec || !comp) return { state, ok: false, message: 'Ad channel or company not found.' };
  if (state.inPrisonYears > 0) return { state, ok: false, message: 'Cannot run ads from prison.' };
  if (state.bankBalance < spec.cost) {
    return { state, ok: false, message: `Need ${fmt(spec.cost)} for ${spec.label} ad campaign.` };
  }

  const nextBoostStrength = Math.max(comp.adBoostStrength ?? 0, spec.boostStrength);
  const bonusJobs = generatePrivateJobsForCompany(comp, {
    count: spec.boostStrength + 1,
    adBoostStrength: nextBoostStrength,
    leagueSponsorActive: Boolean(state.leagueSponsorship),
    rng,
  });

  return {
    state: {
      ...state,
      bankBalance: state.bankBalance - spec.cost,
      popularityScore: clamp((state.popularityScore ?? 15) + (channelId === 'tv' ? 5 : channelId === 'radio' ? 3 : 1)),
      companies: state.companies.map((c) =>
        c.id !== companyId
          ? c
          : {
              ...c,
              adBoostYears: Math.max(c.adBoostYears ?? 0, spec.durationYears),
              adBoostStrength: nextBoostStrength,
              adCampaigns: [
                {
                  id: `ad_${Date.now()}`,
                  channel: channelId,
                  year: state.year,
                  cost: spec.cost,
                  reachLabel: spec.reachLabel,
                },
                ...(c.adCampaigns ?? []),
              ].slice(0, 8),
              privateJobs: [...bonusJobs, ...(c.privateJobs ?? [])].slice(0, 12),
            }
      ),
      logs: [
        mkLog(
          state.age,
          state.year,
          'finance',
          `${comp.name} Advertised on ${spec.label} (-${fmt(spec.cost)})`,
          `${spec.reachLabel}! Attracted ${bonusJobs.length} new private customer inquiries.`
        ),
        ...state.logs,
      ].slice(0, 80),
    },
    ok: true,
    message: `${spec.label} campaign launched! ${bonusJobs.length} new private client requests arrived.`,
  };
}

export function completeOrAcceptPrivateJob(
  state: GameState,
  companyId: string,
  jobId: string,
  mode: 'good' | 'cheap',
  rng: PrivateRng = Math.random
): { state: GameState; ok: boolean; message: string } {
  const comp = state.companies.find((c) => c.id === companyId);
  const job = comp?.privateJobs?.find((j) => j.id === jobId);
  if (!comp || !job) return { state, ok: false, message: 'Private job not found.' };
  if (state.inPrisonYears > 0) return { state, ok: false, message: 'Cannot execute jobs from prison.' };

  const totalWorkers = Object.values(comp.workers).reduce((s, n) => s + (n || 0), 0);
  const staffQ = getCompanyStaffQualityStats(comp);

  if (job.kind === 'ongoing') {
    const activeJob: PrivateClientJob = {
      ...job,
      qualityScore: mode === 'good' ? Math.min(100, 62 + Math.round(staffQ.avgSkill * 0.35)) : 38,
    };
    return {
      state: {
        ...state,
        companies: state.companies.map((c) =>
          c.id !== companyId
            ? c
            : {
                ...c,
                privateJobs: (c.privateJobs ?? []).filter((j) => j.id !== jobId),
                activePrivateContracts: [activeJob, ...(c.activePrivateContracts ?? [])],
                reputation: clamp(c.reputation + (mode === 'good' ? 2 : -1)),
              }
        ),
        logs: [
          mkLog(
            state.age,
            state.year,
            'finance',
            `Signed Ongoing Private Contract: ${job.title}`,
            `${job.clientName} (${fmt(job.payout)}/yr for ${job.yearsRemaining} yrs).`
          ),
          ...state.logs,
        ].slice(0, 80),
      },
      ok: true,
      message: `Signed ${job.clientName} (${fmt(job.payout)}/yr for ${job.yearsRemaining} yrs)!`,
    };
  }

  // Once-off service execution
  const execCost = mode === 'cheap' ? Math.round(job.costToExecute * 0.55) : job.costToExecute;
  const understaffed = totalWorkers < job.minWorkers;
  const profit = job.payout - execCost;

  let repDelta = 0;
  let badReview = false;
  let lawsuit = state.businessLawsuit ?? null;
  let msg = '';

  if (mode === 'good' && !understaffed) {
    repDelta = job.isPremium ? 6 : 4;
    msg = `Delivered "${job.title}" on time (+${fmt(profit)} profit, +${repDelta} Rep)!`;
  } else if (mode === 'cheap' || understaffed) {
    badReview = rng() < (mode === 'cheap' ? 0.68 : 0.45);
    repDelta = badReview ? -8 : -2;
    if (badReview && rng() < 0.28 && !lawsuit) {
      lawsuit = {
        id: `law_priv_${Date.now()}`,
        companyId: comp.id,
        companyName: comp.name,
        kind: 'shoddy_work',
        title: `Client Complaint Suit: ${job.clientName}`,
        description: `Shoddy service on "${job.title}" caused damage; the homeowner filed a civil claim.`,
        claimAmount: Math.round(job.payout * 1.1),
        settlementAmount: Math.round(job.payout * 0.65),
        lawyerFee: Math.round(job.payout * 0.25),
        spawnedYear: state.year,
      };
      msg = `Angry client lawsuit from ${job.clientName}! Banked ${fmt(profit)} but -8 Rep.`;
    } else {
      msg = badReview
        ? `Bad reviews on "${job.title}"! Banked ${fmt(profit)} but Company Rep dropped (${repDelta}).`
        : `Cut corners on "${job.title}" (+${fmt(profit)} profit, ${repDelta} Rep).`;
    }
  }

  return {
    state: {
      ...state,
      bankBalance: Math.max(0, state.bankBalance + profit),
      businessLawsuit: lawsuit,
      companies: state.companies.map((c) =>
        c.id !== companyId
          ? c
          : {
              ...c,
              reputation: clamp(c.reputation + repDelta),
              privateJobs: (c.privateJobs ?? []).filter((j) => j.id !== jobId),
            }
      ),
      logs: [
        mkLog(
          state.age,
          state.year,
          badReview ? 'crisis' : 'finance',
          badReview ? `Bad Private Review: ${job.title}` : `Private Service Done: ${job.title} (+${fmt(profit)})`,
          msg
        ),
        ...state.logs,
      ].slice(0, 80),
    },
    ok: true,
    message: msg,
  };
}

export function processAnnualPrivateClientsTick(
  companies: CompanyProfile[],
  leagueSponsorActive: boolean,
  nextAge: number,
  nextYear: number,
  rng: PrivateRng = Math.random
): {
  companies: CompanyProfile[];
  netCashDelta: number;
  extraLogs: LifeLogEntry[];
} {
  let netCashDelta = 0;
  const extraLogs: LifeLogEntry[] = [];

  const updated = companies.map((comp) => {
    const nextAdYears = Math.max(0, (comp.adBoostYears ?? 0) - 1);
    const nextAdStrength = nextAdYears > 0 ? (comp.adBoostStrength ?? 0) : 0;

    const keptContracts: PrivateClientJob[] = [];
    for (const c of comp.activePrivateContracts ?? []) {
      const annualProfit = c.payout - c.costToExecute;
      netCashDelta += annualProfit;
      const left = (c.yearsRemaining ?? 1) - 1;
      if (c.qualityScore !== undefined && c.qualityScore < 45 && rng() < 0.35) {
        extraLogs.push(
          mkLog(
            nextAge,
            nextYear,
            'crisis',
            `Lost Private Contract: ${c.clientName}`,
            `Client cancelled "${c.title}" over poor service quality.`
          )
        );
        continue;
      }
      if (left > 0) {
        keptContracts.push({ ...c, yearsRemaining: left });
      } else {
        extraLogs.push(
          mkLog(
            nextAge,
            nextYear,
            'finance',
            `Private Contract Completed: ${c.title} (+${fmt(annualProfit)})`,
            `Successfully finished multi-year agreement with ${c.clientName}.`
          )
        );
      }
    }

    const freshJobs = generatePrivateJobsForCompany(
      { ...comp, adBoostStrength: nextAdStrength },
      { adBoostStrength: nextAdStrength, leagueSponsorActive, rng }
    );

    return {
      ...comp,
      adBoostYears: nextAdYears,
      adBoostStrength: nextAdStrength,
      activePrivateContracts: keptContracts,
      privateJobs: freshJobs,
    };
  });

  return { companies: updated, netCashDelta, extraLogs };
}
