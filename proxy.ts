import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// 화면을 열기 전에 로그인을 확인하고, 만료가 가까우면 갱신해요.
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
          });
          Object.entries(headers).forEach(([key, value]) => {
            response.headers.set(key, value);
          });
        },
      },
    },
  );

  const { data } = await supabase.auth.getClaims();
  const loggedIn = Boolean(data?.claims);
  const { pathname } = request.nextUrl;

  // 폼 전송(POST)은 서버 액션이 직접 처리해요.
  if (request.method !== "GET") return response;

  // 로그인하지 않은 방문자가 "/"를 열면 주소는 그대로 두고 소개 화면(/welcome)을 보여 줘요.
  if (!loggedIn && pathname === "/") {
    const rewrite = NextResponse.rewrite(new URL("/welcome", request.url));
    response.cookies.getAll().forEach((cookie) => rewrite.cookies.set(cookie));
    return rewrite;
  }

  const target =
    !loggedIn &&
    [
      "/history",
      "/delivery",
      "/stats",
      "/stats/calendar",
      "/settings",
    ].includes(pathname)
      ? "/login"
      : loggedIn && pathname === "/login"
        ? "/"
        : null;

  if (!target) return response;

  const redirect = NextResponse.redirect(new URL(target, request.url));
  response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}

export const config = {
  matcher: [
    "/",
    "/login",
    "/history",
    "/delivery",
    "/stats",
    "/stats/calendar",
    "/settings",
  ],
};
