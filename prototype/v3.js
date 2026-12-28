// P2 isolated scene mockups. All progress and balances live only in this page.
const main = document.querySelector("main"),
  dialog = document.querySelector("dialog");
const names = ["小兔兔", "小熊猫", "小狐狸", "狮子王"],
  wins = [3, 6, 12, 20],
  loss = [1, 2, 3, 5];
let money = 100,
  earned = new Set(),
  lastLesson = 0,
  game = null,
  mode = "挑战",
  goal = 1,
  level = 0,
  me = 1,
  direct = false,
  helper = true,
  scene = null,
  preview = "",
  marks = [],
  group = [],
  inspect = false,
  tip = false;
const face = (n) =>
  '<i style="background-position:' +
  ((n % 4) * 100) / 3 +
  "% " +
  Math.floor(n / 4) * 50 +
  '%"></i>';
const stone = (n, c = "") =>
  '<span class="' + (n === 1 ? "black" : "white") + " " + c + '"></span>';
function gem(i = 2) {
  return (
    '<svg viewBox="0 0 32 28"><path fill="' +
    ["#ffbf05", "#27befa", "#18b182"][i] +
    '" stroke="' +
    ["#ac6708", "#1b6999", "#086349"][i] +
    '" stroke-width="2" d="M2 10L9 2H23L30 10L16 26Z"/><path fill="#fff" opacity=".5" d="M3 10L10 3H21L28 10Z"/><path fill="#000" opacity=".16" d="M10 10H22L16 25Z"/><path fill="white" d="M10 10L16 3L22 10Z"/></svg>'
  );
}
const wallet = () =>
  '<span class="pill">' + gem() + "绿钻 " + money + "</span>";
const btn = (text, action, c = "") =>
  '<button class="' + c + '" onclick="' + action + '">' + text + "</button>";
