"use client";

// 매장 한 곳의 카드와, 그 안의 규격 줄·팩 수 칸
import { useEffect, useRef, useState } from "react";
import { StoreMark } from "@/app/brand";
import { deleteDayRecords } from "@/app/delivery/actions";
import { type CardStore } from "@/app/delivery/delivery-cards";
import { Leftover, type LeftoverValue } from "@/app/delivery/leftover";
import { CardEditor } from "@/app/delivery/store-editor";
import { Alert, useJob } from "@/app/delivery/store-fields";
import { Icon } from "@/app/icons";
import { CARD, CARD_BUTTON, CARD_LINK, PILL, STEP_BUTTON } from "@/app/ui";
import {
  MAX_PACK_COUNT,
  packLabel,
  storeTotal,
  wonLabel,
} from "@/lib/delivery-setup";
import { kgLabel } from "@/lib/totals";

export function StoreCard({
  day,
  store,
  countOf,
  priceOf,
  change,
  cleared,
  needsPrice,
  leftovers,
}: {
  day: string;
  leftovers: LeftoverValue[] | null;
  store: CardStore;
  countOf: (store: string, grams: number) => number;
  priceOf: (store: string, grams: number) => number | null;
  change: (store: string, grams: number, next: number) => void;
  cleared: (store: string, grams: number) => void;
  needsPrice: boolean;
}) {
  const [editing, setEditing] = useState(false);
  // "가격 없음"을 눌러 연 경우 그 팩의 가격 칸부터 적어요.
  const [priceGrams, setPriceGrams] = useState<number | null>(null);
  const [removing, setRemoving] = useState(false);
  const { message, pending, run } = useJob();
  const { name } = store;
  // 고칠 카드는 화면 가운데로 옮겨 줘요.
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (needsPrice) card.current?.scrollIntoView({ block: "center" });
  }, [needsPrice]);

  // 목록에서 이미 지운 매장은 수정 대신 "삭제"로 그날 기록을 지워요.
  if (removing) {
    return (
      <div
        className={`${CARD} flex flex-col gap-2`}
        role="alertdialog"
        aria-label="삭제 확인"
      >
        <p>{name}의 이 날 로컬 매장 기록을 삭제할까요?</p>
        <p className="text-small text-sub">다른 날의 기록은 그대로 남아요.</p>
        <Alert text={message} />
        <div className="flex justify-end gap-2">
          <button
            type="button"
            className={CARD_BUTTON}
            disabled={pending}
            onClick={() => setRemoving(false)}
          >
            취소
          </button>
          <button
            type="button"
            className={`${CARD_BUTTON} font-semibold text-error`}
            disabled={pending}
            onClick={() =>
              run(
                () => deleteDayRecords(day, name),
                () => setRemoving(false),
              )
            }
          >
            삭제
          </button>
        </div>
      </div>
    );
  }

  const total = storeTotal(
    store.sizes.map(({ grams }) => ({ grams, count: countOf(name, grams) })),
  );
  // 금액 합계 = 팩 수 × 팩 하나 가격. 가격을 안 적은 칸은 뺍니다.
  // 팩을 적은 날은 그날 기록의 가격, 아직 기록이 없으면 규격의 기본 가격을 써요.
  // 0원도 "가격 없음"으로 봐요 (팩에 값이 없는 경우는 없으니까요).
  const priceFor = (grams: number, base: number | null) =>
    priceOf(name, grams) || base || null;
  let money = 0;
  for (const { grams, price: base } of store.sizes) {
    const count = countOf(name, grams);
    if (count === 0) continue;
    const price = priceFor(grams, base);
    if (price !== null) money += price * count;
  }
  // 회수·할인한 만큼은 빼서 통계의 매출과 같은 숫자를 보여요.
  const cut = leftovers?.reduce((sum, item) => sum + item.cut, 0) ?? 0;
  return (
    <>
      {editing && (
        <CardEditor
          key={name}
          day={day}
          store={store}
          countOf={countOf}
          cleared={cleared}
          priceGrams={priceGrams}
          onDone={() => {
            setEditing(false);
            setPriceGrams(null);
          }}
        />
      )}
      <div
        ref={card}
        className={`${CARD} flex flex-col gap-2 ${needsPrice ? "fix-blink !border-error" : ""}`}
      >
        <div className="-mb-1 -mt-2 flex items-center justify-between gap-2">
          <h2 className="flex min-w-0 items-center gap-[8px] text-strong font-semibold">
            <StoreMark />
            <span className="min-w-0 break-words">{name}</span>
          </h2>
          {store.registered && (
            <button
              type="button"
              aria-label={`${name} 수정`}
              className={`${CARD_BUTTON} text-sub`}
              onClick={() => setEditing(true)}
            >
              <span className={PILL}>수정</span>
            </button>
          )}
          {!store.registered && (
            <button
              type="button"
              aria-label={`${name} 이 날 기록 삭제`}
              className={CARD_LINK}
              onClick={() => setRemoving(true)}
            >
              <span className={PILL}>삭제</span>
            </button>
          )}
        </div>
        {store.sizes.length === 0 && (
          <p className="text-small text-sub">
            수정을 눌러 이 매장의 팩 종류를 추가해 주세요.
          </p>
        )}
        {store.sizes.map(({ grams, price }) => {
          const count = countOf(name, grams);
          const shown = count > 0 ? priceFor(grams, price) : price || null;
          return (
            <SizeRow
              key={grams}
              store={name}
              grams={grams}
              count={count}
              // 팩을 적은 날은 그날 기록의 가격, 아니면 규격의 기본 가격
              price={shown}
              onEdit={
                store.registered
                  ? () => {
                      setPriceGrams(grams);
                      setEditing(true);
                    }
                  : undefined
              }
              change={(next) => change(name, grams, next)}
            />
          );
        })}
        {total > 0 && (
          <div className="mt-1 flex flex-col gap-1 border-t border-line pt-3">
            <p className="flex items-baseline justify-between">
              <span className="text-small text-sub">합계 {kgLabel(total)}</span>
              {money > 0 && (
                <span className="font-semibold">
                  {wonLabel(Math.max(0, money - cut))}
                </span>
              )}
            </p>
          </div>
        )}
        {leftovers !== null && store.sizes.length > 0 && (
          <Leftover
            day={day}
            store={name}
            sizes={store.sizes.map(({ grams }) => grams)}
            saved={leftovers}
          />
        )}
      </div>
    </>
  );
}

