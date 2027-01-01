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
  blink?: number;
};
function Fruit({ pose: [x, y, angle, scale], color, face, blink }: FruitProps) {
  const small = face?.startsWith("small");
  const grin = face === "grin";
  return (
    <g
      transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale}) translate(-32 -32)`}
    >
      <path
        fill={color}
        d={small ? shapes.small : grin ? shapes.grin : shapes.smile}
      />
      {face && (
        <g transform={faces[face]} fill="#3B3359">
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
function Leaf({ pose, deep = false }: { pose: string; deep?: boolean }) {
  return (
    <g transform={pose}>
      <path
        className="bw-leaf"
        fill={deep ? "#5C9478" : "#87B79D"}
        d="M0 0C-1 -29 33 -60 78 -52C75 -16 47 4 0 0Z"
      />
    </g>
  );
}
function Wide() {
  return (
    <svg className="bw-wide" viewBox="0 0 760 574">
      <g className="bw-enter">
        <Fruit pose={[600, 338, 7, 5.5094]} color="#D5D0F4" />
        <g className="bw-lift">
          <Leaf pose="translate(434 129) rotate(-74) scale(1.06)" deep />
          <Leaf pose="translate(441 118) rotate(-2) scale(1.63)" />
          <Fruit
            pose={[382, 260, 4, 6.717]}
            color="#B2ABE4"
            face="left"
            blink={1}
          />
          <path
            d="M162 164l-25 -8m46 -22 -19 -23m49 3 -6 -27"
            stroke="#A399D8"
            strokeWidth="10"
            strokeLinecap="round"
            fill="none"
          />
        </g>
        <Fruit pose={[271, 470, 8, 5.434]} color="#A399D8" />
        <Fruit pose={[429, 511, 2, 4.2]} color="#A399D8" />
        <Leaf pose="translate(91 384) rotate(-62) scale(.97)" />
        <Fruit
          pose={[103, 470, -9, 3.8113]}
          color="#D5D0F4"
          face="right"
          blink={3}
        />
        <Fruit
          pose={[548, 445, 10, 5.9245]}
          color="#A399D8"
          face="left"
          blink={4}
        />
        <g className="bw-lift bw-late">
          <Fruit
            pose={[311, 454, -4, 5.1698]}
            color="#B2A7E0"
            face="grin"
            blink={2}
          />
        </g>
      </g>
      <path fill="var(--bw-paper)" d="M0 489Q315 638 760 475V576H0Z" />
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
        <Leaf pose="translate(698 145) rotate(-64) scale(.87)" deep />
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
