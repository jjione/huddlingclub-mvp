/* eslint-disable @next/next/no-img-element */

// 서비스 이름(basket, 산토끼체)과 심볼(수첩 블루베리). 택배·로컬 매장·통계·설정, 로그인, 소개 화면의 왼쪽 위에 둬요.
// public/logo.svg는 app/icon.svg(브라우저 탭 아이콘)와 같은 그림이에요.
export function Brand({ className = "" }: { className?: string }) {
  return (
    <span
      className={`flex items-center gap-1.5 text-body font-bold ${className}`}
    >
      <img src="/logo.svg" alt="" width={28} height={28} />
      {/* 산토끼체는 위로 떠 보여서 3px 내려 아이콘 가운데에 맞춰요. */}
      <span className="font-brand relative top-[3px] text-strong font-normal leading-none">
        basket
      </span>
    </span>
  );
}
