"use client";

import { Saving } from "@/app/berry";
import { useEffect, useRef, useState, useTransition } from "react";
import { OrderCheckbox } from "@/app/copy-bar";
import {
  deleteSentOrder,
  updateSaleAmount,
  updateSentOrder,
} from "@/app/history/actions";
import { SessionHint } from "@/app/session-hint";
import { CARD_ACTIONS, CARD_BUTTON, FIELD, CARD_LINK } from "@/app/ui";
import { analyze, orderLines, type Order } from "@/lib/parse-orders";
import { parseKgPrice, formatDigits } from "@/lib/sale-price";
import { wonLabel } from "@/lib/delivery-setup";

// 고친 주소의 우편번호를 찾아요. 확실하지 않으면 비워 둬요 (D8).
async function findPostcode(address: string) {
  try {
    const response = await fetch("/api/postcode", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ address }),
      signal: AbortSignal.timeout(12000),
    });
    const result = await response.json();
    return result.status === "found" ? String(result.postcode) : "";
  } catch {
    return "";
  }
}

// 보낸 주문 한 건. 평소에는 한 줄이고, 누르면 펼쳐져 수정·삭제할 수 있어요.
export function HistoryCard({
  id,
  order,
  amount,
  needsAmount = false,
  startOpen = false,
  label,
  checked,
  onToggle,
  onDone,
  sameName,
}: {
  id: string;
  order: Order;
  // 택배 금액(원). 없으면 null (D29)
  amount: number | null;
  // 금액을 적어야 하는 카드 (빨간 테두리)
  needsAmount?: boolean;
  // 처음부터 금액 칸까지 펼쳐요
  startOpen?: boolean;
  label: string;
  checked: boolean;
  onToggle: () => void;
  // 수정·삭제가 끝나면 알릴 말
  onDone: (message: string) => void;
  // 같은 이름이 또 있으면 "더 크게"에서도 주소를 보여 줘요.
  sameName: boolean;
}) {
  const [open, setOpen] = useState(startOpen);
  // 수정 중이면 그 글, 아니면 null
  const [editing, setEditing] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  // 금액을 고치는 중이면 그 글, 아니면 null
  const [amountText, setAmountText] = useState<string | null>(
    startOpen ? "" : null,
  );
  const [failed, setFailed] = useState("");
  // 삭제를 누르면 바로 사라진 것처럼 보여 줘요. 실패하면 다시 나타나요.
  const [gone, setGone] = useState(false);
  const [pending, startTransition] = useTransition();
  // 고칠 첫 카드는 화면 가운데로 옮겨 줘요.
  const card = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (startOpen) card.current?.scrollIntoView({ block: "center" });
  }, [startOpen]);
  // 펼쳤을 때는 이름과 무게 줄을 빼고 보여 줘요 (둘 다 윗줄에 있어요).
  const details = orderLines({ ...order, name: "", weight: "" });
  // 접었을 때는 시·구까지만 보여서 누구인지 알아보게 해요.
  const area = order.address.split(" ").slice(0, 2).join(" ");
  const read = editing === null ? null : analyze(editing);

  function run(
    job: () => Promise<{ ok: boolean }>,
    done: string,
    message: string,
    hide = false,
  ) {
    setFailed("");
    if (hide) setGone(true);
    startTransition(async () => {
      try {
        if ((await job()).ok) {
          setEditing(null);
          onDone(done);
          return;
        }
      } catch {
        // 인터넷이 끊긴 경우 등
      }
      setGone(false);
      setFailed(message);
    });
  }

  async function save(text: string) {
    const next = analyze(text).order;
    let postcode = next.postcode;
    // 주소를 고쳤는데 우편번호가 그대로면, 옛 우편번호는 버리고 다시 찾아요.
    if (next.address !== order.address && postcode === order.postcode) {
      postcode = "";
    }
    if (!postcode && next.address && next.address !== order.address) {
      postcode = await findPostcode(next.address);
    }
    return updateSentOrder(id, text, postcode);
  }

  if (gone) return null;

  return (
    <li
      ref={card}
      data-copy={editing === null ? orderLines(order).join("\n") : undefined}
      // 고치는 중인 카드는 택배 화면처럼 연보라빛 바탕이에요.
      className={`flex flex-col gap-2 rounded-xl border px-4 py-2 ${editing === null ? "bg-background" : "bg-surface"} ${needsAmount ? "fix-blink border-error" : editing === null ? "border-line" : "border-line-strong"}`}
    >
      {editing === null ? (
        <>
          <div className="flex gap-3 [&>label]:self-center">
            <OrderCheckbox
              checked={checked}
              onChange={onToggle}
              label={`${label} 선택`}
            />
            <button
              type="button"
              aria-expanded={open}
              onClick={() => {
                setOpen(!open);
                // 금액을 적어야 하는 카드는 펼치면 바로 금액 칸이 나와요.
                // 접으면 삭제 확인은 없던 것으로 해요.
                setAsking(false);
                setAmountText(!open && needsAmount ? "" : null);
                setFailed("");
              }}
              className="flex min-h-11 min-w-0 flex-1 cursor-pointer flex-wrap content-center items-baseline gap-x-3 text-left leading-relaxed"
            >
              <span className="shrink-0 text-strong font-semibold">
                {order.name || "(이름 없음)"}
              </span>
              {/* "더 크게"에서는 잘리는 주소를 숨기고, 이름이 겹칠 때만 아랫줄에 둬요. */}
              <span
                className={`min-w-0 flex-1 truncate text-small text-sub ${sameName && !open ? "larger:order-last larger:basis-full" : "larger:invisible"}`}
              >
                {open ? "" : area}
              </span>
              {sameName && !open && (
                <span className="hidden flex-1 larger:block" />
              )}
              {needsAmount && (
                <span className="shrink-0 text-small text-error underline">
                  금액 없음
                </span>
              )}
              <span className="shrink-0">{order.weight}</span>
            </button>
          </div>
          {open && (
            <p className="whitespace-pre-wrap break-words leading-relaxed">
              {details.join("\n")}
            </p>
          )}
          {open && amountText === null && !needsAmount && (
            <p className="text-small text-sub">
              금액 {amount === null ? "없음" : wonLabel(amount)}
            </p>
          )}
          {open && amountText !== null && (
            <div className="relative flex items-center">
              <input
                type="text"
                inputMode="numeric"
                autoComplete="off"
                aria-label={`${label} 금액 (원)`}
                value={amountText}
                disabled={pending}
                onChange={(event) =>
                  setAmountText(formatDigits(event.target.value))
                }
                className={`${FIELD} min-h-12 w-full pr-10 text-right`}
              />
              <span className="pointer-events-none absolute right-3 text-sub">
                원
              </span>
            </div>
          )}
        </>
      ) : (
        <textarea
          value={editing}
          onChange={(event) => setEditing(event.target.value)}
          aria-label={`${label} 수정하는 글`}
          rows={Math.max(5, editing.split("\n").length + 1)}
          spellCheck={false}
          autoComplete="off"
          className={`${FIELD} bg-background`}
        />
      )}

      {read?.keepText && (
        <p role="alert" className="text-small text-error">
          저장할 수 없어요: {read.problems.join(" ")}
        </p>
      )}
      {read && !read.keepText && read.problems.length > 0 && (
        <p className="text-small text-sub">{read.problems.join(" ")}</p>
      )}
      {asking && <p className="text-small text-error">이 기록을 삭제할까요?</p>}
      {failed && (
        <div
          role="alert"
          className="flex flex-col gap-2 rounded-lg border border-line-strong p-3"
        >
          <p className="text-small text-error">{failed}</p>
          <SessionHint href="/history" note="고친 글은 없어져요." />
        </div>
      )}

      {(open || editing !== null || amountText !== null) && (
        <div className={`${CARD_ACTIONS} mb-0`}>
          {amountText !== null ? (
            <>
              <button
                type="button"
                disabled={pending}
                onClick={() => {
                  setAmountText(null);
                  setFailed("");
                }}
                className={CARD_BUTTON}
              >
                취소
              </button>
              <button
                type="button"
                disabled={pending || parseKgPrice(amountText) === undefined}
                onClick={() =>
                  run(
                    async () => {
                      const next = parseKgPrice(amountText);
                      if (next === undefined) return { ok: false };
                      const result = await updateSaleAmount(id, next);
                      if (result.ok) setAmountText(null);
                      return result;
                    },
                    "금액을 고쳤어요.",
                    "금액을 고치지 못했어요. 잠시 후 다시 시도해 주세요.",
                  )
                }
                className={CARD_BUTTON}
              >
                {pending ? <Saving /> : "저장"}
              </button>
            </>
          ) : editing !== null ? (
            <>
              <button
                type="button"
                disabled={pending}
                onClick={() => {
                  setEditing(null);
                  setFailed("");
                }}
                className={CARD_BUTTON}
              >
                취소
              </button>
              <button
                type="button"
                disabled={pending || !read || read.keepText || !editing.trim()}
                onClick={() =>
                  run(
                    () => save(editing),
                    "수정했어요.",
                    "수정하지 못했어요. 잠시 후 다시 시도해 주세요.",
                  )
                }
                className={CARD_BUTTON}
              >
                {pending ? <Saving /> : "수정 완료"}
              </button>
            </>
          ) : asking ? (
            <>
              <button
                type="button"
                disabled={pending}
                onClick={() => setAsking(false)}
                className={CARD_BUTTON}
              >
                취소
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() =>
                  run(
                    () => deleteSentOrder(id),
                    "삭제했어요.",
                    "삭제하지 못했어요. 잠시 후 다시 시도해 주세요.",
                    true,
                  )
                }
                className={`${CARD_BUTTON} font-semibold text-error`}
              >
                삭제
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setFailed("");
                  setAmountText(
                    amount === null ? "" : formatDigits(String(amount)),
                  );
                }}
                aria-label={`${label} 금액 고치기`}
                className={CARD_LINK}
              >
                금액
              </button>
              <button
                type="button"
                onClick={() => {
                  setFailed("");
                  setEditing(orderLines(order).join("\n"));
                }}
                aria-label={`${label} 수정`}
                className={CARD_LINK}
              >
                수정
              </button>
              <button
                type="button"
                onClick={() => setAsking(true)}
                aria-label={`${label} 삭제`}
                className={CARD_LINK}
              >
                삭제
              </button>
            </>
          )}
        </div>
      )}
    </li>
  );
}
