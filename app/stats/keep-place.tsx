"use client";

import { useEffect } from "react";

const KEY = "stats-place";
// 아래 탭으로 다녀올 때 보던 자리를 지켜 주는 시간
const STAY = 3 * 60 * 1000;

// "통계로 돌아가기"를 누르면, 시간이 지났어도 보던 자리를 보여 주라고 적어 둬요.
export function markReturn() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? "null");
    if (saved) {
      sessionStorage.setItem(
        KEY,
        JSON.stringify({ ...saved, returning: true }),
      );
    }
  } catch {
    // 적지 못해도 쓰는 데는 문제없어요.
  }
}

// 잠깐 다른 화면에 다녀오면 보던 위치와 펼쳐 둔 줄을 그대로 보여 주고,
// 오래 있다가 탭으로 돌아오면 모두 접고 맨 위에서 보여 줘요.
export function KeepPlace({ period }: { period: string }) {
  useEffect(() => {
    const rows = () =>
      Array.from(document.querySelectorAll<HTMLDetailsElement>("main details"));
    let frame = 0;
    try {
      const saved = JSON.parse(sessionStorage.getItem(KEY) ?? "null");
      if (saved?.period === period) {
        frame = requestAnimationFrame(() => {
          const stay = saved.returning || Date.now() - saved.at < STAY;
          // 숨어 있던 화면은 펼친 채로 남아서, 초기화할 때는 직접 접어요.
          rows().forEach((row, index) => {
            row.open = stay && saved.open.includes(index);
          });
          window.scrollTo(0, stay ? saved.y : 0);
          // "돌아가기" 표시는 한 번만 써요.
          if (saved.returning) {
            sessionStorage.setItem(
              KEY,
              JSON.stringify({ ...saved, returning: false }),
            );
          }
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
            at: Date.now(),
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
