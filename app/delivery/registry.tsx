"use client";

import { useState, useTransition } from "react";
import { addPackSize, addStore, type SaveResult } from "@/app/delivery/actions";
import { FIELD, PRIMARY, TEXT_BUTTON } from "@/app/ui";

// 매장과 팩 규격을 "+"로 등록하는 칸 (S23). 지우기와 이름 바꾸기는 S26에서 만들어요.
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
        items={stores}
        placeholder="매장 이름"
        add={addStore}
      />
      <Group
        title="팩 규격"
        items={sizes.map((size) => size.label)}
        placeholder="무게 (예: 300)"
        unit="g"
        numeric
        add={addPackSize}
      />
    </section>
  );
}

function Group({
  title,
  items,
  placeholder,
  unit,
  numeric = false,
  add,
}: {
  title: string;
  items: string[];
  placeholder: string;
  unit?: string;
  numeric?: boolean;
  add: (text: string) => Promise<SaveResult>;
}) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  function save() {
    setMessage("");
    startTransition(async () => {
      try {
        const result = await add(text);
        if (result.ok) {
          setText("");
          setOpen(false);
          return;
        }
        setMessage(result.message);
      } catch {
        // 인터넷이 끊긴 경우 등
        setMessage("저장하지 못했어요. 다시 시도해 주세요.");
      }
    });
  }

  return (
    <div className="flex flex-col gap-2 border-t border-line py-3">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="w-16 shrink-0 text-small text-sub">{title}</h2>
        {items.map((item) => (
          <span
            key={item}
            className="rounded-full border border-line-strong px-3 py-1"
          >
            {item}
          </span>
        ))}
        {!open && (
          <button
            type="button"
            aria-label={`${title} 등록`}
            className="flex size-11 cursor-pointer items-center justify-center rounded-full border border-line-strong text-xl"
            onClick={() => {
              setMessage("");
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
      {open && (
        <form
          className="flex flex-col gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            save();
          }}
        >
          <div className="flex items-center gap-2">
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
