"use client";

import { Berries } from "@/app/berry";
import { useRef, useState, useTransition } from "react";
import {
  addAdjustment,
  deleteAdjustment,
  type SaveResult,
} from "@/app/delivery/actions";
import { Icon } from "@/app/icons";
import { CARD_BUTTON, FIELD, PRIMARY, TEXT_BUTTON } from "@/app/ui";
import { MAX_PACK_COUNT, packLabel, wonLabel } from "@/lib/delivery-setup";

export type LeftoverValue = {
  id: string;
  store: string;
  grams: number;
  discard: number;
  discount: number;
  price: number | null;
  cut: number; // 이 한 건으로 매출에서 빠지는 금액
};

type Kind = "회수" | "할인";

const CHIP = "min-h-11 cursor-pointer rounded-lg border px-4";
const chip = (on: boolean) =>
  `${CHIP} ${on ? "border-primary bg-primary-soft text-on-primary-soft font-semibold" : "border-line-strong bg-background"}`;
const STEP =
  "flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-line-strong text-xl disabled:opacity-40";

// 회수·할인 (D31): 카드에는 버튼 한 줄만 두고, 팝업에서 한 건씩 적어요.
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
  const dialog = useRef<HTMLDialogElement>(null);
  const [kind, setKind] = useState<Kind>("회수");
  const [grams, setGrams] = useState(sizes[0]);
  // 0에서 시작해요. 눌러 둔 것이 있으면 "추가" 전이라는 뜻이에요.
  const [count, setCount] = useState(0);
  const [price, setPrice] = useState("");
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  // 적던 것을 "추가"하지 않고 닫으려 한 적이 있는지
  const [warned, setWarned] = useState(false);

  const discarded = saved.reduce((sum, item) => sum + item.discard, 0);
  const discounted = saved.reduce((sum, item) => sum + item.discount, 0);
  const summary = [
    discarded > 0 ? `회수 ${discarded}팩` : "",
    discounted > 0 ? `할인 ${discounted}팩` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  function run(job: () => Promise<SaveResult>, done?: () => void) {
    setMessage("");
    startTransition(async () => {
      try {
        const result = await job();
        if (result.ok) done?.();
        else setMessage(result.message);
      } catch {
        // 인터넷이 끊긴 경우 등
        setMessage("저장하지 못했어요. 다시 시도해 주세요.");
      }
    });
  }

  // 적던 것이 있으면 한 번은 알리고, 다시 누르면 버리고 닫아요.
  function close() {
    if ((count > 0 || price !== "") && !warned) {
      setWarned(true);
      setMessage('"추가"를 눌러야 저장돼요.');
      return;
    }
    setPrice("");
    setCount(0);
    setMessage("");
    setWarned(false);
    dialog.current?.close();
  }

  return (
    <div className="border-t border-line">
      <button
        type="button"
        aria-label={`${store} 회수·할인 ${summary}`}
        className="-mb-2 flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 text-small text-sub"
        onClick={() => {
          setMessage("");
          dialog.current?.showModal();
          // ✕가 눌린 것처럼 보이지 않게 상자에 초점을 둬요.
          dialog.current?.focus();
        }}
      >
        회수·할인
        <span className="flex items-center gap-1 text-foreground">
          {summary}
          <Icon name="right" className="size-5 text-sub" />
        </span>
      </button>

      <dialog
        ref={dialog}
        tabIndex={-1}
        aria-label={`${store} 회수·할인`}
        // Esc나 뒤로 가기도 같은 규칙으로 닫아요.
        onCancel={(event) => {
          event.preventDefault();
          close();
        }}
        // 바깥(어두운 곳)을 눌러도 닫아요. 창 안의 빈 곳을 누른 것은 그대로 둬요.
        onClick={(event) => {
          const top = event.currentTarget.getBoundingClientRect().top;
          if (event.target === event.currentTarget && event.clientY < top) {
            close();
          }
        }}
        // "매장 수정"과 같은, 아래에 붙어 올라오는 창이에요.
        className="sheet-up mx-auto mb-0 mt-auto max-h-[90dvh] w-full max-w-xl flex-col gap-4 overflow-y-auto rounded-t-2xl bg-background p-5 pb-8 text-foreground outline-none backdrop:bg-foreground/40 open:flex"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-strong font-bold">
            {store.endsWith("매장") ? store : `${store} 매장`}
          </h2>
          <button
            type="button"
            aria-label="닫기"
            className="-mr-2 flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-lg"
            onClick={close}
          >
            <Icon name="close" className="size-6" />
          </button>
        </div>

        <form
          className="flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            run(
              () => addAdjustment(day, store, grams, kind, count, price),
              () => {
                setCount(0);
                setPrice("");
                setWarned(false);
              },
            );
          }}
        >
          <div className="flex gap-2" role="group" aria-label="종류">
            {(["회수", "할인"] as const).map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={kind === item}
                className={`${chip(kind === item)} flex-1`}
                onClick={() => {
                  setKind(item);
                  setMessage("");
                }}
              >
                {item}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="팩">
            {sizes.map((size) => (
              <button
                key={size}
                type="button"
                aria-pressed={grams === size}
                className={chip(grams === size)}
                onClick={() => setGrams(size)}
              >
                {packLabel(size)}
              </button>
            ))}
          </div>
          <div className="flex items-center justify-between gap-2">
            <span>팩 수</span>
            <span className="flex items-center gap-2">
              <button
                type="button"
                aria-label="팩 수 줄이기"
                className={STEP}
                disabled={count <= 0}
                onClick={() => {
                  setCount(count - 1);
                  setWarned(false);
                  setMessage("");
                }}
              >
                <Icon name="minus" />
              </button>
              <span className="w-12 text-center text-number font-extrabold">
                {count}
              </span>
              <button
                type="button"
                aria-label="팩 수 늘리기"
                className={STEP}
                disabled={count >= MAX_PACK_COUNT}
                onClick={() => {
                  setCount(count + 1);
                  setWarned(false);
                  setMessage("");
                }}
              >
                <Icon name="plus" />
              </button>
            </span>
          </div>
          {kind === "할인" && (
            <label className="flex items-center gap-2">
              <span className="shrink-0">할인가</span>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="off"
                aria-label="할인가 (원)"
                value={price}
                onChange={(event) => {
                  const digits = event.target.value
                    .replace(/\D/g, "")
                    .slice(0, 8);
                  setPrice(digits && Number(digits).toLocaleString("ko-KR"));
                  setWarned(false);
                  setMessage("");
                }}
                className={`${FIELD} min-h-12 min-w-0 flex-1 text-right`}
              />
              <span>원</span>
            </label>
          )}
          {message && (
            <p role="alert" className="text-small text-error">
              {message}
            </p>
          )}
          {/* 키보드가 열려도 누를 수 있게 상자 아래에 붙여 둬요. */}
          <button
            type="submit"
            // 실제로 저장하는 버튼이 이 팝업의 핵심 버튼이에요.
            className={`${PRIMARY} sticky bottom-0 cursor-pointer disabled:cursor-default`}
            disabled={pending || count < 1 || (kind === "할인" && price === "")}
          >
            {pending ? (
              <>
                저장 중 <Berries />
              </>
            ) : (
              "추가"
            )}
          </button>
        </form>

        {saved.length > 0 && (
          <div className="border-t border-line pt-3">
            <h3 className="text-small text-sub">저장된 것</h3>
            <ul aria-label="저장된 것">
              {saved.map((item) => {
                const name = item.discard > 0 ? "회수" : "할인";
                const text = `${name} ${packLabel(item.grams)} ${item.discard || item.discount}팩${item.price === null ? "" : ` × ${wonLabel(item.price)}`}`;
                return (
                  <li
                    key={item.id}
                    className="flex min-h-11 items-center justify-between gap-2 border-b border-line"
                  >
                    <span>{text}</span>
                    <button
                      type="button"
                      aria-label={`${text} 삭제`}
                      className={CARD_BUTTON}
                      disabled={pending}
                      onClick={() => run(() => deleteAdjustment(item.id))}
                    >
                      삭제
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <button type="button" className={TEXT_BUTTON} onClick={close}>
          완료
        </button>
      </dialog>
    </div>
  );
}
