// 실시간 뷰티 보정: 눈 키우기, 턱 갸름, 피부 보정.
// 얼굴 인식은 MediaPipe Face Landmarker로 기기 안에서만 처리 (영상 업로드 없음).
// 일부러 약하게: 슬라이더 100%여도 눈 최대 약 1.2배, 턱은 얼굴 폭의 몇 % 정도만 움직임.
window.Beauty=(()=>{
const MP='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3';
const MODEL='https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
const MAX={eye:.18,jaw:.10,skin:.75};           // 100%일 때 세기 (이 이상 안 올라감)
const JAW=[172,136,150,397,365,379];             // 턱선 랜드마크
let gl,prog,tex,U={},video,canvas,lm=null,face=null,on=true,lv={eye:.35,jaw:.35,skin:.4},onStatus=()=>{};

const VS='attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FS=`precision highp float;
uniform sampler2D t;uniform vec2 res;uniform float has;
uniform vec2 eL,eR;uniform float eRad,eS;
uniform vec2 jP[6];uniform vec2 jD[6];uniform float jRad,jS;
uniform vec2 fC,fAx;uniform float sS,bp;
vec2 bulge(vec2 p,vec2 c,float r,float s){vec2 d=p-c;float k=dot(d,d)/(r*r);if(k<1.)d*=1.-s*(1.-k)*(1.-k);return c+d;}
void main(){
  vec2 p=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y),q=p;
  if(has>.5){
    for(int i=0;i<6;i++){vec2 d=q-jP[i];float k=dot(d,d)/(jRad*jRad);if(k<1.){float w=(1.-k)*(1.-k);q+=jD[i]*w*jS*jRad;}}
    q=bulge(q,eL,eRad,eS);q=bulge(q,eR,eRad,eS);
  }
  vec2 uv=q/res;vec4 c=texture2D(t,uv);
  if(has>.5&&sS>0.){
    float m=1.-smoothstep(.8,1.05,length((p-fC)/fAx));
    if(m>0.){
      vec3 sum=vec3(0.);float ws=0.;
      for(int x=-3;x<=3;x++)for(int y=-3;y<=3;y++){
        vec2 o=vec2(float(x),float(y));vec3 s=texture2D(t,uv+o*bp/res).rgb;vec3 df=s-c.rgb;
        float w=exp(-dot(o,o)/8.)*exp(-dot(df,df)*80.);sum+=s*w;ws+=w;}
      vec3 sm=sum/ws;sm=mix(sm,vec3(1.),.04);
      c.rgb=mix(c.rgb,sm,sS*m);
    }
  }
  gl_FragColor=c;
}`;

function setupGL(){
  gl=canvas.getContext('webgl',{preserveDrawingBuffer:true,premultipliedAlpha:false});
  if(!gl)return false;
  const sh=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(s);return s};
  prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,VS));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog);gl.useProgram(prog);
  const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const a=gl.getAttribLocation(prog,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
  tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
  for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  for(const n of['t','res','has','eL','eR','eRad','eS','jP','jD','jRad','jS','fC','fAx','sS','bp'])U[n]=gl.getUniformLocation(prog,n);
  return true;
}

async function loadFace(){
  onStatus('얼굴 인식 준비 중이에요…');
  try{
    const {FaceLandmarker,FilesetResolver}=await import(MP+'/vision_bundle.mjs');
    const fs=await FilesetResolver.forVisionTasks(MP+'/wasm');
    const make=d=>FaceLandmarker.createFromOptions(fs,{baseOptions:{modelAssetPath:MODEL,delegate:d},runningMode:'VIDEO',numFaces:1});
    lm=await make('GPU').catch(()=>make('CPU'));
    onStatus('보정이 켜졌어요');
  }catch(e){console.warn(e);onStatus('보정 기능을 불러오지 못했어요. 원본으로 찍혀요.')}
}

// 랜드마크 → 셰이더 값. 떨림 줄이려고 이전 값과 섞음.
function updateFace(pts){
  const W=canvas.width,H=canvas.height,P=i=>[pts[i].x*W,pts[i].y*H];
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
  const l1=P(33),l2=P(133),r1=P(362),r2=P(263),nose=P(1),top=P(10),chin=P(152),fl=P(234),fr=P(454);
  const fw=dist(fl,fr);
  const n={eL:mid(l1,l2),eR:mid(r1,r2),eRad:(dist(l1,l2)+dist(r1,r2))/2*1.05,
    fC:mid(top,chin),fAx:[fw/2,dist(top,chin)/2],jRad:fw*.28,bp:Math.max(1,fw/110),
    jP:JAW.map(P)};
  n.roll=Math.atan2(n.eR[1]-n.eL[1],n.eR[0]-n.eL[0]);
  n.jD=n.jP.map(p=>{const dx=p[0]-nose[0],dy=(p[1]-nose[1])*.25,l=Math.hypot(dx,dy)||1;return [dx/l,dy/l]});
  if(!face){face=n;return}
  const k=.5,mix=(a,b)=>Array.isArray(a)?a.map((x,i)=>mix(x,b[i])):a+(b-a)*k;
  for(const key in n)face[key]=mix(face[key],n[key]);
}

let lastT=-1,miss=0;
function frame(){
  if(video.readyState>=2){
    const W=video.videoWidth,H=video.videoHeight;
    if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;face=null}
    if(lm&&on){const t=performance.now();if(t>lastT){lastT=t;try{const r=lm.detectForVideo(video,t);
      if(r.faceLandmarks?.[0]){updateFace(r.faceLandmarks[0]);miss=0}else if(++miss>5)face=null}catch(e){}}}
    gl.viewport(0,0,W,H);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,video);
    const f=on&&face;
    gl.uniform2f(U.res,W,H);gl.uniform1f(U.has,f?1:0);
    if(f){
      gl.uniform2fv(U.eL,f.eL);gl.uniform2fv(U.eR,f.eR);gl.uniform1f(U.eRad,f.eRad);gl.uniform1f(U.eS,lv.eye*MAX.eye);
      gl.uniform2fv(U.jP,f.jP.flat());gl.uniform2fv(U.jD,f.jD.flat());gl.uniform1f(U.jRad,f.jRad);gl.uniform1f(U.jS,lv.jaw*MAX.jaw);
      gl.uniform2fv(U.fC,f.fC);gl.uniform2fv(U.fAx,f.fAx);gl.uniform1f(U.sS,lv.skin*MAX.skin);gl.uniform1f(U.bp,f.bp);
    }
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  }
  requestAnimationFrame(frame);
}

return {
  ok:false,
  // video: 카메라 <video>, cv: 결과를 그릴 <canvas>, status: 상태 문구 콜백
  init(v,cv,status){
    video=v;canvas=cv;if(status)onStatus=status;
    try{this.ok=setupGL()}catch(e){console.warn(e);this.ok=false}
    if(!this.ok){onStatus('이 기기는 보정을 지원하지 않아요. 원본으로 찍혀요.');return false}
    requestAnimationFrame(frame);loadFace();return true;
  },
  set(o){Object.assign(lv,o)},     // {eye,jaw,skin} 0~1
  enable(b){on=b},
  get canvas(){return canvas},
  // 얼굴 기울기로 본 '세우려면 시계방향으로 몇 번 90도 돌려야 하는지' (0~3). 얼굴 없으면 0
  quarter(){if(!face)return 0;const d=face.roll*180/Math.PI;return ((Math.round(-d/90))%4+4)%4}
};
})();
