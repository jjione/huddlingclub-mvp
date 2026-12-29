// 보낸 기록의 로딩·실패 모양 (docs/design.md "상태와 로딩").

import { Art, Berries } from "@/app/berry";
import { ReloadIcon } from "@/app/reload-icon";

export function TotalsLoading() {
  return (
    <div className="flex min-h-20 items-center justify-center rounded-xl border border-line bg-background px-4 py-3">
      <p className="text-small text-sub">
        합계를 확인 중 <Berries />
      </p>
    </div>
  );
}

export function ListLoading() {
  return (
    <p role="status" className="text-center text-small text-sub">
      확인 중 <Berries />
    </p>
  );
}

export function LoadFailed({
  message,
  href,
  list = false,
  hideRetryIfListFailed = false,
}: {
  message: string;
  href: string;
  // 그날 목록의 실패인지
  list?: boolean;
  hideRetryIfListFailed?: boolean;
}) {
  return (
    <div
      role="alert"
      data-list-failed={list || undefined}
      className="flex flex-col gap-2 rounded-xl border border-line-strong bg-background p-4"
    >
      <Art
        name="face-flustered"
        width={56}
        height={56}
        className="berry-shake self-center"
      />
      <p className="text-error">{message}</p>
      {/* 새로 불러와야 하므로 일반 링크를 써요. */}
      <a
        href={href}
        className={`flex min-h-11 items-center gap-2 self-start font-semibold ${hideRetryIfListFailed ? "[main:has([data-list-failed])_&]:hidden" : ""}`}
      >
        <ReloadIcon />
        다시 불러오기
      </a>
    </div>
  );
}
