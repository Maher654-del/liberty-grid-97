import { Clock, Search, Shield, Sparkles, Volume2, VolumeX, Wind, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  CHARACTER_ROSTER,
  CharacterUniverse,
  getCharacterDef,
  POWER_LABELS,
  PowerKind,
} from '../game/characters';
import { GameEngine } from '../game/engine';
import { HudSnapshot } from '../game/types';

interface SettingsModalProps {
  engine: GameEngine;
  hud: HudSnapshot;
  touchControlsOpen: boolean;
  onToggleTouchControls: () => void;
  onToggleMute: () => void;
  onSyncHud: () => void;
  onClose: () => void;
}

const POWER_KEYS: PowerKind[] = [
  'SUPER_PUNCH',
  'SUPER_KICK',
  'REPULSOR',
  'MJOLNIR_LIGHTNING',
  'HEAT_VISION',
  'SPEEDSTER',
  'SEISMIC_SLAM',
  'ARCANE_BLAST',
  'SHIELD_WEB',
];

const TIME_PRESETS = [
  { label: 'Morning 08:30', hour: 8.5 },
  { label: 'Noon 12:30', hour: 12.5 },
  { label: 'Sunset 18:15', hour: 18.25 },
  { label: 'Night 23:00', hour: 23.0 },
];

