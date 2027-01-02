// 주문 인식의 회귀 테스트. 실행: npm test (예시는 모두 지어낸 것이에요)
import test from "node:test";
import assert from "node:assert/strict";
import {
  analyze,
  cityOf,
  judgeOrders,
  splitBlocks,
  toOrderText,
} from "./parse-orders.ts";

const judge = (text, extra = {}) => judgeOrders([{ text, ...extra }])[0];
const order = (address, weight = "1kg") =>
  `김하나\n010-0000-9012\n${address}\n${weight}`;

test("정상 주문은 그대로 전달 대상이에요", () => {
  for (const address of [
    "서울 성동구 왕십리로 222 101동 502호",
    "서울 성동구 왕십리로 222 101-502",
    "서울 성동구 왕십리로 222 101동 1002",
    "경기 가평군 청평면 호반로 15",
    "서울 중구 세종대로 110 1층 상가",
    "서울 강남구 테헤란로 152 2층",
    "부산 해운대구 센텀중앙로 79 상가동 3호",
  ]) {
    const result = judge(order(address));
    assert.equal(result.number, 1, `${address}: ${result.problems}`);
  }
});

test("인사말·키로·순번이 있어도 읽어요", () => {
  const { order: read, problems } = analyze(
    "1. 사장님 안녕하세요\n박여름 010-1111-2222\n서울 중구 세종대로 110\n2키로 부탁드려요",
  );
  assert.deepEqual(problems, []);
  assert.equal(read.weight, "2kg");
  assert.equal(read.name, "박여름");
});

test("빠진 칸과 틀린 번호를 알려요", () => {
  const cases = [
    ["010-0000-9012\n서울 중구 세종대로 110\n1kg", /이름/],
    ["김하나\n서울 중구 세종대로 110\n1kg", /전화번호를 입력/],
    ["김하나\n010-000-1234\n서울 중구 세종대로 110\n1kg", /자릿수/],
    ["김하나\n010-0000-9012\n1kg", /주소를 입력/],
    ["김하나\n010-0000-9012\n서울 중구 세종대로 110", /무게를 입력/],
    [order("서울 중구 세종대로 110", "500g 두팩"), /1kg처럼/],
  ];
  for (const [text, expected] of cases) {
    const result = judge(text);
    assert.equal(result.number, null, text);
    assert.match(result.problems.join(" "), expected, text);
  }
});

test("같은 목록의 같은 주문은 하나를 빼요", () => {
  const text = order("서울 중구 세종대로 110");
  const [first, second] = judgeOrders([{ text }, { text }]);
  assert.equal(first.number, 1);
  assert.equal(second.number, null);
});

test("동만 있고 호수가 없으면 확인을 받아요", () => {
  for (const address of [
    "서울 성동구 왕십리로 222 101동",
    "서울 성동구 왕십리로 222, 101동",
    "경기 성남시 분당구 정자동 12 한빛아파트 103동",
  ]) {
    const result = judge(order(address));
    assert.equal(result.number, null, address);
    assert.match(result.problems.join(" "), /호/);
    // "이대로 넣기"를 누르면 들어가요.
    const accepted = { duplicate: false, unit: true };
    assert.equal(judge(order(address), { accepted }).number, 1);
  }
});

test("정리한 글을 다시 읽어도 같아요", () => {
  const text = toOrderText(order("서울 성동구 왕십리로 222 101동 502호"));
  assert.deepEqual(analyze(text).problems, []);
});

test("복사할 때 따라온 이모지·카톡 머리말은 넘어가요", () => {
  for (const text of [
    "김하나 😊\n010-0000-9012\n서울 중구 세종대로 110\n1kg 🫐",
    "[가족] [오후 3:12] 김하나\n010-0000-9012\n서울 중구 세종대로 110\n1kg",
  ]) {
    assert.deepEqual(analyze(text).problems, [], text);
    assert.equal(analyze(toOrderText(text)).order.name, "김하나");
  }
});

test("동 이름에 숫자가 있는 지번 주소를 읽고, 아파트 동·호는 상세 주소예요", () => {
  assert.equal(judge(order("서울 강남구 역삼2동 123-4")).number, 1);
  const { order: read, problems } = analyze(
    order("서울 성동구 왕십리로 222\n가상아파트1동 101호"),
  );
  assert.deepEqual(problems, []);
  assert.match(read.address, /1동 101호$/);
});

