// 인생네컷 동작 로직. 디자인 바꿀 땐 id만 유지하면 됨.
{
const $=id=>document.getElementById(id);
const v=$('v'),c=$('c'),ctx=c.getContext('2d');
const FILTERS=[['원본','none'],['흑백','grayscale(1) contrast(1.1)'],['뽀샤시','brightness(1.12) saturate(1.1) contrast(.92)'],['따뜻','sepia(.3) saturate(1.2)'],['쿨톤','hue-rotate(-12deg) saturate(.9) brightness(1.05)']];
const FRAMES=[['#ffffff','#222'],['#111111','#fff'],['#ffd6e0','#7a2a45'],['#cfe8ff','#1d3f66'],['#fff3b0','#6b5a00'],['#d9f7d0','#245a1a']];
const TIMERS=[3,5,10];
let st={filter:0,frame:0,timer:0,facing:'user'},shots=[],stream=null,busy=false;

function sw(el,list,key,label){
  el.innerHTML=list.map((x,i)=>`<button data-i="${i}" ${label?'':`class="dot" style="background:${x[0]}" aria-label="프레임 ${i+1}"`} aria-pressed="${st[key]===i}">${label?label(x):''}</button>`).join('');
  el.onclick=e=>{const b=e.target.closest('button');if(!b)return;st[key]=+b.dataset.i;[...el.children].forEach((x,i)=>x.setAttribute('aria-pressed',i===st[key]));if(key==='filter')v.style.filter=FILTERS[st.filter][1];render()};
}
sw($('timers'),TIMERS,'timer',t=>t+'초');
sw($('filters'),FILTERS,'filter',f=>f[0]);
sw($('frames'),FRAMES,'frame');
$('caption').oninput=render;

function drawThumbs(){$('thumbs').innerHTML=[0,1,2,3].map(i=>`<div>${shots[i]?`<img src="${shots[i].toDataURL('image/jpeg',.7)}" alt="${i+1}번째 컷">`:i+1}</div>`).join('')}
drawThumbs();

async function start(){
  stream?.getTracks().forEach(t=>t.stop());
  $('msg').hidden=false;$('msg').textContent='카메라 켜는 중… 권한을 허용해 줘';
  try{
    stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:st.facing,width:{ideal:1280},height:{ideal:960}},audio:false});
    v.srcObject=stream;await v.play();
    v.classList.toggle('mirror',st.facing==='user');
    $('msg').hidden=true;$('shoot').disabled=false;
  }catch(e){
    $('msg').textContent=!navigator.mediaDevices?'이 브라우저는 카메라를 못 써. https 주소로 열어줘.':'카메라를 못 켰어: '+(e.name==='NotAllowedError'?'권한이 거부됨. 주소창 옆 자물쇠에서 카메라 허용해줘.':e.message);
  }
}
$('flip').onclick=()=>{if(busy)return;st.facing=st.facing==='user'?'environment':'user';start()};

function grab(){
  const W=900,H=675,cv=document.createElement('canvas');cv.width=W;cv.height=H;
  const g=cv.getContext('2d'),vw=v.videoWidth,vh=v.videoHeight,r=W/H;
  let sw=vw,sh=vw/r;if(sh>vh){sh=vh;sw=vh*r}
  g.filter=FILTERS[st.filter][1];
  if(st.facing==='user'){g.translate(W,0);g.scale(-1,1)}
  g.drawImage(v,(vw-sw)/2,(vh-sh)/2,sw,sh,0,0,W,H);
  cv.filterIdx=st.filter;return cv;
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
$('shoot').onclick=async()=>{
  if(busy)return;busy=true;shots=[];drawThumbs();render();
  $('shoot').disabled=$('flip').disabled=$('save').disabled=true;
  for(let i=0;i<4;i++){
    for(let s=TIMERS[st.timer];s>0;s--){$('count').textContent=s;await sleep(1000)}
    $('count').textContent='';
    shots[i]=grab();
    $('flash').classList.add('on');requestAnimationFrame(()=>requestAnimationFrame(()=>$('flash').classList.remove('on')));
    drawThumbs();render();await sleep(700);
  }
  busy=false;$('shoot').disabled=$('flip').disabled=false;$('shoot').textContent='🔁 다시 찍기';$('save').disabled=false;
};

function render(){
  const [bg,ink]=FRAMES[st.frame],P=40,G=24,W=900+P*2,PH=675,FOOT=170;
  c.width=W;c.height=P+PH*4+G*3+FOOT;
  ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height);
  for(let i=0;i<4;i++){
    const y=P+i*(PH+G);
    if(shots[i])ctx.drawImage(shots[i],P,y);
    else{ctx.fillStyle=ink+'22';ctx.fillRect(P,y,900,PH);ctx.fillStyle=ink+'66';ctx.font='80px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(i+1,W/2,y+PH/2)}
  }
  const fy=P+PH*4+G*3;ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='middle';
  const cap=$('caption').value.trim();
  ctx.font='56px sans-serif';ctx.fillText(cap||'인생네컷',W/2,fy+FOOT*.42);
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
document.fonts?.ready.then(render);render();start();
}
