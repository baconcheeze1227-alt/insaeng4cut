// Screen studio — 촬영 흐름
// 1 시작(카메라·보정) → 2 타이머 → 3 촬영(8컷·영상 녹화) → 4 네 장 고르기 → 5 꾸미기 → 6 저장 → 7 QR(준비 중)
{
const $=id=>document.getElementById(id);
const v=$('v'),c=$('c');let ctx=c.getContext('2d');
const FILTERS=[['원본','none'],['흑백','grayscale(1) contrast(1.1)'],['뽀샤시','brightness(1.12) saturate(1.1) contrast(.92)'],['따뜻','sepia(.3) saturate(1.2)'],['쿨톤','hue-rotate(-12deg) saturate(.9) brightness(1.05)']];
const FRAMES=[['#ffffff','#1F1F1F','화이트'],['#111111','#F4F4F4','블랙'],['#ffd6e0','#7a2a45','핑크'],['#cfe8ff','#1d3f66','스카이'],['#fff3b0','#6b5a00','버터'],['#d9f7d0','#245a1a','민트'],['repeating-linear-gradient(90deg,#C6404B 0 5px,#FBF4E6 5px 10px),repeating-linear-gradient(0deg,rgba(198,44,58,.5) 0 5px,transparent 5px 10px)','#14532D','체크','xmas'],['radial-gradient(circle at 30% 32%,#fff 0 2px,transparent 2.4px),radial-gradient(circle at 72% 70%,#fff 0 1.6px,transparent 2px),#1B2D56','#EAF3FF','눈 결정','snow'],['#1F3A34','#FFF3D6','피터팬','pan'],['#FFE08A','#5C4310','팅커벨','tink'],['#E9C48F','#5A3A1E','피노키오','pino']];
const TIMERS=[5,8,10];
const CUTS=8, PICK=4;
const stageEl=$('stage'), previewEl=$('previewBox'), sleep=ms=>new Promise(r=>setTimeout(r,ms));
const canRec=typeof MediaRecorder!=='undefined';
let st={filter:0,frame:0,timer:1,facing:'user'}, shots=[], taken=[], picked=[], stream=null, busy=false, camReady=false, step=1;
let clips=[], clipFacing=[];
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
  $('stepNow').textContent=('0'+Math.min(n,7)).slice(-2)+' / 07';
  [...$('flowBar').children].forEach((b,i)=>{b.classList.toggle('done',i<Math.min(n-1,6));b.classList.toggle('cur',(n<=6&&i===n-1)||(n===7&&i===6))});
  $('prev').style.visibility=n<=1?'hidden':'visible';
  if(n===3)timerNote();
  if(n===5)render();
  if(n===6){render();$('save').disabled=!shots.length;const ok=picked.length===PICK&&picked.every(i=>clips[i]);$('saveVideo').disabled=!ok;$('vidInfo').textContent=ok?'고른 네 컷 영상':(MIME?'녹화된 영상이 없어요':'영상 녹화를 지원하지 않아요')}
  window.scrollTo({top:0,behavior:'smooth'});
}
$('prev').onclick=()=>{if(step>1)go(step-1)};
document.querySelectorAll('[data-go]').forEach(b=>{b.onclick=()=>go(+b.dataset.go)});
$('toTimer').onclick=()=>go(2);
$('toShoot').onclick=()=>go(3);
$('toSave').onclick=()=>go(6);
$('qrBack').onclick=()=>go(6);
$('qrPrep').onclick=()=>go(7);

/* ── 타이머 안내 ── */
function timerNote(){
  const t=TIMERS[st.timer], total=Math.round(CUTS*(t+0.65));
  const txt=total>=60?Math.floor(total/60)+'분 '+(total%60)+'초':total+'초';
  $('timerNote').textContent=CUTS+'컷이면 약 '+txt+' 걸려요';
  $('camNote').textContent='컷당 '+t+'초 · '+CUTS+'컷 · '+(canRec?'영상 녹화 켜짐':'영상 녹화 지원 안 됨');
}

