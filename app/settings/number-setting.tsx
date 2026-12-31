"use client";

import { Saving } from "@/app/berry";
import { Icon } from "@/app/icons";
import { useEffect, useRef, useState, useTransition } from "react";
import { deleteRate, saveRate } from "@/app/settings/actions";
import { CARD_BUTTON, FIELD, PILL } from "@/app/ui";
import type { RateKind } from "@/lib/rates";
import { formatDigits } from "@/lib/sale-price";

const KINDS = {
  fee: {
    name: "수수료율",
    unit: "%",
    inputMode: "decimal",
    help: "로컬 매장 판매 금액에서 매장이 가져가는 비율이에요. 택배에는 붙지 않아요.",
  },
  shipping: {
    name: "택배비",
    unit: "원",
    inputMode: "numeric",
    help: "택배 한 건을 보낼 때 드는 돈이에요. 무료배송 주문만 비용에서 빼요.",
  },
} as const;

// "2026.12.31" 모양
const dotted = (day: string) => day.replaceAll("-", ".");

// 휴대폰마다 다르게 보이는 날짜 칸 대신 글자를 보여 주고, 그 위에 투명한 날짜 칸을 덮어요.
function DayField({
  label,
  value,
  empty = "",
  disabled,
  onChange,
}: {
  label: string;
  value: string;
  empty?: string;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <span
      className={`${FIELD} relative flex min-h-12 min-w-0 flex-1 items-center justify-between gap-1 px-2 text-small focus-within:outline-2`}
    >
      <span className={value ? "" : "text-sub"}>
        {value ? dotted(value) : empty}
      </span>
      <Icon name="calendar" className="size-4 shrink-0 text-sub" />
      <input
        type="date"
        aria-label={label}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        onClick={(event) => {
          try {
            event.currentTarget.showPicker();
          } catch {
            // 지원하지 않는 브라우저는 기본 동작으로 열려요.
          }
        }}
        className="absolute inset-0 w-full cursor-pointer opacity-0"
      />
    </span>
  );
}

