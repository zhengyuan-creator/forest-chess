import { board, point, play } from "./rules";
export const names =
  "认识黑白 点交叉点 找一口气 数整块气 吃掉一子 救救黑棋 连接黑棋 认识禁入 打劫 认识眼 两只真眼 围地 比地盘 第一盘棋".split(
    " ",
  );
export const why =
  "黑先白后。|棋子放在线的交点上。|只看上下左右的空点。|共享的气只算一次，共 7 口。|白棋没有气，被提走了。|连起来就有了新气。|搭桥连成一块，防止白棋切断。|这里没有气，也提不了白棋。|马上回提会回到以前的棋形。|这是黑棋围住的眼。|两个真眼能让这块棋活下来。|边线也能帮忙围地。|黑围三列，白围一列。|完成第一局，输赢都能过关。".split(
    "|",
  );
const tasks = [
  ["D5", "F5", "D5", "找黑棋，点一下它。"],
  ["", "", "E5", "点正中间的十字交叉点。"],
  ["D5 E4 F5", "E5", "E6", "白棋只剩一口气，点出它。"],
  ["D4 D5 E4", "", "D4", "点黑棋，数一数整块有几口气。"],
  ["D5 E4 F5", "E5", "E6", "堵住白棋最后一口气。"],
  ["E5", "D5 E4 F5", "E6", "黑棋只剩一口气，往下跑！"],
  ["D5 F5", "E4", "E5", "在两颗黑棋之间搭座桥。"],
  ["", "D5 E4 F5 E6", "E5", "点出黑棋没有气、不能下的位置。"],
  ["C2 B3 C4 D3", "D2 E3 D4", "C3", "黑棋刚提走一颗白棋，哪里不能马上回提？"],
  ["D4 E4 F4 D5 F5 D6 E6 F6", "", "E5", "点出黑棋围住的眼。"],
  [
    "C4 D4 E4 F4 G4 C5 E5 G5 C6 D6 E6 F6 G6",
    "",
    "D5",
    "找出两个分开的眼，先点其中一个。",
  ],
  ["A4 B4 C4 C1 C2 C3", "", "B2", "左上角是黑棋围的地。点里面的亮点。"],
  [
    "D1 D2 D3 D4 D5 D6 D7 D8 D9",
    "H1 H2 H3 H4 H5 H6 H7 H8 H9",
    "B5",
    "哪边围的空点更多？点黑棋围住的一侧。",
  ],
  [
    "D4 E4 F4 D5 F5",
    "C6 D6 F6 G6",
    "E5",
    "教学收官 · 下最后一手，再看数子示例。",
  ],
];

export function lesson(n: number, alt: boolean) {
  const [black, white, p, question] = tasks[n - 1];
  const flip = (i: number) => (alt ? 80 - i : i);
  const rotate = (b: number[]) => (alt ? b.reverse() : b);
  let b = rotate(board(black, white));
  const h = new Set<string>();
  if (n === 9) {
    const before = rotate(board("C2 B3 C4", "C3 D2 E3 D4"));
    h.add(before.join(""));
    b = play(before, 1, flip(21)).b;
  }
  h.add(b.join(""));
  return {
    b,
    answer: flip(point(p)),
    h,
    flip,
    question:
      n === 6
        ? "黑棋只剩一口气，快救它！"
        : n === 12
          ? "点出黑棋和边线围住的角。"
          : question,
  };
}
