// 화면에서 같이 쓰는 모양 (docs/design.md)

// 핵심 버튼. 한 화면에 하나만 보라색이에요.
export const PRIMARY =
  "min-h-12 rounded-lg bg-primary px-4 font-bold text-on-primary disabled:bg-disabled disabled:text-disabled-text";
// 핵심 버튼 옆의 두 번째 버튼 (추가 택배 보내기, 회수·할인의 추가)
export const SOFT =
  "min-h-12 cursor-pointer rounded-lg bg-primary-soft px-4 font-bold text-on-primary-soft disabled:cursor-default disabled:bg-surface disabled:text-disabled-text";
// 보조 버튼은 글자만. 누르는 영역은 44px
export const TEXT_BUTTON =
  "min-h-11 cursor-pointer px-1 font-semibold disabled:cursor-default disabled:text-disabled-text";
// 카드 안 버튼은 작고 굵지 않게
export const CARD_BUTTON =
  "min-h-10 cursor-pointer px-1 text-small disabled:cursor-default disabled:text-disabled-text";
export const CARD_ACTIONS = "-mb-2 flex flex-wrap justify-end gap-2";
// 보통 주문은 테두리만, 확인이 필요한 주문만 회색 바탕
export const CARD = "rounded-xl border border-line-strong p-4";
export const CARD_CHECK = "rounded-xl border border-line bg-surface p-4";
export const FIELD = "rounded-lg border border-line-strong p-3";
// 실패 알림 상자. 다시 해야 하는 오류는 화면 안에 남겨요.
export const ERROR_BOX =
  "flex flex-col gap-2 rounded-xl border border-line-strong p-4";

// 팩 수를 올리고 내리는 − + 버튼
export const STEP_BUTTON =
  "flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-line-strong text-xl disabled:opacity-40";
