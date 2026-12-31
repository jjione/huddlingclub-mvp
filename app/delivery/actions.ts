"use server";

import { refresh } from "next/cache";
import { readDay, todayInKorea } from "@/lib/days";
import {
  MAX_PACK_COUNT,
  MAX_PACK_GRAMS,
  cleanStoreName,
  isOtherKind,
  packGrams,
  parsePrice,
} from "@/lib/delivery-setup";
import { inRange, kgToGrams } from "@/lib/harvest";
import { createClient } from "@/lib/supabase/server";
import { SAVE_FAILED as SAVE_FAILED_TEXT } from "@/lib/messages";

export type SaveResult = { ok: true } | { ok: false; message: string };

// 그날 수확량을 저장해요 (D20). 화면에서 읽은 값을 믿지 않고 서버에서 다시 검사해요.
export async function saveHarvest(
  day: string,
  kg: string,
): Promise<SaveResult> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) {
    return { ok: false, message: "로그인이 풀렸어요. 새로고침해 주세요." };
  }

  // 실제 날짜이고 오늘보다 뒤가 아닐 때만 받아요.
  if (typeof day !== "string" || readDay(day, todayInKorea()) !== day) {
    return { ok: false, message: "날짜를 확인해 주세요." };
  }
  // 칸을 비우거나 0을 적고 저장하면 그날 수확 기록을 지워요 (기록 없는 날).
  const text = typeof kg === "string" ? kg.trim() : null;
  const grams = text === null || text === "" ? null : kgToGrams(text);
  if (text === "" || grams === 0) {
    const { error } = await supabase
      .from("harvests")
      .delete()
      .eq("harvest_date", day);
    if (error) {
      return { ok: false, message: "삭제하지 못했어요. 다시 시도해 주세요." };
    }
    refresh();
    return { ok: true };
  }
  if (grams === null) {
    return { ok: false, message: "숫자로 적어 주세요. 예: 30 또는 12.5" };
  }
  if (!inRange(grams)) {
    return { ok: false, message: "1,000kg 이하의 숫자로 적어 주세요." };
  }

  // DB의 권한 규칙 때문에 자기 기록에만 저장돼요.
  const { error } = await supabase.rpc("save_harvest", {
    p_day: day,
    p_grams: grams,
  });
  if (error) {
    return { ok: false, message: SAVE_FAILED_TEXT };
  }
  refresh();
  return { ok: true };
}

// 같은 이름·같은 무게를 두 번 넣으면 DB가 막아요 (코드 23505).
const DUPLICATE = "23505";

async function signedIn() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return data?.claims ? supabase : null;
}

type Client = NonNullable<Awaited<ReturnType<typeof signedIn>>>;

const LOGGED_OUT: SaveResult = {
  ok: false,
  message: "로그인이 풀렸어요. 새로고침해 주세요.",
};
const CHECK: SaveResult = { ok: false, message: "값을 확인해 주세요." };
const BAD_NAME: SaveResult = {
  ok: false,
  message: "매장 이름을 1~20글자로 적어 주세요.",
};
const BAD_GRAMS: SaveResult = {
  ok: false,
  message: "1~10,000 사이의 숫자(g)로 적어 주세요. 예: 300",
};
const SAVE_FAILED: SaveResult = {
  ok: false,
  message: SAVE_FAILED_TEXT,
};

// 매장 이름으로 그 매장의 id를 찾아요. 없으면 null이에요.
async function storeId(supabase: Client, name: string) {
  const { data } = await supabase
    .from("stores")
    .select("id")
    .eq("name", name)
    .maybeSingle();
  return data?.id ?? null;
}

// 그날 한 매장의 한 규격 팩 수를 정해요. 0이면 그 칸을 지워요 (S24).
export async function setDelivery(
  day: string,
  store: string,
  grams: number,
  count: number,
): Promise<SaveResult> {
  const supabase = await signedIn();
  if (!supabase) return LOGGED_OUT;
  const name = typeof store === "string" ? cleanStoreName(store) : null;
  if (
    typeof day !== "string" ||
    readDay(day, todayInKorea()) !== day ||
    !name ||
    !Number.isInteger(grams) ||
    grams < 1 ||
    grams > MAX_PACK_GRAMS ||
    !Number.isInteger(count) ||
    count < 0 ||
    count > MAX_PACK_COUNT
  ) {
    return CHECK;
  }

  const { error } = await supabase.rpc("set_delivery", {
    p_day: day,
    p_store: name,
    p_grams: grams,
    p_count: count,
  });
  if (error) return SAVE_FAILED;
  // 위쪽 합계(납품·남은 양)가 새 값으로 바뀌게 해요.
  refresh();
  return { ok: true };
}

