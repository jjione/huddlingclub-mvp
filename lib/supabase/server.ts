import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

// 서버에서 Supabase에 연결해요. 로그인 정보는 쿠키에 담겨 있어요.
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            // 화면을 그리는 중에는 쿠키를 쓸 수 없어요.
            // 로그인 갱신은 proxy.ts가 대신 해요.
          }
        },
      },
    },
  );
}
