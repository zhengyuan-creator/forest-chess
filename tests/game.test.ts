import { it, expect } from "vitest";
import { start, legal, advance, key } from "../src/game";
const board = (a: Record<number, number>) =>
  Object.assign(Array(63).fill(0), a);
const can = (a: Record<number, number>, f: number, t: number) =>
  legal(board(a), 1).some((m) => m.from === f && m.to === t);
it("R01 初始红方与边界", () => {
  const p = start();
  expect(p.b.filter(Boolean)).toHaveLength(16);
  expect(p.b[56]).toBe(6);
  expect(p.b[0]).toBe(-7);
  expect(can({ 56: 6 }, 56, 57)).toBe(true);
  for (const x of [55, 48, 63]) expect(can({ 56: 6 }, 56, x)).toBe(false);
  expect(can({ 58: 2 }, 58, 59)).toBe(false);
  expect(can({ 58: 2 }, 58, 3)).toBe(false);
});
it("R02/R04 陷阱优先于鼠象", () => {
  expect(can({ 7: 1, 8: -8 }, 7, 8)).toBe(true);
  expect(can({ 7: 8, 8: -1 }, 7, 8)).toBe(false);
  expect(can({ 7: 2, 8: -2 }, 7, 8)).toBe(true);
  expect(can({ 7: 8, 8: 1 }, 7, 8)).toBe(false);
  expect(can({ 57: 8, 58: -1 }, 57, 58)).toBe(true);
  expect(can({ 2: 8, 1: -2 }, 2, 1)).toBe(false);
  expect(can({ 2: 8 }, 2, 3)).toBe(true);
});
it("R03 河流", () => {
  expect(can({ 28: 6 }, 28, 31)).toBe(true);
  for (const v of [1, -1])
    for (const k of [29, 30])
      expect(can({ 28: 7, [k]: v }, 28, 31)).toBe(false);
  expect(can({ 43: 7, 15: -4 }, 43, 15)).toBe(true);
  expect(can({ 43: 5 }, 43, 36)).toBe(false);
  expect(can({ 29: 1, 30: -1 }, 29, 30)).toBe(true);
  expect(can({ 29: 1, 28: -8 }, 29, 28)).toBe(false);
  expect(can({ 28: 1, 29: -1 }, 28, 29)).toBe(false);
});
it("R05 占穴、消灭、困毙、三次重复", () => {
  const p = start();
  expect(
    advance({ ...p, b: board({ 2: 8, 8: -2 }) }, { from: 2, to: 3 }).reason,
  ).toBe("占领兽穴");
  expect(
    advance({ ...p, b: board({ 7: 8, 8: -2 }) }, { from: 7, to: 8 }).winner,
  ).toBe(1);
  expect(
    advance({ ...p, b: board({ 0: -2, 1: 8, 14: 6 }) }, { from: 14, to: 7 })
      .reason,
  ).toBe("无棋可走");
  let q = p;
  for (let i = 0; i < 2; i++)
    for (const [from, to] of [
      [56, 49],
      [0, 7],
      [49, 56],
      [7, 0],
    ])
      q = advance(q, { from, to });
  expect(q.winner).toBe(0);
  expect(key(p)).not.toBe(key({ ...p, side: -1 }));
  expect(() => advance(q, { from: 56, to: 49 })).toThrow();
});
