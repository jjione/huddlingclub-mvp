import { io } from "next/cache";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LargeToggle } from "@/app/large-toggle";
import { LogoutButton } from "@/app/logout-button";
import { FeeRate } from "@/app/settings/fee-rate";
import { TabBar } from "@/app/tab-bar";
import { createClient } from "@/lib/supabase/server";

export default function SettingsPage() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-3 px-5 py-4">
      <h1 className="flex min-h-11 items-center text-title font-bold">설정</h1>
      <Suspense fallback={<Rows />}>
        <SettingsRows />
      </Suspense>
      <TabBar current="settings" />
    </main>
  );
}

const ROW = "flex min-h-14 items-center justify-between border-t border-line";

function Rows({
  logout = false,
  feePercent = null,
}: {
  logout?: boolean;
  feePercent?: number | null;
}) {
  return (
    <div>
      <div className={ROW}>
        <span>큰글</span>
        <LargeToggle />
      </div>
      {feePercent !== null && (
        <div className={ROW}>
          <FeeRate percent={feePercent} />
        </div>
      )}
      <div className={ROW}>
        {logout && (
          <LogoutButton className="flex min-h-11 cursor-pointer items-center" />
        )}
      </div>
    </div>
  );
}

// proxy.ts와 별개로 화면에서도 로그인을 한 번 더 확인해요.
async function SettingsRows() {
  await io();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");

  // 수수료율은 DB의 권한 규칙 때문에 자기 것만 돌아와요. 없으면 12예요.
  const { data: settings } = await supabase
    .from("farm_settings")
    .select("fee_percent")
    .maybeSingle();

  return <Rows logout feePercent={Number(settings?.fee_percent ?? 12)} />;
}
