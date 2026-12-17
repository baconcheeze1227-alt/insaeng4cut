// Screen studio — 촬영 흐름
// 1 시작(카메라·보정) → 3 촬영(셔터 버튼 8컷·영상) → 4 네 장 고르기 → 5 꾸미기 → 6 저장
// (내부 번호는 그대로, 화면에 보이는 번호는 타이머 단계를 뺀 01~05)
{
const $=id=>document.getElementById(id);
const v=$('v'),c=$('c');let ctx=c.getContext('2d');
const FILTERS=[['원본','none'],['흑백','grayscale(1) contrast(1.1)'],['뽀샤시','brightness(1.12) saturate(1.1) contrast(.92)'],['따뜻','sepia(.3) saturate(1.2)'],['쿨톤','hue-rotate(-12deg) saturate(.9) brightness(1.05)']];
const FRAMES=[['#ffffff','#1F1F1F','화이트'],['#111111','#F4F4F4','블랙'],['#ffd6e0','#7a2a45','핑크'],['#cfe8ff','#1d3f66','스카이'],['#fff3b0','#6b5a00','버터'],['#d9f7d0','#245a1a','민트'],['repeating-linear-gradient(90deg,#C6404B 0 5px,#FBF4E6 5px 10px),repeating-linear-gradient(0deg,rgba(198,44,58,.5) 0 5px,transparent 5px 10px)','#14532D','체크','xmas'],['radial-gradient(circle at 30% 32%,#fff 0 2px,transparent 2.4px),radial-gradient(circle at 72% 70%,#fff 0 1.6px,transparent 2px),#1B2D56','#EAF3FF','눈 결정','snow'],['#1F3A34','#FFF3D6','피터팬','pan'],['#FFE08A','#5C4310','팅커벨','tink'],['#E9C48F','#5A3A1E','피노키오','pino']];
const TIMERS=[5,8,10];
const CUTS=8;
/* ── 규격: 칸 수, 줄·칸 배치, 칸 크기(px) ── */
const LAYOUTS=[
  {id:'1x4',name:'1 × 4 세로',n:4,cols:1,rows:4,cw:900,ch:675,word:'네'},
  {id:'2x2',name:'2 × 2',n:4,cols:2,rows:2,cw:900,ch:675,word:'네'},
  {id:'1x3',name:'1 × 3 가로',n:3,cols:3,rows:1,cw:600,ch:800,word:'세'}];
let PICK=4;
const stageEl=$('stage'), previewEl=$('previewBox'), sleep=ms=>new Promise(r=>setTimeout(r,ms));
const canRec=typeof MediaRecorder!=='undefined';
/* ── 무늬 프레임 (태우가 핀터레스트에서 고른 느낌을 직접 그림) ── */
// 각 무늬: base(바탕), plate(하단 글씨 뒤 판), d(g,W,H) 전체 칠하기
const PATS={
  mesh:{base:'#ffffff',plate:'#ffffff',d(g,W,H){g.fillStyle='#fff';g.fillRect(0,0,W,H);g.strokeStyle='rgba(20,20,20,.55)';g.lineWidth=1.3;const s=22;g.beginPath();for(let k=-H;k<W+H;k+=s){g.moveTo(k,0);g.lineTo(k+H,H);g.moveTo(k,H);g.lineTo(k+H,0)}g.stroke();
    g.fillStyle='rgba(20,20,20,.7)';for(let y=0;y<=H;y+=s)for(let x=((y/s)%2?s/2:0);x<=W;x+=s){g.beginPath();g.arc(x,y,1.6,0,7);g.fill()}}},
  ribbon:{base:'#FBF7EC',plate:'#FBF7EC',d(g,W,H){g.fillStyle='#FBF7EC';g.fillRect(0,0,W,H);const sx=84,sy=96;
    g.strokeStyle='rgba(122,150,196,.55)';g.lineWidth=1.6;for(let x=0;x<W+sx;x+=sx){g.beginPath();for(let y=0;y<=H;y+=12){const xx=x+Math.sin(y*.045)*2.4;y?g.lineTo(xx,y):g.moveTo(xx,y)}g.stroke()}
    const bow=(x,y)=>{g.save();g.translate(x,y);g.fillStyle='#93AEDB';g.strokeStyle='#6F8FC6';g.lineWidth=1.4;
      for(const f of[-1,1]){g.beginPath();g.moveTo(0,0);g.bezierCurveTo(f*10,-11,f*19,-7,f*17,0);g.bezierCurveTo(f*19,7,f*10,11,0,0);g.fill();g.stroke();
        g.beginPath();g.moveTo(f*1.5,2);g.quadraticCurveTo(f*6,10,f*9,16);g.stroke()}
      g.beginPath();g.arc(0,0,2.6,0,7);g.fillStyle='#6F8FC6';g.fill();g.restore()};
    let r=0;for(let y=sy/2;y<H+sy;y+=sy,r++)for(let x=sx/2+(r%2?sx/2:0)-sx;x<W+sx;x+=sx)bow(x,y)}},
  sosul:{base:'#1E6A8E',plate:'#1E6A8E',d(g,W,H){g.fillStyle='#1E6A8E';g.fillRect(0,0,W,H);g.strokeStyle='rgba(255,255,255,.88)';g.lineWidth=2;g.lineJoin='round';
    const s=128,h=s*Math.sqrt(3)/2,pts=[];for(let j=-1,r=0;j*h<H+h;j++,r++)for(let i=-1;i*s<W+s;i++)pts.push([i*s+(r%2?s/2:0),j*h]);
    const band=(x,y,a,r0,r1,w)=>{g.save();g.translate(x,y);g.rotate(a);g.beginPath();g.moveTo(r0,-w);g.lineTo(r1,-w);g.moveTo(r0,w);g.lineTo(r1,w);g.stroke();g.restore()};
    for(const[x,y]of pts){
      g.beginPath();g.arc(x,y,9,0,7);g.stroke();
      for(let k=0;k<6;k++){const a=k*Math.PI/3;g.beginPath();g.ellipse(x+Math.cos(a)*19,y+Math.sin(a)*19,9,5.5,a,0,7);g.stroke()}
      g.beginPath();g.arc(x,y,33,0,7);g.stroke();
      g.beginPath();for(let k=0;k<6;k++){const a=k*Math.PI/3+Math.PI/6;g.lineTo(x+Math.cos(a)*46,y+Math.sin(a)*46)}g.closePath();g.stroke();
      for(let k=0;k<3;k++){const a=k*2*Math.PI/3;band(x,y,a,40,s-40,7);band(x,y,a,s/2-8,s/2+8,15)}
      for(let k=0;k<6;k++){const a=k*Math.PI/3+Math.PI/6,bx=x+Math.cos(a)*s/Math.sqrt(3),by=y+Math.sin(a)*s/Math.sqrt(3);if(k%2)continue;
        for(let m=0;m<3;m++)band(bx,by,a+Math.PI+(m-1)*2*Math.PI/3,8,26,6);g.beginPath();g.arc(bx,by,8,0,7);g.stroke()}
    }}},
  stripe:{base:'#ffffff',plate:'#ffffff',d(g,W,H){g.fillStyle='#fff';g.fillRect(0,0,W,H);for(let x=0;x<W;x+=40){g.fillStyle='#B9D3EC';g.fillRect(x,0,20,H);g.fillStyle='rgba(90,130,180,.35)';g.fillRect(x+28,0,2,H)}}},
  bok:{base:'#141210',plate:'#141210',d(g,W,H){g.fillStyle='#141210';g.fillRect(0,0,W,H);const gold='#C9A45C',sx=150,sy=120;
    const med=(x,y)=>{g.save();g.translate(x,y);g.strokeStyle=gold;g.fillStyle=gold;g.lineWidth=2.4;g.beginPath();g.arc(0,0,22,0,7);g.stroke();g.beginPath();g.arc(0,0,17,0,7);g.stroke();
      g.font='700 22px "Noto Serif KR","Gowun Batang",serif';g.textAlign='center';g.textBaseline='middle';g.fillText('壽',0,1);g.restore()};
    const bat=(x,y,rot)=>{g.save();g.translate(x,y);g.rotate(rot);g.fillStyle=gold;g.beginPath();g.moveTo(0,-4);
      g.bezierCurveTo(8,-14,22,-16,32,-8);g.quadraticCurveTo(26,-4,27,3);g.quadraticCurveTo(20,0,16,6);g.quadraticCurveTo(10,2,5,8);g.lineTo(0,12);
      g.lineTo(-5,8);g.quadraticCurveTo(-10,2,-16,6);g.quadraticCurveTo(-20,0,-27,3);g.quadraticCurveTo(-26,-4,-32,-8);g.bezierCurveTo(-22,-16,-8,-14,0,-4);g.fill();
      g.fillStyle='#141210';g.beginPath();g.arc(-3,-2,1.4,0,7);g.arc(3,-2,1.4,0,7);g.fill();g.restore()};
    let r=0;for(let y=sy/2;y<H+sy;y+=sy,r++)for(let x=(r%2?sx/2:0);x<W+sx;x+=sx){r%2?bat(x,y,(r%4===1?-.25:.25)):med(x,y)}}},
};
const patSwatch=k=>{const cv=document.createElement('canvas');cv.width=cv.height=120;const g=cv.getContext('2d');g.scale(.55,.55);PATS[k].d(g,220,220);return`url(${cv.toDataURL()}) center/cover`};
FRAMES.push(['mesh','#1F1F1F','망사'],['ribbon','#3A5A8C','리본'],['sosul','#FFFFFF','소슬문'],['stripe','#2D4B6E','스트라이프'],['bok','#E2C27E','복 무늬']);
FRAMES.forEach(f=>{if(PATS[f[0]]){f[3]='pat:'+f[0];f[0]=patSwatch(f[0])}});
let st={filter:2,frame:0,timer:1,facing:'user',layout:0,deviceId:null}, shots=[], taken=[], picked=[], stream=null, busy=false, camReady=false, step=1;
let clips=[], clipFacing=[], clipRot=[], shotN=0, ring=[], ringT=null, vidReady=null;
const MIME=['video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9','video/webm'].find(m=>canRec&&MediaRecorder.isTypeSupported?.(m))||'';

/* ── 보정: beauty.js가 항상 자동으로 적용 (끄기·조절 UI 없음) ── */
function applyLive(){}
/* ── 버튼 만들기 (타이머 · 필터 · 프레임) ── */
function sw(el,list,key,label){
  el.innerHTML=list.map((x,i)=>`<button type="button" data-i="${i}" ${label?'':`class="dot" style="background:${x[0]}" aria-label="${x[2]||'프레임'}" title="${x[2]||''}"`} aria-pressed="${st[key]===i}">${label?label(x):''}</button>`).join('');
  el.onclick=e=>{const b=e.target.closest('button');if(!b)return;st[key]=+b.dataset.i;[...el.children].forEach((x,i)=>x.setAttribute('aria-pressed',i===st[key]));if(key==='timer')timerNote();else{applyLive();render()}};
}

/* ── 화면 전환 ── */
let go=function(n){
  if(busy)return;
  step=n;
  document.querySelectorAll('.step').forEach(s=>s.classList.toggle('on',+s.dataset.step===n));
  const cur=document.querySelector('.step.on');
  const ss=cur&&cur.querySelector('[data-slot="stage"]'), rs=cur&&cur.querySelector('[data-slot="result"]');
  if(ss){ss.appendChild(stageEl);if(v.play)v.play().catch(()=>{})}
  if(rs){rs.appendChild(previewEl)}
  document.body.dataset.step=n;
  const d=n>2?n-1:n;
  $('stepNow').textContent='0'+d+' / 05';
  [...$('flowBar').children].forEach((b,i)=>{b.classList.toggle('done',i<d-1);b.classList.toggle('cur',i===d-1)});
  if(n!==3)ringStop();
  $('prev').style.visibility=n<=1?'hidden':'visible';
  if(n===3)session();
  if(n===5)render();
  if(n===6){render();$('save').disabled=!shots.length;prepPhoto();prepVideo();$('rcLayout').textContent=LAYOUTS[st.layout].name+' '+LAYOUTS[st.layout].word+' 컷'}
  window.scrollTo({top:0,behavior:'smooth'});
}
$('prev').onclick=()=>{if(step>1)go(step===3?1:step-1)};
document.querySelectorAll('[data-go]').forEach(b=>{b.onclick=()=>go(+b.dataset.go)});
$('toTimer').onclick=()=>go(3);   // 타이머 단계 없앰: 바로 촬영 화면
$('toSave').onclick=()=>go(6);

function timerNote(){}

/* ── 카메라 ── */
let cams=[];
const isBack=t=>/back|rear|environment|후면|뒷면/i.test(t||'');
async function listCams(){
  try{cams=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='videoinput')}catch(e){cams=[]}
  $('camOpt').hidden=cams.length<2;
  $('camSel').innerHTML=cams.map((d,i)=>`<option value="${i}">${esc(d.label||('카메라 '+(i+1)))}</option>`).join('');
  const k=cams.findIndex(d=>d.deviceId===st.deviceId);if(k>=0)$('camSel').value=k;
}
const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// 권한 거부 등 안 될 때 기기별로 다시 켜는 방법 안내
function camHelp(e){
  const ua=navigator.userAgent,ios=/iPhone|iPad|iPod/.test(ua)||(/Mac/.test(ua)&&'ontouchend'in document),android=/Android/.test(ua),mac=/Mac/.test(ua)&&!ios;
  let title,steps;
  if(!navigator.mediaDevices){title='이 브라우저에서는 카메라를 쓸 수 없어요.';steps=['https 주소로 열었는지 확인해 주세요.','크롬, 사파리, 엣지 최신 버전에서 열어 주세요.']}
  else if(e.name==='NotAllowedError'||e.name==='SecurityError'){
    title='카메라 권한이 꺼져 있어요. 아래 순서로 켜 주세요.';
    steps=ios?['주소창 왼쪽 "가가" 또는 "aA" 버튼을 눌러요.','"웹사이트 설정" → "카메라" → "허용"을 골라요.','안 보이면 아이폰 설정 → Safari → 카메라 → "허용"으로 바꿔요.','아래 "다시 시도"를 눌러요.']
      :android?['주소창 왼쪽 자물쇠(또는 설정) 아이콘을 눌러요.','"권한" → "카메라"를 "허용"으로 바꿔요.','아래 "다시 시도"를 눌러요.']
      :['주소창 왼쪽 자물쇠(또는 설정) 아이콘을 눌러 카메라를 "허용"으로 바꿔요.',...(mac?['그래도 안 되면 Mac 시스템 설정 → 개인정보 보호 및 보안 → 카메라에서 쓰는 브라우저를 켜요.']:['그래도 안 되면 Windows 설정 → 개인 정보 → 카메라에서 앱 접근을 켜요.']),'아래 "다시 시도"를 눌러요. 안 되면 새로고침해 주세요.'];
  }
  else if(e.name==='NotFoundError'||e.name==='OverconstrainedError'){title='카메라를 찾지 못했어요.';steps=['카메라가 연결돼 있는지 확인해 주세요.','외장 카메라라면 뺐다가 다시 꽂아 주세요.']}
  else if(e.name==='NotReadableError'){title='다른 앱이 카메라를 쓰고 있어요.';steps=['줌, 페이스타임 같은 카메라 쓰는 앱을 꺼 주세요.','다른 탭에서 카메라를 쓰고 있으면 닫아 주세요.']}
  else{title='카메라를 켜지 못했어요.';steps=['새로고침해서 다시 시도해 주세요.']}
  $('msg').innerHTML=`<div class="guide"><b>${title}</b><ol>${steps.map(x=>'<li>'+x+'</li>').join('')}</ol></div>${navigator.mediaDevices?'<button type="button" class="retry" id="retryCam">다시 시도</button>':''}`;
  const r=$('retryCam');if(r)r.onclick=()=>{st.deviceId=null;start()};
}
async function start(){
  stream?.getTracks().forEach(t=>t.stop());
  camReady=false;$('toTimer').disabled=true;
  $('msg').hidden=false;$('msg').textContent='카메라를 켜는 중이에요. 권한을 허용해 주세요.';
  try{
    const pick=st.deviceId?{deviceId:{exact:st.deviceId}}:{facingMode:st.facing};
    stream=await navigator.mediaDevices.getUserMedia({video:{...pick,width:{ideal:1280},height:{ideal:960}},audio:false});
    const tr=stream.getVideoTracks()[0],set=tr.getSettings?.()||{};
    st.deviceId=set.deviceId||null;
    st.facing=set.facingMode==='environment'||isBack(tr.label)?'environment':'user';   // 후면만 좌우반전 안 함
    v.srcObject=stream;await v.play();
    v.classList.toggle('mirror',st.facing==='user');$('view').classList.toggle('mirror',st.facing==='user');
    $('msg').hidden=true;$('shoot').disabled=false;camReady=true;$('toTimer').disabled=false;applyLive();
    listCams();
  }catch(e){console.warn(e);camHelp(e)}
}
$('camSel').onchange=()=>{const d=cams[+$('camSel').value];if(!d||busy)return;st.deviceId=d.deviceId;start()};
// 전환 버튼: 카메라가 여러 개면 다음 카메라로, 아니면 전면/후면 바꾸기
$('flip').onclick=()=>{if(busy)return;
  if(cams.length>1){const k=cams.findIndex(d=>d.deviceId===st.deviceId);st.deviceId=cams[(k+1)%cams.length].deviceId}
  else{st.deviceId=null;st.facing=st.facing==='user'?'environment':'user'}
  start()};

