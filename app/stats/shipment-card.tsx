"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { GROUP, GroupTitle, Row, type Line } from "@/app/stats/rows";
import { kgLabel } from "@/lib/totals";

// 한 구간(전체 기간 또는 막대 하나)의 출고량
export type Shipment = {
  total: number;
  parcelCount: number;
  parcelGrams: number;
  parcelLines: Line[];
  deliveryGrams: number;
  // 로컬 매장 출고량에서 뺀 회수 무게
  returnedGrams: number;
  deliveryLines: Line[];
  directCount: number;
  directGrams: number;
  directLines: Line[];
  otherGrams: number;
  otherLines: Line[];
};

export type Bar = {
  unit: "day" | "week" | "month";
  axis: string;
  title: string;
  // 하루 막대의 "12/23 (수)"
  date: string | null;
  // 이 구간만 따로 보는 주소
  href: string;
  future: boolean;
  data: Shipment;
};

const OPEN_NAME = {
  day: "이 날 보기",
  week: "일별로 보기",
  month: "이 달 보기",
};

// 제목에 넣는 짧은 이름: "4주", "12/23 (수)", "12월"
function shortTitle(bar: Bar) {
  if (bar.unit === "month") return `${bar.axis}월`;
  return bar.date ?? bar.axis;
}

