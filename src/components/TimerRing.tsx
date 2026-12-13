import { formatTimerDisplay } from '../data/exercises';

interface TimerRingProps {
  phase: 'work' | 'rest' | 'set_rest';
  remainingMs: number;
  totalPhaseSec: number;
  isRunning: boolean;
  isPaused: boolean;
  totalRemainingSec: number;
}

const RADIUS = 108;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function TimerRing({
  phase,
  remainingMs,
  totalPhaseSec,
  isRunning,
  isPaused,
  totalRemainingSec,
}: TimerRingProps) {
  const safeTotalMs = Math.max(1, totalPhaseSec * 1000);
  const clampedMs = Math.max(0, Math.min(safeTotalMs, remainingMs));
  const displaySec = Math.ceil(clampedMs / 1000);
  const progress = clampedMs / safeTotalMs;
  const dashOffset = CIRCUMFERENCE * (1 - progress);

  const isWork = phase === 'work';
  const isSetRest = phase === 'set_rest';
  const isFinalSeconds = isRunning && displaySec <= 3 && displaySec > 0;

  const accentStroke = isWork
    ? isFinalSeconds
      ? '#ff5a1f'
      : '#e4ff00'
    : isSetRest
      ? '#38bdf8'
      : '#00d4b4';

  const phaseText = isWork
    ? 'トレーニング'
    : isSetRest
      ? 'セット間休憩'
      : 'インターバル';

  const phaseEng = isWork ? 'WORK' : isSetRest ? 'SET REST' : 'REST';

  const phaseColorClass = isWork
    ? isFinalSeconds
      ? 'text-[#ff5a1f]'
      : 'text-[#e4ff00]'
    : isSetRest
      ? 'text-[#38bdf8]'
      : 'text-[#00d4b4]';

  return (
    <div className="flex flex-col items-center">
      {/* Phase label — color + explicit text, zero pill clutter */}
      <div className="mb-3 flex items-center gap-2.5 text-sm font-bold tracking-wider">
        <span className={`font-display text-xl tracking-[0.18em] ${phaseColorClass}`}>
          {phaseEng}
        </span>
        <span className="text-zinc-600" aria-hidden="true">
          ·
        </span>
        <span className="text-zinc-300">{phaseText}</span>
        {isPaused && (
          <>
            <span className="text-zinc-600" aria-hidden="true">
              ·
            </span>
            <span className="text-amber-400">一時停止中</span>
          </>
        )}
      </div>

      {/* Precision SVG Ring */}
      <div className="relative flex h-[248px] w-[248px] items-center justify-center sm:h-[276px] sm:w-[276px]">
        {/* Subtle phase ambient radial glow */}
        <div
          className="pointer-events-none absolute inset-4 rounded-full opacity-20 blur-2xl transition-colors duration-300"
          style={{
            background: `radial-gradient(circle, ${accentStroke} 0%, transparent 70%)`,
          }}
        />

        <svg
          className="h-full w-full -rotate-90"
          viewBox="0 0 248 248"
          role="img"
          aria-label={`${phaseText} 残り ${formatTimerDisplay(displaySec)}`}
        >
          {/* Background track */}
          <circle
            cx="124"
            cy="124"
            r={RADIUS}
            fill="none"
            stroke="#222228"
            strokeWidth="12"
          />
          {/* Progress arc — driven continuously by timestamp interpolation */}
          <circle
            cx="124"
            cy="124"
            r={RADIUS}
            fill="none"
            stroke={accentStroke}
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={dashOffset}
            style={{ transition: 'stroke 200ms ease' }}
          />
        </svg>

        {/* Center Digits */}
        <div className="absolute inset-0 flex flex-col items-center justify-center select-none">
          <div
            className={`font-display tabular-nums leading-none tracking-tight transition-transform duration-150 ${
              isFinalSeconds ? 'scale-105 text-[#ff5a1f]' : 'text-zinc-50'
            }`}
            style={{ fontSize: 'clamp(4.75rem, 17vw, 6.25rem)' }}
          >
            {formatTimerDisplay(displaySec)}
          </div>
          <div className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-zinc-400 tabular-nums">
            <span>全体残り</span>
            <span className="font-mono-num text-zinc-200">
              {formatTimerDisplay(totalRemainingSec)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
