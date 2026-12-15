/**
 * 数の枠（kind="fill"）と式の組み立て（kind="formula"）の決まり（20-platform.md 第27章）。
 *
 * 画面（src/lesson/ui/ExerciseBox.tsx・src/lesson/grade.ts）と検査（scripts/build-tests.mjs・
 * scripts/check-lessons.mjs ほか）が同じ読み方をするように、ここに1つだけ置く。
 * 何も import しないので、ブラウザからも Node からも読める（src/lesson/slides/decks.mjs と同じ置き方）。
 */

/** 枠の印 */
export const FILL_SLOT = '□';

/** 小数の答えの許し（既定）。小数第2位まで合えば正解 */
export const FILL_TOL = 0.005;

/** 「使わない行」の答えに置く印。打つときは - や ー でもよい */
export const FILL_DASH = '—';

/** 線の形の文字（— – ― - ‐ ‑ ‒ − ー －）。どれを打っても FILL_DASH と同じに見る */
const DASH_RE = /^[\-‐-―−ー－]$/;

const NUMBER_RE = /^-?(?:\d+(?:\.\d*)?|\.\d+)$/;

/**
 * template を枠で切る。返す並びの長さは「枠の数 + 1」。
 * @param {string} template
 * @returns {string[]}
 */
export function fillSegments(template) {
  return String(template ?? '').split(FILL_SLOT);
}

/** 表の形の列の区切り: タブか、2つ以上の空白 */
const COLUMN_SEP = /\s*\t\s*|\s{2,}/;

/**
 * template を、画面に描く塊に分ける（20-platform.md 第27.1節）。
 * 2行以上続けて、列（タブか2つ以上の空白で区切ったもの）の数が同じで2列以上の行は、表（type: 'table'）にする。
 * 表は列ごとにセルでそろえる（全角の字の幅に頼らない）。それ以外の行は、いまの形のまま文字（type: 'text'）で描く。
 * numpy の print の形（[ か ( で始まるもの）と1行だけのものは、全体を1つの文字の塊のまま返す。
 * どの塊の中も □ が枠。枠の番号は、塊を前から順に読んだ □ の順（template の □ の順と同じ）。
 * @param {string} template
 * @returns {({ type: 'text'; text: string } | { type: 'table'; rows: string[][] })[]}
 */
