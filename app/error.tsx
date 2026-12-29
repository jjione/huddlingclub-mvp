"use client";

// 예상 못 한 오류가 났을 때의 화면
import { Art } from "@/app/berry";
import { ReloadIcon } from "@/app/reload-icon";
import { ERROR_BOX, PRIMARY } from "@/app/ui";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-3 px-5 py-6">
      <Art
        name="face-flustered"
        width={64}
        height={64}
        className="berry-shake self-center"
      />
      <h1 className="text-title font-bold">화면이 안 열려요</h1>
      <div role="alert" className={ERROR_BOX}>
        <p className="text-error">잠시 후 다시 시도해 주세요.</p>
      </div>
      <button
        type="button"
        onClick={() => retry()}
        className={`${PRIMARY} flex items-center justify-center gap-2`}
      >
        <ReloadIcon />
        다시 불러오기
      </button>
    </main>
  );
}
