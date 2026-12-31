import type { ReactNode } from "react";
import s from "./mockup.module.css";
import { Brand } from "@/app/brand";
import { StoreMark } from "@/app/brand";
import { Icon } from "@/app/icons";
import { Berry } from "@/app/toast";
import {
  CARD,
  CARD_CHECK,
  PRIMARY,
  SHORT_DIVIDER,
  SOFT,
  STEP_BUTTON,
} from "@/app/ui";

// 아이폰 안에 들어가는 화면 그림이에요. 실제 화면(주문 붙여넣기·보낸 기록)과 같은 모양을
// 작게 흉내 낸 것이라 누를 수 있는 것은 없고, 화면 읽기 프로그램도 읽지 않아요.
// 글자 크기는 docs/design.md의 기본 값(제목 22, 본문 16, 도움말 14, 배지 13)을 써요.
// 이름·전화번호·주소는 모두 지어낸 예시예요.

const A = `${s.anim}`;
const sendBase = "flex h-14 items-center justify-center rounded-lg font-bold";
const primary = `${PRIMARY} flex items-center justify-center`;
const PLACEHOLDER =
  "받은 주문 문자를 여기에 붙여넣어 주세요.\n여러 주문은 한 줄씩 비워 주세요.";

function Canvas({ children }: { children: ReactNode }) {
  return (
    <div className="relative h-[610px] w-[390px] overflow-hidden bg-background text-[16px] leading-normal text-foreground">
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
      className={`absolute inset-0 flex flex-col gap-2 bg-background px-5 pt-[75px] ${className}`}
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

// 카드 안 글자 버튼 (실제 화면과 같이 카드 맨 아래 오른쪽 줄에 둬요)
const ACTION = "relative flex min-h-10 items-center px-2 text-sub";
const ACTIONS = "flex justify-end gap-2 text-[14px]";

// 접힌 입력창 자리의 "주문 추가하기"
function AddMore() {
  return (
    <div className={`${SOFT} flex shrink-0 items-center justify-center`}>
      + 주문 추가하기
    </div>
  );
}

// 정리된 주문 한 건: 평소에는 한 줄, 가장 최근 것은 펼쳐 둬요.
function Card({
  name,
  weight,
  lines,
}: Record<"name" | "weight" | "lines", string>) {
  return (
    <div className={`${CARD} flex flex-col gap-2 !py-2`}>
      <div className="flex min-h-11 items-center gap-3">
        <Checkbox />
        <b className="text-[17px] font-bold">{name}</b>
        <span className="ml-auto">{weight}</span>
        <Icon name="copy" className="size-5 text-sub" />
      </div>
      <p className="whitespace-pre-line leading-relaxed">{lines}</p>
      <div className={ACTIONS}>
        <span className={ACTION}>원문</span>
        <span className={ACTION}>수정</span>
        <span className={ACTION}>삭제</span>
      </div>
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

const ORDER1 = "010-0000-1234\n(04524) 서울 중구 세종대로 110";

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

/* ① 붙여넣기 → 주문 추가 → 입력창이 접히고 주문 1건 */
export function PasteScene() {
  return (
    <Canvas>
      <Screen>
        <Header />
        <div className="relative flex flex-col gap-2">
          <Textarea height="96px">
            <span className={`${A} ${s.aPlaceholder}`}>{PLACEHOLDER}</span>
            <span
              className={`${A} ${s.aPasted} absolute inset-x-3 top-3 text-foreground`}
            >
              {"서울 중구 세종대로 110 김하나 2키로 010 0000 1234"}
            </span>
          </Textarea>
          <div
            className={`${A} ${s.aAdd} ${sendBase} bg-primary-soft text-on-primary-soft`}
          >
            주문 추가
          </div>
          {/* 추가하면 입력창 자리를 덮고 정리된 주문이 보여요. */}
          <div
            className={`${A} ${s.aList} absolute inset-x-0 top-0 flex flex-col gap-2 bg-background pb-2`}
          >
            <AddMore />
            <ListHead title="12/21 택배 총 1건 · 2kg" />
            <Card name="김하나" weight="2kg" lines={ORDER1} />
            <div className={primary}>1건 보내기</div>
          </div>
        </div>
      </Screen>
      <Tabs />
      <Cursor name={s.aCursor} />
    </Canvas>
  );
}

/* ② 애매한 주문만 확인: 수정 → 주소 고치기 → 수정 완료 */
export function ConfirmScene() {
  return (
    <Canvas>
      <Screen>
        <Header />
        <AddMore />
        <div className="relative h-[330px] shrink-0">
          {/* 확인이 필요한 주문 */}
          <div
            className={`${A} ${s.bS1} ${CARD_CHECK} absolute inset-x-0 top-0 flex flex-col gap-2`}
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-[14px] text-error">
                주소에 “호”를 입력해 주세요.
              </p>
              <span className="shrink-0 rounded-full border border-error/40 bg-background px-3 py-0.5 text-[13px] font-semibold text-error">
                확인 필요
              </span>
            </div>
            <p className="whitespace-pre-line leading-snug">
              <b className="text-[17px] font-bold">김하나</b>
              {"\n010-0000-9012\n서울 성동구 왕십리로 222 101동\n1kg"}
            </p>
            <div className={ACTIONS}>
              <span className={ACTION}>이대로 넣기</span>
              <span className={ACTION}>수정</span>
              <span className={ACTION}>삭제</span>
            </div>
          </div>

          {/* 수정하는 중 */}
          <div
            className={`${A} ${s.bS2} ${CARD_CHECK} absolute inset-x-0 top-0 flex flex-col gap-2`}
          >
            <div className="relative h-[148px] whitespace-pre-line rounded-lg border border-line-strong bg-background p-3 leading-6">
              <span className={`${A} ${s.bTextOld} absolute inset-x-3 top-3`}>
                {"김하나\n010-0000-9012\n서울 성동구 왕십리로 222 101동\n1kg"}
              </span>
              <span className={`${A} ${s.bTextNew} absolute inset-x-3 top-3`}>
                {
                  "김하나\n010-0000-9012\n서울 성동구 왕십리로 222 101동 502호\n1kg"
                }
              </span>
            </div>
            <div className={ACTIONS}>
              <span className={ACTION}>취소</span>
              <span className={`${ACTION} font-bold text-primary`}>
                수정 완료
              </span>
            </div>
          </div>

          {/* 고친 뒤: 전달할 주문이 되고 "보내기"가 생겨요. */}
          <div
            className={`${A} ${s.bS3} absolute inset-x-0 top-0 flex flex-col gap-2`}
          >
            <ListHead title="12/21 택배 총 1건 · 1kg" />
            <Card
              name="김하나"
              weight="1kg"
              lines={
                "010-0000-9012\n(04769) 서울 성동구 왕십리로 222 101동 502호"
              }
            />
            <div className={primary}>1건 보내기</div>
          </div>
        </div>
      </Screen>
      <Tabs />
      <Cursor name={s.bCursor} />
    </Canvas>
  );
}

function Row({
  name,
  area,
  weight,
  children,
  areaClass = "",
  className = "",
}: {
  name: string;
  area: string;
  weight: string;
  children?: ReactNode;
  areaClass?: string;
  className?: string;
}) {
  return (
    <div
      className={`relative flex flex-col rounded-xl border border-line px-4 py-1 ${className}`}
    >
      <div className="flex min-h-11 items-center gap-3">
        <Checkbox />
        <b className="text-[17px] font-semibold">{name}</b>
        <span
          className={`${areaClass} min-w-0 flex-1 truncate text-[14px] text-sub`}
        >
          {area}
        </span>
        <span className="ml-auto">{weight}</span>
      </div>
      {children}
    </div>
  );
}

function History() {
  return (
    <Screen className={`${A} ${s.cHist}`}>
      <Header history />
      <div className="rounded-xl border border-line bg-background px-4 py-3">
        <p className="text-[14px] text-sub">2026년 12월 택배</p>
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            {[
              ["1", "건"],
              ["2", "kg"],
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
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/blueberry/parcel-peek.svg"
            alt=""
            width={132}
            height={112}
            className="-mb-2 -mt-6 h-auto w-[5.25rem]"
          />
        </div>
      </div>
      <div className="flex h-10 items-center justify-between text-[24px]">
        <span className="w-10 text-center">‹</span>
        <span className="flex items-center gap-2 text-[17px] font-bold">
          12월 21일 (월)
          <Icon name="calendar" className="size-5" />
        </span>
        <span className="w-10 text-center text-disabled-text">›</span>
      </div>
      <p className="flex items-center gap-1.5 text-[17px] font-bold">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/blueberry/berry-count.svg" alt="" width={28} height={28} />
        택배 1건 · 2kg
      </p>
      <Row
        name="김하나"
        area="서울 중구"
        weight="2kg"
        areaClass={`${A} ${s.cArea}`}
      >
        <div className={`${A} ${s.cDetail} overflow-hidden`}>
          <p className="whitespace-pre-line pb-1 text-[14px] leading-5">
            {"010-0000-1234\n(04524) 서울특별시 중구 세종대로 110"}
          </p>
          <p className="flex justify-end gap-3 pb-1 text-[14px] text-sub">
            <span>수정</span>
            <span>삭제</span>
          </p>
        </div>
      </Row>
    </Screen>
  );
}

/* ③ 보내기 → 보냈어요 → 보낸 기록 → 주문을 누르면 주소 전체 */
export function SendScene() {
  return (
    <Canvas>
      <Screen className={`${A} ${s.cList}`}>
        <Header />
        <AddMore />
        <ListHead title="12/21 택배 총 1건 · 2kg" />
        <Card name="김하나" weight="2kg" lines={ORDER1} />
        <div className={`${A} ${s.cSend} ${primary}`}>1건 보내기</div>
      </Screen>

      <History />
      <Tabs />
      <div
        className={`${A} ${s.cDim} absolute inset-0 bg-[rgb(0_17_20/0.4)]`}
      />
      <div className="absolute inset-x-0 top-[240px] flex justify-center">
        <p
          className={`${A} ${s.cToast} flex w-[350px] items-center gap-3 rounded-xl bg-foreground/80 px-5 py-4 text-[16px] font-bold text-background backdrop-blur-sm`}
        >
          <Berry />
          주소를 복사했어요.
        </p>
      </div>
      <div
        className={`${A} ${s.cBox} absolute inset-x-5 top-[312px] flex flex-col gap-2 rounded-xl bg-background p-4`}
      >
        <div>
          <p className="text-[17px] font-bold">기사님께 문자를 보내셨나요?</p>
          <p className="text-[14px] text-sub">1건 · 김하나</p>
        </div>
        <div className="flex flex-col gap-1">
          <p className="text-[14px] text-sub">
            블루베리 1kg 가격 (택배비 제외)
          </p>
          <p className="flex h-12 items-center justify-end rounded-lg border border-line-strong px-3 text-sub">
            원
          </p>
        </div>
        <div className="flex gap-2.5">
          <span
            className={`${sendBase} flex-1 border border-line-strong bg-background`}
          >
            아직이요
          </span>
          <span className="relative flex-1">
            <span className={`${sendBase} bg-primary text-on-primary`}>
              보냈어요
            </span>
          </span>
        </div>
      </div>
      <Cursor name={s.cCursor} />
    </Canvas>
  );
}

// 같은 자리에 겹쳐 두고, 누른 뒤에 새 값으로 바뀌어요.
function Swap({ before, after }: { before: string; after: string }) {
  return (
    <span className="relative inline-block whitespace-nowrap">
      <span className={`${A} ${s.dOld} absolute inset-0`}>{before}</span>
      <span className={`${A} ${s.dNew}`}>{after}</span>
    </span>
  );
}

function PageTitle({ name }: { name: string }) {
  return (
    <div className="relative flex h-11 items-center">
      <Brand className="absolute -top-6 left-0" />
      <b className="text-[22px] font-bold">{name}</b>
    </div>
  );
}

const STEP = `${STEP_BUTTON} !cursor-default`;

function PackRow({
  pack,
  price,
  count,
  plus = "",
}: {
  pack: string;
  price: string;
  count: ReactNode;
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
        <span className={`${STEP} ${plus}`}>
          <Icon name="plus" />
        </span>
      </div>
    </div>
  );
}

// 통계의 한 줄: 그림 + 이름은 왼쪽, 숫자는 오른쪽
function StatRow({
  icon,
  name,
  value,
}: {
  icon: "box" | "store";
  name: string;
  value: string;
}) {
  return (
    <div className="flex min-h-11 items-center justify-between border-t border-line">
      <span className="flex items-center gap-2">
        <Icon name={icon} className="size-6 text-[#716F80]" />
        {name}
      </span>
      <span>{value}</span>
    </div>
  );
}

/* ④ 매장에 놓은 팩 수를 + 로 적고 → 통계에서 매출과 출고량 */
export function StoreScene() {
  const layer = `${A} absolute inset-0 bg-background`;
  return (
    <Canvas>
      <div className={`${layer} ${s.dStore}`}>
        <Screen>
          <PageTitle name="로컬 매장" />
          <div className="flex h-10 items-center justify-between text-[24px]">
            <span className="w-10 text-center">‹</span>
            <span className="flex items-center gap-2 text-[17px] font-bold">
              12월 21일 (월)
              <Icon name="calendar" className="size-5" />
            </span>
            <span className="w-10 text-center text-disabled-text">›</span>
          </div>
          <div className="flex gap-1.5">
            <span className="flex h-12 items-center rounded-full border border-line-strong bg-background px-3.5">
              전체
            </span>
            <span className="flex h-12 items-center rounded-full border border-primary bg-primary-soft px-3.5 font-semibold text-on-primary-soft">
              행복마트
            </span>
            <span className="flex h-12 items-center rounded-full border border-dashed border-line-strong px-3 text-sub">
              + 매장
            </span>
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
              plus={`${A} ${s.dPlus}`}
            />
            <p className="flex items-center justify-between border-t border-line pt-2">
              <span className="text-[14px] text-sub">
                합계 <Swap before="2.1kg" after="2.6kg" />
              </span>
              <b className="text-[17px] font-semibold">
                <Swap before="63,000원" after="78,000원" />
              </b>
            </p>
          </div>
        </Screen>
        <Tabs current={1} />
      </div>

      <div className={`${layer} ${s.dStats}`}>
        <Screen>
          <PageTitle name="통계" />
          <div className="flex rounded-xl bg-line p-1">
            {["일간", "주간", "월간"].map((name) => (
              <span
                key={name}
                className={`flex h-10 flex-1 items-center justify-center rounded-lg ${name === "월간" ? "bg-background font-bold" : "text-sub"}`}
              >
                {name}
              </span>
            ))}
          </div>
          <div className="rounded-xl border border-line bg-background px-4 py-3">
            <p className="text-[14px] text-sub">예상 정산 금액</p>
            <p>
              <strong className="text-[26px] font-extrabold leading-8">
                104,640
              </strong>{" "}
              원
            </p>
            <p className="mt-1 flex items-center justify-between border-t border-line pt-2 text-[14px] text-sub">
              수수료·택배비 보기
              <Icon name="down" className="size-4" />
            </p>
          </div>
          <div className="rounded-xl border border-line bg-background px-4 py-1">
            <p className="flex min-h-11 items-center justify-between text-[17px] font-bold">
              <span>출고량</span>
              <span>4.6kg</span>
            </p>
            <div className="flex h-[76px] items-end justify-between border-t border-line px-2 pt-2">
              {[10, 24, 18, 44, 64].map((height, index) => (
                <span
                  key={index}
                  className="w-8 rounded-t-md bg-primary opacity-40"
                  style={{ height }}
                />
              ))}
            </div>
            <StatRow icon="box" name="택배" value="2kg" />
            <StatRow icon="store" name="로컬 매장" value="2.6kg" />
          </div>
        </Screen>
        <Tabs current={2} />
      </div>
      <Cursor name={s.dCursor} />
    </Canvas>
  );
}