export function fillLayout(template) {
  const text = String(template ?? '');
  const lines = text.split('\n');
  if (lines.length < 2 || /^[[(]/.test(text.trimStart())) return [{ type: 'text', text }];

  /* 行を論理の行にまとめる。2次元の配列の2行目（「X.T  [[□ □]」の次の「      [□ □]]」のように、
     前の行の最後の列の位置まで字下げした1列だけの行）は、前の行の最後のセルの続きにする */
  /** @type {{ raw: string; cells: string[]; lastAt: number }[]} */
  const rows = [];
  for (const line of lines) {
    const prev = rows[rows.length - 1];
    const indent = line.length - line.trimStart().length;
    const cells = splitColumns(line);
    if (prev && prev.cells.length >= 2 && indent > 0 && cells.length === 1 && indent >= prev.lastAt) {
      prev.raw += `\n${line}`;
      prev.cells[prev.cells.length - 1] += `\n${line.slice(prev.lastAt)}`;
      continue;
    }
    rows.push({ raw: line, cells: cells.map((c) => c.text), lastAt: cells.length > 0 ? cells[cells.length - 1].at : 0 });
  }

  /** @type {({ type: 'text'; text: string } | { type: 'table'; rows: string[][] })[]} */
  const blocks = [];
  /** @type {string[]} */
  let buf = [];
  const flush = () => {
    if (buf.length > 0) blocks.push({ type: 'text', text: buf.join('\n') });
    buf = [];
  };
  let i = 0;
  while (i < rows.length) {
    const n = rows[i].cells.length;
    let j = i;
    while (j + 1 < rows.length && rows[j + 1].cells.length === n) j++;
    if (n >= 2 && j > i) {
      flush();
      blocks.push({ type: 'table', rows: rows.slice(i, j + 1).map((r) => r.cells) });
      i = j + 1;
    } else {
      buf.push(rows[i].raw);
      i++;
    }
  }
  flush();
  return blocks;
}

/** 1行を列に切る。列の字と、行の中で列が始まる位置。空の行は空の並び */
function splitColumns(line) {
  const out = [];
  const re = new RegExp(COLUMN_SEP.source, 'g');
  const start = line.length - line.trimStart().length;
  const body = line.trimEnd();
  let at = start;
  let m;
  re.lastIndex = start;
  while ((m = re.exec(body)) !== null) {
    if (m[0] === '') {
      re.lastIndex++;
      continue;
    }
    out.push({ text: body.slice(at, m.index), at });
    at = m.index + m[0].length;
  }
  if (at < body.length) out.push({ text: body.slice(at), at });
  return out.filter((c) => c.text !== '');
}

/**
 * 打った文字をそろえる。全角を半角に（NFKC）、マイナス記号 − を - に、前後の空白を落とす。
 * @param {unknown} raw
 * @returns {string}
 */
export function normalizeFillInput(raw) {
  return String(raw ?? '')
    .normalize('NFKC')
    .replace(/−/g, '-')
    .trim();
}

/**
 * 数だけの枠の入力欄で、打てる文字だけを残す（半角の数字と - と .）。全角の数字は半角に直す。
 * @param {string} raw
 * @returns {string}
 */
export function keepNumberChars(raw) {
  return String(raw ?? '')
    .normalize('NFKC')
    .replace(/[−ー‐-―]/g, '-')
    .replace(/[^0-9.-]/g, '');
}

/**
 * 答えがすべて数か。そうなら入力欄は数だけを受ける。
 * @param {unknown[]} answers
 */
export function fillAllNumeric(answers) {
  return Array.isArray(answers) && answers.every((a) => typeof a === 'number');
}

/** 画面での幅。全角は2つ分に数える */
function textWidth(text) {
  let n = 0;
  for (const c of String(text)) n += /[ᄀ-ᅟ⺀-꓏가-힣豈-﫿︰-﹏＀-｠￠-￦]/.test(c) ? 2 : 1;
  return n;
}

/**
 * 枠の幅（ch）。どの枠も同じ幅にする（枠ごとに変えると答えの長さが見える）。
 * 列がそろうように、問題の中でいちばん長い答えに合わせる。最小は6。
 * @param {unknown[]} answers
 */
export function fillSlotWidth(answers) {
  // 小数の答えは小数第2位までで数える（1/3 を 0.3333333333333333 の長さにしない）
  const shown = (a) => (typeof a === 'number' && !Number.isInteger(a) ? a.toFixed(2) : String(a));
  const longest = Math.max(0, ...(Array.isArray(answers) ? answers : []).map((a) => textWidth(shown(a))));
  return Math.max(6, longest + 2);
}

/**
 * 1つの枠が合っているか。
 * - 数の答え: 打ったものが数の形であること。整数の答えは同じ値（38 も 38.0 も通す）、小数の答えは tol まで許す
 * - 文字の答え: 前後の空白を落とし、全角を半角にそろえて、同じ文字か（True を T と略したものは通さない。
 *   True / False の答えは 1 / 0 でも通す）
 * - — の答え: 線の形の文字1つなら通す
 * @param {string} raw
 * @param {number|string} answer
 * @param {number} [tol]
 */
export function fillSlotCorrect(raw, answer, tol = FILL_TOL) {
  const text = normalizeFillInput(raw);
  if (text === '') return false;
  if (typeof answer === 'number') {
    if (!NUMBER_RE.test(text)) return false;
    const n = Number(text);
    if (Number.isInteger(answer)) return n === answer;
    return Math.abs(n - answer) <= tol + 1e-12;
  }
  const want = normalizeFillInput(answer);
  if (DASH_RE.test(want)) return DASH_RE.test(text);
  /* 真偽の配列は 0 と 1 でも書ける。True は 1、False は 0 でも通す（T や F の略は通さない） */
  if ((want === 'True' || want === 'False') && NUMBER_RE.test(text)) return Number(text) === (want === 'True' ? 1 : 0);
  return text === want;
}

/**
 * 枠を答えで埋めた文字列。検査と、提出の記録（運営が読む）に使う。
 * @param {string} template
 * @param {unknown[]} values
 */
export function fillJoin(template, values) {
  const segs = fillSegments(template);
  return segs.map((s, i) => (i < segs.length - 1 ? s + String(values[i] ?? '') : s)).join('');
}

/** 括弧の対応。合っていなければ理由、合っていれば null */
function bracketProblem(text) {
  const pairs = { ')': '(', ']': '[' };
  const stack = [];
  for (const c of text) {
    if (c === '(' || c === '[') stack.push(c);
    else if (c === ')' || c === ']') {
      if (stack.pop() !== pairs[c]) return `「${c}」に対応する開き括弧がありません`;
    }
  }
  return stack.length > 0 ? `「${stack[stack.length - 1]}」が閉じていません` : null;
}

/**
 * 数の枠の書き方の検査（書き手が間違えないため）。問題の文の並びを返す。無ければ空。
 * @param {{ template?: unknown; answers?: unknown; tol?: unknown }} e
 * @returns {string[]}
 */
export function fillProblems({ template, answers, tol }) {
  const out = [];
  if (typeof template !== 'string' || !template.includes(FILL_SLOT)) {
    out.push(`kind="fill" には、枠（${FILL_SLOT}）を1つ以上含む template を書いてください`);
    return out;
  }
  if (!Array.isArray(answers)) {
    out.push('kind="fill" には answers（枠ごとの正解の並び）を書いてください');
    return out;
  }
  const slots = fillSegments(template).length - 1;
  if (answers.length !== slots) out.push(`template の枠は${slots}個、answers は${answers.length}個です。同じ数にしてください`);
  answers.forEach((a, i) => {
    if (typeof a === 'number') {
      if (!Number.isFinite(a)) out.push(`answers[${i}] が数として読めません: ${a}`);
    } else if (typeof a === 'string') {
      if (a.trim() === '' || /[\r\n]/.test(a) || a.includes(FILL_SLOT)) out.push(`answers[${i}] は空でない1行の文字にしてください: ${JSON.stringify(a)}`);
    } else {
      out.push(`answers[${i}] は数か文字です: ${JSON.stringify(a)}`);
    }
  });
  if (tol !== undefined && !(typeof tol === 'number' && Number.isFinite(tol) && tol > 0)) {
    out.push(`tol は正の数です: ${JSON.stringify(tol)}`);
  }
  const problem = bracketProblem(fillJoin(template, answers));
  if (problem) out.push(`template を正解で埋めると、括弧の対応が取れません（${problem}）`);
  return out;
}

/* ============================================================
 * 式の組み立て（kind="formula"）
 * ============================================================ */

/**
 * 押したボタンの並びを1行の式にする。画面に出す形と、採点で計算する形は同じ。
 * 間は空白1つ。ただし開き括弧のあとと、閉じ括弧・カンマの前には空白を入れない。
 * @param {string[]} list
 */
export function joinTokens(list) {
  let out = '';
  for (const t of list) {
    if (out === '' || /[([]$/.test(out) || /^[)\],]/.test(t)) out += t;
    else out += ` ${t}`;
  }
  return out;
}

/**
 * 正解の式が、ボタンだけで書けるか。空白を除いて、ボタンの中身をつなげた形に分けられれば、その並びを返す。
 * @param {string} answer
 * @param {string[]} tokens
 * @returns {string[] | null}
 */
export function splitByTokens(answer, tokens) {
  const target = String(answer ?? '').replace(/\s+/g, '');
  const parts = tokens.map((t) => ({ t, s: String(t).replace(/\s+/g, '') })).filter((p) => p.s !== '');
  /** @type {(string[] | null | undefined)[]} */
  const memo = [];
  const walk = (i) => {
    if (i === target.length) return [];
    if (memo[i] !== undefined) return memo[i];
    let found = null;
    for (const p of parts) {
      if (!target.startsWith(p.s, i)) continue;
      const rest = walk(i + p.s.length);
      if (rest) {
        found = [p.t, ...rest];
        break;
      }
    }
    memo[i] = found;
    return found;
  };
  return target === '' ? null : walk(0);
}

const NAME_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;

/**
 * 式の組み立ての書き方の検査のうち、Python を動かさずに見られるもの。
 * 計算できるかは build-tests が Pyodide で確かめる。
 * @param {{ tokens?: unknown; answer?: unknown; vars?: unknown }} e
 * @returns {string[]}
 */
export function formulaProblems({ tokens, answer, vars }) {
  const out = [];
  if (!Array.isArray(tokens) || tokens.length === 0 || !tokens.every((t) => typeof t === 'string' && t.trim() !== '')) {
    out.push("kind=\"formula\" には tokens（並べるボタン。['X', 'w', '@'] の形）を書いてください");
  } else if (new Set(tokens).size !== tokens.length) {
    out.push('tokens に同じボタンが2回あります');
  }
  if (typeof answer !== 'string' || answer.trim() === '') {
    out.push('kind="formula" には answer（正解の式）を書いてください');
  } else if (out.length === 0 && !splitByTokens(answer, /** @type {string[]} */ (tokens))) {
    out.push(`answer「${answer}」が tokens のボタンだけでは書けません`);
  }
  if (!vars || typeof vars !== 'object' || Array.isArray(vars)) {
    out.push('kind="formula" には vars（式の中の名前ごとの形。{ X: [3, 2], b: [] } の形）を書いてください');
  } else {
    for (const [name, spec] of Object.entries(vars)) {
      if (!NAME_RE.test(name) || name === 'np') out.push(`vars の名前「${name}」は使えません`);
      const problem = varSpecProblem(spec);
      if (problem) out.push(`vars の「${name}」: ${problem}`);
    }
  }
  return out;
}

/** 乱数の種類（20-platform.md 第27.2節）。書かなければ float */
export const VAR_KINDS = ['float', 'prob', 'label', 'positive', 'int'];

const isShape = (shape) => Array.isArray(shape) && shape.every((n) => Number.isInteger(n) && n > 0);

/**
 * vars の1つの書き方を見る。合っていれば null。
 * 書ける形は3つ: [3, 2]（形だけ。float）／ { shape: [5], kind: 'prob' } ／ { expr: 'len(y)' }（ほかの名前から計算する）
 * @param {unknown} spec
 */
function varSpecProblem(spec) {
  if (Array.isArray(spec)) return isShape(spec) ? null : `形は正の整数の並びです（数1つなら []）: ${JSON.stringify(spec)}`;
  if (!spec || typeof spec !== 'object') return `[3, 2]・{ shape, kind }・{ expr } のどれかで書いてください: ${JSON.stringify(spec)}`;
  const s = /** @type {Record<string, unknown>} */ (spec);
  if ('expr' in s) {
    if (typeof s.expr !== 'string' || s.expr.trim() === '') return 'expr は空でない式の文字列です';
    if (Object.keys(s).length !== 1) return '{ expr } には expr のほかを書きません';
    return null;
  }
  if (!isShape(s.shape)) return `shape は正の整数の並びです（数1つなら []）: ${JSON.stringify(s.shape)}`;
  if (s.kind !== undefined && !VAR_KINDS.includes(/** @type {string} */ (s.kind))) return `kind は ${VAR_KINDS.join(' / ')} のどれかです: ${JSON.stringify(s.kind)}`;
  if (Object.keys(s).some((k) => k !== 'shape' && k !== 'kind')) return '{ shape, kind } のほかを書きません';
  return null;
}

/** JavaScript の文字列を Python の文字列リテラルにする（JSON の書き方は Python でもそのまま読める） */
function pyString(text) {
  return JSON.stringify(String(text));
}

/**
 * 2つの式が同じ意味かを確かめる Python のコード。最後の行に same / differ / error を出す。
 *
 * vars のとおりに乱数の値を3組作り（種は 1・2・3）、両方の式を計算して、形が同じで np.allclose なら same。
 * 乱数の種類: float は (-2, 2)、prob は (0.01, 0.99)、label は 0 と 1 の整数（2つ以上あれば両方を必ず入れる）、
 * positive は (0.1, 3)、int は 1〜9 の整数。{ expr } の名前は、ほかの名前を作ったあとに書いた順に計算する。
 *
 * 答えの式が計算できない（括弧の対応が無い・形が合わない・名前が無い・0 で割る・負の数の log など、
 * 結果に nan や inf が出るものも含む）ときは error。
 * 正解の式の側が計算できないときは Python のエラーのまま止まる（書き手の誤り。build-tests が拾う）。
 * @param {string} answer 正解の式
 * @param {string} given 組み立てた式
 * @param {Record<string, unknown>} vars
 */
export function formulaProgram(answer, given, vars) {
  return [
    'import json',
    'import numpy as np',
    `_kit_vars = json.loads(${pyString(JSON.stringify(vars ?? {}))})`,
    `_kit_answer = ${pyString(answer)}`,
    `_kit_given = ${pyString(given)}`,
    'def _kit_draw(rng, shape, kind):',
    '    size = tuple(shape)',
    "    if kind == 'prob':",
    '        v = rng.uniform(0.01, 0.99, size=size)',
    "    elif kind == 'positive':",
    '        v = rng.uniform(0.1, 3, size=size)',
    "    elif kind == 'int':",
    '        v = rng.integers(1, 10, size=size)',
    "    elif kind == 'label':",
    '        v = rng.integers(0, 2, size=size)',
    '        flat = v.reshape(-1)',
    '        if flat.size >= 2 and flat.min() == flat.max():',
    '            flat[0] = 1 - flat[0]',
    '    else:',
    '        v = rng.uniform(-2, 2, size=size)',
    '    return v.item() if len(size) == 0 else v',
    'def _kit_env(seed):',
    '    rng = np.random.default_rng(seed)',
    "    env = {'np': np}",
    '    for name, spec in _kit_vars.items():',
    '        if isinstance(spec, list):',
    "            env[name] = _kit_draw(rng, spec, 'float')",
    "        elif 'shape' in spec:",
    "            env[name] = _kit_draw(rng, spec['shape'], spec.get('kind', 'float'))",
    '    for name, spec in _kit_vars.items():',
    "        if isinstance(spec, dict) and 'expr' in spec:",
    "            env[name] = eval(spec['expr'], env)",
    '    return env',
    'def _kit_value(expr, env):',
    '    v = np.asarray(eval(expr, env), dtype=float)',
    '    if not np.all(np.isfinite(v)):',
    "        raise FloatingPointError('nan or inf')",
    '    return v',
    "_kit_result = 'same'",
    "with np.errstate(divide='raise', invalid='raise', over='raise', under='ignore'):",
    '    for _kit_seed in (1, 2, 3):',
    '        _kit_want = _kit_value(_kit_answer, _kit_env(_kit_seed))',
    '        try:',
    '            _kit_got = _kit_value(_kit_given, _kit_env(_kit_seed))',
    '        except Exception:',
    "            _kit_result = 'error'",
    '            break',
    '        if _kit_got.shape != _kit_want.shape or not np.allclose(_kit_got, _kit_want):',
    "            _kit_result = 'differ'",
    '            break',
    'print(_kit_result)',
    '',
  ].join('\n');
}

/**
 * formulaProgram の出力（stdout）から結果を読む。読めなければ null。
 * @param {string} stdout
 * @returns {'same' | 'differ' | 'error' | null}
 */
export function formulaVerdict(stdout) {
  const last = String(stdout ?? '').trim().split('\n').pop()?.trim();
  return last === 'same' || last === 'differ' || last === 'error' ? last : null;
}

/**
 * 判定データ（lesson-data.json の tests）に載せる1件。書き手の属性から作る。
 * build-tests と、開発のときだけの見本のページ（src/pages/dev/exercise-forms.astro）が使う。
 * @param {'fill' | 'formula'} kind
 * @param {{ answers?: unknown; tol?: unknown; answer?: unknown; vars?: unknown }} attrs
 */
export function formTest(kind, attrs) {
  if (kind === 'fill') {
    return { kind: 'fill', answers: attrs.answers, tol: typeof attrs.tol === 'number' ? attrs.tol : FILL_TOL };
  }
  return { kind: 'formula', answer: attrs.answer, vars: attrs.vars };
}

/** 数の枠・式の組み立てか */
export function isFormKind(kind) {
  return kind === 'fill' || kind === 'formula';
}

const FILL_ATTRS = ['template', 'answers', 'tol'];
const FORMULA_ATTRS = ['tokens', 'answer', 'vars', 'lhs'];

/**
 * 検査（check-lessons・check-weekly・check-practice）が共通に見る、kind ごとの書き方。Python を動かさずに見られるものだけ。
 * e は scripts/parse-lesson.mjs がほどいた1問。
 * @param {{ kind: string; starter?: unknown; stdin?: unknown; tests?: unknown; rawAttrs?: Record<string, unknown>; template?: unknown; answers?: unknown; tol?: unknown; tokens?: unknown; answer?: unknown; vars?: unknown }} e
 * @returns {string[]}
 */
export function formRuleProblems(e) {
  const has = (name) => e.rawAttrs !== undefined && name in e.rawAttrs;
  const out = [];
  for (const name of FILL_ATTRS) if (e.kind !== 'fill' && has(name)) out.push(`${name} は kind="fill" にだけ書きます`);
  for (const name of FORMULA_ATTRS) if (e.kind !== 'formula' && has(name)) out.push(`${name} は kind="formula" にだけ書きます`);
  if (!isFormKind(e.kind)) return out;
  if (e.starter !== undefined) out.push(`kind="${e.kind}" にコードを渡してはいけません（starter を消してください）`);
  if (e.stdin !== undefined) out.push(`kind="${e.kind}" に stdin は書きません`);
  if (Array.isArray(e.tests) ? e.tests.length > 0 : has('tests')) {
    out.push(`kind="${e.kind}" に tests は書きません。判定は ${e.kind === 'fill' ? 'template と answers' : 'tokens・answer・vars'} から作ります`);
  }
  out.push(...(e.kind === 'fill' ? fillProblems(e) : formulaProblems(e)));
  return out;
}
