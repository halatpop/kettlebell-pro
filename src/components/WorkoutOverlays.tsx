import { RotateCcw, Trophy } from 'lucide-react';
import { Exercise, formatDurationJapanese, formatTimerDisplay } from '../data/exercises';

interface CountdownOverlayProps {
  visible: boolean;
  secondsLeft: number;
  firstExercise: Exercise;
  onSkipCountdown: () => void;
  onCancel: () => void;
}

export function CountdownOverlay({
  visible,
  secondsLeft,
  firstExercise,
  onSkipCountdown,
  onCancel,
}: CountdownOverlayProps) {
  if (!visible) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/95 px-6 text-center backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="開始カウントダウン"
    >
      <p className="font-display text-lg tracking-[0.3em] text-zinc-400">
        GET READY
      </p>
      <div
        className="my-2 font-display tabular-nums leading-none text-[#e4ff00]"
        style={{ fontSize: 'clamp(7.5rem, 32vw, 11rem)' }}
      >
        {secondsLeft}
      </div>
      <div className="mt-2 max-w-sm">
        <p className="text-xs font-medium text-zinc-400">最初の種目</p>
        <p className="mt-1 text-2xl font-bold text-zinc-50">{firstExercise.jp}</p>
        <p className="mt-0.5 font-display text-base tracking-wider text-zinc-400">
          {firstExercise.name}
        </p>
      </div>

      <div className="mt-10 flex w-full max-w-xs items-center gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="min-h-[48px] flex-1 rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-bold text-zinc-200 whitespace-nowrap transition-colors hover:bg-zinc-800"
        >
          キャンセル
        </button>
        <button
          type="button"
          onClick={onSkipCountdown}
          className="min-h-[48px] flex-1 rounded-2xl bg-[#e4ff00] px-4 text-sm font-bold text-black whitespace-nowrap transition-transform active:scale-[0.98]"
        >
          今すぐ開始
        </button>
      </div>
    </div>
  );
}

interface FinishedOverlayProps {
  visible: boolean;
  totalElapsedSec: number;
  totalExercisesCompleted: number;
  totalSets: number;
  totalWorkSec: number;
  onRestart: () => void;
  onClose: () => void;
}

export function FinishedOverlay({
  visible,
  totalElapsedSec,
  totalExercisesCompleted,
  totalSets,
  totalWorkSec,
  onRestart,
  onClose,
}: FinishedOverlayProps) {
  if (!visible) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/95 px-6 text-center backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="トレーニング完了"
    >
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#e4ff00]/15 text-[#e4ff00]">
        <Trophy className="h-8 w-8" />
      </div>

      <h2 className="font-display text-5xl font-bold tracking-wider text-[#e4ff00] sm:text-6xl">
        WORKOUT COMPLETE
      </h2>
      <p className="mt-1.5 text-sm font-medium text-zinc-300">
        お疲れさまでした。本日のトレーニングを記録しました。
      </p>

      <div className="mt-8 grid w-full max-w-md grid-cols-3 gap-3 rounded-2xl border border-zinc-800 bg-[#141418] p-4">
        <div>
          <div className="font-display text-3xl font-bold tabular-nums text-zinc-50 sm:text-4xl">
            {formatTimerDisplay(totalElapsedSec)}
          </div>
          <div className="mt-1 text-xs text-zinc-400">合計時間</div>
        </div>
        <div className="border-x border-zinc-800">
          <div className="font-display text-3xl font-bold tabular-nums text-[#e4ff00] sm:text-4xl">
            {totalExercisesCompleted}
          </div>
          <div className="mt-1 text-xs text-zinc-400">完了種目</div>
        </div>
        <div>
          <div className="font-display text-3xl font-bold tabular-nums text-zinc-50 sm:text-4xl">
            {totalSets}
          </div>
          <div className="mt-1 text-xs text-zinc-400">セット数</div>
        </div>
      </div>

      <p className="mt-3 text-xs text-zinc-500">
        正味トレーニング時間: {formatDurationJapanese(totalWorkSec)}
      </p>

      <div className="mt-8 flex w-full max-w-xs items-center gap-3">
        <button
          type="button"
          onClick={onClose}
          className="min-h-[50px] flex-1 rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-bold text-zinc-200 whitespace-nowrap hover:bg-zinc-800"
        >
          閉じる
        </button>
        <button
          type="button"
          onClick={onRestart}
          className="inline-flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[#e4ff00] px-4 text-sm font-bold text-black whitespace-nowrap transition-transform active:scale-[0.98]"
        >
          <RotateCcw className="h-4 w-4" />
          <span>もう一度</span>
        </button>
      </div>
    </div>
  );
}
