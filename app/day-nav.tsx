import Link from "next/link";
import { DatePicker } from "@/app/date-picker";
import { dayLabel, shiftDay } from "@/lib/days";

const ARROW = "rounded border border-gray-400 px-5 py-2 text-lg";

// < 날짜 📅 > 와 "오늘 보기". base는 "/history" 같은 화면 주소예요.
export function DayNav({
  base,
  day,
  today,
}: {
  base: string;
  day: string;
  today: string;
}) {
  return (
    <>
      <nav aria-label="날짜 이동" className="flex items-center justify-between">
        <Link
          href={`${base}?date=${shiftDay(day, -1)}`}
          aria-label="전날"
          className={ARROW}
        >
          &lt;
        </Link>
        <DatePicker
          base={base}
          day={day}
          today={today}
          label={dayLabel(day, today)}
        />
        {day < today ? (
          <Link
            href={`${base}?date=${shiftDay(day, 1)}`}
            aria-label="다음 날"
            className={ARROW}
          >
            &gt;
          </Link>
        ) : (
          <span aria-hidden="true" className={`${ARROW} opacity-30`}>
            &gt;
          </span>
        )}
      </nav>
      {day < today && (
        <Link href={base} className="self-center underline">
          오늘 보기
        </Link>
      )}
    </>
  );
}
