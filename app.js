// Screen studio — 촬영 흐름
// 1 시작(카메라·보정) → 3 촬영(셔터 버튼 8컷·영상) → 4 네 장 고르기 → 5 꾸미기 → 6 저장
// (내부 번호는 그대로, 화면에 보이는 번호는 타이머 단계를 뺀 01~05)
{
const $=id=>document.getElementById(id);
const v=$('v'),c=$('c');let ctx=c.getContext('2d');
const FILTERS=[['원본','none'],['흑백','grayscale(1) contrast(1.1)'],['뽀샤시','brightness(1.12) saturate(1.1) contrast(.92)'],['따뜻','sepia(.3) saturate(1.2)'],['쿨톤','hue-rotate(-12deg) saturate(.9) brightness(1.05)']];
const FRAMES=[['#ffffff','#1F1F1F','화이트'],['#111111','#F4F4F4','블랙'],['#ffd6e0','#7a2a45','핑크'],['#cfe8ff','#1d3f66','스카이'],['','#FFF6EC','로열 스튜어트','xmas'],['radial-gradient(circle at 30% 32%,#fff 0 2px,transparent 2.4px),radial-gradient(circle at 72% 70%,#fff 0 1.6px,transparent 2px),#1B2D56','#EAF3FF','눈 결정','snow'],['#1F3A34','#FFF3D6','피터팬','pan'],['#FFE08A','#5C4310','팅커벨','tink'],['#E9C48F','#5A3A1E','피노키오','pino']];
/* ── 무늬 프레임 (태우가 핀터레스트에서 고른 느낌을 직접 그림) ── */
// 각 무늬: base(바탕), plate(하단 글씨 뒤 판), d(g,W,H) 전체 칠하기
const PATS={
  // 2번: 연회색 둥근 마름모 타일 + 꼭짓점마다 검은 점
  mesh:{base:'#EDEDED',plate:'#F6F6F6',d(g,W,H){g.fillStyle='#E6E6E6';g.fillRect(0,0,W,H);const a=19;g.save();g.rotate(Math.PI/4);const R=(W+H);
    for(let i=-R/a;i<R/a;i++)for(let j=-R/a;j<R/a;j++){const x=i*a,y=j*a;g.fillStyle='#F7F7F7';g.beginPath();g.roundRect?g.roundRect(x+1.6,y+1.6,a-3.2,a-3.2,5):g.rect(x+1.6,y+1.6,a-3.2,a-3.2);g.fill();
      g.strokeStyle='rgba(60,60,60,.38)';g.lineWidth=1;g.stroke()}
    g.fillStyle='#111';for(let i=-R/a;i<R/a;i++)for(let j=-R/a;j<R/a;j++)g.fillRect(i*a-2.6,j*a-2.6,5.2,5.2);g.restore()}},
  // 5번: 흰 바탕, 살짝 흔들리는 하늘색 세로줄 위에 리본
  ribbon:{base:'#FFFFFC',plate:'#FFFFFC',d(g,W,H){g.fillStyle='#FFFFFC';g.fillRect(0,0,W,H);const sx=58,sy=92,col='#A4B9DB';
    g.strokeStyle=col;g.lineWidth=2.4;g.lineCap='round';let n=0;
    for(let x=sx/2-sx;x<W+sx;x+=sx,n++){g.beginPath();for(let y=-10;y<=H+10;y+=8){const xx=x+Math.sin(y*.021+n*1.7)*1.6+Math.sin(y*.07+n)*.6;y>-10?g.lineTo(xx,y):g.moveTo(xx,y)}g.stroke()}
    const bow=(x,y)=>{g.save();g.translate(x,y);g.fillStyle=col;g.strokeStyle=col;g.lineJoin='round';
      for(const f of[-1,1]){g.beginPath();g.moveTo(0,0);g.bezierCurveTo(f*5,-9,f*15,-11,f*17,-5);g.bezierCurveTo(f*18,0,f*14,4,f*5,2);g.closePath();g.fill();
        g.strokeStyle='#FFFFFC';g.lineWidth=1.3;g.beginPath();g.moveTo(f*4,-1);g.quadraticCurveTo(f*10,-6,f*14,-4);g.stroke();
        g.strokeStyle=col;g.lineWidth=3;g.beginPath();g.moveTo(f*1,2);g.quadraticCurveTo(f*6,8,f*12,13);g.stroke();
        g.lineWidth=1;g.beginPath();g.moveTo(f*12,13);g.lineTo(f*14,11);g.lineTo(f*13.5,15.5);g.closePath();g.fill()}
      g.beginPath();g.ellipse(0,0,3.4,3,0,0,7);g.fill();g.restore()};
    n=0;for(let x=sx/2-sx;x<W+sx;x+=sx,n++)for(let y=(n%2?sy/2:0)+20;y<H+sy;y+=sy)bow(x+Math.sin(y*.021+n*1.7)*1.6,y)}},
  // 7번 중 1번(고리솟대 소슬문): Y자 띠 + 둥근 고리 + 가운데 꽃
  sosul:{base:'#1E6A90',plate:'#1E6A90',d(g,W,H){g.fillStyle='#1E6A90';g.fillRect(0,0,W,H);
    g.fillStyle='rgba(255,255,255,.035)';for(let y=0;y<H;y+=3)g.fillRect(0,y,W,1);
    const s=132,h=s*Math.sqrt(3)/2,C=[],BG='#1E6A90',WH='rgba(255,255,255,.92)';
    for(let j=-1,r=0;j*h<H+h;j++,r++)for(let i=-1;i*s<W+s;i++)C.push([i*s+(r%2?s/2:0),j*h]);
    const dbl=(path,w)=>{g.lineCap='butt';g.strokeStyle=WH;g.lineWidth=w+3.2;path();g.stroke();g.strokeStyle=BG;g.lineWidth=w;path();g.stroke()};
    const BW=18,R=s/2,rv=s/Math.sqrt(3);
    // 둥근 고리 (이웃 고리와 맞닿음)
    for(const[x,y]of C)dbl(()=>{g.beginPath();g.arc(x,y,R-6,0,7)},10);
    // Y자 띠: 육각 꼭짓점끼리 잇는 띠 (고리 위로 지나감)
    for(const[x,y]of C)for(let k=0;k<6;k++){const a1=Math.PI/6+k*Math.PI/3,a2=a1+Math.PI/3;if(k>2)continue;
      dbl(()=>{g.beginPath();g.moveTo(x+Math.cos(a1)*rv,y+Math.sin(a1)*rv);g.lineTo(x+Math.cos(a2)*rv,y+Math.sin(a2)*rv)},BW)}
    for(const[x,y]of C)for(const k of[1,3,5]){const a=Math.PI/6+k*Math.PI/3;g.fillStyle=BG;g.beginPath();g.arc(x+Math.cos(a)*rv,y+Math.sin(a)*rv,BW/2+.5,0,7);g.fill();
      g.fillStyle=BG;}
    for(const[x,y]of C)for(const k of[0,2,4]){const a=Math.PI/6+k*Math.PI/3;g.fillStyle=BG;g.beginPath();g.arc(x+Math.cos(a)*rv,y+Math.sin(a)*rv,BW/2+.5,0,7);g.fill()}
    // 띠와 고리가 만나는 곳의 띠고리
    for(const[x,y]of C)for(let k=0;k<3;k++){const a=k*Math.PI/3,mx=x+Math.cos(a)*R,my=y+Math.sin(a)*R;g.save();g.translate(mx,my);g.rotate(a);
      g.fillStyle=BG;g.fillRect(-11,-BW*.8,22,BW*1.6);g.strokeStyle=WH;g.lineWidth=1.6;g.strokeRect(-11,-BW*.8,22,BW*1.6);g.restore()}
    // 가운데 꽃
    g.strokeStyle=WH;g.lineWidth=1.6;
    for(const[x,y]of C){for(let k=0;k<6;k++){const a=k*Math.PI/3-Math.PI/2;g.save();g.translate(x,y);g.scale(1.4,1.4);g.rotate(a);g.beginPath();g.moveTo(0,-7);g.bezierCurveTo(9,-12,11,-22,0,-27);g.bezierCurveTo(-11,-22,-9,-12,0,-7);g.stroke();
        g.beginPath();g.moveTo(0,-11);g.bezierCurveTo(4.5,-14,5.5,-19,0,-22);g.bezierCurveTo(-5.5,-19,-4.5,-14,0,-11);g.stroke();g.restore()}
      g.beginPath();g.arc(x,y,8,0,7);g.stroke()}}},
  // 12번: 크림 + 먼지 낀 하늘색 같은 폭 세로 줄
  stripe:{base:'#F3F0DF',plate:'#F3F0DF',d(g,W,H){g.fillStyle='#F3F0DF';g.fillRect(0,0,W,H);g.fillStyle='#B6C9D8';for(let x=0;x<W;x+=30)g.fillRect(x,0,15,H)}},
  // 22번: 검정 바탕, 둥근 壽 무늬 주위로 구름 같은 박쥐가 빙 돌아감 (베이지)
  bok:{base:'#0F0E0D',plate:'#0F0E0D',d(g,W,H){g.fillStyle='#0F0E0D';g.fillRect(0,0,W,H);const C='#D9CCA6',sx=150,sy=136;
    const med=(x,y)=>{g.save();g.translate(x,y);g.strokeStyle=C;g.fillStyle=C;g.lineWidth=3;g.beginPath();g.arc(0,0,22,0,7);g.stroke();
      g.save();g.beginPath();g.arc(0,0,20.5,0,7);g.clip();g.lineWidth=2.6;g.beginPath();
      for(const yy of[-13,-6,1,8,15]){g.moveTo(-24,yy);g.lineTo(24,yy)}
      g.moveTo(0,-24);g.lineTo(0,-7);g.moveTo(-10,-7);g.lineTo(-10,1);g.moveTo(10,-7);g.lineTo(10,1);g.moveTo(-6,9);g.lineTo(-6,17);g.moveTo(6,9);g.lineTo(6,17);g.moveTo(-15,1);g.lineTo(-15,9);g.moveTo(15,1);g.lineTo(15,9);g.stroke();
      g.restore();g.restore()};
    const bat=(x,y,rot)=>{g.save();g.translate(x,y);g.rotate(rot);g.scale(.95,.95);g.fillStyle=C;
      g.beginPath();g.ellipse(0,3,4.6,8,0,0,7);g.fill();g.beginPath();g.arc(0,-6,4,0,7);g.fill();
      for(const f of[-1,1]){g.save();g.scale(f,1);g.beginPath();g.moveTo(3,-4);
        g.bezierCurveTo(8,-14,18,-19,27,-15);g.bezierCurveTo(34,-12,33,-4,28,-3);
        g.quadraticCurveTo(32,3,26,6);g.quadraticCurveTo(26,12,19,10);g.quadraticCurveTo(16,15,11,11);g.quadraticCurveTo(7,13,4,8);g.closePath();g.fill();
        g.strokeStyle='#0F0E0D';g.lineWidth=1.5;g.lineCap='round';
        g.beginPath();g.arc(27,-9,3.2,Math.PI*.9,Math.PI*2.4);g.stroke();
        g.beginPath();g.moveTo(7,-5);g.quadraticCurveTo(15,-12,23,-11);g.stroke();
        g.beginPath();g.moveTo(8,1);g.quadraticCurveTo(16,-3,24,1);g.stroke();
        g.beginPath();g.moveTo(9,6);g.quadraticCurveTo(14,4,18,7);g.stroke();g.restore()}
      g.fillStyle='#0F0E0D';g.beginPath();g.arc(-1.7,-6.5,1,0,7);g.arc(1.7,-6.5,1,0,7);g.fill();g.restore()};
    let r=0;for(let y=sy/2-sy;y<H+sy;y+=sy,r++)for(let x=(r%2?sx/2:0)-sx;x<W+sx;x+=sx){med(x,y);for(let k=0;k<4;k++){const a=Math.PI/4+k*Math.PI/2+(r%2?.18:-.18);bat(x+Math.cos(a)*54,y+Math.sin(a)*50,a+Math.PI/2)}}}},
};
const patSwatch=k=>{const cv=document.createElement('canvas');cv.width=cv.height=120;const g=cv.getContext('2d');g.scale(.55,.55);PATS[k].d(g,220,220);return`url(${cv.toDataURL()}) center/cover`};
FRAMES.push(['mesh','#1F1F1F','망사'],['ribbon','#3A5A8C','리본'],['sosul','#FFFFFF','소슬문'],['stripe','#2D4B6E','스트라이프'],['bok','#E2C27E','복 무늬']);
FRAMES.forEach(f=>{if(PATS[f[0]]){f[3]='pat:'+f[0];f[0]=patSwatch(f[0])}});
/* ── 로열 스튜어트 타탄: 빨강 바탕 · 한 셋트 300px · 2/2 능직(가로실·세로실 교차) ── */
// 한쪽 끝에서 반사되는 실 배열(상대 굵기): 빨강72·남색8·검정12·노랑2·검정2·흰2·검정2·초록16·검정8·빨강8·흰2
const TARTAN_HALF=[['R',72],['N',8],['K',12],['Y',2],['K',2],['W',2],['K',2],['G',16],['K',8],['R',8],['W',2]];
const TARTAN_COL={R:'#C0202C',N:'#1B2A54',K:'#17110D',Y:'#F0C033',W:'#F7F2E7',G:'#0E5A34'};
const TARTAN_SET=300;
const tartanTile=(()=>{let cv=null;return()=>{
  if(cv)return cv;
  const half=[];TARTAN_HALF.forEach(([c,n])=>{for(let i=0;i<n;i++)half.push(c)});
  const all=half.concat(half.slice().reverse()),U=all.length,S=TARTAN_SET;
  cv=document.createElement('canvas');cv.width=cv.height=S;
  const g=cv.getContext('2d'),img=g.createImageData(S,S),d=img.data,rgb={};
  for(const k in TARTAN_COL){const n=parseInt(TARTAN_COL[k].slice(1),16);rgb[k]=[(n>>16)&255,(n>>8)&255,n&255]}
  for(let y=0;y<S;y++){const v=all[Math.floor(y*U/S)];
    for(let x=0;x<S;x++){const h=all[Math.floor(x*U/S)];
      // 같은 색이 겹치면 그대로, 다른 색이 겹치면 2px 대각 능직으로 반반 섞음
      const c=(h===v)?rgb[h]:(((((x>>1)+(y>>1))&1)===0)?rgb[h]:rgb[v]);
      const o=(y*S+x)*4;d[o]=c[0];d[o+1]=c[1];d[o+2]=c[2];d[o+3]=255}}
  g.putImageData(img,0,0);return cv}})();
const tartanSwatch=()=>{const tile=tartanTile(),cv=document.createElement('canvas');cv.width=cv.height=120;const g=cv.getContext('2d');for(let i=0;i<2;i++)for(let k=0;k<2;k++)g.drawImage(tile,i*60,k*60,60,60);return`url(${cv.toDataURL()}) center/cover`};
FRAMES.forEach(f=>{if(f[3]==='xmas')f[0]=tartanSwatch()});
const TIMERS=[5,8,10];
const CUTS=8;
/* ── 규격: 칸 수, 줄·칸 배치, 칸 크기(px) ── */
// 칸 크기·여백은 디자인 값 그대로 (S: 글자 배율)
const LAYOUTS=[
  {id:'strip',name:'1 × 4 세로',n:4,cols:1,rows:4,cw:900,ch:675,P:46,G:28,FOOT:200,S:1,word:'네'},
  {id:'grid',name:'2 × 2',n:4,cols:2,rows:2,cw:660,ch:495,P:46,G:26,FOOT:186,S:.86,word:'네'},
  {id:'row',name:'1 × 3 가로',n:3,cols:3,rows:1,cw:620,ch:465,P:46,G:26,FOOT:186,S:.86,word:'세'}];
let PICK=4;
const stageEl=$('stage'), previewEl=$('previewBox'), sleep=ms=>new Promise(r=>setTimeout(r,ms));
const canRec=typeof MediaRecorder!=='undefined';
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
  const d=n;
  $('stepNow').textContent=d?'0'+d+' / 06':'';
  if(n>=2&&!camStarted){camStarted=true;start()}   // 카메라는 2단계에 처음 들어갈 때 켬
  [...$('flowBar').children].forEach((b,i)=>{b.classList.toggle('done',i<d-1);b.classList.toggle('cur',i===d-1)});
  if(n!==3)ringStop();
  $('prev').style.visibility=n<=1?'hidden':'visible';
  if(n===3)session();
  if(n===5)render();
  if(n===6){render();$('save').disabled=!shots.length;prepPhoto();prepVideo();$('picInfo').textContent=LAYOUTS[st.layout].name+' '+LAYOUTS[st.layout].word+' 컷'}
  window.scrollTo({top:0,behavior:'smooth'});
}
$('prev').onclick=()=>{if(step>1)go(step-1)};
document.querySelectorAll('[data-go]').forEach(b=>{b.onclick=()=>go(+b.dataset.go)});
let camStarted=false;
$('toStart').onclick=()=>go(2);
$('splash').onclick=()=>go(1);   // 시작 화면: 아무 데나 누르면 규격 고르기로
$('toShoot').onclick=()=>go(3);
$('toSave').onclick=()=>{selCut(-1);go(6)};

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
  camReady=false;$('toShoot').disabled=true;
  $('msg').hidden=false;$('msg').textContent='카메라를 켜는 중이에요. 권한을 허용해 주세요.';
  try{
    const pick=st.deviceId?{deviceId:{exact:st.deviceId}}:{facingMode:st.facing};
    stream=await navigator.mediaDevices.getUserMedia({video:{...pick,width:{ideal:1280},height:{ideal:960}},audio:false});
    const tr=stream.getVideoTracks()[0],set=tr.getSettings?.()||{};
    st.deviceId=set.deviceId||null;
    st.facing=set.facingMode==='environment'||isBack(tr.label)?'environment':'user';   // 후면만 좌우반전 안 함
    v.srcObject=stream;await v.play();
    v.classList.toggle('mirror',st.facing==='user');$('view').classList.toggle('mirror',st.facing==='user');
    $('msg').hidden=true;$('shoot').disabled=false;camReady=true;$('toShoot').disabled=false;applyLive();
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
// a: 컷 위치·크기 조정 {x,y: 보이는 폭·높이 대비 이동, s: 확대 배율}
function fitCut(g,src,x,y,w,h,mirror,a){
  const vw=src.videoWidth||src.width,vh=src.videoHeight||src.height;if(!vw)return false;
  let sw=vw,sh=vw/(w/h);if(sh>vh){sh=vh;sw=vh*(w/h)}
  let sx=(vw-sw)/2,sy=(vh-sh)/2;
  if(a){const s=a.s||1;const nw=sw/s,nh=sh/s;sx+=(sw-nw)/2;sy+=(sh-nh)/2;sw=nw;sh=nh;
    sx-=(mirror?-1:1)*a.x*sw;sy-=a.y*sh;sx=Math.max(0,Math.min(vw-sw,sx));sy=Math.max(0,Math.min(vh-sh,sy))}
  g.save();if(mirror){g.translate(x*2+w,0);g.scale(-1,1)}
  g.drawImage(src,sx,sy,sw,sh,x,y,w,h);g.restore();
}
// 꾸미기에서 컷마다 위치·크기 조정한 값 (칸 순서대로)
let adj=[];
// 조정값이 사진 밖으로 안 나가게 맞춤
function clampAdj(i){
  const a=adj[i],src=shots[i];if(!a||!src)return;const L=LAYOUTS[st.layout];
  a.s=Math.max(1,Math.min(3,a.s));
  const vw=src.width,vh=src.height;let sw=vw,sh=vw/(L.cw/L.ch);if(sh>vh){sh=vh;sw=vh*(L.cw/L.ch)}
  sw/=a.s;sh/=a.s;const mx=(vw-sw)/2/sw,my=(vh-sh)/2/sh;
  a.x=Math.max(-mx,Math.min(mx,a.x));a.y=Math.max(-my,Math.min(my,a.y));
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
  $('shutterLabel').textContent='셔터 · '+n+' / '+CUTS;
  [...$('shotDots').children].forEach((d,i)=>d.classList.toggle('on',i<n));
}

/* ── 촬영: 셔터 버튼을 누를 때마다 한 장 (8장). 스페이스/엔터로도 찍힘 ── */
function session(){
  taken=[];shots=[];picked=[];clips=[];clipRot=[];shotN=0;vidReady=null;syncShots(0);
  $('shoot').disabled=!camReady;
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
  ringStart();$('shoot').disabled=false;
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
$('retake').onclick=()=>go(3);
$('shootRetake').onclick=()=>{if(!busy)session()};
$('toDeco').onclick=()=>{shots=picked.map(i=>taken[i]);adj=shots.map(()=>({x:0,y:0,s:1}));selCut(-1);go(5)};

const art=(fx,W,H,TH,P,FOOT,L)=>{
  let s=11;const rnd=()=>{s=(s*9301+49297)%233280;return s/233280};
  const star=(x,y,r,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x,y-r);ctx.quadraticCurveTo(x+r*.14,y-r*.14,x+r,y);ctx.quadraticCurveTo(x+r*.14,y+r*.14,x,y+r);ctx.quadraticCurveTo(x-r*.14,y+r*.14,x-r,y);ctx.quadraticCurveTo(x-r*.14,y-r*.14,x,y-r);ctx.closePath();ctx.fill()};
  if(fx.startsWith('pat:')){const Q=PATS[fx.slice(4)];if(L==='fg')return;Q.d(ctx,W,H);
    // 하단도 무늬로 채우고, 글씨 뒤에만 작은 판 (글씨 폭에 맞춤)
    const S=W>1000?.86:1;ctx.font='400 '+Math.round(62*S)+'px "Gowun Batang", serif';
    const tw=Math.max(ctx.measureText($('caption').value.trim()||'Screen studio').width,300*S);
    const pw=Math.min(W-2*P,tw+120*S),ph=FOOT*.86,py=TH+FOOT*.07;
    ctx.fillStyle=Q.plate;ctx.beginPath();ctx.roundRect?ctx.roundRect(W/2-pw/2,py,pw,ph,18):ctx.rect(W/2-pw/2,py,pw,ph);ctx.fill();return}
  if(L!=='fg'){
    if(fx==='xmas'){
      /* 로열 스튜어트 타탄: 300px 셋트를 타일로 만들어 능직 결까지 그대로 채움 */
      ctx.fillStyle=ctx.createPattern(tartanTile(),'repeat');ctx.fillRect(0,0,W,H);
      /* 하단 문구 자리: 짙은 빨강 라벨 */
      // 하단도 타탄으로 채우고 글씨 뒤에만 작은 라벨 (Claude: 무늬 프레임과 같은 방식)
      {const S=W>1000?.86:1;ctx.font='400 '+Math.round(62*S)+'px "Gowun Batang", serif';
      const tw=Math.max(ctx.measureText($('caption').value.trim()||'Screen studio').width,300*S);
      const pw=Math.min(W-2*P,tw+120*S),ph=FOOT*.86,py=TH+FOOT*.07;
      ctx.fillStyle='#9E1626';ctx.beginPath();
      if(ctx.roundRect)ctx.roundRect(W/2-pw/2,py,pw,ph,18);else ctx.rect(W/2-pw/2,py,pw,ph);
      ctx.fill();}
      return;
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
    /* ── 원작 삽화풍(빅토리아 시대 잉크 판화) 배경 ── */
    if(fx==='pan'){
      ctx.fillStyle='#F4EBD8';ctx.fillRect(0,0,W,H);
      for(let i=0;i<420;i++){ctx.fillStyle='rgba(90,70,40,'+(0.03+rnd()*0.05).toFixed(3)+')';ctx.fillRect(rnd()*W,rnd()*H,1+rnd()*2,1+rnd()*2)}
      ctx.strokeStyle='rgba(42,33,24,.15)';ctx.lineWidth=2;
      for(let k=0;k<7;k++){const x=26+k*14;ctx.beginPath();ctx.moveTo(x,TH+FOOT*.2+k*8);ctx.lineTo(x+70,TH+FOOT*.9);ctx.stroke()}
      ctx.strokeStyle='rgba(42,33,24,.12)';
      for(let k=0;k<9;k++){ctx.beginPath();ctx.moveTo(W-30-k*13,TH+FOOT*.3);ctx.lineTo(W-110-k*13,TH+FOOT*.92);ctx.stroke()}
      const hor=TH+FOOT*.62;
      ctx.fillStyle='rgba(42,33,24,.15)';ctx.beginPath();ctx.moveTo(W*.24,hor);ctx.quadraticCurveTo(W*.34,hor-54,W*.46,hor-16);ctx.quadraticCurveTo(W*.52,hor-40,W*.6,hor-6);ctx.quadraticCurveTo(W*.7,hor-28,W*.76,hor);ctx.closePath();ctx.fill();
      ctx.strokeStyle='rgba(42,33,24,.4)';ctx.lineWidth=2.4;
      for(let k=0;k<5;k++){const y=hor+14+k*12;ctx.beginPath();for(let x=W*.18;x<=W*.82;x+=26){const yy=y+Math.sin(x*.05+k)*3;x===W*.18?ctx.moveTo(x,yy):ctx.lineTo(x,yy)}ctx.stroke()}
      ctx.beginPath();ctx.moveTo(W*.4,hor-18);ctx.lineTo(W*.4,hor-44);ctx.lineTo(W*.4+32,hor-32);ctx.closePath();ctx.stroke();
      for(let i=0;i<64;i++){ctx.fillStyle='rgba(42,33,24,'+(.22+rnd()*.4).toFixed(2)+')';ctx.beginPath();ctx.arc(W*.12+rnd()*W*.76,TH+FOOT*.06+rnd()*TH*.9,1.2+rnd()*1.8,0,7);ctx.fill()}
      for(let i=0;i<8;i++){star(W*.15+rnd()*W*.7,TH+FOOT*.1+rnd()*TH*.84,5+rnd()*7,'rgba(42,33,24,.46)')}
    }
    if(fx==='tink'){
      ctx.fillStyle='#FBF0D2';ctx.fillRect(0,0,W,H);
      const ox=W-118,oy=TH+FOOT*.5;
      const g=ctx.createRadialGradient(ox,oy,8,ox,oy,200);g.addColorStop(0,'rgba(244,196,86,.82)');g.addColorStop(.4,'rgba(244,196,86,.24)');g.addColorStop(1,'rgba(244,196,86,0)');ctx.fillStyle=g;ctx.fillRect(W-330,TH-30,340,270);
      ctx.fillStyle='#FFF6D8';ctx.beginPath();ctx.arc(ox,oy,20,0,7);ctx.fill();
      for(let k=0;k<90;k++){const a=rnd()*Math.PI*2,r=24+rnd()*30;ctx.fillStyle='rgba(120,90,40,'+(.16+rnd()*.3).toFixed(2)+')';ctx.beginPath();ctx.arc(ox+Math.cos(a)*r,oy+Math.sin(a)*r,1.4+rnd()*1.6,0,7);ctx.fill()}
      ctx.strokeStyle='rgba(120,90,40,.42)';ctx.lineWidth=2.4;ctx.setLineDash([1,13]);ctx.lineCap='round';
      ctx.beginPath();ctx.moveTo(60,TH+FOOT*.72);ctx.bezierCurveTo(220,TH+FOOT*.18,W*.5,TH+FOOT*.82,ox-34,oy+6);ctx.stroke();ctx.setLineDash([]);
      for(let i=0;i<14;i++){star(70+rnd()*W*.56,TH+FOOT*.12+rnd()*FOOT*.76,4+rnd()*5,'rgba(180,130,50,.5)')}
    }
    if(fx==='pino'){
      ctx.fillStyle='#F0E2C8';ctx.fillRect(0,0,W,H);
      for(let k=0;k<7;k++){ctx.strokeStyle='rgba(90,62,34,'+(0.09+k*.012).toFixed(2)+')';ctx.lineWidth=2;ctx.beginPath();for(let x=0;x<=W;x+=26){const y=TH+FOOT*.28+k*26+Math.sin(x*.012+k*.8)*7;x===0?ctx.moveTo(x,y):ctx.lineTo(x,y)}ctx.stroke()}
      for(let k=0;k<6;k++){ctx.strokeStyle='rgba(58,42,26,.16)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(30+k*12,TH+FOOT*.22);ctx.lineTo(30+k*12+52,TH+FOOT*.92);ctx.stroke()}
      const nx=W-132,ny=TH+FOOT*.62;
      ctx.strokeStyle='rgba(58,42,26,.5)';ctx.lineWidth=2.5;
      [[nx-24,ny-52],[nx,ny-58],[nx+24,ny-52]].forEach(function(p){ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(p[0]+(p[0]-nx)*.34,TH+8);ctx.stroke()});
      ctx.fillStyle='#E9CFA4';ctx.strokeStyle='#3A2A1A';ctx.lineWidth=5;ctx.lineJoin='round';
      ctx.beginPath();ctx.ellipse(nx,ny-40,36,34,0,0,7);ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.moveTo(nx+28,ny-38);ctx.lineTo(nx+112,ny-30);ctx.lineTo(nx+28,ny-20);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle='#3A2A1A';ctx.beginPath();ctx.arc(nx-12,ny-46,4,0,7);ctx.fill();
      ctx.lineWidth=4;ctx.beginPath();ctx.arc(nx-4,ny-30,12,.1*Math.PI,.85*Math.PI);ctx.stroke();
      ctx.fillStyle='#F7EFDD';ctx.beginPath();ctx.moveTo(nx-28,ny-64);ctx.lineTo(nx+4,ny-106);ctx.lineTo(nx+28,ny-62);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.strokeStyle='rgba(58,42,26,.26)';ctx.lineWidth=2;
      for(let k=-2;k<=2;k++){ctx.beginPath();ctx.moveTo(nx-24,ny-48+k*8);ctx.quadraticCurveTo(nx,ny-54+k*8,nx+18,ny-44+k*8);ctx.stroke()}
    }
    return;
  }
  /* ── 앞면 장식: 첫 컷 위쪽 가장자리로 캐릭터가 빼꼼 ── */
  if(fx==='snow'){
    const flake=(cx,cy,r,a,rot)=>{ctx.save();ctx.translate(cx,cy);ctx.rotate(rot);ctx.shadowColor='rgba(180,220,255,.9)';ctx.shadowBlur=r*.6;ctx.strokeStyle='rgba(240,248,255,'+a+')';ctx.lineCap='round';ctx.lineWidth=Math.max(2,r*.075);
      for(let k=0;k<6;k++){ctx.rotate(Math.PI/3);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-r);ctx.moveTo(0,-r*.6);ctx.lineTo(-r*.28,-r*.82);ctx.moveTo(0,-r*.6);ctx.lineTo(r*.28,-r*.82);ctx.stroke()}
      ctx.restore()};
    flake(P+40,P+34,26,.95,.3);flake(W-P-44,P+40,32,.95,0);flake(W-P-116,P+20,14,.7,.9);
  }
  /* ── 앞면 장식: 첫 컷 위쪽 가장자리로 캐릭터가 빼꼼 (원작 삽화풍 잉크 라인) ── */
  if(fx==='pan'){
    const bx=P+70,by=P+64;
    ctx.strokeStyle='rgba(42,33,24,.5)';ctx.lineWidth=3;ctx.setLineDash([2,11]);ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(bx+52,by-6);ctx.bezierCurveTo(bx+190,by-48,bx+320,by+16,W-P-64,by-8);ctx.stroke();ctx.setLineDash([]);
    ctx.save();ctx.translate(bx,by);ctx.rotate(-.08);
    ctx.lineJoin='round';ctx.lineCap='round';ctx.strokeStyle='#2A2118';ctx.lineWidth=5;
    ctx.fillStyle='#F4EBD8';ctx.beginPath();ctx.moveTo(-8,-20);ctx.quadraticCurveTo(30,-12,46,-2);ctx.lineTo(30,8);ctx.lineTo(42,16);ctx.lineTo(22,22);ctx.lineTo(30,32);ctx.lineTo(2,28);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.moveTo(2,28);ctx.quadraticCurveTo(-30,36,-52,28);ctx.moveTo(22,22);ctx.quadraticCurveTo(-6,46,-34,46);ctx.stroke();
    ctx.beginPath();ctx.moveTo(20,-10);ctx.quadraticCurveTo(44,-26,64,-28);ctx.moveTo(10,4);ctx.quadraticCurveTo(-16,-10,-30,-22);ctx.stroke();
    ctx.fillStyle='#F4EBD8';ctx.beginPath();ctx.arc(26,-32,19,0,7);ctx.fill();ctx.stroke();
    ctx.lineWidth=4;ctx.beginPath();
    [[14,-50,6],[22,-54,6],[32,-53,6],[39,-47,5]].forEach(function(a){ctx.moveTo(a[0]+a[2],a[1]);ctx.arc(a[0],a[1],a[2],0,Math.PI*1.15)});
    ctx.stroke();
    ctx.fillStyle='#2A2118';ctx.beginPath();ctx.arc(33,-33,2.4,0,7);ctx.fill();
    ctx.restore();
  }
  if(fx==='tink'){
    const ox=P+74,oy=P+34;
    const rg=ctx.createRadialGradient(ox,oy,3,ox,oy,50);rg.addColorStop(0,'rgba(255,236,170,.95)');rg.addColorStop(.45,'rgba(244,196,86,.4)');rg.addColorStop(1,'rgba(244,196,86,0)');
    ctx.fillStyle=rg;ctx.beginPath();ctx.arc(ox,oy,50,0,7);ctx.fill();
    ctx.strokeStyle='rgba(120,90,40,.55)';ctx.lineWidth=3;ctx.setLineDash([1,11]);ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(ox+8,oy+12);ctx.bezierCurveTo(ox+90,oy+74,ox+190,oy-8,W-P-90,oy+18);ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle='rgba(120,90,40,.5)';
    for(let k=0;k<26;k++){const a=k/26*Math.PI*2,r=13+k*.85;ctx.beginPath();ctx.arc(ox+Math.cos(a)*r*.82,oy+Math.sin(a)*r*.82,1.3,0,7);ctx.fill()}
    star(ox,oy,9,'#FFF8E4');
  }
  if(fx==='pino'){
    const nx=P+84,ny=P+88;
    ctx.strokeStyle='rgba(58,42,26,.6)';ctx.lineWidth=3;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(nx-22,ny-36);ctx.lineTo(nx-34,8);ctx.moveTo(nx+14,ny-42);ctx.lineTo(nx+20,8);ctx.stroke();
    ctx.fillStyle='#E9CFA4';ctx.strokeStyle='#3A2A1A';ctx.lineWidth=6;ctx.lineJoin='round';
    ctx.beginPath();ctx.ellipse(nx,ny,42,40,0,0,7);ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.moveTo(nx+34,ny-2);ctx.lineTo(nx+130,ny+8);ctx.lineTo(nx+34,ny+20);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle='#3A2A1A';ctx.beginPath();ctx.arc(nx-14,ny-8,4.6,0,7);ctx.fill();
    ctx.lineWidth=4.5;ctx.beginPath();ctx.arc(nx-6,ny+8,13,.1*Math.PI,.85*Math.PI);ctx.stroke();
    ctx.strokeStyle='rgba(58,42,26,.24)';ctx.lineWidth=2.4;
    for(let k=-2;k<=2;k++){ctx.beginPath();ctx.moveTo(nx-34,ny-10+k*10);ctx.quadraticCurveTo(nx-4,ny-18+k*10,nx+26,ny-6+k*10);ctx.stroke()}
    ctx.fillStyle='#F7EFDD';ctx.strokeStyle='#3A2A1A';ctx.lineWidth=6;
    ctx.beginPath();ctx.moveTo(nx-36,ny-30);ctx.lineTo(nx-2,ny-84);ctx.lineTo(nx+34,ny-28);ctx.closePath();ctx.fill();ctx.stroke();
  }

};

// 프레임 한 장 그리기. 사진(render)과 영상(makeVideo)이 같이 씀.
// cv: 그릴 캔버스, K: 배율, cut(g,i,x,y,w,h): 칸 하나 그리기 (없으면 false 반환)
function paint(cv,K,cut){
  const prev=ctx;ctx=cv.getContext('2d');
  const F=FRAMES[st.frame],bg=F[0],ink=F[1],fx=F[3],L=LAYOUTS[st.layout],P=L.P,G=L.G,CW=L.cw,PH=L.ch,FOOT=L.FOOT,S=L.S;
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
      ctx.fillStyle=ink6+'55';ctx.font='400 '+Math.round(72*S)+'px "Gowun Batang", serif';
      ctx.fillText('0'+(i+1),x+CW/2,y+PH/2);
    }
  }
  if(fx)art(fx,W,TH+FOOT,TH,P,FOOT,'fg');
  const cap=$('caption').value.trim();
  ctx.fillStyle=ink;
  ctx.font='500 '+Math.round(20*S)+'px "Plex Mono", monospace';ctx.globalAlpha=.62;
  ctx.fillText('S C R E E N   S T U D I O',W/2,TH+FOOT*.17);
  ctx.globalAlpha=1;
  ctx.font='400 '+Math.round(62*S)+'px "Gowun Batang", serif';
  ctx.fillText(cap||'Screen studio',W/2,TH+FOOT*.44);
  const d=new Date(),ds=`${d.getFullYear()}.${String(d.getMonth()+1).padStart(2,'0')}.${String(d.getDate()).padStart(2,'0')}`;
  const my=TH+FOOT*.79;
  ctx.font='500 '+Math.round(24*S)+'px "Plex Mono", monospace';
  const tw=ctx.measureText(ds).width;
  ctx.globalAlpha=.6;ctx.fillText(ds,W/2,my);
  ctx.beginPath();ctx.lineWidth=1.5;ctx.strokeStyle=ink;ctx.globalAlpha=.4;
  ctx.moveTo(W/2-tw/2-36*S,my);ctx.lineTo(W/2-tw/2-104*S,my);
  ctx.moveTo(W/2+tw/2+36*S,my);ctx.lineTo(W/2+tw/2+104*S,my);ctx.stroke();
  ctx.globalAlpha=1;ctx.setTransform(1,0,0,1,0,0);ctx=prev;
}
function render(){
  paint(c,1,(g,i,x,y,w,h)=>shots[i]?fitCut(g,shots[i],x,y,w,h,false,adj[i]):false);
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
function prepPhoto(){hiBlob=null;const hc=document.createElement('canvas');paint(hc,2,(g,i,x,y,w,h)=>shots[i]?fitCut(g,shots[i],x,y,w,h,false,adj[i]):false);hc.toBlob(b=>hiBlob=b,'image/jpeg',.95)}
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
    return fitCut(g,upright(e,clipRot[j],rc[i]),x,y,w,h,clipFacing[j]==='user',adj[i])});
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
  const key=picked.join()+'|'+st.layout+'|'+st.frame+'|'+$('caption').value+'|'+JSON.stringify(adj);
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
  [...$('fmtOptions').children].forEach(b=>{const on=b.dataset.fmt===L.id;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
  $('fmtNote').textContent='여덟 장을 찍고 그중 '+L.word+' 장을 골라요.';
  $('pickNeed').textContent=L.n;$('result').alt='완성된 '+L.word+' 컷';render();
}
$('fmtOptions').onclick=e=>{const b=e.target.closest('.fmt');if(b)setLayout(LAYOUTS.findIndex(L=>L.id===b.dataset.fmt))};
// 처음으로: 다음 사람이 바로 찍을 수 있게 초기화 (규격·프레임은 그대로)
$('restart').onclick=()=>{adj=[];selCut(-1);taken=[];shots=[];picked=[];clips=[];vidReady=null;hiBlob=null;$('caption').value='Screen studio';$('thumbs').innerHTML='';render();go(2)};
// 화면 확대 막기: 아이폰은 viewport 설정을 무시해서 제스처를 직접 막음
for(const t of['gesturestart','gesturechange','gestureend'])document.addEventListener(t,e=>e.preventDefault(),{passive:false});
document.addEventListener('touchmove',e=>{if(e.touches.length>1)e.preventDefault()},{passive:false});
let lastTap=0;document.addEventListener('touchend',e=>{const t=Date.now();if(t-lastTap<350&&!e.target.closest('input,select,textarea,button,a'))e.preventDefault();lastTap=t},{passive:false});
/* ── 꾸미기: 컷 눌러서 위치·크기 조정 ──
   컷을 한 번 누르면 고름 → 끌어서 위아래·좌우 이동, 두 손가락(또는 휠·버튼)으로 확대·축소 */
let sel=-1;
function cellAt(px,py){ // 미리보기 이미지 위 좌표 → 칸 번호
  const L=LAYOUTS[st.layout],img=$('result'),r=img.getBoundingClientRect(),k=c.width/r.width;
  const X=(px-r.left)*k,Y=(py-r.top)*k;
  for(let i=0;i<L.n;i++){const x=L.P+(i%L.cols)*(L.cw+L.G),y=L.P+Math.floor(i/L.cols)*(L.ch+L.G);
    if(X>=x&&X<=x+L.cw&&Y>=y&&Y<=y+L.ch)return i}
  return -1;
}
function selCut(i){
  sel=i;const box=$('cutBox'),bar=$('cutBar');if(!box)return;
  const img=$('result');img.style.touchAction=i<0?'pan-y':'none';
  bar.hidden=i<0;if(i<0){box.hidden=true;return}
  const L=LAYOUTS[st.layout],r=img.getBoundingClientRect(),pr=$('previewBox').getBoundingClientRect(),k=r.width/c.width;
  const x=L.P+(i%L.cols)*(L.cw+L.G),y=L.P+Math.floor(i/L.cols)*(L.ch+L.G);
  Object.assign(box.style,{left:(r.left-pr.left+x*k)+'px',top:(r.top-pr.top+y*k)+'px',width:L.cw*k+'px',height:L.ch*k+'px'});
  box.hidden=false;$('cutNo').textContent=(i+1)+'번 컷';
}
(function(){
  const img=$('result'),pts=new Map();let start=null;
  img.addEventListener('pointerdown',e=>{
    if(step!==5)return;const i=cellAt(e.clientX,e.clientY);
    if(i!==sel){if(i>=0)selCut(i);return}
    if(i<0)return;img.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
    const a=adj[sel],p=[...pts.values()];start={a:{...a},p:p.map(q=>({...q})),d:p.length>1?Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y):0};
    e.preventDefault();
  });
  img.addEventListener('pointermove',e=>{
    if(!pts.has(e.pointerId)||sel<0||!start)return;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
    const L=LAYOUTS[st.layout],r=img.getBoundingClientRect(),cellW=L.cw*r.width/c.width,cellH=L.ch*r.width/c.width;
    const p=[...pts.values()],a=adj[sel];
    if(p.length>1&&start.p.length>1){a.s=start.a.s*Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)/(start.d||1)}
    else{a.x=start.a.x+(p[0].x-start.p[0].x)/cellW;a.y=start.a.y+(p[0].y-start.p[0].y)/cellH}
    clampAdj(sel);render();
  });
  const up=e=>{pts.delete(e.pointerId);start=null;if(pts.size){const p=[...pts.values()];start={a:{...adj[sel]},p:p.map(q=>({...q})),d:0}}};
  img.addEventListener('pointerup',up);img.addEventListener('pointercancel',up);
  img.addEventListener('wheel',e=>{if(sel<0||step!==5)return;e.preventDefault();adj[sel].s*=e.deltaY<0?1.06:1/1.06;clampAdj(sel);render()},{passive:false});
  const z=f=>{if(sel<0)return;adj[sel].s*=f;clampAdj(sel);render()};
  $('cutIn').onclick=()=>z(1.15);$('cutOut').onclick=()=>z(1/1.15);
  $('cutReset').onclick=()=>{if(sel<0)return;adj[sel]={x:0,y:0,s:1};render()};
  $('cutDone').onclick=()=>selCut(-1);
  addEventListener('resize',()=>{if(sel>=0)selCut(sel)});
  document.addEventListener('pointerdown',e=>{if(sel>=0&&!e.target.closest('#previewBox,#cutBar'))selCut(-1)});
})();
go(0);
render();
document.fonts?.ready.then(render);
// 뷰티 보정: 항상 자동 (눈·턱 35%, 피부 40%)
if(Beauty.init(v,$('view')))stageEl.classList.add('fx');
Beauty.set({eye:.35,jaw:.35,skin:.4});
}

