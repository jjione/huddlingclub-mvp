/* eslint-disable @next/next/no-img-element */

// basket 가로 로고(public/brand/wordmark.svg). 택배·로컬 매장·통계·설정, 소개 화면의 왼쪽 위에 둬요.
// 글자는 그림 안의 윤곽이라 따로 글꼴이 필요 없어요.
export function Brand({ className = "" }: { className?: string }) {
  return (
    <span className={`flex items-center ${className}`}>
      <img
        src="/brand/wordmark.svg"
        alt="basket"
        width={90}
        height={21}
        className="h-[21px] w-auto max-w-none"
      />
    </span>
  );
}

// 로컬 매장 카드의 매장 이름 앞 그림. 탭 바와 통계의 아이콘과는 따로예요.
export function StoreMark() {
  return (
    <img
      src="/brand/store-door.svg"
      alt=""
      width={30}
      height={30}
      className="size-[30px] shrink-0"
    />
  );
}
