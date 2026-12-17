// 인생네컷 동작 로직. 디자인 바꿀 땐 index.html의 id만 유지하면 됨.
// 흐름: 8장 촬영 → 4장 선택(순서대로) → 필터/프레임/문구 → 저장
{
const $=id=>document.getElementById(id);
const v=$('v'),c=$('c'),ctx=c.getContext('2d');
const TOTAL=8,PICK=4;
const FILTERS=[['원본','none'],['흑백','grayscale(1) contrast(1.1)'],['뽀샤시','brightness(1.12) saturate(1.1) contrast(.92)'],['따뜻','sepia(.3) saturate(1.2)'],['쿨톤','hue-rotate(-12deg) saturate(.9) brightness(1.05)']];
const FRAMES=[['#ffffff','#222'],['#111111','#fff'],['#ffd6e0','#7a2a45'],['#cfe8ff','#1d3f66'],['#fff3b0','#6b5a00'],['#d9f7d0','#245a1a']];
const TIMERS=[5,8,10];  // 실제 부스는 컷당 약 8~10초
let clips=[],clipFacing=[];
let st={filter:0,frame:0,timer:1,facing:'user'},shots=[],picked=[],stream=null,busy=false;

function go(step){for(const s of ['shoot','pick','edit'])$('step-'+s).hidden=s!==step;if(step==='edit')render();if(step==='pick')drawPick()}

function sw(el,list,key,label){
  el.innerHTML=list.map((x,i)=>`<button data-i="${i}" ${label?'':`class="dot" style="background:${x[0]}" aria-label="프레임 ${i+1}"`} aria-pressed="${st[key]===i}">${label?label(x):''}</button>`).join('');
  el.onclick=e=>{const b=e.target.closest('button');if(!b)return;st[key]=+b.dataset.i;[...el.children].forEach((x,i)=>x.setAttribute('aria-pressed',i===st[key]));render()};
}
sw($('timers'),TIMERS,'timer',t=>t+'초');
sw($('filters'),FILTERS,'filter',f=>f[0]);
sw($('frames'),FRAMES,'frame');
$('caption').oninput=render;

const url=cv=>cv._u||(cv._u=cv.toDataURL('image/jpeg',.7));
function drawThumbs(){$('thumbs').innerHTML=Array.from({length:TOTAL},(_,i)=>`<div>${shots[i]?`<img src="${url(shots[i])}" alt="${i+1}번째 사진">`:i+1}</div>`).join('')}
drawThumbs();

async function start(){
  stream?.getTracks().forEach(t=>t.stop());
  $('msg').hidden=false;$('msg').textContent='카메라 켜는 중… 권한을 허용해 줘';
  try{
    stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:st.facing,width:{ideal:1280},height:{ideal:960}},audio:false});
    v.srcObject=stream;await v.play();
    v.classList.toggle('mirror',st.facing==='user');$('view').classList.toggle('mirror',st.facing==='user');
    $('msg').hidden=true;$('shoot').disabled=false;
  }catch(e){
    $('msg').textContent=!navigator.mediaDevices?'이 브라우저는 카메라를 못 써. https 주소로 열어줘.':'카메라를 못 켰어: '+(e.name==='NotAllowedError'?'권한이 거부됨. 주소창 옆 자물쇠에서 카메라 허용해줘.':e.message);
  }
}
$('flip').onclick=()=>{if(busy)return;st.facing=st.facing==='user'?'environment':'user';start()};

// 원본(필터 없이)으로 저장. 필터는 꾸미기 단계에서 입힘.
function grab(){
  const W=900,H=675,cv=document.createElement('canvas');cv.width=W;cv.height=H;
  const g=cv.getContext('2d'),vw=v.videoWidth,vh=v.videoHeight,r=W/H;
  let sw=vw,sh=vw/r;if(sh>vh){sh=vh;sw=vh*r}
  if(st.facing==='user'){g.translate(W,0);g.scale(-1,1)}
  g.drawImage(Beauty.ok?$('view'):v,(vw-sw)/2,(vh-sh)/2,sw,sh,0,0,W,H);
  return cv;
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
// 카운트다운 영상 녹화: 컷마다 카운트다운 시작~셔터까지 한 클립
const MIME=['video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9','video/webm'].find(m=>window.MediaRecorder?.isTypeSupported?.(m))||'';
function recStart(){
  if(!MIME)return null;
  try{
    const src=Beauty.ok?$('view').captureStream(30):stream;
    const r=new MediaRecorder(src,{mimeType:MIME,videoBitsPerSecond:2.5e6}),parts=[];
    r.ondataavailable=e=>e.data.size&&parts.push(e.data);
    r.done=new Promise(res=>r.onstop=()=>res(new Blob(parts,{type:MIME})));
    r.start();return r;
  }catch(e){console.warn(e);return null}
}
$('shoot').onclick=async()=>{
  if(busy)return;busy=true;shots=[];picked=[];clips=[];drawThumbs();
  $('shoot').disabled=$('flip').disabled=true;
  for(let i=0;i<TOTAL;i++){
    $('progress').textContent=`${i+1} / ${TOTAL}`;
    const rec=recStart();
    for(let s=TIMERS[st.timer];s>0;s--){$('count').textContent=s;await sleep(1000)}
    $('count').textContent='';
    shots[i]=grab();clipFacing[i]=st.facing;
    if(rec){rec.stop();rec.done.then(b=>clips[i]=b)}
    $('flash').classList.add('on');requestAnimationFrame(()=>requestAnimationFrame(()=>$('flash').classList.remove('on')));
    drawThumbs();await sleep(600);
  }
  $('progress').textContent='';busy=false;$('shoot').disabled=$('flip').disabled=false;
  go('pick');
};

function drawPick(){
  $('pick').innerHTML=shots.map((s,i)=>{const n=picked.indexOf(i);return `<button data-i="${i}" aria-pressed="${n>=0}" aria-label="${i+1}번째 사진"><img src="${url(s)}" alt=""><span>${n>=0?n+1:''}</span></button>`}).join('');
  $('pickCount').textContent=`${picked.length}/${PICK}`;
  $('toEdit').disabled=picked.length!==PICK;
}
$('pick').onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=+b.dataset.i,n=picked.indexOf(i);
  if(n>=0)picked.splice(n,1);else if(picked.length<PICK)picked.push(i);drawPick()};
