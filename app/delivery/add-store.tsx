"use client";

import { Saving } from "@/app/berry";
import { useEffect, useRef, useState } from "react";
import {
  addPackSize,
  addStore,
  setSizePrice,
  type SaveResult,
} from "@/app/delivery/actions";
import {
  Alert,
  GramsField,
  PriceInput,
  TrashButton,
  useJob,
} from "@/app/delivery/store-fields";
import { Icon } from "@/app/icons";
import { DASHED, FIELD, PRIMARY, TEXT_BUTTON } from "@/app/ui";
import {
  cleanStoreName,
  packGrams,
  packLabel,
  parsePrice,
} from "@/lib/delivery-setup";

// "+ 매장" 알약(매장이 없으면 큰 점선 버튼)을 누르면 아래에서 올라오는 창(모달)이 열려요.
// 매장 이름과 규격 무게(여러 개, 비워도 돼요)를 적고 한 번에 저장해요.
export function AddStoreCard({
  day,
  pill,
  onAdded,
}: {
  day: string;
  pill: boolean;
  onAdded: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [sizes, setSizes] = useState<{ text: string; price: string }[]>([
    { text: "", price: "" },
  ]);
  const { message, setMessage, pending, run } = useJob();
  // 저장하다가 중간에 멈췄을 때 다시 눌러도 이미 된 것은 건너뛰어요.
  const created = useRef(false);
  const done = useRef(new Set<number>());
  const priced = useRef(new Set<number>());

  function close() {
    setOpen(false);
    setName("");
    setSizes([{ text: "", price: "" }]);
    setMessage("");
    created.current = false;
    done.current = new Set();
    priced.current = new Set();
  }

  // Esc 키로 닫아요. (저장 중에는 닫지 않아요.)
  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape" && !pending) close();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, pending]);

  async function save(): Promise<SaveResult> {
    const filled = sizes.filter((size) => size.text.trim() !== "");
    const list: number[] = [];
    const prices = new Map<number, string>();
    for (const size of filled) {
      if (parsePrice(size.price) === undefined) {
        return { ok: false, message: "가격은 숫자로 적어 주세요. 예: 12000" };
      }
      const grams = packGrams(size.text);
      if (grams === null) {
        return { ok: false, message: "무게는 숫자로 적어 주세요. 예: 300" };
      }
      if (list.includes(grams)) {
        return {
          ok: false,
          message: `${packLabel(grams)}가 두 번 적혀 있어요.`,
        };
      }
      list.push(grams);
      prices.set(grams, size.price);
    }
    const store = cleanStoreName(name) ?? name;
    // 첫 규격은 매장을 만들 때 함께, 나머지는 하나씩 더해요.
    if (!created.current) {
      const first = list[0];
      const result = await addStore(
        name,
        first === undefined ? "" : String(first),
      );
      if (!result.ok) return result;
      created.current = true;
      if (first !== undefined) done.current.add(first);
    }
    for (const grams of list) {
      if (done.current.has(grams)) continue;
      const result = await addPackSize(store, String(grams));
      if (!result.ok) return result;
      done.current.add(grams);
    }
    // 가격은 규격이 만들어진 뒤에 정해요.
    for (const grams of list) {
      const price = prices.get(grams) ?? "";
      if (price.trim() === "" || priced.current.has(grams)) continue;
      const result = await setSizePrice(day, store, grams, price);
      if (!result.ok) return result;
      priced.current.add(grams);
    }
    return { ok: true };
  }

  return (
    <>
      <button
        type="button"
        aria-label="매장 추가하기"
        className={
          pill
            ? "dashed-pill flex min-h-11 shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full px-3 text-sub"
            : `${DASHED} dashed-box min-h-14`
        }
        onClick={() => {
          setMessage("");
          setOpen(true);
        }}
      >
        <Icon name="plus" className="size-5" />
        {pill ? "매장" : "매장 추가하기"}
      </button>
      {open && (
        <div
          className="fixed inset-0 z-30 flex items-end justify-center bg-foreground/40"
          onClick={() => {
            if (!pending) close();
          }}
        >
          <form
            role="dialog"
            aria-modal="true"
            aria-label="매장 추가"
            className="sheet-up flex max-h-[90dvh] w-full max-w-xl flex-col gap-4 overflow-y-auto rounded-t-2xl bg-background p-5 pb-8"
            onClick={(event) => event.stopPropagation()}
            onSubmit={(event) => {
              event.preventDefault();
              run(save, () => {
                close();
                onAdded();
              });
            }}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-strong font-bold">매장 추가</h2>
              <button
                type="button"
                aria-label="닫기"
                className="-mr-2 flex size-12 cursor-pointer items-center justify-center rounded-lg disabled:text-disabled-text"
                disabled={pending}
                onClick={close}
              >
                <Icon name="close" />
              </button>
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="new-store-name" className="text-small text-sub">
                매장 이름
              </label>
              <input
                id="new-store-name"
                type="text"
                autoComplete="off"
                autoFocus
                aria-label="매장 이름"
                value={name}
                onChange={(event) => {
                  setMessage("");
                  setName(event.target.value);
                }}
                disabled={pending}
                className={`${FIELD} min-h-12 min-w-0`}
              />
            </div>
            <div className="flex flex-col gap-2">
              <p className="text-small text-sub">
                팩 종류 (나중에도 적을 수 있어요)
              </p>
              {sizes.map((size, index) => (
                <div
                  key={index}
                  className="flex flex-col gap-2 border-t border-line pt-3 first:border-t-0 first:pt-0"
                >
                  {sizes.length > 1 && (
                    <div className="flex items-center justify-between">
                      <span className="text-small text-sub">
                        팩 {index + 1}
                      </span>
                      <TrashButton
                        label={`팩 종류 ${index + 1} 삭제`}
                        disabled={pending}
                        onClick={() =>
                          setSizes((all) => all.filter((_, i) => i !== index))
                        }
                      />
                    </div>
                  )}
                  <GramsField
                    value={size.text}
                    onChange={(value) => {
                      setMessage("");
                      setSizes((all) =>
                        all.map((item, i) =>
                          i === index ? { ...item, text: value } : item,
                        ),
                      );
                    }}
                    disabled={pending}
                    label={`팩 종류 ${index + 1} 무게`}
                    placeholder="예: 300"
                    autoFocus={index > 0 && size.text === ""}
                  />
                  <PriceInput
                    wide
                    value={size.price}
                    onChange={(value) => {
                      setMessage("");
                      setSizes((all) =>
                        all.map((item, i) =>
                          i === index ? { ...item, price: value } : item,
                        ),
                      );
                    }}
                    disabled={pending}
                    label={`팩 종류 ${index + 1} 팩 하나 가격`}
                  />
                </div>
              ))}
              <button
                type="button"
                className={`${DASHED} min-h-12`}
                disabled={pending}
                onClick={() =>
                  setSizes((all) => [...all, { text: "", price: "" }])
                }
              >
                <Icon name="plus" className="size-5" />팩 종류 추가
              </button>
            </div>
            <Alert text={message} />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                className={TEXT_BUTTON}
                disabled={pending}
                onClick={close}
              >
                취소
              </button>
              <button
                type="submit"
                className={PRIMARY}
                disabled={pending || name.trim() === ""}
              >
                {pending ? <Saving /> : "저장"}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
