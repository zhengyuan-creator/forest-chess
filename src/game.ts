export type Move = { from: number; to: number };
export type Position = {
  b: number[];
  side: number;
  seen: string[];
  winner: number | null;
  reason: string;
};
export const water = (i: number) =>
  i >= 21 && i < 42 && [1, 2, 4, 5].includes(i % 7);
export const trap = (i: number) =>
  [2, 4, 10].includes(i) ? -1 : [58, 60, 52].includes(i) ? 1 : 0;
export const den = (s: number) => (s === 1 ? 59 : 3);
export const key = (p: Pick<Position, "b" | "side">) =>
  p.side + ":" + p.b.join(",");
export function start(): Position {
  const a = [7, 0, 0, 0, 0, 0, 6, 0, 3, 0, 0, 0, 2, 0, 1, 0, 5, 0, 4, 0, 8];
  const p = {
    b: [...a.map((x) => -x), ...Array(21).fill(0), ...a.reverse()],
    side: 1,
    winner: null,
    reason: "",
    seen: [] as string[],
  };
  p.seen.push(key(p));
  return p;
}
export function legal(b: number[], s: number, only?: number) {
  const out: Move[] = [];
  if (only !== undefined && (!Number.isInteger(only) || only < 0 || only >= 63))
    return out;
  for (let from = only ?? 0; from <= (only ?? 62); from++) {
    const x = s * b[from];
    if (!(x > 0)) continue;
    for (const d of [1, -1, 7, -7]) {
      if ((d === 1 && from % 7 === 6) || (d === -1 && from % 7 === 0)) continue;
      let to = from + d;
      if (to < 0 || to > 62 || to === den(s)) continue;
      if (water(to) && x !== 1) {
        if (x !== 6 && x !== 7) continue;
        while (water(to) && !b[to]) to += d;
        if (water(to)) continue;
      }
      const y = -s * b[to];
      if (y < 0) continue;
      if (y) {
        if (water(from) !== water(to) || trap(from) === -s) continue;
        if (
          trap(to) !== s &&
          ((x === 8 && y === 1) || (x < y && !(x === 1 && y === 8)))
        )
          continue;
      }
      out.push({ from, to });
    }
  }
  return out;
}
export function advance(p: Position, m: Move, checked = false): Position {
  const { from, to } = m;
  if (
    !Number.isInteger(from) ||
    !Number.isInteger(to) ||
    from < 0 ||
    from >= 63 ||
    to < 0 ||
    to >= 63 ||
    p.winner !== null ||
    (!checked && !legal(p.b, p.side, from).some((x) => x.to === to))
  )
    throw Error("非法走法");
  const b = p.b.slice();
  b[to] = b[from];
  b[from] = 0;
  const q: Position = {
    b,
    side: -p.side,
    seen: p.seen.slice(),
    winner: null,
    reason: "",
  };
  q.reason =
    to === den(q.side)
      ? "占领兽穴"
      : !b.some((x) => x * q.side > 0)
        ? "吃光棋子"
        : !legal(b, q.side).length
          ? "无棋可走"
          : "";
  const id = key(q);
  if (q.reason) q.winner = p.side;
  else if (p.seen.indexOf(id) !== p.seen.lastIndexOf(id)) {
    q.winner = 0;
    q.reason = "三次重复";
  }
  q.seen.push(id);
  return q;
}
