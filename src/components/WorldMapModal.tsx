import { useEffect, useRef, useState } from 'react';
import { Navigation, X } from 'lucide-react';
import { DISTRICT_NAMES, GRID_SIZE, TILE_SIZE, WORLD_SIZE } from '../game/cityGen';
import { GameEngine } from '../game/engine';

interface WorldMapModalProps {
  engine: GameEngine;
  onClose: () => void;
  onSetWaypoint: (pt: { x: number; y: number } | null) => void;
}

export function WorldMapModal({ engine, onClose, onSetWaypoint }: WorldMapModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [showCitizens, setShowCitizens] = useState(true);
  const [showTraffic, setShowTraffic] = useState(true);

  useEffect(() => {
    let raf = 0;
    const render = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const size = canvas.width;
          const scale = size / WORLD_SIZE;

          ctx.clearRect(0, 0, size, size);
          ctx.fillStyle = '#09090b';
          ctx.fillRect(0, 0, size, size);

          // Draw city tiles
          for (let r = 0; r < GRID_SIZE; r++) {
            for (let c = 0; c < GRID_SIZE; c++) {
              const t = engine.map.tiles[r][c];
              const x = c * TILE_SIZE * scale;
              const y = r * TILE_SIZE * scale;
              const s = TILE_SIZE * scale + 0.5;
              if (t === 'WATER') ctx.fillStyle = '#0c4a6e';
              else if (t === 'BEACH') ctx.fillStyle = '#d6b87c';
              else if (t === 'HILL') ctx.fillStyle = '#166534';
              else if (t === 'PARK') ctx.fillStyle = '#14532d';
              else if (t === 'STADIUM') ctx.fillStyle = '#15803d';
              else if (t === 'GOLF') ctx.fillStyle = '#16a34a';
              else if (t === 'RACETRACK') ctx.fillStyle = '#3f3f46';
              else if (t === 'AIRPORT') ctx.fillStyle = '#334155';
              else if (t === 'OFFROAD_TRACK') ctx.fillStyle = '#78350f';
              else if (t === 'BRIDGE_NS' || t === 'BRIDGE_EW') ctx.fillStyle = '#9ca3af';
              else if (t === 'BUILDING') ctx.fillStyle = '#27272a';
              else if (t === 'PIER') ctx.fillStyle = '#78350f';
              else if (t === 'ALLEY') ctx.fillStyle = '#3f3f46';
              else ctx.fillStyle = '#52525b';
              ctx.fillRect(x, y, s, s);
            }
          }

          // District & Island labels
          ctx.fillStyle = 'rgba(255,255,255,0.82)';
          ctx.font = '700 11px "Barlow Condensed", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('LIBERTY HILLS', 3.0 * TILE_SIZE * scale, 1.5 * TILE_SIZE * scale);
          ctx.fillText('DOWNTOWN', 6.5 * TILE_SIZE * scale, 3.2 * TILE_SIZE * scale);
          ctx.fillText('CHINATOWN', 15.5 * TILE_SIZE * scale, 2.2 * TILE_SIZE * scale);
          ctx.fillText('CENTRAL PARK & ZOO', 9 * TILE_SIZE * scale, 9.2 * TILE_SIZE * scale);
          ctx.fillText('MIDTOWN', 8.5 * TILE_SIZE * scale, 17 * TILE_SIZE * scale);
          ctx.fillText('SUNSET BEACH', 2.0 * TILE_SIZE * scale, 19.5 * TILE_SIZE * scale);
          ctx.fillText('HARBOR', 21.0 * TILE_SIZE * scale, 11 * TILE_SIZE * scale);
          ctx.fillStyle = '#fde047';
          ctx.fillText('APEX ISLAND (AIRPORT & CRICKET)', 29.5 * TILE_SIZE * scale, 6.5 * TILE_SIZE * scale);
          ctx.fillText('EMERALD ISLAND (GOLF & VILLAGE)', 29.5 * TILE_SIZE * scale, 28.0 * TILE_SIZE * scale);
          ctx.fillText('OUTLAW ISLAND (OFF-ROAD)', 9.0 * TILE_SIZE * scale, 29.5 * TILE_SIZE * scale);

          // Garages
          for (const g of engine.map.garages) {
            ctx.fillStyle = '#f59e0b';
            ctx.fillRect((g.x + g.w / 2) * scale - 4, (g.y + g.h / 2) * scale - 4, 8, 8);
          }

          // Open 24/7 Marts, Pubs 21+ & Player Main House
          for (const op of engine.map.openPlaces) {
            const ox = op.doorX * scale;
            const oy = op.doorY * scale;
            ctx.fillStyle = op.kind === 'HOUSE' ? '#38bdf8' : op.kind === 'PUB' ? '#ec4899' : '#22c55e';
            ctx.fillRect(ox - 5.5, oy - 5.5, 11, 11);
            ctx.fillStyle = '#09090b';
            ctx.font = 'bold 8px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(op.kind === 'HOUSE' ? 'H' : op.kind === 'PUB' ? 'P' : 'M', ox, oy + 0.5);
          }

          // Payphones
          for (const ph of engine.map.payphones) {
            ctx.fillStyle = ph.ringing ? '#facc15' : '#71717a';
            ctx.beginPath();
            ctx.arc(ph.x * scale, ph.y * scale, ph.ringing ? 5 : 3.5, 0, Math.PI * 2);
            ctx.fill();
          }

          // Live Citizens
          if (showCitizens) {
            for (const c of engine.citizens) {
              if (!c.alive) continue;
              ctx.fillStyle = c.isPolice
                ? '#3b82f6'
                : c.routine === 'TAXI_WAITING'
                  ? '#eab308'
                  : c.routine === 'FLEEING'
                    ? '#fb7185'
                    : '#34d399';
              ctx.fillRect(c.x * scale - 1.5, c.y * scale - 1.5, 3, 3);
            }
          }

          // Live Traffic & Ocean Boats
          if (showTraffic) {
            for (const v of engine.vehicles) {
              if (v.wrecked) continue;
              ctx.fillStyle = v.driverId === 'POLICE_CHASE' ? '#ef4444' : '#e4e4e7';
              ctx.fillRect(v.x * scale - 2.5, v.y * scale - 2.5, 5, 5);
            }
            for (const bt of engine.boats) {
              ctx.fillStyle = '#38bdf8';
              ctx.beginPath();
              ctx.arc(bt.x * scale, bt.y * scale, bt.kind === 'CARGO_SHIP' ? 4.5 : 3, 0, Math.PI * 2);
              ctx.fill();
            }
            for (const sp of engine.skyPlanes) {
              ctx.fillStyle = '#f8fafc';
              ctx.beginPath();
              ctx.arc(sp.x * scale, sp.y * scale, 3.8, 0, Math.PI * 2);
              ctx.fill();
            }
            const heli = engine.helicopter;
            ctx.fillStyle = '#22d3ee';
            ctx.beginPath();
            ctx.arc(heli.x * scale, heli.y * scale, 3.5, 0, Math.PI * 2);
            ctx.fill();
          }

          // Mission Target
          if (engine.activeMission) {
            const st = engine.activeMission.def.steps[engine.activeMission.stepIndex];
            if (st?.targetX && st?.targetY) {
              ctx.strokeStyle = '#facc15';
              ctx.lineWidth = 2.5;
              ctx.beginPath();
              ctx.arc(st.targetX * scale, st.targetY * scale, 9, 0, Math.PI * 2);
              ctx.stroke();
            }
          }

          // Custom GPS Waypoint
          if (engine.customWaypoint) {
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(engine.customWaypoint.x * scale, engine.customWaypoint.y * scale, 8, 0, Math.PI * 2);
            ctx.stroke();
          }

          // Player marker
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.arc(engine.player.x * scale, engine.player.y * scale, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#09090b';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [engine, showCitizens, showTraffic]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const wx = ((e.clientX - rect.left) / rect.width) * WORLD_SIZE;
    const wy = ((e.clientY - rect.top) / rect.height) * WORLD_SIZE;
    onSetWaypoint({ x: wx, y: wy });
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-neutral-950/92 p-6">
      <div className="w-full max-w-4xl rounded-xl bg-neutral-900 border border-neutral-700 shadow-2xl overflow-hidden flex flex-col md:flex-row">
        <div className="p-4 flex items-center justify-center bg-neutral-950">
          <canvas
            ref={canvasRef}
            width={540}
            height={540}
            onClick={handleCanvasClick}
            className="w-full max-w-[520px] aspect-square rounded-lg border border-neutral-800 cursor-crosshair"
          />
        </div>

        <div className="flex-1 p-6 flex flex-col justify-between gap-6">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold text-neutral-100">Liberty Grid City Map</h2>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
                aria-label="Close map"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="mt-1 text-xs text-neutral-400">
              Click anywhere on the map to set a GPS waypoint. Live traffic and citizen routines update in real time.
            </p>

            {/* Layer toggles */}
            <div className="mt-5 flex flex-col gap-2">
              <label className="flex items-center justify-between text-sm text-neutral-200 cursor-pointer">
                <span>Live Citizens ({engine.citizens.filter((c) => c.alive).length})</span>
                <input
                  type="checkbox"
                  checked={showCitizens}
                  onChange={(e) => setShowCitizens(e.target.checked)}
                  className="accent-amber-400 w-4 h-4"
                />
              </label>
              <label className="flex items-center justify-between text-sm text-neutral-200 cursor-pointer">
                <span>Active Vehicles ({engine.vehicles.filter((v) => !v.wrecked).length})</span>
                <input
                  type="checkbox"
                  checked={showTraffic}
                  onChange={(e) => setShowTraffic(e.target.checked)}
                  className="accent-amber-400 w-4 h-4"
                />
              </label>
            </div>

            {/* Map Legend */}
            <div className="mt-6 space-y-2 text-xs text-neutral-300 border-t border-neutral-800 pt-4">
              <div className="flex items-center gap-2.5">
                <span className="w-3 h-3 rounded-full bg-amber-400 inline-block" />
                <span>Player & Ringing Payphones (Missions)</span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="w-3 h-3 rounded-sm bg-sky-400 inline-block" />
                <span>Your Main House [H] (Sleep, Save, Wardrobe &amp; Stash)</span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="w-3 h-3 rounded-sm bg-emerald-500 inline-block" />
                <span>Open 24/7 Marts [M] (Food, Armor, Ammo &amp; Register)</span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="w-3 h-3 rounded-sm bg-pink-500 inline-block" />
                <span>21+ Pubs &amp; Lounges [P] (VIP Bar, DJ Floor &amp; Drinks)</span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="w-3 h-3 rounded-sm bg-amber-500 inline-block" />
                <span>Pay &apos;n&apos; Spray Garages (Repair & Clear Wanted)</span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="w-3 h-3 rounded-sm bg-emerald-400 inline-block" />
                <span>Citizens Commuting / Working / Strolling</span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="w-3 h-3 rounded-sm bg-blue-500 inline-block" />
                <span>Police Officers & Patrol Cruisers</span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="w-3 h-3 rounded-full border-2 border-sky-400 inline-block" />
                <span>Custom GPS Waypoint</span>
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-neutral-800 text-xs text-neutral-400">
              Current District: <span className="text-neutral-200 font-medium">{DISTRICT_NAMES[engine.getHudSnapshot().district]}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {engine.customWaypoint && (
              <button
                type="button"
                onClick={() => onSetWaypoint(null)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-neutral-800 text-xs font-medium text-neutral-200 hover:bg-neutral-700 transition-colors"
              >
                <Navigation className="w-3.5 h-3.5 text-sky-400" />
                <span>Clear Waypoint</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2 px-4 rounded-lg bg-amber-400 text-neutral-950 text-sm font-semibold hover:bg-amber-300 transition-colors"
            >
              Return to City
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
