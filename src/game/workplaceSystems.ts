import type {
  BusinessSectorId,
  GameState,
  JobSectorId,
  LifeLogEntry,
  RumorItem,
  WorkActionId,
  WorkNetworkContact,
  WorkplaceEventKind,
  WorkplaceEventState,
} from '../types/game';
import { ANNUAL_HOUSE_RENT } from './constants';
import {
  attemptForcePromotionReview,
  buildForceJobState,
  promoteForceCareerRank,
} from './forceCareers';

export type WorkRng = () => number;

function clamp(n: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(n)));
}

function fmt(n: number): string {
  return `P${Math.round(n).toLocaleString('en-US')}`;
}

function mkLog(
  age: number,
  year: number,
  category: LifeLogEntry['category'],
  headline: string,
  detail: string
): LifeLogEntry {
  return {
    id: `log_${year}_${Math.random().toString(36).slice(2, 8)}`,
    age,
    year,
    category,
    headline,
    detail,
  };
}

function mkRumor(
  year: number,
  handle: string,
  text: string,
  sentiment: RumorItem['sentiment']
): RumorItem {
  return {
    id: `rum_${year}_${Math.random().toString(36).slice(2, 8)}`,
    handle,
    channel: 'WhatsApp Group',
    text,
    sentiment,
    year,
  };
}

export function inferJobSector(state: GameState): JobSectorId {
  if (state.job?.sector) return state.job.sector;
  const title = (state.job?.title ?? '').toLowerCase();
  if (title.includes('bank') || title.includes('economist') || title.includes('credit')) {
    return 'Banking/Finance';
  }
  if (title.includes('mine') || title.includes('debswana')) return 'Mining';
  if (title.includes('foreman') || title.includes('road') || title.includes('construction')) {
    return 'Construction';
  }
  if (title.includes('engineer')) return 'Engineering';
  if (title.includes('medical') || title.includes('hospital') || title.includes('nurse')) {
    return 'Healthcare';
  }
  if (title.includes('prosecutor') || title.includes('attorney') || title.includes('law')) {
    return 'Law';
  }
  if (title.includes('teacher') || title.includes('education')) return 'Education';
  if (title.includes('ministry') || title.includes('policy') || title.includes('administrative')) {
    return 'Government/Civil Service';
  }
  if (title.includes('guard') || title.includes('security')) return 'Security';
  if (title.includes('it') || title.includes('cyber')) return 'Tech';
  if (title.includes('farm') || title.includes('agri')) return 'Agriculture';
  if (title.includes('news') || title.includes('reporter')) return 'Media';
  return 'Retail';
}

export function mapJobSectorToBusinessSectors(jobSector: JobSectorId): BusinessSectorId[] {
  switch (jobSector) {
    case 'Construction':
    case 'Engineering':
      return ['construction'];
    case 'Mining':
      return ['mining', 'construction'];
    case 'Security':
      return ['security'];
    case 'Agriculture':
      return ['farming'];
    case 'Retail':
      return ['retail'];
    case 'Healthcare':
    case 'Education':
    case 'Tech':
      return ['warehouse', 'transport'];
    case 'Banking/Finance':
    case 'Government/Civil Service':
    case 'Law':
    case 'Media':
      return ['construction', 'transport', 'warehouse'];
    default:
      return [];
  }
}

export function getSectorCompanyAdvantage(
  state: GameState,
  businessSector: BusinessSectorId
): {
  yearsInMatchingSector: number;
  discountPct: number;
  reputationBonus: number;
  tenderBonusPct: number;
  label: string | null;
} {
  const secExp = state.sectorExperienceYears ?? {};
  let matchingYears = 0;
  for (const [jSec, yrs] of Object.entries(secExp) as [JobSectorId, number][]) {
    if ((yrs ?? 0) > 0 && mapJobSectorToBusinessSectors(jSec).includes(businessSector)) {
      matchingYears += yrs ?? 0;
    }
  }
  // Include active job's years if not yet rolled into sectorExperienceYears
  if (state.job) {
    const activeSec = inferJobSector(state);
    if (mapJobSectorToBusinessSectors(activeSec).includes(businessSector)) {
      matchingYears = Math.max(matchingYears, (secExp[activeSec] ?? 0) + (state.job.years > 0 ? 1 : 0));
    }
  }

  const contacts = (state.jobContacts ?? []).filter(
    (c) =>
      mapJobSectorToBusinessSectors(c.sector).includes(businessSector) ||
      c.kind === 'tender_insider'
  );

  if (matchingYears <= 0 && contacts.length === 0) {
    return {
      yearsInMatchingSector: 0,
      discountPct: 0,
      reputationBonus: 0,
      tenderBonusPct: 0,
      label: null,
    };
  }

  const discountPct = Math.min(15, matchingYears * 3 + contacts.length * 2);
  const reputationBonus = Math.min(16, matchingYears * 3 + contacts.length * 4);
  const tenderBonusPct = Math.min(5, Math.floor(matchingYears / 2) + contacts.length * 2);

  return {
    yearsInMatchingSector: matchingYears,
    discountPct,
    reputationBonus,
    tenderBonusPct,
    label: `Sector Insider (-${discountPct}% setup · +${reputationBonus} Rep)`,
  };
}

export function getWorkContactPoliticalBonus(state: GameState): {
  backingBonus: number;
  influenceBonus: number;
  contactCount: number;
} {
  const contacts = state.jobContacts ?? [];
  if (contacts.length === 0) {
    return { backingBonus: 0, influenceBonus: 0, contactCount: 0 };
  }
  const elders = contacts.filter((c) => c.kind === 'party_elder').length;
  const sponsors = contacts.filter((c) => c.kind === 'sponsor').length;
  return {
    backingBonus: Math.min(10, elders * 4 + contacts.length * 2),
    influenceBonus: Math.min(12, sponsors * 4 + contacts.length * 2),
    contactCount: contacts.length,
  };
}

