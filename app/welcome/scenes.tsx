/* eslint-disable @next/next/no-img-element */
import type { ReactNode } from "react";
import s from "./mockup.module.css";
import { Brand, StoreMark } from "@/app/brand";
import { Icon } from "@/app/icons";
import {
  CARD,
  CARD_CHECK,
  PRIMARY,
  SHORT_DIVIDER,
  SOFT,
  STEP_BUTTON,
} from "@/app/ui";

// 아이폰 안에 들어가는 화면 그림이에요. 실제 화면과 같은 모양을 작게 흉내 낸 것이라
// 누를 수 있는 것은 없고, 화면 읽기 프로그램도 읽지 않아요.
// 글자 크기는 docs/design.md의 기본 값(제목 22, 본문 16, 도움말 14, 배지 13)을 써요.
// 이름·매장·전화번호·주소는 모두 지어낸 예시예요.
// data-tap은 커서가 누르는 곳이에요. 옮기면 mockup.module.css의 커서 좌표도 맞춰요.

const A = `${s.anim}`;
const sendBase = "flex h-14 items-center justify-center rounded-lg font-bold";
const primary = `${PRIMARY} flex items-center justify-center`;
const PLACEHOLDER =
  "받은 주문 문자를 여기에 붙여넣어 주세요.\n여러 주문은 한 줄씩 비워 주세요.";

function Canvas({ children }: { children: ReactNode }) {
  return (
    <div className="relative h-[610px] w-[390px] overflow-hidden bg-[var(--page)] text-[16px] leading-normal text-foreground">
      {children}
    </div>
  );
}

// 위쪽 75px은 아이폰 카메라 자리를 비워 둬요.
function Screen({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`absolute inset-0 flex flex-col gap-2 bg-[var(--page)] px-5 pt-[75px] ${className}`}
    >
      {children}
    </div>
  );
}

// 화면 제목 줄: 제목 + 오른쪽에 글자 버튼
function Header({ history = false }: { history?: boolean }) {
  return (
    <div className="relative flex h-11 items-center justify-between">
      {/* 카메라 자리 아래에 올려서 다른 것의 위치는 그대로예요. */}
      {!history && <Brand className="absolute -top-6 left-0 !text-[16px]" />}
      <b className="text-[22px] font-bold">
        {history && (
          <span className="mr-1 inline-block w-8 text-[24px]">‹</span>
        )}
        {history ? "주문 기록" : "주문 붙여넣기"}
      </b>
      <span className="flex items-center gap-3 text-[14px] text-sub">
        <span className="relative">
          {history ? (
            <span className="flex items-center gap-1">
              내려받기
              <Icon name="download" className="size-4" />
            </span>
          ) : (
            <span className="flex items-center gap-1">
              주문 기록
              <Icon name="right" className="size-4" />
            </span>
          )}
        </span>
      </span>
    </div>
  );
}

function Checkbox() {
  return (
    <span className="block size-[18px] shrink-0 rounded border-2 border-sub" />
  );
}