/* ── 가로/세로 맞추기 ──
   폰을 가로로 들었는데 화면 회전이 잠겨 있으면 카메라 영상이 옆으로 누워서 들어옴.
   얼굴 인식으로 두 눈을 잇는 선의 기울기를 보고, 얼굴이 똑바로 서도록 90도 단위로 돌려서 담음. */
function upright(src,k,cache){
  if(!k)return src;
  const sw=src.videoWidth||src.width,sh=src.videoHeight||src.height,cv=cache||document.createElement('canvas');
  const w=k%2?sh:sw,h=k%2?sw:sh;if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
  const g=cv.getContext('2d');g.setTransform(1,0,0,1,0,0);g.translate(w/2,h/2);g.rotate(k*Math.PI/2);g.drawImage(src,-sw/2,-sh/2);
  return cv;
}
// 4:3 칸에 가운데 맞춰 자르기 + 전면 카메라는 좌우 반전
function fitCut(g,src,x,y,w,h,mirror){
  const vw=src.videoWidth||src.width,vh=src.videoHeight||src.height;if(!vw)return false;
  let sw=vw,sh=vw/(w/h);if(sh>vh){sh=vh;sw=vh*(w/h)}
  g.save();if(mirror){g.translate(x*2+w,0);g.scale(-1,1)}
  g.drawImage(src,(vw-sw)/2,(vh-sh)/2,sw,sh,x,y,w,h);g.restore();
}
/* ── 한 컷 담기 (보정된 화면 그대로, 필터는 꾸미기에서 입힘) ── */
// 카메라 원본 해상도 그대로 담음 (4:3으로만 자름). 칸 모양에 맞춘 자르기는 합칠 때 함.
function grab(k){
  const src=upright(Beauty.ok?$('view'):v,k),sw=src.videoWidth||src.width,sh=src.videoHeight||src.height;
  const w=Math.round(Math.min(sw,sh*4/3)),h=Math.round(w*3/4);
  const cv=document.createElement('canvas');cv.width=w||900;cv.height=h||675;
  fitCut(cv.getContext('2d'),src,0,0,cv.width,cv.height,st.facing==='user');
  return cv;
}

