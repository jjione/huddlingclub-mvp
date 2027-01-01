import type { Metadata } from "next";
import { Landing } from "./landing";

const TITLE = "바스켓 · 농장 기록 앱";
const DESCRIPTION =
  "주문 정리부터 수확량, 매장 납품과 정산까지 한곳에서 관리해요.";

// 로그인하지 않은 사람이 "/"를 열면 proxy.ts가 이 화면을 보여 줘요. 주소는 "/"로 남아요.
// 링크를 공유할 때 보이는 미리보기 이미지 (public/og-v2.png)
const IMAGE = "/og-v2.png";
const ALT = "basket — 농장의 하루를 한 바구니에";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: "/",
    siteName: TITLE,
    locale: "ko_KR",
    type: "website",
    images: [{ url: IMAGE, width: 1200, height: 630, alt: ALT }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: [{ url: IMAGE, alt: ALT }],
  },
};

export default function WelcomePage() {
  // 바탕은 공유 그림과 같은 옅은 연보라 하나예요. 목업이 놓이는 판만 흰색이에요.
  return (
    <div className="flex-1 bg-[var(--page)]">
      <Landing />
    </div>
  );
}
