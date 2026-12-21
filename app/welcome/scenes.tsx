import type { ReactNode } from "react";
import s from "./mockup.module.css";

// 아이폰 안에 들어가는 화면 그림이에요. 실제 화면(주문 붙여넣기·보낸 기록)과 같은 모양을
// 작게 흉내 낸 것이라 누를 수 있는 것은 없고, 화면 읽기 프로그램도 읽지 않아요.
// 글자 크기는 docs/design.md의 기본 값(제목 22, 본문 16, 도움말 14, 배지 13)을 써요.
// 이름·전화번호·주소는 모두 지어낸 예시예요.

const A = `${s.anim}`;
const sendBase = "flex h-12 items-center justify-center rounded-lg font-bold";
const PLACEHOLDER = "주문 문자를 붙여넣어 주세요.\n여러 건이면 한 줄씩 띄워주세요.";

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

// 화면 제목 줄: 제목 + 오른쪽에 글자 버튼과 "큰글" 알약
function Header({
  history = false,
}: {
  history?: boolean;
}) {
  return (
    <div className="flex h-11 items-center justify-between">
      <b className="text-[22px] font-bold">
        {history && <span className="mr-1 inline-block w-8 text-[24px]">‹</span>}
        {history ? "보낸 기록" : "주문 붙여넣기"}
      </b>
      <span className="flex items-center gap-3 text-[14px] text-sub">
        <span className="relative">
          {history ? "파일 다운 ⤓" : "보낸 기록 ›"}
        </span>
        <span className="flex h-8 w-14 items-center justify-center rounded-full border border-line-strong text-[13px] font-semibold text-foreground">
          큰글
        </span>
      </span>
    </div>
  );
}

function Checkbox() {
  return <span className="block size-[18px] shrink-0 rounded border-2 border-sub" />;
}

