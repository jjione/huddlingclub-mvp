import type { createClient } from "@/lib/supabase/server";

// 보낸 기록·매장·수확이 모두 없는 새 계정인지. 연습을 저절로 보여 줄지 정해요.
// 읽지 못하면 새 계정으로 보지 않아요.
export async function isNewUser(
  supabase: Awaited<ReturnType<typeof createClient>>,
) {
  const found = await Promise.all(
    (["sent_orders", "stores", "harvests"] as const).map((table) =>
      supabase.from(table).select("*", { head: true, count: "exact" }),
    ),
  );
  return found.every(({ error, count }) => !error && count === 0);
}
