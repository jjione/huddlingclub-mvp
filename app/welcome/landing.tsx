import Link from "next/link";
import { PRIMARY } from "@/app/ui";
import { HeroArt } from "./hero-art";
import { Phone } from "./phone";
import { ConfirmScene, PasteScene, SendScene } from "./scenes";

// 핵심 흐름 순서 (docs/slices.md): ① 붙여넣기 → ② 훑어보고 애매한 것만 확인 → ③ 보내기
const FEATURES = [
  {
    caption: "주문 붙여넣기부터 자동 정리까지",
    title: "제각각인 주문도 한 번에 정리해요.",
    lines: [
      "여러 주문 문자를 받은 그대로 붙여넣으세요.",
      "이름, 연락처, 주소, 무게를 통일된 양식으로 정리해요.",
    ],
    scene: <PasteScene />,
  },
  {
    caption: "누락된 정보 확인부터 수정까지",
    title: "빠진 정보는 한 번 더 확인해요.",
    lines: [
      "주문에 빠진 정보가 있다면 알려드려요.",
      "필요한 부분만 확인하고 수정하면 돼요.",
    ],
    scene: <ConfirmScene />,
  },
  {
    caption: "주문 전달부터 기록 확인까지",
    title: "보낸 주문은 한눈에 확인해요.",
    lines: [
      "정리된 주문을 한 번에 복사해 기사님께 전달하세요.",
      "보낸 주문은 날짜별로 기록되어 언제든 다시 확인할 수 있어요.",
    ],
    scene: <SendScene />,
    cycle: "7s",
  },
];

const START = `${PRIMARY} flex w-full items-center justify-center md:w-64`;

// 서비스 심볼: 문자 말풍선 안의 택배 상자
function Symbol() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className="size-8">
      <path
        d="M9 3h14a7 7 0 0 1 7 7v10a7 7 0 0 1-7 7H12l-8 4 2-7a7 7 0 0 1-4-6V10a7 7 0 0 1 7-7Z"
        fill="#6554C0"
      />
      <path
        d="M10 11h12v9H10zM10 14h12M16 11v3"
        fill="none"
        stroke="#fff"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Landing() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col px-5">
      <header className="flex items-center justify-between gap-2 py-3">
        <h1 className="flex items-center gap-2 text-strong font-extrabold">
          <Symbol />
          택배 주문 전달
        </h1>
        <Link href="/login" className="flex min-h-11 items-center text-small">
          로그인
        </Link>
      </header>

      {/* 첫 화면: PC는 왼쪽 글 · 오른쪽 그림, 휴대폰은 글 아래에 그림 */}
      <section className="grid items-center gap-8 rounded-3xl bg-[#FCFBF9] py-8 md:grid-cols-2 md:gap-10 md:px-6 md:py-14">
        <div className="flex flex-col items-center gap-4 text-center md:items-start md:text-left">
          <p className="break-keep text-number font-extrabold md:text-[2.5rem] md:leading-tight">
            일일이 정리하던
            <br />
            주문 문자,
            <br />
            붙여넣기로 한 번에.
          </p>
          <p className="text-balance break-keep text-body text-sub">
            이름부터 주소, 무게까지 알아서 정리해 드려요.
          </p>
          <div className="mt-2 flex w-full flex-col items-center gap-2 md:flex-row md:gap-5">
            <Link href="/login" className={START}>
              시작하기
            </Link>
            <a
              href="#how"
              className="flex min-h-11 items-center text-small font-semibold underline underline-offset-4"
            >
              사용법 보기
            </a>
          </div>
        </div>
        <HeroArt className="h-[210px] w-full md:h-auto" />
      </section>

      <h2
        id="how"
        className="scroll-mt-4 pt-10 text-center text-title font-bold md:pt-16"
      >
        이렇게 사용하면 돼요.
      </h2>

      {FEATURES.map(({ caption, title, lines, scene, cycle }, index) => (
        <section
          key={title}
          className="grid items-center gap-6 py-6 md:grid-cols-2 md:gap-12 md:py-10"
        >
          <div className="flex flex-col items-start gap-3">
            <span className="rounded-md bg-foreground px-2 py-0.5 text-badge font-semibold text-background">
              {String(index + 1).padStart(2, "0")}
            </span>
            <h3 className="text-title font-bold">{title}</h3>
            <p className="text-body text-sub">
              {lines.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </p>
          </div>
          {/* 옅은 회색 판 위에 아이폰이 놓이고, 판 아래에서 잘려요. */}
          <div className="overflow-hidden rounded-2xl bg-surface px-5 pt-4">
            <p className="text-small text-sub">{caption}</p>
            <div className="mt-4 flex justify-center">
              <Phone cycle={cycle}>{scene}</Phone>
            </div>
          </div>
        </section>
      ))}

      <section className="flex flex-col items-center gap-3 py-14 text-center md:py-20">
        <p className="text-small text-sub">처음 한 번만 번호를 넣으면 돼요.</p>
        <Link href="/login" className={START}>
          시작하기
        </Link>
      </section>
    </main>
  );
}
