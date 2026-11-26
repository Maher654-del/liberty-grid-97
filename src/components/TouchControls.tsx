import { Car, Crosshair, Footprints, Hand, ArrowUpFromLine, Sparkles, Wind, Zap } from 'lucide-react';
import { PointerEvent as ReactPointerEvent, useEffect, useRef, useState } from 'react';
import { GameEngine } from '../game/engine';
import { HudSnapshot } from '../game/types';

interface TouchControlsProps {
  engine: GameEngine;
  hud: HudSnapshot;
}

export function TouchControls({ engine, hud }: TouchControlsProps) {
  const inVehicle = Boolean(hud.inVehicleName);
  const onHorse = Boolean(hud.ridingHorseName);
  const isPlane = hud.isPlane;
  const nearPrompt = hud.nearPrompt;
  const inSport = Boolean(hud.cricket?.active || hud.golf?.active);
  const padRef = useRef<HTMLDivElement | null>(null);
  const joyPointerId = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [sprintLocked, setSprintLocked] = useState(false);

  const maxRadius = 40;

  useEffect(() => {
    engine.input.sprint = sprintLocked;
  }, [engine, sprintLocked]);

  useEffect(() => {
    return () => {
      engine.input.joyX = 0;
      engine.input.joyY = 0;
      engine.input.jump = false;
      engine.input.fire = false;
      engine.input.handbrake = false;
      engine.input.sprint = false;
    };
  }, [engine]);

  const updateStickFromClient = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnob({ x: dx, y: dy });
    engine.input.joyX = dx / maxRadius;
    engine.input.joyY = -dy / maxRadius; // up on screen = +1 forward
  };

  const resetStick = () => {
    joyPointerId.current = null;
    setKnob({ x: 0, y: 0 });
    engine.input.joyX = 0;
    engine.input.joyY = 0;
  };

  const onStickDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (joyPointerId.current !== null) return;
    joyPointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateStickFromClient(e.clientX, e.clientY);
  };

  const onStickMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== e.pointerId) return;
    e.stopPropagation();
    updateStickFromClient(e.clientX, e.clientY);
  };

  const onStickUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== e.pointerId) return;
    e.stopPropagation();
    resetStick();
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 select-none">
      {/* Left Virtual Analog Movement / Aiming Joystick */}
      <div
        ref={padRef}
        onPointerDown={onStickDown}
        onPointerMove={onStickMove}
        onPointerUp={onStickUp}
        onPointerCancel={onStickUp}
        aria-label="Virtual movement joystick"
        className="pointer-events-auto touch-none fixed left-5 bottom-52 md:bottom-6 md:left-48 w-28 h-28 rounded-full bg-neutral-950/85 border-2 border-neutral-600/80 flex items-center justify-center shadow-xl"
      >
        <div className="absolute inset-3 rounded-full border border-neutral-700/60 pointer-events-none" />
        <div
          className="w-12 h-12 rounded-full bg-amber-400/90 border-2 border-white/80 shadow-md pointer-events-none transition-transform duration-75"
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
        />
        <span className="absolute -bottom-5 text-[10px] font-medium tracking-wider text-neutral-300/85 uppercase pointer-events-none">
          {inSport ? 'Aim Left/Right' : 'Move · Drag to look'}
        </span>
      </div>

      {/* Right Ergonomic Action Buttons */}
      <div className="pointer-events-auto fixed right-5 bottom-16 flex flex-col items-end gap-2.5 touch-none">
        {!inVehicle && !onHorse && !inSport && hud.powersEnabled && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                engine.triggerSuperPunch();
              }}
              className="h-11 px-3 rounded-full bg-sky-950/90 border border-sky-400 text-sky-200 font-bold text-[10px] flex items-center gap-1 shadow-lg active:scale-95"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>PUNCH</span>
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                engine.triggerSuperKick();
              }}
              className="h-11 px-3 rounded-full bg-orange-950/90 border border-orange-400 text-orange-200 font-bold text-[10px] flex items-center gap-1 shadow-lg active:scale-95"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>KICK</span>
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                engine.triggerSignaturePower();
              }}
              className="h-11 px-3 rounded-full bg-amber-500 border border-amber-300 text-neutral-950 font-extrabold text-[10px] flex items-center gap-1 shadow-lg active:scale-95"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>POWER</span>
            </button>
            {hud.canFly && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  engine.toggleFlight();
                }}
                className={`h-11 px-3 rounded-full border font-bold text-[10px] flex items-center gap-1 shadow-lg active:scale-95 ${
                  hud.isFlying
                    ? 'bg-sky-400 border-sky-200 text-neutral-950'
                    : 'bg-neutral-900/90 border-sky-500 text-sky-300'
                }`}
              >
                <Wind className="w-3.5 h-3.5" />
                <span>{hud.isFlying ? 'LAND' : 'FLY'}</span>
              </button>
            )}
          </div>
        )}

        {inSport ? (
          <div className="flex items-center gap-3">
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                engine.handleInteract();
              }}
              className="w-14 h-14 rounded-full bg-neutral-900/90 border border-neutral-600 text-neutral-200 font-bold text-xs flex items-center justify-center shadow-lg active:scale-95"
            >
              EXIT
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                if (hud.cricket?.active) engine.handleCricketSwing();
                else if (hud.golf?.active) engine.handleGolfAction();
              }}
              className="w-20 h-20 rounded-full bg-emerald-500 border-2 border-emerald-300 text-neutral-950 font-extrabold text-xs flex items-center justify-center shadow-xl active:scale-95"
            >
              {hud.cricket?.active ? 'SWING' : 'SHOOT'}
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2.5">
              {nearPrompt && (
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    engine.handleInteract();
                  }}
                  className="h-12 px-3.5 rounded-full bg-amber-400 text-neutral-950 font-bold text-xs flex items-center gap-1.5 shadow-lg active:scale-95"
                >
                  <Hand className="w-4 h-4" />
                  <span>ACT</span>
                </button>
              )}

              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  engine.handleToggleEnterVehicle();
                }}
                aria-label="Enter or exit vehicle or horse"
                className="w-12 h-12 rounded-full bg-neutral-900/90 border border-neutral-600 text-neutral-100 flex flex-col items-center justify-center shadow-lg active:scale-95"
              >
                <Car className="w-4 h-4 text-sky-400" />
                <span className="text-[9px] font-semibold leading-none mt-0.5">
                  {onHorse ? 'OFF' : inVehicle ? 'EXIT' : 'CAR'}
                </span>
              </button>

              {!inVehicle ? (
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setSprintLocked((prev) => !prev);
                  }}
                  aria-label="Toggle run or gallop"
                  className={`w-12 h-12 rounded-full border flex flex-col items-center justify-center shadow-lg active:scale-95 transition-colors ${
                    sprintLocked
                      ? 'bg-amber-400 border-amber-300 text-neutral-950'
                      : 'bg-neutral-900/90 border-neutral-600 text-neutral-200'
                  }`}
                >
                  <Footprints className="w-4 h-4" />
                  <span className="text-[9px] font-bold leading-none mt-0.5">
                    {onHorse ? (sprintLocked ? 'GALLOP' : 'TROT') : sprintLocked ? 'RUN' : 'WALK'}
                  </span>
                </button>
              ) : isPlane ? (
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.currentTarget.setPointerCapture(e.pointerId);
                    engine.input.sprint = true;
                  }}
                  onPointerUp={(e) => {
                    e.stopPropagation();
                    engine.input.sprint = sprintLocked;
                  }}
                  onPointerCancel={() => {
                    engine.input.sprint = sprintLocked;
                  }}
                  className="w-12 h-12 rounded-full bg-sky-950/90 border border-sky-400 text-sky-200 flex flex-col items-center justify-center shadow-lg active:scale-95"
                >
                  <span className="text-[10px] font-bold leading-none">DESC</span>
                </button>
              ) : (
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.currentTarget.setPointerCapture(e.pointerId);
                    engine.input.handbrake = true;
                  }}
                  onPointerUp={(e) => {
                    e.stopPropagation();
                    engine.input.handbrake = false;
                  }}
                  onPointerCancel={() => {
                    engine.input.handbrake = false;
                  }}
                  className="w-12 h-12 rounded-full bg-neutral-900/90 border border-neutral-600 text-neutral-200 flex flex-col items-center justify-center shadow-lg active:scale-95"
                >
                  <span className="text-[10px] font-bold leading-none">DRIFT</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-3">
              {(!inVehicle || isPlane) && (
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.currentTarget.setPointerCapture(e.pointerId);
                    engine.input.jump = true;
                  }}
                  onPointerUp={(e) => {
                    e.stopPropagation();
                    engine.input.jump = false;
                  }}
                  onPointerCancel={() => {
                    engine.input.jump = false;
                  }}
                  aria-label={isPlane ? 'Climb' : 'Jump'}
                  className="w-16 h-16 rounded-full bg-emerald-500/90 border-2 border-emerald-300 text-neutral-950 font-bold flex flex-col items-center justify-center shadow-xl active:scale-95"
                >
                  <ArrowUpFromLine className="w-5 h-5" />
                  <span className="text-[10px] font-extrabold tracking-wide mt-0.5">
                    {isPlane || hud.isFlying ? 'CLIMB' : 'JUMP'}
                  </span>
                </button>
              )}

              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  engine.input.fire = true;
                }}
                onPointerUp={(e) => {
                  e.stopPropagation();
                  engine.input.fire = false;
                }}
                onPointerCancel={() => {
                  engine.input.fire = false;
                }}
                aria-label="Fire weapon"
                className="w-16 h-16 rounded-full bg-rose-500/90 border-2 border-rose-300 text-white font-bold flex flex-col items-center justify-center shadow-xl active:scale-95"
              >
                <Crosshair className="w-5 h-5" />
                <span className="text-[10px] font-extrabold tracking-wide mt-0.5">FIRE</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
