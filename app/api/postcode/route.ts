// 우편번호 찾기 (D8). 로그인한 요청만 받고, 주소와 결과를 저장하거나 기록하지 않아요.
// 승인키(JUSO_API_KEY)는 서버에서만 써요.

import { pickPostcode, readRoadAddress } from "@/lib/road-address";
import { createClient } from "@/lib/supabase/server";

const SEARCH_URL = "https://business.juso.go.kr/addrlink/addrLinkApi.do";

// 검색어 때문에 생긴 오류는 "못 찾음"으로 봐요. 그 밖(승인키 등)은 검색 실패예요.
const KEYWORD_ERRORS = /^E00(?:0[5689]|1[01235])$/;

function failed(status: number) {
  return Response.json({ status: "error" }, { status });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return failed(401);

  const body = await request.json().catch(() => null);
  const address: unknown = body?.address;
  if (typeof address !== "string" || address.length > 200) return failed(400);

  // 도로명과 건물번호를 읽을 수 없으면 밖으로 아무것도 보내지 않아요.
  const wanted = readRoadAddress(address);
  if (!wanted) return Response.json({ status: "none" });

  const key = process.env.JUSO_API_KEY;
  if (!key) return failed(500);

  try {
    // 주소가 인터넷 주소(URL)에 남지 않게 본문에 담아 보내요.
    const response = await fetch(SEARCH_URL, {
      method: "POST",
      body: new URLSearchParams({
        confmKey: key,
        currentPage: "1",
        countPerPage: "100",
        resultType: "json",
        keyword: wanted.keyword,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    const { results } = await response.json();
    const code: string = results.common.errorCode;
    if (code !== "0") {
      return KEYWORD_ERRORS.test(code)
        ? Response.json({ status: "none" })
        : failed(502);
    }
    return Response.json(
      pickPostcode(
        wanted,
        Number(results.common.totalCount),
        results.juso ?? [],
      ),
    );
  } catch {
    return failed(502);
  }
}
