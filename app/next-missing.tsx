import Link from "next/link";
import { Icon } from "@/app/icons";

// 다음 날로 가는 넓은 버튼
export function NextDay({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="flex min-h-12 items-center justify-center gap-1 rounded-lg border border-line-strong font-semibold"
    >
      {label}
      <Icon name="right" className="size-5" />
    </Link>
  );
}

// 통계에서 "안 적은 곳"을 눌러 왔을 때, 이 날을 다 적었으면 다음 날짜로 안내해요.
export function NextMissing({
  href,
  what,
}: {
  // 다음으로 안 적은 날의 주소. 없으면 null
  href: string | null;
  what: string;
}) {
  if (!href) {
    return (
      <p role="status" className="py-2 text-center text-sub">
        {what}을 모두 적었어요.
      </p>
    );
  }
  return <NextDay href={href} label="다음 안 적은 날" />;
}
