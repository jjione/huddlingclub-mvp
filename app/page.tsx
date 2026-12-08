import { redirect } from "next/navigation";
import { Suspense } from "react";
import { logout } from "@/app/actions";
import { createClient } from "@/lib/supabase/server";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-4 p-4">
      <Suspense fallback={<p>불러오는 중…</p>}>
        <PasteScreen />
      </Suspense>
    </main>
  );
}

// proxy.ts와 별개로 화면에서도 로그인을 한 번 더 확인해요.
async function PasteScreen() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");

  return (
    <>
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-bold">주문 붙여넣기</h1>
        <form action={logout}>
          <button type="submit" className="rounded border border-gray-400 px-3 py-1">
            로그아웃
          </button>
        </form>
      </header>
      <p>아직 비어 있어요.</p>
    </>
  );
}
