/**
 * 演習の採点（20-platform.md 第4.3節・第4.4節）。
 *
 * 応答の順序（第4.3節。2026-09-27に「よくある間違い」を廃止してからは1段階になった。
 * design/DECISIONS.md）:
 *   1. 実行時にエラーが出た → エラーの型ごとの一般的な説明を出す
 *   2. エラーは出ないが結果が違う → 最初に落ちたテストの入力・期待した値・実際の値を並べる
 *
 * 単なる「不正解」だけを返してはいけない（00-overview.md 第3.3節）。
 */
import type { ExerciseData, Test } from './data';
import { isDirectKind } from './data';
import { execPython } from './runtime/runner';
import type { ExecResult } from './runtime/types';
import { INPUT_EMPTY_MESSAGE, TIMEOUT_MESSAGE } from './runtime/types';
import { fillSlotCorrect, formulaProgram, formulaVerdict } from './exercise-forms.mjs';

/** 採点の応答。画面はこれを見て描く */
export type Feedback =
  | { kind: 'pass' }
  /** 問題文で禁じた書き方を使っている（第4.4節） */
  | { kind: 'forbidden'; word: string }
  /** 書き換えてはいけないデータの行（vary の from）が、提出したコードにそのまま無い。line は starter の中の行（第4.4節） */
  | { kind: 'vary-line'; line: number }
  /** データの行を差し替えてもう一度動かすと、答えが合わない（答えを直接書いている。第4.4節） */
  | { kind: 'vary-miss' }
  | { kind: 'timeout' }
  /** 節に添えたファイルを取れず、動かせなかった（design/spec/57-lesson-files.md 第3.1節）。提出に数えない */
  | { kind: 'files' }
  | { kind: 'input-empty' }
  | { kind: 'no-function'; fn: string }
  /** エラーの型ごとの一般的な説明 */
  | { kind: 'error'; display: string; line: number | null; type: string; advice: string }
  /** エラーは出ないが結果が違う */
  | { kind: 'diff'; input: string; expect: string; actual: string }
  /* --- 第0章だけ（20-platform.md 第11.4節）。Python を動かさない型の応答 --- */
  /** まだ打っていない・選んでいない（fill は枠が全部空、formula は式が空） */
  | { kind: 'no-answer'; mode: 'type' | 'choose' | 'fill' | 'formula' }
  /** 数の枠で、違う枠がある。違う枠の数だけを言う。正解の値は出さない（第27.1節） */
  | { kind: 'fill-miss'; wrong: number; total: number }
  /** 組み立てた式が計算できない（括弧の対応が無い・形が合わない・負の数の log など。第27.2節） */
  | { kind: 'formula-error' }
  /** 組み立てた式は計算できるが、正解の式と値が違う */
  | { kind: 'formula-miss' }
  /** 全角が混ざっている。この章の目的そのものなので専用の応答を持つ（第4.3節の例外） */
  | { kind: 'zenkaku'; hits: ZenkakuHit[] }
  /** 全角ではないが見本と違う。expect は答えそのものなので出さない */
  | { kind: 'text-miss'; actual: string; at: number | null }
  /** 選んだ番号が違う */
  | { kind: 'choice-miss' }
  /** コピーと貼り付けを使う課題なのに、入力欄で貼り付けが起きていない（第11.7節） */
  | { kind: 'no-paste' };

export type GradeResult = {
  passed: boolean;
  feedback: Feedback;
  /** 落ちたテストの番号。0始まり。通ったときは null */
  failedTest: number | null;
  /** 'NameError' など。エラーが出なかったときは null */
  errorType: string | null;
  /** 合格したときだけ持つ。判定に使った各テストの入力と、実際に出た結果 */
  runs?: { input: string; output: string }[];
};

/**
 * エラーの型ごとの一般的な説明（第4.3節 4-2）。
 * 2026-09-27に「よくある間違い」を廃止し、代わりにこの説明をすべてのエラーで出す
 * ようにした（design/DECISIONS.md）。どのメッセージも、まずエラーの名前と一般的な言い方を
 * 添えてから、確かめる箇所を示す（用語は design/spec/10-lesson-and-writing.md 第5.1節に合わせる）。
 */
