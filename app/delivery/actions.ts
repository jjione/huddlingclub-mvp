"use server";

import { refresh } from "next/cache";
import { readDay, todayInKorea } from "@/lib/days";
import {
  MAX_PACK_COUNT,
  MAX_PACK_GRAMS,
  cleanStoreName,
  packGrams,
} from "@/lib/delivery-setup";
import { inRange, kgToGrams } from "@/lib/harvest";
import { createClient } from "@/lib/supabase/server";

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
  const grams = typeof kg === "string" ? kgToGrams(kg) : null;
  if (grams === null) {
    return { ok: false, message: "숫자로 적어 주세요. 예: 30 또는 12.5" };
  }
  if (!inRange(grams)) {
    return { ok: false, message: "0보다 크고 1,000kg 이하로 적어 주세요." };
  }

  // DB의 권한 규칙 때문에 자기 기록에만 저장돼요.
  const { error } = await supabase.rpc("save_harvest", {
    p_day: day,
    p_grams: grams,
  });
  if (error) {
    return { ok: false, message: "저장하지 못했어요. 다시 시도해 주세요." };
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

const LOGGED_OUT: SaveResult = {
  ok: false,
  message: "로그인이 풀렸어요. 새로고침해 주세요.",
};

// 매장을 "+"로 등록해요 (S23).
export async function addStore(name: string): Promise<SaveResult> {
  const supabase = await signedIn();
  if (!supabase) return LOGGED_OUT;
  const clean = typeof name === "string" ? cleanStoreName(name) : null;
  if (!clean) {
    return { ok: false, message: "매장 이름을 1~20글자로 적어 주세요." };
  }

  // DB의 권한 규칙 때문에 자기 기록에만 저장돼요.
  const { error } = await supabase.from("stores").insert({ name: clean });
  if (error) {
    return {
      ok: false,
      message:
        error.code === DUPLICATE
          ? "이미 등록된 매장이에요."
          : "저장하지 못했어요. 다시 시도해 주세요.",
    };
  }
  refresh();
  return { ok: true };
}

// 팩 규격을 "+"로 등록해요. 모든 매장이 같이 쓰는 한 목록이에요 (D22).
export async function addPackSize(text: string): Promise<SaveResult> {
  const supabase = await signedIn();
  if (!supabase) return LOGGED_OUT;
  const grams = typeof text === "string" ? packGrams(text) : null;
  if (grams === null) {
    return {
      ok: false,
      message: "1~10,000 사이의 숫자(g)로 적어 주세요. 예: 300",
    };
  }

  const { error } = await supabase.from("pack_sizes").insert({ grams });
  if (error) {
    return {
      ok: false,
      message:
        error.code === DUPLICATE
          ? "이미 등록된 규격이에요."
          : "저장하지 못했어요. 다시 시도해 주세요.",
    };
  }
  refresh();
  return { ok: true };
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
    return { ok: false, message: "값을 확인해 주세요." };
  }

  const { error } = await supabase.rpc("set_delivery", {
    p_day: day,
    p_store: name,
    p_grams: grams,
    p_count: count,
  });
  if (error) {
    return { ok: false, message: "저장하지 못했어요. 다시 시도해 주세요." };
  }
  // 위쪽 합계(납품·남은 양)가 새 값으로 바뀌게 해요.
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
  if (!oldName) return { ok: false, message: "값을 확인해 주세요." };
  if (!newName) {
    return { ok: false, message: "매장 이름을 1~20글자로 적어 주세요." };
  }
  if (newName === oldName) return { ok: true };

  const { data, error } = await supabase
    .from("stores")
    .update({ name: newName })
    .eq("name", oldName)
    .select("id");
  if (error) {
    return {
      ok: false,
      message:
        error.code === DUPLICATE
          ? "이미 등록된 매장이에요."
          : "저장하지 못했어요. 다시 시도해 주세요.",
    };
  }
  if (!data?.length) {
    return { ok: false, message: "이미 지워진 매장이에요. 새로고침해 주세요." };
  }
  refresh();
  return { ok: true };
}

// 매장을 목록에서 지워요 (S26). 지난 납품 기록은 그대로 남아요 (D21).
export async function deleteStore(name: string): Promise<SaveResult> {
  const supabase = await signedIn();
  if (!supabase) return LOGGED_OUT;
  const clean = typeof name === "string" ? cleanStoreName(name) : null;
  if (!clean) return { ok: false, message: "값을 확인해 주세요." };

  const { error } = await supabase.from("stores").delete().eq("name", clean);
  if (error) {
    return { ok: false, message: "지우지 못했어요. 다시 시도해 주세요." };
  }
  refresh();
  return { ok: true };
}

// 팩 규격을 목록에서 지워요 (S26). 지난 납품 기록은 그대로 남아요 (D21).
export async function deletePackSize(grams: number): Promise<SaveResult> {
  const supabase = await signedIn();
  if (!supabase) return LOGGED_OUT;
  if (!Number.isInteger(grams) || grams < 1 || grams > MAX_PACK_GRAMS) {
    return { ok: false, message: "값을 확인해 주세요." };
  }

  const { error } = await supabase
    .from("pack_sizes")
    .delete()
    .eq("grams", grams);
  if (error) {
    return { ok: false, message: "지우지 못했어요. 다시 시도해 주세요." };
  }
  refresh();
  return { ok: true };
}