test("요일·키로 말 때문에 이름이 비지 않고, 확인은 받아요", () => {
  for (const extra of ["금요일에 보내주세요", "이키로"]) {
    const { order: read, problems } = analyze(
      `${order("서울 중구 세종대로 110")}\n${extra}`,
    );
    assert.equal(read.name, "김하나", extra);
    assert.ok(problems.includes("알 수 없는 글이 있어요."), extra);
  }
});

test("빈 줄로 갈라진 반쪽 주문은 이어 읽어요", () => {
  const top = "이구름\n010-0000-3333";
  const bottom = "(35242) 대전 서구 둔산로 100\n1kg 4박스";
  const joined = splitBlocks(`${top}\n\n${bottom}`);
  assert.equal(joined.length, 1);
  assert.deepEqual(analyze(joined[0]).problems, []);
  // 어느 순서로, 몇 조각으로 갈라져도 빠진 것이 없으면 이어요.
  for (const text of [
    `${bottom}\n\n${top}`,
    "박지연\n2kg\n\n010-0000-0000\n서울 강남구 도곡동 102 101동 111호",
    `이구름\n\n010-0000-3333\n\n${bottom}`,
  ]) {
    assert.equal(splitBlocks(text).length, 1, text);
  }
  // 온전한 두 주문과, 이어도 모자라거나 겹치는 조각은 따로 둬요.
  assert.equal(splitBlocks(`${top}\n${bottom}\n\n${top}\n${bottom}`).length, 2);
  assert.equal(splitBlocks(`이구름\n\n${bottom}`).length, 2);
  assert.equal(splitBlocks(`${top}\n\n박여름\n${bottom}`).length, 2);
});

test("온전한 주문 뒤에 떨어진 덧붙임은 앞 주문에 이어요", () => {
  const full = "박지연\n010-0000-0000\n서울 강남구 도곡동 102\n2kg";
  for (const extra of [
    "101동 111호",
    "보내는 사람: 김하나",
    "문 앞에 놔주세요",
    "2박스",
  ]) {
    const blocks = splitBlocks(`${full}\n\n${extra}`);
    assert.equal(blocks.length, 1, extra);
    assert.deepEqual(analyze(blocks[0]).problems, [], extra);
  }
  const [boxed] = splitBlocks(`${full}\n\n2박스`);
  assert.equal(analyze(boxed).order.weight, "2kg 2박스");
  // 모르는 글이나 주소를 바꾸는 말은 따로 남겨 확인받아요.
  assert.equal(splitBlocks(`${full}\n\n주소 바꿔주세요`).length, 2);
  assert.equal(splitBlocks(`${full}\n\n지난번처럼요`).length, 2);
});

test("주소 속의 블루베리·택배는 지우지 않고, 따로 적은 것만 지워요", () => {
  for (const address of [
    "부산 연제구 중앙대로 1001 블루베리아파트 12동 1502호",
    "서울 성동구 왕십리로 222 블루베리 아파트 201호",
    "서울 성동구 왕십리로 222 101동 502호 문앞 택배함",
    "서울 성동구 왕십리로 222 101동 502호 택배 보관함",
    "서울 성동구 왕십리로 222 우리택배 2층",
  ]) {
    assert.equal(judge(order(address)).order.address, address);
  }
  for (const extra of ["블루베리 부탁해요", "블루베리주문합니다", "택배"]) {
    const result = judge(
      `${order("서울 성동구 왕십리로 222 502호")}\n${extra}`,
    );
    assert.equal(result.order.address, "서울 성동구 왕십리로 222 502호");
    assert.deepEqual(result.problems, []);
  }
});

test("접은 카드의 지역은 시 이름만", () => {
  assert.equal(cityOf("대전광역시 서구 둔산로 100"), "대전");
  assert.equal(cityOf("서울 중구 세종대로 110"), "서울");
  assert.equal(cityOf("경기도 수원시 팔달구"), "수원시");
  assert.equal(cityOf("경기 광주시 행정타운로 50"), "광주시");
  assert.equal(cityOf("강원특별자치도 평창군 평창읍"), "평창군");
});
