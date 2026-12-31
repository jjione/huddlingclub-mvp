import { Icon } from "@/app/icons";
import { LoadFailed } from "@/app/history/states";
import { cutOf, returnedBetween, type Adjustment } from "@/lib/adjustments";
import { monthOf, shiftDay } from "@/lib/days";
import { OTHER_KINDS, wonLabel } from "@/lib/delivery-setup";
import { readAll } from "@/lib/read-all";
import { createClient } from "@/lib/supabase/server";
import { kgLabel } from "@/lib/totals";

// 고른 날이 속한 달의 합계 (S27, D24): 수확·납품(kg)과 납품 매장별 kg·금액.
// 납품 탭이라서 택배는 넣지 않아요. 읽어서 더하기만 해요.
export async function MonthSummary({ day }: { day: string }) {
  const supabase = await createClient();
  const { first, until, label } = monthOf(day);

  // DB의 권한 규칙 때문에 로그인한 사람의 기록만 돌아와요.
  const [harvests, deliveries, others, adjusted, priced] = await Promise.all([
    readAll<{ grams: number }>((from, to) =>
      supabase
        .from("harvests")
        .select("grams")
        .gte("harvest_date", first)
        .lt("harvest_date", until)
        .order("id")
        .range(from, to),
    ),
    readAll<{
      store_name: string;
      pack_grams: number;
      pack_count: number;
      pack_price: number | null;
    }>((from, to) =>
      supabase
        .from("deliveries")
        .select("store_name, pack_grams, pack_count, pack_price")
        .gte("delivery_date", first)
        .lt("delivery_date", until)
        .order("id")
        .range(from, to),
    ),
    // 후숙·직접 배송 등 그 밖의 양 (S28)
    readAll<{ kind: string; grams: number }>((from, to) =>
      supabase
        .from("other_amounts")
        .select("kind, grams")
        .gte("amount_date", first)
        .lt("amount_date", until)
        .order("id")
        .range(from, to),
    ),
    // 그 달의 회수·할인 (D31)
    readAll<Adjustment>((from, to) =>
      supabase
        .from("delivery_adjustments")
        .select(
          "adjust_date, store_name, pack_grams, discard_count, discount_count, discount_price",
        )
        .gte("adjust_date", first)
        // 이 달에 놓은 것을 다음 달 초에 회수했을 수 있어요.
        .lt("adjust_date", shiftDay(until, 14))
        .order("id")
        .range(from, to),
    ),
    // 원래 가격과 놓은 날을 찾으려고 앞뒤 2주의 납품까지 읽어요.
    readAll<Parameters<typeof returnedBetween>[0][number]>((from, to) =>
      supabase
        .from("deliveries")
        .select("delivery_date, store_name, pack_grams, pack_count, pack_price")
        .gte("delivery_date", shiftDay(first, -14))
        .lt("delivery_date", shiftDay(until, 14))
        .order("id")
        .range(from, to),
    ),
  ]);

  if (!harvests || !deliveries || !others || !adjusted || !priced) {
    return (
      <LoadFailed
        message={`${label} 합계를 불러오지 못했어요.`}
        href={`/delivery?date=${day}`}
      />
    );
  }

  if (
    !harvests.length &&
    !deliveries.length &&
    !others.length &&
    !adjusted.some((row) => row.adjust_date < until)
  ) {
    return (
      <p className="py-3 text-center text-small text-sub">
        {label}에 적은 기록이 없어요.
      </p>
    );
  }

  const harvestGrams = harvests.reduce((sum, row) => sum + row.grams, 0);

  // 매장별 납품 g = 팩 무게 × 팩 수의 합
  const byStore = new Map<string, number>();
  for (const row of deliveries) {
    byStore.set(
      row.store_name,
      (byStore.get(row.store_name) ?? 0) + row.pack_grams * row.pack_count,
    );
  }
  // 매장별 금액 = 팩 수 × 팩 하나 가격 (가격을 적은 칸만, S29)
  const moneyByStore = new Map<string, number>();
  for (const row of deliveries) {
    if (row.pack_price === null) continue;
    moneyByStore.set(
      row.store_name,
      (moneyByStore.get(row.store_name) ?? 0) + row.pack_price * row.pack_count,
    );
  }
  // 회수·할인한 만큼 빼서 카드·통계와 같은 금액을 보여요.
  for (const row of adjusted.filter((item) => item.adjust_date < until)) {
    const { lost, off } = cutOf(priced, row);
    moneyByStore.set(
      row.store_name,
      (moneyByStore.get(row.store_name) ?? 0) - lost - off,
    );
    if (!byStore.has(row.store_name)) byStore.set(row.store_name, 0);
  }
  // 통계의 출고량과 같이, 회수한 무게는 가져다 놓았던 날에서 빼요.
  const returns = returnedBetween(priced, adjusted, first, until);
  for (const row of returns) {
    byStore.set(
      row.store_name,
      (byStore.get(row.store_name) ?? 0) - row.pack_grams * row.count,
    );
  }
  for (const [name, grams] of byStore) byStore.set(name, Math.max(0, grams));
  const returnedGrams = returns.reduce(
    (sum, row) => sum + row.pack_grams * row.count,
    0,
  );
  // 회수를 빼기 전, 가져다 놓은 양
  const placedGrams = deliveries.reduce(
    (sum, row) => sum + row.pack_grams * row.pack_count,
    0,
  );
  const moneyTotal = [...moneyByStore.values()].reduce((sum, n) => sum + n, 0);
  const stores = [...byStore].sort((a, b) => b[1] - a[1]);
  // 종류별 합계 (정해진 순서대로, 적은 것만)
  const byKind = OTHER_KINDS.map((kind) => ({
    kind,
    grams: others
      .filter((row) => row.kind === kind)
      .reduce((sum, row) => sum + row.grams, 0),
  })).filter((item) => item.grams > 0);
  const deliveryGrams = stores.reduce((sum, [, grams]) => sum + grams, 0);

  // 접어 두면 제목과 수확·납품 합계 한 줄만 보여요. 눌러서 펼치면 기타와 매장별이 나와요.
  const hasDetails = byKind.length > 0 || stores.length > 0;
  return (
    <details
      aria-label={`${label} 전체 합계`}
      className="group rounded-xl border border-line bg-background px-4 py-3"
    >
      <summary
        className={`flex list-none flex-col gap-1 [&::-webkit-details-marker]:hidden ${
          hasDetails ? "cursor-pointer" : ""
        }`}
      >
        {/* 통계 카드처럼 제목 아래에 이름은 왼쪽, 숫자는 오른쪽 */}
        <span className="flex items-center justify-between gap-2">
          <span className="text-strong font-bold">{label} 전체 합계</span>
          {hasDetails && (
            <span
              aria-hidden="true"
              className="text-sub transition-transform group-open:rotate-180"
            >
              <Icon name="down" />
            </span>
          )}
        </span>
        <Figure name="수확" text={kgLabel(harvestGrams)} />
        <Figure name="로컬 매장" text={kgLabel(deliveryGrams)} />
        {/* 로컬 매장 양이 어떻게 나왔는지: 납품 − 회수. 통계의 매장별 내역과 같은 모양이에요. */}
        {returnedGrams > 0 && (
          <span className="flex flex-col pl-3 text-small text-sub">
            <span className="flex items-center justify-between gap-2">
              <span>납품</span>
              <span>{kgLabel(placedGrams)}</span>
            </span>
            <span className="flex items-center justify-between gap-2">
              <span>회수</span>
              <span>−{kgLabel(returnedGrams)}</span>
            </span>
          </span>
        )}
      </summary>
      {byKind.length > 0 && (
        <ul
          aria-label="기타"
          className="mt-3 flex flex-col gap-1 border-t border-line pt-2"
        >
          <li className="text-small text-sub">기타</li>
          {byKind.map((item) => (
            <li key={item.kind} className="flex justify-between text-small">
              <span>{item.kind}</span>
              <span>{kgLabel(item.grams)}</span>
            </li>
          ))}
        </ul>
      )}
      {stores.length > 0 && (
        <ul className="mt-3 flex flex-col gap-1 border-t border-line pt-2">
          <li className="text-small text-sub">로컬 매장별</li>
          {stores.map(([name, grams]) => (
            <li
              key={name}
              className="flex justify-between text-small font-semibold"
            >
              <span>{name}</span>
              <span>
                {kgLabel(grams)}
                {(moneyByStore.get(name) ?? 0) !== 0 &&
                  ` · ${wonLabel(moneyByStore.get(name) ?? 0)}`}
              </span>
            </li>
          ))}
          {moneyTotal !== 0 && (
            <li className="flex justify-between border-t border-line pt-2 font-semibold">
              <span>로컬 매장 금액</span>
              <span>{wonLabel(moneyTotal)}</span>
            </li>
          )}
        </ul>
      )}
    </details>
  );
}

function Figure({ name, text }: { name: string; text: string }) {
  return (
    <span className="flex items-center justify-between gap-2">
      <span>{name}</span>
      <span>{text}</span>
    </span>
  );
}
