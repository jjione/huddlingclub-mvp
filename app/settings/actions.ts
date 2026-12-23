"use server";

import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { shiftDay } from "@/lib/days";
import type { RateKind } from "@/lib/rates";

type Result = { ok: boolean; error?: string };

// 날짜 글자가 실제 날짜인지 ("2026-12-23")
function isDay(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && shiftDay(value, 0) === value;
}

// 택배비(원)나 수수료율(%)을 정해요 (D29). 끝일이 비어 있으면 시작일부터 계속이에요.
export async function saveRate(
  kind: RateKind,
  text: string,
  start: string,
  end: string,
): Promise<Result> {
  if (kind !== "fee" && kind !== "shipping") return { ok: false };
  const cleaned = String(text ?? "").replace(/[,%원\s]/g, "");
  if (kind === "fee") {
    if (!/^\d{1,3}(\.\d{1,2})?$/.test(cleaned) || Number(cleaned) > 100) {
      return { ok: false, error: "0부터 100 사이의 숫자로 적어 주세요." };
    }
  } else if (!/^\d{1,6}$/.test(cleaned) || Number(cleaned) > 100000) {
    return { ok: false, error: "0부터 100,000 사이의 숫자로 적어 주세요." };
  }
  if (!isDay(start) || (end !== "" && !isDay(end))) {
    return { ok: false, error: "날짜를 골라 주세요." };
  }
  if (end !== "" && end < start) {
    return { ok: false, error: "끝일이 시작일보다 빨라요." };
  }

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return { ok: false, error: "다시 로그인해 주세요." };

  // 누구의 설정인지는 DB가 로그인 정보로 정해요.
  const { error } = await supabase.rpc("set_farm_rate", {
    p_kind: kind,
    p_start: start,
    p_end: end === "" ? null : end,
    p_value: Number(cleaned),
  });
  if (error)
    return { ok: false, error: "저장하지 못했어요. 다시 시도해 주세요." };
  refresh();
  return { ok: true };
}
