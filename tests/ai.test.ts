import { it, expect } from "vitest";
import { start, legal, advance } from "../src/game";
import { pick } from "../src/ai";
it("四档超时仍合法", () => {
  let p = start();
  for (let i = 0; i < 40 && p.winner === null; i++) {
    const m = pick(p, i % 4, 0);
    expect(legal(p.b, p.side)).toContainEqual(m);
    p = advance(p, m);
  }
});
it("狐狸、狮王优先入穴", () => {
  const p = start();
  p.b[2] = 2;
  for (const j of [2, 3]) expect(pick(p, j, 80)).toEqual({ from: 2, to: 3 });
});