/* ── 카메라 ── */
async function start(){
  stream?.getTracks().forEach(t=>t.stop());
  camReady=false;$('toTimer').disabled=true;
  $('msg').hidden=false;$('msg').textContent='카메라 켜는 중… 권한을 허용해 줘';
  try{
    stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:st.facing,width:{ideal:1280},height:{ideal:960}},audio:false});
    v.srcObject=stream;await v.play();
    v.classList.toggle('mirror',st.facing==='user');$('view').classList.toggle('mirror',st.facing==='user');
    $('msg').hidden=true;$('shoot').disabled=false;camReady=true;$('toTimer').disabled=false;applyLive();
  }catch(e){
    $('msg').textContent=!navigator.mediaDevices?'이 브라우저는 카메라를 못 써. https 주소로 열어줘.':'카메라를 못 켰어: '+(e.name==='NotAllowedError'?'권한이 거부됨. 주소창 옆 자물쇠에서 카메라 허용해줘.':e.message);
  }
}
$('flip').onclick=()=>{if(busy)return;st.facing=st.facing==='user'?'environment':'user';start()};

/* ── 한 컷 담기 (보정된 화면 그대로, 필터는 꾸미기에서 입힘) ── */
function grab(){
  const W=900,H=675,cv=document.createElement('canvas');cv.width=W;cv.height=H;
  const g=cv.getContext('2d'),vw=v.videoWidth,vh=v.videoHeight,r=W/H;
  let sw=vw,sh=vw/r;if(sh>vh){sh=vh;sw=vh*r}
  if(st.facing==='user'){g.translate(W,0);g.scale(-1,1)}
  g.drawImage(Beauty.ok?$('view'):v,(vw-sw)/2,(vh-sh)/2,sw,sh,0,0,W,H);
  return cv;
}

/* ── 촬영 영상 녹화: 컷마다 카운트다운 시작~셔터까지 한 클립 ── */
function recStart(){
  if(!MIME||!stream)return null;
  try{
    const src=Beauty.ok?$('view').captureStream(30):stream;
    const r=new MediaRecorder(src,{mimeType:MIME,videoBitsPerSecond:2.5e6}),parts=[];
    r.ondataavailable=e=>e.data.size&&parts.push(e.data);
    r.done=new Promise(res=>r.onstop=()=>res(new Blob(parts,{type:MIME})));
    r.start();$('rec').classList.add('on');return r;
  }catch(e){console.warn(e);return null}
}

function syncShots(n){
  $('shotCount').textContent=n+' / '+CUTS;const s2=$('shotCount2');if(s2)s2.textContent=n+' / '+CUTS;
  [...$('shotDots').children].forEach((d,i)=>d.classList.toggle('on',i<n));
}

/* ── 촬영: 카운트다운 후 8장 자동 촬영 ── */
$('shoot').onclick=async()=>{
  if(busy||!camReady)return;
  busy=true;taken=[];shots=[];picked=[];clips=[];document.body.classList.add('is-busy');
  $('shoot').disabled=true;$('flip').disabled=true;$('prev').disabled=true;syncShots(0);
  for(let i=0;i<CUTS;i++){
    const rec=recStart();
    for(let s=TIMERS[st.timer];s>0;s--){$('count').textContent=s;await sleep(1000)}
    $('count').textContent='';
    taken[i]=grab();clipFacing[i]=st.facing;
    if(rec){const k=i;rec.stop();rec.done.then(b=>clips[k]=b);$('rec').classList.remove('on')}
    $('flash').classList.add('on');requestAnimationFrame(()=>requestAnimationFrame(()=>$('flash').classList.remove('on')));
    syncShots(i+1);
    await sleep(650);
  }
  busy=false;document.body.classList.remove('is-busy');
  $('shoot').disabled=false;$('flip').disabled=false;$('prev').disabled=false;$('shoot').textContent='다시 찍기';
  buildPicks();go(4);
};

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
  $('pickHint').textContent=picked.length===PICK?'네 장을 다 골랐어요. 바꾸려면 하나를 빼 주세요.':'마음에 드는 순서대로 눌러 주세요. 고른 순서가 위에서부터 차례예요.';
}
$('thumbs').onclick=e=>{
  const b=e.target.closest('.pick');if(!b)return;
  const i=+b.dataset.i,k=picked.indexOf(i);
  if(k>=0)picked.splice(k,1);else if(picked.length<PICK)picked.push(i);else return;
  syncPicks();
};
$('toDeco').onclick=()=>{shots=picked.map(i=>taken[i]);go(5)};

