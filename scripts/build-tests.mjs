/**
 * 課題の期待値をビルド時に作る（20-platform.md 第4.2節）。
 *
 * 模範解答をブラウザに配らないための仕組み。
 *   - 模範解答は src/content/lessons/<章>/solutions/<課題のid>.py
 *   - このスクリプトが模範解答を Pyodide で走らせ、tests の expect を埋める
 *   - 生成物 src/generated/lesson-data.json だけがブラウザに渡る
 *
 * ついでに <Run> の out（併記した実行結果）が実際の出力と合っているかも確かめる。
 * 本文に嘘の実行結果が載ったまま公開されるのを止めるため。
 *
 * 模範解答をすべてここで読むので、使い回しの照合もここでやる
 * （10-lesson-and-writing.md 第3.5節「組む」は書き写しにしない）。
 *
 *   node scripts/build-tests.mjs
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { evalAttribute, exampleLeak, parseLesson } from './parse-lesson.mjs';
import { execPython } from './pyodide-node.mjs';
import { buildSectionRefs, sectionHref, sectionLabel } from './section-refs.mjs';
import { loadGlossary } from './glossary.mjs';
import { MEMBERS_ONLY_CHAPTERS } from './parts.mjs';
import { PYTHON_TOOLS } from './python-tools.mjs';
import { formRuleProblems, formTest, formulaProgram, formulaVerdict, isFormKind } from '../src/lesson/exercise-forms.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const LESSONS_DIR = join(ROOT, 'src', 'content', 'lessons');
/* 「今週の演習」（20-platform.md 第19章）。模範解答は章ごとではなく1か所にまとめる（第19.2節） */
const WEEKLY_DIR = join(ROOT, 'src', 'content', 'weekly');
const WEEKLY_SOLUTIONS_DIR = join(WEEKLY_DIR, 'solutions');
/* 練習問題集（20-platform.md 第25.5節）。模範解答は今週の演習と同じく1か所にまとめる */
const PRACTICE_DIR = join(ROOT, 'src', 'content', 'practice');
const PRACTICE_SOLUTIONS_DIR = join(PRACTICE_DIR, 'solutions');
/* 節に添えるファイル（design/spec/57-lesson-files.md） */
const LESSON_FILES_DIR = join(ROOT, 'src', 'lesson', 'files');
const OUT_DIR = join(ROOT, 'src', 'generated');
const OUT_FILE = join(OUT_DIR, 'lesson-data.json');
/* 「第N章M節」の行き先（20-platform.md 第15.2節）。採点画面の Inline（src/lesson/ui/shared.tsx）が読む。
   本文（MDX）側の自動リンクは scripts/remark-section-links.mjs が同じ元を自分で読んで作る */
const SECTION_REFS_FILE = join(OUT_DIR, 'section-refs.json');
/* 用語の検索の引く表（20-platform.md 第18章）。src/components/lesson/TermPanel.astro と
   src/lesson/term-search.ts が読む。ページの中では表を組み立てない（第18.3節）。 */
const SEARCH_INDEX_FILE = join(OUT_DIR, 'search-index.json');

function listMdx(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...listMdx(full));
    else if (name.endsWith('.mdx')) out.push(full);
  }
  return out;
}

const failures = [];
function fail(where, message) {
  failures.push(`${where}  ${message}`);
}

/** 画面に出す名前。落ちたときのメッセージを読む人向け（10-lesson-and-writing.md 第3章） */
const STAGE = { trace: '例題', modify: '練習問題', build: '演習問題', type: '練習問題', choose: '確認問題', fill: '練習問題', formula: '練習問題' };

/**
 * 模範解答の .py が要る型。
 * type（打つ練習）と choose（選ぶ練習）は Python を動かさないので置かない（第11.4節）。
 * 期待値は書き手が書いた expect / correct をそのまま載せる。
 */
const NEEDS_SOLUTION = new Set(['trace', 'modify', 'build']);

/**
 * 空白と改行を落とす。インデントの深さ・行内の空白の数・空行・改行の位置の違いを無視する。
 * 文字列の中の空白まで落ちるので、`"a b"` と `"ab"` は同じと見なす。
 * 写したかどうかを見るための照合なので、そこまで似ていれば拾ってよい。
 */
function squash(code) {
  return String(code ?? '').replace(/\s+/g, '');
}

/** 第3.5節の照合。空白と改行の違いを除いて同じか。 */
function sameCode(a, b) {
  const x = squash(a);
  return x.length > 0 && x === squash(b);
}

/**
 * 新しい形の組む問題（20-platform.md 第23.2節）で、問題文に出力例を手で書いていないか。
 * 出力例は判定のケース1の期待値から画面が作る。check-lessons / check-weekly も
 * 生成済みの lesson-data.json で同じことを見るが、そちらはこのスクリプトより先に走るので、
 * いま作った期待値で見るのはここだけである（clone した直後は lesson-data.json が無い）。
 */
