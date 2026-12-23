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

export type Analysis = {
  // 글에 없거나 하나로 고를 수 없는 칸은 빈 글자예요.
  order: Order;
  // 비어 있으면 정상, 하나라도 있으면 애매한 주문이에요.
  problems: string[];
  // true면 정리해서 보여 줄 때 빠지는 내용이 있어서, 글을 그대로 둬야 해요.
  keepText: boolean;
};

// 휴대폰(010은 11자리), 안심번호(050x), 지역번호
const PHONE =
  /(?<![\d-])(?:010[-. ]?\d{4}[-. ]?\d{4}|01[16789][-. ]?\d{3,4}[-. ]?\d{4}|050\d[-. ]?\d{3,4}[-. ]?\d{4}|(?:02|0[3-9]\d)[-. ]?\d{3,4}[-. ]?\d{4})(?![\d-])/g;

// 위 모양에 안 맞지만 전화번호처럼 보이는 것 (자릿수가 틀린 번호)
const BAD_PHONE = /(?<![\d-])0\d{1,2}[-. ]?\d{3,5}[-. ]?\d{3,5}(?![\d-])/g;

// "2kg", "2키로", "1.5킬로", "2kg 2박스"처럼 적힌 그대로 가져와요.
const WEIGHT =
  /(?<![\d.])\d+(?:\.\d+)?\s*(?:kg|㎏|키로|킬로)(?:\s*씩)?(?:\s*[x×*]?\s*\d+\s*(?:박스|상자|개|통))?/gi;

const SENDER = /^보내는\s*(?:사람|분|이)\s*[:：]?\s*(.+)$/;

const LABEL =
  /(?:받는\s*(?:사람|분|이)|수령인|성함|이름|연락처|전화\s*번호|전화|휴대폰|핸드폰|주소|배송지|무게|중량|수량|우편\s*번호)\s*[:：]/g;

// 주문 내용이 아닌 인사말만 지워요. 여기에 없는 말은 남겨서 확인하게 해요.
const POLITE =
  /안녕하세요|감사합니다|감사해요|고맙습니다|부탁\s*드려요|부탁\s*드립니다|부탁해요|부탁합니다|보내\s*주세요|주문\s*합니다|주문\s*이요|주문이에요|블루베리|택배/g;

// 인사말에 흔한 낱말. 낱말 하나가 통째로 같을 때만 인사말로 봐요.
// 배송 요청("늦게", "문 앞에", "보내지 마세요")에 쓰는 말은 넣지 않아서 그대로 확인받아요.
const CHATTER =
  /^(?:안녕|안녕하십니까|반갑습니다|수고(?:하세요|하십니다|많으세요)?|(?:사장|사모|이모|선생|농장주)님?|잘|많이|지내시죠|지내셨어요|계시죠|올해도?|이번에도|작년에도?|또|좀|맛있게|먹었어요|먹겠습니다|부탁(?:드려요|드립니다|해요|합니다)?|드려요|드립니다|주문(?:할게요|할께요|합니다|해요|이요|이에요|입니다|드려요|드립니다|이|요)?|할게요|할께요|합니다|해요|보내|주세요|보내줘요?|감사(?:합니다|해요|드려요|드립니다)?|고맙습니다|고마워요)$/;

// 인사말 낱말을 뺀 나머지. 다 인사말이면 빈 글자예요.
function withoutChatter(part: string) {
  return part
    .split(" ")
    .filter((word) => {
      const letters = word
        .replace(/[^가-힣A-Za-z0-9]/g, "")
        .replace(/[ㅋㅎ]/g, "");
      return letters !== "" && !CHATTER.test(letters);
    })
    .join(" ");
}

const REGION =
  /(?:^|\s)(?:서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주|[가-힣]{1,6}(?:특별시|광역시|특별자치시|특별자치도|도|시|군|구))(?=\s|$)/;

// 주소의 맨 앞에 오는 시·도
const PROVINCE =
  /^(?:서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|제주|충북|충남|전북|전남|경북|경남|충청[남북]|전라[남북]|경상[남북])(?:특별시|광역시|특별자치시|특별자치도|시|도)?(?=\s|$)/;

// 도로명(…로 12) 또는 지번(…동 12)
const STREET =
  /[가-힣\d](?:로|길)\s*\d|[가-힣](?:동|리|읍|면|가)\s*(?:산\s*)?\d/;

