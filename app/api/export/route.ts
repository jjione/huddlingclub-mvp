// 보낸 기록 내려받기 (S18). 로그인한 사람의 정리된 기록만 CSV로 만들어요.
// 원문은 넣지 않고, 어디에도 저장하거나 보내지 않아요. 받는 곳은 요청한 기기뿐이에요.

import { monthOf } from "@/lib/days";
import { formatPhone, formatWeight } from "@/lib/parse-orders";
import { readAll } from "@/lib/read-all";
import { createClient } from "@/lib/supabase/server";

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

const koreanDay = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul" });

// 엑셀이 글을 수식으로 읽지 않게, 위험한 첫 글자 앞에 작은따옴표를 붙여요.
function cell(value: string) {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}

// 우편번호 앞의 0(06236)이 엑셀에서 사라지지 않게 글자로 못 박아요.
function postcodeCell(value: string) {
  return /^\d+$/.test(value) ? `="${value}"` : cell(value);
}

// ?month=2026-12 처럼 주면 그 달만, 없으면 전체를 내려줘요.
export async function GET(request: Request) {
  const month = new URL(request.url).searchParams.get("month");
  if (month !== null && !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    return new Response(null, { status: 400 });
  }
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return new Response(null, { status: 401 });

  // DB의 권한 규칙 때문에 로그인한 사람의 기록만 돌아와요.
  const range = month ? monthOf(`${month}-01`) : null;
  const rows = await readAll<Row>((from, to) => {
    let query = supabase
      .from("sent_orders")
      .select(
        "id, recipient_name, phone, address, postcode, weight, sender_name, sent_at",
      );
    if (range) {
      query = query
        .gte("sent_at", `${range.first}T00:00:00+09:00`)
        .lt("sent_at", `${range.until}T00:00:00+09:00`);
    }
    return query
      .order("sent_at", { ascending: false })
      .order("id")
      .range(from, to);
  });
  if (!rows) return new Response(null, { status: 500 });
  // 기록이 없으면 제목 줄만 있는 빈 파일을 만들지 않아요.
  if (rows.length === 0) return new Response(null, { status: 204 });

  const lines = [
    ["보낸 날짜", "이름", "전화번호", "주소", "우편번호", "무게", "보내는 사람"]
      .map(cell)
      .join(","),
    ...rows.map((row) =>
      [
        cell(koreanDay.format(new Date(row.sent_at))),
        cell(row.recipient_name ?? ""),
        cell(formatPhone(row.phone ?? "")),
        cell(row.address ?? ""),
        postcodeCell(row.postcode ?? ""),
        cell(formatWeight(row.weight ?? "")),
        cell(row.sender_name ?? ""),
      ].join(","),
    ),
  ];

  // 맨 앞의 BOM이 있어야 엑셀에서 한글이 깨지지 않아요.
  return new Response(`﻿${lines.join("\r\n")}\r\n`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
