"use server";

import { redirect } from "next/navigation";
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
