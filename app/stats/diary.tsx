import { DiaryArt } from "@/app/berry";
import Link from "next/link";
import { Icon } from "@/app/icons";
import { dayInKorea, dayLabel, monthOf } from "@/lib/days";
import { kgLabel, sumWeights } from "@/lib/totals";

type OrderRow = { sent_at: string; weight: string | null };
type DeliveryRow = {
  delivery_date: string;
  pack_grams: number;
  pack_count: number;
};

const WEEK = ["일", "월", "화", "수", "목", "금", "토"];

// 날마다 모은 값
function byDay(orders: OrderRow[], deliveries: DeliveryRow[]) {
  const days = new Map<
    string,
    { weights: (string | null)[]; deliveryGrams: number }
  >();
  const at = (day: string) => {
    let entry = days.get(day);
    if (!entry) {
      entry = { weights: [], deliveryGrams: 0 };
      days.set(day, entry);
    }
    return entry;
  };
  for (const row of orders)
    at(dayInKorea(row.sent_at)).weights.push(row.weight);
  for (const row of deliveries) {
    at(row.delivery_date).deliveryGrams += row.pack_grams * row.pack_count;
  }
  return days;
}

// 다이어리 (통계의 달력 화면): 한 달 달력에 기록이 있는 날을 점으로 보여 주고,
// 날짜를 누르면 그날의 택배·납품으로 갈 수 있어요.
export function Diary({
  month,
  day,
  today,
  orders,
  deliveries,
}: {
  month: string;
  day: string | null;
  today: string;
  orders: OrderRow[];
  deliveries: DeliveryRow[];
}) {
  const { first, until, label } = monthOf(`${month}-01`);
  const days = byDay(orders, deliveries);
  const previous = new Date(`${first}T00:00:00Z`);
  previous.setUTCDate(0);
  const previousMonth = previous.toISOString().slice(0, 7);
  const nextMonth = until.slice(0, 7);
  const hasNext = nextMonth <= today.slice(0, 7);

  const lead = new Date(`${first}T00:00:00Z`).getUTCDay();
  const length = Number(
    new Date(new Date(`${until}T00:00:00Z`).getTime() - 86400000)
      .toISOString()
      .slice(8, 10),
  );

  const link = (target: string, pickDay?: string) =>
    `/stats/calendar?month=${target}${pickDay ? `&day=${pickDay}` : ""}`;

  const picked = day ? days.get(day) : undefined;
  const pickedWeights = picked ? sumWeights(picked.weights) : null;

  return (
    <section aria-label="다이어리" className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <Link
          href={link(previousMonth)}
          aria-label="지난달"
          className="flex size-11 items-center justify-center"
        >
          <Icon name="left" className="size-6" />
        </Link>
        <h2 className="text-strong font-bold">{label}</h2>
        {hasNext ? (
          <Link
            href={link(nextMonth)}
            aria-label="다음 달"
            className="flex size-11 items-center justify-center"
          >
            <Icon name="right" className="size-6" />
          </Link>
        ) : (
          <span
            aria-hidden="true"
            className="flex size-11 items-center justify-center text-disabled-text"
          >
            <Icon name="right" className="size-6" />
          </span>
        )}
      </div>
      <div
        role="grid"
        aria-label={`${label} 달력`}
        className="grid grid-cols-7 gap-y-1"
      >
        {WEEK.map((name) => (
          <span
            key={name}
            role="columnheader"
            className="text-center text-small text-sub"
          >
            {name}
          </span>
        ))}
        {Array.from({ length: lead }, (_, index) => (
          <span key={`blank-${index}`} role="gridcell" />
        ))}
        {Array.from({ length: length }, (_, index) => {
          const number = index + 1;
          const date = `${month}-${String(number).padStart(2, "0")}`;
          const entry = days.get(date);
          const future = date > today;
          const parcel = entry?.weights.length ?? 0;
          const delivery = entry?.deliveryGrams ?? 0;
          const selected = date === day;
          const description = [
            parcel > 0 ? `택배 ${parcel}건` : "",
            delivery > 0 ? `로컬 매장 ${kgLabel(delivery)}` : "",
          ]
            .filter(Boolean)
            .join(" ");
          // 기간 선택 창의 달력과 같아요: 고른 날은 검정 동그라미, 오늘은 테두리
          const inner = (
            <span
              className={`flex size-11 flex-col items-center justify-center gap-0.5 rounded-full text-[length:calc(var(--strong)-1px)] leading-none ${
                selected
                  ? "bg-foreground font-bold text-background"
                  : date === today
                    ? "border border-foreground"
                    : ""
              }`}
            >
              <span>{number}</span>
              <span className="flex h-2 items-center gap-1" aria-hidden="true">
                {parcel > 0 && (
                  <span
                    className={`size-1.5 rounded-full ${selected ? "bg-background" : "bg-sub"}`}
                  />
                )}
                {delivery > 0 && (
                  <span
                    className={`size-1.5 rounded-full border ${selected ? "border-background" : "border-sub"}`}
                  />
                )}
              </span>
            </span>
          );
          const cell = "flex h-12 items-center justify-center";
          return future ? (
            <span
              key={date}
              role="gridcell"
              className={`${cell} text-disabled-text`}
            >
              {inner}
            </span>
          ) : (
            <Link
              key={date}
              role="gridcell"
              href={link(month, date)}
              aria-label={`${Number(date.slice(5, 7))}월 ${number}일${description ? ` ${description}` : " 기록 없음"}`}
              aria-current={selected ? "date" : undefined}
              className={cell}
            >
              {inner}
            </Link>
          );
        })}
      </div>
      <p className="flex items-center gap-4 text-small text-sub">
        <span className="flex items-center gap-1">
          <span className="size-1.5 rounded-full bg-sub" aria-hidden="true" />
          택배
        </span>
        <span className="flex items-center gap-1">
          <span
            className="size-1.5 rounded-full border border-sub"
            aria-hidden="true"
          />
          로컬 매장
        </span>
      </p>

      {day ? (
        <div className="flex flex-col rounded-xl border border-line bg-background px-4 py-2">
          <p className="py-2 font-bold">{dayLabel(day, today)}</p>
          {picked ? (
            <>
              {picked.weights.length > 0 && pickedWeights && (
                <Link
                  href={`/history?date=${day}&from=calendar`}
                  className="flex min-h-12 items-center justify-between border-t border-line"
                >
                  <span>
                    택배 {picked.weights.length}건 ·{" "}
                    {kgLabel(pickedWeights.grams)}
                  </span>
                  <span className="flex items-center text-small text-sub">
                    주문 기록
                    <Icon name="right" className="size-5" />
                  </span>
                </Link>
              )}
              {picked.deliveryGrams > 0 && (
                <Link
                  href={`/delivery?date=${day}&from=calendar`}
                  className="flex min-h-12 items-center justify-between border-t border-line"
                >
                  <span>로컬 매장 {kgLabel(picked.deliveryGrams)}</span>
                  <span className="flex items-center text-small text-sub">
                    로컬 매장 기록
                    <Icon name="right" className="size-5" />
                  </span>
                </Link>
              )}
            </>
          ) : (
            <p className="border-t border-line py-3 text-small text-sub">
              <DiaryArt />
              이날은 택배와 로컬 매장 기록이 없어요.
            </p>
          )}
        </div>
      ) : (
        <p className="text-center text-small text-sub">
          날짜를 누르면 그날 기록으로 갈 수 있어요.
        </p>
      )}
    </section>
  );
}
