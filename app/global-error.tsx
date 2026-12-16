"use client";

// 전체 틀에서 오류가 났을 때의 화면. 틀을 대신하므로 html부터 그려요.
import ErrorPage from "@/app/error";
import "./globals.css";

export default function GlobalError({ retry }: { retry: () => void }) {
  return (
    <html lang="ko">
      <body>
        <link
          rel="stylesheet"
          precedence="default"
          href="https://cdn.jsdelivr.net/gh/sun-typeface/SUIT@2/fonts/variable/woff2/SUIT-Variable.css"
        />
        <ErrorPage retry={retry} />
      </body>
    </html>
  );
}
