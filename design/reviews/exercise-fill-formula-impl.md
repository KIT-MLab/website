# 実装の報告: 数の枠（kind="fill"）と式の組み立て（kind="formula"）（2026-12-09）

設計メモ `design/briefs/exercise-fill-formula.md` と、途中で届いた追加2つ（第0〜6章の点検: 文字の答え・表の形・—、第14〜15章の点検: vars の種類と計算する名前）を実装した。仕様は `design/spec/20-platform.md` 第27章（第4.1節に1行の案内）。

## 変えたファイル

| ファイル | 中身 |
|---|---|
| `src/lesson/exercise-forms.mjs`（新） | 決まりを1か所に置いた。枠の切り方・入力のそろえ方・枠ごとの比べ方・枠の幅・書き手の検査（fill / formula）・ボタンのつなぎ方・答えがボタンで書けるか・採点の Python のコード・判定データの1件（`formTest`）。画面と検査が同じものを import する |
| `src/lesson/data.ts` | `Test` に `fill` / `formula`、`ExerciseKind` に2つ、`isFormKind` |
| `src/lesson/grade.ts` | `gradeFill`・`fillMarks`・`gradeFormula`。応答 `fill-miss` / `formula-error` / `formula-miss`、`no-answer` の mode に fill / formula |
| `src/lesson/ui/ExerciseBox.tsx` | 枠の画面・式の画面・採点の分岐・数の枠の自動採点。既存の type / choose / build / modify の分岐は条件を変えていない（`direct` の所を `noEditor` にしたのは、新しい2つでもコード欄・試す・模範解答を出さないため。既存の kind では同じ値） |
| `src/components/lesson/Exercise.astro` | 属性 `template` `answers` `tol` `tokens` `answer` `vars` を受け、枠の幅と「数だけを受けるか」を決めて島に渡す |
| `src/styles/lesson.css` | `.kit-ex--fill` `.kit-ex--formula` を練習問題の地色・枠・帯の並びに足した。`.kit-fill*` `.kit-formula*` を足した。**色は既存の変数だけ**（緑 `--l-midori`、朱 `--l-shu`、紙・墨・黒い面） |
| `src/lesson/exercise-place.ts`・`src/server/live-progress.ts`・`scripts/build-tests.mjs` の STAGE | 札は「練習問題」、運営の表の列は「練習」（打つ練習と同じ） |
| `scripts/parse-lesson.mjs` | 新しい属性をほどく |
| `scripts/build-tests.mjs` | `buildFormTests`: 検査をして tests を1件作る。formula は Pyodide で正解の式どうしを比べて same になるかを見る（ならなければ止める） |
| `scripts/check-lessons.mjs`・`check-weekly.mjs`・`check-practice.mjs`・`lesson-rules.mjs` | kind の一覧に2つを足した。2つは tests 不要。`formRuleProblems`（Python を動かさない検査）を3つとも同じに当てる |
| `src/pages/dev/exercise-forms.astro`（新） | 見本のページ（開発のときだけ） |
| `design/spec/20-platform.md` | 第27章 |

## 原稿の書き方

```mdx
<Exercise id="..." kind="fill" template={`[32. □ □]`} answers={[38, 50]}>
1人目は 2.0 × 6.0 ＋ 6.5 × 0.0 ＋ 20 ＝ 32 です。2人目と3人目の予測を計算して、枠に打ってください。
</Exercise>

<Exercise id="..." kind="fill" template={`i  total\n0  □\n1  □\n2  □\n3  □`} answers={[0, 1, 3, '—']}>
…
</Exercise>

<Exercise
  id="..."
  kind="formula"
  tokens={['X', 'w', 'b', '@', '+', '*', '(', ')']}
  answer="X @ w + b"
  vars={{ X: [3, 2], w: [2], b: [] }}
>
…
</Exercise>

vars={{ p: { shape: [5], kind: 'prob' }, y: { shape: [5], kind: 'label' }, n: { expr: 'len(y)' } }}
```

`tests` は書かない（書くと検査4で落ちる）。`starter` `stdin` も書かない。

## 採点のしかた

- **fill**（JavaScript）: 枠ごとに比べる。数の答えは、整数なら同じ値（38.0 も通す）、小数なら `tol`（既定 0.005）まで許す。文字の答えは前後の空白を落とし、全角を半角にそろえて（NFKC）完全一致。`True`/`False` は `1`/`0` でも通す（T・F の略は通さない）。`—` の答えは線の形の文字1つ（`-` `ー` `－` なども）で通す。合っている枠は緑、違う枠は朱の枠、応答は「3つのうち1つが違います。」だけ。全部合ってから 0.5秒で自動採点（打つ練習と同じ）
- **入力**: 答えがすべて数の問題は、枠が半角の数と `-` `.` だけを受ける（全角は確定したときに半角へ）。文字の答えが1つでもある問題は、どの枠も文字を受ける（枠ごとに変えると答えの種類が見える）。枠の幅はどれも同じ（いちばん長い答えに合わせ、最小6文字分）
- **formula**（Pyodide の numpy）: vars のとおりに乱数の値を3組（種 1・2・3）作り、正解の式と組み立てた式を計算して、形が同じで `np.allclose` なら通過。乱数は float (-2,2)・prob (0.01,0.99)・label 0/1（両方を必ず入れる）・positive (0.1,3)・int 1〜9、`{ expr }` はあとで計算。計算できない（例外・形が合わない・nan や inf が出る）なら「この式は計算できません。…」、値が違えば「この式は計算できますが、求めるものと違う値になります。」。正解の式は出さない。自動採点はしない
- 記録はほかの問題と同じ（`recordSubmission`）。提出のコードの欄には、fill は枠を埋めた文字列、formula は組み立てた式が入る

