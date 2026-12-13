import { Calendar, Trash2, X } from 'lucide-react';
import {
  WorkoutHistoryEntry,
  formatDurationJapanese,
  formatTimerDisplay,
} from '../data/exercises';

interface HistoryModalProps {
  open: boolean;
  history: WorkoutHistoryEntry[];
  onClose: () => void;
  onDeleteEntry: (id: string) => void;
}

export function HistoryModal({
  open,
  history,
  onClose,
  onDeleteEntry,
}: HistoryModalProps) {
  if (!open) return null;

  const totalSessions = history.length;
  const totalSecondsAll = history.reduce((sum, item) => sum + item.totalSeconds, 0);
  const totalPhasesAll = history.reduce((sum, item) => sum + item.totalWorkPhases, 0);

  const formatDate = (iso: string) => {
    try {
      const d = new Date(iso);
      return new Intl.DateTimeFormat('ja-JP', {
        month: 'numeric',
        day: 'numeric',
        weekday: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }).format(d);
    } catch {
      return iso;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="トレーニング履歴"
    >
      <div className="flex max-h-[88dvh] w-full max-w-lg flex-col rounded-t-3xl border border-zinc-800 bg-[#141418] sm:rounded-3xl">
        <div className="mx-auto mt-3 h-1.5 w-10 rounded-full bg-zinc-700 sm:hidden" />

        <div className="flex items-center justify-between border-b border-zinc-800/80 px-5 py-4">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-[#e4ff00]" />
            <h2 className="text-base font-bold text-zinc-50">トレーニング履歴</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="閉じる"
            className="flex h-11 w-11 items-center justify-center rounded-xl text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Summary KPIs */}
        <div className="grid grid-cols-3 gap-2 border-b border-zinc-800/80 bg-[#101014] px-5 py-4 text-center">
          <div>
            <div className="font-display text-2xl font-bold tabular-nums text-[#e4ff00]">
              {totalSessions}
            </div>
            <div className="text-[11px] text-zinc-400">実施回数</div>
          </div>
          <div className="border-x border-zinc-800">
            <div className="font-display text-2xl font-bold tabular-nums text-zinc-100">
              {formatDurationJapanese(totalSecondsAll)}
            </div>
            <div className="text-[11px] text-zinc-400">累計時間</div>
          </div>
          <div>
            <div className="font-display text-2xl font-bold tabular-nums text-zinc-100">
              {totalPhasesAll}
            </div>
            <div className="text-[11px] text-zinc-400">累計種目</div>
          </div>
        </div>

        {/* History list */}
        <div className="subtle-scroll flex-1 overflow-y-auto px-5 py-3">
          {history.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-medium text-zinc-400">
                まだ完了したトレーニング履歴がありません
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                ワークアウトを最後まで完了すると自動的に記録されます。
              </p>
            </div>
          ) : (
            <div className="divide-y divide-zinc-800/70">
              {history.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between gap-3 py-3.5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-zinc-400">
                      <span>{formatDate(entry.completedAt)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate font-semibold text-zinc-200">
                        {entry.presetName}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-zinc-500 tabular-nums">
                      <span className="font-mono-num text-zinc-200">
                        {formatTimerDisplay(entry.totalSeconds)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {entry.workSec}s / {entry.restSec}s
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {entry.exerciseCount}種目 × {entry.totalSets}セット
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteEntry(entry.id)}
                    aria-label="この履歴を削除"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-zinc-500 transition-colors hover:bg-zinc-800 hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
