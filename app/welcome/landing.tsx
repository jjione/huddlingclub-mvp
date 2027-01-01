/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { Brand } from "@/app/brand";
import { PRIMARY } from "@/app/ui";
import { Phone } from "./phone";
import { PasteScene, SendScene, StoreScene } from "./scenes";

// 기능 3개: 주문이 왔을 때 → 택배를 보낼 때 → 매장에 가져다줄 때 (2027-01-01 사용자와 정함)
const FEATURES = [
  {
    when: "주문 문자가 왔을 때",
    title: "뒤죽박죽 문자도 붙여넣으면 끝",
    lines: ["받은 그대로 붙여넣으세요.", "빠진 것만 알려줘요."],
    scene: <PasteScene />,
    cycle: "7s",
  },
  {
    when: "택배를 보낼 때",
    title: "여러 건을 한 번에 보내요",
    lines: ["골라서 한 번에 보내세요.", "보낸 주문은 날짜별로 쌓여요."],
    scene: <SendScene />,
    cycle: "8s",
  },
  {
    when: "매장에 가져다줄 때",
    title: "납품부터 회수까지 눌러서 기록",
    lines: ["팩 수를 − +로 적으세요.", "회수와 할인도 계산해요."],
    scene: <StoreScene />,
    cycle: "8s",
  },
];

const START = `${PRIMARY} flex w-full items-center justify-center md:w-64`;

export function Landing() {
  return (
    <main className="flex w-full flex-col">
      {/* 첫 화면: 글과 시작하기, 아래에 공유 그림의 블루베리 */}
      <div>
        <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-2 px-5 py-3">
          <Brand />
          <Link href="/login" className="flex min-h-11 items-center text-small">
            로그인
          </Link>
        </header>
        <section className="flex flex-col items-center gap-4 px-5 pt-8 text-center md:pt-14">
          <h1 className="break-keep text-[2.25rem] font-extrabold leading-tight md:text-[3.5rem]">
            농장의 하루를
            <br />한 바구니에
          </h1>
          <p className="break-keep text-body text-sub">
            문자로 주문받는 가족 농장을 위해
            <strong className="mt-1 block text-strong font-bold text-foreground">
              주문 문자를 붙여넣으면
              <br />
              택배 보낼 글이 돼요.
            </strong>
          </p>
          <Link href="/login" className={`${START} mt-2`}>
            시작하기
          </Link>
        </section>
        {/* 공유 그림의 아래 278px(블루베리들)만 보여요. 휴대폰에서는 두 배로 키워 가운데만 */}
        <div className="relative mx-auto mt-4 aspect-[600/278] w-full max-w-[1200px] overflow-hidden md:aspect-[1200/278]">
          <img
            src="/og-v2.png"
            alt=""
            width={1200}
            height={630}
            className="absolute bottom-0 left-1/2 w-[200%] max-w-none -translate-x-1/2 md:w-full"
          />
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-5xl flex-col px-5">
        {FEATURES.map(({ when, title, lines, scene, cycle }) => (
          <section
            key={title}
            className="grid items-center gap-6 py-8 md:grid-cols-2 md:gap-12 md:py-12"
          >
            <div className="flex flex-col items-start gap-3">
              <span className="rounded-md bg-foreground px-2 py-0.5 text-badge font-semibold text-background">
                {when}
              </span>
              <h2 className="break-keep text-title font-bold">{title}</h2>
              <p className="break-keep text-body text-sub">
                {lines.map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </p>
            </div>
            {/* 흰 판 위에 아이폰이 놓이고, 판 아래에서 잘려요. */}
            <div className="flex justify-center overflow-hidden rounded-2xl bg-background px-5 pt-6">
              <Phone cycle={cycle}>{scene}</Phone>
            </div>
          </section>
        ))}

        <section className="flex flex-col items-center gap-2 pt-10 text-center md:pt-16">
          <h2 className="break-keep text-title font-bold">
            기록은 통계에 저절로 모여요
          </h2>
          <p className="break-keep text-body text-sub">
            출고량과 정산 금액을 바로 확인해요.
          </p>
        </section>

        <section className="flex flex-col items-center gap-3 py-12 text-center md:py-16">
          <Link href="/login" className={START}>
            시작하기
          </Link>
        </section>
      </div>
    </main>
  );
}
