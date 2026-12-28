import { it, expect } from "vitest";
import { choose } from "../src/go/ai";
import { lesson, names } from "../src/go/lessons";
import { play, group } from "../src/go/rules";
import { create, history } from "../src/go/match";
import { defaults } from "../src/state";
it("14 课题面与变式", () => {
  expect(names.length).toBe(14);
  for (const alt of [true, false])
    for (let i = 1; i <= 13; i++) {
      const { b, answer, h } = lesson(i, alt);
      const x = play(b, i === 9 ? 2 : 1, answer, h);
      if (i === 4) expect(group(b, answer).air.size).toBe(7);
      if (i === 5) expect(x.taken).toBe(1);
      if (i === 8) expect(x.error).toContain("气");
      if (i === 9) expect(x.error).toContain("以前");
      if ([2, 5, 6, 7].includes(i)) expect(x.error).toBe("");
    }
});
it("四档合法与即胜", () => {
  const m = create(defaults(), 1, 0, 1);
  m.b = lesson(5, false).b;
  for (const j of [0, 1, 2, 3]) {
    const i = choose(m, j, 100, () => 0.4);
    expect(play(m.b, 1, i, history(m)).error).toBe("");
    if (j) expect(i).toBe(49);
  }
  m.b.fill(2);
  expect(choose(m, 1)).toBe(-1);
});
import { board, score } from "../src/go/rules";
import { act } from "../src/go/match";
it("正式棋不能在空旷开局因对手停手把全盘送掉", () => {
  const m = create(defaults(), 0, 0, 1);
  m.b[40] = 1;
  m.passes = 1;
  m.turn = 2;
  expect(choose(m, 0)).not.toBe(-1);
});
it("A3-05 达标多提、A3-10 停手中断、结束禁走", () => {
  const m = create(defaults(), 3, 0, 1);
  m.b = board("A3 B2 B4 D2 D4 E3", "B3 D3");
  m.takes[1] = 2;
  act(m, 20);
  expect(m.takes[1]).toBe(4);
  expect(m.phase).toBe("end");
  expect(() => act(m, 5)).toThrow();
  const p = create(defaults(), 0, 0, 1);
  act(p, -1);
  act(p, 5);
  expect(p.passes).toBe(0);
});
it("A3-13 贴子跨过胜负边界", () => {
  for (const [b, n] of [
    [Array(44).fill(1).concat([0], Array(36).fill(2)), 163],
    [Array(44).fill(1).concat(Array(37).fill(2)), 161],
  ] as const)
    expect(score(b, []).black).toBe(n);
});
