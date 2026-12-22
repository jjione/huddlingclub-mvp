import Link from "next/link";

const TABS = [
  { key: "parcel", href: "/", name: "택배", icon: "truck" },
  { key: "delivery", href: "/delivery", name: "납품", icon: "box" },
  { key: "settings", href: "/settings", name: "설정", icon: "gear" },
] as const;

// 택배 트럭, 납품 상자, 톱니바퀴 (굵기 2의 선 아이콘)
export function TabIcon({ kind }: { kind: "truck" | "box" | "gear" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {kind === "box" ? (
        <>
          <path d="M21 8 12 3 3 8v8l9 5 9-5z" />
          <path d="m3 8 9 5 9-5" />
          <path d="M12 13v8" />
        </>
      ) : kind === "truck" ? (
        <>
          <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2" />
          <path d="M15 18H9" />
          <path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14" />
          <circle cx="17" cy="18" r="2" />
          <circle cx="7" cy="18" r="2" />
        </>
      ) : (
        <>
          <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
          <circle cx="12" cy="12" r="3" />
        </>
      )}
    </svg>
  );
}

// 화면 아래에 고정된 탭 바. "보낸 기록"은 택배 안의 화면이라 택배 탭이 선택돼요.
export function TabBar({
  current,
}: {
  current: "parcel" | "delivery" | "settings";
}) {
  return (
    <>
      {/* 탭 바에 가린 내용을 올려 볼 수 있게 아래를 비워 둬요. */}
      <div aria-hidden="true" className="h-20 shrink-0" />
      <nav
        aria-label="화면 이동"
        className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-background"
      >
        <div className="mx-auto grid h-[52px] max-w-xl grid-cols-3">
          {TABS.map(({ key, href, name, icon }) => {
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
                <TabIcon kind={icon} />
                {name}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
