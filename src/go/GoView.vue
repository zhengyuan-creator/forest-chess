<script setup lang="ts">
import { computed, ref, watch, onUnmounted } from "vue";
import { names, limits, type State } from "../state";
import { coord, group, play, score } from "./rules";
import {
  act,
  complete,
  create,
  history,
  start,
  resign,
  resume,
  finish,
  agree,
  agreed,
  fee,
  undo,
  hint,
  type Match,
} from "./match";
import { lesson, names as topics, why } from "./lessons";
import Robot from "./worker?worker&inline";
import { choose } from "./ai";
const props = defineProps<{
  s: State;
  locked: boolean;
  face: (i: number) => { backgroundPosition: string };
  write: (fn: (s: State) => void, after?: () => void) => Promise<void>;
  confirm: (text: string, fn: () => void) => void;
}>();
const emit = defineEmits<{
  home: [];
  message: [string];
  activity: [string];
  sound: [
    "place" | "capture" | "undo" | "start" | "win" | "loss" | "select" | "draw",
  ];
}>();
const g = computed(() => props.s.go),
  cfg = computed(() => props.s.cfg);
const page = ref("hub"),
  target = ref(1),
  level = ref(0),
  child = ref(1),
  n = ref(1),
  step = ref(0),
  gain = ref(0);
const studying = computed(() => page.value === "study");
const m = computed(() => (studying.value ? g.value.study! : g.value.m!));
const puzzle = computed(() => page.value === "lesson");
const table = computed(() => ["play", "study", "lesson"].includes(page.value));
const q = computed(() => lesson(Math.min(13, n.value), step.value >= 2));
const practiced = ref(false);
const cells = computed(() => {
  if (!puzzle.value) return m.value.b;
  const { b, answer, h } = q.value;
  return (practiced.value || step.value === 3) && [2, 5, 6, 7].includes(n.value)
    ? play(b, 1, answer, h).b
    : b;
});
const prev = ref(-1),
  focus = ref(-1),
  air = ref(false),
  note = ref(""),
  preview = ref(false),
  original = ref(false),
  eye = ref(-1),
  thinking = ref(false);
const selected = computed(() =>
  focus.value >= 0 && cells.value[focus.value]
    ? group(cells.value, focus.value)
    : null,
);
const dots = computed(() => Array.from(selected.value?.air || []));
const total = computed(() => score(m.value.b, m.value.dead));
const ended = computed(
  () => !puzzle.value && ["end", "void"].includes(m.value.phase),
);
const scored = computed(
  () =>
    !puzzle.value &&
    !original.value &&
    (preview.value || m.value.reason === "数子"),
);
const active = computed(
  () => g.value.m && ["play", "review"].includes(g.value.m.phase),
);
const rank = computed(
  () => limits.filter((v) => g.value.honor >= v).length - 1,
);
const titles =
  "围棋萌芽 数气小能手 吃子小高手 黑白小将 围地高手 棋盘勇士 围棋达人 围棋大师 森林棋圣 黑白棋王".split(
    " ",
  );
