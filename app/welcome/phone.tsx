"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import styles from "./mockup.module.css";

// 화면 그림(390px 폭)을 아이폰 테두리 안에 작게 넣고, 아래 1/3은 잘라서 위쪽만 보여 줘요.
export const SCREEN_WIDTH = 390;
export const SCREEN_HEIGHT = 610;
const SCALE = 248 / SCREEN_WIDTH;

export function Phone({
  children,
  cycle,
}: {
  children: ReactNode;
  // 한 바퀴 시간. 동작이 많은 장면만 조금 길게 줘요.
  cycle?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);

  // 화면에 보일 때만 움직여요.
  useEffect(() => {
    const node = box.current;
    if (!node) return;
    const watcher = new IntersectionObserver(
      ([entry]) => setPlaying(entry.isIntersecting),
      { threshold: 0.4 },
    );
    watcher.observe(node);
    return () => watcher.disconnect();
  }, []);

  return (
    // 이 그림은 설명하는 글이 따로 있어서 화면 읽기 프로그램이 읽지 않아요.
    <div
      ref={box}
      aria-hidden="true"
      data-playing={playing}
      style={cycle ? ({ "--cycle": cycle } as React.CSSProperties) : undefined}
      className={`${styles.stage} h-[391px] w-[254px] select-none overflow-hidden`}
    >
      <div className="h-[560px] w-[254px] rounded-[32px] bg-foreground p-[3px]">
        <div className="relative h-[554px] w-[248px] overflow-hidden rounded-[29px] bg-background">
          <div
            className="relative origin-top-left"
            style={{
              width: SCREEN_WIDTH,
              height: SCREEN_HEIGHT,
              transform: `scale(${SCALE})`,
            }}
          >
            {children}
          </div>
          <div className="absolute left-1/2 top-2.5 h-[18px] w-16 -translate-x-1/2 rounded-full bg-foreground" />
        </div>
      </div>
    </div>
  );
}
