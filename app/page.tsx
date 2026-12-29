import { Berries } from "@/app/berry";
import { Brand } from "@/app/brand";
import { io } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Onboarding } from "@/app/onboarding/onboarding";
import { PasteBoard } from "@/app/paste-board";
import { TabBar } from "@/app/tab-bar";
import { HELP_BUTTON, HELP_MARK } from "@/app/ui";
import { createClient } from "@/lib/supabase/server";
import { Icon } from "@/app/icons";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-3 px-5 py-4">
      <Suspense fallback={<PasteLoading />}>
        <PasteScreen />
      </Suspense>
      <TabBar current="parcel" />
    </main>
  );
}

// 제목 옆에 "주문 기록", 오른쪽 끝에 "?"(첫 주문 연습). 로컬 매장의 "?"와 같은 자리예요.
function ParcelHeader() {
  return (
    <header className="flex items-center gap-2">
      <h1 className="text-title font-bold">주문 붙여넣기</h1>
      <Link href="/history" className="flex min-h-11 items-center">
        <span className="flex items-center whitespace-nowrap rounded-lg border border-line-strong bg-background py-1 pl-2.5 pr-1 text-small text-sub">
          주문 기록
          <Icon name="right" className="size-5" />
        </span>
      </Link>
      <Link
        href="/?guide=1"
        aria-label="사용법"
        className={`${HELP_BUTTON} -mr-2.5 ml-auto`}
      >
        <span aria-hidden="true" className={HELP_MARK}>
          ?
        </span>
      </Link>
    </header>
  );
}

// 불러오는 동안에도 메뉴와 제목은 같은 자리에 둬요.
function PasteLoading() {
  return (
    <>
      <Brand className="-mb-0.5" />
      <ParcelHeader />
      <p className="text-center text-small text-sub">
        확인 중 <Berries />
      </p>
    </>
  );
}

// proxy.ts와 별개로 화면에서도 로그인을 한 번 더 확인해요.
async function PasteScreen() {
  // 로그인 확인은 현재 시각을 쓰므로, 요청이 들어온 뒤에 실행해요.
  await io();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");

  // 연습을 저절로 보여 줄지: 보낸 기록·매장·수확이 모두 없는 새 계정만.
  // 읽지 못하면 새 계정으로 보지 않아요.
  const found = await Promise.all(
    (["sent_orders", "stores", "harvests"] as const).map((table) =>
      supabase.from(table).select("*", { head: true, count: "exact" }),
    ),
  );
  const newUser = found.every(({ error, count }) => !error && count === 0);

  return (
    <>
      <Brand className="-mb-0.5" />
      <ParcelHeader />
      <Onboarding userId={data.claims.sub} newUser={newUser}>
        <PasteBoard />
      </Onboarding>
    </>
  );
}
