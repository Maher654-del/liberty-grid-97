import { CloudRain, Gamepad2, Map, Pause, Radio, Shield, SlidersHorizontal, Sparkles, Star, Sun, Volume2, VolumeX, Wind, X, Zap } from 'lucide-react';
import { POWER_LABELS } from '../game/characters';
import { DISTRICT_NAMES, WEAPON_SPECS } from '../game/cityGen';
import { RADIO_STATIONS } from '../game/audio';
import { GameEngine } from '../game/engine';
import { HudSnapshot, WeaponId } from '../game/types';
import { RadarMinimap } from './RadarMinimap';

interface GameHUDProps {
  hud: HudSnapshot;
  engine: GameEngine;
  touchControlsOpen: boolean;
  onToggleTouchControls: () => void;
  onOpenMap: () => void;
  onOpenSettings: () => void;
  onPause: () => void;
  onToggleMute: () => void;
  onCycleRadio: () => void;
  onSelectWeapon: (w: WeaponId) => void;
  onClearInspector: () => void;
}

export function GameHUD({
  hud,
  engine,
  touchControlsOpen,
  onToggleTouchControls,
  onOpenMap,
  onOpenSettings,
  onPause,
  onToggleMute,
  onCycleRadio,
  onSelectWeapon,
  onClearInspector,
}: GameHUDProps) {
  const station = RADIO_STATIONS.find((s) => s.id === hud.radioStation) || RADIO_STATIONS[0];
  const weaponOrder: WeaponId[] = ['FISTS', 'PISTOL', 'UZI', 'SHOTGUN'];

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4">
      {/* Top Row: Left Pager & Citizen Inspector | Right Cash, Health, Wanted & Controls */}
      <div className="flex items-start justify-between gap-4">
        {/* Top-Left: Pager + Active Mission + Citizen Inspector */}
        <div className="flex flex-col gap-3 max-w-sm">
          {(hud.pagerTimer > 0 || hud.activeMission || hud.taxiJob) && (
            <div className="pointer-events-auto rounded-lg bg-neutral-950/92 border border-neutral-700/80 px-3.5 py-2.5 shadow-lg animate-pager">
              {hud.activeMission ? (
                <div>
                  <div className="flex items-center justify-between gap-4 text-xs text-amber-400 font-medium">
                    <span>Mission · {hud.activeMission.def.title}</span>
                    <span className="font-mono-tabular">{Math.ceil(hud.activeMission.timeLeft)}s</span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-neutral-100 leading-snug">
                    {hud.activeMission.def.steps[hud.activeMission.stepIndex]?.description}
                  </p>
                  {hud.activeMission.def.steps[hud.activeMission.stepIndex]?.requiredCount && (
                    <p className="mt-1 text-xs font-mono-tabular text-neutral-400">
                      Progress: {hud.activeMission.progress} / {hud.activeMission.def.steps[hud.activeMission.stepIndex]?.requiredCount}
                    </p>
                  )}
                </div>
              ) : hud.taxiJob ? (
                <div>
                  <div className="flex items-center justify-between gap-4 text-xs text-emerald-400 font-medium">
                    <span>Taxi Fare · {hud.taxiJob.passengerName}</span>
                    <span className="font-mono-tabular">{Math.ceil(hud.taxiJob.timeLeft)}s</span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-neutral-100 leading-snug">
                    Drop off at {hud.taxiJob.destName}
                  </p>
                  <p className="mt-0.5 text-xs font-mono-tabular text-neutral-400">Fare: ${hud.taxiJob.fare}</p>
                </div>
              ) : (
                <div>
                  <div className="text-xs font-semibold tracking-wide text-amber-400 font-display uppercase">
                    {hud.pagerMessage}
                  </div>
                  <p className="mt-0.5 text-xs text-neutral-200 leading-relaxed">{hud.pagerSubtext}</p>
                </div>
              )}
            </div>
          )}

          {/* Citizen Life Inspector Card */}
          {hud.inspectedCitizen && (
            <div className="pointer-events-auto rounded-lg bg-neutral-950/94 border border-neutral-700 px-3.5 py-3 shadow-lg">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h4 className="text-sm font-semibold text-neutral-100">{hud.inspectedCitizen.name}</h4>
                  <p className="text-xs text-neutral-400">
                    {hud.inspectedCitizen.occupation} · Age {hud.inspectedCitizen.age} · {hud.inspectedCitizen.mood}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClearInspector}
                  aria-label="Close citizen profile"
                  className="p-1 rounded text-neutral-400 hover:text-neutral-100 hover:bg-neutral-800 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="mt-2 text-xs text-amber-300/95 leading-relaxed">
                “{hud.inspectedCitizen.thought}”
              </p>
              <div className="mt-1.5 text-[11px] text-neutral-400">
                Routine: {hud.inspectedCitizen.routine.replaceAll('_', ' ').toLowerCase()}
              </div>
            </div>
          )}
        </div>

        {/* Top-Right: Money, Health, Armor, Wanted Stars & Actions */}
        <div className="flex flex-col items-end gap-2.5">
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Open Heroes and Settings"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-950/92 border border-neutral-700 text-xs font-medium text-neutral-100 hover:border-amber-400 hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-amber-400" />
              <span>{hud.characterName}</span>
              <span className="text-neutral-500">·</span>
              <span className="text-neutral-400">Heroes (P)</span>
            </button>
            <button
              type="button"
              onClick={onToggleTouchControls}
              aria-label="Toggle Android touch controls"
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                touchControlsOpen
                  ? 'bg-amber-400 border-amber-300 text-neutral-950'
                  : 'bg-neutral-950/88 border-neutral-700 text-neutral-200 hover:border-amber-400 hover:text-white'
              }`}
            >
              <Gamepad2 className="w-3.5 h-3.5" />
              <span>Touch Pad</span>
            </button>
            <button
              type="button"
              onClick={onOpenMap}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-950/88 border border-neutral-700 text-xs font-medium text-neutral-200 hover:border-amber-400 hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              <Map className="w-3.5 h-3.5 text-amber-400" />
              <span>City Map (M)</span>
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
              className="p-1.5 rounded-lg bg-neutral-950/88 border border-neutral-700 text-neutral-200 hover:border-amber-400 transition-colors"
            >
              {hud.muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
            </button>
            <button
              type="button"
              onClick={onPause}
              aria-label="Pause game"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-950/88 border border-neutral-700 text-xs font-medium text-neutral-200 hover:border-amber-400 transition-colors whitespace-nowrap"
            >
              <Pause className="w-3.5 h-3.5" />
              <span>Pause</span>
            </button>
          </div>

          <div className="pointer-events-auto rounded-lg bg-neutral-950/92 border border-neutral-700/80 px-4 py-2.5 shadow-lg min-w-[248px]">
            <div className="flex items-baseline justify-between gap-4">
              <span className="font-display text-2xl font-extrabold tracking-tight text-emerald-400 font-mono-tabular">
                ${hud.money.toLocaleString()}
              </span>
              <span className="text-xs font-mono-tabular text-neutral-400">
                Score {hud.score.toLocaleString()} · x{hud.multiplier}
              </span>
            </div>

            {/* Health & Armor */}
            <div className="mt-2 grid grid-cols-2 gap-2.5 text-xs">
              <div>
                <div className="flex items-center justify-between text-neutral-300 mb-1">
                  <span>Health</span>
                  <span className="font-mono-tabular">{hud.hp}</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-neutral-800 overflow-hidden">
                  <div
                    className="h-full bg-rose-500 transition-all duration-150"
                    style={{ width: `${Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100))}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between text-neutral-300 mb-1">
                  <span className="flex items-center gap-1">
                    <Shield className="w-3 h-3 text-sky-400" /> Armor
                  </span>
                  <span className="font-mono-tabular">{hud.armor}</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-neutral-800 overflow-hidden">
                  <div
                    className="h-full bg-sky-400 transition-all duration-150"
                    style={{ width: `${Math.max(0, Math.min(100, hud.armor))}%` }}
                  />
                </div>
              </div>
            </div>

            {hud.isSwimming && (
              <div className="mt-2 text-xs">
                <div className="flex items-center justify-between text-cyan-300 mb-1">
                  <span>Swim Oxygen</span>
                  <span className="font-mono-tabular">{hud.swimStamina}%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-neutral-800 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-150 ${hud.swimStamina < 25 ? 'bg-rose-500' : 'bg-cyan-400'}`}
                    style={{ width: `${Math.max(0, Math.min(100, hud.swimStamina))}%` }}
                  />
                </div>
              </div>
            )}

            {/* Wanted Stars & District */}
            <div className="mt-2.5 pt-2 border-t border-neutral-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-1" aria-label={`Wanted level ${hud.wantedLevel} of 5`}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`w-4 h-4 ${
                      star <= hud.wantedLevel ? 'text-amber-400 fill-amber-400' : 'text-neutral-700'
                    }`}
                  />
                ))}
              </div>
              <div className="flex items-center gap-1.5 text-xs text-neutral-300 font-mono-tabular">
                {hud.weatherKind === 'RAIN' ? (
                  <CloudRain className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                ) : (
                  <Sun className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                )}
                <span>
                  {DISTRICT_NAMES[hud.district]} · {hud.timeOfDayStr}
                </span>
              </div>
            </div>

            {/* Weapon Selector */}
            <div className="mt-2 pt-2 border-t border-neutral-800 flex items-center justify-between gap-1">
              {weaponOrder.map((w, idx) => {
                const active = hud.weapon === w;
                return (
                  <button
                    key={w}
                    type="button"
                    onClick={() => onSelectWeapon(w)}
                    className={`px-2 py-1 rounded text-[11px] font-medium transition-colors ${
                      active
                        ? 'bg-amber-400 text-neutral-950'
                        : 'bg-neutral-900 text-neutral-400 hover:text-neutral-200'
                    }`}
                  >
                    {idx + 1}. {WEAPON_SPECS[w].name.split(' ').pop()}
                  </button>
                );
              })}
              <span className="text-[11px] font-mono-tabular text-neutral-300 pl-1">
                {hud.weapon === 'FISTS' ? '∞' : hud.ammo}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row: Left Minimap | Center Action Prompt | Right Vehicle / Radio / Controls */}
      <div className="flex items-end justify-between gap-4">
        <div className="pointer-events-auto">
          <RadarMinimap engine={engine} onOpenWorldMap={onOpenMap} />
        </div>

        {/* Center Area: Dying Banner | Active Interior Menu | Contextual Prompt */}
        <div className="flex flex-col items-center gap-2 max-w-md mx-auto">
          {hud.isDying && (
            <div className="px-6 py-2 rounded-lg bg-rose-950/90 border border-rose-500/80 text-2xl font-display font-extrabold tracking-widest text-rose-400 shadow-2xl">
              WASTED
            </div>
          )}

          {hud.activeInterior && (
            <div className="pointer-events-auto w-full rounded-xl bg-neutral-950/94 border border-neutral-700/90 px-3.5 py-2.5 shadow-2xl">
              <div className="flex items-center justify-between gap-4 border-b border-neutral-800 pb-1.5 mb-2">
                <span
                  className={`font-display text-sm font-bold tracking-wide uppercase ${
                    hud.activeInterior.kind === 'PUB' ? 'text-pink-400' : 'text-emerald-400'
                  }`}
                >
                  {hud.activeInterior.name}
                </span>
                <span className="text-[11px] text-neutral-400">
                  {hud.activeInterior.kind === 'HOUSE'
                    ? hud.outfitName
                    : hud.activeInterior.kind === 'PUB'
                      ? '21+ Nightlife Lounge'
                      : 'Open 24/7'}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {hud.activeInterior.spots.map((spot) => {
                  const isNear = hud.activeInterior?.nearSpotId === spot.id;
                  return (
                    <button
                      key={spot.id}
                      type="button"
                      onClick={() => engine.interactInteriorSpot(spot.id)}
                      className={`px-2.5 py-1.5 rounded-lg border text-left text-xs transition-colors ${
                        isNear
                          ? 'bg-amber-400 border-amber-300 text-neutral-950 font-semibold'
                          : spot.kind === 'MART_ROB'
                            ? 'bg-rose-950/70 border-rose-700/70 text-rose-200 hover:border-rose-400'
                            : 'bg-neutral-900 border-neutral-700 text-neutral-200 hover:border-amber-400'
                      }`}
                    >
                      <div>{spot.label}</div>
                      <div className={`text-[10px] ${isNear ? 'text-neutral-800' : 'text-neutral-400'}`}>{spot.sublabel}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {hud.cricket?.active && (
            <div className="pointer-events-auto w-full min-w-[300px] rounded-xl bg-neutral-950/94 border border-emerald-500/60 px-4 py-3 shadow-2xl">
              <div className="flex items-center justify-between gap-4 border-b border-neutral-800 pb-2">
                <span className="font-display text-sm font-bold uppercase tracking-wide text-emerald-400">
                  Apex Cricket Stadium
                </span>
                <span className="text-xs font-mono-tabular text-neutral-300">
                  {hud.cricket.runs}/{hud.cricket.wickets} · Ball {hud.cricket.ballsBowled}/{hud.cricket.maxBalls}
                </span>
              </div>
              <p className="mt-2 text-xs text-neutral-200 leading-snug">{hud.cricket.lastOutcome}</p>
              <div className="mt-2.5 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => engine.handleCricketSwing()}
                  className="px-3 py-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-neutral-950 text-xs font-bold transition-colors whitespace-nowrap shrink-0"
                >
                  {hud.cricket.phase === 'OVER_SUMMARY' ? 'New Over (Space / Click)' : 'Swing Bat (Space / Click)'}
                </button>
                <button
                  type="button"
                  onClick={() => engine.exitCricket()}
                  className="px-3 py-1.5 rounded-lg bg-neutral-900 border border-neutral-700 hover:border-rose-400 text-neutral-300 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
                >
                  Leave (E)
                </button>
              </div>
            </div>
          )}

          {hud.golf?.active && (
            <div className="pointer-events-auto w-full min-w-[310px] rounded-xl bg-neutral-950/94 border border-lime-500/60 px-4 py-3 shadow-2xl">
              <div className="flex items-center justify-between gap-4 border-b border-neutral-800 pb-2">
                <span className="font-display text-sm font-bold uppercase tracking-wide text-lime-400">
                  Emerald Links · Par {hud.golf.par}
                </span>
                <span className="text-xs font-mono-tabular text-neutral-300">
                  Stroke {hud.golf.strokes} · {hud.golf.distanceYards} yds
                </span>
              </div>
              <p className="mt-2 text-xs text-neutral-200 leading-snug">{hud.golf.lastShotNote}</p>
              <div className="mt-2">
                <div className="flex items-center justify-between text-[11px] text-neutral-400 mb-1">
                  <span>Shot Power (A/D Aim)</span>
                  <span className="font-mono-tabular text-lime-300">{Math.round(hud.golf.powerMeter * 100)}%</span>
                </div>
                <div className="h-2 w-full rounded bg-neutral-800 overflow-hidden">
                  <div
                    className="h-full bg-lime-400 transition-none"
                    style={{ width: `${Math.max(4, Math.min(100, Math.round(hud.golf.powerMeter * 100)))}%` }}
                  />
                </div>
              </div>
              <div className="mt-2.5 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => engine.handleGolfAction()}
                  className="px-3 py-1.5 rounded-lg bg-lime-400 hover:bg-lime-300 text-neutral-950 text-xs font-bold transition-colors whitespace-nowrap shrink-0"
                >
                  {hud.golf.phase === 'HOLE_COMPLETE' ? 'Play Again (Space)' : 'Swing Club (Space / Click)'}
                </button>
                <button
                  type="button"
                  onClick={() => engine.exitGolf()}
                  className="px-3 py-1.5 rounded-lg bg-neutral-900 border border-neutral-700 hover:border-rose-400 text-neutral-300 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
                >
                  Leave (E)
                </button>
              </div>
            </div>
          )}

          {hud.powersEnabled &&
            !hud.inVehicleName &&
            !hud.ridingHorseName &&
            !hud.cricket?.active &&
            !hud.golf?.active &&
            !hud.activeInterior && (
              <div className="pointer-events-auto flex items-center gap-1.5 rounded-lg bg-neutral-950/92 border border-neutral-700/80 px-2.5 py-1.5 shadow-lg">
                <button
                  type="button"
                  onClick={() => engine.triggerSuperPunch()}
                  className="flex items-center gap-1 px-2 py-1 rounded bg-neutral-900 border border-neutral-700 hover:border-amber-400 text-[11px] font-medium text-neutral-100 whitespace-nowrap shrink-0"
                >
                  <Zap className="w-3 h-3 text-amber-400" />
                  <span>[Z] S.Punch</span>
                </button>
                <button
                  type="button"
                  onClick={() => engine.triggerSuperKick()}
                  className="flex items-center gap-1 px-2 py-1 rounded bg-neutral-900 border border-neutral-700 hover:border-sky-400 text-[11px] font-medium text-neutral-100 whitespace-nowrap shrink-0"
                >
                  <Zap className="w-3 h-3 text-sky-400" />
                  <span>[X] S.Kick</span>
                </button>
                <button
                  type="button"
                  onClick={() => engine.triggerSignaturePower()}
                  className="flex items-center gap-1 px-2 py-1 rounded bg-neutral-900 border border-neutral-700 hover:border-cyan-400 text-[11px] font-medium text-cyan-200 whitespace-nowrap shrink-0"
                >
                  <Sparkles className="w-3 h-3 text-cyan-400" />
                  <span>[G] {POWER_LABELS[hud.activePowerKind].short}</span>
                </button>
                {hud.canFly && (
                  <button
                    type="button"
                    onClick={() => engine.toggleFlight()}
                    className={`flex items-center gap-1 px-2 py-1 rounded border text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                      hud.isFlying
                        ? 'bg-cyan-400 border-cyan-300 text-neutral-950 font-bold'
                        : 'bg-neutral-900 border-neutral-700 hover:border-cyan-400 text-neutral-100'
                    }`}
                  >
                    <Wind className="w-3 h-3" />
                    <span>[C] {hud.isFlying ? 'Land' : 'Fly'}</span>
                  </button>
                )}
              </div>
            )}

          {hud.nearPrompt && (
            <button
              type="button"
              onClick={() => engine.handleInteract()}
              className="pointer-events-auto mb-2 px-4 py-2 rounded-lg bg-neutral-950/92 border border-amber-400/70 hover:border-amber-300 hover:bg-neutral-900 text-sm font-medium text-amber-300 shadow-lg text-center transition-colors cursor-pointer"
            >
              {hud.nearPrompt}
            </button>
          )}
        </div>

        {/* Bottom-Right: Vehicle Speed / Radio / Compact Controls */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          {hud.inVehicleName && (
            <div className="rounded-lg bg-neutral-950/90 border border-neutral-700 px-3.5 py-2.5 shadow-lg min-w-[244px]">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-display text-lg font-bold text-neutral-100 uppercase tracking-wide">
                  {hud.inVehicleName}
                </span>
                <span className="font-mono-tabular text-xl font-bold text-amber-400">
                  {hud.isPlane ? `${hud.planeAltitudeM}m ALT · ` : ''}
                  {hud.speedMph} <span className="text-xs font-normal text-neutral-400">MPH</span>
                </span>
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                <div className="h-1.5 flex-1 rounded-full bg-neutral-800 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-150 ${
                      hud.inVehicleHp / hud.inVehicleMaxHp < 0.35 ? 'bg-rose-500' : 'bg-emerald-400'
                    }`}
                    style={{ width: `${Math.max(0, Math.min(100, (hud.inVehicleHp / hud.inVehicleMaxHp) * 100))}%` }}
                  />
                </div>
                <span className="text-[10px] font-mono-tabular text-neutral-400">
                  HP {hud.inVehicleHp}/{hud.inVehicleMaxHp}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-neutral-400">
                {hud.isBicycle ? (
                  <span className="text-emerald-300 font-medium">Pedal Power · Footpath Ready</span>
                ) : hud.isPlane ? (
                  <span className="text-sky-300 font-medium">Flight Deck · Space Up · Shift Down</span>
                ) : (
                  <button
                    type="button"
                    onClick={onCycleRadio}
                    className="flex items-center gap-1.5 text-neutral-200 hover:text-amber-400 transition-colors"
                  >
                    <Radio className="w-3.5 h-3.5 text-amber-400" />
                    <span>{station.name}</span>
                  </button>
                )}
                <span>
                  {hud.isBicycle
                    ? 'Q · Bell · E/F Exit'
                    : hud.isPlane
                      ? 'W/S Thrust · E/F Exit'
                      : hud.vehicleCategory === 'BIKE'
                        ? 'Q · Horn · Space Brake · E/F Exit'
                        : hud.isPolice
                          ? hud.sirenOn
                            ? 'Q · Siren On · E/F Exit'
                            : 'Q · Siren Off · E/F Exit'
                          : 'Q · Horn · Space Drift · E/F Exit'}
                </span>
              </div>
            </div>
          )}

          {!hud.inVehicleName && hud.ridingHorseName && (
            <div className="rounded-lg bg-neutral-950/90 border border-amber-500/60 px-3.5 py-2.5 shadow-lg min-w-[244px]">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-display text-lg font-bold text-amber-300 uppercase tracking-wide">
                  {hud.ridingHorseName}
                </span>
                <span className="font-mono-tabular text-xl font-bold text-emerald-400">
                  {hud.speedMph} <span className="text-xs font-normal text-neutral-400">MPH</span>
                </span>
              </div>
              <div className="mt-1.5 text-[11px] text-neutral-300 flex items-center justify-between gap-2">
                <span>WASD Steer · Shift Gallop</span>
                <span className="text-amber-400">Space Jump · E/F Dismount</span>
              </div>
            </div>
          )}

          <div className="rounded-lg bg-neutral-950/90 border border-neutral-800 px-3 py-1.5 text-[11px] text-neutral-400 hidden sm:flex items-center gap-2 whitespace-nowrap">
            <span>WASD Move/Swim</span>
            <span>·</span>
            <span>Space Jump</span>
            <span>·</span>
            <span>Z/X/G/C Powers</span>
            <span>·</span>
            <span>E Enter/Play</span>
            <span>·</span>
            <span>F Vehicle</span>
            <span>·</span>
            <span>P Heroes</span>
          </div>
        </div>
      </div>
    </div>
  );
}
