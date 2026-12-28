import { useId } from "react";
import styles from "./hero-art.module.css";

// 첫 화면 일러스트: 제각각인 주문 문자가 택배 송장으로 정리되는 모습이에요.
// 손님 정보는 모두 지어낸 예시예요. 외부 이미지 없이 SVG와 CSS로만 그려요.
const ROWS = [
  { label: "이름", value: "홍길동" },
  { label: "연락처", value: "010-0000-0000" },
  { label: "주소", value: "서울 중구 세종대로 110" },
  { label: "무게", value: "2kg" },
];

// 문자 속 주요 정보. mark는 형광펜의 폭이에요.
const LINES = [
  { key: "홍길동", rest: "이에요", mark: 48 },
  { key: "010-0000-0000", rest: "", mark: 112 },
  { key: "서울 중구 세종대로 110", rest: "", mark: 164 },
  { key: "2kg", rest: " 부탁해요", mark: 30 },
];

// 바코드 막대의 [위치, 굵기]
const BARS = [
  [0, 3],
  [6, 1.5],
  [10, 5],
  [18, 2],
  [23, 1.5],
  [28, 4],
  [36, 1.5],
  [41, 3],
  [48, 6],
  [57, 1.5],
  [62, 3],
  [69, 2],
  [74, 5],
  [83, 1.5],
  [88, 4],
  [95, 2],
  [101, 1.5],
  [106, 5],
  [115, 3],
  [122, 1.5],
  [127, 4],
];

const ARROW = "M92 190 C 82 232, 108 262, 148 262 S 182 252, 195 244";

export function HeroArt({ className = "" }: { className?: string }) {
  const mask = useId();

  return (
    <svg
      viewBox="0 0 440 320"
      role="img"
      aria-label="주문 문자가 이름, 연락처, 주소, 무게가 정리된 택배 송장으로 바뀌는 그림"
      className={`${styles.art} ${className}`}
    >
      {/* 점선이 그려지는 효과: 실선 가림막이 먼저 길을 열어요. */}
      <mask
        id={mask}
        maskUnits="userSpaceOnUse"
        x="0"
        y="0"
        width="440"
        height="320"
      >
        <path d={ARROW} pathLength="1" className={styles.draw} />
      </mask>

      <g className={styles.scene}>
        <g transform="rotate(-3 136 98)">
          <g className={styles.bubble}>
            <path
              d="M38 22 H234 a22 22 0 0 1 22 22 V150 a22 22 0 0 1 -22 22 H62 L30 190 L36 168 a22 22 0 0 1 -20 -22 V44 a22 22 0 0 1 22 -22 Z"
              className={styles.message}
            />
            <text x="36" y="48" className={styles.tag}>
              주문 문자
            </text>
            {LINES.map(({ key, rest, mark }, index) => (
              <g key={key}>
                <rect
                  x="34"
                  y={68 + index * 26}
                  width={mark}
                  height="12"
                  rx="2"
                  className={`${styles.mark} ${styles[`mark${index}`]}`}
                />
                <text x="36" y={76 + index * 26} className={styles.text}>
                  {key}
                  {rest}
                </text>
              </g>
            ))}
          </g>
        </g>

        <g mask={`url(#${mask})`}>
          <path d={ARROW} className={styles.dashes} />
        </g>
        <path d="M183 242 L196 243 L191 256" className={styles.head} />

        <g transform="rotate(4 313 215)">
          <g className={styles.invoice}>
            {/* 절취선 양옆이 둥글게 파인 종이 */}
            <path
              d="M216 122 H410 a10 10 0 0 1 10 10 V252 a9 9 0 0 0 0 18 V298 a10 10 0 0 1 -10 10 H216 a10 10 0 0 1 -10 -10 V270 a9 9 0 0 0 0 -18 V132 a10 10 0 0 1 10 -10 Z"
              className={styles.paper}
            />
            <text x="224" y="148" className={styles.title}>
              택배 송장
            </text>
            <path d="M224 160 H402" className={styles.rule} />
            {ROWS.map(({ label, value }, index) => (
              <g key={label}>
                <text x="224" y={181 + index * 21} className={styles.label}>
                  {label}
                </text>
                <text x="272" y={181 + index * 21} className={styles.value}>
                  {value}
                </text>
              </g>
            ))}
            <path d="M220 261 H406" className={styles.cut} />
            <g transform="translate(248 272)" className={styles.bars}>
              {BARS.map(([x, width]) => (
                <rect key={x} x={x} width={width} height="24" />
              ))}
            </g>
          </g>
        </g>

        <g transform="rotate(-10 392 112)">
          <g className={styles.stamp}>
            <circle cx="392" cy="112" r="31" />
            <circle cx="392" cy="112" r="25" />
            <path d="M380 112 L389 121 L405 103" />
          </g>
        </g>
      </g>
    </svg>
  );
}
