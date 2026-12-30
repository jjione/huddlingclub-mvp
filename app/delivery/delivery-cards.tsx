"use client";

import { useEffect, useRef, useState } from "react";
import { deleteDayRecords, setDelivery } from "@/app/delivery/actions";
import { Icon } from "@/app/icons";
import { StorePills } from "@/app/delivery/store-pills";
import { Leftover, type LeftoverValue } from "@/app/delivery/leftover";
import { AddStoreCard } from "@/app/delivery/add-store";
import { CardEditor } from "@/app/delivery/store-editor";
import { Alert, useJob } from "@/app/delivery/store-fields";
import { CARD, CARD_BUTTON, CARD_LINK, PILL, STEP_BUTTON } from "@/app/ui";
import {
  MAX_PACK_COUNT,
  packLabel,
  storeTotal,
  wonLabel,
} from "@/lib/delivery-setup";
import { kgLabel } from "@/lib/totals";
import { SAVE_FAILED } from "@/lib/messages";

export type CardStore = {
  name: string;
  // 지금 등록 목록에 있는 매장인지 (아니면 그날 기록만 남아 있는 매장)
  registered: boolean;
  // price: 규격의 기본 가격 (없으면 null)
  sizes: { grams: number; registered: boolean; price: number | null }[];
};
type Saved = {
  store: string;
  grams: number;
  count: number;
  price: number | null;
};

const key = (store: string, grams: number) => `${store}\n${grams}`;

// 매장마다 카드를 만들고, 규격마다 "− 3 +"로 팩 수를 눌러서 적어요 (S24).
// 매장과 규격은 카드 안에서 더하고, 고치고, 지워요 (S23, S26).
// 이름이나 무게를 바꾸거나 지워도 지난 납품 기록은 그대로 남아요 (D21).
export function DeliveryCards({
  day,
  stores,
  saved,
  onlyAdd = false,
  fix = false,
  leftovers,
}: {
  day: string;
  // 이 날 적은 회수·할인. 표를 아직 못 읽으면 null이라 칸을 숨겨요.
  leftovers: LeftoverValue[] | null;
  stores: CardStore[];
  // 기록이 없는 날: 매장 카드는 숨기고 "+ 매장 추가하기"만 보여요.
  onlyAdd?: boolean;
  // 통계에서 가격을 적으러 온 경우
  fix?: boolean;
  saved: Saved[];
}) {
  // 눌러서 바꾼 값. 없으면 서버에 저장된 값을 써요.
  const [edits, setEdits] = useState<Record<string, number>>({});
  const [message, setMessage] = useState("");
  // 알약으로 고른 매장. null이면 전체를 보여요.
  const [picked, setPicked] = useState<string | null>(null);

  // 그날 적은 칸의 가격. 칸이 없으면 null이에요.
  const savedPrice = new Map(
    saved.map((row) => [key(row.store, row.grams), row.price]),
  );
  const priceOf = (store: string, grams: number) =>
    savedPrice.get(key(store, grams)) ?? null;

  const from = new Map(
    saved.map((row) => [key(row.store, row.grams), row.count]),
  );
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
      setMessage(SAVE_FAILED);
    }
    // 저장에 실패하면 누르기 전 숫자로 되돌려요.
    setEdits((all) => ({ ...all, [key(store, grams)]: before }));
  }

  const showPills = !onlyAdd && stores.length > 0;
  // 고른 매장이 목록에서 사라지면(이름 바꾸기·지우기) 전체로 돌아가요.
  const active = stores.some((store) => store.name === picked) ? picked : null;
  // 그날 팩 수나 회수·할인을 적은 매장은 알약에 점을 찍어요.
  const recorded = (store: CardStore) =>
    store.sizes.some(({ grams }) => countOf(store.name, grams) > 0) ||
    Boolean(leftovers?.some((item) => item.store === store.name));

  return (
    <section aria-label="그날 로컬 매장" className="flex flex-col gap-3 pb-3">
      {!onlyAdd && stores.length === 0 && (
        <p className="text-small text-sub">
          아래 버튼을 눌러 로컬 매장을 등록해 주세요.
        </p>
      )}
      {/* 매장 추가 창이 저장 중에 닫히지 않게, AddStoreCard는 늘 이 자리에 둬요. */}
      <StorePills
        scroll={showPills}
        pills={
          showPills
            ? stores.map((store) => ({
                name: store.name,
                recorded: recorded(store),
              }))
            : []
        }
        active={active}
        onPick={setPicked}
      >
        <AddStoreCard
          day={day}
          pill={showPills}
          onAdded={() => setPicked(null)}
        />
      </StorePills>
      {(onlyAdd ? [] : stores).map((store) => (
        // 안 보이는 카드도 그대로 둬서, 고치던 내용이 사라지지 않아요.
        <div key={store.name} hidden={active !== null && active !== store.name}>
          <StoreCard
            day={day}
            store={store}
            leftovers={
              leftovers?.filter((item) => item.store === store.name) ?? null
            }
            countOf={countOf}
            priceOf={priceOf}
            change={change}
            // 저장된 기록에 가격이 없는 칸이 있는 매장
            needsPrice={
              fix &&
              saved.some(
                (row) =>
                  row.store === store.name &&
                  !row.price &&
                  countOf(row.store, row.grams) > 0,
              )
            }
            cleared={(name, grams) =>
              setEdits((all) => ({ ...all, [key(name, grams)]: 0 }))
            }
          />
        </div>
      ))}
      {message && (
        <p role="alert" className="text-small text-error">
          {message}
        </p>
      )}
    </section>
  );
}

function StoreCard({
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
          <h2 className="flex min-w-0 items-center gap-2 text-strong font-semibold">
            <Icon name="store" className="size-6 text-[#716F80]" />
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
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-col items-start">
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
        <div className="flex shrink-0 items-center gap-2">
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
