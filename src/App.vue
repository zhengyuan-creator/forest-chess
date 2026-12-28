<script setup lang="ts">
import GoView from "./go/GoView.vue";
import { adjust } from "./go/match";
const goActivity = ref("");
const green = ref(0);
import { nextTick } from "vue";
import { createAudio } from "./audio";
import Bot from "./worker?worker&inline";
import { shallowRef, ref, computed, watch, onMounted } from "vue";
import { defineStore, storeToRefs } from "pinia";
import { legal, trap, water, den, type Move } from "./game";
import {
  names,
  defaults,
  fresh,
  read,
  save,
  run,
  cost,
  limits,
  titles,
  type State,
} from "./state";
const store = defineStore("profile", () => ({ s: shallowRef(fresh()) }))();
const { s } = storeToRefs(store);
import BanBot from "./banqiWorker?worker&inline";
import { legal as moves, visible, type Action } from "./banqi";
import { blue } from "./state";
import BanBoard from "./BanBoard.vue";
const isBlue = ref(false);
const hideAdvice = ref(false);
const b = computed(() => s.value.banqi);
const match = computed(() => b.value.g);
const board = computed(() => match.value.p);
const wallet = computed(() => (isBlue.value ? b.value : s.value));
const currency = computed(() => (isBlue.value ? "蓝钻" : "黄钻"));
const gameName = computed(() => (isBlue.value ? "象棋翻翻棋" : "森林斗兽棋"));
const ranks = computed(() =>
  isBlue.value
    ? "翻棋新手 小小棋手 机灵小卒 跃马先锋 飞车能手 神炮高手 运筹小将 翻棋名将 翻棋大师 翻棋棋王".split(
        " ",
      )
    : titles,
);
const levelOf = (honor: number) => limits.filter((x) => honor >= x).length;
function enter(blueMode: boolean, target: string) {
  isBlue.value = blueMode;
  go(target);
}
function playBlue(m: Action) {
  write(
    (x) => blue(x, "move", m),
    () => {
      if (!b.value.active) {
        go("end");
        audio.cue(
          receipt.value.result === 1
            ? "win"
            : receipt.value.result
              ? "loss"
              : "draw",
        );
      } else
        audio.cue(
          m.kind === "flip"
            ? "select"
            : m.kind === "trade"
              ? "trap"
              : m.kind === "kill"
                ? "capture"
                : "place",
        );
    },
  );
}
function tapBlue(i: number) {
  const q = board.value;
  if (q.turn !== 1 || busy.value || hinting.value) return;
  const v = q.b[i];
  if (v !== 8 && v * q.color > 0) {
    selected.value =
      !hideAdvice.value && match.value.suggestion
        ? i
        : i === selected.value
          ? -1
          : i;
    hideAdvice.value = true;
    audio.cue("select");
    return;
  }
  if (v === 8 && Math.abs(q.b[selected.value]) === 6) {
    confirmAction("炮不能打暗棋。要改为翻开这枚棋子吗？", () =>
      playBlue({ from: -1, to: i, kind: "flip" }),
    );
    return;
  }
  const m = moves(q).find(
    (a) => a.to === i && (a.kind === "flip" || a.from === selected.value),
  );
  if (!m) {
    if (s.value.explain)
      msg.value =
        selected.value < 0
          ? "先选自己的棋子，或翻开一枚暗棋。"
          : Math.abs(q.b[selected.value]) === 6
            ? "炮直走，吃明子要恰好隔一个棋子。"
            : "这里不能走，看看标出的落点。";
    return;
  }
  if (m.kind === "trade")
    confirmAction("这一步会相拼，两枚棋子都会消失。确定吗？", () =>
      playBlue(m),
    );
  else playBlue(m);
}
function blueThink(hint: boolean) {
  const q = board.value;
  if (!b.value.active || q.turn !== (hint ? 1 : -1)) return;
  const id = ++epoch,
    rev = s.value.rev,
    legal = moves(q),
    started = performance.now();
  hinting.value = hint;
  const done = (move: Action) => {
    if (
      id !== epoch ||
      document.hidden ||
      rev !== s.value.rev ||
      ask.value ||
      msg.value ||
      view.value !== "play"
    )
      return;
    cancel();
    if (hint)
      write(
        (x) => blue(x, "hint", move),
        () => {
          hideAdvice.value = false;
          selected.value = move.from;
          audio.cue("hint");
        },
      );
    else playBlue(move);
  };
  function fail() {
    if (id !== epoch) return;
    if (hint) {
      cancel();
      msg.value = "提示失败，本次不收费";
    } else done(legal[0]);
  }
  timer = window.setTimeout(fail, 1950);
  try {
    worker = new BanBot();
    worker.onmessage = ({ data }) => {
      if (id !== epoch) return;
      const m = legal.find((a) => a.from === data?.from && a.to === data?.to);
      if (!m) return fail();
      clearTimeout(timer);
      timer = window.setTimeout(
        () => done(m),
        Math.max(0, 500 - performance.now() + started),
      );
    };
    worker.onerror = fail;
    worker.postMessage({ p: visible(q), j: hint ? 2 : match.value.level });
  } catch {
    fail();
  }
}
function blueService(op: "undo" | "hint") {
  if (op === "undo")
    write(
      (x) => blue(x, "undo"),
      () => audio.cue("undo"),
    );
  else if (cost(b.value, op) > b.value.cash)
    msg.value = "蓝钻不足，还可以继续下棋哦";
  else think(true);
}
const g = computed(() => s.value.g),
  p = computed(() => g.value.p);
