import type { ReactNode } from "react";
import { OtherAmounts, type OtherItem } from "@/app/delivery/other-amounts";
import { kgLabel } from "@/lib/totals";

// 그날 한눈에 (S25, D23): 수확량·택배·납품·남은 양.
// 남은 양 = 수확량 − 택배 − 납품 − 그 밖의 양(후숙·직접 배송 등, D26). 수확량을 안 적었으면 계산하지 않고 "-"로 보여요.
export function DaySummary({
  harvestGrams,
  parcelGrams,
  parcelUnknown,
  deliveryGrams,
  day,
  others,
  harvestBox,
  openDirect = false,
}: {
  harvestGrams: number | null;
  parcelGrams: number;
  parcelUnknown: number;
  deliveryGrams: number;
  day: string;
  others: OtherItem[];
  harvestBox: ReactNode;
  openDirect?: boolean;
}) {
  const otherGrams = others.reduce((sum, item) => sum + item.grams, 0);
  const left =
    harvestGrams === null
      ? null
      : harvestGrams - parcelGrams - deliveryGrams - otherGrams;

  const short = left !== null && left < 0;

  // 위에서 아래로 빼는 영수증 모양이라, 남은 양이 어떻게 나왔는지 보여요.
  return (
    <section
      aria-label="그날 합계"
      className="flex flex-col rounded-xl bg-surface px-4 py-2"
    >
      <div data-coach="harvest">{harvestBox}</div>
      <div className="border-y border-line py-1">
        <Minus name="택배" grams={parcelGrams} />
        <Minus name="로컬 매장" grams={deliveryGrams} />
        <OtherAmounts
          key={day}
          day={day}
          items={others}
          openDirect={openDirect}
        />
      </div>
      {/* 전날 딴 것을 보낸 날은 마이너스 대신 "수확보다 더 보냄"으로 보여 줘요. */}
      <div className="flex min-h-12 items-center justify-between gap-2">
        <span className="font-semibold">
          {short ? "수확보다 더 보냄" : "남은 양"}
        </span>
        {left === null ? (
          <span className="text-sub">-</span>
        ) : (
          <strong className="text-strong font-bold">
            {kgLabel(Math.abs(left))}
          </strong>
        )}
      </div>
      {parcelUnknown > 0 && (
        <p className="pb-1 text-small text-sub">택배 무게 일부는 빠져 있어요</p>
      )}
    </section>
  );
}

function Minus({ name, grams }: { name: string; grams: number }) {
  return (
    <div className="flex min-h-8 items-center justify-between gap-2">
      <span className="text-sub">{name}</span>
      <span>{kgLabel(grams)}</span>
    </div>
  );
}
