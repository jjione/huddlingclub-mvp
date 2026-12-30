"use client";

import { useEffect, useRef, useState } from "react";
import { MessageArt } from "@/app/berry";
import { Berry } from "@/app/toast";
import { FIELD, PRIMARY } from "@/app/ui";
import { formatDigits } from "@/lib/sale-price";

// 어제 적은 1kg 가격을 이 휴대폰에만 기억해요 (고객 정보 아님).
const PRICE_KEY = "last-kg-price";

function lastPrice() {
  try {
    return localStorage.getItem(PRICE_KEY) ?? "";
  } catch {
    return "";
  }
}

// 보낸 뒤의 확인. 답하기 전에는 뒤 화면을 어둡게 덮고 누를 수 없게 해요.
export function SendConfirm({
  names,
  copied,
  onSent,
  onNotSent,
}: {
  // 보낸 주문의 이름들
  names: string[];
  copied: boolean;
  // 적은 1kg 가격 글자(쉼표 포함, 비었을 수 있어요)
  onSent: (price: string) => void;
  onNotSent: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [price, setPrice] = useState(() => formatDigits(lastPrice()));
  // 복사했다는 알림은 상자 위에 잠깐만 보여 줘요.
  const [toast, setToast] = useState(copied);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(false), 2500);
    return () => clearTimeout(timer);
  }, [toast]);

  function open() {
    const dialog = ref.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    // 버튼이 눌린 것처럼 보이지 않게 상자에 초점을 둬요.
    dialog.focus();
  }

  useEffect(open, []);

  const who = `${names[0] || "(이름 없음)"}${names.length > 1 ? ` 외 ${names.length - 1}명` : ""}`;

  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      aria-label="보냈는지 확인"
      // Esc 키로는 닫지 않아요. 두 버튼 중 하나로 답해야 해요.
      onCancel={(event) => event.preventDefault()}
      onClose={open}
      className="sheet-up mx-auto mb-6 mt-auto w-[calc(100%-40px)] max-w-[536px] flex-col gap-2 rounded-xl bg-background p-4 text-foreground outline-none backdrop:bg-[rgb(0_17_20/0.4)] open:flex overflow-visible"
    >
      {/* 상자 안에 둬야 어두운 배경 위에서도 보여요. */}
      <p
        role="status"
        className={
          toast
            ? "absolute inset-x-0 bottom-full mb-3 flex items-center gap-3 rounded-xl bg-foreground/80 backdrop-blur-sm px-5 py-4 font-bold text-background"
            : "sr-only"
        }
      >
        {toast && (
          <>
            <Berry />
            주소를 복사했어요.
          </>
        )}
      </p>
      <MessageArt />
      <p className="break-keep font-bold">기사님께 문자를 보내셨나요?</p>
      <p className="text-small text-sub">
        {names.length}건 · {who}
      </p>
      <label className="flex flex-col gap-1">
        <span className="text-small text-sub">
          블루베리 1kg 가격 (택배비 제외)
        </span>
        <span className="relative flex items-center">
          <input
            type="text"
            inputMode="numeric"
            autoComplete="off"
            aria-label="블루베리 1kg 가격 (원)"
            value={price}
            onChange={(event) => setPrice(formatDigits(event.target.value))}
            className={`${FIELD} min-h-12 w-full pr-10 text-right`}
          />
          <span className="pointer-events-none absolute right-3 text-sub">
            원
          </span>
        </span>
      </label>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={onNotSent}
          // 테두리 버튼으로 "보냈어요"보다 덜 눈에 띄게 해요. 눌리는 버튼이에요.
          className="min-h-14 flex-1 cursor-pointer rounded-lg border border-line-strong bg-background px-4 font-bold"
        >
          아직이요
        </button>
        <button
          type="button"
          onClick={() => {
            try {
              localStorage.setItem(PRICE_KEY, price.replace(/\D/g, ""));
            } catch {
              // 저장하지 못해도 보내는 데는 문제없어요.
            }
            onSent(price);
          }}
          className={`${PRIMARY} flex-1`}
        >
          보냈어요
        </button>
      </div>
    </dialog>
  );
}