function checkExampleLeak(rel, e, tests) {
  if (e.form !== 'new' || tests.length === 0) return;
  const leak = exampleLeak(e.prompt, tests[0].expect);
  if (leak) {
    fail(`${rel}:${e.line}`, `${e.id} の問題文に出力例の「${leak}」がそのまま書いてあります。出力例は判定のケース1から自動で出すので、問題文からは消してください（第23.2節）`);
  }
}

/** ``` で囲んだコードを拾う。例題の「打つコード」は問題文の中にある。 */
function fencedCode(text) {
  const out = [];
  const re = /```[^\n]*\n([\s\S]*?)```/g;
  let m;
  while ((m = re.exec(text)) !== null) out.push(m[1]);
  return out;
}

/** 実行が失敗していたら、そのまま止める。模範解答が動かないまま出荷しないため。 */
function describeError(result) {
  const e = result.error;
  if (!e) return null;
  if (e.kind === 'timeout') return '5秒で止まりました';
  if (e.kind === 'input-empty') return '入力欄が足りません';
  if (e.kind === 'no-function') return `関数 ${e.fn} が定義されていません`;
  return `${e.display}${e.line ? `（${e.line}行目）` : ''}`;
}

/** text の中に part が何回出てくるか（重ならない数え方） */
function countOf(text, part) {
  return String(text ?? '').split(part).length - 1;
}

/** from → to をすべて当てる。src/lesson/grade.ts の applyVary と同じ規則 */
function applyVary(code, vary) {
  return vary.reduce((c, v) => c.split(v.from).join(v.to), code);
}

/**
 * データの行の差し替え（20-platform.md 第4.4節）。vary の無い課題には何も足さない。
 * 各 from が starter と模範解答にちょうど1回ずつ出てくるかを確かめ、差し替えた模範解答を
 * 各テストと同じ入力で走らせて、差し替えたときの期待値（tests と同じ並び）を作る。
 * 差し替えても期待値が変わらないテストがあれば止める（抜け道を塞げていないので）。
 */
async function buildVary(rel, e, solution, tests, exec) {
  const raw = evalAttribute(e.rawAttrs.vary);
  if (raw === undefined) return {};
  const where = `${rel}:${e.line}`;
  if (!Array.isArray(raw) || raw.length === 0 ||
      !raw.every((v) => v && typeof v.from === 'string' && v.from !== '' && typeof v.to === 'string')) {
    fail(where, `${e.id} の vary は [{ from: '…', to: '…' }] の形で書いてください`);
    return {};
  }
  if (typeof e.starter !== 'string' || !solution) {
    fail(where, `${e.id} の vary は、starter と模範解答のある課題にだけ付けられます`);
    return {};
  }
  let ok = true;
  const vary = [];
  for (const v of raw) {
    const inStarter = countOf(e.starter, v.from);
    const inSolution = countOf(solution, v.from);
    if (inStarter !== 1 || inSolution !== 1) {
      fail(where, `${e.id} の vary の from「${v.from}」が、starter に${inStarter}回・模範解答に${inSolution}回出てきます。どちらにもちょうど1回ずつ出てくる文字列にしてください`);
      ok = false;
      continue;
    }
    const line = e.starter.slice(0, e.starter.indexOf(v.from)).split('\n').length;
    vary.push({ from: v.from, to: v.to, line });
  }
  if (!ok) return {};

  const varied = applyVary(solution, vary);
  const varyExpects = [];
  for (let i = 0; i < tests.length; i++) {
    const t = tests[i];
    if (t.kind !== 'stdout' && t.kind !== 'call') {
      fail(where, `${e.id} の vary は、tests が stdout か call の課題にだけ付けられます`);
      return {};
    }
    // 元の期待値を作ったときと同じ入力で走らせる（call の stdin は tests には載らないので書き手の側から取る）
    const stdin = e.tests[i]?.stdin;
    const result = await exec(
      t.kind === 'call' ? { code: varied, stdin, call: { fn: t.fn, args: t.args } } : { code: varied, stdin },
    );
    const err = describeError(result);
    if (err) {
      fail(where, `${e.id} の vary で差し替えた模範解答が tests[${i}] で動きません: ${err}`);
      return {};
    }
    const expect = t.kind === 'call' ? result.value : result.stdout;
    const same = t.kind === 'call'
      ? JSON.stringify(expect) === JSON.stringify(t.expect)
      : normalize(expect) === normalize(t.expect);
    if (same) {
      fail(where, `${e.id} の vary で差し替えても、tests[${i}] の期待値が変わりません。答えが変わる差し替えにしてください`);
      return {};
    }
    varyExpects.push(expect);
  }
  return { vary, varyExpects };
}

