import { Exercise } from '../data/exercises';

interface CurrentExerciseCardProps {
  phase: 'work' | 'rest' | 'set_rest';
  currentExercise: Exercise;
  nextExercise: Exercise | null;
  currentIndex: number;
  totalExercises: number;
  currentSet: number;
  totalSets: number;
  isFinalExerciseOfWorkout: boolean;
}

export function CurrentExerciseCard({
  phase,
  currentExercise,
  nextExercise,
  currentIndex,
  totalExercises,
  currentSet,
  totalSets,
  isFinalExerciseOfWorkout,
}: CurrentExerciseCardProps) {
  const isWork = phase === 'work';
  const displayEx = isWork ? currentExercise : (nextExercise ?? currentExercise);
  const displayIndex = isWork
    ? currentIndex + 1
    : ((currentIndex + 1) % totalExercises) + 1;

  const isNextSetPreview = !isWork && currentIndex === totalExercises - 1 && currentSet < totalSets;

  return (
    <section
      aria-label={isWork ? '現在のエクササイズ' : '次のエクササイズ'}
      className={`rounded-2xl border p-5 transition-colors duration-200 ${
        isWork
          ? 'border-zinc-800 bg-[#141418]'
          : 'border-[#00d4b4]/30 bg-[#101918]'
      }`}
    >
      {/* Top kicker line — clean unboxed typography */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-zinc-400">
          <span className={isWork ? 'text-[#e4ff00]' : 'text-[#00d4b4]'}>
            {isWork
              ? '現在の種目'
              : isNextSetPreview
                ? `次のセット (${currentSet + 1}/${totalSets}) 最初の種目`
                : '次の種目 — 準備'}
          </span>
        </div>
        <span className="font-mono-num text-sm font-bold text-zinc-400">
          {String(displayIndex).padStart(2, '0')} / {String(totalExercises).padStart(2, '0')}
        </span>
      </div>

      {/* Primary Exercise Name — Japanese primary for instant glanceability mid-set */}
      <h1 className="mt-2 text-2xl font-bold leading-tight tracking-tight text-zinc-50 sm:text-3xl">
        {displayEx.jp}
      </h1>
      <p className="mt-0.5 font-display text-lg tracking-wider text-zinc-400">
        {displayEx.name}
      </p>

      {/* Unboxed metadata row with typographic separators (zero pill clutter) */}
      <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-400">
        <span className="font-medium text-zinc-200">{displayEx.muscle}</span>
        {displayEx.tags.map((tag) => (
          <span key={tag} className="inline-flex items-center gap-2">
            <span className="text-zinc-600" aria-hidden="true">
              ·
            </span>
            <span>{tag}</span>
          </span>
        ))}
      </div>

      {/* Up Next preview strip during WORK so user knows what comes immediately after */}
      {isWork && (
        <div className="mt-4 flex items-center justify-between gap-3 border-t border-zinc-800/90 pt-3 text-xs">
          <span className="shrink-0 font-medium text-zinc-500">NEXT</span>
          {isFinalExerciseOfWorkout ? (
            <span className="truncate font-semibold text-[#e4ff00]">
              最終種目 — フィニッシュまであと少し
            </span>
          ) : (
            <span className="truncate font-medium text-zinc-300">
              {nextExercise ? `${nextExercise.jp}` : ''}
              {currentIndex === totalExercises - 1 && currentSet < totalSets
                ? `（セット${currentSet + 1}）`
                : ''}
            </span>
          )}
        </div>
      )}
    </section>
  );
}
