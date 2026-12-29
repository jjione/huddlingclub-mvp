// 웃는 블루베리 그림 (public/blueberry). 꾸미기용이라 화면을 읽어 주는 기능에는 알리지 않아요.
/* eslint-disable @next/next/no-img-element */
import { LOGIN_ART, MESSAGE_ART } from "@/lib/blueberry-inline";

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
      width={84}
      height={84}
      className="berry-appear mx-auto mb-2 block"
    />
  );
}

// 작은 표정과 장면 그림. 크기와 움직임은 쓰는 곳에서 정해요.
export function Art({
  name,
  width,
  height,
  className = "",
}: {
  name: string;
  width: number;
  height: number;
  className?: string;
}) {
  return (
    <img
      src={`/blueberry/${name}.svg`}
      alt=""
      width={width}
      height={height}
      className={`shrink-0 ${className}`}
    />
  );
}

// 로그인 위의 세 알. 3초마다 눈을 깜빡여요.
export function LoginArt() {
  return (
    <div
      aria-hidden="true"
      className="login-art mx-auto size-[100px]"
      dangerouslySetInnerHTML={{ __html: LOGIN_ART }}
    />
  );
}

// "보내셨나요?" 위의 편지. 블루베리가 빼꼼 올라와요.
export function MessageArt() {
  return (
    <div
      aria-hidden="true"
      className="message-art mx-auto w-[96px] overflow-hidden"
      dangerouslySetInnerHTML={{ __html: MESSAGE_ART }}
    />
  );
}

// "기록이 없어요" 화면의 시무룩한 달력
export function DiaryArt() {
  return (
    <Art
      name="diary-empty"
      width={96}
      height={96}
      className="mx-auto mb-2 block"
    />
  );
}