const rank = computed(
  () => limits.filter((x) => wallet.value.honor >= x).length - 1,
);
const receipt = computed(() => wallet.value.games[0]);
const view = ref("loading"),
  msg = ref(""),
  ask = ref(""),
  busy = ref(false),
  selected = ref(-1),
  hinting = ref(false),
  admin = ref(false);
const labels = ["入门", "简单", "普通", "困难"];
const beasts = "鼠猫狗狼豹虎狮象";
const face = (i: number) => ({
  backgroundPosition: ((i % 4) * 100) / 3 + "% " + Math.floor(i / 4) * 50 + "%",
});
const choices = computed(() =>
  selected.value < 0 ? [] : legal(p.value.b, 1, selected.value),
);
const last = computed(() => {
  const h = g.value.history.at(-1);
  return h ? p.value.b.map((v, i) => (v !== h.b[i] ? i : -1)) : [];
});
let accept = () => {},
  timer = 0,
  elapsed = 0,
  continuous = 0,
  worker: Worker | undefined,
  epoch = 0;
const audio = createAudio();
const activate = () =>
  audio.activate(s.value, view.value === "play" || !!goActivity.value);
watch([s, view, goActivity], () =>
  audio.sync(s.value, view.value === "play" || !!goActivity.value),
);
function cancel() {
  epoch++;
  worker?.terminate();
  worker = undefined;
  clearTimeout(timer);
  hinting.value = false;
}
let authEpoch = 0;
function go(v: string) {
  hideAdvice.value = false;
  authEpoch++;
  cancel();
  selected.value = -1;
  view.value = v;
  admin.value = false;
  pin.value = "";
  recover.value = "";
  if (v === "play") think();
}
function confirmAction(text: string, f: () => void) {
  ask.value = text;
  accept = f;
}
async function write(f: (x: State) => void, after?: () => void) {
  if (busy.value) return;
  busy.value = true;
  cancel();
  const d = structuredClone(s.value),
    count = elapsed;
  try {
    const current = isBlue.value ? d.banqi : d;
    if (view.value === "go") {
      const m = goActivity.value === "study" ? d.go.study : d.go.m;
      if (m && goActivity.value !== "lesson") m.seconds += count;
    } else if (current.active) current.g.seconds += count;
    d.continuous = continuous;
    f(d);
    await save(d);
    elapsed -= count;
    s.value = d;
    if (view.value === "go") await nextTick();
    selected.value = -1;
    after?.();
  } catch (e) {
    msg.value = e instanceof Error ? e.message : "保存失败，请重试";
  } finally {
    busy.value = false;
    if (!document.hidden && view.value === "play" && !ask.value && !msg.value)
      think();
  }
}
function begin(j: number) {
  const start = () =>
    write(
      (x) => (isBlue.value ? blue(x, "new", j) : run(x, "new", j)),
      () => {
        go("play");
        audio.cue("start");
      },
    );
  if (wallet.value.active && wallet.value.g.ever)
    confirmAction("放弃上局将按失败结算，继续吗？", start);
  else start();
}
function move(m: Move) {
  const capture = p.value.b[m.to];
  write(
    (x) => run(x, "move", m),
    () => {
      if (!s.value.active) {
        go("end");
        audio.cue(
          receipt.value.result > 0
            ? "win"
            : receipt.value.result < 0
              ? "loss"
              : "draw",
        );
      } else {
        const delta = Math.abs(m.to - m.from);
        audio.cue(
          delta === 3 || delta === 28
            ? "jump"
            : capture
              ? "capture"
              : water(m.to)
                ? "water"
                : trap(m.to) === p.value.side
                  ? "trap"
                  : "place",
        );
      }
    },
  );
}
function think(hint = false) {
  if (isBlue.value) {
    if (
      !busy.value &&
      !worker &&
      view.value === "play" &&
      !document.hidden &&
      !ask.value &&
      !msg.value
    )
      blueThink(hint);
    return;
  }
  if (
    busy.value ||
    worker ||
    view.value !== "play" ||
    !s.value.active ||
    document.hidden ||
    ask.value ||
    msg.value ||
    (!hint && p.value.side === 1)
  )
    return;
  const id = ++epoch,
    options = legal(p.value.b, p.value.side),
    t = performance.now();
  hinting.value = hint;
  const done = (m: Move) => {
    if (id !== epoch) return;
    if (ask.value || msg.value) {
      cancel();
      return;
    }
    cancel();
    if (hint)
      write(
        (x) => run(x, "hint", m),
        () => {
          selected.value = m.from;
          audio.cue("hint");
        },
      );
    else move(m);
  };
  timer = window.setTimeout(() => {
    if (hint) {
      cancel();
      msg.value = "提示超时，本次不收费";
    } else done(options[0]);
  }, 1950);
  try {
    worker = new Bot();
    worker.onmessage = (e) => {
      if (id !== epoch) return;
      const m = options.find(
        (x) => x.from === e.data.from && x.to === e.data.to,
      );
      if (!m) return;
      clearTimeout(timer);
      timer = window.setTimeout(
        () => done(m),
        Math.max(0, 480 - performance.now() + t),
      );
    };
    worker.postMessage({ p: p.value, j: hint ? 2 : g.value.level });
  } catch {
    if (hint) {
      cancel();
      msg.value = "暂时无法生成提示";
    }
  }
}
function tap(i: number) {
  if (busy.value || p.value.side !== 1 || hinting.value) return;
  if (p.value.b[i] > 0) {
    selected.value = selected.value === i ? -1 : i;
    audio.cue("select");
    return;
  }
  const m = choices.value.find((x) => x.to === i);
  if (m) return move(m);
  if (s.value.explain) {
    const x = p.value.b[selected.value];
    msg.value = !x
      ? "先点一个红方棋子。"
      : i === 59
        ? "不能进自己的兽穴。"
        : water(i) && x !== 1
          ? "只有老鼠能下水。"
          : trap(selected.value) === -1 && p.value.b[i]
            ? "在敌方陷阱里不能吃子。"
            : water(i) !== water(selected.value) && p.value.b[i]
              ? "不能隔着水岸吃子。"
              : x === 8 && p.value.b[i] === -1
                ? "大象怕老鼠。"
                : Math.abs(i - selected.value) !== 7 &&
                    Math.abs(i - selected.value) !== 1
                  ? "上下左右走一格。狮虎跳河时，水路不能有老鼠。"
                  : "这里不能走，看看标出的落点。";
  }
}
function action(op: "hint" | "undo") {
  if (busy.value) return;
  const fee = cost(s.value, op);
  if (fee > s.value.cash) {
    msg.value = "黄钻不足，还可以继续下棋哦";
    return;
  }
  if (op === "undo")
    write(
      (x) => run(x, op),
      () => audio.cue("undo"),
    );
  else think(true);
}
function quit() {
  if (isBlue.value) {
    cancel();
    const f = () =>
      write(
        (x) => blue(x, "give"),
        () => {
          if (match.value.ever) audio.cue("loss");
          go(match.value.ever ? "end" : "home");
        },
      );
    if (match.value.ever) confirmAction("确认认输？这盘将按失败结算。", f);
    else f();
    return;
  }
  cancel();
  const f = () =>
    write(
      (x) => run(x, "give"),
      () => {
        if (s.value.g.ever) audio.cue("loss");
        go(s.value.g.ever ? "end" : "home");
      },
    );
  if (g.value.ever) confirmAction("确认认输？这盘将按失败结算。", f);
  else f();
}
function dismiss() {
  if (view.value === "loading") {
    location.reload();
    return;
  }
  msg.value = "";
  ask.value = "";
  think();
}
function leave() {
  if (!busy.value)
    write(
      () => {},
      () => go("home"),
    );
}
onMounted(async () => {
  document.addEventListener("click", activate, true);
  document.addEventListener("keydown", activate, true);
  document.addEventListener("visibilitychange", audio.visibility);
  try {
    s.value = await read();
    continuous = s.value.continuous;
    go("home");
  } catch {
    msg.value =
      "无法读取存档，原记录已保留。请关闭旧版窗口，再点下方按钮重试。";
  }
  setInterval(() => {
    if (
      ((view.value === "play" && wallet.value.active) ||
        (view.value === "go" && goActivity.value)) &&
      !document.hidden &&
      !msg.value &&
      !ask.value &&
      !busy.value
    ) {
      if (goActivity.value !== "lesson") elapsed++;
      continuous++;
      if (continuous >= s.value.cfg.minutes * 60) {
        continuous = 0;
        // 休息期间不接收搜索结果，关闭提示后由 think 重新接手。
        cancel();
        msg.value = "看看远处，休息一下吧！";
      }
    }
  }, 1000);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      authEpoch++;
      if (admin.value) ask.value = "";
      admin.value = false;
      pin.value = "";
      recover.value = "";
      cancel();
      if ((wallet.value.active && elapsed) || goActivity.value) write(() => {});
    } else think();
  });
});
const form = ref(fresh()),
  pin = ref(""),
  recover = ref(""),
  amount = ref(0),
  note = ref("");
