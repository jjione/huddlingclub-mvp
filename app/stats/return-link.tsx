"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { markReturn } from "@/app/stats/keep-place";

// 통계로 돌아가는 링크. 탭 바와 달리, 오래 있다 눌러도 보던 자리를 보여 줘요.
export function ReturnLink(props: ComponentProps<typeof Link>) {
  return <Link {...props} onClick={markReturn} />;
}