// 작은 검정 마우스 커서. 움직임은 mockup.module.css에 있어요.
function Cursor({ name }: { name: string }) {
  return (
    <svg
      viewBox="0 0 26 34"
      className={`${A} ${s.cursor} ${name}`}
    >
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
const ACTION = "relative flex min-h-10 items-center px-1";
const ACTIONS = "-mb-2 flex justify-end gap-2 text-sub";

// 주문 한 건. 실제 화면처럼 이름·내용 아래에 글자 버튼 줄이 있어요.
function Card({
  no,
  name,
  lines,
  reason,
  actions,
  className = "",
}: {
  no: number;
  name: string;
  lines: string;
  // 확인이 필요한 주문의 빨간 안내 줄 (있으면 옅은 회색 면 카드)
  reason?: string;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex flex-col gap-2 rounded-xl border p-4 text-[14px] leading-5 ${reason ? "border-line bg-surface" : "border-line-strong"} ${className}`}
    >
      {reason && (
        <div className="flex items-start justify-between gap-2">
          <p className="text-error">{reason}</p>
          <span className="shrink-0 rounded-md bg-error-bg px-2 py-0.5 text-[13px] font-semibold leading-4 text-error">
            확인 필요
          </span>
        </div>
      )}
      <div className="flex gap-3">
        <span className="mt-0.5 shrink-0">
          <Checkbox />
        </span>
        <p>
          <b className="block text-[16px] font-bold leading-6">
            {no}. {name}
          </b>
          <span className="block whitespace-pre-line">{lines}</span>
        </p>
      </div>
      <div className={ACTIONS}>
        {actions ?? (
          <>
            <span className={ACTION}>수정</span>
            <span className={ACTION}>삭제</span>
          </>
        )}
      </div>
    </div>
  );
}

const ORDER1 = "010-0000-1234\n(04524) 서울 중구 세종대로 110\n2kg";

function Textarea({
  height,
  children,
}: {
  height: string;
  children: ReactNode;
}) {
  return (
    <div
      className="relative shrink-0 whitespace-pre-line rounded-lg border border-line-strong p-3 text-[14px] leading-5 text-sub"
      style={{ height }}
    >
      {children}
    </div>
  );
}

/* ① 붙여넣기 → 추가하기 → 주문 1건 */
export function PasteScene() {
  return (
    <Canvas>
      <Screen>
        <Header />
        <Textarea height="96px">
          <span className={`${A} ${s.aPlaceholder}`}>{PLACEHOLDER}</span>
          <span
            className={`${A} ${s.aPasted} absolute inset-x-3 top-3 text-foreground`}
          >
            {"서울 중구 세종대로 110 김하나 2키로 010 0000 1234"}
          </span>
        </Textarea>
        <div className="relative">
          <div
            className={`${A} ${s.aAdd} ${sendBase} bg-disabled text-disabled-text`}
          >
            추가하기
          </div>
        </div>
        <div className={`${A} ${s.aList} flex flex-col gap-2`}>
          <p className="text-[14px] font-bold">12/21 택배 총 1건</p>
          <Card no={1} name="김하나" lines={ORDER1} />
          <div className={`${sendBase} bg-primary text-on-primary`}>
            1건 보내기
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
        <Textarea height="64px">{PLACEHOLDER}</Textarea>
        <div className={`${sendBase} bg-disabled text-disabled-text`}>
          추가하기
        </div>
        <div className={`${A} ${s.bBanner} shrink-0`}>
          <p className="rounded-xl bg-error-bg px-4 py-3 text-[14px] font-semibold text-error">
            확인이 필요한 주문이 1건 있어요.
          </p>
        </div>
        <p className="text-[14px] font-bold">12/21 택배 총 1건</p>

        <div className={`${A} ${s.bBox} relative shrink-0`}>
          {/* 확인이 필요한 주문 */}
          <Card
            className={`${A} ${s.bS1} absolute inset-x-0 top-0`}
            no={1}
            name="김하나"
            reason="주소에 “호”를 입력해 주세요."
            lines={"010-0000-9012\n서울 성동구 왕십리로 222 101동\n1kg"}
            actions={
              <>
                <span className={ACTION}>이대로 넣기</span>
                <span className={ACTION}>수정</span>
                <span className={ACTION}>삭제</span>
              </>
            }
          />

          {/* 수정하는 중 */}
          <div
            className={`${A} ${s.bS2} absolute inset-x-0 top-0 flex flex-col gap-2 rounded-xl border border-line-strong p-4 text-[14px] leading-5`}
          >
            <div className="relative h-[104px] whitespace-pre-line rounded-lg border border-line-strong p-3 leading-5">
              <span className={`${A} ${s.bTextOld} absolute inset-x-3 top-3`}>
                {"김하나\n010-0000-9012\n서울 성동구 왕십리로 222 101동\n1kg"}
              </span>
              <span className={`${A} ${s.bTextNew} absolute inset-x-3 top-3`}>
                {"김하나\n010-0000-9012\n서울 성동구 왕십리로 222 101동 502호\n1kg"}
              </span>
            </div>
            <div className={ACTIONS}>
              <span className={ACTION}>취소</span>
              <span className={`${ACTION} font-semibold text-foreground`}>
                수정 완료
              </span>
            </div>
          </div>

          {/* 고친 뒤: 다른 주문과 같은 카드 */}
          <div className={`${A} ${s.bS3} absolute inset-x-0 top-0`}>
            <Card
              no={1}
              name="김하나"
              lines={"010-0000-9012\n(04769) 서울 성동구 왕십리로 222 101동 502호\n1kg"}
            />
          </div>
        </div>

        <div className="relative shrink-0">
          <div
            className={`${A} ${s.bSendOff} ${sendBase} bg-disabled text-disabled-text`}
          >
            0건 보내기 (1건 제외)
          </div>
          <div
            className={`${A} ${s.bSendOn} ${sendBase} absolute inset-0 bg-primary text-on-primary`}
          >
            1건 보내기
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
      className={`relative flex flex-col rounded-xl border border-line-strong px-4 py-1 ${className}`}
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
      <div className="rounded-xl bg-surface px-4 py-3">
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
        <span className="text-[16px] font-bold">오늘 12/21 📅</span>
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
        <Textarea height="64px">{PLACEHOLDER}</Textarea>
        <div className={`${sendBase} bg-disabled text-disabled-text`}>
          추가하기
        </div>
        <p className="text-[14px] font-bold">12/21 택배 총 1건</p>
        <Card no={1} name="김하나" lines={ORDER1} />
        <div className="relative">
          <div
            className={`${A} ${s.cSend} ${sendBase} bg-primary text-on-primary`}
          >
            1건 보내기
          </div>
        </div>
      </Screen>

      <History />
      <div
        className={`${A} ${s.cDim} absolute inset-0 bg-[rgb(0_17_20/0.4)]`}
      />
      <div className="absolute inset-x-0 top-[300px] flex justify-center">
        <p
          className={`${A} ${s.cToast} flex w-[350px] items-center gap-3 rounded-xl bg-foreground px-5 py-4 text-[16px] font-bold text-background`}
        >
          <svg
            viewBox="0 0 24 24"
            width="20"
            height="20"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M5 12.5 10 17.5 19 7.5" />
          </svg>
          주소를 복사했어요.
        </p>
      </div>
      <div
        className={`${A} ${s.cBox} absolute inset-x-5 top-[372px] flex flex-col gap-2.5 rounded-xl bg-background p-4`}
      >
        <div>
          <p className="text-[17px] font-bold">기사님께 문자를 보내셨나요?</p>
          <p className="text-[14px] text-sub">1건 · 김하나</p>
        </div>
        <div className="flex gap-2.5">
          <span className={`${sendBase} flex-1 bg-disabled text-sub`}>
            안 보냈어요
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
