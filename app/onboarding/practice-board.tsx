import {
  CARD,
  CARD_ACTIONS,
  CARD_BUTTON,
  CARD_CHECK,
  FIELD,
  PRIMARY,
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
          <label className="flex flex-col gap-1">
            <span className="self-start rounded-md bg-primary-soft px-2 py-0.5 text-badge font-semibold text-on-primary-soft">
              예시 문자
            </span>
            <textarea readOnly value={SAMPLE_TEXT} rows={5} className={FIELD} />
          </label>
          <button type="button" onClick={onAdd} className={PRIMARY}>
            주문 추가하기
          </button>
        </div>
      ) : (
        <>
          <h2 className="text-strong font-bold">
            {formatHeader(1, new Date())}{" "}
            <span className="text-small font-normal text-sub">(연습)</span>
          </h2>

          <div
            ref={step === 2 ? targetRef : undefined}
            className={`${solved ? CARD : CARD_CHECK} flex flex-col gap-2`}
          >
            {solved ? (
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
            ) : (
              <div className="flex items-start justify-between gap-2">
                <p className="text-small text-error">아파트 호수가 빠졌어요.</p>
                <span className="shrink-0 rounded-full border border-error/40 bg-background px-3 py-0.5 text-badge font-semibold text-error">
                  확인 필요
                </span>
              </div>
            )}

            {editing ? (
              <textarea
                readOnly
                aria-label="수정하는 글 (연습)"
                value={orderLines(fixed).join("\n")}
                rows={5}
                className={`${FIELD} bg-background`}
              />
            ) : solved ? (
              <p className="flex min-h-11 items-center gap-3 leading-relaxed">
                <span className="shrink-0 text-strong font-bold">{name}</span>
                <span className="min-w-0 flex-1 truncate text-small text-sub">
                  {fixed.address.split(" ").slice(0, 2).join(" ")}
                </span>
                <span className="shrink-0">{fixed.weight}</span>
              </p>
            ) : (
              <p className="whitespace-pre-wrap leading-snug">
                <span className="text-strong font-bold">1. {name}</span>
                {`\n${rest.join("\n")}`}
              </p>
            )}

            {/* 이번에 누를 버튼만 눌려요. 나머지는 모양만 보여 줘요. */}
            <div className={`${CARD_ACTIONS} ${solved ? "hidden" : ""}`}>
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
            <div className="fixed inset-x-0 bottom-[53px] z-[11] px-5 py-2">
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
              className="fixed inset-x-5 bottom-6 z-[11] mx-auto flex max-w-xl flex-col gap-2 rounded-xl bg-background p-4"
            >
              <p className="break-keep font-bold">
                기사님께 문자를 보내셨나요?
              </p>
              <p className="text-small text-sub">1건 · 김하나 (연습)</p>
              <div className="flex gap-2">
                <span
                  aria-hidden="true"
                  className="flex min-h-12 flex-1 items-center justify-center rounded-lg border border-line-strong px-2 font-bold text-sub"
                >
                  안 보냈어요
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