const SECTOR_CONTACTS: Record<
  JobSectorId,
  { name: string; roleTitle: string; kind: WorkNetworkContact['kind']; perkSummary: string }
> = {
  'Banking/Finance': {
    name: 'Director Kgomotso Molefe',
    roleTitle: 'Commercial Credit Director',
    kind: 'sponsor',
    perkSummary: 'Backs private ventures & raises campaign sponsor fundraising.',
  },
  'Government/Civil Service': {
    name: 'Perm. Sec. Lesego Kganetso',
    roleTitle: 'Permanent Secretary (Tender Board)',
    kind: 'tender_insider',
    perkSummary: '+4% public tender standing & party elder credibility.',
  },
  Construction: {
    name: 'Chief Eng. Batho Mogapi',
    roleTitle: 'Civil Works Procurement Lead',
    kind: 'tender_insider',
    perkSummary: 'Cuts Construction startup costs & boosts site bid reputation.',
  },
  Engineering: {
    name: 'Eng. Thapelo Modise',
    roleTitle: 'Principal Infrastructure Consultant',
    kind: 'tender_insider',
    perkSummary: 'Boosts Engineering & Construction company tender standing.',
  },
  Mining: {
    name: 'Exec. Neo Phuthego',
    roleTitle: 'Debswana Procurement Chief',
    kind: 'sponsor',
    perkSummary: 'High-net-worth Mining sponsor & tender credibility.',
  },
  Law: {
    name: 'Adv. Boitumelo Segokgo, SC',
    roleTitle: 'Senior State Counsel',
    kind: 'party_elder',
    perkSummary: 'Protects legal standing & boosts political caucus credibility.',
  },
  Healthcare: {
    name: 'Dr. Masego Ratsie',
    roleTitle: 'Director of Clinical Services',
    kind: 'tender_insider',
    perkSummary: 'Insider edge on medical supply & clinic warehousing tenders.',
  },
  Education: {
    name: 'Principal Kagiso Ndlovu',
    roleTitle: 'Teachers Union Elder',
    kind: 'party_elder',
    perkSummary: 'Grassroots ward endorsement & school supply contacts.',
  },
  Tech: {
    name: 'CTO Lorato Dikgang',
    roleTitle: 'National Digital Infrastructure Lead',
    kind: 'tender_insider',
    perkSummary: 'Edge on ICT procurement & warehouse supply contracts.',
  },
  Security: {
    name: 'Cmdr. Victor Setlhare',
    roleTitle: 'Private Security Licensing Chief',
    kind: 'tender_insider',
    perkSummary: 'Boosts Security company reputation & guard tender odds.',
  },
  Agriculture: {
    name: 'Dir. Odirile Mabua',
    roleTitle: 'Beef & Grain Export Board Member',
    kind: 'sponsor',
    perkSummary: 'Backs Farming startups & rural district backing.',
  },
  Media: {
    name: 'Editor Pule Gabonewe',
    roleTitle: 'Chief Political Correspondent',
    kind: 'party_elder',
    perkSummary: 'Shapes Chronicle headlines & boosts campaign recognition.',
  },
  Retail: {
    name: 'MD Refilwe Tshepo',
    roleTitle: 'Wholesale Supply Syndicate Chair',
    kind: 'sponsor',
    perkSummary: 'Lowers Retail startup friction & expands merchant credit.',
  },
};

