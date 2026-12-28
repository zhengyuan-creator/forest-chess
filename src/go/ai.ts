import { group, near, play } from "./rules";
import { history, type Match } from "./match";

export function choose(
  m: Match,
  level = m.level,
  budget = 1200,
  random = Math.random,
) {
  const until = performance.now() + budget,
    h = history(m);
  function options(b: number[], c: number, takes: number[]) {
    const out: {
      i: number;
      b: number[];
      v: number;
      n: number;
      won: boolean;
    }[] = [];
    for (let i = 0; i < 81; i++) {
      if (b[i]) continue;
      const x = play(b, c, i, h);
      if (x.error) continue;
      const g = group(x.b, i);
      let v = x.taken * (m.target ? 60 : 24),
        friends = 0,
        foes = 0;
      const seen = new Set<number>();
      for (const j of near[i]) {
        if (!b[j] || seen.has(j)) continue;
        const a = group(b, j);
        a.stones.forEach((k) => seen.add(k));
        if (b[j] === c) {
          friends++;
          if (a.air.size === 1 && g.air.size > 1) v += 18 * a.stones.length;
        } else {
          foes++;
          if (a.air.size === 2) v += 7;
        }
      }
      if (g.air.size === 1) v -= 10 * g.stones.length;
      if (near[i].every((j) => b[j] === c) && !x.taken) v -= 25;
      if (level >= 2)
        v += Math.max(0, friends - 1) * 4 + Math.max(0, foes - 1) * 4;
      if (!m.target) {
        v += Math.min(4, g.air.size) * 0.7;
        if (level === 3) {
          // Evaluate influence across the board, weighing contested empty space.
          for (let k = 0; k < 81; k++)
            if (!b[k]) {
              const dist =
                Math.abs((k % 9) - (i % 9)) +
                Math.abs(Math.floor(k / 9) - Math.floor(i / 9));
              if (dist <= 3 && !near[k].some((j) => b[j] === c))
                v += 0.35 / (1 + dist);
            }
          // Local influence on empty points, discounted beyond one line.
          for (const j of near[i])
            if (!b[j]) v += near[j].some((k) => b[k] === c) ? 0 : 1;
        }
      }
      const won = !!m.target && x.taken + takes[c] >= m.target;
      out.push({ i, b: x.b, v: (won ? 1e5 : v) + random(), n: x.taken, won });
    }
    return out.sort((a, b) => b.v - a.v);
  }
  const list = options(m.b, m.turn, m.takes);
  if (!list.length) return -1;
  // 双方已经分界且没有打吃时，接受停手，不继续填自己的空。
  if (!m.target && m.passes && m.b.includes(m.turn)) {
    const visited = new Set<number>();
    let settled = true;
    for (let i = 0; i < 81 && settled; i++) {
      if (visited.has(i)) continue;
      const region = group(m.b, i);
      region.stones.forEach((j) => visited.add(j));
      if (m.b[i] ? region.air.size <= 1 : region.border.size !== 1)
        settled = false;
    }
    if (settled) return -1;
  }
  if (
    (m.passes &&
      ((!m.target &&
        list[0].v < 6 &&
        !m.b.some((v, i) => !v && near[i].every((j) => !m.b[j])) &&
        m.b.includes(m.turn)) ||
        (m.target && list[0].v < 1 && m.history.length > 30))) ||
    list[0].v < 0
  )
    return -1;
  if (!level) {
    const good = list.filter((x) => x.v >= 0);
    return good[Math.floor(random() * good.length)].i;
  }
  if (level === 1 || list[0].won) return list[0].i;
  let best = list[0].i;
  const timeout = Symbol();
  function search(
    rows: typeof list,
    c: number,
    takes: number[],
    depth: number,
  ): { v: number; i: number } {
    let result = { v: -Infinity, i: -1 };
    for (const r of rows.slice(0, level === 3 ? 8 : 5)) {
      if (performance.now() > until) throw timeout;
      let v = r.v;
      if (!r.won && depth > 1) {
        const next = takes.slice();
        next[c] += r.n;
        const key = r.b.join("");
        h.add(key);
        try {
          v -=
            0.85 *
            Math.max(
              0,
              search(options(r.b, 3 - c, next), 3 - c, next, depth - 1).v,
            );
        } finally {
          h.delete(key);
        }
      }
      if (v > result.v) result = { v, i: r.i };
    }
    return result;
  }
  try {
    for (let d = 2; d <= (level === 3 ? 5 : m.target ? 3 : 2); d++)
      best = search(list, m.turn, m.takes, d).i;
  } catch (e) {
    if (e !== timeout) throw e;
  }
  return best;
}
