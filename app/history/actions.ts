"use server";

import { refresh } from "next/cache";
import { analyze } from "@/lib/parse-orders";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function signedInFor(id: string) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return data?.claims && UUID.test(id) ? supabase : null;
}

// 보낸 주문 한 건을 지워요 (D3). 원문은 DB에서 함께 지워지고, 되살릴 수 없어요.
export async function deleteSentOrder(id: string): Promise<{ ok: boolean }> {
  const supabase = await signedInFor(id);
  if (!supabase) return { ok: false };

  // DB의 권한 규칙 때문에 자기 기록만 지워져요.
  const { error } = await supabase.from("sent_orders").delete().eq("id", id);
  if (error) return { ok: false };
  refresh();
  return { ok: true };
}

// 보낸 주문 한 건의 금액을 고쳐요 (D29). 비우면 금액을 지워요.
export async function updateSaleAmount(
  id: string,
  amount: number | null,
): Promise<{ ok: boolean }> {
  const supabase = await signedInFor(id);
  if (
    !supabase ||
    (amount !== null &&
      (!Number.isInteger(amount) || amount < 0 || amount > 10_000_000))
  ) {
    return { ok: false };
  }
  const { data, error } = await supabase
    .from("sent_orders")
    .update({ sale_amount: amount })
    .eq("id", id)
    .select("id");
  if (error || !data?.length) return { ok: false };
  refresh();
  return { ok: true };
}

// 보낸 기록의 오타를 바로 고쳐요 (D15). 택배기사에게는 아무것도 보내지 않아요.
export async function updateSentOrder(
  id: string,
  text: string,
  postcode: string,
): Promise<{ ok: boolean }> {
  const supabase = await signedInFor(id);
  if (!supabase || typeof text !== "string" || text.length > 2000) {
    return { ok: false };
  }
  // 화면에서 읽은 것을 믿지 않고 서버에서 다시 읽어요.
  const { order, keepText } = analyze(text);
  if (keepText || !/^(\d{5})?$/.test(postcode)) return { ok: false };

  const { data, error } = await supabase
    .from("sent_orders")
    .update({
      recipient_name: order.name || null,
      phone: order.phone || null,
      address: order.address || null,
      postcode: postcode || null,
      weight: order.weight || null,
      sender_name: order.sender || null,
    })
    .eq("id", id)
    .select("id");
  if (error || !data?.length) return { ok: false };
  refresh();
  return { ok: true };
}
