"use client";

import { useState, useTransition } from "react";
import {
  addPackSize,
  addStore,
  deletePackSize,
  deleteStore,
  renameStore,
  type SaveResult,
} from "@/app/delivery/actions";
import { FIELD, PRIMARY, TEXT_BUTTON } from "@/app/ui";
import { MAX_PACK_GRAMS, packGrams } from "@/lib/delivery-setup";

const STEP = 100; // 팩 규격은 − + 로 100g씩 바꿔요

// 매장과 팩 규격을 "+"로 등록하고(S23), 눌러서 고치거나 지워요(S26).
// 이름을 바꾸거나 지워도 지난 납품 기록은 그대로 남아요 (D21).
export function Registry({
  stores,
  sizes,
}: {
  stores: string[];
  sizes: { grams: number; label: string }[];
}) {
  return (
    <section aria-label="매장과 팩 규격" className="flex flex-col gap-1">
      <Group
        title="매장"
        items={stores.map((name) => ({ value: name, label: name }))}
        placeholder="매장 이름"
        add={addStore}
        rename={renameStore}
        remove={deleteStore}
      />
      <Group
        title="팩 규격"
        items={sizes.map((size) => ({
          value: String(size.grams),
          label: size.label,
        }))}
        placeholder="무게 (예: 300)"
        unit="g"
        numeric
        add={addPackSize}
        remove={(value) => deletePackSize(Number(value))}
      />
    </section>
  );
}

type Item = { value: string; label: string };

function Group({
  title,
  items,
  placeholder,
  unit,
  numeric = false,
  add,
  rename,
  remove,
}: {
  title: string;
  items: Item[];
  placeholder: string;
  unit?: string;
  numeric?: boolean;
  add: (text: string) => Promise<SaveResult>;
  // 이름 고치기는 매장만 있어요. 규격은 지우고 다시 등록해요.
  rename?: (from: string, to: string) => Promise<SaveResult>;
  remove: (value: string) => Promise<SaveResult>;
}) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  // 눌러서 고치거나 지우려고 고른 항목
  const [picked, setPicked] = useState<Item | null>(null);
  const [name, setName] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  // 적힌 무게(없으면 0)에 100을 더하거나 빼요. 1~10,000 안에서만 움직여요.
  function step(delta: number) {
    const now = packGrams(text) ?? 0;
    const next = Math.min(MAX_PACK_GRAMS, Math.max(STEP, now + delta));
    setMessage("");
    setText(String(next));
  }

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

  function closePicked() {
    setPicked(null);
    setConfirming(false);
    setMessage("");
  }

  return (
    <div className="flex flex-col gap-2 border-t border-line py-3">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="w-16 shrink-0 text-small text-sub">{title}</h2>
        {items.map((item) => (
          <button
            key={item.value}
            type="button"
            aria-label={`${item.label} 고치기`}
            aria-pressed={picked?.value === item.value}
            className={`cursor-pointer rounded-full border px-3 py-1 ${
              picked?.value === item.value
                ? "border-primary"
                : "border-line-strong"
            }`}
            onClick={() => {
              setOpen(false);
              setConfirming(false);
              setMessage("");
              setName(item.value);
              setPicked(item);
            }}
          >
            {item.label}
          </button>
        ))}
        {!open && (
          <button
            type="button"
            aria-label={`${title} 등록`}
            className="flex size-11 cursor-pointer items-center justify-center rounded-full border border-line-strong text-xl"
            onClick={() => {
              closePicked();
              setOpen(true);
            }}
          >
            +
          </button>
        )}
      </div>
      {items.length === 0 && !open && (
        <p className="text-small text-sub">
          + 버튼을 눌러 {title}을 등록해 주세요.
        </p>
      )}

      {picked && !confirming && (
        <form
          className="flex flex-col gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (!rename) return;
            run(
              () => rename(picked.value, name),
              () => closePicked(),
            );
          }}
        >
          {rename ? (
            <input
              type="text"
              autoComplete="off"
              aria-label={`${title} 이름 고치기`}
              value={name}
              onChange={(event) => setName(event.target.value)}
              disabled={pending}
              className={`${FIELD} min-h-12 min-w-0`}
            />
          ) : (
            <p>{picked.label}</p>
          )}
          {message && (
            <p role="alert" className="text-small text-error">
              {message}
            </p>
          )}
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
              지우기
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                className={TEXT_BUTTON}
                disabled={pending}
                onClick={closePicked}
              >
                취소
              </button>
              {rename && (
                <button
                  type="submit"
                  className={PRIMARY}
                  disabled={pending || name.trim() === ""}
                >
                  {pending ? "저장 중 · · ·🫐" : "저장"}
                </button>
              )}
            </div>
          </div>
        </form>
      )}

      {picked && confirming && (
        <div className="flex flex-col gap-2" role="alertdialog" aria-label="지우기 확인">
          <p>{picked.label}을(를) 목록에서 지울까요?</p>
          <p className="text-small text-sub">
            지난 납품 기록은 그대로 남아요.
          </p>
          {message && (
            <p role="alert" className="text-small text-error">
              {message}
            </p>
          )}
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
              onClick={() =>
                run(
                  () => remove(picked.value),
                  () => closePicked(),
                )
              }
            >
              {pending ? "지우는 중 · · ·🫐" : "지울게요"}
            </button>
          </div>
        </div>
      )}

      {open && (
        <form
          className="flex flex-col gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            run(
              () => add(text),
              () => {
                setText("");
                setOpen(false);
              },
            );
          }}
        >
          <div className="flex items-center gap-2">
            {numeric && (
              <button
                type="button"
                aria-label={`${STEP}g 줄이기`}
                className="flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-line-strong text-xl"
                disabled={pending}
                onClick={() => step(-STEP)}
              >
                −
              </button>
            )}
            <input
              type="text"
              inputMode={numeric ? "numeric" : "text"}
              autoComplete="off"
              autoFocus
              aria-label={`${title} 등록`}
              placeholder={placeholder}
              value={text}
              onChange={(event) => setText(event.target.value)}
              disabled={pending}
              className={`${FIELD} min-h-12 min-w-0 flex-1`}
            />
            {unit && <span>{unit}</span>}
            {numeric && (
              <button
                type="button"
                aria-label={`${STEP}g 늘리기`}
                className="flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-line-strong text-xl"
                disabled={pending}
                onClick={() => step(STEP)}
              >
                +
              </button>
            )}
          </div>
          {message && (
            <p role="alert" className="text-small text-error">
              {message}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              className={TEXT_BUTTON}
              disabled={pending}
              onClick={() => {
                setOpen(false);
                setText("");
                setMessage("");
              }}
            >
              취소
            </button>
            <button
              type="submit"
              className={PRIMARY}
              disabled={pending || text.trim() === ""}
            >
              {pending ? "저장 중 · · ·🫐" : "저장"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