// 다음 줄에 따로 적은 상세 주소
const DETAIL =
  /^(?:[\d-]+\s*(?:동|호|층)|[가-힣A-Za-z\d ]*(?:아파트|빌라|오피스텔|맨션)(?:\s|$))/;

const SURNAMES =
  "김이박최정강조윤장임한오서신권황안송전홍유고문양손배백허남심노하곽성차주우구민류나진지엄채원천방공현함변염여추도소석선설마길연위표명기반왕금옥육인맹제모탁국어은편용";

const NOT_NAMES = new Set([
  "주문",
  "문앞",
  "경비실",
  "빨리",
  "오늘",
  "내일",
  "선물",
  "추가",
]);

function isName(text: string) {
  return (
    /^[가-힣]{2,5}$/.test(text) &&
    SURNAMES.includes(text[0]) &&
    !NOT_NAMES.has(text) &&
    // "할게요", "합니다"처럼 말끝이 붙은 것은 이름이 아니에요.
    !/(?:요|니다)$/.test(text)
  );
}

// "… 1동 101호 홍길동"처럼 주소 뒤에 이름이 붙은 경우.
// 건물 이름을 사람 이름으로 착각하지 않게, 번지·동·호 바로 뒤의 세 글자 이름만 인정해요.
function splitTrailingName(part: string) {
  const found = part.match(
    /^(.*\d(?:\s*(?:번지|동|호|층))?)\s+([가-힣]{3})(?:\s*님)?$/,
  );
  if (!found) return null;
  const [, address, name] = found;
  // "동"으로 끝나는 이름(홍길동)은 흔해서, 자주 쓰는 건물 이름만 걸러요.
  const place =
    /(?:점|실|함|호|층|관|앞|옆|뒤)$|^(?:상가|연구|관리|행정|주민)동$/;
  if (!isName(name) || place.test(name)) {
    return null;
  }
  return { address, name };
}

function tidy(text: string) {
  return text
    .replace(/\s+/g, " ")
    .replace(/^[\s,/|·:;.\-~!]+|[\s,/|·:;\-~!.]+$/g, "")
    .trim();
}

// 전화번호는 숫자를 바꾸지 않고 "010-1234-5678" 모양으로만 맞춰요.
export function formatPhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  const head = digits.startsWith("02") ? 2 : digits.startsWith("050") ? 4 : 3;
  // 자릿수를 알 수 없는 것은 손대지 않아요.
  if (digits.length < head + 7 || digits.length > head + 8) return phone;
  return `${digits.slice(0, head)}-${digits.slice(head, -4)}-${digits.slice(-4)}`;
}

// "2 키로", "2KG", "2킬로"를 "2kg"로 맞춰요. 수량 등 나머지 글은 그대로예요.
export function formatWeight(weight: string) {
  return weight.replace(/(\d)\s*(?:kg|㎏|키로|킬로)/gi, "$1kg");
}

// 도로명 주소의 건물번호 뒤(상세 주소)에 "호"가 있는지 봐요.
// "101-1203"처럼 적은 것도 호가 있는 것으로 봐요.
export function hasUnit(address: string) {
  const detail = address.replace(
    /^.*?(?:로|길)\s*(?:지하\s*)?\d+(?:\s*-\s*\d+)?(?!\s*(?:\d|-|번?길))/,
    "",
  );
  return /\d\s*호(?![가-힣])|\d\s*-\s*\d/.test(detail);
}

