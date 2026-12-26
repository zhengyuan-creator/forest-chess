import { legal, advance, den, trap, type Position } from "./game";
function value(p: Position) {
  let total = 0;
  p.b.forEach((x, i) => {
    if (!x) return;
    const side = Math.sign(x),
      dist =
        Math.abs((i % 7) - 3) +
        (side > 0 ? Math.floor(i / 7) : 8 - Math.floor(i / 7));
    total +=
      side *
      (90 +
        Math.abs(x) * 10 +
        (Math.abs(x) === 1 ? 32 : 0) +
        (11 - dist) * 4 +
        (dist === 1 ? 190 : 0) -
        (trap(i) === -side ? 65 : 0));
  });
  return p.side * total;
}
export function pick(
  p: Position,
  j: number,
  ms = 1600,
  rand = Math.random,
  budget = Infinity,
) {
  const end = performance.now() + ms;
  const moves = legal(p.b, p.side);
  if (!moves.length || p.winner !== null) throw Error("对局已结束");
  if (!j) return moves[Math.floor(rand() * moves.length)];
  const win = moves.find((m) => m.to === den(-p.side));
  if (win) return win;
  let best = moves[0];
  const stop = Symbol();
  function search(q: Position, d: number, a: number, b: number): number {
    if (--budget < 0 || performance.now() > end) throw stop;
    if (q.winner !== null) return q.winner === 0 ? 0 : -100000 - d;
    if (!d) return value(q);
    const options = legal(q.b, q.side).sort(
      (x, y) => Math.abs(q.b[y.to]) - Math.abs(q.b[x.to]),
    );
    let score = -Infinity;
    for (const m of options) {
      score = Math.max(score, -search(advance(q, m, true), d - 1, -b, -a));
      a = Math.max(a, score);
      if (a >= b) break;
    }
    return score;
  }
  try {
    for (let depth = 1; depth <= [0, 1, 3, 5][j]; depth++) {
      let score = -Infinity,
        candidate = best;
      for (const m of moves) {
        const q = advance(p, m, true);
        let v = -search(q, depth - 1, -Infinity, -score);
        if (j === 1)
          v +=
            rand() * 12 -
            (legal(q.b, q.side).some((r) => r.to === m.to) ? 70 : 0);
        if (v > score) {
          candidate = m;
          score = v;
        }
      }
      best = candidate;
      moves.unshift(...moves.splice(moves.indexOf(best), 1));
    }
  } catch (e) {
    if (e !== stop) throw e;
  }
  return best;
}
