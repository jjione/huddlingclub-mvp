"use client";

import { useState, useTransition } from "react";
import { OrderCheckbox } from "@/app/copy-bar";
import { deleteSentOrder, updateSentOrder } from "@/app/history/actions";
import { analyze, orderLines, type Order } from "@/lib/parse-orders";

const BUTTON = "rounded border border-gray-400 px-3 py-1 disabled:opacity-50";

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

// 보낸 주문 한 건. 체크, 수정, 삭제를 할 수 있어요.
export function HistoryCard({
  id,
  order,
  label,
  checked,
  onToggle,
}: {
  id: string;
  order: Order;
  label: string;
  checked: boolean;
  onToggle: () => void;
}) {
  // 수정 중이면 그 글, 아니면 null
  const [editing, setEditing] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const [failed, setFailed] = useState("");
  const [pending, startTransition] = useTransition();
  const shown = orderLines(order).join("\n") || "(읽은 내용이 없는 주문)";
  const read = editing === null ? null : analyze(editing);

  function run(job: () => Promise<{ ok: boolean }>, message: string) {
    setFailed("");
    startTransition(async () => {
      try {
        if ((await job()).ok) {
          setEditing(null);
          return;
        }
      } catch {
        // 인터넷이 끊긴 경우 등
      }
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

  return (
    <li className="flex flex-col gap-2 rounded border p-3">
      {editing === null ? (
        <div className="flex gap-3">
          <OrderCheckbox
            checked={checked}
            onChange={onToggle}
            label={`${label} 선택`}
          />
          <p className="whitespace-pre-wrap break-words">{shown}</p>
        </div>
      ) : (
        <textarea
          value={editing}
          onChange={(event) => setEditing(event.target.value)}
          aria-label={`${label} 수정하는 글`}
          rows={Math.max(5, editing.split("\n").length + 1)}
          spellCheck={false}
          autoComplete="off"
          className="rounded border border-gray-400 p-2"
        />
      )}

      {read?.keepText && (
        <p role="alert" className="text-sm text-red-600">
          저장할 수 없어요: {read.problems.join(" · ")}
        </p>
      )}
      {read && !read.keepText && read.problems.length > 0 && (
        <p className="text-sm text-amber-700">
          {read.problems.join(" · ")} (그대로 저장할 수 있어요)
        </p>
      )}
      {asking && (
        <p className="text-sm text-red-600">
          이 기록을 삭제할까요? 원문도 함께 삭제되고 되살릴 수 없어요.
        </p>
      )}
      {failed && (
        <p role="alert" className="text-sm text-red-600">
          {failed}
        </p>
      )}

      <div className="flex justify-end gap-2 text-sm">
        {editing !== null ? (
          <>
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                setEditing(null);
                setFailed("");
              }}
              className={BUTTON}
            >
              취소
            </button>
            <button
              type="button"
              disabled={pending || !read || read.keepText || !editing.trim()}
              onClick={() =>
                run(
                  () => save(editing),
                  "수정하지 못했어요. 적은 글은 그대로 있어요.",
                )
              }
              className={BUTTON}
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
              className={BUTTON}
            >
              취소
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                run(
                  () => deleteSentOrder(id),
                  "삭제하지 못했어요. 다시 해 주세요.",
                )
              }
              className={`${BUTTON} text-red-600`}
            >
              {pending ? "삭제 중…" : "정말 삭제"}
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
              className={BUTTON}
            >
              수정
            </button>
            <button
              type="button"
              onClick={() => setAsking(true)}
              aria-label={`${label} 삭제`}
              className={BUTTON}
            >
              삭제
            </button>
          </>
        )}
      </div>
    </li>
  );
}
