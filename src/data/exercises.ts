export type ExerciseCategory = 'full' | 'lower' | 'upper' | 'core';

export interface Exercise {
  id: string;
  name: string;
  jp: string;
  muscle: string;
  tags: string[];
  focus: 'primary' | '';
  category: ExerciseCategory;
  isCustom?: boolean;
}

export interface Preset {
  id: string;
  label: string;
  description: string;
  exerciseIds: string[];
  isCustom?: boolean;
}

export type SoundMode = 'beep' | 'voice' | 'mute';

export interface WorkoutSettings {
  activeExIds: string[];
  workSec: number;
  restSec: number;
  setRestSec: number; // 0 means same as restSec
  totalSets: number;
  countdownSec: number;
  soundMode: SoundMode;
  targetMinutes: number | null;
}

export interface WorkoutHistoryEntry {
  id: string;
  completedAt: string;
  presetName: string;
  totalSeconds: number;
  workSec: number;
  restSec: number;
  totalSets: number;
  exerciseCount: number;
  totalWorkPhases: number;
}

export const CATEGORY_LABELS: Record<'all' | ExerciseCategory, string> = {
  all: 'すべて',
  full: '全身',
  lower: '下半身',
  upper: '上半身',
  core: '体幹',
};

export const ALL_EXERCISES: Exercise[] = [
  { id: 'american_swing', name: 'American Swing', jp: 'アメリカンスイング', muscle: '臀部・ハム・肩', tags: ['全身パワー', '有酸素'], focus: 'primary', category: 'full' },
  { id: 'russian_swing', name: 'Russian Swing', jp: 'ロシアンスイング', muscle: '臀部・ハム・背中', tags: ['全身パワー', '有酸素'], focus: 'primary', category: 'full' },
  { id: 'onehand_swing_r', name: 'One-hand Swing (R)', jp: 'ワンハンドスイング（右）', muscle: '臀部・ハム・背中', tags: ['全身パワー', '片側'], focus: '', category: 'full' },
  { id: 'onehand_swing_l', name: 'One-hand Swing (L)', jp: 'ワンハンドスイング（左）', muscle: '臀部・ハム・背中', tags: ['全身パワー', '片側'], focus: '', category: 'full' },
  { id: 'clean_r', name: 'Clean (R)', jp: 'クリーン（右）', muscle: '臀部・ハム・肩・体幹', tags: ['全身パワー', '爆発力'], focus: '', category: 'full' },
  { id: 'clean_l', name: 'Clean (L)', jp: 'クリーン（左）', muscle: '臀部・ハム・肩・体幹', tags: ['全身パワー', '爆発力'], focus: '', category: 'full' },
  { id: 'clean_press_r', name: 'Clean & Press (R)', jp: 'クリーン＆プレス（右）', muscle: '肩・胸・体幹', tags: ['押す', '体幹安定'], focus: 'primary', category: 'full' },
  { id: 'clean_press_l', name: 'Clean & Press (L)', jp: 'クリーン＆プレス（左）', muscle: '肩・胸・体幹', tags: ['押す', '体幹安定'], focus: '', category: 'full' },
  { id: 'goblet_squat', name: 'Goblet Squat', jp: 'ゴブレットスクワット', muscle: '大腿四頭筋・臀部', tags: ['脚', '体幹'], focus: 'primary', category: 'lower' },
  { id: 'calf_raise', name: 'Calf Raise', jp: 'カーフレイズ', muscle: '腓腹筋・ヒラメ筋', tags: ['脚', '足首'], focus: '', category: 'lower' },
  { id: 'core_sweep', name: 'Core Sweep', jp: 'コアスイープ', muscle: '体幹', tags: ['体幹'], focus: '', category: 'core' },
  { id: 'row_r', name: 'Bent-over Row (R)', jp: 'ベントオーバーロウ（右）', muscle: '広背筋・菱形筋', tags: ['引く', '姿勢改善'], focus: '', category: 'upper' },
  { id: 'row_l', name: 'Bent-over Row (L)', jp: 'ベントオーバーロウ（左）', muscle: '広背筋・菱形筋', tags: ['引く', '姿勢改善'], focus: '', category: 'upper' },
  { id: 'rdl', name: 'Romanian Deadlift', jp: 'ルーマニアンDL', muscle: 'ハムストリングス・臀部', tags: ['後面連鎖', '脚持久力'], focus: 'primary', category: 'lower' },
  { id: 'deadlift', name: 'Deadlift', jp: 'デッドリフト', muscle: 'ハムストリングス・臀部・背中', tags: ['後面連鎖', '全身'], focus: 'primary', category: 'lower' },
  { id: 'sl_rdl_r', name: 'Single-leg RDL (R)', jp: 'シングルレッグRDL（右）', muscle: 'ハムストリングス・臀部', tags: ['後面連鎖', '片側安定'], focus: '', category: 'lower' },
  { id: 'sl_rdl_l', name: 'Single-leg RDL (L)', jp: 'シングルレッグRDL（左）', muscle: 'ハムストリングス・臀部', tags: ['後面連鎖', '片側安定'], focus: '', category: 'lower' },
  { id: 'suitcase_r', name: 'Suitcase Carry (R)', jp: 'スーツケースキャリー（右）', muscle: '体幹・腰方形筋', tags: ['体幹', '片側安定'], focus: '', category: 'core' },
  { id: 'suitcase_l', name: 'Suitcase Carry (L)', jp: 'スーツケースキャリー（左）', muscle: '体幹・腰方形筋', tags: ['体幹', '片側安定'], focus: '', category: 'core' },
  { id: 'halo_r', name: 'Halo (R)', jp: 'ハロー（右回り）', muscle: '肩・胸・体幹', tags: ['可動域', '腕振り改善'], focus: '', category: 'upper' },
  { id: 'halo_l', name: 'Halo (L)', jp: 'ハロー（左回り）', muscle: '肩・胸・体幹', tags: ['可動域', '腕振り改善'], focus: '', category: 'upper' },
  { id: 'high_pull_r', name: 'High Pull (R)', jp: 'ハイプル（右）', muscle: '肩・僧帽筋・上背', tags: ['引く', '爆発力'], focus: 'primary', category: 'upper' },
  { id: 'high_pull_l', name: 'High Pull (L)', jp: 'ハイプル（左）', muscle: '肩・僧帽筋・上背', tags: ['引く', '爆発力'], focus: '', category: 'upper' },
  { id: 'french_press', name: 'French Press', jp: 'フレンチプレス', muscle: '上腕三頭筋', tags: ['押す', '三頭'], focus: '', category: 'upper' },
  { id: 'upright_row', name: 'Upright Row', jp: 'アップライトロウ', muscle: '三角筋・僧帽筋', tags: ['肩', '引く'], focus: 'primary', category: 'upper' },
  { id: 'split_squat_r', name: 'Split Squat (R)', jp: 'スプリットスクワット（右）', muscle: '大腿四頭筋・臀部', tags: ['脚', '片側安定'], focus: '', category: 'lower' },
  { id: 'split_squat_l', name: 'Split Squat (L)', jp: 'スプリットスクワット（左）', muscle: '大腿四頭筋・臀部', tags: ['脚', '片側安定'], focus: '', category: 'lower' },
  { id: 'bent_press_r', name: 'Bent Press (R)', jp: 'ベントプレス（右）', muscle: '肩・体幹・脚', tags: ['全身連動', '押す'], focus: '', category: 'full' },
  { id: 'bent_press_l', name: 'Bent Press (L)', jp: 'ベントプレス（左）', muscle: '肩・体幹・脚', tags: ['全身連動', '押す'], focus: '', category: 'full' },
  { id: 'snatch_r', name: 'Snatch (R)', jp: 'スナッチ（右）', muscle: '全身', tags: ['全身パワー', '爆発力'], focus: 'primary', category: 'full' },
  { id: 'snatch_l', name: 'Snatch (L)', jp: 'スナッチ（左）', muscle: '全身', tags: ['全身パワー', '爆発力'], focus: '', category: 'full' },
  { id: 'bottoms_up_r', name: 'Bottoms-up Press (R)', jp: 'ボトムアッププレス（右）', muscle: '肩・体幹', tags: ['押す', '安定'], focus: '', category: 'upper' },
  { id: 'bottoms_up_l', name: 'Bottoms-up Press (L)', jp: 'ボトムアッププレス（左）', muscle: '肩・体幹', tags: ['押す', '安定'], focus: '', category: 'upper' },
  { id: 'tgu_r', name: 'Turkish Get-up (R)', jp: 'ターキッシュゲットアップ（右）', muscle: '全身・体幹', tags: ['全身連動', '安定'], focus: 'primary', category: 'full' },
  { id: 'tgu_l', name: 'Turkish Get-up (L)', jp: 'ターキッシュゲットアップ（左）', muscle: '全身・体幹', tags: ['全身連動', '安定'], focus: '', category: 'full' },
  { id: 'shoulder_press_r', name: 'Shoulder Press (R)', jp: 'ショルダープレス（右）', muscle: '三角筋・上腕三頭筋', tags: ['押す', '肩'], focus: '', category: 'upper' },
  { id: 'shoulder_press_l', name: 'Shoulder Press (L)', jp: 'ショルダープレス（左）', muscle: '三角筋・上腕三頭筋', tags: ['押す', '肩'], focus: '', category: 'upper' },
  { id: 'front_raise', name: 'Front Raise', jp: 'フロントレイズ', muscle: '三角筋前部', tags: ['肩', '前部'], focus: '', category: 'upper' },
  { id: 'arm_curl', name: 'Arm Curl', jp: 'アームカール', muscle: '上腕二頭筋', tags: ['引く', '二頭'], focus: '', category: 'upper' },
  { id: 'hip_thrust', name: 'Hip Thrust', jp: 'ヒップスラスト', muscle: '臀部・ハムストリングス', tags: ['臀部', '後面連鎖'], focus: 'primary', category: 'lower' },
  { id: 'cossack_squat_r', name: 'Cossack Squat (R)', jp: 'コサックスクワット（右）', muscle: '内転筋・股関節・大腿四頭筋', tags: ['脚', '可動域'], focus: '', category: 'lower' },
  { id: 'cossack_squat_l', name: 'Cossack Squat (L)', jp: 'コサックスクワット（左）', muscle: '内転筋・股関節・大腿四頭筋', tags: ['脚', '可動域'], focus: '', category: 'lower' },
  { id: 'uppercut_r', name: 'Kettlebell Uppercut (R)', jp: 'ケトルベル・アッパーカット（右）', muscle: '肩・体幹・腕', tags: ['回転', '爆発力'], focus: '', category: 'core' },
  { id: 'uppercut_l', name: 'Kettlebell Uppercut (L)', jp: 'ケトルベル・アッパーカット（左）', muscle: '肩・体幹・腕', tags: ['回転', '爆発力'], focus: '', category: 'core' },
  { id: 'windmill_r', name: 'Windmill (R)', jp: 'ウィンドミル（右）', muscle: '体幹・肩・ハム', tags: ['体幹', '可動域'], focus: '', category: 'core' },
  { id: 'windmill_l', name: 'Windmill (L)', jp: 'ウィンドミル（左）', muscle: '体幹・肩・ハム', tags: ['体幹', '可動域'], focus: '', category: 'core' },
  { id: 'pullover', name: 'Pullover', jp: 'プルオーバー', muscle: '広背筋・胸・上腕三頭筋', tags: ['引く', '可動域'], focus: '', category: 'upper' },
  { id: 'helicopter_r', name: 'Helicopter (R)', jp: 'ヘリコプター（右）', muscle: '体幹・肩・臀部', tags: ['回転', '体幹'], focus: '', category: 'core' },
  { id: 'helicopter_l', name: 'Helicopter (L)', jp: 'ヘリコプター（左）', muscle: '体幹・肩・臀部', tags: ['回転', '体幹'], focus: '', category: 'core' },
];

