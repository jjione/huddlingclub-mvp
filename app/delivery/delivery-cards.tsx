"use client";

import { useState, useTransition } from "react";
import {
  addPackSize,
  addStore,
  deletePackSize,
  deleteStore,
  renamePackSize,
  renameStore,
  setDelivery,
  type SaveResult,
} from "@/app/delivery/actions";
import { CARD, FIELD, PRIMARY, TEXT_BUTTON } from "@/app/ui";
import {
  MAX_PACK_COUNT,
  MAX_PACK_GRAMS,
  packGrams,
  packLabel,
  storeTotal,
} from "@/lib/delivery-setup";
import { kgLabel } from "@/lib/totals";

export type CardStore = {
  name: string;
  // 지금 등록 목록에 있는 매장인지 (아니면 그날 기록만 남아 있는 매장)
  registered: boolean;
  sizes: { grams: number; registered: boolean }[];
};
type Saved = { store: string; grams: number; count: number };

const key = (store: string, grams: number) => `${store}\n${grams}`;
const STEP = 100; // 팩 규격은 − + 로 100g씩 바꿔요
const STEP_BUTTON =
  "flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-line-strong text-xl disabled:opacity-40";
const DASHED =
  "flex min-h-12 w-full cursor-pointer items-center justify-center gap-1 rounded-xl border border-dashed border-line-strong text-sub";

// 매장마다 카드를 만들고, 규격마다 "− 3 +"로 팩 수를 눌러서 적어요 (S24).
// 매장과 규격은 카드 안에서 더하고, 고치고, 지워요 (S23, S26).
// 이름이나 무게를 바꾸거나 지워도 지난 납품 기록은 그대로 남아요 (D21).
export function DeliveryCards({
  day,
  stores,
  saved,
}: {
  day: string;
  stores: CardStore[];
  saved: Saved[];
}) {
  // 눌러서 바꾼 값. 없으면 서버에 저장된 값을 써요.
  const [edits, setEdits] = useState<Record<string, number>>({});
  const [message, setMessage] = useState("");

  const from = new Map(saved.map((row) => [key(row.store, row.grams), row.count]));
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

  return (
    <section aria-label="그날 납품" className="flex flex-col gap-3 pb-3">
      {stores.length === 0 && (
        <p className="text-small text-sub">
          아래 버튼을 눌러 납품하는 매장을 등록해 주세요.
        </p>
      )}
      {stores.map((store) => (
        <StoreCard
          key={store.name}
          day={day}
          store={store}
          countOf={countOf}
          change={change}
          cleared={(name, grams) =>
            setEdits((all) => ({ ...all, [key(name, grams)]: 0 }))
          }
        />
      ))}
      <AddStoreCard />
      {message && (
        <p role="alert" className="text-small text-error">
          {message}
        </p>
      )}
    </section>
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
}: {
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
  label: string;
  placeholder?: string;
  autoFocus?: boolean;
}) {
  // 적힌 무게(없으면 0)에 100을 더하거나 빼요. 1~10,000 안에서만 움직여요.
  function step(delta: number) {
    const now = packGrams(value) ?? 0;
    onChange(String(Math.min(MAX_PACK_GRAMS, Math.max(STEP, now + delta))));
  }
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        aria-label={`${STEP}g 줄이기`}
        className={STEP_BUTTON}
        disabled={disabled}
        onClick={() => step(-STEP)}
      >
        −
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
        className={`${FIELD} min-h-12 min-w-0 flex-1`}
      />
      <span>g</span>
      <button
        type="button"
        aria-label={`${STEP}g 늘리기`}
        className={STEP_BUTTON}
        disabled={disabled}
        onClick={() => step(STEP)}
      >
        +
      </button>
    </div>
  );
}

