import { profile, validate } from "./go/match";
import * as B from "./banqi";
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
const identifier = () =>
  Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-");
type Entry = {
  time: number;
  text: string;
  amount: number;
  balance: number;
  game?: "banqi" | "jungle";
  matchId?: string;
  opId?: string;
};
function game(level: number, cfg: ReturnType<typeof defaults>) {
  return {
    id: identifier(),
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
  id?: string;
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
    schemaVersion: 3,
    go: profile(),
    continuous: 0,
    banqi: {
      cash: 100,
      honor: 0,
      log: [
        { time: Date.now(), text: "初始赠送", amount: 100, balance: 100 },
      ] as Entry[],
      active: false,
      g: blueGame(0, defaults()),
      games: [] as Receipt[],
    },
    cash: 100,
    honor: 0,
    cfg: defaults(),
    active: false,
    g: game(0, defaults()),
    games: [] as Receipt[],
    log: [
      { time: Date.now(), text: "初始赠送", amount: 100, balance: 100 },
    ] as Entry[],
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
export function cost(s: State | State["banqi"], op: "undo" | "hint") {
  const g = s.g,
    c = g.cfg;
  return c.on && g[op] >= c[op === "undo" ? "undoFree" : "hintFree"]
    ? c[op === "undo" ? "undoCost" : "hintCost"]
    : 0;
}
function ledger(s: State | State["banqi"], kind: "jungle" | "banqi") {
  const g = s.g;
  function change(amount: number, text: string, adjustment = false) {
    if (!Number.isSafeInteger(amount) || !Number.isSafeInteger(s.cash + amount))
      throw Error("请输入整数");
    amount = Math.max(-s.cash, amount);
    if (amount)
      s.log.unshift({
        game: kind,
        matchId: adjustment ? undefined : g.id,
        opId: identifier(),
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
      id: g.id,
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

  return { change, finish };
}
export function run(s: State, op: string, arg?: any) {
  const g = s.g;
  const { change, finish } = ledger(s, "jungle");
  if (op === "adjust")
    return change(
      typeof arg === "number" ? arg : arg.amount,
      arg.text || "家长调整",
      true,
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

function blueGame(level: number, cfg: ReturnType<typeof defaults>) {
  return {
    ...game(level, cfg),
    p: B.start(),
    history: [] as B.Board[],
    suggestion: null as B.Action | null,
  };
}
export function blue(
  profile: State,
  op: "adjust" | "new" | "move" | "undo" | "hint" | "give",
  arg?: any,
) {
  const s = profile.banqi,
    g = s.g;
  const { change, finish } = ledger(s, "banqi");
  if (op === "adjust")
    return change(
      typeof arg === "number" ? arg : arg.amount,
      arg.text || "家长调整",
      true,
    );

  if (op === "new" || op === "give") {
    if (op === "new" && (!Number.isInteger(arg) || !names[arg]))
      throw Error("请选择难度");
    if (s.active && g.ever) finish(-1, "主动认输");
    s.active = op === "new";
    if (s.active) s.g = blueGame(arg, profile.cfg);
    return;
  }
  if (!s.active) throw Error("对局已结束");
  if (op === "move") {
    const next = B.advance(g.p, arg);
    g.history.push(g.p);
    g.p = next;
    g.ever = true;
    g.suggestion = null;
    if (next.winner !== null) finish(next.winner, next.reason);
    return;
  }
  const fee = cost(s, op);
  if (op === "undo") {
    const i = g.history.length - (g.p.turn === 1 ? 2 : 1);
    if (i < 0) throw Error("还没有走棋");
    if ([...g.history.slice(i + 1), g.p].some((x) => x.last?.kind === "flip"))
      throw Error("这轮翻过棋，不能悔棋。不扣蓝钻。");
    if (fee > s.cash) throw Error("蓝钻不足，还可以继续走棋哦");
    g.p = g.history[i];
    g.history.length = i;
    g.suggestion = null;
  } else {
    const move = B.legal(g.p).find(
      (m) => m.from === arg.from && m.to === arg.to,
    );
    if (g.p.turn !== 1 || !move) throw Error("提示已失效");
    if (fee > s.cash) throw Error("蓝钻不足，还可以继续走棋哦");
    g.suggestion = move;
  }
  change(-fee, op === "undo" ? "悔棋" : "智能提示");
  g[op]++;
}
export function migrate(old: Partial<State>): State {
  const ok = (v: unknown) => Number.isSafeInteger(v) && Number(v) >= 0;
  function check(x: Partial<State> | State["banqi"], size: number) {
    if (
      !ok(x.cash) ||
      !ok(x.honor) ||
      !Array.isArray(x.games) ||
      !Array.isArray(x.log) ||
      typeof x.active !== "boolean" ||
      x.g?.p?.b?.length !== size ||
      !Array.isArray(x.g.history) ||
      !x.g.cfg ||
      ![x.g.p, ...x.g.history].every(
        (p) =>
          Array.isArray(p?.b) &&
          p.b.length === size &&
          p.b.every(
            (v: number) =>
              Number.isInteger(v) && v <= 8 && v >= (size === 32 ? -7 : -8),
          ),
      )
    )
      throw Error("存档异常");
  }
  check(old, 63);
  if (!ok(old.rev) || !old.cfg) throw Error("缺少配置");
  if (old.schemaVersion !== undefined) {
    if (![2, 3].includes(old.schemaVersion) || !old.banqi)
      throw Error("未知存档版本");
    check(old.banqi, 32);
    const q = old.banqi.g.p;
    if (
      !Array.isArray(q.deck) ||
      q.deck.length !== 32 ||
      ![1, -1].includes(q.turn) ||
      !q.counts ||
      !Array.isArray(q.lost)
    )
      throw Error("翻翻棋存档异常");
    if (old.schemaVersion === 3) {
      validate(old.go!);
      return old as State;
    }
    return {
      ...old,
      schemaVersion: 3,
      rev: old.rev! + 1,
      go: profile(),
    } as State;
  }
  const next = {
    ...fresh(),
    music: old.sound ?? true,
    ...old,
    go: profile(),
    schemaVersion: 3,
    rev: old.rev! + 1,
    log: old.log!.map((entry, i) => ({
      ...entry,
      game: "jungle" as const,
      opId: "legacy-" + i,
    })),
  };
  next.g = {
    ...next.g,
    id: next.g.id || identifier(),
  };
  return next;
}
const db = () =>
  openDB("forest-v1", 3, {
    upgrade(d, version, _, tx) {
      // openDB 将升级失败传给 read；同时消费 idb 独立的事务完成信号。
      void tx.done.catch(() => undefined);
      if (!version) {
        d.createObjectStore("profile").put(fresh(), 1);
        return;
      }
      const store = tx.objectStore("profile");
      store
        .get(1)
        .then((raw) => store.put(migrate(raw), 1))
        .catch(() => {
          try {
            tx.abort();
          } catch {
            /* already aborted */
          }
        });
    },
  });
export async function read(): Promise<State> {
  const d = await db();
  try {
    const raw = await d.get("profile", 1);
    if (raw?.schemaVersion !== 3) throw Error("存档异常");
    return migrate(raw);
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
    await Promise.all([t.store.put({ ...s, rev: s.rev + 1 }, 1), t.done]);
    s.rev++;
  } finally {
    d.close();
  }
}
