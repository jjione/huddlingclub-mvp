import Link from "next/link";
import { PRIMARY } from "@/app/ui";
import { Phone } from "./phone";
import { ConfirmScene, PasteScene, SendScene } from "./scenes";

// 핵심 흐름 순서 (docs/slices.md): ① 붙여넣기 → ② 훑어보고 애매한 것만 확인 → ③ 보내기
const FEATURES = [
  {
    label: "농장주",
    caption: "주문 붙여넣기부터 자동 정리까지",
    title: "제각각인 주문도 한 번에 정리해요.",
    lines: [
      "여러 주문 문자를 받은 그대로 붙여넣으세요.",
      "이름, 연락처, 주소, 무게를 통일된 양식으로 정리해요.",
    ],
    scene: <PasteScene />,
  },
  {
    label: "농장주",
    caption: "누락된 정보 확인부터 수정까지",
    title: "빠진 정보는 한 번 더 확인해요.",
    lines: [
      "주문에 빠진 정보가 있다면 알려드려요.",
      "필요한 부분만 확인하고 수정하면 돼요.",
    ],
    scene: <ConfirmScene />,
  },
  {
    label: "농장주",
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

// 택배 말고도 하는 일. 그림 없이 짧은 글만 둬요.
const MORE = [
  {
    title: "로컬 매장에 가져간 것도 적어요.",
    lines: [
      "수확량과 매장별 팩 수를 눌러서 적어요.",
      "회수하거나 할인한 팩도 남길 수 있어요.",
    ],
  },
  {
    title: "통계로 한눈에 봐요.",
    lines: [
      "얼마나 나갔는지, 얼마를 벌었는지 보여 드려요.",
      "수수료와 택배비를 뺀 금액도 계산해 드려요.",
    ],
  },
];

const START = `${PRIMARY} flex w-full items-center justify-center md:w-64`;

export function Landing() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col px-5">
      {/* 첫 화면: 가운데에 이름·한 줄·한 문장·버튼. PC에서도 아래에 첫 목업이 바로 보이게 짧게 둬요. */}
      <section className="flex flex-col items-center gap-3 py-10 text-center md:py-14">
        <h1 className="text-title font-extrabold">택배 주문 전달</h1>
        <p className="text-small text-sub">
          문자로 직접 주문받는 농장과 소상공인을 위한 서비스
        </p>
        <p className="max-w-xl break-keep text-number font-extrabold">
          일일이 정리하던 주문 문자,
          <br />
          붙여넣기로 한 번에.
        </p>
        <Link href="/login" className={`${START} mt-3`}>
          시작하기
        </Link>
      </section>

      {FEATURES.map(({ label, caption, title, lines, scene, cycle }) => (
        <section
          key={title}
          className="grid items-center gap-6 py-6 md:grid-cols-2 md:gap-12 md:py-10"
        >
          <div className="flex flex-col items-start gap-3">
            <span className="rounded-md bg-foreground px-2 py-0.5 text-badge font-semibold text-background">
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
          {/* 옅은 회색 판 위에 아이폰이 놓이고, 판 아래에서 잘려요. */}
          <div className="overflow-hidden rounded-2xl bg-surface px-5 pt-4">
            <p className="text-small text-sub">{caption}</p>
            <div className="mt-4 flex justify-center">
              <Phone cycle={cycle}>{scene}</Phone>
            </div>
          </div>
        </section>
      ))}

      <div className="grid gap-4 py-6 md:grid-cols-2 md:py-10">
        {MORE.map(({ title, lines }) => (
          <section
            key={title}
            className="flex flex-col gap-3 rounded-2xl bg-surface px-5 py-6"
          >
            <h2 className="break-keep text-strong font-bold">{title}</h2>
            <p className="break-keep text-body text-sub">
              {lines.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </p>
          </section>
        ))}
      </div>

      <section className="flex flex-col items-center gap-3 py-14 text-center md:py-20">
        <p className="text-small text-sub">처음 한 번만 번호를 넣으면 돼요.</p>
        <Link href="/login" className={START}>
          시작하기
        </Link>
      </section>
    </main>
  );
}
