import React, { useState } from 'react';
import {
  PORTFOLIO_LABELS,
  SECURITY_TIER_SPECS,
} from '../game/constants';
import {
  HOUSING_CATALOG,
  NO_HOME_CHILD_NOTICE,
  OFFICIAL_RESIDENCE_SPECS,
  PARTY_VENUES,
  WEDDING_TIERS,
  breakUpSocialNpc,
  buyHousingProperty,
  canHaveChildNow,
  canUpgradeHomeSecurityNow,
  dateSocialNpc,
  evaluateMortgageEligibility,
  evaluateSocialAttraction,
  formatMoney,
  getCitizensPool,
  getCurrentResidenceSummary,
  getDisplayedWealthAndStatus,
  getEffectivePersonalProtectionPct,
  getHousingBillingSummary,
  getOwnedHousingIds,
  getPoliticiansPool,
  getPopularityElectionBonusPct,
  getPrimaryOwnedHousingSpec,
  getPrivateHomeRentalIncome,
  getTenantInfoForHouse,
  getUnusedLifestyleAssetSpecs,
  getWeddingCost,
  hasAnyHome,
  hireSocialNpc,
  isRestrictedFromRomance,
  moveBackToFamilyYard,
  partyWithSocialNpc,
  rentHousingProperty,
  sellHousingProperty,
  sellLifestyleAsset,
  setPrimaryOwnedHouse,
  spendTimeWithSpouse,
  toggleRentOutPrivateHome,
  assaultPerson,
  borrowFromAlly,
  computeAllyBorrowOffer,
  getActiveLoans,
  getAllyWealthTier,
  getNpcGrudge,
  hasDefaultHistoryWithLender,
  isPlayerSpouse,
  isServingInForce,
  policeAbusePower,
  policeArrestCitizen,
  policeStopAndSearch,
  repayAllyLoan,
  savePhoneContact,
  startDialogueSession,
} from '../game/engine';
import { SportsLeaguePanel } from './SportsLeaguePanel';
import { ShowroomPanel } from './ShowroomPanel';
import { CharacterAvatar } from './CharacterAvatar';
import { inferNpcGender, resolveAvatarMoodFromContext } from '../game/avatarTraits';
import { PARTIES } from '../game/constants';
import type { GameState, HousingPropertyId, PartyId, SecurityTier, WeddingTierId } from '../types/game';
import { HomePlotDiorama } from './HomePlotDiorama';
import { HouseIllustration, type HouseVisualId } from './HouseIllustration';
import { VehicleIllustration, type VehicleModelId } from './VehicleIllustration';
import {
  AlertTriangle,
  Baby,
  Banknote,
  BookmarkCheck,
  Building2,
  Car,
  CheckCircle2,
  Crown,
  Eye,
  Flame,
  Heart,
  Home,
  KeyRound,
  Lock,
  MapPin,
  MessageCircle,
  Phone,
  PhoneCall,
  Plane,
  Shield,
  ShieldCheck,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';

interface NetworkTabProps {
  state: GameState;
  onUpdateState: (next: GameState) => void;
  onOpenPhoneTab?: () => void;
  onGiftAlly: (npcId: string, gift: 'cash' | 'car' | 'plot') => void;
  onBuyLifestyleAsset: (assetId: string) => void;
  onUpgradePersonalSecurity: (tier: SecurityTier) => void;
  onToggleStateGuardBeefUp: () => void;
  onBuyNpcIntel: (npcId: string) => void;
  onBribeNpcToDefect: (npcId: string) => void;
  onOpenPersonnelModal: () => void;
  onMarry: () => void;
  onHaveChild: () => void;
  onStartAffair: () => void;
  onDesignateHeir: (childId: string) => void;
}

type NetworkSubTab = 'lifestyle' | 'people' | 'friends' | 'family';

export const NetworkTab: React.FC<NetworkTabProps> = ({
  state,
  onUpdateState,
  onOpenPhoneTab,
  onGiftAlly,
  onBuyLifestyleAsset,
  onUpgradePersonalSecurity,
  onToggleStateGuardBeefUp,
  onBuyNpcIntel,
  onBribeNpcToDefect,
  onOpenPersonnelModal,
  onMarry,
  onHaveChild,
  onStartAffair,
  onDesignateHeir,
}) => {
  const [subTab, setSubTab] = useState<NetworkSubTab>('lifestyle');
  const [assetsView, setAssetsView] = useState<'showroom' | 'security_housing'>('showroom');
  const [peopleSubTab, setPeopleSubTab] = useState<'citizen' | 'politician' | 'allies'>('citizen');
  const [weddingTier, setWeddingTier] = useState<WeddingTierId>('classic');
  const [showSports, setShowSports] = useState(false);
  const [familyFeedback, setFamilyFeedback] = useState<string | null>(null);
  const [housingFeedback, setHousingFeedback] = useState<{
    tone: 'emerald' | 'amber' | 'rose';
    text: string;
  } | null>(null);
  const [confirmSellHouseId, setConfirmSellHouseId] = useState<HousingPropertyId | null>(null);
  const [confirmSellAssetId, setConfirmSellAssetId] = useState<string | null>(null);
  const [childGateError, setChildGateError] = useState<string | null>(null);
  const [peopleFeedback, setPeopleFeedback] = useState<{
    tone: 'emerald' | 'amber' | 'rose';
    text: string;
  } | null>(null);
  const [selectedVenueNpcId, setSelectedVenueNpcId] = useState<string | null>(null);
  const [selectedBorrowNpcId, setSelectedBorrowNpcId] = useState<string | null>(null);
  const [borrowAmount, setBorrowAmount] = useState<number>(5000);
  const [peopleSearch, setPeopleSearch] = useState('');

  const ap = state.actionPoints;
  const locked = state.inPrisonYears > 0;

  const residence = getCurrentResidenceSummary(state);
  const billing = getHousingBillingSummary(state);
  const secAccess = canUpgradeHomeSecurityNow(state);
  const protectionPct = getEffectivePersonalProtectionPct(state);
  const hasHome = hasAnyHome(state);
  const childCheck = canHaveChildNow(state);
  const ownedHousingIds = getOwnedHousingIds(state);
  const primaryOwned = getPrimaryOwnedHousingSpec(state);
  const rentedOutIds = state.rentedOutHousingIds ?? [];
  const otherAssets = getUnusedLifestyleAssetSpecs(state);
  const currentSec = SECURITY_TIER_SPECS[state.personalSecurityTier];

  const topAllies = state.personnel.filter((p) => p.alive && !p.retired).slice(0, 8);
  const otherAssetUpkeep = otherAssets.reduce((sum, spec) => {
    return sum + (state.ownedAssets.includes(spec.id) ? spec.upkeep : 0);
  }, 0);

  const handleRent = (houseId: HousingPropertyId) => {
    const res = rentHousingProperty(state, houseId);
    setHousingFeedback({
      tone: res.ok ? 'emerald' : 'rose',
      text: res.message,
    });
    if (res.ok) {
      setChildGateError(null);
      onUpdateState(res.state);
    }
  };

  const handleBuy = (houseId: HousingPropertyId, mode: 'cash' | 'mortgage') => {
    const res = buyHousingProperty(state, houseId, mode);
    setHousingFeedback({
      tone: res.ok ? 'emerald' : 'rose',
      text: res.message,
    });
    if (res.ok) {
      setChildGateError(null);
      onUpdateState(res.state);
    }
  };

  const handleMoveToFamilyYard = () => {
    const res = moveBackToFamilyYard(state);
    setHousingFeedback({
      tone: res.ok ? 'amber' : 'rose',
      text: res.message,
    });
    if (res.ok) {
      onUpdateState(res.state);
    }
  };

  const handleToggleRentOut = (houseId: HousingPropertyId) => {
    const res = toggleRentOutPrivateHome(state, houseId);
    setHousingFeedback({
      tone: res.ok ? 'emerald' : 'rose',
      text: res.message,
    });
    if (res.ok) {
      onUpdateState(res.state);
    }
  };

  const handleSetPrimary = (houseId: HousingPropertyId) => {
    const res = setPrimaryOwnedHouse(state, houseId);
    setHousingFeedback({
      tone: res.ok ? 'emerald' : 'rose',
      text: res.message,
    });
    if (res.ok) {
      onUpdateState(res.state);
    }
  };

  const handleSellHouse = (houseId: HousingPropertyId) => {
    const res = sellHousingProperty(state, houseId);
    setHousingFeedback({
      tone: res.ok ? 'emerald' : 'rose',
      text: res.message,
    });
    if (res.ok) {
      onUpdateState(res.state);
    }
  };

  const handleSellLifestyleAsset = (assetId: string) => {
    const res = sellLifestyleAsset(state, assetId);
    setHousingFeedback({
      tone: res.ok ? 'emerald' : 'rose',
      text: res.message,
    });
    if (res.ok) {
      onUpdateState(res.state);
    }
  };

  const handleHaveChildClick = () => {
    if (!childCheck.allowed) {
      setChildGateError(NO_HOME_CHILD_NOTICE);
      onHaveChild();
      return;
    }
    setChildGateError(null);
    onHaveChild();
  };

  const officialSpec =
    residence.officialTier !== 'none'
      ? OFFICIAL_RESIDENCE_SPECS[residence.officialTier]
      : null;

  if (showSports) {
    return (
      <div className="p-3.5">
        <SportsLeaguePanel
          state={state}
          onUpdateState={onUpdateState}
          onClose={() => setShowSports(false)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-3 p-3.5">
      <div className="flex justify-end">
        <button
          type="button"
          data-testid="life-open-sports-btn"
          onClick={() => setShowSports(true)}
          className="btn-civic inline-flex items-center gap-1.5 rounded-full bg-[#FACC15] px-3 py-1 text-[11px] font-black text-[#1E293B] shadow-xs hover:brightness-95"
        >
          <Trophy className="h-3.5 w-3.5" />
          <span>Sports / Soccer League</span>
        </button>
      </div>
      {/* Current Residence, Family Yard & Dynamic Home Plot Diorama */}
      <section
        data-testid="residence-summary-card"
        className={`rounded-2xl border-2 p-3 shadow-sm space-y-2.5 ${
          residence.officialTier === 'state_house'
            ? 'border-amber-400 bg-amber-50/40'
            : residence.officialTier !== 'none'
            ? 'border-[#15803D]/50 bg-emerald-50/40'
            : residence.mode === 'family_yard'
            ? 'border-slate-300 bg-white'
            : 'border-[#15803D]/35 bg-white'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#15803D]">
              {residence.officialTier !== 'none' ? (
                <Building2 className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <Home className="h-3.5 w-3.5 shrink-0" />
              )}
              <span className="truncate">
                {residence.officialTier !== 'none'
                  ? 'Official Residence'
                  : residence.mode === 'family_yard'
                  ? 'Family Yard · Household'
                  : residence.mode === 'owned'
                  ? 'Private Owned Residence'
                  : 'Rented Residence'}
              </span>
            </div>
            <h2 className="mt-0.5 text-sm font-extrabold text-[#1E293B] leading-tight">
              {residence.title}
            </h2>
            <p className="mt-0.5 text-[11px] text-slate-600">{residence.subtitle}</p>
          </div>

          {residence.mode === 'rented' && (
            <button
              type="button"
              disabled={locked}
              onClick={handleMoveToFamilyYard}
              className="btn-civic shrink-0 rounded-xl border border-slate-300 bg-[#FAFAF9] px-2.5 py-1.5 text-[10px] font-extrabold text-slate-700 hover:border-amber-500 hover:bg-amber-50 disabled:opacity-45"
            >
              Move Back to Family Yard
            </button>
          )}
        </div>

        <HomePlotDiorama state={state} />

        {/* Residence Annual Metrics */}
        <div className="grid grid-cols-3 gap-1.5 text-center">
          <div className="rounded-lg border border-slate-200 bg-[#FAFAF9] px-2 py-1.5">
            <div className="text-[9px] font-bold uppercase text-slate-500">Annual Rent</div>
            <div className="font-mono-tabular text-[11px] font-extrabold text-[#1E293B]">
              P{billing.rentCharge.toLocaleString('en-US')}
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-[#FAFAF9] px-2 py-1.5">
            <div className="text-[9px] font-bold uppercase text-slate-500">Home Upkeep</div>
            <div className="font-mono-tabular text-[11px] font-extrabold text-[#1E293B]">
              P{billing.propertyUpkeep.toLocaleString('en-US')}
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-[#FAFAF9] px-2 py-1.5">
            <div className="text-[9px] font-bold uppercase text-slate-500">Rental Income</div>
            <div className="font-mono-tabular text-[11px] font-extrabold text-[#15803D]">
              +P{billing.rentalIncome.toLocaleString('en-US')}
            </div>
          </div>
        </div>

        {officialSpec && (
          <div className="flex flex-wrap gap-1.5">
            {officialSpec.features.map((feat) => (
              <span
                key={feat}
                className={`rounded-md px-2 py-0.5 text-[9.5px] font-extrabold ${
                  residence.officialTier === 'state_house'
                    ? 'bg-amber-100 text-[#92400E]'
                    : 'bg-emerald-100 text-[#15803D]'
                }`}
              >
                {feat}
              </span>
            ))}
          </div>
        )}

        {(state.rentArrears ?? 0) > 0 && residence.mode === 'rented' && (
          <div className="flex items-start gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-2.5 py-2 text-[11px] font-bold text-rose-700">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
            <span>
              Rent arrears: P{(state.rentArrears ?? 0).toLocaleString('en-US')}. Falling further behind
              risks eviction back to the Family Yard.
            </span>
          </div>
        )}

        {(housingFeedback || state.housingNotice) && (() => {
          const text = housingFeedback?.text ?? state.housingNotice ?? '';
          const inferredTone =
            housingFeedback?.tone ??
            (/need to rent or buy|vacated|family yard/i.test(text) ? 'amber' : 'emerald');
          return (
            <div
              className={`rounded-xl border px-2.5 py-2 text-[11px] font-bold ${
                inferredTone === 'rose'
                  ? 'border-rose-300 bg-rose-50 text-rose-700'
                  : inferredTone === 'amber'
                  ? 'border-amber-300 bg-amber-50 text-[#92400E]'
                  : 'border-emerald-300 bg-emerald-50 text-[#15803D]'
              }`}
            >
              {text}
            </div>
          );
        })()}
      </section>

      {/* Segmented Sub-Navigation */}
      <div className="grid grid-cols-4 gap-1 rounded-xl border border-emerald-700/20 bg-white p-1 shadow-xs">
        <button
          type="button"
          onClick={() => setSubTab('lifestyle')}
          className={`btn-civic rounded-lg py-2 px-1 text-[10px] font-extrabold transition-colors whitespace-nowrap ${
            subTab === 'lifestyle'
              ? 'bg-[#15803D] text-white shadow-xs'
              : 'text-slate-600 hover:bg-emerald-50'
          }`}
        >
          Assets
        </button>
        <button
          type="button"
          data-testid="network-subtab-people"
          onClick={() => setSubTab('people')}
          className={`btn-civic rounded-lg py-2 px-1 text-[10px] font-extrabold transition-colors whitespace-nowrap ${
            subTab === 'people'
              ? 'bg-[#15803D] text-[#FACC15] shadow-xs'
              : 'text-slate-600 hover:bg-emerald-50'
          }`}
        >
          People
        </button>
        <button
          type="button"
          onClick={() => setSubTab('friends')}
          className={`btn-civic rounded-lg py-2 px-1 text-[10px] font-extrabold transition-colors whitespace-nowrap ${
            subTab === 'friends'
              ? 'bg-[#FACC15] text-[#1E293B] shadow-xs'
              : 'text-slate-600 hover:bg-amber-50'
          }`}
        >
          Allies
        </button>
        <button
          type="button"
          onClick={() => setSubTab('family')}
          className={`btn-civic rounded-lg py-2 px-1 text-[10px] font-extrabold transition-colors whitespace-nowrap ${
            subTab === 'family'
              ? 'bg-[#2563EB] text-white shadow-xs'
              : 'text-slate-600 hover:bg-blue-50'
          }`}
        >
          Family
        </button>
      </div>

      {/* SUBTAB: PEOPLE & SOCIAL CIRCLE (Citizens | Politicians | Allies) */}
      {subTab === 'people' && (() => {
        const citizens = getCitizensPool(state);
        const politicians = getPoliticiansPool(state);
        const allies = [
          ...citizens.filter((p) => Boolean(p.isAlly)),
          ...politicians.filter((p) => Boolean(p.isAlly)),
        ];
        const baseVisiblePeople =
          peopleSubTab === 'allies'
            ? allies
            : peopleSubTab === 'politician'
            ? politicians
            : citizens;
        const q = peopleSearch.trim().toLowerCase();
        const visiblePeople = q
          ? baseVisiblePeople.filter(
              (p) =>
                p.name.toLowerCase().includes(q) ||
                p.roleTitle.toLowerCase().includes(q) ||
                p.town.toLowerCase().includes(q) ||
                (p.partyCode ?? '').toLowerCase().includes(q)
            )
          : baseVisiblePeople;
        const statusSummary = getDisplayedWealthAndStatus(state);
        const electionBonus = getPopularityElectionBonusPct(state);
        return (
          <div className="space-y-3" data-testid="people-directory-panel">
            {/* Popularity & Displayed Status Card */}
            <section className="rounded-2xl border-2 border-[#15803D]/30 bg-white p-3 shadow-xs space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#15803D]">
                  <Users className="h-4 w-4" />
                  <span>Popularity &amp; Social Standing</span>
                </div>
                <span className="font-mono-tabular text-xs font-extrabold text-[#15803D]">
                  {statusSummary.popularity}/100
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-emerald-100">
                <div
                  className="h-full rounded-full bg-[#15803D]"
                  style={{ width: `${Math.min(100, statusSummary.popularity)}%` }}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] text-slate-600">
                <span>
                  Status Score: <strong className="text-[#1E293B]">{statusSummary.score}/100</strong>
                  {' · '}
                  Election Turnout Bonus: <strong className="text-[#15803D]">+{electionBonus}%</strong>
                </span>
                <span>
                  {statusSummary.hasLuxuryCar
                    ? 'Luxury Car'
                    : statusSummary.hasCar
                    ? 'Car Owned'
                    : 'No Car'}{' '}
                  ·{' '}
                  {statusSummary.hasExecutiveHome
                    ? 'Executive Home'
                    : statusSummary.hasOwnHome
                    ? 'Own Home'
                    : 'Family Yard'}
                </span>
              </div>
            </section>

            {/* 3-Tab Directory Split */}
            <div className="grid grid-cols-3 gap-1 rounded-xl border border-emerald-700/15 bg-white p-1">
              {(
                [
                  { id: 'citizen', label: `Citizens (${citizens.length})` },
                  { id: 'politician', label: `Politicians (${politicians.length})` },
                  { id: 'allies', label: `Allies (${allies.length})` },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  data-testid={`people-subtab-${t.id}`}
                  onClick={() => setPeopleSubTab(t.id)}
                  className={`rounded-lg py-1.5 text-[10px] font-extrabold transition ${
                    peopleSubTab === t.id
                      ? 'bg-[#15803D] text-white shadow-xs'
                      : 'text-slate-600 hover:bg-emerald-50'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Directory Search Filter */}
            <input
              type="text"
              value={peopleSearch}
              onChange={(e) => setPeopleSearch(e.target.value)}
              placeholder={`Search ${peopleSubTab === 'allies' ? 'allies' : peopleSubTab === 'politician' ? 'politicians' : 'citizens'} by name, role, town or party...`}
              aria-label="Search people directory"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-[#1E293B] placeholder:text-slate-400 focus:border-[#15803D] focus:outline-none"
            />

            {peopleFeedback && (
              <div
                data-testid="people-feedback-banner"
                className={`rounded-xl border px-3 py-2 text-[11px] font-extrabold ${
                  peopleFeedback.tone === 'emerald'
                    ? 'border-emerald-300 bg-emerald-50 text-[#15803D]'
                    : peopleFeedback.tone === 'amber'
                    ? 'border-amber-300 bg-amber-50 text-[#92400E]'
                    : 'border-rose-300 bg-rose-50 text-rose-700'
                }`}
              >
                {peopleFeedback.text}
              </div>
            )}

            {visiblePeople.length === 0 && peopleSubTab === 'allies' ? (
              <div
                data-testid="people-allies-empty"
                className="rounded-2xl border border-dashed border-emerald-300 bg-white p-4 text-center text-xs text-slate-600"
              >
                Your <strong>Allies</strong> circle is empty for now. Party with, hire, build trust, or date people from{' '}
                <strong>Citizens</strong> or <strong>Politicians</strong> and they will move here permanently.
              </div>
            ) : null}

            {/* NPC Cards */}
            <div className="space-y-2">
              {visiblePeople.map((npc) => {
                const isPolitician =
                  (npc.roleType ?? npc.directoryCategory) === 'politician';
                const romanceGuard = isRestrictedFromRomance(state, npc);
                const canRomance = !isPolitician && !romanceGuard.blocked;
                const attraction = evaluateSocialAttraction(state, npc);
                const venueOpen = selectedVenueNpcId === npc.id;
                const borrowOpen = selectedBorrowNpcId === npc.id;
                const isAllyCard = peopleSubTab === 'allies' || Boolean(npc.isAlly);
                const wealthTier = getAllyWealthTier(npc);
                const borrowOffer = isAllyCard ? computeAllyBorrowOffer(state, npc.id) : null;
                const activeAllyLoan = isAllyCard
                  ? getActiveLoans(state).find(
                      (l) => l.creditorType === 'ally' && l.creditorId === npc.id
                    ) ?? null
                  : null;
                const canPropose =
                  canRomance &&
                  (npc.relationshipType === 'dating' || npc.relationshipType === 'partner') &&
                  npc.relationshipStatus !== 'married';
                const proposeCost = getWeddingCost(npc, weddingTier);
                const npcGender = npc.gender ?? 'female';
                const relStatus = npc.relationshipStatus ?? 'single';
                const relStatusLabel =
                  relStatus === 'married'
                    ? 'Married'
                    : relStatus === 'in_relationship'
                    ? 'In Relationship'
                    : 'Single';
                const isSavedInPhone = (state.phoneContacts ?? []).some(
                  (c) => c.id === npc.id
                );
                return (
                  <article
                    key={npc.id}
                    data-testid={`social-npc-card-${npc.id}`}
                    className="rounded-2xl border border-slate-200 bg-white p-3 shadow-xs space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      {(() => {
                        const npcPartyCode = npc.partyCode as Exclude<PartyId, 'CUSTOM'> | undefined;
                        const npcPartyColor =
                          npcPartyCode && PARTIES[npcPartyCode]
                            ? PARTIES[npcPartyCode].colorHex
                            : '#2563EB';
                        const isSpouseNpc = isPlayerSpouse(state, npc);
                        const hasGrudgeNpc = Boolean(getNpcGrudge(state, npc));
                        const hasDefaultedNpc = hasDefaultHistoryWithLender(state, npc.id, npc.name);
                        const npcRole = isSpouseNpc
                          ? 'spouse'
                          : isPolitician
                          ? 'politician'
                          : isAllyCard
                          ? 'ally'
                          : npc.workerRoleFit
                          ? 'worker'
                          : 'citizen';
                        return (
                          <CharacterAvatar
                            seed={npc.id}
                            gender={npc.gender}
                            age={npc.age}
                            role={npcRole}
                            mood={resolveAvatarMoodFromContext({
                              trust: npc.trust,
                              affection: npc.affection,
                              hasGrudge: hasGrudgeNpc,
                              hasDefaulted: hasDefaultedNpc,
                            })}
                            wealthTier={wealthTier}
                            partyColor={npcPartyColor}
                            size={44}
                            shape="rounded"
                          />
                        );
                      })()}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h4 className="text-xs font-extrabold text-[#1E293B]">{npc.name}</h4>
                          <span
                            data-testid={`npc-gender-badge-${npc.id}`}
                            className={`rounded px-1.5 py-0 text-[8.5px] font-extrabold uppercase ${
                              npcGender === 'female'
                                ? 'bg-pink-50 text-pink-700'
                                : 'bg-sky-50 text-sky-700'
                            }`}
                          >
                            {npcGender === 'female' ? '♀ Female' : '♂ Male'}
                          </span>
                          <span
                            data-testid={`npc-relstatus-badge-${npc.id}`}
                            className={`rounded px-1.5 py-0 text-[8.5px] font-extrabold uppercase ${
                              relStatus === 'married'
                                ? 'bg-rose-100 text-rose-700'
                                : relStatus === 'in_relationship'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-emerald-100 text-[#15803D]'
                            }`}
                          >
                            {relStatusLabel}
                          </span>
                          {npc.activeSecretAffair && (
                            <span className="rounded bg-rose-600 px-1.5 py-0 text-[8.5px] font-extrabold uppercase text-white">
                              Secret Affair
                            </span>
                          )}
                          {isPlayerSpouse(state, npc) && (
                            <span
                              data-testid={`npc-spouse-badge-${npc.id}`}
                              className="rounded bg-emerald-100 px-1.5 py-0 text-[8.5px] font-extrabold uppercase text-[#15803D]"
                            >
                              Spouse
                            </span>
                          )}
                          {getNpcGrudge(state, npc) && (
                            <span
                              data-testid={`npc-grudge-badge-${npc.id}`}
                              className="rounded bg-rose-700 px-1.5 py-0 text-[8.5px] font-extrabold uppercase text-white"
                            >
                              Grudge
                            </span>
                          )}
                          {hasDefaultHistoryWithLender(state, npc.id, npc.name) && (
                            <span
                              data-testid={`npc-defaulted-badge-${npc.id}`}
                              className="rounded bg-amber-600 px-1.5 py-0 text-[8.5px] font-extrabold uppercase text-white"
                            >
                              Defaulted
                            </span>
                          )}
                          <span className="rounded bg-emerald-50 px-1.5 py-0 text-[8.5px] font-extrabold uppercase text-[#15803D]">
                            {npc.archetype}
                          </span>
                          <span className="rounded bg-slate-100 px-1.5 py-0 text-[8.5px] font-extrabold uppercase text-slate-600">
                            {npc.relationshipType}
                          </span>
                          {isAllyCard && (
                            <span
                              data-testid="ally-wealth-badge"
                              className={`rounded px-1.5 py-0 text-[8.5px] font-extrabold uppercase ${
                                wealthTier === 'Tycoon'
                                  ? 'bg-[#FACC15] text-[#1E293B]'
                                  : wealthTier === 'Wealthy'
                                  ? 'bg-emerald-100 text-[#15803D]'
                                  : wealthTier === 'Comfortable'
                                  ? 'bg-blue-100 text-[#2563EB]'
                                  : 'bg-slate-200 text-slate-700'
                              }`}
                            >
                              {wealthTier}
                            </span>
                          )}
                          {npc.hiredAsAide && (
                            <span className="rounded bg-[#FACC15] px-1.5 py-0 text-[8.5px] font-extrabold uppercase text-[#1E293B]">
                              Aide
                            </span>
                          )}
                          {npc.hiredCompanyId && (
                            <span className="rounded bg-blue-100 px-1.5 py-0 text-[8.5px] font-extrabold uppercase text-[#2563EB]">
                              Company Staff
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-semibold text-slate-500">
                          <span>{npc.roleTitle} · {npc.town} · Age {npc.age}</span>
                          {npc.phoneNumber && (
                            <span
                              data-testid={`npc-phone-${npc.id}`}
                              className="inline-flex items-center gap-0.5 font-mono-tabular text-[#15803D]"
                            >
                              <Phone className="h-2.5 w-2.5" />
                              {npc.phoneNumber}
                            </span>
                          )}
                          {relStatus === 'married' && npc.spouseName && (
                            <span className="text-rose-700 font-bold">
                              Spouse: {npc.spouseName}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[10px] text-slate-600 leading-snug">{npc.bio}</p>
                      </div>
                      <div className="shrink-0 text-right font-mono-tabular text-[9.5px] font-bold space-y-0.5">
                        <div className="text-[#15803D]">Pop {npc.popularity}</div>
                        {canRomance ? (
                          <>
                            <div className="text-rose-600">Looks {npc.looks}</div>
                            <div className="text-amber-700">Std {npc.wealthStandards}</div>
                          </>
                        ) : (
                          <div className="text-slate-500">{npc.partyCode ?? 'POL'}</div>
                        )}
                        <button
                          type="button"
                          data-testid={`save-number-btn-${npc.id}`}
                          onClick={() => {
                            if (isSavedInPhone && onOpenPhoneTab) {
                              onOpenPhoneTab();
                              return;
                            }
                            const res = savePhoneContact(state, npc.id);
                            setPeopleFeedback({
                              tone: res.ok ? 'emerald' : 'rose',
                              text: res.message,
                            });
                            if (res.ok) onUpdateState(res.state);
                          }}
                          className={`mt-1 inline-flex items-center gap-1 rounded-md border px-1.5 py-1 text-[8.5px] font-extrabold transition ${
                            isSavedInPhone
                              ? 'border-[#15803D] bg-emerald-50 text-[#15803D]'
                              : 'border-[#1E293B]/30 bg-[#FACC15]/50 text-[#1E293B] hover:bg-[#FACC15]'
                          }`}
                        >
                          {isSavedInPhone ? (
                            <>
                              <BookmarkCheck className="h-3 w-3" />
                              Saved · Phone
                            </>
                          ) : (
                            <>
                              <PhoneCall className="h-3 w-3" />
                              Save Number
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#FAFAF9] px-2 py-1 text-[9.5px] font-bold text-slate-700">
                      {canRomance ? (
                        <>
                          <div>Affection: <span className="text-rose-600">{npc.affection}</span></div>
                          <div>Trust: <span className="text-[#15803D]">{npc.trust}</span></div>
                          <div className="text-right">Date Odds: <span className={attraction.meetsStandards ? 'text-[#15803D]' : 'text-rose-600'}>{attraction.chancePct}%</span></div>
                        </>
                      ) : (
                        <>
                          <div>Standing: <span className="text-[#15803D]">{npc.popularity}</span></div>
                          <div>Trust: <span className="text-[#15803D]">{npc.trust}</span></div>
                          <div className="text-right text-slate-500">{npc.officeLabel ?? 'Politics'}</div>
                        </>
                      )}
                    </div>

                    {canRomance && relStatus === 'married' && (
                      <div className="text-[9.5px] font-semibold text-rose-800 bg-rose-50/90 border border-rose-200 rounded-lg px-2 py-1">
                        Married to <strong>{npc.spouseName ?? 'their spouse'}</strong> — flirting risks screenshot exposure or an affair that could wreck their marriage!
                      </div>
                    )}
                    {canRomance && relStatus === 'in_relationship' && (
                      <div className="text-[9.5px] font-semibold text-amber-800 bg-amber-50/80 rounded-lg px-2 py-1">
                        Currently in a relationship — lower odds &amp; higher gossip exposure risk.
                      </div>
                    )}
                    {canRomance && !attraction.meetsStandards && (
                      <div className="text-[9.5px] font-semibold text-amber-800 bg-amber-50/80 rounded-lg px-2 py-1">
                        {attraction.reason}
                      </div>
                    )}
                    {!canRomance && (
                      <div className="text-[9.5px] font-semibold text-slate-600 bg-slate-100 rounded-lg px-2 py-1">
                        Political figure — networking &amp; allies only (not eligible for dating or marriage).
                      </div>
                    )}

                    <div className={`grid grid-cols-2 gap-1.5 ${canRomance ? 'sm:grid-cols-4' : 'sm:grid-cols-3'}`}>
                      <button
                        type="button"
                        disabled={
                          locked ||
                          ap <= 0 ||
                          npc.hiredAsAide ||
                          state.bankBalance < Math.round(npc.expectedSalary * 0.2)
                        }
                        onClick={() => {
                          const res = hireSocialNpc(state, npc.id, 'aide');
                          setPeopleFeedback({ tone: res.ok ? 'emerald' : 'rose', text: res.message });
                          if (res.ok) onUpdateState(res.state);
                        }}
                        className="btn-civic rounded-lg border border-[#15803D] bg-emerald-50 px-1.5 py-1.5 text-[9.5px] font-extrabold text-[#15803D] hover:bg-emerald-100 disabled:opacity-40"
                      >
                        Hire Aide ({formatMoney(Math.round(npc.expectedSalary * 0.2))})
                      </button>
                      <button
                        type="button"
                        disabled={locked || ap <= 0 || Boolean(npc.hiredCompanyId) || state.companies.length === 0}
                        onClick={() => {
                          const res = hireSocialNpc(state, npc.id, 'company');
                          setPeopleFeedback({ tone: res.ok ? 'emerald' : 'rose', text: res.message });
                          if (res.ok) onUpdateState(res.state);
                        }}
                        className="btn-civic rounded-lg border border-blue-300 bg-blue-50 px-1.5 py-1.5 text-[9.5px] font-extrabold text-[#2563EB] hover:bg-blue-100 disabled:opacity-40"
                      >
                        Hire Firm
                      </button>
                      <button
                        type="button"
                        disabled={locked || ap <= 0}
                        onClick={() => setSelectedVenueNpcId(venueOpen ? null : npc.id)}
                        className="btn-civic rounded-lg border border-amber-400 bg-[#FACC15]/30 px-1.5 py-1.5 text-[9.5px] font-extrabold text-[#1E293B] hover:bg-[#FACC15]/60 disabled:opacity-40"
                      >
                        {canRomance ? 'Party / Hang Out' : 'Network / Meet'}
                      </button>
                      {canRomance && (
                        <button
                          type="button"
                          disabled={locked || ap <= 0}
                          onClick={() => {
                            const action =
                              npc.relationshipType === 'dating' || npc.relationshipType === 'partner'
                                ? 'buy_gift'
                                : 'ask_out';
                            const res = dateSocialNpc(state, npc.id, action);
                            setPeopleFeedback({
                              tone: res.accepted ? 'emerald' : 'amber',
                              text: res.message,
                            });
                            if (res.ok) onUpdateState(res.state);
                          }}
                          className="btn-civic rounded-lg border border-rose-300 bg-rose-50 px-1.5 py-1.5 text-[9.5px] font-extrabold text-rose-700 hover:bg-rose-100 disabled:opacity-40"
                        >
                          {npc.relationshipType === 'dating' || npc.relationshipType === 'partner'
                            ? 'Buy Gift'
                            : 'Ask Out'}
                        </button>
                      )}
                      <button
                        type="button"
                        data-testid={`people-talk-btn-${npc.id}`}
                        disabled={locked}
                        onClick={() => {
                          const hasNpcGrudge = Boolean(getNpcGrudge(state, npc));
                          const res = startDialogueSession(state, {
                            channel: 'in_person',
                            goal: hasNpcGrudge
                              ? 'settle_dispute'
                              : canRomance
                              ? 'chat'
                              : 'political_support',
                            targetId: npc.id,
                            targetKind: npc.roleType === 'politician' ? 'politician' : 'citizen',
                          });
                          if (res.ok) onUpdateState(res.state);
                          else setPeopleFeedback({ tone: 'amber', text: res.message });
                        }}
                        className="btn-civic inline-flex items-center justify-center gap-1 rounded-lg border border-[#15803D] bg-[#15803D] px-1.5 py-1.5 text-[9.5px] font-extrabold text-white hover:bg-[#166534] disabled:opacity-40"
                      >
                        <MessageCircle className="h-3 w-3" />
                        <span>{getNpcGrudge(state, npc) ? 'Settle Dispute' : 'Talk'}</span>
                      </button>
                    </div>

                    {canRomance && (npc.relationshipType === 'dating' || npc.relationshipType === 'partner') && (
                      <div
                        data-testid={`casual-dating-bar-${npc.id}`}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-pink-200 bg-pink-50/70 px-2.5 py-1.5"
                      >
                        <span className="rounded bg-pink-600 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-white">
                          Dating (Casual)
                        </span>
                        <span className="text-[9.5px] font-semibold text-pink-900">
                          No marriage required — keep casual, break up, or propose later.
                        </span>
                        <button
                          type="button"
                          data-testid={`break-up-btn-${npc.id}`}
                          disabled={locked}
                          onClick={() => {
                            const res = breakUpSocialNpc(state, npc.id);
                            setPeopleFeedback({
                              tone: res.ok ? 'amber' : 'rose',
                              text: res.message,
                            });
                            if (res.ok) onUpdateState(res.state);
                          }}
                          className="btn-civic rounded-lg border border-rose-300 bg-white px-2 py-0.5 text-[9px] font-extrabold text-rose-700 hover:bg-rose-50 disabled:opacity-40"
                        >
                          Break Up
                        </button>
                      </div>
                    )}

                    {canPropose && !state.spouse && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50/50 p-2">
                        <div className="flex items-center gap-1">
                          {WEDDING_TIERS.map((wt) => (
                            <button
                              key={wt.id}
                              type="button"
                              onClick={() => setWeddingTier(wt.id)}
                              className={`rounded px-1.5 py-0.5 text-[9px] font-extrabold ${
                                weddingTier === wt.id
                                  ? 'bg-rose-600 text-white'
                                  : 'bg-white text-slate-600 border border-slate-200'
                              }`}
                            >
                              {wt.label}
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          disabled={locked || ap <= 0 || state.bankBalance < proposeCost}
                          onClick={() => {
                            const res = dateSocialNpc(state, npc.id, 'propose', Math.random, weddingTier);
                            setPeopleFeedback({
                              tone: res.accepted ? 'emerald' : 'amber',
                              text: res.message,
                            });
                            if (res.ok) onUpdateState(res.state);
                          }}
                          className="btn-civic rounded-lg bg-[#FACC15] px-2.5 py-1 text-[9.5px] font-black text-[#1E293B] border border-[#1E293B]/30 disabled:opacity-40"
                        >
                          Propose &amp; Marry ({formatMoney(proposeCost)})
                        </button>
                      </div>
                    )}

                    {venueOpen && (
                      <div className="grid grid-cols-1 gap-1 rounded-xl border border-amber-200 bg-amber-50/40 p-2 sm:grid-cols-2">
                        {PARTY_VENUES.map((venue) => (
                          <button
                            key={venue.id}
                            type="button"
                            disabled={locked || ap <= 0 || state.bankBalance < venue.cost}
                            onClick={() => {
                              const res = partyWithSocialNpc(state, npc.id, venue.id);
                              setPeopleFeedback({
                                tone: res.leaked ? 'amber' : res.ok ? 'emerald' : 'rose',
                                text: res.message,
                              });
                              setSelectedVenueNpcId(null);
                              if (res.ok) onUpdateState(res.state);
                            }}
                            className="btn-civic flex items-center justify-between gap-2 rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-left text-[9.5px] font-bold text-[#1E293B] hover:bg-amber-100 disabled:opacity-40"
                          >
                            <span>
                              <strong className="block">{venue.label}</strong>
                              <span className="text-[8.5px] text-slate-500">+{venue.popularityGain} Pop · {Math.round(venue.gossipChance * 100)}% buzz</span>
                            </span>
                            <span className="font-mono-tabular text-[#15803D]">{formatMoney(venue.cost)}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Ally Personal Loan & Confrontation Actions (People -> Allies) */}
                    {isAllyCard && (
                      <div className="space-y-1.5 border-t border-slate-100 pt-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {isPlayerSpouse(state, npc) ? (
                            <span
                              data-testid={`spouse-loan-unavailable-${npc.id}`}
                              className="flex-1 rounded-lg border border-slate-200 bg-slate-100 px-2 py-1.5 text-center text-[10px] font-bold text-slate-500"
                            >
                              Spouse — Loans Unavailable
                            </span>
                          ) : (
                            <button
                              type="button"
                              data-testid={`ally-borrow-btn-${npc.id}`}
                              disabled={locked}
                              onClick={() => {
                                if (borrowOffer?.grudgeBlocked || borrowOffer?.defaultRefused) {
                                  const res = borrowFromAlly(state, npc.id, 1000);
                                  setPeopleFeedback({ tone: 'rose', text: res.message });
                                  onUpdateState(res.state);
                                  return;
                                }
                                if (borrowOpen) {
                                  setSelectedBorrowNpcId(null);
                                } else {
                                  setSelectedBorrowNpcId(npc.id);
                                  const defAmt = borrowOffer?.suggestedAmounts[0] ?? 1000;
                                  setBorrowAmount(defAmt);
                                }
                              }}
                              className="btn-civic flex-1 rounded-lg border border-[#1E293B] bg-[#FACC15] px-2 py-1.5 text-[10px] font-extrabold text-[#1E293B] hover:brightness-105 disabled:opacity-40"
                            >
                              {borrowOffer?.grudgeBlocked
                                ? 'Refused (Grudge)'
                                : borrowOffer?.defaultRefused
                                ? 'Refused (Default)'
                                : borrowOpen
                                ? 'Hide Loan Offer'
                                : `Borrow Money (${wealthTier})`}
                            </button>
                          )}
                          {!isPlayerSpouse(state, npc) && (
                            <button
                              type="button"
                              data-testid={`npc-assault-btn-${npc.id}`}
                              disabled={locked}
                              onClick={() => {
                                const res = assaultPerson(state, npc.id, npc.name);
                                setPeopleFeedback({
                                  tone: res.reportedToPolice ? 'rose' : 'amber',
                                  text: res.message,
                                });
                                onUpdateState(res.state);
                              }}
                              className="btn-civic rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1.5 text-[10px] font-extrabold text-rose-700 hover:bg-rose-100 disabled:opacity-40"
                            >
                              Confront / Assault
                            </button>
                          )}
                          {activeAllyLoan && (
                            <button
                              type="button"
                              data-testid={`ally-repay-btn-${npc.id}`}
                              disabled={locked || state.bankBalance <= 0}
                              onClick={() => {
                                const res = repayAllyLoan(state, activeAllyLoan.id);
                                setPeopleFeedback({
                                  tone: res.ok ? 'emerald' : 'rose',
                                  text: res.message,
                                });
                                if (res.ok) onUpdateState(res.state);
                              }}
                              className="btn-civic rounded-lg border border-[#15803D] bg-[#15803D] px-2.5 py-1.5 text-[10px] font-extrabold text-white hover:bg-[#166534] disabled:opacity-40"
                            >
                              Repay ({formatMoney(activeAllyLoan.balance)})
                            </button>
                          )}
                        </div>

                        {borrowOpen && borrowOffer && (
                          <div
                            data-testid={`ally-borrow-panel-${npc.id}`}
                            className="rounded-xl border border-amber-300 bg-amber-50/70 p-2.5 space-y-2 text-[10px]"
                          >
                            <div className="flex items-center justify-between font-bold text-[#1E293B]">
                              <span>
                                Wealth: <strong>{borrowOffer.wealthTier}</strong> · Trust:{' '}
                                <strong className="text-[#15803D]">{borrowOffer.trust}/100</strong>
                              </span>
                              <span className="font-mono-tabular text-[#15803D]">
                                Max: {formatMoney(borrowOffer.maxAmount)}
                              </span>
                            </div>
                            <p className="text-slate-600 leading-snug">{borrowOffer.reason}</p>
                            {borrowOffer.eligible && (
                              <>
                                <div className="flex flex-wrap gap-1">
                                  {borrowOffer.suggestedAmounts.map((amt) => (
                                    <button
                                      key={amt}
                                      type="button"
                                      onClick={() => setBorrowAmount(amt)}
                                      className={`rounded-md border px-2 py-1 font-mono-tabular text-[9.5px] font-extrabold ${
                                        borrowAmount === amt
                                          ? 'border-[#15803D] bg-[#15803D] text-white'
                                          : 'border-emerald-300 bg-white text-[#15803D]'
                                      }`}
                                    >
                                      {formatMoney(amt)}
                                    </button>
                                  ))}
                                </div>
                                <div className="flex items-center gap-2">
                                  <input
                                    type="range"
                                    min={500}
                                    max={borrowOffer.maxAmount}
                                    step={500}
                                    value={Math.min(Math.max(500, borrowAmount), borrowOffer.maxAmount)}
                                    onChange={(e) => setBorrowAmount(Number(e.target.value))}
                                    className="flex-1 accent-[#15803D]"
                                  />
                                  <button
                                    type="button"
                                    data-testid={`ally-confirm-borrow-${npc.id}`}
                                    onClick={() => {
                                      const res = borrowFromAlly(state, npc.id, borrowAmount);
                                      setPeopleFeedback({
                                        tone: res.ok ? 'emerald' : 'rose',
                                        text: res.message,
                                      });
                                      if (res.ok) {
                                        onUpdateState(res.state);
                                        setSelectedBorrowNpcId(null);
                                      }
                                    }}
                                    className="btn-civic shrink-0 rounded-lg bg-[#15803D] px-2.5 py-1.5 text-[10px] font-extrabold text-white hover:bg-[#166534]"
                                  >
                                    Borrow {formatMoney(Math.min(Math.max(500, borrowAmount), borrowOffer.maxAmount))}
                                  </button>
                                </div>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {isServingInForce(state, 'police') && (
                      <div
                        data-testid={`police-powers-npc-${npc.id}`}
                        className="space-y-1.5 rounded-xl border border-blue-800/30 bg-blue-50/70 p-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <span className="inline-flex items-center gap-1 text-[9.5px] font-black uppercase text-[#1E3A8A]">
                            <Shield className="h-3 w-3" />
                            <span>Police Powers ({state.forceCareer?.rankTitle})</span>
                          </span>
                          <div className="flex flex-wrap gap-1">
                            {npc.hasContraband && (
                              <span className="rounded bg-rose-600 px-1.5 py-0 text-[8.5px] font-extrabold text-white">
                                Contraband Flagged
                              </span>
                            )}
                            {npc.searchedYear === state.year && !npc.hasContraband && (
                              <span className="rounded bg-emerald-100 px-1.5 py-0 text-[8.5px] font-extrabold text-[#15803D]">
                                Searched
                              </span>
                            )}
                            {npc.arrestedYear === state.year && (
                              <span className="rounded bg-slate-800 px-1.5 py-0 text-[8.5px] font-extrabold text-white">
                                Booked
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-1 sm:grid-cols-4">
                          <button
                            type="button"
                            data-testid={`police-search-${npc.id}`}
                            disabled={locked || npc.searchedYear === state.year}
                            onClick={() => {
                              const res = policeStopAndSearch(state, {
                                id: npc.id,
                                name: npc.name,
                                roleTitle: npc.roleTitle,
                                town: npc.town,
                                isPolitician: !canRomance,
                                phoneNumber: npc.phoneNumber,
                              });
                              setPeopleFeedback({
                                tone: res.foundContraband ? 'emerald' : res.ok ? 'amber' : 'rose',
                                text: res.message,
                              });
                              if (res.ok) onUpdateState(res.state);
                            }}
                            className="btn-civic rounded-lg border border-blue-700 bg-[#1E3A8A] px-1.5 py-1 text-[9px] font-extrabold text-white disabled:opacity-40"
                          >
                            Stop &amp; Search
                          </button>
                          <button
                            type="button"
                            data-testid={`police-arrest-${npc.id}`}
                            disabled={locked || npc.arrestedYear === state.year}
                            onClick={() => {
                              const res = policeArrestCitizen(state, {
                                id: npc.id,
                                name: npc.name,
                                roleTitle: npc.roleTitle,
                                town: npc.town,
                                isPolitician: !canRomance,
                                phoneNumber: npc.phoneNumber,
                              });
                              setPeopleFeedback({
                                tone: res.validArrest ? 'emerald' : 'rose',
                                text: res.message,
                              });
                              if (res.ok) onUpdateState(res.state);
                            }}
                            className="btn-civic rounded-lg border border-[#1E293B] bg-[#FACC15] px-1.5 py-1 text-[9px] font-extrabold text-[#1E293B] disabled:opacity-40"
                          >
                            Arrest Citizen
                          </button>
                          <button
                            type="button"
                            data-testid={`police-bribe-${npc.id}`}
                            disabled={locked}
                            onClick={() => {
                              const res = policeAbusePower(state, 'take_bribe', {
                                id: npc.id,
                                name: npc.name,
                                roleTitle: npc.roleTitle,
                                town: npc.town,
                              });
                              setPeopleFeedback({
                                tone: res.caughtByIA ? 'rose' : 'amber',
                                text: res.message,
                              });
                              if (res.ok) onUpdateState(res.state);
                            }}
                            className="btn-civic rounded-lg border border-amber-400 bg-amber-50 px-1.5 py-1 text-[9px] font-extrabold text-amber-900 disabled:opacity-40"
                          >
                            Take Bribe
                          </button>
                          <button
                            type="button"
                            data-testid={`police-frame-${npc.id}`}
                            disabled={locked}
                            onClick={() => {
                              const res = policeAbusePower(state, 'plant_evidence', {
                                id: npc.id,
                                name: npc.name,
                                roleTitle: npc.roleTitle,
                                town: npc.town,
                              });
                              setPeopleFeedback({
                                tone: res.caughtByIA ? 'rose' : 'amber',
                                text: res.message,
                              });
                              if (res.ok) onUpdateState(res.state);
                            }}
                            className="btn-civic rounded-lg border border-rose-300 bg-rose-50 px-1.5 py-1 text-[9px] font-extrabold text-rose-700 disabled:opacity-40"
                          >
                            Plant Evidence
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* SUBTAB 1: SHOWROOM & REAL ESTATE + PERSONAL SECURITY + CLASSIC HOUSING */}
      {subTab === 'lifestyle' && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-1 rounded-xl border border-emerald-700/20 bg-white p-1 shadow-xs">
            <button
              type="button"
              data-testid="assets-subview-showroom"
              onClick={() => setAssetsView('showroom')}
              className={`btn-civic rounded-lg py-2 px-2 text-[10.5px] font-extrabold transition-colors ${
                assetsView === 'showroom'
                  ? 'bg-[#15803D] text-[#FACC15] shadow-xs'
                  : 'text-slate-600 hover:bg-emerald-50'
              }`}
            >
              Showroom &amp; Real Estate
            </button>
            <button
              type="button"
              data-testid="assets-subview-security"
              onClick={() => setAssetsView('security_housing')}
              className={`btn-civic rounded-lg py-2 px-2 text-[10.5px] font-extrabold transition-colors ${
                assetsView === 'security_housing'
                  ? 'bg-[#15803D] text-white shadow-xs'
                  : 'text-slate-600 hover:bg-emerald-50'
              }`}
            >
              Security &amp; Classic Housing
            </button>
          </div>

          {assetsView === 'showroom' && (
            <ShowroomPanel state={state} onUpdateState={onUpdateState} />
          )}

          {assetsView === 'security_housing' && (
            <div className="space-y-3">
          {/* Personal Home Security & Burglary Protection */}
          <section
            data-testid="personal-security-section"
            className={`rounded-2xl border-2 p-3 shadow-sm space-y-2 ${
              secAccess.isStateHouseMax
                ? 'border-amber-400 bg-amber-50/40'
                : !hasHome
                ? 'border-slate-300 bg-slate-50/80'
                : 'border-[#15803D]/30 bg-white'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div
                className={`flex items-center gap-1.5 text-xs font-extrabold ${
                  secAccess.isStateHouseMax
                    ? 'text-[#B45309]'
                    : !hasHome
                    ? 'text-slate-600'
                    : 'text-[#15803D]'
                }`}
              >
                {secAccess.isStateHouseMax ? (
                  <ShieldCheck className="h-4 w-4" />
                ) : !hasHome ? (
                  <Lock className="h-4 w-4" />
                ) : (
                  <Shield className="h-4 w-4" />
                )}
                <span>Personal Home Security</span>
              </div>
              <span
                className={`font-mono-tabular text-[11px] font-extrabold ${
                  secAccess.isStateHouseMax
                    ? 'text-[#B45309]'
                    : !hasHome
                    ? 'text-slate-500'
                    : 'text-[#15803D]'
                }`}
              >
                {secAccess.isStateHouseMax
                  ? '100% MAX FREE'
                  : !hasHome
                  ? 'LOCKED'
                  : `${protectionPct}% Safe`}
              </span>
            </div>

            {!hasHome ? (
              <div className="rounded-xl border border-slate-200 bg-white p-2.5 text-[11px] text-slate-600 space-y-1">
                <div className="flex items-center gap-1.5 font-extrabold text-slate-700">
                  <Lock className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                  <span>No Home — Security Upgrades Locked</span>
                </div>
                <p>
                  {secAccess.lockedReason ??
                    'Rent or buy your own home—or hold an eligible Official Residence—to unlock guards, alarms, electric fences, and CCTV.'}
                </p>
              </div>
            ) : secAccess.isStateHouseMax ? (
              <div className="space-y-2">
                <p className="text-[11px] font-semibold text-[#92400E]">
                  State House comes pre-equipped with Maximum Security (100% Locked &amp; Free) at
                  P0/yr personal cost.
                </p>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {[
                    '24/7 Special Force / Presidential Guard',
                    'Armored Perimeter & Guard Posts',
                    'CCTV Network & Counter-Sweeps',
                    'Underground Bunker & Safe Room',
                  ].map((item) => (
                    <div
                      key={item}
                      className="flex items-center gap-1.5 rounded-lg border border-amber-300/70 bg-white px-2.5 py-1.5 text-[10.5px] font-extrabold text-[#1E293B]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#15803D] shrink-0" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <>
                <p className="text-[11px] text-slate-600">
                  {state.office >= 4
                    ? `Official Guard active (${
                        state.stateGuardBeefedUp ? 'Reinforced Detail' : 'Standard Detail'
                      }) · Current tier: ${currentSec.name}.`
                    : `${currentSec.name} (${formatMoney(
                        currentSec.upkeep
                      )}/yr). Upgrade guards, alarms, electric fence, and CCTV to stop burglaries.`}
                </p>

                {state.office >= 4 && (
                  <button
                    type="button"
                    disabled={
                      locked ||
                      ap <= 0 ||
                      state.stateGuardBeefedUp ||
                      state.stateMetrics.treasury < 25
                    }
                    onClick={onToggleStateGuardBeefUp}
                    className="btn-civic flex w-full items-center justify-between rounded-xl border border-[#15803D] bg-emerald-50 px-3 py-2 text-left text-[11px] font-extrabold text-[#15803D] hover:bg-emerald-100 disabled:opacity-45 min-h-[40px]"
                  >
                    <span>
                      {state.stateGuardBeefedUp
                        ? 'Elite Counter-Wiretap Detail Active'
                        : 'Reinforce State Guard Detail (P25M Treasury)'}
                    </span>
                    <span>{state.stateGuardBeefedUp ? 'ACTIVE' : '1 AP'}</span>
                  </button>
                )}

                <div className="grid grid-cols-1 gap-1.5">
                  {SECURITY_TIER_SPECS.filter((s) => s.tier > 0).map((spec) => {
                    const owned = state.personalSecurityTier >= spec.tier;
                    return (
                      <button
                        key={spec.tier}
                        type="button"
                        disabled={
                          locked || owned || state.bankBalance < spec.setupCost
                        }
                        onClick={() => onUpgradePersonalSecurity(spec.tier)}
                        className={`btn-civic flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-left min-h-[42px] ${
                          owned
                            ? 'border-emerald-300 bg-emerald-50'
                            : 'border-slate-200 bg-[#FAFAF9] hover:border-[#15803D] disabled:opacity-45'
                        }`}
                      >
                        <div>
                          <div className="text-[11px] font-extrabold text-[#1E293B]">
                            {spec.name} ({spec.protectionPct}%)
                          </div>
                          <div className="text-[10px] text-slate-600">
                            {formatMoney(spec.upkeep)}/yr · {spec.description}
                          </div>
                        </div>
                        <span className="shrink-0 font-mono-tabular text-[10px] font-extrabold text-[#15803D]">
                          {owned ? 'ACTIVE' : formatMoney(spec.setupCost)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </section>

          {/* Housing & Real Estate Market (6 Tiers: Rent / Buy Cash / Mortgage) */}
          <section
            data-testid="housing-market-section"
            className="rounded-2xl border border-[#15803D]/30 bg-white p-3 shadow-sm space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#15803D]">
                <KeyRound className="h-4 w-4" />
                <span>Housing &amp; Real Estate Market</span>
              </div>
              <span className="font-mono-tabular text-[10.5px] font-bold text-slate-600">
                Cash P{Math.round(state.bankBalance).toLocaleString('en-US')}
              </span>
            </div>
            <p className="text-[11px] text-slate-600">
              Rent a starter room or buy your own home with cash or a 20%-deposit mortgage.
              Private owned homes stay safe while you live in an Official Residence and can be
              rented out for annual passive income.
            </p>

            <div className="space-y-2.5">
              {HOUSING_CATALOG.map((spec) => {
                const isOwned = ownedHousingIds.includes(spec.id);
                const isPrimary = isOwned && primaryOwned?.id === spec.id;
                const isRented =
                  residence.mode === 'rented' &&
                  (state.rentedHousingId ?? 'house_single_room') === spec.id;
                const isRentedOut = rentedOutIds.includes(spec.id);
                const canRentOut =
                  isOwned &&
                  (residence.officialTier !== 'none' || primaryOwned?.id !== spec.id);
                const annualYield = getPrivateHomeRentalIncome(spec);
                const mortgage = spec.buyPrice
                  ? evaluateMortgageEligibility(state, spec.id)
                  : null;
                const rentBlocked =
                  locked ||
                  residence.officialTier !== 'none' ||
                  ownedHousingIds.length > 0 ||
                  isRented;

                const activeMortgage = (state.loans ?? []).find(
                  (l) => l.propertyId === spec.id && l.balance > 0
                );
                const mortgageBalance = activeMortgage ? Math.round(activeMortgage.balance) : 0;
                const grossSalePrice = spec.buyPrice ?? (spec.rentAnnual ? spec.rentAnnual * 10 : 100000);
                const netSaleProceeds = Math.max(0, grossSalePrice - mortgageBalance);

                return (
                  <div
                    key={spec.id}
                    data-testid={`housing-card-${spec.id}`}
                    className={`rounded-xl border p-2.5 space-y-2 ${
                      isPrimary
                        ? 'border-[#15803D] bg-emerald-50/80 shadow-xs ring-1 ring-[#15803D]/30'
                        : isOwned
                        ? 'border-[#15803D]/60 bg-emerald-50/50'
                        : isRented
                        ? 'border-amber-400 bg-amber-50/50'
                        : 'border-slate-200 bg-[#FAFAF9]'
                    }`}
                  >
                    <HouseIllustration propertyId={spec.id} label={spec.name} />
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="text-xs font-extrabold text-[#1E293B]">
                            {spec.name}
                          </h3>
                          {isPrimary && (
                            <span className="rounded bg-[#15803D] px-1.5 py-0.5 text-[9.5px] font-black text-white flex items-center gap-1 shadow-2xs">
                              <Home className="h-3 w-3" /> Primary Residence
                            </span>
                          )}
                          {isOwned && !isPrimary && (
                            <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[9.5px] font-extrabold text-[#15803D]">
                              Owned Secondary
                            </span>
                          )}
                          {isOwned && (state.inheritedHousingIds ?? []).includes(spec.id) && (
                            <span
                              data-testid={`inherited-house-badge-${spec.id}`}
                              className="rounded border border-amber-300 bg-amber-100 px-1.5 py-0.5 text-[9.5px] font-extrabold text-[#92400E]"
                            >
                              Inherited
                            </span>
                          )}
                          {isRented && (
                            <span className="rounded bg-amber-200 px-1.5 py-0.5 text-[9.5px] font-extrabold text-[#92400E]">
                              Active Lease
                            </span>
                          )}
                          {isRentedOut && (
                            <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[9.5px] font-extrabold text-[#2563EB]">
                              Tenants Occupying (+P{annualYield.toLocaleString('en-US')}/yr)
                            </span>
                          )}
                          {mortgageBalance > 0 && (
                            <span className="rounded bg-purple-100 px-1.5 py-0.5 text-[9.5px] font-bold text-purple-800 font-mono-tabular">
                              Mortgage: P{mortgageBalance.toLocaleString('en-US')}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[10.5px] text-slate-600">
                          {spec.description}
                        </p>
                      </div>
                      <span className="shrink-0 font-mono-tabular text-[9.5px] font-extrabold text-slate-500">
                        Tier {spec.tierLevel}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5 text-[9.5px] font-bold text-slate-600">
                      {spec.rentMonthly && spec.rentAnnual && (
                        <span className="rounded bg-white border border-slate-200 px-1.5 py-0.5 font-mono-tabular">
                          Rent P{spec.rentMonthly.toLocaleString('en-US')}/mo (P
                          {spec.rentAnnual.toLocaleString('en-US')}/yr)
                        </span>
                      )}
                      {spec.buyPrice && (
                        <span className="rounded bg-white border border-slate-200 px-1.5 py-0.5 font-mono-tabular">
                          Buy P{spec.buyPrice.toLocaleString('en-US')}
                        </span>
                      )}
                      {spec.annualUpkeep > 0 && (
                        <span className="rounded bg-white border border-slate-200 px-1.5 py-0.5 font-mono-tabular">
                          Upkeep P{spec.annualUpkeep.toLocaleString('en-US')}/yr
                        </span>
                      )}
                      <span className="rounded bg-white border border-slate-200 px-1.5 py-0.5 text-[#15803D]">
                        +{spec.approvalBonus}% Approval · +{spec.protectionBonus}% Sec
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {spec.features.map((feat) => (
                        <span
                          key={feat}
                          className="rounded bg-slate-200/70 px-1.5 py-0.5 text-[9px] font-bold text-slate-700"
                        >
                          {feat}
                        </span>
                      ))}
                    </div>

                    {/* Tenant Details Card if Rented Out */}
                    {isOwned && isRentedOut && (() => {
                      const tenant = getTenantInfoForHouse(spec.id);
                      return (
                        <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-2.5 text-[10.5px] space-y-1">
                          <div className="flex flex-wrap items-center justify-between gap-1 font-extrabold text-blue-900">
                            <div className="flex items-center gap-1.5">
                              <UserCheck className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                              <span>Tenant: {tenant.name}</span>
                            </div>
                            <span className="font-mono-tabular text-blue-700 bg-blue-100/80 px-1.5 py-0.5 rounded text-[10px]">
                              +P{tenant.monthlyRent.toLocaleString('en-US')}/mo (+P{tenant.annualRent.toLocaleString('en-US')}/yr)
                            </span>
                          </div>
                          <div className="text-slate-600 text-[10px]">
                            <span className="font-semibold text-slate-700">Occupation:</span> {tenant.occupation} · {tenant.familyProfile}
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-1 text-[9.5px] text-blue-800/80 font-medium pt-0.5 border-t border-blue-200/60 mt-1">
                            <span>{tenant.leaseTerm}</span>
                            <span>{tenant.paymentStatus}</span>
                          </div>
                        </div>
                      );
                    })()}

                    {/* Actions */}
                    <div className="flex flex-wrap gap-1.5 pt-0.5 items-center">
                      {spec.rentMonthly && spec.rentAnnual && !isOwned && (
                        <button
                          type="button"
                          disabled={rentBlocked}
                          onClick={() => handleRent(spec.id)}
                          className="btn-civic flex-1 min-w-[120px] rounded-lg border border-[#15803D] bg-white px-2.5 py-1.5 text-[10.5px] font-extrabold text-[#15803D] hover:bg-emerald-50 disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400 min-h-[36px]"
                        >
                          {isRented
                            ? 'Currently Renting'
                            : `Rent P${spec.rentMonthly.toLocaleString('en-US')}/mo`}
                        </button>
                      )}

                      {spec.buyPrice && !isOwned && (
                        <>
                          <button
                            type="button"
                            disabled={locked || state.bankBalance < spec.buyPrice}
                            onClick={() => handleBuy(spec.id, 'cash')}
                            className="btn-civic flex-1 min-w-[120px] rounded-lg border border-[#1E293B] bg-[#FACC15] px-2.5 py-1.5 text-[10.5px] font-extrabold text-[#1E293B] hover:brightness-105 disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400 min-h-[36px]"
                          >
                            Buy P{spec.buyPrice.toLocaleString('en-US')}
                          </button>
                          {mortgage && (
                            <button
                              type="button"
                              disabled={locked || !mortgage.eligible}
                              onClick={() => handleBuy(spec.id, 'mortgage')}
                              className="btn-civic flex-1 min-w-[140px] rounded-lg border border-[#15803D] bg-[#15803D] px-2.5 py-1.5 text-[10.5px] font-extrabold text-white hover:brightness-105 disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400 min-h-[36px]"
                            >
                              Mortgage (P{mortgage.downPayment.toLocaleString('en-US')} down)
                            </button>
                          )}
                        </>
                      )}

                      {isOwned && !isPrimary && (
                        <button
                          type="button"
                          disabled={locked}
                          onClick={() => handleSetPrimary(spec.id)}
                          className="btn-civic flex-1 min-w-[130px] rounded-lg border border-emerald-700 bg-emerald-700 px-2.5 py-1.5 text-[10.5px] font-extrabold text-white hover:bg-emerald-800 disabled:opacity-50 min-h-[36px]"
                        >
                          Move In / Set Primary
                        </button>
                      )}

                      {isOwned && canRentOut && (
                        <button
                          type="button"
                          disabled={locked}
                          onClick={() => handleToggleRentOut(spec.id)}
                          className={`btn-civic flex-1 min-w-[130px] rounded-lg border px-2.5 py-1.5 text-[10.5px] font-extrabold min-h-[36px] ${
                            isRentedOut
                              ? 'border-amber-400 bg-amber-50 text-[#92400E] hover:bg-amber-100'
                              : 'border-[#2563EB] bg-blue-50 text-[#2563EB] hover:bg-blue-100'
                          }`}
                        >
                          {isRentedOut
                            ? 'End Tenant Lease'
                            : `Rent Out (+P${annualYield.toLocaleString('en-US')}/yr)`}
                        </button>
                      )}

                      {isOwned && !canRentOut && (
                        <span className="text-[10px] font-bold text-slate-500 italic py-1">
                          Primary residence (move into another house or official residence to rent out)
                        </span>
                      )}

                      {isOwned && (
                        confirmSellHouseId === spec.id ? (
                          <div className="flex flex-wrap items-center gap-1.5 w-full bg-rose-50 border border-rose-200 rounded-lg p-2 mt-1">
                            <div className="flex-1 text-[10.5px] text-rose-950 font-bold min-w-[180px]">
                              Sell {spec.name} for P{grossSalePrice.toLocaleString('en-US')}?
                              {mortgageBalance > 0 && (
                                <span className="text-rose-700 block text-[9.5px]">
                                  (Payoff mortgage: -P{mortgageBalance.toLocaleString('en-US')} · Net cash: +P{netSaleProceeds.toLocaleString('en-US')})
                                </span>
                              )}
                            </div>
                            <div className="flex gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  handleSellHouse(spec.id);
                                  setConfirmSellHouseId(null);
                                }}
                                className="btn-civic rounded-lg bg-rose-700 text-white px-2.5 py-1.5 text-[10px] font-extrabold hover:bg-rose-800"
                              >
                                Confirm Sell
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmSellHouseId(null)}
                                className="btn-civic rounded-lg border border-slate-300 bg-white text-slate-700 px-2 py-1.5 text-[10px] font-bold"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={locked}
                            onClick={() => setConfirmSellHouseId(spec.id)}
                            className="btn-civic rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1.5 text-[10.5px] font-extrabold text-rose-700 hover:bg-rose-100 min-h-[36px]"
                          >
                            Sell Property (+P{netSaleProceeds.toLocaleString('en-US')})
                          </button>
                        )
                      )}
                    </div>

                    {spec.buyPrice && !isOwned && mortgage && !mortgage.eligible && (
                      <div className="text-[9.5px] font-semibold text-slate-500">
                        Mortgage note: {mortgage.reason}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Vehicles, Land Plot & Aviation (Garage & Property) */}
          <div className="rounded-2xl border border-emerald-200 bg-white p-3 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-[#15803D]">
                Garage, Land Plot &amp; Aviation
              </span>
              <span className="font-mono-tabular text-[11px] font-bold text-slate-600">
                Upkeep {formatMoney(otherAssetUpkeep)}/yr
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-slate-600">
              Acquire or sell cars, armored SUVs, plots, private jets, or a private island
              (including inherited assets) for market value.
            </p>
          </div>

          {otherAssets.map((asset) => {
            const owned = state.ownedAssets.includes(asset.id);
            const isInherited = owned && (state.inheritedAssetIds ?? []).includes(asset.id);
            const Icon =
              asset.id === 'asset_jet'
                ? Plane
                : asset.category === 'Vehicle'
                ? Car
                : Home;

            const vehicleVisualId: VehicleModelId | null =
              asset.id === 'asset_sedan' || asset.id === 'asset_suv'
                ? asset.id
                : null;
            const houseVisualId: HouseVisualId | null =
              asset.id === 'asset_townhouse' ||
              asset.id === 'asset_estate' ||
              asset.id === 'asset_plot'
                ? asset.id
                : null;

            return (
              <div
                key={asset.id}
                className={`rounded-2xl border p-3 shadow-xs space-y-2 ${
                  owned
                    ? 'border-[#15803D]/50 bg-emerald-50/75'
                    : 'border-slate-200 bg-white'
                }`}
              >
                {vehicleVisualId && (
                  <VehicleIllustration modelId={vehicleVisualId} label={asset.name} />
                )}
                {houseVisualId && (
                  <HouseIllustration propertyId={houseVisualId} label={asset.name} />
                )}
                <div className="flex items-start justify-between gap-2.5">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Icon className="h-4 w-4 text-[#15803D]" />
                      <h3 className="text-xs font-extrabold text-[#1E293B]">
                        {asset.name}
                      </h3>
                      {owned && (
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#15803D]" />
                      )}
                      {isInherited && (
                        <span
                          data-testid={`inherited-asset-badge-${asset.id}`}
                          className="rounded border border-amber-300 bg-amber-100 px-1.5 py-0.5 text-[9.5px] font-extrabold text-[#92400E]"
                        >
                          Inherited
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-600">
                      {asset.description}
                    </p>
                    <div className="mt-1 font-mono-tabular text-[10px] font-bold text-slate-500">
                      Upkeep {formatMoney(asset.upkeep)}/yr · +{asset.approvalBonus}% Approval
                      {asset.protectionBonus > 0 &&
                        ` · +${asset.protectionBonus}% Security`}
                    </div>
                  </div>

                  {owned ? (
                    <div className="shrink-0 flex flex-wrap items-center gap-1.5 justify-end">
                      <span className="rounded-lg bg-emerald-100 px-2.5 py-1.5 text-[11px] font-extrabold text-[#15803D]">
                        Owned
                      </span>
                      {confirmSellAssetId === asset.id ? (
                        <div className="flex items-center gap-1 bg-rose-50 border border-rose-200 rounded-lg p-1">
                          <button
                            type="button"
                            onClick={() => {
                              handleSellLifestyleAsset(asset.id);
                              setConfirmSellAssetId(null);
                            }}
                            className="btn-civic rounded bg-rose-700 text-white px-2 py-1 text-[10px] font-extrabold hover:bg-rose-800"
                          >
                            Confirm Sell (+P{asset.cost.toLocaleString('en-US')})
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmSellAssetId(null)}
                            className="btn-civic rounded border border-slate-300 bg-white text-slate-700 px-1.5 py-1 text-[10px] font-bold"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={locked}
                          onClick={() => setConfirmSellAssetId(asset.id)}
                          className="btn-civic rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1.5 text-[10.5px] font-extrabold text-rose-700 hover:bg-rose-100 min-h-[36px]"
                        >
                          Sell (+P{asset.cost.toLocaleString('en-US')})
                        </button>
                      )}
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={locked || ap <= 0 || state.bankBalance < asset.cost}
                      onClick={() => onBuyLifestyleAsset(asset.id)}
                      className="btn-civic shrink-0 rounded-xl border border-[#1E293B] bg-[#FACC15] px-2.5 py-2 text-[11px] font-extrabold text-[#1E293B] shadow-xs hover:brightness-105 disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400 min-h-[40px]"
                    >
                      Buy {formatMoney(asset.cost)}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 2: PATRONAGE, INTEL BRIBES & DEFECTION */}
      {subTab === 'friends' && (
        <div className="space-y-2.5">
          <div className="rounded-2xl border border-amber-300 bg-white p-3 shadow-sm space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-[#1E293B]">
                Patronage, Intel &amp; Floor Crossings
              </span>
              <span className="font-mono-tabular text-[11px] font-extrabold text-[#15803D]">
                {ap} AP left
              </span>
            </div>
            <p className="text-[11px] text-slate-600">
              Gift cash, SUVs, or plots to build loyalty—or buy confidential
              intel to expose plotters and bribe rival MPs to defect!
            </p>
            <button
              type="button"
              onClick={onOpenPersonnelModal}
              className="btn-civic flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#15803D] bg-emerald-50 py-2 text-[11px] font-extrabold text-[#15803D] hover:bg-emerald-100 min-h-[40px]"
            >
              <Users className="h-3.5 w-3.5" />
              <span>Filter All 32+ Figures in Full Roster</span>
            </button>
          </div>

          {topAllies.map((ally) => (
            <div
              key={ally.id}
              className={`rounded-2xl border p-3 shadow-xs space-y-2 ${
                ally.isFriend
                  ? 'border-[#15803D]/50 bg-emerald-50/70'
                  : 'border-slate-200 bg-white'
              }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-extrabold text-[#1E293B]">
                      {ally.name}
                    </span>
                    <span className="rounded bg-blue-100 px-1.5 py-0 text-[10px] font-bold text-[#2563EB]">
                      {ally.role}
                    </span>
                    {ally.isFriend && (
                      <span className="rounded bg-emerald-100 px-1.5 py-0 text-[10px] font-bold text-[#15803D]">
                        Friend
                      </span>
                    )}
                    {ally.intelBought && (
                      <span className="rounded bg-amber-100 px-1.5 py-0 text-[10px] font-bold text-[#B45309]">
                        Intel
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-600">
                    {PORTFOLIO_LABELS[ally.portfolio]} · {ally.ideology}
                  </p>
                </div>
                <span className="font-mono-tabular text-xs font-extrabold text-[#15803D]">
                  {ally.loyalty}%
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  disabled={locked || ap <= 0 || state.bankBalance < 4000}
                  onClick={() => onGiftAlly(ally.id, 'cash')}
                  className="btn-civic flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-[#FAFAF9] py-1.5 text-center hover:border-[#15803D] disabled:opacity-40 min-h-[42px]"
                >
                  <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-[#15803D]">
                    <Banknote className="h-3 w-3" />
                    Bribe P4k
                  </span>
                  <span className="text-[9px] text-slate-500">+14% Loy</span>
                </button>

                <button
                  type="button"
                  disabled={locked || ap <= 0 || state.bankBalance < 22000}
                  onClick={() => onGiftAlly(ally.id, 'car')}
                  className="btn-civic flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-[#FAFAF9] py-1.5 text-center hover:border-[#2563EB] disabled:opacity-40 min-h-[42px]"
                >
                  <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-[#2563EB]">
                    <Car className="h-3 w-3" />
                    SUV P22k
                  </span>
                  <span className="text-[9px] text-slate-500">+26% Loy</span>
                </button>

                <button
                  type="button"
                  disabled={locked || ap <= 0 || state.bankBalance < 55000}
                  onClick={() => onGiftAlly(ally.id, 'plot')}
                  className="btn-civic flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-[#FAFAF9] py-1.5 text-center hover:border-[#EAB308] disabled:opacity-40 min-h-[42px]"
                >
                  <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-[#B45309]">
                    <MapPin className="h-3 w-3" />
                    Plot P55k
                  </span>
                  <span className="text-[9px] text-slate-500">+42% Loy</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  disabled={locked || ap <= 0 || state.bankBalance < 2500}
                  onClick={() => onBuyNpcIntel(ally.id)}
                  className="btn-civic inline-flex items-center justify-center gap-1 rounded-xl border border-blue-200 bg-blue-50 py-1.5 text-[10px] font-extrabold text-[#2563EB] hover:bg-blue-100 disabled:opacity-40 min-h-[36px]"
                >
                  <Eye className="h-3 w-3" />
                  <span>Buy Intel (P2.5k)</span>
                </button>

                {ally.faction !== state.route && (
                  <button
                    type="button"
                    disabled={locked || ap <= 0 || state.bankBalance < 18000}
                    onClick={() => onBribeNpcToDefect(ally.id)}
                    className="btn-civic inline-flex items-center justify-center gap-1 rounded-xl border border-amber-300 bg-amber-50 py-1.5 text-[10px] font-extrabold text-[#B45309] hover:bg-amber-100 disabled:opacity-40 min-h-[36px]"
                  >
                    <UserCheck className="h-3 w-3" />
                    <span>Defect (P18k)</span>
                  </button>
                )}

                <button
                  type="button"
                  data-testid={`ally-talk-btn-${ally.id}`}
                  disabled={locked}
                  onClick={() => {
                    const res = startDialogueSession(state, {
                      channel: 'in_person',
                      goal: 'political_support',
                      targetId: ally.id,
                      targetKind: 'ally',
                    });
                    if (res.ok) onUpdateState(res.state);
                  }}
                  className="btn-civic inline-flex items-center justify-center gap-1 rounded-xl border border-[#15803D] bg-[#15803D] py-1.5 text-[10px] font-extrabold text-white hover:bg-[#166534] disabled:opacity-40 min-h-[36px]"
                >
                  <MessageCircle className="h-3 w-3" />
                  <span>Talk / Lobby</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* SUBTAB 3: FAMILY, MARRIAGE, AFFAIRS & HEIR */}
      {subTab === 'family' && (
        <div className="space-y-3">
          <section className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-extrabold tracking-wider text-[#2563EB] uppercase">
                Marriage &amp; Household
              </h2>
              <span className="text-[11px] font-medium text-slate-500">
                Child cost: P3,200/yr
              </span>
            </div>

            {!hasHome && (
              <div
                data-testid="family-no-home-notice"
                className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] font-bold text-[#92400E]"
              >
                <Lock className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                <span>{NO_HOME_CHILD_NOTICE}</span>
              </div>
            )}

            {state.spouse ? (
              <div className="space-y-2.5">
                <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <CharacterAvatar
                        seed={state.spouse.name}
                        gender={
                          state.people?.find((p) => p.name === state.spouse?.name)?.gender ??
                          state.phoneContacts?.find((c) => c.name === state.spouse?.name)?.gender ??
                          inferNpcGender(state.spouse.name, 'spouse')
                        }
                        role="spouse"
                        mood={
                          (state.spouse.happiness ?? state.spouse.loyalty) < 40
                            ? 'worried'
                            : (state.spouse.happiness ?? state.spouse.loyalty) >= 75
                            ? 'happy'
                            : 'neutral'
                        }
                        wealthTier="Wealthy"
                        size={40}
                        shape="rounded"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#1E293B]">
                          <Heart className="h-3.5 w-3.5 text-rose-500" />
                          <span className="truncate">{state.spouse.name}</span>
                        </div>
                        <p className="text-[11px] text-slate-600">
                          {state.spouse.occupation} · Married {state.spouse.marriedYear}
                          {state.spouse.weddingTier ? ` · ${state.spouse.weddingTier.toUpperCase()} Wedding` : ''}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono-tabular text-[11px] font-extrabold text-[#15803D]">
                      Happy {state.spouse.happiness ?? state.spouse.loyalty}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-blue-100">
                    <div
                      className={`h-full rounded-full ${
                        (state.spouse.happiness ?? state.spouse.loyalty) < 40
                          ? 'bg-rose-500'
                          : 'bg-[#15803D]'
                      }`}
                      style={{ width: `${Math.min(100, state.spouse.happiness ?? state.spouse.loyalty)}%` }}
                    />
                  </div>
                  {state.spouse.divorceRiskNotice && (
                    <div className="rounded-lg border border-rose-300 bg-rose-50 px-2 py-1 text-[10px] font-bold text-rose-700">
                      {state.spouse.divorceRiskNotice}
                    </div>
                  )}
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'date_night', label: 'Date Night', cost: 'P2,500' },
                        { id: 'luxury_gift', label: 'Buy Gift', cost: 'P8,000' },
                        { id: 'vacation', label: 'Vacation', cost: 'P22,000' },
                      ] as const
                    ).map((care) => (
                      <button
                        key={care.id}
                        type="button"
                        onClick={() => {
                          const res = spendTimeWithSpouse(state, care.id);
                          setFamilyFeedback(res.message);
                          if (res.ok) onUpdateState(res.state);
                        }}
                        className="rounded-lg border border-emerald-200 bg-white py-1 text-[9.5px] font-extrabold text-[#15803D] hover:bg-emerald-50"
                      >
                        {care.label} ({care.cost})
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    data-testid="spouse-talk-btn"
                    disabled={locked}
                    onClick={() => {
                      const spouseId = state.spouse?.spouseNpcId ?? 'spouse';
                      const hasSpouseGrudge = Boolean(
                        getNpcGrudge(state, {
                          id: spouseId,
                          name: state.spouse?.name ?? '',
                        })
                      );
                      const res = startDialogueSession(state, {
                        channel: 'in_person',
                        goal: hasSpouseGrudge ? 'settle_dispute' : 'chat',
                        targetId: spouseId,
                        targetKind: 'spouse',
                        targetName: state.spouse?.name,
                        targetGender: inferNpcGender(state.spouse?.name ?? 'Kabo'),
                      });
                      if (res.ok) onUpdateState(res.state);
                    }}
                    className="btn-civic flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#15803D] bg-[#15803D] py-1.5 text-[10px] font-extrabold text-white hover:bg-[#166534] disabled:opacity-40"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>Talk With Spouse</span>
                  </button>
                  {familyFeedback && (
                    <div className="text-[10px] font-bold text-[#15803D]">{familyFeedback}</div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    data-testid="have-child-btn"
                    disabled={state.children.length >= 4 || state.age > 65}
                    onClick={handleHaveChildClick}
                    className={`btn-civic flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-extrabold min-h-[44px] ${
                      !childCheck.allowed
                        ? 'border-slate-300 bg-slate-100 text-slate-600 hover:border-amber-400'
                        : 'border-blue-300 bg-blue-50 text-[#2563EB] hover:bg-blue-100 disabled:opacity-45'
                    }`}
                  >
                    {!childCheck.allowed ? (
                      <Lock className="h-3.5 w-3.5" />
                    ) : (
                      <Baby className="h-3.5 w-3.5" />
                    )}
                    <span>Have Child</span>
                  </button>

                  <button
                    type="button"
                    disabled={state.hasAffair}
                    onClick={onStartAffair}
                    className="btn-civic flex items-center justify-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-3 py-2.5 text-xs font-extrabold text-rose-700 hover:bg-rose-100 disabled:opacity-45 min-h-[44px]"
                  >
                    <Flame className="h-3.5 w-3.5 text-rose-600" />
                    <span>{state.hasAffair ? 'Affair Active' : 'Secret Affair'}</span>
                  </button>
                </div>

                {childGateError && (
                  <div
                    role="alert"
                    data-testid="child-gate-error"
                    className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-[11px] font-bold text-rose-700"
                  >
                    {childGateError}
                  </div>
                )}

                {state.hasAffair && state.affairPartner && (
                  <p className="text-[11px] font-semibold text-rose-600">
                    Covertly seeing {state.affairPartner}. Divorce &amp; scandal
                    risk each year!
                  </p>
                )}
              </div>
            ) : (() => {
              const datingPartners = getCitizensPool(state).filter(
                (p) =>
                  (p.roleType ?? p.directoryCategory ?? 'citizen') === 'citizen' &&
                  !isRestrictedFromRomance(state, p).blocked &&
                  (p.relationshipType === 'dating' || p.relationshipType === 'partner')
              );
              return (
                <div className="space-y-2.5">
                  <p className="text-xs text-slate-600">
                    Unmarried. Ask someone out &amp; date an everyday citizen in{' '}
                    <button
                      type="button"
                      onClick={() => setSubTab('people')}
                      className="font-extrabold text-[#15803D] underline"
                    >
                      People → Citizens
                    </button>{' '}
                    before proposing with Lobola &amp; Wedding ceremony (P45,000 – P250,000+). Political figures and rivals cannot be dated or married.
                  </p>
                  {datingPartners.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-300 bg-stone-50 p-3 text-xs text-slate-600">
                      Not dating anyone yet. Head to <strong>People → Citizens</strong> to meet and ask an everyday citizen out.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex flex-wrap gap-1">
                        {WEDDING_TIERS.map((wt) => (
                          <button
                            key={wt.id}
                            type="button"
                            onClick={() => setWeddingTier(wt.id)}
                            className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${
                              weddingTier === wt.id
                                ? 'border-[#15803D] bg-[#15803D] text-white'
                                : 'border-slate-200 bg-white text-slate-600'
                            }`}
                          >
                            {wt.label}
                          </button>
                        ))}
                      </div>
                      {datingPartners.map((p) => {
                        const cost = getWeddingCost(p, weddingTier);
                        return (
                          <div
                            key={p.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50/40 p-2.5"
                          >
                            <div>
                              <div className="text-xs font-black text-[#1E293B]">{p.name}</div>
                              <div className="text-[10px] text-slate-600">
                                {p.roleTitle} · Affection {p.affection}% · Status Std {p.wealthStandards}
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={state.bankBalance < cost}
                              onClick={() => {
                                const res = dateSocialNpc(state, p.id, 'propose', Math.random, weddingTier);
                                setFamilyFeedback(res.message);
                                if (res.ok) onUpdateState(res.state);
                              }}
                              className="btn-civic rounded-lg bg-[#FACC15] px-3 py-1.5 text-[10px] font-black text-[#1E293B] border border-[#1E293B]/30 disabled:opacity-45"
                            >
                              Propose ({formatMoney(cost)})
                            </button>
                          </div>
                        );
                      })}
                      {familyFeedback && (
                        <div className="text-[10px] font-bold text-[#15803D]">{familyFeedback}</div>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}
          </section>

          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-extrabold tracking-wider text-slate-700 uppercase">
                Dynasty &amp; Designated Heir
              </h2>
              {state.stateMetrics.onePartyState && (
                <span className="text-[11px] font-extrabold text-[#B45309]">
                  One-Party Succession Active
                </span>
              )}
            </div>

            {state.children.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-3 text-xs text-slate-600">
                No living children yet.
              </div>
            ) : (
              <div className="space-y-2">
                {state.children.map((child) => (
                  <div
                    key={child.id}
                    className={`flex items-center justify-between rounded-2xl border p-3 shadow-xs ${
                      child.isHeir
                        ? 'border-[#EAB308] bg-amber-50'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#1E293B]">
                        {child.isHeir && (
                          <Crown className="h-3.5 w-3.5 text-[#B45309]" />
                        )}
                        <span>{child.name}</span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-600 tabular-nums">
                        {child.gender} · Age {child.age} · Smarts {child.smarts}%
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={child.isHeir}
                      onClick={() => onDesignateHeir(child.id)}
                      className={`btn-civic rounded-xl px-2.5 py-1.5 text-[11px] font-extrabold min-h-[36px] ${
                        child.isHeir
                          ? 'bg-[#FACC15] text-[#1E293B] border border-[#1E293B]'
                          : 'border border-slate-300 bg-[#FAFAF9] text-slate-700 hover:border-[#15803D]'
                      }`}
                    >
                      {child.isHeir ? 'Designated Heir' : 'Set as Heir'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
