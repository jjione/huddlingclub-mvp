import Link from "next/link";
import { Icon } from "@/app/icons";
import { DatePicker } from "@/app/date-picker";
import { dayLabel, shiftDay } from "@/lib/days";

const ARROW = "flex size-12 items-center justify-center";

// ‹ 날짜 달력 › 와 "오늘 보기". base는 "/history" 같은 화면 주소예요.
export function DayNav({
  base,
  day,
  today,
  from = "",
}: {
  base: string;
  day: string;
  today: string;
  // "calendar"면 날짜를 넘겨도 주소에 남겨요.
  from?: string;
}) {
  const keep = from ? `&from=${from}` : "";
  return (
    <>
      <nav aria-label="날짜 이동" className="flex items-center justify-between">
        <Link
          href={`${base}?date=${shiftDay(day, -1)}${keep}`}
          aria-label="전날"
          className={ARROW}
        >
          <Icon name="left" />
        </Link>
        <DatePicker
          base={base}
          day={day}
          today={today}
          label={dayLabel(day, today)}
          keep={keep}
        />
        {day < today ? (
          <Link
            href={`${base}?date=${shiftDay(day, 1)}${keep}`}
            aria-label="다음 날"
            className={ARROW}
          >
            <Icon name="right" />
          </Link>
        ) : (
          <span aria-hidden="true" className={`${ARROW} text-disabled-text`}>
            <Icon name="right" />
          </span>
        )}
      </nav>
      {day < today && (
        <Link
          href={from ? `${base}?date=${today}${keep}` : base}
          className="flex min-h-11 items-center self-center text-small font-semibold"
        >
          오늘 보기
        </Link>
      )}
    </>
  );
}
