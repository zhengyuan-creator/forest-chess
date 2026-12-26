import "fake-indexeddb/auto";
import { it, expect } from "vitest";
import { fresh, run, save, read } from "../src/state";
it("初始赠送、费用及撤回不退款", () => {
  const s = fresh();
  expect(s.cash).toBe(100);
  run(s, "new", 1);
  for (let i = 0; i < 2; i++) {
    run(s, "hint", { from: 56, to: 49 });
    run(s, "move", { from: 56, to: 49 });
    run(s, "undo");
  }
  expect(s.cash).toBe(98);
  expect(s.g.p.b[56]).toBe(6);
  run(s, "give");
  run(s, "give");
  expect(s.cash).toBe(96);
  expect(s.games.length).toBe(1);
});
it("终局与荣誉、关闭赏罚、余额下限", () => {
  const s = fresh();
  s.honor = 27;
  run(s, "new", 0);
  s.g.p.b[2] = 2;
  run(s, "move", { from: 2, to: 3 });
  expect([s.cash, s.honor]).toEqual([103, 30]);
  s.cfg.on = false;
  run(s, "new", 3);
  s.cfg.on = true;
  run(s, "move", { from: 56, to: 49 });
  run(s, "give");
  expect(s.cash).toBe(103);
  run(s, "adjust", -101);
  run(s, "new", 3);
  run(s, "move", { from: 56, to: 49 });
  run(s, "give");
  expect(s.cash).toBe(0);
  expect(s.log[0].amount).toBe(-2);
});
it("存储恢复、拒绝过期写入", async () => {
  const s = await read();
  const stale = structuredClone(s);
  run(s, "new", 2);
  await save(s);
  expect((await read()).g.level).toBe(2);
  await expect(save(stale)).rejects.toThrow();
});
