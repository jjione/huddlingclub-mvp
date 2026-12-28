"use client";

import { useEffect } from "react";

const KEY = "stats-place";

// 다른 화면에 다녀와도 보던 위치와 펼쳐 둔 줄을 그대로 보여 줘요.
export function KeepPlace({ period }: { period: string }) {
  useEffect(() => {
    const rows = () =>
      Array.from(document.querySelectorAll<HTMLDetailsElement>("main details"));
    let frame = 0;
    try {
      const saved = JSON.parse(sessionStorage.getItem(KEY) ?? "null");
      if (saved?.period === period) {
        frame = requestAnimationFrame(() => {
          rows().forEach((row, index) => {
            row.open = saved.open.includes(index);
          });
          window.scrollTo(0, saved.y);
        });
      }
    } catch {
      // 읽지 못하면 맨 위에서 보여 줘요.
    }

    // 화면을 옮기는 링크를 누르는 순간의 자리를 기억해요.
    function keep(event: MouseEvent) {
      if (!(event.target as Element).closest("a")) return;
      try {
        sessionStorage.setItem(
          KEY,
          JSON.stringify({
            period,
            y: window.scrollY,
            open: rows().flatMap((row, index) => (row.open ? [index] : [])),
          }),
        );
      } catch {
        // 기억하지 못해도 쓰는 데는 문제없어요.
      }
    }
    document.addEventListener("click", keep, true);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("click", keep, true);
    };
  }, [period]);

  return null;
}
