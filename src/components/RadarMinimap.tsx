import { useEffect, useRef } from 'react';
import { GRID_SIZE, TILE_SIZE, WORLD_SIZE } from '../game/cityGen';
import { GameEngine } from '../game/engine';

interface RadarMinimapProps {
  engine: GameEngine;
  onOpenWorldMap: () => void;
}

export function RadarMinimap({ engine, onOpenWorldMap }: RadarMinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let raf = 0;
    const draw = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const size = canvas.width;
          ctx.clearRect(0, 0, size, size);
          ctx.fillStyle = '#09090b';
          ctx.fillRect(0, 0, size, size);

          const radarRange = 1150;
          const scale = size / (radarRange * 2);

          ctx.save();
          ctx.translate(size / 2, size / 2);

          const px = engine.player.x;
          const py = engine.player.y;

          // Draw tiles near player
          const minC = Math.max(0, Math.floor((px - radarRange) / TILE_SIZE));
          const maxC = Math.min(GRID_SIZE - 1, Math.ceil((px + radarRange) / TILE_SIZE));
          const minR = Math.max(0, Math.floor((py - radarRange) / TILE_SIZE));
          const maxR = Math.min(GRID_SIZE - 1, Math.ceil((py + radarRange) / TILE_SIZE));

          for (let r = minR; r <= maxR; r++) {
            for (let c = minC; c <= maxC; c++) {
              const t = engine.map.tiles[r][c];
              const rx = (c * TILE_SIZE - px) * scale;
              const ry = (r * TILE_SIZE - py) * scale;
              const rs = TILE_SIZE * scale + 0.5;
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
              else ctx.fillStyle = '#52525b';
              ctx.fillRect(rx, ry, rs, rs);
            }
          }

          // Garages
          for (const g of engine.map.garages) {
            const gx = (g.x + g.w / 2 - px) * scale;
            const gy = (g.y + g.h / 2 - py) * scale;
            ctx.fillStyle = '#f59e0b';
            ctx.fillRect(gx - 3, gy - 3, 6, 6);
          }

          // Open 24/7 Marts, Pubs 21+ & Player Main House
          for (const op of engine.map.openPlaces) {
            const ox = (op.doorX - px) * scale;
            const oy = (op.doorY - py) * scale;
            ctx.fillStyle = op.kind === 'HOUSE' ? '#38bdf8' : op.kind === 'PUB' ? '#ec4899' : '#22c55e';
            ctx.fillRect(ox - 4.5, oy - 4.5, 9, 9);
            ctx.fillStyle = '#09090b';
            ctx.font = 'bold 7px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(op.kind === 'HOUSE' ? 'H' : op.kind === 'PUB' ? 'P' : 'M', ox, oy + 0.5);
          }

          // Ringing payphones
          for (const ph of engine.map.payphones) {
            if (!ph.ringing) continue;
            const x = (ph.x - px) * scale;
            const y = (ph.y - py) * scale;
            ctx.fillStyle = '#facc15';
            ctx.beginPath();
            ctx.arc(x, y, 3.5, 0, Math.PI * 2);
            ctx.fill();
          }

          // Nearby traffic & police blips
          for (const v of engine.vehicles) {
            if (v.driverId === 'PLAYER' || v.wrecked) continue;
            const vx = (v.x - px) * scale;
            const vy = (v.y - py) * scale;
            if (Math.abs(vx) > size / 2 || Math.abs(vy) > size / 2) continue;
            if (v.driverId === 'POLICE_CHASE') {
              ctx.fillStyle = Math.floor(engine.timeSec * 8) % 2 === 0 ? '#ef4444' : '#3b82f6';
              ctx.beginPath();
              ctx.arc(vx, vy, 3.2, 0, Math.PI * 2);
              ctx.fill();
            } else {
              ctx.fillStyle = '#a1a1aa';
              ctx.fillRect(vx - 1.5, vy - 1.5, 3, 3);
            }
          }

          // Nearby ocean boats
          for (const bt of engine.boats) {
            if (bt.driverId === 'PLAYER') continue;
            const bx = (bt.x - px) * scale;
            const by = (bt.y - py) * scale;
            if (Math.abs(bx) > size / 2 || Math.abs(by) > size / 2) continue;
            ctx.fillStyle = '#38bdf8';
            ctx.beginPath();
            ctx.arc(bx, by, 2.5, 0, Math.PI * 2);
            ctx.fill();
          }

          // Sky Airliners & Patrol Helicopter
          for (const sp of engine.skyPlanes) {
            const sx = (sp.x - px) * scale;
            const sy = (sp.y - py) * scale;
            if (Math.abs(sx) <= size / 2 && Math.abs(sy) <= size / 2) {
              ctx.fillStyle = '#f8fafc';
              ctx.beginPath();
              ctx.arc(sx, sy, 3, 0, Math.PI * 2);
              ctx.fill();
            }
          }
          const hx = (engine.helicopter.x - px) * scale;
          const hy = (engine.helicopter.y - py) * scale;
          if (Math.abs(hx) <= size / 2 && Math.abs(hy) <= size / 2) {
            ctx.fillStyle = '#22d3ee';
            ctx.beginPath();
            ctx.arc(hx, hy, 2.8, 0, Math.PI * 2);
            ctx.fill();
          }

          // Mission / Taxi / Custom Waypoint
          const drawEdgeBlip = (tx: number, ty: number, color: string) => {
            const dx = (tx - px) * scale;
            const dy = (ty - py) * scale;
            const d = Math.hypot(dx, dy);
            const maxR = size / 2 - 7;
            const bx = d > maxR ? (dx / d) * maxR : dx;
            const by = d > maxR ? (dy / d) * maxR : dy;
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(bx, by, 4.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#09090b';
            ctx.lineWidth = 1.5;
            ctx.stroke();
          };

          if (engine.taxiJob) {
            drawEdgeBlip(engine.taxiJob.destX, engine.taxiJob.destY, '#22c55e');
          } else if (engine.activeMission) {
            const step = engine.activeMission.def.steps[engine.activeMission.stepIndex];
            if (step?.targetX && step?.targetY) {
              drawEdgeBlip(step.targetX, step.targetY, '#facc15');
            }
          } else if (engine.customWaypoint) {
            drawEdgeBlip(engine.customWaypoint.x, engine.customWaypoint.y, '#38bdf8');
          }

          // World border frame
          ctx.strokeStyle = 'rgba(255,255,255,0.12)';
          ctx.strokeRect(-px * scale, -py * scale, WORLD_SIZE * scale, WORLD_SIZE * scale);

          // Player arrow at center
          ctx.rotate(engine.player.angle);
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.moveTo(6, 0);
          ctx.lineTo(-4, -4);
          ctx.lineTo(-2, 0);
          ctx.lineTo(-4, 4);
          ctx.closePath();
          ctx.fill();

          ctx.restore();
        }
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [engine]);

  return (
    <button
      type="button"
      onClick={onOpenWorldMap}
      title="Open Full City Map (M)"
      className="group relative block rounded-xl overflow-hidden border border-neutral-700/90 bg-neutral-950/90 shadow-lg hover:border-amber-400/80 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
    >
      <canvas ref={canvasRef} width={168} height={168} className="block w-[168px] h-[168px]" />
      <div className="flex items-center justify-between px-2.5 py-1 bg-neutral-900/95 border-t border-neutral-800 text-[11px] font-medium text-neutral-300">
        <span>GPS Radar</span>
        <span className="font-mono-tabular text-amber-400 group-hover:text-amber-300">M · Map</span>
      </div>
    </button>
  );
}
