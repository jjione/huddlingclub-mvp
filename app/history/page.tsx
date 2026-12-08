import { io } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { orderLines } from "@/lib/parse-orders";
import { createClient } from "@/lib/supabase/server";

// 한 화면에 가져오는 주문 수. 더 오래된 것은 "이전 기록 보기"로 넘겨요.
const PAGE_SIZE = 200;

type Row = {
  id: string;
  recipient_name: string | null;
  phone: string | null;
  address: string | null;
  postcode: string | null;
  weight: string | null;
  sender_name: string | null;
  sent_at: string;
};

type SearchParams = Promise<{ before?: string | string[] }>;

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

// 날짜는 한국 시간으로 나눠요.
const dayKey = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const dayLabel = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "long",
  day: "numeric",
  weekday: "short",
});

function groupBy<T>(list: T[], keyOf: (value: T) => string) {
  const groups = new Map<string, T[]>();
  for (const value of list) {
    const key = keyOf(value);
    const group = groups.get(key);
    if (group) group.push(value);
    else groups.set(key, [value]);
  }
  return [...groups];
}

const dayOf = (row: Row) => dayKey.format(new Date(row.sent_at));

async function History({ searchParams }: { searchParams: SearchParams }) {
  // 로그인 확인은 현재 시각을 쓰므로, 요청이 들어온 뒤에 실행해요.
  await io();
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) redirect("/login");

  // 주소창에는 날짜만 담아요. 고객 정보는 넣지 않아요.
  const { before } = await searchParams;
  const until =
    typeof before === "string" && /^\d{4}-\d{2}-\d{2}$/.test(before)
      ? before
      : null;

  // DB의 권한 규칙 때문에 로그인한 사람의 기록만 돌아와요.
  let query = supabase
    .from("sent_orders")
    .select(
      "id, recipient_name, phone, address, postcode, weight, sender_name, sent_at",
    )
    .order("sent_at", { ascending: false })
    .order("id")
    .limit(PAGE_SIZE + 1);
  if (until) query = query.lt("sent_at", `${until}T00:00:00+09:00`);
  const { data, error } = await query;

  if (error) {
    return (
      <div role="alert" className="flex flex-col gap-2 rounded border p-3">
        <p>기록을 불러오지 못했어요. 인터넷을 확인하고 다시 열어 주세요.</p>
        {/* 새로 불러와야 하므로 일반 링크를 써요. */}
        <a href="/history" className="underline">
          다시 불러오기
        </a>
      </div>
    );
  }

  let rows = data as Row[];
  let olderThan: string | null = null;
  if (rows.length > PAGE_SIZE) {
    // 가장 오래된 날짜는 일부만 왔을 수 있어서 다음 화면으로 넘겨요.
    const cut = dayOf(rows[rows.length - 1]);
    const whole = rows.filter((row) => dayOf(row) !== cut);
    rows = whole.length ? whole : rows.slice(0, PAGE_SIZE);
    olderThan = dayOf(rows[rows.length - 1]);
  }

  if (!rows.length) {
    return <p>{until ? "더 이전 기록이 없어요." : "아직 보낸 기록이 없어요."}</p>;
  }

  return (
    <>
      {until && (
        <Link href="/history" className="underline">
          최근 기록 보기
        </Link>
      )}
      {groupBy(rows, dayOf).map(([day, dayRows]) => (
        <section key={day} className="flex flex-col gap-2">
          <h2 className="text-lg font-bold">
            {dayLabel.format(new Date(dayRows[0].sent_at))} · 총 {dayRows.length}
            건
          </h2>
          <ul className="flex flex-col gap-2">
            {dayRows.map((row) => (
              <li key={row.id} className="rounded border p-3">
                <p className="whitespace-pre-wrap break-words">
                  {orderLines({
                    name: row.recipient_name ?? "",
                    phone: row.phone ?? "",
                    address: row.address ?? "",
                    postcode: row.postcode ?? "",
                    weight: row.weight ?? "",
                    sender: row.sender_name ?? "",
                  }).join("\n") || "(읽은 내용이 없는 주문)"}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {olderThan && (
        <Link href={`/history?before=${olderThan}`} className="underline">
          이전 기록 보기
        </Link>
      )}
    </>
  );
}
