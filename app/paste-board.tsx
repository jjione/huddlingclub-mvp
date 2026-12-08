"use client";

import { useState, useSyncExternalStore } from "react";
import {
  clearDraft,
  getDraft,
  getSaveFailed,
  subscribe,
  updateDraft,
} from "@/lib/draft-store";
import { formatHeader, formatOrder, parseOrders } from "@/lib/parse-orders";

const BUTTON = "rounded border border-gray-400 px-3 py-1";

// 붙여넣은 글은 이 휴대폰 안에만 있어요. 서버나 DB로 보내지 않아요.
export function PasteBoard() {
  // 서버에서는 휴대폰에 저장한 내용을 알 수 없어서 null이에요.
  const draft = useSyncExternalStore(subscribe, getDraft, () => null);
  const saveFailed = useSyncExternalStore(subscribe, getSaveFailed, () => false);
  const [confirming, setConfirming] = useState(false);

  if (!draft) return <p>불러오는 중…</p>;

  const { text, orders, unparsed } = draft;
  const hasList = orders.length > 0 || unparsed.length > 0;

  function add() {
    const parsed = parseOrders(text);
    updateDraft((previous) => ({
      text: "",
      orders: [
        ...previous.orders,
        ...parsed.orders.map((order) => ({ id: crypto.randomUUID(), order })),
      ],
      unparsed: [
        ...previous.unparsed,
        ...parsed.unparsed.map((block) => ({
          id: crypto.randomUUID(),
          text: block,
        })),
      ],
    }));
    setConfirming(false);
  }

  function removeOrder(id: string) {
    updateDraft((previous) => ({
      ...previous,
      orders: previous.orders.filter((item) => item.id !== id),
    }));
  }

  function removeUnparsed(id: string) {
    updateDraft((previous) => ({
      ...previous,
      unparsed: previous.unparsed.filter((item) => item.id !== id),
    }));
  }

  function clearAll() {
    clearDraft();
    setConfirming(false);
  }

  return (
    <div className="flex flex-col gap-4">
      <textarea
        value={text}
        onChange={(event) => {
          const value = event.target.value;
          updateDraft((previous) => ({ ...previous, text: value }));
        }}
        aria-label="받은 주문 문자"
        placeholder="받은 주문 문자를 붙여넣고 추가하기를 누르세요. 여러 건이면 주문 사이를 한 줄 띄워 주세요."
        rows={6}
        spellCheck={false}
        autoComplete="off"
        className="rounded border border-gray-400 p-2"
      />
      <button
        type="button"
        onClick={add}
        disabled={!text.trim()}
        className="rounded bg-foreground p-2 text-background disabled:opacity-50"
      >
        추가하기
      </button>

      {saveFailed && (
        <p role="alert" className="text-red-600">
          임시 저장을 못 했어요. 화면을 닫으면 내용이 사라질 수 있어요.
        </p>
      )}

      {hasList && (
        <section aria-label="전달 문자" className="flex flex-col gap-3">
          <h2 className="font-bold">
            {formatHeader(orders.length, new Date())}
          </h2>
          {orders.map(({ id, order }, index) => (
            <div
              key={id}
              className="flex items-start justify-between gap-2 rounded border border-gray-400 p-2"
            >
              <p className="whitespace-pre-wrap">
                {formatOrder(order, index + 1)}
              </p>
              <button
                type="button"
                onClick={() => removeOrder(id)}
                aria-label={`${index + 1}번 주문 빼기`}
                className={`${BUTTON} shrink-0`}
              >
                빼기
              </button>
            </div>
          ))}
        </section>
      )}

      {unparsed.length > 0 && (
        <section aria-label="정리하지 못한 글" className="flex flex-col gap-3">
          <h2 className="font-bold">
            정리하지 못한 글 {unparsed.length}개 (위에 안 들어갔어요)
          </h2>
          {unparsed.map((item, index) => (
            <div
              key={item.id}
              className="flex items-start justify-between gap-2 rounded border border-dashed border-gray-400 p-2"
            >
              <p className="whitespace-pre-wrap">{item.text}</p>
              <button
                type="button"
                onClick={() => removeUnparsed(item.id)}
                aria-label={`정리하지 못한 글 ${index + 1}번 빼기`}
                className={`${BUTTON} shrink-0`}
              >
                빼기
              </button>
            </div>
          ))}
        </section>
      )}

      {(hasList || text) &&
        (confirming ? (
          <div className="flex items-center gap-2">
            <p className="flex-1">정말 모두 지울까요?</p>
            <button type="button" onClick={clearAll} className={BUTTON}>
              지우기
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className={BUTTON}
            >
              취소
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className={`${BUTTON} self-start`}
          >
            모두 비우기
          </button>
        ))}
    </div>
  );
}
