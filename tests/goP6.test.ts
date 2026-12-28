import { it, expect } from "vitest";
import {
  create,
  act,
  history,
  agree,
  validate,
  resume,
  finish,
  undo,
  complete,
} from "../src/go/match";
import { play, score, board } from "../src/go/rules";
import { choose } from "../src/go/ai";
import { fresh } from "../src/state";
it("G06 双活相邻共气保留，双方确认后各半", () => {
  const s = fresh(),
    m = create(s.cfg, 0, 1, 1);
  m.b = Array.from({ length: 81 }, (_, i) =>
    i % 9 < 4 ? 1 : i % 9 > 4 ? 2 : 0,
  );
  act(m, -1);
  act(m, -1);
  expect(m.proposal).toEqual([]);
  expect(score(m.b, []).count[0]).toBe(9);
  resume(m, true);
  act(m, -1);
  act(m, -1);
  agree(m);
  expect(m.winner).toBe(2);
});
it("G08 重放不接受与手序不一致的提子、停手及棋色", () => {
  const s = fresh(),
    m = create(s.cfg, 0, 2, 1);
  s.go.m = m;
  act(m, 0);
  act(m, 1);
  act(m, -1);
  validate(s.go);
  for (const edit of [
    (x: typeof m) => x.takes[1]++,
    (x: typeof m) => (x.passes = 0),
    (x: typeof m) => (x.b[0] = "1" as unknown as number),
  ]) {
    const g = structuredClone(s.go);
    edit(g.m!);
    expect(() => validate(g)).toThrow();
  }
});
it("A3-11 争议续下、悔棋和题目奖励独立", () => {
  const s = fresh(),
    m = create(s.cfg, 0, 0, 1);
  s.go.m = m;
  act(m, 40);
  act(m, 50);
  act(m, -1);
  act(m, -1);
  resume(m, true);
  act(m, 41);
  act(m, 52);
  undo(s, m);
  validate(s.go);
  expect(m.passes).toBe(0);
  for (let i = 1; i <= 14; i++) {
    complete(s, i);
    complete(s, i);
  }
  expect(s.go.cash).toBe(128);
  expect(s.go.honor).toBe(0);
});
it("A3-14 四档执黑白各打一局，判重合法，提子达标或双停", () => {
  const s = fresh();
  for (let level = 0; level < 4; level++)
    for (const color of [1, 2]) {
      let seed = 89;
      const rand = () =>
        (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
      const m = create(s.cfg, 3, level, color);
      for (let k = 0; k < 180 && m.phase === "play"; k++) {
        const i = choose(m, m.turn === color ? level : 0, 25, rand);
        if (i !== -1) expect(play(m.b, m.turn, i, history(m)).error).toBe("");
        act(m, i);
      }
      console.log(level, color, m.history.length, m.winner);
      expect(m.phase).toBe("end");
      s.go.m = m;
      validate(s.go);
    }
}, 30000);
it("正式棋双方面对已封闭的空地，不再往己方围空填子", () => {
  const m = create(fresh().cfg, 0, 0, 1);
  m.b = board("D1 D2 D3 D4 D5 D6 D7 D8 D9", "E1 E2 E3 E4 E5 E6 E7 E8 E9");
  m.passes = 1;
  for (const j of [0, 1, 2, 3]) expect(choose(m, j, 25)).toBe(-1);
});