const row = (...children) => '<div class="row">' + children.join("") + "</div>";
const close = () => dialog.close();
function pop(title, desc, actions = btn("知道了", "closePop()", "primary")) {
  dialog.innerHTML = "<h2>" + title + "</h2><p>" + desc + "</p>" + row(actions);
  if (!dialog.open) dialog.showModal();
}
function closePop() {
  close();
}
function page(content, back = "home()", label = "返回") {
  close();
  main.className = "";
  main.innerHTML =
    "<nav>" + btn("‹ " + label, back) + wallet() + "</nav>" + content;
  window.scrollTo(0, 0);
}
function home() {
  close();
  main.className = "";
  const catalog = [
    [
      "森林斗兽棋",
      "#ffebac",
      "#b65a11",
      "#f99d32",
      face(5) + face(6) + face(7),
      "黄钻 128　Lv.2",
    ],
    [
      "象棋翻翻棋",
      "#bce9ff",
      "#195c98",
      "#47a9dd",
      '<span class="medal" style="color:#25303a">車</span><span class="medal">帥</span><span class="medal" style="color:#25303a">馬</span>',
      "蓝钻 106　Lv.2",
    ],
    [
      "中国围棋",
      "#c0eeac",
      "#125940",
      "#32a976",
      stone(2) + stone(1) + stone(2),
      "绿钻 " + money + "　Lv.1",
    ],
  ];
  main.innerHTML =
    '<nav><span class="pill">' +
    face(5) +
    " 小棋手</span>" +
    btn("家长设置", "settings()") +
    '</nav><section class="stack"><h1>森林<b>棋乐园</b></h1><div class="shelf">' +
    catalog
      .map(
        ([name, wash, ink, paint, art, cash], i) =>
          '<article class="box tile" style="--wash:' +
          wash +
          ";--ink:" +
          ink +
          ";--paint:" +
          paint +
          '"><div class="art">' +
          art +
          "</div><h2>" +
          name +
          "</h2>" +
          row(gem(i) + cash) +
          btn(
            i === 2 ? (game ? "回到围棋" : "学下围棋") : "开始挑战",
            i === 2 ? "hub()" : "old(" + i + ")",
            "primary",
          ) +
          "</article>",
      )
      .join("") +
    '</div><div class="bar">' +
    btn("我的成绩", "stats()") +
    btn("原型导览", "tour()") +
    "</div></section>";
}
function old(i) {
  pop(
    ["森林斗兽棋", "象棋翻翻棋"][i],
    "沿用 V2 的游戏体验。可在新窗口打开旧版原型。",
    btn("留下", "closePop()") +
      btn(
        "打开 V2 原型",
        "window.open('v2.html','_blank','noopener')",
        "primary",
      ),
  );
}
function settings() {
  pop(
    "围棋设置 · 预览",
    "只影响这次原型体验。<br>黄钻、蓝钻和绿钻各自独立。",
    btn(direct ? "直接落子" : "两次确认", "direct=!direct;settings()", "on") +
      btn(helper ? "数气已开" : "数气已关", "helper=!helper;settings()") +
      btn("完成", "closePop()", "sun"),
  );
}
function stats() {
  pop(
    "我的围棋成绩",
    face(8) +
      "<br>Lv.1　围棋萌芽<br>课堂 " +
      earned.size +
      " / 14　" +
      gem() +
      " " +
      money +
      " 绿钻<br>练习不扣钻，正式棋单独计分。",
  );
}
function tour() {
  pop(
    "挑一个场景试试",
    "原型使用固定棋形，刷新重置。<br>示例局不影响已暂停的对战。",
    btn("数气", "lesson(3)") +
      btn("吃一子", "lesson(4)") +
      btn("死活确认", "endDemo()") +
      btn("关闭", "closePop()"),
  );
}
function hub() {
  money = Math.max(0, money);
  const entries = [
    [
      8,
      "启蒙课堂",
      earned.size
        ? "已学 " + earned.size + " / 14 关 · 继续练习"
        : "从零开始 · 跟小兔兔学下棋",
      "lessons()",
    ],
    [9, "吃子挑战", "先吃 1、3、5 或 10 子 · 免费练习", "setup(0)"],
    [10, "正式围棋", "9 路对局 · 比比谁围的地盘大", "setup(1)"],
  ];
  page(
    '<section class="stack"><h1>中国<b>围棋</b></h1><div class="modes">' +
      entries
        .map(([i, t, d, a]) =>
          btn(
            face(i) +
              "<div><strong>" +
              t +
              "</strong><small>" +
              d +
              "</small></div><span>›</span>",
            a,
            "mode",
          ),
        )
        .join("") +
      "</div>" +
      (game
        ? btn(
            "继续" + game.mode + " · " + names[game.level],
            "resume()",
            "primary",
          )
        : "") +
      '<div class="bar">' +
      btn("围棋成绩", "stats()") +
      btn("终局示例", "endDemo()") +
      "</div></section>",
    "home()",
    "大厅",
  );
}
const titles =
  "认识黑白 点交叉点 找一口气 数整块气 吃掉一子 救救黑棋 连接黑棋 认识禁入 打劫 认识眼 两只真眼 围地 比地盘 第一盘棋".split(
    " ",
  );
