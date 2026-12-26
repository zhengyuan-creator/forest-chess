import { it, expect } from "vitest";
import { start, legal, advance } from "../src/game";
import { pick } from "../src/ai";
it("AC04 配对换先", () => {
  for (let j = 1; j <= 3; j++) {
    let score = 0,
      limit = 0;
    for (let n = 0; n < 100; n++) {
      let seed = 117 + Math.floor(n / 2);
      const rand = () =>
        (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
      let p = start();
      for (let k = 0; k < 6; k++) {
        const m = legal(p.b, p.side);
        p = advance(p, m[Math.floor(rand() * m.length)]);
      }
      const strong = n % 2 ? 1 : -1;
      for (let k = 0; k < 160 && p.winner === null; k++) {
        const lv = p.side === strong ? j : j - 1;
        p = advance(p, pick(p, lv, Infinity, rand, [1, 100, 800, 5500][lv]));
      }
      if (p.winner === null) limit++;
      score += p.winner === strong ? 1 : p.winner ? 0 : 0.5;
    }
    console.log("tier", j, "score", score, "capped", limit);
    expect.soft(score).toBeGreaterThan(50);
  }
}, 900000);
