(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 數學實驗室的門口（2026-12-27）：一間真的數學教室。
  // 房間先用 Blender 搭好、把光算好（tools/world3d/room/），窗外的光、天光、桌燈三種光各存一張，
  // 網頁照現在幾點、天氣好不好，把三張加起來：白天太陽把窗花印在黑板上，晚上點桌燈。
  // 眼睛偏一點，近的東西和遠的東西會錯開（每一點有多遠也存了一張）。
  // 量角器的指針、時鐘的指針、月曆上的字、粉筆畫的角，是當場畫的：影子照那三種光各算各的。
  const DIR = "js/math-room/";
  const doc = g.document || null;
  const { min, max, abs, sin, cos, PI, round, floor, exp, log, hypot, sqrt } = Math;
  const clamp = (v, a = 0, b = 1) => max(a, min(b, v)),
    mix = (a, b, t) => a + (b - a) * t,
    ease = (a, b, x) => ((x = clamp((x - a) / (b - a))), x * x * (3 - 2 * x));

  // ---------- 現在是什麼光 ----------
  // L 桌燈、W 窗外直直照進來的（太陽、月亮）、S 天光；ev 曝光；air 空氣裡看得到多少光
  const LIGHT = {
    night: { L: [1, 0.56, 0.22], W: [0.24, 0.4, 0.8], S: [0.1, 0.15, 0.27], ev: 2.6, air: 0.1 },
    blue: { L: [0.86, 0.48, 0.19], W: [0.1, 0.16, 0.34], S: [0.26, 0.36, 0.66], ev: 2.1, air: 0.05 },
    gold: { L: [0.5, 0.28, 0.11], W: [2.7, 1.12, 0.4], S: [0.4, 0.35, 0.46], ev: 1.7, air: 0.2 },
    day: { L: [0, 0, 0], W: [3.3, 2.8, 2.05], S: [1.04, 1.1, 1.13], ev: 1.62, air: 0.12 },
  };
  const mixLight = (a, b, t) => ({ L: a.L.map((v, i) => mix(v, b.L[i], t)), W: a.W.map((v, i) => mix(v, b.W[i], t)), S: a.S.map((v, i) => mix(v, b.S[i], t)), ev: mix(a.ev, b.ev, t), air: mix(a.air, b.air, t) });
  // alt：太陽多高（度）；cloud、rain：0–1
  function lightAt(alt, cloud = 0.2, rain = 0) {
    const A = LIGHT;
    let q = alt < -7 ? A.night : alt < -1 ? mixLight(A.night, A.blue, ease(-7, -1, alt)) : alt < 3.5 ? mixLight(A.blue, A.gold, ease(-1, 3.5, alt)) : alt < 22 ? mixLight(A.gold, A.day, ease(6, 22, alt)) : A.day;
    const dim = 1 - 0.86 * ease(0.45, 1, cloud) - 0.1 * clamp(rain);
    const up = alt > -1 ? 1 + 0.22 * ease(0.4, 1, cloud) : 1; // 陰天：沒有直直的光，但是到處都有一點光
    q = { ...q, W: q.W.map((v) => v * max(0.03, dim)), S: q.S.map((v, i) => v * up * (cloud > 0.5 ? [0.94, 1, 1.05][i] : 1)), air: q.air * dim };
    // 天色暗、下大雨：白天也開燈
    const gloom = alt > 3 ? ease(0.3, 0.8, rain) : 0;
    if (gloom) q = { ...q, L: q.L.map((v, i) => max(v, A.gold.L[i] * gloom)) };
    return q;
  }
  const lampOn = (q) => q.L[0] > 0.2;
  function nowLight(d = new Date()) {
    const W = L.Weather;
    if (W && W.sky) {
      const s = W.sky(d);
      return { ...lightAt(s.alt, s.cloud, s.rain), alt: s.alt, rain: s.rain, cloud: s.cloud };
    }
    const h = d.getHours() + d.getMinutes() / 60,
      alt = 52 * sin(((h - 6) / 12) * PI);
    return { ...lightAt(alt), alt, rain: 0, cloud: 0.2 };
  }

  // ---------- 著色器 ----------
  const VS = `#version 300 es
in vec2 a;out vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}`;
  const FS = `#version 300 es
precision highp float;precision highp sampler2D;
in vec2 v;out vec4 o;
uniform sampler2D tL,tW,tS,tP,tZ,tId,tAir,tGlow,tUi,tOut,tE,tD,tH;
uniform vec3 wL,wW,wS,uLog;uniform vec4 uFit;uniform vec2 uSway,uPx;uniform vec3 uRes;uniform float uEv,uTime,uZ,uAir,uFlick,uDust,uCloud;
uniform vec3 uPiv,uPivB;uniform vec2 uM,uMb;uniform vec4 uArm;uniform vec4 uTok[6];uniform float uSel[6];
uniform vec4 uClk;uniform vec3 uHands;uniform vec4 uCal;uniform vec4 uSay;uniform vec2 uSayOn;
uniform float uGlowId[32];uniform float uAnyGlow;uniform vec3 uAirMax;uniform vec4 uSlide[6];uniform float uOpen[6];uniform vec4 uVan;
const float K=400.;
vec3 dec(vec3 e,float k){return (exp(e*k)-1.)/K;}
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
// 眼睛偏了以後，這一點看到的是原本圖上的哪裡。z：1 是被擋在後面的那一張
vec3 find(vec2 p){
  if(uZ<.5||dot(uSway,uSway)<1e-10)return vec3(p,0.);
  const int N=22;const float dt=1./float(N);
  for(int i=0;i<=N;i++){float t=1.-float(i)*dt;vec2 q=p+uSway*t;vec3 z=texture(tZ,q).rgb;
    if(z.r>=t-.002){
      if(z.r<t+dt*1.7||i==0){float a=t,b=min(1.,t+dt);for(int k=0;k<4;k++){float m=(a+b)*.5;if(texture(tZ,p+uSway*m).r>=m)a=m;else b=m;}return vec3(p+uSway*a,0.);}
      if(z.g>=t-.002&&z.g<t+dt*1.7)return vec3(q,1.);
    }}
  return vec3(p,0.);
}
vec3 aces(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
vec3 tone(vec3 c){float p=max(c.r,max(c.g,c.b));c+=(p-c)*clamp((p-1.2)/12.,0.,.5);return pow(aces(c*.72),vec3(1./2.2));}
// 指針離這裡多遠（公尺）：x 桿子、y 球。s 是沿著指針的長度，q 是旁邊
vec3 arm(vec2 m,float R){vec2 a=vec2(-cos(uArm.x),sin(uArm.x));float s=dot(m,a),q=dot(m,vec2(-a.y,a.x));float w=mix(.0115,.0030,clamp(s/(R*.99),0.,1.));float bar=abs(q)-w;bar=max(bar,max(-s-.052,s-R*1.05));float hub=length(m)-.030;float ball=length(m-a*R*1.075)-.031;return vec3(min(bar,hub),ball,s);}
float blob(vec2 m,float R,float soft){vec3 d=arm(m,R);return 1.-smoothstep(-soft,soft,min(d.x,d.y));}
void main(){
  vec2 p=uFit.xy+v*uFit.zw;vec3 h=find(p);vec2 q=clamp(h.xy,vec2(.0005),vec2(.9995));
  vec3 cL,cW,cS;
  if(h.z<.5){cL=texture(tL,q).rgb;cW=texture(tW,q).rgb;cS=texture(tS,q).rgb;}
  else{float y=clamp(q.y,.002,.998)/3.;cL=texture(tP,vec2(q.x,y)).rgb;cW=texture(tP,vec2(q.x,y+1./3.)).rgb;cS=texture(tP,vec2(q.x,y+2./3.)).rgb;}
  cL=dec(cL,uLog.x);cW=dec(cW,uLog.y);cS=dec(cS,uLog.z);
  // 拉開的抽屜：開著的樣子先算好了，拉到一半就是把它縮小一點（往消失點靠）
  for(int i=0;i<6;i++){float op=uOpen[i];if(op<.004)continue;vec2 k=p+uSway*uVan.z;k=uVan.xy+(k-uVan.xy)*mix(uVan.w,1.,op);k=(k-uSlide[i].xy)/uSlide[i].zw;if(k.x<=0.||k.y<=0.||k.x>=1.||k.y>=1.)continue;
    vec2 e=vec2((k.x*.996+.002+float(i))/6.,(k.y*.996+.002)/4.);float al=texture(tD,e+vec2(0.,.75)).g*smoothstep(0.,.14,op);if(al<.002)continue;
    cL=mix(cL,dec(texture(tD,e).rgb,uLog.x),al);cW=mix(cW,dec(texture(tD,e+vec2(0.,.25)).rgb,uLog.y),al);cS=mix(cS,dec(texture(tD,e+vec2(0.,.5)).rgb,uLog.z),al);}
  float R=uArm.y;
  // 指針的影子：窗戶的光往右下、畫燈往下、桌燈往左上，天光貼著一圈
  vec2 m=(p-uPiv.xy+uSway*uPiv.z)*uM;float rr=length(m/vec2(1.));bool near=rr<R*1.35&&m.y>-.16;float cap=1.;
  if(near)for(int i=0;i<6;i++){float d=length((p-uTok[i].xy+uSway*uPiv.z)*uM);cap=min(cap,smoothstep(uTok[i].z-.0006,uTok[i].z+.0006,d));}
  if(near){
    bool onP=(rr<R&&m.y>=0.&&!(length(m-vec2(0.,.03))<uArm.z&&m.y>.03))||(abs(m.x)<R&&m.y<0.&&m.y>-R*.078)||(m.y>=0.&&m.y<.03&&abs(m.x)<R);float gap=onP?.022:.050;
    cW*=1.-.93*cap*blob(m-vec2(1.6,-.74)*gap,R,.0016+gap*.02);
    cL*=1.-.55*cap*blob(m-vec2(.0,-.9)*gap*1.6,R,.010+gap*.22);cL*=1.-.30*cap*blob(m-vec2(-.4,.7)*gap,R,.008+gap*.12);
    cS*=1.-.40*cap*blob(m-vec2(.0,-.12)*gap,R,.006+gap*.45);
  }
  // 畫在黑板上的粉筆：角的那一塊、讀數
  vec3 E=dec(texture(tE,clamp(p,0.,1.)).rgb,uLog.x*0.+${(log(1 + 6 * 400)).toFixed(5)});
  vec3 lit=E.r*wL+E.g*wW+E.b*wS;
  vec3 c=cL*wL+cW*wW+cS*wS;
  {
    vec2 b=(p-uPivB.xy)*uMb;float r=length(b-vec2(0.,.0));bool open_=length(b-vec2(0.,.03))<uArm.z*1.02&&b.y>.036;
    if(open_){
      float grain=.55*vn(b*520.)+.45*vn(b*210.);float an=atan(b.y,-b.x);float r0=uArm.z*.80;
      if(uArm.x>.02){
        float inA=smoothstep(.0,.02,uArm.x-an);float edge=abs(r-r0)-.0017;float arc=(1.-smoothstep(.0,.0020,edge))*inA;
        vec2 st=vec2(b.x*.77+b.y*.64,b.y*.77-b.x*.64);float row=st.y*118.+vn(st*vec2(16.,3.))*.9;float hatch=smoothstep(.16,.34,abs(fract(row)-.5))*smoothstep(.18,.62,vn(vec2(st.x*46.,floor(row)*3.7)+.3))*smoothstep(r0,r0-.006,r);
        float dusty=.72+.5*(vn(b*300.)-.5);float a=clamp(arc*(.70+.45*(vn(b*420.)-.35))+hatch*inA*.40*dusty,0.,1.);c=mix(c,vec3(.86,.42,.30)*lit*.66,a);
      }
      if(uSayOn.x>.01){vec2 k=(b-uSay.xy)/uSay.zw+.5;if(all(greaterThan(k,vec2(0.)))&&all(lessThan(k,vec2(1.)))){float t=texture(tUi,vec2(.25+k.x*.5,.64+(1.-k.y)*.18+uSayOn.y)).a;float a=t*smoothstep(.80,.55,grain-.18*t)*uSayOn.x;c=mix(c,vec3(.80,.80,.74)*lit*.72,a);}}
    }
  }
  // 年級的圓牌：選到的那一塊有一圈紅漆、亮一點
  if(near)for(int i=0;i<6;i++){if(uSel[i]==0.)continue;vec2 k=(p-uTok[i].xy+uSway*uPiv.z)*uM;float d=length(k);float on=uSel[i];
    c*=1.+(on>0.?.22:-.18)*abs(on)*(1.-smoothstep(uTok[i].z-.002,uTok[i].z,d));
    if(on>0.){float ring=abs(d-uTok[i].z-.0045)-.0040;float a=(1.-smoothstep(-.0008,.0010,ring))*on;float hi=.75+.5*smoothstep(-.004,.004,(k.y-k.x*.5)*.05+(d-uTok[i].z-.0045));c=mix(c,vec3(.62,.10,.055)*lit*hi,a);}}
  // 時鐘的指針
  {vec2 k=(p-uClk.xy)*uM.x/uClk.w*vec2(1.,-uM.y/uM.x*-1.);k.y=-(p.y-uClk.y)*abs(uM.y)/uClk.w;k.x=(p.x-uClk.x)*uM.x/uClk.w;
    if(uClk.w>0.&&dot(k,k)<1.){vec2 a=vec2(sin(uHands.x),cos(uHands.x)),b=vec2(sin(uHands.y),cos(uHands.y)),e=vec2(sin(uHands.z),cos(uHands.z));vec2 s=vec2(.035,-.045);
      float px=max(uPx.x*uM.x/uClk.w,.004);
      float H=min(seg(k,-a*.10,a*.46)-.036,seg(k,-b*.12,b*.74)-.024),Hs=min(seg(k-s,-a*.10,a*.46)-.036,seg(k-s,-b*.12,b*.74)-.024);H=min(H,length(k)-.060);
      c*=1.-.42*(1.-smoothstep(-.02,.05,Hs));c=mix(c,vec3(.020,.020,.022)*lit+c*.05,1.-smoothstep(-px,px,H));
      float Q=min(seg(k,-e*.18,e*.80)-.007,length(k)-.034);c=mix(c,vec3(.55,.06,.03)*lit*.8,1.-smoothstep(-px,px,Q));}}
  // 月曆：這個月
  {vec2 k=(p-uCal.xy)/uCal.zw;if(uCal.z>0.&&k.x>0.&&k.y>0.&&k.x<1.&&k.y<1.){vec3 t=texture(tUi,vec2(k.x*.5,k.y*.62)).rgb;c*=t;}}
  // 點得到的東西：亮一點，邊邊有一圈光
  if(uAnyGlow>.001&&h.z<.5){vec2 I=texture(tId,q).rg*255./8.+.5;int id=int(I.x),nb=int(I.y);float g0=id<31?uGlowId[id]:0.;c*=1.+g0*.45;float hl=texture(tH,q).r;if(nb>0&&nb<31)c+=vec3(1.,.70,.30)*hl*uGlowId[nb]*1.15/uEv;}
  // 窗外
  float sky=texture(tZ,q).b;if(h.z<.5&&sky>.01){vec2 u=p-uSway*4.;c+=sky*texture(tOut,vec2((u.x+.03)/.16,(u.y-.02)/.72)).rgb*texture(tOut,vec2((u.x+.03)/.16,(u.y-.02)/.72)).rgb*uCloud;}
  // 空氣：一道一道的光、灰塵、燈的暈
  vec2 ar=texture(tAir,clamp(p+uSway*.35,0.,1.)).rg;ar*=ar;float hz=.75+.5*vn(p*vec2(5.,7.)+vec2(uTime*.018,-uTime*.011))*1.;
  c+=wW*ar.r*uAirMax.x*uAir*hz;c+=wL*ar.g*uAirMax.y*.0011*hz*step(.001,wL.x);
  vec2 gx=vec2(clamp(p.x,.004,.996)/3.,clamp(p.y,.01,.99));vec3 g1=texture(tGlow,gx).rgb,g2=texture(tGlow,gx+vec2(1./3.,0.)).rgb;c+=(g1*g1*wL+g2*g2*wW)*1.2*.20;
  if(uDust>0.){float du=0.;for(int i=0;i<3;i++){float f=float(i),s=mix(13.,30.,f*.5);vec2 k=p*vec2(uRes.z,1.)*s+vec2(uTime*(.05+f*.03),uTime*(.024-f*.022))+f*7.3+uSway*vec2(uRes.z,1.)*s*(.6+f*.3);vec2 ic=floor(k),fc=fract(k)-.5;float n=hash(ic+f*31.);vec2 of=(vec2(hash(ic+3.1),hash(ic+8.7))-.5)*.72+.10*vec2(sin(uTime*.31+n*40.),cos(uTime*.23+n*30.));float rad=mix(.030,.085,hash(ic+1.7));float dd=smoothstep(rad,0.,length(fc-of));du+=dd*dd*step(.62,n)*(.30+.70*hash(ic+5.3))*(.55+.45*sin(uTime*(.5+n)+n*50.));}
    c+=max(0.,du)*uDust*(wW*ar.r*uAirMax.x*.50+wL*ar.g*uAirMax.y*.016);}
  // 指針本身：黃銅的桿子、紅琺瑯的球
  if(near){vec3 d=arm(m,R);vec2 a=vec2(-cos(uArm.x),sin(uArm.x)),n2=vec2(-a.y,a.x);float px=uPx.x*uM.x*.75;float qd=dot(m,n2);
    float A=(1.-smoothstep(-px,px,d.x))*cap;
    if(A>0.){float w=mix(.0115,.0030,clamp(d.z/(R*.99),0.,1.));float t=clamp(qd/w,-1.,1.);vec3 n=normalize(vec3(n2*t*1.15,sqrt(max(.05,1.-t*t))));float hub=length(m);
      if(hub<.030){float k=hub/.030;n=normalize(vec3(m/.030*(k<.42?-.4:1.25*k),1.));}
      vec3 lW=normalize(vec3(-1.6,.74,1.2)),lL=normalize(vec3(.05,.95,.55)),lB=normalize(vec3(-.5,-.75,.6));vec3 rf=reflect(vec3(0.,0.,-1.),n);float br=vn(vec2(d.z*30.,qd*2600.))*.18+.88;
      float sW=pow(max(dot(rf,lW),0.),22.)*3.4+max(dot(n,lW),0.)*.35,sL=pow(max(dot(rf,lL),0.),16.)*3.0+pow(max(dot(rf,lB),0.),18.)*1.6+max(dot(n,lL),0.)*.35,sS=.30+.5*smoothstep(-.6,.9,rf.y);
      vec3 k=vec3(1.05,.74,.33)*(E.r*wL*(sL*1.25+.10)+E.g*wW*sW+E.b*wS*sS*1.5)*br;k*=mix(.35,1.,smoothstep(0.,-.0022,d.x));if(hub<.030)k*=.75+.25*smoothstep(.0105,.0125,abs(hub-.002)); c=mix(c,k,A);}
    float B=1.-smoothstep(-px,px,d.y);
    if(B>0.){vec2 u=(m-a*R*1.075)/.031;float zz=sqrt(max(0.,1.-dot(u,u)));vec3 n=vec3(u,zz);vec3 lW=normalize(vec3(-1.6,.74,1.2)),lL=normalize(vec3(.05,.95,.55)),lB=normalize(vec3(-.5,-.75,.6));vec3 rf=reflect(vec3(0.,0.,-1.),n);
      vec3 al=vec3(.60,.080,.040);vec3 k=al*(E.r*wL*(max(dot(n,lL),0.)*1.0+max(dot(n,lB),0.)*.45+.12)+E.g*wW*max(dot(n,lW),0.)*1.7+E.b*wS*(.45+.55*n.z));
      float win=smoothstep(.10,.04,abs(rf.x+.62))*smoothstep(.22,.12,abs(rf.y-.36));k+=(E.g*wW*1.3+E.b*wS*1.1)*win*.9+E.r*wL*(pow(max(dot(rf,lL),0.),70.)*2.6+pow(max(dot(rf,lB),0.),90.)*1.8)+E.b*wS*.10*pow(1.-n.z,3.);
      k*=1.+uArm.w*.35;c=mix(c,k,B);}
  }
  vec2 vg=(v-.5)*vec2(1.05,1.);c*=1.-.42*smoothstep(.22,.62,dot(vg,vg)*1.35);
  c=tone(c*uEv*uFlick);c+=(hash(gl_FragCoord.xy+fract(uTime)*61.)-.5)*.014;o=vec4(c,1.);
}`;

  const can = (() => {
    let r = null;
    return () => {
      if (r === null)
        try {
          const c = doc.createElement("canvas"),
            x = c.getContext("webgl2");
          r = Boolean(x);
          if (x) { const e = x.getExtension("WEBGL_lose_context"); if (e) e.loseContext(); }
        } catch (_) {
          r = false;
        }
      return r;
    };
  })();

  const bits = new Map(); // 圖只下載一次
  function pic(name) {
    if (!bits.has(name)) {
      const p = g.fetch(DIR + name + ".webp").then((r) => { if (!r.ok) throw new Error(name); return r.blob(); }).then((b) => (g.createImageBitmap ? g.createImageBitmap(b, { premultiplyAlpha: "none", colorSpaceConversion: "none" }).catch(() => g.createImageBitmap(b)) : Promise.reject(new Error("no bitmap"))));
      p.catch(() => bits.delete(name));
      bits.set(name, p);
    }
    return bits.get(name);
  }

  // 放進顯示卡以後，解開的那一份就不用留了（一張十幾 MB）；下次要用再從快取拿
  function done(name) {
    const p = bits.get(name);
    bits.delete(name);
    if (p) p.then((im) => im.close && im.close()).catch(() => {});
  }

  // ---------- 一間教室 ----------
  class Room {
    constructor(canvas, meta, o = {}) {
      this.c = canvas;
      this.M = meta;
      this.o = o;
      const x = (this.x = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "high-performance", preserveDrawingBuffer: Boolean(o.keep) }));
      if (!x) throw new Error("webgl2");
      const sh = (t, s) => { const q = x.createShader(t); x.shaderSource(q, s); x.compileShader(q); if (!x.getShaderParameter(q, x.COMPILE_STATUS) && !x.isContextLost()) throw new Error(x.getShaderInfoLog(q)); return q; };
      const pr = (this.p = x.createProgram());
      x.attachShader(pr, sh(x.VERTEX_SHADER, VS));
      x.attachShader(pr, sh(x.FRAGMENT_SHADER, FS));
      x.linkProgram(pr);
      if (!x.getProgramParameter(pr, x.LINK_STATUS) && !x.isContextLost()) throw new Error(x.getProgramInfoLog(pr));
      x.useProgram(pr);
      const b = x.createBuffer();
      x.bindBuffer(x.ARRAY_BUFFER, b);
      x.bufferData(x.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), x.STATIC_DRAW);
      const at = x.getAttribLocation(pr, "a");
      x.enableVertexAttribArray(at);
      x.vertexAttribPointer(at, 2, x.FLOAT, false, 0, 0);
      this.u = {};
      const n = x.getProgramParameter(pr, x.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const q = x.getActiveUniform(pr, i).name.replace(/\[0\]$/, ""); this.u[q] = x.getUniformLocation(pr, q); }
      this.tex = {};
      ["tL", "tW", "tS", "tP", "tZ", "tId", "tAir", "tGlow", "tUi", "tOut", "tE", "tD", "tH"].forEach((k, i) => {
        const t = x.createTexture();
        x.activeTexture(x.TEXTURE0 + i);
        x.bindTexture(x.TEXTURE_2D, t);
        x.texImage2D(x.TEXTURE_2D, 0, x.RGBA, 1, 1, 0, x.RGBA, x.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
        for (const [a, v] of [[x.TEXTURE_WRAP_S, x.CLAMP_TO_EDGE], [x.TEXTURE_WRAP_T, x.CLAMP_TO_EDGE], [x.TEXTURE_MIN_FILTER, k === "tId" ? x.NEAREST : x.LINEAR], [x.TEXTURE_MAG_FILTER, k === "tId" ? x.NEAREST : x.LINEAR]]) x.texParameteri(x.TEXTURE_2D, a, v);
        if (this.u[k]) x.uniform1i(this.u[k], i);
        this.tex[k] = [t, i];
      });
      this.S = { arm: 0, open: new Float32Array(6), sel: new Float32Array(6), glow: new Float32Array(32), sway: [0, 0], fit: [0, 0, 1, 1], say: 0, slot: 0, flick: 1, hold: 0, dust: 1, lamp: 1, air: 1 };
      this.deep = 0;
      this.solve();
    }
    put(k, im) {
      const x = this.x, [t, i] = this.tex[k];
      x.activeTexture(x.TEXTURE0 + i);
      x.bindTexture(x.TEXTURE_2D, t);
      x.pixelStorei(x.UNPACK_FLIP_Y_WEBGL, false);
      x.pixelStorei(x.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      x.pixelStorei(x.UNPACK_COLORSPACE_CONVERSION_WEBGL, x.NONE);
      x.texImage2D(x.TEXTURE_2D, 0, x.RGBA, x.RGBA, x.UNSIGNED_BYTE, im);
    }
    // 房間裡的一點（公尺）在圖上的哪裡（0–1）
    at(X, Y, Z) {
      const [cx, cy, cz, vw, mid] = this.M.cam, d0 = -cy, d = Y - cy, [w, h] = this.M.size, vh = (vw * h) / w;
      return [0.5 + ((X - cx) * d0) / (d * vw), 0.5 - (((Z - cz) * d0) / d + cz - mid) / vh, (1 / d - 1 / d0) / this.M.disp, d / d0];
    }
    solve() {
      const M = this.M, x = this.x, u = this.u, [w, h] = M.size, vw = M.cam[3], vh = (vw * h) / w, [px, pz, R] = M.pro, a = this.at(px, -0.088, pz), b = this.at(px, -0.024, pz);
      x.uniform3f(u.uPiv, a[0], a[1], a[2]);
      x.uniform2f(u.uM, vw * a[3], -vh * a[3]);
      x.uniform3f(u.uPivB, b[0], b[1], b[2]);
      x.uniform2f(u.uMb, vw * b[3], -vh * b[3]);
      const T = [];
      for (let i = 0; i < 6; i++) { const t = PI - (PI / 6) * (i + 0.5), q = this.at(px + 0.645 * R * cos(t), -0.076, pz + 0.645 * R * sin(t)); T.push(q[0], q[1], M.token, 0); }
      this.tokens = T;
      x.uniform4fv(u.uTok, new Float32Array(T));
      this.R = R;
      this.hole = M.hole * R;
      if (M.clock) { const c = this.at(M.clock[0], -0.03, M.clock[1]); x.uniform4f(u.uClk, c[0], c[1], 0, (M.clock[2] * 0.866) / c[3]); } else x.uniform4f(u.uClk, 0, 0, 0, 0);
      if (M.cal) { const [X, Z, W, H] = M.cal, c = this.at(X - W / 2, -0.012, Z + H / 2), e = this.at(X + W / 2, -0.012, Z - H / 2); x.uniform4f(u.uCal, c[0], c[1], e[0] - c[0], e[1] - c[1]); } else x.uniform4f(u.uCal, 0, 0, 0, 0);
      // 抽屜：消失點在鏡頭正對的地方；關著離鏡頭多遠、拉開離多遠
      const far = -0.5 - M.cam[1], nigh = far - 0.175;
      x.uniform4f(u.uVan, 0.5, 0.5 - (M.cam[2] - M.cam[4]) / vh, (1 / nigh - 1 / -M.cam[1]) / M.disp, far / nigh);
      if (M.drawers) x.uniform4fv(u.uSlide, new Float32Array(M.drawers.flat()));
      x.uniform3f(u.uLog, ...M.peak.map((v) => log(1 + v * M.K)));
      x.uniform3f(u.uAirMax, M.air[0], M.air[1], 0);
    }
    async load(alive = () => true) {
      const n = this.M.name, need = ["l", "w", "s", "e", "glow", "air"];
      const got = await Promise.all(need.map((k) => pic(`${n}-${k}`)));
      if (!alive() || this.dead) return false;
      got.forEach((im, i) => this.put({ l: "tL", w: "tW", s: "tS", e: "tE", glow: "tGlow", air: "tAir" }[need[i]], im));
      need.forEach((k) => done(`${n}-${k}`));
      if (this.M.drawers) pic(`${n}-d`).then((im) => { if (!alive() || this.dead) return; this.put("tD", im); done(`${n}-d`); this.pull = 1; if (this.o.deep) this.o.deep(); }).catch(() => {});
      // 近的遠的那幾張晚一點到沒關係，到了眼睛才能偏
      Promise.all(["z", "id", "p", "h"].map((k) => pic(`${n}-${k}`))).then((q) => {
        if (!alive() || this.dead) return;
        this.put("tZ", q[0]);
        this.put("tId", q[1]);
        this.put("tP", q[2]);
        this.put("tH", q[3]);
        ["z", "id", "p", "h"].forEach((k) => done(`${n}-${k}`));
        this.deep = 1;
        if (this.o.deep) this.o.deep();
      }).catch(() => {});
      return true;
    }
    size(w, h, dpr) {
      const W = max(2, round(w * dpr)), H = max(2, round(h * dpr));
      if (W !== this.c.width || H !== this.c.height) (this.c.width = W), (this.c.height = H);
      this.css = [w, h];
      this.x.viewport(0, 0, W, H);
    }
    draw(q, t, date = new Date()) {
      const x = this.x, u = this.u, S = this.S, M = this.M;
      if (this.dead || x.isContextLost()) return;
      const k = S.lamp;
      x.uniform3f(u.wL, q.L[0] * k, q.L[1] * k, q.L[2] * k);
      x.uniform3f(u.wW, ...q.W);
      x.uniform3f(u.wS, ...q.S);
      x.uniform1f(u.uEv, q.ev);
      x.uniform1f(u.uFlick, S.flick);
      x.uniform1f(u.uAir, q.air);
      x.uniform1f(u.uDust, S.dust);
      x.uniform1f(u.uCloud, q.sky || 1);
      x.uniform1f(u.uTime, t % 1000);
      x.uniform1f(u.uZ, this.deep);
      x.uniform4f(u.uFit, ...S.fit);
      x.uniform2f(u.uPx, S.fit[2] / this.css[0], S.fit[3] / this.css[1]);
      x.uniform3f(u.uRes, this.c.width, this.c.height, M.size[0] / M.size[1]);
      x.uniform2f(u.uSway, ...S.sway);
      x.uniform4f(u.uArm, S.arm, this.R, this.hole, S.hold);
      x.uniform1fv(u.uSel, S.sel);
      x.uniform1fv(u.uOpen, S.open);
      x.uniform1fv(u.uGlowId, S.glow);
      x.uniform1f(u.uAnyGlow, max(...S.glow));
      const side = S.arm < PI / 2 ? 1 : -1, r = this.hole;
      if (S.slot) x.uniform4f(u.uSay, 0, r * 0.47, r * 1.5, r * 0.54); else x.uniform4f(u.uSay, side * r * 0.40, r * 0.40, r * 0.98, r * 0.3675);
      x.uniform2f(u.uSayOn, S.say, S.slot ? 0.18 : 0);
      const s = date.getSeconds() + (S.sweep ? date.getMilliseconds() / 1000 : 0), mi = date.getMinutes() + s / 60, hr = (date.getHours() % 12) + mi / 60;
      x.uniform3f(u.uHands, (hr / 6) * PI, (mi / 30) * PI, (s / 30) * PI);
      x.drawArrays(x.TRIANGLES, 0, 3);
    }
    drop() {
      this.dead = true;
      const e = this.x.getExtension("WEBGL_lose_context");
      if (e) e.loseContext();
    }
  }

  // 月曆和粉筆字：畫在一張小畫布上（上面 62% 左半是月曆；下面兩條是字）
  function paintUi(c, d, say, ask) {
    const N = 1024, x = c.getContext("2d");
    if (c.width !== N) (c.width = N), (c.height = N);
    x.clearRect(0, 0, N, N);
    const W = N / 2, H = N * 0.62, serif = '"Studio Serif TC","Studio Serif Latin","Noto Serif TC","PMingLiU",serif', kai = '"Studio Chalk","LXGW WenKai TC","BiauKai","DFKai-SB",' + serif;
    x.fillStyle = "#fff";
    x.fillRect(0, 0, W, H);
    x.textAlign = "center";
    x.textBaseline = "alphabetic";
    x.fillStyle = "#23262a";
    x.font = `700 46px ${serif}`;
    x.fillText(`${d.getFullYear()} 年 ${d.getMonth() + 1} 月`, W / 2, 104);
    x.font = `600 24px ${serif}`;
    const cw = (W - 56) / 7, first = new Date(d.getFullYear(), d.getMonth(), 1).getDay(), days = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(), rows = Math.ceil((first + days) / 7), rh = (H - 200) / rows;
    [..."日一二三四五六"].forEach((t, i) => { x.fillStyle = i === 0 ? "#b23a24" : "#5a5f62"; x.fillText(t, 28 + cw * (i + 0.5), 156); });
    x.strokeStyle = "#c9c4b6"; x.lineWidth = 2; x.beginPath(); x.moveTo(30, 172); x.lineTo(W - 30, 172); x.stroke();
    x.font = `700 31px ${serif}`;
    for (let n = 1; n <= days; n++) {
      const i = first + n - 1, X = 28 + cw * ((i % 7) + 0.5), Y = 172 + rh * (floor(i / 7) + 0.5) + 11;
      x.fillStyle = i % 7 === 0 ? "#b23a24" : "#2a2d30";
      x.fillText(String(n), X, Y);
      if (n === d.getDate()) { x.strokeStyle = "#d1341f"; x.lineWidth = 4.5; x.lineCap = "round"; x.beginPath(); x.ellipse(X, Y - 11, 25, 23, -0.2, -1.2, 5.35); x.stroke(); }
    }
    const y0 = N * 0.64, h = N * 0.18;
    x.fillStyle = "#fff";
    if (say) {
      x.textAlign = "left"; x.font = `700 150px ${kai}`; const a = x.measureText(say[0]).width; x.font = `700 100px ${kai}`; const b = x.measureText(say[1]).width, all = a + 26 + b, k = min(1, 460 / all) , X = N / 2 - (all * k) / 2;
      x.save(); x.translate(X, y0 + 132); x.scale(k * 1, 1 * k); x.font = `700 150px ${kai}`; x.fillText(say[0], 0, 0); x.font = `700 100px ${kai}`; x.fillText(say[1], a + 26, 0); x.restore();
    }
    if (ask) { x.textAlign = "center"; x.font = `700 84px ${kai}`; ask.forEach((t, i) => x.fillText(t, N / 2, y0 + h + 82 + i * 88)); }
  }
  // 窗外：對面的樓。晚上有幾戶亮著
  function paintOut(c, q) {
    const w = 160, h = 400, x = c.getContext("2d"), a = q.alt, day = ease(-5, 10, a), gold = ease(-6, 0, a) * (1 - ease(6, 18, a));
    c.width = w; c.height = h;
    const s = x.createLinearGradient(0, 0, 0, h), rgb = (n, d, o) => `rgb(${[0, 1, 2].map((i) => round(mix(mix(n[i], d[i], day), o[i], gold * 0.75))).join()})`;
    const grey = ease(0.45, 0.95, q.cloud || 0), sky = (a, b) => a.map((v, i) => mix(v, b[i], grey)); // 陰天、下雨：窗外是灰的
    s.addColorStop(0, rgb(sky([10, 17, 40], [20, 23, 34]), sky([120, 176, 224], [138, 148, 156]), sky([92, 96, 140], [104, 102, 116]))); s.addColorStop(0.75, rgb(sky([26, 38, 70], [40, 43, 56]), sky([214, 232, 240], [190, 197, 200]), sky([255, 170, 104], [190, 164, 150])));
    x.fillStyle = s; x.fillRect(0, 0, w, h);
    let r = 7; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
    for (const [X, Y, W] of [[-8, 150, 70], [58, 96, 78], [124, 190, 60]]) {
      x.fillStyle = rgb([13, 17, 27], [150, 146, 138], [92, 66, 66]); x.fillRect(X, Y, W, h - Y); x.fillStyle = rgb([20, 26, 40], [176, 172, 162], [140, 96, 84]); x.fillRect(X, Y, 5, h - Y);
      for (let j = Y + 14; j < h; j += 34) for (let i = X + 11; i < X + W - 14; i += 21) { const on = rnd() < 0.3; x.fillStyle = on && day < 0.7 ? `rgba(255,${190 + round(rnd() * 40)},${110 + round(rnd() * 50)},${mix(0.95, 0.2, day)})` : rgb([20, 28, 46], [92, 116, 130], [84, 80, 96]); x.fillRect(i, j, 13, 18); }
    }
    q.sky = mix(0.55, 1.5, day);
  }

  L.MathRoom = { DIR, LIGHT, lightAt, nowLight, lampOn, can, Room, paintUi, paintOut, pic };
})(typeof window === "undefined" ? globalThis : window);
