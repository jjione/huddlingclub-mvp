// 보낸 기록의 로딩·실패 모양 (docs/design.md "상태와 로딩").
// 회색 바탕은 "확인 필요"에만 쓰므로, 로딩 자리는 테두리만 그려요.

export function TotalsLoading() {
  return (
    <div className="flex min-h-20 items-center rounded-xl border border-line-strong px-4 py-3">
      <p className="text-small text-sub">합계를 불러오는 중…</p>
    </div>
  );
}

export function ListLoading() {
  return (
    <div role="status" className="flex flex-col gap-3">
      <p className="text-small text-sub">불러오는 중…</p>
      {[1, 2, 3].map((row) => (
        <div
          key={row}
          aria-hidden="true"
          className="h-16 rounded-xl border border-line"
        />
      ))}
    </div>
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
    <div role="alert" className="flex flex-col gap-2 rounded-xl bg-error-bg p-4">
      <p className="text-error">{message}</p>
      {/* 새로 불러와야 하므로 일반 링크를 써요. */}
      <a href={href} className="flex min-h-11 items-center self-start font-semibold">
        다시 불러오기
      </a>
    </div>
  );
}
