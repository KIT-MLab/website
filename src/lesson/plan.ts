/**
 * 今後の予定（20-platform.md 第21章）。
 *
 * **予定はこのファイルに直書きする（第21.3節）。** 変わったら書き直して push する。
 * リポジトリは公開なので GitHub からは誰でも読めるが、画面はメンバーにしか出さない
 * （`/learn/plan/` と、学習のトップ `/learn/` の今回の回のカードの両方でメンバーかどうかを見る）。
 *
 * 日付はすべて `'YYYY-MM-DD'` の文字列で持つ。集まりは火曜の予定であって、時刻を持つ
 * 「いつの瞬間か」ではないので、`meetings` テーブルのようにミリ秒（UTC）には変換しない。
 * 文字列のまま比べれば日付の前後が分かる（ISO の並びは辞書順 = 日付順）。
 */

/**
 * 前半（教える。第25.2節）。`lessons` は節の frontmatter の id。`label` はまとめの短い言葉
 * （「numpy① 配列・平均・条件での取り出し」）。どちらか片方だけでもよい。
 */
export type PlanTeach = { label?: string; lessons?: string[] };

/**
 * 後半（みんなでやる。第25.2節）。行き先は多くて1つ: 節（`lesson`）・今週の演習（`weekly`）・
 * 外のページ（`url`）。`label` を省くと、`lesson` なら節の呼び方と題、`weekly` なら回の題から作る。
 */
export type PlanTogether = { label?: string; lesson?: string; weekly?: string; url?: string };

/**
 * 練習問題集の範囲（第25.5節）。`chapter` は章のディレクトリ名。`topics` を省くとその章の話題を全部。
 * `levels` は解いてほしい★の段。
 */
export type PlanPractice = { chapter: string; topics?: string[]; levels: (1 | 2 | 3)[] };

export type PlanMeetRow = {
  kind: 'meet';
  /** 表に出す回の番号。「1」や、まとめた行の「18〜22」 */
  no: string;
  /** この行が始まる日 */
  date: string;
  /** 複数回をまとめた行（3月の月例コンペ）の、最後の日。無ければ1回だけの行 */
  until?: string;
  /** `/learn/plan/` の表の「やること」（「／」の左が前半、右が後半。第25.2節） */
  title: string;
  /** 空なら目標の列を出さない */
  goal: string;
  /** 節目の目標（第21.2節「太字」） */
  big?: boolean;
  /** オンラインの回（第21.2節「オンラインの札」） */
  online?: boolean;
  /*
   * ここから下は学習のトップ（`/learn/`。第25.4節）の回のカードが読む。どれも省いてよい。
   * `teach` と `together` を両方とも省いた行は、`title` を「／」で分けて前半・後半の言葉にする。
   * `before` は「予習」の行。`after` のうちカードに出すのは `weekly` だけ（「課題」の行に添える）。
   * 課題そのものは `HOMEWORK` から引く。
   */
  teach?: PlanTeach;
  together?: PlanTogether[];
  /** この回の前に読んでおく節（節の frontmatter の id） */
  before?: { lessons?: string[] };
  /** この回のあとに解く、この回で扱ったことの練習問題集の範囲と、今週の演習（weekly の id） */
  after?: { practice?: PlanPractice[]; weekly?: string[]; lessons?: string[] };
};

export type PlanOffRow = {
  kind: 'off';
  date: string;
  /** 表に出す日付。省略時は `date` から `9/29` の形を作る。複数の日をまとめる行だけ書く */
  dateLabel?: string;
  title: string;
};

export type PlanRow = PlanMeetRow | PlanOffRow;

