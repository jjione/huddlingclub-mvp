import Link from "next/link";
import { PRIMARY } from "@/app/ui";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-3 px-5 py-6">
      <h1 className="text-title font-bold">없는 화면이에요</h1>
      <p>주소가 잘못됐거나 없어진 화면이에요.</p>
      <Link href="/" className={`${PRIMARY} flex items-center justify-center`}>
        처음으로
      </Link>
    </main>
  );
}
