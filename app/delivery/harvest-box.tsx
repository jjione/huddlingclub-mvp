"use client";

import { useState, useTransition } from "react";
import { saveHarvest } from "@/app/delivery/actions";
import { FIELD, PRIMARY, TEXT_BUTTON } from "@/app/ui";
import { gramsToKgText } from "@/lib/harvest";
import { kgLabel } from "@/lib/totals";

// 그날 수확량 한 칸 (D20). 적으면 "12.5kg"로 보이고, 수정으로 다시 적어요. 적지 않은 날은 0kg으로 보여요.
export function HarvestBox({
  day,
  grams,
}: {
  day: string;
  grams: number | null;
}) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState("");
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  function save() {
    setMessage("");
    startTransition(async () => {
      try {
        const result = await saveHarvest(day, text);
        if (result.ok) {
          setEditing(false);
          return;
        }
        setMessage(result.message);
      } catch {
        // 인터넷이 끊긴 경우 등
        setMessage("저장하지 못했어요. 다시 시도해 주세요.");
      }
    });
  }

  // 수정하는 중이 아니면 값(안 적었으면 0kg)과 "수정" 버튼만 보여 줘요.
  if (!editing) {
    return (
      <div className="flex items-center justify-between">
        <strong className="text-number font-extrabold">
          {kgLabel(grams ?? 0)}
        </strong>
        <button
          type="button"
          aria-label="수확량 수정"
          className={`${TEXT_BUTTON} rounded-xl bg-background px-4`}
          onClick={() => {
            setText(grams === null ? "" : gramsToKgText(grams));
            setMessage("");
            setEditing(true);
          }}
        >
          수정
        </button>
      </div>
    );
  }

  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      <div className="flex items-center gap-2">
        <input
          id="harvest-kg"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          aria-label="그날 딴 양 (kg)"
          placeholder="그날 딴 양 (예: 30 또는 12.5)"
          value={text}
          onChange={(event) => setText(event.target.value)}
          disabled={pending}
          autoFocus
          className={`${FIELD} min-h-12 min-w-0 flex-1 bg-background`}
        />
        <span>kg</span>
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
            setEditing(false);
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
  );
}