function lessons() {
  page(
    '<section class="box sheet"><h2>启蒙课堂　' +
      earned.size +
      ' / 14</h2><div class="lessons">' +
      titles
        .map((t, i) =>
          btn(
            '<span class="num">' +
              (earned.has(i) ? "✓" : i + 1) +
              "</span>" +
              t,
            "lesson(" + i + ")",
            lastLesson === i ? "sun" : "",
          ),
        )
        .join("") +
      "</div><small>首次过关 +2 绿钻 · 答错可以再来</small></section>",
    "hub()",
  );
}
function setup(formal) {
  mode = formal ? "正式棋" : "挑战";
  const select = formal
    ? [1, 2]
        .map((v) =>
          btn(
            stone(v) + (v === 1 ? "我执黑 · 先手" : "我执白 · 后手"),
            "me=" + v + ";setup(1)",
            v === me ? "on" : "",
          ),
        )
        .join("")
    : [1, 3, 5, 10]
        .map((n) =>
          btn(n + " 子", "goal=" + n + ";setup(0)", goal === n ? "on" : ""),
        )
        .join("");
  page(
    '<section class="sheet box"><h2>' +
      (formal ? "正式围棋 · 9 路" : "吃子挑战 · 先吃几颗？") +
      '</h2><div class="row opts" style="--s:22px">' +
      select +
      '</div><div class="bots">' +
      names
        .map((t, i) =>
          btn(
            face(8 + i) +
              t +
              "<small>" +
              ["入门", "简单", "普通", "困难"][i] +
              "</small>",
            "level=" + i + ";setup(" + formal + ")",
            level === i ? "on" : "",
          ),
        )
        .join("") +
      '</div><div class="note">' +
      (formal
        ? "黑贴 3¾ 子　赢 +" + wins[level] + "　输 −" + loss[level] + " 绿钻"
        : "练习免费，输了也不扣钻") +
      "</div>" +
      btn("开始" + mode, "begin()", "primary") +
      "</section>",
    "hub()",
  );
}
const split = (s) => (s ? s.split(" ") : []);
function position(black = "", white = "") {
  return Object.fromEntries(
    [black, white].flatMap((s, i) => split(s).map((k) => [k, i + 1])),
  );
}
function begin() {
  if (game) {
    const charge = game.mode === "正式棋" && game.played ? loss[game.level] : 0;
    pop(
      "已有一盘" + game.mode,
      "覆盖后不能继续。" +
        (game.played ? "这局按负局结束。" : "") +
        "<br>本次扣 " +
        charge +
        " 绿钻。",
      btn("继续原局", "resume()") +
        btn("确认覆盖", "money-=" + charge + ";launch()", "sun"),
    );
    return;
  }
  launch();
}
function launch() {
  const formal = mode === "正式棋";
  game = {
    mode,
    level,
    goal,
    me: formal ? me : 1,
    played: false,
    grid: formal ? position(me === 2 ? "E5" : "") : position("D5 E4 F5", "E5"),
    step: 0,
  };
  resume();
}
function resume() {
  scene = game;
  reset();
  draw();
}
function reset() {
  close();
  preview = "";
  marks = [];
  group = [];
  inspect = tip = false;
}
const coords = Array.from(
  { length: 81 },
  (_, n) => "ABCDEFGHI"[n % 9] + (1 + Math.floor(n / 9)),
);
const adjacent = (k) =>
  coords.filter(
    (t) =>
      Math.abs(t.charCodeAt(0) - k.charCodeAt(0)) + Math.abs(+t[1] - +k[1]) ===
      1,
  );