const art=(fx,W,H,TH,P,FOOT,L)=>{
  let s=11;const rnd=()=>{s=(s*9301+49297)%233280;return s/233280};
  const star=(x,y,r,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x,y-r);ctx.quadraticCurveTo(x+r*.14,y-r*.14,x+r,y);ctx.quadraticCurveTo(x+r*.14,y+r*.14,x,y+r);ctx.quadraticCurveTo(x-r*.14,y+r*.14,x-r,y);ctx.quadraticCurveTo(x-r*.14,y-r*.14,x,y-r);ctx.closePath();ctx.fill()};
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
  const F=FRAMES[st.frame],bg=F[0],ink=F[1],fx=F[3],P=46,G=28,W=900+P*2,PH=675,FOOT=200;
  const TH=P+PH*4+G*3;
  const ink6='#'+[...ink.slice(1)].map(ch=>ch+ch).join('');
  const cw=Math.round(W*K),chh=Math.round((TH+FOOT)*K);if(cv.width!==cw||cv.height!==chh){cv.width=cw;cv.height=chh}
  ctx.setTransform(K,0,0,K,0,0);ctx.globalAlpha=1;ctx.textAlign='center';ctx.textBaseline='middle';
  if(fx)art(fx,W,TH+FOOT,TH,P,FOOT);else{ctx.fillStyle=bg;ctx.fillRect(0,0,W,TH+FOOT)}
  for(let i=0;i<4;i++){
    const y=P+i*(PH+G);
    ctx.filter=FILTERS[st.filter][1];const drew=cut(ctx,i,P,y,900,PH);ctx.filter='none';
    if(drew!==false);
    else{
      ctx.fillStyle=ink6+'12';ctx.fillRect(P,y,900,PH);
      ctx.fillStyle=ink6+'55';ctx.font='400 72px "Gowun Batang", serif';
      ctx.fillText('0'+(i+1),W/2,y+PH/2);
    }
  }
  if(fx)art(fx,W,TH+FOOT,TH,P,FOOT,'fg');
  const cap=$('caption').value.trim();
  ctx.fillStyle=ink;
  ctx.font='500 20px "Plex Mono", monospace';ctx.globalAlpha=.62;
  ctx.fillText('P H O T O   S I G N A T U R E',W/2,TH+FOOT*.17);
  ctx.globalAlpha=1;
  ctx.font='400 62px "Gowun Batang", serif';
  ctx.fillText(cap||'인생네컷',W/2,TH+FOOT*.44);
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
  paint(c,1,(g,i,x,y,w,h)=>shots[i]?g.drawImage(shots[i],x,y,w,h):false);
  $('result').src=c.toDataURL('image/jpeg',.92);
  $('result').style.maxHeight=(step===6||step===7)?'min(44vh,400px)':'';
  const sb=$('save');if(sb)sb.disabled=!shots.some(Boolean);
}

