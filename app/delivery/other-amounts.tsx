"use client";

import { Icon } from "@/app/icons";
import { Saving } from "@/app/berry";
import { useEffect, useRef, useState, useTransition } from "react";
import {
  deleteOtherAmount,
  saveOtherAmount,
  type SaveResult,
} from "@/app/delivery/actions";
import { FIELD, PRIMARY, SHORT_DIVIDER, TEXT_BUTTON } from "@/app/ui";
import { OTHER_KINDS, wonLabel, type OtherKind } from "@/lib/delivery-setup";
import { gramsToKgText } from "@/lib/harvest";
import { formatDigits } from "@/lib/sale-price";
import { kgLabel } from "@/lib/totals";
import { SAVE_FAILED } from "@/lib/messages";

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
  pick,
}: {
  day: string;
  items: OtherItem[];
  // 통계의 "미기재 금액"을 눌러 오면 직접 배송의 금액 칸을 바로 열어요.
  openDirect?: boolean;
  // 통계에서 눌러 온 종류. 알약을 펼치고 그 알약이 두 번 깜빡여요.
  pick?: OtherKind;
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
  // 삭제를 한 번 더 묻는 중인 종류
  const [asking, setAsking] = useState<OtherKind | null>(null);
  const [amountFirst, setAmountFirst] = useState(openDirect);
  const [pending, startTransition] = useTransition();
  // 적은 알약을 펼쳤는지. 금액이 빠진 직접 배송이 있으면 처음부터 펼쳐요.
  const [open, setOpen] = useState(
    openDirect ||
      pick !== undefined ||
      items.some((item) => item.kind === "직접 배송" && item.amount == null),
  );
  // 금액을 안 적어서 고치러 온 경우: 다른 "미기재" 칸처럼 직접 배송 알약을 빨간 테두리로 알려요.
  const needsAmount = direct !== undefined && direct.amount == null;
  const box = useRef<HTMLDivElement>(null);
  const point = needsAmount || pick !== undefined;
  useEffect(() => {
    if (point) box.current?.scrollIntoView({ block: "center" });
  }, [point]);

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
        setMessage(SAVE_FAILED);
      }
    });
  }

  function add() {
    setMessage("");
    setText("");
    setWon("");
    setAmountFirst(false);
    setPicked({ kind: unused[0], existing: false });
  }

  // "기타" 칸 전체를 눌러요. 적은 것이 없으면 바로 입력칸, 있으면 알약을 펼치거나 접어요.
  function toggle() {
    if (items.length === 0) {
      if (picked) setPicked(null);
      else add();
      return;
    }
    if (open) setPicked(null);
    setOpen(!open);
  }

  const shown = open && items.length > 0;
  const total = kgLabel(items.reduce((sum, item) => sum + item.grams, 0));

  // 세 칸 중 셋째 칸과, 그 아래 한 줄을 다 쓰는 펼침 칸
  return (
    <>
      <button
        type="button"
        aria-label={`기타 ${total} ${items.length === 0 ? "추가" : "보기"}`}
        aria-expanded={shown || picked !== null}
        className={`flex min-h-12 cursor-pointer flex-col items-center justify-center gap-0.5 py-2 ${SHORT_DIVIDER}`}
        onClick={toggle}
      >
        <span className="flex items-center gap-1 text-small text-sub">
          기타
          <Icon
            name="down"
            className={`size-4 transition-transform ${shown || picked ? "rotate-180" : ""}`}
          />
        </span>
        <span className={items.length === 0 ? "text-sub" : "font-semibold"}>
          {total}
        </span>
      </button>
      {(shown || picked) && (
        <div
          ref={box}
          className="col-span-3 flex flex-col gap-2 border-t border-line pt-2"
        >
          {shown && (
            <div className="flex flex-wrap gap-2 pb-1">
              {items.map((item) => (
                <button
                  key={item.kind}
                  type="button"
                  aria-label={`${item.kind} ${kgLabel(item.grams)} 수정`}
                  aria-pressed={picked?.kind === item.kind}
                  className={`relative cursor-pointer rounded-full border px-3 py-2 text-small after:absolute after:inset-x-0 after:-inset-y-2 ${
                    needsAmount &&
                    item.kind === "직접 배송" &&
                    item.amount == null
                      ? "fix-blink border-error bg-background"
                      : picked?.kind === item.kind
                        ? "border-primary bg-primary-soft text-on-primary-soft"
                        : item.kind === pick
                          ? "pick-blink border-primary bg-background"
                          : "border-line-strong bg-background"
                  }`}
                  onClick={() => {
                    setMessage("");
                    setAsking(null);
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
              {unused.length > 0 && !picked && (
                <button
                  type="button"
                  aria-label="기타 추가"
                  className="relative flex cursor-pointer items-center gap-1 rounded-full border border-dashed border-line-strong bg-background px-3 py-2 text-small text-sub after:absolute after:inset-x-0 after:-inset-y-2"
                  onClick={add}
                >
                  <Icon name="plus" className="size-4" />
                  추가
                </button>
              )}
            </div>
          )}

          {picked && (
            <form
              className="flex flex-col gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                setOpen(true);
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
                      className={`relative cursor-pointer rounded-full border px-3 py-2 after:absolute after:inset-x-0 after:-inset-y-1.5 ${
                        picked.kind === kind
                          ? "border-primary bg-primary-soft text-on-primary-soft"
                          : "border-line-strong bg-background"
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
              {picked.existing && asking === picked.kind ? (
                <div
                  role="alertdialog"
                  aria-label="삭제 확인"
                  className="flex items-center justify-end gap-2"
                >
                  <p className="flex-1">{picked.kind} 기록을 삭제할까요?</p>
                  <button
                    type="button"
                    className={TEXT_BUTTON}
                    disabled={pending}
                    onClick={() => setAsking(null)}
                  >
                    취소
                  </button>
                  <button
                    type="button"
                    className={`${TEXT_BUTTON} text-error`}
                    disabled={pending}
                    onClick={() =>
                      run(() => deleteOtherAmount(day, picked.kind))
                    }
                  >
                    삭제
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2">
                  {picked.existing ? (
                    <button
                      type="button"
                      className={`${TEXT_BUTTON} text-sub`}
                      disabled={pending}
                      onClick={() => setAsking(picked.kind)}
                    >
                      삭제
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
                      {pending ? <Saving /> : "저장"}
                    </button>
                  </div>
                </div>
              )}
            </form>
          )}
        </div>
      )}
    </>
  );
}
