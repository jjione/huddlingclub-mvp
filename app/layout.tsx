import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { CopyOrders } from "@/app/copy-orders";
import { LargeText } from "@/app/large-toggle";
import { OfflineNotice } from "@/app/offline-notice";
import "./globals.css";

export const metadata: Metadata = {
  // 링크를 공유할 때 미리보기 이미지 주소의 기준이에요.
  metadataBase: new URL("https://huddlingclub-mvp.vercel.app"),
  title: "basket",
  description: "받은 주문 문자를 정리해 택배기사에게 보내요.",
};

// 글자판이 올라오면 브라우저가 화면 높이를 직접 줄여요(갤럭시 크롬). 아래에 붙은 창이
// 글자판 바로 위에 와요. 높이를 계산해서 맞추면 크롬 아래 도구 막대만큼 뜨는 일이 있었어요.
export const viewport: Viewport = { interactiveWidget: "resizes-content" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // data-large는 화면을 그리기 전에 스크립트가 붙이므로 서버 글과 달라도 괜찮아요.
    <html lang="ko" className="h-full antialiased" suppressHydrationWarning>
      <body className="min-h-full flex flex-col">
        {/* 저장된 "큰글"을 첫 화면부터 적용해요. 늦으면 작은 글자가 잠깐 보였다가 커져요. */}
        <Script id="large-text" strategy="beforeInteractive">
          {
            'try{var s=localStorage.getItem("large-text"),d=document.documentElement;if(s!=="0")d.setAttribute("data-large","");if(s==="2")d.setAttribute("data-larger","")}catch(e){}'
          }
        </Script>
        {/* 로그인 화면이 먼저 번쩍 보이지 않게, 시작 화면이 붙기 전까지 바탕색으로 덮어요. */}
        <Script id="splash-cover" strategy="beforeInteractive">
          {
            'try{if(location.pathname==="/login")document.documentElement.setAttribute("data-splash","")}catch(e){}'
          }
        </Script>
        <link
          rel="stylesheet"
          precedence="default"
          href="https://cdn.jsdelivr.net/gh/sun-typeface/SUIT@2/fonts/variable/woff2/SUIT-Variable.css"
        />
        {children}
        <OfflineNotice />
        <LargeText />
        <CopyOrders />
      </body>
    </html>
  );
}