// 매장을 "+ 매장 추가하기"로 등록해요. 첫 규격 무게는 비워 둘 수 있어요 (S23).
export async function addStore(
  name: string,
  firstGrams: string,
): Promise<SaveResult> {
  const supabase = await signedIn();
  if (!supabase) return LOGGED_OUT;
  const clean = typeof name === "string" ? cleanStoreName(name) : null;
  if (!clean) return BAD_NAME;
  const blank = typeof firstGrams === "string" && firstGrams.trim() === "";
  const grams = blank ? null : packGrams(String(firstGrams));
  if (!blank && grams === null) return BAD_GRAMS;

  // DB의 권한 규칙 때문에 자기 기록에만 저장돼요. 매장과 규격은 한 번에 만들어요.
  const { error } = await supabase.rpc("add_store", {
    p_name: clean,
    p_grams: grams,
  });
  if (error) {
    return error.code === DUPLICATE
      ? { ok: false, message: "이미 등록된 매장이에요." }
      : SAVE_FAILED;
  }
  refresh();
  return { ok: true };
}

// 매장 이름을 고쳐요 (S26). 지난 납품 기록의 이름은 바꾸지 않아요 (D21).
export async function renameStore(
  from: string,
  to: string,
): Promise<SaveResult> {
  const supabase = await signedIn();
  if (!supabase) return LOGGED_OUT;
  const oldName = typeof from === "string" ? cleanStoreName(from) : null;
  const newName = typeof to === "string" ? cleanStoreName(to) : null;
  if (!oldName) return CHECK;
  if (!newName) return BAD_NAME;
  if (newName === oldName) return { ok: true };

  const { data, error } = await supabase
    .from("stores")
    .update({ name: newName })
    .eq("name", oldName)
    .select("id");
  if (error) {
    return error.code === DUPLICATE
      ? { ok: false, message: "이미 등록된 매장이에요." }
      : SAVE_FAILED;
  }
  if (!data?.length) {
    return { ok: false, message: "이미 삭제된 매장이에요. 새로고침해 주세요." };
  }
  refresh();
  return { ok: true };
}

// 매장을 지워요 (S26). 그 매장의 규격과, 지금 보고 있는 날의 납품 기록이 같이 지워져요.
// 다른 날의 납품 기록은 남아요 (D21).
export async function deleteStore(
  name: string,
  day: string,
): Promise<SaveResult> {
  const supabase = await signedIn();
  if (!supabase) return LOGGED_OUT;
  const clean = typeof name === "string" ? cleanStoreName(name) : null;
  if (
    !clean ||
    typeof day !== "string" ||
    readDay(day, todayInKorea()) !== day
  ) {
    return CHECK;
  }

  // 그날 기록을 먼저 지워요. 매장 지우기가 실패해도 다시 눌러 끝낼 수 있어요.
  const records = await supabase
    .from("deliveries")
    .delete()
    .eq("delivery_date", day)
    .eq("store_name", clean);
  if (records.error) {
    return { ok: false, message: "삭제하지 못했어요. 다시 시도해 주세요." };
  }
  const adjusted = await supabase
    .from("delivery_adjustments")
    .delete()
    .eq("adjust_date", day)
    .eq("store_name", clean);
  // 표를 만드는 SQL 전이면 지울 것도 없어요.
  if (adjusted.error && adjusted.error.code !== "PGRST205") {
    return { ok: false, message: "삭제하지 못했어요. 다시 시도해 주세요." };
  }
  const { error } = await supabase.from("stores").delete().eq("name", clean);
  if (error) {
    return { ok: false, message: "삭제하지 못했어요. 다시 시도해 주세요." };
  }
  refresh();
  return { ok: true };
}

// 목록에서 이미 지운 매장의, 그날 납품 기록만 지워요 (S26). 다른 날 기록은 남아요.
export async function deleteDayRecords(
  day: string,
  store: string,
): Promise<SaveResult> {
  const supabase = await signedIn();
  if (!supabase) return LOGGED_OUT;
  const clean = typeof store === "string" ? cleanStoreName(store) : null;
  if (
    !clean ||
    typeof day !== "string" ||
    readDay(day, todayInKorea()) !== day
  ) {
    return CHECK;
  }

  const adjusted = await supabase
    .from("delivery_adjustments")
    .delete()
    .eq("adjust_date", day)
    .eq("store_name", clean);
  if (adjusted.error && adjusted.error.code !== "PGRST205") {
    return { ok: false, message: "삭제하지 못했어요. 다시 시도해 주세요." };
  }
  const { error } = await supabase
    .from("deliveries")
    .delete()
    .eq("delivery_date", day)
    .eq("store_name", clean);
  if (error) {
    return { ok: false, message: "삭제하지 못했어요. 다시 시도해 주세요." };
  }
  refresh();
  return { ok: true };
}

