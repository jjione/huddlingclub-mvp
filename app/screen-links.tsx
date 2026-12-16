import Link from "next/link";

const SCREENS = [
  ["/", "주문 붙여넣기"],
  ["/history", "보낸 기록"],
] as const;

// 화면을 오가는 링크
export function ScreenLinks({ current }: { current: string }) {
  return (
    <nav aria-label="화면 이동" className="flex gap-4">
      {SCREENS.map(([href, name]) =>
        href === current ? (
          <span key={href} aria-current="page" className="font-bold">
            {name}
          </span>
        ) : (
          <Link key={href} href={href} className="underline">
            {name}
          </Link>
        ),
      )}
    </nav>
  );
}
