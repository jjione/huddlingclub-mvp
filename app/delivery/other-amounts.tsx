"use client";

import { Icon } from "@/app/icons";
import { Berries } from "@/app/berry";
import { useEffect, useRef, useState, useTransition } from "react";
import {
  deleteOtherAmount,
  saveOtherAmount,
  type SaveResult,
} from "@/app/delivery/actions";
import { FIELD, PRIMARY, TEXT_BUTTON } from "@/app/ui";
import { OTHER_KINDS, wonLabel, type OtherKind } from "@/lib/delivery-setup";
import { gramsToKgText } from "@/lib/harvest";
import { formatDigits } from "@/lib/sale-price";
import { kgLabel } from "@/lib/totals";

export type OtherItem = {
  kind: OtherKind;
  grams: number;
  // 직접 배송으로 받은 금액(원)
  amount?: number | null;
};

// 그날 "그 밖의 양" (S28, D26): 후숙으로 남긴 양, 직접 배송한 양 등.
// 알약을 누르면 고치거나 지우고, "+"로 종류를 골라 더해요. 남은 양에서 빠져요.
export function OtherAmounts({
  day,
  items,
  openDirect = false,
}: {
  day: string;
  items: OtherItem[];
  // 통계의 "미기재 금액"을 눌러 오면 직접 배송의 금액 칸을 바로 열어요.
  openDirect?: boolean;
}) {
  const direct = openDirect
    ? items.find((item) => item.kind === "직접 배송")
    : undefined;
  // 고르는 중인 칸: 새로 더하는 중이면 existing=false
  const [picked, setPicked] = useState<{
    kind: OtherKind;
    existing: boolean;
  } | null>(direct ? { kind: direct.kind, existing: true } : null);
  const [text, setText] = useState(direct ? gramsToKgText(direct.grams) : "");
  const [won, setWon] = useState(
    direct?.amount != null ? direct.amount.toLocaleString("ko-KR") : "",
  );
  const [message, setMessage] = useState("");
  const [amountFirst, setAmountFirst] = useState(openDirect);
  const [pending, startTransition] = useTransition();
  // 금액을 안 적어서 고치러 온 경우: 다른 "미기재" 칸처럼 직접 배송 알약을 빨간 테두리로 알려요.
  const needsAmount = direct !== undefined && direct.amount == null;
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (needsAmount) box.current?.scrollIntoView({ block: "center" });
  }, [needsAmount]);

  const unused = OTHER_KINDS.filter(
    (kind) => !items.some((item) => item.kind === kind),
  );

  function run(job: () => Promise<SaveResult>) {
    setMessage("");
    startTransition(async () => {
      try {
        const result = await job();
        if (result.ok) {
          setPicked(null);
          return;
        }
        setMessage(result.message);
      } catch {
        // 인터넷이 끊긴 경우 등
        setMessage("저장하지 못했어요. 다시 시도해 주세요.");
      }
    });
  }

  return (
    <div ref={box} className="flex flex-col gap-2">
      <div>
        <div className="flex min-h-10 items-center gap-2">
          <span className="text-sub">기타</span>
          {unused.length > 0 && !picked && (
            <button
              type="button"
              aria-label="기타 추가"
              className="relative flex size-6 cursor-pointer after:absolute after:-inset-2.5 items-center justify-center rounded-full border border-line-strong bg-background text-base leading-none"
              onClick={() => {
                setMessage("");
                setText("");
                setWon("");
                setAmountFirst(false);
                setPicked({ kind: unused[0], existing: false });
              }}
            >
              <Icon name="plus" className="size-4" />
            </button>
          )}
          <span className="ml-auto">
            {kgLabel(items.reduce((sum, item) => sum + item.grams, 0))}
          </span>
        </div>
        {items.length > 0 && (
          <div className="flex flex-wrap gap-2 pb-1">
            {items.map((item) => (
              <button
                key={item.kind}
                type="button"
                aria-label={`${item.kind} ${kgLabel(item.grams)} 수정`}
                aria-pressed={picked?.kind === item.kind}
                className={`relative cursor-pointer rounded-full border bg-background px-3 py-1 text-small after:absolute after:inset-x-0 after:-inset-y-2 ${
                  needsAmount &&
                  item.kind === "직접 배송" &&
                  item.amount == null
                    ? "fix-blink border-error"
                    : picked?.kind === item.kind
                      ? "border-foreground"
                      : "border-line-strong"
                }`}
                onClick={() => {
                  setMessage("");
                  setText(gramsToKgText(item.grams));
                  setWon(item.amount?.toLocaleString("ko-KR") ?? "");
                  setAmountFirst(
                    item.kind === "직접 배송" && item.amount == null,
                  );
                  setPicked({ kind: item.kind, existing: true });
                }}
              >
                {item.kind} {kgLabel(item.grams)}
                {item.amount != null && ` · ${wonLabel(item.amount)}`}
                {/* 입력칸이 열려 있으면 이미 적는 중이라 숨겨요. */}
                {item.kind === "직접 배송" &&
                  item.amount == null &&
                  picked?.kind !== item.kind && (
                    <>
                      {" · "}
                      <span className="text-small text-error underline">
                        금액 없음
                      </span>
                    </>
                  )}
              </button>
            ))}
          </div>
        )}
      </div>

      {picked && (
        <form
          className="flex flex-col gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            run(() => saveOtherAmount(day, picked.kind, text, won));
          }}
        >
          {!picked.existing && (
            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-label="종류"
            >
              {unused.map((kind) => (
                <button
                  key={kind}
                  type="button"
                  aria-pressed={picked.kind === kind}
                  className={`relative cursor-pointer rounded-full border bg-background px-3 py-1 after:absolute after:inset-x-0 after:-inset-y-1.5 ${
                    picked.kind === kind
                      ? "border-foreground"
                      : "border-line-strong"
                  }`}
                  onClick={() => setPicked({ kind, existing: false })}
                >
                  {kind}
                </button>
              ))}
            </div>
          )}
          <div className="flex items-center gap-2">
            {picked.existing && <span>{picked.kind}</span>}
            <input
              type="text"
              inputMode="decimal"
              autoComplete="off"
              autoFocus={!amountFirst}
              aria-label={`${picked.kind} 양 (kg)`}
              placeholder="양 (예: 3 또는 2.5)"
              value={text}
              onChange={(event) => {
                setMessage("");
                setText(event.target.value);
              }}
              disabled={pending}
              className={`${FIELD} min-h-12 min-w-0 flex-1 bg-background`}
            />
            <span>kg</span>
          </div>
          {picked.kind === "직접 배송" && (
            <div className="flex items-center gap-2">
              <input
                type="text"
                inputMode="numeric"
                autoComplete="off"
                autoFocus={amountFirst}
                aria-label="받은 금액 (원)"
                placeholder="받은 금액"
                value={won}
                onChange={(event) => {
                  setMessage("");
                  setWon(formatDigits(event.target.value));
                }}
                disabled={pending}
                className={`${FIELD} min-h-12 min-w-0 flex-1 bg-background`}
              />
              <span>원</span>
            </div>
          )}
          {message && (
            <p role="alert" className="text-small text-error">
              {message}
            </p>
          )}
          <div className="flex items-center justify-between gap-2">
            {picked.existing ? (
              <button
                type="button"
                className={`${TEXT_BUTTON} text-error`}
                disabled={pending}
                onClick={() => run(() => deleteOtherAmount(day, picked.kind))}
              >
                지우기
              </button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <button
                type="button"
                className={TEXT_BUTTON}
                disabled={pending}
                onClick={() => {
                  setPicked(null);
                  setMessage("");
                }}
              >
                취소
              </button>
              <button
                type="submit"
                className={PRIMARY}
                disabled={pending || text.trim() === ""}
              >
                {pending ? (
                  <>
                    저장 중 <Berries />
                  </>
                ) : (
                  "저장"
                )}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
