"use client";

import { Art, Berries } from "@/app/berry";
import { useRef, useState } from "react";
import { getPastOrders } from "@/app/actions";
import { Icon } from "@/app/icons";
import { ReloadIcon } from "@/app/reload-icon";
import { SessionHint } from "@/app/session-hint";
import { CARD, ERROR_BOX, TEXT_BUTTON } from "@/app/ui";
import { orderLines, type Order } from "@/lib/parse-orders";
import type { PastOrder } from "@/lib/sent-history";

const SHOWN = 20;

const sentDay = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "long",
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

// 지난 주문에서 찾아 다시 담아요 (D16). 검색 상자를 누르기 전에는 아무것도 불러오지 않고,
// 불러온 목록은 이 화면에만 두며 휴대폰에 저장하지 않아요.
export function PastOrders({
  added,
  onPick,
  onSearching,
}: {
  // 지금 목록에 있는 주문
  added: Order[];
  onPick: (text: string) => void;
  // 검색 중인지. 아래의 빈 화면 그림을 숨기는 데 써요.
  onSearching: (searching: boolean) => void;
}) {
  const [list, setList] = useState<PastOrder[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);

  async function load() {
    setFailed(false);
    const result = await getPastOrders().catch(() => null);
    if (result) setList(result);
    else setFailed(true);
  }

  function close() {
    setQuery("");
    onSearching(false);
    setList(null);
    setFailed(false);
  }

  const found =
    list && query.trim() ? list.filter((past) => matches(past, query)) : [];

  return (
    <div className="flex flex-col gap-2">
      <div className="flex min-h-12 items-center gap-2 rounded-lg border border-line-strong bg-background px-3 focus-within:border-primary focus-within:ring-1 focus-within:ring-primary">
        <input
          ref={input}
          type="search"
          value={query}
          // 새로 찾기 시작할 때마다 불러와서, 고치거나 삭제한 기록이 남지 않게 해요.
          onFocus={() => {
            if (!query) load();
          }}
          onChange={(event) => {
            setQuery(event.target.value);
            onSearching(Boolean(event.target.value.trim()));
          }}
          aria-label="지난 주문 검색"
          placeholder="지난 주문 이름, 주소, 연락처 검색"
          autoComplete="off"
          // 브라우저의 파란 X는 숨기고, 아래에 같은 모양의 X를 둬요.
          className="min-w-0 flex-1 bg-transparent py-3 outline-none placeholder:text-sub [&::-webkit-search-cancel-button]:appearance-none"
        />
        {query && (
          <button
            type="button"
            aria-label="검색어 지우기"
            onClick={() => {
              setQuery("");
              onSearching(false);
              input.current?.focus();
            }}
            className="-mr-2 flex size-11 shrink-0 cursor-pointer items-center justify-center"
          >
            <Icon name="close" className="size-5" />
          </button>
        )}
        <Icon name="search" className="size-5" />
      </div>

      {query.trim() && (
        <section aria-label="지난 주문 찾기" className="flex flex-col gap-2">
          {failed ? (
            <div className={ERROR_BOX}>
              <p role="alert" className="text-error">
                지난 주문을 불러오지 못했어요.
              </p>
              <button
                type="button"
                onClick={load}
                className={`${TEXT_BUTTON} flex items-center gap-2 self-start`}
              >
                <ReloadIcon />
                다시 불러오기
              </button>
              <SessionHint href="/" />
            </div>
          ) : !list ? (
            <p className="text-center text-small text-sub">
              확인 중 <Berries />
            </p>
          ) : found.length === 0 ? (
            <p role="status" className="mt-2 text-center text-small">
              <Art
                name="search-empty"
                width={88}
                height={88}
                className="mx-auto mb-1 block"
              />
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
                        close();
                      }}
                      className={`${CARD} flex w-full cursor-pointer flex-col text-left hover:bg-surface active:bg-disabled`}
                    >
                      <span className="whitespace-pre-wrap break-words">
                        {/* 다른 카드처럼 이름을 크고 굵게 보여 줘요. */}
                        {order.name && (
                          <span className="block text-strong font-bold">
                            {order.name}
                          </span>
                        )}
                        {orderLines({ ...order, name: "" }).join("\n")}
                      </span>
                      <span className="text-small text-sub">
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
            <p className="text-small">
              {found.length}건 중 {SHOWN}건만 보여요. 더 적어 주세요.
            </p>
          )}
        </section>
      )}
    </div>
  );
}
