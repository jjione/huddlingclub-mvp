import type { ReactNode } from "react";
import s from "./mockup.module.css";
import { Brand } from "@/app/brand";
import { Icon } from "@/app/icons";
import { CheckIcon } from "@/app/toast";
import { CARD, CARD_CHECK, PRIMARY, SOFT } from "@/app/ui";

// 아이폰 안에 들어가는 화면 그림이에요. 실제 화면(주문 붙여넣기·보낸 기록)과 같은 모양을
// 작게 흉내 낸 것이라 누를 수 있는 것은 없고, 화면 읽기 프로그램도 읽지 않아요.
// 글자 크기는 docs/design.md의 기본 값(제목 22, 본문 16, 도움말 14, 배지 13)을 써요.
// 이름·전화번호·주소는 모두 지어낸 예시예요.

const A = `${s.anim}`;
const sendBase = "flex h-12 items-center justify-center rounded-lg font-bold";
const primary = `${PRIMARY} flex items-center justify-center`;
const PLACEHOLDER =
  "주문 문자를 붙여넣어 주세요.\n여러 건이면 한 줄씩 띄워주세요.";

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
              내려 받기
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
            className={`${A} ${s.aAdd} ${sendBase} bg-disabled text-disabled-text`}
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
        <b className="text-[17px] font-bold">{name}</b>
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
        <div className="grid grid-cols-[auto_1fr] gap-6">
          {[
            ["12월 택배", "1", "건"],
            ["무게", "2", "kg"],
          ].map(([name, value, unit]) => (
            <div key={name}>
              <p className="text-[14px] text-sub">{name}</p>
              <p>
                <strong className="text-[26px] font-extrabold leading-8">
                  {value}
                </strong>{" "}
                {unit}
              </p>
            </div>
          ))}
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
      <p className="text-[17px] font-bold">택배 1건 · 2kg</p>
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
      <div
        className={`${A} ${s.cDim} absolute inset-0 bg-[rgb(0_17_20/0.4)]`}
      />
      <div className="absolute inset-x-0 top-[240px] flex justify-center">
        <p
          className={`${A} ${s.cToast} flex w-[350px] items-center gap-3 rounded-xl bg-foreground/80 px-5 py-4 text-[16px] font-bold text-background backdrop-blur-sm`}
        >
          <CheckIcon />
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
