import { useEffect, useRef } from 'react';
import { Check, ListFilter } from 'lucide-react';
import { Exercise } from '../data/exercises';

interface ExerciseQueueProps {
  exercises: Exercise[];
  currentIndex: number;
  phase: 'work' | 'rest' | 'set_rest';
  presetLabel: string;
  onSelectExercise: (index: number) => void;
  onOpenSelector: () => void;
}

export function ExerciseQueue({
  exercises,
  currentIndex,
  phase,
  presetLabel,
  onSelectExercise,
  onOpenSelector,
}: ExerciseQueueProps) {
  const activeRowRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (activeRowRef.current) {
      activeRowRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }
  }, [currentIndex]);

  const highlightIdx = phase === 'work' ? currentIndex : (currentIndex + 1) % exercises.length;

  return (
    <section
      aria-label="エクササイズ一覧"
      className="flex flex-col rounded-2xl border border-zinc-800/90 bg-[#121216] lg:h-[calc(100dvh-6.5rem)] lg:sticky lg:top-20"
    >
      {/* Queue header */}
      <div className="flex items-center justify-between gap-3 border-b border-zinc-800/80 px-4 py-3.5 sm:px-5">
        <div className="min-w-0">
          <h2 className="text-sm font-bold tracking-wide text-zinc-100">
            種目キュー
          </h2>
          <p className="mt-0.5 truncate text-xs text-zinc-400">
            {presetLabel} · {exercises.length}種目 · タップで移動
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenSelector}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-zinc-700/80 bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-zinc-100 whitespace-nowrap transition-colors hover:border-zinc-500 hover:bg-zinc-800 active:scale-[0.98]"
        >
          <ListFilter className="h-4 w-4 text-[#e4ff00]" />
          <span>種目を編集</span>
        </button>
      </div>

      {/* Scrollable list */}
      <div className="subtle-scroll divide-y divide-zinc-800/60 overflow-y-auto px-2 py-1 lg:flex-1">
        {exercises.map((ex, idx) => {
          const isDone = idx < currentIndex;
          const isActive = idx === highlightIdx;
          const isRestTarget = phase !== 'work' && idx === highlightIdx;

          return (
            <button
              key={`${ex.id}-${idx}`}
              ref={isActive ? activeRowRef : null}
              type="button"
              onClick={() => onSelectExercise(idx)}
              className={`group flex min-h-[56px] w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                isActive
                  ? isRestTarget
                    ? 'bg-[#00d4b4]/12 text-zinc-50'
                    : 'bg-[#e4ff00]/10 text-zinc-50'
                  : isDone
                    ? 'text-zinc-500 hover:bg-zinc-900/70'
                    : 'text-zinc-300 hover:bg-zinc-900/70'
              }`}
            >
              {/* Index or done checkmark */}
              <div
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono-num text-xs font-bold ${
                  isActive
                    ? isRestTarget
                      ? 'bg-[#00d4b4] text-black'
                      : 'bg-[#e4ff00] text-black'
                    : isDone
                      ? 'bg-zinc-800/80 text-zinc-500'
                      : 'bg-zinc-900 text-zinc-400'
                }`}
              >
                {isDone ? <Check className="h-3.5 w-3.5" /> : idx + 1}
              </div>

              {/* Exercise titles */}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span
                    className={`truncate text-sm font-bold ${
                      isActive
                        ? 'text-zinc-50'
                        : isDone
                          ? 'text-zinc-500 line-through decoration-zinc-700'
                          : 'text-zinc-200'
                    }`}
                  >
                    {ex.jp}
                  </span>
                </div>
                <div className="mt-0.5 truncate text-xs text-zinc-500">
                  {ex.name}
                </div>
              </div>

              {/* Target muscle */}
              <div className="shrink-0 text-right text-xs text-zinc-500">
                {ex.muscle}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