export function performWorkAction(
  state: GameState,
  action: WorkActionId,
  rng: WorkRng = Math.random
): { state: GameState; message: string } {
  if (state.inPrisonYears > 0 || state.actionPoints <= 0 || !state.job) {
    return { state, message: 'No active job or action points remaining.' };
  }

  const job = state.job;
  const sector = inferJobSector(state);
  const perf = job.performance ?? 62;
  const boss = job.bossApproval ?? 66;
  const stress = job.stress ?? 20;
  const coworker = job.coworkerRespect ?? 64;
  const health = state.health ?? 88;

  if (action === 'work_hard') {
    const perfGain = 9 + (state.stats.smarts >= 60 ? 3 : 0);
    const bossGain = 5 + (state.stats.integrity >= 55 ? 2 : 0);
    const overtimePay = Math.round(job.salary * 0.08);
    const nextStress = clamp(stress + 15);
    const healthDrop = nextStress >= 75 ? 5 : 2;
    const nextHealth = clamp(health - healthDrop);
    const nextPerf = clamp(perf + perfGain);
    const nextBoss = clamp(boss + bossGain);

    let doctorBill = 0;
    let burnoutNote = '';
    if (nextStress >= 92 && state.bankBalance + overtimePay >= 800) {
      doctorBill = Math.min(1200, state.bankBalance + overtimePay);
      burnoutNote = ` Exhaustion forced an urgent clinic visit (-${fmt(doctorBill)}).`;
    }

    const nextForce =
      job.forceBranch && state.forceCareer?.active
        ? {
            ...state.forceCareer,
            discipline: clamp(state.forceCareer.discipline + 3),
            readiness: clamp(state.forceCareer.readiness + 3),
          }
        : state.forceCareer;

    const msg = `Put in overtime at ${job.title} (+${fmt(overtimePay - doctorBill)} net). Perf ${nextPerf}%, Stress ${nextStress}%.${burnoutNote}`;
    return {
      state: {
        ...state,
        actionPoints: state.actionPoints - 1,
        bankBalance: state.bankBalance + overtimePay - doctorBill,
        health: nextHealth,
        forceCareer: nextForce,
        stats: { ...state.stats, smarts: clamp(state.stats.smarts + 1) },
        job: {
          ...job,
          sector,
          performance: nextPerf,
          bossApproval: nextBoss,
          stress: nextStress,
          coworkerRespect: clamp(coworker + 2),
        },
        logs: [
          mkLog(
            state.age,
            state.year,
            burnoutNote ? 'scandal' : 'career',
            `Worked Hard / Overtime (+${fmt(overtimePay)})`,
            msg
          ),
          ...state.logs,
        ].slice(0, 80),
      },
      message: msg,
    };
  }

  if (action === 'cruise') {
    const nextStress = clamp(stress - 22);
    const nextHealth = clamp(health + 6);
    const nextBoss = clamp(boss - 6);
    const nextPerf = clamp(perf - 4);
    const msg = `Took it easy at ${job.title}. Stress dropped to ${nextStress}% and Health recovered to ${nextHealth}%, though Boss relationship dipped (${nextBoss}%).`;
    return {
      state: {
        ...state,
        actionPoints: state.actionPoints - 1,
        health: nextHealth,
        job: {
          ...job,
          sector,
          performance: nextPerf,
          bossApproval: nextBoss,
          stress: nextStress,
        },
        logs: [
          mkLog(state.age, state.year, 'career', `Cruised Through Workweek`, msg),
          ...state.logs,
        ].slice(0, 80),
      },
      message: msg,
    };
  }

  if (action === 'suck_up') {
    const nextBoss = clamp(boss + 11);
    const nextCoworker = clamp(coworker - 6);
    const nextStress = clamp(stress + 4);
    const gossipTips = [
      `Insider whisper from management: ${sector} budgets are tightening next fiscal cycle.`,
      `Senior HR let slip that qualifications & boss rapport will decide next year's shortlist.`,
      `Management praised your loyalty—rival coworkers grumbled about favoritism.`,
    ];
    const tip = gossipTips[Math.floor(rng() * gossipTips.length)];
    const msg = `Networked closely with management (+11% Boss Relationship -> ${nextBoss}%, -6% Coworker Respect -> ${nextCoworker}%).`;
    return {
      state: {
        ...state,
        actionPoints: state.actionPoints - 1,
        influence: clamp(state.influence + 1),
        unreadWhatsApp: (state.unreadWhatsApp ?? 0) + 1,
        job: {
          ...job,
          sector,
          bossApproval: nextBoss,
          coworkerRespect: nextCoworker,
          stress: nextStress,
        },
        rumors: [mkRumor(state.year, '@OfficeInsiderBW', tip, 'snark'), ...state.rumors].slice(0, 24),
        logs: [
          mkLog(state.age, state.year, 'career', `Schmoozed Management at ${job.title}`, msg),
          ...state.logs,
        ].slice(0, 80),
      },
      message: msg,
    };
  }

  if (action === 'upskill') {
    const workshopFee = Math.min(2500, Math.max(600, Math.round(job.salary * 0.04)));
    if (state.bankBalance < workshopFee) {
      return {
        state,
        message: `Workshop costs ${fmt(workshopFee)} — insufficient cash.`,
      };
    }
    const nextPerf = clamp(perf + 10);
    const nextStress = clamp(stress + 6);
    const prevSecExp = state.sectorExperienceYears?.[sector] ?? 0;
    const nextForceUpskill =
      job.forceBranch && state.forceCareer?.active
        ? {
            ...state.forceCareer,
            discipline: clamp(state.forceCareer.discipline + 4),
            readiness: clamp(state.forceCareer.readiness + 5),
          }
        : state.forceCareer;
    const msg = `Completed ${sector} professional workshop (-${fmt(workshopFee)}): +10% Performance (${nextPerf}%), +2 Smarts, and +1 yr experience credit in ${sector}!`;
    return {
      state: {
        ...state,
        actionPoints: state.actionPoints - 1,
        bankBalance: state.bankBalance - workshopFee,
        forceCareer: nextForceUpskill,
        totalWorkExperienceYears: (state.totalWorkExperienceYears ?? 0) + 1,
        sectorExperienceYears: {
          ...(state.sectorExperienceYears ?? {}),
          [sector]: prevSecExp + 1,
        },
        stats: { ...state.stats, smarts: clamp(state.stats.smarts + 2) },
        job: {
          ...job,
          sector,
          performance: nextPerf,
          stress: nextStress,
        },
        logs: [
          mkLog(state.age, state.year, 'career', `Completed ${sector} Workshop (+1 Yr Exp Credit)`, msg),
          ...state.logs,
        ].slice(0, 80),
      },
      message: msg,
    };
  }

  if (action === 'whistleblow') {
    const exposed = true;
    const firedChance = boss >= 75 ? 0.38 : 0.62;
    const fired = rng() < firedChance;
    const nextIntegrity = clamp(state.stats.integrity + 14);
    const nextApproval = clamp(state.stats.approval + 8);
    const nextInfluence = clamp(state.influence + 6);

    if (fired && exposed) {
      const msg = `Blew the whistle on irregular procurement at ${job.employer ?? job.title}! Public hailed your integrity (+14% Integrity, +8% Approval), but management fired you in retaliation.`;
      return {
        state: {
          ...state,
          actionPoints: state.actionPoints - 1,
          influence: nextInfluence,
          following: state.following + 250,
          nameRecognition: clamp(state.nameRecognition + 6),
          unreadChronicle: (state.unreadChronicle ?? 0) + 1,
          stats: { ...state.stats, integrity: nextIntegrity, approval: nextApproval },
          forceCareer: state.forceCareer?.active
            ? { ...state.forceCareer, active: false, dismissed: true }
            : state.forceCareer,
          job: null,
          logs: [
            mkLog(state.age, state.year, 'news', `Whistleblower Exposed ${sector} Corruption (Fired)`, msg),
            ...state.logs,
          ].slice(0, 80),
        },
        message: msg,
      };
    }

    const msg = `Leaked audit files safely via DCEC protections! Management couldn't touch you (+14% Integrity, +8% Approval, +6 Influence).`;
    return {
      state: {
        ...state,
        actionPoints: state.actionPoints - 1,
        influence: nextInfluence,
        following: state.following + 250,
        nameRecognition: clamp(state.nameRecognition + 5),
        unreadChronicle: (state.unreadChronicle ?? 0) + 1,
        stats: { ...state.stats, integrity: nextIntegrity, approval: nextApproval },
        job: {
          ...job,
          sector,
          whistleblown: true,
          bossApproval: clamp(boss - 18),
          coworkerRespect: clamp(coworker + 12),
        },
        logs: [
          mkLog(state.age, state.year, 'victory', `Blew the Whistle Safely at ${job.title}`, msg),
          ...state.logs,
        ].slice(0, 80),
      },
      message: msg,
    };
  }

  if (action === 'skim_funds') {
    const skimmedBefore = job.skimmedCount ?? 0;
    const caughtRisk = Math.min(0.85, 0.24 + skimmedBefore * 0.16);
    const caught = rng() < caughtRisk;
    if (caught) {
      const msg = `AUDIT CAUGHT YOU SKIMMING! Disciplinary tribunal fired you immediately, added a permanent criminal record, and barred you from all Government/Civil Service jobs.`;
      return {
        state: {
          ...state,
          actionPoints: state.actionPoints - 1,
          crimeHeat: clamp(state.crimeHeat + 18),
          creditScore: clamp(state.creditScore - 45, 300, 850),
          bannedFromGovJobs: true,
          criminalRecord: state.criminalRecord.includes('Workplace Embezzlement')
            ? state.criminalRecord
            : [...state.criminalRecord, 'Workplace Embezzlement'],
          stats: {
            ...state.stats,
            integrity: clamp(state.stats.integrity - 16),
            approval: clamp(state.stats.approval - 10),
          },
          ...(state.forceCareer?.active
            ? {
                retiredRankTitle: null,
                retiredRankAbbrev: null,
                retiredService: null,
                retirementStatus: 'dishonorable' as const,
              }
            : {}),
          forceCareer: state.forceCareer?.active
            ? {
                ...state.forceCareer,
                active: false,
                dismissed: true,
                retiredWithHonor: false,
                honorBranch: undefined,
                honorRankTitle: undefined,
              }
            : state.forceCareer,
          job: null,
          logs: [
            mkLog(state.age, state.year, 'scandal', `CAUGHT SKIMMING: Fired & Banned from Gov Jobs`, msg),
            ...state.logs,
          ].slice(0, 80),
        },
        message: msg,
      };
    }

    const skimCash = Math.max(1800, Math.round(job.salary * (0.16 + rng() * 0.1)));
    const msg = `Quietly padded receipts and ran office assets for a side hustle (+${fmt(skimCash)} cash, +9 Heat, -8% Integrity).`;
    return {
      state: {
        ...state,
        actionPoints: state.actionPoints - 1,
        bankBalance: state.bankBalance + skimCash,
        crimeHeat: clamp(state.crimeHeat + 9),
        stats: { ...state.stats, integrity: clamp(state.stats.integrity - 8) },
        job: {
          ...job,
          sector,
          skimmedCount: skimmedBefore + 1,
          stress: clamp(stress + 8),
        },
        logs: [
          mkLog(state.age, state.year, 'scandal', `Side-Hustle Skim (+${fmt(skimCash)})`, msg),
          ...state.logs,
        ].slice(0, 80),
      },
      message: msg,
    };
  }

  // action === 'ask_raise' (Salary Negotiation OR Rank Promotion)
  if (job.forceBranch && state.forceCareer?.active) {
    const review = attemptForcePromotionReview(
      {
        ...state,
        actionPoints: state.actionPoints - 1,
      },
      rng
    );
    return { state: review.state, message: review.message };
  }

  if (job.salaryFrozen) {
    const nextBoss = clamp(boss - 5);
    const msg = `Management rejected raises due to the economic freeze (-5% Boss Relationship).`;
    return {
      state: {
        ...state,
        actionPoints: state.actionPoints - 1,
        job: { ...job, sector, bossApproval: nextBoss },
        logs: [
          mkLog(state.age, state.year, 'news', `Raise Denied (Economic Freeze)`, msg),
          ...state.logs,
        ].slice(0, 80),
      },
      message: msg,
    };
  }

  const requiredYears = job.level + 1;
  const totalQuals = (state.earnedQualifications ?? []).length + (state.degree ? 1 : 0);
  const canPromote =
    job.level < job.maxLevel &&
    job.years >= requiredYears &&
    perf >= 82 &&
    (job.level < 3 || totalQuals > 0 || state.stats.smarts >= 62);

  if (canPromote) {
    const promoteChance = clamp(
      0.56 + (boss - 58) * 0.006 + (state.stats.smarts - 50) * 0.004,
      0.38,
      0.92
    );
    if (rng() <= promoteChance) {
      const raiseAmt = Math.max(Math.round(job.salary * 0.18), 1200 + job.level * 1500);
      const nextSalary = job.salary + raiseAmt;
      const nextLevel = job.level + 1;
      const msg = `Promoted to Lv.${nextLevel} at ${job.title}! New salary: ${fmt(nextSalary)}/yr.`;
      return {
        state: {
          ...state,
          actionPoints: state.actionPoints - 1,
          creditScore: clamp(state.creditScore + 15, 300, 850),
          influence: clamp(state.influence + 3),
          job: {
            ...job,
            sector,
            level: nextLevel,
            salary: nextSalary,
            years: 0,
            performance: 68,
            bossApproval: clamp(boss + 6),
          },
          logs: [
            mkLog(state.age, state.year, 'victory', `Promoted to Lv.${nextLevel} (${fmt(nextSalary)}/yr)`, msg),
            ...state.logs,
          ].slice(0, 80),
        },
        message: msg,
      };
    }
  }

  // Realistic salary negotiation even between full rank promotions
  if (perf >= 72 && boss >= 62) {
    const fullAccept = rng() < clamp(0.45 + (perf - 70) * 0.012 + (boss - 60) * 0.01, 0.3, 0.88);
    const pct = fullAccept ? 0.11 : 0.05;
    const raiseAmt = Math.max(400, Math.round(job.salary * pct));
    const nextSalary = job.salary + raiseAmt;
    const msg = fullAccept
      ? `Boss accepted your raise pitch! Salary jumped +11% to ${fmt(nextSalary)}/yr.`
      : `Boss countered lower (+5% raise to ${fmt(nextSalary)}/yr) citing tight margins.`;
    return {
      state: {
        ...state,
        actionPoints: state.actionPoints - 1,
        job: {
          ...job,
          sector,
          salary: nextSalary,
          bossApproval: clamp(boss - 2),
          performance: clamp(perf - 4),
        },
        logs: [
          mkLog(state.age, state.year, 'victory', `Negotiated Salary Raise (+${fmt(raiseAmt)}/yr)`, msg),
          ...state.logs,
        ].slice(0, 80),
      },
      message: msg,
    };
  }

  const nextBoss = clamp(boss - 8);
  const msg = `Raise/promotion denied (-8% Boss Relationship -> ${nextBoss}%). Build 72%+ Performance & 62%+ Boss Relationship (or ${requiredYears} yrs service & 82% Perf for promotion).`;
  return {
    state: {
      ...state,
      actionPoints: state.actionPoints - 1,
      job: { ...job, sector, bossApproval: nextBoss },
      logs: [
        mkLog(state.age, state.year, 'scandal', `Raise Request Turned Down`, msg),
        ...state.logs,
      ].slice(0, 80),
    },
    message: msg,
  };
}

