import {
  type Public,
  type Action,
  legal,
  simulate,
  outcome,
  pieces,
} from "./banqi";
const value = [0, 6, 5, 4, 10, 7, 8, 2];
function remaining(p: Public) {
  const bag = pieces.concat(pieces.map((x) => -x));
  for (const x of [...p.lost, ...p.b])
    if (x && x !== 8) {
      const i = bag.indexOf(x);
      if (i >= 0) bag.splice(i, 1);
    }
  return bag;
}
export function pick(
  p: Public,
  level: number,
  rng = Math.random,
  deadline = Infinity,
) {
  const all = legal(p);
  if (!level || !p.color) return all[Math.floor(rng() * all.length)];
  const side = p.turn * p.color;
  let nodes = 0;
  const stop = {};
  function score(q: Public, depth: number): number {
    if (++nodes > 10000 || performance.now() > deadline) throw stop;
    const end = outcome(q);
    if (end) return end.winner * p.turn * (10000 + depth);
    const material = q.lost.reduce(
      (s, x) => s - Math.sign(x) * side * value[Math.abs(x)],
      0,
    );
    if (!depth) {
      if (level === 1) return material;
      return (
        material +
        q.b.reduce(
          (s, x, i) =>
            !x || x === 8
              ? s
              : s + Math.sign(x) * side * (4 - Math.abs((i % 8) - 3.5)) * 0.015,
          0,
        )
      );
    }
    const next = options(q);
    let best = q.turn === p.turn ? -Infinity : Infinity;
    for (const m of next) {
      const v = evaluate(q, m, depth);
      best = q.turn === p.turn ? Math.max(best, v) : Math.min(best, v);
    }
    return best;
  }
  function options(q: Public) {
    const moves = legal(q),
      first = moves.find((x) => x.kind === "flip");
    return moves.filter((x) => x.kind !== "flip" || x === first);
  }
  function evaluate(q: Public, m: Action, depth: number) {
    if (m.kind !== "flip") return score(simulate(q, m), depth - 1);
    const bag = remaining(q);
    return (
      bag.reduce((t, v) => t + score(simulate(q, m, v), depth - 1), 0) /
        bag.length +
      (q.turn === p.turn ? 0.08 : -0.08)
    );
  }
  let best = all[0];
  try {
    for (let d = 1; d <= [0, 1, 2, 4][level]; d++) {
      let max = -Infinity,
        candidate = best;
      for (const m of all) {
        const v = evaluate(p, m, d);
        if (v > max) {
          max = v;
          candidate = m;
        }
      }
      best = candidate;
    }
  } catch (e) {
    if (e !== stop) throw e;
  }
  return best;
}