export const PLAN: PlanRow[] = [
  {
    kind: 'meet',
    no: '1',
    date: '2026-09-29',
    title: 'タイタニック1 予測と正解率 ／ Python の復習6問',
    goal: '登録を済ませ、目的を共有する',
    teach: { lessons: ['python-08q-accuracy'] },
    together: [{ label: '今週の演習（Python の復習6問）', weekly: 'weekly-2026-09-29' }],
  },
  {
    kind: 'meet',
    no: '2',
    date: '2026-10-06',
    title: 'numpy① 配列・平均・条件での取り出し ／ タイタニック2 ルールで予測する',
    goal: '',
    teach: { label: 'numpy① 配列・平均・条件での取り出し', lessons: ['python-07-array', 'python-07-agg', 'python-07-select'] },
    together: [{ lesson: 'python-08q-rule' }],
    before: { lessons: ['python-07-array'] },
    after: {
      practice: [
        { chapter: '07-array', topics: ['array'], levels: [1, 2, 3] },
        { chapter: '07-array', topics: ['stats'], levels: [1, 2] },
        { chapter: '07-array', topics: ['select'], levels: [1, 2] },
      ],
      weekly: ['weekly-2026-10-06'],
    },
  },
  // 2026-10-13 の組み直し（design/proposals/replan-2026-10-13.md、代表が方向を決めた）。前半は numpy・pandas・scikit-learn を
  // その場で解く時間、後半は15分ほどで機械学習の考え方（タイタニック。コードはほぼ書かない）。数学寄りの節は今年の集まりから外した
  {
    kind: 'meet',
    no: '3',
    date: '2026-10-13',
    title: 'numpy① 配列・集計・条件での取り出し ／ 考え方: ルールと正解率（タイタニック2）',
    goal: '',
    teach: { label: 'numpy① 配列・集計・条件での取り出し', lessons: ['python-07-array', 'python-07-agg', 'python-07-select'] },
    together: [{ label: '考え方: ルールと正解率（タイタニック2）', lesson: 'python-08q-rule' }],
    before: { lessons: ['python-07-array'] },
    after: {
      practice: [{ chapter: '07-array', levels: [1] }],
      weekly: ['weekly-2026-10-13'],
    },
  },
  {
    kind: 'meet',
    no: '4',
    date: '2026-10-20',
    title: 'numpy② スライス・2次元配列・軸 ／ 考え方: 学習とはモデルの中の数を選ぶこと（タイタニック3）',
    goal: '',
    teach: { label: 'numpy② スライス・2次元配列・軸', lessons: ['python-07-slice', 'python-07-shape', 'python-07-stats'] },
    together: [{ label: '考え方: 学習とはモデルの中の数を選ぶこと（タイタニック3）', lesson: 'python-08q-learn' }],
    before: { lessons: ['python-07-slice'] },
    after: {
      practice: [{ chapter: '07-array', levels: [1] }],
    },
  },
  {
    kind: 'meet',
    no: '5',
    date: '2026-10-27',
    title: 'numpy③ 2次元のインデックス・reshape・ブロードキャスト ／ 考え方: 過学習（タイタニック4）',
    goal: '',
    teach: { label: 'numpy③ 2次元のインデックス・reshape・ブロードキャスト', lessons: ['python-08-index', 'python-08-broadcast', 'python-08-reshape'] },
    together: [{ label: '考え方: 過学習（タイタニック4）', lesson: 'python-08q-overfit' }],
    before: { lessons: ['python-08-index'] },
    after: {
      practice: [{ chapter: '08-table', levels: [1] }],
      // 今週の演習 10/20（第7〜8章と練習編2）は、第8章を集まりでやった 10/27 のあとに出す（2026-10-20 代表）
      weekly: ['weekly-2026-10-20'],
    },
  },
  { kind: 'off', date: '2026-11-03', title: '休み（文化の日）' },
  // 2026-10-27 代表「案の通りにしよう」（design/proposals/replan-2026-10-20.md）。11/10 から今年度の芯は機械学習（第12〜15章）。
  // 前提の節（第9〜11章）は、使う回の「予習」の欄に置き、集まりでは短く入れる。道具（pandas・scikit-learn）は1月末から、Kaggle は2〜3月
  {
    kind: 'meet',
    no: '6',
    date: '2026-11-10',
    title: '機械学習の全体図（30分） ／ 予測を関数にする',
    goal: '機械学習の流れを自分の言葉で言える',
    big: true,
    // 前半は全体図の3節を10分ずつ（30分まるごと。2026-10-13 代表「30分でまとめてやるほうが、学習者の頭の中がごちゃごちゃしない」）
    teach: { label: '機械学習の全体図（30分）', lessons: ['python-mlmap-what', 'python-mlmap-learn', 'python-mlmap-flow'] },
    together: [{ lesson: 'python-12-model' }],
    before: { lessons: ['python-mlmap-what'] },
    after: { lessons: ['python-12-model'] },
  },
  {
    kind: 'meet',
    no: '7',
    date: '2026-11-17',
    title: '損失 ／ 全探索でパラメータを選ぶ（学習とはパラメータの値を選ぶこと）',
    goal: '',
    teach: { label: '損失', lessons: ['python-12-loss'] },
    together: [{ lesson: 'python-12-search' }],
    after: { lessons: ['python-12-loss', 'python-12-search'] },
  },
  {
    kind: 'meet',
    no: '8',
    date: '2026-11-24',
    title: 'パラメータが増えると、全探索で試す数が多すぎる ／ 勾配降下法',
    goal: '',
    teach: { label: 'パラメータが増えると、全探索で試す数が多すぎる', lessons: ['python-12-count'] },
    together: [{ lesson: 'python-13-descent' }],
    // 前提（傾き・微分係数の符号）は第10章1〜3節。集まりでは短く入れる
    before: { lessons: ['python-10-rate', 'python-10-derivative', 'python-10-direction'] },
    after: { lessons: ['python-13-descent'] },
  },
  {
    kind: 'meet',
    no: '9',
    date: '2026-12-01',
    title: '学習率 ／ 直線を学習する（線形回帰）',
    goal: '線形回帰のコードを自分で書ける',
    big: true,
    teach: { label: '学習率', lessons: ['python-13-rate'] },
    together: [{ lesson: 'python-13-linear' }],
    // 前提（偏微分）は第10章4節
    before: { lessons: ['python-10-partial'] },
    after: { lessons: ['python-13-rate', 'python-13-linear'] },
  },
  {
    kind: 'meet',
    no: '10',
    date: '2026-12-08',
    title: '重回帰 ／ 標準化',
    goal: '',
    teach: { label: '重回帰', lessons: ['python-13-multi'] },
    together: [{ lesson: 'python-13-standardize' }],
    // 前提（行列とベクトルの積・標準偏差）は第9章3節・第11章5節
    before: { lessons: ['python-09-matvec', 'python-11-spread'] },
    after: { lessons: ['python-13-multi', 'python-13-standardize'] },
  },
  // 2026-12-11 代表「とりあえずはおすすめで良い」（DECISIONS.md「第12〜15章の立て直し・予習と集まりの分け方」）。
  // 予習（before）は考え方の節（コード無し）、集まりはコードの節。教材の節を指すだけで、回のための節は作らない。
  // 第14・15章は組み直した（2026-12-11）。第15章は 2/16・2/23 の2回に分け、それぞれ考え方の節2つを予習にする
  {
    kind: 'meet',
    no: '11',
    date: '2026-12-15',
    title: '直線を学習する（線形回帰）',
    goal: '',
    before: { lessons: ['python-13-linear-idea'] },
    teach: { label: '予習の答え合わせ（5分）と、誤差・勾配・1回の更新を計算するコード', lessons: ['python-13-linear'] },
    together: [{ lesson: 'python-13-linear', label: '前半のコードをくり返して、直線を学習する（ループ）' }],
    after: { lessons: ['python-13-linear'] },
  },
  {
    kind: 'meet',
    no: '12',
    date: '2026-12-22',
    title: '重回帰（行列で予測する）',
    goal: '線形回帰のコードを自分で書ける',
    big: true,
    before: { lessons: ['python-13-multi-idea'] },
    teach: { label: '予習の答え合わせ（5分）と、X の形、* と @ の違い、predict 関数', lessons: ['python-13-multi'] },
    together: [{ lesson: 'python-13-multi', label: '勾配と1回の更新をコードにし、それをくり返して学習する' }],
    after: { lessons: ['python-13-multi'] },
  },
  { kind: 'off', date: '2026-12-29', dateLabel: '12/29・1/5', title: '冬休み' },
  {
    kind: 'meet',
    no: '13',
    date: '2027-01-12',
    title: '標準化 ／ 合否をラベルで表す',
    goal: '',
    before: { lessons: ['python-13-standardize-idea', 'python-14-label-idea'] },
    teach: { label: '予習の答え合わせ（5分）と、標準化', lessons: ['python-13-standardize'] },
    together: [{ lesson: 'python-14-label' }],
    after: { lessons: ['python-13-standardize', 'python-14-label'] },
  },
  {
    kind: 'meet',
    no: '14',
    date: '2027-01-19',
    title: 'シグモイド関数 ／ 交差エントロピー',
    goal: '',
    before: { lessons: ['python-14-sigmoid-idea', 'python-14-entropy-idea'] },
    teach: { label: '予習の答え合わせ（5分）と、シグモイド関数', lessons: ['python-14-sigmoid'] },
    together: [{ lesson: 'python-14-entropy' }],
    after: { lessons: ['python-14-sigmoid', 'python-14-entropy'] },
  },
  {
    kind: 'meet',
    no: '15',
    date: '2027-01-26',
    title: 'ロジスティック回帰',
    goal: '分類のコードを自分で書ける',
    big: true,
    before: { lessons: ['python-14-logistic-idea'] },
    teach: { label: '予習の答え合わせ（5分）と、確率・損失・勾配・1回の更新を計算するコード', lessons: ['python-14-logistic'] },
    together: [{ lesson: 'python-14-logistic', label: '前半のコードをくり返して、ロジスティック回帰を学習する（ループ）' }],
    after: { lessons: ['python-14-logistic'] },
  },
  { kind: 'off', date: '2027-02-02', dateLabel: '2/2・2/9', title: '試験の前の週と試験期間' },
  // 2026-12-15 代表「分けて良い」: 第15章を2回に分けた（2/16 分ける・過学習、2/23 正解率・混同行列）。道具は 3/2、Kaggle は 3/9 から
  {
    kind: 'meet',
    no: '16',
    date: '2027-02-16',
    title: '訓練データとテストデータ ／ 過学習',
    goal: '',
    online: true,
    before: { lessons: ['python-15-split-idea', 'python-15-overfit-idea'] },
    teach: { label: '予習の答え合わせ（5分）と、訓練データとテストデータ', lessons: ['python-15-split'] },
    together: [{ lesson: 'python-15-overfit' }],
    after: { lessons: ['python-15-split', 'python-15-overfit'] },
  },
  {
    kind: 'meet',
    no: '17',
    date: '2027-02-23',
    title: '正解率 ／ 混同行列',
    goal: '学習と評価の流れを自分のコードで説明できる',
    big: true,
    online: true,
    before: { lessons: ['python-15-accuracy-idea', 'python-15-confusion-idea'] },
    teach: { label: '予習の答え合わせ（5分）と、正解率', lessons: ['python-15-accuracy'] },
    together: [{ lesson: 'python-15-confusion' }],
    after: { lessons: ['python-15-accuracy', 'python-15-confusion'] },
  },
  {
    kind: 'meet',
    no: '18',
    date: '2027-03-02',
    title: '自分で書いた計算をライブラリで行う: pandas ／ scikit-learn',
    goal: '',
    online: true,
    teach: { label: 'pandas', lessons: ['python-15q-read', 'python-15q-select', 'python-15q-missing', 'python-15q-encode'] },
    together: [{ lesson: 'python-15r-fit' }, { lesson: 'python-15r-features' }, { lesson: 'python-15r-split' }, { lesson: 'python-15r-depth' }],
  },
  {
    kind: 'meet',
    no: '19〜22',
    date: '2027-03-09',
    until: '2027-03-30',
    title: 'Kaggle に提出（まず練習用のコンペの Titanic に1回、次に特徴量やモデルを変えて出し直す）・月例コンペ・発表の資料づくり',
    goal: '3/9 に、全員が Titanic の予測を Kaggle に1回提出する。月末までに、全員が自分の名前で月例コンペに提出し、発表の資料をまとめる',
    big: true,
    online: true,
  },
];

