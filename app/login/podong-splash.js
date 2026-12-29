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
    color: #211B45;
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
  .intro .brand { overflow: visible }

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
  /* The mark pops in, settles, then the name rises under it. */
  .running .intro .mark {
    transform-box: fill-box;
    transform-origin: 50% 80%;
    animation: pop 900ms both;
  }
  @keyframes pop {
    0% { opacity: 0; transform: translateY(14px) scale(.6); animation-timing-function: cubic-bezier(.22,.75,.31,1) }
    55% { opacity: 1; transform: translateY(-3px) scale(.95,1.07); animation-timing-function: ease-in-out }
    78% { transform: scale(1.05,.95); animation-timing-function: ease-in-out }
    100% { opacity: 1; transform: none }
  }
  .running .intro .word {
    transform-box: fill-box;
    transform-origin: center bottom;
    animation: imprint 560ms 800ms both;
  }
  @keyframes imprint {
    0% { opacity: 0; transform: translateY(9px) scale(.88,.72); animation-timing-function: cubic-bezier(.22,.75,.31,1) }
    54% { opacity: 1; transform: translateY(-.6px) scale(.985,1.045); animation-timing-function: ease-in-out }
    78% { transform: scale(1.015,.98); animation-timing-function: ease-in-out }
    100% { opacity: 1; transform: none }
  }
  .eyes { transform-box: fill-box; transform-origin: center }
  .running .intro .eyes { animation: blink 3s 1400ms both }
  .login.ready .eyes { animation: blink 3s 2s infinite }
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
    <svg xmlns="http://www.w3.org/2000/svg" class="brand" viewBox="0 0 100 145" role="img" aria-label="basket">
      <g class="mark"><clipPath id="tile"><rect width="100" height="100" rx="23"/></clipPath><g clip-path="url(#tile)"><rect width="100" height="100" fill="#FFF9EC"/><g fill="none" stroke="#756AA8" stroke-width="3.8" stroke-linecap="round"><path d="M23 48C16 30 18 16 26 16M38 48C31 30 33 16 41 16M53 48C46 30 48 16 56 16M68 48C61 30 63 16 71 16"/></g><path d="M13 48Q16 35 31 35H69Q84 35 87 48C99 64 96 90 86 102H14C4 90 1 64 13 48Z" fill="#A99DE6"/><g fill="none" stroke="#756AA8" stroke-width="3.8" stroke-linecap="round"><path d="M26 16C35 16 36 31 31 44M41 16C50 16 51 31 46 44M56 16C65 16 66 31 61 44M71 16C80 16 81 31 76 44"/></g><g transform="translate(50 67) scale(2) rotate(-4) translate(-32 -33)"><g class="eyes"><ellipse cx="24" cy="28.6" rx="1.8" ry="2" fill="#3B3359"/><ellipse cx="39.8" cy="28.3" rx="1.8" ry="2" fill="#3B3359"/></g><path d="M26.8 34.2C28.3 37.3 33.6 39.1 37.1 33.9" fill="none" stroke="#3B3359" stroke-width="2.1" stroke-linecap="round"/></g></g><rect x=".5" y=".5" width="99" height="99" rx="22.5" fill="none" stroke="#D9D5E8"/></g>
      <text class="word" x="50" y="138" text-anchor="middle" font-family="HsSantoki, cursive" font-size="36" fill="currentColor">basket</text>
    </svg>
</div>
`;

/**
 * Returns a cleanup function. Pass play:false for a static entrance.
 * controls is an optional wrapper around the PIN form, excluding the logo.
 * onDone runs when the login screen is usable again (이 앱에서 더함).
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
  dialog.setAttribute('aria-label', 'basket 시작 화면');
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