/**
 * 数の枠（kind="fill"）と式の組み立て（kind="formula"）の判定データ（20-platform.md 第27章）。模範解答の .py は無い。
 * 書き手が間違えないための検査をして、書き手の属性から tests を1件作る。
 *   - fill: □ の数と answers の数が同じ。正解で埋めると括弧の対応が取れている
 *   - formula: answer が tokens だけで書ける。vars の値で answer が計算できる（Pyodide で、正解の式どうしを比べて same になる）
 * 問題があれば fail して空を返す。
 */
async function buildFormTests(rel, e) {
  const where = `${rel}:${e.line}`;
  const problems = formRuleProblems(e);
  for (const p of problems) fail(where, `${e.id}: ${p}`);
  if (problems.length > 0) return [];
  if (e.kind === 'formula') {
    const result = await execPython({ code: formulaProgram(e.answer, e.answer, e.vars) });
    const err = describeError(result);
    if (err || formulaVerdict(result.stdout) !== 'same') {
      fail(where, `${e.id}: answer「${e.answer}」が vars の値で計算できません: ${err ?? (String(result.stdout).trim() || '結果が読めません')}（負の数の log や 0 で割るなら、vars の kind を prob や positive にします）`);
      return [];
    }
  }
  return [formTest(e.kind, e)];
}

const files = listMdx(LESSONS_DIR).sort();
const lessons = {};
/* 教材の順（course order）で節を集める。検索の索引（第18章）が使う。
   files は既にソート済みなので、この配列に積む順がそのまま教材の順になる
   （scripts/check-lessons.mjs の codeOf と同じ前提）。 */
const courseSections = [];
const chapterCounts = new Map();
/* みんなの予想ボード（<Guess>。design/spec/53-ml-intro.md 第7節）。id → 問い・答え・どの節か。
   サーバ（src/server/guess.ts）が、この表に無い id を断るのと、答え合わせのあとに答えを返すのに使う。
   lesson-data.json の最上位の `guesses` に書く（節のページに埋め込むのは節ごとの分だけなので、ここは埋め込まれない） */
const guesses = {};
/* 規則の正解率ランキング（<RuleBoard>。design/spec/53-ml-intro.md 第9節）。id → どの節か。
   サーバ（src/server/rule-board.ts）が、この表に無い id を断るのと、章の公開を見るのに使う。`guesses` と同じく最上位に書く */
const ruleBoards = {};
/* スライド（frontmatter の slides と本文の <Slides deck>。design/spec/53-ml-intro.md 第10節）。名前 → どの節か。
   サーバ（src/server/slides.ts）が、この表に無い名前を断るのと、章の公開を見るのに使う。`guesses` と同じく最上位に書く */
const slideDecks = {};

