// 저장이나 불러오기가 계속 안 될 때의 안내. 로그인이 풀렸는지 가려내지는 않고,
// 새로고침하면 (풀린 경우) 로그인 화면으로 가요.
export function SessionHint({ href, note }: { href: string; note: string }) {
  return (
    <div className="flex flex-col items-start">
      <p className="text-small">
        계속 안 되면 로그인이 풀렸을 수 있어요. 새로고침하면 로그인 화면이
        나와요. {note}
      </p>
      {/* 로그인을 다시 확인해야 하므로 일반 링크를 써요. */}
      <a href={href} className="flex min-h-11 items-center font-semibold">
        새로고침
      </a>
    </div>
  );
}
