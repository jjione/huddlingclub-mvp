"use client";

/* eslint-disable @next/next/no-img-element */

import { useEffect, useRef } from "react";
import { playDemos } from "./motion";

// Decorative examples only. No customer data, clipboard, messaging or form controls.
const orders = [
  {
    name: "나보라",
    phone: "010-0000-0001",
    area: "구름시",
    street: "보랏빛길 10",
    kg: 2,
  },
  {
    name: "유새봄",
    phone: "010-0000-0002",
    area: "열매시",
    street: "한알로 22",
    kg: 1,
  },
  {
    name: "한가을",
    phone: "010-0000-0003",
    area: "이슬시",
    street: "달빛길 7",
    kg: 2,
  },
];

function Pic({
  file,
  w = 22,
  h = w,
}: {
  file: string;
  w?: number;
  h?: number;
}) {
  return <img alt="" src={"/welcome/" + file + ".svg"} width={w} height={h} />;
}
function Tap({ at }: { at: number }) {
  return <i className="bm-touch" data-cue={at} data-effect="tap" />;
}
function Top({
  history = false,
  local = false,
}: {
  history?: boolean;
  local?: boolean;
}) {
  return (
    <>
      {!history && (
        <div className="bm-row bm-brand">
          <Pic file="wordmark" w={90} h={21} />
          <Pic file="help" />
        </div>
      )}
      <div className="bm-row bm-title">
        {history ? (
          <>
            <b>
              <Pic file="chevron-left" />
              주문 기록
            </b>
            <span>
              내려받기 <Pic file="download" w={17} />
            </span>
          </>
        ) : local ? (
          <b>로컬 매장</b>
        ) : (
          <>
            <b>주문 붙여넣기</b>
            <span>
              주문 기록 <Pic file="chevron-right" w={17} />
            </span>
          </>
        )}
      </div>
    </>
  );
}
function DateLine() {
  return (
    <div className="bm-date">
      <Pic file="chevron-left" />
      6월 18일 (목)
      <Pic file="calendar" w={20} />
      <Pic file="chevron-right" />
    </div>
  );
}
function Bar() {
  return (
    <div className="bm-status">
      <b>9:41</b>
      <i />
      <svg width="69" height="15" viewBox="0 0 69 15" fill="currentColor">
        <path d="M1 13V9h3v4zm5 0V7h3v6zm5 0V4h3v9zm5 0V1h3v12zM23 5q8-8 17 0l-2 2q-6-6-13 0zm3 3q6-5 11 0l-2 2q-3-3-7 0zm3 3q3-2 5 0l-2.5 3z" />
        <rect
          x="44"
          y="2"
          width="22"
          height="11"
          rx="3"
          fill="none"
          stroke="currentColor"
        />
        <rect x="46" y="4" width="18" height="7" rx="1.5" />
        <path d="M67 6h1.5v3H67z" />
      </svg>
    </div>
  );
}