function count(k) {
  const board = scene.grid,
    cluster = new Set([k]),
    air = new Set();
  for (const x of cluster)
    for (const t of adjacent(x)) {
      if (!board[t]) air.add(t);
      else if (board[t] === board[k]) cluster.add(t);
    }
  group = [...cluster];
  marks = [...air];
  inspect = true;
  preview = "";
  tip = false;
  draw();
}
const tasks = [
  ["D5", "F5", "D5", "找黑棋，点一下它。"],
  ["", "", "E5", "点正中间的十字交叉点。"],
  ["D5 E4 F5", "E5", "E6", "白棋只剩一口气，点出它。"],
  ["D4 D5 E4", "", "D4", "点黑棋，数一数整块有几口气。"],
  ["D5 E4 F5", "E5", "E6", "堵住白棋最后一口气。"],
  ["E5", "D5 E4 F5", "E6", "黑棋只剩一口气，往下跑！"],
  ["D5 F5", "E4", "E5", "在两颗黑棋之间搭座桥。"],
  ["", "D5 E4 F5 E6", "E5", "点出黑棋没有气、不能下的位置。"],
  ["C2 B3 C4 D3", "D2 E3 D4", "C3", "黑棋刚提走一颗白棋，哪里不能马上回提？"],
  ["D4 E4 F4 D5 F5 D6 E6 F6", "", "E5", "点出黑棋围住的眼。"],
  [
    "C4 D4 E4 F4 G4 C5 E5 G5 C6 D6 E6 F6 G6",
    "",
    "D5",
    "找出两个分开的眼，先点其中一个。",
  ],
  ["A4 B4 C4 C1 C2 C3", "", "B2", "左上角是黑棋围的地。点里面的亮点。"],
  [
    "D1 D2 D3 D4 D5 D6 D7 D8 D9",
    "H1 H2 H3 H4 H5 H6 H7 H8 H9",
    "B5",
    "哪边围的空点更多？点黑棋围住的一侧。",
  ],
  [
    "D4 E4 F4 D5 F5",
    "C6 D6 F6 G6",
    "E5",
    "教学收官 · 下最后一手，再看数子示例。",
  ],
];
function lesson(i) {
  lastLesson = i;
  const [b, w, target, question] = tasks[i];
  scene = {
    lesson: i,
    mode: "课堂",
    grid: position(b, w),
    target,
    question,
    level: 0,
    me: i === 8 ? 2 : 1,
  };
  reset();
  draw();
}
function passClass() {
  const i = scene.lesson,
    first = !earned.has(i);
  if (first) {
    earned.add(i);
    money += 2;
  }
  lastLesson = (i + 1) % 14;
  const reason = [
    "黑棋先下，白棋后下。",
    "棋子放在两条线相交的地方。",
    "只看上下左右的空点。",
    "相同的气只数一次，一共有 7 口。",
    "没有气的白棋被提走啦！",
    "接上新棋，黑棋有了新的气。",
    "连成一块，就一起数气。",
    "这里提不到白棋，自己又没有气。",
    "马上回提会回到刚才的棋形。",
    "这是被黑棋围住的一个空点。",
    "两个真眼能让这块棋活下来。",
    "边线也能帮忙围地。",
    "黑棋围了三列，白棋只围了一列。",
    "正式棋比占地，吃子多不一定赢。",
  ][i];
  pop(
    "第 " + (i + 1) + " 关通过",
    face(8) +
      "<br>" +
      reason +
      "<br>" +
      gem() +
      (first ? " 绿钻 +2" : " 已完成 · 练习不重复发钻"),
    btn("回课堂", "lessons()") +
      btn(
        i === 13 ? "去挑战" : "下一关",
        i === 13 ? "hub()" : "lesson(" + lastLesson + ")",
        "primary",
      ),
  );
}
function advice() {
  const s = scene;
  if (inspect && group.length && s.lesson === 3)
    return "数一数绿点，选出一共有几口气。";
  if (inspect)
    return group.length
      ? "这块棋有 " + marks.length + " 口气，数数绿点。"
      : "点棋子数气，点空处不会落子。";
  if (preview) return "再点一次半透明棋子，确认落子。";
  if (s.phase === "playout") return "黑棋接下来要堵住白棋最后一口气。";
  if (s.phase === "review")
    return s.dead
      ? "左上白棋被围住了，点红叉可取消。"
      : "点左上白棋标为死子，或继续下。";
  if (s.phase === "score") return "黑棋占 44½ 子，白棋占 36½ 子。";
  if (s.mode === "课堂") return s.question;
  if (s.mode === "挑战")
    return tip ? "在亮点落子，堵住最后一口气。" : "你执黑，吃掉这颗白棋。";
  if (tip) return "试试亮点，先占一个空角。";
  return s.played
    ? "对手已应手。可停一手体验终局。"
    : "轮到你，点交叉点试一试。";
}
function highlight() {
  const s = scene;
  if (inspect || preview) return "";
  if (s.mode === "课堂")
    return tip || [1, 11].includes(s.lesson) ? s.target : "";
  if (s.mode === "挑战") return tip ? s.target || "E6" : "";
  return tip
    ? coords.find(
        (k) => ["C3", "G7", "C7", "G3", "E5"].includes(k) && !s.grid[k],
      )
    : "";
}
function renderBoard() {
  const s = scene,
    score = s.phase === "score",
    hot = highlight();
  return (
    '<div class="board" aria-label="9 路棋盘">' +
    coords
      .map((k) => {
        const v = score && k === "B2" ? 0 : s.grid[k],
          air = marks.indexOf(k);
        const own = k === "E5" ? "shared" : k[0] < "F" ? "dark" : "light";
        const content =
          (v
            ? stone(v)
            : score
              ? '<span class="territory ' + own + '"></span>'
              : preview === k
                ? stone(s.me, "preview")
                : air >= 0
                  ? "<em>" + (air + 1) + "</em>"
                  : hot === k
                    ? "<mark>＋</mark>"
                    : "") +
          (s.phase === "review" && s.dead && k === "B2" ? "<sub>×</sub>" : "");
        const label =
          k +
          (v === 1
            ? "黑棋"
            : v
              ? "白棋"
              : air >= 0
                ? "气"
                : score
                  ? { dark: "黑地", light: "白地", shared: "公共空点" }[own]
                  : "空点");
        return (
          '<button aria-label="' +
          label +
          '" class="pt ' +
          (["C3", "G3", "E5", "C7", "G7"].includes(k) ? "star " : "") +
          (group.includes(k) || s.last === k ? "focused" : "") +
          '" onclick="point(\'' +
          k +
          "')\">" +
          content +
          "</button>"
        );
      })
      .join("") +
    "</div>"
  );
}
function draw() {
  close();
  const s = scene,
    learn = s.mode === "课堂",
    capture = s.mode === "挑战",
    review = s.phase === "review",
    score = s.phase === "score";
  const number = learn
    ? "第 " + (s.lesson + 1) + " 关"
    : capture
      ? "先吃 " + s.goal + " 子"
      : "9 路";
  const tag = score
    ? "数子预览"
    : review
      ? "确认死活"
      : learn
        ? titles[s.lesson]
        : capture
          ? "已吃 " + s.step + " / " + s.goal
          : s.me === 1
            ? "我执黑"
            : "我执白";
  const side =
    btn(learn ? "‹ 课堂" : "‹ 围棋", learn ? "lessons()" : "hub()") +
    '<div class="pill"><strong>' +
    tag +
    '</strong></div><div class="pill">' +
    number +
    "</div>";
  let actions = "";
  if (score) {
    actions =
      '<div class="box totals"><div>黑贴后 <b>40.75</b></div><div>白贴后 <b>40.25</b></div></div>' +
      row(
        btn("原盘", "review()"),
        btn("怎么算", "math()"),
        btn(s.lesson === 13 ? "完成教学" : "确认结算", "finish()", "primary"),
      );
  } else if (review) {
    actions =
      row(btn("继续下", "dispute()"), btn("同意数子", "agree()", "primary")) +
      btn("死子是什么？", "deadHelp()");
  } else if (learn) {
    actions =
      row(
        btn("示范", "showTip()", "sun"),
        btn("重试", "lesson(" + s.lesson + ")"),
        btn("数气", "toggleAir()", inspect ? "on" : ""),
      ) +
      (s.lesson === 3 && group.length
        ? row(
            ...[6, 7, 8].map((n) =>
              btn(n + " 口", "answer(" + n + ")", "primary"),
            ),
          )
        : "");
  } else {
    actions =
      '<div class="bar">' +
      btn("悔棋", "undo()") +
      btn("提示", "showTip()", "sun") +
      (helper
        ? btn(inspect ? "退出数气" : "数气", "toggleAir()", inspect ? "on" : "")
        : "") +
      btn("停一手", "pass()") +
      "</div>" +
      row(
        btn("认输", "resign()"),
        btn(
          preview ? "取消预览" : "对局说明",
          preview ? "reset();draw()" : "explain()",
        ),
      );
  }
  const info = learn
    ? "小兔兔老师"
    : score
      ? "黑贴 3¾ 子"
      : review
        ? "双方都停了一手"
        : (s.mode === "挑战" ? "黑棋 · " : "") + "对手 " + names[s.level];
  main.className = "boardview";
  main.innerHTML =
    '<section class="table"><div class="side">' +
    side +
    "</div>" +
    renderBoard() +
    '<div class="tools"><div class="coach box">' +
    face(8 + s.level) +
    "<div><small>" +
    info +
    '</small><p aria-live="polite">' +
    advice() +
    "</p></div></div>" +
    actions +
    "</div></section>";
  window.scrollTo(0, 0);
}
function showTip() {
  if (scene.mode === "正式棋" && scene.used) {
    pop(
      "再看一次提示",
      "这次需要 1 绿钻，当前有 " + money + " 颗。",
      btn("取消", "closePop()") + btn("使用提示", "money--;tipOn()", "primary"),
    );
    return;
  }
  tipOn();
}
function tipOn() {
  reset();
  scene.used = true;
  tip = true;
  draw();
}
function toggleAir() {
  const next = !inspect;
  reset();
  inspect = next;
  draw();
}
function answer(n) {
  if (n === 7) passClass();
  else pop("再数一次", "同一个空点只数一次，看看绿色数字。");
}
function point(k) {
  const s = scene,
    v = s.grid[k],
    i = s.lesson;
  if (s.phase === "score") {
    math();
    return;
  }
  if (s.phase === "review") {
    if (k === "B2") {
      s.dead = !s.dead;
      draw();
    } else deadHelp();
    return;
  }
  if (inspect) {
    if (v) count(k);
    return;
  }
  if (i === 3) {
    if (v) count(k);
    else pop("点一颗黑棋", "同色相连的棋子一起数气。");
    return;
  }
  if (i === 10 && ["D5", "F5"].includes(k)) {
    if (!s.eye) {
      s.eye = k;
      s.target = k === "D5" ? "F5" : "D5";
      s.question = "找到一个了，再点另一个眼。";
      s.last = k;
      draw();
      return;
    }
    if (k !== s.eye) passClass();
    return;
  }
  if (
    i !== undefined &&
    s.target !== k &&
    !(i === 12 && k[0] < "D") &&
    !(i === 0 && v === 1)
  ) {
    pop(
      "再试试",
      s.question + "<br>答错不扣绿钻。",
      btn("试试看", "closePop()") + btn("看示范", "showTip()", "sun"),
    );
    return;
  }
  if ([0, 2, 7, 8, 9, 11, 12].includes(i)) {
    passClass();
    return;
  }
  if (v) {
    pop("已经有棋子啦", "请选择空的交叉点，或用数气查看这块棋。");
    return;
  }
  if (!direct && preview !== k) {
    preview = k;
    draw();
    return;
  }
  reset();
  if (i !== undefined) {
    s.grid[k] = 1;
    s.last = k;
    if (i === 4) delete s.grid.E5;
    if (i === 13) {
      s.played = true;
      pop(
        "进入数子教学",
        "接下来切换到一盘已经下完的示例，看看谁占的地盘大。",
        btn("去数子", "endDemo(true)", "primary"),
      );
      return;
    }
    draw();
    passClass();
    return;
  }
  if (s.mode === "挑战") {
    if (k !== (s.target || "E6")) {
      pop(
        "试试另一点",
        "这道练习要用一手提走白棋。先点数气，看看白棋还剩几口气。",
      );
      return;
    }
    s.step++;
    s.played = true;
    s.grid[k] = 1;
    delete s.grid[s.victim || "E5"];
    s.last = k;
    draw();
    if (s.step >= s.goal) {
      game = null;
      pop(
        "挑战成功！",
        "你提走了 " + s.step + " 颗白棋。<br>练习免费 · 绿钻不变",
        btn("回围棋", "hub()") + btn("再来一次", "launch()", "primary"),
      );
    } else
      pop(
        "提走一颗！",
        "还差 " + (s.goal - s.step) + " 颗。换个位置再试一次！",
        btn("下一题", "nextCapture()", "primary"),
      );
    return;
  }
  if (s.ending) {
    pop("续下示例", "正式对局会从原盘继续下。原型可点停一手，再次进入终局。");
    return;
  }
  if (s.played) {
    pop("示例已走完一轮", "现在可以悔棋、停一手，或回围棋保存这盘示例。");
    return;
  }
  s.grid[k] = s.me;
  s.played = true;
  s.last = k;
  draw();
  const reply = ["E5", "G7", "C3"].find((t) => !s.grid[t]);
  s.grid[reply] = 3 - s.me;
  s.last = reply;
  draw();
}
function nextCapture() {
  const [victim, space] = [
    ["E5", "E6"],
    ["C3", "B3"],
    ["I9", "H9"],
    ["B7", "B6"],
    ["D1", "E1"],
    ["A4", "A5"],
    ["G3", "G4"],
    ["F7", "G7"],
    ["H1", "H2"],
    ["C8", "C9"],
  ][scene.step];
  scene.victim = victim;
  scene.target = space;
  scene.grid = position(
    adjacent(victim)
      .filter((x) => x !== space)
      .join(" "),
    victim,
  );
  scene.last = "";
  reset();
  draw();
}
function explain() {
  pop(
    "对局说明",
    scene.mode === "挑战"
      ? "固定练习题 · 先吃到目标数就赢。<br>提示和悔棋免费。"
      : "演示一轮落子与固定回应。<br>提示和悔棋各首次免费。<br>停一手可跳转到数子教学示例。",
  );
}
function undo() {
  const s = scene;
  if (!s.played || s.ending) {
    pop("还不能悔棋", "请先下一手，终局示例可从原盘继续。");
    return;
  }
  if (s.mode === "挑战") {
    s.step = Math.max(0, s.step - 1);
    s.played = !!s.step;
    nextCapture();
    return;
  }
  if (s.undone) {
    pop(
      "再悔一次",
      "需要 1 绿钻。",
      btn("取消", "closePop()") +
        btn("确认悔棋", "money--;rollback()", "primary"),
    );
    return;
  }
  rollback();
}
function rollback() {
  const s = scene;
  s.undone = true;
  s.grid = position(s.me === 2 ? "E5" : "");
  s.played = false;
  s.last = "";
  reset();
  draw();
}
function pass() {
  if (scene.mode === "挑战") {
    pop(
      "双方停手 · 和棋",
      "示例中对手也停了一手，没有人达到目标。",
      btn("回围棋", "game=null;hub()"),
    );
    return;
  }
  pop(
    "对手也停了一手",
    "将切换到固定的终局示例。<br>原型不会用开局盘面计算胜负。",
    btn("取消", "closePop()") +
      btn("确认死活", "endDemo(false,true)", "primary"),
  );
}
function resign() {
  const s = scene,
    cost = s.played && s.mode === "正式棋" ? loss[s.level] : 0;
  pop(
    s.played ? "确定认输？" : "退出本局？",
    "本次扣 " + cost + " 绿钻。",
    btn("继续下", "closePop()") +
      btn("确定", "money-=" + cost + ";game=null;hub()", "sun"),
  );
}
const endGrid = () =>
  position(
    "E1 E2 E3 E4 E6 E7 E8 E9 D5 B1 A2 C2 A3 C3 B4 D1 D2 D3 D4 D6 D7 D8 D9 C5 C6 C7 C8 C9 B6 B8",
    "F1 F2 F3 F4 F5 F6 F7 F8 F9 G1 G2 G3 G4 G5 G6 G7 G8 G9 H2 H4 H5 H6 H8 I4 I6 B2",
  );
