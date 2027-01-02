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
  // 글에서 찾은 이름 모두 (둘 이상이면 order.name은 비어 있어요)
  names: string[];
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
  /(?<![\d.])\d+(?:\.\d+)?\s*(?:kg|㎏|키로|킬로)(?:\s*씩)?(?:\s*[x×*]?\s*(?:\d+|한|두|세|네)\s*(?:박스|상자|개|통))?/gi;

// "500g", "두 팩", "3박스"처럼 무게를 적긴 했는데 kg가 아니라서 읽지 않는 글
const OTHER_AMOUNT =
  /\d\s*(?:g|그램)(?![a-z])|(?:\d|한|두|세|네)\s*(?:팩|박스|상자)/i;
const WEIGHT_HINT = "무게를 1kg처럼 적어 주세요.";

const SENDER = /^보내는\s*(?:사람|분|이)\s*[:：]?\s*(.+)$/;

// "부재시 문앞에 놔주세요" 같은 배송 요청은 묻지 않고 지워요 (D30).
// 받는 곳·연락 이야기이면서 부탁하는 말로 끝나거나, "부재시"로 시작하는 말이에요.
const REQUEST =
  /^(?:부재\s*시.*|(?=.*(?:문\s*앞|현관|경비실|택배\s*함|무인|배송\s*(?:전|시)|연락|전화|문자|벨|초인종|노크|조심|파손))(?=.*(?:주세요|줘요|마세요|바랍니다|부탁(?:드려요|드립니다|해요|합니다)?)[\s.!~^ㅎㅋ]*$).+)$/;
// 날짜·수량·주소가 바뀌는 말은 지우지 않고 확인받아요.
const CHANGE =
  /다음\s*주|내일|모레|요일|\d\s*(?:일|월|개|박스|상자|팩)|말고|취소|변경|바꿔|바뀌|추가|주소/;
// 주소 뒤에 이어 적은 배송 요청
const REQUEST_TAIL =
  /\s+(?=부재\s*시|문\s*앞|현관|경비실에|택배\s*함|배송\s*(?:전|시)).*$/;

function isRequest(text: string) {
  return REQUEST.test(text) && !CHANGE.test(text);
}

const LABEL =
  /(?:받는\s*(?:사람|분|이)|수령인|성함|이름|연락처|전화\s*번호|전화|휴대폰|핸드폰|주소|배송지|무게|중량|수량|우편\s*번호)\s*[:：]/g;

// 주문 내용이 아닌 인사말만 지워요. 여기에 없는 말은 남겨서 확인하게 해요.
const POLITE =
  /안녕하세요|감사합니다|감사해요|고맙습니다|부탁\s*드려요|부탁\s*드립니다|부탁해요|부탁합니다|보내\s*주세요|주문\s*합니다|주문\s*이요|주문이에요/g;

// "블루베리"·"택배"는 따로 떨어져 있을 때만 지워요. "블루베리아파트", "택배함"처럼
// 붙은 말이나 "블루베리 아파트", "택배 보관함"처럼 건물·장소 이름은 주소라서 남겨요.
const PRODUCT =
  /(?<![가-힣A-Za-z0-9])(?:블루베리|택배)(?![가-힣A-Za-z0-9])(?!\s*(?:아파트|빌라|맨션|오피스텔|타운|마을|상가|빌딩|하우스|보관|함))/g;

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

// 도로명(…로 12) 또는 지번(…동 12). "강남구 역삼2동 12"처럼 동 이름에 숫자가 있으면
// 앞에 시·군·구가 있을 때만 주소로 봐요 (아파트 "1동 101호"와 헷갈리지 않게).
const STREET =
  /[가-힣\d](?:로|길)\s*\d|[가-힣](?:동|리|읍|면|가)\s*(?:산\s*)?\d|(?:시|군|구)\s+[가-힣]{1,5}\d(?:동|가)\s*(?:산\s*)?\d/;