export function SettingsModal({
  engine,
  hud,
  touchControlsOpen,
  onToggleTouchControls,
  onToggleMute,
  onSyncHud,
  onClose,
}: SettingsModalProps) {
  const [search, setSearch] = useState('');
  const [universe, setUniverse] = useState<'ALL' | CharacterUniverse>('ALL');

  const counts = useMemo(() => {
    let marvel = 0;
    let dc = 0;
    let liberty = 0;
    for (const c of CHARACTER_ROSTER) {
      if (c.universe === 'MARVEL') marvel++;
      else if (c.universe === 'DC') dc++;
      else liberty++;
    }
    return { all: CHARACTER_ROSTER.length, marvel, dc, liberty };
  }, []);

  const filteredHeroes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return CHARACTER_ROSTER.filter((c) => {
      if (universe !== 'ALL' && c.universe !== universe) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.role.toLowerCase().includes(q) ||
        c.universe.toLowerCase().includes(q) ||
        POWER_LABELS[c.defaultPower].label.toLowerCase().includes(q)
      );
    });
  }, [search, universe]);

  const selectedHero = getCharacterDef(hud.characterId);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/92 p-4 md:p-6">
      <div className="w-full max-w-6xl max-h-[90vh] rounded-xl bg-neutral-900 border border-neutral-700 shadow-2xl flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-neutral-800 bg-neutral-950">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-wide text-white">
              Heroes, Superpowers &amp; World Settings
            </h2>
            <p className="text-xs text-neutral-400">
              Active Hero: {selectedHero.name} · {selectedHero.universe} · {POWER_LABELS[hud.activePowerKind].label}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-amber-400 text-neutral-950 font-semibold text-xs hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0"
            >
              Back to City
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close settings"
              className="p-2 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Two-Pane Content */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          {/* Left Pane: 116+ Character Picker */}
          <div className="lg:col-span-8 flex flex-col min-h-0 border-b lg:border-b-0 lg:border-r border-neutral-800">
            <div className="p-4 border-b border-neutral-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-neutral-900">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search Iron Man, Thor, Superman, Batman, Flash, Spider..."
                  className="w-full pl-9 pr-3 py-2 rounded-lg bg-neutral-950 border border-neutral-700 text-xs text-neutral-100 placeholder:text-neutral-500 focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="flex items-center gap-1 p-1 rounded-lg bg-neutral-950 border border-neutral-800 shrink-0">
                {(
                  [
                    { id: 'ALL', label: `All (${counts.all})` },
                    { id: 'MARVEL', label: `Marvel (${counts.marvel})` },
                    { id: 'DC', label: `DC (${counts.dc})` },
                    { id: 'LIBERTY', label: `Liberty (${counts.liberty})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setUniverse(tab.id)}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      universe === tab.id
                        ? 'bg-amber-400 text-neutral-950 font-semibold'
                        : 'text-neutral-300 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
              {filteredHeroes.map((hero) => {
                const isSelected = hero.id === hud.characterId;
                return (
                  <button
                    key={hero.id}
                    type="button"
                    onClick={() => {
                      engine.selectCharacter(hero.id);
                      onSyncHud();
                    }}
                    className={`p-3 rounded-lg border text-left transition-colors flex items-start gap-3 ${
                      isSelected
                        ? 'bg-neutral-800 border-amber-400'
                        : 'bg-neutral-950/80 border-neutral-800 hover:border-neutral-600'
                    }`}
                  >
                    <div
                      className="w-9 h-9 rounded-md shrink-0 border border-white/15 flex items-center justify-center font-display text-sm font-bold text-white"
                      style={{
                        background: `linear-gradient(135deg, ${hero.suitColor} 55%, ${hero.accentColor} 100%)`,
                      }}
                    >
                      {hero.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-semibold text-neutral-100 truncate">{hero.name}</span>
                        {isSelected && (
                          <span className="text-[10px] font-bold text-amber-400 shrink-0">ACTIVE</span>
                        )}
                      </div>
                      <div className="text-[11px] text-neutral-400 truncate">{hero.role}</div>
                      <div className="mt-1 text-[10px] text-neutral-300 truncate">
                        {hero.universe} · {POWER_LABELS[hero.defaultPower].short}
                        {hero.canFly ? ' · Flight' : ''}
                      </div>
                    </div>
                  </button>
                );
              })}
              {filteredHeroes.length === 0 && (
                <div className="col-span-full py-10 text-center text-sm text-neutral-400">
                  No characters match &ldquo;{search}&rdquo;.
                </div>
              )}
            </div>
          </div>

          {/* Right Pane: Powers, Flight, Time & Controls */}
          <div className="lg:col-span-4 overflow-y-auto p-5 space-y-5 bg-neutral-900">
            <div>
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>Superpower Loadout</span>
              </h3>
              <p className="mt-1 text-xs text-neutral-400">
                Hotkeys: Z Super Punch · X Super Kick · G Signature Power · C Flight
              </p>

              <div className="mt-3 space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    engine.setPowersConfig({ powersEnabled: !hud.powersEnabled });
                    onSyncHud();
                  }}
                  className={`w-full px-3.5 py-2.5 rounded-lg border text-xs font-medium flex items-center justify-between transition-colors ${
                    hud.powersEnabled
                      ? 'bg-emerald-950/60 border-emerald-600 text-emerald-200'
                      : 'bg-neutral-950 border-neutral-700 text-neutral-300'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Shield className="w-4 h-4" />
                    <span>Superpowers Mode</span>
                  </span>
                  <span className="font-mono-tabular font-bold">
                    {hud.powersEnabled ? 'ENABLED' : 'STREET ONLY'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    engine.setPowersConfig({ allFlightEnabled: !hud.allFlightEnabled });
                    onSyncHud();
                  }}
                  className={`w-full px-3.5 py-2.5 rounded-lg border text-xs font-medium flex items-center justify-between transition-colors ${
                    hud.allFlightEnabled
                      ? 'bg-sky-950/60 border-sky-500 text-sky-200'
                      : 'bg-neutral-950 border-neutral-700 text-neutral-300'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Wind className="w-4 h-4" />
                    <span>Unlock Flight for All Heroes</span>
                  </span>
                  <span className="font-mono-tabular font-bold">
                    {hud.allFlightEnabled ? 'ALL FLY' : 'HERO ONLY'}
                  </span>
                </button>
              </div>
            </div>

            <div className="pt-4 border-t border-neutral-800">
              <div className="text-xs font-semibold text-neutral-200 mb-2">
                Signature Power [G] Override
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    engine.setPowersConfig({ powerOverride: 'CHARACTER_DEFAULT' });
                    onSyncHud();
                  }}
                  className={`col-span-2 px-2.5 py-2 rounded-lg border text-xs font-medium text-left transition-colors ${
                    hud.powerOverride === 'CHARACTER_DEFAULT'
                      ? 'bg-amber-400 border-amber-300 text-neutral-950 font-semibold'
                      : 'bg-neutral-950 border-neutral-800 text-neutral-300 hover:border-neutral-600'
                  }`}
                >
                  Hero Default ({POWER_LABELS[selectedHero.defaultPower].label})
                </button>
                {POWER_KEYS.map((pk) => (
                  <button
                    key={pk}
                    type="button"
                    onClick={() => {
                      engine.setPowersConfig({ powerOverride: pk });
                      onSyncHud();
                    }}
                    className={`px-2.5 py-2 rounded-lg border text-xs text-left transition-colors truncate ${
                      hud.powerOverride === pk
                        ? 'bg-amber-400 border-amber-300 text-neutral-950 font-semibold'
                        : 'bg-neutral-950 border-neutral-800 text-neutral-300 hover:border-neutral-600'
                    }`}
                  >
                    {POWER_LABELS[pk].short}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-neutral-800">
              <div className="text-xs font-semibold text-neutral-200 flex items-center gap-1.5 mb-2">
                <Clock className="w-3.5 h-3.5 text-amber-400" />
                <span>World Time of Day ({hud.timeOfDayStr})</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {TIME_PRESETS.map((tp) => (
                  <button
                    key={tp.label}
                    type="button"
                    onClick={() => {
                      engine.setTimeOfDay(tp.hour);
                      onSyncHud();
                    }}
                    className="px-2.5 py-2 rounded-lg bg-neutral-950 border border-neutral-800 text-xs text-neutral-200 hover:border-amber-400 transition-colors"
                  >
                    {tp.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-neutral-800 flex flex-col gap-2">
              <button
                type="button"
                onClick={onToggleMute}
                className="w-full px-3.5 py-2 rounded-lg bg-neutral-950 border border-neutral-800 text-xs text-neutral-200 hover:border-amber-400 flex items-center justify-between transition-colors"
              >
                <span className="flex items-center gap-2">
                  {hud.muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
                  <span>Game Audio</span>
                </span>
                <span className="font-mono-tabular">{hud.muted ? 'MUTED' : 'ON'}</span>
              </button>
              <button
                type="button"
                onClick={onToggleTouchControls}
                className="w-full px-3.5 py-2 rounded-lg bg-neutral-950 border border-neutral-800 text-xs text-neutral-200 hover:border-amber-400 flex items-center justify-between transition-colors"
              >
                <span>On-Screen Touch Pad</span>
                <span className="font-mono-tabular">{touchControlsOpen ? 'VISIBLE' : 'HIDDEN'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
