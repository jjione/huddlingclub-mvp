"use client";

import { useCallback, useState } from "react";
import { Toast } from "@/app/toast";
import { TEXT_BUTTON } from "@/app/ui";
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
      {/* 카드 첫 줄(이름)과 같은 높이 안에서 가운데에 둬요. 큰글에서도 따라가요. */}
      <span className="flex h-[calc(var(--strong)*1.625)] items-center">
        <input
          type="checkbox"
          checked={checked}
          onChange={onChange}
          aria-label={label}
          className="size-5"
        />
      </span>
    </label>
  );
}

// "전체 선택"과 "선택 복사"(고르면 "N건 복사"). 복사는 기록에 남기지 않아요 (D13).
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
  // 복사하지 못했을 때는 실패 모양으로 보여 줘요.
  const [failed, setFailed] = useState(false);

  const clearToast = useCallback(() => setToast(""), []);

  async function copy() {
    const bodies = makeBodies();
    const text = [formatHeader(bodies.length, new Date()), ...bodies].join(
      "\n\n",
    );
    try {
      await navigator.clipboard.writeText(text);
      setFailed(false);
      setToast("주소를 복사했어요.");
    } catch {
      setFailed(true);
      setToast("복사하지 못했어요.");
    }
  }

  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-4">
        <label className="flex min-h-11 cursor-pointer items-center gap-2">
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
        // "모두 삭제", "내려 받기"와 같은 작은 글자 버튼
        className={`${TEXT_BUTTON} text-small text-sub`}
      >
        {count === 0 ? "선택 복사" : `${count}건 복사`}
      </button>
      <Toast error={failed} message={toast} onDone={clearToast} />
    </div>
  );
}
