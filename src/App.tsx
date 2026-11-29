/**
 * Owns React screen transitions, user preferences and saved scores. It mounts the village renderer and passes menu actions to GameMenus.
 * Referenced by: main.tsx.
 */
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { GameMenus } from './components/GameMenus';
import { GraphicsLab } from './components/GraphicsLab';
import { HUD } from './components/HUD';
import { AssetLoadingProgress } from './graphics/assetPipeline';
import { FloodRescueSceneManager } from './graphics/sceneManager';
import { clearAllSaveData, loadSaveData, writeSaveData } from './storage/saveSystem';
import {
  CheckpointData,
  GraphicsLabMetrics,
  HudSnapshot,
  MenuModal,
  MissionDefinition,
  MissionScoreBreakdown,
  QualityPreset,
  SaveData,
  ScreenMode,
} from './types/game';
import { BOAT_CAPACITY } from './world/mapData';
import { MISSIONS } from './world/missions';

const INITIAL_HUD: HudSnapshot = {
  missionId: 1,
  missionTitle: MISSIONS[0].title,
  banglaTitle: MISSIONS[0].banglaTitle,
  objectiveText: 'Rescue villagers from flooded porches',
  statusBannerText: '',
  timeRemainingSec: MISSIONS[0].timeLimitSec,
  totalTimeSec: MISSIONS[0].timeLimitSec,
  waitingCount: MISSIONS[0].totalVillagers,
  onboardCount: 0,
  rescuedCount: 0,
  totalRequired: MISSIONS[0].totalVillagers,
  boatCapacity: BOAT_CAPACITY,
  freeSeats: BOAT_CAPACITY,
  hasMedicalCargo: false,
  medicalDepotAvailable: false,
  medicalDepotPos: { x: -62, z: 12 },
  bridgeBlocked: false,
  bridgePos: { x: -64, z: -58 },
  inCurrentZone: false,
  hullHealth: 100,
  speedKmh: 0,
  throttleState: 'idle',
  promptType: 'none',
  promptMessage: '',
  activeTargetName: '',
  cameraMode: 'chase',
  effectiveQuality: 'Medium',
  priorityRemaining: 0,
  collisionsCount: 0,
  tutorialStep: 0,
  boatX: 2.5,
  boatZ: 24,
  boatHeading: 0.12,
  pickups: [],
  recoveryCooldownSec: 0,
};

