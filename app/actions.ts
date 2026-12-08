"use server";

import { redirect } from "next/navigation";
import type { SentOrder } from "@/lib/send";
import { createClient } from "@/lib/supabase/server";

export type LoginState = { error: string; email: string };

export async function login(
  _previous: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    const message =
      error.code === "invalid_credentials"
        ? "이메일이나 비밀번호가 틀렸어요."
        : "로그인하지 못했어요. 잠시 뒤에 다시 해 주세요.";
    return { error: message, email };
  }

  redirect("/");
}

export async function logout() {
  const supabase = await createClient();
  // 지금 쓰는 기기만 로그아웃해요.
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const SENT_FIELDS = [
  "name",
  "phone",
  "address",
  "postcode",
  "weight",
  "sender",
  "original",
] as const;

function isSentOrder(order: SentOrder) {
  return (
    UUID.test(order?.id) &&
    SENT_FIELDS.every(
      (field) => typeof order[field] === "string" && order[field].length <= 5000,
    )
  );
}

// 보낸 주문을 기록해요. 전달 문자 글은 받지도 저장하지도 않아요 (D3).
// 고객 정보가 남지 않게 내용은 로그에 적지 않아요.
export async function saveSentOrders(
  batchId: string,
  sentAt: string,
  orders: SentOrder[],
): Promise<{ ok: boolean }> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return { ok: false };

  const valid =
    UUID.test(batchId) &&
    !Number.isNaN(Date.parse(sentAt)) &&
    Array.isArray(orders) &&
    orders.length > 0 &&
    orders.length <= 100 &&
    orders.every(isSentOrder);
  if (!valid) return { ok: false };

  // 누구의 기록인지는 DB가 로그인 정보로 정해요.
  const { error } = await supabase.rpc("save_sent_orders", {
    p_batch_id: batchId,
    p_sent_at: sentAt,
    p_orders: orders,
  });
  return { ok: !error };
}
