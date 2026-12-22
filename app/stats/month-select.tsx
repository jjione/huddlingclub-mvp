"use client";

import { useRouter } from "next/navigation";
import { Icon } from "@/app/icons";

// 달을 고르는 드롭다운. 고르면 주소의 달만 바뀌어요 (고객 정보는 주소에 넣지 않아요).
export function MonthSelect({
  value,
  options,
}: {
  value: string;
  options: { value: string; label: string }[];
}) {
  const router = useRouter();

  return (
    <div className="relative flex min-h-12 w-fit items-center rounded-lg border border-line-strong">
      <select
        aria-label="기간 고르기"
        value={value}
        onChange={(event) => router.push(`/stats?month=${event.target.value}`)}
        className="min-h-12 cursor-pointer appearance-none bg-transparent py-2 pl-4 pr-11 font-semibold"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-3 text-sub"
      >
        <Icon name="down" />
      </span>
    </div>
  );
}
