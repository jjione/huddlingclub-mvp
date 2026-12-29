"use client";

import { Berries } from "@/app/berry";
import { useState, useTransition } from "react";
import { saveHarvest } from "@/app/delivery/actions";
import { CARD_BUTTON, FIELD, PRIMARY, TEXT_BUTTON } from "@/app/ui";
import { gramsToKgText } from "@/lib/harvest";
import { kgLabel } from "@/lib/totals";

// 그날 수확량 한 칸 (D20). 적으면 "12.5kg"로 보이고, 수정으로 다시 적어요. 적지 않은 날은 "-"로 보여요.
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

  // 수정하는 중이 아니면 값과 "수정" 버튼만 보여 줘요. 안 적었으면 "—"와 "적기"예요.
  if (!editing) {
    return (
      <div className="flex min-h-12 items-center justify-between gap-2">
        <span className="font-semibold">수확</span>
        <span className="flex items-center gap-3">
          {grams === null ? (
            <span className="text-sub">-</span>
          ) : (
            <strong className="text-title font-bold">{kgLabel(grams)}</strong>
          )}
          <button
            type="button"
            aria-label={grams === null ? "수확량 적기" : "수확량 수정"}
            className={CARD_BUTTON}
            onClick={() => {
              setText(grams === null ? "" : gramsToKgText(grams));
              setMessage("");
              setEditing(true);
            }}
          >
            {grams === null ? "적기" : "수정"}
          </button>
        </span>
      </div>
    );
  }

  return (
    <form
      className="flex flex-col gap-2 py-2"
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      <label htmlFor="harvest-kg" className="font-semibold">
        수확
      </label>
      <div className="flex items-center gap-2">
        <input
          id="harvest-kg"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          aria-label="수확량 (kg)"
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
          disabled={pending || (text.trim() === "" && grams === null)}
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
  );
}
