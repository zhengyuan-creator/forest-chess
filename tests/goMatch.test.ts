import "fake-indexeddb/auto";
import { openDB } from "idb";
import { it, expect } from "vitest";
import { fresh, read, save } from "../src/state";
import {
  start,
  act,
  complete,
  adjust,
  undo,
  finish,
  resume,
  agree,
  hint,
} from "../src/go/match";
it("A3-18 V2 双档保留与重启", async () => {
  const { go, ...s } = fresh();
  s.schemaVersion = 2;
  s.cash = 137;
  s.banqi.cash = 98;
  s.active = s.banqi.active = true;
  const d = await openDB("forest-v1", 2, {
    upgrade(x) {
      x.createObjectStore("profile");
    },
  });
  await d.put("profile", s, 1);
  d.close();
  const v = await read();
  expect(v.banqi).toEqual(s.banqi);
  expect(v.g).toEqual(s.g);
  expect(v.cash).toBe(137);
  expect(v.go.cash).toBe(100);
  adjust(v.go, -100, "家长");
  await save(v);
  expect((await read()).go.cash).toBe(0);
});
it("A3-09..11 双停和棋/争议续局", () => {
  const s = fresh();
  for (const n of [1, 3, 5, 10, 0]) {
    const m = start(s, n, 0, 1);
    act(m, -1);
    act(m, -1);
    expect(m.phase).toBe(n ? "end" : "void");
  }
  const m = start(s, 0, 1, 1);
  act(m, 0);
  act(m, -1);
  act(m, -1);
  expect(m.phase).toBe("review");
  m.dead = [0];
  expect(() => agree(m)).toThrow();
  resume(m, true);
  expect(m.turn).toBe(2);
  expect(m.passes).toBe(0);
  act(m, -1);
  act(m, -1);
  agree(m);
  finish(s, m);
  expect(s.go.cash).toBe(106);
  finish(s, m);
  expect(s.go.honor).toBe(6);
});
it("A3-14..17 提示、悔棋与奖励", () => {
  const s = fresh();
  complete(s, 1);
  complete(s, 1);
  expect(s.go.cash).toBe(102);
  s.cfg.on = false;
  complete(s, 2);
  s.cfg.on = true;
  complete(s, 2);
  const m = start(s, 0, 3, 2);
  act(m, 1);
  expect(() => undo(s, m)).toThrow();
  hint(s, m, 2);
  act(m, 2);
  undo(s, m);
  expect(m.b[2]).toBe(0);
  hint(s, m, 2);
  act(m, 2);
  act(m, 3);
  undo(s, m);
  expect(s.go.cash).toBe(100);
  expect(m.ever).toBe(true);
  adjust(s.go, -98, "家长");
  start(s, 3, 1, 1);
  expect(s.go.cash).toBe(0);
  expect(s.cash + s.banqi.cash).toBe(200);
});
