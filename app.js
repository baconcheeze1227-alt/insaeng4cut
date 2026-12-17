// 인생네컷 동작 로직. 디자인 바꿀 땐 index.html의 id만 유지하면 됨.
// 흐름: 8장 촬영 → 4장 선택(순서대로) → 필터/프레임/문구 → 저장
{
const $=id=>document.getElementById(id);
const v=$('v'),c=$('c'),ctx=c.getContext('2d');
const TOTAL=8,PICK=4;
const FILTERS=[['원본','none'],['흑백','grayscale(1) contrast(1.1)'],['뽀샤시','brightness(1.12) saturate(1.1) contrast(.92)'],['따뜻','sepia(.3) saturate(1.2)'],['쿨톤','hue-rotate(-12deg) saturate(.9) brightness(1.05)']];
const FRAMES=[['#ffffff','#222'],['#111111','#fff'],['#ffd6e0','#7a2a45'],['#cfe8ff','#1d3f66'],['#fff3b0','#6b5a00'],['#d9f7d0','#245a1a']];
const TIMERS=[5,8,10];  // 실제 부스는 컷당 약 8~10초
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
$('shoot').onclick=async()=>{
  if(busy)return;busy=true;shots=[];picked=[];drawThumbs();
  $('shoot').disabled=$('flip').disabled=true;
  for(let i=0;i<TOTAL;i++){
    $('progress').textContent=`${i+1} / ${TOTAL}`;
    for(let s=TIMERS[st.timer];s>0;s--){$('count').textContent=s;await sleep(1000)}
    $('count').textContent='';
    shots[i]=grab();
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

function render(){
  if(picked.length!==PICK)return;
  const [bg,ink]=FRAMES[st.frame],P=40,G=24,W=900+P*2,PH=675,FOOT=170;
  c.width=W;c.height=P+PH*4+G*3+FOOT;
  ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height);
  ctx.filter=FILTERS[st.filter][1];
  picked.forEach((idx,i)=>ctx.drawImage(shots[idx],P,P+i*(PH+G)));
  ctx.filter='none';
  const fy=P+PH*4+G*3;ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='bold 56px sans-serif';ctx.fillText($('caption').value.trim()||'인생네컷',W/2,fy+FOOT*.42);
  const d=new Date(),ds=`${d.getFullYear()}.${String(d.getMonth()+1).padStart(2,'0')}.${String(d.getDate()).padStart(2,'0')}`;
  ctx.font='30px sans-serif';ctx.globalAlpha=.7;ctx.fillText(ds,W/2,fy+FOOT*.78);ctx.globalAlpha=1;
  $('result').src=c.toDataURL('image/jpeg',.92);
}
$('save').onclick=()=>{
  c.toBlob(b=>{
    const f=new File([b],'insaeng4cut.jpg',{type:'image/jpeg'});
    if(navigator.canShare?.({files:[f]})&&/Mobi|Android|iPhone/i.test(navigator.userAgent)){navigator.share({files:[f],title:'인생네컷'}).catch(()=>{});return}
    const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='insaeng4cut_'+Date.now()+'.jpg';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
  },'image/jpeg',.92);
};
// 뷰티 보정 연결
if(Beauty.init(v,$('view'),t=>$('bStatus').textContent=t))document.querySelector('.stage').classList.add('fx');
const bset=()=>Beauty.set({eye:$('bEye').value/100,jaw:$('bJaw').value/100,skin:$('bSkin').value/100});
for(const id of['bEye','bJaw','bSkin'])$(id).oninput=bset;bset();
$('bOn').onclick=()=>{const on=$('bOn').getAttribute('aria-pressed')!=='true';$('bOn').setAttribute('aria-pressed',on);$('bOn').textContent=on?'켜짐':'꺼짐';Beauty.enable(on)};
start();
}
