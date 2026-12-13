import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  History,
  Pause,
  Play,
  RotateCcw,
  Settings,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Mic,
} from 'lucide-react';
import {
  ALL_EXERCISES,
  BUILTIN_PRESETS,
  Exercise,
  Preset,
  SoundMode,
  WorkoutHistoryEntry,
  WorkoutSettings,
  arraysEqual,
  computeTotalWorkoutSeconds,
  formatDurationJapanese,
  formatTimerDisplay,
} from './data/exercises';
import {
  loadCustomExercises,
  loadCustomPresets,
  loadHistory,
  loadSettings,
  saveCustomExercises,
  saveCustomPresets,
  saveHistory,
  saveSettings,
} from './utils/storage';
import {
  playComplete,
  playCountdownTick,
  playRestEnd,
  playWarning,
  playWorkEnd,
  speakJapanese,
  stopSpeech,
  unlockAudio,
} from './utils/audio';
import { useWakeLock } from './hooks/useWakeLock';
import { TimerRing } from './components/TimerRing';
import { CurrentExerciseCard } from './components/CurrentExerciseCard';
import { ExerciseQueue } from './components/ExerciseQueue';
import { SettingsModal } from './components/SettingsModal';
import { ExerciseSelectorModal } from './components/ExerciseSelectorModal';
import { CountdownOverlay, FinishedOverlay } from './components/WorkoutOverlays';
import { HistoryModal } from './components/HistoryModal';

type Phase = 'work' | 'rest' | 'set_rest';

