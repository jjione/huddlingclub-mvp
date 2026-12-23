// 보내기 완료 로티 (직접 만든 것). 종이비행기가 날아가고 체크가 그려져요. 약 1.2초.
// 다른 로티 파일로 바꾸려면 이 내용만 바꾸면 돼요.

const INK = [0, 0.067, 0.078, 1]; // #001114 (글자색)
const WHITE = [1, 1, 1, 1];

const EASE = { i: { x: [0.3], y: [1] }, o: { x: [0.6], y: [0] } };

const still = (k: number | number[]) => ({ a: 0, k });
// [프레임, 값] 목록을 움직임으로 바꿔요.
const move = (...frames: [number, number[]][]) => ({
  a: 1,
  k: frames.map(([t, s], index) =>
    index === frames.length - 1 ? { t, s } : { t, s, ...EASE },
  ),
});

type Point = [number, number];

const path = (points: Point[], closed: boolean) => ({
  ty: "sh",
  ks: {
    a: 0,
    k: {
      c: closed,
      v: points,
      i: points.map(() => [0, 0]),
      o: points.map(() => [0, 0]),
    },
  },
});

const group = (items: object[]) => ({
  ty: "gr",
  it: [
    ...items,
    {
      ty: "tr",
      p: still([0, 0]),
      a: still([0, 0]),
      s: still([100, 100]),
      r: still(0),
      o: still(100),
    },
  ],
});

const layer = (
  index: number,
  shapes: object[],
  transform: { p?: object; s?: object; o?: object },
) => ({
  ty: 4,
  ind: index,
  ip: 0,
  op: 72,
  st: 0,
  ks: {
    p: still([120, 80, 0]),
    a: still([0, 0, 0]),
    s: still([100, 100, 100]),
    r: still(0),
    o: still(100),
    ...transform,
  },
  shapes,
});

export const SEND_DONE_ANIMATION = {
  v: "5.7.0",
  fr: 60,
  ip: 0,
  op: 72,
  w: 240,
  h: 160,
  layers: [
    // 체크: 선이 왼쪽부터 그려져요.
    layer(
      1,
      [
        group([
          path(
            [
              [-24, 2],
              [-7, 19],
              [25, -15],
            ],
            false,
          ),
          {
            ty: "st",
            c: still(WHITE),
            o: still(100),
            w: still(10),
            lc: 2,
            lj: 2,
          },
          {
            ty: "tm",
            s: still(0),
            e: move([42, [0]], [62, [100]]),
            o: still(0),
            m: 1,
          },
        ]),
      ],
      { o: move([41, [0]], [42, [100]]) },
    ),
    // 동그라미: 톡 커져요.
    layer(
      2,
      [
        group([
          { ty: "el", p: still([0, 0]), s: still([100, 100]) },
          { ty: "fl", c: still(INK), o: still(100) },
        ]),
      ],
      {
        s: move(
          [24, [0, 0, 100]],
          [40, [112, 112, 100]],
          [50, [100, 100, 100]],
        ),
      },
    ),
    // 종이비행기: 오른쪽 위로 날아가며 사라져요.
    layer(
      3,
      [
        group([
          path(
            [
              [34, -26],
              [-34, -4],
              [-8, 6],
              [2, 30],
            ],
            true,
          ),
          { ty: "fl", c: still(INK), o: still(100) },
        ]),
      ],
      {
        p: move([0, [70, 112, 0]], [14, [116, 82, 0]], [34, [214, 24, 0]]),
        o: move([22, [100]], [34, [0]]),
      },
    ),
  ],
};
