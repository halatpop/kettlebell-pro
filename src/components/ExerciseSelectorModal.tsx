import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookmarkPlus,
  Check,
  GripVertical,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  BUILTIN_PRESETS,
  CATEGORY_LABELS,
  Exercise,
  ExerciseCategory,
  Preset,
  arraysEqual,
  computeTotalWorkoutSeconds,
  formatDurationJapanese,
} from '../data/exercises';

interface ExerciseSelectorModalProps {
  open: boolean;
  allExercises: Exercise[];
  selectedIds: string[];
  customPresets: Preset[];
  workSec: number;
  restSec: number;
  setRestSec: number;
  totalSets: number;
  onClose: () => void;
  onApply: (nextIds: string[]) => void;
  onAddCustomExercise: (exercise: Exercise) => void;
  onSaveCustomPreset: (name: string, ids: string[]) => void;
  onDeleteCustomPreset: (presetId: string) => void;
}

export function ExerciseSelectorModal({
  open,
  allExercises,
  selectedIds,
  customPresets,
  workSec,
  restSec,
  setRestSec,
  totalSets,
  onClose,
  onApply,
  onAddCustomExercise,
  onSaveCustomPreset,
  onDeleteCustomPreset,
}: ExerciseSelectorModalProps) {
  const [tmpIds, setTmpIds] = useState<string[]>(selectedIds);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ExerciseCategory>('all');
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  // Custom preset save UI
  const [showSavePreset, setShowSavePreset] = useState(false);
  const [presetNameInput, setPresetNameInput] = useState('');

  // Custom exercise form UI
  const [showAddCustom, setShowAddCustom] = useState(false);
  const [customJp, setCustomJp] = useState('');
  const [customEn, setCustomEn] = useState('');
  const [customMuscle, setCustomMuscle] = useState('');
  const [customCategory, setCustomCategory] = useState<ExerciseCategory>('full');

  useEffect(() => {
    if (open) {
      setTmpIds([...selectedIds]);
      setSearchQuery('');
      setCategoryFilter('all');
      setShowSavePreset(false);
      setShowAddCustom(false);
    }
  }, [open, selectedIds]);

  const exerciseMap = useMemo(() => {
    const map = new Map<string, Exercise>();
    allExercises.forEach((ex) => map.set(ex.id, ex));
    return map;
  }, [allExercises]);

  const allPresets = useMemo(
    () => [...customPresets, ...BUILTIN_PRESETS],
    [customPresets]
  );

  const selectedExercises = useMemo(
    () => tmpIds.map((id) => exerciseMap.get(id)).filter((e): e is Exercise => Boolean(e)),
    [tmpIds, exerciseMap]
  );

  const unselectedExercises = useMemo(() => {
    const selectedSet = new Set(tmpIds);
    const q = searchQuery.trim().toLowerCase();
    return allExercises.filter((ex) => {
      if (selectedSet.has(ex.id)) return false;
      if (categoryFilter !== 'all' && ex.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        ex.jp.toLowerCase().includes(q) ||
        ex.name.toLowerCase().includes(q) ||
        ex.muscle.toLowerCase().includes(q) ||
        ex.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [allExercises, tmpIds, searchQuery, categoryFilter]);

  if (!open) return null;

  const estimatedSec = computeTotalWorkoutSeconds(
    tmpIds.length,
    workSec,
    restSec,
    totalSets,
    setRestSec
  );

  const toggleExercise = (id: string) => {
    setTmpIds((prev) => {
      const idx = prev.indexOf(id);
      if (idx >= 0) {
        if (prev.length <= 1) return prev;
        return prev.filter((item) => item !== id);
      }
      return [...prev, id];
    });
  };

  const moveItem = (index: number, delta: -1 | 1) => {
    setTmpIds((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
  };

  const applyPreset = (preset: Preset) => {
    if (preset.id === 'all') {
      setTmpIds(allExercises.map((e) => e.id));
    } else {
      const valid = preset.exerciseIds.filter((id) => exerciseMap.has(id));
      if (valid.length > 0) setTmpIds(valid);
    }
  };

  const handleSavePreset = () => {
    const trimmed = presetNameInput.trim();
    if (!trimmed || tmpIds.length === 0) return;
    onSaveCustomPreset(trimmed, tmpIds);
    setPresetNameInput('');
    setShowSavePreset(false);
  };

  const handleCreateCustomExercise = () => {
    const jp = customJp.trim();
    if (!jp) return;
    const id = `custom_${Date.now()}`;
    const newEx: Exercise = {
      id,
      jp,
      name: customEn.trim() || jp,
      muscle: customMuscle.trim() || '全身',
      tags: ['カスタム'],
      focus: '',
      category: customCategory,
      isCustom: true,
    };
    onAddCustomExercise(newEx);
    setTmpIds((prev) => [...prev, id]);
    setCustomJp('');
    setCustomEn('');
    setCustomMuscle('');
    setShowAddCustom(false);
  };

  const handleDropReorder = (toIndex: number) => {
    if (dragIndex === null || dragIndex === toIndex) {
      setDragIndex(null);
      setDragOverIndex(null);
      return;
    }
    setTmpIds((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(dragIndex, 1);
      copy.splice(toIndex, 0, moved);
      return copy;
    });
    setDragIndex(null);
    setDragOverIndex(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#09090b] sm:items-center sm:justify-center sm:bg-black/80 sm:p-4 sm:backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="種目を選択・並び替え"
    >
      <div className="flex h-full w-full flex-col bg-[#0e0e12] sm:h-[90dvh] sm:max-w-2xl sm:overflow-hidden sm:rounded-3xl sm:border sm:border-zinc-800">
        {/* Top bar */}
        <div className="flex shrink-0 items-center justify-between border-b border-zinc-800/80 px-4 py-3.5 sm:px-5">
          <div>
            <h2 className="text-base font-bold tracking-wide text-zinc-50">
              種目の選択・並び替え
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400 tabular-nums">
              選択中 <strong className="text-[#e4ff00]">{tmpIds.length}種目</strong> · 推定{' '}
              <strong className="text-zinc-200">{formatDurationJapanese(estimatedSec)}</strong>
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowSavePreset((v) => !v)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-zinc-700/80 bg-zinc-900 px-3 text-xs font-semibold text-zinc-200 whitespace-nowrap transition-colors hover:bg-zinc-800"
            >
              <BookmarkPlus className="h-4 w-4 text-[#e4ff00]" />
              <span>プリセット保存</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="閉じる"
              className="flex h-11 w-11 items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Save custom preset inline drawer */}
        {showSavePreset && (
          <div className="flex shrink-0 items-center gap-2 border-b border-zinc-800 bg-[#14141a] px-4 py-3 sm:px-5">
            <input
              type="text"
              value={presetNameInput}
              onChange={(e) => setPresetNameInput(e.target.value)}
              placeholder="プリセット名（例: サーキットv12）"
              maxLength={32}
              className="min-h-[44px] flex-1 rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-[#e4ff00] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleSavePreset}
              disabled={!presetNameInput.trim()}
              className="min-h-[44px] rounded-xl bg-[#e4ff00] px-4 text-xs font-bold text-black whitespace-nowrap disabled:opacity-40"
            >
              保存
            </button>
          </div>
        )}

        {/* Horizontally scrollable presets bar (fixes mobile overflow bug!) */}
        <div className="shrink-0 border-b border-zinc-800/80 bg-[#111116] px-4 py-3 sm:px-5">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-bold tracking-wider text-zinc-400">
              プリセット
            </span>
            <span className="text-[11px] text-zinc-500">横スクロール可</span>
          </div>
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
            {allPresets.map((preset) => {
              const targetIds =
                preset.id === 'all'
                  ? allExercises.map((e) => e.id)
                  : preset.exerciseIds;
              const isActive = arraysEqual(tmpIds, targetIds);
              return (
                <div key={preset.id} className="inline-flex shrink-0 items-center">
                  <button
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className={`min-h-[40px] rounded-xl px-3.5 text-xs font-bold whitespace-nowrap transition-colors ${
                      isActive
                        ? 'bg-[#e4ff00] text-black'
                        : 'border border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-600 hover:text-zinc-100'
                    } ${preset.isCustom ? 'rounded-r-none border-r-0' : ''}`}
                  >
                    {preset.label}
                  </button>
                  {preset.isCustom && (
                    <button
                      type="button"
                      onClick={() => onDeleteCustomPreset(preset.id)}
                      aria-label={`${preset.label}を削除`}
                      className={`flex min-h-[40px] items-center justify-center rounded-r-xl border px-2 transition-colors ${
                        isActive
                          ? 'border-[#e4ff00] bg-[#d4ec00] text-black'
                          : 'border-zinc-800 bg-zinc-900 text-zinc-500 hover:text-red-400'
                      }`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Scrollable body: Selected (reorderable) + Unselected (searchable & filterable) */}
        <div className="subtle-scroll flex-1 overflow-y-auto px-4 pb-6 sm:px-5">
          {/* Selected Section */}
          <div className="sticky top-0 z-10 flex items-center justify-between bg-[#0e0e12]/95 py-3 backdrop-blur-sm">
            <h3 className="text-xs font-bold tracking-wider text-[#e4ff00]">
              選択中（{selectedExercises.length}）— 順番を変更できます
            </h3>
          </div>

          <div className="space-y-1.5">
            {selectedExercises.map((ex, idx) => (
              <div
                key={`${ex.id}-${idx}`}
                draggable
                onDragStart={() => setDragIndex(idx)}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverIndex(idx);
                }}
                onDrop={() => handleDropReorder(idx)}
                onDragEnd={() => {
                  setDragIndex(null);
                  setDragOverIndex(null);
                }}
                className={`flex min-h-[56px] items-center gap-2 rounded-xl border px-2.5 py-2 transition-colors ${
                  dragOverIndex === idx && dragIndex !== idx
                    ? 'border-[#e4ff00] bg-[#e4ff00]/10'
                    : dragIndex === idx
                      ? 'border-zinc-700 bg-zinc-900/50 opacity-50'
                      : 'border-zinc-800/90 bg-[#14141a]'
                }`}
              >
                {/* Check toggle */}
                <button
                  type="button"
                  onClick={() => toggleExercise(ex.id)}
                  aria-label={`${ex.jp}を選択解除`}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#e4ff00] text-black">
                    <Check className="h-4 w-4 stroke-[3]" />
                  </span>
                </button>

                {/* Order number + Info */}
                <div
                  onClick={() => toggleExercise(ex.id)}
                  className="min-w-0 flex-1 cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono-num text-xs font-bold text-zinc-500">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="truncate text-sm font-bold text-zinc-100">
                      {ex.jp}
                    </span>
                  </div>
                  <div className="mt-0.5 truncate pl-6 text-xs text-zinc-500">
                    {ex.name} · {ex.muscle}
                  </div>
                </div>

                {/* Reliable mobile up/down reorder buttons + desktop drag handle */}
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveItem(idx, -1)}
                    disabled={idx === 0}
                    aria-label="上へ移動"
                    className="flex h-10 w-9 items-center justify-center rounded-lg bg-zinc-900 text-zinc-300 transition-colors hover:bg-zinc-800 disabled:opacity-25"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveItem(idx, 1)}
                    disabled={idx === selectedExercises.length - 1}
                    aria-label="下へ移動"
                    className="flex h-10 w-9 items-center justify-center rounded-lg bg-zinc-900 text-zinc-300 transition-colors hover:bg-zinc-800 disabled:opacity-25"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <span
                    className="hidden h-9 w-7 cursor-grab items-center justify-center text-zinc-600 sm:flex"
                    aria-hidden="true"
                  >
                    <GripVertical className="h-4 w-4" />
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Unselected Catalog Section */}
          <div className="mt-6 border-t border-zinc-800/90 pt-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold tracking-wider text-zinc-400">
                追加できる種目（{unselectedExercises.length}）
              </h3>
              <button
                type="button"
                onClick={() => setShowAddCustom((v) => !v)}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-[#e4ff00] hover:bg-zinc-900"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>カスタム種目を作成</span>
              </button>
            </div>

            {/* Inline custom exercise creator */}
            {showAddCustom && (
              <div className="mt-3 space-y-2.5 rounded-2xl border border-zinc-800 bg-[#14141a] p-3.5">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <input
                    type="text"
                    value={customJp}
                    onChange={(e) => setCustomJp(e.target.value)}
                    placeholder="種目名（日本語・必須）"
                    className="min-h-[44px] rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-[#e4ff00] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={customEn}
                    onChange={(e) => setCustomEn(e.target.value)}
                    placeholder="英語名（任意）"
                    className="min-h-[44px] rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-[#e4ff00] focus:outline-none"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={customMuscle}
                    onChange={(e) => setCustomMuscle(e.target.value)}
                    placeholder="対象部位（例: 肩・体幹）"
                    className="min-h-[44px] flex-1 rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-[#e4ff00] focus:outline-none"
                  />
                  <select
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value as ExerciseCategory)}
                    aria-label="カテゴリ"
                    className="min-h-[44px] rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-sm text-zinc-100 focus:border-[#e4ff00] focus:outline-none"
                  >
                    <option value="full">全身</option>
                    <option value="lower">下半身</option>
                    <option value="upper">上半身</option>
                    <option value="core">体幹</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleCreateCustomExercise}
                    disabled={!customJp.trim()}
                    className="min-h-[44px] rounded-xl bg-[#e4ff00] px-4 text-xs font-bold text-black disabled:opacity-40"
                  >
                    追加
                  </button>
                </div>
              </div>
            )}

            {/* Search & Category Filter */}
            <div className="mt-3 space-y-2.5">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="種目名・部位で検索（例: スクワット, 肩）"
                  className="min-h-[44px] w-full rounded-xl border border-zinc-800 bg-[#14141a] pl-10 pr-4 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-zinc-600 focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {(Object.keys(CATEGORY_LABELS) as ('all' | ExerciseCategory)[]).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`min-h-[38px] shrink-0 rounded-xl px-3.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                      categoryFilter === cat
                        ? 'bg-zinc-100 text-black'
                        : 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
                    }`}
                  >
                    {CATEGORY_LABELS[cat]}
                  </button>
                ))}
              </div>
            </div>

            {/* Unselected rows */}
            <div className="mt-3 divide-y divide-zinc-800/60">
              {unselectedExercises.length === 0 ? (
                <p className="py-8 text-center text-xs text-zinc-500">
                  該当する未選択種目はありません。
                </p>
              ) : (
                unselectedExercises.map((ex) => (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => toggleExercise(ex.id)}
                    className="flex min-h-[56px] w-full items-center gap-3 px-2 py-2.5 text-left transition-colors hover:bg-zinc-900/70"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 border-zinc-700 bg-zinc-950" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-bold text-zinc-200">
                        {ex.jp}
                      </div>
                      <div className="mt-0.5 truncate text-xs text-zinc-500">
                        {ex.name}
                      </div>
                    </div>
                    <span className="shrink-0 text-xs text-zinc-500">{ex.muscle}</span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Sticky footer */}
        <div className="shrink-0 border-t border-zinc-800/80 bg-[#111116] px-4 py-3.5 sm:px-5">
          <button
            type="button"
            disabled={tmpIds.length === 0}
            onClick={() => {
              onApply(tmpIds);
              onClose();
            }}
            className="min-h-[50px] w-full rounded-2xl bg-[#e4ff00] text-sm font-bold text-black transition-transform active:scale-[0.98] disabled:bg-zinc-800 disabled:text-zinc-500"
          >
            この {tmpIds.length} 種目で開始する
          </button>
        </div>
      </div>
    </div>
  );
}