// 글 한 묶음을 주문 한 건으로 읽고, 애매하면 그 이유를 함께 돌려줘요 (D5).
export function analyze(block: string): Analysis {
  const phones: string[] = [];
  const badPhones: string[] = [];
  const weights: string[] = [];
  const postcodes: string[] = [];
  const senders: string[] = [];
  const names: string[] = [];
  const addresses: string[] = [];
  // 무엇인지 모르는 글
  const unknown: string[] = [];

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
    rest = rest.replace(BAD_PHONE, (found) => {
      badPhones.push(found.trim());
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
      // 인사말뿐인 조각은 넘어가요.
      if (!part || !withoutChatter(part)) continue;

      if (STREET.test(part)) {
        // "홍길동 서울시 …"처럼 이름이 주소 앞에 붙어 있으면 나눠요.
        // "김민구"처럼 이름이 시·구로 끝날 수 있어서, 바로 뒤에 시·도가 오는지 먼저 봐요.
        const [first, ...others] = part.split(" ");
        const afterFirst = others.join(" ").replace(/^님\s*/, "");
        const firstName = first.replace(/님$/, "");
        const startsWithName = isName(firstName) && PROVINCE.test(afterFirst);

        const region = startsWithName ? null : part.match(REGION);
        const before = startsWithName
          ? firstName
          : region
            ? tidy(part.slice(0, region.index))
            : "";
        if (before && withoutChatter(before)) {
          const name = before.replace(/\s*님$/, "");
          if (isName(name)) names.push(name);
          else unknown.push(before);
        }
        let address = startsWithName
          ? afterFirst
          : before
            ? tidy(part.slice(region!.index))
            : part;
        const trailing = splitTrailingName(address);
        if (trailing) {
          names.push(trailing.name);
          address = trailing.address;
        }
        addresses.push(address);
      } else if (DETAIL.test(part) && addresses.length === 1) {
        addresses[0] = `${addresses[0]}, ${part}`;
      } else {
        const name = part.replace(/\s*님$/, "");
        if (isName(name)) names.push(name);
        else unknown.push(part);
      }
    }
  }

  const problems: string[] = [];
  const required = [
    { found: names, none: "이름을 입력해 주세요.", many: "이름이" },
    { found: phones, none: "전화번호를 입력해 주세요.", many: "전화번호가" },
    { found: addresses, none: "주소를 입력해 주세요.", many: "주소가" },
    { found: weights, none: "무게를 입력해 주세요.", many: "무게가" },
  ];
  for (const { found, none, many } of required) {
    // 자릿수가 틀린 번호가 있으면 "없어요" 대신 아래에서 따로 알려요.
    if (found === phones && badPhones.length > 0) continue;
    if (found.length === 0) problems.push(none);
    if (found.length > 1) problems.push(`${many} ${found.length}개예요.`);
  }
  if (badPhones.length > 0) {
    problems.push(`전화번호 자릿수가 달라요: ${badPhones.join(", ")}.`);
  }
  if (postcodes.length > 1) problems.push("우편번호가 2개 이상이에요.");
  if (senders.length > 1) problems.push("보내는 사람이 2명 이상이에요.");
  if (unknown.length > 0) {
    // 어떤 글인지는 카드에 그대로 보이므로 다시 적지 않아요.
    problems.push("알 수 없는 글이 있어요.");
  }
  if (phones.length > 1 && (names.length > 1 || addresses.length > 1)) {
    problems.push("여러 건이면 한 줄씩 띄워주세요.");
  }

  const one = (found: string[]) => (found.length === 1 ? found[0] : "");
  const keepText =
    badPhones.length > 0 ||
    unknown.length > 0 ||
    [names, phones, addresses, weights, postcodes, senders].some(
      (found) => found.length > 1,
    );

  return {
    order: {
      name: one(names),
      phone: formatPhone(one(phones)),
      postcode: one(postcodes),
      address: one(addresses),
      weight: formatWeight(one(weights)),
      sender: one(senders),
    },
    problems,
    keepText,
  };
}

// 빈 줄로 나눈 묶음 하나를 주문 한 건으로 봐요.
export function splitBlocks(text: string) {
  return text
    .replace(/\r\n?/g, "\n")
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean);
}

// 화면에 둘 글: 빠지는 내용 없이 정리할 수 있으면 정리하고, 아니면 그대로 둬요.
export function toOrderText(block: string) {
  const { order, keepText } = analyze(block);
  if (keepText) return block;
  const text = orderLines(order).join("\n");
  // 정리한 글을 다시 읽어도 똑같을 때만 바꿔요.
  const again = analyze(text);
  const same = JSON.stringify(again.order) === JSON.stringify(order);
  return text && same && !again.keepText ? text : block;
}

export type Entry = {
  text: string;
  // 농장주가 "이대로 넣기"를 눌렀을 때.
  // duplicate, past, unit은 그때 목록 안 중복, 지난 기록의 중복,
  // "호" 누락인 줄 알고 눌렀는지예요.
  accepted?: { duplicate: boolean; past?: boolean; unit?: boolean };
  // 방금 보낸 주문과 같았으면 그 주문의 orderKey
  sentKey?: string;
  // 지난 기록에 같은 주문이 있으면 보낸 날짜 (D11)
  sentOn?: string;
  // 공동주택인데 주소에 "호"가 없는지
  noUnit?: boolean;
};

export type Judged = {
  order: Order;
  problems: string[];
  // 글에 문제가 있어 정리하지 않고 그대로 보여 줘야 하는지
  asIs: boolean;
  duplicate: boolean;
  // 지난 기록에 같은 주문이 있는지
  past: boolean;
  noUnit: boolean;
  // 전달 문자에 들어간 순번. 빠진 주문은 null이에요.
  number: number | null;
};

