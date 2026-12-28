import type { Metadata } from "next";
import { Landing } from "./landing";

const TITLE = "택배 주문 전달";
const DESCRIPTION =
  "문자로 직접 주문받는 농장과 소상공인을 위한 서비스. 일일이 정리하던 주문 문자, 붙여넣기로 한 번에.";

// 로그인하지 않은 사람이 "/"를 열면 proxy.ts가 이 화면을 보여 줘요. 주소는 "/"로 남아요.
// 링크를 공유할 때 보이는 미리보기 이미지 (public/og.png)
const IMAGE = "/og.png";
const ALT = "택배 주문 전달 — 일일이 정리하던 주문 문자, 붙여넣기로 한 번에.";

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
  // 소개 화면은 흰 바탕 그대로예요. 앱 화면의 옅은 바탕을 쓰지 않아요.
  return (
    <div className="flex-1 bg-background">
      <Landing />
    </div>
  );
}
