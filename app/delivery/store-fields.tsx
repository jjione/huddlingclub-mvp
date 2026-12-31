"use client";

// 로컬 매장 카드와 매장 추가·수정 창이 함께 쓰는 입력칸, 버튼, 저장 도우미
import { useState, useTransition } from "react";
import { type SaveResult } from "@/app/delivery/actions";
import { Icon } from "@/app/icons";
import { FIELD } from "@/app/ui";
import { MAX_PACK_GRAMS, packGrams } from "@/lib/delivery-setup";
import { SAVE_FAILED } from "@/lib/messages";

const STEP = 100; // 팩 규격은 − + 로 100g씩 바꿔요
// − +는 44px. 아주 좁은 화면(360px 미만)에서만 36px로 줄이고 누르는 칸은 44px이에요.
const SMALL_STEP =
  "relative after:absolute after:-inset-1 min-[360px]:after:inset-0 flex size-9 min-[360px]:size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-line-strong disabled:opacity-40";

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

// 팩 하나 가격 칸. 숫자만, 세 자리마다 쉼표.
function PriceInput({
  value,
  onChange,
  disabled,
  label,
  autoFocus = false,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
  label: string;
  autoFocus?: boolean;
}) {
  return (
    <div className="relative flex min-w-0 flex-1 items-center">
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
        className={`${FIELD} min-h-12 w-full min-w-0 pl-0.5 pr-6 text-right`}
      />
      <span className="pointer-events-none absolute right-1 text-sub">원</span>
    </div>
  );
}

// 팩 한 종류는 한 줄: 무게(− +) → 가격 → 삭제. 매장 추가와 수정 창이 같이 써요.
export function PackFields({
  removeLabel,
  onRemove,
  name,
  grams,
  price,
  onGrams,
  onPrice,
  disabled,
  focusGrams = false,
  focusPrice = false,
}: {
  removeLabel: string;
  // 하나뿐이라 지울 수 없으면 없어요.
  onRemove?: () => void;
  // 입력칸을 읽어 줄 때의 이름
  name: string;
  grams: string;
  price: string;
  onGrams: (value: string) => void;
  onPrice: (value: string) => void;
  disabled: boolean;
  focusGrams?: boolean;
  focusPrice?: boolean;
}) {
  return (
    <div className="flex items-center gap-1">
      <GramsField
        value={grams}
        onChange={onGrams}
        disabled={disabled}
        label={`${name} 무게`}
        placeholder="300"
        autoFocus={focusGrams}
      />
      <PriceInput
        value={price}
        onChange={onPrice}
        disabled={disabled}
        label={`${name} 팩 하나 가격`}
        autoFocus={focusPrice}
      />
      {onRemove && (
        <TrashButton
          label={removeLabel}
          disabled={disabled}
          onClick={onRemove}
        />
      )}
    </div>
  );
}

// 쓰레기통 버튼. 그림은 작게, 누르는 칸은 44px이에요.
export function TrashButton({
  label,
  disabled,
  onClick,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      className="relative flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-error after:absolute after:-inset-1.5 disabled:opacity-40"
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
function GramsField({
  value,
  onChange,
  disabled,
  label,
  placeholder,
  autoFocus = false,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
  label: string;
  placeholder?: string;
  autoFocus?: boolean;
}) {
  // 적힌 무게(없으면 0)에 100을 더하거나 빼요. 1~10,000 안에서만 움직여요.
  function step(delta: number) {
    const now = packGrams(value) ?? 0;
    onChange(String(Math.min(MAX_PACK_GRAMS, Math.max(STEP, now + delta))));
  }
  return (
    <div className="flex shrink-0 items-center gap-1">
      <button
        type="button"
        aria-label={`${STEP}g 줄이기`}
        className={SMALL_STEP}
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
        className={`${FIELD} min-h-12 w-13 min-w-0 px-0 text-center`}
      />
      <span>g</span>
      <button
        type="button"
        aria-label={`${STEP}g 늘리기`}
        className={SMALL_STEP}
        disabled={disabled}
        onClick={() => step(STEP)}
      >
        <Icon name="plus" />
      </button>
    </div>
  );
}