function endDemo(learn = false, linked = false) {
  scene = {
    mode: "正式棋",
    me: linked ? game.me : 1,
    level: linked ? game.level : 1,
    grid: endGrid(),
    dead: true,
    ending: true,
    linked,
    played: true,
    lesson: learn ? 13 : undefined,
  };
  if (linked) game = scene;
  review();
}
function review() {
  if (scene.grid.B3) {
    scene.grid = endGrid();
    scene.dead = true;
    scene.last = "";
  }
  reset();
  scene.phase = "review";
  draw();
}
function deadHelp() {
  pop(
    "什么是死子？",
    "左上白棋只剩下面一口气，黑棋堵住它就能提走。点这颗白棋切换标记。看不准时可以继续下。",
  );
}
function agree() {
  if (!scene.dead) {
    dispute();
    return;
  }
  scene.phase = "score";
  draw();
}
function dispute() {
  pop(
    "要继续下吗？",
    "原盘保留，不扣钻。示例将展示用黑棋在 B3 实战提子。",
    btn("返回原盘", "review()") + btn("实战收完", "playOut()", "primary"),
  );
}
function playOut() {
  reset();
  scene.phase = "playout";
  scene.dead = false;
  draw();
  pop(
    "用棋说话",
    "原盘没有移子。黑棋在 B3 提走白棋，双方再停手。",
    btn("查看提子", "removeDead()", "primary"),
  );
}
function removeDead() {
  scene.grid.B3 = 1;
  delete scene.grid.B2;
  scene.last = "B3";
  scene.phase = "score";
  draw();
}
function math() {
  const n = scene.grid.B3 ? 31 : 30;
  pop(
    "一共 81 个点",
    "黑棋 " +
      n +
      " 子 + " +
      (44 - n) +
      " 空 + ½ 公共 = 44½<br>白棋 25 子 + 11 空 + ½ 公共 = 36½<br>黑贴 3¾ 子给白棋<br>黑 40.75　白 40.25<br>黑方超过一半 40.5，所以黑胜 ¼ 子。",
  );
}
function finish() {
  const s = scene;
  if (s.lesson === 13) {
    passClass();
    return;
  }
  const delta = s.me === 1 ? wins[s.level] : -loss[s.level];
  if (s.linked) {
    money += delta;
    game = null;
  }
  pop(
    "黑胜 ¼ 子",
    "你执" +
      (s.me === 1 ? "黑 · 挑战成功！" : "白 · 下次再试！") +
      "<br>黑 40.75　白 40.25<br>" +
      gem() +
      (s.linked
        ? " 绿钻 " + (delta > 0 ? "+" : "") + delta + " · 余额 " + money
        : " 数子示例 · 不改余额"),
    btn("返回围棋", "hub()", "primary") + btn("再看示例", "endDemo()"),
  );
}
home();
