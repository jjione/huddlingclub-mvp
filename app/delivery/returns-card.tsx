"use client";

import { Saving } from "@/app/berry";
import { useRef, useState, useTransition } from "react";
import {
  addAdjustment,
  deleteAdjustment,
  type SaveResult,
} from "@/app/delivery/actions";
import { Icon } from "@/app/icons";
import {
  CARD,
  CARD_LINK,
  FIELD,
  PRIMARY,
  STEP_BUTTON,
  TEXT_BUTTON,
} from "@/app/ui";
import { MAX_PACK_COUNT, packLabel, wonLabel } from "@/lib/delivery-setup";
import { SAVE_FAILED } from "@/lib/messages";

export type LeftoverValue = {
  id: string;
  store: string;
  grams: number;
  discard: number;
  discount: number;
  price: number | null;
  // 이 한 건으로 덜 받는 금액. 원래 가격을 모르면 0이에요.
  amount: number;
  original: number | null;
};

export type ReturnStore = { name: string; sizes: number[] };

type Kind = "회수" | "할인";

// 팩의 원래 가격을 찾는 열쇠
const packKey = (store: string, grams: number) => `${store}\n${grams}`;

const toNumber = (text: string) => Number(text.replace(/,/g, ""));
// 숫자만 남기고 세 자리마다 쉼표를 찍어요.
const money = (text: string) => {
  const digits = text.replace(/\D/g, "").slice(0, 8);
  return digits && Number(digits).toLocaleString("ko-KR");
};

// 금액이 안 빠지는 이유를 짧게. 문제가 없으면 null이에요.
function problemOf(item: LeftoverValue) {
  if (item.original === null) {
    return "원래 가격이 없어요.";
  }
  if (item.price !== null && item.price >= item.original) {
    return `원래 ${wonLabel(item.original)}보다 낮아야 해요.`;
  }
  return null;
}

const CHIP = "min-h-12 cursor-pointer rounded-lg border px-4";
const chip = (on: boolean) =>
  `${CHIP} ${on ? "border-primary bg-primary-soft text-on-primary-soft font-semibold" : "border-line-strong bg-background"}`;