// 한 매장에 팩 규격을 더해요 (S23). 규격은 매장마다 따로예요.
export async function addPackSize(
  store: string,
  text: string,
): Promise<SaveResult> {
  const supabase = await signedIn();
  if (!supabase) return LOGGED_OUT;
  const name = typeof store === "string" ? cleanStoreName(store) : null;
  if (!name) return CHECK;
  const grams = typeof text === "string" ? packGrams(text) : null;
  if (grams === null) return BAD_GRAMS;

  const id = await storeId(supabase, name);
  if (!id) {
    return { ok: false, message: "이미 삭제된 매장이에요. 새로고침해 주세요." };
  }
  const { error } = await supabase
    .from("pack_sizes")
    .insert({ store_id: id, grams });
  if (error) {
    return error.code === DUPLICATE
      ? { ok: false, message: "이미 등록된 팩 종류예요." }
      : SAVE_FAILED;
  }
  refresh();
  return { ok: true };
}

// 한 매장의 팩 규격 무게를 고쳐요. 지난 납품 기록의 무게는 바꾸지 않아요 (D21).
export async function renamePackSize(
  store: string,
  from: number,
  to: string,
): Promise<SaveResult> {
  const supabase = await signedIn();
  if (!supabase) return LOGGED_OUT;
  const name = typeof store === "string" ? cleanStoreName(store) : null;
  if (!name || !Number.isInteger(from) || from < 1) return CHECK;
  const newGrams = typeof to === "string" ? packGrams(to) : null;
  if (newGrams === null) return BAD_GRAMS;
  if (newGrams === from) return { ok: true };

  const id = await storeId(supabase, name);
  if (!id) {
    return { ok: false, message: "이미 삭제된 매장이에요. 새로고침해 주세요." };
  }
  const { data, error } = await supabase
    .from("pack_sizes")
    .update({ grams: newGrams })
    .eq("store_id", id)
    .eq("grams", from)
    .select("id");
  if (error) {
    return error.code === DUPLICATE
      ? { ok: false, message: "이미 등록된 팩 종류예요." }
      : SAVE_FAILED;
  }
  if (!data?.length) {
    return {
      ok: false,
      message: "이미 삭제된 팩 종류예요. 새로고침해 주세요.",
    };
  }
  refresh();
  return { ok: true };
}

// 한 매장의 팩 규격을 지워요 (S26). 지난 납품 기록은 남아요 (D21).
export async function deletePackSize(
  store: string,
  grams: number,
): Promise<SaveResult> {
  const supabase = await signedIn();
  if (!supabase) return LOGGED_OUT;
  const name = typeof store === "string" ? cleanStoreName(store) : null;
  if (
    !name ||
    !Number.isInteger(grams) ||
    grams < 1 ||
    grams > MAX_PACK_GRAMS
  ) {
    return CHECK;
  }

  const id = await storeId(supabase, name);
  if (!id) {
    return { ok: false, message: "이미 삭제된 매장이에요. 새로고침해 주세요." };
  }
  const { error } = await supabase
    .from("pack_sizes")
    .delete()
    .eq("store_id", id)
    .eq("grams", grams);
  if (error) {
    return { ok: false, message: "삭제하지 못했어요. 다시 시도해 주세요." };
  }
  refresh();
  return { ok: true };
}

// 그날의 "그 밖의 양"(후숙·직접 배송·기타)을 적어요 (S28, D26). 서버에서 다시 검사해요.
export async function saveOtherAmount(
  day: string,
  kind: string,
  kg: string,
  // 직접 배송만: 받은 금액(원). 비우면 "안 적음"이에요.
  won = "",
): Promise<SaveResult> {
  const supabase = await signedIn();
  if (!supabase) return LOGGED_OUT;
  if (
    typeof day !== "string" ||
    readDay(day, todayInKorea()) !== day ||
    !isOtherKind(kind)
  ) {
    return CHECK;
  }
  const digits = String(won).replace(/[,원\s]/g, "");
  if (!/^\d{0,9}$/.test(digits) || Number(digits) > 100_000_000) {
    return { ok: false, message: "금액은 숫자로 적어 주세요." };
  }
  const amount = digits === "" ? null : Number(digits);
  const grams = typeof kg === "string" ? kgToGrams(kg) : null;
  if (grams === null) {
    return { ok: false, message: "숫자로 적어 주세요. 예: 3 또는 2.5" };
  }
  if (!inRange(grams)) {
    return { ok: false, message: "1,000kg 이하의 숫자로 적어 주세요." };
  }

  const { error } = await supabase.rpc("set_other_amount", {
    p_day: day,
    p_kind: kind,
    p_grams: grams,
  });
  if (error) return SAVE_FAILED;
  if (kind === "직접 배송") {
    // 누구의 줄인지는 DB의 권한 규칙이 정해요.
    const update = await supabase
      .from("other_amounts")
      .update({ amount })
      .eq("amount_date", day)
      .eq("kind", kind);
    // 금액을 비운 때의 실패는 지울 것이 없는 경우라 넘어가요.
    if (update.error && amount !== null) {
      return {
        ok: false,
        message: "무게만 저장됐어요. 금액을 다시 저장해 주세요.",
      };
    }
  }
  refresh();
  return { ok: true };
}

