"use server";

import { dayInKorea, monthOf } from "@/lib/days";
import { readAll } from "@/lib/read-all";
import { createClient } from "@/lib/supabase/server";

// 기간 달력에 점을 찍을 날: 택배·로컬 매장·직접 배송을 적은 날이에요.
// 날짜만 돌려주고 아무것도 바꾸지 않아요. 읽지 못하면 null이에요.
export async function recordDays(month: string): Promise<string[] | null> {
  if (typeof month !== "string" || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    return null;
  }
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) return null;
  const { first, until } = monthOf(`${month}-01`);

  const [orders, deliveries, direct] = await Promise.all([
    readAll<{ sent_at: string }>((from, to) =>
      supabase
        .from("sent_orders")
        .select("sent_at")
        .gte("sent_at", `${first}T00:00:00+09:00`)
        .lt("sent_at", `${until}T00:00:00+09:00`)
        .order("id")
        .range(from, to),
    ),
    readAll<{ delivery_date: string }>((from, to) =>
      supabase
        .from("deliveries")
        .select("delivery_date")
        .gt("pack_count", 0)
        .gte("delivery_date", first)
        .lt("delivery_date", until)
        .order("id")
        .range(from, to),
    ),
    readAll<{ amount_date: string }>((from, to) =>
      supabase
        .from("other_amounts")
        .select("amount_date")
        .eq("kind", "직접 배송")
        .gte("amount_date", first)
        .lt("amount_date", until)
        .order("id")
        .range(from, to),
    ),
  ]);
  if (!orders || !deliveries || !direct) return null;

  return [
    ...new Set([
      ...orders.map((row) => dayInKorea(row.sent_at)),
      ...deliveries.map((row) => row.delivery_date),
      ...direct.map((row) => row.amount_date),
    ]),
  ];
}
