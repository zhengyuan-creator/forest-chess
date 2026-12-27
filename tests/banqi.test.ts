import { it, expect } from "vitest";
import {
  start,
  legal,
  advance,
  outcome,
  key,
  visible,
  type Board,
} from "../src/banqi";
function board(pieces: Record<number, number>) {
  const p = start();
  p.b.fill(0);
  Object.assign(p.b, pieces);
  p.color = 1;
  p.counts = {};
  return p;
}
const action = (p: Board, from: number, to: number) =>
  legal(p).find((m) => m.from === from && m.to === to)?.kind;
it("A01 全暗与黑方先翻", () => {
  const p = start();
  expect(legal(p)).toHaveLength(32);
  for (let i = 1; i <= 7; i++)
    for (let s of [-1, 1])
      expect(p.deck.filter((x) => x === s * i)).toHaveLength(
        [0, 1, 2, 2, 2, 2, 2, 5][i],
      );
  const q = advance(p, { from: -1, to: p.deck.indexOf(-7) });
  expect([q.color, q.turn]).toEqual([-1, -1]);
  expect(advance(q, legal(q)[0]).color).toBe(-1);
});
it("A02–05 49 对镜像与阻挡", () => {
  const table = [
    "pkkkkk-",
    "-pkkkkk",
    "--pkkkk",
    "kkkkkkk",
    "kkkkkkk",
    "kkkkkkk",
    "k-----p",
  ];
  for (let s of [-1, 1])
    for (let i = 1; i <= 7; i++)
      for (let j = 1; j <= 7; j++) {
        const to = i === 5 ? 9 : i === 6 ? 7 : 1;
        const p = board({ 0: i * s, [to]: -j * s });
        p.color = s;
        if (i === 6) p.b[3] = 8;
        expect(action(p, 0, to) ?? "-").toBe(
          ({ p: "trade", k: "kill", "-": "-" } as Record<string, string>)[
            table[i - 1][j - 1]
          ],
        );
        p.b[to] *= -1;
        expect(action(p, 0, to)).toBeUndefined();
        p.b[to] = 8;
        expect(action(p, 0, to)).toBeUndefined();
      }
  const p = board({ 0: 4, 7: -1 });
  expect(action(p, 0, 7)).toBe("kill");
  p.b[2] = 8;
  expect(action(p, 0, 7)).toBeUndefined();
  p.b[0] = 6;
  p.b[3] = 1;
  expect(action(p, 0, 7)).toBeUndefined();
  p.b[3] = 0;
  expect(advance(p, { from: 0, to: 7 }).b[2]).toBe(8);
  expect(action(board({ 7: 5, 8: -1 }), 7, 8)).toBeUndefined();
});
it("A06–09 特殊残局、重复、静移、终局优先", () => {
  expect(advance(board({ 0: 7, 1: -7 }), { from: 0, to: 1 }).winner).toBe(0);
  expect(advance(board({ 0: 4, 1: -1 }), { from: 0, to: 1 }).winner).toBe(1);
  for (let x of [5, 6]) expect(outcome(board({ 0: x, 1: -x }))?.winner).toBe(0);
  expect(outcome(board({ 0: 5, 2: -5 }))).toBeNull();
  const p = board({ 0: 4, 7: -4 });
  p.quiet = 59;
  expect(advance(p, { from: 0, to: 1 }).winner).toBe(0);
  p.b[1] = -3;
  expect(advance(p, { from: 0, to: 1 }).quiet).toBe(0);
  p.counts[key(p)] = 3;
  expect(outcome(p)?.winner).toBe(0);
  p.turn = -1;
  expect(outcome(p)).toBeNull();
});
it("翻、杀、拼之后旧局面不可再现，历史表只跟踪可重复的静移片段", () => {
  const p = start();
  const q = advance(p, { from: -1, to: 0 });
  expect(Object.keys(q.counts)).toEqual([key(q)]);
  const a = board({ 0: 1, 1: -2, 31: -6 });
  a.counts[key(a)] = 2;
  const b = advance(a, { from: 0, to: 1 });
  expect(Object.keys(b.counts)).toEqual([key(b)]);
});
