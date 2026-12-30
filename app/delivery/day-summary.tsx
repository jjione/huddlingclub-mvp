import { Basket } from "@/app/berry";
import { HarvestBox } from "@/app/delivery/harvest-box";
import { StickyLeft } from "@/app/delivery/sticky-left";
import { OtherAmounts, type OtherItem } from "@/app/delivery/other-amounts";
import { SHORT_DIVIDER } from "@/app/ui";
import type { OtherKind } from "@/lib/delivery-setup";
import { kgLabel } from "@/lib/totals";

// 그날 한눈에 (S25, D23): 수확량·택배·납품·남은 양.
// 남은 양 = 수확량 − 택배 − 납품 − 그 밖의 양(후숙·직접 배송 등, D26). 수확량을 안 적었으면 계산하지 않고 "-"로 보여요.
export function DaySummary({
  harvestGrams,
  parcelGrams,
  parcelUnknown,
  deliveryGrams,
  returnedGrams = 0,
  day,
  others,
  openDirect = false,
  pick,
}: {
  harvestGrams: number | null;
  parcelGrams: number;
  parcelUnknown: number;
  deliveryGrams: number;
  // 이 날 가져다 놓은 것 중 나중에 회수한 무게
  returnedGrams?: number;
  day: string;
  others: OtherItem[];
  openDirect?: boolean;
  // 통계에서 눌러 온 종류
  pick?: OtherKind;
}) {
  const otherGrams = others.reduce((sum, item) => sum + item.grams, 0);
  const left =
    harvestGrams === null
      ? null
      : harvestGrams - parcelGrams - deliveryGrams - otherGrams;

  const short = left !== null && left < 0;

  // 위: "수확 30kg 중 / 11kg 남음" 한 문장, 가운데: 막대, 아래: 나간 양 세 칸.
  // 그림 칸은 크기를 고정해서, 그림이 바뀌어도 다른 것이 밀리지 않아요.
  return (
    <section
      aria-label="그날 합계"
      className="flex flex-col rounded-xl border border-line bg-background px-4 py-2"
    >
      {left !== null && (
        <StickyLeft text={kgLabel(Math.abs(left))} short={short} />
      )}
      {/* 수확량을 고치는 동안에는 바구니를 숨겨, "저장·취소"가 한 줄에 들어가게 해요. */}
      <div className="flex items-end justify-between gap-2 [&:has(form)>span]:hidden">
        <div className="flex min-w-0 flex-col">
          <HarvestBox key={day} day={day} grams={harvestGrams} short={short} />
          {/* 전날 딴 것을 보낸 날은 마이너스 대신 "초과"로 보여 줘요. */}
          {left !== null && (
            <p className={short ? "text-error" : "text-primary"}>
              <strong className="text-number leading-tight font-extrabold">
                {/* 숫자만 색을 주고 kg은 글자색 (더 보낸 날은 전부 빨간색) */}
                {kgLabel(Math.abs(left)).slice(0, -2)}
                <span
                  className={`text-strong font-semibold ${short ? "" : "text-foreground"}`}
                >
                  kg
                </span>
              </strong>{" "}
              <span
                className={`whitespace-nowrap text-strong font-bold ${short ? "" : "text-foreground"}`}
              >
                {short ? "초과" : "남음"}
              </span>
            </p>
          )}
        </div>
        <span className="flex mr-2 h-[4.5rem] w-[6.5rem] shrink-0 translate-y-0.5 items-center justify-center">
          <Basket grams={left} />
        </span>
      </div>
      {/* 수확한 것 중 남은 만큼만 색칠해요. 더 보낸 날은 전부 빨간색이에요.
          수확량을 안 적은 날은 막대를 두지 않고, 적으면 나타나요. */}
      {left === null || harvestGrams === null ? (
        <div className="h-2" />
      ) : (
        <div
          role="img"
          aria-label={
            short
              ? `수확량을 ${kgLabel(-left)} 초과했어요`
              : `수확 ${kgLabel(harvestGrams)} 중 ${kgLabel(left)} 남았어요`
          }
          className="my-2 h-1 overflow-hidden rounded-full bg-line-strong"
        >
          <div
            className={`h-full rounded-full transition-[width] duration-200 motion-reduce:transition-none ${short ? "bg-error" : "bg-primary"}`}
            style={{
              width: `${short ? 100 : harvestGrams ? (left / harvestGrams) * 100 : 0}%`,
            }}
          />
        </div>
      )}
      <div className="grid grid-cols-3 border-t border-line pt-2">
        <Minus name="택배" grams={parcelGrams} />
        <Minus name="로컬" grams={deliveryGrams} divided />
        <OtherAmounts
          key={`${day}.${pick ?? ""}`}
          day={day}
          items={others}
          openDirect={openDirect}
          pick={pick}
        />
      </div>
      {/* 남은 양은 가져간 그대로 계산하고, 통계의 출고량은 회수를 빼요. */}
      {returnedGrams > 0 && (
        <p className="pb-1 text-small text-sub">
          로컬 중 회수 {kgLabel(returnedGrams)}
        </p>
      )}
      {parcelUnknown > 0 && (
        <p className="pb-1 text-small text-sub">택배 무게 일부는 빠져 있어요</p>
      )}
    </section>
  );
}

function Minus({
  name,
  grams,
  divided = false,
}: {
  name: string;
  grams: number;
  divided?: boolean;
}) {
  return (
    <div
      className={`flex min-h-12 flex-col items-center justify-center gap-0.5 py-2 text-center ${divided ? SHORT_DIVIDER : ""}`}
    >
      <span className="text-small text-sub">{name}</span>
      {/* 0kg은 흐리게 해서, 실제로 나간 곳이 눈에 띄게 해요. */}
      <span className={grams === 0 ? "text-sub" : "font-semibold"}>
        {kgLabel(grams)}
      </span>
    </div>
  );
}
