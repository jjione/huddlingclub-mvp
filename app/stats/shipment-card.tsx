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
  const active = hover ?? picked;
  const max = Math.max(...bars.map((item) => item.data.total), 0);
  // 아무것도 안 골랐을 때는 가장 많이 나간 막대(같으면 최근 것)에만 숫자를 적어,
  // 막대를 누를 수 있다는 것을 알려요. 고른 것은 아니라서 아래 버튼은 없어요.
  const top =
    max > 0 ? bars.map((item) => item.data.total).lastIndexOf(max) : null;
  const marked = active ?? top;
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
    <>
      <section ref={card} aria-label="출고량" className={GROUP}>
        <GroupTitle name="출고량" value={kgLabel(all.total)} />

        {bars.length > 0 && (
          <div className="border-t border-line pt-3">
            <div
              className="flex h-42 touch-pan-y gap-1"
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
                  {/* 위 여백은 가장 높은 막대에 붙는 숫자 자리예요. */}
                  <span className="flex w-full flex-1 items-end justify-center border-b border-line pt-6">
                    {!item.future && (
                      <span
                        className={`relative w-full max-w-7 rounded-t-md ${
                          marked === index
                            ? "bg-primary"
                            : item.data.total === 0
                              ? "bg-line-strong"
                              : "bg-primary/40"
                        }`}
                        style={{
                          height:
                            item.data.total > 0
                              ? `${Math.max(4, (item.data.total / max) * 100)}%`
                              : 2,
                        }}
                      >
                        {/* 고르거나 지나간 막대(처음에는 가장 높은 막대)의 무게만 그 막대 바로 위에 적어요.
                            카드의 숫자는 그대로예요. */}
                        {marked === index && (
                          <span className="absolute bottom-full left-1/2 -translate-x-1/2 pb-1 text-small font-bold whitespace-nowrap text-primary">
                            {kgLabel(item.data.total)}
                          </span>
                        )}
                      </span>
                    )}
                  </span>
                  <span
                    className={`flex h-7 items-center text-badge whitespace-nowrap ${
                      marked === index && (active !== null || !sparse)
                        ? "font-bold text-foreground"
                        : item.future
                          ? "text-disabled-text"
                          : "text-sub"
                    } ${
                      sparse &&
                      (active === null
                        ? index !== 0 && index !== bars.length - 1
                        : index !== active)
                        ? "invisible"
                        : ""
                    }`}
                  >
                    {item.axis}
                  </span>
                </button>
              ))}
            </div>

            {bar && (
              <Link
                href={bar.href}
                className="my-1 flex min-h-12 items-center justify-center rounded-lg bg-primary-soft text-small font-semibold text-on-primary-soft"
              >
                {OPEN_NAME[bar.unit]}
              </Link>
            )}
          </div>
        )}

        <ul aria-label="출고량 내역" className="flex flex-col pl-2">
          {/* 그 기간에 없는 항목은 0으로 보여 주지 않고 줄을 빼요. */}
          {all.parcelCount > 0 && (
            <Row
              icon="box"
              name="택배"
              value={
                <>
                  <span className="mr-2 text-small text-sub">
                    {all.parcelCount}건
                  </span>
                  {kgLabel(all.parcelGrams)}
                </>
              }
              lines={all.parcelLines}
            />
          )}
          {all.deliveryLines.length > 0 && (
            <Row
              icon="store"
              name="로컬 매장"
              value={kgLabel(all.deliveryGrams)}
              lines={all.deliveryLines}
            />
          )}
          {all.directCount > 0 && (
            <Row
              icon="direct"
              name="직접 배송"
              value={kgLabel(all.directGrams)}
              lines={all.directLines}
            />
          )}
        </ul>
      </section>

      {/* 기타(후숙·기타)는 출고량 합계에 안 들어가서 카드를 따로 둬요. */}
      {all.otherGrams > 0 && (
        <section aria-label="기타" className={`${GROUP} text-sub`}>
          <ul className="flex flex-col pl-2">
            <Row
              bare
              icon="other"
              name="기타"
              value={kgLabel(all.otherGrams)}
              lines={all.otherLines}
            />
          </ul>
        </section>
      )}
    </>
  );
}