const ADVICE: Record<string, string> = {
  SyntaxError: 'SyntaxError（構文エラー）: 書き方が Python の決まりに合っていません。かっこの閉じ忘れ、`:` の付け忘れ、全角の記号がないかを見てください。',
  IndentationError: 'IndentationError（インデントのエラー）: インデントの深さが合っていません。同じまとまりの行は、左端をそろえてください。',
  TabError: 'TabError（タブのエラー）: タブと空白が混ざっています。インデントは空白4つにそろえてください。',
  NameError: 'NameError（名前のエラー）: その名前が見つかりません。綴りの違い、大文字と小文字の違い、まだ定義していない行がないかを見てください。',
  TypeError: 'TypeError（型のエラー）: 型が合っていません。文字列と整数をそのまま足していないか、関数に渡す値の数が合っているかを見てください。',
  ValueError: 'ValueError（値のエラー）: 値が受け付けられない形です。int() に数字でない文字列を渡していないかを見てください。',
  ZeroDivisionError: 'ZeroDivisionError（0で割るエラー）: 0で割っています。割る側が0にならないか確かめてください。',
  IndexError: 'IndexError（インデックスのエラー）: インデックスが範囲の外です。並びの長さと、指定したインデックスを見比べてください。',
  KeyError: 'KeyError（キーのエラー）: その名前の項目がありません。書いた名前と、入れたときの名前を見比べてください。',
  AttributeError: 'AttributeError（属性のエラー）: その名前の付いた機能が、その値にはありません。変数に入っている値の型を確かめてください。',
  ModuleNotFoundError: 'ModuleNotFoundError（モジュールが見つからないエラー）: 名前の綴りを確かめてください。この画面で使えるのは Python に最初から入っているものと numpy・pandas・scikit-learn などです。',
  ImportError: 'ImportError（インポートのエラー）: 名前の綴りを確かめてください。この画面で使えるのは Python に最初から入っているものと numpy・pandas・scikit-learn などです。',
  RecursionError: 'RecursionError（再帰のエラー）: 関数が自分を呼び続けています。呼び出しを止める条件を書いてください。',
};

const DEFAULT_ADVICE = 'エラーの1行目に出ている型の名前と、何行目で止まったかを手がかりに、その行を読み直してください。';

/**
 * エラーの型ごとの一般的な説明を引く。<Exercise> の採点（下の fromError）だけでなく、
 * <Run> の実行結果（src/lesson/ui/RunBox.tsx）からも同じ説明を出すために公開する
 * （2026-09-27。design/DECISIONS.md）。
 */
export function adviceFor(type: string): string {
  return ADVICE[type] ?? DEFAULT_ADVICE;
}

/** 出力の比較の緩さ（第4.4節）: 行末の空白と末尾の改行を無視する。 */
export function normalizeOutput(text: string): string {
  return String(text ?? '')
    .split('\n')
    .map((line) => line.replace(/[ \t]+$/, ''))
    .join('\n')
    .replace(/\n+$/, '');
}

/** 数値の比較（第4.4節）: 浮動小数点なら相対誤差 1e-9 まで許す。 */
function numbersEqual(a: number, b: number): boolean {
  if (Number.isInteger(a) && Number.isInteger(b)) return a === b;
  if (a === b) return true;
  const scale = Math.max(Math.abs(a), Math.abs(b));
  return Math.abs(a - b) <= 1e-9 * (scale === 0 ? 1 : scale);
}

export function valuesEqual(a: unknown, b: unknown): boolean {
  if (typeof a === 'number' && typeof b === 'number') return numbersEqual(a, b);
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((x, i) => valuesEqual(x, b[i]));
  }
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const ka = Object.keys(a as object);
    const kb = Object.keys(b as object);
    if (ka.length !== kb.length) return false;
    return ka.every((k) => valuesEqual((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]));
  }
  return a === b;
}

