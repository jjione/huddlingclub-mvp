"use client";

import { Saving } from "@/app/berry";
import { useEffect, useRef, useState, useTransition } from "react";
import {
  addAdjustment,
  deleteAdjustment,
  type SaveResult,
} from "@/app/delivery/actions";
import { Icon } from "@/app/icons";
import { CARD, CARD_LINK, FIELD, PILL, PRIMARY, STEP_BUTTON } from "@/app/ui";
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

const chip = (on: boolean) =>
  `min-h-12 min-w-0 cursor-pointer rounded-lg border px-2 ${on ? "border-primary bg-primary-soft text-on-primary-soft font-semibold" : "border-line-strong bg-background"}`;
// 매장·팩 버튼은 모두 같은 너비예요. 많으면 다음 줄로 넘어가요.
const columns = (count: number, most: number) => ({
  gridTemplateColumns: `repeat(${Math.min(count, most)}, minmax(0, 1fr))`,
});
const ROW = "flex min-h-12 items-center justify-between gap-2";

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
  const [count, setCount] = useState(1);
  const [price, setPrice] = useState("");
  // "한 팩 가격". 고치지 않았으면(null) 최근 가격이에요.
  const [paid, setPaid] = useState<string | null>(null);
  // 방금 저장할 때의 가격. 그대로면 적다 만 것으로 보지 않아요.
  const [kept, setKept] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState("");
  // "회수 2팩을 기록했어요"
  const [done, setDone] = useState("");
  const [history, setHistory] = useState(false);
  // 삭제를 한 번 더 확인 중인 기록
  const [removing, setRemoving] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  // 저장하지 않고 닫으려 한 적이 있는지
  const [warned, setWarned] = useState(false);

  const only = active ?? (stores.length === 1 ? stores[0].name : null);
  const current = only ?? shop;
  const sizes = stores.find((store) => store.name === current)?.sizes ?? [];
  const grams = picked !== null && sizes.includes(picked) ? picked : sizes[0];

  const known = current ? originals[packKey(current, grams)] : undefined;
  const knownText = known ? known.toLocaleString("ko-KR") : "";
  const original = paid ?? knownText;
  // 참고할 가격이 없으면 처음부터 적는 칸을 보여요.
  const typing = editing || !known;
  // 할인 후 가격이 원래 가격 이상이면 저장하기 전에 막아요.
  const tooHigh =
    kind === "할인" &&
    original !== "" &&
    price !== "" &&
    toNumber(price) >= toNumber(original);
  // 처음 값(1팩, 자동으로 적힌 가격)은 적다 만 것이 아니에요.
  const unsaved =
    current !== null &&
    (count !== 1 ||
      price !== "" ||
      (paid !== null && paid !== kept && paid !== knownText));

  // 기록했다는 안내는 잠깐만 보여요.
  useEffect(() => {
    if (!done) return;
    const timer = setTimeout(() => setDone(""), 2000);
    return () => clearTimeout(timer);
  }, [done]);

  // 글자판이 올라오면 창을 그 위로 올려, 적는 칸과 버튼이 가리지 않게 해요.
  useEffect(() => {
    const view = window.visualViewport;
    if (!view) return;
    function fit() {
      const sheet = dialog.current;
      if (!sheet) return;
      // "매장 수정" 창처럼, 지금 보이는 화면의 아래 끝에 붙여요.
      const keyboard = window.innerHeight - view!.height > 80;
      sheet.style.top = keyboard ? `${view!.offsetTop + view!.height}px` : "";
      sheet.style.bottom = keyboard ? "auto" : "";
      sheet.style.marginTop = keyboard ? "0" : "";
      sheet.style.translate = keyboard ? "0 -100%" : "";
      sheet.style.maxHeight = keyboard ? `${view!.height - 8}px` : "";
      if (keyboard && sheet.contains(document.activeElement)) {
        document.activeElement?.scrollIntoView({ block: "nearest" });
      }
    }
    view.addEventListener("resize", fit);
    view.addEventListener("scroll", fit);
    return () => {
      view.removeEventListener("resize", fit);
      view.removeEventListener("scroll", fit);
    };
  }, []);

  // 무엇이든 바꾸면 앞의 안내는 지워요.
  function touched() {
    setMessage("");
    setDone("");
    setWarned(false);
  }
  function reset() {
    setCount(1);
    setPrice("");
    setPaid(null);
    setKept(null);
    setEditing(false);
    touched();
  }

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

  function open(store: string | null = null, showHistory = false) {
    reset();
    // 열 때는 늘 회수부터예요. 지난번의 할인이 남아 잘못 적지 않게요.
    setKind("회수");
    setShop(store);
    setHistory(showHistory);
    setRemoving(null);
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

  // 저장하지 않은 것이 있으면 한 번은 알리고, 다시 누르면 버리고 닫아요.
  function close() {
    if (unsaved && !pending && !warned) {
      setWarned(true);
      setDone("");
      setMessage("저장하지 않았어요. 한 번 더 누르면 닫혀요.");
      return;
    }
    reset();
    dialog.current?.close();
  }

  // 글자판의 Enter로는 저장하지 않고 글자판만 닫아요.
  const noSubmit = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    event.currentTarget.blur();
  };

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
                    onClick={() => open(row.check!.store, true)}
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
          <div className="flex min-w-0 items-center gap-1">
            {/* 전체에서 열고 매장을 고른 뒤에만 뒤로 갈 수 있어요. */}
            {!only && current && (
              <button
                type="button"
                aria-label="매장 다시 고르기"
                className="-ml-3 flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg"
                disabled={pending}
                onClick={() => {
                  reset();
                  setRemoving(null);
                  setShop(null);
                  dialog.current?.focus();
                }}
              >
                <Icon name="left" className="size-7" />
              </button>
            )}
            <h2 className="text-strong font-bold">
              {!current
                ? "회수·할인"
                : current.endsWith("매장")
                  ? current
                  : `${current} 매장`}
            </h2>
          </div>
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
            setDone("");
            const note = `${kind} ${count}팩을 기록했어요`;
            run(
              () =>
                addAdjustment(
                  day,
                  current ?? "",
                  grams,
                  kind,
                  count,
                  kind === "할인" ? price : "",
                  original,
                ),
              () => {
                setCount(1);
                setPrice("");
                setKept(paid);
                setEditing(false);
                setWarned(false);
                setDone(note);
              },
            );
          }}
        >
          <fieldset disabled={pending} className="flex min-w-0 flex-col gap-3">
            {!current && (
              <div
                className="grid gap-2"
                style={columns(stores.length, 3)}
                role="group"
                aria-label="매장"
              >
                {stores.map(({ name }) => (
                  <button
                    key={name}
                    type="button"
                    className={`${chip(false)} break-words`}
                    onClick={() => {
                      reset();
                      setRemoving(null);
                      setShop(name);
                      dialog.current?.focus();
                    }}
                  >
                    {name}
                  </button>
                ))}
              </div>
            )}
            {current && (
              <>
                {/* 통계의 일간·주간·월간과 같은 모양 */}
                <div
                  className="flex rounded-xl bg-line p-1"
                  role="group"
                  aria-label="종류"
                >
                  {(["회수", "할인"] as const).map((item) => (
                    <button
                      key={item}
                      type="button"
                      aria-pressed={kind === item}
                      className={`min-h-12 flex-1 cursor-pointer rounded-lg ${kind === item ? "bg-background font-bold" : "text-sub"}`}
                      onClick={() => {
                        setKind(item);
                        setPrice("");
                        touched();
                      }}
                    >
                      {item}
                    </button>
                  ))}
                </div>
                <div
                  className="grid gap-2"
                  style={columns(sizes.length, 4)}
                  role="group"
                  aria-label="팩"
                >
                  {sizes.map((size) => (
                    <button
                      key={size}
                      type="button"
                      aria-pressed={grams === size}
                      className={chip(grams === size)}
                      onClick={() => {
                        if (grams === size) return;
                        setGrams(size);
                        setPaid(null);
                        setKept(null);
                        setEditing(false);
                        touched();
                      }}
                    >
                      {packLabel(size)}
                    </button>
                  ))}
                </div>
                <div className={ROW}>
                  <span className="shrink-0">한 팩 가격</span>
                  {typing ? (
                    <label className="flex min-w-0 items-center gap-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        autoComplete="off"
                        aria-label="한 팩 가격 (원)"
                        autoFocus={editing}
                        value={original}
                        onKeyDown={noSubmit}
                        onChange={(event) => {
                          setPaid(money(event.target.value));
                          setEditing(true);
                          touched();
                        }}
                        className={`${FIELD} min-h-12 w-32 min-w-0 text-right`}
                      />
                      <span>원</span>
                    </label>
                  ) : (
                    <span className="flex items-center gap-1">
                      <span>{original}원</span>
                      <button
                        type="button"
                        aria-label="한 팩 가격 수정"
                        className={CARD_LINK}
                        onClick={() => setEditing(true)}
                      >
                        <span className={PILL}>수정</span>
                      </button>
                    </span>
                  )}
                </div>
                {kind === "할인" && (
                  <label className={ROW}>
                    <span className="shrink-0">할인 후 가격</span>
                    <span className="flex min-w-0 items-center gap-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        autoComplete="off"
                        aria-label="할인 후 가격 (원)"
                        value={price}
                        onKeyDown={noSubmit}
                        onChange={(event) => {
                          setPrice(money(event.target.value));
                          touched();
                        }}
                        className={`${FIELD} min-h-12 w-32 min-w-0 text-right`}
                      />
                      <span>원</span>
                    </span>
                  </label>
                )}
                {tooHigh && (
                  <p className="text-small text-error" aria-live="polite">
                    {original}원보다 낮아야 해요.
                  </p>
                )}
                <div className={ROW}>
                  <span>팩 수</span>
                  <span className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="팩 수 줄이기"
                      className={STEP_BUTTON}
                      disabled={count <= 1}
                      onClick={() => {
                        setCount(count - 1);
                        touched();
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
                        touched();
                      }}
                    >
                      <Icon name="plus" />
                    </button>
                  </span>
                </div>
              </>
            )}
          </fieldset>
          {current && (
            // 내용이 길어도 누를 수 있게 상자 아래에 붙여 둬요.
            <div className="sticky bottom-0 flex flex-col gap-2 bg-background">
              {message && (
                <p role="alert" className="text-small text-error">
                  {message}
                </p>
              )}
              <p
                role="status"
                className="text-center text-small text-sub empty:hidden"
              >
                {done}
              </p>
              <button
                type="submit"
                className={`${PRIMARY} cursor-pointer disabled:cursor-default`}
                disabled={
                  pending ||
                  !toNumber(original) ||
                  (kind === "할인" && !toNumber(price)) ||
                  tooHigh
                }
              >
                {pending ? <Saving /> : `${kind} 기록하기`}
              </button>
            </div>
          )}
        </form>

        {listed.length > 0 && (
          <div className="border-t border-line">
            <button
              type="button"
              aria-expanded={history}
              className="flex min-h-12 w-full cursor-pointer items-center justify-between gap-2 text-small text-sub"
              onClick={() => setHistory(!history)}
            >
              기록 내역 {listed.length}건
              <Icon
                name="down"
                className={`size-6 ${history ? "rotate-180" : ""}`}
              />
            </button>
            {history && (
              <ul aria-label="기록 내역">
                {listed.map((item) => {
                  const name = item.discard > 0 ? "회수" : "할인";
                  // 첫 줄은 "할인 500g 1팩", 아랫줄은 취소선 그은 원래 가격과 할인한 가격
                  const text = `${current ? "" : `${item.store} `}${name} ${packLabel(item.grams)} ${item.discard || item.discount}팩`;
                  const sub = !item.original ? null : item.price === null ? (
                    `한 팩 ${wonLabel(item.original)}`
                  ) : (
                    <>
                      <s>
                        <span className="sr-only">원래 </span>
                        {wonLabel(item.original)}
                      </s>{" "}
                      <span className="sr-only">할인 </span>
                      {wonLabel(item.price)}
                    </>
                  );
                  const problem = problemOf(item);
                  return (
                    <li key={item.id} className="border-t border-line">
                      <div className="flex min-h-11 items-center justify-between gap-2">
                        <span className="flex min-w-0 flex-col py-1">
                          <span>{text}</span>
                          {sub && (
                            <span className="text-small text-sub">{sub}</span>
                          )}
                        </span>
                        {removing !== item.id && (
                          <button
                            type="button"
                            aria-label={`${text} 삭제`}
                            className={`${CARD_LINK} shrink-0 whitespace-nowrap`}
                            disabled={pending}
                            onClick={() => setRemoving(item.id)}
                          >
                            삭제
                          </button>
                        )}
                      </div>
                      {problem && (
                        <p className="pb-2 text-small text-error">{problem}</p>
                      )}
                      {removing === item.id && (
                        <div className="flex items-center justify-end gap-2 pb-1">
                          <span className="mr-auto text-small">
                            삭제할까요?
                          </span>
                          <button
                            type="button"
                            className={CARD_LINK}
                            disabled={pending}
                            onClick={() => setRemoving(null)}
                          >
                            취소
                          </button>
                          <button
                            type="button"
                            className={`${CARD_LINK} font-semibold !text-error`}
                            disabled={pending}
                            onClick={() => {
                              setDone("");
                              run(() => deleteAdjustment(item.id));
                            }}
                          >
                            삭제
                          </button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
        {!current && message && (
          <p role="alert" className="text-small text-error">
            {message}
          </p>
        )}
      </dialog>
    </div>
  );
}