export const BUILTIN_PRESETS: Preset[] = [
  {
    id: 'v11',
    label: 'サーキットv11',
    description: '最新20枠構成',
    exerciseIds: [
      'deadlift',
      'helicopter_l',
      'helicopter_r',
      'arm_curl',
      'split_squat_l',
      'split_squat_r',
      'clean_press_l',
      'clean_press_r',
      'halo_l',
      'halo_r',
      'russian_swing',
      'pullover',
      'goblet_squat',
      'row_l',
      'row_r',
      'core_sweep',
      'upright_row',
      'suitcase_l',
      'suitcase_r',
      'hip_thrust',
    ],
  },
  {
    id: 'full',
    label: '全身版',
    description: '基本の全身8種目',
    exerciseIds: [
      'onehand_swing_r', 'onehand_swing_l', 'goblet_squat', 'clean_r',
      'clean_l', 'deadlift', 'split_squat_r', 'split_squat_l',
    ],
  },
  {
    id: 'upper',
    label: '上半身版',
    description: '上半身集中10種目',
    exerciseIds: [
      'row_r', 'row_l', 'high_pull_r', 'high_pull_l', 'shoulder_press_r',
      'shoulder_press_l', 'halo_r', 'halo_l', 'suitcase_r', 'suitcase_l',
    ],
  },
  {
    id: 'all',
    label: '全種目',
    description: 'マスター登録済みの全49種目',
    exerciseIds: ALL_EXERCISES.map((e) => e.id),
  },
];

