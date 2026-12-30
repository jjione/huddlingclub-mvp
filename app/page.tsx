import { Berries } from "@/app/berry";
import { PageHeader } from "@/app/page-header";
import { io } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Onboarding } from "@/app/onboarding/onboarding";
import { PasteBoard } from "@/app/paste-board";
import { TabBar } from "@/app/tab-bar";
import { HELP_BUTTON, TEXT_BUTTON, PAGE } from "@/app/ui";
import { createClient } from "@/lib/supabase/server";
import { Icon } from "@/app/icons";

export default function Home() {
  return (
    <main className={PAGE}>
      <Suspense fallback={<PasteLoading />}>
        <PasteScreen />
      </Suspense>
      <TabBar current="parcel" />
    </main>
  );
}

// 로고 줄의 "?"(첫 주문 연습)와 제목 줄의 "주문 기록"
function ParcelHeader() {
  return (
    <PageHeader
      title="주문 붙여넣기"
      help={
        <Link
          href="/?guide=1"
          aria-label="사용법"
          className={`${HELP_BUTTON} -mr-2.5`}
        >
          <Icon name="help" className="size-6 text-sub" />
        </Link>
      }
      aside={
        // 주문 기록 화면의 "내려받기"와 같은 글자 버튼. ">"는 다른 화면으로 간다는 뜻이에요.
        <Link
          href="/history"
          className={`${TEXT_BUTTON} flex items-center gap-0.5 whitespace-nowrap text-small text-sub`}
        >
          주문 기록
          <Icon name="right" className="size-5" />
        </Link>
      }
    />
  );
}

// 불러오는 동안에도 메뉴와 제목은 같은 자리에 둬요.
function PasteLoading() {
  return (
    <>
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
      <ParcelHeader />
      <Onboarding userId={data.claims.sub} newUser={newUser}>
        <PasteBoard />
      </Onboarding>
    </>
  );
}
