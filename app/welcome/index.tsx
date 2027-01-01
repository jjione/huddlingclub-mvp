/* eslint-disable @next/next/no-img-element */
import { Berries } from "./berries";
import { Demo } from "./scenes";
import "./welcome.css";

const steps = [
  {
    label: "주문 문자가 왔을 때",
    title: "뒤죽박죽 문자도 깔끔하게",
    first: "받은 문자를 그대로 붙여넣으세요.",
    second: "이름·주소·연락처·무게를 정리하고 빠진 내용을 알려줘요.",
  },
  {
    label: "택배를 보낼 때",
    title: "여러 건의 주문을 문자 하나로",
    first: "기사님께 보낼 문자를 한 번에 정리해요.",
    second: "직접 보낸 뒤 ‘보냈어요’⁠를 누르면 날짜별로 기록돼요.",
  },
  {
    label: "매장에 가져다줄 때",
    title: "납품부터 회수까지 간편하게",
    first: "매장에 가져다 놓은 팩 수를 적으세요.",
    second: "회수한 팩과 할인 금액도 정산에 반영돼요.",
  },
];

function Start({ hintId }: { hintId?: string }) {
  return (
    <a className="bw-start" href="/login" aria-describedby={hintId}>
      시작하기
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4 12h15m-6-6 6 6-6 6" />
      </svg>
    </a>
  );
}

function Brand({ decorative = false }) {
  return (
    <img
      className="bw-logo"
      src="/welcome/wordmark.svg"
      width="90"
      height="21"
      alt={decorative ? "" : "바스켓"}
    />
  );
}

export function Welcome() {
  return (
    <main className="basket-welcome" lang="ko">
      <section className="bw-intro">
        <div className="bw-wrap">
          <header>
            <Brand />
          </header>
          <div className="bw-copy">
            <p className="bw-audience">문자로 직접 주문받는 가족 농장을 위해</p>
            <h1>
              농장의 하루를
              <br />
              <span>
                한 바구니에
                <svg
                  aria-hidden="true"
                  viewBox="0 0 300 18"
                  preserveAspectRatio="none"
                >
                  <path
                    d="M3 12Q132 -8 293 7Q301 8 296 12Q294 14 287 13Q158 5 7 17Q-2 17 3 12"
                    fill="#D5D0F4"
                  />
                </svg>
              </span>
            </h1>
            <p className="bw-summary">
              주문 문자를 정리하고, 택배 발송부터 <br />
              매장 납품까지 한곳에서 기록해요.
            </p>
            <Start />
          </div>
          <Berries />
        </div>
      </section>
      {steps.map((item, i) => (
        <section className="bw-step" key={item.label}>
          <div className="bw-wrap">
            <div className="bw-info">
              <p className="bw-label">
                <span aria-hidden="true">0{i + 1}</span>
                {item.label}
              </p>
              <h2>{item.title}</h2>
              <p className="bw-description">
                <span>{item.first}</span>
                <span>{item.second}</span>
              </p>
            </div>
            <Demo index={i} />
          </div>
        </section>
      ))}
      <footer>
        <Berries footer />
        <p>
          이제 농장 기록도 <br />
          한곳에 모아보세요.
        </p>
        <Start hintId="bw-login-hint" />
        <small id="bw-login-hint">가족에게 받은 비밀번호로 로그인해요.</small>
        <Brand decorative />
      </footer>
    </main>
  );
}

export default Welcome;
