"use client";

import { useState } from "react";
import { Icon } from "@/app/icons";
import { Toast } from "@/app/toast";
import { TEXT_BUTTON } from "@/app/ui";

// 지금 보고 있는 기간의 표를 엑셀에서 열리는 파일(CSV)로 받아요.
// 파일은 누른 기기에만 저장돼요. csv가 없으면(기록 없는 기간) 안내만 해요.
export function StatsExportButton({
  name,
  csv,
}: {
  name: string;
  csv?: string;
}) {
  const [notice, setNotice] = useState("");

  function download() {
    if (!csv) {
      setNotice("이 기간에는 기록이 없어요.");
      return;
    }
    // 맨 앞의 BOM이 있어야 엑셀에서 한글이 깨지지 않아요.
    const file = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      <button
        type="button"
        onClick={download}
        className={`${TEXT_BUTTON} flex items-center gap-1 text-small text-sub`}
      >
        내려받기
        <Icon name="download" className="size-4" />
      </button>
      <Toast flustered message={notice} onDone={() => setNotice("")} />
    </>
  );
}