/* ── 촬영 영상 녹화 ──
   셔터 직전 2~4초를 남기려고 녹화기를 2초마다 새로 켜고 2개까지만 유지.
   셔터를 누르면 가장 오래된 녹화기를 그 컷의 클립으로 씀. */
function recNew(){
  if(!MIME||!stream)return null;
  try{
    const src=Beauty.ok?$('view').captureStream(30):stream;
    const r=new MediaRecorder(src,{mimeType:MIME,videoBitsPerSecond:2.5e6}),parts=[];
    r.ondataavailable=e=>e.data.size&&parts.push(e.data);
    r.done=new Promise(res=>r.onstop=()=>res(new Blob(parts,{type:MIME})));
    r.start();return r;
  }catch(e){console.warn(e);return null}
}
function ringStop(){clearInterval(ringT);ringT=null;ring.forEach(r=>{try{r.stop()}catch(e){}});ring=[];$('rec').classList.remove('on')}
function ringStart(){
  ringStop();const r=recNew();if(!r)return;ring=[r];$('rec').classList.add('on');
  ringT=setInterval(()=>{const n=recNew();if(n)ring.push(n);while(ring.length>2){try{ring.shift().stop()}catch(e){}}},2000);
}
function takeClip(){const r=ring.shift();ringStop();if(!r)return null;try{r.stop()}catch(e){}return r.done}

