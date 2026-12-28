import { it, expect } from "vitest";
import { board, group, play, score, point } from "../src/go/rules";
it("A3-03 气与边界", () => {
  for (const [p, n] of [
    ["A1", 2],
    ["E1", 3],
    ["E5", 4],
    ["B2 B3 C2", 7],
  ] as const)
    expect(group(board(p), point(p.split(" ")[0])).air.size).toBe(n);
  expect(group(board("I1 A2"), 8).stones.length).toBe(1);
});
it("A3-04..08 提子、自杀、重复", () => {
  const b = board("A3 B2 B4 D2 D4 E3", "B3 D3");
  expect(play(b, 1, 20).taken).toBe(2);
  expect(play(board("", "A2 B1"), 1, 0).error).toBeTruthy();
  expect(play(board("A3 B2", "A2 B1"), 1, 0).taken).toBe(1);
  const k = board("B3 C2 C4", "C3 D2 D4 E3"),
    h = new Set([k.join("")]);
  const x = play(k, 1, 21, h).b;
  expect(play(x, 2, 20, h).error).toContain("以前");
  expect(play(play(play(x, 2, 70).b, 1, 79).b, 2, 20, h).taken).toBe(1);
  expect(play(b, 1, 81).error).toBeTruthy();
});
it("A3-12/13 公共点、死子与四分之一子", () => {
  const b = board("B1 B2 A3", "A1");
  expect(score(b, [0]).owner[0]).toBe(1);
  expect(b[0]).toBe(2);
  const a = Array(40).fill(1).concat([0], Array(40).fill(2));
  expect(score(a, []).black).toBe(147);
  expect(score(a, []).white).toBe(177);
});
