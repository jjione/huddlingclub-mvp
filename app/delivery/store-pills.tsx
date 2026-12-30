// 매장을 골라 보는 알약 한 줄. 매장이 많으면 옆으로 밀어서 봐요.
export function StorePills({
  scroll,
  pills,
  active,
  onPick,
  children,
}: {
  // false면 알약 없이 children(큰 "매장 추가하기")만 보여요.
  scroll: boolean;
  // recorded: 그날 적은 매장 (점을 찍어요)
  pills: { name: string; recorded: boolean }[];
  // 고른 매장. null이면 전체
  active: string | null;
  onPick: (name: string | null) => void;
  // "+ 매장" 버튼. 저장 중에 창이 닫히지 않게 늘 같은 자리에 둬요.
  children: React.ReactNode;
}) {
  return (
    <div
      className={
        scroll
          ? // 화면 끝까지 밀리게 본문 여백만큼 넓혀요. 스크롤 막대는 숨겨요.
            "-mx-5 flex scroll-px-5 gap-1.5 overflow-x-auto px-5 py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          : "flex flex-col"
      }
    >
      {pills.length > 1 && (
        <Pill selected={active === null} onClick={() => onPick(null)}>
          전체
        </Pill>
      )}
      {pills.map(({ name, recorded }) => (
        <Pill
          key={name}
          selected={pills.length === 1 || active === name}
          recorded={recorded}
          onClick={() => onPick(name)}
        >
          {name}
        </Pill>
      ))}
      {children}
    </div>
  );
}

function Pill({
  selected,
  recorded = false,
  onClick,
  children,
}: {
  selected: boolean;
  recorded?: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={recorded ? `${children} (적음)` : undefined}
      className={`flex min-h-12 shrink-0 cursor-pointer items-center whitespace-nowrap rounded-full border pl-3.5 ${recorded ? "pr-[1.0625rem]" : "pr-3.5"} ${
        selected
          ? "border-primary bg-primary-soft text-on-primary-soft font-semibold"
          : "border-line-strong bg-background text-sub"
      }`}
      onClick={(event) => {
        onClick();
        // 끝에 걸친 알약을 누르면 다 보이게 가운데로 밀어요.
        event.currentTarget.scrollIntoView({
          behavior: "smooth",
          block: "nearest",
          inline: "center",
        });
      }}
    >
      {/* 점은 자리를 차지하지 않고 오른쪽 여백에 얹어, 글자가 가운데에 와요. */}
      <span className="relative flex">
        {children}
        {recorded && (
          <span
            aria-hidden="true"
            className="absolute left-full top-1.5 ml-[3px] size-[5px] rounded-full bg-sub"
          />
        )}
      </span>
    </button>
  );
}