function Paste() {
  return (
    <>
      <Top />
      <div className="bm-stage" data-transition="screen" data-cue="0,3600">
        <div className="bm-peek-slot" data-cue="1300" data-effect="collapse">
          <div className="bm-peek" data-cue="1300" data-effect="hide">
            <Pic file="order-paste" w={54} />
          </div>
        </div>
        <div className="bm-input">
          <div data-cue="0,1240" className="bm-placeholder">
            주문 문자를 여기에 붙여넣으세요.
          </div>
          <Tap at={1000} />
          <div data-cue="1300,3600" data-effect="fade" className="bm-raw">
            <p>
              2kg 부탁해요! 나보라
              <br />
              구름시 보랏빛길 10
              <br />
              010-0000-0001
            </p>
            <p>
              유새봄 010-0000-0002
              <br />
              열매시 한알로 22로 보내 주세요
            </p>
          </div>
        </div>
        <div className="bm-add">
          <div className="bm-button bm-soft" data-cue="0,1300">
            주문 추가
          </div>
          <div className="bm-button" data-cue="1300,3600" data-effect="fade">
            주문 추가
            <Tap at={3300} />
          </div>
        </div>
        <div className="bm-search">
          <Pic file="search" w={19} />
          지난 주문 검색
        </div>
      </div>
      <div
        className="bm-stage"
        data-transition="screen"
        data-cue="3600"
        data-rest=""
      >
        <div className="bm-button bm-soft">＋ 주문 추가하기</div>
        <div className="bm-row bm-meta">
          <span>
            <i className="bm-tick" />
            전체 선택
          </span>
          모두 삭제
        </div>
        {orders.slice(0, 2).map((o, i) => (
          <div
            key={o.name}
            className={"bm-card bm-order" + (i ? " bm-review" : "")}
            data-transition="card"
            data-cue={i ? 4200 : 3750}
            data-rest=""
          >
            {!!i && (
              <div className="bm-notice">
                <Pic file="face-tilt" w={32} />
                <strong>확인 필요</strong>무게를 입력해 주세요.
              </div>
            )}
            <div className="bm-row">
              <span>
                {!i && <i className="bm-tick" />}
                <b>{o.name}</b>
                {!i && "2kg"}
              </span>
              {!i && <Pic file="copy" w={19} />}
            </div>
            <p>
              {o.phone}
              <br />
              {o.area} {o.street}
            </p>
            <div className="bm-tools">
              수정 <Pic file="trash" w={17} />
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

function Shipping() {
  return (
    <>
      <div className="bm-page" data-transition="screen" data-cue="0,1300">
        <Top />
        <div className="bm-row bm-meta">
          <span>
            <i className="bm-tick" />
            전체 선택
          </span>
          모두 삭제
        </div>
        {orders.map((o) => (
          <div className="bm-card bm-to-send" key={o.name}>
            <div className="bm-row">
              <span>
                <i className="bm-tick" />
                <b>{o.name}</b>
                {o.kg}kg
              </span>
              <Pic file="copy" w={19} />
            </div>
            <p>
              {o.phone} · {o.area} {o.street}
            </p>
          </div>
        ))}
        <div className="bm-button">
          3건 보내기
          <Tap at={1000} />
        </div>
      </div>
      <div
        className="bm-page bm-confirm"
        data-transition="screen"
        data-cue="1300,4950"
      >
        <div className="bm-card">
          <Pic file="message-check" w={82} h={76} />
          <b>기사님께 문자를 보내셨나요?</b>
          <p>3건 · 나보라 외 2명</p>
          <div className="bm-price">블루베리 1kg 가격 (택배비 제외)</div>
          <div className="bm-field">15,000원</div>
          <div className="bm-row">
            <div className="bm-button bm-soft">아직이요</div>
            <div className="bm-button">
              보냈어요
              <Tap at={4650} />
            </div>
          </div>
        </div>
      </div>
      <div
        className="bm-page bm-success"
        data-transition="screen"
        data-cue="4950,6250"
        data-effect="fade"
      >
        <div className="bm-box">
          <Pic file="box-back" w={132} h={118} />
          <div data-cue="5180,6250">
            <Pic file="box-berries" w={132} h={118} />
          </div>
          <Pic file="box-front" w={132} h={118} />
          <div data-cue="5550,6250" data-effect="pop">
            <Pic file="box-seal" w={132} h={118} />
          </div>
        </div>
        <b>총 3건을 보냈어요</b>
      </div>
      <div
        className="bm-page"
        data-transition="screen"
        data-cue="6250"
        data-rest=""
      >
        <Top history />
        <div className="bm-card bm-row bm-month">
          <div>
            2026년 6월 택배
            <div>
              <b>3</b>건<i />
              <b>5</b>kg
            </div>
          </div>
          <Pic file="parcel-peek" w={84} h={73} />
        </div>
        <DateLine />
        <div className="bm-row bm-meta">
          <span>
            <i className="bm-tick" />
            전체 선택
          </span>
          선택 복사
        </div>
        {orders.map((o) => (
          <div className="bm-row bm-card bm-record" key={o.name}>
            <span>
              <i className="bm-tick" />
              <b>{o.name}</b>
              {o.area}
            </span>
            <span>
              {o.kg}kg <i>⌄</i>
            </span>
          </div>
        ))}
      </div>
    </>
  );
}

function Delivery() {
  return (
    <>
      <Top local />
      <DateLine />
      <div className="bm-card bm-harvest">
        <div className="bm-row">
          <div>
            수확 <b>17.5kg</b> 중 <small>수정</small>
            <div className="bm-left">
              <span data-cue="0,1300">
                <b>11</b>kg 남음
              </span>
              <span data-cue="1300" data-rest="">
                <b>10.5</b>kg 남음
              </span>
            </div>
          </div>
          <Pic file="stage-3" w={104} h={72} />
        </div>
        <div className="bm-meter">
          <i data-cue="1300" data-rest="" />
        </div>
        <div className="bm-columns">
          <span>
            택배 <b>5kg</b>
          </span>
          <span>
            로컬 <b data-cue="0,1300">1.5kg</b>
            <b data-cue="1300" data-rest="">
              2kg
            </b>
          </span>
          <span>
            기타 <b>0kg</b>
          </span>
        </div>
      </div>
      <div className="bm-card bm-store">
        <div className="bm-row">
          <span>
            <Pic file="store-door" w={30} />
            <b>구름 매장</b>
          </span>
          <span>
            <span data-cue="0,1300">45,000원</span>
            <span data-cue="1300" data-rest="">
              60,000원
            </span>
          </span>
        </div>
        <div className="bm-row">
          500g{" "}
          <div className="bm-counter">
            <i>−</i>
            <span>
              <b data-cue="0,1300">3팩</b>
              <b data-cue="1300" data-rest="">
                4팩
              </b>
            </span>
            <i>
              ＋<Tap at={1000} />
            </i>
          </div>
        </div>
      </div>
      <div className="bm-row bm-card bm-return">
        <span>
          <Pic file="return" w={24} />
          회수·할인
        </span>
        <Pic file="chevron-right" w={20} />
        <Tap at={3300} />
      </div>
      <div
        className="bm-overlay"
        data-transition="screen"
        data-cue="3600"
        data-effect="fade"
        data-rest=""
      />
      <div
        className="bm-card bm-dialog"
        data-transition="screen"
        data-cue="3600"
        data-rest=""
      >
        <div className="bm-row">
          <b>구름 매장</b>
          <span>×</span>
        </div>
        <div className="bm-tabs">
          <strong>회수</strong>
          <span>할인</span>
        </div>
        <div className="bm-tabs bm-pack">
          <span>300g</span>
          <strong>500g</strong>
        </div>
        <div className="bm-row">
          한 팩 가격
          <span>
            15,000원 <small>수정</small>
          </span>
        </div>
        <div className="bm-row">
          팩 수
          <div className="bm-counter">
            <i>−</i>
            <b>1팩</b>
            <i>＋</i>
          </div>
        </div>
        <div className="bm-button">
          회수 기록하기
          <Tap at={5250} />
        </div>
        <div className="bm-toast" data-cue="5550" data-rest="">
          회수 1팩을 기록했어요.
        </div>
      </div>
    </>
  );
}

export function Demo({ index }: { index: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (
      ref.current &&
      "IntersectionObserver" in window &&
      "animate" in Element.prototype
    )
      return playDemos(ref.current);
  }, []);
  return (
    <div className="bm-illustration" ref={ref} aria-hidden="true">
      <div className="bm-frame" data-demo-ms={[8050, 9250, 8600][index]}>
        <div className="bm-device">
          <Bar />
          <div className="bm-screen">
            {
              [<Paste key="p" />, <Shipping key="s" />, <Delivery key="d" />][
                index
              ]
            }
          </div>
        </div>
      </div>
    </div>
  );
}
