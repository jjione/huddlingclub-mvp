"use client";

import { useState } from "react";
import { setDelivery } from "@/app/delivery/actions";
import { CARD } from "@/app/ui";
import {
  MAX_PACK_COUNT,
  packLabel,
  storeTotal,
} from "@/lib/delivery-setup";

type Saved = { store: string; grams: number; count: number };

const key = (store: string, grams: number) => `${store}\n${grams}`;

// 매장마다 카드를 만들고, 규격마다 "− 3 +"로 팩 수를 눌러서 적어요 (S24).
export function DeliveryCards({
  day,
  stores,
  sizes,
  saved,
}: {
  day: string;
  stores: string[];
  sizes: number[];
  saved: Saved[];
}) {
  // 눌러서 바꾼 값. 없으면 서버에 저장된 값을 써요.
  const [edits, setEdits] = useState<Record<string, number>>({});
  const [message, setMessage] = useState("");

  if (stores.length === 0 || sizes.length === 0) return null;

  const from = new Map(saved.map((row) => [key(row.store, row.grams), row.count]));
  const countOf = (store: string, grams: number) =>
    edits[key(store, grams)] ?? from.get(key(store, grams)) ?? 0;

  async function change(store: string, grams: number, next: number) {
    const before = countOf(store, grams);
    if (next < 0 || next > MAX_PACK_COUNT || next === before) return;
    setMessage("");
    setEdits((all) => ({ ...all, [key(store, grams)]: next }));
    try {
      const result = await setDelivery(day, store, grams, next);
      if (result.ok) return;
      setMessage(result.message);
    } catch {
      setMessage("저장하지 못했어요. 다시 시도해 주세요.");
    }
    // 저장에 실패하면 누르기 전 숫자로 되돌려요.
    setEdits((all) => ({ ...all, [key(store, grams)]: before }));
  }

  return (
    <section aria-label="그날 납품" className="flex flex-col gap-3 pb-3">
      {stores.map((store) => {
        const total = storeTotal(
          sizes.map((grams) => ({ grams, count: countOf(store, grams) })),
        );
        return (
          <div key={store} className={`${CARD} flex flex-col gap-2`}>
            <h2 className="text-strong">{store}</h2>
            {sizes.map((grams) => {
              const count = countOf(store, grams);
              return (
                <div key={grams} className="flex items-center justify-between">
                  <span>{packLabel(grams)}</span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      aria-label={`${store} ${packLabel(grams)} 팩 줄이기`}
                      className="flex size-12 cursor-pointer items-center justify-center rounded-xl border border-line-strong text-xl disabled:opacity-40"
                      disabled={count === 0}
                      onClick={() => change(store, grams, count - 1)}
                    >
                      −
                    </button>
                    <span
                      aria-label={`${store} ${packLabel(grams)} 팩 수`}
                      className="min-w-8 text-center text-number font-extrabold"
                    >
                      {count}
                    </span>
                    <button
                      type="button"
                      aria-label={`${store} ${packLabel(grams)} 팩 늘리기`}
                      className="flex size-12 cursor-pointer items-center justify-center rounded-xl border border-line-strong text-xl disabled:opacity-40"
                      disabled={count >= MAX_PACK_COUNT}
                      onClick={() => change(store, grams, count + 1)}
                    >
                      +
                    </button>
                  </div>
                </div>
              );
            })}
            {total > 0 && (
              <p className="border-t border-line pt-2 text-right text-strong">
                합계 {total.toLocaleString("ko-KR")}g
              </p>
            )}
          </div>
        );
      })}
      {message && (
        <p role="alert" className="text-small text-error">
          {message}
        </p>
      )}
    </section>
  );
}
