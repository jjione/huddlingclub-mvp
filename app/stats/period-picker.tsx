"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/app/icons";
import { FIELD, PRIMARY } from "@/app/ui";
import { presetFirst } from "@/lib/days";

const CHIPS = [
  { kind: "week", name: "1주" },
  { kind: "month", name: "1개월" },
  { kind: "half", name: "6개월" },
] as const;

// 고른 기간을 이 브라우저를 닫을 때까지 기억해서, 달력이나 다른 탭에 다녀와도
// 그대로 보여 줘요. 날짜만 담아요.
function remember(period: string) {
  document.cookie = `stats-period=${period}; path=/stats; SameSite=Lax`;
}

// 통계 기간 한 줄 + 누르면 아래에서 올라오는 기간 고르기 (S19).
// 은행 앱의 조회 기간 창처럼 버튼과 시작일·끝일을 한곳에 모았어요.
// 주소에는 기간만 담아요 (고객 정보는 넣지 않아요).
export function PeriodPicker({
  first,
  last,
  today,
  text,
}: {
  first: string;
  last: string;
  today: string;
  // 예: "2026년 12월 16일 ~ 12월 22일"
  text: string;
}) {
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);
  const [from, setFrom] = useState(first);
  const [to, setTo] = useState(last);

  function open() {
    setFrom(first);
    setTo(last);
    ref.current?.showModal();
  }

  function apply() {
    // 연도를 입력하는 중이거나 비어 있으면 적용하지 않아요.
    if (from < "2000-01-01" || to < "2000-01-01") return;
    const [start, end] = from <= to ? [from, to] : [to, from];
    ref.current?.close();
    // 1주·1개월·6개월을 골랐으면 날짜가 지나도 따라가게 이름으로 기억해요.
    const preset = CHIPS.find(
      (chip) => end === today && start === presetFirst(chip.kind, today),
    );
    remember(preset ? preset.kind : `${start}.${end}`);
    router.push(
      preset
        ? `/stats?range=${preset.kind}`
        : `/stats?range=custom&from=${start}&to=${end}`,
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={open}
        aria-label={`기간 바꾸기, 지금 ${text}`}
        className="flex min-h-11 items-center justify-between gap-2 text-small text-sub"
      >
        <span>{text}</span>
        <span className="flex shrink-0 items-center gap-1">
          기간 설정
          <Icon name="down" className="size-5" />
        </span>
      </button>
      <dialog
        ref={ref}
        aria-label="기간 설정"
        onClick={(event) => {
          // 어두운 바깥을 누르면 닫아요.
          if (event.target === ref.current) ref.current?.close();
        }}
        className="mx-auto mb-6 mt-auto w-[calc(100%-40px)] max-w-xl flex-col gap-3 rounded-xl bg-background p-4 text-foreground backdrop:bg-[rgb(0_17_20/0.4)] open:flex"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-strong font-bold">기간 설정</h2>
          <button
            type="button"
            aria-label="닫기"
            onClick={() => ref.current?.close()}
            className="flex size-11 items-center justify-center"
          >
            <Icon name="close" className="size-6" />
          </button>
        </div>
        <div className="flex gap-2">
          {CHIPS.map((chip) => {
            const start = presetFirst(chip.kind, today);
            const active = from === start && to === today;
            return (
              <button
                key={chip.kind}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setFrom(start);
                  setTo(today);
                }}
                // 켜진 버튼은 검은 바탕, 꺼진 버튼은 테두리만 (큰글 버튼과 같아요)
                className={`flex min-h-11 flex-1 items-center justify-center rounded-lg border text-small font-semibold ${
                  active
                    ? "border-foreground bg-foreground text-background"
                    : "border-line-strong"
                }`}
              >
                {chip.name}
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2">
          <input
            type="date"
            aria-label="시작일"
            value={from}
            max={today}
            onChange={(event) => setFrom(event.target.value)}
            className={`${FIELD} min-w-0 flex-1 px-2 text-small`}
          />
          <span aria-hidden="true">~</span>
          <input
            type="date"
            aria-label="끝일"
            value={to}
            max={today}
            onChange={(event) => setTo(event.target.value)}
            className={`${FIELD} min-w-0 flex-1 px-2 text-small`}
          />
        </div>
        <button type="button" onClick={apply} className={PRIMARY}>
          조회
        </button>
      </dialog>
    </>
  );
}
