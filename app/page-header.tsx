import { Brand } from "@/app/brand";

// 택배·로컬 매장·통계·설정의 공통 머리말. 탭을 바꿔도 로고와 제목이 움직이지 않게
// 로고 줄은 늘 44px, 제목 줄은 44px 이상이에요.
export function PageHeader({
  title,
  help,
  aside,
}: {
  title: React.ReactNode;
  // 로고 줄 오른쪽 끝의 "?"
  help?: React.ReactNode;
  // 제목 줄 오른쪽 끝의 글자 버튼. 자리가 좁으면 아랫줄로 내려가요.
  aside?: React.ReactNode;
}) {
  return (
    <header className="-mt-2 flex flex-col">
      <div className="flex h-11 items-center justify-between gap-2">
        <Brand />
        {help}
      </div>
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-2">
        <h1 className="flex items-center gap-2 break-keep text-title font-bold">
          {title}
        </h1>
        {aside}
      </div>
    </header>
  );
}