export function maybeCreateWorkplaceEvent(
  state: GameState,
  rng: WorkRng = Math.random
): WorkplaceEventState | null {
  if (!state.job || state.inPrisonYears > 0 || state.office > 0) return null;
  const sector = inferJobSector(state);
  const employer = state.job.employer ?? state.job.title;

  const kinds: WorkplaceEventKind[] = [
    'corrupt_invoice',
    'credit_theft',
    'workplace_strike',
    'patronage_pressure',
    'toxic_manager',
    'emergency_crunch',
  ];
  const kind = kinds[Math.floor(rng() * kinds.length)];
  const id = `wpe_${state.year}_${kind}`;

  if (kind === 'corrupt_invoice') {
    return {
      id,
      kind,
      sector,
      employer,
      title: 'Corrupt Supervisor Invoice Offer',
      description: `Your supervisor at ${employer} asks you to quietly sign off on an inflated P180,000 ${sector.toLowerCase()} invoice and offers you a P15,000 cash cut.`,
      choices: [
        { id: 'sign_pocket', label: 'Sign & Pocket P15,000', hint: '+P15,000 cash · +14 Heat · -12 Integrity · DCEC risk' },
        { id: 'refuse_quiet', label: 'Refuse Quietly', hint: '+4 Integrity · -8 Boss Relationship' },
        { id: 'report_dcec', label: 'Report Supervisor to DCEC', hint: '+12 Integrity · +5 Approval · Retaliation risk' },
      ],
    };
  }
  if (kind === 'credit_theft') {
    return {
      id,
      kind,
      sector,
      employer,
      title: 'Office Credit Theft',
      description: `A lazy colleague at ${employer} just presented your months-long ${sector.toLowerCase()} report to the Director as their own work.`,
      choices: [
        { id: 'confront_public', label: 'Confront Them Publicly in Meeting', hint: '+6 Performance · -8 Coworker · Tense room' },
        { id: 'private_proof', label: 'Send Timestamped Proof to Boss', hint: '+9 Performance · +6 Boss Relationship' },
        { id: 'let_slide', label: 'Let It Slide for Peace', hint: '-6 Performance · +6 Coworker · Low stress' },
      ],
    };
  }
  if (kind === 'workplace_strike') {
    return {
      id,
      kind,
      sector,
      employer,
      title: 'Workplace Strike / Union Walkout',
      description: `Workers across ${employer} are walking off the job today over delayed overtime and housing allowances.`,
      choices: [
        { id: 'join_strike', label: 'Join the Picket Line', hint: '+12 Coworker · +4 Approval · -12 Boss Relationship' },
        { id: 'cross_picket', label: 'Cross Picket Line & Work', hint: '+10 Boss Relationship · +P2,200 bonus · -16 Coworker' },
        { id: 'mediate', label: 'Mediate Between Staff & Boss', hint: '+5 Perf · +5 Influence · +4 Smarts' },
      ],
    };
  }
  if (kind === 'patronage_pressure') {
    return {
      id,
      kind,
      sector,
      employer,
      title: 'Political Patronage Pressure',
      description: `A connected ruling party elder phones your office at ${employer} asking you to fast-track his nephew's unqualified application.`,
      choices: [
        { id: 'approve_favor', label: 'Approve the Political Favor', hint: 'Unlocks Party Elder contact · -9 Integrity · +6 Boss' },
        { id: 'reject_merit', label: 'Reject & Enforce Merit Rules', hint: '+9 Integrity · -5 Boss · Elder displeased' },
      ],
    };
  }
  if (kind === 'toxic_manager') {
    return {
      id,
      kind,
      sector,
      employer,
      title: 'Toxic Manager Confrontation',
      description: `Your direct manager at ${employer} publicly berated junior staff again and denied earned leave requests.`,
      choices: [
        { id: 'file_grievance', label: 'Stand Up & File HR Grievance', hint: '+10 Coworker · +5 Integrity · Stress -8' },
        { id: 'keep_quiet', label: 'Keep Head Down & Request Transfer', hint: '+6 Stress · +4 Boss Relationship' },
        { id: 'quit_protest', label: 'Quit in Protest', hint: 'Leave job cleanly · +8 Integrity · +4 Approval' },
      ],
    };
  }
  return {
    id,
    kind: 'emergency_crunch',
    sector,
    employer,
    title: 'Weekend Emergency Crunch',
    description: `A critical national ${sector.toLowerCase()} deadline hit ${employer}. Management offers an P8,000 bonus to pull 36-hour shifts this weekend.`,
    choices: [
      { id: 'crunch_weekend', label: 'Work Weekend (+P8,000 Bonus)', hint: '+P8,000 cash · +8 Perf · +18 Stress · -7 Health' },
      { id: 'protect_health', label: 'Decline & Protect Health', hint: '+8 Health · -10 Stress · -5 Boss Relationship' },
    ],
  };
}

