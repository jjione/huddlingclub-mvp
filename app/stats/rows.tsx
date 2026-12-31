// 통계 카드의 줄. 이름은 왼쪽, 숫자는 오른쪽이고 누르면 내역이 펼쳐져요.
import Link from "next/link";
import { Icon, type IconName } from "@/app/icons";

// 펼친 설명의 한 줄. 객체면 가운데의 건수를 눌러서 고치러 갈 수 있어요.
export type Line =
  | string
  // 매장 한 곳: 이름은 왼쪽, 합은 오른쪽. 아래 내역도 [계산식, 금액] 두 칸이에요.
  // "1건 ›"처럼 글자 바로 옆에 화살표가 있는 링크
  | { label: string; href: string }
  // 화살표가 글자 바로 옆에 붙는 짧은 줄들: "후숙 3kg ›" (기타)
  | { side: { text: string; href: string }[] }
  // href가 있으면 줄 전체를 눌러 그날로 가요.
  | {
      name: string;
      value: string;
      details: [string, string][];
      href?: string;
      // 매장 한 곳: 출고량과 매출에서 같은 모양(굵은 이름, 매장 사이 선)이에요.
      store?: boolean;
    }
  | { before: string; count: string; after: string; href: string; go: string };

// 출고량·매출을 한 카드씩 묶어요.
export const GROUP = "rounded-xl border border-line bg-background px-4 py-1";

// 묶음의 제목과 합. 오른쪽 여백은 아래 줄의 ∨ 자리만큼이에요.
export function GroupTitle({ name, value }: { name: string; value: string }) {
  return (
    <p className="flex min-h-12 items-center justify-between pr-6 text-strong font-bold">
      <span>{name}</span>
      <span>{value}</span>
    </p>
  );
}

export function Row({
  icon,
  name,
  value,
  lines,
  bare = false,
}: {
  icon: IconName;
  name: string;
  value: React.ReactNode;
  lines: Line[];
  // 카드에 혼자 있어 위의 선이 필요 없을 때 (기타)
  bare?: boolean;
}) {
  const label = (
    <span className="flex items-center gap-2">
      <Icon name={icon} className="size-6 text-[#716F80]" />
      {name}
    </span>
  );
  // 펼칠 내용이 없으면 누를 수 없는 한 줄이에요.
  if (lines.length === 0) {
    return (
      <li className={bare ? "" : "border-t border-line"}>
        <p className="flex min-h-12 items-center justify-between gap-2 pr-6">
          {label}
          <span>{value}</span>
        </p>
      </li>
    );
  }
  return (
    <li className={bare ? "" : "border-t border-line"}>
      <details className="group/row">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 [&::-webkit-details-marker]:hidden">
          {label}
          <span className="flex items-center gap-1">
            {value}
            <Icon
              name="down"
              className="size-5 text-sub transition-transform group-open/row:rotate-180"
            />
          </span>
        </summary>
        <div className="relative -mt-3 flex flex-col pb-1 pl-8 max-[359px]:pl-0 text-small font-normal text-sub">
          {lines.map((line) =>
            typeof line === "string" ? (
              // 읽는 줄도 누르는 줄(44px)과 같은 간격이에요.
              <p key={line} className="py-2.5">
                {line}
              </p>
            ) : "side" in line ? (
              <p key="side" className="flex flex-col items-start">
                {line.side.map((item) => (
                  <Link
                    key={item.text}
                    href={item.href}
                    aria-label={`${item.text}, 적은 날 보기`}
                    className="flex min-h-10 items-center gap-0.5 pr-3"
                  >
                    {item.text}
                    <Icon name="right" className="size-4 text-primary" />
                  </Link>
                ))}
              </p>
            ) : "label" in line ? (
              <Link
                key={line.label}
                href={line.href}
                aria-label={`${line.label}, 적은 날 보기`}
                className="flex min-h-11 items-center self-start pr-3 font-semibold text-primary"
              >
                {line.label} 보기
              </Link>
            ) : "name" in line && line.href ? (
              // 오른쪽 여백은 위 줄의 ∨ 자리만큼이에요.
              <Link
                key={line.name}
                href={line.href}
                aria-label={`${line.name} ${line.value}, 적은 날 보기`}
                className="flex min-h-11 items-center justify-between gap-2 pr-6 font-semibold text-primary"
              >
                <span>{line.name}</span>
                <span>{line.value}</span>
              </Link>
            ) : "name" in line ? (
              // 오른쪽 여백은 위 줄의 ∨ 자리만큼이에요.
              <div
                key={line.name}
                // 내역이 있는 매장끼리는 선으로 나눠요.
                // 딸린 줄이 없는 것(택배 무게별 등)은 매장 내역의 줄처럼 촘촘하게.
                className={`pr-6 ${line.store ? "border-t border-line py-2.5 first:border-t-0" : "first:pt-2.5 last:pb-2.5"}`}
              >
                <p
                  className={`flex justify-between gap-2 text-foreground ${line.store ? "font-semibold" : ""}`}
                >
                  <span>{line.name}</span>
                  <span>{line.value}</span>
                </p>
                {line.details.map(([text, amount]) => (
                  <p key={text} className="flex justify-between gap-2 pl-3">
                    <span>{text}</span>
                    <span className="shrink-0">{amount}</span>
                  </p>
                ))}
              </div>
            ) : (
              // 빨간 글씨를 누르면 그날 화면으로 가요
              <p key={line.href} className="flex min-h-11 items-center gap-1">
                {line.before}
                <Link
                  href={line.href}
                  aria-label={`${line.count}, ${line.go}`}
                  className="inline-flex min-h-10 items-center font-semibold text-error underline underline-offset-4"
                >
                  {line.count}
                </Link>
                {line.after}
              </p>
            ),
          )}
        </div>
      </details>
    </li>
  );
}
