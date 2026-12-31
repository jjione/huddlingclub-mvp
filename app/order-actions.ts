// 담아 둔 주문을 고치고, 지우고, 보낸 뒤에 정리하는 일과
// 전달 문자에 들어갈 글을 만드는 일 (화면 모양은 없어요)
import { updateDraft, type Item, type Pending } from "@/lib/draft-store";
import { orderId } from "@/lib/order-id";
import {
  analyze,
  formatOrder,
  orderKey,
  splitBlocks,
  toOrderText,
  type Judged,
} from "@/lib/parse-orders";

export function updateItem(id: string, change: (item: Item) => Item) {
  updateDraft((previous) => ({
    ...previous,
    items: previous.items.map((item) => (item.id === id ? change(item) : item)),
  }));
}

export function removeItem(id: string) {
  updateDraft((previous) => ({
    ...previous,
    items: previous.items.filter((item) => item.id !== id),
  }));
}

// 고친 글을 다시 읽어요. 빈 줄로 나눠 적으면 주문도 나뉘어요.
export function saveEdit(id: string) {
  updateDraft((previous) => ({
    ...previous,
    items: previous.items.flatMap((item) => {
      if (item.id !== id) return [item];
      return splitBlocks(item.editing ?? "").map((block, index) => ({
        id: index === 0 ? item.id : orderId(),
        original: item.original,
        current: toOrderText(block),
        sentKey: item.sentKey,
        fromHistory: item.fromHistory,
      }));
    }),
  }));
}

// 우편번호를 찾아야 하는 주소. 적혀 있으면 찾지 않아요 (D8).
export function postcodeNeeded({ number, order }: Judged) {
  return number !== null && !order.postcode ? order.address : "";
}

// 저장에 성공하면 보낸 주문을 화면과 휴대폰에서 지워요.
// 남은 주문 중 보낸 것과 같은 것은 표시해서 저절로 들어가지 않게 해요.
export function finishSending(pending: Pending) {
  const sentIds = new Set(pending.orders.map((order) => order.id));
  updateDraft((previous) => {
    // 상자를 합쳐 보낸 주문은 합치기 전의 키도 보낸 것으로 봐요.
    const sentKeys = new Set([
      ...pending.orders.map(orderKey),
      ...previous.items
        .filter((item) => sentIds.has(item.id))
        .map((item) => item.sameAs),
    ]);
    return {
      text: previous.text,
      items: previous.items
        .filter((item) => !sentIds.has(item.id))
        .map((item) => {
          const key = orderKey(analyze(item.current).order);
          return key && sentKeys.has(key) ? { ...item, sentKey: key } : item;
        }),
    };
  });
}

// "이대로 넣은" 글은 주소 앞에만 우편번호를 붙이고, 못 찾으면 한 줄 더해요.
function withPostcode(text: string, address: string, postcode: string) {
  if (!postcode) return text;
  return text.includes(address)
    ? text.replace(address, () => `(${postcode}) ${address}`)
    : `${text}\n우편번호 ${postcode}`;
}

// 전달 문자에 들어갈 한 건의 글.
// 정상은 정해진 형식으로, "이대로 넣은" 글은 손대지 않고 번호만 붙여요.
export function orderText(item: Item, result: Judged, postcode: string) {
  if (result.number === null) return item.current;
  return result.asIs
    ? `${result.number}.\n${withPostcode(item.current, result.order.address, postcode)}`
    : formatOrder(
        { ...result.order, postcode: result.order.postcode || postcode },
        result.number,
      );
}
