// "일간·주간·월간"의 고른 칸 뒤에 깔리는 흰 칸. 다른 칸을 누르면 미끄러져 가요.
// index가 -1이면(직접 고른 기간·올해) 숨겨요.
export function UnitPill({ index }: { index: number }) {
  return (
    <span
      aria-hidden="true"
      className={`absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/3)] rounded-lg bg-background transition-transform duration-200 ease-out motion-reduce:transition-none ${
        index < 0 ? "hidden" : ""
      }`}
      style={{ transform: `translateX(${Math.max(index, 0) * 100}%)` }}
    />
  );
}
