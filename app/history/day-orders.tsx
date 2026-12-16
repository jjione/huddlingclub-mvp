"use client";

import { CopyBar, OrderCheckbox, useSelection } from "@/app/copy-bar";
import { formatOrder, orderLines, type Order } from "@/lib/parse-orders";

// 하루치 보낸 주문. 체크해서 같은 주문을 다시 복사할 수 있어요.
export function HistoryList({
  orders,
}: {
  orders: { id: string; order: Order }[];
}) {
  const selection = useSelection(orders.map(({ id }) => id));

  return (
    <section className="flex flex-col gap-2">
      <p>총 {orders.length}건</p>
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
      <ul className="flex flex-col gap-2">
        {orders.map(({ id, order }, index) => (
          <li key={id} className="flex gap-3 rounded border p-3">
            <OrderCheckbox
              checked={selection.has(id)}
              onChange={() => selection.toggle(id)}
              label={`${index + 1}번째 주문 ${order.name} 선택`}
            />
            <p className="whitespace-pre-wrap break-words">
              {orderLines(order).join("\n") || "(읽은 내용이 없는 주문)"}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
