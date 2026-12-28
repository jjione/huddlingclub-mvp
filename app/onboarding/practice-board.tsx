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
const SAMPLE_TEXT = `사장님, 사과 5키로 주세요!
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
  solved,
  targetRef,
  onAdd,
  onSolve,
  onSend,
}: {
  step: 1 | 2 | 3;
  solved: boolean;
  targetRef: (node: HTMLElement | null) => void;
  onAdd: () => void;
  onSolve: () => void;
  onSend: () => void;
}) {
  const order = solved
    ? { ...SAMPLE_ORDER, address: `${SAMPLE_ORDER.address} 502호` }
    : SAMPLE_ORDER;
  const [name, ...rest] = orderLines(order);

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
            className="flex flex-col gap-2"
          >
            <div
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
                  <p className="text-small text-error">
                    아파트 호수가 빠졌어요.
                  </p>
                  <span className="shrink-0 rounded-full border border-error/40 bg-background px-3 py-0.5 text-badge font-semibold text-error">
                    확인 필요
                  </span>
                </div>
              )}
              <p className="whitespace-pre-wrap leading-relaxed">
                <span className="text-strong font-bold">1. {name}</span>
                {`\n${rest.join("\n")}`}
              </p>
              {/* 모양만 보여 주는 버튼이라 누를 수 없어요. */}
              <div aria-hidden="true" className={`${CARD_ACTIONS} text-sub`}>
                <span className={`${CARD_BUTTON} flex items-center`}>수정</span>
                <span className={`${CARD_BUTTON} flex items-center`}>삭제</span>
              </div>
            </div>
            {step === 2 && (
              <button
                type="button"
                onClick={onSolve}
                disabled={solved}
                className={PRIMARY}
              >
                502호 넣기
              </button>
            )}
          </div>

          {step === 3 && (
            <div ref={targetRef} className="flex flex-col">
              <button type="button" onClick={onSend} className={PRIMARY}>
                주문 1건 보내기 연습
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