// 전화·주소·무게가 모두 있을 때만 같은 주문인지 비교할 수 있어요.
export function orderKey({ phone, address, weight }: Order) {
  if (!phone || !address || !weight) return null;
  // 예전에 "2키로"로 저장한 기록도 "2kg"와 같게 봐요.
  return [phone.replace(/\D/g, ""), address, formatWeight(weight)]
    .map((value) => value.replace(/\s/g, "").toLowerCase())
    .join("|");
}

// 목록 전체를 판정해요. 같은 주문(전화·주소·무게)은 뒤의 것을 빼고 알려요 (D11).
// 애매한 주문은 "이대로 넣기"를 눌러야 들어가요 (D7).
// 문제 글이 무엇에 관한 것인지
const TOPICS: [RegExp, string][] = [
  [/^이름/, "이름"],
  [/^전화번호/, "전화번호"],
  [/^주소가|^주소를/, "주소"],
  [/^무게/, "무게"],
  [/^우편번호/, "우편번호"],
  [/^보내는 사람/, "보내는 사람"],
  [/“호”/, "동·호수"],
  [/같은 주문|보낸 주문/, "중복"],
  [/^알 수 없는/, "모르는 글"],
];

// 카드 위에 보여 줄 한 줄. 문제가 하나면 그대로, 둘 이상이면 볼 항목을 모아 적어요.
export function problemNote(problems: string[]) {
  if (problems.length <= 1) return problems[0] ?? "";
  const topics = TOPICS.filter(([pattern]) =>
    problems.some((problem) => pattern.test(problem)),
  ).map(([, name]) => name);
  if (topics.length === 0) return "주문을 다시 확인해 주세요.";
  // 마지막 낱말에 받침이 있으면 "을", 없으면 "를"
  const last = topics[topics.length - 1].charCodeAt(
    topics[topics.length - 1].length - 1,
  );
  const particle = (last - 0xac00) % 28 === 0 ? "를" : "을";
  return `${topics.join("·")}${particle} 확인해 주세요.`;
}

// 목록 전체를 판정해요. 같은 주문(전화·주소·무게)은 뒤의 것을 빼고 알려요 (D11).
// 애매한 주문은 "이대로 넣기"를 눌러야 들어가요 (D7).
export function judgeOrders(entries: Entry[]): Judged[] {
  const seen = new Map<string, number>();
  let count = 0;
  return entries.map(({ text, accepted, sentKey, sentOn, noUnit = false }) => {
    const { order, problems } = analyze(text);
    const asIs = problems.length > 0;
    const key = orderKey(order);
    const first = key ? seen.get(key) : undefined;
    const alreadySent = Boolean(key) && key === sentKey;
    const duplicate = alreadySent || first !== undefined;
    const past = sentOn !== undefined;
    if (past) problems.push(`${sentOn}에 보낸 주문이에요.`);
    else if (alreadySent) problems.push("방금 보낸 주문이에요.");
    if (first !== undefined) {
      problems.push(`전달 문자 ${first}번과 같은 주문이에요.`);
    }

    if (noUnit) problems.push("주소에 “호”를 입력해 주세요.");

    // 중복인 줄 모르고 넣었던 주문이 나중에 중복이 되면 다시 확인받아요.
    const included = accepted
      ? (!duplicate || accepted.duplicate) &&
        (!past || Boolean(accepted.past)) &&
        (!noUnit || Boolean(accepted.unit))
      : problems.length === 0;
    if (!included) {
      return { order, problems, asIs, duplicate, past, noUnit, number: null };
    }

    count += 1;
    if (key && first === undefined) seen.set(key, count);
    return { order, problems, asIs, duplicate, past, noUnit, number: count };
  });
}

// D6 형식: 번호 아래에 이름, 전화번호, (우편번호) 주소, 무게를 한 줄씩
export function orderLines(order: Order) {
  return [
    order.name,
    order.phone,
    order.postcode ? `(${order.postcode}) ${order.address}` : order.address,
    order.weight,
    order.sender ? `보내는 사람: ${order.sender}` : "",
  ].filter(Boolean);
}

export function formatOrder(order: Order, number: number) {
  return [`${number}.`, ...orderLines(order)].join("\n");
}

export function formatHeader(count: number, now: Date) {
  const date = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Seoul",
    month: "numeric",
    day: "numeric",
  }).format(now);
  return `${date} 택배 총 ${count}건`;
}
