import { ReloadIcon } from "@/app/reload-icon";

// 저장이나 불러오기가 계속 안 될 때의 안내. 로그인이 풀렸으면
// 새로고침할 때 로그인 화면으로 가요.
export function SessionHint({ href, note }: { href: string; note?: string }) {
  return (
    <div className="flex flex-col items-start">
      {note && <p className="text-small">{note}</p>}
      {/* 로그인을 다시 확인해야 하므로 일반 링크를 써요. */}
      <a href={href} className="flex min-h-11 items-center gap-2 font-semibold">
        <ReloadIcon />
        새로고침
      </a>
    </div>
  );
}