const INITIAL_LAB: GraphicsLabMetrics = {
  fps: 60,
  frameTimeMs: 16.6,
  drawCalls: 0,
  triangles: 0,
  geometries: 0,
  textures: 0,
  cameraMode: 'chase',
  effectiveQuality: 'Medium',
  showColliders: false,
  showWireframe: false,
  showAxes: false,
  freezeWater: false,
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const sceneManagerRef = useRef<FloodRescueSceneManager | null>(null);

  const [webglError, setWebglError] = useState<string | null>(null);
  const [saveData, setSaveData] = useState<SaveData>(() => loadSaveData());
  const [screenMode, setScreenMode] = useState<ScreenMode>('menu');
  const [activeModal, setActiveModal] = useState<MenuModal>('none');
  const [currentMission, setCurrentMission] = useState<MissionDefinition>(MISSIONS[0]);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [labMetrics, setLabMetrics] = useState<GraphicsLabMetrics>(INITIAL_LAB);
  const [showLab, setShowLab] = useState(false);
  const [showTouchControls, setShowTouchControls] = useState(false);
  const [lastScoreBreakdown, setLastScoreBreakdown] = useState<MissionScoreBreakdown | null>(null);
  const [assetProgress, setAssetProgress] = useState<AssetLoadingProgress | null>(null);

  // Sync audio preferences on mount
  useEffect(() => {
    soundEngine.setSettings(saveData.settings.masterVolume, saveData.settings.muted);
  }, [saveData.settings.masterVolume, saveData.settings.muted]);

  // Callbacks passed via stable ref to FloodRescueSceneManager
  // Store results when the scene signals mission completion and present the score screen.
  const handleMissionEnd = useCallback((breakdown: MissionScoreBreakdown) => {
    setLastScoreBreakdown(breakdown);
    setScreenMode(breakdown.victory ? 'victory' : 'failure');

    setSaveData((prev) => {
      const nextBestScores = { ...prev.bestScores };
      const nextBestStars = { ...prev.bestStars };
      let nextUnlocked = prev.unlockedMissionId;

      if (breakdown.victory) {
        const prevScore = nextBestScores[breakdown.missionId] || 0;
        if (breakdown.totalScore > prevScore) {
          nextBestScores[breakdown.missionId] = breakdown.totalScore;
        }
        const prevStars = nextBestStars[breakdown.missionId] || 0;
        if (breakdown.starsEarned > prevStars) {
          nextBestStars[breakdown.missionId] = breakdown.starsEarned;
        }
        if (breakdown.missionId >= nextUnlocked && breakdown.missionId < MISSIONS.length) {
          nextUnlocked = breakdown.missionId + 1;
        }
      }

      const updated: SaveData = {
        ...prev,
        unlockedMissionId: nextUnlocked,
        bestScores: nextBestScores,
        bestStars: nextBestStars,
        // Clear checkpoint when mission completes
        checkpoint: breakdown.victory ? null : prev.checkpoint,
      };
      writeSaveData(updated);
      return updated;
    });
  }, []);

  const handleCheckpointSaved = useCallback((checkpoint: CheckpointData) => {
    setSaveData((prev) => {
      const updated: SaveData = {
        ...prev,
        checkpoint,
      };
      writeSaveData(updated);
      return updated;
    });
  }, []);

  const handleTutorialComplete = useCallback(() => {
    setSaveData((prev) => {
      if (prev.tutorialCompleted) return prev;
      const updated: SaveData = {
        ...prev,
        tutorialCompleted: true,
      };
      writeSaveData(updated);
      return updated;
    });
  }, []);

  // Initialize Three.js Scene Manager once inside stable ref container
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    // Check WebGL availability
    const testCanvas = document.createElement('canvas');
    const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
    if (!gl) {
      setWebglError(
        'WebGL is unavailable in your current browser or hardware configuration. Please enable hardware acceleration or use a modern WebGL-compatible browser.',
      );
      return;
    }

    const initialSave = loadSaveData();
    const manager = new FloodRescueSceneManager(
      container,
      {
        onHudUpdate: (snapshot) => {
          setHud(snapshot);
          const nextMode = sceneManagerRef.current?.screenMode;
          if (nextMode) {
            setScreenMode((prev) => (prev !== nextMode ? nextMode : prev));
          }
        },
        onLabUpdate: (metrics) => {
          setLabMetrics(metrics);
        },
        onMissionEnd: handleMissionEnd,
        onCheckpointSaved: handleCheckpointSaved,
        onTutorialComplete: handleTutorialComplete,
        onAssetProgress: (prog) => setAssetProgress(prog),
      },
      initialSave.settings.qualityPreset,
      initialSave.settings.reducedMotion,
      initialSave.tutorialCompleted,
    );

    sceneManagerRef.current = manager;
    const chapter = Number(new URLSearchParams(location.search).get('river'));
    const riverMission = MISSIONS.find((m) => m.id === chapter - 1);
    if (
      location.hash === '#village' &&
      riverMission &&
      sessionStorage.getItem('dispatched') === String(chapter)
    ) {
      history.replaceState(null, '', location.pathname);
      setCurrentMission(riverMission);
      manager.loadMission(riverMission, 'briefing', null);
      setScreenMode('briefing');
    }

    // Keyboard shortcut [G] to toggle Graphics Lab
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyG' && !e.repeat) {
        setShowLab((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      manager.dispose();
      sceneManagerRef.current = null;
    };
  }, [handleCheckpointSaved, handleMissionEnd, handleTutorialComplete]);

  // Menu & Gameplay Action Handlers
  const handleStartNewRescue = (missionId: number) => {
    soundEngine.playUiClick();
    location.assign(location.pathname + '?campaign=' + (missionId + 1) + '#relief');
  };

  const handleBeginMissionFromBriefing = () => {
    soundEngine.playUiClick();
    setScreenMode('playing');
    sceneManagerRef.current?.setScreenMode('playing');
  };

  const handleContinueCheckpoint = () => {
    const cp = saveData.checkpoint;
    if (!cp) return;
    soundEngine.playUiClick();
    const mission = MISSIONS.find((m) => m.id === cp.missionId) || MISSIONS[0];
    setCurrentMission(mission);
    setActiveModal('none');
    setScreenMode('playing');
    sceneManagerRef.current?.loadMission(mission, 'playing', cp);
  };

  const handleResumeGame = () => {
    soundEngine.playUiClick();
    setScreenMode('playing');
    sceneManagerRef.current?.setScreenMode('playing');
  };

  const handleRestartMission = () => {
    soundEngine.playUiClick();
    setScreenMode('playing');
    sceneManagerRef.current?.loadMission(currentMission, 'playing', null);
  };

  const handleReturnToMenu = () => {
    soundEngine.playUiClick();
    setScreenMode('menu');
    sceneManagerRef.current?.setScreenMode('menu');
  };

  const handleUpdateSettings = (
    qualityPreset: QualityPreset,
    masterVolume: number,
    muted: boolean,
    reducedMotion: boolean,
  ) => {
    soundEngine.playUiClick();
    soundEngine.setSettings(masterVolume, muted);
    if (sceneManagerRef.current) {
      sceneManagerRef.current.reducedMotion = reducedMotion;
      sceneManagerRef.current.setQualityPreset(qualityPreset);
    }

    setSaveData((prev) => {
      const updated: SaveData = {
        ...prev,
        settings: {
          qualityPreset,
          masterVolume,
          muted,
          reducedMotion,
        },
      };
      writeSaveData(updated);
      return updated;
    });
  };

  const handleResetAllProgress = () => {
    soundEngine.playUiClick();
    const fresh = clearAllSaveData();
    setSaveData(fresh);
    if (sceneManagerRef.current) {
      sceneManagerRef.current.tutorialStep = 0;
      sceneManagerRef.current.loadMission(MISSIONS[0], 'menu', null);
    }
  };

  const handleSkipTutorial = () => {
    soundEngine.playUiClick();
    if (sceneManagerRef.current) {
      sceneManagerRef.current.tutorialStep = 5;
      sceneManagerRef.current.emitHudSnapshot();
    }
    handleTutorialComplete();
  };

  if (webglError) {
    return (
      <main className="w-screen h-screen bg-[#081526] flex items-center justify-center p-6 text-center">
        <div className="max-w-md bg-[#0b192c] border-2 border-orange-500 rounded-xl p-6 shadow-2xl">
          <h1 className="font-display text-2xl font-bold text-white mb-2">
            Bangladesh Flood Rescue — বন্যার প্রহরী
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">{webglError}</p>
        </div>
      </main>
    );
  }

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#081526] select-none">
      {/* Dedicated Isolated Full-Viewport WebGL Container */}
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full z-0" />

      {/* Active Gameplay HUD */}
      {screenMode === 'playing' && (
        <HUD
          hud={hud}
          muted={saveData.settings.muted}
          showLab={showLab}
          showTouchControls={showTouchControls}
          onToggleMute={() =>
            handleUpdateSettings(
              saveData.settings.qualityPreset,
              saveData.settings.masterVolume,
              !saveData.settings.muted,
              saveData.settings.reducedMotion,
            )
          }
          onToggleLab={() => setShowLab((v) => !v)}
          onToggleTouch={() => setShowTouchControls((v) => !v)}
          onCycleCamera={() => {
            sceneManagerRef.current?.cycleCameraMode();
          }}
          onPause={() => {
            soundEngine.playUiClick();
            setScreenMode('paused');
            sceneManagerRef.current?.setScreenMode('paused');
          }}
          onInteract={() => {
            sceneManagerRef.current?.triggerInteractAction();
          }}
          onRecoverBoat={() => {
            sceneManagerRef.current?.triggerBoatRecovery();
          }}
          onSkipTutorial={handleSkipTutorial}
          onTouchInput={(steer, throttle) => {
            if (sceneManagerRef.current) {
              sceneManagerRef.current.input.analogSteer = steer;
              sceneManagerRef.current.input.analogThrottle = throttle;
            }
          }}
        />
      )}

      {/* Optional Educational Computer Graphics Lab Overlay */}
      {showLab && (
        <GraphicsLab
          metrics={labMetrics}
          onToggleColliders={(v) => sceneManagerRef.current?.setColliderVisibility(v)}
          onToggleWireframe={(v) => sceneManagerRef.current?.setWireframeMode(v)}
          onToggleAxes={(v) => sceneManagerRef.current?.setAxesVisibility(v)}
          onToggleFreezeWater={(v) => sceneManagerRef.current?.setFreezeWater(v)}
          onCycleCamera={() => sceneManagerRef.current?.cycleCameraMode() || 'chase'}
          onClose={() => setShowLab(false)}
        />
      )}

      {/* Title Screen, Mission Briefing, Pause & Results Modals */}
      <GameMenus
        screenMode={screenMode}
        activeModal={activeModal}
        saveData={saveData}
        currentMission={currentMission}
        lastScoreBreakdown={lastScoreBreakdown}
        assetProgress={assetProgress}
        onStartNewRescue={handleStartNewRescue}
        onContinueCheckpoint={handleContinueCheckpoint}
        onBeginMissionFromBriefing={handleBeginMissionFromBriefing}
        onResumeGame={handleResumeGame}
        onRestartMission={handleRestartMission}
        onReturnToMenu={handleReturnToMenu}
        onSetModal={(m) => {
          soundEngine.playUiClick();
          setActiveModal((prev) => (prev === m ? 'none' : m));
        }}
        onUpdateSettings={handleUpdateSettings}
        onResetAllProgress={handleResetAllProgress}
      />
    </main>
  );
}
