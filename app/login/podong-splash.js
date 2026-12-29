// Mount in an empty slot above the app's real login controls.
const template = `
<style>
  :host {
    --berry: #6251B9;
    --paper: #F6F4FC;
    --ink: #342D50;
    --lift: cubic-bezier(.55,0,.16,1);
    --handoff: 2180ms;
    --travel: 700ms;
  }
  .brand {
    display: block;
    overflow: visible;
    color: #5544A8;
    margin-inline: auto;
    width: clamp(80px, 13vh, 108px);
    height: auto;
  }
  .intro {
    position: absolute;
    inset: 0;
    background: var(--berry);
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }
  .intro .brand {
    color: #FFFCF5;
    position: absolute;
    inset: 0;
    margin: auto;
    width: clamp(136px, min(40vw, 20vh), 178px);
    transform: translateY(-4vh);
  }
  .intro .left { color: #B9AFF6 }
  .intro .right { color: #DED8FF }
  .intro .front { color: #A093E7 }
  .intro .leaf { color: #A4D9B6 }
  .left { color: #B2ABE4 }
  .right { color: #D5D0F4 }
  .front { color: #A399D8 }
  .leaf { color: #87B79D }

  /* Both marks travel along the same path as the purple edge passes over them. */
  .running .intro {
    animation: uncover var(--travel) var(--lift) var(--handoff) both;
  }
  .running .brand {
    animation: lift var(--travel) var(--lift) var(--handoff) both;
  }
  @keyframes lift {
    from { transform: translate(var(--from-x, 0px), var(--from-y)) scale(var(--from-scale)) }
    to   { transform: translate(var(--to-x, 0px), var(--to-y)) scale(var(--to-scale)) }
  }
  @keyframes uncover {
    from { clip-path: ellipse(120% 145% at 50% -20%) }
    to   { clip-path: ellipse(64% 19% at 50% -20%) }
  }
  /* The fruit leans in, compresses on contact, then recovers its shape. */
  .running .intro .fruit {
    transform-box: fill-box;
    transform-origin: 50% 65%;
    animation: nestle 1370ms both;
  }
  .intro .left {
    --x: -29px; --y: 3px; --lean: -10deg; --sway: 6deg;
    --press: 1.9px; --rise: -4px;
  }
  .running .intro .right {
    --x: 29px; --y: -4px; --lean: 13deg; --sway: -7deg;
    --press: -1.8px; --rise: -6px;
    animation-delay: 95ms;
  }
  .running .intro .front {
    --x: -2px; --y: 21px; --lean: -12deg; --sway: 4deg;
    --press: 0px; --rise: -2px;
    animation-delay: 170ms;
    animation-duration: 1250ms;
  }
  @keyframes nestle {
    0% {
      transform: translate(var(--x), var(--y)) rotate(var(--lean));
      animation-timing-function: cubic-bezier(.33,0,.45,1);
    }
    22% {
      transform: translate(var(--x), calc(var(--y) + 2px)) rotate(var(--lean)) scale(1.105,.885);
      animation-timing-function: cubic-bezier(.6,0,.28,1);
    }
    65% {
      transform: translate(var(--press),var(--rise)) rotate(var(--sway)) scale(.92,1.085);
      animation-timing-function: ease-in-out;
    }
    79% {
      transform: translate(0,1.4px) rotate(-1deg) scale(1.065,.936);
      animation-timing-function: ease-in-out;
    }
    91% { transform: translateY(-.45px) scale(.986,1.016); animation-timing-function: ease-in-out }
    100% { transform: none }
  }
  .running .intro .leaf {
    transform-origin: 49px 36px;
    animation: sprout 750ms 790ms both;
  }
  @keyframes sprout {
    0% { transform: rotate(36deg) scale(0); animation-timing-function: cubic-bezier(.22,.74,.24,1) }
    55% { transform: rotate(-9deg) scale(1.04); animation-timing-function: ease-in-out }
    80% { transform: rotate(3deg) scale(.99); animation-timing-function: ease-in-out }
    100% { transform: none }
  }
  .running .intro .letter {
    transform-box: fill-box;
    transform-origin: center bottom;
    animation: imprint 560ms 1040ms both;
  }
  .running .intro .dong { animation-delay: 1140ms }
  @keyframes imprint {
    0% { opacity: 0; transform: translateY(9px) scale(.88,.72); animation-timing-function: cubic-bezier(.22,.75,.31,1) }
    54% { opacity: 1; transform: translateY(-.6px) scale(.985,1.045); animation-timing-function: ease-in-out }
    78% { transform: scale(1.015,.98); animation-timing-function: ease-in-out }
    100% { opacity: 1; transform: none }
  }
  .eyes { transform-box: fill-box; transform-origin: center }
  .running .intro .front .eyes { animation: blink 3s 1600ms both }
  .login.ready .eyes { animation: blink 3s calc(2s + var(--delay)) infinite }
  @keyframes blink {
    0%,5%,100% { transform: scaleY(1) }
    2%,3% { transform: scaleY(.14) scaleX(1.06) }
  }
  @media (prefers-reduced-motion: reduce) {
    *, .running * { animation: none !important; transition: none !important }
  }

  :host { display:block }
  dialog {
    position:fixed;
    inset:0;
    width:100%;
    height:100%;
    max-width:none;
    max-height:none;
    padding:0;
    border:0;
    overflow:hidden;
    margin:0;
    background:transparent;
  }
  dialog::backdrop { background:transparent }
  .intro:focus { outline:none }
  .intro.keyboard:focus-visible { outline:2px solid #FFFCF580; outline-offset:-4px }
  .intro { width:100%; height:100%; border:0; padding:0; display:block }
</style>
<div class="login">
    <svg xmlns="http://www.w3.org/2000/svg" class="brand" viewBox="0 0 100 155" role="img" aria-label="포동">

      <path class="leaf" fill="currentColor" d="M48 38C48.5 21 62 9.3 81 8.8C84.7 8.6 88.1 8.9 90.2 9.7C88.6 26.9 73.6 38.1 48 38Z"/>
      <g class="fruit left" style="--delay:0ms">
        <g transform="translate(29 52) rotate(-12) scale(.92593) translate(-32 -32)">
          <path fill="currentColor" d="M34.9 5.1 C42.1 5 49.1 7.9 53.1 13.6 C56.5 18.4 58.4 26 58.7 32.9 C59.1 40.2 56.3 46.7 51.2 51.5 C45.8 56.6 39.6 59.5 31.6 59.1 C23.2 58.7 15.3 56.5 10.6 50.4 C6.5 45 4.5 38.5 5.6 31.1 C6.7 23.8 10.3 17.4 15.9 12.5 C21.1 8 28 5.2 34.9 5.1Z"/>
          <g transform="translate(28.2 25.8) scale(1.09) rotate(-4) translate(-32 -32)">
            <g class="eyes"><g  fill="#3B3359">
          <ellipse cx="24" cy="28.6" rx="1.67" ry="1.82"/>
          <ellipse cx="39.8" cy="28.3" rx="1.67" ry="1.82"/>
        </g></g>
            <path  d="M26.8 34.2C28.3 37.3 33.6 39.1 37.1 33.9" stroke="#3B3359" stroke-width="2" stroke-linecap="round" fill="none"/>
          </g>
        </g>
      </g>
      <g class="fruit right" style="--delay:65ms">
        <g transform="translate(70.5 52.5) rotate(11) scale(.92593) translate(-32 -32)">
          <path fill="currentColor" d="M34.9 5.1 C42.1 5 49.1 7.9 53.1 13.6 C56.5 18.4 58.4 26 58.7 32.9 C59.1 40.2 56.3 46.7 51.2 51.5 C45.8 56.6 39.6 59.5 31.6 59.1 C23.2 58.7 15.3 56.5 10.6 50.4 C6.5 45 4.5 38.5 5.6 31.1 C6.7 23.8 10.3 17.4 15.9 12.5 C21.1 8 28 5.2 34.9 5.1Z"/>
          <g transform="translate(36.6 25.3) scale(1.09) rotate(-4) translate(-32 -32)">
            <g class="eyes"><g  fill="#3B3359">
          <ellipse cx="24" cy="28.6" rx="1.67" ry="1.82"/>
          <ellipse cx="39.8" cy="28.3" rx="1.67" ry="1.82"/>
        </g></g>
            <path  d="M26.8 34.2C28.3 37.3 33.6 39.1 37.1 33.9" stroke="#3B3359" stroke-width="2" stroke-linecap="round" fill="none"/>
          </g>
        </g>
      </g>
      <g class="fruit front" style="--delay:130ms">
        <g transform="translate(49.6 73.3) rotate(16) scale(.83333) translate(-32 -32)">
          <path fill="currentColor" d="M34.9 5.1 C42.1 5 49.1 7.9 53.1 13.6 C56.5 18.4 58.4 26 58.7 32.9 C59.1 40.2 56.3 46.7 51.2 51.5 C45.8 56.6 39.6 59.5 31.6 59.1 C23.2 58.7 15.3 56.5 10.6 50.4 C6.5 45 4.5 38.5 5.6 31.1 C6.7 23.8 10.3 17.4 15.9 12.5 C21.1 8 28 5.2 34.9 5.1Z"/>
          <g transform="translate(36 35) scale(1.04) rotate(-4) translate(-32 -32)">
            <g class="eyes"><g  fill="#3B3359">
          <ellipse cx="24" cy="28.6" rx="1.67" ry="1.82"/>
          <ellipse cx="39.8" cy="28.3" rx="1.67" ry="1.82"/>
        </g></g>
            <path  d="M26.8 34.2C28.3 37.3 33.6 39.1 37.1 33.9" stroke="#3B3359" stroke-width="2" stroke-linecap="round" fill="none"/>
          </g>
        </g>
      </g>
      <g transform="translate(7 108) scale(.665)" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="11.7">
        <g class="letter po">
          <g transform="rotate(-2 30 32)">
            <path d="M10 9 Q29 8 52 9 M19 10 L20 30 M43 10 L42 30 M10 31 Q30 32 52 31"/>
            <path d="M31 45 L31 56 M6.5 57 Q30 58 56 57"/>
          </g>
        </g>
        <g class="letter dong">
          <g transform="rotate(1.5 98 33)">
            <path d="M118 4 Q99 3.2 78 4.4 L78 18 Q95 19 118 18 M98 20 L98 31 M73 32 Q97 31.5 123 32" stroke-width="10.2"/>
            <path d="M115 55 C115 61.4 107.4 65 97.8 65 C87.5 65 80.5 61.7 80.5 55.3 C80.5 49.3 88 45.6 98.5 45.6 C108 45.6 115 49.1 115 55Z" stroke-width="10.5"/>
          </g>
        </g>
      </g>
    </svg>
</div>
`;

