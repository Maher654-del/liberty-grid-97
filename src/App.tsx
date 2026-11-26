import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHUD } from './components/GameHUD';
import { EndBannerModal, PauseModal } from './components/PauseAndEndModals';
import { SettingsModal } from './components/SettingsModal';
import { TitleMenu } from './components/TitleMenu';
import { TouchControls } from './components/TouchControls';
import { WorldMapModal } from './components/WorldMapModal';
import { soundEngine } from './game/audio';
import { GameEngine } from './game/engine';
import { HudSnapshot, WeaponId } from './game/types';
import { ThreeWorldView } from './game3d/ThreeWorldView';

export default function App() {
  const engineRef = useRef<GameEngine | null>(null);
  if (!engineRef.current) {
    engineRef.current = new GameEngine();
  }
  const engine = engineRef.current;

  const [hud, setHud] = useState<HudSnapshot>(() => engine.getHudSnapshot());
  const [mapOpen, setMapOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [touchControlsOpen, setTouchControlsOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
  });

  const syncHud = useCallback(() => {
    setHud(engine.getHudSnapshot());
  }, [engine]);

  // Keyboard controls for 3D Third-Person gameplay
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;

      if (code === 'KeyP' && (engine.screen === 'PLAYING' || engine.screen === 'TITLE_MENU')) {
        e.preventDefault();
        setSettingsOpen((prev) => !prev);
        return;
      }

      if (code === 'KeyM' && engine.screen === 'PLAYING' && !settingsOpen) {
        e.preventDefault();
        setMapOpen((prev) => !prev);
        return;
      }

      if (code === 'Escape') {
        if (settingsOpen) {
          setSettingsOpen(false);
          return;
        }
        if (mapOpen) {
          setMapOpen(false);
          return;
        }
        if (engine.screen === 'PLAYING') {
          engine.screen = 'PAUSED';
          setHud(engine.getHudSnapshot());
        } else if (engine.screen === 'PAUSED') {
          engine.screen = 'PLAYING';
          setHud(engine.getHudSnapshot());
        }
        return;
      }

      if (engine.screen !== 'PLAYING' || mapOpen || settingsOpen) return;

      if (code === 'KeyW' || code === 'ArrowUp') engine.input.up = true;
      if (code === 'KeyS' || code === 'ArrowDown') engine.input.down = true;
      if (code === 'KeyA' || code === 'ArrowLeft') engine.input.left = true;
      if (code === 'KeyD' || code === 'ArrowRight') engine.input.right = true;
      if (code === 'ShiftLeft' || code === 'ShiftRight') engine.input.sprint = true;
      if (code === 'Space') {
        e.preventDefault();
        engine.input.jump = true;
        engine.input.handbrake = true;
      }
      if (code === 'ControlLeft' || code === 'ControlRight') engine.input.fire = true;

      if (!e.repeat) {
        if (code === 'Space') {
          if (engine.cricket?.active) {
            engine.handleCricketSwing();
          } else if (engine.golf?.active) {
            engine.handleGolfAction();
          }
        } else if (code === 'KeyF' || code === 'Enter') {
          engine.handleToggleEnterVehicle();
        } else if (code === 'KeyE') {
          engine.handleInteract();
        } else if (code === 'KeyQ') {
          engine.toggleSirenOrHorn();
        } else if (code === 'KeyR') {
          engine.cycleRadio();
        } else if (code === 'KeyZ') {
          engine.triggerSuperPunch();
        } else if (code === 'KeyX') {
          engine.triggerSuperKick();
        } else if (code === 'KeyG') {
          engine.triggerSignaturePower();
        } else if (code === 'KeyC') {
          engine.toggleFlight();
        } else if (code === 'Digit1') {
          engine.switchWeapon('FISTS');
        } else if (code === 'Digit2') {
          engine.switchWeapon('PISTOL');
        } else if (code === 'Digit3') {
          engine.switchWeapon('UZI');
        } else if (code === 'Digit4') {
          engine.switchWeapon('SHOTGUN');
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      if (code === 'KeyW' || code === 'ArrowUp') engine.input.up = false;
      if (code === 'KeyS' || code === 'ArrowDown') engine.input.down = false;
      if (code === 'KeyA' || code === 'ArrowLeft') engine.input.left = false;
      if (code === 'KeyD' || code === 'ArrowRight') engine.input.right = false;
      if (code === 'ShiftLeft' || code === 'ShiftRight') engine.input.sprint = false;
      if (code === 'Space') {
        engine.input.jump = false;
        engine.input.handbrake = false;
      }
      if (code === 'ControlLeft' || code === 'ControlRight') engine.input.fire = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [engine, mapOpen, settingsOpen]);

  const handleStartNew = () => {
    soundEngine.init();
    engine.startNewGame();
    setHud(engine.getHudSnapshot());
  };

  const handleContinueSaved = () => {
    soundEngine.init();
    engine.continueGame();
    setHud(engine.getHudSnapshot());
  };

  const handleToggleMute = () => {
    soundEngine.setMuted(!soundEngine.isMuted());
    setHud(engine.getHudSnapshot());
  };

  const handleSelectWeapon = (w: WeaponId) => {
    engine.switchWeapon(w);
    setHud(engine.getHudSnapshot());
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-neutral-950">
      <ThreeWorldView
        engine={engine}
        paused={mapOpen || settingsOpen || hud.screen !== 'PLAYING'}
        onHudTick={syncHud}
      />

      {hud.screen === 'PLAYING' && (
        <GameHUD
          hud={hud}
          engine={engine}
          touchControlsOpen={touchControlsOpen}
          onToggleTouchControls={() => setTouchControlsOpen((prev) => !prev)}
          onOpenMap={() => setMapOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          onPause={() => {
            engine.screen = 'PAUSED';
            setHud(engine.getHudSnapshot());
          }}
          onToggleMute={handleToggleMute}
          onCycleRadio={() => {
            engine.cycleRadio();
            setHud(engine.getHudSnapshot());
          }}
          onSelectWeapon={handleSelectWeapon}
          onClearInspector={() => {
            engine.inspectedCitizenId = null;
            setHud(engine.getHudSnapshot());
          }}
        />
      )}

      {hud.screen === 'PLAYING' && !mapOpen && !settingsOpen && touchControlsOpen && (
        <TouchControls engine={engine} hud={hud} />
      )}

      {hud.screen === 'TITLE_MENU' && !settingsOpen && (
        <TitleMenu
          hasSave={engine.hasSavedCareer()}
          onStartNew={handleStartNew}
          onContinue={handleContinueSaved}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      {hud.screen === 'PAUSED' && !mapOpen && !settingsOpen && (
        <PauseModal
          hud={hud}
          onResume={() => {
            engine.screen = 'PLAYING';
            setHud(engine.getHudSnapshot());
          }}
          onOpenMap={() => setMapOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          onRestart={handleStartNew}
        />
      )}

      {(hud.screen === 'WASTED' || hud.screen === 'BUSTED') && (
        <EndBannerModal
          kind={hud.screen}
          onContinue={() => {
            engine.respawnAfterPenalty(hud.screen as 'WASTED' | 'BUSTED');
            setHud(engine.getHudSnapshot());
          }}
          onRestart={handleStartNew}
        />
      )}

      {mapOpen && (
        <WorldMapModal
          engine={engine}
          onClose={() => setMapOpen(false)}
          onSetWaypoint={(pt) => {
            engine.customWaypoint = pt;
            setHud(engine.getHudSnapshot());
          }}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          engine={engine}
          hud={hud}
          touchControlsOpen={touchControlsOpen}
          onToggleTouchControls={() => setTouchControlsOpen((prev) => !prev)}
          onToggleMute={handleToggleMute}
          onSyncHud={syncHud}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  );
}
