"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Icon } from "@/app/icons";

// 통계의 달력에서 들어온 화면은 주소에 from=calendar가 있어요.

// 보고 있는 날짜가 선택된 달력으로 돌아가는 버튼. 달력에서 들어온 때만 보여요.
export function BackToCalendar() {
  const query = useSearchParams();
  if (query.get("from") !== "calendar") return null;
  const day = query.get("date") ?? "";
  const href = /^\d{4}-\d{2}-\d{2}$/.test(day)
    ? `/stats/calendar?month=${day.slice(0, 7)}&day=${day}`
    : "/stats/calendar";

  return (
    <Link
      href={href}
      aria-label="달력으로 돌아가기"
      className="-ml-2 flex min-h-11 items-center gap-1 self-start pr-3 font-semibold"
    >
      <Icon name="left" />
      달력
    </Link>
  );
}

// 달력에서 들어왔을 때는 원래의 뒤로 가기 화살표를 숨겨요 (화살표가 둘이 되지 않게).
export function HideFromCalendar({ children }: { children: React.ReactNode }) {
  return useSearchParams().get("from") === "calendar" ? null : children;
}
