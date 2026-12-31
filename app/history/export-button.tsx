"use client";

import { Berries } from "@/app/berry";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/app/icons";
import { Toast } from "@/app/toast";
import { TEXT_BUTTON } from "@/app/ui";
import { monthOf, readDay, todayInKorea } from "@/lib/days";

const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul" });

// 글자가 뜻을 전하므로 아이콘은 읽어 주지 않아요.
function DownloadIcon() {
  return <Icon name="download" className="size-4" />;
}

const BUTTON = `${TEXT_BUTTON} flex items-center gap-1 text-small text-sub`;
const ITEM =
  "min-h-12 w-full cursor-pointer whitespace-nowrap px-4 text-left hover:bg-surface";

// 화면이 준비되기 전에 자리만 잡아 둬요.
export function ExportFallback() {
  return (
    <button type="button" disabled className={BUTTON}>
      내려받기
      <DownloadIcon />
    </button>
  );
}

// 보낸 기록을 엑셀에서 열리는 파일(CSV)로 받아요. 보고 있는 달만 또는 전체.
export function ExportButton() {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [empty, setEmpty] = useState("");
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const date = useSearchParams().get("date") ?? undefined;

  // 바깥을 누르거나 Esc를 누르면 닫아요.
  useEffect(() => {
    if (!open) return;
    const close = (event: Event) => {
      if (event instanceof KeyboardEvent) {
        if (event.key === "Escape") setOpen(false);
      } else if (!box.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  // 열었을 때만 날짜를 읽어요. 올해가 아니면 연도도 적어요.
  const day = open ? readDay(date, todayInKorea()) : "";
  const monthName = !day
    ? ""
    : day.slice(0, 4) === todayInKorea().slice(0, 4)
      ? `${Number(day.slice(5, 7))}월`
      : monthOf(day).label;

  // month가 없으면 전체를 받아요.
  async function download(month?: string) {
    setOpen(false);
    setBusy(true);
    try {
      const response = await fetch(
        month ? `/api/export?month=${month}` : "/api/export",
      );
      if (!response.ok) throw new Error();
      // 204는 받을 기록이 없다는 뜻이에요. 파일 없이 알려만 줘요.
      if (response.status === 204) {
        setEmpty(
          month
            ? `${monthName}에 보낸 택배가 없어요.`
            : "아직 보낸 택배가 없어요.",
        );
        setBusy(false);
        return;
      }
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = `블루베리 택배기록_${month ? monthOf(`${month}-01`).label : today.format(new Date())}.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      setNotice("내려받지 못했어요. 잠시 후 다시 시도해 주세요.");
    }
    setBusy(false);
  }

  return (
    <>
      <div ref={box} className="relative">
        <button
          type="button"
          onClick={() => setOpen(!open)}
          disabled={busy}
          aria-expanded={open}
          className={BUTTON}
        >
          {busy ? (
            <>
              확인 중 <Berries />
            </>
          ) : (
            <>
              내려받기
              <DownloadIcon />
            </>
          )}
        </button>
        {open && (
          <ul className="absolute right-0 top-full z-20 min-w-32 overflow-hidden rounded-xl border border-line-strong bg-background shadow-lg">
            <li>
              <button
                type="button"
                className={ITEM}
                onClick={() => download(day.slice(0, 7))}
              >
                {monthName}만
              </button>
            </li>
            <li className="border-t border-line">
              <button type="button" className={ITEM} onClick={() => download()}>
                전체
              </button>
            </li>
          </ul>
        )}
      </div>
      <Toast error message={notice} onDone={() => setNotice("")} />
      <Toast flustered message={empty} onDone={() => setEmpty("")} />
    </>
  );
}