function syncShots(n){
  $('shotCount').textContent=n+' / '+CUTS;const s2=$('shotCount2');if(s2)s2.textContent=n+' / '+CUTS;
  [...$('shotDots').children].forEach((d,i)=>d.classList.toggle('on',i<n));
}

/* ── 촬영: 셔터 버튼을 누를 때마다 한 장 (8장). 스페이스/엔터로도 찍힘 ── */
function session(){
  taken=[];shots=[];picked=[];clips=[];clipRot=[];shotN=0;vidReady=null;syncShots(0);
  $('shoot').textContent='셔터 · 1 / '+CUTS;$('shoot').disabled=!camReady;
  if(camReady)ringStart();
}
$('shoot').onclick=async()=>{
  if(busy||!camReady||shotN>=CUTS)return;
  busy=true;$('shoot').disabled=true;$('flip').disabled=true;
  const i=shotN++,k=Beauty.quarter();
  taken[i]=grab(k);clipFacing[i]=st.facing;clipRot[i]=k;
  const cp=takeClip();if(cp)cp.then(b=>clips[i]=b);
  $('flash').classList.add('on');requestAnimationFrame(()=>requestAnimationFrame(()=>$('flash').classList.remove('on')));
  syncShots(shotN);
  await sleep(450);
  busy=false;$('flip').disabled=false;
  if(shotN>=CUTS){buildPicks();go(4);return}
  ringStart();$('shoot').textContent='셔터 · '+(shotN+1)+' / '+CUTS;$('shoot').disabled=false;
};
document.addEventListener('keydown',e=>{if(step===3&&(e.code==='Space'||e.key==='Enter')&&!e.repeat){e.preventDefault();$('shoot').click()}});

/* ── 4장 고르기 ── */
function buildPicks(){
  picked=[];
  $('thumbs').innerHTML=taken.map((cv,i)=>`<button type="button" class="pick" data-i="${i}" aria-pressed="false" aria-label="${i+1}번째 컷 고르기"><img src="${cv.toDataURL('image/jpeg',.74)}" alt=""><span class="no"></span></button>`).join('');
  syncPicks();
}
function syncPicks(){
  [...$('thumbs').children].forEach((b,i)=>{
    const k=picked.indexOf(i);
    b.setAttribute('aria-pressed',String(k>=0));
    b.classList.toggle('dim',picked.length>=PICK&&k<0);
    b.querySelector('.no').textContent=k>=0?k+1:'';
  });
  $('pickCount').textContent=picked.length;
  $('toDeco').disabled=picked.length!==PICK;
  const L=LAYOUTS[st.layout];
  $('pickHint').textContent=picked.length===PICK?L.word+' 장을 다 골랐어요. 바꾸려면 하나를 빼 주세요.':'마음에 드는 순서대로 눌러 주세요. 고른 순서가 위에서부터 차례예요.';
}
$('thumbs').onclick=e=>{
  const b=e.target.closest('.pick');if(!b)return;
  const i=+b.dataset.i,k=picked.indexOf(i);
  if(k>=0)picked.splice(k,1);else if(picked.length<PICK)picked.push(i);else return;
  syncPicks();
};
$('reshoot').onclick=()=>go(3);
$('toDeco').onclick=()=>{shots=picked.map(i=>taken[i]);go(5)};