/**
 * 家の課題（2026-10-13 代表の決定）。集まりで代表が出す「次の集まりまでにやる1つ」。
 * 学習のトップ（`/learn/`）の回のカードの「課題」の行に、まだ解いていない問題の数と「次の1問を解く」を出す。
 * どの回のカードに出すかは `homeworkFor`（集まりの前はその回が締め切りの行、当日からは次の集まりが締め切りの行）。
 * まずは練習問題集の★1だけを出す（代表「まずは星一の問題だけでも進めてもらう」）。
 */
export type HomeworkRow = {
  /** 締め切り（次の集まりの日。'YYYY-MM-DD'） */
  by: string;
  /** 課題の題。「第5章 練習問題 ★1」 */
  label: string;
  /** 練習問題集の範囲 */
  practice: PlanPractice[];
  /** 練習問題集の無い章（第12章以降）で、課題にする節（節の id）。その節の問題を全部出す（2026-10-27） */
  lessons?: string[];
  /** 余裕がある人向けの範囲（★2・★3 など）。「余裕があれば」として添える */
  extra?: { label: string; practice: PlanPractice[] };
};

export const HOMEWORK: HomeworkRow[] = [
  {
    by: '2026-10-20',
    label: '第5章（関数）の練習問題 ★1',
    practice: [{ chapter: '05-function', levels: [1] }],
    extra: { label: '★2・★3', practice: [{ chapter: '05-function', levels: [2, 3] }] },
  },
  {
    by: '2026-10-27',
    label: '第7章（numpy の配列）の練習問題 ★1',
    practice: [{ chapter: '07-array', levels: [1] }],
    extra: { label: '★2・★3', practice: [{ chapter: '07-array', levels: [2, 3] }] },
  },
  {
    by: '2026-11-10',
    label: '第8章（numpy の2次元配列と形）の練習問題 ★1',
    practice: [{ chapter: '08-table', levels: [1] }],
    extra: { label: '★2・★3', practice: [{ chapter: '08-table', levels: [2, 3] }] },
  },
  // 11/10 から第12〜15章。練習問題集が無いので、その回で扱った節の問題を課題にする（plan の after.lessons と同じ）
  { by: '2026-11-17', label: '第12章1節（予測を関数にする）の問題', practice: [], lessons: ['python-12-model'] },
  { by: '2026-11-24', label: '第12章2節（損失）・3節（全探索）の問題', practice: [], lessons: ['python-12-loss', 'python-12-search'] },
  { by: '2026-12-01', label: '第13章2節（勾配降下法）の問題', practice: [], lessons: ['python-13-descent'] },
  { by: '2026-12-08', label: '第13章4節（学習率）・6節（線形回帰）の問題', practice: [], lessons: ['python-13-rate', 'python-13-linear'] },
  // 2026-12-11: 次の回の予習（考え方の節）も課題に入れる
  { by: '2026-12-15', label: '予習（第13章5節）の問題', practice: [], lessons: ['python-13-linear-idea'] },
  { by: '2026-12-22', label: '第13章6節（直線を学習する）の問題と、予習（第13章7節）の問題', practice: [], lessons: ['python-13-linear', 'python-13-multi-idea'] },
  { by: '2027-01-12', label: '第13章8節（重回帰）の問題と、予習（第13章9節・第14章1節）の問題', practice: [], lessons: ['python-13-multi', 'python-13-standardize-idea', 'python-14-label-idea'] },
  { by: '2027-01-19', label: '第13章10節（標準化）・第14章2節（ラベル）の問題と、予習（第14章3節・5節）の問題', practice: [], lessons: ['python-13-standardize', 'python-14-label', 'python-14-sigmoid-idea', 'python-14-entropy-idea'] },
  { by: '2027-01-26', label: '第14章4節（シグモイド関数）・6節（交差エントロピー）の問題と、予習（第14章7節）の問題', practice: [], lessons: ['python-14-sigmoid', 'python-14-entropy', 'python-14-logistic-idea'] },
  { by: '2027-02-16', label: '第14章8節（ロジスティック回帰）の問題と、予習（第15章1節・3節）の問題', practice: [], lessons: ['python-14-logistic', 'python-15-split-idea', 'python-15-overfit-idea'] },
  { by: '2027-02-23', label: '第15章2節（訓練データとテストデータ）・4節（過学習）の問題と、予習（第15章5節・7節）の問題', practice: [], lessons: ['python-15-split', 'python-15-overfit', 'python-15-accuracy-idea', 'python-15-confusion-idea'] },
  { by: '2027-03-02', label: '第15章6節（正解率）・8節（混同行列）の問題', practice: [], lessons: ['python-15-accuracy', 'python-15-confusion'] },
];