export const DEFAULT_SETTINGS: WorkoutSettings = {
  activeExIds: [...BUILTIN_PRESETS[0].exerciseIds],
  workSec: 40,
  restSec: 30,
  setRestSec: 0,
  totalSets: 3,
  countdownSec: 10,
  soundMode: 'beep',
  targetMinutes: null,
};

export function arraysEqual(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((v, i) => v === b[i]);
}

export function computeTotalWorkoutSeconds(
  exerciseCount: number,
  workSec: number,
  restSec: number,
  totalSets: number,
  setRestSec = 0
): number {
  if (exerciseCount <= 0 || totalSets <= 0) return 0;
  const totalWorkPhases = exerciseCount * totalSets;
  const betweenSetCount = Math.max(0, totalSets - 1);
  const normalRestCount = Math.max(0, totalWorkPhases - 1 - betweenSetCount);
  const actualSetRest = setRestSec > 0 ? setRestSec : restSec;
  return totalWorkPhases * workSec + normalRestCount * restSec + betweenSetCount * actualSetRest;
}

export function formatTimerDisplay(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export function formatDurationJapanese(totalSec: number): string {
  const safe = Math.max(0, Math.round(totalSec));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  if (h > 0) {
    return `${h}時間${m}分${s > 0 ? `${s}秒` : ''}`;
  }
  if (m > 0) {
    return `${m}分${s > 0 ? `${s}秒` : ''}`;
  }
  return `${s}秒`;
}
