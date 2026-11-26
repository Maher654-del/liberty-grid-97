import { Play, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';

interface TitleMenuProps {
  hasSave: boolean;
  onStartNew: () => void;
  onContinue: () => void;
  onOpenSettings: () => void;
}

export function TitleMenu({ hasSave, onStartNew, onContinue, onOpenSettings }: TitleMenuProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-neutral-950 p-6 md:p-10">
      <div className="w-full max-w-5xl rounded-2xl bg-neutral-900 border border-neutral-800 shadow-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left Visual Cover Artwork */}
        <div className="lg:col-span-7 relative min-h-[280px] lg:min-h-[540px] bg-neutral-950 overflow-hidden">
          {!imgError ? (
            <img
              src="/src/assets/images/liberty_grid_cover_1795454155873.jpg"
              alt="Liberty Grid 97 archipelago cover artwork"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-neutral-900 via-amber-950/40 to-neutral-950 flex items-center justify-center p-8">
              <span className="font-display text-4xl font-extrabold text-amber-400">LIBERTY GRID &apos;97</span>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-neutral-950 via-neutral-950/30 to-transparent" />
          <div className="absolute bottom-6 left-6 right-6">
            <p className="text-xs font-medium text-amber-400 tracking-wide">
              4 Connected Islands · 6 Bridges · Cricket &amp; Golf · GP &amp; Off-Road Racing · 116+ Heroes
            </p>
            <h1 className="mt-1 font-display text-4xl md:text-5xl font-extrabold tracking-tight text-white leading-none">
              LIBERTY GRID &apos;97
            </h1>
          </div>
        </div>

        {/* Right Controls & Briefing */}
        <div className="lg:col-span-5 p-7 md:p-8 flex flex-col justify-between gap-6 bg-neutral-900">
          <div>
            <h2 className="text-lg font-semibold text-neutral-100">3D Open-World Archipelago Sandbox</h2>
            <p className="mt-2 text-sm text-neutral-400 leading-relaxed">
              Cross 6 bridges linking Liberty City to Apex Sports Island, Emerald Golf Links, and Outlaw Off-Road Island.
              Play 3D Cricket &amp; Golf, race futuristic cars, visit 21+ pubs, and unleash 116+ superhero powers.
            </p>

            {/* Key Features List */}
            <div className="mt-6 space-y-2.5 text-xs text-neutral-300 border-t border-neutral-800 pt-5">
              <div className="flex justify-between gap-4">
                <span className="text-neutral-400">Walk / Run / Jump</span>
                <span className="font-mono-tabular text-neutral-100">WASD · Shift · Space</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-neutral-400">Super Punch / Kick / Power / Fly</span>
                <span className="font-mono-tabular text-neutral-100">Z / X / G / C</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-neutral-400">Heroes &amp; Settings Menu</span>
                <span className="font-mono-tabular text-neutral-100">P · 116+ Heroes</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-neutral-400">Vehicle / Enter / Cricket &amp; Golf</span>
                <span className="font-mono-tabular text-neutral-100">F Car/Boat · E Interact</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-neutral-400">Weapons / Radio / Camera / Map</span>
                <span className="font-mono-tabular text-neutral-100">1-4 / R / V / M</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            {hasSave && (
              <button
                type="button"
                onClick={onContinue}
                className="w-full py-3 px-4 rounded-lg bg-amber-400 text-neutral-950 font-semibold text-sm flex items-center justify-center gap-2 hover:bg-amber-300 transition-colors"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Continue Saved Career</span>
              </button>
            )}
            <button
              type="button"
              onClick={onStartNew}
              className={`w-full py-3 px-4 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 transition-colors ${
                hasSave
                  ? 'bg-neutral-800 text-neutral-100 hover:bg-neutral-700'
                  : 'bg-amber-400 text-neutral-950 hover:bg-amber-300'
              }`}
            >
              {hasSave ? <RotateCcw className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
              <span>{hasSave ? 'Start New Career' : 'Start Game'}</span>
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="w-full py-2.5 px-4 rounded-lg bg-neutral-950 border border-neutral-700 text-neutral-200 font-medium text-xs flex items-center justify-center gap-2 hover:border-amber-400 transition-colors"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-amber-400" />
              <span>Choose Hero (116+) &amp; Settings</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
