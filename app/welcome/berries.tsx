"use client";

import { useEffect, useRef } from "react";
import { observeBerries } from "./motion";

// Paths and face positions from the basket friends, harvest and cluster SVGs.
const shapes = {
  smile:
    "M33 6C44 5 52 12 56 23C61 35 58 46 50 53C43 60 29 60 19 56C9 52 5 44 6 33C6 22 12 14 21 9C25 7 29 6 33 6Z",
  grin: "M34 6C45 6 54 13 57 24C60 35 57 46 49 53C41 60 30 60 19 56C10 52 5 44 6 33C7 21 13 13 23 9C27 7 30 6 34 6Z",
  small:
    "M34.9 5.1 C42.1 5 49.1 7.9 53.1 13.6 C56.5 18.4 58.4 26 58.7 32.9 C59.1 40.2 56.3 46.7 51.2 51.5 C45.8 56.6 39.6 59.5 31.6 59.1 C23.2 58.7 15.3 56.5 10.6 50.4 C6.5 45 4.5 38.5 5.6 31.1 C6.7 23.8 10.3 17.4 15.9 12.5 C21.1 8 28 5.2 34.9 5.1Z",
};
const faces = {
  lowerRight: "translate(6 6) rotate(10 32 32)",
  left: "translate(-6 -5) rotate(-14 32 32)",
  right: "translate(6 -5) rotate(9 32 32)",
  grin: "rotate(-4 32 32)",
  smallLeft:
    "translate(28.2 25.8) scale(1.09) translate(-32 -32) rotate(-4 32 32)",
  smallRight:
    "translate(36.6 25.3) scale(1.09) translate(-32 -32) rotate(-4 32 32)",
  smallFront:
    "translate(36 35) scale(1.04) translate(-32 -32) rotate(-4 32 32)",
};
type FruitProps = {
  pose: [number, number, number, number];
  color: string;
  face?: keyof typeof faces;
  facePose?: string;
  shape?: keyof typeof shapes;
  blink?: number;
};
function Fruit({
  pose: [x, y, angle, scale],
  color,
  face,
  facePose,
  shape,
  blink,
}: FruitProps) {
  const small = face?.startsWith("small");
  const grin = face === "grin";
  return (
    <g
      transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale}) translate(-32 -32)`}
    >
      <path
        fill={color}
        d={shapes[shape ?? (small ? "small" : grin ? "grin" : "smile")]}
      />
      {face && (
        <g
          transform={facePose ? `${facePose} ${faces[face]}` : faces[face]}
          fill="#3B3359"
        >
          <g
            transform={grin ? "translate(0 -1.7)" : undefined}
            data-blink={blink}
          >
            <ellipse
              cx="24"
              cy="28.6"
              rx={small ? 1.67 : 1.48}
              ry={small ? 1.82 : 1.68}
            />
            <ellipse
              cx="39.8"
              cy="28.3"
              rx={small ? 1.67 : 1.46}
              ry={small ? 1.82 : 1.67}
            />
          </g>
          {grin ? (
            <path
              transform="translate(0 1.1)"
              d="M23.3 32.5C28.9 33.3 34.9 33.5 40.3 32.2C42.4 31.7 43.6 32.7 43.5 34.8C43.1 40 37.8 44.5 31.6 44.3C25.8 44.2 20.6 40.3 20.4 35.3C20.3 33.2 21.3 32.2 23.3 32.5Z"
            />
          ) : (
            <path
              fill="none"
              stroke="#3B3359"
              strokeWidth={small ? 2 : 1.65}
              strokeLinecap="round"
              d="M26.8 34.2C28.3 37.3 33.6 39.1 37.1 33.9"
            />
          )}
        </g>
      )}
    </g>
  );
}
function Leaf({
  pose,
  color = "#87B79D",
  reverse = false,
}: {
  pose: string;
  color?: string;
  reverse?: boolean;
}) {
  return (
    <g transform={pose}>
      <path
        className="bw-leaf"
        data-reverse={reverse || undefined}
        fill={color}
        d="M0 0C-1 -29 33 -60 78 -52C75 -16 47 4 0 0Z"
      />
    </g>
  );
}
function Wide() {
  return (
    <svg className="bw-wide" viewBox="0 0 598 420">
      <g className="bw-enter">
        <path
          d="M117 217C114 110 183 48 303 48S495 111 495 218"
          stroke="#DBAB7A"
          strokeWidth="17"
          fill="none"
          strokeLinecap="round"
        />
        <path d="M124 233Q300 165 495 218V264H124Z" fill="#D49D69" />
        <Fruit pose={[391, 151, 13, 2.6415]} color="#D5D0F4" />
        <Fruit pose={[221, 152, -5, 2.5283]} color="#A399D8" />
        <g className="bw-lift">
          <Leaf
            pose="translate(326 74) rotate(-75) scale(.61)"
            color="#78A58F"
            reverse
          />
          <Leaf pose="translate(327 69) rotate(1) scale(.94)" color="#91BCA3" />
          <Fruit
            pose={[300, 128, 3, 3.1321]}
            color="#B2ABE4"
            face="left"
            facePose="rotate(-1 32 32)"
            blink={1}
          />
          <path
            d="M165 64l-16 -6m30 -10 -11 -15m31 4 -3 -17"
            stroke="#A399D8"
            strokeWidth="6.5"
            strokeLinecap="round"
            fill="none"
          />
        </g>
        <Fruit
          pose={[182, 198, -16, 2.7547]}
          color="#D5D0F4"
          face="lowerRight"
          facePose="translate(-3 -11) rotate(17 32 32)"
          blink={3}
        />
        <Fruit pose={[312, 243, 7, 3.2075]} color="#C5BEF0" />
        <Fruit
          pose={[438, 192, 21, 2.7547]}
          color="#A399D8"
          shape="smile"
          face="grin"
          facePose="translate(-1 -10) rotate(-10 32 32) translate(32 32) scale(.86) translate(-32 -32)"
          blink={2}
        />
        <path
          d="M101 226Q304 268 514 223L471 356Q460 390 424 390H193Q158 390 147 356Z"
          fill="#E9B782"
        />
        <path
          d="M181 291L195 344M246 298L252 356M310 301V360M374 298L367 356M439 289L425 342"
          fill="none"
          stroke="#FFE3B8"
          strokeWidth="23"
          strokeLinecap="round"
        />
        <path
          d="M103 222Q295 262 514 220"
          stroke="#F6CE97"
          strokeWidth="39"
          fill="none"
          strokeLinecap="round"
        />
        <Fruit pose={[136, 334, -7, 2.1132]} color="#A399D8" />
        <g className="bw-lift bw-late">
          <Leaf pose="translate(55 309) rotate(-77) scale(.66)" />
          <Fruit
            pose={[68, 346, -19, 2.2264]}
            color="#B2ABE4"
            face="right"
            facePose="translate(0 -1) rotate(-17 32 32)"
            blink={4}
          />
        </g>
        <Fruit
          pose={[536, 353, 31, 1.8113]}
          color="#D5D0F4"
          face="left"
          facePose="translate(0 1) rotate(6 32 32)"
          blink={5}
        />
      </g>
    </svg>
  );
}
function Narrow() {
  return (
    <svg className="bw-narrow" viewBox="0 0 860 360">
      <g className="bw-enter">
        <Fruit pose={[290, 289, 9, 5.1321]} color="#A399D8" />
        <Fruit pose={[567, 290, -12, 5.8113]} color="#D5D0F4" />
        <g className="bw-lift bw-late">
          <Leaf pose="translate(176 104) rotate(3) scale(1.1)" />
          <Fruit
            pose={[114, 233, 1, 5.7358]}
            color="#D5D0F4"
            face="right"
            blink={3}
          />
        </g>
        <Leaf
          pose="translate(707 146) rotate(-78) scale(1.22)"
          color="#78A58F"
          reverse
        />
        <Fruit
          pose={[757, 260, 3, 5.2453]}
          color="#B2ABE4"
          face="left"
          blink={2}
        />
        <g className="bw-lift">
          <Fruit
            pose={[438, 217, 1, 5.283]}
            color="#B2A7E0"
            face="grin"
            blink={1}
          />
        </g>
      </g>
      <path fill="var(--bw-paper)" d="M0 295Q440 406 860 301V362H0Z" />
    </svg>
  );
}
function Trio() {
  return (
    <svg viewBox="0 0 100 100">
      <g className="bw-hop">
        <path
          fill="#87B79D"
          transform="translate(-3 4)"
          d="M51 34C51.5 17 65 5.3 84 4.8C87.7 4.6 91.1 4.9 93.2 5.7C91.6 22.9 76.6 34.1 51 34Z"
        />
        <Fruit pose={[29, 52, -12, 0.92593]} color="#B2ABE4" face="smallLeft" />
      </g>
      <g className="bw-hop">
        <Fruit
          pose={[70.5, 52.5, 11, 0.92593]}
          color="#D5D0F4"
          face="smallRight"
        />
      </g>
      <g className="bw-hop">
        <Fruit
          pose={[49.6, 73.3, 16, 0.83333]}
          color="#A399D8"
          face="smallFront"
          blink={1}
        />
      </g>
    </svg>
  );
}
export function Berries({ footer = false }: { footer?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ref.current) return observeBerries(ref.current);
  }, []);
  return (
    <div
      className={footer ? "bw-art bw-trio" : "bw-art bw-garden"}
      aria-hidden="true"
      ref={ref}
    >
      {footer ? (
        <Trio />
      ) : (
        <>
          <Wide />
          <Narrow />
        </>
      )}
    </div>
  );
}
