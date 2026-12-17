"use client";

import { useState } from "react";
import { Toast } from "@/app/toast";
import { TEXT_BUTTON } from "@/app/ui";

const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul" });

// 글자가 뜻을 전하므로 아이콘은 읽어 주지 않아요.
function DownloadIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 4v11" />
      <path d="m7 11 5 5 5-5" />
      <path d="M5 20h14" />
    </svg>
  );
}

// 지금까지 보낸 기록 전체를 엑셀에서 열리는 파일(CSV)로 받아요.
export function ExportButton() {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  async function download() {
    setBusy(true);
    try {
      const response = await fetch("/api/export");
      if (!response.ok) throw new Error();
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = `블루베리 택배기록_${today.format(new Date())}.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      setNotice("내려받지 못했어요. 잠시 후 다시 시도해 주세요.");
    }
    setBusy(false);
  }

  return (
    <>
      <button
        type="button"
        onClick={download}
        disabled={busy}
        className={`${TEXT_BUTTON} flex items-center gap-1 text-small text-sub`}
      >
        {busy ? (
          "확인 중 · · ·🫐"
        ) : (
          <>
            파일 내려받기
            <DownloadIcon />
          </>
        )}
      </button>
      <Toast error message={notice} onDone={() => setNotice("")} />
    </>
  );
}
