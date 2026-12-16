"use client";

// 전체 틀에서 오류가 났을 때의 화면. 틀을 대신하므로 html부터 그려요.
import ErrorPage from "@/app/error";
import "./globals.css";

export default function GlobalError({ retry }: { retry: () => void }) {
  return (
    <html lang="ko">
      <body>
        <ErrorPage retry={retry} />
      </body>
    </html>
  );
}
