"use client";

import { Berries } from "@/app/berry";
import { useEffect, useRef, useState, useTransition } from "react";
import {
  addPackSize,
  addStore,
  deletePackSize,
  deleteDayRecords,
  deleteStore,
  renamePackSize,
  renameStore,
  setDelivery,
  setSizePrice,
  type SaveResult,
} from "@/app/delivery/actions";
import { Icon } from "@/app/icons";
import { Leftover, type LeftoverValue } from "@/app/delivery/leftover";
import { CARD, CARD_BUTTON, FIELD, PRIMARY, TEXT_BUTTON } from "@/app/ui";
import {
  MAX_PACK_COUNT,
  cleanStoreName,
  MAX_PACK_GRAMS,
  packGrams,
  packLabel,
  parsePrice,
  storeTotal,
  wonLabel,
} from "@/lib/delivery-setup";
import { kgLabel } from "@/lib/totals";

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
const STEP = 100; // 팩 규격은 − + 로 100g씩 바꿔요
const STEP_BUTTON =
  "flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-line-strong text-xl disabled:opacity-40";
const SMALL_STEP =
  "flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-line-strong text-base disabled:opacity-40";
const DASHED =
  "flex min-h-12 w-full cursor-pointer items-center justify-center gap-1 rounded-lg border border-dashed border-line-strong text-sub";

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
      setMessage("저장하지 못했어요. 다시 시도해 주세요.");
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
      <div className="flex flex-wrap gap-1.5">
        {showPills && (
          <>
            {stores.length > 1 && (
              <StorePill
                selected={active === null}
                onClick={() => setPicked(null)}
              >
                전체
              </StorePill>
            )}
            {stores.map((store) => (
              <StorePill
                key={store.name}
                selected={stores.length === 1 || active === store.name}
                recorded={recorded(store)}
                onClick={() => setPicked(store.name)}
              >
                {store.name}
              </StorePill>
            ))}
          </>
        )}
        <AddStoreCard
          day={day}
          pill={showPills}
          onAdded={() => setPicked(null)}
        />
      </div>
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

// 매장을 골라 보는 알약
function StorePill({
  selected,
  recorded = false,
  onClick,
  children,
}: {
  selected: boolean;
  recorded?: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={recorded ? `${children} (적음)` : undefined}
      className={`flex min-h-11 min-w-0 cursor-pointer items-center gap-1.5 rounded-full border pl-3.5 ${recorded ? "pr-[1.0625rem]" : "pr-3.5"} ${
        selected
          ? "border-primary bg-primary-soft text-on-primary-soft font-semibold"
          : "border-line-strong bg-background text-sub"
      }`}
      onClick={onClick}
    >
      {/* 점은 자리를 차지하지 않고 오른쪽 여백에 얹어, 글자가 가운데에 와요. */}
      <span className="relative flex min-w-0">
        <span className="min-w-0 break-words">{children}</span>
        {recorded && (
          <span
            aria-hidden="true"
            className="absolute left-full top-1.5 ml-[3px] size-1.5 rounded-full bg-sub"
          />
        )}
      </span>
    </button>
  );
}

// 저장·지우기 같은 서버 일을 하고, 실패하면 안내 글을 남겨요.
function useJob() {
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  function run(job: () => Promise<SaveResult>, done: () => void) {
    setMessage("");
    startTransition(async () => {
      try {
        const result = await job();
        if (result.ok) {
          done();
          return;
        }
        setMessage(result.message);
      } catch {
        // 인터넷이 끊긴 경우 등
        setMessage("저장하지 못했어요. 다시 시도해 주세요.");
      }
    });
  }
  return { message, setMessage, pending, run };
}

// 쓰레기통 모양 (규격 지우기 버튼용)
function TrashIcon() {
  return <Icon name="trash" className="size-6" />;
}

// 팩 하나 가격 칸 (수정 화면과 매장 추가 창에서 같이 써요). 숫자만, 세 자리마다 쉼표.
function PriceInput({
  value,
  onChange,
  disabled,
  label,
  wide = false,
  autoFocus = false,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
  label: string;
  // 넓게: 매장 이름 칸처럼 한 줄을 다 쓰는 입력칸 (매장 추가 창)
  wide?: boolean;
  autoFocus?: boolean;
}) {
  return (
    <div
      className={`flex min-w-0 items-center gap-1 ${wide ? "relative w-full text-foreground" : "ml-3 min-w-0 flex-1 text-small text-sub"}`}
    >
      <input
        type="text"
        inputMode="numeric"
        autoComplete="off"
        aria-label={label}
        placeholder="가격"
        autoFocus={autoFocus}
        onFocus={(event) => event.target.select()}
        value={value}
        disabled={disabled}
        onChange={(event) => {
          const digits = event.target.value.replace(/\D/g, "").slice(0, 8);
          onChange(digits === "" ? "" : Number(digits).toLocaleString("ko-KR"));
        }}
        className={
          wide
            ? `${FIELD} min-h-12 w-full min-w-0 pr-10 text-right`
            : "h-9 w-full min-w-0 rounded-lg border border-line-strong px-1.5 text-right text-foreground"
        }
      />
      <span
        className={wide ? "pointer-events-none absolute right-3 text-sub" : ""}
      >
        원
      </span>
    </div>
  );
}

