// 웃는 블루베리 그림 (public/blueberry). 꾸미기용이라 화면을 읽어 주는 기능에는 알리지 않아요.
/* eslint-disable @next/next/no-img-element */

// 기다리는 동안 글 옆에서 차례로 뛰는 블루베리 세 알. 글자 크기에 맞춰 커져요.
export function Berries() {
  return (
    <picture className="ml-1.5 inline-block align-middle">
      {/* 움직임 줄이기를 켠 휴대폰에는 멈춘 그림을 보여 줘요. */}
      <source
        media="(prefers-reduced-motion: reduce)"
        srcSet="/blueberry/loading-still.svg"
      />
      <img
        src="/blueberry/loading.svg"
        alt=""
        width={54}
        height={26}
        className="h-[1.6em] w-auto max-w-none"
      />
    </picture>
  );
}

// 빈 화면에 올리는 블루베리 한 송이
export function BerryArt() {
  return (
    <img
      src="/blueberry/cluster.svg"
      alt=""
      width={76}
      height={76}
      className="mx-auto mb-2 block"
    />
  );
}
