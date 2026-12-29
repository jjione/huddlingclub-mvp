// 블루베리 그림. 꾸미기용이라 화면을 읽어 주는 기능에는 알리지 않아요.

// 기다리는 동안 글 옆에서 차례로 통통 뛰는 블루베리 3개. 색은 글자색을 따라요.
export function Berries() {
  return (
    <svg
      viewBox="0 0 34 16"
      aria-hidden="true"
      className="berries ml-1 inline-block h-[1em] w-[2.1em] overflow-visible align-middle"
    >
      {[5, 17, 29].map((x) => (
        <circle key={x} cx={x} cy="9" r="4.5" fill="currentColor" />
      ))}
    </svg>
  );
}

// 빈 화면에 올리는 작은 블루베리 한 송이
export function BerryArt() {
  return (
    <svg
      viewBox="0 0 72 56"
      aria-hidden="true"
      className="mx-auto mb-2 block h-14 w-[4.5rem]"
    >
      <path d="M38 16c3-11 14-14 24-11-2 10-12 15-24 11Z" fill="#5b9c7c" />
      <circle cx="24" cy="32" r="15" fill="#6554c0" />
      <circle cx="48" cy="31" r="14" fill="#8b7dd4" />
      <circle cx="36" cy="42" r="13" fill="#43349b" />
      {/* 블루베리 꼭지 */}
      {[
        [21, 27],
        [50, 27],
        [36, 41],
      ].map(([x, y]) => (
        <path
          key={x}
          d={`M${x} ${y - 4}l1.4 2.8 3.1.4-2.2 2.2.5 3.1-2.8-1.5-2.8 1.5.5-3.1-2.2-2.2 3.1-.4Z`}
          fill="#f0edff"
        />
      ))}
    </svg>
  );
}