## 見本のページ

**http://localhost:4321/dev/exercise-forms/** （`npm run dev` のとき。ポートはいつもの開発サーバのもの）

並べた例: X @ w + b の3人分（1人目は埋めてある）、2×2 の行列の積、形のタプル、小数の答え（1 ÷ 3）、文字の答え（True・エラー・真偽の配列）、表の形（i と total、使わない行は —）、式 `X @ w + b`、式（交差エントロピー。prob・label・`{ expr: 'len(y)' }`）。本番のビルドでは 404 だけを返す中身に落ちることを `dist/server` で確かめた。

## 確かめたこと

- `npm run build:tests` → `check:lessons` → `check:practice` → `check:weekly` → `npm run build` が全部通る（既存の教材の生成物の数は 111節 234問・今週の演習 24問・練習問題集 135問のまま）
- 決まりの関数を Node と Pyodide（`scripts/pyodide-node.mjs`）で直接試した: `b + X @ w` → same、`X @ w` → differ、`w @ X + b`・`X @ (w + b` → error、`X * w + b` → differ（形が違う）、交差エントロピーの mean 版と sum / n 版 → same、`np.log(p - 1)` → error、`(tn + tp) / total`（int と expr）→ same、`0.5 < p` → same。枠: `３８．０` → 38 で通る、0.33 は 1/3 で通り 0.34 は落ちる、`T` は True で落ち `1` は通る、`ー` は — で通る、`ｴﾗｰ` はエラーで通る。検査: 枠と answers の数の食い違い・括弧の閉じ忘れ・tests を書いた fill・fill の属性を書いた build・ボタンで書けない answer・知らない vars の kind を、それぞれ拾う
- 書き手の MDX（設計メモの書き方そのまま）を `parse-lesson.mjs` で読み、属性が取れることを確かめた
- 既存の CSS の並び（練習問題の地色・帯）には新しい kind の名前を足しただけ。既存の kind の見た目の規則は変えていない

## 確かめていないこと

- **ブラウザでの見た目と操作は見ていない**（開発サーバを起動しない指示のため）。とくに: 枠が print と同じ位置にそろうか（全角の字が入る表の形）、日本語入力のオン・オフで数の枠がどう振る舞うか、狭い画面での枠と式のボタンの折り返し、通った印の覆いの重なり、Ctrl＋Enter
- 型の検査は、このリポジトリに `tsc` も `astro check` も無いので走らせていない（`astro build` が TSX を組めることまで）
- 見本のページで採点すると、ログインしていれば手元の開発用データベースに `dev-…` の id の提出が入る（本番には入らない）

## 追記（2026-12-11）: 表の形の枠の列そろえ

見出し（全角の字）と枠の列がそろわなかったので、`fillLayout`（`src/lesson/exercise-forms.mjs`）で template を塊に分けるようにした。2行以上続けて列の数（タブか2つ以上の空白で区切る）が同じで2列以上の行は、`table.kit-fill__table` として描く（セルは見出しの字・数・枠の混ざった文字、`white-space: pre`）。2次元の配列の2行目（前の行の最後の列まで字下げした1列だけの行）は、前の行の最後のセルの続きにする。それ以外の行は `div.kit-fill__line` に、いままでの形で描く。`[` か `(` で始まる template と1行だけの template は、DOM もいままでと同じ（全体を1つの文字の流れ）。第13章の fill 全部で、塊の分け方と枠の数（template の □ の数と同じ）を Node で確かめた。画面では見ていない。

## Claude が決めたこと（事後確認）

- 札は「練習問題」（打つ練習と同じ。新しい札は足さない）
- 数の枠は紙の面に置いた（黒い面の上では緑と朱の枠が読みにくいため）。式は入力欄と同じ黒い面
- 数の枠も打つ練習と同じく、全部合ってから自動で採点する。式の組み立ては Python を動かすのでボタンだけ
- `True`/`False` の答えに `1`/`0` も通す、`—` の答えに線の形の文字を通す
- 今週の演習と練習問題集にも2つを置けるようにした（検査が新しい kind で落ちないように、と指示されたため。置くかどうかは決まりではなく書く側の判断）
- 応答の文言（「枠がすべて空です。…」「この式は計算できません。括弧の閉じ忘れや、並べる順を見直してください。」など）
