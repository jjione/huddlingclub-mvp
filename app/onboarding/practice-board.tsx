import { Art, MessageArt } from "@/app/berry";
import { Icon } from "@/app/icons";
import {
  CARD,
  CARD_ACTIONS,
  CARD_BUTTON,
  CARD_CHECK,
  FIELD,
  PRIMARY,
  SOFT,
} from "@/app/ui";
import { formatHeader, orderLines } from "@/lib/parse-orders";
import styles from "./onboarding.module.css";

// 지어낸 예시예요. 주문 분석을 부르지 않고 정해 둔 결과를 보여 줘요.
const SAMPLE_TEXT = `사장님, 블루베리 5키로 주세요!
김하나 010-0000-1234
서울 성동구 왕십리로 222 101동`;

const SAMPLE_ORDER = {
  name: "김하나",
  phone: "010-0000-1234",
  postcode: "",
  address: "서울 성동구 왕십리로 222 101동",
  weight: "5kg",
  sender: "",
};

// 진짜 주문 화면과 같은 모양의 연습 화면. 여기서 누른 것은 어디에도 남지 않아요.
export function PracticeBoard({
  step,
  next,
  solved,
  targetRef,
  onAdd,
  onEdit,
  onSolve,
  onSend,
  onSent,
}: {
  step: 1 | 2 | 3;
  // 2단계는 글을 고치는 중, 3단계는 보낸 뒤 확인
  next: boolean;
  solved: boolean;
  targetRef: (node: HTMLElement | null) => void;
  onAdd: () => void;
  onEdit: () => void;
  onSolve: () => void;
  onSend: () => void;
  onSent: () => void;
}) {
  const fixed = {
    ...SAMPLE_ORDER,
    address: `${SAMPLE_ORDER.address} 502호`,
  };
  const [name, ...rest] = orderLines(solved ? fixed : SAMPLE_ORDER);
  const editing = step === 2 && next && !solved;

  return (
    // 아래를 비워 둬야 말풍선 자리를 만들 수 있게 화면을 올릴 수 있어요.
    <div className="flex flex-col gap-3 pb-[60vh]">
      {step === 1 ? (
        <div ref={targetRef} className="flex flex-col gap-3">
          {/* 진짜 입력칸처럼 모서리에 블루베리 한 알과 주색 테두리 */}
          <label className="relative flex flex-col pt-7">
            <span className="absolute left-0 top-0 rounded-md bg-primary-soft px-2 py-0.5 text-badge font-semibold text-on-primary-soft">
              예시 문자
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-4 top-0 h-7 w-9 overflow-hidden"
            >
              <Art
                name="order-paste"
                width={36}
                height={36}
                className="translate-y-0"
              />
            </span>
            <textarea
              readOnly
              value={SAMPLE_TEXT}
              rows={5}
              className="rounded-lg border-2 border-primary bg-background p-3"
            />
          </label>
          <button type="button" onClick={onAdd} className={PRIMARY}>
            주문 추가
          </button>
        </div>
      ) : (
        <>
          <span
            aria-hidden="true"
            className={`${SOFT} flex items-center justify-center`}
          >
            <Icon name="plus" className="mr-1 size-5" />
            주문 추가하기
          </span>
          <div
            aria-hidden="true"
            className="flex min-h-12 items-center justify-between gap-2 rounded-lg border border-line-strong bg-background px-3 text-sub"
          >
            지난 주문 검색 (이름, 주소, 번호)
            <Icon name="search" className="size-5" />
          </div>

          {/* 진짜 화면처럼 확인이 끝난 주문이 있어야 제목과 "전체 선택"이 나와요. */}
          {solved ? (
            <>
              <h2 className="mt-2 text-strong font-bold">
                <Art
                  name="berry-count"
                  width={28}
                  height={28}
                  className="mr-1.5 inline-block align-middle"
                />
                {formatHeader(1, new Date())} · {fixed.weight}{" "}
                <span className="text-small font-normal text-sub">(연습)</span>
              </h2>
              <div aria-hidden="true" className="flex items-center gap-4">
                <span className="flex min-h-11 items-center gap-2">
                  <Box />
                  전체 선택
                </span>
                <Shape>모두 삭제</Shape>
              </div>
            </>
          ) : (
            <div className="flex justify-end">
              <Shape>모두 삭제</Shape>
            </div>
          )}

          <div
            ref={step === 2 ? targetRef : undefined}
            className={`${solved ? `${CARD} !py-2` : CARD_CHECK} flex flex-col gap-2`}
          >
            {solved ? (
              <>
                <p
                  role="status"
                  className="flex items-center gap-2 text-small font-semibold text-[#18794e]"
                >
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    className={`${styles.pop} size-6`}
                  >
                    <circle cx="12" cy="12" r="11" fill="#18794E" />
                    <path
                      d="m7 12.5 3.5 3.5L17 9"
                      fill="none"
                      stroke="#fff"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  확인 완료
                </p>
                <div className="flex gap-3">
                  <span className="flex self-center">
                    <Box />
                  </span>
                  <p className="flex min-h-11 min-w-0 flex-1 items-center justify-between gap-3">
                    <span className="text-strong font-bold">{name}</span>
                    <span>{fixed.weight}</span>
                  </p>
                  <span
                    aria-hidden="true"
                    className="-mr-2 flex size-11 shrink-0 items-center justify-center self-center text-sub"
                  >
                    <Icon name="copy" className="size-5" />
                  </span>
                </div>
                <p className="whitespace-pre-wrap leading-relaxed">
                  {orderLines({ ...fixed, name: "", weight: "" }).join("\n")}
                </p>
              </>
            ) : (
              <>
                <div className="flex items-start justify-between gap-2">
                  <p className="flex items-center gap-2 text-small text-error">
                    <Art name="face-tilt" width={32} height={32} />
                    아파트 호수가 빠졌어요.
                  </p>
                  <span className="shrink-0 rounded-full border border-error/40 bg-background px-3 py-0.5 text-badge font-semibold text-error">
                    확인 필요
                  </span>
                </div>
                {editing ? (
                  <textarea
                    readOnly
                    aria-label="수정하는 글 (연습)"
                    value={orderLines(fixed).join("\n")}
                    rows={5}
                    className={`${FIELD} bg-background`}
                  />
                ) : (
                  <p className="whitespace-pre-wrap leading-snug">
                    <span className="text-strong font-bold">{name}</span>
                    {`\n${rest.join("\n")}`}
                  </p>
                )}
              </>
            )}

            {/* 이번에 누를 버튼만 눌려요. 나머지는 모양만 보여 줘요. */}
            <div className={`${CARD_ACTIONS} ${solved ? "!mb-0" : ""}`}>
              {editing ? (
                <>
                  <Shape>취소</Shape>
                  <button
                    type="button"
                    onClick={onSolve}
                    className={`${CARD_BUTTON} font-bold text-primary`}
                  >
                    수정 완료
                  </button>
                </>
              ) : (
                <>
                  <Shape>{solved ? "원문" : "이대로 넣기"}</Shape>
                  {step === 2 && !solved ? (
                    <button
                      type="button"
                      onClick={onEdit}
                      className={`${CARD_BUTTON} font-semibold text-primary`}
                    >
                      수정
                    </button>
                  ) : (
                    <Shape>수정</Shape>
                  )}
                  <Shape>삭제</Shape>
                </>
              )}
            </div>
          </div>

          {step === 3 && !next && (
            // 진짜 화면처럼 탭 바 바로 위에 떠 있어요.
            <div className="fixed inset-x-0 bottom-[calc(var(--tab-h)+1px)] z-[11] border-t border-line bg-background px-5 py-2">
              <div ref={targetRef} className="mx-auto flex max-w-[536px]">
                <button
                  type="button"
                  onClick={onSend}
                  className={`${PRIMARY} w-full`}
                >
                  1건 보내기 연습
                </button>
              </div>
            </div>
          )}

          {step === 3 && next && (
            <div
              ref={targetRef}
              className="fixed inset-x-5 bottom-6 z-[11] mx-auto flex max-w-[536px] flex-col gap-2 rounded-xl bg-background p-4"
            >
              <MessageArt />
              <p className="break-keep font-bold">
                기사님께 문자를 보내셨나요?
              </p>
              <p className="text-small text-sub">1건 · 김하나 (연습)</p>
              <div aria-hidden="true" className="flex flex-col gap-1">
                <span className="text-small text-sub">
                  블루베리 1kg 가격 (택배비 제외)
                </span>
                <span className={`${FIELD} flex min-h-12 justify-end gap-2`}>
                  <span className="text-sub">원</span>
                </span>
              </div>
              <div className="flex gap-2">
                <span
                  aria-hidden="true"
                  className="flex min-h-14 flex-1 items-center justify-center rounded-lg border border-line-strong bg-background px-2 font-bold"
                >
                  아직이요
                </span>
                <button
                  type="button"
                  onClick={onSent}
                  className={`${PRIMARY} flex-1`}
                >
                  보냈어요
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// 연습에서는 고르지 않는 체크 상자 모양
function Box() {
  return (
    <span
      aria-hidden="true"
      className="size-5 rounded border border-sub bg-background"
    />
  );
}

function Shape({ children }: { children: React.ReactNode }) {
  return (
    <span
      aria-hidden="true"
      className={`${CARD_BUTTON} flex items-center justify-center text-sub`}
    >
      {children}
    </span>
  );
}
