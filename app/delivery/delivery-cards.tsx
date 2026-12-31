"use client";

import { useState } from "react";
import { setDelivery } from "@/app/delivery/actions";
import { AddStoreCard } from "@/app/delivery/add-store";
import { activeStore, usePickedStore } from "@/app/delivery/picked-store";
import { ReturnsCard, type LeftoverValue } from "@/app/delivery/returns-card";
import { StoreCard } from "@/app/delivery/store-card";
import { StorePills } from "@/app/delivery/store-pills";
import { MAX_PACK_COUNT } from "@/lib/delivery-setup";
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
  originals,
}: {
  day: string;
  // 이 날 적은 회수·할인. 표를 아직 못 읽으면 null이라 칸을 숨겨요.
  leftovers: LeftoverValue[] | null;
  originals: Record<string, number>;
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
  // 알약으로 고른 매장. 처음은 전체예요.
  const { picked, setPicked } = usePickedStore();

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
  const active = activeStore(
    picked,
    onlyAdd ? [] : stores.map((store) => store.name),
  );
  // 회수·할인은 팩 종류가 있는 매장에만 적을 수 있어요.
  const returnStores = stores
    .filter((store) => store.sizes.length > 0)
    .map((store) => ({
      name: store.name,
      sizes: store.sizes.map(({ grams }) => grams),
    }));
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
        pills={showPills ? stores.map((store) => ({ name: store.name })) : []}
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
      {/* 기록이 없는 지난 날에도 회수만 하고 온 것을 적을 수 있어요. */}
      {leftovers !== null && returnStores.length > 0 && (
        <ReturnsCard
          day={day}
          stores={returnStores}
          active={active}
          saved={leftovers}
          originals={originals}
        />
      )}
      {message && (
        <p role="alert" className="text-small text-error">
          {message}
        </p>
      )}
    </section>
  );
}
