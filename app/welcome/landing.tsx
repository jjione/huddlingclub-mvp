import Link from "next/link";
import { PRIMARY } from "@/app/ui";
import { Phone } from "./phone";
import { ConfirmScene, PasteScene, SendScene } from "./scenes";

// 핵심 흐름 순서 (docs/slices.md): ① 붙여넣기 → ② 훑어보고 애매한 것만 확인 → ③ 보내기
const FEATURES = [
  {
    label: "농장주 · 붙여넣기",
    title: "문자를 그대로 붙여넣기",
    lines: [
      "여러 사람 주문도 한 번에 붙여넣으세요.",
      "기사님께 보낼 같은 모양의 문자가 돼요.",
    ],
    scene: <PasteScene />,
  },
  {
    label: "농장주 · 확인",
    title: "애매한 주문만 확인",
    lines: [
      "빠진 것이나 잘못된 주소만 알려 드려요.",
      "고치면 바로 다른 주문과 같아져요.",
    ],
    scene: <ConfirmScene />,
  },
  {
    label: "농장주 · 보내기",
    title: "보내면 기록이 쌓여요",
    lines: [
      "보냈다고 답하면 날짜별 기록이 남아요.",
      "주문을 누르면 주소가 모두 보여요.",
    ],
    scene: <SendScene />,
  },
];

const START = `${PRIMARY} flex w-full items-center justify-center md:w-64`;

export function Landing() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col px-5">
      <section className="flex flex-col items-start gap-4 py-14 md:py-24">
        <h1 className="text-number font-extrabold">택배 주문 전달</h1>
        <p className="text-small text-sub">
          문자·SNS로 주문받아 택배를 보내는 가족 농장을 위한 서비스예요.
        </p>
        <p className="max-w-xl text-title font-bold leading-snug">
          받은 주문 문자를 붙여넣으면 택배기사님께 보낼 문자가 되고, 보낸
          기록은 저절로 쌓여요.
        </p>
        <Link href="/login" className={START}>
          시작하기
        </Link>
      </section>

      {FEATURES.map(({ label, title, lines, scene }) => (
        <section
          key={title}
          className="grid items-center gap-8 py-10 md:grid-cols-2 md:gap-12 md:py-14"
        >
          <div className="flex flex-col items-start gap-3">
            <span className="rounded-md border border-line-strong px-2 py-0.5 text-badge font-semibold">
              {label}
            </span>
            <h2 className="text-title font-bold">{title}</h2>
            <p className="text-body text-sub">
              {lines.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </p>
          </div>
          <div className="justify-self-center">
            <Phone>{scene}</Phone>
          </div>
        </section>
      ))}

      <section className="flex flex-col items-start gap-3 py-14 md:py-24">
        <p className="text-small text-sub">처음 한 번만 번호를 넣으면 돼요.</p>
        <Link href="/login" className={START}>
          시작하기
        </Link>
      </section>
    </main>
  );
}
