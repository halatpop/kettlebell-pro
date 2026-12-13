import { useEffect, useState } from 'react';
import { ChevronRight, Minus, Plus, Sparkles, Target, Volume2, VolumeX, X } from 'lucide-react';
import {
  SoundMode,
  WorkoutSettings,
  computeTotalWorkoutSeconds,
  formatDurationJapanese,
} from '../data/exercises';

interface SettingsModalProps {
  open: boolean;
  settings: WorkoutSettings;
  exerciseCount: number;
  onClose: () => void;
  onApply: (next: WorkoutSettings) => void;
  onOpenExerciseSelector: () => void;
}

const TARGET_QUICK_OPTIONS = [15, 20, 30, 45, 60];
const COUNTDOWN_OPTIONS = [0, 3, 5, 10];

export function SettingsModal({
  open,
  settings,
  exerciseCount,
  onClose,
  onApply,
  onOpenExerciseSelector,
}: SettingsModalProps) {
  const [workSec, setWorkSec] = useState(settings.workSec);
  const [restSec, setRestSec] = useState(settings.restSec);
  const [betweenSetRestSec, setBetweenSetRestSec] = useState(settings.setRestSec);
  const [totalSets, setTotalSets] = useState(settings.totalSets);
  const [countdownSec, setCountdownSec] = useState(settings.countdownSec);
  const [soundMode, setSoundMode] = useState<SoundMode>(settings.soundMode);
  const [targetMinutes, setTargetMinutes] = useState<number | null>(settings.targetMinutes);

  useEffect(() => {
    if (open) {
      setWorkSec(settings.workSec);
      setRestSec(settings.restSec);
      setBetweenSetRestSec(settings.setRestSec);
      setTotalSets(settings.totalSets);
      setCountdownSec(settings.countdownSec);
      setSoundMode(settings.soundMode);
      setTargetMinutes(settings.targetMinutes);
    }
  }, [open, settings]);

  if (!open) return null;

  const estimatedSec = computeTotalWorkoutSeconds(
    exerciseCount,
    workSec,
    restSec,
    totalSets,
    betweenSetRestSec
  );

  const targetSec = targetMinutes ? targetMinutes * 60 : null;
  const diffSec = targetSec !== null ? estimatedSec - targetSec : null;

  /**
   * Automatically adjusts work/rest/sets to get as close as possible to targetMinutes
   * while keeping work >= 20s and rest >= 10s in clean 5s steps.
   */
  const fitToTargetTime = () => {
    if (!targetMinutes || exerciseCount <= 0) return;
    const goalSec = targetMinutes * 60;

    // First try adjusting sets (1..10) with current work/rest
    let bestCombo = { sets: totalSets, work: workSec, rest: restSec, diff: Infinity };

    for (let s = 1; s <= 10; s++) {
      const totalAtCurrent = computeTotalWorkoutSeconds(
        exerciseCount,
        workSec,
        restSec,
        s,
        betweenSetRestSec
      );
      const d = Math.abs(totalAtCurrent - goalSec);
      if (d < bestCombo.diff) {
        bestCombo = { sets: s, work: workSec, rest: restSec, diff: d };
      }
    }

    // If still off by > 90s, also optimize work/rest in 5s steps around the current ratio
    if (bestCombo.diff > 90) {
      const ratio = workSec / Math.max(1, workSec + restSec);
      for (let s = 1; s <= 10; s++) {
        const phases = exerciseCount * s;
        const avgCycle = goalSec / Math.max(1, phases);
        const w = Math.max(15, Math.min(120, Math.round((avgCycle * ratio) / 5) * 5));
        const r = Math.max(10, Math.min(90, Math.round((avgCycle * (1 - ratio)) / 5) * 5));
        const calc = computeTotalWorkoutSeconds(exerciseCount, w, r, s, betweenSetRestSec);
        const d = Math.abs(calc - goalSec);
        if (d < bestCombo.diff) {
          bestCombo = { sets: s, work: w, rest: r, diff: d };
        }
      }
    }

    setTotalSets(bestCombo.sets);
    setWorkSec(bestCombo.work);
    setRestSec(bestCombo.rest);
  };

  const handleApply = () => {
    onApply({
      ...settings,
      workSec,
      restSec,
      setRestSec: betweenSetRestSec,
      totalSets,
      countdownSec,
      soundMode,
      targetMinutes,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="トレーニング設定"
    >
      <div className="flex max-h-[92dvh] w-full max-w-lg flex-col rounded-t-3xl border border-zinc-800 bg-[#141418] sm:rounded-3xl">
        {/* Mobile grab handle */}
        <div className="mx-auto mt-3 h-1.5 w-10 rounded-full bg-zinc-700 sm:hidden" />

        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800/80 px-5 py-4">
          <h2 className="text-base font-bold tracking-wide text-zinc-50">
            トレーニング設定
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="閉じる"
            className="flex h-11 w-11 items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="subtle-scroll flex-1 space-y-5 overflow-y-auto px-5 py-5">
          {/* Core numeric steppers */}
          <div className="divide-y divide-zinc-800/80 rounded-2xl border border-zinc-800/80 bg-[#101014] px-4">
            <StepperRow
              label="トレーニング時間"
              subLabel="WORK（5秒刻み）"
              value={workSec}
              unit="秒"
              accentClass="text-[#e4ff00]"
              onDecrease={() => setWorkSec((v) => Math.max(10, v - 5))}
              onIncrease={() => setWorkSec((v) => Math.min(180, v + 5))}
            />
            <StepperRow
              label="インターバル時間"
              subLabel="REST（5秒刻み）"
              value={restSec}
              unit="秒"
              accentClass="text-[#00d4b4]"
              onDecrease={() => setRestSec((v) => Math.max(5, v - 5))}
              onIncrease={() => setRestSec((v) => Math.min(120, v + 5))}
            />
            <StepperRow
              label="セット数"
              subLabel="SETS"
              value={totalSets}
              unit="セット"
              accentClass="text-zinc-50"
              onDecrease={() => setTotalSets((v) => Math.max(1, v - 1))}
              onIncrease={() => setTotalSets((v) => Math.min(10, v + 1))}
            />
            <StepperRow
              label="セット間の休憩"
              subLabel={betweenSetRestSec === 0 ? `通常と同じ（${restSec}秒）` : 'セット切替時に長めに休憩'}
              value={betweenSetRestSec === 0 ? restSec : betweenSetRestSec}
              unit="秒"
              accentClass="text-sky-400"
              isAutoLabel={betweenSetRestSec === 0}
              onDecrease={() =>
                setBetweenSetRestSec((v) => {
                  if (v === 0) return 0;
                  const next = v - 15;
                  return next <= restSec ? 0 : next;
                })
              }
              onIncrease={() =>
                setBetweenSetRestSec((v) => {
                  const base = v === 0 ? restSec : v;
                  return Math.min(180, Math.ceil((base + 15) / 15) * 15);
                })
              }
            />
          </div>

          {/* Target Time Section */}
          <div className="rounded-2xl border border-zinc-800/80 bg-[#101014] p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Target className="h-4 w-4 text-[#e4ff00]" />
                <span className="text-sm font-bold text-zinc-100">目標時間</span>
              </div>
              <span className="font-mono-num text-xs text-zinc-400">
                推定: <strong className="text-zinc-100">{formatDurationJapanese(estimatedSec)}</strong>
              </span>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setTargetMinutes(null)}
                className={`min-h-[40px] rounded-xl px-3 text-xs font-semibold whitespace-nowrap transition-colors ${
                  targetMinutes === null
                    ? 'bg-zinc-100 text-black'
                    : 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
                }`}
              >
                指定なし
              </button>
              {TARGET_QUICK_OPTIONS.map((min) => (
                <button
                  key={min}
                  type="button"
                  onClick={() => setTargetMinutes(min)}
                  className={`min-h-[40px] rounded-xl px-3 font-mono-num text-xs font-semibold whitespace-nowrap transition-colors ${
                    targetMinutes === min
                      ? 'bg-[#e4ff00] text-black'
                      : 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
                  }`}
                >
                  {min}分
                </button>
              ))}
            </div>

            {targetMinutes !== null && (
              <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800/80 pt-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setTargetMinutes((m) => Math.max(5, (m ?? 20) - 5))}
                    aria-label="目標時間を5分減らす"
                    className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-800 text-zinc-200 hover:bg-zinc-700"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="min-w-[64px] text-center font-mono-num text-base font-bold text-zinc-100">
                    {targetMinutes}分
                  </span>
                  <button
                    type="button"
                    onClick={() => setTargetMinutes((m) => Math.min(120, (m ?? 20) + 5))}
                    aria-label="目標時間を5分増やす"
                    className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-800 text-zinc-200 hover:bg-zinc-700"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={fitToTargetTime}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#e4ff00]/40 bg-[#e4ff00]/10 px-3.5 text-xs font-bold text-[#e4ff00] whitespace-nowrap transition-colors hover:bg-[#e4ff00]/20"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>目標時間に自動調整</span>
                </button>
              </div>
            )}

            {diffSec !== null && (
              <p className="mt-2.5 text-xs text-zinc-400">
                {Math.abs(diffSec) <= 30
                  ? '目標時間にほぼ一致しています。'
                  : diffSec > 0
                    ? `目標より +${formatDurationJapanese(diffSec)} 長めです。`
                    : `目標より -${formatDurationJapanese(Math.abs(diffSec))} 短めです。`}
              </p>
            )}
          </div>

          {/* Countdown & Sound Mode */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Start countdown */}
            <div className="rounded-2xl border border-zinc-800/80 bg-[#101014] p-4">
              <div className="text-xs font-bold text-zinc-300">開始カウントダウン</div>
              <div className="mt-2.5 grid grid-cols-4 gap-1.5">
                {COUNTDOWN_OPTIONS.map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setCountdownSec(sec)}
                    className={`min-h-[40px] rounded-xl font-mono-num text-xs font-bold transition-colors ${
                      countdownSec === sec
                        ? 'bg-[#e4ff00] text-black'
                        : 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
                    }`}
                  >
                    {sec === 0 ? 'なし' : `${sec}s`}
                  </button>
                ))}
              </div>
            </div>

            {/* Audio guide mode */}
            <div className="rounded-2xl border border-zinc-800/80 bg-[#101014] p-4">
              <div className="text-xs font-bold text-zinc-300">サウンド・音声ガイド</div>
              <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'beep', label: 'ビープ' },
                    { id: 'voice', label: '音声＋音' },
                    { id: 'mute', label: 'ミュート' },
                  ] as { id: SoundMode; label: string }[]
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSoundMode(item.id)}
                    className={`flex min-h-[40px] items-center justify-center gap-1 rounded-xl px-2 text-xs font-bold whitespace-nowrap transition-colors ${
                      soundMode === item.id
                        ? 'bg-[#e4ff00] text-black'
                        : 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
                    }`}
                  >
                    {item.id === 'mute' ? (
                      <VolumeX className="h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5 shrink-0" />
                    )}
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Direct shortcut to Exercise Selector */}
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenExerciseSelector();
            }}
            className="flex min-h-[56px] w-full items-center justify-between rounded-2xl border border-zinc-800 bg-[#101014] px-4 py-3 text-left transition-colors hover:border-zinc-700 hover:bg-zinc-900"
          >
            <div>
              <div className="text-sm font-bold text-zinc-100">種目・順番・プリセットを編集</div>
              <div className="mt-0.5 text-xs text-zinc-400">
                現在 {exerciseCount} 種目を選択中
              </div>
            </div>
            <ChevronRight className="h-5 w-5 text-zinc-400" />
          </button>
        </div>

        {/* Sticky footer actions */}
        <div className="flex items-center gap-3 border-t border-zinc-800/80 px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[48px] rounded-2xl border border-zinc-700 bg-zinc-900 px-5 text-sm font-bold text-zinc-200 whitespace-nowrap transition-colors hover:bg-zinc-800"
          >
            キャンセル
          </button>
          <button
            type="button"
            onClick={handleApply}
            className="min-h-[48px] flex-1 rounded-2xl bg-[#e4ff00] px-5 text-sm font-bold text-black whitespace-nowrap transition-transform active:scale-[0.98]"
          >
            適用してリセット
          </button>
        </div>
      </div>
    </div>
  );
}

