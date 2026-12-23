import type { Order } from "@/lib/parse-orders";

// 다시 담을 수 있는 지난 주문 (D16). 같은 사람·주소는 가장 최근 것 하나예요.
export type PastOrder = { id: string; order: Order; sentAt: string };
