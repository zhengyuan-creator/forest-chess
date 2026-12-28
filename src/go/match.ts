import { board, group, play, score } from "./rules";
import type { State, defaults } from "../state";
type Config = ReturnType<typeof defaults>;
const id = () =>
  Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-");
const position = () => ({
  b: board(),
  turn: 1,
  passes: 0,
  takes: [0, 0, 0],
  last: -2,
});
export function create(
  cfg: Config,
  target: number,
  level: number,
  child: number,
) {
  return {
    ...position(),
    cfg: structuredClone(cfg),
    id: id(),
    target,
    level,
    child,
    phase: "play" as "play" | "review" | "end" | "void",
    history: [] as ReturnType<typeof position>[],
    dead: [] as number[],
    proposal: [] as number[],
    real: false,
    ever: false,
    undo: 0,
    hint: 0,
    tip: null as number | null,
    seconds: 0,
    winner: 0,
    reason: "",
    revision: 0,
  };
}
export type Match = ReturnType<typeof create>;
export function profile() {
  return {
    cash: 100,
    honor: 0,
    direct: false,
    air: true,
    done: [] as number[],
    lesson: 1,
    study: null as Match | null,
    m: null as Match | null,
    log: [
      {
        time: Date.now(),
        amount: 100,
        balance: 100,
        text: "初始赠送",
        opId: id(),
        matchId: "",
      },
    ],
    games: [] as {
      id: string;
      target: number;
      level: number;
      steps: number;
      seconds: number;
      time: number;
      reason: string;
      result: number;
      amount: number;
      balance: number;
    }[],
  };
}
export function validate(g: ReturnType<typeof profile>) {
  if (
    !g ||
    ![g.cash, g.honor].every((n) => Number.isSafeInteger(n) && n >= 0) ||
    ![g.log, g.games, g.done].every(Array.isArray)
  )
    throw Error("绿钻存档异常");
  for (const m of [g.m, g.study])
    if (m) {
      const h = new Set<string>();
      let b = board(),
        turn = 1;
      const seq = [...m.history, m];
      const takes = [0, 0, 0];
      let passes = 0;
      for (const [k, p] of seq.entries()) {
        // 马上续下时，前两次停手仍留在手序里，连续次数已清零。
        if (passes === 2 && !m.target && p.passes === 0) passes = 0;
        if (
          !Array.isArray(p.b) ||
          p.b.length !== 81 ||
          b.some((v, i) => v !== p.b[i]) ||
          p.turn !== turn ||
          !Array.isArray(p.takes) ||
          p.takes.length !== 3 ||
          takes.some((v, i) => v !== p.takes[i]) ||
          p.passes !== passes ||
          (k === 0 && p.last !== -2) ||
          (passes === 2 && k !== seq.length - 1)
        )
          throw Error("围棋存档异常");
        h.add(b.join(""));
        const next = seq[k + 1];
        if (next && next.last !== -1) {
          const x = play(b, turn, next.last, h);
          if (x.error) throw Error(x.error);
          b = x.b;
          takes[turn] += x.taken;
          passes = 0;
        } else if (next) passes++;
        turn = 3 - turn;
      }
    }
}
export function history(m: Match) {
  return new Set([...m.history, m].map((p) => p.b.join("")));
}
function check(m: Match, phase: string) {
  if (m.phase !== phase) throw Error("当前阶段不能这样操作");
}
export function act(m: Match, i: number, color = m.turn) {
  check(m, "play");
  if (color !== m.turn) throw Error("还没轮到你");
  const { b, turn, passes, takes, last } = m;
  const x =
    i === -1 ? { b, error: "", taken: 0 } : play(b, turn, i, history(m));
  if (x.error) throw Error(x.error);
  m.history.push({ b, turn, passes, takes: [...takes], last });
  m.ever ||= turn === m.child;
  m.b = x.b;
  m.takes[turn] += x.taken;
  m.last = i;
  m.turn = 3 - turn;
  m.revision++;
  m.tip = null;
  m.passes = i === -1 ? passes + 1 : 0;
  if (m.target && m.takes[turn] >= m.target) {
    m.winner = turn;
    m.phase = "end";
    m.reason = "达成目标";
  } else if (m.passes === 2) {
    if (m.target) {
      m.phase = "end";
      m.reason = "双方停手";
    } else if (
      !m.b.some(Boolean) &&
      !m.history.some((p) => p.b.some(Boolean))
    ) {
      m.phase = "void";
      m.reason = "空盘作废";
    } else {
      m.phase = "review";
      m.proposal = m.real ? [] : propose(m);
      m.dead = m.proposal.slice();
    }
  }
}
// Only propose a capture when every legal defense still permits immediate capture.
function propose(m: Match) {
  const seen = new Set<number>(),
    out: number[] = [],
    h = history(m),
    limit = performance.now() + 50;
  for (let i = 0; i < 81; i++) {
    const c = m.b[i];
    if (!c || seen.has(i)) continue;
    const g = group(m.b, i);
    g.stones.forEach((j) => seen.add(j));
    if (g.air.size !== 1) continue;
    let forced = true;
    for (let j = -1; j < 81; j++) {
      if (performance.now() > limit) return out;
      const d = j < 0 ? { b: m.b, error: "" } : play(m.b, c, j, h);
      if (d.error) continue;
      const a = group(d.b, i).air;
      if (a.size !== 1) {
        forced = false;
        break;
      }
      const x = play(d.b, 3 - c, [...a][0], h);
      if (
        x.error ||
        x.b[i] ||
        (x.taken === 1 && group(x.b, [...a][0]).air.size === 1)
      ) {
        forced = false;
        break;
      }
    }
    if (forced) out.push(...g.stones);
  }
  return out;
}
export function resume(m: Match, real = false) {
  check(m, "review");
  m.real ||= real;
  m.phase = "play";
  m.passes = 0;
  m.proposal = [];
  m.dead = [];
  m.revision++;
}
export function agreed(m: Match) {
  return (
    m.dead.length === m.proposal.length &&
    m.dead.every((i) => m.proposal.includes(i))
  );
}
export function agree(m: Match) {
  check(m, "review");
  if (!agreed(m)) throw Error("还有争议，请回到原盘继续下");
  const x = score(m.b, m.dead);
  m.winner = x.black > x.white ? 1 : 2;
  m.reason = "数子";
  m.phase = "end";
}
type Go = ReturnType<typeof profile>;
export function adjust(
  g: Go,
  amount: number,
  text: string,
  matchId = "",
  opId = id(),
) {
  if (g.log.some((x) => x.opId === opId)) return;
  if (!Number.isSafeInteger(amount) || !Number.isSafeInteger(g.cash + amount))
    throw Error("请输入整数");
  amount = Math.max(-g.cash, amount);
  if (amount)
    g.log.unshift({
      amount,
      text,
      time: Date.now(),
      balance: (g.cash += amount),
      matchId,
      opId,
    });
}
export function complete(s: State, n: number) {
  if (n < 1 || n > 14 || s.go.done.includes(n)) return;
  s.go.done.push(n);
  if (s.cfg.on) adjust(s.go, 2, "课堂 · 第 " + n + " 关", "", "class-" + n);
}
export function fee(m: Match, op: "hint" | "undo") {
  const c = m.cfg;
  return m.target || !c.on || m[op] < c[op === "hint" ? "hintFree" : "undoFree"]
    ? 0
    : c[op === "hint" ? "hintCost" : "undoCost"];
}
function charge(s: State, m: Match, op: "hint" | "undo") {
  const n = m === s.go.study ? 0 : fee(m, op);
  if (n > s.go.cash) throw Error("绿钻不足，可以继续免费下棋");
  adjust(
    s.go,
    -n,
    op === "hint" ? "正式 · 提示" : "正式 · 悔棋",
    m.id,
    m.id + op + m[op],
  );
  m[op]++;
}
export function hint(s: State, m: Match, i: number) {
  check(m, "play");
  if (m.turn !== m.child || i < 0 || play(m.b, m.turn, i, history(m)).error)
    throw Error("暂无提示");
  if (m.tip !== null) return;
  charge(s, m, "hint");
  m.tip = i;
}
export function undo(s: State, m: Match) {
  check(m, "play");
  const index = m.history.length - (m.turn === m.child ? 2 : 1);
  if (index < 0) throw Error("还没有可以撤回的棋");
  charge(s, m, "undo");
  Object.assign(m, m.history[index]);
  m.history.length = index;
  m.tip = null;
  m.revision++;
}
export function finish(s: State, m: Match) {
  const g = s.go;
  if (g.games.some((x) => x.id === m.id) || m.phase === "void") return;
  check(m, "end");
  if (m === g.study) {
    complete(s, 14);
    return;
  }
  const result = m.winner === 0 ? 0 : m.winner === m.child ? 1 : -1;
  const before = g.cash,
    { level, cfg, target, id, seconds, reason } = m;
  if (!target && cfg.on && result)
    adjust(
      g,
      result > 0 ? cfg.win[level] : -cfg.loss[level],
      "正式 · " + reason,
      id,
      id,
    );
  const amount = g.cash - before;
  g.honor += Math.max(0, amount);
  g.games.unshift({
    id,
    target,
    level,
    seconds,
    reason,
    result,
    amount,
    balance: g.cash,
    time: Date.now(),
    steps: m.history.length,
  });
}
export function resign(s: State, m: Match) {
  check(m, "play");
  m.phase = m.ever ? "end" : "void";
  m.reason = m.ever ? "认输" : "取消";
  m.winner = 3 - m.child;
  finish(s, m);
}
export function start(s: State, target: number, level: number, child: number) {
  const old = s.go.m;
  if (old && (old.phase === "play" || old.phase === "review")) {
    if (old.phase === "review") resume(old);
    resign(s, old);
  }
  return (s.go.m = create(s.cfg, target, level, child));
}
