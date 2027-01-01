import Link from "next/link";
import { Icon } from "@/app/icons";

const TABS = [
  { key: "parcel", href: "/", name: "택배", icon: "box", on: "boxFill" },
  {
    key: "delivery",
    href: "/delivery",
    name: "로컬 매장",
    icon: "store",
    on: "storeFill",
  },
  {
    key: "stats",
    href: "/stats",
    name: "통계",
    icon: "chart",
    on: "chartFill",
  },
  {
    key: "settings",
    href: "/settings",
    name: "설정",
    icon: "gear",
    on: "gearFill",
  },
] as const;

// 화면 아래에 고정된 탭 바. "보낸 기록"은 택배 안의 화면이라 택배 탭이 선택돼요.
export function TabBar({
  current,
}: {
  current: "parcel" | "delivery" | "stats" | "settings";
}) {
  return (
    <>
      {/* 탭 바에 가린 내용을 올려 볼 수 있게 아래를 비워 둬요. */}
      <div
        aria-hidden="true"
        className="h-[calc(var(--tab-h)+28px)] shrink-0"
      />
      <nav
        aria-label="화면 이동"
        className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-background"
      >
        <div className="mx-auto grid h-[var(--tab-h)] max-w-xl grid-cols-4">
          {TABS.map(({ key, href, name, icon, on }) => {
            const active = key === current;
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`relative flex flex-col items-center justify-center gap-0.5 pt-1.5 text-small ${active ? "font-semibold text-primary" : "text-sub"}`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-6 top-0 h-0.5 rounded-b bg-primary"
                  />
                )}
                {/* 고른 탭은 색을 채운 그림이라 색을 못 봐도 알 수 있어요. */}
                <span className={active ? "tab-hop flex" : "flex"}>
                  <Icon name={active ? on : icon} />
                </span>
                {name}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
