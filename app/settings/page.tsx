import { io } from "next/cache";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Art } from "@/app/berry";
import { Brand } from "@/app/brand";
import { LargeToggle } from "@/app/large-toggle";
import { LogoutButton } from "@/app/logout-button";
import { NumberSetting } from "@/app/settings/number-setting";
import { TabBar } from "@/app/tab-bar";
import { todayInKorea } from "@/lib/days";
import {
  BASE_FEE_PERCENT,
  rateOn,
  type Rate,
  type RateKind,
} from "@/lib/rates";
import { SHIPPING_PER_ORDER } from "@/lib/sale-price";
import { createClient } from "@/lib/supabase/server";
import { PAGE, TITLE } from "@/app/ui";

export default function SettingsPage() {
  return (
    <main className={PAGE}>
      <Brand className="-mb-0.5" />
      <h1 className={TITLE}>설정</h1>
      <Suspense fallback={<Rows />}>
        <SettingsRows />
      </Suspense>
      <TabBar current="settings" />
    </main>
  );
}

const ROW =
  "flex min-h-14 items-center justify-between border-t border-line first:border-t-0";

type Setting = Omit<Parameters<typeof NumberSetting>[0], "kind" | "today">;

function Rows({
  logout = false,
  rates = null,
}: {
  logout?: boolean;
  rates?: { fee: Setting; shipping: Setting; today: string } | null;
}) {
  return (
    <div>
      {/* 다른 화면처럼 항목을 흰 카드 한 장에 담아요. */}
      <div className="rounded-xl border border-line bg-background px-4">
        <div className={ROW}>
          <span>큰 글씨 사용</span>
          <LargeToggle />
        </div>
        {rates &&
          (["fee", "shipping"] as const).map((kind) => (
            <div key={kind} className={ROW}>
              <NumberSetting kind={kind} today={rates.today} {...rates[kind]} />
            </div>
          ))}
      </div>
      {/* 로그아웃은 설정 값이 아니라 나가는 동작이라, 간격을 두고 따로 둬요. */}
      <div className="mt-4 rounded-xl border border-line bg-background px-4">
        <div className={ROW}>
          {logout && (
            <LogoutButton className="flex min-h-11 cursor-pointer items-center" />
          )}
        </div>
      </div>
      <Art
        name="cluster"
        width={64}
        height={64}
        className="mx-auto mt-6 block"
      />
    </div>
  );
}

// proxy.ts와 별개로 화면에서도 로그인을 한 번 더 확인해요.
async function SettingsRows() {
  await io();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");

  // 설정은 DB의 권한 규칙 때문에 자기 것만 돌아와요.
  const [{ data: settings }, { data: changes }] = await Promise.all([
    supabase.from("farm_settings").select("fee_percent").maybeSingle(),
    supabase
      .from("farm_rates")
      .select("kind, start_date, value")
      .order("start_date"),
  ]);
  const list = (changes ?? []) as Rate[];
  const today = todayInKorea();
  const setting = (kind: RateKind, base: number) => ({
    base,
    value: rateOn(list, kind, today, base),
    changes: list
      .filter((rate) => rate.kind === kind)
      .map((rate) => ({ start: rate.start_date, value: Number(rate.value) })),
  });

  return (
    <Rows
      logout
      rates={{
        today,
        fee: setting("fee", Number(settings?.fee_percent ?? BASE_FEE_PERCENT)),
        shipping: setting("shipping", SHIPPING_PER_ORDER),
      }}
    />
  );
}
