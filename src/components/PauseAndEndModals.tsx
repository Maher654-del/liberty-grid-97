import { HudSnapshot } from '../game/types';

interface PauseModalProps {
  hud: HudSnapshot;
  onResume: () => void;
  onOpenSettings: () => void;
  onOpenMap: () => void;
  onRestart: () => void;
}

export function PauseModal({ hud, onResume, onOpenSettings, onOpenMap, onRestart }: PauseModalProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-neutral-950/90 p-6">
      <div className="w-full max-w-md rounded-xl bg-neutral-900 border border-neutral-700 p-6 shadow-2xl">
        <h2 className="font-display text-3xl font-extrabold text-white">Game Paused</h2>
        <p className="mt-1 text-sm text-neutral-400">
          Playing as {hud.characterName} · Progress auto-saves after missions and fares.
        </p>

        <div className="mt-5 grid grid-cols-2 gap-3 rounded-lg bg-neutral-950 border border-neutral-800 p-4 text-xs">
          <div>
            <div className="text-neutral-400">Cash</div>
            <div className="mt-0.5 font-mono-tabular text-base font-bold text-emerald-400">
              ${hud.money.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-neutral-400">Missions Cleared</div>
            <div className="mt-0.5 font-mono-tabular text-base font-bold text-neutral-100">
              {hud.stats.missionsCompleted} / 5
            </div>
          </div>
          <div>
            <div className="text-neutral-400">Cars Stolen</div>
            <div className="mt-0.5 font-mono-tabular text-base font-bold text-neutral-100">
              {hud.stats.carsStolen}
            </div>
          </div>
          <div>
            <div className="text-neutral-400">Taxi Fares &amp; Stunts</div>
            <div className="mt-0.5 font-mono-tabular text-base font-bold text-neutral-100">
              {hud.stats.taxiFares} · {hud.stats.stuntJumps}
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-2.5 px-4 rounded-lg bg-amber-400 text-neutral-950 font-semibold text-sm hover:bg-amber-300 transition-colors"
          >
            Resume Game
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="w-full py-2.5 px-4 rounded-lg bg-neutral-800 text-neutral-100 font-medium text-sm hover:bg-neutral-700 transition-colors"
          >
            Heroes (116+) &amp; Settings
          </button>
          <button
            type="button"
            onClick={onOpenMap}
            className="w-full py-2.5 px-4 rounded-lg bg-neutral-800 text-neutral-100 font-medium text-sm hover:bg-neutral-700 transition-colors"
          >
            Open City Map
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="w-full py-2.5 px-4 rounded-lg bg-neutral-950 border border-neutral-700 text-rose-400 font-medium text-sm hover:bg-neutral-800 transition-colors"
          >
            Restart New Career
          </button>
        </div>
      </div>
    </div>
  );
}

interface EndBannerModalProps {
  kind: 'WASTED' | 'BUSTED';
  onContinue: () => void;
  onRestart: () => void;
}

export function EndBannerModal({ kind, onContinue, onRestart }: EndBannerModalProps) {
  const isWasted = kind === 'WASTED';
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-neutral-950/92 p-6">
      <div className="w-full max-w-md rounded-xl bg-neutral-900 border border-neutral-700 p-7 text-center shadow-2xl">
        <h2
          className={`font-display text-5xl font-extrabold tracking-wide ${
            isWasted ? 'text-rose-500' : 'text-sky-400'
          }`}
        >
          {kind}
        </h2>
        <p className="mt-2 text-sm text-neutral-300">
          {isWasted
            ? 'All Saints Hospital patched you up for $250. Your active mission was aborted.'
            : 'LCPD booked and released you on $250 bail. Keep a lower profile next time.'}
        </p>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onContinue}
            className="w-full py-2.5 px-4 rounded-lg bg-amber-400 text-neutral-950 font-semibold text-sm hover:bg-amber-300 transition-colors"
          >
            Return to Streets
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="w-full py-2.5 px-4 rounded-lg bg-neutral-800 text-neutral-200 font-medium text-sm hover:bg-neutral-700 transition-colors"
          >
            Restart Career
          </button>
        </div>
      </div>
    </div>
  );
}
