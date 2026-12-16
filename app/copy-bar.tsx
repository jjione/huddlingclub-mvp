"use client";

import { useEffect, useState } from "react";
import { formatHeader } from "@/lib/parse-orders";

// 체크한 주문을 골라 두는 곳. 화면에만 있고 저장하지 않아요.
export function useSelection(ids: string[]) {
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  // 목록에서 사라진 주문은 고른 것에서도 빠져요.
  const selected = ids.filter((id) => picked.has(id));

  return {
    selected,
    has: (id: string) => picked.has(id),
    toggle(id: string) {
      setPicked((previous) => {
        const next = new Set(previous);
        if (!next.delete(id)) next.add(id);
        return next;
      });
    },
    toggleAll() {
      setPicked(new Set(selected.length === ids.length ? [] : ids));
    },
  };
}

export function OrderCheckbox({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <label className="-m-2 flex shrink-0 cursor-pointer self-start p-2">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        aria-label={label}
        className="size-5"
      />
    </label>
  );
}

// "전체 선택"과 "N건 복사". 복사는 기록에 남기지 않아요 (D13).
export function CopyBar({
  total,
  count,
  onToggleAll,
  makeBodies,
  disabled = false,
  extra,
}: {
  total: number;
  count: number;
  onToggleAll: () => void;
  // 체크한 주문을 "1.\n…" 모양의 글로 만들어요.
  makeBodies: () => string[];
  disabled?: boolean;
  // "전체 선택" 바로 옆에 둘 것
  extra?: React.ReactNode;
}) {
  const [toast, setToast] = useState("");

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 2500);
    return () => clearTimeout(timer);
  }, [toast]);

  async function copy() {
    const bodies = makeBodies();
    const text = [formatHeader(bodies.length, new Date()), ...bodies].join(
      "\n\n",
    );
    try {
      await navigator.clipboard.writeText(text);
      setToast("주소가 복사되었습니다.");
    } catch {
      setToast("복사하지 못했어요.");
    }
  }

  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-4">
        <label className="flex cursor-pointer items-center gap-2 py-1">
          <input
            type="checkbox"
            checked={total > 0 && count === total}
            onChange={onToggleAll}
            className="size-5"
          />
          전체 선택
        </label>
        {extra}
      </div>
      <button
        type="button"
        onClick={copy}
        disabled={disabled || count === 0}
        className="rounded border border-gray-400 px-3 py-1 disabled:opacity-50"
      >
        {count}건 복사
      </button>
      <p
        role="status"
        className={
          toast
            ? "fixed bottom-6 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded bg-foreground px-4 py-2 text-background"
            : "sr-only"
        }
      >
        {toast}
      </p>
    </div>
  );
}