function StoreCard({
  day,
  store,
  countOf,
  change,
  cleared,
}: {
  day: string;
  store: CardStore;
  countOf: (store: string, grams: number) => number;
  change: (store: string, grams: number, next: number) => void;
  cleared: (store: string, grams: number) => void;
}) {
  const [editing, setEditing] = useState(false);
  const { name } = store;

  if (editing) {
    return (
      <CardEditor
        key={name}
        day={day}
        store={store}
        countOf={countOf}
        cleared={cleared}
        onDone={() => setEditing(false)}
      />
    );
  }

  const total = storeTotal(
    store.sizes.map(({ grams }) => ({ grams, count: countOf(name, grams) })),
  );
  return (
    <div className={`${CARD} flex flex-col gap-2`}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-strong">{name}</h2>
        {store.registered && (
          <button
            type="button"
            aria-label={`${name} 수정`}
            className={`${TEXT_BUTTON} rounded-xl bg-surface px-4 py-2`}
            onClick={() => setEditing(true)}
          >
            수정
          </button>
        )}
      </div>
      {store.sizes.length === 0 && (
        <p className="text-small text-sub">
          수정을 눌러 이 매장의 규격을 추가해 주세요.
        </p>
      )}
      {store.sizes.map(({ grams }) => (
        <SizeRow
          key={grams}
          store={name}
          grams={grams}
          count={countOf(name, grams)}
          change={(next) => change(name, grams, next)}
        />
      ))}
      {total > 0 && (
        <p className="border-t border-line pt-2 text-right text-strong">
          합계 {kgLabel(total)}
        </p>
      )}
    </div>
  );
}

// 규격 한 줄: 왼쪽은 무게 글자, 오른쪽은 팩 수 − +
function SizeRow({
  store,
  grams,
  count,
  change,
}: {
  store: string;
  grams: number;
  count: number;
  change: (next: number) => void;
}) {
  return (
    <div className="flex items-center justify-between">
      <span>{packLabel(grams)}</span>
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label={`${store} ${packLabel(grams)} 팩 줄이기`}
          className={STEP_BUTTON}
          disabled={count === 0}
          onClick={() => change(count - 1)}
        >
          −
        </button>
        <span
          aria-label={`${store} ${packLabel(grams)} 팩 수`}
          className="min-w-8 text-center text-number font-extrabold"
        >
          {count}
        </span>
        <button
          type="button"
          aria-label={`${store} ${packLabel(grams)} 팩 늘리기`}
          className={STEP_BUTTON}
          disabled={count >= MAX_PACK_COUNT}
          onClick={() => change(count + 1)}
        >
          +
        </button>
      </div>
    </div>
  );
}

type EditRow = {
  // 원래 무게 (새로 더한 줄은 null)
  from: number | null;
  text: string;
  removed: boolean;
  // 지금 등록 목록에 있는 규격인지 (아니면 오늘 팩 수만 남은 줄)
  registered: boolean;
};

