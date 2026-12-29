/* eslint-disable @next/next/no-img-element */

// 서비스 이름과 심볼(웃는 블루베리 세 알). 택배·로컬 매장·통계, 로그인, 소개 화면의 왼쪽 위에 둬요.
export function Brand({ className = "" }: { className?: string }) {
  return (
    <span
      className={`flex items-center gap-1.5 text-body font-bold ${className}`}
    >
      <img src="/blueberry/cluster.svg" alt="" width={24} height={24} />
      포동
    </span>
  );
}
