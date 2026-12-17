"use client";

import { useState, useTransition } from "react";
import { OrderCheckbox } from "@/app/copy-bar";
import { deleteSentOrder, updateSentOrder } from "@/app/history/actions";
import { SessionHint } from "@/app/session-hint";
import { CARD_ACTIONS, CARD_BUTTON, FIELD } from "@/app/ui";
import { analyze, orderLines, type Order } from "@/lib/parse-orders";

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
  label,
  checked,
  onToggle,
  onDone,
}: {
  id: string;
  order: Order;
  label: string;
  checked: boolean;
  onToggle: () => void;
  // 수정·삭제가 끝나면 알릴 말
  onDone: (message: string) => void;
}) {
  const [open, setOpen] = useState(false);
  // 수정 중이면 그 글, 아니면 null
  const [editing, setEditing] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const [failed, setFailed] = useState("");
  // 삭제를 누르면 바로 사라진 것처럼 보여 줘요. 실패하면 다시 나타나요.
  const [gone, setGone] = useState(false);
  const [pending, startTransition] = useTransition();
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
    <li className="flex flex-col gap-2 rounded-xl border border-line-strong px-4 py-2">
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
                // 접으면 삭제 확인은 없던 것으로 해요.
                setAsking(false);
                setFailed("");
              }}
              className="flex min-h-11 min-w-0 flex-1 cursor-pointer flex-wrap content-center items-baseline gap-x-3 text-left leading-relaxed"
            >
              <span className="shrink-0 text-strong font-bold">
                {order.name || "(이름 없음)"}
              </span>
              <span className="min-w-0 flex-1 truncate text-small text-sub">
                {open ? "" : area}
              </span>
              <span className="shrink-0">{order.weight}</span>
            </button>
          </div>
          {open && (
            <p className="whitespace-pre-wrap break-words leading-relaxed">
              {details.join("\n")}
            </p>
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
          className={FIELD}
        />
      )}

      {read?.keepText && (
        <p role="alert" className="text-small text-error">
          저장할 수 없어요: {read.problems.join(" ")}
        </p>
      )}
      {read && !read.keepText && read.problems.length > 0 && (
        <p className="text-small text-sub">
          {read.problems.join(" ")}
        </p>
      )}
      {asking && (
        <p className="text-small text-error">
          이 기록을 삭제할까요?
        </p>
      )}
      {failed && (
        <div role="alert" className="flex flex-col gap-2 rounded-lg border border-line-strong p-3">
          <p className="text-small text-error">{failed}</p>
          <SessionHint href="/history" note="고친 글은 없어져요." />
        </div>
      )}

      {(open || editing !== null) && (
      <div className={`${CARD_ACTIONS} mb-0`}>
        {editing !== null ? (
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
              {pending ? "저장 중…" : "수정 완료"}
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
                setEditing(orderLines(order).join("\n"));
              }}
              aria-label={`${label} 수정`}
              className={CARD_BUTTON}
            >
              수정
            </button>
            <button
              type="button"
              onClick={() => setAsking(true)}
              aria-label={`${label} 삭제`}
              className={CARD_BUTTON}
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
