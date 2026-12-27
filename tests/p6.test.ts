import "fake-indexeddb/auto";
import { it, expect } from "vitest";
import { read, save, run, blue } from "../src/state";
import { legal } from "../src/banqi";
it("A13、A16 两种棋同档：胜负、冻结价格、调账、余款不足与和棋", async () => {
  const s = await read();
  run(s, "new", 1);
  blue(s, "new", 2);
  s.cfg.loss[2] = 50;
  s.g.p.b[2] = 2;
  run(s, "move", { from: 2, to: 3 });
  blue(s, "move", { from: -1, to: 2 });
  blue(s, "give");
  expect([s.cash, s.honor, s.banqi.cash, s.banqi.honor]).toEqual([
    106, 6, 97, 0,
  ]);
  await save(s);
  const x = await read(),
    gold = structuredClone(x.log);
  blue(x, "adjust", { amount: -97 });
  blue(x, "new", 0);
  const b = x.banqi,
    g = b.g;
  const m = legal(g.p)[0];
  blue(x, "hint", m);
  expect(() => blue(x, "hint", m)).toThrow(/蓝钻/);
  expect(g.hint).toBe(1);
  blue(x, "adjust", { amount: 5 });
  blue(x, "hint", m);
  expect(b.cash).toBe(4);
  g.p.b.fill(0);
  g.p.color = 1;
  g.p.b[0] = 7;
  g.p.b[1] = -7;
  blue(x, "move", { from: 0, to: 1 });
  await save(x);
  const end = await read();
  expect([
    end.cash,
    end.banqi.cash,
    end.banqi.games[0].result,
    end.banqi.games.length,
  ]).toEqual([106, 4, 0, 2]);
  expect(end.log).toEqual(gold);
});
it("A12 旧窗口不能覆盖另一棋种的新账与存档", async () => {
  const a = await read(),
    b = structuredClone(a);
  blue(a, "new", 1);
  blue(a, "move", { from: -1, to: 5 });
  await save(a);
  run(b, "adjust", { amount: 10 });
  await expect(save(b)).rejects.toThrow(/另一窗口/);
  const current = await read();
  expect(current.cash).toBe(a.cash);
  expect(current.banqi.g).toEqual(a.banqi.g);
});