// 다음 줄에 따로 적은 상세 주소
const DETAIL =
  /^(?:[\d-]+\s*(?:동|호|층)|[가-힣A-Za-z\d ]*(?:아파트|빌라|오피스텔|맨션)(?=\s|\d|$))/;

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

// "한박스", "선불", "송금완료"처럼 수량·돈 얘기는 성으로 시작해도 이름이 아니에요.
const NOT_NAME_WORD =
  /(?:박스|상자|완료|키로|킬로)$|요일(?:에|날|까지)?$|^(?:선불|착불|후불|외상|송금|입금|결제|계좌|현금)/;

function isName(text: string) {
  return (
    /^[가-힣]{2,5}$/.test(text) &&
    SURNAMES.includes(text[0]) &&
    !NOT_NAMES.has(text) &&
    !NOT_NAME_WORD.test(text) &&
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

// "101동"까지만 있고 호수가 없는 주소. 동 번호는 공동주택이라는 뜻이라,
// 우편번호를 찾지 못해도 확인을 받아요. "역삼2동" 같은 동네 이름은 앞이 한글이라 걸리지 않고,
// "101동 1002"처럼 뒤에 숫자를 적었으면 호수로 봐요.
function missingUnit(address: string) {
  return (
    /(?:^|[\s,(])\d{1,4}\s*동(?![가-힣]|\s*\d)/.test(address) &&
    !hasUnit(address)
  );
}

// 줄 맨 앞의 순번("1.", "2)", "3번", "①")은 주문 내용이 아니라서 떼요.
// "1.5kg", "010.0000.1234"처럼 바로 숫자가 이어지면 그대로 둬요.
const LINE_NUMBER =
  /^[ \t]*(?:\d{1,2}[ \t]*(?:[.)](?!\d)|번(?=[ \t]|$))|[①-⑳])[ \t]*/gm;

// 복사할 때 따라오는 것: 카카오톡 머리말("[이름] [오후 3:12]")과 이모지. 주문과 상관없어서 지워요.
const CHAT_HEADER =
  /^[ \t]*\[[^\]\n]+\][ \t]*\[(?:오전|오후)?[ \t]*\d{1,2}:\d{2}\][ \t]*/gm;
const EMOJI = /[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu;

function unnumbered(block: string) {
  return block
    .replace(CHAT_HEADER, "")
    .replace(EMOJI, "")
    .replace(LINE_NUMBER, "")
    .trim();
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

  for (const rawLine of unnumbered(block).split("\n")) {
    const line = rawLine.trim();

    const sender = line.match(SENDER);
    if (sender) {
      senders.push(sender[1].trim());
      continue;
    }

    // 전화번호·무게·주소가 함께 적힌 줄은 아래에서 하나씩 읽어요.
    const plain = ![PHONE, BAD_PHONE, WEIGHT].some(
      (pattern) => line.search(pattern) >= 0,
    );
    if (plain && !STREET.test(line) && isRequest(line)) continue;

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
    rest = rest.replace(POLITE, " ").replace(PRODUCT, " ");

    for (const part of rest.split("/").map(tidy)) {
      // 인사말뿐인 조각은 넘어가요.
      if (!part || !withoutChatter(part)) continue;
      if (!STREET.test(part) && isRequest(part)) continue;

      if (STREET.test(part)) {
        const tail = part.match(REQUEST_TAIL)?.[0].trim();
        const bare =
          tail && isRequest(tail) ? part.replace(REQUEST_TAIL, "") : part;
        // "홍길동 서울시 …"처럼 이름이 주소 앞에 붙어 있으면 나눠요.
        // "김민구"처럼 이름이 시·구로 끝날 수 있어서, 바로 뒤에 시·도가 오는지 먼저 봐요.
        const [first, ...others] = bare.split(" ");
        const afterFirst = others.join(" ").replace(/^님\s*/, "");
        const firstName = first.replace(/님$/, "");
        // "제주 제주시 …"의 "제주"처럼 시·도는 이름이 아니에요.
        const startsWithName =
          isName(firstName) &&
          !PROVINCE.test(firstName) &&
          PROVINCE.test(afterFirst);

        const region = startsWithName ? null : bare.match(REGION);
        const before = startsWithName
          ? firstName
          : region
            ? tidy(bare.slice(0, region.index))
            : "";
        if (before && withoutChatter(before)) {
          const name = before.replace(/\s*님$/, "");
          if (isName(name)) names.push(name);
          else unknown.push(before);
        }
        let address = startsWithName
          ? afterFirst
          : before
            ? tidy(bare.slice(region!.index))
            : bare;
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
    if (found.length === 0) {
      // 다른 단위로 적었으면 지어내지 않고, 어떻게 적으면 되는지 알려 줘요.
      const hint = found === weights && OTHER_AMOUNT.test(block);
      problems.push(hint ? WEIGHT_HINT : none);
    }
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
    names,
    problems,
    keepText,
  };
}

// 필수 항목이 빠졌다는 것 말고는 문제가 없는, 주문의 한 조각인지
function isPiece(problems: string[]) {
  return (
    problems.length > 0 &&
    problems.every((problem) =>
      /^(?:이름|전화번호|주소|무게)[을를] 입력해 주세요\.$/.test(problem),
    )
  );
}

// 온전한 주문 뒤에 떨어져 온 덧붙임(동·호수, 보내는 사람, 배송 요청, 상자 수)을 붙여요.
// 덧붙임이 아니거나, 붙였을 때 확인할 것이 생기면 null이에요.
function attach(order: string, extra: string) {
  const { address, weight } = analyze(order).order;
  const lines = extra.split("\n").map((line) => line.trim());
  const boxes = lines.filter((line) =>
    /^(?:\d+|한|두|세|네)\s*(?:박스|상자)$/.test(line),
  );
  const others = lines.filter((line) => !boxes.includes(line));
  const isExtra = (line: string) =>
    SENDER.test(line) ||
    (!STREET.test(line) && isRequest(line)) ||
    (DETAIL.test(line) && !hasUnit(address));
  if (!others.every(isExtra) || boxes.length > 1) return null;
  if (boxes.length === 1 && /박스|상자|개|통/.test(weight)) return null;
  const counted = boxes.length
    ? order.replace(
        new RegExp(WEIGHT.source, "i"),
        (found) => `${found} ${boxes[0]}`,
      )
    : order;
  const whole = [counted, ...others].join("\n");
  return analyze(whole).problems.length === 0 ? whole : null;
}

// 빈 줄로 나눈 묶음 하나를 주문 한 건으로 봐요.
// 다만 모자란 조각들을 이었을 때 빠진 것 없는 한 건이 되면, 주문 안에 빈 줄이 들어간 것으로 봐요.
export function splitBlocks(text: string) {
  const blocks = text
    .replace(/\r\n?/g, "\n")
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean);
  const joined: string[] = [];
  for (let i = 0; i < blocks.length; i += 1) {
    let whole = blocks[i];
    let end = i;
    while (end + 1 < blocks.length && isPiece(analyze(whole).problems)) {
      end += 1;
      whole = `${whole}\n${blocks[end]}`;
    }
    if (end > i && analyze(whole).problems.length === 0) i = end;
    else whole = blocks[i];
    while (i + 1 < blocks.length && analyze(whole).problems.length === 0) {
      const more = attach(whole, blocks[i + 1]);
      if (!more) break;
      whole = more;
      i += 1;
    }
    joined.push(whole);
  }
  return joined;
}

// 화면에 둘 글: 빠지는 내용 없이 정리할 수 있으면 정리하고, 아니면 그대로 둬요.
export function toOrderText(block: string) {
  const plain = unnumbered(block)
    .split("\n")
    .filter((line) => !isRequest(line.trim()) || STREET.test(line))
    .join("\n")
    .trim();
  const { order, keepText } = analyze(plain);
  if (keepText) return plain;
  const text = orderLines(order).join("\n");
  // 정리한 글을 다시 읽어도 똑같을 때만 바꿔요.
  const again = analyze(text);
  const same = JSON.stringify(again.order) === JSON.stringify(order);
  return text && same && !again.keepText ? text : plain;
}

export type Entry = {
  text: string;
  // 농장주가 "이대로 넣기"를 눌렀을 때.
  // duplicate, unit은 그때 목록 안 중복, "호" 누락인 줄 알고 눌렀는지예요.
  accepted?: { duplicate: boolean; unit?: boolean };
  // 방금 보낸 주문과 같았으면 그 주문의 orderKey
  sentKey?: string;
  // 공동주택인데 주소에 "호"가 없는지
  noUnit?: boolean;
};

export type Judged = {
  order: Order;
  problems: string[];
  // 글에 문제가 있어 정리하지 않고 그대로 보여 줘야 하는지
  asIs: boolean;
  duplicate: boolean;
  noUnit: boolean;
  // 방금 보낸 것 말고는 문제가 없어서, 확인을 묻지 않고 빼 두는 주문
  sentOnly: boolean;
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
export function problemNote(problems: string[]): string {
  if (problems.length <= 1) return problems[0] ?? "";
  // 무게를 적는 법은 늘 그대로 보여 주고, 다른 볼 것은 뒤에 붙여요.
  if (problems.includes(WEIGHT_HINT)) {
    const others = problems.filter((problem) => problem !== WEIGHT_HINT);
    const rest = problemNote(others).replace(/[을를] 확인해 주세요\.$/, "");
    return others.length > 1
      ? `${WEIGHT_HINT} ${rest}도 확인해 주세요.`
      : `${WEIGHT_HINT} ${rest}`;
  }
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
  return entries.map(({ text, accepted, sentKey, noUnit: apartment }) => {
    const { order, problems } = analyze(text);
    const noUnit = Boolean(apartment) || missingUnit(order.address);
    const asIs = problems.length > 0;
    const key = orderKey(order);
    const first = key ? seen.get(key) : undefined;
    const alreadySent = Boolean(key) && key === sentKey;
    const duplicate = alreadySent || first !== undefined;
    // 방금 보낸 주문과 같은 것이 목록에 남아 있는 경우 (두 번 붙여넣은 것)
    if (alreadySent) problems.push("방금 보낸 주문이에요.");
    if (first !== undefined) {
      problems.push(`전달 문자 ${first}번과 같은 주문이에요.`);
    }

    if (noUnit) problems.push("주소에 “호”를 입력해 주세요.");

    // 중복인 줄 모르고 넣었던 주문이 나중에 중복이 되면 다시 확인받아요.
    const included = accepted
      ? (!duplicate || accepted.duplicate) &&
        (!noUnit || Boolean(accepted.unit))
      : problems.length === 0;
    if (!included) {
      const sentOnly = alreadySent && !asIs && !noUnit && first === undefined;
      return {
        order,
        problems,
        asIs,
        duplicate,
        noUnit,
        sentOnly,
        number: null,
      };
    }

    count += 1;
    if (key && first === undefined) seen.set(key, count);
    return {
      order,
      problems,
      asIs,
      duplicate,
      noUnit,
      sentOnly: false,
      number: count,
    };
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

// 접은 카드에 붙이는 짧은 지역 이름. 특별시·광역시는 "대전"처럼, 그 밖은 시·군만 보여요.
export function cityOf(address: string) {
  const words = address.split(" ");
  // "광주시"는 경기도의 시일 수도 있지만, 앞에 "경기" 없이 적으면 광역시로 봐요.
  const metro = /^(서울|부산|대구|인천|광주|대전|울산|세종)(특별|광역|시$|$)/;
  if (metro.test(words[0])) return words[0].slice(0, 2);
  return words.find((word) => /[시군]$/.test(word)) ?? words[0];
}
