// 화면에서 같이 쓰는 모양 (docs/design.md)

// 핵심 버튼. 한 화면에 하나만 보라색이에요.
export const PRIMARY =
  "min-h-14 rounded-lg bg-primary px-4 font-bold text-on-primary enabled:hover:bg-primary-hover disabled:bg-disabled disabled:text-disabled-text";
// 핵심 버튼 옆의 두 번째 버튼 (추가 택배 보내기, 회수·할인의 추가)
export const SOFT =
  "min-h-14 cursor-pointer rounded-lg bg-primary-soft px-4 font-bold text-on-primary-soft disabled:cursor-default disabled:bg-surface disabled:text-disabled-text";
// 보조 버튼은 글자만. 누르는 영역은 44px
export const TEXT_BUTTON =
  "min-h-11 cursor-pointer px-1 font-semibold disabled:cursor-default disabled:text-disabled-text";
// 카드 안 버튼은 글자는 작고 굵지 않게, 누르는 칸은 44px 이상
export const CARD_BUTTON =
  "min-h-11 min-w-11 cursor-pointer px-2 text-small disabled:cursor-default disabled:text-disabled-text";
// 카드 아래 줄의 수정·삭제·원문은 회색 글자. 빨간색은 마지막 확인의 "삭제"에만 써요.
export const CARD_LINK = `${CARD_BUTTON} text-sub`;
// 값이나 카드 제목 옆의 "수정"은 작은 알약
export const PILL = "rounded-full border border-line-strong px-2.5 py-1.5";
export const CARD_ACTIONS = "-mb-2 flex flex-wrap justify-end gap-2";
// 보통 카드는 흰색, 확인이 필요하거나 고치는 중인 카드만 회색 바탕
export const CARD = "rounded-xl border border-line bg-background p-4";
export const CARD_CHECK = "rounded-xl border border-line-strong bg-surface p-4";
export const FIELD = "rounded-lg border border-line-strong bg-background p-3";
// 실패 알림 상자. 다시 해야 하는 오류는 화면 안에 남겨요.
export const ERROR_BOX =
  "flex flex-col gap-2 rounded-xl border border-line-strong bg-background p-4";

// 제목 줄 오른쪽 끝의 "?" (사용법). 그림은 작게, 누르는 칸은 44px
export const HELP_BUTTON =
  "flex size-11 shrink-0 cursor-pointer items-center justify-center";

// 나란한 칸 사이 가운데에 긋는 짧은 세로선 (로컬 매장의 택배·로컬·기타)
export const SHORT_DIVIDER =
  "relative before:absolute before:left-0 before:top-1/2 before:h-8 before:w-px before:-translate-y-1/2 before:bg-line";

// 탭 화면의 바깥 틀과 큰 제목
export const PAGE = "mx-auto flex w-full max-w-xl flex-col gap-3 px-5 py-4";
export const TITLE = "flex min-h-11 items-center text-title font-bold";

// 팩 수·무게를 바꾸는 − + 버튼 (실제 화면과 연습 화면이 같이 써요)
export const STEP_BUTTON =
  "flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-line-strong text-xl disabled:opacity-40";
// 점선 "+ 추가" 버튼
export const DASHED =
  "flex w-full cursor-pointer items-center justify-center gap-1 rounded-lg border border-dashed border-line-strong text-sub";
