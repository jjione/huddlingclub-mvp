/* eslint-disable @next/next/no-img-element */

// 서비스 이름과 심볼(웃는 블루베리 세 알). 첫 화면·로그인·소개 화면의 왼쪽 위에 둬요.
export function Brand({ className = "" }: { className?: string }) {
  return (
    <span
      className={`flex items-center gap-1.5 text-strong font-extrabold ${className}`}
    >
      <img src="/blueberry/cluster.svg" alt="" width={28} height={28} />
      포동
    </span>
  );
}