const mode = (x: Match) => (x.target ? "先吃 " + x.target + " 子" : "正式围棋");
const stone = (v: number) => (v === 1 ? "黑" : "白");
const slot = () => (studying.value ? "study" : "m");
function reset() {
  practiced.value = false;
  prev.value = focus.value = eye.value = -1;
  air.value = preview.value = original.value = false;
  note.value = "";
}
function open(v: string) {
  reset();
  page.value = v;
}
function back() {
  if (page.value === "hub") {
    emit("home");
    return;
  }
  const dest = puzzle.value || studying.value ? "lessons" : "hub";
  if (table.value)
    props.write(
      () => {},
      () => open(dest),
    );
  else open(dest);
}
function setup(t: number) {
  target.value = t;
  child.value = 1;
  level.value = 0;
  open("setup");
}
function begin() {
  const run = () =>
    props.write(
      (s) => {
        start(s, target.value, level.value, child.value);
      },
      () => {
        open("play");
        emit("sound", "start");
      },
    );
  const old = g.value.m;
  if (old && active.value)
    props.confirm(
      "放弃" +
        mode(old) +
        "并换局？" +
        (old.ever
          ? "按负局记录，扣 " +
            (!old.target && old.cfg.on
              ? Math.min(g.value.cash, old.cfg.loss[old.level])
              : 0) +
            " 绿钻。"
          : "尚未行动，不扣钻。"),
      run,
    );
  else run();
}
function learn(i: number) {
  n.value = i;
  step.value = 0;
  gain.value = 0;
  props.write(
    (s) => {
      s.go.lesson = i;
      if (
        i === 14 &&
        (!s.go.study || ["end", "void"].includes(s.go.study.phase))
      )
        s.go.study = create({ ...s.cfg, on: false }, 0, 0, 1);
    },
    () => open(i === 14 ? "study" : "lesson"),
  );
}
function advance() {
  if (step.value === 1) {
    reset();
    practiced.value = true;
    note.value = "答对了！" + why[n.value - 1] + " 换一道题吧。";
    return;
  }
  const before = g.value.cash;
  props.write(
    (s) => {
      complete(s, n.value);
      s.go.lesson = n.value + 1;
    },
    () => {
      reset();
      gain.value = g.value.cash - before;
      step.value = 3;
      emit("sound", "win");
    },
  );
}
function task(i: number) {
  if (step.value === 0 || step.value === 3 || practiced.value) return;
  const { answer, b, flip, h } = q.value,
    k = n.value;
  if (k === 4 && b[i]) {
    focus.value = i;
    note.value = "数一数绿点，共有几口气？";
    return;
  }
  const right =
    k === 11
      ? [flip(39), flip(41)].includes(i)
      : k === 12
        ? [0, 1, 9, 10, 18, 19].map(flip).includes(i)
        : k === 13
          ? flip(i) % 9 < 3
          : i === answer;
  if (!right) {
    note.value = "再看看 " + coord(answer) + " 附近。" + why[k - 1];
    return;
  }
  if (k === 11) {
    if (eye.value < 0 || eye.value === i) {
      eye.value = i;
      note.value = "再点另一个眼。";
      return;
    }
  }
  if ([2, 5, 6, 7].includes(k)) {
    if (!g.value.direct && prev.value !== i) {
      prev.value = i;
      note.value = "再点一次确认。";
      return;
    }
    const x = play(b, 1, i, h);
    if (x.error) {
      note.value = x.error;
      return;
    }
    emit("sound", x.taken ? "capture" : "place");
  }
  if ([8, 9].includes(k) && !play(b, k === 9 ? 2 : 1, i, h).error) return;
  advance();
}
function change(
  fn: (s: State, x: Match) => void,
  cue: "place" | "undo" | "select" = "select",
) {
  const key = slot(),
    old = m.value,
    before = g.value.cash;
  props.write(
    (s) => {
      const x = s.go[key]!;
      if (!x || x.id !== old.id || x.revision !== old.revision)
        throw Error("棋局已变化");
      fn(s, x);
      if (x.phase === "end") finish(s, x);
    },
    () => {
      reset();
      gain.value = g.value.cash - before;
      const x = m.value;
      emit(
        "sound",
        x.phase === "end"
          ? !x.winner
            ? "draw"
            : x.winner === x.child
              ? "win"
              : "loss"
          : x.takes[old.turn] > old.takes[old.turn]
            ? "capture"
            : cue,
      );
    },
  );
}
function move(i: number) {
  change((_, x) => act(x, i), "place");
}
function tap(i: number) {
  if (puzzle.value) return task(i);
  const x = m.value;
  if (x.phase === "review" && !preview.value && !x.real && x.b[i]) {
    change((_, a) => {
      const block = group(a.b, i).stones;
      a.dead = a.dead.includes(i)
        ? a.dead.filter((j) => !block.includes(j))
        : a.dead.concat(block);
    });
    return;
  }
  if (x.phase !== "play") return;
  if (air.value) {
    focus.value = x.b[i] ? i : -1;
    note.value = selected.value
      ? "这一块有 " + dots.value.length + " 口气。"
      : "点一颗棋子数气。";
    return;
  }
  if (x.turn !== x.child || thinking.value) return;
  const trial = play(x.b, x.turn, i, history(x));
  if (trial.error) {
    note.value = trial.error;
    return;
  }
  if (prev.value === i || g.value.direct) move(i);
  else {
    prev.value = i;
    note.value = "再点 " + coord(i) + " 确认，或改选其他位置。";
    emit("sound", "select");
  }
}
const hidden = ref(document.hidden);
function visibility() {
  hidden.value = document.hidden;
}
document.addEventListener("visibilitychange", visibility);
let worker: Worker | undefined,
  timer = 0,
  generation = 0;