const art=(fx,W,H,TH,P,FOOT,L)=>{
  let s=11;const rnd=()=>{s=(s*9301+49297)%233280;return s/233280};
  const star=(x,y,r,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x,y-r);ctx.quadraticCurveTo(x+r*.14,y-r*.14,x+r,y);ctx.quadraticCurveTo(x+r*.14,y+r*.14,x,y+r);ctx.quadraticCurveTo(x-r*.14,y+r*.14,x-r,y);ctx.quadraticCurveTo(x-r*.14,y-r*.14,x,y-r);ctx.closePath();ctx.fill()};
  if(fx.startsWith('pat:')){const Q=PATS[fx.slice(4)];if(L==='fg')return;Q.d(ctx,W,H);
    ctx.fillStyle=Q.plate;ctx.beginPath();ctx.roundRect?ctx.roundRect(P,TH+10,W-2*P,FOOT-30,18):ctx.rect(P,TH+10,W-2*P,FOOT-30);ctx.fill();return}
  if(L!=='fg'){
    if(fx==='xmas'){
      ctx.fillStyle='#FBF4E6';ctx.fillRect(0,0,W,H);
      for(let x=0;x<W;x+=56){ctx.fillStyle='rgba(196,46,60,.27)';ctx.fillRect(x,0,28,H)}
      for(let y=0;y<H;y+=56){ctx.fillStyle='rgba(196,46,60,.27)';ctx.fillRect(0,y,W,28)}
      for(let x=28;x<W;x+=56){ctx.fillStyle='rgba(20,83,45,.36)';ctx.fillRect(x,0,2.5,H)}
      for(let y=28;y<H;y+=56){ctx.fillStyle='rgba(20,83,45,.36)';ctx.fillRect(0,y,W,2.5)}
      for(let x=14;x<W;x+=112){for(let y=14;y<H;y+=112){star(x,y,6,'rgba(255,251,240,.92)')}}
    }
    if(fx==='snow'){
      const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#14234A');g.addColorStop(.5,'#27407A');g.addColorStop(1,'#16264F');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
      for(let i=0;i<190;i++){ctx.fillStyle='rgba(255,255,255,'+(.25+rnd()*.55).toFixed(2)+')';ctx.beginPath();ctx.arc(rnd()*W,rnd()*H,1+rnd()*3.2,0,7);ctx.fill()}
      const flake=(cx,cy,r,a,rot)=>{ctx.save();ctx.translate(cx,cy);ctx.rotate(rot);ctx.strokeStyle='rgba(232,244,255,'+a+')';ctx.lineCap='round';ctx.lineWidth=Math.max(2.2,r*.06);
        for(let k=0;k<6;k++){ctx.rotate(Math.PI/3);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-r);ctx.moveTo(0,-r*.58);ctx.lineTo(-r*.26,-r*.8);ctx.moveTo(0,-r*.58);ctx.lineTo(r*.26,-r*.8);ctx.stroke()}
        ctx.restore()};
      flake(92,TH+FOOT*.52,50,.9,.2);flake(W-96,TH+FOOT*.48,56,.92,0);flake(W-198,TH+FOOT*.24,22,.6,.5);flake(190,TH+FOOT*.86,20,.6,.9);
      flake(96,TH+FOOT*.88,15,.58,.3);flake(W-84,TH+FOOT*.86,14,.5,.7);
    }
    if(fx==='pan'){
      const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#1C3F47');g.addColorStop(.42,'#132B33');g.addColorStop(1,'#0C1D24');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
      for(let i=0;i<170;i++){ctx.fillStyle='rgba(255,244,214,'+(.2+rnd()*.6).toFixed(2)+')';ctx.beginPath();ctx.arc(rnd()*W,rnd()*H,1+rnd()*2.6,0,7);ctx.fill()}
      ctx.fillStyle='rgba(7,18,22,.6)';ctx.beginPath();ctx.moveTo(0,H);ctx.lineTo(0,TH+FOOT*.82);ctx.quadraticCurveTo(W*.16,TH+FOOT*.68,W*.32,TH+FOOT*.86);ctx.quadraticCurveTo(W*.46,TH+FOOT*.98,W*.6,H);ctx.closePath();ctx.fill();
      ctx.fillStyle='rgba(7,18,22,.82)';ctx.beginPath();ctx.moveTo(W,H);ctx.lineTo(W,TH+FOOT*.78);ctx.quadraticCurveTo(W*.86,TH+FOOT*.66,W*.72,TH+FOOT*.86);ctx.quadraticCurveTo(W*.6,TH+FOOT*.99,W*.46,H);ctx.closePath();ctx.fill();
      const ex=W-122,ey=TH+FOOT*.3;
      for(let i=0;i<=30;i++){const t=i/30,x=182+t*(ex-236),y=TH+FOOT*.9-t*(TH+FOOT*.56)+Math.sin(t*Math.PI*2.1)*34;star(x,y,2.5+t*6,'rgba(255,226,150,'+(.22+t*.62).toFixed(2)+')')}
      star(ex,ey,30,'#FFE7A8');star(ex-70,TH+FOOT*.4,11,'#FFF3D6');star(ex+46,TH+FOOT*.43,7,'#FFF3D6');star(ex-22,TH+FOOT*.2,8,'#FFE7A8');
    }
    if(fx==='tink'){
      ctx.fillStyle='#FFF6DC';ctx.fillRect(0,0,W,H);
      const rg=ctx.createRadialGradient(W-170,TH+FOOT*.58,10,W-170,TH+FOOT*.58,230);rg.addColorStop(0,'rgba(255,206,98,.72)');rg.addColorStop(1,'rgba(255,206,98,0)');ctx.fillStyle=rg;ctx.fillRect(0,TH,W,FOOT);
      const g2=ctx.createRadialGradient(0,0,20,0,0,320);g2.addColorStop(0,'rgba(255,214,120,.4)');g2.addColorStop(1,'rgba(255,214,120,0)');ctx.fillStyle=g2;ctx.fillRect(0,0,W,TH*.4);
      for(let i=0;i<=26;i++){const t=i/26,x=118+t*(W-330),y=TH+FOOT*.84-t*(TH+FOOT*.38)+Math.sin(t*Math.PI*1.5)*36;star(x,y,2.4+t*5.4,'rgba(232,166,32,'+(.25+t*.6).toFixed(2)+')')}
      star(102,TH+FOOT*.34,13,'#E8B33A');star(164,TH+FOOT*.2,7,'#F0C45A');star(W-84,TH+FOOT*.26,11,'#E8B33A');star(W-64,TH+FOOT*.84,7,'#F0C45A');
    }
    if(fx==='pino'){
      ctx.fillStyle='#F6E3C2';ctx.fillRect(0,0,W,H);
      const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'rgba(210,146,74,.3)');g.addColorStop(.2,'rgba(246,227,194,0)');g.addColorStop(1,'rgba(190,132,72,.26)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
      ctx.strokeStyle='rgba(150,96,44,.2)';ctx.lineWidth=3;
      for(let k=0;k<4;k++){ctx.beginPath();for(let x=0;x<=W;x+=20){const y=TH+FOOT*.34+k*46+Math.sin(x*.006+k*.7)*11;x===0?ctx.moveTo(x,y):ctx.lineTo(x,y)}ctx.stroke()}
      const st=(x,y,r,c,rot)=>{ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.fillStyle=c;ctx.beginPath();for(let k=0;k<10;k++){const a=k*Math.PI/5-Math.PI/2,rr=k%2?r*.46:r;ctx.lineTo(Math.cos(a)*rr,Math.sin(a)*rr)}ctx.closePath();ctx.fill();
        ctx.fillStyle='rgba(255,255,255,.35)';ctx.beginPath();ctx.arc(-r*.18,-r*.2,r*.16,0,7);ctx.fill();ctx.restore()};
      st(W-108,TH+FOOT*.44,28,'#7FA8D9',.16);st(W-190,TH+FOOT*.72,13,'#E2725B',.3);st(W*.5,TH+FOOT*.18,10,'#E2725B',.2);st(W-84,TH+FOOT*.84,14,'#F2C230',-.2);
    }
    return;
  }
  /* ── 앞면 장식: 첫 컷 위쪽 가장자리로 캐릭터가 빼꼼 ── */
  if(fx==='xmas'){
    const holly=(x,y,fl)=>{for(let k=0;k<3;k++){ctx.save();ctx.translate(x,y);ctx.rotate(fl*(k-1)*.78-.15);ctx.fillStyle=k===1?'#1F6B45':'#2A8455';ctx.beginPath();ctx.ellipse(0,-24,9,24,0,0,7);ctx.fill();ctx.strokeStyle='rgba(255,255,255,.3)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,-44);ctx.lineTo(0,-6);ctx.stroke();ctx.restore()}
      ctx.fillStyle='#C6303C';ctx.beginPath();ctx.arc(x-10,y+4,7,0,7);ctx.arc(x+10,y+4,7,0,7);ctx.arc(x,y+15,7,0,7);ctx.fill();
      ctx.fillStyle='rgba(255,255,255,.55)';ctx.beginPath();ctx.arc(x-12,y+2,2,0,7);ctx.arc(x+8,y+2,2,0,7);ctx.fill()};
    holly(P+52,P+14,1);holly(W-P-52,P+14,-1);
    ctx.fillStyle='#C6303C';ctx.beginPath();ctx.moveTo(P+26,P+30);ctx.quadraticCurveTo(P+58,P+2,P+92,P+30);ctx.quadraticCurveTo(P+58,P+24,P+26,P+30);ctx.fill();
  }
  if(fx==='snow'){
    const flake=(cx,cy,r,a,rot)=>{ctx.save();ctx.translate(cx,cy);ctx.rotate(rot);ctx.shadowColor='rgba(180,220,255,.9)';ctx.shadowBlur=r*.6;ctx.strokeStyle='rgba(240,248,255,'+a+')';ctx.lineCap='round';ctx.lineWidth=Math.max(2,r*.075);
      for(let k=0;k<6;k++){ctx.rotate(Math.PI/3);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-r);ctx.moveTo(0,-r*.6);ctx.lineTo(-r*.28,-r*.82);ctx.moveTo(0,-r*.6);ctx.lineTo(r*.28,-r*.82);ctx.stroke()}
      ctx.restore()};
    flake(P+40,P+34,26,.95,.3);flake(W-P-44,P+40,32,.95,0);flake(W-P-116,P+20,14,.7,.9);
  }
  if(fx==='pan'){
    const px=P+128,ey=P+8;
    ctx.fillStyle='#2E8B57';ctx.beginPath();ctx.moveTo(px-34,ey-26);ctx.quadraticCurveTo(px-8,ey-62,px+22,ey-64);ctx.quadraticCurveTo(px+34,ey-40,px+36,ey-26);ctx.quadraticCurveTo(px,ey-16,px-34,ey-26);ctx.closePath();ctx.fill();
    ctx.fillStyle='#267A4B';ctx.beginPath();ctx.ellipse(px,ey-24,36,8,0,0,7);ctx.fill();
    ctx.fillStyle='#F4CFA6';ctx.beginPath();ctx.ellipse(px,ey,31,32,0,0,7);ctx.fill();
    ctx.fillStyle='#7A4A24';ctx.beginPath();ctx.arc(px,ey+2,31,Math.PI*1.02,Math.PI*1.98);ctx.fill();
    ctx.fillStyle='#2E2018';ctx.beginPath();ctx.arc(px-11,ey+1,3.6,0,7);ctx.arc(px+11,ey+1,3.6,0,7);ctx.fill();
    ctx.fillStyle='rgba(226,106,90,.42)';ctx.beginPath();ctx.arc(px-19,ey+10,5.4,0,7);ctx.arc(px+19,ey+10,5.4,0,7);ctx.fill();
    ctx.strokeStyle='#8A4B2A';ctx.lineWidth=3;ctx.lineCap='round';ctx.beginPath();ctx.arc(px,ey+12,6,.15*Math.PI,.85*Math.PI);ctx.stroke();
    ctx.fillStyle='#D9483B';ctx.beginPath();ctx.moveTo(px+14,ey-58);ctx.quadraticCurveTo(px+52,ey-96,px+82,ey-92);ctx.quadraticCurveTo(px+58,ey-68,px+26,ey-46);ctx.closePath();ctx.fill();
    ctx.strokeStyle='rgba(255,236,214,.55)';ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(px+22,ey-56);ctx.quadraticCurveTo(px+54,ey-80,px+74,ey-88);ctx.stroke();
    ctx.fillStyle='#F4CFA6';ctx.beginPath();ctx.ellipse(px-46,ey+14,13,10,-.3,0,7);ctx.ellipse(px+46,ey+14,13,10,.3,0,7);ctx.fill();
    for(let i=0;i<=24;i++){const t=i/24,x=px+96+t*(W-2*P-260),y=ey+30+Math.sin(t*Math.PI*1.8)*36;star(x,y,2+t*4,'rgba(255,226,150,'+(.75-t*.45).toFixed(2)+')')}
  }
  if(fx==='tink'){
    const tx=W-P-136,ey=P+8;
    ctx.fillStyle='rgba(255,255,255,.9)';
    ctx.beginPath();ctx.ellipse(tx-34,ey-30,34,15,-.78,0,7);ctx.fill();
    ctx.beginPath();ctx.ellipse(tx+34,ey-30,34,15,.78,0,7);ctx.fill();
    ctx.fillStyle='rgba(255,224,140,.78)';ctx.beginPath();ctx.ellipse(tx-24,ey-4,20,9,-.36,0,7);ctx.fill();ctx.beginPath();ctx.ellipse(tx+24,ey-4,20,9,.36,0,7);ctx.fill();
    ctx.fillStyle='#F6D9B8';ctx.beginPath();ctx.ellipse(tx,ey,29,30,0,0,7);ctx.fill();
    ctx.fillStyle='#E8C158';ctx.beginPath();ctx.arc(tx-24,ey-14,10,0,7);ctx.arc(tx+24,ey-14,10,0,7);ctx.fill();
    ctx.fillStyle='#E8C158';ctx.beginPath();ctx.arc(tx,ey-28,15,Math.PI,0);ctx.fill();ctx.beginPath();ctx.arc(tx,ey-44,9,0,7);ctx.fill();
    ctx.fillStyle='#2E2018';ctx.beginPath();ctx.arc(tx-10,ey+2,3.6,0,7);ctx.arc(tx+10,ey+2,3.6,0,7);ctx.fill();
    ctx.fillStyle='rgba(226,106,90,.46)';ctx.beginPath();ctx.arc(tx-18,ey+10,5.4,0,7);ctx.arc(tx+18,ey+10,5.4,0,7);ctx.fill();
    ctx.strokeStyle='#8A4B2A';ctx.lineWidth=3;ctx.lineCap='round';ctx.beginPath();ctx.arc(tx,ey+12,6,.15*Math.PI,.85*Math.PI);ctx.stroke();
    ctx.fillStyle='#F6D9B8';ctx.beginPath();ctx.ellipse(tx-44,ey+16,13,10,-.3,0,7);ctx.ellipse(tx+44,ey+16,13,10,.3,0,7);ctx.fill();
    for(let i=0;i<=24;i++){const t=i/24,x=tx-96-t*(W-2*P-260),y=ey+30+Math.sin(t*Math.PI*1.8)*36;star(x,y,2+t*4,'rgba(232,166,32,'+(.75-t*.45).toFixed(2)+')')}
  }
  if(fx==='pino'){
    const nx=P+124,ey=P+8;
    ctx.strokeStyle='#D99A52';ctx.lineWidth=14;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(nx+24,ey+6);ctx.lineTo(nx+112,ey+10);ctx.stroke();
    ctx.strokeStyle='#B97A36';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(nx+30,ey+12);ctx.lineTo(nx+110,ey+16);ctx.stroke();
    ctx.fillStyle='#F7D9B4';ctx.beginPath();ctx.ellipse(nx,ey,31,32,0,0,7);ctx.fill();
    ctx.fillStyle='#F2C230';ctx.beginPath();ctx.moveTo(nx-34,ey-20);ctx.quadraticCurveTo(nx-6,ey-62,nx+20,ey-74);ctx.quadraticCurveTo(nx+28,ey-42,nx+34,ey-20);ctx.quadraticCurveTo(nx,ey-12,nx-34,ey-20);ctx.closePath();ctx.fill();
    ctx.fillStyle='#2F6FB5';ctx.beginPath();ctx.moveTo(nx-31,ey-30);ctx.quadraticCurveTo(nx,ey-22,nx+31,ey-30);ctx.lineTo(nx+34,ey-20);ctx.quadraticCurveTo(nx,ey-12,nx-34,ey-20);ctx.closePath();ctx.fill();
    ctx.fillStyle='#3A2A1E';ctx.beginPath();ctx.ellipse(nx-11,ey,3.8,6,0,0,7);ctx.ellipse(nx+11,ey,3.8,6,0,0,7);ctx.fill();
    ctx.fillStyle='rgba(226,106,90,.42)';ctx.beginPath();ctx.arc(nx-19,ey+11,5.4,0,7);ctx.arc(nx+19,ey+11,5.4,0,7);ctx.fill();
    ctx.strokeStyle='#8A4B2A';ctx.lineWidth=3.2;ctx.beginPath();ctx.arc(nx,ey+12,7,.15*Math.PI,.85*Math.PI);ctx.stroke();
    ctx.fillStyle='#F7D9B4';ctx.beginPath();ctx.ellipse(nx-46,ey+16,13,10,-.3,0,7);ctx.ellipse(nx+46,ey+16,13,10,.3,0,7);ctx.fill();
    for(let i=0;i<=20;i++){const t=i/20,x=nx+124+t*(W-2*P-330),y=ey+34+Math.sin(t*Math.PI*2.2)*30;star(x,y,2+t*4,'rgba(242,194,48,'+(.8-t*.45).toFixed(2)+')')}
  }
};
// 프레임 한 장 그리기. 사진(render)과 영상(makeVideo)이 같이 씀.
// cv: 그릴 캔버스, K: 배율, cut(g,i,x,y,w,h): 칸 하나 그리기 (없으면 false 반환)
function paint(cv,K,cut){
  const prev=ctx;ctx=cv.getContext('2d');
  const F=FRAMES[st.frame],bg=F[0],ink=F[1],fx=F[3],L=LAYOUTS[st.layout],P=46,G=28,CW=L.cw,PH=L.ch,FOOT=200;
  const W=P*2+L.cols*CW+(L.cols-1)*G,TH=P+L.rows*PH+(L.rows-1)*G;
  const ink6=ink.length===4?'#'+[...ink.slice(1)].map(ch=>ch+ch).join(''):ink.slice(0,7);
  const cw=Math.round(W*K),chh=Math.round((TH+FOOT)*K);if(cv.width!==cw||cv.height!==chh){cv.width=cw;cv.height=chh}
  ctx.setTransform(K,0,0,K,0,0);ctx.globalAlpha=1;ctx.textAlign='center';ctx.textBaseline='middle';
  if(fx)art(fx,W,TH+FOOT,TH,P,FOOT);else{ctx.fillStyle=bg;ctx.fillRect(0,0,W,TH+FOOT)}
  for(let i=0;i<L.n;i++){
    const x=P+(i%L.cols)*(CW+G),y=P+Math.floor(i/L.cols)*(PH+G);
    ctx.filter=FILTERS[st.filter][1];const drew=cut(ctx,i,x,y,CW,PH);ctx.filter='none';
    if(drew!==false);
    else{
      ctx.fillStyle=ink6+'12';ctx.fillRect(x,y,CW,PH);
      ctx.fillStyle=ink6+'55';ctx.font='400 72px "Gowun Batang", serif';
      ctx.fillText('0'+(i+1),x+CW/2,y+PH/2);
    }
  }
  if(fx)art(fx,W,TH+FOOT,TH,P,FOOT,'fg');
  const cap=$('caption').value.trim();
  ctx.fillStyle=ink;
  ctx.font='500 20px "Plex Mono", monospace';ctx.globalAlpha=.62;
  ctx.fillText('P H O T O   S I G N A T U R E',W/2,TH+FOOT*.17);
  ctx.globalAlpha=1;
  ctx.font='400 62px "Gowun Batang", serif';
  ctx.fillText(cap||'Screen studio',W/2,TH+FOOT*.44);
  const d=new Date(),ds=`${d.getFullYear()}.${String(d.getMonth()+1).padStart(2,'0')}.${String(d.getDate()).padStart(2,'0')}`;
  const my=TH+FOOT*.79;
  ctx.font='500 24px "Plex Mono", monospace';
  const tw=ctx.measureText(ds).width;
  ctx.globalAlpha=.6;ctx.fillText(ds,W/2,my);
  ctx.beginPath();ctx.lineWidth=1.5;ctx.strokeStyle=ink;ctx.globalAlpha=.4;
  ctx.moveTo(W/2-tw/2-36,my);ctx.lineTo(W/2-tw/2-104,my);
  ctx.moveTo(W/2+tw/2+36,my);ctx.lineTo(W/2+tw/2+104,my);ctx.stroke();
  ctx.globalAlpha=1;ctx.setTransform(1,0,0,1,0,0);ctx=prev;
}
function render(){
  paint(c,1,(g,i,x,y,w,h)=>shots[i]?fitCut(g,shots[i],x,y,w,h,false):false);
  $('result').src=c.toDataURL('image/jpeg',.92);
  $('result').style.maxHeight=(step===6||step===7)?'min(44vh,400px)':'';
  const sb=$('save');if(sb)sb.disabled=!shots.some(Boolean);
}

