"use server";

import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";

// 수수료율(%)을 저장해요 (D29). 0~100, 소수 둘째 자리까지예요.
export async function saveFeePercent(
  text: string,
): Promise<{ ok: boolean; error?: string }> {
  const cleaned = String(text ?? "")
    .trim()
    .replace(/%$/, "")
    .trim();
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(cleaned) || Number(cleaned) > 100) {
    return { ok: false, error: "0부터 100 사이의 숫자로 적어 주세요." };
  }

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return { ok: false, error: "다시 로그인해 주세요." };

  // 누구의 설정인지는 DB가 로그인 정보로 정해요.
  const { error } = await supabase
    .from("farm_settings")
    .upsert({ fee_percent: Number(cleaned) }, { onConflict: "user_id" });
  if (error) return { ok: false, error: "저장하지 못했어요. 다시 시도해 주세요." };
  refresh();
  return { ok: true };
}