function settings() {
  form.value = structuredClone(s.value);
  go("settings");
}
const random = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(12)), (x) =>
    x.toString(16).padStart(2, "0"),
  ).join("");
async function hash(text: string, salt = random()) {
  const enc = new TextEncoder();
  const k = await crypto.subtle.importKey(
    "raw",
    enc.encode(text),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      iterations: 600000,
      salt: enc.encode(salt),
    },
    k,
    256,
  );
  return salt + "." + btoa(String.fromCharCode(...new Uint8Array(bits)));
}
async function unlock() {
  if (busy.value || document.hidden) return;
  const attempt = ++authEpoch;
  const current = () =>
    attempt === authEpoch && view.value === "settings" && !document.hidden;
  if (!window.crypto.subtle) {
    msg.value = "家长管理请用本机 localhost 或安全连接";
    return;
  }
  const old = s.value.pin;
  if (old && !admin.value && !recover.value) {
    const valid = (await hash(pin.value, old.split(".")[0])) === old;
    if (!current()) return;
    if (!valid) {
      msg.value = "密码不正确";
      return;
    }
    pin.value = "";
    admin.value = true;
    return;
  }
  if (!/^\d{4,8}$/.test(pin.value)) {
    msg.value = "请设置 4 至 8 位数字密码";
    return;
  }
  const newPin = pin.value;
  if (
    old &&
    !admin.value &&
    (await hash(recover.value, s.value.recovery.split(".")[0])) !==
      s.value.recovery
  ) {
    if (!current()) return;
    msg.value = "恢复码不正确";
    return;
  }
  const code = random(),
    a = await hash(newPin),
    b = await hash(code);
  if (!current()) return;
  await write(
    (x) => {
      x.pin = a;
      x.recovery = b;
    },
    () => {
      pin.value = "";
      recover.value = "";
      admin.value = current();
      msg.value = "请家长保存新恢复码，仅显示一次：" + code;
    },
  );
}
function apply() {
  const f = structuredClone(JSON.parse(JSON.stringify(form.value)));
  write(
    (x) => {
      if (admin.value) {
        const c = f.cfg;
        if (
          ![
            ...c.win,
            ...c.loss,
            c.undoFree,
            c.undoCost,
            c.hintFree,
            c.hintCost,
            c.minutes,
          ].every((v) => Number.isSafeInteger(v) && v >= 0) ||
          c.minutes < 1
        )
          throw Error("请填写非负整数，提醒至少 1 分钟");
        x.cfg = c;
      }
      for (const k of [
        "sound",
        "music",

        "animation",
        "dots",
        "captures",
        "explain",
      ] as const)
        x[k] = f[k];
      x.musicVolume = f.musicVolume;
      x.effectVolume = f.effectVolume;
      x.name = f.name.trim() || "小棋手";
      x.face = f.face;
    },
    () => go("home"),
  );
}
const toggles = {
  music: "背景音乐",
  sound: "音效",
  animation: "动画",
  dots: "走法提示",
  captures: "可吃提示",
  explain: "走错时解释",
};
function clearAll() {
  confirmAction("清空三款游戏所有战绩、黄钻、蓝钻、绿钻、课堂和存档？", () =>
    confirmAction("无法撤销，确定清空？", () =>
      write(
        (x) => Object.assign(x, fresh(), { rev: x.rev }),
        () => go("home"),
      ),
    ),
  );
}
const summary = computed(() =>
  [-1, 0, 1, 2, 3].map((i) => {
    const all = wallet.value.games.filter((a) => i < 0 || a.level === i);
    return {
      n: all.length,
      w: all.filter((a) => a.result === 1).length,
      l: all.filter((a) => a.result === -1).length,
    };
  }),
);
</script>
<template>
  <header
    :inert="!!(msg || ask || busy)"
    v-if="view !== 'loading' && view !== 'go' && !(isBlue && view === 'play')"
  >
    <button v-if="view === 'home'" class="pad" @click="go('stats')">
      <i :style="face(s.face)"></i>{{ s.name }}
    </button>
    <button v-else @click="leave">返回</button>
    <button v-if="view === 'home'" @click="settings">设置</button>
    <button
      v-else
      class="pad"
      @click="view === 'play' ? (msg = '对局结束后可查看明细') : go('log')"
    >
      <Gem :class="{ blue: isBlue }" />{{ currency }} {{ wallet.cash }}
    </button>
  </header>
  <main
    :inert="!!(msg || ask || busy)"
    :class="{ motion: s.animation, goRoot: view === 'go' }"
  >
    <GoView
      v-if="view === 'go'"
      :s="s"
      :write="write"
      :locked="!!(ask || msg || busy)"
      :confirm="confirmAction"
      :face="face"
      @home="leave"
      @message="msg = $event"
      @activity="goActivity = $event"
      @sound="audio.cue($event)"
    />
    <section class="hall" v-if="view === 'home'">
      <h1>森林<span>棋乐园</span></h1>
      <div class="shelf">
        <article v-for="(acc, i) in [s, b]" class="tile" :class="{ sky: i }">
          <div class="art">
            <template v-if="i"
              ><span class="coin">車</span><span class="coin red">帥</span
              ><span class="coin backpiece">✦</span></template
            >
            <template v-else
              ><i v-for="n in [5, 6, 7]" :style="face(n)"></i
            ></template>
          </div>
          <h2>{{ i ? "象棋翻翻棋" : "森林斗兽棋" }}</h2>
          <div
            class="row"
            role="button"
            tabindex="0"
            @click="enter(!!i, 'log')"
            @keydown.enter="enter(!!i, 'log')"
          >
            <Gem :class="{ blue: i }" />{{ i ? "蓝钻" : "黄钻" }}
            {{ acc.cash }}　Lv.{{ levelOf(acc.honor) }}
          </div>
          <div>
            <button
              class="action"
              @click="enter(!!i, acc.active ? 'play' : 'choose')"
            >
              {{ acc.active ? "继续对局" : i ? "翻棋挑战" : "开始挑战" }}
            </button>
            <button @click="enter(!!i, 'rules')">
              {{ i ? "玩法" : "怎么玩" }}
            </button>
          </div>
        </article>
        <article class="tile jade">
          <div class="art">
            <span class="coin">●</span><span class="coin">○</span
            ><span class="coin">●</span>
          </div>
          <h2>中国围棋</h2>
          <div class="row" @click="go('go')">
            <Gem class="jade-gem" />绿钻 {{ s.go.cash }}　Lv.{{
              levelOf(s.go.honor)
            }}
          </div>
          <div>
            <button class="action" @click="go('go')">围棋乐园</button
            ><small v-if="s.go.m && ['play', 'review'].includes(s.go.m.phase)">
              可续局</small
            >
          </div>
        </article>
      </div>
      <footer>
        <button @click="enter(false, 'stats')">我的成绩</button
        ><button @click="enter(true, 'stats')">翻棋成绩</button>
      </footer>
    </section>
    <BanBoard
      v-if="view === 'play' && isBlue"
      :p="visible(board)"
      :last="board.last"
      :hint="hideAdvice ? null : match.suggestion"
      :selected="selected"
      :hinting="hinting"
      :level="match.level"
      :cash="b.cash"
      :undo="cost(b, 'undo')"
      :fee="cost(b, 'hint')"
      :dots="s.dots"
      :captures="s.captures"
      @leave="leave"
      @tap="tapBlue"
      @service="blueService"
      @quit="quit"
      @restart="begin(match.level)"
    />
    <section v-if="view === 'choose'">
      <h2 class="pad">{{ gameName }} · 选择你的对手</h2>
      <div class="cards">
        <button v-for="(n, j) in names" @click="begin(j)">
          <i :style="face(8 + j)"></i><strong>{{ n }}</strong
          ><em>{{ "★".repeat(j + 1) }}</em
          >{{ labels[j] }}
          <small v-if="s.cfg.on"
            ><Gem :class="{ blue: isBlue }" />赢 +{{ s.cfg.win[j] }}　输 −{{
              s.cfg.loss[j]
            }}</small
          ><small v-else>自由练习</small><b>挑战</b>
        </button>
      </div>
    </section>
    <section v-if="view === 'play' && !isBlue" class="game">
      <div class="pad">
        <i :style="face(8 + g.level)"></i>
        <div>
          {{ names[g.level] }} · 第
          {{ Math.floor(g.history.length / 2) + 1 }} 回合<br /><small
            v-if="g.cfg.on"
            >赢 +{{ g.cfg.win[g.level] }}　输 −{{ g.cfg.loss[g.level] }}</small
          ><small v-else>自由练习</small>
        </div>
        <small
          >蓝失 {{ 8 - p.b.filter((x) => x < 0).length }}<br />红失
          {{ 8 - p.b.filter((x) => x > 0).length }}</small
        >
      </div>
      <div id="board">
        <div
          v-for="(x, i) in p.b"
          :key="i"
          class="cell"
          :class="{
            water: water(i),
            trap: trap(i),
            den: i === 3 || i === 59,
            last: last.includes(i),
            target: g.suggestion?.to === i,
            source: g.suggestion?.from === i,
            can: choices.some((a) => a.to === i) && (x ? s.captures : s.dots),
          }"
          @click="tap(i)"
          role="button"
          tabindex="0"
          @keydown.enter="tap(i)"
          :aria-label="
            (x > 0 ? '红' : x < 0 ? '蓝' : '空') +
            (beasts[Math.abs(x) - 1] || '')
          "
        >
          <span
            v-if="x"
            :key="x"
            class="token"
            :style="
              last.includes(i)
                ? {
                    '--dx':
                      (((last.find((a) => a >= 0 && a !== i) ?? i) % 7) -
                        (i % 7)) *
                        114 +
                      '%',
                    '--dy':
                      (Math.floor(
                        (last.find((a) => a >= 0 && a !== i) ?? i) / 7,
                      ) -
                        Math.floor(i / 7)) *
                        114 +
                      '%',
                  }
                : {}
            "
            :class="{ red: x > 0, lit: selected === i }"
            ><i :style="face(Math.abs(x) - 1)"></i
            ><b>{{ trap(i) === -Math.sign(x) ? 0 : Math.abs(x) }}</b
            ><small>{{ beasts[Math.abs(x) - 1] }}</small></span
          >
          <template v-else>{{
            water(i) ? "≈" : trap(i) ? "陷" : i === 3 || i === 59 ? "穴" : ""
          }}</template>
        </div>
        <svg v-if="selected >= 0 && s.dots" class="arrows" viewBox="0 0 7 9">
          <template v-for="a in choices">
            <line
              v-if="
                Math.abs(a.from - a.to) > 7 || Math.abs(a.from - a.to) === 3
              "
              :x1="(a.from % 7) + 0.5"
              :y1="Math.floor(a.from / 7) + 0.5"
              :x2="(a.to % 7) + 0.5"
              :y2="Math.floor(a.to / 7) + 0.5"
              stroke="#1373aa"
              stroke-width=".07"
              stroke-dasharray=".15 .08"
            />
          </template>
        </svg>
      </div>
      <footer>
        <div class="pad">
          {{ hinting ? "找走法" : p.side === 1 ? "轮到你" : "思考中" }}
        </div>
        <button
          v-for="op in ['undo', 'hint'] as const"
          :disabled="
            busy || (op === 'hint' ? hinting || p.side < 0 : !g.history.length)
          "
          @click="action(op)"
        >
          {{ op === "undo" ? "悔棋" : "提示" }}<br /><small>{{
            cost(s, op) ? cost(s, op) + "钻" : "免费"
          }}</small>
        </button>
        <button @click="quit">认输</button
        ><button @click="begin(g.level)">重开</button>
      </footer>
    </section>
    <article v-if="view === 'end'">
      <section class="result">
        <i :style="face(s.face)"></i>
        <h2>
          {{
            receipt.result === 1
              ? "挑战成功！"
              : receipt.result
                ? "再接再厉！"
                : "棋逢对手！"
          }}
        </h2>
        <div>
          {{ gameName }} · {{ names[receipt.level] }} · {{ receipt.steps }} 步 ·
          {{ receipt.seconds }} 秒
        </div>
        <div>
          {{ receipt.result < 0 ? "对方获胜 · " : "" }}{{ receipt.reason }}
        </div>
        <div class="gold">
          <Gem :class="{ blue: isBlue }" />{{ receipt.amount > 0 ? "+" : ""
          }}{{ receipt.amount }}
        </div>
        <div>{{ currency }} {{ receipt.before }} → {{ wallet.cash }}</div>
        <div>Lv.{{ rank + 1 }} {{ ranks[rank] }} · {{ wallet.honor }} 荣誉</div>
        <button class="go" @click="begin(wallet.g.level)">再来一局</button
        ><button @click="go('choose')">换个对手</button
        ><button @click="go('home')">返回首页</button>
      </section>
    </article>
    <article v-if="view === 'stats'" class="sheet">
      <h2>{{ gameName }} · 我的成绩</h2>
      <p>
        {{ ranks[rank] }} · 累计 {{ wallet.honor }} 钻 ·
        {{
          limits[rank + 1]
            ? "再赢 " + (limits[rank + 1] - wallet.honor) + " 钻升级"
            : "已满级"
        }}
      </p>
      <p>
        共 {{ summary[0].n }} 局 · 胜率
        {{
          summary[0].n
            ? Math.round((summary[0].w / summary[0].n) * 100) + "%"
            : "—"
        }}
        · {{ wallet.games.reduce((t, r) => t + r.seconds, 0) }} 秒
      </p>
      <p v-for="(a, i) in summary">
        {{ names[i - 1] || "合计" }}　{{ a.w }} 胜　{{ a.l }} 负　{{
          a.n - a.l - a.w
        }}
        和
      </p>
      <button @click="go('log')">{{ currency }}明细</button>
      <p v-for="a in wallet.games.slice(0, 8)">
        {{ new Date(a.time).toLocaleDateString() }} · {{ names[a.level] }} ·
        {{ ["负", "和", "胜"][a.result + 1] }} · {{ a.reason }}
      </p>
    </article>
    <article v-if="view === 'log'" class="sheet">
      <h2>{{ currency }}明细</h2>
      <p v-for="r in wallet.log">
        {{ new Date(r.time).toLocaleString() }}<br />{{ r.text }}　{{
          r.amount > 0 ? "+" : ""
        }}{{ r.amount }}　余额 {{ r.balance }}
      </p>
    </article>
    <article v-if="view === 'rules' && isBlue" class="sheet">
      <h2>象棋翻翻棋</h2>
      <p>
        你先翻，第一枚就是你的颜色。以后翻到对方的棋也不换颜色。每回合翻一枚或走一步。
      </p>
      <p>
        将、士、相、兵上下左右一格。同级相拼，两子一起消失。将吃士、相，士吃相，三者都吃车马炮。兵只杀将，士相都能吃兵。
      </p>
      <p>
        车横竖走，不能越子。马斜走一格。车马都能吃任意敌子。炮直走，吃明子必须隔一枚棋，暗子也能当炮架。
      </p>
      <p>
        吃光对手或让对手无路可走就赢。最后两子相拼、只剩一对炮、两马不同格色、同局面三次或连续60手静移判和。
      </p>
      <p>本轮翻过棋就不能悔棋。走法标记免费，智能提示另计。</p>
    </article>
    <article v-if="view === 'rules' && !isBlue" class="sheet">
      <h2>怎么玩</h2>
      <div class="atlas">
        <div v-for="(n, i) in beasts">
          <i :style="face(i)"></i><br />{{ n }} {{ i + 1 }}
        </div>
      </div>
      <p>
        红方先走。点自己的动物，再点目标格。每次上下左右走一格，大吃小，同级也能吃。鼠能吃象，象怕鼠。
      </p>
      <p>
        只有鼠能游泳。水里的鼠能互吃，隔着水岸不能吃。狮虎能直线跳河，水路有鼠就跳不过去。
      </p>
      <p>
        进了对方陷阱，等级变成 0，谁都能吃你！只能走到空格或进敌穴。离开后恢复。
      </p>
      <p>
        不能进自己的兽穴。进对方兽穴、吃光对手或让对手无路可走就赢。相同局面轮到同一方第三次判和。
      </p>
    </article>
    <article v-if="view === 'settings'" class="sheet">
      <h2>游戏设置</h2>
      <label>昵称<input v-model="form.name" maxlength="6" /></label>
      <div class="atlas">
        <button
          v-for="(_, i) in beasts"
          :class="{ lit: form.face === i }"
          @click="form.face = i"
        >
          <i :style="face(i)"></i>
        </button>
      </div>
      <label v-for="(title, k) in toggles"
        >{{ title }}<input type="checkbox" v-model="form[k]"
      /></label>
      <label
        >音乐音量 {{ form.musicVolume }}%<input
          type="range"
          min="0"
          max="100"
          v-model.number="form.musicVolume"
          :disabled="!form.music"
      /></label>
      <label
        >音效音量 {{ form.effectVolume }}%<input
          type="range"
          min="0"
          max="100"
          v-model.number="form.effectVolume"
          :disabled="!form.sound"
      /></label>
      <button class="green" @click="apply">保存设置</button>
      <h3>家长管理</h3>
      <input
        type="password"
        v-model="pin"
        inputmode="numeric"
        maxlength="8"
        :placeholder="admin || !s.pin ? '设置新密码' : '家长密码'"
      />
      <button @click="unlock">
        {{
          admin
            ? "修改密码"
            : !s.pin
              ? "首次设置"
              : recover
                ? "重置密码"
                : "验证"
        }}
      </button>
      <label v-if="s.pin && !admin"
        >忘记密码？<input v-model="recover" placeholder="恢复码 + 新密码"
      /></label>
      <template v-if="admin">
        <label
          >三款游戏赏罚<input type="checkbox" v-model="form.cfg.on"
        /></label>
        <label v-for="(n, j) in names"
          >{{ n }} 赢<input
            type="number"
            v-model.number="form.cfg.win[j]" />输<input
            type="number"
            v-model.number="form.cfg.loss[j]"
        /></label>
        <label
          v-for="(name, k) in {
            undoFree: '免费悔棋次数',
            hintFree: '免费提示次数',
            undoCost: '悔棋费用',
            hintCost: '提示费用',
            minutes: '休息提醒（分钟）',
          }"
          >{{ name }}<input type="number" v-model.number="form.cfg[k]"
        /></label>
        <button @click="form.cfg = defaults()">恢复默认参数</button
        ><button @click="apply">保存设置</button>
        <label
          >调整<select v-model="isBlue">
            <option :value="false">斗兽棋黄钻</option>
            <option :value="true">翻翻棋蓝钻</option>
          </select>
          余额{{ wallet.cash }}<input type="number" v-model.number="amount"
        /></label>
        <input v-model="note" placeholder="原因" /><button
          @click="
            confirmAction(
              gameName +
                ' · ' +
                currency +
                ' 余额 ' +
                wallet.cash +
                '，确认调整 ' +
                amount +
                '？',
              () =>
                write(
                  (x) =>
                    isBlue
                      ? blue(x, 'adjust', { amount, text: note })
                      : run(x, 'adjust', { amount, text: note }),
                  () => {
                    amount = 0;
                    note = '';
                  },
                ),
            )
          "
        >
          调整
        </button>
        <label
          >围棋绿钻 {{ s.go.cash }}<input type="number" v-model.number="green"
        /></label>
        <button
          @click="
            confirmAction(
              '绿钻 ' +
                s.go.cash +
                ' → ' +
                Math.max(0, s.go.cash + green) +
                '，确认调整？',
              () =>
                write(
                  (x) => adjust(x.go, green, '家长调整'),
                  () => (green = 0),
                ),
            )
          "
        >
          调整绿钻
        </button>
        <p><button @click="clearAll">清空游戏数据</button></p>
      </template>
    </article>
  </main>
  <div class="veil" v-if="msg || ask">
    <article>
      <p>{{ msg || ask }}</p>
      <button v-if="ask" @click="dismiss">取消</button>
      <button @click="ask ? ((ask = ''), accept()) : dismiss()">
        {{ ask ? "确认" : view === "loading" ? "重试" : "知道了" }}
      </button>
    </article>
  </div>
</template>
