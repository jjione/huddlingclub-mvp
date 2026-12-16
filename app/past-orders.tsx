"use client";

import { useState } from "react";
import { getPastOrders } from "@/app/actions";
import { orderLines, type Order } from "@/lib/parse-orders";
import type { PastOrder } from "@/lib/sent-history";

const BUTTON = "rounded border border-gray-400 px-3 py-1 disabled:opacity-50";
const SHOWN = 20;

const sentDay = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "numeric",
  day: "numeric",
});

const squash = (value: string) => value.replace(/\s/g, "").toLowerCase();

// 이름·주소·보내는 사람은 글자로, 전화번호는 숫자 4자리부터 찾아요.
function matches({ order }: PastOrder, query: string) {
  const word = squash(query);
  if (/^[\d-]+$/.test(word)) {
    const digits = word.replace(/-/g, "");
    if (digits.length >= 4) {
      return order.phone.replace(/\D/g, "").includes(digits);
    }
  }
  return [order.name, order.sender, order.address].some((value) =>
    squash(value).includes(word),
  );
}

export const samePerson = (a: Order, b: Order) =>
  squash(a.name) === squash(b.name) &&
  a.phone.replace(/\D/g, "") === b.phone.replace(/\D/g, "") &&
  squash(a.address) === squash(b.address);

// 지난 주문에서 찾아 다시 담아요 (D16). 누르기 전에는 아무것도 불러오지 않고,
// 불러온 목록은 이 화면에만 두며 휴대폰에 저장하지 않아요.
export function PastOrders({
  added,
  onPick,
}: {
  // 지금 목록에 있는 주문
  added: Order[];
  onPick: (text: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [list, setList] = useState<PastOrder[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");

  async function load() {
    setFailed(false);
    const result = await getPastOrders().catch(() => null);
    if (result) setList(result);
    else setFailed(true);
  }

  function toggle() {
    setOpen(!open);
    setQuery("");
    // 열 때마다 새로 불러와서, 고치거나 삭제한 기록이 남지 않게 해요.
    setList(null);
    if (!open) load();
  }

  const found =
    list && query.trim() ? list.filter((past) => matches(past, query)) : [];

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        className={`${BUTTON} p-2`}
      >
        {open ? "지난 주문 닫기" : "지난 주문에서 찾기"}
      </button>

      {open && (
        <section
          aria-label="지난 주문 찾기"
          className="flex flex-col gap-2 rounded bg-gray-500/10 p-2"
        >
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="이름이나 전화번호 뒷자리"
            placeholder="이름이나 전화번호 뒷자리"
            autoComplete="off"
            autoFocus
            className="rounded border border-gray-400 bg-background p-2"
          />

          {failed ? (
            <div className="flex items-center justify-between gap-2">
              <p role="alert" className="text-sm text-red-600">
                지난 주문을 불러오지 못했어요.
              </p>
              <button type="button" onClick={load} className={BUTTON}>
                다시
              </button>
            </div>
          ) : !list ? (
            <p className="text-sm">불러오는 중…</p>
          ) : !query.trim() ? null : found.length === 0 ? (
            <p role="status" className="text-sm">
              찾는 주문이 없어요.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {found.slice(0, SHOWN).map(({ id, order, sentAt }) => {
                const inList = added.some((other) => samePerson(other, order));
                return (
                  <li key={id}>
                    {/* 카드 어디를 눌러도 담겨요. 몇 번이든 누를 수 있어요. */}
                    <button
                      type="button"
                      // 우편번호는 빼고 담아서, 주소를 고쳐도 옛 번호가 안 남게 해요.
                      onClick={() => {
                        onPick(
                          orderLines({ ...order, postcode: "" }).join("\n"),
                        );
                        // 담은 주문이 바로 보이게 목록을 닫아요.
                        toggle();
                      }}
                      className="flex w-full cursor-pointer flex-col rounded border border-gray-400 bg-background p-2 text-left hover:border-foreground hover:bg-gray-500/20 active:bg-gray-500/30"
                    >
                      <span className="whitespace-pre-wrap break-words">
                        {orderLines(order).join("\n")}
                      </span>
                      <span className="text-sm text-gray-500">
                        마지막 보낸 날 {sentDay.format(new Date(sentAt))}
                        {inList && " · 목록에 담겨 있어요"}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {found.length > SHOWN && (
            <p className="text-sm">
              {found.length}건 중 {SHOWN}건만 보여요. 더 적어 주세요.
            </p>
          )}
        </section>
      )}
    </div>
  );
}