/* ── 저장 ── */
function saveBlob(blob,name){
  const f=new File([blob],name,{type:blob.type||'application/octet-stream'});
  if(navigator.canShare&&navigator.canShare({files:[f]})&&/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)){navigator.share({files:[f],title:name}).catch(()=>{});return}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
}
$('save').onclick=()=>{c.toBlob(b=>saveBlob(b,'screen-studio_4cut_'+Date.now()+'.jpg'),'image/jpeg',.92)};
// 고른 네 컷의 카운트다운 영상을 프레임 안에서 같이 틀어 영상 파일 하나로 만듦
async function makeVideo(){
  const vids=await Promise.all(picked.map(async i=>{const e=document.createElement('video');e.muted=true;e.playsInline=true;e.src=URL.createObjectURL(clips[i]);
    await new Promise(r=>{e.onloadeddata=r;e.onerror=r});return e}));
  const cv=document.createElement('canvas');
  const draw=()=>paint(cv,.6,(g,i,x,y,w,h)=>{const e=vids[i],vw=e.videoWidth,vh=e.videoHeight;if(!vw)return false;
    let sw=vw,sh=vw/(w/h);if(sh>vh){sh=vh;sw=vh*(w/h)}
    g.save();if(clipFacing[picked[i]]==='user'){g.translate(x*2+w,0);g.scale(-1,1)}
    g.drawImage(e,(vw-sw)/2,(vh-sh)/2,sw,sh,x,y,w,h);g.restore()});
  draw();
  const rec=new MediaRecorder(cv.captureStream(30),{mimeType:MIME,videoBitsPerSecond:4e6}),parts=[];
  rec.ondataavailable=e=>e.data.size&&parts.push(e.data);
  const done=new Promise(r=>rec.onstop=r);
  rec.start();
  await Promise.all(vids.map(e=>e.play().catch(()=>{})));
  let live=true;(function loop(){draw();if(live)requestAnimationFrame(loop)})();
  await Promise.all(vids.map(e=>e.ended?0:new Promise(r=>e.onended=r)));
  draw();await sleep(300);live=false;rec.stop();await done;
  vids.forEach(e=>URL.revokeObjectURL(e.src));
  return new Blob(parts,{type:MIME});
}
$('saveVideo').onclick=async()=>{
  const b=$('saveVideo'),t=b.textContent;b.disabled=true;b.textContent='영상 만드는 중…';
  try{const vb=await makeVideo();window._lastVideo=vb;saveBlob(vb,'screen-studio_clip_'+Date.now()+(MIME.includes('mp4')?'.mp4':'.webm'));b.textContent=t}
  catch(e){console.warn(e);b.textContent='영상 만들기 실패'}
  finally{b.disabled=false}
};