// 작은 검정 마우스 커서. 움직임은 mockup.module.css에 있어요.
function Cursor({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 26 34" className={`${A} ${s.cursor} ${name}`}>
      <path
        d="M2 2v26l7-6.5 4.5 10 4.5-2-4.5-9.5H22z"
        fill="#001114"
        stroke="#fff"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// 접힌 입력창 자리의 "주문 추가하기"
function AddMore() {
  return (
    <div className={`${SOFT} flex shrink-0 items-center justify-center`}>
      + 주문 추가하기
    </div>
  );
}

// 제목(건수·무게)과 "전체 선택" 줄
function ListHead({ title }: { title: string }) {
  return (
    <>
      <p className="text-[17px] font-bold">{title}</p>
      <div className="flex items-center gap-4">
        <span className="flex min-h-8 items-center gap-2">
          <Checkbox />
          전체 선택
        </span>
        <span className="text-[14px] text-sub">모두 삭제</span>
      </div>
    </>
  );
}

// 아래 탭 바 (실제 화면의 app/tab-bar.tsx와 같은 모양)
function Tabs({ current = 0 }: { current?: number }) {
  return (
    <div className="absolute inset-x-0 bottom-0 grid h-16 grid-cols-4 border-t border-line bg-background text-[14px] text-sub">
      {(
        [
          ["box", "boxFill", "택배"],
          ["store", "storeFill", "로컬 매장"],
          ["chart", "chartFill", "통계"],
          ["gear", "gearFill", "설정"],
        ] as const
      ).map(([icon, on, name], index) => (
        <span
          key={name}
          className={`relative flex flex-col items-center justify-center gap-0.5 pt-1.5 ${index === current ? "font-semibold text-primary" : ""}`}
        >
          {index === current && (
            <span className="absolute inset-x-6 top-0 h-0.5 rounded-b bg-primary" />
          )}
          <Icon name={index === current ? on : icon} />
          {name}
        </span>
      ))}
    </div>
  );
}

function Textarea({
  height,
  children,
}: {
  height: string;
  children: ReactNode;
}) {
  return (
    <div
      className="relative shrink-0 whitespace-pre-line rounded-lg border-2 border-primary p-3 text-[14px] leading-5 text-sub"
      style={{ height }}
    >
      {children}
    </div>
  );
}

// 전체 주문 예시 (모두 지어낸 것)
const ORDERS = [
  {
    name: "김하나",
    weight: "2kg",
    area: "서울 중구",
    lines: "010-0000-1234\n(04524) 서울 중구 세종대로 110",
  },
  {
    name: "박두리",
    weight: "1kg",
    area: "부산 해운대구",
    lines: "010-0000-5678\n(48058) 부산 해운대구 센텀중앙로 79",
  },
  {
    name: "이세나",
    weight: "1kg",
    area: "서울 성동구",
    lines: "010-0000-9012\n서울 성동구 왕십리로 222 101동",
  },
];

// 받은 그대로의 문자: 순서도 쓰는 법도 제각각이에요.
const MESSY = `2키로 김하나 010 0000 1234 서울 중구 세종대로 110

박두리 / 부산 해운대구 센텀중앙로 79 / 1kg / 01000005678

01000009012 성동구 왕십리로 222 101동 이세나 1키로요`;

function OrderPreview({
  name,
  weight,
  lines,
  check = false,
  className = "",
}: {
  name: string;
  weight: string;
  lines: string;
  check?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`${check ? CARD_CHECK : CARD} flex flex-col gap-1 !py-2.5 ${className}`}
    >
      <div className="flex min-h-8 items-center gap-3">
        <Checkbox />
        <b className="text-[17px] font-bold">{name}</b>
        {check && (
          <span className="rounded-full border border-error/40 bg-background px-2.5 py-0.5 text-[13px] font-semibold text-error">
            확인 필요
          </span>
        )}
        <span className="ml-auto">{weight}</span>
      </div>
      {check && (
        <p className="text-[14px] text-error">주소에 “호”를 입력해 주세요.</p>
      )}
      <p className="whitespace-pre-line text-[14px] leading-5">{lines}</p>
    </div>
  );
}

/* ① 뒤죽박죽 문자 붙여넣기 → 주문 추가 → 정리된 카드가 하나씩 */
export function PasteScene() {
  return (
    <Canvas>
      <Screen>
        <Header />
        <div className="relative h-[420px] shrink-0">
          <div
            className={`${A} ${s.aInput} absolute inset-0 flex flex-col gap-2`}
          >
            <Textarea height="210px">
              <span className={`${A} ${s.aPlaceholder}`}>{PLACEHOLDER}</span>
              <span
                data-tap="a1"
                className={`${A} ${s.aPasted} absolute inset-x-3 top-3 text-foreground`}
              >
                {MESSY}
              </span>
            </Textarea>
            <div
              data-tap="a2"
              className={`${A} ${s.aAdd} ${sendBase} bg-primary-soft text-on-primary-soft`}
            >
              주문 추가
            </div>
          </div>
          <div className="absolute inset-x-0 top-0 flex flex-col gap-2">
            <p className={`${A} ${s.aHead} text-[17px] font-bold`}>
              주문 3건 · 확인 필요 1건
            </p>
            <OrderPreview {...ORDERS[0]} className={`${A} ${s.aCard1}`} />
            <OrderPreview {...ORDERS[1]} className={`${A} ${s.aCard2}`} />
            <OrderPreview {...ORDERS[2]} check className={`${A} ${s.aCard3}`} />
          </div>
        </div>
      </Screen>
      <Tabs />
      <Cursor name={s.aCursor} />
    </Canvas>
  );
}

function Row({
  name,
  area,
  weight,
  className = "",
}: {
  name: string;
  area: string;
  weight: string;
  className?: string;
}) {
  return (
    <div
      className={`flex min-h-12 items-center gap-3 rounded-xl border border-line bg-background px-4 ${className}`}
    >
      <Checkbox />
      <b className="text-[17px] font-semibold">{name}</b>
      <span className="min-w-0 flex-1 truncate text-[14px] text-sub">
        {area}
      </span>
      <span>{weight}</span>
    </div>
  );
}

function History() {
  return (
    <Screen className={`${A} ${s.bHist}`}>
      <Header history />
      <div className="rounded-xl border border-line bg-background px-4 py-3">
        <p className="text-[14px] text-sub">2026년 12월 택배</p>
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            {[
              ["3", "건"],
              ["4", "kg"],
            ].map(([value, unit], index) => (
              <p
                key={unit}
                className={index ? `${SHORT_DIVIDER} pl-4` : "pr-4"}
              >
                <strong className="text-[26px] font-extrabold leading-8">
                  {value}
                </strong>{" "}
                {unit}
              </p>
            ))}
          </div>
          <img
            src="/blueberry/parcel-peek.svg"
            alt=""
            width={132}
            height={112}
            className="-mb-2 -mt-6 h-auto w-[5.25rem]"
          />
        </div>
      </div>
      <p className="py-1 text-center text-[17px] font-bold">12월 21일 (월)</p>
      {ORDERS.map(({ name, area, weight }, index) => (
        <Row
          key={name}
          name={name}
          area={area}
          weight={weight}
          className={`${A} ${[s.bRow1, s.bRow2, s.bRow3][index]}`}
        />
      ))}
    </Screen>
  );
}

/* ② 3건 보내기 → 보냈어요 → 택배 출발 → 주문 기록에 정리 */
export function SendScene() {
  return (
    <Canvas>
      <Screen className={`${A} ${s.bList}`}>
        <Header />
        <AddMore />
        <ListHead title="12/21 택배 총 3건 · 4kg" />
        {ORDERS.map(({ name, area, weight }) => (
          <Row key={name} name={name} area={area} weight={weight} />
        ))}
        <div data-tap="b1" className={`${A} ${s.bSend} ${primary}`}>
          3건 보내기
        </div>
      </Screen>

      <History />
      <Tabs />
      <div
        className={`${A} ${s.bDim} absolute inset-0 bg-[rgb(0_17_20/0.4)]`}
      />
      <div
        className={`${A} ${s.bBox} absolute inset-x-5 top-[250px] flex flex-col gap-3 rounded-xl bg-background p-4`}
      >
        <div>
          <p className="text-[17px] font-bold">기사님께 문자를 보내셨나요?</p>
          <p className="text-[14px] text-sub">3건 · 김하나 외 2명</p>
        </div>
        <div className="flex gap-2.5">
          <span
            className={`${sendBase} flex-1 border border-line-strong bg-background`}
          >
            아직이요
          </span>
          <span
            data-tap="b2"
            className={`${sendBase} flex-1 bg-primary text-on-primary`}
          >
            보냈어요
          </span>
        </div>
      </div>

      {/* 보내기 완료 화면 */}
      <div
        className={`${A} ${s.bDone} absolute inset-0 flex flex-col items-center gap-4 bg-background px-5 pt-[150px]`}
      >
        <img
          src="/blueberry/parcel-peek.svg"
          alt=""
          width={132}
          height={112}
          className={`${A} ${s.bParcel} h-auto w-[170px]`}
        />
        <p className="text-[22px] font-bold">총 3건을 보냈어요</p>
        <div className="mt-6 flex w-full flex-col gap-2">
          <span data-tap="b3" className={primary}>
            주문 기록으로 가기
          </span>
          <span className={`${SOFT} flex items-center justify-center`}>
            추가 택배 보내기
          </span>
        </div>
      </div>
      <Cursor name={s.bCursor} />
    </Canvas>
  );
}

// 같은 자리에 겹쳐 두고, 누른 뒤에 새 값으로 바뀌어요.
function Swap({ before, after }: { before: string; after: string }) {
  return (
    <span className="relative inline-block whitespace-nowrap">
      <span className={`${A} ${s.cOld} absolute inset-0`}>{before}</span>
      <span className={`${A} ${s.cNew}`}>{after}</span>
    </span>
  );
}

const STEP = `${STEP_BUTTON} !cursor-default`;

function PackRow({
  pack,
  price,
  count,
  tap,
  plus = "",
}: {
  pack: string;
  price: string;
  count: ReactNode;
  tap?: string;
  plus?: string;
}) {
  return (
    <div className="flex items-center justify-between border-t border-line pt-2">
      <div>
        <p className="text-[17px]">{pack}</p>
        <p className="text-[14px] text-sub">× {price}</p>
      </div>
      <div className="flex items-center gap-2">
        <span className={STEP}>
          <Icon name="minus" />
        </span>
        <span className="w-12 text-center text-[26px] font-semibold">
          {count}
        </span>
        <span data-tap={tap} className={`${STEP} ${plus}`}>
          <Icon name="plus" />
        </span>
      </div>
    </div>
  );
}

/* ③ 팩 + → 남은 양이 줄어듦 → 회수·할인 → 회수 기록하기 */
export function StoreScene() {
  return (
    <Canvas>
      <Screen>
        <div className="relative flex h-11 items-center">
          <Brand className="absolute -top-6 left-0" />
          <b className="text-[22px] font-bold">로컬 매장</b>
        </div>
        <div className="rounded-xl border border-line bg-background px-4 py-3">
          <p className="text-[14px] text-sub">
            수확 <b className="text-foreground">30kg</b> 중
          </p>
          <p className="text-[18px] font-semibold">
            <strong className="text-[30px] font-extrabold text-primary">
              <Swap before="11" after="10.5" />
            </strong>
            kg 남음
          </p>
        </div>
        <div className={`${CARD} flex flex-col gap-2`}>
          <p className="flex items-center gap-[8px] text-[17px] font-semibold">
            <StoreMark />
            행복마트
          </p>
          <PackRow pack="300g" price="9,000원" count="2" />
          <PackRow
            pack="500g"
            price="15,000원"
            count={<Swap before="3" after="4" />}
            tap="c1"
            plus={`${A} ${s.cPlus}`}
          />
          <p className="flex items-center justify-between border-t border-line pt-2">
            <span className="text-[14px] text-sub">
              납품 <Swap before="2.1kg" after="2.6kg" />
            </span>
            <b className="text-[17px] font-semibold">
              <Swap before="63,000원" after="78,000원" />
            </b>
          </p>
        </div>
        <div
          data-tap="c2"
          className={`${CARD} flex items-center gap-2 !py-3 text-[17px] font-semibold`}
        >
          <Icon name="returns" />
          회수·할인
          <Icon name="right" className="ml-auto size-5 text-sub" />
        </div>
      </Screen>
      <Tabs current={1} />

      <div
        className={`${A} ${s.cDim} absolute inset-0 bg-[rgb(0_17_20/0.4)]`}
      />
      <div
        className={`${A} ${s.cSheet} absolute inset-x-0 bottom-0 flex flex-col gap-3 rounded-t-2xl bg-background p-5`}
      >
        <div className="flex items-center justify-between">
          <b className="text-[17px] font-bold">‹ 행복마트</b>
          <Icon name="close" className="size-5" />
        </div>
        <div className="flex rounded-xl bg-line p-1">
          <span className="flex h-10 flex-1 items-center justify-center rounded-lg bg-background font-bold">
            회수
          </span>
          <span className="flex h-10 flex-1 items-center justify-center text-sub">
            할인
          </span>
        </div>
        <span className="flex h-12 items-center justify-center rounded-lg border border-primary bg-primary-soft font-semibold text-on-primary-soft">
          500g
        </span>
        <p className="flex items-center justify-between">
          <span>팩 수</span>
          <span className="text-[26px] font-semibold">1</span>
        </p>
        <span data-tap="c3" className={`${A} ${s.cSave} ${primary}`}>
          회수 기록하기
        </span>
        <p className={`${A} ${s.cSaved} h-5 text-center text-[14px] text-sub`}>
          회수 1팩을 기록했어요
        </p>
      </div>
      <Cursor name={s.cCursor} />
    </Canvas>
  );
}
