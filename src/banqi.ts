// 1..7 将士相车马炮兵，正红负黑，8 为暗格。turn 1 表示孩子。
export type Action = {
  from: number;
  to: number;
  kind: "flip" | "move" | "kill" | "trade";
};
export type Public = {
  b: number[];
  color: number;
  turn: number;
  lost: number[];
  quiet: number;
  counts: Record<string, number>;
};
export type Board = Public & {
  deck: number[];
  winner: number | null;
  reason: string;
  last?: Action;
};
export const pieces = [1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 7, 7, 7];
export function start(): Board {
  const deck = pieces.concat(pieces.map((x) => -x));
  for (let i = 31; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  const p: Board = {
    deck,
    b: Array(32).fill(8),
    color: 0,
    turn: 1,
    lost: [],
    quiet: 0,
    counts: {},
    winner: null,
    reason: "",
  };
  p.counts[key(p)] = 1;
  return p;
}
export function visible({
  b,
  color,
  turn,
  lost,
  quiet,
  counts,
}: Public): Public {
  return {
    b: [...b],
    color,
    turn,
    lost: [...lost],
    quiet,
    counts: { ...counts },
  };
}
export function key(p: Public) {
  return [p.turn, p.color, ...p.b].join(",");
}
export function legal(p: Public) {
  const a: Action[] = [];
  p.b.forEach((v, from) => {
    if (v === 8) {
      a.push({ from: -1, to: from, kind: "flip" });
      return;
    }
    if (v * p.color * p.turn <= 0) return;
    const rank = Math.abs(v);
    for (const dx of [-1, 0, 1])
      for (const dy of [-1, 0, 1]) {
        if (rank === 5 ? !dx || !dy : Math.abs(dx) + Math.abs(dy) !== 1)
          continue;
        let screen = false;
        for (let d = 1; d <= (rank === 4 || rank === 6 ? 7 : 1); d++) {
          const x = (from % 8) + dx * d,
            y = (from >> 3) + dy * d;
          if (x < 0 || x >= 8 || y < 0 || y >= 4) break;
          const to = y * 8 + x,
            w = p.b[to],
            target = Math.abs(w);
          if (!w) {
            if (!screen) a.push({ from, to, kind: "move" });
            continue;
          }
          if (rank === 6 && !screen) {
            screen = true;
            continue;
          }
          if (w !== 8 && v * w < 0) {
            if (rank >= 4 && rank <= 6) a.push({ from, to, kind: "kill" });
            else if (rank === target) a.push({ from, to, kind: "trade" });
            else if (
              rank === 7
                ? target === 1
                : target > rank && !(rank === 1 && target === 7)
            )
              a.push({ from, to, kind: "kill" });
          }
          break;
        }
      }
  });
  return a;
}
export function outcome(p: Public) {
  const end = (winner: number, reason: string) => ({ winner, reason });
  if (!p.b.includes(8)) {
    const alive = p.b.filter(Boolean);
    if (!alive.length) return end(0, "最后两子相拼");
    if (alive.every((x) => x * alive[0] > 0))
      return end(Math.sign(alive[0]) * p.color, "一方棋子已用完");
    if (alive.length === 2) {
      if (alive.every((x) => Math.abs(x) === 6)) return end(0, "双方各剩一炮");
      const parity = (i: number) => (i + (i >> 3)) % 2;
      if (
        alive.every((x) => Math.abs(x) === 5) &&
        parity(p.b.indexOf(5)) !== parity(p.b.indexOf(-5))
      )
        return end(0, "两马无法相遇");
    }
    if (!legal(p).length) return end(-p.turn, "无棋可走");
  }
  if (p.counts[key(p)] >= 3) return end(0, "局面出现三次");
  if (p.quiet >= 60) return end(0, "连续 60 手静移");
  return null;
}
export function simulate(p: Public, m: Action, reveal = 0): Public {
  const { from, to, kind } = m,
    q = {
      ...p,
      b: p.b.slice(),
      turn: -p.turn,
      quiet: kind === "move" ? p.quiet + 1 : 0,
    };
  if (kind === "flip") {
    q.b[to] = reveal;
    q.color ||= Math.sign(reveal);
  } else {
    if (q.b[to]) q.lost = [...p.lost, q.b[to]];
    if (kind === "trade") q.lost.push(q.b[from]);
    q.b[to] = kind === "trade" ? 0 : q.b[from];
    q.b[from] = 0;
  }
  const k = key(q);
  // 翻子减少暗格，杀和拼减少存活数，之前局面不可能再出现。
  q.counts =
    kind === "move" ? { ...p.counts, [k]: (p.counts[k] || 0) + 1 } : { [k]: 1 };
  return q;
}
export function advance(p: Board, input: Pick<Action, "from" | "to">): Board {
  const m = legal(p).find((x) => x.from === input.from && x.to === input.to);
  if (!m || p.winner !== null) throw Error("这一步不能走");
  const next = simulate(p, m, p.deck[m.to]);
  return { ...p, ...next, last: m, ...outcome(next) };
}