export function resolveWorkplaceEvent(
  state: GameState,
  event: WorkplaceEventState,
  choiceId: string,
  rng: WorkRng = Math.random
): GameState {
  if (!state.job) {
    return { ...state, activeModal: { type: 'none' } };
  }
  const job = state.job;
  const sector = event.sector;
  const boss = job.bossApproval ?? 66;
  const perf = job.performance ?? 62;
  const stress = job.stress ?? 20;
  const coworker = job.coworkerRespect ?? 64;
  const health = state.health ?? 88;

  let next = { ...state, activeModal: { type: 'none' as const } };

  if (event.kind === 'corrupt_invoice') {
    if (choiceId === 'sign_pocket') {
      const busted = rng() < 0.25;
      if (busted) {
        return {
          ...next,
          crimeHeat: clamp(state.crimeHeat + 20),
          bannedFromGovJobs: sector === 'Government/Civil Service' ? true : state.bannedFromGovJobs,
          criminalRecord: [...state.criminalRecord, 'Fraudulent Invoice Kickback'],
          stats: { ...state.stats, integrity: clamp(state.stats.integrity - 18) },
          job: null,
          logs: [
            mkLog(state.age, state.year, 'scandal', 'DCEC Sting on Inflated P180,000 Invoice!', 'You were caught taking the P15,000 kickback and dismissed with a criminal charge.'),
            ...state.logs,
          ].slice(0, 80),
        };
      }
      return {
        ...next,
        bankBalance: state.bankBalance + 15000,
        crimeHeat: clamp(state.crimeHeat + 14),
        stats: { ...state.stats, integrity: clamp(state.stats.integrity - 12) },
        job: { ...job, bossApproval: clamp(boss + 10), stress: clamp(stress + 8) },
        logs: [
          mkLog(state.age, state.year, 'scandal', 'Signed Inflated Invoice (+P15,000 Kickback)', 'Pocketed the cut quietly while DCEC missed the trail (+14 Heat).'),
          ...state.logs,
        ].slice(0, 80),
      };
    }
    if (choiceId === 'report_dcec') {
      const fired = rng() < 0.35;
      return {
        ...next,
        influence: clamp(state.influence + 5),
        stats: {
          ...state.stats,
          integrity: clamp(state.stats.integrity + 12),
          approval: clamp(state.stats.approval + 5),
        },
        job: fired ? null : { ...job, bossApproval: clamp(boss - 20), coworkerRespect: clamp(coworker + 10) },
        logs: [
          mkLog(
            state.age,
            state.year,
            fired ? 'news' : 'victory',
            fired ? 'Reported Corrupt Invoice to DCEC (Squeezed Out)' : 'DCEC Arrested Corrupt Boss After Your Tip',
            fired ? 'Management pushed you out before DCEC finished the docket (+12 Integrity).' : 'DCEC praised your integrity and protected your desk.'
          ),
          ...state.logs,
        ].slice(0, 80),
      };
    }
    return {
      ...next,
      stats: { ...state.stats, integrity: clamp(state.stats.integrity + 4) },
      job: { ...job, bossApproval: clamp(boss - 8) },
      logs: [
        mkLog(state.age, state.year, 'career', 'Refused Corrupt Invoice Quietly', 'Kept hands clean though supervisor grew cold (-8 Boss).'),
        ...state.logs,
      ].slice(0, 80),
    };
  }

  if (event.kind === 'credit_theft') {
    if (choiceId === 'confront_public') {
      return {
        ...next,
        job: { ...job, performance: clamp(perf + 6), coworkerRespect: clamp(coworker - 8), stress: clamp(stress + 7) },
        logs: [
          mkLog(state.age, state.year, 'career', 'Called Out Report Theft in Public', 'Executive team saw the real author (+6 Perf).'),
          ...state.logs,
        ].slice(0, 80),
      };
    }
    if (choiceId === 'private_proof') {
      return {
        ...next,
        job: { ...job, performance: clamp(perf + 9), bossApproval: clamp(boss + 6) },
        logs: [
          mkLog(state.age, state.year, 'victory', 'Sent Version History Proof to Director', 'Boss credited you directly (+9 Perf, +6 Boss).'),
          ...state.logs,
        ].slice(0, 80),
      };
    }
    return {
      ...next,
      job: { ...job, performance: clamp(perf - 6), coworkerRespect: clamp(coworker + 6), stress: clamp(stress - 5) },
      logs: [
        mkLog(state.age, state.year, 'career', 'Let Report Credit Slide', 'Avoided office war at the expense of your visibility.'),
        ...state.logs,
      ].slice(0, 80),
    };
  }

  if (event.kind === 'workplace_strike') {
    if (choiceId === 'join_strike') {
      return {
        ...next,
        stats: { ...state.stats, approval: clamp(state.stats.approval + 4) },
        job: { ...job, coworkerRespect: clamp(coworker + 12), bossApproval: clamp(boss - 12), stress: clamp(stress - 4) },
        logs: [
          mkLog(state.age, state.year, 'career', 'Stood With Striking Coworkers', 'Union comrades respected your solidarity (+12 Coworker Respect, -12 Boss).'),
          ...state.logs,
        ].slice(0, 80),
      };
    }
    if (choiceId === 'cross_picket') {
      return {
        ...next,
        bankBalance: state.bankBalance + 2200,
        job: { ...job, bossApproval: clamp(boss + 10), coworkerRespect: clamp(coworker - 16), stress: clamp(stress + 8) },
        logs: [
          mkLog(state.age, state.year, 'career', 'Crossed Picket Line (+P2,200 Stipend)', 'Management rewarded loyalty; colleagues shunned you.'),
          ...state.logs,
        ].slice(0, 80),
      };
    }
    return {
      ...next,
      influence: clamp(state.influence + 5),
      stats: { ...state.stats, smarts: clamp(state.stats.smarts + 4) },
      job: { ...job, performance: clamp(perf + 5), bossApproval: clamp(boss + 4), coworkerRespect: clamp(coworker + 5) },
      logs: [
        mkLog(state.age, state.year, 'victory', 'Brokered Strike Truce', 'Both sides praised your diplomacy (+5 Influence, +5 Perf).'),
        ...state.logs,
      ].slice(0, 80),
    };
  }

  if (event.kind === 'patronage_pressure') {
    if (choiceId === 'approve_favor') {
      const existing = state.jobContacts ?? [];
      const elderContact: WorkNetworkContact = {
        id: `cnt_patron_${state.year}`,
        name: 'Elder Oaitse Kgosi',
        roleTitle: 'Senior Ruling Caucus Broker',
        kind: 'party_elder',
        sector,
        unlockedYear: state.year,
        perkSummary: 'Remembers favors owed if you ever launch a campaign.',
      };
      return {
        ...next,
        influence: clamp(state.influence + 5),
        stats: { ...state.stats, integrity: clamp(state.stats.integrity - 9) },
        job: { ...job, bossApproval: clamp(boss + 6) },
        jobContacts: existing.some((c) => c.roleTitle === elderContact.roleTitle)
          ? existing
          : [...existing, elderContact],
        logs: [
          mkLog(state.age, state.year, 'news', 'Fast-Tracked Party Elder’s Nephew', 'Gained a connected political broker contact (-9 Integrity).'),
          ...state.logs,
        ].slice(0, 80),
      };
    }
    return {
      ...next,
      stats: { ...state.stats, integrity: clamp(state.stats.integrity + 9) },
      job: { ...job, bossApproval: clamp(boss - 5) },
      logs: [
        mkLog(state.age, state.year, 'victory', 'Blocked Unqualified Patronage Hire', 'Protected merit hiring (+9 Integrity).'),
        ...state.logs,
      ].slice(0, 80),
    };
  }

  if (event.kind === 'toxic_manager') {
    if (choiceId === 'quit_protest') {
      return {
        ...next,
        stats: { ...state.stats, integrity: clamp(state.stats.integrity + 8), approval: clamp(state.stats.approval + 4) },
        job: null,
        logs: [
          mkLog(state.age, state.year, 'career', `Resigned in Protest from ${event.employer}`, 'Left with dignity intact (+8 Integrity, +4 Approval).'),
          ...state.logs,
        ].slice(0, 80),
      };
    }
    if (choiceId === 'file_grievance') {
      return {
        ...next,
        stats: { ...state.stats, integrity: clamp(state.stats.integrity + 5) },
        job: { ...job, coworkerRespect: clamp(coworker + 10), stress: clamp(stress - 8), bossApproval: clamp(boss - 4) },
        logs: [
          mkLog(state.age, state.year, 'career', 'Filed Formal HR Grievance', 'HR issued a warning to your manager (+10 Coworker Respect).'),
          ...state.logs,
        ].slice(0, 80),
      };
    }
    return {
      ...next,
      job: { ...job, bossApproval: clamp(boss + 4), stress: clamp(stress + 6) },
      logs: [
        mkLog(state.age, state.year, 'career', 'Requested Quiet Departmental Transfer', 'Kept peace while waiting for a fresh posting.'),
        ...state.logs,
      ].slice(0, 80),
    };
  }

  // emergency_crunch
  if (choiceId === 'crunch_weekend') {
    return {
      ...next,
      bankBalance: state.bankBalance + 8000,
      health: clamp(health - 7),
      job: { ...job, performance: clamp(perf + 8), bossApproval: clamp(boss + 5), stress: clamp(stress + 18) },
      logs: [
        mkLog(state.age, state.year, 'victory', 'Delivered Emergency Weekend Crunch (+P8,000)', 'Landed P8,000 crunch bonus at steep fatigue cost (-7 Health, +18 Stress).'),
        ...state.logs,
      ].slice(0, 80),
    };
  }

  return {
    ...next,
    health: clamp(health + 8),
    job: { ...job, stress: clamp(stress - 10), bossApproval: clamp(boss - 5) },
    logs: [
      mkLog(state.age, state.year, 'career', 'Declined Crunch to Protect Health', 'Rested and recovered (+8 Health, -10 Stress).'),
      ...state.logs,
    ].slice(0, 80),
  };
}

