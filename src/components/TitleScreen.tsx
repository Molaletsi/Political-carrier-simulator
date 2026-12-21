import React, { useEffect, useState } from 'react';
import { COUNTRIES, HOME_VILLAGES, PARTIES } from '../game/constants';
import { inferNpcGender } from '../game/avatarTraits';
import type { CitizenPath, NpcGender, PartyId } from '../types/game';
import { ChevronRight, MapPin } from 'lucide-react';
import { OfficeRankBadge, PartyEmblemIcon } from './GameArtwork';

interface TitleScreenProps {
  onStart: (params: {
    playerName: string;
    playerGender?: NpcGender;
    countryId: string;
    homeVillageId: string;
    homeWard: string;
    partyId: Exclude<PartyId, 'CUSTOM'>;
    startingPath: CitizenPath;
  }) => void;
}

const START_PARTY_IDS: Exclude<PartyId, 'CUSTOM'>[] = [
  'BDP',
  'BNF',
  'BCP',
  'AP',
  'IND',
];

export const TitleScreen: React.FC<TitleScreenProps> = ({ onStart }) => {
  const [playerName, setPlayerName] = useState('Thabo Mokoena');
  const [playerGender, setPlayerGender] = useState<NpcGender>('male');
  const [genderTouched, setGenderTouched] = useState(false);
  const [countryId, setCountryId] = useState(COUNTRIES[0].id);
  const [homeVillageId, setHomeVillageId] = useState(HOME_VILLAGES[0].id);
  const [homeWard, setHomeWard] = useState(HOME_VILLAGES[0].defaultWard);
  const [partyId, setPartyId] = useState<Exclude<PartyId, 'CUSTOM'>>('BDP');

  const handleVillageChange = (newId: string) => {
    setHomeVillageId(newId);
    const v = HOME_VILLAGES.find((item) => item.id === newId);
    if (v) setHomeWard(v.defaultWard);
  };

  const handleBegin = () => {
    const cleanName = playerName.trim() || 'Thabo Mokoena';
    onStart({
      playerName: cleanName,
      playerGender: genderTouched ? playerGender : inferNpcGender(cleanName),
      countryId,
      homeVillageId,
      homeWard: homeWard.trim() || HOME_VILLAGES[0].defaultWard,
      partyId,
      startingPath: 'education',
    });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        (e.key === 'Enter' || e.key === ' ') &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        e.preventDefault();
        handleBegin();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const selectedParty = PARTIES[partyId];

  return (
    <div className="flex h-full flex-col justify-between bg-[#FAFAF9] text-[#1E293B] overflow-y-auto thin-scroll">
      {/* Emerald Civic Top Banner */}
      <div className="bg-gradient-to-br from-[#15803D] via-[#166534] to-[#14532D] px-5 pt-4 pb-4 text-white shadow-md">
        <div className="flex items-center gap-3.5">
          <OfficeRankBadge officeId={6} className="h-13 w-13 shrink-0" />
          <div>
            <p className="text-[10px] font-extrabold tracking-widest text-[#FACC15] uppercase">
              Hardcore Multi-Party Civic Sim
            </p>
            <h1 className="font-display text-2xl font-bold tracking-tight text-white leading-none mt-0.5">
              THE STATE
            </h1>
            <p className="mt-1 text-[11px] text-emerald-100/95 leading-snug">
              Climb from your village ward to President—navigate 4-party coalitions,
              National Budgets, rebellions &amp; betrayals.
            </p>
          </div>
        </div>
      </div>

      {/* Form Body */}
      <div className="flex-1 space-y-3 px-4 py-3.5">
        {/* Citizen Name & Republic */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1">
            <label
              htmlFor="citizen-name"
              className="block text-xs font-bold text-[#1E293B]"
            >
              Citizen Name
            </label>
            <input
              id="citizen-name"
              type="text"
              maxLength={32}
              value={playerName}
              onChange={(e) => {
                const next = e.target.value;
                setPlayerName(next);
                if (!genderTouched && next.trim()) {
                  setPlayerGender(inferNpcGender(next));
                }
              }}
              placeholder="Enter name"
              className="w-full rounded-xl border-2 border-emerald-700/20 bg-white px-3 py-2 text-xs font-semibold text-[#1E293B] placeholder-slate-400 shadow-xs focus:border-[#15803D] focus:outline-none"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="country-select"
              className="block text-xs font-bold text-[#1E293B]"
            >
              Republic
            </label>
            <select
              id="country-select"
              value={countryId}
              onChange={(e) => setCountryId(e.target.value)}
              className="w-full rounded-xl border-2 border-emerald-700/20 bg-white px-2.5 py-2 text-xs font-semibold text-[#1E293B] shadow-xs focus:border-[#15803D] focus:outline-none"
            >
              {COUNTRIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.flag} {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Citizen Gender */}
        <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-700/15 bg-white px-3 py-1.5">
          <span className="text-xs font-bold text-[#1E293B]">Gender</span>
          <div className="flex gap-1.5" role="group" aria-label="Citizen Gender">
            {(['male', 'female'] as const).map((g) => (
              <button
                key={g}
                type="button"
                data-testid={`title-gender-${g}`}
                onClick={() => {
                  setPlayerGender(g);
                  setGenderTouched(true);
                }}
                className={`rounded-lg px-3 py-1 text-[11px] font-extrabold capitalize transition-all ${
                  playerGender === g
                    ? 'bg-[#15803D] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        {/* Home Village / Town & Home Ward */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1">
            <label
              htmlFor="village-select"
              className="flex items-center gap-1 text-xs font-bold text-[#1E293B]"
            >
              <MapPin className="h-3.5 w-3.5 text-[#15803D]" />
              <span>Home Village/Town</span>
            </label>
            <select
              id="village-select"
              value={homeVillageId}
              onChange={(e) => handleVillageChange(e.target.value)}
              className="w-full rounded-xl border-2 border-emerald-700/20 bg-white px-2.5 py-2 text-xs font-semibold text-[#1E293B] shadow-xs focus:border-[#15803D] focus:outline-none"
            >
              {HOME_VILLAGES.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} ({v.kind})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="home-ward-input"
              className="block text-xs font-bold text-[#1E293B]"
            >
              Home Ward
            </label>
            <input
              id="home-ward-input"
              type="text"
              maxLength={28}
              value={homeWard}
              onChange={(e) => setHomeWard(e.target.value)}
              className="w-full rounded-xl border-2 border-emerald-700/20 bg-white px-2.5 py-2 text-xs font-semibold text-[#1E293B] shadow-xs focus:border-[#15803D] focus:outline-none"
            />
          </div>
        </div>

        {/* 4-Party + Independent Selector */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="block text-xs font-bold text-[#1E293B]">
              Choose Political Party
            </span>
            <span className="text-[10px] font-extrabold text-[#15803D]">
              {selectedParty.id === 'BDP' ? 'Incumbent Ruling' : selectedParty.id === 'IND' ? 'Non-Aligned' : 'Opposition'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {START_PARTY_IDS.map((pid) => {
              const p = PARTIES[pid];
              const active = partyId === pid;
              const isInd = pid === 'IND';
              return (
                <button
                  key={pid}
                  type="button"
                  onClick={() => setPartyId(pid)}
                  className={`btn-civic flex flex-col items-start rounded-xl border-2 p-2.5 text-left min-h-[44px] ${
                    isInd ? 'col-span-2' : ''
                  } ${
                    active
                      ? 'border-[#1E293B] bg-white shadow-sm ring-2 ring-[#FACC15]'
                      : 'border-slate-200 bg-white/80 text-slate-600 hover:border-emerald-600/40'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5">
                      <PartyEmblemIcon partyId={pid} className="h-4 w-4 shrink-0" />
                      <span className="text-xs font-extrabold text-[#1E293B]">
                        {p.shortName}
                      </span>
                    </div>
                    <span className="font-mono-tabular text-[10px] font-extrabold text-[#15803D]">
                      ${p.startCash.toLocaleString('en-US')}
                    </span>
                  </div>
                  <span className="mt-0.5 text-[10px] font-bold text-slate-500">
                    {p.stance}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Selected Party Perks & Drawback Card */}
          <div className="rounded-xl border border-emerald-700/20 bg-white px-3 py-2 text-[11px] shadow-xs space-y-0.5">
            <div className="font-extrabold text-[#1E293B]">
              {selectedParty.fullName} ({selectedParty.shortName})
            </div>
            <div className="text-[#15803D] font-semibold">
              + {selectedParty.perk}
            </div>
            <div className="text-rose-700 font-medium">
              - {selectedParty.drawback}
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-[11px] font-semibold text-[#15803D]">
          Every citizen starts at <strong>Age 18 in Ordinary Life</strong>. Study, work, build businesses, or tap <strong>Join Politics</strong> when you&apos;re ready.
        </div>
      </div>

      {/* Primary Start CTA */}
      <div className="border-t border-slate-200 bg-white px-5 py-3.5">
        <button
          type="button"
          data-start="true"
          onClick={handleBegin}
          className="btn-civic flex w-full items-center justify-center gap-2 rounded-xl border-2 border-[#1E293B] bg-gradient-to-r from-[#FACC15] to-[#EAB308] px-4 py-3 text-sm font-extrabold text-[#1E293B] shadow-md hover:brightness-105 min-h-[46px]"
        >
          <span>Enter Public Life</span>
          <ChevronRight className="h-4 w-4" />
        </button>
        <p className="mt-1.5 text-center text-[10px] font-medium text-slate-500">
          Fictional political simulation — all NPCs and events are generated.
        </p>
      </div>
    </div>
  );
};
