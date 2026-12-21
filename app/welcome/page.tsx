import type { Metadata } from "next";
import { Landing } from "./landing";

const TITLE = "택배 주문 전달";
const DESCRIPTION =
  "받은 주문 문자를 붙여넣으면 택배기사님께 보낼 같은 모양의 문자가 되고, 보낸 기록은 저절로 쌓여요.";

// 로그인하지 않은 사람이 "/"를 열면 proxy.ts가 이 화면을 보여 줘요. 주소는 "/"로 남아요.
// 링크를 공유할 때 보이는 미리보기 이미지 (public/og.png)
const IMAGE = "/og.png";
const ALT = "택배 주문 전달 — 받은 주문 문자를 붙여넣으면 택배기사님께 보낼 문자가 돼요.";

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
  return <Landing />;
}
