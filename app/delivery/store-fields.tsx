"use client";

// 로컬 매장 카드와 매장 추가·수정 창이 함께 쓰는 입력칸, 버튼, 저장 도우미
import { useState, useTransition } from "react";
import { type SaveResult } from "@/app/delivery/actions";
import { Icon } from "@/app/icons";
import { FIELD, STEP_BUTTON } from "@/app/ui";
import { MAX_PACK_GRAMS, packGrams } from "@/lib/delivery-setup";
import { SAVE_FAILED } from "@/lib/messages";

const STEP = 100; // 팩 규격은 − + 로 100g씩 바꿔요
// 보이는 크기는 28px이고, 누르는 칸은 44px이에요.
const SMALL_STEP =
  "relative after:absolute after:-inset-[9px] flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-line-strong text-base disabled:opacity-40";

// 저장·지우기 같은 서버 일을 하고, 실패하면 안내 글을 남겨요.
export function useJob() {
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  function run(job: () => Promise<SaveResult>, done: () => void) {
    setMessage("");
    startTransition(async () => {
      try {
        const result = await job();
        if (result.ok) {
          done();
          return;
        }
        setMessage(result.message);
      } catch {
        // 인터넷이 끊긴 경우 등
        setMessage(SAVE_FAILED);
      }
    });
  }
  return { message, setMessage, pending, run };
}

// 쓰레기통 모양 (규격 지우기 버튼용)
function TrashIcon() {
  return <Icon name="trash" className="size-6" />;
}

// 팩 하나 가격 칸 (수정 화면과 매장 추가 창에서 같이 써요). 숫자만, 세 자리마다 쉼표.
export function PriceInput({
  value,
  onChange,
  disabled,
  label,
  wide = false,
  autoFocus = false,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
  label: string;
  // 넓게: 매장 이름 칸처럼 한 줄을 다 쓰는 입력칸 (매장 추가 창)
  wide?: boolean;
  autoFocus?: boolean;
}) {
  return (
    <div
      className={`flex min-w-0 items-center ${wide ? "gap-1" : "gap-0.5"} ${wide ? "relative w-full text-foreground" : "ml-0.5 min-w-0 flex-1 text-small text-sub"}`}
    >
      <input
        type="text"
        inputMode="numeric"
        autoComplete="off"
        aria-label={label}
        placeholder="가격"
        autoFocus={autoFocus}
        onFocus={(event) => event.target.select()}
        value={value}
        disabled={disabled}
        onChange={(event) => {
          const digits = event.target.value.replace(/\D/g, "").slice(0, 8);
          onChange(digits === "" ? "" : Number(digits).toLocaleString("ko-KR"));
        }}
        className={
          wide
            ? `${FIELD} min-h-12 w-full min-w-0 pr-10 text-right`
            : "h-9 w-full min-w-0 rounded-lg border border-line-strong px-0.5 text-right text-foreground"
        }
      />
      <span
        className={wide ? "pointer-events-none absolute right-3 text-sub" : ""}
      >
        원
      </span>
    </div>
  );
}

// 규격 줄 끝의 쓰레기통 버튼. 지울 수 없는 줄에는 같은 크기의 빈칸을 둬서 줄을 맞춰요.
export function TrashButton({
  label,
  disabled,
  onClick,
  small,
}: {
  label?: string;
  disabled: boolean;
  onClick: () => void;
  small?: boolean;
}) {
  const size = small ? "size-8" : "size-10";
  // 보이는 크기보다 넓게, 44px까지 눌려요.
  const reach = small ? "after:-inset-1.5" : "after:-inset-0.5";
  if (!label) return <span className={`${size} shrink-0`} aria-hidden="true" />;
  return (
    <button
      type="button"
      aria-label={label}
      className={`relative after:absolute ${reach} flex ${size} shrink-0 cursor-pointer items-center justify-center rounded-lg text-error disabled:opacity-40`}
      disabled={disabled}
      onClick={onClick}
    >
      <TrashIcon />
    </button>
  );
}

export function Alert({ text }: { text: string }) {
  return text ? (
    <p role="alert" className="text-small text-error">
      {text}
    </p>
  ) : null;
}

// 무게를 100g씩 − + 로 바꾸거나 직접 적는 칸
export function GramsField({
  value,
  onChange,
  disabled,
  label,
  placeholder,
  autoFocus = false,
  compact = false,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
  label: string;
  placeholder?: string;
  autoFocus?: boolean;
  // 좁게: 가격 칸과 한 줄에 놓을 때
  compact?: boolean;
}) {
  // 적힌 무게(없으면 0)에 100을 더하거나 빼요. 1~10,000 안에서만 움직여요.
  function step(delta: number) {
    const now = packGrams(value) ?? 0;
    onChange(String(Math.min(MAX_PACK_GRAMS, Math.max(STEP, now + delta))));
  }
  return (
    <div
      className={`flex items-center ${compact ? "shrink-0 gap-1.5" : "gap-2"}`}
    >
      <button
        type="button"
        aria-label={`${STEP}g 줄이기`}
        className={compact ? SMALL_STEP : STEP_BUTTON}
        disabled={disabled}
        onClick={() => step(-STEP)}
      >
        <Icon name="minus" />
      </button>
      <input
        type="text"
        inputMode="numeric"
        autoComplete="off"
        aria-label={label}
        autoFocus={autoFocus}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        className={
          compact
            ? "h-9 w-[3.75rem] min-w-0 shrink-0 rounded-lg border border-line-strong px-1 text-center text-small"
            : `${FIELD} min-h-12 min-w-0 flex-1`
        }
      />
      <span>g</span>
      <button
        type="button"
        aria-label={`${STEP}g 늘리기`}
        className={compact ? SMALL_STEP : STEP_BUTTON}
        disabled={disabled}
        onClick={() => step(STEP)}
      >
        <Icon name="plus" />
      </button>
    </div>
  );
}
