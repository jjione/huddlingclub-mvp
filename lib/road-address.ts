// 우편번호 찾기 규칙 (D8).
// 도로명과 건물번호가 똑같은 결과만 인정하고, 추측해서 고르지 않아요.

export type RoadAddress = {
  // 검색 API에 보낼 말. 시·군·구, 도로명, 건물번호만 담아요.
  keyword: string;
  road: string;
  main: number;
  sub: number;
  underground: boolean;
  regions: string[];
};

// 검색 API가 돌려주는 값 가운데 쓰는 것
export type JusoItem = {
  zipNo: string;
  rn: string;
  buldMnnm: string | number;
  buldSlno: string | number;
  udrtYn: string;
  siNm: string;
  sggNm: string;
  emdNm: string;
  // 공동주택이면 "1"
  bdKdcd?: string;
};

export type PostcodeResult =
  | { status: "found"; postcode: string; apartment: boolean }
  | { status: "none" }
  | { status: "multiple"; apartment: boolean };

const PROVINCE =
  /^(?:서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|제주|충북|충남|전북|전남|경북|경남|충청[남북]|전라[남북]|경상[남북])(?:특별시|광역시|특별자치시|특별자치도|시|도)?$/;

// "…로 12", "…길 3-4", "…로 지하 5"
const ROAD =
  /(?:^|\s)([가-힣A-Za-z\d·.]+(?:로|길))\s*(지하\s*)?(\d+)(?:\s*-\s*(\d+))?(?:번지)?(?![\d가-힣-])/;

// 읽을 수 없으면 null이에요. 그때는 아무것도 보내지 않아요.
export function readRoadAddress(address: string): RoadAddress | null {
  const text = address
    .replace(/\([^)]*\)/g, " ")
    .replace(/[,%=<>[\]]/g, " ")
    // "세종대로 14길"처럼 띄어 쓴 도로명은 붙여요.
    .replace(/로\s+(\d+[가-힣]?(?:번)?길)/g, "로$1");

  const found = text.match(ROAD);
  if (!found) return null;
  const [, road, underground, main, sub] = found;

  const regions = text
    .slice(0, found.index)
    .split(/\s+/)
    .filter(
      (token) => PROVINCE.test(token) || /^[가-힣]{1,6}(?:시|군|구|읍|면)$/.test(token),
    );
  const number = `${underground ? "지하 " : ""}${main}${sub ? `-${sub}` : ""}`;

  return {
    keyword: [...regions, road, number].join(" "),
    road,
    main: Number(main),
    sub: Number(sub ?? 0),
    underground: Boolean(underground),
    regions,
  };
}

// "충청남도"와 "충남", "서울특별시"와 "서울"을 같게 봐요.
function shortProvince(name: string) {
  return name
    .replace(/^(충청|전라|경상)([남북])도?/, (_, a, b) => a[0] + b)
    .replace(/(?:특별시|광역시|특별자치시|특별자치도|시|도)$/, "");
}

// 적힌 시·군·구가 결과와 다르면 다른 동네의 주소예요.
function sameRegion(regions: string[], item: JusoItem) {
  const parts = [item.siNm, ...item.sggNm.split(" "), item.emdNm];
  return regions.every(
    (region) =>
      parts.includes(region) ||
      (PROVINCE.test(region) &&
        shortProvince(item.siNm).includes(shortProvince(region))),
  );
}

export function pickPostcode(
  wanted: RoadAddress,
  total: number,
  items: JusoItem[],
): PostcodeResult {
  const matched = items.filter(
    (item) =>
      item.rn.replace(/\s/g, "") === wanted.road &&
      Number(item.buldMnnm) === wanted.main &&
      Number(item.buldSlno) === wanted.sub &&
      (item.udrtYn === "1") === wanted.underground &&
      sameRegion(wanted.regions, item),
  );
  // 같은 주소가 모두 공동주택일 때만 공동주택으로 봐요.
  const apartment =
    matched.length > 0 && matched.every((item) => item.bdKdcd === "1");

  // 결과를 다 보지 못했으면 하나라고 말할 수 없어요.
  if (total > items.length) return { status: "multiple", apartment };

  const postcodes = new Set(matched.map((item) => item.zipNo));
  if (postcodes.size === 0) return { status: "none" };
  if (postcodes.size > 1) return { status: "multiple", apartment };
  return { status: "found", postcode: [...postcodes][0], apartment };
}