function stop() {
  generation++;
  worker?.terminate();
  worker = undefined;
  clearTimeout(timer);
  thinking.value = false;
}
function search(tip = false) {
  if (props.locked || hidden.value || thinking.value) return;
  const x = m.value,
    token = ++generation;
  thinking.value = true;
  const valid = () =>
    token === generation && !props.locked && !document.hidden && m.value === x;
  function deliver(i: number) {
    if (!valid()) return;
    stop();
    if (tip) {
      if (i < 0) {
        note.value = "可以考虑停一手。";
        return;
      }
      change((s, a) => hint(s, a, i));
    } else move(i);
  }
  function fail() {
    if (!valid()) return;
    if (tip) {
      stop();
      note.value = "提示暂时不可用，请重试。";
      return;
    }
    deliver(choose(x, 1));
  }
  try {
    worker = new Robot();
    worker.onmessage = ({ data }) => {
      if (!valid()) return;
      if (data !== -1 && play(x.b, x.turn, data, history(x)).error)
        return fail();
      clearTimeout(timer);
      timer = window.setTimeout(() => deliver(data), 260);
    };
    worker.onerror = fail;
    timer = window.setTimeout(fail, 1800);
    worker.postMessage({ match: x, level: tip ? 2 : x.level });
  } catch {
    fail();
  }
}
watch(
  [page, hidden, () => props.locked, m],
  () => {
    stop();
    if (
      !hidden.value &&
      !props.locked &&
      ["study", "play"].includes(page.value) &&
      m.value?.phase === "play" &&
      m.value.turn !== m.value.child
    )
      search();
  },
  { flush: "post" },
);
watch(
  () => (table.value && !ended.value ? page.value : ""),
  (v) => emit("activity", v),
);
onUnmounted(() => {
  stop();
  document.removeEventListener("visibilitychange", visibility);
  emit("activity", "");
});
function tipText(x: Match) {
  if (x.tip === null) return "";
  const r = play(x.b, x.turn, x.tip, history(x));
  return (
    "试试 " +
    coord(x.tip) +
    (r.taken
      ? "，能吃 " + r.taken + " 子。"
      : "，落子后有 " + group(r.b, x.tip).air.size + " 口气。")
  );
}
function math() {
  const { live, count, black, white } = total.value;
  emit(
    "message",
    "黑活子 " +
      live[1] +
      " + 围空 " +
      (count[1] - live[1]) +
      "，白活子 " +
      live[2] +
      " + 围空 " +
      (count[2] - live[2]) +
      "。公共 " +
      count[0] +
      " 点各半。黑 " +
      (black + 15) / 4 +
      " − 3¾ = " +
      black / 4 +
      "，白 " +
      (white - 15) / 4 +
      " + 3¾ = " +
      white / 4 +
      "。胜方超过 40½ 的部分就是胜子数。",
  );
}
const advice = computed(() => {
  if (note.value) return note.value;
  if (puzzle.value)
    return step.value === 3
      ? why[n.value - 1]
      : step.value === 0
        ? why[n.value - 1]
        : q.value.question;
  const x = m.value;
  if (ended.value && studying.value && x.phase === "end")
    return (
      "完成第一局！" + (gain.value ? "绿钻 +" + gain.value : "输赢都能过关。")
    );
  if (scored.value)
    return (
      "黑 " +
      total.value.black / 4 +
      " · 白 " +
      total.value.white / 4 +
      "，" +
      (total.value.black > 162 ? "黑" : "白") +
      "胜 " +
      Math.abs(total.value.black - 162) / 4 +
      " 子"
    );
  if (ended.value)
    return (
      x.reason +
      " · " +
      (x.phase === "void"
        ? "不计成绩"
        : (!x.winner ? "和棋" : x.winner === x.child ? "你赢了" : "再接再厉") +
          " · 绿钻 " +
          (g.value.games.find((a) => a.id === x.id)?.amount ?? 0))
    );
  if (x.phase === "review")
    return x.real
      ? "实战收完，剩余均算活。"
      : !agreed(x)
        ? "标记有争议，取消改动或继续下。"
        : x.dead.length
          ? "红叉棋块只剩一气，无法救出。点整块调整。"
          : "暂未发现必死棋块，可点棋子标记。";
  if (thinking.value)
    return x.turn === x.child ? "正在找提示…" : names[x.level] + " 正在想…";
  return (
    tipText(x) ||
    (x.passes
      ? "对方停了一手。"
      : x.target
        ? "练习 · 还差 " + (x.target - x.takes[x.child]) + " 子"
        : "轮到你了，点交叉点落子。")
  );
});
</script>
<template>
  <div :class="table ? 'boardview' : 'goPage'">
    <nav v-if="!table">
      <button @click="back">返回</button
      ><button @click="open('stats')">💚 绿钻 {{ g.cash }}</button>
    </nav>
    <section v-if="page === 'hub'" class="stack">
      <h1>中国<b>围棋</b></h1>
      <div class="modes">
        <button
          class="mode"
          v-for="(title, j) in ['启蒙课堂', '吃子挑战', '正式围棋']"
          @click="j === 0 ? open('lessons') : setup(j === 1 ? 1 : 0)"
        >
          <i :style="face(8 + j)" />
          <div>
            <strong>{{ title }}</strong><small>{{
              [
                g.done.length
                  ? "已学 " + g.done.length + " / 14 关"
                  : "从零开始 · 跟小兔兔学下棋",
                "先吃 1、3、5 或 10 子 · 免费练习",
                "9 路对局 · 比比谁围的地盘大",
              ][j]
            }}</small>
          </div>
          <span>›</span>
        </button>
        <button v-if="active" class="primary" @click="open('play')">
          <span>继续围棋</span> · {{ mode(m) }}
        </button>
        <div class="row">
          <button @click="open('stats')">我的成绩</button
          ><button @click="open('prefs')">围棋设置</button>
        </div>
      </div>
    </section>
    <section v-else-if="page === 'prefs'" class="box sheet">
      <h2>围棋设置</h2>
      <button @click="write((s) => (s.go.air = !s.go.air))">
        数气助手 · {{ g.air ? "开" : "关" }}
      </button>
      <button @click="write((s) => (s.go.direct = !s.go.direct))">
        落子方式 · {{ g.direct ? "直接落子" : "再次点击确认" }}
      </button>
      <small>绿钻赏罚和休息时间由大厅的家长设置管理。</small>
    </section>
    <section v-else-if="page === 'stats'" class="box sheet">
      <h2>{{ titles[rank] }} · 荣誉 {{ g.honor }}</h2>
      <strong>围棋战绩 · {{ g.games.length }} 局</strong>
      <div v-for="r in g.games">
        {{ r.target ? "吃 " + r.target + " 子" : "正式" }} ·
        {{ names[r.level] }} · {{ r.reason }} ·
        {{ r.result > 0 ? "胜" : r.result ? "负" : "和" }} · {{ r.steps }} 手 ·
        {{ r.seconds }} 秒 · {{ r.amount }} 绿钻 · 余额 {{ r.balance }}
      </div>
      <h2>绿钻明细</h2>
      <div v-for="e in g.log">
        {{ new Date(e.time).toLocaleDateString() }} {{ e.text }}　{{
          e.amount > 0 ? "+" : ""
        }}{{ e.amount }} · 余额 {{ e.balance }}
      </div>
    </section>
    <section v-else-if="page === 'lessons'" class="sheet box">
      <h2>启蒙课堂 · {{ g.done.length }} / 14</h2>
      <div class="lessons">
        <button
          v-for="(t, j) in topics"
          :class="{ on: g.lesson === j + 1 }"
          @click="learn(j + 1)"
        >
          <b class="num">{{ g.done.includes(j + 1) ? "✓" : j + 1 }}</b><span>{{
            t
          }}</span>
        </button>
      </div>
      <small
        >{{ cfg.on ? "每关首次通过 +2 绿钻" : "自由学习" }} ·
        随时可以重练</small
      >
    </section>
    <section v-else-if="page === 'setup'" class="sheet box">
      <h2>{{ target ? "吃子挑战 · 先吃几颗？" : "正式围棋 · 9 路" }}</h2>
      <div class="row opts" v-if="target">
        <button
          v-for="k in [1, 3, 5, 10]"
          :class="{ on: target === k }"
          @click="target = k"
        >
          {{ k }} 子
        </button>
      </div>
      <div v-else class="row opts">
        <button
          v-for="k in [1, 2]"
          :class="{ on: child === k }"
          @click="child = k"
        >
          {{ k === 1 ? "我执黑 · 先手" : "我执白 · 后手" }}
        </button>
      </div>
      <div class="bots">
        <button
          v-for="(v, j) in names"
          :class="{ on: level === j }"
          @click="level = j"
        >
          <i :style="face(j + 8)" />{{ v
          }}<small>{{ ["入门", "简单", "普通", "困难"][j] }}</small>
        </button>
      </div>
      <small>{{
        target
          ? "练习 · 提示、悔棋免费，不计奖罚"
          : "黑贴 3¾ 子 · " +
            (cfg.on
              ? "胜 +" + cfg.win[level] + " / 负 −" + cfg.loss[level] + " 绿钻"
              : "自由对战")
      }}</small>
      <button class="primary" @click="begin">开始对局</button>
    </section>
    <section
      v-else-if="table"
      class="table"
      :class="{ counting: !puzzle && (preview || ended) }"
    >
      <div class="side">
        <button @click="back">返回</button>
        <div class="pill">
          <strong>{{
            puzzle ? topics[n - 1] : studying ? "第一盘棋" : mode(m)
          }}</strong>
        </div>
        <div class="pill">
          {{
            puzzle
              ? "第 " + n + " 关"
              : m.target
                ? "我 " + m.takes[m.child] + " : " + m.takes[3 - m.child]
                : m.phase === "review"
                  ? "确认死活"
                  : "我执" + stone(m.child)
          }}
        </div>
      </div>
      <div class="board" aria-label="9 路棋盘">
        <svg viewBox="0 0 90 90" class="lines" aria-hidden="true">
          <path
            v-for="k in 9"
            :d="'M5 ' + (k * 10 - 5) + 'h80 M' + (k * 10 - 5) + ' 5v80'"
            stroke="#6e401d"
            stroke-width=".32"
          />
        </svg>
        <button
          v-for="(v, i) in cells"
          class="pt"
          :class="{
            star: [20, 24, 40, 56, 60].includes(i),
            focused:
              selected?.stones.includes(i) ||
              (!puzzle && m.last === i) ||
              eye === i,
          }"
          :aria-label="
            coord(i) +
            (v ? stone(v) + '棋' : '空点') +
            (!puzzle && m.last === i ? ' 上一步' : '') +
            (v && group(cells, i).air.size === 1 ? ' 只剩一气' : '')
          "
          @click="tap(i)"
        >
          <span
            v-if="v && !(scored && m.dead.includes(i))"
            :class="v === 1 ? 'black' : 'white'"
          />
          <span
            v-else-if="scored"
            class="territory"
            :class="['shared', 'dark', 'light'][total.owner[i]]"
          />
          <span
            v-else-if="prev === i"
            class="preview"
            :class="puzzle || m.child === 1 ? 'black' : 'white'"
          />
          <em v-if="dots.includes(i)">{{ dots.indexOf(i) + 1 }}</em>
          <mark
            v-else-if="
              puzzle
                ? !practiced && step < 2 && i === q.answer
                : m.tip === i && prev < 0
            "
            >★</mark
          >
          <sub v-if="!puzzle && m.dead.includes(i) && !original">×</sub>
        </button>
      </div>
      <div class="tools">
        <small
          class="pill"
          v-if="!puzzle && ended && m.reason === '数子' && !studying"
          >绿钻 {{ gain >= 0 ? "+" : "" }}{{ gain }} · 余额 {{ g.cash }}</small
        >
        <div class="coach box">
          <i :style="face(puzzle ? 8 : 8 + m.level)" />
          <div>
            <small>{{
              puzzle
                ? ["跟我看 ★", "跟着练", "自己试试", "过关啦！"][step]
                : ended
                  ? "对局结束"
                  : preview
                    ? "数子预览"
                    : m.phase === "review"
                      ? "确认死活"
                      : names[m.level] + " · " + stone(m.turn) + "棋走"
            }}</small>
            <p aria-live="polite">{{ advice }}</p>
          </div>
        </div>
        <template v-if="puzzle">
          <button v-if="step === 0" class="primary" @click="step = 1">
            试一试
          </button>
          <div v-else-if="step === 3">
            <div class="pill">{{ gain ? "绿钻 +" + gain : "已完成" }}</div>
            <div class="row">
              <button @click="open('lessons')">回课堂</button
              ><button class="primary" @click="learn(n + 1)">下一关</button>
            </div>
          </div>
          <template v-else>
            <div v-if="n === 4 && selected" class="bar">
              <button
                v-for="a in [6, 7, 8]"
                @click="
                  a === dots.length
                    ? advance()
                    : (note = '共享的绿点只数一次哦。')
                "
              >
                {{ a }} 口
              </button>
            </div>
            <div class="row">
              <button
                @click="
                  reset();
                  step = 0;
                "
              >
                再看一次</button
              ><button
                v-if="step === 1 && practiced"
                @click="
                  reset();
                  step = 2;
                "
              >
                自己试试
              </button>
            </div>
          </template></template
        >
        <template v-else-if="ended || preview">
          <small class="pill" v-if="m.reason === '数子' || preview"
            >黑 {{ total.black / 4 }} · 白 {{ total.white / 4 }} · 公共
            {{ total.count[0] }}</small
          >
          <div class="bar" v-if="m.reason === '数子' || preview">
            <button @click="original = !original">
              {{ original ? "看数子" : "原盘" }}</button><button @click="math">
              怎么算
            </button>
          </div>
          <div class="row" v-if="preview">
            <button @click="reset">再看看</button
            ><button class="primary" @click="change((_, a) => agree(a))">
              确认结算
            </button>
          </div>
          <button v-else class="primary" @click="back">
            {{ studying ? "回课堂" : "回围棋乐园" }}
          </button>
        </template>
        <template v-else-if="m.phase === 'review'">
          <button
            class="primary"
            :disabled="!agreed(m)"
            @click="preview = true"
          >
            同意数子
          </button>
          <div class="bar">
            <button @click="change((_, x) => resume(x))">继续下</button
            ><button
              v-if="!m.real"
              @click="
                confirm(
                  '请先实际提掉争议棋子。下一次双方停手，剩下的棋都算活。',
                  () => change((_, x) => resume(x, true)),
                )
              "
            >
              实战收完
            </button>
          </div>
        </template>
        <template v-else>
          <div class="bar">
            <button
              v-if="g.air"
              :class="{ on: air }"
              @click="
                air = !air;
                focus = prev = -1;
                note = air ? '点棋子看看气。' : '';
              "
            >
              {{ air ? "退出数气" : "数气" }}
            </button>
            <button
              :disabled="thinking || m.tip !== null || m.turn !== m.child"
              @click="search(true)"
            >
              提示{{ fee(m, "hint") ? " −" + fee(m, "hint") : "" }}
            </button>
            <button @click="change(undo, 'undo')">
              悔棋{{ fee(m, "undo") ? " −" + fee(m, "undo") : "" }}
            </button>
            <button
              :disabled="thinking || m.turn !== m.child"
              @click="move(-1)"
            >
              停一手
            </button>
          </div>
          <div class="row">
            <button v-if="prev >= 0" @click="reset">取消</button
            ><button
              v-if="!studying"
              @click="
                confirm(
                  m.ever
                    ? '确认认输？将按负局记录。'
                    : '还没有行动，取消本局？',
                  () => change(resign),
                )
              "
            >
              认输</button
            ><small class="pill">{{
              studying ? "教学局" : "绿钻 " + g.cash
            }}</small>
          </div>
        </template>
      </div>
    </section>
  </div>
