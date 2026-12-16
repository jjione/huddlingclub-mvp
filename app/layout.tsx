import type { Metadata } from "next";
import { LargeText } from "@/app/large-toggle";
import { OfflineNotice } from "@/app/offline-notice";
import "./globals.css";

export const metadata: Metadata = {
  title: "택배 주문 전달",
  description: "받은 주문 문자를 정리해 택배기사에게 보내요.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <link
          rel="stylesheet"
          precedence="default"
          href="https://cdn.jsdelivr.net/gh/sun-typeface/SUIT@2/fonts/variable/woff2/SUIT-Variable.css"
        />
        {children}
        <OfflineNotice />
        <LargeText />
      </body>
    </html>
  );
}
