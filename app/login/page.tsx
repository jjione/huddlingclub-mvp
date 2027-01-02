import type { Viewport } from "next";
import { LoginScreen } from "./login-screen";

// 시작 화면은 높이와 가로세로에 맞춰 그려서, 글자판이 올라와도 화면 높이를 그대로 둬요.
export const viewport: Viewport = { interactiveWidget: "resizes-visual" };

export default function LoginPage() {
  return (
    <div className="flex flex-1 flex-col bg-[#f6f4fc]">
      {/* 시작 화면의 슬로건이 다른 글꼴로 잠깐 보이지 않게 미리 받아 둬요. */}
      <link
        rel="preload"
        as="font"
        type="font/woff2"
        crossOrigin="anonymous"
        href="https://cdn.jsdelivr.net/npm/@fontsource/line-seed-sans-kr@6.0.1/files/line-seed-sans-kr-korean-400-normal.woff2"
      />
      <main className="mx-auto flex w-full max-w-sm flex-col gap-3 px-5 py-6">
        <LoginScreen />
      </main>
    </div>
  );
}