function dayBefore(day: string) {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

// 설정의 택배비·수수료율 한 줄 (D29).
// 평소에는 금액만 적고 저장하면 오늘부터 바뀌어요. 지난 기간은 "기간 고르기"로 고쳐요.
export function NumberSetting({
  kind,
  value,
  base,
  changes,
  today,
}: {
  kind: RateKind;
  // 오늘 쓰는 값
  value: number;
  // 첫 변경보다 앞에 쓰는 값
  base: number;
  // 바뀐 날과 값 (이른 날부터)
  changes: { start: string; value: number }[];
  today: string;
}) {
  const { name, unit, inputMode, help } = KINDS[kind];
  const [helpOpen, setHelpOpen] = useState(false);
  const tip = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!helpOpen) return;
    const outside = (event: PointerEvent) => {
      if (!tip.current?.contains(event.target as Node)) setHelpOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setHelpOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [helpOpen]);
  const label = (amount: number) =>
    `${kind === "shipping" ? amount.toLocaleString("ko-KR") : amount}${unit}`;
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState("");
  const [ranged, setRanged] = useState(false);
  const [start, setStart] = useState(today);
  const [end, setEnd] = useState("");
  const [error, setError] = useState("");
  // X를 눌러 지울지 묻는 중인 줄의 시작일
  const [removing, setRemoving] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function open() {
    setText("");
    setRanged(false);
    setStart(today);
    setEnd("");
    setError("");
    setRemoving(null);
    setEditing(true);
  }

  function submit() {
    setError("");
    startTransition(async () => {
      try {
        const result = await saveRate(
          kind,
          text,
          ranged ? start : today,
          ranged ? end : "",
        );
        if (result.ok) {
          setEditing(false);
          return;
        }
        setError(result.error ?? "저장하지 못했어요.");
      } catch {
        setError("인터넷을 확인해 주세요.");
      }
    });
  }

  function remove(day: string) {
    setError("");
    startTransition(async () => {
      try {
        const result = await deleteRate(kind, day);
        if (result.ok) setRemoving(null);
        else setError(result.error ?? "삭제하지 못했어요.");
      } catch {
        setError("인터넷을 확인해 주세요.");
      }
    });
  }

  // 이름 옆 "?"를 누르면 말풍선이 뜨고, 다시 누르거나 다른 곳을 누르면 닫혀요.
  const helpTip = (
    <span ref={tip} className="relative flex">
      <button
        type="button"
        aria-label={`${name} 설명`}
        aria-expanded={helpOpen}
        className="-ml-0.5 flex size-11 cursor-pointer items-center justify-center"
        onClick={() => setHelpOpen(!helpOpen)}
      >
        <span
          aria-hidden="true"
          className={`flex size-4.5 items-center justify-center rounded-full border-2 text-xs font-extrabold ${helpOpen ? "border-foreground bg-foreground text-background" : "border-sub text-sub opacity-70"}`}
        >
          ?
        </span>
      </button>
      {helpOpen && (
        <span
          role="tooltip"
          className="absolute -left-12 top-full z-10 w-60 break-keep rounded-lg bg-foreground px-3 py-2 text-small text-background shadow-lg"
        >
          {/* 말풍선 꼬리: "?"를 가리켜요. */}
          <span
            aria-hidden="true"
            className="absolute -top-1 left-[66px] size-2 rotate-45 bg-foreground"
          />
          {help}
        </span>
      )}
    </span>
  );

  if (!editing) {
    return (
      <>
        <span className="flex items-center">
          {name}
          {helpTip}
        </span>
        {/* 지금 쓰는 값은 수정을 누르지 않아도 보여요. */}
        <span className="ml-auto mr-1 font-semibold">{label(value)}</span>
        <button
          type="button"
          aria-label={`${name} 수정`}
          className={`${CARD_BUTTON} -mr-2 text-sub`}
          onClick={open}
        >
          <span className={PILL}>수정</span>
        </button>
      </>
    );
  }

  const chip = (active: boolean) =>
    `flex min-h-12 flex-1 items-center justify-center rounded-lg border text-small font-semibold ${
      active
        ? "border-primary bg-primary-soft text-on-primary-soft"
        : "border-line-strong"
    }`;

  return (
    <div className="flex w-full flex-col gap-2 py-3">
      <div className="flex items-center">
        <label htmlFor={`setting-${kind}`}>{name}</label>
        {helpTip}
      </div>
      <div className="relative flex items-center">
        <input
          id={`setting-${kind}`}
          type="text"
          inputMode={inputMode}
          autoComplete="off"
          autoFocus
          placeholder={label(value).replace(unit, "")}
          value={text}
          disabled={pending}
          onChange={(event) =>
            setText(
              kind === "shipping"
                ? formatDigits(event.target.value)
                : event.target.value,
            )
          }
          className={`${FIELD} min-h-12 w-full pr-10 text-right`}
        />
        <span className="pointer-events-none absolute right-3 text-sub">
          {unit}
        </span>
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          aria-pressed={!ranged}
          className={chip(!ranged)}
          onClick={() => setRanged(false)}
        >
          오늘부터
        </button>
        <button
          type="button"
          aria-pressed={ranged}
          className={chip(ranged)}
          onClick={() => setRanged(true)}
        >
          기간 고르기
        </button>
      </div>
      {ranged && (
        <>
          <div className="flex items-center gap-2">
            <DayField
              label="시작일"
              value={start}
              disabled={pending}
              onChange={setStart}
            />
            <span aria-hidden="true">~</span>
            <DayField
              label="끝일 (비우면 계속)"
              value={end}
              empty="계속"
              disabled={pending}
              onChange={setEnd}
            />
          </div>
          <p className="text-small text-sub">끝일을 비우면 계속 적용돼요.</p>
        </>
      )}
      {error && (
        <p role="alert" className="text-small text-error">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <button
          type="button"
          disabled={pending}
          className={CARD_BUTTON}
          onClick={() => setEditing(false)}
        >
          취소
        </button>
        <button
          type="button"
          disabled={pending || text.trim() === ""}
          className={CARD_BUTTON}
          onClick={submit}
        >
          {pending ? <Saving /> : "저장"}
        </button>
      </div>
      {changes.length > 0 && (
        <ul aria-label={`${name} 바뀐 내역`} className="text-small text-sub">
          {[...changes].reverse().map((change, index, list) => {
            // 뒤집은 목록이라 바로 앞 항목이 다음 변경이에요.
            const next = index > 0 ? list[index - 1].start : null;
            const period = `${dotted(change.start)}${
              next ? ` ~ ${dotted(dayBefore(next))}` : "부터"
            }`;
            return (
              <li key={change.start}>
                <div className="flex min-h-8 items-center gap-2">
                  <span className="flex-1">{period}</span>
                  <span>{label(change.value)}</span>
                  <button
                    type="button"
                    aria-label={`${period} ${label(change.value)} 삭제`}
                    aria-expanded={removing === change.start}
                    disabled={pending}
                    className="-mr-3 flex h-8 w-11 cursor-pointer items-center justify-center"
                    onClick={() => setRemoving(change.start)}
                  >
                    <Icon name="trash" className="size-5" />
                  </button>
                </div>
                {removing === change.start && (
                  <div className="flex items-center justify-end gap-2 pb-1">
                    <p className="flex-1 text-error">삭제할까요?</p>
                    <button
                      type="button"
                      disabled={pending}
                      className={CARD_BUTTON}
                      onClick={() => setRemoving(null)}
                    >
                      취소
                    </button>
                    <button
                      type="button"
                      disabled={pending}
                      className={`${CARD_BUTTON} text-error`}
                      onClick={() => remove(change.start)}
                    >
                      삭제
                    </button>
                  </div>
                )}
              </li>
            );
          })}
          <li className="flex h-8 items-center justify-between pr-8">
            <span>처음 ~ {dotted(dayBefore(changes[0].start))}</span>
            <span>{label(base)}</span>
          </li>
        </ul>
      )}
    </div>
  );
}
