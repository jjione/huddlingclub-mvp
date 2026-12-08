import { io } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import {
  formatPhone,
  formatWeight,
  orderLines,
} from "@/lib/parse-orders";
import { createClient } from "@/lib/supabase/server";

type Row = {
  id: string;
  recipient_name: string | null;
  phone: string | null;
  address: string | null;
  postcode: string | null;
  weight: string | null;
  sender_name: string | null;
};

type SearchParams = Promise<{ date?: string | string[] }>;

export default function HistoryPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-4 p-4">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-bold">보낸 기록</h1>
        <Link href="/" className="underline">
          주문 붙여넣기
        </Link>
      </header>
      <Suspense fallback={<p>불러오는 중…</p>}>
        <History searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

// 날짜는 한국 시간으로 나눠요. "2026-12-09" 모양이에요.
const koreanDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

// 날짜 글자만 계산할 때는 시간대의 영향이 없게 UTC로 다뤄요.
function shiftDay(day: string, amount: number) {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

// 주소창의 값이 실제 날짜이고 오늘보다 뒤가 아닐 때만 써요.
function readDay(value: string | string[] | undefined, today: string) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return today;
  }
  const real = !Number.isNaN(Date.parse(value)) && shiftDay(value, 0) === value;
  return real && value < today ? value : today;
}

// 올해가 아니면 연도도 보여 줘요.
function dayLabel(day: string, today: string) {
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "UTC",
    year: day.slice(0, 4) === today.slice(0, 4) ? undefined : "numeric",
    month: "long",
    day: "numeric",
    weekday: "short",
  }).format(new Date(`${day}T00:00:00Z`));
}

const ARROW = "rounded border border-gray-400 px-5 py-2 text-lg";

async function History({ searchParams }: { searchParams: SearchParams }) {
  // 로그인 확인과 오늘 날짜는 현재 시각을 쓰므로, 요청이 들어온 뒤에 실행해요.
  await io();
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) redirect("/login");

  // 주소창에는 날짜만 담아요. 고객 정보는 넣지 않아요.
  const today = koreanDay.format(new Date());
  const day = readDay((await searchParams).date, today);

  return (
    <>
      <nav aria-label="날짜 이동" className="flex items-center justify-between">
        <Link
          href={`/history?date=${shiftDay(day, -1)}`}
          aria-label="전날"
          className={ARROW}
        >
          &lt;
        </Link>
        <h2 className="text-lg font-bold">{dayLabel(day, today)}</h2>
        {day < today ? (
          <Link
            href={`/history?date=${shiftDay(day, 1)}`}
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
        <Link href="/history" className="self-center underline">
          오늘 보기
        </Link>
      )}
      <DayOrders day={day} />
    </>
  );
}

async function DayOrders({ day }: { day: string }) {
  const supabase = await createClient();
  // DB의 권한 규칙 때문에 로그인한 사람의 기록만 돌아와요.
  const { data, error } = await supabase
    .from("sent_orders")
    .select(
      "id, recipient_name, phone, address, postcode, weight, sender_name",
    )
    .gte("sent_at", `${day}T00:00:00+09:00`)
    .lt("sent_at", `${shiftDay(day, 1)}T00:00:00+09:00`)
    .order("sent_at", { ascending: false })
    .order("id");

  if (error) {
    return (
      <div role="alert" className="flex flex-col gap-2 rounded border p-3">
        <p>기록을 불러오지 못했어요. 인터넷을 확인하고 다시 열어 주세요.</p>
        {/* 새로 불러와야 하므로 일반 링크를 써요. */}
        <a href={`/history?date=${day}`} className="underline">
          다시 불러오기
        </a>
      </div>
    );
  }

  const rows = data as Row[];
  if (!rows.length) {
    return <p className="text-center">이 날은 보낸 기록이 없어요.</p>;
  }

  return (
    <section className="flex flex-col gap-2">
      <p>총 {rows.length}건</p>
      <ul className="flex flex-col gap-2">
        {rows.map((row) => (
          <li key={row.id} className="rounded border p-3">
            <p className="whitespace-pre-wrap break-words">
              {orderLines({
                name: row.recipient_name ?? "",
                phone: formatPhone(row.phone ?? ""),
                address: row.address ?? "",
                postcode: row.postcode ?? "",
                weight: formatWeight(row.weight ?? ""),
                sender: row.sender_name ?? "",
              }).join("\n") || "(읽은 내용이 없는 주문)"}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
