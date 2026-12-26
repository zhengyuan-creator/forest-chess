import { openDB } from "idb";
import { advance, start, legal, type Position, type Move } from "./game";
export const names = ["小兔兔", "小熊猫", "小狐狸", "狮子王"];
export const limits = [0, 30, 80, 150, 250, 400, 600, 900, 1300, 2000];
export const titles =
  "森林新手 勇敢小鼠 灵巧小猫 机智小狗 森林勇士 闪电猎豹 森林之王 斗兽大师 斗兽棋王".split(
    " ",
  );
export const defaults = () => ({
  on: true,
  win: [3, 6, 12, 20],
  loss: [1, 2, 3, 5],
  undoFree: 1,
  hintFree: 1,
  undoCost: 1,
  hintCost: 1,
  minutes: 20,
});
function game(level: number, cfg: ReturnType<typeof defaults>) {
  return {
    level,
    cfg: structuredClone(cfg),
    p: start(),
    history: [] as Position[],
    ever: false,
    undo: 0,
    hint: 0,
    suggestion: null as Move | null,
    seconds: 0,
  };
}
type Receipt = {
  level: number;
  reason: string;
  result: number;
  before: number;
  amount: number;
  steps: number;
  seconds: number;
  time: number;
};
export function fresh() {
  return {
    rev: 0,
    cash: 100,
    honor: 0,
    cfg: defaults(),
    active: false,
    g: game(0, defaults()),
    games: [] as Receipt[],
    log: [{ time: Date.now(), text: "初始赠送", amount: 100, balance: 100 }],
    name: "小棋手",
    face: 5,
    pin: "",
    recovery: "",
    sound: true,
    music: true,
    musicVolume: 32,
    effectVolume: 60,
    animation: true,
    dots: true,
    captures: true,
    explain: true,
  };
}
export type State = ReturnType<typeof fresh>;
export function cost(s: State, op: "undo" | "hint") {
  const g = s.g,
    c = g.cfg;
  return c.on && g[op] >= c[op === "undo" ? "undoFree" : "hintFree"]
    ? c[op === "undo" ? "undoCost" : "hintCost"]
    : 0;
}
export function run(s: State, op: string, arg?: any) {
  const g = s.g;
  function change(amount: number, text: string) {
    if (!Number.isSafeInteger(amount) || !Number.isSafeInteger(s.cash + amount))
      throw Error("请输入整数");
    amount = Math.max(-s.cash, amount);
    if (amount)
      s.log.unshift({
        time: Date.now(),
        amount,
        text,
        balance: (s.cash += amount),
      });
  }
  function finish(result: number, reason: string) {
    const c = g.cfg,
      before = s.cash;
    if (c.on)
      change(
        result > 0 ? c.win[g.level] : result < 0 ? -c.loss[g.level] : 0,
        names[g.level] + " · " + reason,
      );
    if (result > 0) s.honor += s.cash - before;
    s.games.unshift({
      before,
      result,
      reason,
      level: g.level,
      amount: s.cash - before,
      steps: g.history.length,
      seconds: g.seconds,
      time: Date.now(),
    });
    s.active = false;
  }
  if (op === "adjust")
    return change(
      typeof arg === "number" ? arg : arg.amount,
      arg.text || "家长调整",
    );
  if (
    op === "new" &&
    (!Number.isInteger(arg) || arg < 0 || arg >= names.length)
  )
    throw Error("请选择有效难度");
  if (op === "new" || op === "give") {
    if (s.active && g.ever) finish(-1, "主动认输");
    s.active = op === "new";
    if (s.active) s.g = game(arg, s.cfg);
    return;
  }
  if (!s.active) throw Error("对局已结束");
  if (op === "move") {
    const next = advance(g.p, arg);
    g.history.push(g.p);
    g.p = next;
    g.ever = true;
    g.suggestion = null;
    if (next.winner !== null) finish(next.winner, next.reason);
  } else if (op === "hint" || op === "undo") {
    const fee = cost(s, op);
    if (fee > s.cash) throw Error("黄钻不足，还可以继续走棋哦");
    if (op === "undo") {
      const i = g.history.length - (g.p.side === 1 ? 2 : 1);
      if (i < 0) throw Error("还没有走棋");
      g.p = g.history[i];
      g.history.length = i;
      g.suggestion = null;
    } else {
      if (
        g.p.side !== 1 ||
        !legal(g.p.b, 1).some((x) => x.from === arg.from && x.to === arg.to)
      )
        throw Error("提示已失效");
      g.suggestion = arg;
    }
    change(-fee, op === "undo" ? "悔棋" : "智能提示");
    g[op]++;
  }
}
const db = () =>
  openDB("forest-v1", 1, {
    upgrade(d) {
      d.createObjectStore("profile");
    },
  });
export async function read(): Promise<State> {
  const d = await db();
  try {
    const stored = await d.get("profile", 1);
    return stored ? { ...fresh(), music: stored.sound, ...stored } : fresh();
  } finally {
    d.close();
  }
}
export async function save(s: State) {
  const d = await db();
  try {
    const t = d.transaction("profile", "readwrite"),
      prev = await t.store.get(1);
    if ((prev?.rev ?? 0) !== s.rev) throw Error("另一窗口已更新，请刷新后继续");
    await t.store.put({ ...s, rev: s.rev + 1 }, 1);
    await t.done;
    s.rev++;
  } finally {
    d.close();
  }
}
