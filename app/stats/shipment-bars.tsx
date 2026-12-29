"use client";

import { useState } from "react";
import { shiftDay } from "@/lib/days";
import { kgLabel } from "@/lib/totals";

// "2026-12-03" → "12/3"
const short = (day: string) =>
  `${Number(day.slice(5, 7))}/${Number(day.slice(8, 10))}`;

// 기간이 한 달보다 길면 막대가 너무 가늘어져서 7일씩 묶어요. 마지막 묶음이 끝날에 맞아요.
function buckets(first: string, last: string, days: Record<string, number>) {
  const all: string[] = [];
  for (let day = first; day <= last; day = shiftDay(day, 1)) all.push(day);
  const size = all.length > 31 ? 7 : 1;
  const list: { label: string; grams: number }[] = [];
  for (let end = all.length; end > 0; end -= size) {
    const part = all.slice(Math.max(0, end - size), end);
    list.unshift({
      label:
        part.length > 1
          ? `${short(part[0])}~${short(part[part.length - 1])}`
          : short(part[0]),
      grams: part.reduce((sum, day) => sum + (days[day] ?? 0), 0),
    });
  }
  return { list, weekly: size > 1 };
}

// 날짜별(긴 기간은 주별) 출고량. 막대 하나가 하루(한 주)예요.
export function ShipmentBars({
  first,
  last,
  days,
}: {
  first: string;
  last: string;
  // 날짜 → 그램
  days: Record<string, number>;
}) {
  const { list, weekly } = buckets(first, last, days);
  const [picked, setPicked] = useState<number | null>(null);
  const max = Math.max(...list.map((item) => item.grams), 0);
  // 기록이 하루이틀뿐이면 빈 상자처럼 보여서, 3일 이상일 때만 그려요.
  const recorded = Object.values(days).filter((grams) => grams > 0).length;
  if (recorded < 3) return null;
  const best = list.findIndex((item) => item.grams === max);
  const shown = list[picked ?? best] ?? list[best];

  // 막대가 가늘어서, 손가락이 있는 자리의 막대를 골라요.
  function pick(event: React.PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const at = Math.floor(
      ((event.clientX - box.left) / box.width) * list.length,
    );
    setPicked(Math.min(list.length - 1, Math.max(0, at)));
  }

  return (
    <figure className="flex flex-col gap-1 border-t border-line py-2">
      <figcaption
        aria-live="polite"
        className="flex justify-between gap-2 pb-3 text-small text-sub"
      >
        <span>
          {picked === null
            ? `가장 많은 ${weekly ? "주" : "날"}`
            : weekly
              ? "주별"
              : "날짜별"}
        </span>
        <span className="text-foreground">
          {shown.label} · {kgLabel(shown.grams)}
        </span>
      </figcaption>
      <div
        aria-hidden="true"
        onPointerDown={pick}
        onPointerMove={(event) => {
          if (event.pointerType === "mouse" || event.buttons > 0) pick(event);
        }}
        className="flex h-12 cursor-pointer touch-pan-y items-end gap-0.5 border-b border-line-strong"
      >
        {list.map((item, index) => (
          <span key={item.label} className="flex h-full flex-1 items-end">
            <span
              className={`mx-auto w-full max-w-6 rounded-t ${picked === null || picked === index ? "bg-primary" : "bg-primary/40"}`}
              style={{
                height:
                  item.grams > 0
                    ? `${Math.max(3, (item.grams / max) * 100)}%`
                    : 0,
              }}
            />
          </span>
        ))}
      </div>
      <div
        aria-hidden="true"
        className="flex justify-between text-badge text-sub"
      >
        <span>{short(first)}</span>
        <span>{short(last)}</span>
      </div>
      {/* 화면을 읽어 주는 기능에는 막대 대신 목록으로 알려 줘요. */}
      <ul className="sr-only">
        {list
          .filter((item) => item.grams > 0)
          .map((item) => (
            <li key={item.label}>
              {item.label} {kgLabel(item.grams)}
            </li>
          ))}
      </ul>
    </figure>
  );
}
