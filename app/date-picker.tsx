"use client";

import { useRouter } from "next/navigation";
import { Icon } from "@/app/icons";

// 날짜를 누르면 휴대폰의 달력이 열려요. 지난해도 고를 수 있어요.
export function DatePicker({
  base,
  day,
  today,
  label,
  keep = "",
}: {
  base: string;
  day: string;
  today: string;
  label: string;
  // 주소 뒤에 그대로 붙일 것 ("&from=calendar")
  keep?: string;
}) {
  const router = useRouter();

  return (
    <div className="relative flex min-h-11 items-center gap-2">
      <h2 className="text-strong font-bold">{label}</h2>
      <Icon name="calendar" className="size-5" />
      {/* 글자 위에 투명한 날짜 칸을 덮어요. */}
      <input
        key={day}
        type="date"
        defaultValue={day}
        max={today}
        aria-label="달력에서 날짜 고르기"
        className="absolute inset-0 cursor-pointer opacity-0"
        onClick={(event) => {
          try {
            event.currentTarget.showPicker();
          } catch {
            // 지원하지 않는 브라우저는 기본 동작으로 열려요.
          }
        }}
        onChange={(event) => {
          const value = event.target.value;
          // 연도를 입력하는 중의 값은 건너뛰어요.
          if (value >= "2000-01-01" && value <= today && value !== day) {
            router.push(`${base}?date=${value}${keep}`);
          }
        }}
      />
    </div>
  );
}