/**
 * Returns a cleanup function. Pass play:false for a static entrance.
 * controls is an optional wrapper around the PIN form, excluding the logo.
 * onDone runs when the login screen is usable again (포동 앱에서 더함).
 */
export function mountPodongSplash(slot, { play = true, controls, onDone } = {}) {
  const host = document.createElement('div');
  const root = host.attachShadow({mode: 'open'});
  root.innerHTML = template;
  slot.append(host);
  const login = root.querySelector('.login');
  const target = login.querySelector('.brand');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const dialog = document.createElement('dialog');
  dialog.setAttribute('aria-label', '포동 시작 화면');
  const intro = document.createElement('button');
  intro.type = 'button';
  intro.className = 'intro';
  intro.setAttribute('aria-label', '건너뛰기');
  const mark = target.cloneNode(true);
  intro.append(mark);
  dialog.append(intro);
  login.append(dialog);

  const events = new AbortController();
  const options = { signal: events.signal };
  let timer;
  let reveal;
  function finish() {
    events.abort();
    clearTimeout(timer);
    reveal?.cancel();
    if (dialog.open) dialog.close();
    dialog.remove();
    login.className = 'login ready';
    onDone?.();
  }
  function dispose() {
    finish();
    host.remove();
  }
  if (!play || !dialog.showModal || !target.getBoundingClientRect().width) {
    finish();
    return dispose;
  }

  dialog.showModal();
  dialog.addEventListener('keydown', event => {
    if (event.key === 'Tab') intro.classList.add('keyboard');
  }, options);
  intro.addEventListener('click', finish, options);
  dialog.addEventListener('cancel', finish, options);
  dialog.addEventListener('close', finish, options);
  reduced.addEventListener('change', finish, options);
  window.addEventListener('resize', finish, options);
  window.addEventListener('pagehide', finish, options);
  if (reduced.matches) {
    timer = setTimeout(finish, 500);
    return dispose;
  }

  // Align the two versions across the moving purple edge.
  const end = target.getBoundingClientRect();
  const start = mark.getBoundingClientRect();
  const dx = end.left + end.width / 2 - start.left - start.width / 2;
  const dy = end.top + end.height / 2 - start.top - start.height / 2;
  const ratio = end.width / start.width;
  mark.style.setProperty('--from-y', '-4vh');
  mark.style.setProperty('--from-scale', 1);
  mark.style.setProperty('--to-x', dx + 'px');
  mark.style.setProperty('--to-y', 'calc(' + dy + 'px - 4vh)');
  mark.style.setProperty('--to-scale', ratio);
  target.style.setProperty('--from-x', -dx + 'px');
  target.style.setProperty('--from-y', -dy + 'px');
  target.style.setProperty('--from-scale', 1 / ratio);
  target.style.setProperty('--to-y', '0px');
  target.style.setProperty('--to-scale', 1);
  timer = setTimeout(finish, 3200);
  intro.addEventListener('animationend', event => {
    if (event.animationName === 'uncover') finish();
  }, options);
  login.classList.add('running');
  reveal = controls?.animate?.(
    [{opacity: 0, transform: 'translateY(18px)'}, {opacity: 1, transform: 'translateY(0)'}],
    {delay: 2580, duration: 290, easing: 'ease-out', fill: 'backwards'}
  );
  return dispose;
}
