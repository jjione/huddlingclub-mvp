"use client";

import { Berries } from "@/app/berry";
import { useState, useTransition } from "react";
import { saveHarvest } from "@/app/delivery/actions";
import { gramsToKgText } from "@/lib/harvest";
import { kgLabel } from "@/lib/totals";
import { PILL } from "@/app/ui";
import { SAVE_FAILED } from "@/lib/messages";

const SMALL_BUTTON =
  "min-h-11 cursor-pointer px-1.5 text-small disabled:cursor-default disabled:text-disabled-text";

// 그날 수확량 한 줄 (D20): "수확 30kg 중 수정".
// "수정"을 누르면 30kg 자리만 작은 입력칸으로 바뀌어, 카드가 밀리지 않아요.
export function HarvestBox({
  day,
  grams,
  short,
}: {
  day: string;
  grams: number | null;
  // 수확보다 더 보낸 날
  short: boolean;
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
        setMessage(SAVE_FAILED);
      }
    });
  }

  function open() {
    setText(grams === null ? "" : gramsToKgText(grams));
    setMessage("");
    setEditing(true);
  }

  function close() {
    setEditing(false);
    setMessage("");
  }

  if (editing) {
    return (
      <form
        className="flex flex-wrap items-center gap-x-1"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape" && !pending) close();
        }}
      >
        <span className="text-sub">수확</span>
        <input
          type="text"
          inputMode="decimal"
          autoComplete="off"
          aria-label="수확량 (kg)"
          value={text}
          onChange={(event) => setText(event.target.value)}
          onFocus={(event) => event.target.select()}
          disabled={pending}
          autoFocus
          className="h-11 w-14 rounded-lg border border-line-strong bg-background text-center font-bold focus:border-primary focus:outline-none"
        />
        <span className="text-sub">kg</span>
        <button
          type="submit"
          className={`${SMALL_BUTTON} font-bold text-primary`}
          disabled={pending || (text.trim() === "" && grams === null)}
        >
          {pending ? <Berries /> : "저장"}
        </button>
        <button
          type="button"
          className={`${SMALL_BUTTON} text-sub`}
          disabled={pending}
          onClick={close}
        >
          취소
        </button>
        {message && (
          <p role="alert" className="basis-full text-small text-error">
            {message}
          </p>
        )}
      </form>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-x-1">
      {grams === null ? (
        <>
          <button
            type="button"
            className="my-0.5 min-h-12 cursor-pointer rounded-lg border border-line-strong bg-background px-3 text-small"
            onClick={open}
          >
            수확량 적기
          </button>
        </>
      ) : (
        <>
          <span className="text-sub">
            수확{" "}
            <strong className="font-bold text-foreground">
              {kgLabel(grams)}
            </strong>{" "}
            {short ? "보다" : "중"}
          </span>
          <button
            type="button"
            aria-label="수확량 수정"
            className={`${SMALL_BUTTON} min-w-11 text-sub`}
            onClick={open}
          >
            <span className={PILL}>수정</span>
          </button>
        </>
      )}
    </div>
  );
}
