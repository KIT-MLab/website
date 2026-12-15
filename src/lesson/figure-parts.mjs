/**
 * 説明の図の部品（10-lesson-and-writing.md 第11.4節「説明の図の部品」）の描き方と、渡されたデータの確かめ。
 *
 *   NamedFormula  名前付きの式
 *   CalcFlow      計算の流れ（箱と矢印）
 *   ChainRule     連鎖律の図
 *   ArrowTable    表と、列から値を指す矢印
 *   ArrayFlow     配列と、その計算（行と列の箱を @ や → でつなぐ）
 *   LineMove      a か b を h 増やしたときの直線（ここにはデータの確かめだけ。描くのは LineMove.astro）
 *
 * **書き手に座標を書かせない。** 受け取るのは文字だけで、位置・字の大きさ・罫の段は、ここが数えて決める。
 * 入りきらない・見つからない・数が合わないときは Error を投げる。画面（src/components/lesson/*.astro）と
 * 検査27（scripts/check-lessons.mjs）が同じ関数を呼ぶ。節のページは開かれるたびに組み立てるので、
 * 部品が投げるだけではビルドは止まらない。検査27 がビルドの前に落とす。
 *
 * 何も import しないので、Astro からも Node からも読める（exercise-forms.mjs と同じ置き方）。
 *
 * どの部品にも共通:
 *   caption   図の上に出す短い題。無くてよい（すぐ上に見出しがあるとき）
 *   params    朱で書く名前の並び（パラメータ）。例: ['a', 'b']
 *   features  藍で書く名前の並び（特徴量）。例: ['x', '勉強時間']
 * 図の中の字のうち、params・features に当たる所に色が付く。ほかは墨。図に1度も出ない名前を渡すと落ちる。
 */

/** 図の幅。375px の画面でほぼ等倍になる */
const W = 320;
/** これより小さい字は使わない（375px の画面で11px を下回らないため） */
const FS_MIN = 12;

/* ------------------------------------------------------------
 * 文字。幅は見積もり（全角 = 1em、それ以外 = 0.6em）。1つながりの字を真ん中寄せで置くので、
 * 実際の字幅が少し違っても、罫は字の真ん中からずれない。
 * ------------------------------------------------------------ */
const isWide = (ch) => /[　-ヿ㐀-鿿＀-｠￠-￯]/.test(ch);
const n = (v) => String(Math.round(v * 10) / 10);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/** 色の表を作る。長い名前から先に当てる（w より w1 を先に見る） */
function palette(where, { params = [], features = [] }) {
  const entries = [];
  for (const [prop, list, tone] of [['params', params, 'shu'], ['features', features, 'ai']]) {
    if (!Array.isArray(list)) throw new Error(`${where} の ${prop} は文字列の並びで渡してください（例: ${prop}={['a', 'b']}）。`);
    for (const name of list) entries.push({ name: String(name), tone, prop, used: false });
  }
  return entries.sort((a, b) => b.name.length - a.name.length);
}

function checkPaletteUsed(where, colors) {
  const unused = colors.find((c) => !c.used);
  if (unused) throw new Error(`${where} の ${unused.prop} の「${unused.name}」が、図のどこにも出てきません。`);
}

/**
 * 1行の文字を並べる。空白は細いすき間になる。
 * 返すもの: 全体の幅 w、1字ごとの左右 chars（空白も数える）、描く関数 at(x, y, anchor)。
 * cols を渡すと、空白で区切った語ごとの最小の幅にする（下に例の数を並べるとき）。
 */
function line(str, fs, colors, { bold = false, tone = '', cols = null } = {}) {
  const gap = fs * 0.32;
  const marks = new Array(str.length).fill(null);
  for (const c of colors) {
    for (let i = str.indexOf(c.name); i >= 0; i = str.indexOf(c.name, i + 1)) {
      if (marks.slice(i, i + c.name.length).some((m) => m !== null)) continue;
      marks.fill(c.tone, i, i + c.name.length);
      c.used = true;
    }
  }
  const chars = [];
  const segs = [];
  let x = 0;
  let i = 0;
  str.split(' ').forEach((word, k) => {
    if (k > 0) {
      chars.push({ x1: x, x2: x + gap });
      x += gap;
      i++;
    }
    const w = [...word].reduce((s, ch) => s + (isWide(ch) ? fs : fs * 0.6), 0);
    const pad = Math.max(0, ((cols?.[k] ?? 0) - w) / 2);
    x += pad;
    for (const ch of word) {
      const cw = isWide(ch) ? fs : fs * 0.6;
      /* ∂ は等幅の書体に無く、日本語の書体に落ちると全角の幅になる。幅の近い欧文の書体で出す */
      const cls = `${isWide(ch) ? 'kit-fp__jp' : ch === '∂' ? 'kit-fp__sym' : 'kit-fp__ex'} ${(ch === '＝' && tone === 'shu' ? '' : tone) || marks[i] || ''}`.trim();
      const last = segs[segs.length - 1];
      if (last && last.cls === cls && last.word === k) {
        last.t += ch;
        last.x2 = x + cw;
      } else segs.push({ t: ch, cls, word: k, x1: x, x2: x + cw });
      chars.push({ x1: x, x2: x + cw });
      x += cw;
      i++;
    }
    x += pad;
  });
  const at = (px, y, anchor = 'start') => {
    const x0 = anchor === 'middle' ? px - x / 2 : anchor === 'end' ? px - x : px;
    return segs
      .map((s) => `<text class="${s.cls}${bold ? ' b' : ''}" x="${n(x0 + (s.x1 + s.x2) / 2)}" y="${n(y)}" font-size="${fs}" text-anchor="middle">${esc(s.t)}</text>`)
      .join('');
  };
  return { w: x, chars, at, fs };
}

