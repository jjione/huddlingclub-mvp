"use client";

import { useState } from "react";
import {
  formatHeader,
  formatOrder,
  parseOrders,
  type ParseResult,
} from "@/lib/parse-orders";

// 붙여넣은 글은 이 화면 안에만 있어요. 서버나 DB로 보내지 않아요.
export function PasteBoard() {
  const [text, setText] = useState("");
  const [result, setResult] = useState<(ParseResult & { header: string }) | null>(
    null,
  );

  function organize() {
    const parsed = parseOrders(text);
    setResult({
      ...parsed,
      header: formatHeader(parsed.orders.length, new Date()),
    });
  }

  function clear() {
    setText("");
    setResult(null);
  }

  return (
    <div className="flex flex-col gap-4">
      <textarea
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setResult(null);
        }}
        aria-label="받은 주문 문자"
        placeholder="받은 주문 문자를 그대로 붙여넣으세요. 주문 사이는 한 줄 띄워 주세요."
        rows={10}
        spellCheck={false}
        autoComplete="off"
        className="rounded border border-gray-400 p-2"
      />
      <div className="flex gap-2">
        <button
          type="button"
          onClick={organize}
          disabled={!text.trim()}
          className="flex-1 rounded bg-foreground p-2 text-background disabled:opacity-50"
        >
          정리하기
        </button>
        <button
          type="button"
          onClick={clear}
          disabled={!text}
          className="rounded border border-gray-400 px-3 disabled:opacity-50"
        >
          비우기
        </button>
      </div>

      {result && (
        <section aria-label="전달 문자" className="flex flex-col gap-3">
          <h2 className="font-bold">{result.header}</h2>
          {result.orders.map((order, index) => (
            <p
              key={index}
              className="whitespace-pre-wrap rounded border border-gray-400 p-2"
            >
              {formatOrder(order, index + 1)}
            </p>
          ))}
        </section>
      )}

      {result && result.unparsed.length > 0 && (
        <section aria-label="정리하지 못한 글" className="flex flex-col gap-3">
          <h2 className="font-bold">
            정리하지 못한 글 {result.unparsed.length}개 (위에 안 들어갔어요)
          </h2>
          {result.unparsed.map((block, index) => (
            <p
              key={index}
              className="whitespace-pre-wrap rounded border border-dashed border-gray-400 p-2"
            >
              {block}
            </p>
          ))}
        </section>
      )}
    </div>
  );
}
