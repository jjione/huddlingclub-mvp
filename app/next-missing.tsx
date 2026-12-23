import Link from "next/link";
import { Icon } from "@/app/icons";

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
  return (
    <Link
      href={href}
      className="flex min-h-12 items-center justify-center gap-1 rounded-lg border border-line-strong font-semibold"
    >
      다음 안 적은 날
      <Icon name="right" className="size-5" />
    </Link>
  );
}