/** 値を画面に出す形にする。Python の見た目に寄せる。 */
export function showValue(value: unknown): string {
  if (value === null || value === undefined) return 'None';
  if (typeof value === 'boolean') return value ? 'True' : 'False';
  if (typeof value === 'string') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(showValue).join(', ')}]`;
  if (typeof value === 'object' && '__repr__' in (value as object)) {
    return String((value as { __repr__: unknown }).__repr__);
  }
  return JSON.stringify(value);
}

/** テストの入力を、画面に出す1行にする。 */
export function showInput(test: Test): string {
  if (test.kind === 'text' || test.kind === 'choice' || test.kind === 'fill' || test.kind === 'formula') return '';
  if (test.kind === 'call') return `${test.fn}(${test.args.map(showValue).join(', ')})`;
  const stdin = test.stdin ?? '';
  if (stdin === '') return '（入力なし）';
  const lines = stdin.split('\n');
  if (lines[lines.length - 1] === '') lines.pop();
  return `入力欄: ${lines.map((l) => (l === '' ? '（空の行）' : l)).join(' / ')}`;
}

/* ============================================================
 * 第0章だけの採点（20-platform.md 第11.4節）。
 * Python を動かさない。打った文字列と選んだ番号を、その場で見るだけ。
 * ============================================================ */

export type ZenkakuHit = {
  /** 混ざっていた全角の文字 */
  char: string;
  /** その半角の相手。空白だけは文字で示せないので null */
  half: string | null;
  /** 何文字目か。1から数える */
  at: number;
};

/**
 * 全角の文字に、半角の相手があれば返す。
 *
 * 拾うのは「半角で打つつもりが全角になったもの」だけである。ひらがなや漢字は
 * 半角の相手を持たないので拾わない（打つ見本に日本語が入ることがあるため）。
 */
function halfOf(ch: string): string | null | undefined {
  const c = ch.codePointAt(0);
  if (c === undefined) return undefined;
  if (c >= 0xff01 && c <= 0xff5e) return String.fromCodePoint(c - 0xfee0); // ！〜～ の全角英数記号
  if (c === 0x3000) return null; // 全角の空白。半角の相手は空白なので文字では示せない
  if (c === 0x201c || c === 0x201d) return '"'; // “ ”
  if (c === 0x2018 || c === 0x2019) return "'"; // ‘ ’
  return undefined;
}

/**
 * 全角が混ざっていないか見る（第11.4節）。
 * expect に元から入っている文字は、書き手が意図して置いたものなので拾わない。
 */
export function findZenkaku(text: string, expect = ''): ZenkakuHit[] {
  const allowed = new Set(Array.from(expect));
  const hits: ZenkakuHit[] = [];
  const seen = new Set<string>();
  Array.from(text).forEach((ch, i) => {
    if (allowed.has(ch)) return;
    const half = halfOf(ch);
    if (half === undefined) return;
    if (seen.has(ch)) return;
    seen.add(ch);
    hits.push({ char: ch, half, at: i + 1 });
  });
  return hits;
}

/** 見本と食い違う最初の位置。1から数える。同じ長さで同じなら null */
function firstDiff(actual: string, expect: string): number | null {
  const a = Array.from(actual);
  const b = Array.from(expect);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (a[i] !== b[i]) return i + 1;
  }
  return null;
}

/**
 * 打った文字列・選んだ番号を、その場で見る（第11.4節）。
 * Pyodide は通らない。同期で答えが出る。
 *
 * pasted は入力欄で貼り付けが起きたかどうか（第11.7節）。起きたかだけを見る。
 * 貼り付けの中身は見ない。
 */
export function gradeDirect(
  answer: string | number | null,
  exercise: ExerciseData,
  pasted = false,
): GradeResult {
  const mode: 'type' | 'choose' = exercise.kind === 'choose' ? 'choose' : 'type';
  /* 手で打っても同じ文字になる課題なので、打った中身より先に見る。
     空のままでも同じ応答でよい（次にやることは同じ「貼り付ける」なので） */
  if (exercise.requirePaste && !pasted) {
    return { passed: false, feedback: { kind: 'no-paste' }, failedTest: null, errorType: null };
  }
  for (let i = 0; i < exercise.tests.length; i++) {
    const test = exercise.tests[i];

    if (test.kind === 'text') {
      // 前後の空白だけ落とす。中の空白は落とさない（打ち間違いそのものなので）
      const typed = String(answer ?? '').trim();
      if (typed === '') return { passed: false, feedback: { kind: 'no-answer', mode }, failedTest: i, errorType: null };
      const expect = test.expect.trim();
      if (typed === expect) continue;
      const hits = findZenkaku(typed, expect);
      if (hits.length > 0) {
        return { passed: false, feedback: { kind: 'zenkaku', hits }, failedTest: i, errorType: null };
      }
      return {
        passed: false,
        feedback: { kind: 'text-miss', actual: typed, at: firstDiff(typed, expect) },
        failedTest: i,
        errorType: null,
      };
    }

    if (test.kind === 'choice') {
      if (answer === null || answer === '') {
        return { passed: false, feedback: { kind: 'no-answer', mode }, failedTest: i, errorType: null };
      }
      if (Number(answer) === test.correct) continue;
      return { passed: false, feedback: { kind: 'choice-miss' }, failedTest: i, errorType: null };
    }
  }
  return { passed: true, feedback: { kind: 'pass' }, failedTest: null, errorType: null };
}

/* ============================================================
 * 数の枠と式の組み立て（20-platform.md 第27章）。
 * 決まりは src/lesson/exercise-forms.mjs に1つだけ置く（build-tests と同じものを使う）。
 * ============================================================ */

/** 枠ごとに合っているか。判定データが無い・形が違うときは全部 false */
export function fillMarks(values: string[], exercise: ExerciseData): boolean[] {
  const test = exercise.tests.find((t) => t.kind === 'fill');
  if (!test || test.kind !== 'fill') return values.map(() => false);
  return test.answers.map((answer, i) => fillSlotCorrect(values[i] ?? '', answer, test.tol));
}

/** 数の枠を枠ごとに比べる（第27.1節）。Pyodide は通らない */
export function gradeFill(values: string[], exercise: ExerciseData): GradeResult {
  if (values.every((v) => v.trim() === '')) {
    return { passed: false, feedback: { kind: 'no-answer', mode: 'fill' }, failedTest: 0, errorType: null };
  }
  const marks = fillMarks(values, exercise);
  const wrong = marks.filter((ok) => !ok).length;
  if (wrong === 0 && marks.length > 0) return { passed: true, feedback: { kind: 'pass' }, failedTest: null, errorType: null };
  return { passed: false, feedback: { kind: 'fill-miss', wrong, total: marks.length }, failedTest: 0, errorType: null };
}

/**
 * 組み立てた式を、正解の式と同じ意味かで見る（第27.2節）。vars のとおりに乱数の値を3組作り、
 * Pyodide の numpy で両方を計算して np.allclose で比べる。式そのものの文字は比べない（b + X @ w も通る）
 */
export async function gradeFormula(expression: string, exercise: ExerciseData): Promise<GradeResult> {
  if (expression.trim() === '') {
    return { passed: false, feedback: { kind: 'no-answer', mode: 'formula' }, failedTest: 0, errorType: null };
  }
  const test = exercise.tests.find((t) => t.kind === 'formula');
  if (!test || test.kind !== 'formula') {
    return { passed: false, feedback: { kind: 'formula-error' }, failedTest: 0, errorType: null };
  }
  const result = await execPython({ code: formulaProgram(test.answer, expression, test.vars) });
  if (result.error?.kind === 'files') return { passed: false, feedback: { kind: 'files' }, failedTest: null, errorType: null };
  if (result.error?.kind === 'timeout') return { passed: false, feedback: { kind: 'timeout' }, failedTest: 0, errorType: null };
  const verdict = result.error ? null : formulaVerdict(result.stdout);
  if (verdict === 'same') return { passed: true, feedback: { kind: 'pass' }, failedTest: null, errorType: null };
  if (verdict === 'differ') return { passed: false, feedback: { kind: 'formula-miss' }, failedTest: 0, errorType: null };
  return { passed: false, feedback: { kind: 'formula-error' }, failedTest: 0, errorType: null };
}

function fromError(result: ExecResult): Feedback | null {
  const e = result.error;
  if (!e) return null;
  if (e.kind === 'timeout') return { kind: 'timeout' };
  if (e.kind === 'files') return { kind: 'files' };
  if (e.kind === 'input-empty') return { kind: 'input-empty' };
  if (e.kind === 'no-function') return { kind: 'no-function', fn: e.fn };
  return { kind: 'error', display: e.display, line: e.line, type: e.type, advice: adviceFor(e.type) };
}

/** from → to をすべて当てる。scripts/build-tests.mjs の applyVary と同じ規則 */
function applyVary(code: string, vary: { from: string; to: string }[]): string {
  return vary.reduce((c, v) => c.split(v.from).join(v.to), code);
}

/** 採点を1回走らせる。 */
export async function gradeExercise(code: string, exercise: ExerciseData): Promise<GradeResult> {
  // 第0章の型（type / choose）は Python を動かさない。こちらには来ない（第11.4節）
  if (isDirectKind(exercise.kind)) return gradeDirect(code, exercise);

  // データの行は書き換えさせない（第4.4節）。どのテストも試していないので failedTest は null
  const vary = exercise.vary ?? [];
  for (const v of vary) {
    if (!code.includes(v.from)) {
      return { passed: false, feedback: { kind: 'vary-line', line: v.line }, failedTest: null, errorType: null };
    }
  }

  // 書き方の指定は、問題文に書いた範囲だけを文字列で見る（第4.4節）
  for (const word of exercise.forbid) {
    if (code.includes(word)) {
      return { passed: false, feedback: { kind: 'forbidden', word }, failedTest: null, errorType: null };
    }
  }

  const runs: { input: string; output: string }[] = [];

  for (let i = 0; i < exercise.tests.length; i++) {
    const test = exercise.tests[i];
    if (test.kind !== 'stdout' && test.kind !== 'call') continue;
    const result = await execPython({
      code,
      stdin: test.kind === 'stdout' ? test.stdin : undefined,
      call: test.kind === 'call' ? { fn: test.fn, args: test.args } : undefined,
    });

    const errorFeedback = fromError(result);
    if (errorFeedback) {
      const errorType = result.error?.kind === 'python' ? result.error.type : null;
      return { passed: false, feedback: errorFeedback, failedTest: i, errorType };
    }

    if (test.kind === 'stdout') {
      if (normalizeOutput(result.stdout) !== normalizeOutput(test.expect)) {
        return {
          passed: false,
          feedback: {
            kind: 'diff',
            input: showInput(test),
            expect: normalizeOutput(test.expect),
            actual: normalizeOutput(result.stdout),
          },
          failedTest: i,
          errorType: null,
        };
      }
      runs.push({ input: showInput(test), output: normalizeOutput(result.stdout) });
    } else if (test.kind === 'call') {
      if (!valuesEqual(result.value, test.expect)) {
        return {
          passed: false,
          feedback: {
            kind: 'diff',
            input: showInput(test),
            expect: showValue(test.expect),
            actual: showValue(result.value),
          },
          failedTest: i,
          errorType: null,
        };
      }
      const valueText = showValue(result.value);
      const output = result.stdout ? `${normalizeOutput(result.stdout)}\n戻り値: ${valueText}` : valueText;
      runs.push({ input: showInput(test), output });
    }
  }

  /* データの行を差し替えて、同じ入力でもう一度動かす（第4.4節）。答えを直接書いていると合わない。
     元のテストはすべて通っているので、どのテストで落ちたかは出さない（failedTest は null） */
  if (vary.length > 0) {
    const varied = applyVary(code, vary);
    const miss: GradeResult = { passed: false, feedback: { kind: 'vary-miss' }, failedTest: null, errorType: null };
    for (let i = 0; i < exercise.tests.length; i++) {
      const test = exercise.tests[i];
      if (test.kind !== 'stdout' && test.kind !== 'call') continue;
      const result = await execPython({
        code: varied,
        stdin: test.kind === 'stdout' ? test.stdin : undefined,
        call: test.kind === 'call' ? { fn: test.fn, args: test.args } : undefined,
      });
      // ファイルを取れなかったときは、ほかと同じく提出に数えない
      if (result.error?.kind === 'files') {
        return { passed: false, feedback: { kind: 'files' }, failedTest: null, errorType: null };
      }
      if (result.error) return miss;
      const expect = exercise.varyExpects?.[i];
      if (test.kind === 'stdout') {
        if (normalizeOutput(result.stdout) !== normalizeOutput(String(expect ?? ''))) return miss;
      } else if (!valuesEqual(result.value, expect)) {
        return miss;
      }
    }
  }

  return { passed: true, feedback: { kind: 'pass' }, failedTest: null, errorType: null, runs };
}

export { INPUT_EMPTY_MESSAGE, TIMEOUT_MESSAGE };
