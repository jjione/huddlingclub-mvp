"use server";

import { redirect } from "next/navigation";
import { orderKey } from "@/lib/parse-orders";
import { readAll } from "@/lib/read-all";
import type { SentOrder } from "@/lib/send";
import {
  KEY_DAYS,
  ORIGINAL_DAYS,
  type PastOrder,
  type SentHistory,
} from "@/lib/sent-history";
import { createClient } from "@/lib/supabase/server";

export type LoginState = { error: string };

export async function login(
  _previous: LoginState,
  formData: FormData,
): Promise<LoginState> {
  // 번호만 받아요. 농장주 계정의 이메일은 서버 설정(FARM_LOGIN_EMAIL)에만 있고,
  // 코드나 화면에는 나오지 않아요.
  const password = String(formData.get("password") ?? "").trim();
  if (!/^\d{6}$/.test(password)) return { error: "숫자 6자리를 입력해 주세요." };

  const email = process.env.FARM_LOGIN_EMAIL;
  if (!email) {
    return { error: "로그인하지 못했어요. 잠시 후 다시 시도해 주세요." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    const message =
      error.code === "invalid_credentials"
        ? "번호가 맞지 않아요."
        : "로그인하지 못했어요. 잠시 후 다시 시도해 주세요.";
    return { error: message };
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
  const amountOk =
    order?.amount === undefined ||
    order.amount === null ||
    (Number.isInteger(order.amount) &&
      order.amount >= 0 &&
      order.amount <= 10_000_000);
  return (
    amountOk &&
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
  // login: 로그인이 풀려서 저장하지 못한 경우
): Promise<{ ok: boolean; login?: boolean }> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return { ok: false, login: true };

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

// 중복을 확인할 지난 기록 (D11). 자기 기록만 돌아와요.
// 붙여넣은 글은 서버로 받지 않고, 비교는 화면에서 해요.
export async function getSentHistory(): Promise<SentHistory | null> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) return null;

  const since = (days: number) =>
    new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

  const [orders, originals] = await Promise.all([
    readAll<{
      phone: string | null;
      address: string | null;
      weight: string | null;
      sent_at: string;
    }>((from, to) =>
      supabase
        .from("sent_orders")
        .select("phone, address, weight, sent_at")
        .gte("sent_at", since(KEY_DAYS))
        .order("id")
        .range(from, to),
    ),
    readAll<{ original_text: string; created_at: string }>((from, to) =>
      supabase
        .from("order_originals")
        .select("original_text, created_at")
        .gte("created_at", since(ORIGINAL_DAYS))
        .order("order_id")
        .range(from, to),
    ),
  ]);
  if (!orders || !originals) return null;

  return {
    keys: orders.flatMap((row) => {
      const key = orderKey({
        name: "",
        postcode: "",
        sender: "",
        phone: row.phone ?? "",
        address: row.address ?? "",
        weight: row.weight ?? "",
      });
      return key ? [{ key, sentAt: row.sent_at }] : [];
    }),
    originals: originals.map((row) => ({
      text: row.original_text,
      sentAt: row.created_at,
    })),
  };
}

// "지난 주문에서 찾기"에 보여 줄 목록 (D16). 자기 기록만 돌아와요.
// 찾는 글자는 서버로 받지 않고, 찾기는 화면에서 해요.
export async function getPastOrders(): Promise<PastOrder[] | null> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) return null;

  const rows = await readAll<{
    id: string;
    recipient_name: string | null;
    phone: string | null;
    address: string | null;
    postcode: string | null;
    weight: string | null;
    sender_name: string | null;
    sent_at: string;
  }>((from, to) =>
    supabase
      .from("sent_orders")
      .select(
        "id, recipient_name, phone, address, postcode, weight, sender_name, sent_at",
      )
      .order("sent_at", { ascending: false })
      .order("id")
      .range(from, to),
  );
  if (!rows) return null;

  // 최근 것부터 읽었으니, 처음 나온 것만 남겨요.
  const latest = new Map<string, PastOrder>();
  for (const row of rows) {
    const key = [row.recipient_name, row.phone, row.address, row.sender_name]
      .map((value) => (value ?? "").replace(/\s/g, ""))
      .join("|");
    if (latest.has(key)) continue;
    latest.set(key, {
      id: row.id,
      sentAt: row.sent_at,
      order: {
        name: row.recipient_name ?? "",
        phone: row.phone ?? "",
        address: row.address ?? "",
        postcode: row.postcode ?? "",
        weight: row.weight ?? "",
        sender: row.sender_name ?? "",
      },
    });
  }
  return [...latest.values()];
}
