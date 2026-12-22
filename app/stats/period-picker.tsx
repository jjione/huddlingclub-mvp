"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FIELD } from "@/app/ui";

const PILLS = [
  { range: "week", name: "1주" },
  { range: "month", name: "1개월" },
  { range: "half", name: "6개월" },
  { range: "custom", name: "직접" },
] as const;

// 통계 기간을 고르는 알약 버튼 (S19). 고른 기간은 글자로도 적어 줘요.
// 주소에는 기간만 담아요 (고객 정보는 넣지 않아요).
export function PeriodPicker({
  range,
  first,
  last,
  today,
  text,
}: {
  range: "week" | "month" | "half" | "custom";
  first: string;
  last: string;
  today: string;
  // 예: "2026년 12월 16일 ~ 12월 22일"
  text: string;
}) {
  const router = useRouter();

  function go(from: string, to: string) {
    // 연도를 입력하는 중의 값은 건너뛰어요.
    if (from < "2000-01-01" || to < "2000-01-01") return;
    router.push(`/stats?range=custom&from=${from}&to=${to}`);
  }

  return (
    <div className="flex flex-col gap-2">
      <nav aria-label="기간 고르기" className="flex gap-2">
        {PILLS.map((pill) => {
          const active = pill.range === range;
          return (
            <Link
              key={pill.range}
              href={
                pill.range === "custom"
                  ? `/stats?range=custom&from=${first}&to=${last}`
                  : `/stats?range=${pill.range}`
              }
              aria-current={active ? "true" : undefined}
              // 켜진 알약은 검은 바탕, 꺼진 알약은 테두리만 (큰글 버튼과 같아요)
              className={`flex min-h-11 flex-1 items-center justify-center rounded-lg border text-small font-semibold ${
                active
                  ? "border-foreground bg-foreground text-background"
                  : "border-line-strong"
              }`}
            >
              {pill.name}
            </Link>
          );
        })}
      </nav>
      <p className="text-small text-sub">{text}</p>
      {range === "custom" && (
        <div className="flex items-center gap-2">
          <input
            key={`from-${first}`}
            type="date"
            aria-label="시작일"
            defaultValue={first}
            max={today}
            className={`${FIELD} min-w-0 flex-1 px-2 text-small`}
            onChange={(event) =>
              event.target.value && go(event.target.value, last)
            }
          />
          <span aria-hidden="true">~</span>
          <input
            key={`to-${last}`}
            type="date"
            aria-label="끝일"
            defaultValue={last}
            max={today}
            className={`${FIELD} min-w-0 flex-1 px-2 text-small`}
            onChange={(event) =>
              event.target.value && go(first, event.target.value)
            }
          />
        </div>
      )}
    </div>
  );
}
