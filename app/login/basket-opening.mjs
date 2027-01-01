// 2026-12-30: 슬로건 글꼴을 LINE Seed Sans KR(app/globals.css)로 바꿨어요.
// basket | Call only after authentication has resolved to the signed-out view.
// The module has no network, storage, input, password or routing dependencies.
const mark = ' <path fill="#AAA0E0" fill-rule="evenodd" d="M31.9 82.5C31 68.7 39.2 55.6 52.6 55.6C62.4 55.6 70.4 62.9 71.9 74.3L61 87.5L40 90Z"/><g transform="translate(47.6 67.05) scale(-.097 .097)" fill="#FFF"> <ellipse fill="#000000" cx="-59" cy="8" rx="18" ry="22.7" transform="rotate(-7 -59 8)"/> <ellipse fill="#000000" cx="59" cy="-8" rx="18" ry="22.7" transform="rotate(-7 59 -8)"/> <path d="M-38 80C-12 108 35 101 54 67" stroke="#000000" stroke-width="26" stroke-linecap="round" fill="none"/> </g><path fill="#18212B" fill-rule="evenodd" d="M8.5 9L15.6 7.53C21 6.42 24.3 9.35 24.3 14.85V38.85C30.05 31.5 39.1 27 49.25 27C69.4 27 83.7 42.5 83.7 62.8C83.7 83.6 68.1 99 46 99C23 99 8.5 84.7 8.5 62.5ZM46.9 40.75C34.1 40.75 23.8 50.45 23.8 63.5C23.8 76.95 32.65 85.25 46.2 85.25C59.65 85.25 68.65 75.7 68.65 62.9C68.65 50.35 59.8 40.75 46.9 40.75Z"/><path fill="#5C9478" fill-rule="evenodd" d="M33.3 21.9C36.8 9.9 50.7 1.6 68.3 4.9C64.4 17.5 50.3 24.1 33.3 21.9Z"/><path fill-rule="evenodd" fill="#18212B" d="M97.1 38.9C104.3 31.6 114.6 27 127.2 27C147.1 27 157.6 37.4 157.6 56.4V97.7H142V89.5C136.8 95.7 128.8 99 119 99C103.8 99 93.5 91.2 93.5 78C93.5 61.9 107.8 54.7 131.8 54.7H141.2C140.8 45.7 135.7 41 125.9 41C119.3 41 114.1 43.3 109.7 46.3Q106.1 48.7 103.1 45.5ZM141.5 66.8H132.9C116.3 66.8 110.3 70.5 110.3 77.1C110.3 82.4 114.5 85.4 121.8 85.4C130.6 85.4 137.1 81 141.5 75.7Z"/><path fill-rule="evenodd" fill="#18212B" d="M167.8 89.6L172.3 82C174.3 78.8 177.5 78.7 180.6 80.4C185.7 83.4 192 85.2 198.9 85.2C207.6 85.2 212 82.6 212 77.7C212 65.7 169.3 76.4 169.3 48.9C169.3 35.9 180.3 27 197 27C208.4 27 218.5 30.7 225.6 36.4L220.7 43.35C218.55 46.4 215.8 46.55 212.7 44.75C207.95 41.98 202.65 40.6 197 40.6C189.6 40.6 185.5 43.5 185.5 47.8C185.5 59.2 228.2 49.7 228.2 76.6C228.2 90.5 216.4 99 198.2 99C186.7 99 175 96 167.8 89.6Z"/><path fill-rule="evenodd" fill="#18212B" d="M239.8 9L256.5 6.4V56.1L280.45 31.5Q282.6 29.3 285.65 28.98L302.35 27.12Q307.99 26.49 304.25 30.22L273.5 60.7L303.6 93.95Q307 97.7 301.95 97.7H285.3L261.9 72L256.5 77.2V91Q256.5 97.7 249.8 97.7H239.8Z"/><path fill-rule="evenodd" fill="#18212B" d="M325.8 70.9C328 79.6 335 84.7 346.3 84.7C352 84.7 357.35 82.7 361.5 79.05C364.25 76.63 367.05 76.34 369.9 78.77L376.2 84.15C369.2 94.3 357.9 99 345.5 99C323.6 99 308.1 84.3 308.1 63.3C308.1 42.1 323.2 27 344 27C365.3 27 378.5 42.3 378.5 62.1Q378.5 65.4 378 67.2ZM325.1 58.5L361.6 55.8C360.2 46.9 353.4 40.8 344 40.8C333.9 40.8 326.2 47.7 325.1 58.5Z"/><path fill-rule="evenodd" fill="#18212B" d="M397.7 31V12.3L414.4 9.8V29.4L438.5 27.2V35.9Q438.5 41.2 433.1 41.8L414.4 43.5V70.8C414.4 80.2 418.1 84 425.5 84C428.52 84 431.18 83.43 433.55 82.83Q437.35 81.87 438.18 85.68L440.3 95.3C435.8 97.5 429.9 99 423 99C406.8 99 397.7 90.8 397.7 73.2V45.1L384.7 46.2V32.1Z"/> ';
const faces = ["<path fill=\"#B2A7E0\" d=\"M33 6C44 5 52 12 56 23C61 35 58 46 50 53C43 60 29 60 19 56C9 52 5 44 6 33C6 22 12 14 21 9C25 7 29 6 33 6Z\"/> <g data-face=\"\" transform=\"rotate(-4 32 32)\"> <g stroke=\"#3B3359\" stroke-width=\"1.65\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"> <g><g fill=\"#3B3359\" stroke=\"none\"><ellipse cx=\"24\" cy=\"28.6\" rx=\"1.48\" ry=\"1.68\"/><ellipse cx=\"39.8\" cy=\"28.3\" rx=\"1.46\" ry=\"1.67\"/></g></g> <path d=\"M26.8 34.2C28.3 37.3 33.6 39.1 37.1 33.9\"/> </g></g>","<path fill=\"#B2A7E0\" d=\"M33 6C44 5 52 12 56 23C61 35 58 46 50 53C43 60 29 60 19 56C9 52 5 44 6 33C6 22 12 14 21 9C25 7 29 6 33 6Z\"/> <g data-face=\"\" transform=\"translate(-6 -5) rotate(-14 32 32)\"> <g stroke=\"#3B3359\" stroke-width=\"1.65\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"> <g><g fill=\"#3B3359\" stroke=\"none\"><ellipse cx=\"24\" cy=\"28.6\" rx=\"1.48\" ry=\"1.68\"/><ellipse cx=\"39.8\" cy=\"28.3\" rx=\"1.46\" ry=\"1.67\"/></g></g> <path d=\"M26.8 34.2C28.3 37.3 33.6 39.1 37.1 33.9\"/> </g></g>","<path fill=\"#B2A7E0\" d=\"M33 6C44 5 52 12 56 23C61 35 58 46 50 53C43 60 29 60 19 56C9 52 5 44 6 33C6 22 12 14 21 9C25 7 29 6 33 6Z\"/> <g data-face=\"\" transform=\"translate(6 6) rotate(10 32 32)\"> <g stroke=\"#3B3359\" stroke-width=\"1.65\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"> <g><g fill=\"#3B3359\" stroke=\"none\"><ellipse cx=\"24\" cy=\"28.6\" rx=\"1.48\" ry=\"1.68\"/><ellipse cx=\"39.8\" cy=\"28.3\" rx=\"1.46\" ry=\"1.67\"/></g></g> <path d=\"M26.8 34.2C28.3 37.3 33.6 39.1 37.1 33.9\"/> </g></g>","<path fill=\"#B2A7E0\" d=\"M33 6C44 5 52 12 56 23C61 35 58 46 50 53C43 60 29 60 19 56C9 52 5 44 6 33C6 22 12 14 21 9C25 7 29 6 33 6Z\"/> <g data-face=\"\" transform=\"translate(6 -5) rotate(9 32 32)\"> <g stroke=\"#3B3359\" stroke-width=\"1.65\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"> <g><g fill=\"#3B3359\" stroke=\"none\"><ellipse cx=\"24\" cy=\"28.6\" rx=\"1.48\" ry=\"1.68\"/><ellipse cx=\"39.8\" cy=\"28.3\" rx=\"1.46\" ry=\"1.67\"/></g></g> <path d=\"M26.8 34.2C28.3 37.3 33.6 39.1 37.1 33.9\"/> </g></g>","<path fill=\"#B2A7E0\" d=\"M34 6C45 6 54 13 57 24C60 35 57 46 49 53C41 60 30 60 19 56C10 52 5 44 6 33C7 21 13 13 23 9C27 7 30 6 34 6Z\"/> <g data-face=\"\" transform=\"rotate(-4 32 32)\"> <g stroke=\"#3B3359\" stroke-width=\"1.65\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"> <g transform=\"translate(0 -1.7)\"><g fill=\"#3B3359\" stroke=\"none\"><ellipse cx=\"24\" cy=\"28.6\" rx=\"1.48\" ry=\"1.68\"/><ellipse cx=\"39.8\" cy=\"28.3\" rx=\"1.46\" ry=\"1.67\"/></g></g> <path transform=\"translate(0 1.1)\" fill=\"#3B3359\" stroke=\"none\" d=\"M23.3 32.5C28.9 33.3 34.9 33.5 40.3 32.2C42.4 31.7 43.6 32.7 43.5 34.8C43.1 40 37.8 44.5 31.6 44.3C25.8 44.2 20.6 40.3 20.4 35.3C20.3 33.2 21.3 32.2 23.3 32.5Z\"/> </g></g>"];
const NS='http://www.w3.org/2000/svg';
const played=Symbol.for('basket.login.harvest.v1');
const mounted=new WeakMap();
const ramp=(t,a,b)=>Math.max(0,Math.min((t-a)/(b-a),1));
const smooth=x=>x*x*(3-2*x);
const mix=(a,b,k)=>a+(b-a)*k;
const sin=x=>Math.sin(x*Math.PI);
const out=x=>1-(1-x)**3;
const move=(x,y)=>'translate('+x+' '+y+')';
const scale=(x,y=x)=>'scale('+x+' '+y+')';
const rot=x=>'rotate('+x+')';
function group(parent,body=''){
  const g=document.createElementNS(NS,'g');
  g.innerHTML=body;parent.append(g);return g;
}
function set(g,tr){g.setAttribute('transform',tr)}
function canvas(){
  const svg=document.createElementNS(NS,'svg');
  svg.setAttribute('xmlns',NS);
  svg.setAttribute('role','img');svg.setAttribute('aria-label','basket');
  svg.setAttribute('viewBox','0 0 446 104');
  svg.style.cssText='display:block;width:100%;height:auto;overflow:visible';
  return svg;
}
function makeCaption(lineSize){
  const line=document.createElementNS(NS,'text');
  line.textContent='농장의 하루를 한 바구니에';
  line.setAttribute('text-anchor','middle');
  line.style.cssText='font-family:"LINE Seed Sans KR","SUIT Variable",SUIT,"Apple SD Gothic Neo",sans-serif;font-size:'+lineSize+'px;font-weight:400;letter-spacing:-.04em;word-spacing:.08em;fill:#586172';
  return line;
}
const resting=new WeakMap();
function showLoginLogo(slot,svg,loginArea,line=makeCaption(16)){
  resting.get(slot)?.();
  const leaf=svg.querySelector('path[fill="#5C9478"]');
  leaf?.classList.add('basket-breeze');
  const eyes=[...svg.querySelectorAll('ellipse')];
  if(eyes.length===2){
    const style=document.createElementNS(NS,'style');
    style.textContent=`
      .basket-lid-closed{opacity:0}
      @media (prefers-reduced-motion:no-preference){
        .basket-breeze{transform-box:fill-box;transform-origin:0% 94%;
          animation:basket-breeze-v3 4s cubic-bezier(.43,0,.4,1) infinite}
        .basket-lid-open{transform-box:fill-box;transform-origin:center;
          animation:basket-lid-open-v2 3s ease-in-out infinite}
        .basket-lid-closed{animation:basket-lid-closed-v2 3s ease-in-out infinite}
      }
      .basket-at-rest .basket-lid-open,.basket-at-rest .basket-lid-closed,.basket-at-rest .basket-breeze{animation:none}
      @keyframes basket-breeze-v3{
        0%,30%,57%,100%{transform:rotate(0deg)}
        37.5%{transform:rotate(-10deg)}
        45.75%{transform:rotate(6deg)}
        51.75%{transform:rotate(-2deg)}
      }
      @keyframes basket-lid-open-v2{
        0%,23%,30%,100%{transform:scale(1);opacity:1}
        24.6%,28.4%{transform:scale(1.28,.18);opacity:0}
      }
      @keyframes basket-lid-closed-v2{
        0%,23.5%,29.5%,100%{opacity:0}
        24.6%,28.4%{opacity:1}
      }`;
    svg.append(style);
    for(const eye of eyes){
      const face=eye.parentNode;
      const pivot=document.createElementNS(NS,'g');
      pivot.setAttribute('transform','translate('+eye.getAttribute('cx')+' '+eye.getAttribute('cy')+') rotate(-7)');
      const lid=group(pivot);
      lid.setAttribute('class','basket-lid-open');
      const shut=group(pivot,'<path fill="none" stroke="#000" stroke-width="19" stroke-linecap="round" d="M-22 1Q0 11 22 1"/>');
      shut.setAttribute('class','basket-lid-closed');
      face.replaceChild(pivot,eye);
      eye.removeAttribute('transform');eye.setAttribute('cx','0');eye.setAttribute('cy','0');
      lid.append(eye);
    }
  }
  const lockup=document.createElement('div');
  lockup.style.cssText='display:block;position:relative;width:100%;overflow:visible';
  const label=document.createElementNS(NS,'svg');
  label.style.cssText='position:absolute;top:100%;left:0;width:100%;height:34px;overflow:visible;display:block;pointer-events:none';
  line.removeAttribute('transform');line.removeAttribute('opacity');
  line.setAttribute('x','50%');line.setAttribute('y','26');line.style.fontSize='16px';
  label.append(line);lockup.append(svg,label);slot.replaceChildren(lockup);
  const watch=new AbortController();
  function quiet(){
    svg.classList.add('basket-at-rest');watch.abort();
  }
  const guard={capture:true,signal:watch.signal};
  loginArea.addEventListener('input',quiet,guard);
  loginArea.addEventListener('basket:pin-start',quiet,guard);
  resting.set(slot,quiet);return quiet;
}
function placeStatic(slot,loginArea){
  const svg=canvas();svg.innerHTML=mark;return showLoginLogo(slot,svg,loginArea);
}
const ink=['#B2ABE4','#D5D0F4','#A399D8','#B2A7E0','#9587D0','#C4BCEF'];
const sprig='<path fill="#87B79D" d="M0 0C-4-27-28-43-54-40C-51-16-31 1 0 0Z"/><path fill="#5C9478" d="M-1 0C-12-20-2-45 14-54C28-31 16-9-1 0Z"/>';
// The harvest basket is drawn around its lip. Unit sizes follow the height on landscape screens.
function basketArt(parent,span){
  const back=group(parent),mound=group(parent),front=group(parent);
  const edge=span/2+28, base=edge-40;
  const reach=Math.min(span*.46,358);
  const height=247;
  const handle='M'+(-reach)+' 14C'+(-reach+5)+' '+(-height*.76)+' '+(-reach*.57)+' '+(-height)+' 0 '+(-height)+'S'+(reach-5)+' '+(-height*.76)+' '+reach+' 14';
  const lip='M'+(-edge)+' -5 Q0 24 '+edge+' -5';
  let stripes='';
  const n=Math.max(3,Math.round(span/112));
  for(let i=-n;i<=n;i++){
    const x=i*span/(2*n+1);
    stripes+='<path d="M'+x+' 48 L'+(x*.895)+' 151" stroke="#FFE1AC" stroke-width="20" stroke-linecap="round"/>';
  }
  const panel='M'+(-edge)+' -2L'+(-base-8)+' 155 Q'+(-base)+' 189 '+(-base+41)+' 189H'+(base-41)+'Q'+base+' 189 '+(base+8)+' 155L'+edge+' -2Z';
  back.innerHTML='<path d="'+handle+'" fill="none" stroke="#D69B67" stroke-width="23" stroke-linecap="round"/>'+
      '<path d="M'+(-edge)+' 5L'+(-edge+19)+' -50 Q0 -80 '+(edge-19)+' -50 L'+edge+' 5V37H'+(-edge)+'Z" fill="#CB905B"/>';
  front.innerHTML='<path d="'+panel+'" fill="#EAB579"/>'+stripes+
      '<path d="'+lip+'" fill="none" stroke="#F8CB8E" stroke-width="34" stroke-linecap="round"/>';
  return {mound,front};
}
function fruit(parent,i,color){
  return group(parent,faces[i].replace('fill="#B2A7E0"','fill="'+ink[color]+'"'));
}
function pose(el,x,y,d,turn,stretch=1){
  set(el,move(x,y)+rot(turn)+scale(d/53/Math.sqrt(stretch),d/53*stretch)+move(-32,-32));
}
// Position, diameter, resting tilt, face, color, time of first impact, horizontal approach.
const rows=[
  [-95,-157,102,-12,2,2,947,-42],[87,-155,103,5,1,1,1062,52],
  [-144,-82,108,5,3,1,469,-65],[-47,-87,107,-6,0,5,787,-40],
  [49,-97,107,6,4,4,612,20],[145,-80,107,-8,1,0,296,66],
  [-183,-24,102,3,3,0,-600,-14],[-90,-21,108,-5,1,4,120,-80],
  [3,-18,102,5,3,1,387,-45],[97,-22,110,7,1,3,210,54],[191,-26,107,-5,1,2,-600,28]
];
const leader=[-9,-170,104,-4,1,3,1195,14];
function landing(spec,t,H){
  const [x,y,d,angle,,,hit,dx]=spec;
  // Deterministic variations in drop height, elasticity, spin and damping.
  const phase=Math.sin(x*.039+angle*.68), energy=.91+phase*.22;
  const dt=t-hit,dur=494+(d-100)*3+phase*39,p=ramp(dt,-dur,0);
  const drift=mix(dx,0,p)+Math.sign(dx)*(5+phase*3)*sin(p);
  const fall=(H+y+d*.7)*(1-p*p);
  const contact=dt/(.96+.07*phase);
  const squash=sin(ramp(contact,-18,99)), rebound=sin(ramp(contact,60,178)),soft=sin(ramp(contact,201,301));
  const sy=1+.099*sin(p*.77)*(1-ramp(dt,-48,-3))+energy*(-.166*squash+.064*rebound-.045*soft);
  const arc=ramp(contact,46,224),echo=ramp(contact,240,345);
  const bounce=(4*arc*(1-arc)*23+4*echo*(1-echo)*3.7)*energy;
  const slide=Math.sign(dx)*(3.5+phase)*sin(arc);
  const spin=angle+Math.sign(dx)*((22-6*phase)*(1-p)-energy*(7*sin(arc)-2*sin(echo)));
  return [x+drift-slide,y-fall-bounce+(1-sy)*d*.48,d,spin,sy];
}
function stage(svg,W,H,target){
  const u=Math.min(W/390,H/760),span=W/u;
  const rim=H*.766,center=W/2;
  const startW=Math.min(269*u,W*.71),startY=H*(H<470?.255:.287);
  const contents=group(svg);
  const basket=group(contents);
  const {mound,front}=basketArt(basket,span);
  const tucked=group(mound,'<ellipse fill="#9587D0" cx="0" cy="0" rx="36" ry="39"/>');
  set(front,scale(1,Math.max(1,(H-rim+10*u)/(189*u))));
  const pile=[],sprigs=[];
  function add(spec){pile.push([fruit(mound,spec[4],spec[5]),spec]);}
  for(let i=0;i<rows.length;i++){
    add(rows[i]);
    if(i===1){
      for(const [x,y,angle,flip] of [[-138,-115,-5,1],[146,-112,-15,-1]]){
        sprigs.push([group(mound,sprig),x,y,angle,flip]);
      }
    }
  }
  for(let i=1;i<Math.min(30,(span/2-115)/93);i++){
    for(const sign of [-1,1]){
      const x=sign*(184+93*i);
      add([x-41*sign,-86+9*Math.sin(i*1.8+sign),101+i%3*3,sign*(i%2?7:-8),[0,1,3][(i+sign+3)%3],i%2?2:5,460+i%4*152+sign*46,sign*28]);
      add([x,-22-7*Math.cos(i*3.6),107,-sign*5,i%3?3:1,i%2?3:1,-500,30]);
    }
  }
  const lineSize=Math.max(17,Math.min(18,W/21.6));
  const line=makeCaption(lineSize);
  contents.append(line);
  const baseline=startY+startW*52/446+Math.min(21,21*u)+lineSize*.82;
  const word=group(contents,mark);
  const [body,smile,ring,leaf]=word.children;
  const hero=fruit(contents,1,3);
  const face=hero.querySelector('[data-face]');
  const landingX=center+(-223+51.7)*startW/446,landingY=startY+(74-52)*startW/446;
  const targetX=target.left+target.width/2,targetY=target.top+target.height/2;
  function render(t){
    // Rest for 700 ms with all the lettering in place. The basket dips before it turns.
    const leave=ramp(t,3280,3900),exit=leave*leave*(1.08-.08*leave);
    const gather=sin(ramp(t,3200,3420))**2;
    const tilt=smooth(ramp(t,3280,3850));
    const reaction=sin(ramp(t,1200,1430))*3+sin(ramp(t,1590,1750))*2;
    const bx=center+(W*.50+u*63)*exit-7.5*u*gather;
    const by=rim+(H*.55+u*106)*exit+(reaction+5.4*gather)*u;
    set(basket,move(bx,by)+rot(13*tilt-1.9*gather)+scale(u));
    set(tucked,move(0,52-154*smooth(ramp(t,805,1150))));
    for(const [el,spec] of pile){
      const pos=landing(spec,t,rim/u);
      const [x,y]=pos;
      if(y<-125&&t>1620&&Math.abs(x)>50){const settle=out(ramp(t,1640,2120));pos[0]=mix(pos[0],x>0?50:-45,settle);pos[1]-=(x>0?11:10)*settle;pos[3]-=Math.sign(x)*5*settle;}
      const weight=Math.max(0,1-Math.abs(x+9)/137);
      pos[1]+=weight*(sin(ramp(t,1175,1350))*6+sin(ramp(t,1480,1650))*4-sin(ramp(t,1640,1890))*5);
      pos[3]+=weight*(sin(ramp(t,1170,1440))*Math.sign(x)*4);
      // Berries near the top have more room to roll than those held by the rim.
      if(t>3200){
        const freedom=ramp(-spec[1],8,160);
        const local=t-22*Math.sin(spec[0]*.025)-26*freedom;
        const lift=sin(ramp(local,3225,3430))**2;
        const lag=smooth(ramp(local,3350,3620));
        const sway=lift-.95*lag, inertia=.35+.65*freedom;
        pos[0]+=inertia*6.7*sway;
        pos[1]+=inertia*(2.9*lift-9.4*lag);
        pos[3]+=inertia*5.7*sway;
        pos[4]*=1-.039*lift+.027*lag;
      }
      pose(el,...pos);
    }
    for(const [el,x,y,angle,flip] of sprigs){
      const q=ramp(t,flip===1?469:296,flip===1?840:674),k=out(q)+.12*sin(q);
      set(el,move(x,y)+rot(angle+flip*30*(1-k)+3*gather-5*tilt)+scale(.91*flip*k,.91*k));
    }
    const show=ramp(t,1100,1600),grow=out(show);
    const rise=smooth(ramp(t,3200,3690));
    const settle=sin(ramp(t,3560,3780))**2, relax=sin(ramp(t,3750,3900))**2;
    const receive=sin(ramp(t,2180,2380));
    const w=mix(startW*(.91+.09*grow+.019*sin(show)),target.width,rise);
    const midY=mix(startY+u*(22*(1-grow)+3*receive),targetY,rise);
    const cx=mix(center,targetX,rise);
    const bob=u*(-3.0*settle+1.05*relax);
    const flex=1-.025*settle+.009*relax;
    set(word,move(cx,midY+bob)+scale(w/446/Math.sqrt(flex),w/446*flex)+move(-223,-52));
    word.setAttribute('opacity',smooth(ramp(t,1100,1460)));
    const readIn=ramp(t,2200,2500);
    const glide=smooth(ramp(t,3200,3740));
    line.style.fontSize=mix(lineSize,16,glide)+'px';
    set(line,move(mix(center,targetX,glide),mix(baseline,target.bottom+26,glide)+6*(1-out(readIn))));
    line.setAttribute('opacity',smooth(readIn));
    const sprout=ramp(t,2180,2500);
    set(leaf,move(33,22)+rot(26*(1-out(sprout))-7*sin(sprout))+scale(out(sprout)+.11*sin(sprout))+move(-33,-22));
    const caught=t>=2200;
    body.style.visibility=smile.style.visibility=caught?'visible':'hidden';
    hero.style.visibility=caught?'hidden':'visible';
    if(!caught){
      const jump=ramp(t,1620,2200);
      const [x,y,d,turn,rest]=landing(leader,t,rim/u);
      const prep=sin(ramp(t,1460,1620)),stretch=sin(ramp(t,1590,1770));
      const sy=rest-.188*prep+.15*stretch;
      const x0=bx+u*(x+4*prep),y0=by+u*(y+(rest-sy)*d*.5);
      const hx=mix(x0,landingX,jump)-u*65*sin(jump)*(1.18-.36*jump);
      const hy=mix(y0,landingY,jump)-u*4*152*jump*(1-jump);
      const size=mix(d*u,40.2*w/446,smooth(jump));
      const rotAngle=mix(turn+prep*5-14*sin(jump),0,smooth(jump));
      pose(hero,hx,hy,size,rotAngle,sy);
      const f=smooth(ramp(t,1870,2180));
      face.setAttribute('transform',move(-6+.4*f,-5-2.6*f)+'rotate('+(-14+22*f)+' 32 32) translate(32 32) '+scale(1+.15*f)+' translate(-32 -32)');
      hero.firstElementChild.setAttribute('fill','rgb('+Math.round(178-8*jump)+','+Math.round(167-7*jump)+',224)');
    }
  }
  return {render,word,line};
}
// logoSlot is a dedicated, empty 446:104 box above the real form.
// loginArea holds the existing controls. Do not put logoSlot in loginArea.
export function mountBasketOpening({logoSlot,loginArea,needsLogin=false,onReady}){
  if(!needsLogin||!logoSlot||!loginArea)return ()=>{};
  if(mounted.has(logoSlot))return mounted.get(logoSlot);
  const pref=window.matchMedia('(prefers-reduced-motion: reduce)');
  const skip=window[played]||pref.matches||document.hidden;
  window[played]=true;
  resting.get(logoSlot)?.();
  logoSlot.replaceChildren();
  const target=logoSlot.getBoundingClientRect();
  if(skip||target.width<1||target.height<1||!logoSlot.isConnected){
    const stop=placeStatic(logoSlot,loginArea);onReady?.();return stop;
  }
  const W=innerWidth,H=innerHeight;
  const panel=document.createElement('div');
  panel.setAttribute('role','button');panel.tabIndex=0;
  panel.setAttribute('aria-label','시작 화면 건너뛰기');
  panel.style.cssText='position:fixed;inset:0;overflow:hidden;isolation:isolate;background:#F6F4FC;z-index:2147483646;touch-action:manipulation;cursor:pointer;outline-offset:-4px;-webkit-tap-highlight-color:transparent;';
  const svg=canvas();svg.setAttribute('viewBox','0 0 '+W+' '+H);svg.style.height='100%';
  svg.setAttribute('aria-hidden','true');
  const {render,word,line}=stage(svg,W,H,target);
  render(0);panel.append(svg);
  const wasInert=loginArea.inert;
  let frame,guard,done=false,t0,stopIdle;
  const focusBefore=document.activeElement;
  const old=loginArea.style.opacity;
  const listeners=new AbortController();
  const listen=(el,type,fn)=>el.addEventListener(type,fn,{capture:true,signal:listeners.signal});
  function finish(cancel=false,keyboard=false){
    if(done)return;
    done=true;cancelAnimationFrame(frame);clearTimeout(guard);
    listeners.abort();mounted.delete(logoSlot);
    loginArea.inert=wasInert;loginArea.style.opacity=old;
    if(!cancel){
      // The same vector node moves into the reserved space, including on skip.
      word.removeAttribute('transform');word.removeAttribute('opacity');
      for(const child of word.children)child.style.removeProperty('visibility');
      word.children[3].removeAttribute('transform');
      svg.replaceChildren(word);svg.setAttribute('viewBox','0 0 446 104');
      svg.removeAttribute('aria-hidden');svg.style.height='auto';
      stopIdle=showLoginLogo(logoSlot,svg,loginArea,line);
    }
    panel.remove();
    if(cancel)return;
    if(keyboard||loginArea.contains(focusBefore)){
      const dest=loginArea.contains(focusBefore)?focusBefore:loginArea.querySelector('input:not([type=hidden]):not(:disabled),button:not(:disabled),[tabindex="0"]');
      dest?.focus({preventScroll:true});
    }
    onReady?.();
  }
  function update(now){
    if(done)return;
    if(!logoSlot.isConnected||!loginArea.isConnected){finish(true);return}
    if(t0===undefined)t0=now;
    const t=now-t0;
    if(t>=3900){finish();return}
    render(t);
    const reveal=smooth(ramp(t,3470,3900));
    panel.style.backgroundColor='rgba(246,244,252,'+(1-reveal)+')';
    if(reveal>0)loginArea.style.opacity=String(out(reveal));
    frame=requestAnimationFrame(update);
  }
  mounted.set(logoSlot,()=>done?stopIdle?.():finish(true));
  loginArea.inert=true;loginArea.style.opacity='0';
  document.body.append(panel);
  listen(panel,'click',e=>{e.preventDefault();e.stopImmediatePropagation();finish()});
  listen(window,'keydown',e=>{
    if(e.metaKey||e.altKey||e.ctrlKey)return;
    const shouldSkip=['Enter',' ','Spacebar','Escape','Esc'].includes(e.key)||e.code==='Space';
    if(!shouldSkip&&!/^[0-9]$/.test(e.key)&&!['Backspace','Delete','Tab'].includes(e.key))return;
    e.preventDefault();e.stopImmediatePropagation();
    if(shouldSkip||e.key==='Tab')finish(false,true);
  });
  listen(window,'resize',()=>{if(innerWidth!==W||Math.abs(innerHeight-H)>2)finish()});
  listen(window,'pagehide',()=>finish());
  listen(document,'visibilitychange',()=>{if(document.hidden)finish()});
  listen(pref,'change',()=>finish());
  guard=setTimeout(()=>finish(),4500);
  frame=requestAnimationFrame(update);
  return mounted.get(logoSlot);
}
