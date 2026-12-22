"use client";

import { useState, useTransition } from "react";
import { saveFeePercent } from "@/app/settings/actions";
import { CARD_BUTTON, FIELD } from "@/app/ui";

// 수수료율 한 줄. "수정"을 누르면 고칠 수 있어요 (D29).
export function FeeRate({ percent }: { percent: number }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(String(percent));
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function save() {
    setError("");
    startTransition(async () => {
      try {
        const result = await saveFeePercent(text);
        if (result.ok) {
          setEditing(false);
          return;
        }
        setError(result.error ?? "저장하지 못했어요.");
      } catch {
        setError("인터넷을 확인해 주세요.");
      }
    });
  }

  if (!editing) {
    return (
      <>
        <span>수수료율 {percent}%</span>
        <button
          type="button"
          aria-label="수수료율 수정"
          className={CARD_BUTTON}
          onClick={() => {
            setText(String(percent));
            setEditing(true);
          }}
        >
          수정
        </button>
      </>
    );
  }

  return (
    <div className="flex w-full flex-col gap-2 py-3">
      <label htmlFor="fee-percent">수수료율</label>
      <div className="relative flex items-center">
        <input
          id="fee-percent"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={text}
          disabled={pending}
          onChange={(event) => setText(event.target.value)}
          className={`${FIELD} min-h-12 w-full pr-10 text-right`}
        />
        <span className="pointer-events-none absolute right-3 text-sub">%</span>
      </div>
      {error && (
        <p role="alert" className="text-small text-error">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <button
          type="button"
          disabled={pending}
          className={CARD_BUTTON}
          onClick={() => {
            setEditing(false);
            setError("");
          }}
        >
          취소
        </button>
        <button
          type="button"
          disabled={pending}
          className={CARD_BUTTON}
          onClick={save}
        >
          {pending ? "저장 중…" : "저장"}
        </button>
      </div>
    </div>
  );
}
