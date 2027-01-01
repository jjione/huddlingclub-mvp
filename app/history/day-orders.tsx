"use client";

import { Art, DiaryArt } from "@/app/berry";
import { useCallback, useState } from "react";
import { CopyBar, useSelection } from "@/app/copy-bar";
import { HistoryCard } from "@/app/history/history-card";
import { Toast } from "@/app/toast";
import { formatOrder, type Order } from "@/lib/parse-orders";
import { kgLabel } from "@/lib/totals";

// 하루치 보낸 주문. 체크해서 같은 주문을 다시 복사할 수 있어요.
export function HistoryList({
  orders,
  total,
  fix = false,
}: {
  orders: { id: string; order: Order; amount: number | null }[];
  total: { grams: number; unknown: number };
  // 통계에서 금액을 적으러 온 경우
  fix?: boolean;
}) {
  // 금액이 없는 첫 주문은 펼친 채로 보여 줘요.
  const firstMissing = fix
    ? orders.find(({ amount }) => amount === null)?.id
    : undefined;
  const selection = useSelection(orders.map(({ id }) => id));
  // 수정·삭제가 끝났다는 알림
  const [notice, setNotice] = useState("");
  const clearNotice = useCallback(() => setNotice(""), []);
  const toast = <Toast message={notice} onDone={clearNotice} />;

  if (!orders.length) {
    return (
      <>
        <p className="py-6 text-center text-sub">
          <DiaryArt />이 날은 보낸 택배가 없어요.
        </p>
        {toast}
      </>
    );
  }

  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-strong font-bold">
        {/* 주문 붙여넣기의 제목과 같은 블루베리 한 알 */}
        <Art
          name="berry-count"
          width={28}
          height={28}
          className="mr-1.5 inline-block align-middle"
        />
        택배 {orders.length}건 · {kgLabel(total.grams)}
        {total.unknown > 0 && ` (무게 미확인 ${total.unknown}건)`}
      </h3>
      <CopyBar
        total={orders.length}
        count={selection.selected.length}
        onToggleAll={selection.toggleAll}
        makeBodies={() =>
          orders
            .filter(({ id }) => selection.has(id))
            .map(({ order }, index) => formatOrder(order, index + 1))
        }
      />
      <ul className="flex flex-col gap-3">
        {orders.map(({ id, order, amount }, index) => (
          <HistoryCard
            key={id}
            id={id}
            order={order}
            amount={amount}
            needsAmount={fix && amount === null}
            startOpen={id === firstMissing}
            label={`${index + 1}번째 주문 ${order.name}`}
            sameName={orders.some(
              (other) => other.id !== id && other.order.name === order.name,
            )}
            checked={selection.has(id)}
            onToggle={() => selection.toggle(id)}
            onDone={setNotice}
          />
        ))}
      </ul>
      {toast}
    </section>
  );
}