</template>
<style scoped src="./view.css"></style>
<style scoped>
@media (orientation: portrait) and (max-height: 740px) {
  .counting .board {
    width: min(91vw, calc(100dvh - 327px));
  }
  .counting .tools {
    gap: 7px;
  }
  .counting .tools .pill {
    min-height: 30px;
    padding: 2px 6px;
    font-size: 14px;
  }
  .counting .coach p {
    font-size: 14px;
  }
  .counting .tools .row {
    gap: 6px;
  }
}
.board:before {
  display: none;
}
.board .lines {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.boardview,
.goPage {
  --cream: #fff8df;
  --pine: #125842;
  --orange: #bf530d;
}
.goPage {
  max-width: 100%;
  text-align: center;
}
.goPage .sheet {
  max-height: calc(100dvh - 95px);
  overflow: auto;
  align-content: start;
}
.sheet p,
.coach p {
  margin: 0;
  padding: 0;
}
.table {
  flex-direction: initial;
}
.sheet button {
  margin: 0;
}
@media (orientation: landscape) and (min-aspect-ratio: 11/10) {
  .board {
    width: min(53vw, 88dvh, calc(100vw - 330px), 700px);
  }
  .tools button {
    font-size: 14px;
    padding: 4px;
  }
}
@media (max-height: 450px) and (orientation: landscape) {
  .tools,
  .side {
    gap: 8px;
  }
  .tools button {
    min-height: 32px;
  }
  .coach {
    --s: 32px;
    padding: 5px;
    gap: 2px;
  }
  .coach p {
    font-size: 14px;
  }
  .tools .bar {
    gap: 6px;
  }
  .pill {
    font-size: 13px;
    padding: 2px 6px;
    min-height: 30px;
  }
}
</style>