export function processAnnualWorkplaceTurn(
  state: GameState,
  nextAge: number,
  nextYear: number,
  rng: WorkRng = Math.random
): {
  job: GameState['job'];
  sectorExperienceYears: Partial<Record<JobSectorId, number>>;
  jobContacts: WorkNetworkContact[];
  health: number;
  cashDelta: number;
  extraLogs: LifeLogEntry[];
} {
  const sectorExperienceYears = { ...(state.sectorExperienceYears ?? {}) };
  const jobContacts = [...(state.jobContacts ?? [])];
  let health = state.health ?? 88;
  let cashDelta = 0;
  const extraLogs: LifeLogEntry[] = [];

  if (!state.job || state.inPrisonYears > 0) {
    return {
      job: state.job,
      sectorExperienceYears,
      jobContacts,
      health: clamp(health + 4),
      cashDelta,
      extraLogs,
    };
  }

  const job = { ...state.job };
  const sector = inferJobSector(state);
  job.sector = sector;
  job.years += 1;

  // Track exact years of experience per sector
  const updatedSecExp = (sectorExperienceYears[sector] ?? 0) + 1;
  sectorExperienceYears[sector] = updatedSecExp;

  const stress = job.stress ?? 20;
  const perf = job.performance ?? 62;
  const boss = job.bossApproval ?? 66;

  // Unlock influential NPC network contacts from senior / high-performing roles
  const seniorEnough =
    job.salary >= 60000 || job.level >= 3 || (updatedSecExp >= 3 && perf >= 72);
  const contactTemplate = SECTOR_CONTACTS[sector];
  if (
    seniorEnough &&
    contactTemplate &&
    !jobContacts.some((c) => c.sector === sector && c.roleTitle === contactTemplate.roleTitle)
  ) {
    const newContact: WorkNetworkContact = {
      id: `cnt_${sector.toLowerCase().replace(/[^a-z]/g, '_')}_${nextYear}`,
      name: contactTemplate.name,
      roleTitle: contactTemplate.roleTitle,
      kind: contactTemplate.kind,
      sector,
      unlockedYear: nextYear,
      perkSummary: contactTemplate.perkSummary,
    };
    jobContacts.push(newContact);
    extraLogs.push(
      mkLog(
        nextAge,
        nextYear,
        'victory',
        `Unlocked Network Contact: ${newContact.name}`,
        `${newContact.roleTitle} (${sector}) now knows your track record: ${newContact.perkSummary}`
      )
    );
  }

  // Economy & Retrenchment checks (bad GDP or high unemployment hits private sector)
  const badEconomy =
    state.stateMetrics.gdpGrowthRate < 1.0 || state.stateMetrics.unemploymentRate > 21;
  const isPrivate = sector !== 'Government/Civil Service' && !job.forceBranch;

  if (badEconomy && isPrivate) {
    if (perf < 52 || boss < 45) {
      if (rng() < 0.65) {
        const severance = Math.max(1200, Math.round(job.salary * 0.25));
        cashDelta += severance;
        extraLogs.push(
          mkLog(
            nextAge,
            nextYear,
            'scandal',
            `Retrenched from ${job.title} (+${fmt(severance)} Severance)`,
            `Economic downturn forced layoffs for low-standing staff. Paid 25% severance package.`
          )
        );
        return {
          job: null,
          sectorExperienceYears,
          jobContacts,
          health,
          cashDelta,
          extraLogs,
        };
      }
    }
    if (!job.salaryFrozen) {
      job.salaryFrozen = true;
      extraLogs.push(
        mkLog(
          nextAge,
          nextYear,
          'news',
          `Salary Freeze Announced at ${job.employer ?? job.title}`,
          'Management froze raises this year due to weak national growth.'
        )
      );
    }
  } else if (job.salaryFrozen && state.stateMetrics.gdpGrowthRate >= 2.0) {
    job.salaryFrozen = false;
  }

  // Burnout & Health checks
  if (stress >= 82) {
    health = clamp(health - 12);
    const medicalFee = Math.min(1800, Math.max(0, state.bankBalance));
    cashDelta -= medicalFee;
    job.stress = clamp(stress - 20);
    job.performance = clamp(perf - 6);
    extraLogs.push(
      mkLog(
        nextAge,
        nextYear,
        'scandal',
        `Burnout Alert: Forced Medical Leave (-${fmt(medicalFee)})`,
        `Relentless overtime spiked Stress to ${stress}% and dropped Health to ${health}%. Doctors ordered rest.`
      )
    );
  } else {
    job.stress = clamp(stress - 10);
    if (stress < 50) health = clamp(health + 4);
  }

  if (job.forceBranch && state.forceCareer?.active) {
    const synced = buildForceJobState(
      state.forceCareer.branch,
      state.forceCareer.rankIndex,
      job,
      state.forceCareer
    );
    return {
      job: synced,
      sectorExperienceYears,
      jobContacts,
      health,
      cashDelta,
      extraLogs,
    };
  }

  return {
    job,
    sectorExperienceYears,
    jobContacts,
    health,
    cashDelta,
    extraLogs,
  };
}

