/**
 * 節の画面が使うデータ。
 *
 * 課題の期待値（expect）はビルド時に模範解答を走らせて作る（20-platform.md 第4.2節）。
 * 生成物は src/generated/lesson-data.json。模範解答そのものはブラウザに渡さない。
 *
 * 節のページは、自分の節の分だけを <script type="application/json" id="kit-lesson-data">
 * に入れて出す。島（<Run> や <Exercise>）はそこから読む。
 */

export type Test =
  | { kind: 'stdout'; stdin?: string; expect: string }
  | { kind: 'call'; fn: string; args: unknown[]; expect: unknown }
  /** 打った文字列そのものを見る（第0章だけ。第11.4節） */
  | { kind: 'text'; expect: string }
  /** 選んだ番号を見る。1から数える（第0章だけ。第11.4節） */
  | { kind: 'choice'; correct: number }
  /** 数の枠（kind="fill"）。枠ごとの正解（数か文字）と、小数の許し（第27.1節） */
  | { kind: 'fill'; answers: (number | string)[]; tol: number }
  /** 式の組み立て（kind="formula"）。正解の式と、式の中の名前ごとの乱数の作り方（第27.2節） */
  | { kind: 'formula'; answer: string; vars: Record<string, unknown> };

/**
 * 課題の型（20-platform.md 第4.1節、第11.4節）。
 * type と choose は第0章だけで使う。Python を動かさない。
 */
export type ExerciseKind = 'trace' | 'modify' | 'build' | 'type' | 'choose' | 'fill' | 'formula';

/** Python を動かさない型か。true なら Pyodide も CodeMirror も使わない */
export function isDirectKind(kind: ExerciseKind): boolean {
  return kind === 'type' || kind === 'choose';
}

/**
 * 数の枠と式の組み立て（20-platform.md 第27章）。コード欄を出さない。
 * fill は Python を動かさない。formula は採点のときだけ内部で Pyodide の numpy を使う（学習者には見せない）
 */
export function isFormKind(kind: ExerciseKind): boolean {
  return kind === 'fill' || kind === 'formula';
}

export type ExerciseData = {
  id: string;
  kind: ExerciseKind;
  tests: Test[];
  /** 段階的に出すヒント。0〜3個 */
  hints: string[];
  /** 問題文で禁じた書き方。提出コードの文字列検査に使う（第4.4節） */
  forbid: string[];
  /**
   * コピーと貼り付けを使って解く課題か（第11.7節）。kind="type" にだけ付く。
   * 入力欄で貼り付けが起きていなければ通さない。貼り付けの中身は見ない。
   */
  requirePaste?: boolean;
  /**
   * データの行の差し替え（第4.4節）。付いている課題にだけ載る。
   * 提出したコードに from がそのまま無ければ通さない（line は starter の中で from がある行。1始まり）。
   * 通ったあと、from → to に差し替えてもう一度動かし、varyExpects と比べる。
   */
  vary?: { from: string; to: string; line: number }[];
  /** tests と同じ並び。差し替えた模範解答が各テストで出したもの（stdout は出力、call は戻り値） */
  varyExpects?: unknown[];
};

export type LessonData = {
  lessonId: string;
  title: string;
  exerciseIds: string[];
  exercises: Record<string, ExerciseData>;
  /** 節に添えたファイルの名前（frontmatter の files。design/spec/57-lesson-files.md）。無い節には付かない */
  files?: string[];
};

export const LESSON_DATA_ELEMENT_ID = 'kit-lesson-data';

let cached: LessonData | null = null;

export function getLessonData(): LessonData | null {
  if (cached) return cached;
  if (typeof document === 'undefined') return null;
  const el = document.getElementById(LESSON_DATA_ELEMENT_ID);
  if (!el?.textContent) return null;
  try {
    cached = JSON.parse(el.textContent) as LessonData;
    return cached;
  } catch {
    return null;
  }
}

export function getExerciseData(id: string): ExerciseData | null {
  return getLessonData()?.exercises[id] ?? null;
}