/* ── 저장 ── */
function saveBlob(blob,name){
  const f=new File([blob],name,{type:blob.type||'application/octet-stream'});
  const dl=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)};
  if(navigator.canShare&&navigator.canShare({files:[f]})&&/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)){navigator.share({files:[f],title:name}).catch(e=>{if(e.name!=='AbortError')dl()});return}
  dl();
}
// 저장은 미리보기의 2배 크기로 다시 그림 (인쇄해도 안 깨지게)
let hiBlob=null;
function prepPhoto(){hiBlob=null;const hc=document.createElement('canvas');paint(hc,2,(g,i,x,y,w,h)=>shots[i]?fitCut(g,shots[i],x,y,w,h,false):false);hc.toBlob(b=>hiBlob=b,'image/jpeg',.95)}
$('save').onclick=()=>{const name='screen-studio_'+LAYOUTS[st.layout].id+'_'+Date.now()+'.jpg';if(hiBlob)saveBlob(hiBlob,name);else c.toBlob(b=>saveBlob(b,name),'image/jpeg',.92)};
// 고른 네 컷의 셔터 직전 영상을 프레임 안에서 같이 틀어 영상 파일 하나로 만듦.
// 저장 화면에 들어오면 미리 만들어 둠 → 버튼 누르면 사진처럼 바로 다운로드.
async function makeVideo(){
  const box=document.createElement('div');box.style.cssText='position:fixed;left:0;top:0;width:2px;height:2px;opacity:0;pointer-events:none;overflow:hidden';document.body.appendChild(box);
  const vids=picked.map(i=>{const e=document.createElement('video');e.muted=true;e.playsInline=true;e.setAttribute('playsinline','');e.preload='auto';e.src=URL.createObjectURL(clips[i]);box.appendChild(e);return e});
  await Promise.all(vids.map(e=>e.play().catch(()=>{})));
  await Promise.race([Promise.all(vids.map(e=>e.readyState>=2?0:new Promise(r=>e.addEventListener('loadeddata',r,{once:true})))),sleep(4000)]);
  vids.forEach(e=>{e.pause();try{e.currentTime=0}catch(_){}});
  const rc=vids.map(()=>document.createElement('canvas'));
  const cv=document.createElement('canvas');
  const draw=()=>paint(cv,.6,(g,i,x,y,w,h)=>{const e=vids[i];if(!e.videoWidth)return false;const j=picked[i];
    return fitCut(g,upright(e,clipRot[j],rc[i]),x,y,w,h,clipFacing[j]==='user')});
  draw();
  const rec=new MediaRecorder(cv.captureStream(30),{mimeType:MIME,videoBitsPerSecond:4e6}),parts=[];
  rec.ondataavailable=e=>e.data.size&&parts.push(e.data);
  const done=new Promise(r=>rec.onstop=r);
  rec.start();
  await Promise.all(vids.map(e=>e.play().catch(()=>{})));
  let live=true;(function loop(){draw();if(live)requestAnimationFrame(loop)})();
  await Promise.race([Promise.all(vids.map(e=>e.ended?0:new Promise(r=>e.addEventListener('ended',r,{once:true})))),sleep(8000)]);
  draw();await sleep(300);live=false;rec.stop();await done;
  vids.forEach(e=>URL.revokeObjectURL(e.src));box.remove();
  return new Blob(parts,{type:MIME});
}
async function prepVideo(){
  const b=$('saveVideo');
  if(!MIME){b.disabled=true;$('vidInfo').textContent='이 브라우저는 영상 녹화를 지원하지 않아요';return}
  const key=picked.join()+'|'+st.layout+'|'+st.frame+'|'+$('caption').value;
  if(vidReady&&vidReady.key===key){b.disabled=false;$('vidInfo').textContent=LAYOUTS[st.layout].word+' 컷 영상 준비됐어요';return}
  b.disabled=true;vidReady=null;$('vidInfo').textContent='영상 만드는 중이에요…';
  for(let t=0;t<30&&!picked.every(i=>clips[i]);t++)await sleep(100);
  if(!picked.every(i=>clips[i])){$('vidInfo').textContent='녹화된 영상이 없어요';return}
  try{const blob=await makeVideo();if(step!==6)return;vidReady={key,blob};window._lastVideo=blob;b.disabled=false;$('vidInfo').textContent=LAYOUTS[st.layout].word+' 컷 영상 준비됐어요'}
  catch(e){console.warn(e);$('vidInfo').textContent='영상을 만들지 못했어요'}
}
// 사진이랑 똑같은 방식으로 저장 (미리 만들어 둬서 누르면 바로 저장됨)
$('saveVideo').onclick=()=>{if(vidReady)saveBlob(vidReady.blob,'screen-studio_clip_'+Date.now()+(MIME.includes('mp4')?'.mp4':'.webm'))};