interface StepperRowProps {
  label: string;
  subLabel: string;
  value: number;
  unit: string;
  accentClass: string;
  isAutoLabel?: boolean;
  onDecrease: () => void;
  onIncrease: () => void;
}

function StepperRow({
  label,
  subLabel,
  value,
  unit,
  accentClass,
  isAutoLabel,
  onDecrease,
  onIncrease,
}: StepperRowProps) {
  return (
    <div className="flex items-center justify-between gap-3 py-3.5">
      <div className="min-w-0">
        <div className="text-sm font-bold text-zinc-100">{label}</div>
        <div className="mt-0.5 text-xs text-zinc-500">{subLabel}</div>
      </div>
      <div className="flex shrink-0 items-center gap-2.5">
        <button
          type="button"
          onClick={onDecrease}
          aria-label={`${label}を減らす`}
          className="flex h-11 w-11 items-center justify-center rounded-xl bg-zinc-800 text-zinc-100 transition-colors hover:bg-zinc-700 active:scale-95"
        >
          <Minus className="h-4 w-4" />
        </button>
        <div className="min-w-[68px] text-center">
          <span className={`font-display text-3xl font-bold tabular-nums ${accentClass}`}>
            {isAutoLabel ? '標準' : value}
          </span>
          {!isAutoLabel && (
            <span className="ml-0.5 text-xs text-zinc-400">{unit}</span>
          )}
        </div>
        <button
          type="button"
          onClick={onIncrease}
          aria-label={`${label}を増やす`}
          className="flex h-11 w-11 items-center justify-center rounded-xl bg-zinc-800 text-zinc-100 transition-colors hover:bg-zinc-700 active:scale-95"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