export default function App() {
  // Custom exercises & presets persisted in localStorage
  const [customExercises, setCustomExercises] = useState<Exercise[]>(() => loadCustomExercises());
  const [customPresets, setCustomPresets] = useState<Preset[]>(() => loadCustomPresets());

  const allExercises = useMemo(
    () => [...ALL_EXERCISES, ...customExercises],
    [customExercises]
  );

  const [settings, setSettings] = useState<WorkoutSettings>(() =>
    loadSettings([...ALL_EXERCISES, ...loadCustomExercises()])
  );
  const [history, setHistory] = useState<WorkoutHistoryEntry[]>(() => loadHistory());

  // Resolve active exercises list
  const activeExercises = useMemo(() => {
    const map = new Map(allExercises.map((e) => [e.id, e]));
    const resolved = settings.activeExIds
      .map((id) => map.get(id))
      .filter((e): e is Exercise => Boolean(e));
    return resolved.length > 0 ? resolved : [ALL_EXERCISES[0]];
  }, [allExercises, settings.activeExIds]);

  // Identify matching preset label
  const activePresetLabel = useMemo(() => {
    const allPresets = [...customPresets, ...BUILTIN_PRESETS];
    const match = allPresets.find((p) => {
      const targetIds = p.id === 'all' ? allExercises.map((e) => e.id) : p.exerciseIds;
      return arraysEqual(settings.activeExIds, targetIds);
    });
    return match ? match.label : 'カスタム構成';
  }, [customPresets, allExercises, settings.activeExIds]);

  // Workout runtime state
  const [currentExIdx, setCurrentExIdx] = useState(0);
  const [currentSet, setCurrentSet] = useState(1);
  const [phase, setPhase] = useState<Phase>('work');
  const [remainingMs, setRemainingMs] = useState(settings.workSec * 1000);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);

  // Overlays & modals
  const [countdownLeft, setCountdownLeft] = useState<number | null>(null);
  const [showFinished, setShowFinished] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showSelector, setShowSelector] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [flashPhase, setFlashPhase] = useState<'work' | 'rest' | null>(null);

  // Refs for timestamp-accurate engine (no stale closures)
  const phaseDeadlineRef = useRef<number | null>(null);
  const phaseRemainingMsRef = useRef<number>(settings.workSec * 1000);
  const runSegmentStartRef = useRef<number | null>(null);
  const elapsedBaseMsRef = useRef<number>(0);
  const lastCueSecRef = useRef<number | null>(null);
  const stateRef = useRef({
    currentExIdx,
    currentSet,
    phase,
    isRunning,
    settings,
    activeExercises,
    activePresetLabel,
  });

  stateRef.current = {
    currentExIdx,
    currentSet,
    phase,
    isRunning,
    settings,
    activeExercises,
    activePresetLabel,
  };

  // Keep screen awake during active workout or countdown
  useWakeLock(isRunning || countdownLeft !== null);

  // Persist settings whenever updated
  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  const triggerFlash = useCallback((type: 'work' | 'rest') => {
    setFlashPhase(type);
    window.setTimeout(() => setFlashPhase(null), 220);
  }, []);

  const getPhaseDurationSec = useCallback(
    (p: Phase, s: WorkoutSettings) => {
      if (p === 'work') return s.workSec;
      if (p === 'set_rest') return s.setRestSec > 0 ? s.setRestSec : s.restSec;
      return s.restSec;
    },
    []
  );

  // Complete workout handler
  const finishWorkout = useCallback(() => {
    const now = Date.now();
    let finalElapsedSec = elapsedSec;
    if (runSegmentStartRef.current !== null) {
      const totalMs = elapsedBaseMsRef.current + (now - runSegmentStartRef.current);
      finalElapsedSec = Math.floor(totalMs / 1000);
      elapsedBaseMsRef.current = totalMs;
      runSegmentStartRef.current = null;
    }

    phaseDeadlineRef.current = null;
    setIsRunning(false);
    setElapsedSec(finalElapsedSec);
    setShowFinished(true);

    const { settings: s, activeExercises: exs, activePresetLabel: label } = stateRef.current;
    playComplete(s.soundMode);

    const entry: WorkoutHistoryEntry = {
      id: `log_${Date.now()}`,
      completedAt: new Date().toISOString(),
      presetName: label,
      totalSeconds: Math.max(1, finalElapsedSec),
      workSec: s.workSec,
      restSec: s.restSec,
      totalSets: s.totalSets,
      exerciseCount: exs.length,
      totalWorkPhases: exs.length * s.totalSets,
    };

    setHistory((prev) => {
      const next = [entry, ...prev].slice(0, 60);
      saveHistory(next);
      return next;
    });
  }, [elapsedSec]);

  // Advance to next phase (WORK -> REST/SET_REST -> next WORK)
  const advancePhase = useCallback(
    (fromManualSkip: boolean) => {
      const {
        currentExIdx: idx,
        currentSet: setNum,
        phase: curPhase,
        isRunning: running,
        settings: s,
        activeExercises: exs,
      } = stateRef.current;

      lastCueSecRef.current = null;

      if (curPhase === 'work') {
        const isLastEx = idx >= exs.length - 1;
        const isLastSet = setNum >= s.totalSets;

        if (isLastEx && isLastSet) {
          finishWorkout();
          return;
        }

        const nextIsSetRest = isLastEx && !isLastSet && s.setRestSec > 0;
        const nextPhase: Phase = nextIsSetRest ? 'set_rest' : 'rest';
        const nextDurSec = getPhaseDurationSec(nextPhase, s);
        const nextEx = exs[(idx + 1) % exs.length];

        playWorkEnd(s.soundMode, nextEx?.jp, nextIsSetRest);
        triggerFlash('rest');
        setPhase(nextPhase);

        const nextMs = nextDurSec * 1000;
        phaseRemainingMsRef.current = nextMs;
        setRemainingMs(nextMs);

        if (running) {
          const base =
            fromManualSkip || phaseDeadlineRef.current === null
              ? Date.now()
              : phaseDeadlineRef.current;
          phaseDeadlineRef.current = base + nextMs;
        }
      } else {
        let nextIdx = idx + 1;
        let nextSet = setNum;
        if (nextIdx >= exs.length) {
          nextIdx = 0;
          nextSet = setNum + 1;
        }

        const nextEx = exs[nextIdx];
        playRestEnd(s.soundMode, nextEx?.jp);
        triggerFlash('work');

        setCurrentExIdx(nextIdx);
        setCurrentSet(nextSet);
        setPhase('work');

        const nextMs = s.workSec * 1000;
        phaseRemainingMsRef.current = nextMs;
        setRemainingMs(nextMs);

        if (running) {
          const base =
            fromManualSkip || phaseDeadlineRef.current === null
              ? Date.now()
              : phaseDeadlineRef.current;
          phaseDeadlineRef.current = base + nextMs;
        }
      }
    },
    [finishWorkout, getPhaseDurationSec, triggerFlash]
  );

  // Go back to previous phase/exercise
  const handlePrev = useCallback(() => {
    unlockAudio();
    const {
      currentExIdx: idx,
      currentSet: setNum,
      phase: curPhase,
      isRunning: running,
      settings: s,
      activeExercises: exs,
    } = stateRef.current;

    const currentDurMs = getPhaseDurationSec(curPhase, s) * 1000;
    const currentRemMs =
      running && phaseDeadlineRef.current !== null
        ? Math.max(0, phaseDeadlineRef.current - Date.now())
        : phaseRemainingMsRef.current;

    lastCueSecRef.current = null;

    // If more than 3 seconds elapsed in WORK, restart the current exercise
    if (curPhase === 'work' && currentDurMs - currentRemMs > 3000) {
      const resetMs = s.workSec * 1000;
      phaseRemainingMsRef.current = resetMs;
      setRemainingMs(resetMs);
      if (running) phaseDeadlineRef.current = Date.now() + resetMs;
      return;
    }

    // If in REST, return to the WORK phase that just finished
    if (curPhase !== 'work') {
      const workMs = s.workSec * 1000;
      setPhase('work');
      phaseRemainingMsRef.current = workMs;
      setRemainingMs(workMs);
      if (running) phaseDeadlineRef.current = Date.now() + workMs;
      return;
    }

    // Otherwise go to previous exercise (or previous set's last exercise)
    let prevIdx = idx - 1;
    let prevSet = setNum;
    if (prevIdx < 0) {
      if (setNum > 1) {
        prevSet = setNum - 1;
        prevIdx = exs.length - 1;
      } else {
        prevIdx = 0;
      }
    }

    const workMs = s.workSec * 1000;
    setCurrentExIdx(prevIdx);
    setCurrentSet(prevSet);
    setPhase('work');
    phaseRemainingMsRef.current = workMs;
    setRemainingMs(workMs);
    if (running) phaseDeadlineRef.current = Date.now() + workMs;
  }, [getPhaseDurationSec]);

  // High-frequency animation loop + background fallback interval while running
  useEffect(() => {
    if (!isRunning) return;

    let rafId = 0;

    const tick = () => {
      const now = Date.now();
      if (runSegmentStartRef.current !== null) {
        const nextElapsed = Math.floor(
          (elapsedBaseMsRef.current + (now - runSegmentStartRef.current)) / 1000
        );
        setElapsedSec((prev) => (prev !== nextElapsed ? nextElapsed : prev));
      }

      if (phaseDeadlineRef.current === null) return;
      const remMs = phaseDeadlineRef.current - now;

      if (remMs <= 0) {
        advancePhase(false);
        return;
      }

      setRemainingMs(remMs);
      const remSec = Math.ceil(remMs / 1000);
      if (remSec !== lastCueSecRef.current) {
        lastCueSecRef.current = remSec;
        const mode = stateRef.current.settings.soundMode;
        if (remSec === 5) {
          playWarning(mode);
        } else if (remSec >= 1 && remSec <= 3) {
          playCountdownTick(mode, false);
        }
      }
    };

    const loop = () => {
      tick();
      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    // Fallback interval ensures transitions still execute even if rAF throttles
    const intervalId = window.setInterval(tick, 250);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearInterval(intervalId);
    };
  }, [isRunning, advancePhase]);

  // Pre-workout Get Ready countdown effect
  const startTimerNow = useCallback(() => {
    const now = Date.now();
    runSegmentStartRef.current = now;
    phaseDeadlineRef.current = now + phaseRemainingMsRef.current;
    lastCueSecRef.current = null;
    setHasStarted(true);
    setIsRunning(true);
    const { settings: s, activeExercises: exs, currentExIdx: idx } = stateRef.current;
    playRestEnd(s.soundMode, exs[idx]?.jp);
  }, []);

  useEffect(() => {
    if (countdownLeft === null) return;

    if (countdownLeft <= 0) {
      setCountdownLeft(null);
      startTimerNow();
      return;
    }

    const timer = window.setTimeout(() => {
      const next = countdownLeft - 1;
      if (next > 0) {
        playCountdownTick(stateRef.current.settings.soundMode, false);
      }
      setCountdownLeft(next);
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [countdownLeft, startTimerNow]);

  // Start / Pause / Resume toggle
  const handleToggleStartPause = useCallback(() => {
    unlockAudio();

    if (isRunning) {
      // Pause cleanly and snapshot exact remaining & elapsed ms
      const now = Date.now();
      const rem =
        phaseDeadlineRef.current !== null
          ? Math.max(0, phaseDeadlineRef.current - now)
          : phaseRemainingMsRef.current;
      phaseRemainingMsRef.current = rem;
      setRemainingMs(rem);

      if (runSegmentStartRef.current !== null) {
        elapsedBaseMsRef.current += now - runSegmentStartRef.current;
        runSegmentStartRef.current = null;
        setElapsedSec(Math.floor(elapsedBaseMsRef.current / 1000));
      }
      phaseDeadlineRef.current = null;
      stopSpeech();
      setIsRunning(false);
      return;
    }

    // Starting fresh -> trigger optional Get Ready countdown
    const isFreshStart =
      !hasStarted && currentExIdx === 0 && currentSet === 1 && phase === 'work';

    if (isFreshStart && settings.countdownSec > 0) {
      setCountdownLeft(settings.countdownSec);
      playCountdownTick(settings.soundMode, false);
      if (settings.soundMode === 'voice') {
        speakJapanese(
          `準備してください。最初は、${activeExercises[0]?.jp ?? ''}`,
          settings.soundMode
        );
      }
      return;
    }

    // Resume or start immediately
    const now = Date.now();
    runSegmentStartRef.current = now;
    phaseDeadlineRef.current = now + phaseRemainingMsRef.current;
    setHasStarted(true);
    setIsRunning(true);
  }, [
    isRunning,
    hasStarted,
    currentExIdx,
    currentSet,
    phase,
    settings.countdownSec,
    settings.soundMode,
    activeExercises,
  ]);

  // Full workout reset
  const resetWorkout = useCallback(
    (overrideWorkSec?: number) => {
      const wSec = overrideWorkSec ?? stateRef.current.settings.workSec;
      stopSpeech();
      setCountdownLeft(null);
      setShowFinished(false);
      setIsRunning(false);
      setHasStarted(false);
      setCurrentExIdx(0);
      setCurrentSet(1);
      setPhase('work');
      setElapsedSec(0);
      elapsedBaseMsRef.current = 0;
      runSegmentStartRef.current = null;
      phaseDeadlineRef.current = null;
      lastCueSecRef.current = null;
      const ms = wSec * 1000;
      phaseRemainingMsRef.current = ms;
      setRemainingMs(ms);
    },
    []
  );

  // Jump directly to a tapped exercise in the queue
  const handleSelectExerciseFromQueue = useCallback((index: number) => {
    unlockAudio();
    const { settings: s, isRunning: running } = stateRef.current;
    const ms = s.workSec * 1000;
    lastCueSecRef.current = null;
    setCurrentExIdx(index);
    setPhase('work');
    phaseRemainingMsRef.current = ms;
    setRemainingMs(ms);
    if (running) {
      phaseDeadlineRef.current = Date.now() + ms;
    }
  }, []);

  // Quick cycle sound mode from top bar
  const cycleSoundMode = useCallback(() => {
    unlockAudio();
    setSettings((prev) => {
      const order: SoundMode[] = ['beep', 'voice', 'mute'];
      const next = order[(order.indexOf(prev.soundMode) + 1) % order.length];
      if (next !== 'mute') {
        playCountdownTick(next, false);
      }
      return { ...prev, soundMode: next };
    });
  }, []);

  // Apply settings modal changes
  const handleApplySettings = useCallback(
    (next: WorkoutSettings) => {
      setSettings(next);
      resetWorkout(next.workSec);
    },
    [resetWorkout]
  );

  // Apply selected exercises from selector modal
  const handleApplyExercises = useCallback(
    (nextIds: string[]) => {
      setSettings((prev) => ({ ...prev, activeExIds: nextIds }));
      resetWorkout();
    },
    [resetWorkout]
  );

  // Add custom exercise
  const handleAddCustomExercise = useCallback((exercise: Exercise) => {
    setCustomExercises((prev) => {
      const next = [...prev, exercise];
      saveCustomExercises(next);
      return next;
    });
  }, []);

  // Save custom preset
  const handleSaveCustomPreset = useCallback((name: string, ids: string[]) => {
    const newPreset: Preset = {
      id: `custom_preset_${Date.now()}`,
      label: name,
      description: `カスタム ${ids.length}種目`,
      exerciseIds: [...ids],
      isCustom: true,
    };
    setCustomPresets((prev) => {
      const next = [newPreset, ...prev];
      saveCustomPresets(next);
      return next;
    });
  }, []);

  // Delete custom preset
  const handleDeleteCustomPreset = useCallback((presetId: string) => {
    setCustomPresets((prev) => {
      const next = prev.filter((p) => p.id !== presetId);
      saveCustomPresets(next);
      return next;
    });
  }, []);

  // Delete single history log
  const handleDeleteHistoryEntry = useCallback((id: string) => {
    setHistory((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveHistory(next);
      return next;
    });
  }, []);

  // Desktop keyboard shortcuts (Space, Left, Right, R)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showSettings || showSelector || showHistory || countdownLeft !== null || showFinished) {
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'Space') {
        e.preventDefault();
        handleToggleStartPause();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        unlockAudio();
        advancePhase(true);
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        resetWorkout();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    showSettings,
    showSelector,
    showHistory,
    countdownLeft,
    showFinished,
    handleToggleStartPause,
    advancePhase,
    handlePrev,
    resetWorkout,
  ]);

  // Computed metrics for UI
  const currentExercise = activeExercises[currentExIdx] ?? activeExercises[0];
  const nextExercise = activeExercises[(currentExIdx + 1) % activeExercises.length] ?? null;
  const totalPhaseSec = getPhaseDurationSec(phase, settings);
  const isFinalExerciseOfWorkout =
    currentExIdx === activeExercises.length - 1 && currentSet === settings.totalSets;

  const totalPlannedSec = useMemo(
    () =>
      computeTotalWorkoutSeconds(
        activeExercises.length,
        settings.workSec,
        settings.restSec,
        settings.totalSets,
        settings.setRestSec
      ),
    [
      activeExercises.length,
      settings.workSec,
      settings.restSec,
      settings.totalSets,
      settings.setRestSec,
    ]
  );

  // Accurate remaining workout seconds from current point to finish
  const totalRemainingSec = useMemo(() => {
    const curSec = Math.ceil(remainingMs / 1000);
    const totalWorkPhases = activeExercises.length * settings.totalSets;
    const completedWorkPhases = (currentSet - 1) * activeExercises.length + currentExIdx;
    const actualSetRest = settings.setRestSec > 0 ? settings.setRestSec : settings.restSec;

    let rem = curSec;
    // Start counting from the phase right after the current one
    let exIdx = currentExIdx;
    let setNum = currentSet;
    let cursorPhase: Phase = phase;

    // Step through remaining phases
    let guard = 0;
    while (guard < totalWorkPhases * 2 + 10) {
      guard++;
      if (cursorPhase === 'work') {
        if (exIdx >= activeExercises.length - 1 && setNum >= settings.totalSets) {
          break;
        }
        const isSetBoundary = exIdx >= activeExercises.length - 1 && setNum < settings.totalSets;
        cursorPhase = isSetBoundary && settings.setRestSec > 0 ? 'set_rest' : 'rest';
        rem += isSetBoundary ? actualSetRest : settings.restSec;
      } else {
        exIdx++;
        if (exIdx >= activeExercises.length) {
          exIdx = 0;
          setNum++;
        }
        cursorPhase = 'work';
        rem += settings.workSec;
      }
    }
    return Math.max(0, rem);
  }, [
    remainingMs,
    activeExercises.length,
    settings.totalSets,
    settings.workSec,
    settings.restSec,
    settings.setRestSec,
    currentSet,
    currentExIdx,
    phase,
  ]);

  const totalPhasesAll = activeExercises.length * settings.totalSets;
  const completedPhasesCount =
    (currentSet - 1) * activeExercises.length +
    currentExIdx +
    (phase !== 'work' ? 1 : 0);
  const overallProgressPct = Math.min(
    100,
    Math.round((completedPhasesCount / Math.max(1, totalPhasesAll)) * 100)
  );

  const isPaused = !isRunning && hasStarted && !showFinished;

  const soundLabel =
    settings.soundMode === 'voice'
      ? '音声ON'
      : settings.soundMode === 'beep'
        ? 'ビープ'
        : '消音';

  return (
    <div className="min-h-dvh bg-[#09090b] text-zinc-100">
      {/* Subtle phase transition flash */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-40 transition-opacity duration-200 ${
          flashPhase === 'work'
            ? 'bg-[#e4ff00]/10 opacity-100'
            : flashPhase === 'rest'
              ? 'bg-[#00d4b4]/10 opacity-100'
              : 'opacity-0'
        }`}
      />

      {/* Compact Sticky Top Bar (< 15% mobile viewport cap) */}
      <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-[#09090b]/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          {/* Brand wordmark */}
          <div className="font-display text-2xl font-extrabold tracking-[0.14em] text-[#e4ff00] whitespace-nowrap shrink-0">
            KETTLEBELL
          </div>

          {/* Concise unboxed workout configuration summary (md+) */}
          <div className="hidden items-center gap-2 text-xs text-zinc-400 md:flex tabular-nums">
            <span className="font-semibold text-zinc-200">{activePresetLabel}</span>
            <span aria-hidden="true">·</span>
            <span>
              {settings.workSec}秒 / {settings.restSec}秒
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {activeExercises.length}種目 × {settings.totalSets}セット
            </span>
            <span aria-hidden="true">·</span>
            <span>計 {formatDurationJapanese(totalPlannedSec)}</span>
          </div>

          {/* Functional right controls (>= 44px hitboxes) */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={cycleSoundMode}
              title={`サウンドモード切替（現在: ${soundLabel}）`}
              aria-label={`サウンドモード切替（現在: ${soundLabel}）`}
              className="inline-flex h-11 items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold text-zinc-300 whitespace-nowrap transition-colors hover:bg-zinc-900 hover:text-zinc-100"
            >
              {settings.soundMode === 'mute' ? (
                <VolumeX className="h-4 w-4 text-zinc-500" />
              ) : settings.soundMode === 'voice' ? (
                <Mic className="h-4 w-4 text-[#e4ff00]" />
              ) : (
                <Volume2 className="h-4 w-4 text-zinc-300" />
              )}
              <span className="hidden sm:inline">{soundLabel}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowHistory(true)}
              aria-label="トレーニング履歴を開く"
              className="flex h-11 w-11 items-center justify-center rounded-xl text-zinc-300 transition-colors hover:bg-zinc-900 hover:text-zinc-100"
            >
              <History className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => setShowSettings(true)}
              aria-label="トレーニング設定を開く"
              className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900/90 px-3 text-xs font-bold text-zinc-100 whitespace-nowrap transition-colors hover:border-zinc-600 hover:bg-zinc-800"
            >
              <Settings className="h-4 w-4 text-[#e4ff00]" />
              <span>設定</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Responsive Training Cockpit */}
      <main className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 py-5 pb-10 sm:px-6 lg:grid-cols-12 lg:items-start lg:py-7">
        {/* Left Column (7 cols on desktop): Primary Timer Stage + Exercise Card + Controls */}
        <div className="space-y-5 lg:col-span-7">
          {/* Mobile compact config bar (tappable to open settings) */}
          <div className="flex items-center justify-between text-xs text-zinc-400 md:hidden tabular-nums">
            <button
              type="button"
              onClick={() => setShowSelector(true)}
              className="truncate font-semibold text-zinc-200 underline-offset-4 hover:underline"
            >
              {activePresetLabel}（{activeExercises.length}種目）
            </button>
            <button
              type="button"
              onClick={() => setShowSettings(true)}
              className="shrink-0 text-zinc-400 hover:text-zinc-200"
            >
              {settings.workSec}s / {settings.restSec}s · {settings.totalSets}セット
            </button>
          </div>

          {/* Primary Focal Anchor: Timer Ring */}
          <div className="flex flex-col items-center rounded-3xl border border-zinc-800/80 bg-[#111115] px-4 py-6 sm:py-8">
            <TimerRing
              phase={phase}
              remainingMs={remainingMs}
              totalPhaseSec={totalPhaseSec}
              isRunning={isRunning}
              isPaused={isPaused}
              totalRemainingSec={totalRemainingSec}
            />

            {/* Thumb-Zone Transport Controls directly below timer */}
            <div className="mt-7 flex w-full max-w-md items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="前の種目・やり直し"
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-zinc-800 bg-[#19191f] text-zinc-200 transition-transform hover:bg-zinc-800 active:scale-95"
              >
                <SkipBack className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={handleToggleStartPause}
                className={`flex h-14 flex-1 items-center justify-center gap-2.5 rounded-2xl px-6 text-base font-bold whitespace-nowrap transition-transform active:scale-[0.98] ${
                  isRunning
                    ? 'border border-zinc-700 bg-zinc-100 text-black hover:bg-white'
                    : 'bg-[#e4ff00] text-black hover:bg-[#d8f200]'
                }`}
              >
                {isRunning ? (
                  <>
                    <Pause className="h-5 w-5 fill-current" />
                    <span>一時停止</span>
                  </>
                ) : (
                  <>
                    <Play className="h-5 w-5 fill-current" />
                    <span>{hasStarted ? '再開' : '開始'}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  unlockAudio();
                  advancePhase(true);
                }}
                aria-label="次のフェーズへスキップ"
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-zinc-800 bg-[#19191f] text-zinc-200 transition-transform hover:bg-zinc-800 active:scale-95"
              >
                <SkipForward className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={() => resetWorkout()}
                aria-label="ワークアウトをリセット"
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-zinc-800 bg-[#19191f] text-zinc-400 transition-transform hover:bg-zinc-800 hover:text-zinc-100 active:scale-95"
              >
                <RotateCcw className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Current / Next Exercise Card */}
          <CurrentExerciseCard
            phase={phase}
            currentExercise={currentExercise}
            nextExercise={nextExercise}
            currentIndex={currentExIdx}
            totalExercises={activeExercises.length}
            currentSet={currentSet}
            totalSets={settings.totalSets}
            isFinalExerciseOfWorkout={isFinalExerciseOfWorkout}
          />

          {/* Compact Session Progress & Metrics Strip */}
          <section
            aria-label="セッション進捗"
            className="rounded-2xl border border-zinc-800/80 bg-[#121216] p-4"
          >
            {/* Segmented exercise progress bar for current set */}
            <div className="flex items-center justify-between gap-2 text-xs text-zinc-400">
              <span>セット内進捗</span>
              <span className="font-mono-num text-zinc-300">
                全体 {overallProgressPct}%
              </span>
            </div>
            <div className="mt-2 flex gap-1">
              {activeExercises.map((ex, i) => {
                const isDone = i < currentExIdx;
                const isCurrent = i === currentExIdx;
                return (
                  <div
                    key={`${ex.id}-${i}`}
                    className={`h-2 flex-1 rounded-full transition-colors ${
                      isDone
                        ? 'bg-[#e4ff00]'
                        : isCurrent
                          ? phase === 'work'
                            ? 'bg-[#e4ff00]/65'
                            : 'bg-[#00d4b4]'
                          : 'bg-zinc-800'
                    }`}
                  />
                );
              })}
            </div>

            {/* 3-Column Tabular Metrics */}
            <div className="mt-4 grid grid-cols-3 divide-x divide-zinc-800/80 text-center">
              <div className="px-2">
                <div className="font-display text-2xl font-bold tabular-nums text-zinc-50 sm:text-3xl">
                  {currentSet}
                  <span className="text-lg text-zinc-500"> / {settings.totalSets}</span>
                </div>
                <div className="mt-0.5 text-[11px] text-zinc-400">セット</div>
              </div>
              <div className="px-2">
                <div className="font-display text-2xl font-bold tabular-nums text-zinc-50 sm:text-3xl">
                  {formatTimerDisplay(elapsedSec)}
                </div>
                <div className="mt-0.5 text-[11px] text-zinc-400">経過時間</div>
              </div>
              <div className="px-2">
                <div className="font-display text-2xl font-bold tabular-nums text-zinc-50 sm:text-3xl">
                  {settings.targetMinutes !== null
                    ? `${settings.targetMinutes}:00`
                    : formatTimerDisplay(totalPlannedSec)}
                </div>
                <div className="mt-0.5 text-[11px] text-zinc-400">
                  {settings.targetMinutes !== null ? '目標時間' : '予定合計'}
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Right Column (5 cols on desktop): Interactive Exercise Queue */}
        <div className="lg:col-span-5">
          <ExerciseQueue
            exercises={activeExercises}
            currentIndex={currentExIdx}
            phase={phase}
            presetLabel={activePresetLabel}
            onSelectExercise={handleSelectExerciseFromQueue}
            onOpenSelector={() => setShowSelector(true)}
          />
        </div>
      </main>

      {/* Modals & Overlays */}
      <SettingsModal
        open={showSettings}
        settings={settings}
        exerciseCount={activeExercises.length}
        onClose={() => setShowSettings(false)}
        onApply={handleApplySettings}
        onOpenExerciseSelector={() => setShowSelector(true)}
      />

      <ExerciseSelectorModal
        open={showSelector}
        allExercises={allExercises}
        selectedIds={settings.activeExIds}
        customPresets={customPresets}
        workSec={settings.workSec}
        restSec={settings.restSec}
        setRestSec={settings.setRestSec}
        totalSets={settings.totalSets}
        onClose={() => setShowSelector(false)}
        onApply={handleApplyExercises}
        onAddCustomExercise={handleAddCustomExercise}
        onSaveCustomPreset={handleSaveCustomPreset}
        onDeleteCustomPreset={handleDeleteCustomPreset}
      />

      <HistoryModal
        open={showHistory}
        history={history}
        onClose={() => setShowHistory(false)}
        onDeleteEntry={handleDeleteHistoryEntry}
      />

      <CountdownOverlay
        visible={countdownLeft !== null}
        secondsLeft={countdownLeft ?? 0}
        firstExercise={activeExercises[0]}
        onSkipCountdown={() => {
          setCountdownLeft(null);
          startTimerNow();
        }}
        onCancel={() => {
          stopSpeech();
          setCountdownLeft(null);
        }}
      />

      <FinishedOverlay
        visible={showFinished}
        totalElapsedSec={elapsedSec}
        totalExercisesCompleted={activeExercises.length * settings.totalSets}
        totalSets={settings.totalSets}
        totalWorkSec={activeExercises.length * settings.totalSets * settings.workSec}
        onRestart={() => resetWorkout()}
        onClose={() => setShowFinished(false)}
      />
    </div>
  );
}