/* ── 시작 ── */
sw($('frames'),FRAMES,'frame');
$('caption').oninput=render;
if(!MIME){$('saveVideo').textContent='영상 저장 (지원 안 됨)';$('saveNote').textContent='이 브라우저는 영상 녹화를 지원하지 않아 사진만 저장돼요.'}
// 규격 고르기
function setLayout(i){
  st.layout=i;const L=LAYOUTS[i];PICK=L.n;
  [...$('layouts').children].forEach((b,k)=>b.setAttribute('aria-pressed',k===i));
  $('pickMax').textContent=L.n;$('pickTitle').innerHTML='여덟 장 중에<br>'+L.word+' 장을 골라요';
  $('result').alt='완성된 '+L.word+' 컷';$('thumbs').classList.toggle('n3',L.n===3);render();
}
$('layouts').innerHTML=LAYOUTS.map((L,i)=>`<button type="button" data-i="${i}" aria-pressed="${i===st.layout}">${L.name}</button>`).join('');
$('layouts').onclick=e=>{const b=e.target.closest('button');if(b)setLayout(+b.dataset.i)};
// 처음으로: 다음 사람이 바로 찍을 수 있게 초기화 (규격·프레임은 그대로)
$('restart').onclick=()=>{taken=[];shots=[];picked=[];clips=[];vidReady=null;hiBlob=null;$('caption').value='';$('thumbs').innerHTML='';render();go(1)};
go(1);
render();
document.fonts?.ready.then(render);
// 뷰티 보정: 항상 자동 (눈·턱 35%, 피부 40%)
if(Beauty.init(v,$('view')))stageEl.classList.add('fx');
Beauty.set({eye:.35,jaw:.35,skin:.4});
start();
}
