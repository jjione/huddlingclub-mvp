import { LoadFailed } from "@/app/history/states";
import { monthOf } from "@/lib/days";
import { readAll } from "@/lib/read-all";
import { createClient } from "@/lib/supabase/server";
import { kgLabel, sumWeights } from "@/lib/totals";

// 고른 날이 속한 달의 합계 (S27, D24): 수확·택배·납품(kg)과 납품 매장별 kg.
// 읽어서 더하기만 해요. 금액은 넣지 않아요 (D18).
export async function MonthSummary({ day }: { day: string }) {
  const supabase = await createClient();
  const { first, until, label } = monthOf(day);

  // DB의 권한 규칙 때문에 로그인한 사람의 기록만 돌아와요.
  const [harvests, deliveries, parcels] = await Promise.all([
    readAll<{ grams: number }>((from, to) =>
      supabase
        .from("harvests")
        .select("grams")
        .gte("harvest_date", first)
        .lt("harvest_date", until)
        .order("id")
        .range(from, to),
    ),
    readAll<{ store_name: string; pack_grams: number; pack_count: number }>(
      (from, to) =>
        supabase
          .from("deliveries")
          .select("store_name, pack_grams, pack_count")
          .gte("delivery_date", first)
          .lt("delivery_date", until)
          .order("id")
          .range(from, to),
    ),
    readAll<{ weight: string | null }>((from, to) =>
      supabase
        .from("sent_orders")
        .select("weight")
        .gte("sent_at", `${first}T00:00:00+09:00`)
        .lt("sent_at", `${until}T00:00:00+09:00`)
        .order("id")
        .range(from, to),
    ),
  ]);

  if (!harvests || !deliveries || !parcels) {
    return (
      <LoadFailed
        message={`${label} 합계를 불러오지 못했어요.`}
        href={`/delivery?date=${day}`}
      />
    );
  }

  if (!harvests.length && !deliveries.length && !parcels.length) {
    return (
      <p className="py-3 text-center text-small text-sub">
        {label}에 적은 기록이 없어요.
      </p>
    );
  }

  const harvestGrams = harvests.reduce((sum, row) => sum + row.grams, 0);
  const parcel = sumWeights(parcels.map((row) => row.weight));

  // 매장별 납품 g = 팩 무게 × 팩 수의 합
  const byStore = new Map<string, number>();
  for (const row of deliveries) {
    byStore.set(
      row.store_name,
      (byStore.get(row.store_name) ?? 0) + row.pack_grams * row.pack_count,
    );
  }
  const stores = [...byStore].sort((a, b) => b[1] - a[1]);
  const deliveryGrams = stores.reduce((sum, [, grams]) => sum + grams, 0);

  return (
    <section
      aria-label={`${label} 합계`}
      className="flex flex-col gap-3 rounded-xl bg-surface px-4 py-3"
    >
      <h2 className="text-small text-sub">{label} 합계</h2>
      <div className="grid grid-cols-3 gap-4">
        <Figure name="수확" text={kgLabel(harvestGrams)} />
        <Figure name="택배" text={kgLabel(parcel.grams)} />
        <Figure name="납품" text={kgLabel(deliveryGrams)} />
      </div>
      {parcel.unknown > 0 && (
        <p className="text-small text-sub">택배 무게 일부는 빠져 있어요</p>
      )}
      {stores.length > 0 && (
        <ul className="flex flex-col gap-1 border-t border-line pt-2">
          {stores.map(([name, grams]) => (
            <li key={name} className="flex justify-between">
              <span>{name}</span>
              <span>{kgLabel(grams)}</span>
            </li>
          ))}
        </ul>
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
        <strong className="text-number font-extrabold">{value}</strong>
        {unit}
      </p>
    </div>
  );
}