/** 幅 maxW に入る大きさまで字を小さくして並べる。FS_MIN でも入らなければ落とす */
function fit(where, str, fs, maxW, colors, opts = {}) {
  for (let size = fs; ; size = Math.max(FS_MIN, size - 0.5)) {
    const l = line(str, size, colors, opts);
    if (l.w <= maxW) return l;
    if (size <= FS_MIN) throw new Error(`${where} の「${str}」が長くて図に入りません。短くするか、図を2つに分けてください。`);
  }
}

function text(where, value, what) {
  if (typeof value !== 'string' || value.trim() === '') throw new Error(`${where} の ${what} に文字がありません。`);
  if (/\n/.test(value)) throw new Error(`${where} の ${what} は1行だけです。`);
  return value.trim().replace(/ +/g, ' ');
}

/** 知らない名前の属性を落とす（打ち間違いが黙って無視されないように） */
function onlyKeys(where, obj, keys, what = '') {
  if (typeof obj !== 'object' || obj === null || Array.isArray(obj)) throw new Error(`${where} の ${what} は { } の形で渡してください。`);
  for (const k of Object.keys(obj)) {
    if (!keys.includes(k)) throw new Error(`${where}${what ? ` の ${what}` : ''} に知らない名前「${k}」があります。使えるのは ${keys.join(' / ')} です。`);
  }
}

function list(where, value, what, min = 1) {
  if (!Array.isArray(value) || value.length < min) throw new Error(`${where} の ${what} は${min}つ以上の並びで渡してください。`);
  return value;
}

const COMMON = ['caption', 'params', 'features'];

/* ------------------------------------------------------------
 * 線と箱
 * ------------------------------------------------------------ */
