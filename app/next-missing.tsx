import Link from "next/link";
import { Icon } from "@/app/icons";
import { ReturnLink } from "@/app/stats/return-link";

// 다음 날로 가는 버튼. 탭 바 바로 위에 떠 있어요.
export function NextDay({
  href,
  label,
  as: Anchor = Link,
}: {
  href: string;
  label: string;
  as?: typeof Link | typeof ReturnLink;
}) {
  return (
    <>
      {/* 끝까지 내렸을 때 마지막 내용이 버튼에 가리지 않게 비워 둬요. */}
      <div aria-hidden="true" className="h-14 shrink-0" />
      {/* 알림 글(z-10)이 뜨면 그 아래로 가요. */}
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--tab-h)+12px)] z-[9] flex justify-center px-5">
        <Anchor
          href={href}
          className="pointer-events-auto flex min-h-14 items-center gap-1 rounded-xl bg-foreground/80 pr-4 pl-5 font-semibold text-background backdrop-blur-sm"
        >
          {label}
          <Icon name="right" className="size-5" />
        </Anchor>
      </div>
    </>
  );
}

// 통계에서 시작한 일을 다 마쳤을 때: 알림 글과 함께 통계로 돌아가는 버튼.
export function BackToStats({
  message,
  href,
}: {
  message: string;
  href: string;
}) {
  return (
    <>
      <p role="status" className="py-2 text-center text-sub">
        {message}
      </p>
      <NextDay href={href} label="통계로 돌아가기" as={ReturnLink} />
    </>
  );
}

// 통계에서 "안 적은 곳"을 눌러 왔을 때, 이 날을 다 적었으면 다음 날짜로 안내해요.
export function NextMissing({
  href,
  what,
  back,
}: {
  // 다음으로 안 적은 날의 주소. 없으면 null
  href: string | null;
  what: string;
  // 돌아갈 통계 주소
  back: string;
}) {
  if (!href) {
    return <BackToStats message={`${what}을 모두 적었어요.`} href={back} />;
  }
  return <NextDay href={href} label={`다음 빈 ${what} 보기`} />;
}
