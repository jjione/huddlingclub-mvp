// 주문 번호(UUID). 앞부분에 만든 시각을 넣어서, 나중에 만든 것이 뒤에 정렬돼요.
// 보낸 기록이 전달 문자의 순번과 같은 순서로 보이게 해요.
let last = 0;

export function orderId() {
  // 같은 순간에 여러 건을 만들어도 순서가 바뀌지 않게 해요.
  last = Math.max(Date.now(), last + 1);
  const time = last.toString(16).padStart(12, "0");
  // UUID 7 모양: 앞 12자리가 시각, 나머지는 무작위
  return `${time.slice(0, 8)}-${time.slice(8)}-7${crypto.randomUUID().slice(15)}`;
}
