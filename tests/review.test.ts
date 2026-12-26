import { it, expect } from "vitest";
import { run, fresh } from "../src/state";
import { advance, start } from "../src/game";
it("拒绝无起点的落子", () => {
  expect(() => advance(start(), { to: 49 } as any)).toThrow();
});
it("无效难度不应结算原局", () => {
  const s = fresh();
  run(s, "new", 1);
  run(s, "move", { from: 56, to: 49 });
  expect(() => run(s, "new", 4)).toThrow();
  expect(s.cash).toBe(100);
  expect(s.active).toBe(true);
});
for (const level of [0, 1, 2, 3])
  it("四档结算 " + level, () => {
    for (const result of [1, 0, -1]) {
      const s = fresh();
      run(s, "new", level);
      const p = s.g.p;
      if (result === 1) {
        p.b[2] = 2;
        run(s, "move", { from: 2, to: 3 });
      } else if (result === 0) {
        for (let i = 0; i < 2; i++)
          for (const [from, to] of [
            [56, 49],
            [0, 7],
            [49, 56],
            [7, 0],
          ])
            run(s, "move", { from, to });
      } else {
        run(s, "move", { from: 56, to: 49 });
        run(s, "give");
      }
      run(s, "give");
      expect(s.games).toHaveLength(1);
      expect(s.cash).toBe(
        100 +
          (result === 1
            ? [3, 6, 12, 20][level]
            : result === 0
              ? 0
              : -[1, 2, 3, 5][level]),
      );
    }
  });
it("费用不足不破坏局面和历史", () => {
  const s = fresh();
  run(s, "adjust", -100);
  run(s, "new", 2);
  run(s, "move", { from: 56, to: 49 });
  run(s, "undo");
  run(s, "move", { from: 56, to: 49 });
  const old = structuredClone(s);
  expect(() => run(s, "undo")).toThrow();
  expect(s).toEqual(old);
});
