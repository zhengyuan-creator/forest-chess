import { it, expect } from "vitest";
import { start, advance, visible, legal, pieces } from "../src/banqi";
import { pick } from "../src/banqiAI";
it("A10 同牌换先，逐手合法且棋数守恒", () => {
  for (let level = 1; level <= 3; level++) {
    const results = [0, 0, 0, 0],
      times: number[] = [];
    for (let trial = 0; trial < 24; trial++) {
      let seed = 1234 + (trial >> 1);
      const rand = () =>
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      let p = start();
      p.deck = pieces.concat(pieces.map((x) => -x));
      for (let k = 31; k; k--) {
        let j = Math.floor(rand() * (k + 1));
        [p.deck[k], p.deck[j]] = [p.deck[j], p.deck[k]];
      }
      const high = trial % 2 ? 1 : -1;
      for (let i = 0; i < 64 * 60 && p.winner === null; i++) {
        const t = performance.now();
        const m = pick(visible(p), p.turn === high ? level : level - 1, rand);
        times.push(performance.now() - t);
        if (!legal(p).some((x) => x.from === m.from && x.to === m.to))
          throw Error("非法动作");
        p = advance(p, m);
        expect(p.lost.length + p.b.filter(Boolean).length).toBe(32);
      }
      if (times.length && p.winner === null)
        throw Error("超过 63 次不可逆操作与静移上限");
      results[
        p.winner === null ? 3 : p.winner === 0 ? 1 : p.winner === high ? 0 : 2
      ]++;
    }
    expect(results[0] + results[1] * 0.5).toBeGreaterThan(12);
    times.sort((a, b) => a - b);
    console.log(
      level,
      "胜和负超限",
      results,
      "手数",
      times.length,
      "P95",
      times[Math.floor(times.length * 0.95)],
      "max",
      times.at(-1),
    );
  }
}, 600000);