$('toEdit').onclick=()=>go('edit');
$('reshoot').onclick=()=>{shots=[];picked=[];drawThumbs();go('shoot')};
$('backPick').onclick=()=>go('pick');
$('restart').onclick=$('reshoot').onclick;

// 4컷 스트립 레이아웃. 사진과 영상이 같이 씀. k=배율, cut(i,x,y,w,h)=칸 하나 그리기
function strip(cv,k,cut){
  const g=cv.getContext('2d'),[bg,ink]=FRAMES[st.frame],P=40*k,G=24*k,CW=900*k,PH=675*k,FOOT=170*k,W=CW+P*2;
  if(cv.width!==Math.round(W)){cv.width=Math.round(W);cv.height=Math.round(P+PH*4+G*3+FOOT)}
  g.fillStyle=bg;g.fillRect(0,0,cv.width,cv.height);
  g.filter=FILTERS[st.filter][1];
  for(let i=0;i<PICK;i++)cut(g,i,P,P+i*(PH+G),CW,PH);
  g.filter='none';
  const fy=P+PH*4+G*3;g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle';
  g.font=`bold ${56*k}px sans-serif`;g.fillText($('caption').value.trim()||'인생네컷',W/2,fy+FOOT*.42);
  const d=new Date(),ds=`${d.getFullYear()}.${String(d.getMonth()+1).padStart(2,'0')}.${String(d.getDate()).padStart(2,'0')}`;
  g.font=`${30*k}px sans-serif`;g.globalAlpha=.7;g.fillText(ds,W/2,fy+FOOT*.78);g.globalAlpha=1;
}
function render(){
  if(picked.length!==PICK)return;
  c.width=0;strip(c,1,(g,i,x,y,w,h)=>g.drawImage(shots[picked[i]],x,y,w,h));
  $('result').src=c.toDataURL('image/jpeg',.92);
  $('saveVideo').disabled=!picked.every(i=>clips[i]);
}

// 고른 4컷의 카운트다운 영상을 프레임에 같이 틀어서 영상 파일 하나로 만듦 (실제 부스의 촬영 영상처럼)
async function makeVideo(){
  const vids=await Promise.all(picked.map(async i=>{const e=document.createElement('video');e.muted=true;e.playsInline=true;e.src=URL.createObjectURL(clips[i]);
    await new Promise(r=>{e.onloadeddata=r;e.onerror=r});return e}));
  const cv=document.createElement('canvas');cv.width=0;
  const draw=()=>strip(cv,.6,(g,i,x,y,w,h)=>{const e=vids[i],vw=e.videoWidth,vh=e.videoHeight;if(!vw)return;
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
function saveBlob(b,name){
  const f=new File([b],name,{type:b.type});
  if(navigator.canShare?.({files:[f]})&&/Mobi|Android|iPhone/i.test(navigator.userAgent)){navigator.share({files:[f],title:'인생네컷'}).catch(()=>{});return}
  const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
}
$('saveVideo').onclick=async()=>{
  const b=$('saveVideo'),t=b.textContent;b.disabled=true;b.textContent='영상 만드는 중…';
  try{const v=await makeVideo();window._lastVideo=v;saveBlob(v,'insaeng4cut_'+Date.now()+(MIME.includes('mp4')?'.mp4':'.webm'))}
  catch(e){console.warn(e);b.textContent='영상 만들기 실패'}
  finally{b.disabled=false;if(b.textContent==='영상 만드는 중…')b.textContent=t}
};
$('save').onclick=()=>c.toBlob(b=>saveBlob(b,'insaeng4cut_'+Date.now()+'.jpg'),'image/jpeg',.92);
// 뷰티 보정 연결
if(Beauty.init(v,$('view'),t=>$('bStatus').textContent=t))document.querySelector('.stage').classList.add('fx');
const bset=()=>Beauty.set({eye:$('bEye').value/100,jaw:$('bJaw').value/100,skin:$('bSkin').value/100});
for(const id of['bEye','bJaw','bSkin'])$(id).oninput=bset;bset();
$('bOn').onclick=()=>{const on=$('bOn').getAttribute('aria-pressed')!=='true';$('bOn').setAttribute('aria-pressed',on);$('bOn').textContent=on?'켜짐':'꺼짐';Beauty.enable(on)};
start();
}
