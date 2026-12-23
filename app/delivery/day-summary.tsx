import type { ReactNode } from "react";
import { OtherAmounts, type OtherItem } from "@/app/delivery/other-amounts";
import { kgLabel } from "@/lib/totals";

// 그날 한눈에 (S25, D23): 수확량·택배·납품·남은 양.
// 남은 양 = 수확량 − 택배 − 납품 − 그 밖의 양(후숙·직접 배송 등, D26). 수확량을 안 적었으면 계산하지 않고 "—"로 보여요.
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

  return (
    <section
      aria-label="그날 합계"
      className="flex flex-col gap-3 rounded-xl bg-surface px-4 py-3"
    >
      <div className="flex flex-col gap-1">
        <p className="text-small text-sub">수확</p>
        {harvestBox}
      </div>
      <div className="grid grid-cols-3 gap-4">
        <Figure name="택배" text={kgLabel(parcelGrams)} />
        <Figure name="로컬 매장" text={kgLabel(deliveryGrams)} />
        {/* 전날 딴 것을 보낸 날은 마이너스 대신 "더 나간 양"으로 보여 줘요. */}
        <Figure
          name={left !== null && left < 0 ? "더 나간 양" : "남은 양"}
          text={left === null ? "—" : kgLabel(Math.abs(left))}
        />
      </div>
      <OtherAmounts
        key={day}
        day={day}
        items={others}
        openDirect={openDirect}
      />
      {parcelUnknown > 0 && (
        <p className="text-small text-sub">택배 무게 일부는 빠져 있어요</p>
      )}
    </section>
  );
}

function Figure({ name, text }: { name: string; text: string }) {
  // kg 글자는 작게, 숫자만 크게
  const [, value, unit] = text.match(/^(-?[\d.,]+)(.*)$/) ?? ["", text, ""];
  return (
    <div>
      <p className="text-small text-sub">{name}</p>
      <p>
        <strong
          className={`text-number ${value === "—" ? "font-extralight" : "font-extrabold"}`}
        >
          {value}
        </strong>
        {unit}
      </p>
    </div>
  );
}
