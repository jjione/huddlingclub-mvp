"use client";

import { Saving } from "@/app/berry";
import { useEffect, useState } from "react";
import {
  addPackSize,
  deletePackSize,
  deleteStore,
  renamePackSize,
  renameStore,
  setDelivery,
  setSizePrice,
  type SaveResult,
} from "@/app/delivery/actions";
import { type CardStore } from "@/app/delivery/delivery-cards";
import {
  Alert,
  GramsField,
  PriceInput,
  TrashButton,
  useJob,
} from "@/app/delivery/store-fields";
import { Icon } from "@/app/icons";
import { DASHED, FIELD, PRIMARY, TEXT_BUTTON } from "@/app/ui";
import { packGrams, packLabel, parsePrice } from "@/lib/delivery-setup";

type EditRow = {
  // 원래 무게 (새로 더한 줄은 null)
  from: number | null;
  text: string;
  removed: boolean;
  // 지금 등록 목록에 있는 규격인지 (아니면 오늘 팩 수만 남은 줄)
  registered: boolean;
  // 규격의 기본 가격: 원래 값(없으면 null)과 적고 있는 글
  priceFrom: number | null;
  priceText: string;
};

// "수정"을 누르면 나오는 카드 안의 수정 화면 (S23, S26).
// 이름·규격 무게를 고치고, 규격을 더하거나 지우고, 매장을 지워요.
// 바꾸거나 지워도 지난 납품 기록은 그대로 남아요 (D21).
export function CardEditor({
  day,
  store,
  countOf,
  cleared,
  priceGrams,
  onDone,
}: {
  day: string;
  store: CardStore;
  countOf: (store: string, grams: number) => number;
  cleared: (store: string, grams: number) => void;
  // 처음에 입력할 가격 칸의 팩 무게. 없으면 매장 이름 칸
  priceGrams: number | null;
  onDone: () => void;
}) {
  const [name, setName] = useState(store.name);
  const [rows, setRows] = useState<EditRow[]>(
    store.sizes.map((size) => ({
      from: size.grams,
      text: String(size.grams),
      removed: false,
      registered: size.registered,
      priceFrom: size.price,
      priceText: size.price === null ? "" : size.price.toLocaleString("ko-KR"),
    })),
  );
  const [confirming, setConfirming] = useState(false);
  const { message, setMessage, pending, run } = useJob();

  function update(index: number, patch: Partial<EditRow>) {
    setMessage("");
    setRows((all) =>
      all.map((row, at) => (at === index ? { ...row, ...patch } : row)),
    );
  }

  // 지우기 → 고치기 → 더하기 → 이름 순서로 하나씩 저장하고, 안 되면 거기서 멈춰요.
  async function saveAll(): Promise<SaveResult> {
    const kept = rows.filter((row) => !row.removed);
    for (const row of kept) {
      if (row.from !== null && !row.registered) continue;
      if (row.from === null && row.text.trim() === "") continue;
      if (packGrams(row.text) === null) {
        return {
          ok: false,
          message: "1~10,000 사이의 숫자(g)로 적어 주세요. 예: 300",
        };
      }
    }
    for (const row of kept) {
      if (row.registered && parsePrice(row.priceText) === undefined) {
        return { ok: false, message: "가격은 숫자로 적어 주세요. 예: 12000" };
      }
    }
    const steps: (() => Promise<SaveResult>)[] = [];
    for (const row of rows) {
      if (row.removed && row.from !== null) {
        const grams = row.from;
        // 오늘 적은 팩 수가 있으면 먼저 지워요. 그래야 카드에서 줄이 사라져요.
        if (countOf(store.name, grams) > 0) {
          steps.push(async () => {
            const result = await setDelivery(day, store.name, grams, 0);
            if (result.ok) cleared(store.name, grams);
            return result;
          });
        }
        // 목록에 없는 줄은 오늘 팩 수만 지우면 돼요.
        if (row.registered) steps.push(() => deletePackSize(store.name, grams));
      }
    }
    for (const row of kept) {
      if (
        row.from !== null &&
        row.registered &&
        packGrams(row.text) !== row.from
      ) {
        const grams = row.from;
        steps.push(() => renamePackSize(store.name, grams, row.text));
      }
    }
    for (const row of kept) {
      if (row.from === null && row.text.trim() !== "") {
        steps.push(() => addPackSize(store.name, row.text));
      }
    }
    // 가격은 규격 이름이 바뀐 뒤의 무게로 저장해요. 매장 이름을 바꾸기 전이라 지금 이름을 써요.
    for (const row of kept) {
      if (!row.registered) continue;
      if (row.from === null && row.text.trim() === "") continue;
      const price = parsePrice(row.priceText);
      const grams = packGrams(row.text);
      if (price === undefined || grams === null) continue;
      if (price === row.priceFrom) continue;
      steps.push(() => setSizePrice(day, store.name, grams, row.priceText));
    }
    if (name.trim() !== store.name)
      steps.push(() => renameStore(store.name, name));

    for (const step of steps) {
      const result = await step();
      if (!result.ok) return result;
    }
    return { ok: true };
  }

  // Esc 키로 닫아요. (저장 중에는 닫지 않아요.)
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape" && !pending) onDone();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pending, onDone]);

  // "매장 추가"와 같은, 아래에서 올라오는 팝업이에요.
  const sheet = (children: React.ReactNode) => (
    <div
      className="fixed inset-0 z-30 flex items-end justify-center bg-foreground/40"
      onClick={() => {
        if (!pending) onDone();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${store.name} 수정`}
        className="sheet-up flex max-h-[90dvh] w-full max-w-xl flex-col gap-4 overflow-y-auto rounded-t-2xl bg-background p-5 pb-8"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-strong font-bold">매장 수정</h2>
          <button
            type="button"
            aria-label="닫기"
            className="-mr-2 flex size-12 cursor-pointer items-center justify-center rounded-lg disabled:text-disabled-text"
            disabled={pending}
            onClick={onDone}
          >
            <Icon name="close" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );

  if (confirming) {
    return sheet(
      <div
        className="flex flex-col gap-2"
        role="alertdialog"
        aria-label="삭제 확인"
      >
        <p>{store.name}을(를) 삭제할까요?</p>
        <p className="text-small text-sub">
          이 매장의 팩 종류와 이 날 적은 로컬 매장 기록이 함께 삭제돼요. 다른
          날의 기록은 그대로 남아요.
        </p>
        <Alert text={message} />
        <div className="flex justify-end gap-2">
          <button
            type="button"
            className={TEXT_BUTTON}
            disabled={pending}
            onClick={() => setConfirming(false)}
          >
            취소
          </button>
          <button
            type="button"
            className={`${TEXT_BUTTON} text-error`}
            disabled={pending}
            onClick={() => run(() => deleteStore(store.name, day), onDone)}
          >
            삭제
          </button>
        </div>
      </div>,
    );
  }

  return sheet(
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        run(saveAll, onDone);
      }}
    >
      <input
        type="text"
        autoComplete="off"
        autoFocus={priceGrams === null}
        aria-label="매장 이름"
        value={name}
        onChange={(event) => {
          setMessage("");
          setName(event.target.value);
        }}
        disabled={pending}
        className={`${FIELD} min-h-12 min-w-0`}
      />
      {rows.map((row, index) =>
        row.removed ? (
          <div key={index} className="flex items-center justify-between gap-2">
            <div className="flex flex-col">
              <span className="text-sub line-through">{row.text}g</span>
              {row.from !== null && countOf(store.name, row.from) > 0 && (
                <span className="text-small text-sub">
                  오늘 적은 {countOf(store.name, row.from)}팩도 함께 삭제돼요
                </span>
              )}
            </div>
            <button
              type="button"
              className={TEXT_BUTTON}
              disabled={pending}
              onClick={() => update(index, { removed: false })}
            >
              되돌리기
            </button>
          </div>
        ) : (
          <div key={index} className="flex items-center justify-end gap-2">
            {row.from !== null && !row.registered ? (
              <div className="mr-auto flex flex-col">
                <span>{packLabel(row.from)}</span>
                <span className="text-small text-sub">
                  목록에 없는 팩 종류 · 오늘 {countOf(store.name, row.from)}팩
                </span>
              </div>
            ) : (
              <GramsField
                value={row.text}
                onChange={(value) => update(index, { text: value })}
                disabled={pending}
                label={
                  row.from === null
                    ? "새 팩 종류 무게"
                    : `${packLabel(row.from)} 무게 고치기`
                }
                placeholder="예: 300"
                autoFocus={row.from === null}
                compact
              />
            )}
            {row.registered && (
              <PriceInput
                autoFocus={priceGrams !== null && row.from === priceGrams}
                value={row.priceText}
                onChange={(value) => update(index, { priceText: value })}
                disabled={pending}
                label={`${row.from === null ? "새 팩 종류" : packLabel(row.from)} 팩 하나 가격`}
              />
            )}
            <TrashButton
              small
              label={
                row.from === null
                  ? "새 팩 종류 빼기"
                  : `${packLabel(row.from)} 삭제`
              }
              disabled={pending}
              onClick={() =>
                row.from === null
                  ? setRows((all) => all.filter((_, at) => at !== index))
                  : update(index, { removed: true })
              }
            />
          </div>
        ),
      )}
      <button
        type="button"
        aria-label="팩 종류 추가"
        className={`min-h-12 ${DASHED}`}
        disabled={pending}
        onClick={() =>
          setRows((all) => [
            ...all,
            {
              from: null,
              text: "",
              removed: false,
              registered: true,
              priceFrom: null,
              priceText: "",
            },
          ])
        }
      >
        <Icon name="plus" className="size-5" />팩 종류 추가
      </button>
      <Alert text={message} />
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          className={`${TEXT_BUTTON} text-error`}
          disabled={pending}
          onClick={() => {
            setMessage("");
            setConfirming(true);
          }}
        >
          매장 삭제
        </button>
        <div className="flex gap-2">
          <button
            type="button"
            className={TEXT_BUTTON}
            disabled={pending}
            onClick={onDone}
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
      </div>
    </form>,
  );
}