// 규격 한 줄: 왼쪽은 "300g × 15,000원"(가격은 작게), 오른쪽은 팩 수 − +
// 가격은 "수정"에서 정해요. 아직 없으면 "가격 없음"을 눌러 수정을 열어요 (D28).
function SizeRow({
  store,
  grams,
  count,
  price,
  onEdit,
  change,
}: {
  store: string;
  grams: number;
  count: number;
  price: number | null;
  onEdit?: () => void;
  change: (next: number) => void;
}) {
  return (
    <div className="flex flex-col gap-1 border-t border-line pt-3 first:border-t-0 first:pt-0">
      {/* 좁은 화면에서 큰글이면 가격과 겹치지 않게 − + 를 아랫줄로 내려요. */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div className="flex flex-col items-start">
          <span className="text-strong">{packLabel(grams)}</span>
          {price !== null ? (
            <span className="whitespace-nowrap text-small text-sub">
              × {price.toLocaleString("ko-KR")}원
            </span>
          ) : onEdit ? (
            <button
              type="button"
              aria-label={`${store} ${packLabel(grams)} 가격 정하기`}
              className="cursor-pointer text-small text-sub"
              onClick={onEdit}
            >
              ×{" "}
              <span className={`underline ${count > 0 ? "text-error" : ""}`}>
                가격 없음
              </span>
            </button>
          ) : (
            <span className="text-small text-sub">
              × <span className={count > 0 ? "text-error" : ""}>가격 없음</span>
            </span>
          )}
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <button
            type="button"
            aria-label={`${store} ${packLabel(grams)} 팩 줄이기`}
            className={STEP_BUTTON}
            disabled={count === 0}
            onClick={() => change(count - 1)}
          >
            <Icon name="minus" />
          </button>
          <CountField
            label={`${store} ${packLabel(grams)} 팩 수`}
            count={count}
            change={change}
          />
          <button
            type="button"
            aria-label={`${store} ${packLabel(grams)} 팩 늘리기`}
            className={STEP_BUTTON}
            disabled={count >= MAX_PACK_COUNT}
            onClick={() => change(count + 1)}
          >
            <Icon name="plus" />
          </button>
        </div>
      </div>
    </div>
  );
}

// 팩 수. 많을 때는 숫자를 눌러 바로 적어요. 칸을 벗어나거나 Enter를 누르면 저장해요.
function CountField({
  label,
  count,
  change,
}: {
  label: string;
  count: number;
  change: (next: number) => void;
}) {
  // 적는 중인 글. 적고 있지 않으면 null이에요.
  const [draft, setDraft] = useState<string | null>(null);

  return (
    <input
      type="text"
      inputMode="numeric"
      autoComplete="off"
      aria-label={label}
      value={draft ?? String(count)}
      onFocus={(event) => {
        setDraft(String(count));
        const input = event.target;
        setTimeout(() => input.select(), 0);
      }}
      onChange={(event) =>
        setDraft(event.target.value.replace(/\D/g, "").slice(0, 4))
      }
      onBlur={() => {
        setDraft(null);
        // 비워 두면 바꾸지 않아요.
        if (draft) change(Math.min(Number(draft), MAX_PACK_COUNT));
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur();
      }}
      className="h-12 w-12 rounded-lg text-center text-number font-semibold focus:border focus:border-line-strong"
    />
  );
}