// "수정"을 누르면 나오는 카드 안의 수정 화면 (S23, S26).
// 이름·규격 무게를 고치고, 규격을 더하거나 지우고, 매장을 지워요.
// 바꾸거나 지워도 지난 납품 기록은 그대로 남아요 (D21).
function CardEditor({
  day,
  store,
  countOf,
  cleared,
  onDone,
}: {
  day: string;
  store: CardStore;
  countOf: (store: string, grams: number) => number;
  cleared: (store: string, grams: number) => void;
  onDone: () => void;
}) {
  const [name, setName] = useState(store.name);
  const [rows, setRows] = useState<EditRow[]>(
    store.sizes.map((size) => ({
      from: size.grams,
      text: String(size.grams),
      removed: false,
      registered: size.registered,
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
      if (row.from !== null && row.registered && packGrams(row.text) !== row.from) {
        const grams = row.from;
        steps.push(() => renamePackSize(store.name, grams, row.text));
      }
    }
    for (const row of kept) {
      if (row.from === null && row.text.trim() !== "") {
        steps.push(() => addPackSize(store.name, row.text));
      }
    }
    if (name.trim() !== store.name) steps.push(() => renameStore(store.name, name));

    for (const step of steps) {
      const result = await step();
      if (!result.ok) return result;
    }
    return { ok: true };
  }

  if (confirming) {
    return (
      <div
        className={`${CARD} flex flex-col gap-2`}
        role="alertdialog"
        aria-label="지우기 확인"
      >
        <p>{store.name}을(를) 지울까요?</p>
        <p className="text-small text-sub">
          이 매장의 규격도 함께 지워져요. 지난 납품 기록은 그대로 남아요.
        </p>
        <Alert text={message} />
        <div className="flex justify-end gap-2">
          <button
            type="button"
            className={TEXT_BUTTON}
            disabled={pending}
            onClick={() => setConfirming(false)}
          >
            아니요
          </button>
          <button
            type="button"
            className={PRIMARY}
            disabled={pending}
            onClick={() => run(() => deleteStore(store.name), onDone)}
          >
            {pending ? "지우는 중 · · ·🫐" : "지울게요"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      className={`${CARD} flex flex-col gap-3`}
      aria-label={`${store.name} 수정`}
      onSubmit={(event) => {
        event.preventDefault();
        run(saveAll, onDone);
      }}
    >
      <input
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
          <div key={index} className="flex items-center gap-2">
            <div className="min-w-0 flex-1">
              {row.from !== null && !row.registered ? (
                <div className="flex flex-col">
                  <span>{packLabel(row.from)}</span>
                  <span className="text-small text-sub">
                    목록에 없는 규격 · 오늘 {countOf(store.name, row.from)}팩
                  </span>
                </div>
              ) : (
              <GramsField
                value={row.text}
                onChange={(value) => update(index, { text: value })}
                disabled={pending}
                label={
                  row.from === null
                    ? "새 규격 무게"
                    : `${packLabel(row.from)} 무게 고치기`
                }
                placeholder="무게 (예: 300)"
                autoFocus={row.from === null}
              />
              )}
            </div>
            <button
              type="button"
              aria-label={
                row.from === null ? "새 규격 빼기" : `${packLabel(row.from)} 삭제`
              }
              className={`${TEXT_BUTTON} text-error`}
              disabled={pending}
              onClick={() =>
                row.from === null
                  ? setRows((all) => all.filter((_, at) => at !== index))
                  : update(index, { removed: true })
              }
            >
              삭제
            </button>
          </div>
        ),
      )}
      <button
        type="button"
        aria-label="규격 추가"
        className={DASHED}
        disabled={pending}
        onClick={() =>
          setRows((all) => [
            ...all,
            { from: null, text: "", removed: false, registered: true },
          ])
        }
      >
        + 규격 추가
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
            {pending ? "저장 중 · · ·🫐" : "저장"}
          </button>
        </div>
      </div>
    </form>
  );
}

// 카드들 맨 끝의 점선 카드: 매장 이름과 첫 규격 무게(비워도 돼요)를 적어요.
function AddStoreCard() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [grams, setGrams] = useState("");
  const { message, setMessage, pending, run } = useJob();

  if (!open) {
    return (
      <button
        type="button"
        aria-label="매장 추가하기"
        className={`${DASHED} min-h-20`}
        onClick={() => {
          setMessage("");
          setOpen(true);
        }}
      >
        + 매장 추가하기
      </button>
    );
  }

  return (
    <form
      className="flex flex-col gap-3 rounded-xl border border-dashed border-line-strong p-4"
      onSubmit={(event) => {
        event.preventDefault();
        run(
          () => addStore(name, grams),
          () => {
            setName("");
            setGrams("");
            setOpen(false);
          },
        );
      }}
    >
      <input
        type="text"
        autoComplete="off"
        autoFocus
        aria-label="매장 이름"
        placeholder="매장 이름"
        value={name}
        onChange={(event) => {
          setMessage("");
          setName(event.target.value);
        }}
        disabled={pending}
        className={`${FIELD} min-h-12 min-w-0`}
      />
      <div className="flex flex-col gap-1">
        <p className="text-small text-sub">첫 규격 무게 (비워 둬도 돼요)</p>
        <GramsField
          value={grams}
          onChange={(value) => {
            setMessage("");
            setGrams(value);
          }}
          disabled={pending}
          label="첫 규격 무게"
          placeholder="예: 300"
        />
      </div>
      <Alert text={message} />
      <div className="flex justify-end gap-2">
        <button
          type="button"
          className={TEXT_BUTTON}
          disabled={pending}
          onClick={() => {
            setOpen(false);
            setName("");
            setGrams("");
            setMessage("");
          }}
        >
          취소
        </button>
        <button
          type="submit"
          className={PRIMARY}
          disabled={pending || name.trim() === ""}
        >
          {pending ? "저장 중 · · ·🫐" : "저장"}
        </button>
      </div>
    </form>
  );
}
