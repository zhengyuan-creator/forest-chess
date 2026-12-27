import "fake-indexeddb/auto";
import { openDB } from "idb";
import { it, expect } from "vitest";
import { read, save, run, fresh, blue, migrate } from "../src/state";
import { legal } from "../src/banqi";
it("A14 V1升档，重启不重发", async () => {
  const s = fresh();
  run(s, "new", 2);
  run(s, "move", { from: 56, to: 49 });
  s.cash = 137;
  s.pin = "test";
  const { banqi, schemaVersion, ...v1 } = s;
  const db = await openDB("forest-v1", 1, {
    upgrade(d) {
      d.createObjectStore("profile");
    },
  });
  await db.put("profile", v1, 1);
  db.close();
  const v = await read();
  expect(v.cash).toBe(137);
  expect(v.g).toEqual(s.g);
  expect(v.pin).toBe("test");
  expect(v.banqi.cash).toBe(100);
  blue(v, "adjust", { amount: 5 });
  await save(v);
  expect((await read()).banqi.cash).toBe(105);
  expect(() => migrate({ ...v1, cash: -1 })).toThrow();
});
it("A11–13 独立存档、禁止翻后悔棋、结算幂等", async () => {
  const s = await read();
  const old = structuredClone(s.g);
  blue(s, "new", 2);
  blue(s, "move", { from: -1, to: 0 });
  expect(() => blue(s, "undo")).toThrow(/翻/);
  await save(s);
  const x = await read();
  expect(x.g).toEqual(old);
  expect(x.banqi.g).toEqual(s.banqi.g);
  blue(x, "give");
  blue(x, "give");
  expect(x.banqi.cash).toBe(102);
  expect(x.banqi.games).toHaveLength(1);
  expect(x.cash).toBe(137);
});
it("A16 余额不足、明棋悔棋、荣誉", () => {
  const s = fresh();
  blue(s, "new", 1);
  const b = s.banqi,
    p = b.g.p;
  p.color = 1;
  p.b.fill(0);
  p.b[0] = 4;
  p.b[7] = -1;
  blue(s, "adjust", { amount: -100 });
  const m = legal(p)[0];
  blue(s, "hint", m);
  expect(() => blue(s, "hint", m)).toThrow(/蓝钻/);
  blue(s, "move", { from: 0, to: 1 });
  blue(s, "undo");
  expect(b.g.p).toEqual(p);
  blue(s, "move", { from: 0, to: 7 });
  expect([b.honor, b.cash, s.cash, s.honor]).toEqual([6, 6, 100, 0]);
});
it("V2 两个账本的对局流水有棋种、局号和唯一操作号", () => {
  const s = fresh();
  run(s, "new", 0);
  run(s, "move", { from: 56, to: 49 });
  run(s, "give");
  blue(s, "new", 0);
  blue(s, "move", { from: -1, to: 1 });
  blue(s, "give");
  for (const x of [s, s.banqi])
    expect(x.log[0]).toMatchObject({
      game: x === s ? "jungle" : "banqi",
      matchId: x.games[0].id,
      opId: expect.any(String),
    });
});
it("不允许转换损坏的旧棋局", () => {
  const s = fresh();
  run(s, "new", 1);
  s.g.p.b[1] = 99;
  const { schemaVersion, banqi, ...old } = s;
  expect(() => migrate(old)).toThrow();
});
it("两手撤回清除重复贡献，跨翻棋不可撤销", () => {
  const s = fresh();
  blue(s, "new", 0);
  const g = s.banqi.g;
  g.p.b.fill(0);
  g.p.color = 1;
  g.p.b[0] = 4;
  g.p.b[31] = -4;
  g.p.b[14] = 8;
  const before = structuredClone(g.p);
  blue(s, "move", { from: 0, to: 1 });
  blue(s, "move", { from: 31, to: 30 });
  blue(s, "undo");
  expect(g.p).toEqual(before);
  blue(s, "move", { from: 0, to: 1 });
  blue(s, "move", { from: -1, to: 14 });
  expect(() => blue(s, "undo")).toThrow(/翻/);
  expect(s.banqi.cash).toBe(100);
});