/** ページ上の1段落の説明（第21.2節）。 */
export const PLAN_INTRO = '集まりは毎週火曜の70分です。予習の答え合わせのあと、教材の問題をその場で解きます（表の「やること」は、「／」の左が前半、右が後半です）。毎週の課題は、学習のトップの、その回のカードに出ます。';

/** 目標の枠（第21.2節）。 */
export const PLAN_GOAL = {
  headline: '機械学習のモデルを自分で作って説明できるようになり、3月に全員が自分の名前で、予測を Kaggle に提出する',
  body: '11月〜1月に、機械学習の基本（モデル・損失・勾配降下法・線形回帰・分類・評価）を、自分でコードに書く。3月はじめにライブラリ（pandas・scikit-learn）の使い方を覚え、全員が練習用のコンペ（Titanic）に1回提出してから、月例コンペに進む。',
};

const WEEKDAY_KANJI = ['日', '月', '火', '水', '木', '金', '土'];

function monthDayWeekday(iso: string): { month: number; day: number; weekday: string } {
  const [y, m, d] = iso.split('-').map(Number);
  const weekday = WEEKDAY_KANJI[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return { month: m, day: d, weekday };
}

/**
 * 複数回をまとめた行（`until` がある行）の日付は「3/2〜3/30」。1日だけの回のような
 * 曜日は付けられないので、`tableDateLabel` `entranceDateLabel` の両方がここを通す。
 */
function rangeDateLabel(row: PlanMeetRow): string | null {
  if (!row.until) return null;
  const from = monthDayWeekday(row.date);
  const to = monthDayWeekday(row.until);
  return `${from.month}/${from.day}〜${to.month}/${to.day}`;
}

/** 表の日付列に出す形（`9/29 火`）。休みの行でまとめた日付は `dateLabel` をそのまま使う。 */
export function tableDateLabel(row: PlanRow): string {
  if (row.kind === 'off' && row.dateLabel) return row.dateLabel;
  const range = row.kind === 'meet' ? rangeDateLabel(row) : null;
  if (range) return range;
  const { month, day, weekday } = monthDayWeekday(row.date);
  return row.kind === 'meet' ? `${month}/${day} ${weekday}` : `${month}/${day}`;
}

/** `9/29` の形。 */
export function shortDateLabel(iso: string): string {
  const { month, day } = monthDayWeekday(iso);
  return `${month}/${day}`;
}

/** 回のカードの見出しに出す形（`9/29（火）`）。まとめた行なら `tableDateLabel` と同じ「3/2〜3/30」。 */
export function entranceDateLabel(row: PlanMeetRow): string {
  const range = rangeDateLabel(row);
  if (range) return range;
  const { month, day, weekday } = monthDayWeekday(row.date);
  return `${month}/${day}（${weekday}）`;
}

/**
 * 次回にあたる行（第21.1節）。
 *
 * 集まりの行（`kind: 'meet'`）を順に見て、その行の最後の日（`until` があればそれ、
 * 無ければ `date`）が今日以降になっている**最初の**行を返す。複数回をまとめた行
 * （3/2〜3/30）は、前の回（2/23）が終わったあと、まとめた行の最後の日（3/30）までの
 * 間ずっと次回のままになる。全部の回が終わっていれば `null`。
 *
 * `todayJst` は `'YYYY-MM-DD'`（日本時間の今日）。その日のうちは、その日の回を
 * 次回として出す（文字列の比較は `<=` を使うので、最後の日を含む）。
 */
export function nextMeeting(rows: PlanRow[], todayJst: string): PlanMeetRow | null {
  for (const row of rows) {
    if (row.kind !== 'meet') continue;
    const end = row.until ?? row.date;
    if (todayJst <= end) return row;
  }
  return null;
}

/**
 * 学習のトップの回のカード（第25.4節）が ‹ › で送る全部の回と、最初に見せる回の位置 `at`。
 * 今回は `nextMeeting` と同じ規則。札は今回とその前後の回にだけ付く。
 * 全部の回が終わっていれば `now` は null で、最後の回を「前回」として最初に見せる。
 */
export function weekColumns(rows: PlanRow[], todayJst: string): { now: PlanMeetRow | null; all: { row: PlanMeetRow; tag: string }[]; at: number } {
  const meets = rows.filter((r): r is PlanMeetRow => r.kind === 'meet');
  const now = nextMeeting(rows, todayJst);
  const nowAt = now ? meets.indexOf(now) : meets.length;
  const tags: Record<number, string> = { [nowAt - 1]: '前回', [nowAt]: '今回', [nowAt + 1]: '次回' };
  return { now, all: meets.map((row, i) => ({ row, tag: tags[i] ?? '' })), at: now ? nowAt : meets.length - 1 };
}

/**
 * その回のカードに出す課題。今日がその回の日より前なら、その集まりまでにやる課題（締め切りがその回の日の行）、
 * 当日からは、次の集まりまでにやる課題（締め切りが次の集まりの日の行）。無ければ null。
 * 集まりの翌日に「今回」が次の回へ移っても、いまやる課題が最初のカードに出る（2026-12-15）。
 */
export function homeworkFor(rows: PlanRow[], row: PlanMeetRow, todayJst: string): HomeworkRow | null {
  const due = todayJst < row.date ? row : rows.slice(rows.indexOf(row) + 1).find((r) => r.kind === 'meet');
  return due ? (HOMEWORK.find((h) => h.by === due.date) ?? null) : null;
}

/**
 * `teach` も `together` も書いていない行の、前半・後半の言葉（第25.2節「／の左が前半、右が後半」）。
 * 「／」が無い行は、全部を後半（みんなでやる）とみなす。
 */
export function titleHalves(row: PlanMeetRow): { teach: string; together: string } {
  const at = row.title.indexOf('／');
  if (at < 0) return { teach: '', together: row.title.trim() };
  return { teach: row.title.slice(0, at).trim(), together: row.title.slice(at + 1).trim() };
}

/**
 * 集まりの前半・後半の中身。同じ節は1回だけリンクにするので、前に出た節を指す後半の行には
 * `again` を付ける（言葉だけを出す）。
 */
export function meetingHalves(row: PlanMeetRow): { teachLabel: string; teach: string[]; together: (PlanTogether & { again?: boolean })[] } {
  if (!row.teach && !row.together) {
    const halves = titleHalves(row);
    return { teachLabel: halves.teach, teach: [], together: halves.together === '' ? [] : [{ label: halves.together }] };
  }
  const teach = row.teach?.lessons ?? [];
  const seen = new Set(teach);
  const together = (row.together ?? []).map((t) => {
    if (!t.lesson) return t;
    const again = seen.has(t.lesson);
    seen.add(t.lesson);
    return again ? { ...t, again } : t;
  });
  return { teachLabel: row.teach?.label ?? '', teach, together };
}