export function ShipmentCard({ all, bars }: { all: Shipment; bars: Bar[] }) {
  const [picked, setPicked] = useState<number | null>(null);
  // 마우스로 지나가거나 손가락으로 훑는 동안 잠깐 강조할 막대
  const [hover, setHover] = useState<number | null>(null);
  const down = useRef<number | null>(null);
  const card = useRef<HTMLElement>(null);

  // 다른 곳을 누르면 전체 기간으로 돌아가요. 카드 안의 막대·펼치는 줄·링크는 빼요.
  useEffect(() => {
    if (picked === null) return;
    // click 대신 pointerup: 아이폰에서도 빈 곳이 눌리고, 화면을 밀 때는 안 불려요.
    function away(event: PointerEvent) {
      const target = event.target as Element;
      const own =
        card.current?.contains(target) && target.closest("button, a, details");
      if (!own) setPicked(null);
    }
    document.addEventListener("pointerup", away);
    return () => document.removeEventListener("pointerup", away);
  }, [picked]);
  const bar = picked === null ? null : bars[picked];
  const data = bar ? bar.data : all;
  const active = hover ?? picked;
  const shown = active === null ? null : bars[active];
  const max = Math.max(...bars.map((item) => item.data.total), 0);
  // 막대가 많으면 이름은 처음과 끝만 적어요.
  const sparse = bars.length > 8 && bars[0].unit !== "month";

  // 손가락이 있는 자리의 막대 (아직 안 온 날은 빼요)
  function indexAt(event: React.PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const at = Math.floor(
      ((event.clientX - box.left) / box.width) * bars.length,
    );
    const index = Math.min(bars.length - 1, Math.max(0, at));
    return bars[index].future ? null : index;
  }

  return (
    <section ref={card} aria-label="출고량" className={GROUP}>
      {/* 막대를 고르거나 지나가면 제목이 그 구간으로 바뀌어요. */}
      <div aria-live="polite" className={shown ? "text-primary" : ""}>
        <GroupTitle
          name={shown ? `${shortTitle(shown)} 출고량` : "출고량"}
          value={kgLabel((shown ?? { data: all }).data.total)}
        />
      </div>

      {bars.length > 0 && (
        <div className="border-t border-line pt-3">
          <div
            className="flex h-36 touch-pan-y gap-1"
            onPointerDown={(event) => {
              down.current = indexAt(event);
            }}
            onPointerMove={(event) => {
              if (event.pointerType === "mouse" || event.buttons > 0) {
                setHover(indexAt(event));
              }
            }}
            onPointerUp={(event) => {
              if (event.pointerType === "mouse") return;
              // 훑다가 다른 막대에서 떼면 그 막대를 골라요. 제자리면 누르기로 처리돼요.
              const index = indexAt(event);
              if (index !== null && index !== down.current) setPicked(index);
              setHover(null);
            }}
            onPointerCancel={() => setHover(null)}
            onPointerLeave={() => setHover(null)}
          >
            {bars.map((item, index) => (
              <button
                key={index}
                type="button"
                disabled={item.future}
                aria-pressed={picked === index}
                aria-label={`${item.title} ${item.future ? "아직 오지 않음" : kgLabel(item.data.total)}`}
                onClick={() => setPicked(picked === index ? null : index)}
                className="flex min-w-0 flex-1 cursor-pointer flex-col items-center disabled:cursor-default"
              >
                <span className="flex w-full flex-1 items-end justify-center border-b border-line">
                  {!item.future && (
                    <span
                      className={`w-full max-w-7 rounded-t-md ${
                        active === index
                          ? "bg-primary"
                          : item.data.total === 0
                            ? "bg-line-strong"
                            : "bg-primary/40"
                      }`}
                      style={{
                        height:
                          item.data.total > 0
                            ? `${Math.max(4, (item.data.total / max) * 100)}%`
                            : 3,
                      }}
                    />
                  )}
                </span>
                <span
                  className={`flex h-7 items-center text-badge whitespace-nowrap ${
                    active === index
                      ? "font-bold text-foreground"
                      : item.future
                        ? "text-disabled-text"
                        : "text-sub"
                  } ${sparse && index !== 0 && index !== bars.length - 1 ? "invisible" : ""}`}
                >
                  {item.axis}
                </span>
              </button>
            ))}
          </div>

          {bar && (
            <Link
              href={bar.href}
              className="my-1 flex min-h-11 items-center justify-center rounded-lg bg-primary-soft text-small font-semibold text-on-primary-soft"
            >
              {OPEN_NAME[bar.unit]}
            </Link>
          )}
        </div>
      )}

      {bar && data.total === 0 && data.otherGrams === 0 && (
        <p className="border-t border-line py-3 text-sub">
          이 구간에는 출고 기록이 없어요.
        </p>
      )}

      {/* 구간이 바뀌면 펼쳐 둔 줄도 새로 그려요. */}
      <div key={picked ?? "all"}>
        <ul aria-label="출고량 내역" className="flex flex-col pl-2">
          {/* 그 기간에 없는 항목은 0으로 보여 주지 않고 줄을 빼요. */}
          {data.parcelCount > 0 && (
            <Row
              icon="box"
              name="택배"
              value={
                <>
                  <span className="mr-2 text-small text-sub">
                    {data.parcelCount}건
                  </span>
                  {kgLabel(data.parcelGrams)}
                </>
              }
              lines={data.parcelLines}
            />
          )}
          {data.deliveryLines.length > 0 && (
            <Row
              icon="store"
              name="로컬 매장"
              value={kgLabel(data.deliveryGrams)}
              lines={data.deliveryLines}
            />
          )}
          {data.directCount > 0 && (
            <Row
              icon="direct"
              name="직접 배송"
              value={kgLabel(data.directGrams)}
              lines={data.directLines}
            />
          )}
        </ul>
        {/* 선 아래는 합계에 안 들어가는 양이에요: 따로 쓴 "기타"와 돌아온 "회수". */}
        {(data.otherGrams > 0 || data.returnedGrams > 0) && (
          <ul
            aria-label="합계에 안 들어가는 양"
            className="flex flex-col border-t border-line-strong pl-2 text-sub"
          >
            {data.otherGrams > 0 && (
              <Row
                bare
                icon="other"
                name="기타"
                value={kgLabel(data.otherGrams)}
                lines={data.otherLines}
              />
            )}
            {data.returnedGrams > 0 && (
              <Row
                bare
                icon="back"
                name="회수"
                value={kgLabel(data.returnedGrams)}
                lines={[]}
              />
            )}
          </ul>
        )}
      </div>
    </section>
  );
}