for (const file of files) {
  const rel = relative(ROOT, file).replace(/\\/g, '/');
  const lesson = parseLesson(readFileSync(file, 'utf8'), rel);
  const lessonId = lesson.data?.id;
  if (!lessonId) {
    fail(rel, 'frontmatter に id がありません');
    continue;
  }

  {
    const chapter = String(lesson.data.chapter ?? '');
    const indexInChapter = chapterCounts.get(chapter) ?? 0;
    chapterCounts.set(chapter, indexInChapter + 1);
    const entryId = rel.replace(/^src\/content\/lessons\//, '').replace(/\.mdx$/, '');
    /* メンバーだけの章（design/spec/53-ml-intro.md 第6節）。検索の索引は誰でも読む静的なファイルなので、
       節の題と「やってみる」のコードを入れない（用語の札の行き先には「タイタニック1」とだけ出る） */
    const membersOnly = MEMBERS_ONLY_CHAPTERS.includes(chapter);
    courseSections.push({
      order: courseSections.length,
      lessonId,
      chapter,
      membersOnly,
      href: sectionHref(entryId),
      label: sectionLabel(chapter, indexInChapter),
      title: membersOnly ? '' : String(lesson.data.title ?? ''),
      terms: Array.isArray(lesson.data.terms) ? lesson.data.terms : [],
      // 「やってみる」に置かれた <Run> だけ（第18.3節の「使い方の例」の元）。書き出しはしない
      tryRuns: membersOnly ? [] : lesson.runs.filter((r) => r.section === 'やってみる'),
    });
    for (const g of lesson.guesses) {
      guesses[g.id] = { lessonId, chapter, question: g.question, unit: g.unit, answer: g.answer, answerNote: g.answerNote };
    }
    for (const b of lesson.ruleBoards) {
      ruleBoards[b.id] = { lessonId, chapter };
    }
    if (typeof lesson.data.slides === 'string') {
      slideDecks[lesson.data.slides] = { lessonId, chapter };
    }
    // 本文の中に置いたスライド（<Slides deck="…" />。2026-09-29）
    for (const m of lesson.slides) {
      if (typeof m.deck === 'string') slideDecks[m.deck] = { lessonId, chapter };
    }
  }

  /* 節に添えたファイル（design/spec/57-lesson-files.md 第3.3節）。この節の実行はすべて、ブラウザと同じく
     ファイルをいまのフォルダに置いてから走らせる。files の無い節では何も置かない（前の節のものも消える） */
  const fileNames = Array.isArray(lesson.data.files) ? lesson.data.files : [];
  const lessonFiles = [];
  for (const name of fileNames) {
    try {
      lessonFiles.push({ name, data: readFileSync(join(LESSON_FILES_DIR, name)) });
    } catch {
      fail(rel, `files に書いたファイルがありません: src/lesson/files/${name}`);
    }
  }
  const execLesson = (request) => execPython({ ...request, files: lessonFiles });

  // <Run> の out の照合
  for (const run of lesson.runs) {
    if (run.out === undefined && run.error === undefined) continue;
    if (run.out !== undefined && run.error !== undefined) {
      fail(`${rel}:${run.line}`, '<Run> に out と error の両方があります。どちらか一方です');
      continue;
    }
    const result = await execLesson({ code: run.code, stdin: run.stdin });
    /* エラーそのものが題材の節がある（第6.1節 エラーメッセージの読み方）。
       そこでは <Run> が失敗するのが正しい。読み手は ▶ を押して、説明が指している
       メッセージを自分の目で見る。 */
    if (run.error !== undefined) {
      const e = result.error;
      if (!e || e.kind !== 'python') {
        fail(`${rel}:${run.line}`, '<Run> に error がありますが、このコードはエラーになりません');
        continue;
      }
      const head = run.error.split('\n').map((l) => l.trim()).filter((l) => l.length > 0).pop() ?? '';
      if (!e.display.startsWith(head)) {
        fail(
          `${rel}:${run.line}`,
          `<Run> の error が実際と違います。error=${JSON.stringify(head)} 実際=${JSON.stringify(e.display)}`,
        );
      }
      continue;
    }
    const err = describeError(result);
    if (err) {
      fail(`${rel}:${run.line}`, `<Run> のコードが動きません: ${err}`);
      continue;
    }
    if (normalize(result.stdout) !== normalize(run.out)) {
      fail(
        `${rel}:${run.line}`,
        `<Run> の out が実行結果と違います。out=${JSON.stringify(run.out)} 実際=${JSON.stringify(result.stdout)}`,
      );
    }
  }

  const exercises = {};
  const solutions = [];
  for (const e of lesson.exercises) {
    let solution = null;
    if (NEEDS_SOLUTION.has(e.kind)) {
      const solutionPath = join(dirname(file), 'solutions', `${e.id}.py`);
      try {
        solution = readFileSync(solutionPath, 'utf8');
      } catch {
        fail(`${rel}:${e.line}`, `模範解答がありません: ${relative(ROOT, solutionPath).replace(/\\/g, '/')}`);
        continue;
      }
      solutions.push({ id: e.id, kind: e.kind, line: e.line, code: solution });

      for (const forbidden of e.forbid) {
        if (solution.includes(forbidden)) {
          fail(`${rel}:${e.line}`, `模範解答が、問題文で禁じた書き方「${forbidden}」を使っています`);
        }
      }
    }

    // 数の枠・式の組み立て（第27章）は tests を書かない。書き手の属性から作る
    const tests = isFormKind(e.kind) ? await buildFormTests(rel, e) : [];
    for (let i = 0; !isFormKind(e.kind) && i < e.tests.length; i++) {
      const test = e.tests[i];

      // 第0章の判定（第11.4節）。模範解答を走らせず、書き手の書いた値をそのまま載せる
      if (test.kind === 'text') {
        if (typeof test.expect !== 'string' || test.expect.trim() === '') {
          fail(`${rel}:${e.line}`, `tests[${i}] の expect に、打つ見本の文字列を書いてください`);
          continue;
        }
        tests.push({ kind: 'text', expect: test.expect });
        continue;
      }
      if (test.kind === 'choice') {
        if (!Number.isInteger(test.correct) || test.correct < 1) {
          fail(`${rel}:${e.line}`, `tests[${i}] の correct は1から数えた選択肢の番号です: ${test.correct}`);
          continue;
        }
        tests.push({ kind: 'choice', correct: test.correct });
        continue;
      }
      if (!solution) {
        fail(`${rel}:${e.line}`, `kind="${e.kind}" の tests[${i}] は text か choice です: ${test.kind}`);
        continue;
      }
      if (test.expect !== undefined) {
        fail(`${rel}:${e.line}`, `tests[${i}] に expect が書かれています。expect はビルド時に模範解答から作ります`);
        continue;
      }
      if (test.kind === 'stdout') {
        const result = await execLesson({ code: solution, stdin: test.stdin });
        const err = describeError(result);
        if (err) {
          fail(`${rel}:${e.line}`, `模範解答が tests[${i}] で動きません: ${err}`);
          continue;
        }
        tests.push({ kind: 'stdout', stdin: test.stdin, expect: result.stdout });
      } else if (test.kind === 'call') {
        const result = await execLesson({
          code: solution,
          stdin: test.stdin,
          call: { fn: test.fn, args: test.args ?? [] },
        });
        const err = describeError(result);
        if (err) {
          fail(`${rel}:${e.line}`, `模範解答が tests[${i}] で動きません: ${err}`);
          continue;
        }
        tests.push({ kind: 'call', fn: test.fn, args: test.args ?? [], expect: result.value });
      } else {
        fail(`${rel}:${e.line}`, `tests[${i}] の kind は stdout か call です: ${test.kind}`);
      }
    }

    /* starter のまま通ってしまう「変える」課題を落とす（10-lesson-and-writing.md 第3.9節）。
       問題文を「出力を指定して値を決めさせる」形に直すとき、starter の初期値が
       すでにその出力だと、読み手は何もせずに通る。**目で見ても気づきにくい。**
       模範解答はここで走らせているので、starter も走らせて確かめる。 */
    if (e.kind === 'modify' && e.starter && tests.length > 0 && tests.every((t) => t.kind === 'stdout')) {
      let asIs = true;
      for (const t of tests) {
        const r = await execLesson({ code: e.starter, stdin: t.stdin });
        if (describeError(r) || r.stdout !== t.expect) {
          asIs = false;
          break;
        }
      }
      if (asIs) {
        fail(`${rel}:${e.line}`, `${e.id} は starter のままで通ります。読み手が何もしなくても正解になる課題です（第3.9節）`);
      }
    }

    checkExampleLeak(rel, e, tests);

    const varyData = await buildVary(rel, e, solution, tests, execLesson);

    exercises[e.id] = {
      id: e.id,
      kind: e.kind,
      tests,
      hints: e.hints,
      forbid: e.forbid,
      /* 付いている課題にだけ載せる。ほかの節の生成物は1文字も変わらない（第11.7節） */
      ...(e.requirePaste ? { requirePaste: true } : {}),
      ...varyData,
    };
  }

  // 模範解答の使い回しの照合（10-lesson-and-writing.md 第3.5節）。
  // 「変える」の答えと「組む」の答えが1文字も違わない事故が起きたので、人の目に頼らない。
  for (let i = 0; i < solutions.length; i++) {
    for (let j = i + 1; j < solutions.length; j++) {
      const [a, b] = [solutions[i], solutions[j]];
      if (!sameCode(a.code, b.code)) continue;
      fail(
        `${rel}:${b.line}`,
        `${STAGE[b.kind] ?? b.kind} ${b.id} の模範解答が、${STAGE[a.kind] ?? a.kind} ${a.id} の模範解答と同じです（空白と改行の違いを除いて）`,
      );
    }
  }

  // 「組む」は書き写しにしない（第3.5節）。同じ節の <Run> や例題の「打つコード」を
  // そのまま写して通る形になっていないか。
  const traceCode = lesson.exercises
    .filter((e) => e.kind === 'trace')
    .flatMap((e) => fencedCode(e.prompt).map((code) => ({ id: e.id, code })));
  for (const b of solutions.filter((s) => s.kind === 'build')) {
    for (const run of lesson.runs) {
      if (sameCode(b.code, run.code)) {
        fail(`${rel}:${b.line}`, `演習問題 ${b.id} の模範解答が、${run.line}行目の <Run> のコードと同じです`);
      }
    }
    for (const t of traceCode) {
      if (sameCode(b.code, t.code)) {
        fail(`${rel}:${b.line}`, `演習問題 ${b.id} の模範解答が、例題 ${t.id} の打つコードと同じです`);
      }
    }
  }

  /* 文字が違っても、<Run> を貼って通るなら書き写しである。第5.3節の課題が
     <Run> と関数名・引数・デフォルト値まで同じで、後ろの print 2行のぶんだけ上の照合をすり抜けた。 */
  for (const e of lesson.exercises.filter((x) => x.kind === 'build')) {
    const tests = exercises[e.id]?.tests ?? [];
    if (tests.length === 0) continue;
    for (const run of lesson.runs) {
      if (run.error !== undefined) continue;
      let passes = true;
      for (const t of tests) {
        const r = await execLesson(
          t.kind === 'call'
            ? { code: run.code, stdin: t.stdin, call: { fn: t.fn, args: t.args } }
            : { code: run.code, stdin: t.stdin },
        );
        const ok = !describeError(r) &&
          (t.kind === 'call' ? JSON.stringify(r.value) === JSON.stringify(t.expect) : normalize(r.stdout) === normalize(t.expect));
        if (!ok) {
          passes = false;
          break;
        }
      }
      if (passes) {
        fail(`${rel}:${run.line}`, `演習問題 ${e.id} が、この <Run> のコードをそのまま出すと通ります（第3.5節）`);
      }
    }
  }

  lessons[lessonId] = {
    lessonId,
    title: lesson.data.title ?? '',
    exerciseIds: lesson.exercises.map((e) => e.id),
    exercises,
    /* 付いている節にだけ載せる。ほかの節の生成物は1文字も変わらない。節の画面がこれを見てファイルを取りに行く */
    ...(fileNames.length > 0 ? { files: fileNames } : {}),
  };
}

/** 出力の比較の緩さ（第4.4節）: 行末の空白と末尾の改行を無視する。 */
function normalize(text) {
  return String(text ?? '')
    .split('\n')
    .map((line) => line.replace(/[ \t]+$/, ''))
    .join('\n')
    .replace(/\n+$/, '');
}

/* --- 「今週の演習」（20-platform.md 第19章） -------------------------------------------
   節と同じしくみで期待値を作るが、courseSections（進み具合の百分率。第17章）には
   数えない（第19.2節）。構造は「はじめに」＋「課題」だけなので <Run> の
   照合は無い。模範解答は src/content/weekly/solutions/<課題のid>.py に1か所だけ置く。
   構造・道具の台帳・用語集などの規約は scripts/check-weekly.mjs が別に見る。 */
/**
 * 今週の演習と練習問題集（第25.5節）の1問ぶん。模範解答（無ければ null）から期待値を作る。
 * 節（lessons）の同じ処理は上にそのまま残してある（<Run> や starter の照合が絡むため）。
 */
async function buildSetTests(rel, e, solution) {
  if (isFormKind(e.kind)) return buildFormTests(rel, e);
  const tests = [];
  for (let i = 0; i < e.tests.length; i++) {
    const test = e.tests[i];
    if (test.kind === 'text') {
      if (typeof test.expect !== 'string' || test.expect.trim() === '') {
        fail(`${rel}:${e.line}`, `tests[${i}] の expect に、打つ見本の文字列を書いてください`);
        continue;
      }
      tests.push({ kind: 'text', expect: test.expect });
      continue;
    }
    if (test.kind === 'choice') {
      if (!Number.isInteger(test.correct) || test.correct < 1) {
        fail(`${rel}:${e.line}`, `tests[${i}] の correct は1から数えた選択肢の番号です: ${test.correct}`);
        continue;
      }
      tests.push({ kind: 'choice', correct: test.correct });
      continue;
    }
    if (!solution) {
      fail(`${rel}:${e.line}`, `kind="${e.kind}" の tests[${i}] は text か choice です: ${test.kind}`);
      continue;
    }
    if (test.expect !== undefined) {
      fail(`${rel}:${e.line}`, `tests[${i}] に expect が書かれています。expect はビルド時に模範解答から作ります`);
      continue;
    }
    if (test.kind === 'stdout') {
      const result = await execPython({ code: solution, stdin: test.stdin });
      const err = describeError(result);
      if (err) {
        fail(`${rel}:${e.line}`, `模範解答が tests[${i}] で動きません: ${err}`);
        continue;
      }
      tests.push({ kind: 'stdout', stdin: test.stdin, expect: result.stdout });
    } else if (test.kind === 'call') {
      const result = await execPython({
        code: solution,
        stdin: test.stdin,
        call: { fn: test.fn, args: test.args ?? [] },
      });
      const err = describeError(result);
      if (err) {
        fail(`${rel}:${e.line}`, `模範解答が tests[${i}] で動きません: ${err}`);
        continue;
      }
      tests.push({ kind: 'call', fn: test.fn, args: test.args ?? [], expect: result.value });
    } else {
      fail(`${rel}:${e.line}`, `tests[${i}] の kind は stdout か call です: ${test.kind}`);
    }
  }
  checkExampleLeak(rel, e, tests);
  return tests;
}

/**
 * 今週の演習・練習問題集の1回（1つの話題）ぶんを作る。模範解答は solutionsDir に1か所だけ置く。
 * extra(e) が返すものを課題の判定データに足す（練習問題集の level と name）。
 */
async function buildSet(file, solutionsDir, extra = () => ({})) {
  const rel = relative(ROOT, file).replace(/\\/g, '/');
  const lesson = parseLesson(readFileSync(file, 'utf8'), rel);
  const setId = lesson.data?.id;
  if (!setId) {
    fail(rel, 'frontmatter に id がありません');
    return null;
  }

  const exercises = {};
  const solutions = [];
  for (const e of lesson.exercises) {
    let solution = null;
    /* build に加えて modify も（第6章以降、エラーになるコードを直す練習問題。第24.3節） */
    if (e.kind === 'build' || e.kind === 'modify') {
      const solutionPath = join(solutionsDir, `${e.id}.py`);
      try {
        solution = readFileSync(solutionPath, 'utf8');
      } catch {
        fail(`${rel}:${e.line}`, `模範解答がありません: ${relative(ROOT, solutionPath).replace(/\\/g, '/')}`);
        continue;
      }
      solutions.push({ id: e.id, line: e.line, code: solution });
      for (const forbidden of e.forbid) {
        if (solution.includes(forbidden)) {
          fail(`${rel}:${e.line}`, `模範解答が、問題文で禁じた書き方「${forbidden}」を使っています`);
        }
      }
    }

    const tests = await buildSetTests(rel, e, solution);
    const varyData = await buildVary(rel, e, solution, tests, execPython);

    exercises[e.id] = {
      id: e.id,
      kind: e.kind,
      tests,
      hints: e.hints,
      forbid: e.forbid,
      ...(e.requirePaste ? { requirePaste: true } : {}),
      ...varyData,
      ...extra(e),
    };
  }

  // 模範解答どうしの使い回しの照合（第3.5節と同じ理由）
  for (let i = 0; i < solutions.length; i++) {
    for (let j = i + 1; j < solutions.length; j++) {
      const [a, b] = [solutions[i], solutions[j]];
      if (!sameCode(a.code, b.code)) continue;
      fail(`${rel}:${b.line}`, `演習問題 ${b.id} の模範解答が、演習問題 ${a.id} の模範解答と同じです（空白と改行の違いを除いて）`);
    }
  }

  return {
    data: lesson.data,
    set: {
      lessonId: setId,
      title: lesson.data.title ?? '',
      exerciseIds: lesson.exercises.map((e) => e.id),
      exercises,
    },
  };
}

const weekly = {};
if (existsSync(WEEKLY_DIR)) {
  for (const file of listMdx(WEEKLY_DIR).sort()) {
    const built = await buildSet(file, WEEKLY_SOLUTIONS_DIR);
    if (built) weekly[built.set.lessonId] = built.set;
  }
}

/* --- 練習問題集（20-platform.md 第25.5節） -------------------------------------------
   1つの話題（src/content/practice/<章>/<話題>.mdx）を1つの組にする。今週の演習と同じく、教材の
   進み具合（第17章）には数えない。組には章と話題を、課題には★の段（level）と札の名前（name）を
   足す（一覧・今週のページが MDX を読み直さずに済むように）。規約は scripts/check-practice.mjs が見る */
const practice = {};
if (existsSync(PRACTICE_DIR)) {
  for (const file of listMdx(PRACTICE_DIR).sort()) {
    const built = await buildSet(file, PRACTICE_SOLUTIONS_DIR, (e) => ({
      level: Number(evalAttribute(e.rawAttrs.level)),
      name: String(evalAttribute(e.rawAttrs.name) ?? ''),
    }));
    if (!built) continue;
    practice[built.set.lessonId] = { ...built.set, chapter: String(built.data.chapter ?? ''), topic: String(built.data.topic ?? '') };
  }
}

if (failures.length > 0) {
  console.error(`build:tests  ${failures.length}件の問題`);
  for (const f of failures) console.error(`  ${f}`);
  process.exit(1);
}

/* --- 用語の検索の引く表を作る（20-platform.md 第18章） -------------------------------
   ページの中では組み立てず、ビルドのときにここで1つだけ作る（第18.3節）。
   NFKC・小文字にそろえた比較は、読む側（TermPanel / term-search.ts）でも同じ規則でやる。 */
function normKey(s) {
  return String(s ?? '').normalize('NFKC').toLowerCase();
}

const searchEntries = [];
/** 行き先の節が無い、または使い方の例が無い項目。ビルドは止めない（人が読んで判断する） */
const searchNotes = [];

{
  const glossary = loadGlossary();
  const glossarySet = new Set(glossary.map((t) => normKey(t.word)));
  const bySectionId = new Map(courseSections.map((s) => [s.lessonId, s]));

  // その章でいちばん先の節（「terms に持つ節が無ければその章の最初の節」の受け皿。第18.3節）
  const firstOfChapter = new Map();
  for (const s of courseSections) {
    if (!firstOfChapter.has(s.chapter)) firstOfChapter.set(s.chapter, s);
  }

  const exampleFrom = (runs) => {
    const r = runs?.[0];
    return r ? { code: r.code, out: r.out ?? '' } : null;
  };

  // --- 用語（design/spec/glossary.md） ---
  for (const term of glossary) {
    /* 行き先は、誰でも開ける節を先に探す。メンバーだけの章（タイタニック演習）で初めて出る語
       （正解率・訓練データなど）も第15章で改めて扱うので、索引（誰でも読む）はそちらを指す */
    const home =
      courseSections.find((s) => !s.membersOnly && s.terms.includes(term.word)) ??
      courseSections.find((s) => s.terms.includes(term.word)) ??
      firstOfChapter.get(term.chapter) ??
      null;
    if (!home) {
      searchNotes.push(`用語「${term.word}」: 行き先の節がありません（初出の章 ${term.chapter} がまだ無い）`);
      continue;
    }
    const example = exampleFrom(home.tryRuns);
    if (!example && !home.membersOnly) searchNotes.push(`用語「${term.word}」: ${home.href} に「やってみる」の <Run> が無く、使い方の例を作れません`);
    searchEntries.push({
      kind: '用語',
      word: term.word,
      english: term.english ?? '',
      aliases: [],
      definition: term.definition,
      section: { href: home.href, label: home.label, title: home.title },
      order: home.order,
      example,
    });
  }

  /* --- 書き方（scripts/python-tools.mjs） ---
     用語集に同じものがある書き方（台帳の term、または名前が用語集の語と同じもの）は、札を分けずに
     用語の札の読み替えにする。`input()` で引いても用語「input」が出るように。用語の札の例は、
     その書き方に当たる <Run> を先に使う（節の最初の <Run> より、その書き方が確かに入っている）。
     用語集に無いものだけを「書き方」の札にし、定義の文は台帳の desc を使う。
     term も desc も無い書き方はここで止める（定義の無い札を出さない） */
  const termEntry = new Map(searchEntries.map((e) => [normKey(e.word), e]));
  for (const tool of PYTHON_TOOLS) {
    if (/^python-99-/.test(tool.in)) continue; // まだどの節でも教えていない書き方（検査16 の先送り分）
    const home = bySectionId.get(tool.in);
    if (!home) continue; // まだ書いていない章
    const matched = home.tryRuns.find((r) => tool.re.test(r.code));
    const matchedExample = matched ? { code: matched.code, out: matched.out ?? '' } : null;
    const terms = tool.term ? [tool.term].flat() : glossarySet.has(normKey(tool.name)) ? [tool.name] : [];
    if (terms.length > 0) {
      for (const word of terms) {
        const entry = termEntry.get(normKey(word));
        if (!entry) {
          console.error(`build:tests  台帳の「${tool.name}」の term「${word}」が用語集にありません（scripts/python-tools.mjs）`);
          process.exit(1);
        }
        if (normKey(word) !== normKey(tool.name)) entry.aliases.push(tool.name);
        if (matchedExample) entry.example = matchedExample;
      }
      continue;
    }
    if (!tool.desc) {
      console.error(`build:tests  台帳の「${tool.name}」に term も desc もありません。検索の札に出す定義が無いので止めます（scripts/python-tools.mjs）`);
      process.exit(1);
    }
    /* 例は、その書き方が入っている <Run> だけ。無ければ例を出さない（`==` の札に、`==` の無いコードを見せない） */
    const example = matchedExample;
    if (!example && !home.membersOnly) searchNotes.push(`書き方「${tool.name}」: ${home.href} の「やってみる」の <Run> にこの書き方が無く、使い方の例を出しません`);
    searchEntries.push({
      kind: '書き方',
      word: tool.name,
      english: '',
      aliases: [tool.name],
      definition: tool.desc,
      section: { href: home.href, label: home.label, title: home.title },
      order: home.order,
      example,
    });
  }

  // --- 節 ---（メンバーだけの章の節は入れない。題を誰でも読めるファイルに書かないため）
  for (const s of courseSections) {
    if (s.membersOnly) continue;
    searchEntries.push({
      kind: '節',
      word: s.title,
      english: '',
      aliases: [],
      definition: '',
      section: { href: s.href, label: s.label, title: s.title },
      order: s.order,
      example: null,
      terms: s.terms,
    });
  }
}

// 開いた札・候補の絞り込みが持ち回る鍵（TermPanel / term-search.ts）。索引の中の位置でよい
searchEntries.forEach((e, i) => {
  e.id = i;
});

mkdirSync(OUT_DIR, { recursive: true });
writeFileSync(OUT_FILE, `${JSON.stringify({ lessons, weekly, practice, guesses, ruleBoards, slideDecks }, null, 2)}\n`, 'utf8');
writeFileSync(SECTION_REFS_FILE, `${JSON.stringify(buildSectionRefs(LESSONS_DIR), null, 2)}\n`, 'utf8');
writeFileSync(SEARCH_INDEX_FILE, `${JSON.stringify({ entries: searchEntries }, null, 2)}\n`, 'utf8');
if (searchNotes.length > 0) {
  console.log(`build:tests  用語の検索の索引: ${searchNotes.length}件、確かめてください`);
  for (const n of searchNotes) console.log(`  ${n}`);
}
const count = Object.values(lessons).reduce((n, l) => n + l.exerciseIds.length, 0);
const weeklyCount = Object.values(weekly).reduce((n, w) => n + w.exerciseIds.length, 0);
console.log(`build:tests  ${Object.keys(lessons).length}節 / ${count}問の期待値を作りました -> src/generated/lesson-data.json`);
console.log(`build:tests  今週の演習 ${Object.keys(weekly).length}回 / ${weeklyCount}問の期待値を作りました`);
const practiceCount = Object.values(practice).reduce((n, p) => n + p.exerciseIds.length, 0);
console.log(`build:tests  練習問題集 ${Object.keys(practice).length}話題 / ${practiceCount}問の期待値を作りました`);
process.exit(0);
