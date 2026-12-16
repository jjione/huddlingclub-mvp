// 보낸 기록의 로딩·실패 모양 (docs/design.md "상태와 로딩").

import { ReloadIcon } from "@/app/reload-icon";

export function TotalsLoading() {
  return (
    <div className="flex min-h-20 items-center justify-center rounded-xl border border-line-strong px-4 py-3">
      <p className="text-small text-sub">합계를 불러오는 중…</p>
    </div>
  );
}

export function ListLoading() {
  return (
    <p role="status" className="text-center text-small text-sub">
      불러오는 중…
    </p>
  );
}

export function LoadFailed({
  message,
  href,
}: {
  message: string;
  href: string;
}) {
  return (
    <div role="alert" className="flex flex-col gap-2 rounded-xl border border-line-strong p-4">
      <p className="text-error">{message}</p>
      {/* 새로 불러와야 하므로 일반 링크를 써요. */}
      <a href={href} className="flex min-h-11 items-center gap-2 self-start font-semibold">
        <ReloadIcon />
        다시 불러오기
      </a>
    </div>
  );
}