// 규격 줄 끝의 쓰레기통 버튼. 지울 수 없는 줄에는 같은 크기의 빈칸을 둬서 줄을 맞춰요.
function TrashButton({
  label,
  disabled,
  onClick,
  small,
}: {
  label?: string;
  disabled: boolean;
  onClick: () => void;
  small?: boolean;
}) {
  const size = small ? "size-8" : "size-10";
  if (!label) return <span className={`${size} shrink-0`} aria-hidden="true" />;
  return (
    <button
      type="button"
      aria-label={label}
      className={`flex ${size} shrink-0 cursor-pointer items-center justify-center rounded-lg text-error disabled:opacity-40`}
      disabled={disabled}
      onClick={onClick}
    >
      <TrashIcon />
    </button>
  );
}

function Alert({ text }: { text: string }) {
  return text ? (
    <p role="alert" className="text-small text-error">
      {text}
    </p>
  ) : null;
}

// 무게를 100g씩 − + 로 바꾸거나 직접 적는 칸
function GramsField({
  value,
  onChange,
  disabled,
  label,
  placeholder,
  autoFocus = false,
  compact = false,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
  label: string;
  placeholder?: string;
  autoFocus?: boolean;
  // 좁게: 가격 칸과 한 줄에 놓을 때
  compact?: boolean;
}) {
  // 적힌 무게(없으면 0)에 100을 더하거나 빼요. 1~10,000 안에서만 움직여요.
  function step(delta: number) {
    const now = packGrams(value) ?? 0;
    onChange(String(Math.min(MAX_PACK_GRAMS, Math.max(STEP, now + delta))));
  }
  return (
    <div
      className={`flex items-center ${compact ? "shrink-0 gap-1.5" : "gap-2"}`}
    >
      <button
        type="button"
        aria-label={`${STEP}g 줄이기`}
        className={compact ? SMALL_STEP : STEP_BUTTON}
        disabled={disabled}
        onClick={() => step(-STEP)}
      >
        <Icon name="minus" />
      </button>
      <input
        type="text"
        inputMode="numeric"
        autoComplete="off"
        aria-label={label}
        autoFocus={autoFocus}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        className={
          compact
            ? "h-9 w-[4.5rem] min-w-0 shrink-0 rounded-lg border border-line-strong px-1 text-center text-small"
            : `${FIELD} min-h-12 min-w-0 flex-1`
        }
      />
      <span>g</span>
      <button
        type="button"
        aria-label={`${STEP}g 늘리기`}
        className={compact ? SMALL_STEP : STEP_BUTTON}
        disabled={disabled}
        onClick={() => step(STEP)}
      >
        <Icon name="plus" />
      </button>
    </div>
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
        aria-label="지우기 확인"
      >
        <p>{name}의 이 날 로컬 매장 기록을 지울까요?</p>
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
              수정
            </button>
          )}
          {!store.registered && (
            <button
              type="button"
              aria-label={`${name} 이 날 기록 삭제`}
              className={`${CARD_BUTTON} text-error`}
              onClick={() => setRemoving(true)}
            >
              삭제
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
            <span className="text-small text-sub">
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
function CardEditor({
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
        className="flex max-h-[90dvh] w-full max-w-xl flex-col gap-4 overflow-y-auto rounded-t-2xl bg-background p-5 pb-8"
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
        aria-label="지우기 확인"
      >
        <p>{store.name}을(를) 지울까요?</p>
        <p className="text-small text-sub">
          이 매장의 팩 종류와 이 날 적은 로컬 매장 기록이 함께 지워져요. 다른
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
                  오늘 적은 {countOf(store.name, row.from)}팩도 함께 지워져요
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
        className={DASHED}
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
          매장 지우기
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
            {pending ? (
              <>
                저장 중 <Berries />
              </>
            ) : (
              "저장"
            )}
          </button>
        </div>
      </div>
    </form>,
  );
}

// "+ 매장" 알약(매장이 없으면 큰 점선 버튼)을 누르면 아래에서 올라오는 창(모달)이 열려요.
// 매장 이름과 규격 무게(여러 개, 비워도 돼요)를 적고 한 번에 저장해요.
function AddStoreCard({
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
            ? "dashed-pill flex min-h-11 cursor-pointer items-center gap-1 rounded-full px-3 text-sub"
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
            className="flex max-h-[90dvh] w-full max-w-xl flex-col gap-4 overflow-y-auto rounded-t-2xl bg-background p-5 pb-8"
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
                {pending ? (
                  <>
                    저장 중 <Berries />
                  </>
                ) : (
                  "저장"
                )}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
