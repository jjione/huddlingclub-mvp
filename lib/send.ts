// 택배기사에게 전달하기 (D9): 휴대폰 공유창을 열고, 안 되면 복사해요.

// 보낸 주문 한 건. 읽지 못한 칸은 빈 글자예요.
export type SentOrder = {
  id: string;
  name: string;
  phone: string;
  address: string;
  postcode: string;
  weight: string;
  sender: string;
  original: string;
  // 택배 금액(원). 정하지 않았으면 없거나 null이에요 (D29).
  amount?: number | null;
};

export type Delivery = "shared" | "copied" | "canceled" | "failed";

// 버튼을 누른 바로 그때 불러야 공유창이 열려요.
export async function deliver(text: string): Promise<Delivery> {
  if (navigator.share) {
    try {
      await navigator.share({ text });
      return "shared";
    } catch (error) {
      // 사용자가 공유창을 닫으면 보낸 것으로 치지 않아요 (D10).
      if ((error as Error)?.name === "AbortError") return "canceled";
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    return "copied";
  } catch {
    return "failed";
  }
}
