import { it, expect } from "vitest";
import { start, legal, visible, advance } from "../src/banqi";
import { pick } from "../src/banqiAI";
it("A10 互换暗子不改变选择", () => {
  let p = start();
  p = advance(p, { from: -1, to: 0 });
  p = advance(p, { from: -1, to: 2 });
  const orig = visible(p);
  [p.deck[3], p.deck[8]] = [p.deck[8], p.deck[3]];
  expect(visible(p)).toEqual(orig);
  expect(orig).not.toHaveProperty("deck");
  for (let i = 0; i < 4; i++) {
    const a = pick(orig, i, () => 0.42);
    expect(legal(orig)).toContainEqual(a);
    expect(pick(visible(p), i, () => 0.42)).toEqual(a);
  }
});
it("非入门档抓住一步获胜", () => {
  const p = start();
  p.color = 1;
  p.b.fill(0);
  p.b[0] = 4;
  p.b[7] = -1;
  for (let i = 1; i <= 3; i++) expect(pick(visible(p), i).to).toBe(7);
});
