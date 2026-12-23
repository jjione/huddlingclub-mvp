"use client";

import { useState } from "react";
import { saveAdjustment } from "@/app/delivery/actions";
import { Icon } from "@/app/icons";
import { MAX_PACK_COUNT, packLabel } from "@/lib/delivery-setup";

export type LeftoverValue = {
  store: string;
  grams: number;
  discard: number;
  discount: number;
  price: number | null;
};

type Value = { discard: number; discount: number; price: string };

const priceText = (price: number | null) =>
  price === null ? "" : price.toLocaleString("ko-KR");
const SMALL =
  "flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-line-strong bg-background text-lg disabled:opacity-40";

// 지난 것 정리 (D31): 다음에 매장에 간 날, 회수한 팩과 할인 스티커를 붙인 팩을 적어요.
// 평소에는 접혀 있고, 그날 적은 것이 있으면 펼쳐져 있어요.
export function Leftover({
  day,
  store,
  sizes,
  saved,
}: {
  day: string;
  store: string;
  sizes: number[];
  saved: LeftoverValue[];
}) {
  const [open, setOpen] = useState(saved.length > 0);

  return (
    <div className="border-t border-line">
      <button
        type="button"
        aria-expanded={open}
        aria-label={`${store} 지난 것 정리`}
        className="-mb-2 flex min-h-11 w-full cursor-pointer items-center justify-between text-small text-sub"
        onClick={() => setOpen(!open)}
      >
        지난 것 정리
        <Icon
          name="down"
          className={`size-5 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <div className="flex flex-col gap-3 pt-3">
          {sizes.map((grams) => (
            <LeftoverRow
              key={grams}
              day={day}
              store={store}
              grams={grams}
              saved={saved.find((item) => item.grams === grams)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function LeftoverRow({
  day,
  store,
  grams,
  saved,
}: {
  day: string;
  store: string;
  grams: number;
  saved?: LeftoverValue;
}) {
  const [value, setValue] = useState<Value>({
    discard: saved?.discard ?? 0,
    discount: saved?.discount ?? 0,
    price: priceText(saved?.price ?? null),
  });
  const [message, setMessage] = useState("");
  const label = `${store} ${packLabel(grams)}`;

  async function save(next: Value) {
    const before = value;
    setValue(next);
    setMessage("");
    try {
      const result = await saveAdjustment(
        day,
        store,
        grams,
        next.discard,
        next.discount,
        next.price,
      );
      if (result.ok) return;
      setMessage(result.message);
    } catch {
      setMessage("저장하지 못했어요. 다시 시도해 주세요.");
    }
    setValue(before);
  }

  return (
    <div className="flex flex-col gap-1">
      <p>{packLabel(grams)}</p>
      <Counter
        name="회수"
        label={`${label} 회수`}
        count={value.discard}
        onChange={(discard) => save({ ...value, discard })}
      />
      <div className="flex items-center gap-2">
        <Counter
          name="할인"
          label={`${label} 할인`}
          count={value.discount}
          onChange={(discount) => save({ ...value, discount })}
        />
        {value.discount > 0 && (
          <label className="ml-auto flex min-w-0 items-center gap-1 text-small text-sub">
            <input
              type="text"
              inputMode="numeric"
              autoComplete="off"
              aria-label={`${label} 할인 가격`}
              placeholder="가격"
              value={value.price}
              onChange={(event) => {
                const digits = event.target.value
                  .replace(/\D/g, "")
                  .slice(0, 8);
                setValue({
                  ...value,
                  price: digits && Number(digits).toLocaleString("ko-KR"),
                });
              }}
              onBlur={() => {
                if (value.price !== priceText(saved?.price ?? null)) {
                  save(value);
                }
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") event.currentTarget.blur();
              }}
              className={`h-10 w-20 min-w-0 rounded-lg border bg-background px-1.5 text-right text-foreground ${value.price ? "border-line-strong" : "border-error"}`}
            />
            원
          </label>
        )}
      </div>
      {message && (
        <p role="alert" className="text-small text-error">
          {message}
        </p>
      )}
    </div>
  );
}

function Counter({
  name,
  label,
  count,
  onChange,
}: {
  name: string;
  label: string;
  count: number;
  onChange: (next: number) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-small text-sub">{name}</span>
      <button
        type="button"
        aria-label={`${label} 줄이기`}
        className={SMALL}
        disabled={count === 0}
        onClick={() => onChange(count - 1)}
      >
        −
      </button>
      <span aria-label={`${label} 팩 수`} className="w-7 text-center font-bold">
        {count}
      </span>
      <button
        type="button"
        aria-label={`${label} 늘리기`}
        className={SMALL}
        disabled={count >= MAX_PACK_COUNT}
        onClick={() => onChange(count + 1)}
      >
        +
      </button>
    </div>
  );
}
