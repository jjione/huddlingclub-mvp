import Link from "next/link";
import { Art } from "@/app/berry";
import { PRIMARY } from "@/app/ui";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-3 px-5 py-6">
      <Art
        name="face-flustered"
        width={64}
        height={64}
        className="berry-shake self-center"
      />
      <h1 className="text-title font-bold">페이지를 찾을 수 없어요.</h1>

      <Link href="/" className={`${PRIMARY} flex items-center justify-center`}>
        처음으로
      </Link>
    </main>
  );
}