// 그 밖의 양 한 칸을 지워요 (S28).
export async function deleteOtherAmount(
  day: string,
  kind: string,
): Promise<SaveResult> {
  const supabase = await signedIn();
  if (!supabase) return LOGGED_OUT;
  if (
    typeof day !== "string" ||
    readDay(day, todayInKorea()) !== day ||
    !isOtherKind(kind)
  ) {
    return CHECK;
  }

  const { error } = await supabase.rpc("set_other_amount", {
    p_day: day,
    p_kind: kind,
    p_grams: 0,
  });
  if (error) {
    return { ok: false, message: "삭제하지 못했어요. 다시 시도해 주세요." };
  }
  refresh();
  return { ok: true };
}

// 그날 한 칸(매장+규격)의 팩 하나 가격을 적어요 (S29, D27). 빈칸이면 가격을 지워요.
// 그 칸에 팩 수가 있어야 적을 수 있어요. 서버에서 다시 검사해요.
export async function setSizePrice(
  day: string,
  store: string,
  grams: number,
  priceText: string,
): Promise<SaveResult> {
  const supabase = await signedIn();
  if (!supabase) return LOGGED_OUT;
  const name = typeof store === "string" ? cleanStoreName(store) : null;
  if (
    typeof day !== "string" ||
    readDay(day, todayInKorea()) !== day ||
    !name ||
    !Number.isInteger(grams) ||
    grams < 1 ||
    grams > MAX_PACK_GRAMS ||
    typeof priceText !== "string"
  ) {
    return CHECK;
  }
  const price = parsePrice(priceText);
  if (price === undefined) {
    return { ok: false, message: "가격은 숫자로 적어 주세요. 예: 12000" };
  }

  // 규격의 기본 가격을 정하고, 보고 있는 날에 이미 적은 팩의 가격도 같이 바꿔요 (D28).
  const { error } = await supabase.rpc("set_size_price", {
    p_day: day,
    p_store: name,
    p_grams: grams,
    p_price: price,
  });
  if (error) return SAVE_FAILED;
  refresh();
  return { ok: true };
}

// 회수·할인 한 건을 더해요 (D31). 같은 무게라도 할인 가격이 다르면 따로 적어요.
export async function addAdjustment(
  day: string,
  store: string,
  grams: number,
  kind: "회수" | "할인",
  count: number,
  priceText: string,
  originalText: string,
): Promise<SaveResult> {
  const supabase = await signedIn();
  if (!supabase) return LOGGED_OUT;
  const name = typeof store === "string" ? cleanStoreName(store) : null;
  if (
    typeof day !== "string" ||
    readDay(day, todayInKorea()) !== day ||
    !name ||
    !Number.isInteger(grams) ||
    grams < 1 ||
    grams > MAX_PACK_GRAMS ||
    (kind !== "회수" && kind !== "할인") ||
    !Number.isInteger(count) ||
    count < 1 ||
    count > MAX_PACK_COUNT ||
    typeof priceText !== "string" ||
    typeof originalText !== "string"
  ) {
    return CHECK;
  }
  const price = kind === "할인" ? parsePrice(priceText) : null;
  if (price === undefined || (kind === "할인" && price === null)) {
    return { ok: false, message: "할인가를 숫자로 적어 주세요. 예: 10000" };
  }

  const original = parsePrice(originalText);
  if (!original) {
    return { ok: false, message: "가격을 숫자로 적어 주세요. 예: 15000" };
  }
  if (price !== null && price >= original) {
    return { ok: false, message: "할인가는 원래 가격보다 낮아야 해요." };
  }

  // DB의 권한 규칙 때문에 자기 기록에만 저장돼요.
  const { error } = await supabase.from("delivery_adjustments").insert({
    adjust_date: day,
    store_name: name,
    pack_grams: grams,
    discard_count: kind === "회수" ? count : 0,
    discount_count: kind === "할인" ? count : 0,
    discount_price: price,
    original_price: original,
  });
  if (error) return SAVE_FAILED;
  refresh();
  return { ok: true };
}

// 잘못 적은 한 건을 지워요.
export async function deleteAdjustment(id: string): Promise<SaveResult> {
  const supabase = await signedIn();
  if (!supabase) return LOGGED_OUT;
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) return CHECK;

  const { error } = await supabase
    .from("delivery_adjustments")
    .delete()
    .eq("id", id);
  if (error) {
    return { ok: false, message: "삭제하지 못했어요. 다시 시도해 주세요." };
  }
  refresh();
  return { ok: true };
}