/* ── 시작 ── */
sw($('timers'),TIMERS,'timer',t=>t+'초'+(t===8?'<small>추천</small>':''));
sw($('filters'),FILTERS,'filter',f=>f[0]);
sw($('frames'),FRAMES,'frame');
$('caption').oninput=render;
if(!MIME){$('saveVideo').textContent='영상 저장 (지원 안 됨)';$('saveNote').textContent='이 브라우저는 영상 녹화를 지원하지 않아 사진만 저장돼요.'}
timerNote();
go((new URLSearchParams(location.search).get('step')==='2')?2:1);
render();
document.fonts?.ready.then(render);
// 뷰티 보정: 항상 자동 (눈·턱 35%, 피부 40%)
if(Beauty.init(v,$('view')))stageEl.classList.add('fx');
Beauty.set({eye:.35,jaw:.35,skin:.4});
start();
/* ── 옆에 띄운 화면 흐름 미리보기 ── */
const SIDE_INFO={
  1:{t:'01 시작',c:'카메라를 허용하면 화면이 켜져요.'},
  2:{t:'02 타이머',c:'컷마다 5 · 8 · 10초 중에 골라요.'},
  3:{t:'03 촬영',c:'카운트다운 뒤 8장을 찍고, 그동안 영상도 녹화해요.'},
  4:{t:'04 고르기',c:'8장 중 네 장을 고른 순서대로 담아요.'},
  5:{t:'05 꾸미기',c:'필터 · 프레임 · 문구를 한 화면에서 바꿔요.'},
  6:{t:'06 저장',c:'1×4 사진과 촬영 영상을 저장해요.'},
  7:{t:'07 QR',c:'사진과 영상을 받는 QR은 준비 중이에요.'}
};
function sideMock(n){
  const dots='<i></i>'.repeat(8);
  const strip='<div class="m-strip"><i></i><i></i><i></i><i></i><b>우리 우정 영원히</b></div>';
  const bar=(label,ghost)=>`<div class="m-bar">${ghost?'<span class="m-mini"></span>':''}<span class="m-cta">${label}</span></div>`;
  if(n===1)return `<div class="m-top"><i></i><b>SCREEN STUDIO</b></div><div class="m-h1">먼저 카메라를<br>허용해 주세요</div><div class="m-stage"><span class="m-msg">권한을 허용해 줘</span></div><div class="m-dots">${dots}</div>${bar('타이머 고르기',1)}`;
  if(n===2)return `<div class="m-top"><i></i><b>SCREEN STUDIO</b></div><div class="m-h1">컷마다<br>몇 초를 셀까요?</div><div class="m-pills"><span></span><span class="on">8초</span><span></span></div><div class="m-3"><i></i><i></i><i></i></div>${bar('촬영 시작')}`;
  if(n===3)return `<div class="m-top"><i></i><b>SCREEN STUDIO</b></div><div class="m-h1">카운트다운이 끝나면<br>한 장씩 찍혀요</div><div class="m-stage big"><span class="m-rec"></span><span class="m-count">3</span></div><div class="m-dots">${dots}</div>${bar('촬영 시작')}`;
  if(n===4)return `<div class="m-top"><i></i><b>SCREEN STUDIO</b></div><div class="m-h1">여덟 장 중에<br>네 장을 골라요</div><div class="m-picks"><i class="on"></i><i></i><i></i><i class="on"></i><i></i><i class="on"></i><i class="on"></i><i></i></div><div class="m-pickbar"><span>4 / 4 고름</span><b>꾸미기</b></div>`;
  if(n===5)return `<div class="m-top"><i></i><b>SCREEN STUDIO</b></div><div class="m-h1">분위기를<br>골라 주세요</div><div class="m-preview">${strip}</div><div class="m-chips"><span class="on">원본</span><span>흑백</span><span>뽀샤시</span></div><div class="m-fdots"><i></i><i class="on"></i><i></i><i></i></div>${bar('다음')}`;
  if(n===6)return `<div class="m-top"><i></i><b>SCREEN STUDIO</b></div><div class="m-h1">완성됐어요,<br>이제 저장할까요?</div><div class="m-preview">${strip}</div><div class="m-card"><div class="m-row"><span>사진</span><b>1 × 4 네 컷</b></div><div class="m-row"><span>영상</span><b>촬영 영상</b></div></div><div class="m-bar col"><span class="m-cta">사진 저장</span><span class="m-cta g">영상 저장</span></div>`;
  return `<div class="m-top"><i></i><b>SCREEN STUDIO</b></div><div class="m-h1">QR로 한 번에<br>받아 갈 수 있게</div><div class="m-preview">${strip}</div><div class="m-card qr"><span class="m-qr">QR</span><div><b>아직 준비 중이에요</b><em>저장소가 정해지면 붙여요</em></div></div>${bar('저장 화면으로')}`;
}
function sideShow(n){
  const info=SIDE_INFO[n]||SIDE_INFO[1];
  $('sideStage').innerHTML='<div class="phone">'+sideMock(n)+'</div>';
  $('sideNow').textContent=info.t;
  $('sideCap').textContent=info.c;
  [...$('sideList').children].forEach((li,i)=>li.classList.toggle('on',i===n-1));
}

$('sideList').onclick=e=>{
  const b=e.target.closest('button[data-s]');if(!b)return;
  sideShow(+b.dataset.s);
  
};
$('sideFab').onclick=()=>{document.body.classList.toggle('side-open');sideShow(step)};
sideShow(step);
const _go=go;
go=function(n){_go(n);sideShow(n)};
window.__sideShow=sideShow;
window.__go=function(n){go(n)};
}
