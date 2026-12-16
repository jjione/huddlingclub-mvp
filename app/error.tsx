"use client";

// 예상 못 한 오류가 났을 때의 화면
import { ReloadIcon } from "@/app/reload-icon";
import { ERROR_BOX, PRIMARY } from "@/app/ui";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-3 px-5 py-6">
      <h1 className="text-title font-bold">문제가 생겼어요</h1>
      <div role="alert" className={ERROR_BOX}>
        <p className="text-error">
          화면을 보여 주지 못했어요. 인터넷을 확인하고 다시 해 주세요.
        </p>
      </div>
      <button type="button" onClick={() => retry()} className={`${PRIMARY} flex items-center justify-center gap-2`}>
        <ReloadIcon />
        다시 불러오기
      </button>
    </main>
  );
}
