<script setup lang="ts">
import { computed, ref, onUnmounted } from "vue";
import { type Public, type Action, legal } from "./banqi";
import { names } from "./state";
import Gem from "./Gem.vue";
const props = defineProps<{
  p: Public;
  last?: Action;
  hint: Action | null;
  selected: number;
  hinting: boolean;
  level: number;
  cash: number;
  fee: number;
  undo: number;
  dots: boolean;
  captures: boolean;
}>();
defineEmits<{
  leave: [];
  quit: [];
  restart: [];
  tap: [number];
  service: ["undo" | "hint"];
}>();
const mq = matchMedia("(orientation:portrait)");
const portrait = ref(mq.matches);
const rotate = () => (portrait.value = mq.matches);
mq.addEventListener("change", rotate);
onUnmounted(() => mq.removeEventListener("change", rotate));
const cells = computed(() =>
  Array.from({ length: 32 }, (_, i) =>
    portrait.value ? (3 - (i % 4)) * 8 + Math.floor(i / 4) : i,
  ),
);
const mark = computed(() => {
  const tags: Record<number, string> = {};
  if (props.selected >= 0)
    for (const m of legal(props.p)) {
      if (m.from !== props.selected) continue;
      if (m.kind === "move" && props.dots) tags[m.to] = "●";
      if (m.kind !== "move" && props.captures)
        tags[m.to] = m.kind === "trade" ? "拼" : "杀";
    }
  return tags;
});
const color = (v: number) => (v > 0 ? "红" : "黑");
const name = (v: number) =>
  v === 8 ? "✦" : (v > 0 ? " 帅仕相车马炮兵" : " 将士象車馬砲卒")[Math.abs(v)];
const title = (v: number) =>
  v === 8 ? "暗棋" : v ? color(v) + name(v) : "空格";
const coord = (i: number) => "ABCDEFGH"[i % 8] + (1 + (i >> 3));
function motion(i: number) {
  const last = props.last;
  if (!last || last.to !== i || last.kind === "flip") return "";
  if (last.kind === "trade") return "trade";
  return Math.abs(props.p.b[i]) === 6 && last.kind === "kill"
    ? "jump"
    : "straight";
}
function offset(i: number) {
  const last = props.last;
  if (!last || last.to !== i || last.from < 0) return;
  const dx = (last.from % 8) - (i % 8),
    dy = (last.from >> 3) - (i >> 3);
  return {
    "--start-x": (portrait.value ? -dy : dx) * 100 + "%",
    "--start-y": (portrait.value ? dx : dy) * 100 + "%",
  };
}
const message = computed(() => {
  const { p, hint, hinting, last } = props;
  if (hinting) return "找走法…";
  if (p.turn < 0) return "对手思考中…";
  if (hint)
    return {
      flip: "翻开亮格，寻找新棋子",
      kill: "吃掉目标，减少对手棋子",
      trade: "相拼可换掉对手的同级棋",
      move: "移到亮格，调整位置",
    }[hint.kind];
  if (!last) return "翻一枚棋子，决定你的颜色";
  if (last.kind === "flip") return "轮到你 · 对手翻了" + title(p.b[last.to]);
  return (
    "轮到你 · 对手" +
    (last.from >= 0 ? coord(last.from) : "") +
    { trade: "拼", kill: "吃", move: "→" }[last.kind] +
    coord(last.to)
  );
});
</script>
<template>
  <section class="arena">
    <div class="status">
      <button @click="$emit('leave')">大厅</button>
      <div class="pad">
        {{ names[level] }} {{ p.color ? color(-p.color) + "方" : "待定" }}
      </div>
      <div class="pad">
        {{ p.color ? "我" + color(p.color) + "方" : "我方？"
        }}<Gem class="blue" />{{ cash }}
      </div>
      <div class="pad">
        暗子 {{ p.b.filter((v) => v === 8).length }}
        <span
          >我失 {{ p.lost.filter((x) => x * p.color > 0).length }}　对方失
          {{ p.lost.filter((x) => x * p.color < 0).length }}</span
        >
      </div>
    </div>
    <div id="grid">
      <button
        v-for="i in cells"
        :key="i"
        :disabled="p.turn < 0 || hinting"
        :aria-label="coord(i) + title(p.b[i]) + (mark[i] || '')"
        :style="offset(i)"
        :class="[
          motion(i),
          {
            chosen: selected === i || hint?.to === i || hint?.from === i,
            previous: last?.to === i,
          },
        ]"
        @click="$emit('tap', i)"
      >
        <span
          v-if="p.b[i]"
          :key="p.b[i]"
          class="coin"
          :class="{
            backpiece: p.b[i] === 8,
            red: p.b[i] > 0 && p.b[i] !== 8,
            reveal: last?.to === i && last.kind === 'flip',
          }"
          >{{ name(p.b[i]) }}</span
        >
        <span v-if="mark[i] === '●'" class="move">●</span
        ><sub v-else-if="mark[i]">{{ mark[i] }}</sub>
      </button>
    </div>
    <footer>
      <div class="pad" aria-live="polite">{{ message }}</div>
      <button @click="$emit('service', 'undo')">
        悔棋<small>{{ undo ? undo + "钻" : "免费" }}</small>
      </button>
      <button
        :disabled="hinting || p.turn < 0"
        @click="$emit('service', 'hint')"
      >
        提示<small>{{ fee ? fee + "钻" : "免费" }}</small>
      </button>
      <button @click="$emit('restart')">重开</button
      ><button @click="$emit('quit')">认输</button>
    </footer>
  </section>
</template>