function arrow(x1, y1, x2, y2, cls = '') {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const p = (d) => `${n(x2 - 7 * Math.cos(a + d))} ${n(y2 - 7 * Math.sin(a + d))}`;
  return (
    `<line class="kit-fp__line ${cls}" x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}"/>` +
    `<path class="kit-fp__head ${cls}" d="M${p(-0.45)} L${n(x2)} ${n(y2)} L${p(0.45)} Z"/>`
  );
}
const rect = (x, y, w, h, cls = 'kit-fp__box') => `<rect class="${cls}" x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="3"/>`;
const path = (d, tone = '') => `<path class="kit-fp__mark ${tone}" d="${d}"/>`;
const rule = (y) => `<line class="kit-fp__rule" x1="4" x2="${W - 4}" y1="${n(y)}" y2="${n(y)}"/>`;
const svg = (h, inner, label) =>
  `<svg viewBox="0 0 ${W} ${Math.ceil(h)}" role="img" aria-label="${esc(label)}" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;

/* ============================================================
 * NamedFormula — 名前付きの式
 * ============================================================ */
/**
 * @param {{ caption?: string; params?: string[]; features?: string[]; formula: string; example?: string;
 *   names: { part: string | string[]; name: string }[] }} props
 */
export function namedFormulaSvg(props) {
  const where = `<NamedFormula formula="${props.formula ?? ''}">`;
  onlyKeys(where, props, [...COMMON, 'formula', 'example', 'names']);
  const formula = text(where, props.formula, 'formula');
  const example = props.example === undefined ? null : text(where, props.example, 'example');
  const colors = palette(where, props);

  const words = formula.split(' ');
  const exWords = example?.split(' ') ?? null;
  if (exWords && exWords.length !== words.length) {
    throw new Error(
      `${where} の example は、空白で区切った数を formula とそろえてください（formula は${words.length}つ、example は${exWords.length}つ）。`,
    );
  }
  /* 長い式では、例の数の幅が効いて入らなくなる。そのときは例の数も小さくする */
  const exLinesAt = (fs) => exWords?.map((w) => line(w, fs, [], { tone: 'ink2' })) ?? null;
  const colsOf = (ex) => ex?.map((l) => l.w + 2);
  const room = exWords ? W - 48 : W - 12;
  const exFs = [16, 15, 14, 13].find((fs) => line(formula, FS_MIN, [], { cols: colsOf(exLinesAt(fs)) }).w <= room) ?? FS_MIN;
  const exLines = exLinesAt(exFs);
  const f = fit(where, formula, 21, room, colors, { bold: true, cols: colsOf(exLines) });
  const x0 = (W - f.w) / 2;
  const at = f.chars.map((c) => ({ x1: c.x1 + x0, x2: c.x2 + x0 }));

  let s = f.at(x0, 28);
  let yb = 38;
  if (exLines) {
    s += line('例', 12, [], { tone: 'ink2' }).at(4, 57);
    let i = 0;
    words.forEach((w, k) => {
      s += exLines[k].at((at[i].x1 + at[i + w.length - 1].x2) / 2, 57, 'middle');
      i += w.length + 1;
    });
    yb = 68;
  }

  /* 名前を置く段を決める。1段目から順に、ほかの名前や縦の罫に当たらない所を探す */
  const items = list(where, props.names, 'names').map((m, i) => {
    onlyKeys(where, m, ['part', 'name'], `names[${i}]`);
    const parts = (Array.isArray(m.part) ? m.part : [m.part]).map((p) => {
      const part = text(where, p, `names[${i}] の part`);
      const from = formula.indexOf(part);
      if (from < 0) throw new Error(`${where} の names[${i}] の part「${part}」が formula の中にありません。`);
      if (formula.indexOf(part, from + 1) >= 0) {
        throw new Error(`${where} の names[${i}] の part「${part}」が formula の中に2か所あります。前後を足して長くしてください。`);
      }
      const x1 = at[from].x1;
      const x2 = at[from + part.length - 1].x2;
      return { part, x1, x2, cx: (x1 + x2) / 2 };
    });
    const tones = new Set(parts.map((p) => colors.find((c) => c.name === p.part)?.tone ?? ''));
    const tone = tones.size === 1 ? [...tones][0] : '';
    const label = fit(where, text(where, m.name, `names[${i}] の name`), 13, W - 8, [], { tone, bold: true });
    const mid = (parts[0].cx + parts[parts.length - 1].cx) / 2;
    const cx = Math.min(Math.max(mid, label.w / 2 + 4), W - label.w / 2 - 4);
    const span = parts.length > 1 ? parts.map((p) => p.cx) : [cx];
    return {
      parts,
      tone,
      label,
      mid,
      cx,
      x1: Math.min(cx - label.w / 2, ...span),
      x2: Math.max(cx + label.w / 2, ...span),
      stems: parts.length > 1 ? parts.map((p) => p.cx) : [mid],
      level: 0,
    };
  });
  const placed = [];
  const hits = (stems, box) => stems.some((x) => x > box.x1 - 4 && x < box.x2 + 4);
  for (const it of [...items].sort((a, b) => a.parts.length - b.parts.length || a.mid - b.mid)) {
    for (let level = 1; level <= 5 && !it.level; level++) {
      const ok = placed.every((p) => {
        if (p.level === level) return it.x1 > p.x2 + 8 || it.x2 < p.x1 - 8;
        return p.level < level ? !hits(it.stems, p) : !hits(p.stems, it);
      });
      if (ok) it.level = level;
    }
    if (!it.level) throw new Error(`${where} の名前を重ならずに置けません。name を短くするか、names を減らしてください。`);
    placed.push(it);
  }
  const bottom = (level) => yb + 22 + (level - 1) * 28;
  for (const it of items) {
    const y = bottom(it.level);
    if (it.parts.length > 1) {
      for (const p of it.parts) s += path(`M${n(p.x1)} ${yb + 5} V${yb} H${n(p.x2)} V${yb + 5}`, it.tone);
      it.parts.forEach((p, i) => {
        if (i > 0) s += path(`M${n(it.parts[i - 1].cx)} ${yb} V${n(y - 16)} H${n(p.cx)} V${yb}`, it.tone);
      });
    } else {
      const p = it.parts[0];
      s += path(`M${n(p.x1)} ${yb + 5} V${yb} H${n(p.x2)} V${yb + 5}`, it.tone);
      if (it.level > 1) s += path(`M${n(p.cx)} ${yb} V${n(y - 14)}`, it.tone);
    }
    s += it.label.at(it.cx, y, 'middle');
  }
  checkPaletteUsed(where, colors);
  const label = `${formula}。${items.map((it) => `${it.parts.map((p) => p.part).join(' と ')} は ${props.names[items.indexOf(it)].name}`).join('、')}`;
  return svg(bottom(Math.max(...items.map((it) => it.level))) + 8, s, label);
}

/* ============================================================
 * CalcFlow — 計算の流れ
 * ============================================================ */
/**
 * steps は上から順。1つの箱か、横に並べる箱の並び（2〜3つ）。箱の数が変わる所で枝分かれ・合流する。
 * @typedef {{ name: string; value?: string; formula?: string; op?: string; calc?: string; strong?: boolean;
 *   aside?: { name: string; note: string } }} FlowBox
 * @param {{ caption?: string; params?: string[]; features?: string[]; steps: (FlowBox | FlowBox[])[];
 *   spans?: { from: string; to: string; name: string }[] }} props
 */
export function calcFlowSvg(props) {
  const where = `<CalcFlow${props.caption ? ` caption="${props.caption}"` : ''}>`;
  onlyKeys(where, props, [...COMMON, 'steps', 'spans']);
  const colors = palette(where, props);
  const rows = list(where, props.steps, 'steps', 2).map((step, i) => {
    const boxes = Array.isArray(step) ? step : [step];
    if (boxes.length < 1 || boxes.length > 3) throw new Error(`${where} の steps[${i}] に横に並べられる箱は3つまでです。`);
    const before = i === 0 ? 1 : [props.steps[i - 1]].flat().length;
    if (before > 1 && boxes.length > 1 && before !== boxes.length) {
      throw new Error(`${where} の steps[${i}] は箱が${boxes.length}つ、1つ前は${before}つです。横に並べた箱どうしをつなぐときは、数をそろえてください。`);
    }
    for (const b of boxes) {
      onlyKeys(where, b, ['name', 'value', 'formula', 'op', 'calc', 'strong', 'aside'], `steps[${i}]`);
      if (b.calc !== undefined && b.op === undefined) throw new Error(`${where} の steps[${i}] に calc だけがあります。op（矢印に書く計算）も書いてください。`);
      if (b.op !== undefined && i === 0) throw new Error(`${where} の steps[0] に op は書けません（前の箱が無いので矢印がありません）。`);
      if (b.op !== undefined && (boxes.length > 1 || before > 1)) {
        throw new Error(`${where} の steps[${i}] の op は、枝分かれ・合流する矢印には書けません。計算は箱の formula に書いてください。`);
      }
      if (b.aside && boxes.length > 1) throw new Error(`${where} の steps[${i}] の aside は、横に並べた箱には付けられません。`);
    }
    return boxes;
  });
  const spans = (props.spans ?? []).map((sp, i) => {
    onlyKeys(where, sp, ['from', 'to', 'name'], `spans[${i}]`);
    const [from, to] = [sp.from, sp.to].map((name) => {
      const hit = rows.flatMap((r, j) => (r.some((b) => b.name === name) ? [j] : []));
      if (hit.length !== 1) throw new Error(`${where} の spans[${i}] の「${name}」という name の箱が、steps に${hit.length}つあります。1つに決まる名前にしてください。`);
      return hit[0];
    });
    if (to < from) throw new Error(`${where} の spans[${i}] は、from を to より上の箱にしてください。`);
    return { from, to, name: text(where, sp.name, `spans[${i}] の name`) };
  });
  spans.forEach((a, i) => {
    if (spans.slice(i + 1).some((b) => a.from <= b.to && b.from <= a.to)) throw new Error(`${where} の spans どうしが重なっています。`);
  });

  const x0 = spans.length > 0 ? 32 : 4; // 区間の罫と名前は左の余白に置く
  const room = W - 4 - x0;
  const split = rows.some((r) => r.length > 1 || r[0].aside);
  const widthOf = (count) => (count === 1 ? (split ? Math.min(152, (room - 12) / 2) : 176) : (room - 12 * (count - 1)) / count);
  const left = (count, k) => x0 + k * (widthOf(count) + 12);
  const mid = (count, k) => left(count, k) + widthOf(count) / 2;

  const drawBox = (b, x, w, y, h, what, cls) => {
    let s = rect(x, y, w, h, cls);
    const value = b.value === undefined ? null : fit(where, text(where, b.value, `${what} の value`), 19, w / 2, colors, { bold: true });
    const name = fit(where, text(where, b.name, `${what} の name`), 14, w - 12 - (value ? value.w + 8 : 0), colors, { bold: true });
    const y1 = b.formula === undefined ? y + h / 2 + 5 : y + 19;
    s += value ? name.at(x + 8, y1) + value.at(x + w - 8, y1 + 1, 'end') : name.at(x + w / 2, y1, 'middle');
    if (b.formula !== undefined) s += fit(where, text(where, b.formula, `${what} の formula`), 13, w - 8, colors).at(x + w / 2, y + 39, 'middle');
    return s;
  };

  let s = '';
  let y = 3;
  const ys = [];
  rows.forEach((boxes, i) => {
    const count = boxes.length;
    const h = boxes.some((b) => b.formula !== undefined) || boxes[0].aside ? 48 : 38;
    if (i > 0) {
      const before = rows[i - 1].length;
      const bottom = ys[i - 1].bottom;
      const { op, calc } = boxes[0];
      const branch = before !== count;
      const gap = calc !== undefined ? 42 : branch ? 38 : 30;
      const y1 = bottom + 2;
      const y2 = bottom + gap - 2;
      const many = Math.max(before, count);
      for (let k = 0; k < many; k++) {
        /* 枝分かれでは、1つの箱の下の辺に矢印の付け根を等間隔に並べる */
        const spread = (k - (many - 1) / 2) * 28;
        const xa = before === 1 && branch ? mid(1, 0) + spread : mid(before, k);
        const xb = count === 1 && branch ? mid(1, 0) + spread : mid(count, k);
        s += arrow(xa, y1, xb, y2);
      }
      const tx = mid(1, 0) + 14;
      if (op !== undefined) {
        s += fit(where, text(where, op, `steps[${i}] の op`), 15, W - 4 - tx, colors).at(tx, calc === undefined ? (y1 + y2) / 2 + 4 : y1 + 15);
        if (calc !== undefined) s += fit(where, text(where, calc, `steps[${i}] の calc`), 13, W - 4 - tx, [], { tone: 'ink2' }).at(tx, y1 + 32);
      }
      y = bottom + gap;
    }
    boxes.forEach((b, k) => (s += drawBox(b, left(count, k), widthOf(count), y, h, `steps[${i}]`, `kit-fp__box${b.strong ? ' strong' : ''}`)));
    const { aside } = boxes[0];
    if (aside) {
      onlyKeys(where, aside, ['name', 'note'], `steps[${i}] の aside`);
      const right = left(1, 0) + widthOf(1);
      const ax = right + 28;
      s += arrow(right + 2, y + h / 2, ax - 2, y + h / 2, 'dash');
      s += drawBox({ name: aside.name, formula: aside.note }, ax, W - 4 - ax, y, h, `steps[${i}] の aside`, 'kit-fp__box dash');
    }
    ys.push({ top: y, bottom: y + h });
  });
  for (const sp of spans) {
    const top = ys[sp.from].top;
    const bottom = ys[sp.to].bottom;
    const fs = 13;
    const chars = [...sp.name];
    if (chars.length * (fs + 1) > bottom - top) throw new Error(`${where} の spans の name「${sp.name}」が、指す箱の高さより長くなります。短くしてください。`);
    s += path(`M${x0 - 4} ${n(top)} H${x0 - 10} V${n(bottom)} H${x0 - 4}`);
    chars.forEach((ch, k) => {
      s += line(ch, fs, [], { bold: true }).at(10, (top + bottom) / 2 + (k - (chars.length - 1) / 2) * (fs + 1) + 5, 'middle');
    });
  }
  checkPaletteUsed(where, colors);
  const say = (b) => `${b.name}${b.value === undefined ? '' : ` ${b.value}`}`;
  const label = rows.map((r) => r.map(say).join(' と ')).join(' → ') + spans.map((sp) => `。${props.steps[sp.from].name ?? ''}からの区間は ${sp.name}`).join('');
  return svg(ys[ys.length - 1].bottom + 3, s, label);
}

/* ============================================================
 * ChainRule — 連鎖律の図
 * ============================================================ */
/**
 * trunk は出力の側から（例: L、e）。2つ目からの coef は「1つ前の文字を、この文字で偏微分した係数」。
 * branches は trunk の最後の文字につながる枝（例: a、b）。coef は枝の文字での偏微分係数、product は全部掛けた答え。
 * 記号（∂L/∂e など）は部品が v から作るので書かない。
 * @typedef {{ v: string; name?: string; formula?: string; coef?: string; example?: string }} TrunkNode
 * @typedef {{ v: string; name?: string; coef: string; example?: string; product: string; productExample?: string }} Branch
 * @param {{ caption?: string; params?: string[]; features?: string[]; trunk: TrunkNode[]; branches: Branch[] }} props
 */
export function chainRuleSvg(props) {
  const where = `<ChainRule${props.caption ? ` caption="${props.caption}"` : ''}>`;
  onlyKeys(where, props, [...COMMON, 'trunk', 'branches']);
  const colors = palette(where, props);
  const symbol = (d, what) => {
    const v = text(where, d.v, `${what} の v`);
    if (v.includes(' ')) throw new Error(`${where} の ${what} の v は1つの名前だけです（例: 'e'）。`);
    return v;
  };
  const trunk = list(where, props.trunk, 'trunk', 2).map((d, i) => {
    onlyKeys(where, d, ['v', 'name', 'formula', 'coef', 'example'], `trunk[${i}]`);
    if (i === 0 && (d.coef !== undefined || d.example !== undefined)) throw new Error(`${where} の trunk[0]（いちばん出力の側）に coef と example は書けません。`);
    if (i > 0) text(where, d.coef, `trunk[${i}] の coef`);
    return { ...d, v: symbol(d, `trunk[${i}]`) };
  });
  const branches = list(where, props.branches, 'branches').map((d, i) => {
    onlyKeys(where, d, ['v', 'name', 'coef', 'example', 'product', 'productExample'], `branches[${i}]`);
    text(where, d.coef, `branches[${i}] の coef`);
    text(where, d.product, `branches[${i}] の product`);
    return { ...d, v: symbol(d, `branches[${i}]`) };
  });
  if (branches.length > 3) throw new Error(`${where} の branches は3つまでです。`);
  const steps = trunk.slice(1);
  const withNumbers = [...steps, ...branches].filter((d) => d.example !== undefined).length + branches.filter((d) => d.productExample !== undefined).length;
  if (withNumbers !== 0 && withNumbers !== steps.length + branches.length * 2) {
    throw new Error(`${where} の例の数は、全部の example と productExample に書くか、1つも書かないかのどちらかです。`);
  }

  const inner = trunk[trunk.length - 1];
  const partial = (top, bottom) => `∂${top}/∂${bottom}`;
  const cw = (W - 8 - 12 * (branches.length - 1)) / branches.length;
  let s = '';
  let y = 3;
  const box = (d, x, w, h, what) => {
    s += rect(x, y, w, h);
    const title = d.name === undefined ? d.v : `${text(where, d.name, `${what} の name`)} ${d.v}`;
    const l = fit(where, title, 15, w - 12, colors, { bold: true });
    if (d.formula === undefined) s += l.at(x + w / 2, y + h / 2 + 5, 'middle');
    else s += l.at(x + 10, y + h / 2 + 5) + fit(where, text(where, d.formula, `${what} の formula`), 16, w - 30 - l.w, colors).at(x + w - 10, y + h / 2 + 5, 'end');
  };
  /* 矢印と、その横の偏微分係数。幅が狭い枝（3つ）では、記号と係数を2行に分ける。返すのは矢印の長さ */
  const step = (top, d, x, w, twoLines = false) => {
    const sym = partial(top, d.v);
    const lines = twoLines ? [sym, `＝ ${d.coef}`] : [`${sym} ＝ ${d.coef}`];
    const gap = 18 + 20 * lines.length + (withNumbers ? 16 : 0);
    s += arrow(x, y + 2, x, y + gap - 2);
    lines.forEach((t, i) => (s += fit(where, t, 16, w - 12, colors, { bold: true }).at(x + 12, y + 22 + i * 20)));
    if (withNumbers) s += fit(where, `いまは ${text(where, d.example, 'example')}`, 13, w - 12, [], { tone: 'ink2' }).at(x + 12, y + gap - 11);
    return gap;
  };

  const arrowX = (k) => 4 + k * (cw + 12) + (branches.length === 1 ? 70 : 12);
  branches.forEach((d, k) => box(d, 4 + k * (cw + 12), cw, 32, `branches[${k}]`));
  y += 32;
  y += Math.max(...branches.map((d, k) => step(inner.v, d, arrowX(k), 4 + k * (cw + 12) + cw - arrowX(k), branches.length === 3)));
  for (let i = trunk.length - 1; i >= 0; i--) {
    box(trunk[i], 4, W - 8, 34, `trunk[${i}]`);
    y += 34;
    if (i > 0) {
      y += step(trunk[i - 1].v, trunk[i], 74, W - 78);
    }
  }

  /* 矢印の偏微分係数を、出力の側から順に掛ける */
  y += 14;
  s += rule(y);
  y += 20;
  s += line('矢印の偏微分係数を掛ける', 13, [], { tone: 'ink2' }).at(4, y);
  const symbols = steps.map((d, i) => partial(trunk[i].v, d.v));
  const bold = { tone: 'shu', bold: true };
  for (const b of branches) {
    const head = line(partial(trunk[0].v, b.v), 16, colors, { bold: true });
    const x1 = 4 + head.w + 5;
    /* 「＝ 掛け算 ＝ 答え」を1行で書く。入らなければ、答えを次の行に送る */
    const put = (factors, answer, tail) => {
      y += 26;
      const body = `＝ ${factors.join(' × ')}`;
      const a = answer === null ? null : line(`＝ ${answer}${tail ? ` ＝ ${tail}` : ''}`, 16, [], bold);
      const room = W - 4 - x1;
      const oneLine = a && line(body, 14, []).w + 5 + a.w <= room;
      const l = fit(where, body, 16, oneLine ? room - a.w - 5 : room, colors);
      s += l.at(x1, y);
      if (!a) return;
      if (oneLine) s += a.at(x1 + l.w + 5, y);
      else {
        y += 24;
        if (a.w > room) throw new Error(`${where} の「${answer}」が長くて図に入りません。短くしてください。`);
        s += a.at(x1, y);
      }
    };
    s += head.at(4, y + 26);
    const coefs = [...steps.map((d) => d.coef), b.coef];
    /* 整理しても掛け算のまま（2e × x1 など）なら、同じ式を2回書かない */
    const same = b.product === coefs.join(' × ');
    if (branches.length === 1) {
      put([...symbols, partial(inner.v, b.v)], null);
      put(coefs, same ? null : b.product);
      if (withNumbers) put([...steps.map((d) => d.example), b.example], b.productExample);
    } else if (same) put(coefs, b.productExample ?? null);
    else put(coefs, b.product, b.productExample);
  }
  checkPaletteUsed(where, colors);
  const label = branches
    .map((b) => `${b.v} → ${[...trunk].reverse().map((d) => d.v).join(' → ')}。${partial(trunk[0].v, b.v)} ＝ ${[...symbols, partial(inner.v, b.v)].join(' × ')} ＝ ${b.product}${b.productExample ? ` ＝ ${b.productExample}` : ''}`)
    .join('。');
  return svg(y + 10, s, label);
}

/* ============================================================
 * ArrowTable — 表と、列から値を指す矢印
 * ============================================================ */
/**
 * @param {{ caption?: string; params?: string[]; features?: string[]; head: string[]; rows: string[][];
 *   arrows: { col: string; op?: string; to: string; name?: string }[]; notes?: string[] }} props
 */
export function arrowTableSvg(props) {
  const where = `<ArrowTable${props.caption ? ` caption="${props.caption}"` : ''}>`;
  onlyKeys(where, props, [...COMMON, 'head', 'rows', 'arrows', 'notes']);
  const colors = palette(where, props);
  const head = list(where, props.head, 'head', 2).map(String);
  const rows = list(where, props.rows, 'rows').map((r, i) => {
    if (!Array.isArray(r) || r.length !== head.length) {
      throw new Error(`${where} の rows[${i}] は、head と同じ${head.length}つにしてください（いまは${r?.length ?? 0}つ）。`);
    }
    return r.map((v, c) => text(where, v, `rows[${i}] の${c + 1}つ目（空のマスは答えを打つ枠に見えるので、値を書く）`));
  });

  /* 列の幅は中身で決める。入らなければ字を小さくする。余った幅は、下に字が付く矢印の列に多く配る */
  const share = head.map((t) => (list(where, props.arrows, 'arrows').some((a) => a.col === t) ? 4 : 1));
  const shares = share.reduce((a, b) => a + b, 0);
  const GAP = 12;
  let cells = null;
  for (let fs = 15; !cells; fs -= 0.5) {
    if (fs < FS_MIN) throw new Error(`${where} の表が図の幅に入りません。列を減らすか、見出しを短くしてください。`);
    const h = head.map((t) => line(t, Math.min(13, fs), colors, { bold: true }));
    const body = rows.map((r) => r.map((t) => line(t, fs, colors)));
    const ws = head.map((_, c) => Math.max(h[c].w, ...body.map((r) => r[c].w)));
    const total = ws.reduce((a, b) => a + b, 0) + GAP * (head.length - 1);
    if (total <= W - 12) cells = { h, body, ws, extra: share.map((v) => ((W - 12 - total) * v) / shares) };
  }
  const { h, body, ws, extra } = cells;
  const xs = [];
  let x = 6;
  ws.forEach((w, c) => {
    xs.push(x + (w + extra[c]) / 2);
    x += w + extra[c] + GAP;
  });

  const ROW = 28;
  let s = h.map((l, c) => l.at(xs[c], 18, 'middle')).join('') + rule(27);
  body.forEach((r, j) =>
    r.forEach((l, c) => {
      const y = 27 + j * ROW;
      s += l.at(xs[c], y + 20, 'middle');
    }),
  );
  let y = 27 + rows.length * ROW + 4;
  s += rule(y);

  const items = list(where, props.arrows, 'arrows').map((a, i) => {
    onlyKeys(where, a, ['col', 'op', 'to', 'name'], `arrows[${i}]`);
    const c = head.indexOf(a.col);
    if (c < 0) throw new Error(`${where} の arrows[${i}] の col「${a.col}」が head の中にありません。`);
    if (head.indexOf(a.col, c + 1) >= 0) throw new Error(`${where} の head に「${a.col}」が2つあり、arrows[${i}] がどちらを指すか決まりません。`);
    return { ...a, x: xs[c], i };
  });
  const spans = { op: [], to: [], name: [] };
  const put = (kind, l, px, py, what) => {
    const x1 = px - l.w / 2;
    if (x1 < 2 || x1 + l.w > W - 2 || spans[kind].some(([a, b]) => x1 < b + 6 && x1 + l.w > a - 6)) {
      throw new Error(`${where} の ${what} が、ほかの字と重なるか図からはみ出します。短くしてください。`);
    }
    spans[kind].push([x1, x1 + l.w]);
    return l.at(px, py, 'middle');
  };
  for (const a of items) {
    s += arrow(a.x, y + 5, a.x, y + 33, 'shu');
    spans.op.push([a.x - 1, a.x + 1]);
  }
  /* op は矢印の右。右の端で入らない列が1つでもあれば、全部を左にそろえる */
  const opW = (a) => line(a.op, 12.5, []).w;
  const opLeft = items.some((a) => a.op !== undefined && a.x + 8 + opW(a) > W - 2) && items.every((a) => a.op === undefined || a.x - 8 - opW(a) >= 2);
  for (const a of items) {
    const to = line(text(where, a.to, `arrows[${a.i}] の to`), /^[−\d.]+$/.test(a.to) ? 20 : 15, [], { tone: 'shu', bold: true });
    s += put('to', to, a.x, y + 53, `arrows[${a.i}] の to`);
    if (a.op !== undefined) {
      const op = line(text(where, a.op, `arrows[${a.i}] の op`), 12.5, [], { tone: 'ink2' });
      const right = !opLeft && a.x + 8 + op.w <= W - 2;
      s += put('op', op, right ? a.x + 8 + op.w / 2 : a.x - 8 - op.w / 2, y + 23, `arrows[${a.i}] の op`);
    }
    if (a.name !== undefined) {
      const name = line(text(where, a.name, `arrows[${a.i}] の name`), 13, [], { tone: 'shu', bold: true });
      const nx = Math.min(Math.max(a.x, name.w / 2 + 4), W - name.w / 2 - 4);
      s += put('name', name, nx, y + 73, `arrows[${a.i}] の name`);
    }
  }
  y += items.some((a) => a.name !== undefined) ? 80 : 60;
  for (const note of props.notes ?? []) {
    y += 19;
    s += fit(where, text(where, note, 'notes'), 12.5, W - 8, colors).at(4, y);
  }
  checkPaletteUsed(where, colors);
  const label = `表。${[head, ...rows].map((r) => r.map((t) => t || '（空）').join('、')).join(' / ')}。${items.map((a) => `${a.col} から ${a.to}${a.name ? `（${a.name}）` : ''}`).join('、')}`;
  return svg(y + 8, s, label);
}

/* ============================================================
 * ArrayFlow — 配列と、その計算
 * ============================================================ */
/**
 * lines は図の行。1行の中に、配列・1つの数・演算の記号（文字列）を左から並べる。
 * @typedef {string | number} Cell
 * @typedef {{ name?: string; values: Cell | Cell[] | Cell[][]; vertical?: boolean; rows?: string[]; cols?: string[];
 *   shape?: string; mark?: true | { rows?: number[]; cols?: number[] } }} ArrayItem
 * @param {{ caption?: string; params?: string[]; features?: string[]; lines: (string | ArrayItem)[][]; notes?: string[] }} props
 */
export function arrayFlowSvg(props) {
  const where = `<ArrayFlow${props.caption ? ` caption="${props.caption}"` : ''}>`;
  onlyKeys(where, props, [...COMMON, 'lines', 'notes']);
  const colors = palette(where, props);

  const read = (item, what) => {
    if (typeof item === 'string') {
      const op = text(where, item, what);
      return op.startsWith('→') ? { op, arrow: true, label: op.slice(1).trim() } : { op };
    }
    onlyKeys(where, item, ['name', 'values', 'vertical', 'rows', 'cols', 'shape', 'mark'], what);
    const { values } = item;
    const scalar = !Array.isArray(values);
    const flat = scalar || !Array.isArray(values[0]);
    if (!scalar && values.length === 0) throw new Error(`${where} の ${what} の values が空です。`);
    if (item.vertical !== undefined && (scalar || !flat)) throw new Error(`${where} の ${what} の vertical は、1次元の配列にだけ書けます。`);
    const grid = (scalar ? [[values]] : !flat ? values : item.vertical ? values.map((v) => [v]) : [values]).map((r, i) => {
      if (!Array.isArray(r) || r.length === 0) throw new Error(`${where} の ${what} の values の${i + 1}行目が並びになっていません。`);
      return r.map((v) => text(where, typeof v === 'number' ? String(v).replace('-', '−') : v, `${what} の values の${i + 1}行目`));
    });
    if (grid.some((r) => r.length !== grid[0].length)) throw new Error(`${where} の ${what} の values は、行ごとの数をそろえてください。`);
    for (const [key, count] of [['rows', grid.length], ['cols', grid[0].length]]) {
      if (item[key] !== undefined && list(where, item[key], `${what} の ${key}`).length !== count) {
        throw new Error(`${where} の ${what} の ${key} は${count}つ書いてください（いまは${item[key].length}つ）。`);
      }
    }
    /* 形は部品が数える。「…」で略した配列だけ、書き手が書く */
    const omitted = grid.flat().includes('…');
    const counted = scalar ? null : flat ? `(${values.length},)` : `(${grid.length}, ${grid[0].length})`;
    if (omitted && item.shape === undefined) throw new Error(`${where} の ${what} は「…」で略しているので、shape に略す前の形を書いてください（例: shape: '(30, 2)'）。`);
    if (!omitted && item.shape !== undefined) throw new Error(`${where} の ${what} の shape は書かないでください。略していない配列の形は、部品が数えて出します。`);
    const { mark } = item;
    if (mark !== undefined && mark !== true) {
      onlyKeys(where, mark, ['rows', 'cols'], `${what} の mark`);
      for (const [key, count] of [['rows', grid.length], ['cols', grid[0].length]]) {
        for (const k of mark[key] ?? []) if (!(Number.isInteger(k) && k >= 1 && k <= count)) throw new Error(`${where} の ${what} の mark の ${key} は、1 から ${count} の番号で書いてください。`);
      }
    }
    const marked = (r, c) => mark === true || (mark !== undefined && (mark.rows?.includes(r + 1) ?? true) && (mark.cols?.includes(c + 1) ?? true));
    return { ...item, grid, marked, shape: omitted ? text(where, item.shape, `${what} の shape`) : counted };
  };

  /* 1つの配列の寸法。数の箱の真ん中を基準に、左右と上下に要る長さを出す */
  const CELL_H = 26;
  const FS_LABEL = 12.6; // 行・列の名前と形。問題文の中（幅が狭く、0.875倍になる）でも 11px を下回らない
  const measure = (it, fs) => {
    if (it.op !== undefined) {
      const l = it.arrow ? (it.label ? line(it.label, Math.min(fs, 14), colors) : null) : line(it.op, 18, colors, { bold: true });
      return { ...it, l, w: it.arrow ? 24 + (l ? l.w + 5 : 0) : l.w, up: 10, down: 10 };
    }
    const tone = colors.find((c) => c.name === it.name)?.tone ?? '';
    const cells = it.grid.map((r) => r.map((v) => line(v, fs, [], { tone })));
    const cols = it.cols?.map((t) => line(text(where, t, 'cols'), FS_LABEL, colors));
    const rows = it.rows?.map((t) => line(text(where, t, 'rows'), FS_LABEL, colors));
    const cw = Math.max(28, ...cells.flat().map((l) => l.w + 10), ...(cols ?? []).map((l) => l.w + 6));
    const gw = cw * it.grid[0].length;
    const gh = CELL_H * it.grid.length;
    const name = it.name === undefined ? null : line(text(where, it.name, 'name'), 13.5, colors, { bold: true });
    const shape = it.shape === null ? null : line(`形 ${it.shape}`, FS_LABEL, [], { tone: 'ink2' });
    const over = Math.max(0, ((name?.w ?? 0) - gw) / 2, ((shape?.w ?? 0) - gw) / 2);
    const left = Math.max(over, rows ? Math.max(...rows.map((l) => l.w)) + 5 : 0);
    return { ...it, cells, cols, rows, cw, gw, gh, name, shape, left, w: left + gw + over, up: gh / 2 + (cols ? 17 : 0) + (name ? 20 : 0), down: gh / 2 + (shape ? 18 : 0) };
  };

  let s = '';
  let y = 2;
  const GAP = 8;
  const all = list(where, props.lines, 'lines').map((ln, i) => list(where, ln, `lines[${i}]`).map((it, j) => read(it, `lines[${i}][${j}]`)));
  all.forEach((items, i) => {
    let row = null;
    for (let fs = 15; !row; fs -= 0.5) {
      if (fs < FS_MIN) throw new Error(`${where} の lines[${i}] が図の幅に入りません。途中で次の行に分けるか、行と列の名前を短くしてください。`);
      const m = items.map((it) => measure(it, fs));
      if (m.reduce((a, it) => a + it.w, 0) + GAP * (m.length - 1) <= W - 8) row = m;
    }
    let x = (W - row.reduce((a, it) => a + it.w, 0) - GAP * (row.length - 1)) / 2;
    const cy = y + Math.max(...row.map((it) => it.up));
    for (const it of row) {
      if (it.op !== undefined) {
        if (it.arrow) s += arrow(x, cy, x + 24, cy) + (it.l ? it.l.at(x + 29, cy + 5) : '');
        else s += it.l.at(x, cy + 6);
      } else {
        const x1 = x + it.left;
        const y1 = cy - it.gh / 2;
        s += rect(x1, y1, it.gw, it.gh);
        it.grid.forEach((r, j) => r.forEach((_, k) => {
          if (it.marked(j, k)) s += rect(x1 + k * it.cw + 1.5, y1 + j * CELL_H + 1.5, it.cw - 3, CELL_H - 3, 'kit-fp__cell');
        }));
        for (let j = 1; j < it.grid.length; j++) s += `<line class="kit-fp__rule" x1="${n(x1 + 1)}" x2="${n(x1 + it.gw - 1)}" y1="${n(y1 + j * CELL_H)}" y2="${n(y1 + j * CELL_H)}"/>`;
        for (let k = 1; k < it.grid[0].length; k++) s += `<line class="kit-fp__rule" x1="${n(x1 + k * it.cw)}" x2="${n(x1 + k * it.cw)}" y1="${n(y1 + 1)}" y2="${n(y1 + it.gh - 1)}"/>`;
        it.cells.forEach((r, j) => r.forEach((l, k) => (s += l.at(x1 + (k + 0.5) * it.cw, y1 + j * CELL_H + 18, 'middle'))));
        it.cols?.forEach((l, k) => (s += l.at(x1 + (k + 0.5) * it.cw, y1 - 6, 'middle')));
        it.rows?.forEach((l, j) => (s += l.at(x1 - 5, y1 + j * CELL_H + 17, 'end')));
        if (it.name) s += it.name.at(x1 + it.gw / 2, y1 - (it.cols ? 24 : 7), 'middle');
        if (it.shape) s += it.shape.at(x1 + it.gw / 2, y1 + it.gh + 15, 'middle');
      }
      x += it.w + GAP;
    }
    y = cy + Math.max(...row.map((it) => it.down)) + 14;
  });
  y -= 14;
  for (const note of props.notes ?? []) {
    y += 20;
    s += fit(where, text(where, note, 'notes'), 13, W - 8, colors).at(4, y);
  }
  checkPaletteUsed(where, colors);
  const say = (it) => it.op ?? `${it.name ?? ''} ${it.grid.length > 1 && it.grid[0].length > 1 ? `[${it.grid.map((r) => `[${r.join(' ')}]`).join(' ')}]` : `[${it.grid.flat().join(' ')}]`}`.trim();
  return svg(y + 8, s, all.map((ln) => ln.map(say).join(' ')).join(' '));
}

/* ============================================================
 * LineMove — a か b を h 増やしたときの直線（データの確かめだけ）
 * ============================================================ */
/** 図の中の h。見えるように大きめに描く */
export const LINE_MOVE_H = 0.8;
/**
 * @param {{ caption?: string; a: number; b: number; x: number; y: number; move: 'a' | 'b' }} props
 */
export function checkLineMove(props) {
  const where = `<LineMove move="${props.move ?? ''}">`;
  onlyKeys(where, props, ['caption', 'a', 'b', 'x', 'y', 'move']);
  if (props.move !== 'a' && props.move !== 'b') throw new Error(`${where} の move は "a" か "b" です。`);
  for (const k of ['a', 'b', 'x', 'y']) {
    if (typeof props[k] !== 'number' || !Number.isFinite(props[k])) throw new Error(`${where} の ${k} が数ではありません。${k}={3} のように波括弧で渡してください。`);
  }
  const { a, b, x, y, move } = props;
  const after = a * x + b + LINE_MOVE_H * (move === 'a' ? x : 1);
  if (!(a >= 0 && b >= 0 && x > 0 && a * x + b > 0 && after < y * 0.85)) {
    throw new Error(`${where} は、a・b が0以上、x が正で、動かしたあとの予測も実際の値 y より十分下にあるデータだけを描けます。`);
  }
}

/** 検査27 が使う表。部品の名前 → データを渡すと、おかしければ Error を投げる関数 */
export const FIGURE_PARTS = {
  NamedFormula: namedFormulaSvg,
  CalcFlow: calcFlowSvg,
  ChainRule: chainRuleSvg,
  ArrowTable: arrowTableSvg,
  ArrayFlow: arrayFlowSvg,
  LineMove: checkLineMove,
};