export function toggleRentHouse(state: GameState): GameState {
  if (state.inPrisonYears > 0) return state;
  const ownsHome =
    (state.ownedHousingIds ?? []).length > 0 ||
    state.ownedAssets.includes('asset_townhouse') ||
    state.ownedAssets.includes('asset_estate');
  if (ownsHome) return state;

  const currentlyRenting = Boolean(state.isRentingHouse);
  const nextRenting = !currentlyRenting;
  const rentFee = state.annualRentCost ?? ANNUAL_HOUSE_RENT;

  return {
    ...state,
    isRentingHouse: nextRenting,
    rentedHousingId: nextRenting ? state.rentedHousingId ?? 'house_single_room' : null,
    annualRentCost: rentFee,
    rentArrears: nextRenting ? state.rentArrears ?? 0 : 0,
    personalSecurityTier: nextRenting ? state.personalSecurityTier : 0,
    logs: [
      mkLog(
        state.age,
        state.year,
        'finance',
        nextRenting
          ? `Signed House Lease (${fmt(rentFee)}/yr)`
          : 'Moved Back to Family Yard (P0/yr Rent)',
        nextRenting
          ? `Annual rent of ${fmt(rentFee)} applies even if broke (unpaid rent builds debt & eviction risk).`
          : 'Zero housing rent charged while staying in the family yard.'
      ),
      ...state.logs,
    ].slice(0, 80),
  };
}