// 회수·할인 (D31): 매장 카드 아래의 카드 하나에 모아 보여 주고, 팝업에서 한 건씩 적어요.
// 무게와 금액은 적은 날 기준이에요.
export function ReturnsCard({
  day,
  stores,
  active,
  saved,
  originals,
}: {
  day: string;
  stores: ReturnStore[];
  // 매장·팩별 원래 가격 (없는 것은 모름)
  originals: Record<string, number>;
  // 알약으로 고른 매장. null이면 전체
  active: string | null;
  saved: LeftoverValue[];
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  // 팝업에서 적는 매장. 전체에서 열면 아직 안 골랐을 수 있어요.
  const [shop, setShop] = useState<string | null>(null);
  const [kind, setKind] = useState<Kind>("회수");
  const [picked, setGrams] = useState<number | null>(null);
  // 0에서 시작해요. 눌러 둔 것이 있으면 "추가" 전이라는 뜻이에요.
  const [count, setCount] = useState(0);
  const [price, setPrice] = useState("");
  // "얼마짜리" 칸. 고치지 않았으면(null) 최근 가격이 적혀 있어요.
  const [paid, setPaid] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  // 적던 것을 "추가"하지 않고 닫으려 한 적이 있는지
  const [warned, setWarned] = useState(false);

  const only = active ?? (stores.length === 1 ? stores[0].name : null);
  const current = only ?? shop;
  const sizes = stores.find((store) => store.name === current)?.sizes ?? [];
  const grams = picked !== null && sizes.includes(picked) ? picked : sizes[0];

  const known = current ? originals[packKey(current, grams)] : undefined;
  const original = paid ?? (known ? known.toLocaleString("ko-KR") : "");
  // 할인가가 원래 가격 이상이면 저장하기 전에 막아요.
  const tooHigh =
    kind === "할인" &&
    original !== "" &&
    price !== "" &&
    toNumber(price) >= toNumber(original);

  const shown = active ? saved.filter((item) => item.store === active) : saved;
  // 카드에는 회수·할인 한 줄씩만 보여요. 매장은 합치고, 알약으로 고르면 그 매장만 더해요.
  const rows = (["회수", "할인"] as const)
    .map((name) => {
      const items = shown.filter(
        (item) => (item.discard > 0 ? "회수" : "할인") === name,
      );
      return {
        name,
        count: items.reduce(
          (sum, item) => sum + (item.discard || item.discount),
          0,
        ),
        amount: items.reduce((sum, item) => sum + item.amount, 0),
        // 금액이 안 빠지는 건이 있으면, 그 건의 매장으로 열어요.
        check: items.find((item) => problemOf(item) !== null),
      };
    })
    .filter((row) => row.count > 0);
  const listed = current
    ? saved.filter((item) => item.store === current)
    : saved;

  function open(store: string | null = null) {
    setShop(store);
    setPaid(null);
    setMessage("");
    dialog.current?.showModal();
    // ✕가 눌린 것처럼 보이지 않게 상자에 초점을 둬요.
    dialog.current?.focus();
  }

  function run(job: () => Promise<SaveResult>, done?: () => void) {
    setMessage("");
    startTransition(async () => {
      try {
        const result = await job();
        if (result.ok) done?.();
        else setMessage(result.message);
      } catch {
        // 인터넷이 끊긴 경우 등
        setMessage(SAVE_FAILED);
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
    setPaid(null);
    setCount(0);
    setMessage("");
    setWarned(false);
    dialog.current?.close();
  }

  return (
    <div className={`${CARD} flex flex-col gap-2`}>
      {/* 머리줄 전체가 버튼이에요. 그림 칸은 매장 그림과 같은 30px이라 제목이 매장 이름과 나란해요. */}
      <h2 className="-my-2">
        <button
          type="button"
          aria-label="회수·할인 기록하기"
          className="flex min-h-12 w-full cursor-pointer items-center justify-between gap-2 text-strong font-semibold"
          onClick={() => open()}
        >
          <span className="flex items-center gap-[8px]">
            <span className="flex w-[30px] justify-center">
              <Icon name="returns" />
            </span>
            회수·할인
          </span>
          <Icon name="right" className="-mr-1 size-5 text-sub" />
        </button>
      </h2>
      {/* 여는 곳은 머리줄 하나예요. 아래 줄은 읽기만 해요. */}
      {rows.length > 0 && (
        <ul className="flex flex-col gap-1 border-t border-line pt-3">
          {rows.map((row) => (
            <li key={row.name} className="flex items-baseline gap-3">
              <span className="whitespace-nowrap text-small text-sub">
                {row.name} {row.count}팩
              </span>
              <span className="ml-auto flex items-baseline gap-2 whitespace-nowrap">
                {/* 금액이 안 빠지는 줄만 눌러서 이유를 보고 고쳐요. */}
                {row.check && (
                  <button
                    type="button"
                    aria-label={`${row.name} 금액 확인`}
                    className="-my-2 cursor-pointer py-2 text-small text-error underline"
                    onClick={() => open(row.check!.store)}
                  >
                    금액 확인
                  </button>
                )}
                {row.amount > 0 && <span>−{wonLabel(row.amount)}</span>}
              </span>
            </li>
          ))}
        </ul>
      )}

      <dialog
        ref={dialog}
        tabIndex={-1}
        aria-label="회수·할인"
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
            {!only
              ? "회수·할인"
              : only.endsWith("매장")
                ? only
                : `${only} 매장`}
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
              () =>
                addAdjustment(
                  day,
                  current ?? "",
                  grams,
                  kind,
                  count,
                  price,
                  original,
                ),
              () => {
                setCount(0);
                setPrice("");
                setPaid(null);
                setWarned(false);
              },
            );
          }}
        >
          {!only && (
            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-label="매장"
            >
              {stores.map(({ name }) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={shop === name}
                  className={chip(shop === name)}
                  onClick={() => {
                    setShop(name);
                    setPaid(null);
                    setMessage("");
                  }}
                >
                  {name}
                </button>
              ))}
            </div>
          )}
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
                onClick={() => {
                  setGrams(size);
                  setPaid(null);
                }}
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
                className={STEP_BUTTON}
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
                className={STEP_BUTTON}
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
          {/* "15,000원짜리를 10,000원으로" */}
          <div className="flex items-center gap-2">
            <input
              type="text"
              inputMode="numeric"
              autoComplete="off"
              aria-label="원래 가격 (원)"
              value={original}
              onChange={(event) => {
                setPaid(money(event.target.value));
                setWarned(false);
                setMessage("");
              }}
              className={`${FIELD} min-h-12 w-0 min-w-0 flex-1 text-right`}
            />
            <span className="shrink-0">
              {kind === "할인" ? "원을" : "원짜리"}
            </span>
            {kind === "할인" && (
              <>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  aria-label="할인가 (원)"
                  value={price}
                  onChange={(event) => {
                    setPrice(money(event.target.value));
                    setWarned(false);
                    setMessage("");
                  }}
                  className={`${FIELD} min-h-12 w-0 min-w-0 flex-1 text-right`}
                />
                <span className="shrink-0">원으로</span>
              </>
            )}
          </div>
          {tooHigh && (
            <p className="text-small text-error" aria-live="polite">
              {original}원보다 낮아야 해요.
            </p>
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
            disabled={
              pending ||
              !current ||
              count < 1 ||
              !toNumber(original) ||
              (kind === "할인" && price === "") ||
              tooHigh
            }
          >
            {pending ? <Saving /> : "추가"}
          </button>
        </form>

        {listed.length > 0 && (
          <div className="border-t border-line pt-3">
            <h3 className="text-small text-sub">저장된 것</h3>
            <ul aria-label="저장된 것">
              {listed.map((item) => {
                const name = item.discard > 0 ? "회수" : "할인";
                // 첫 줄은 "할인 500g 1팩", 아랫줄은 "20,000원 → 15,000원"
                const text = `${current ? "" : `${item.store} `}${name} ${packLabel(item.grams)} ${item.discard || item.discount}팩`;
                const from = item.original ? wonLabel(item.original) : "";
                const to =
                  item.price === null ? "" : ` → ${wonLabel(item.price)}`;
                const problem = problemOf(item);
                return (
                  <li key={item.id} className="border-b border-line">
                    <div className="flex min-h-11 items-center justify-between gap-2">
                      <span className="flex min-w-0 flex-col py-1">
                        <span>{text}</span>
                        {from && (
                          <span className="text-small text-sub">
                            {from}
                            {to}
                          </span>
                        )}
                      </span>
                      <button
                        type="button"
                        aria-label={`${text} 삭제`}
                        className={`${CARD_LINK} shrink-0 whitespace-nowrap`}
                        disabled={pending}
                        onClick={() => run(() => deleteAdjustment(item.id))}
                      >
                        삭제
                      </button>
                    </div>
                    {problem && (
                      <p className="pb-2 text-small text-error">{problem}</p>
                    )}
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
