// 붙여넣은 주문 문자를 브라우저 안에서 읽어요. 어디에도 보내지 않아요.
// 원칙: 확실하지 않으면 만들지 않고, 원문 그대로 남겨요.
// 예시 문자는 가정으로 만든 것이라 실제 문자를 받으면 규칙을 고쳐야 해요.

export type Order = {
  name: string;
  phone: string;
  postcode: string;
  address: string;
  weight: string;
  sender: string;
};

export type ParseResult = {
  orders: Order[];
  // 정리하지 못한 글 묶음 (원문 그대로)
  unparsed: string[];
};

// 휴대폰(010은 11자리), 안심번호(050x), 지역번호
const PHONE =
  /(?<![\d-])(?:010[-. ]?\d{4}[-. ]?\d{4}|01[16789][-. ]?\d{3,4}[-. ]?\d{4}|050\d[-. ]?\d{3,4}[-. ]?\d{4}|(?:02|0[3-9]\d)[-. ]?\d{3,4}[-. ]?\d{4})(?![\d-])/g;

// "2kg", "2키로", "1.5킬로", "2kg 2박스"처럼 적힌 그대로 가져와요.
const WEIGHT =
  /(?<![\d.])\d+(?:\.\d+)?\s*(?:kg|㎏|키로|킬로)(?:\s*씩)?(?:\s*[x×*]?\s*\d+\s*(?:박스|상자|개|통))?/gi;

const SENDER = /^보내는\s*(?:사람|분|이)\s*[:：]?\s*(.+)$/;

const LABEL =
  /(?:받는\s*(?:사람|분|이)|수령인|성함|이름|연락처|전화\s*번호|전화|휴대폰|핸드폰|주소|배송지|무게|중량|수량|우편\s*번호)\s*[:：]/g;

// 주문 내용이 아닌 인사말만 지워요. 여기에 없는 말은 남겨서 확인하게 해요.
const POLITE =
  /안녕하세요|감사합니다|감사해요|고맙습니다|부탁\s*드려요|부탁\s*드립니다|부탁해요|부탁합니다|보내\s*주세요|주문\s*합니다|주문\s*이요|주문이에요|블루베리|택배/g;

const REGION =
  /(?:^|\s)(?:서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주|[가-힣]{1,6}(?:특별시|광역시|특별자치시|특별자치도|도|시|군|구))(?=\s|$)/;

// 도로명(…로 12) 또는 지번(…동 12)
const STREET = /[가-힣\d](?:로|길)\s*\d|[가-힣](?:동|리|읍|면|가)\s*(?:산\s*)?\d/;

// 다음 줄에 따로 적은 상세 주소
const DETAIL = /^(?:[\d-]+\s*(?:동|호|층)|[가-힣A-Za-z\d ]*(?:아파트|빌라|오피스텔|맨션)(?:\s|$))/;

const SURNAMES =
  "김이박최정강조윤장임한오서신권황안송전홍유고문양손배백허남심노하곽성차주우구민류나진지엄채원천방공현함변염여추도소석선설마길연위표명기반왕금옥육인맹제모탁국어은편용";

const NOT_NAMES = new Set(["주문", "문앞", "경비실", "빨리", "오늘", "내일", "선물", "추가"]);

function isName(text: string) {
  return (
    /^[가-힣]{2,4}$/.test(text) &&
    SURNAMES.includes(text[0]) &&
    !NOT_NAMES.has(text)
  );
}

function tidy(text: string) {
  return text
    .replace(/\s+/g, " ")
    .replace(/^[\s,/|·:;.\-~!]+|[\s,/|·:;\-~!.]+$/g, "")
    .trim();
}

// 한 묶음이 주문 한 건으로 확실히 읽히면 돌려주고, 아니면 null이에요.
function parseBlock(block: string): Order | null {
  const phones: string[] = [];
  const weights: string[] = [];
  const postcodes: string[] = [];
  const senders: string[] = [];
  const names: string[] = [];
  const addresses: string[] = [];

  for (const rawLine of block.split("\n")) {
    const line = rawLine.trim();

    const sender = line.match(SENDER);
    if (sender) {
      senders.push(sender[1].trim());
      continue;
    }

    let rest = line.replace(LABEL, " ");
    rest = rest.replace(PHONE, (found) => {
      phones.push(found.trim());
      return " / ";
    });
    rest = rest.replace(WEIGHT, (found) => {
      weights.push(found.trim());
      return " / ";
    });
    rest = rest.replace(/\(\s*(\d{5})\s*\)|^\s*(\d{5})(?=\s|$)/g, (_, a, b) => {
      postcodes.push(a ?? b);
      return " ";
    });
    rest = rest.replace(POLITE, " ");

    for (const part of rest.split("/").map(tidy)) {
      if (!part) continue;

      if (STREET.test(part)) {
        // "홍길동 서울시 …"처럼 이름이 주소 앞에 붙어 있으면 나눠요.
        const region = part.match(REGION);
        const before = region ? tidy(part.slice(0, region.index)) : "";
        if (before) {
          const name = before.replace(/\s*님$/, "");
          if (!isName(name)) return null;
          names.push(name);
        }
        addresses.push(before ? tidy(part.slice(region!.index)) : part);
      } else if (DETAIL.test(part) && addresses.length === 1) {
        addresses[0] = `${addresses[0]}, ${part}`;
      } else {
        const name = part.replace(/\s*님$/, "");
        // 무엇인지 모르는 글이 있으면 버리지 않고 묶음 전체를 남겨요.
        if (!isName(name)) return null;
        names.push(name);
      }
    }
  }

  const exactlyOne = [phones, weights, names, addresses].every(
    (found) => found.length === 1,
  );
  if (!exactlyOne || postcodes.length > 1 || senders.length > 1) return null;

  return {
    name: names[0],
    phone: phones[0],
    postcode: postcodes[0] ?? "",
    address: addresses[0],
    weight: weights[0],
    sender: senders[0] ?? "",
  };
}

// 빈 줄로 나눈 묶음 하나를 주문 한 건으로 봐요.
export function parseOrders(text: string): ParseResult {
  const blocks = text
    .replace(/\r\n?/g, "\n")
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean);

  const result: ParseResult = { orders: [], unparsed: [] };
  for (const block of blocks) {
    const order = parseBlock(block);
    if (order) result.orders.push(order);
    else result.unparsed.push(block);
  }
  return result;
}

// D6 형식: 번호 아래에 이름, 전화번호, (우편번호) 주소, 무게를 한 줄씩
export function formatOrder(order: Order, number: number) {
  return [
    `${number}.`,
    order.name,
    order.phone,
    order.postcode ? `(${order.postcode}) ${order.address}` : order.address,
    order.weight,
    order.sender ? `보내는 사람: ${order.sender}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

export function formatHeader(count: number, now: Date) {
  const date = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Seoul",
    month: "numeric",
    day: "numeric",
  }).format(now);
  return `${date} 택배 총 ${count}건`;
}
