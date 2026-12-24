// A tela: terreno, água, luz, gente, casas e câmera.
import * as T from '../vendor/three.module.js';
import * as S from './sim.js';
import * as M from './models.js';
const{N,NN,at,clamp}=S,M2=N*2;
const NOISE=`float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,r=0.;for(int i=0;i<3;i++){r+=a*vn(p);p=p*2.03+7.1;a*=.5;}return r*1.07;}
`;
export const U={time:{value:0},night:{value:0},sea:{value:0},snow:{value:0},sun:{value:new T.Vector3(0,1,0)},sunC:{value:new T.Color()},sky:{value:new T.Color()},zen:{value:new T.Color()},ring:{value:new T.Vector4(0,0,0,0)},ringC:{value:new T.Color('#fff')},tA:{value:null},tB:{value:null},tH:{value:null},rainy:{value:0}};
export let R,cam,scene;let sun,hemi,terrain,tg,water,dome,D=new Float32Array(NN),dirty=null,lastHv=-1,lastBv=-1,lastS=-9,texA,texB,texH;
const inst={},tmp=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),v3=new T.Vector3(),s3=new T.Vector3(),col=new T.Color();
export const view={x:N/2,z:N/2,y:0,dist:62,yaw:.6,pitch:.86,tx:N/2,tz:N/2,td:62,tyaw:.6,tp:.86,shake:0,follow:0};

export const load=()=>M.load();
export function init(canvas){R=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.0;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;
  scene=new T.Scene();scene.fog=new T.Fog('#bcd8e4',120,420);cam=new T.PerspectiveCamera(42,1,.25,900);
  hemi=new T.HemisphereLight('#cfe6ff','#7f7a58',1.5);scene.add(hemi);sun=new T.DirectionalLight('#fff',3);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.05;scene.add(sun,sun.target);
  mkTerrain();mkWater();mkSky();mkInstances();addEventListener('resize',size)}
let resK=1;export function setRes(k){resK=k;size()}
export function size(){const w=innerWidth,h=innerHeight;R.setPixelRatio(resK<=1?resK*Math.min(devicePixelRatio,1.5):resK==='native'?Math.min(devicePixelRatio,2):Math.min(devicePixelRatio,resK/h));R.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?58:42;cam.updateProjectionMatrix()}
export function setShadows(on){R.shadowMap.enabled=on;sun.castShadow=on;scene.traverse(o=>{if(o.material)for(const m of[].concat(o.material))m.needsUpdate=true})}

/* altura suave (B-spline quadrática): o chão e tudo que pisa nele usam a mesma conta */
export function H(x,z){const X=x-.5,Z=z-.5,i=Math.round(X),j=Math.round(Z),fx=X-i,fz=Z-j;const a=.5*(.5-fx)**2,b=.75-fx*fx,c=.5*(.5+fx)**2,d=.5*(.5-fz)**2,f=.75-fz*fz,g=.5*(.5+fz)**2;const r=k=>{const y=clamp(k,0,N-1)*N;return a*D[y+clamp(i-1,0,N-1)]+b*D[y+clamp(i,0,N-1)]+c*D[y+clamp(i+1,0,N-1)]};return d*r(j-1)+f*r(j)+g*r(j+1)}

function mkTerrain(){tg=new T.BufferGeometry();const n=M2+1,p=new Float32Array(n*n*3),nn=new Float32Array(n*n*3),ix=new Uint32Array(M2*M2*6);let k=0;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const o=(j*n+i)*3;p[o]=i/2;p[o+2]=j/2;nn[o+1]=1}for(let j=0;j<M2;j++)for(let i=0;i<M2;i++){const a=j*n+i,b=a+1,c=a+n,d=c+1;if((i+j)&1){ix.set([a,c,b,b,c,d],k)}else ix.set([a,c,d,a,d,b],k);k+=6}
  tg.setAttribute('position',new T.BufferAttribute(p,3));tg.setAttribute('normal',new T.BufferAttribute(nn,3));tg.setIndex(new T.BufferAttribute(ix,1));
  const dt=()=>{const t=new T.DataTexture(new Uint8Array(NN*4),N,N,T.RGBAFormat);t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;return t};texA=dt();texB=dt();U.tA.value=texA;U.tB.value=texB;
  texH=new T.DataTexture(new Uint16Array(NN),N,N,T.RedFormat,T.HalfFloatType);texH.magFilter=texH.minFilter=T.LinearFilter;U.tH.value=texH;
  const m=new T.MeshLambertMaterial({color:'#fff'});m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uT:U.time,uSea:U.sea,uSnow:U.snow,tA:U.tA,tB:U.tB,uRing:U.ring,uRingC:U.ringC,uNight:U.night});
    s.vertexShader='varying vec3 vW;varying vec3 vNn;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position;vNn=normal;');
    s.fragmentShader='varying vec3 vW;varying vec3 vNn;uniform float uT,uSea,uSnow,uNight;uniform sampler2D tA,tB;uniform vec4 uRing;uniform vec3 uRingC;\n'+NOISE+s.fragmentShader.replace('#include <color_fragment>',`
      vec2 uv=vW.xz/${N}.;vec2 wb=(vec2(vn(vW.xz*1.7),vn(vW.xz*1.7+31.))-.5)*.011;vec4 A=texture2D(tA,uv+wb),B=texture2D(tB,uv+wb);
      float n1=fbm(vW.xz*.9),n2=vn(vW.xz*7.),n3=vn(vW.xz*23.),h=vW.y-uSea,sl=1.-normalize(vNn).y;
      vec3 lush=mix(vec3(.105,.245,.045),vec3(.2,.36,.075),n1),dry=mix(vec3(.44,.37,.13),vec3(.55,.46,.2),n1);
      vec3 c=mix(dry,lush,smoothstep(.12,.62,A.r+(n1-.5)*.25));c=mix(c,c*vec3(.55,.68,.5),B.a*.75);
      c*=.86+.2*n2+.12*n3;float sand=smoothstep(.21,.07,h+(n1-.5)*.13);vec3 sc=mix(vec3(.6,.46,.25),vec3(.7,.57,.34),n1)*(.92+.12*n3);
      float des=smoothstep(.55,.72,B.g+(n1-.5)*.12)*smoothstep(.52,.3,A.a);c=mix(c,mix(vec3(.72,.5,.25),vec3(.8,.6,.33),n1)*(.93+.1*n3),des);c=mix(c,sc,sand);
      float rk=max(smoothstep(.17,.34,sl+(n2-.5)*.08),smoothstep(2.7,3.5,vW.y+(n1-.5)*1.3));vec3 rc=mix(vec3(.24,.22,.2),vec3(.42,.39,.35),fbm(vW.xz*2.+vW.y*1.7))*(.8+.35*n2);c=mix(c,rc,rk);
      float wr=smoothstep(.16,.62,A.b+(n2-.5)*.22);c=mix(c,mix(vec3(.4,.27,.14),vec3(.52,.38,.22),n2)*(.9+.15*n3),wr*.9);
      c=mix(c,vec3(.035,.03,.028)*(1.+n2*1.6),smoothstep(.1,.8,A.g+(n2-.5)*.3)*.92);
      float sn=smoothstep(.0,.07,.17-B.g+uSnow+(n1-.5)*.12)*(1.-smoothstep(.42,.62,sl)*.7)*step(.02,h);c=mix(c,vec3(.86,.91,.97)*(.93+.07*n3),sn*(1.-A.g));
      float wet=smoothstep(.07,-.02,h);c=mix(c,c*vec3(.62,.66,.66),wet);c=mix(c,vec3(.05,.17,.2),smoothstep(-.2,-2.,h));
      vec2 cp=vW.xz*.03+uT*vec2(.008,.003);float cs=smoothstep(.5,.78,vn(cp)*.7+vn(cp*2.7)*.3);c*=1.-.28*cs*(1.-uNight);
      diffuseColor.rgb=c;`).replace('#include <emissivemap_fragment>',`
      float lv=smoothstep(.15,.5,B.r+(n2-.5)*.25);totalEmissiveRadiance+=lv*mix(vec3(1.6,.22,.02),vec3(3.,1.5,.25),smoothstep(.35,.8,fbm(vW.xz*2.4+uT*.1)));
      if(uRing.w>0.){float rd=length(vW.xz-uRing.xy)-uRing.z,aw=max(fwidth(rd),.015);float ln=1.-smoothstep(aw*1.2,aw*2.4,abs(rd));float da=step(.35,fract(atan(vW.z-uRing.y,vW.x-uRing.x)*max(3.,floor(uRing.z*3.))/3.14159+uT*.4));totalEmissiveRadiance+=uRingC*(ln*da*.9+smoothstep(0.,-uRing.z,rd)*0.+step(rd,0.)*.07)*uRing.w;}`)};
  terrain=new T.Mesh(tg,m);terrain.receiveShadow=true;terrain.castShadow=true;terrain.frustumCulled=false;scene.add(terrain)}
function remesh(b){const n=M2+1,p=tg.attributes.position.array,nn=tg.attributes.normal.array;const x0=Math.max(0,b[0]*2-3),x1=Math.min(M2,b[2]*2+5),y0=Math.max(0,b[1]*2-3),y1=Math.min(M2,b[3]*2+5);
  for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++)p[(j*n+i)*3+1]=H(i/2,j/2);
  for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const o=j*n+i,l=p[(o-(i>0?1:0))*3+1],r=p[(o+(i<M2?1:0))*3+1],u=p[(o-(j>0?n:0))*3+1],d=p[(o+(j<M2?n:0))*3+1];let a=l-r,c=u-d;const q=1/Math.hypot(a,1,c);nn[o*3]=a*q;nn[o*3+1]=q;nn[o*3+2]=c*q}
  tg.attributes.position.needsUpdate=true;tg.attributes.normal.needsUpdate=true;const h=texH.image.data;for(let j=Math.max(0,b[1]-1);j<=Math.min(N-1,b[3]+1);j++)for(let i=Math.max(0,b[0]-1);i<=Math.min(N-1,b[2]+1);i++)h[j*N+i]=T.DataUtils.toHalfFloat(D[j*N+i]);texH.needsUpdate=true}
function heights(dt,snap){const W=S.W;if(W.hv!==lastHv||snap){lastHv=W.hv;dirty=1}if(!dirty)return;let a=N,b=N,c=-1,d=-1,m=0;const k=snap?1:1-Math.exp(-dt*4.5);for(let i=0;i<NN;i++){const f=W.h[i]-D[i];if(f===0)continue;D[i]=Math.abs(f)<.004?W.h[i]:D[i]+f*k;const x=i%N,y=i/N|0;if(x<a)a=x;if(x>c)c=x;if(y<b)b=y;if(y>d)d=y;m=1}if(m){remesh(snap?[0,0,N-1,N-1]:[a,b,c,d]);lastBv=-1;lastS=-9}else dirty=0}

function mkWater(){const g=new T.PlaneGeometry(1500,1500,1,1);g.rotateX(-Math.PI/2);const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:U.time,tH:U.tH,uSea:U.sea,uSun:U.sun,uSunC:U.sunC,uSky:U.sky,uZen:U.zen,uNight:U.night,uCam:{value:new T.Vector3()},uFog:{value:new T.Vector2(120,420)},uRing:U.ring,uRingC:U.ringC},
  vertexShader:'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:NOISE+`varying vec3 vW;uniform float uT,uSea,uNight;uniform sampler2D tH;uniform vec3 uSun,uSunC,uSky,uZen,uCam,uRingC;uniform vec2 uFog;uniform vec4 uRing;
  float hh(vec2 p){float a=vn(p*.55+uT*vec2(.13,.08))+vn(p*1.3-uT*vec2(.1,.2))*.5+vn(p*3.1+uT*vec2(.3,-.15))*.22;return a;}
  void main(){vec2 uv=vW.xz/${N}.;vec2 cl=clamp(uv,.004,.996);float out1=length(uv-cl);float d=uSea-texture2D(tH,cl).r+min(out1*40.,3.);float dist=length(uCam-vW);
    float e=.12;vec2 p=vW.xz;float a=hh(p),fa=smoothstep(170.,25.,dist);vec3 n=normalize(vec3((a-hh(p+vec2(e,0)))*.55*fa,1.*.5,(a-hh(p+vec2(0,e)))*.55*fa));vec3 v=normalize(uCam-vW);
    vec3 sh=vec3(.12,.56,.55),md=vec3(.025,.27,.4),dp=vec3(.012,.1,.2);vec3 c=mix(sh,md,smoothstep(.02,.75,d));c=mix(c,dp,smoothstep(.7,2.7,d));float day=1.-uNight*.86;c*=day;c*=.9+.2*vn(p*.09+uT*.02);
    float fr=.04+.72*pow(1.-max(dot(n,v),0.),4.);vec3 r=reflect(-v,n);vec3 sk=mix(uSky,uZen,clamp(r.y*1.3,0.,1.));c=mix(c,sk*.85,fr);float sp=pow(max(dot(r,normalize(uSun)),0.),240.);c+=uSunC*sp*1.3+uSunC*pow(max(dot(r,normalize(uSun)),0.),26.)*.05;
    float w=sin(d*17.-uT*1.25+vn(p*.7)*5.)*.5+.5,nz=vn(p*4.6+uT*.25)*.6+vn(p*11.-uT*.3)*.4;float open=smoothstep(.15,.6,vn(vW.xz*.05)+smoothstep(-.02,.06,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y))-.32)*-.5+.12);float fo=smoothstep(.1,.0,d)*smoothstep(.4,.66,nz+.2*smoothstep(.05,0.,d))*.8+smoothstep(.42,.06,d)*smoothstep(.88,1.,w)*smoothstep(.45,.62,nz)*.55*open;c=mix(c,vec3(.93,.98,.98)*(day*.9+.1),clamp(fo,0.,1.)*.85);
    float al=clamp(mix(.42,.96,smoothstep(.0,.85,d))+fo,0.,1.);al=mix(al,1.,smoothstep(.8,1.8,d));
    if(uRing.w>0.){float rd=length(vW.xz-uRing.xy)-uRing.z,aw=max(fwidth(rd),.015);c+=uRingC*(1.-smoothstep(aw*1.2,aw*2.4,abs(rd)))*.7*step(.35,fract(atan(vW.z-uRing.y,vW.x-uRing.x)*max(3.,floor(uRing.z*3.))/3.14159+uT*.4));}
    c=mix(c,uSky,smoothstep(uFog.x,uFog.y,dist));gl_FragColor=vec4(c,al);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`});water=new T.Mesh(g,m);water.position.set(N/2,0,N/2);water.renderOrder=2;water.frustumCulled=false;scene.add(water)}
function mkSky(){const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:false,uniforms:{uSky:U.sky,uZen:U.zen,uSun:U.sun,uSunC:U.sunC,uNight:U.night},vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);}',
  fragmentShader:NOISE+`varying vec3 vD;uniform vec3 uSky,uZen,uSun,uSunC;uniform float uNight;void main(){vec3 d=normalize(vD);vec3 c=mix(uSky,uZen,pow(clamp(d.y,0.,1.),.55));float s=max(dot(d,normalize(uSun)),0.);c+=uSunC*(pow(s,900.)*4.+pow(s,8.)*.1);vec2 q=floor(d.xz/(abs(d.y)+.35)*160.);c+=step(.9955,h21(q))*uNight*step(.02,d.y)*h21(q+3.);gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`});dome=new T.Mesh(new T.SphereGeometry(10,32,16),m);dome.renderOrder=-10;dome.frustumCulled=false;scene.add(dome)}

/* material das peças: cor do povo, janelas acesas, vento e membros que se mexem */
function mat(kind){const m=new T.MeshLambertMaterial({vertexColors:true});m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uT:U.time,uNight:U.night,uSnow:U.snow});const ppl=kind==='ppl';if(kind==='b')s.uniforms.uTex={value:M.atlas};
  s.vertexShader=`attribute vec3 aT;attribute vec3 iTint;${ppl?'attribute float aPz;attribute vec3 iSkin;attribute vec3 iHair;attribute vec4 iAnim;attribute vec4 iCarry;attribute vec2 iShow;':''}uniform float uT;varying float vWin;varying float vUp;varying float vTg;varying vec3 vO;varying vec3 vNO;varying float vRn;${kind==='b'?'attribute vec2 aUv;varying vec2 vTu;varying float vLy;':''}\n`+s.vertexShader.replace('#include <color_vertex>',`#include <color_vertex>
    int tg=int(aT.x+.5);vWin=0.;vTg=aT.x;vRn=fract(sin(dot(instanceMatrix[3].xz,vec2(12.98,78.23)))*43758.5);${kind==='b'?'vTu=aUv;vLy=aT.y;if(distance(iTint,vec3(.0423,.0343,.0307))<.004)vColor.rgb*=.3;if(tg==15)vColor.rgb=mix(vec3(.27,.2,.15),iTint,.6);':''}if(tg==1)vColor.rgb=${ppl?'iTint':'iTint*.92'};else if(tg==8)vColor.rgb=${ppl?'mix(iTint*.25,vec3(.1,.065,.045),.65)':'mix(iTint,vec3(.42,.2,.1),.3)*.6'};else if(tg==2)vWin=${ppl?'1.':'.25+.75*step(.28,fract(sin(dot(floor(position*9.)+instanceMatrix[3].xyz,vec3(12.98,78.2,37.7)))*43758.5))'};
    ${ppl?'else if(tg==3)vColor.rgb=iSkin;else if(tg==4)vColor.rgb=iHair;else if(tg==5)vColor.rgb=iCarry.rgb;':''}`)
   .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
    ${ppl?`float lb=aT.y,al=abs(lb),sg=sign(lb),an=0.;if(al>.5){float w=sin(iAnim.x)*sg*(al>1.5?-1.:1.);an=w*iAnim.y;if(al>1.5){an+=iAnim.z*(-1.1+.75*sin(iAnim.x*1.0));if(iCarry.a>.5)an=-1.15;}}if(aPz!=0.)an*=smoothstep(0.,.07,aT.z-position.y);float ca=cos(an),sa=sin(an);objectNormal.yz=mat2(ca,sa,-sa,ca)*objectNormal.yz;`:''}`)
   .replace('#include <begin_vertex>',`#include <begin_vertex>
    ${ppl?`transformed.yz-=vec2(aT.z,aPz);transformed.yz=mat2(ca,sa,-sa,ca)*transformed.yz;transformed.yz+=vec2(aT.z,aPz);int t2=int(aT.x+.5);if((t2==5&&iCarry.a<.5)||(t2==6&&iShow.x<.5)||(t2==7&&iShow.y<.5))transformed*=0.;transformed.y+=abs(sin(iAnim.x))*iAnim.y*.02;`:''}
    ${kind==='tree'?`float ph=instanceMatrix[3].x*.7+instanceMatrix[3].z*.5;float bn=max(transformed.y-.25,0.);transformed.x+=sin(uT*1.4+ph)*.035*bn;transformed.z+=cos(uT*1.1+ph)*.025*bn;`:''}vO=position;vNO=objectNormal;vUp=normalize((instanceMatrix*vec4(objectNormal,0.)).xyz).y;`);
  s.fragmentShader='varying float vWin;varying float vUp;varying float vTg;varying vec3 vO;varying vec3 vNO;varying float vRn;uniform float uNight,uSnow;\n'+(kind==='b'?'precision highp sampler2DArray;uniform sampler2DArray uTex;varying vec2 vTu;varying float vLy;float tH=1.;\n':'')+NOISE+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    ${kind==='b'?`if(vLy>.5){vec3 q=texture(uTex,vec3(vTu,floor(vLy-.5))).rgb*2.;diffuseColor.rgb*=pow(q,vec3(1.45));tH=dot(q,vec3(.333));}diffuseColor.rgb*=(.93+.14*vRn)*(abs(vNO.y)<.5?mix(.66,1.,smoothstep(-.05,.2,vO.y)):1.);`:''}
    ${kind==='tree'?`if(vTg>19.){float n=vn(vO.xz*13.+vO.y*9.)*.55+vn(vO.xy*31.+vO.z*17.)*.45;diffuseColor.rgb*=(.58+.78*n)*(.72+.4*smoothstep(.25,1.15,vO.y))*mix(vec3(1.12,1.02,.72),vec3(.86,1.,1.06),vRn);}else diffuseColor.rgb*=.8+.35*vn(vec2(vO.x*40.+vO.z*40.,vO.y*9.));`:''}
    ${ppl?'diffuseColor.rgb*=.93+.12*vn(vO.xy*60.);':'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.92,.97),smoothstep(.35,.8,vUp)*clamp(uSnow*4.,0.,.85)*(1.-step(.01,vWin)));'}`).replace('#include <normal_fragment_maps>',kind==='b'?`if(vLy>.5){vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1)*faceDirection;vec3 gr=sign(dt)*(dFdx(tH)*r1+dFdy(tH)*r2)*.0035;normal=normalize(abs(dt)*normal-gr);}`:'').replace('#include <emissivemap_fragment>',`totalEmissiveRadiance+=vWin*uNight*vec3(1.5,.86,.32)*step(.4,vWin);`)};
  m.customProgramCacheKey=()=>kind;return m}
function mkI(name,geo,cap,kind,extra){const m=new T.InstancedMesh(geo,mats[kind]||=mat(kind),cap);m.instanceMatrix.setUsage(T.DynamicDrawUsage);const a=(n,s)=>{const b=new T.InstancedBufferAttribute(new Float32Array(cap*s),s);b.setUsage(T.DynamicDrawUsage);geo.setAttribute(n,b);return b};m.A={tint:a('iTint',3)};if(kind==='ppl'&&!geo.attributes.aPz)geo.setAttribute('aPz',new T.BufferAttribute(new Float32Array(geo.attributes.position.count),1));if(kind==='ppl')Object.assign(m.A,{skin:a('iSkin',3),hair:a('iHair',3),anim:a('iAnim',4),carry:a('iCarry',4),show:a('iShow',2)});m.count=0;m.castShadow=true;m.receiveShadow=kind!=='ppl';m.frustumCulled=false;scene.add(m);inst[name]=m;m.cap=cap;return m}
const mats={};
function mkInstances(){const B=M.buildings();for(const k in B)mkI('b_'+k,B[k],k==='roca'||k==='trigo'?420:k.startsWith('casa')?300:80,'b');const t=M.trees();for(const k in t)mkI('t_'+k,t[k],k==='leaf'||k==='pine'?4200:k==='palm'?900:k==='bush'?1300:1200,'tree');
  mkI('pm',M.person(false),1000,'ppl');mkI('pf',M.person(true),1000,'ppl');const an=M.animals();mkI('deer',an.deer,220,'ppl');mkI('stag',an.stag,120,'ppl');mkI('wolf',an.wolf,60,'ppl');mkI('boat',M.tex(M.boat()),120,'b');
  const cg=new T.PlaneGeometry(2,2);cg.rotateX(-Math.PI/2);const cs=new T.InstancedBufferAttribute(new Float32Array(40*3),3);cs.setUsage(T.DynamicDrawUsage);cg.setAttribute('iC',cs);
  const c=new T.InstancedMesh(cg,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:U.time,uSunC:U.sunC,uSky:U.sky,uNight:U.night},vertexShader:'attribute vec3 iC;varying vec2 vP;varying vec3 vC;void main(){vP=position.xz;vC=iC;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
    fragmentShader:NOISE+`varying vec2 vP;varying vec3 vC;uniform float uT,uNight;uniform vec3 uSunC,uSky;void main(){float r=length(vP);vec2 q=vP*2.1+vC.x*17.;float n=fbm(q+uT*.012),n2=fbm(q+vec2(.16,-.2)+uT*.012);float a=smoothstep(.34,.72,n+(.52-r*.72));vec3 c=mix(vec3(.72,.79,.86),vec3(1.),clamp(.55+(n-n2)*3.2,0.,1.))*mix(vec3(1.),uSunC,.45);c=mix(c,vec3(.3,.36,.43),vC.z);c*=1.-uNight*.82;gl_FragColor=vec4(c,a*vC.y*smoothstep(1.,.8,r));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`}),40);c.instanceMatrix.setUsage(T.DynamicDrawUsage);c.A=cs;c.frustumCulled=false;c.renderOrder=5;c.count=0;scene.add(c);inst.cloud=c}
const put=(m,i,x,y,z,ry,sx,sy=sx,sz=sx,rx=0,rz=0)=>{e.set(rx,ry,rz,'YXZ');q.setFromEuler(e);tmp.compose(v3.set(x,y,z),q,s3.set(sx,sy,sz));m.setMatrixAt(i,tmp)};
const flush=(m,n)=>{m.count=n;m.instanceMatrix.needsUpdate=true;for(const k in m.A)m.A[k].needsUpdate=true};
const rh=(n,k)=>{const s=Math.sin(n*12.9898+k*78.233)*43758.5453;return s-Math.floor(s)};
function vegetation(){const W=S.W,n={leaf:0,pine:0,palm:0,bush:0,rock:0,ore:0};for(let i=0;i<NN;i++){const r=W.res[i];if(!r)continue;const x=i%N+.5+(rh(i,1)-.5)*.75,z=(i/N|0)+.5+(rh(i,2)-.5)*.75;let k,s;if(r===1){const t=S.temp(i);k=t<.33?'pine':t>.58&&W.wet[i]<.45?'palm':t<.42&&rh(i,3)<.5?'pine':'leaf';s=(.35+.8*W.amt[i])*(.85+rh(i,4)*.45)}else if(r===2){k='bush';s=.55+.6*W.amt[i]}else{k=r===3?'rock':'ore';s=(.6+rh(i,4)*.6)*(.45+.55*W.amt[i])}
    const m=inst['t_'+k];if(n[k]>=m.cap)continue;const y=H(x,z);put(m,n[k],x,y-.03,z,rh(i,5)*6.283,s,s*(.88+rh(i,6)*.28),s);n[k]++}for(const k in n)flush(inst['t_'+k],n[k])}
function buildings(){const W=S.W,n={};for(const b of W.bld.values()){const V=W.vil.get(b.vil),C=V&&W.civ.get(V.civ);let k=b.t==='casa'?'casa'+b.lv:b.t;const vr=M.VAR[k];if(vr)k=vr[(rh(b.id,4)*vr.length)|0];const add=(k,sy,s=1,dy=0)=>{const m=inst['b_'+k],i=n[k]=(n[k]||0);if(i>=m.cap)return;const y=b.t==='roca'?H(b.x,b.y):Math.min(H(b.x,b.y),H(b.x+.35,b.y+.35),H(b.x-.35,b.y-.35),H(b.x+.35,b.y-.35),H(b.x-.35,b.y+.35))-.02;let rx=0,rz=0;if(b.t==='roca'){rx=Math.atan((H(b.x,b.y+.7)-H(b.x,b.y-.7))/1.4)*-1;rz=Math.atan((H(b.x+.7,b.y)-H(b.x-.7,b.y))/1.4)}if(b.ruin){rx=(rh(b.id,1)-.5)*.25;rz=(rh(b.id,2)-.5)*.25;sy*=.42}
      if(b.t==='roca')put(m,i,b.x,y+dy,b.y,0,s,sy,s,rx,rz);else put(m,i,b.x,y+dy,b.y,b.rot,s,sy,s,rx,rz);col.set(C?C.col:'#888');if(b.ruin)col.set('#3a3431');m.A.tint.setXYZ(i,col.r,col.g,col.b);n[k]=i+1};
    const g=b.p>=1?1:.12+.88*b.p;if(b.t==='roca'){add('roca',1,.97);if(b.p>=1)add('trigo',.12+b.g*.95,.97)}else add(k,g,1.05)}
  for(const k in inst)if(k.startsWith('b_'))flush(inst[k],n[k.slice(2)]||0)}
const SK=['#f2c9a5','#e0a878','#c68855','#9c6238','#6f4326','#4d2e1c'],HR=['#2a1c14','#4a3020','#7a4b26','#b98345','#1a1a1e','#8f3f22'],CR={f:'#e8b93c',w:'#8a5a35',s:'#aaa69b',m:'#e08e45'};
export const animOf=p=>p.go?0:({chop:1,mine:1,build:1,farm:1,fight:1.3,pick:.7,fish:.5,siege:1.2,study:.25,talk:.35,trade:.4,pray:.6})[p.st]||0;
function people(al,t){const W=S.W;let a=0,b=0,o=0;const M1=inst.pm,F=inst.pf,B=inst.boat;for(const p of W.ppl.values()){const m=p.s?M1:F,i=p.s?a:b;if(i>=m.cap)continue;const x=p.px+(p.x-p.px)*al,z=p.py+(p.y-p.py)*al,age=W.year-p.b,s=(age<16?.42+age*.036:age>62?.95:1)*(.94+rh(p.id,3)*.12)*1.12;let y=H(x,z);const deep=y<W.sea-.3;if(deep){if(o<B.cap){put(B,o,x,W.sea-.02+Math.sin(t*1.6+p.id)*.025,z,p.an,1,1,1,Math.sin(t*1.2+p.id)*.05,Math.cos(t+p.id)*.07);const C=W.civ.get(p.civ);col.set(C?.col||'#fff');B.A.tint.setXYZ(o,col.r,col.g,col.b);o++}y=W.sea+.02}else y=Math.max(y,W.sea-.16);
    p.ra=p.ra===undefined?p.an:p.ra+Math.atan2(Math.sin(p.an-p.ra),Math.cos(p.an-p.ra))*.18;const act=animOf(p),low=p.st==='pray'&&!p.go;put(m,i,x,y,z,p.ra,s,low?s*.76:s,s,low?.35:0);
    const C=W.civ.get(p.civ);col.set(C?.col||'#999').offsetHSL((rh(p.id,7)-.5)*.05,-.16-rh(p.id,9)*.14,(rh(p.id,8)-.5)*.2);if(W.tick-(p.hurt||-99)<3)col.set('#fff');if(p.sick)col.lerp(new T.Color('#7a9a3a'),.6);m.A.tint.setXYZ(i,col.r,col.g,col.b);const L=C?C.lang:0;col.set(SK[Math.min(5,((L*5+3)%6*.7+rh(p.id,1)*2.2)|0)]);m.A.skin.setXYZ(i,col.r,col.g,col.b);col.set(age>58?'#d9d6d0':HR[(rh(p.id,2)*6)|0]);m.A.hair.setXYZ(i,col.r,col.g,col.b);
    m.A.anim.setXYZW(i,p.go?t*(p.st==='flee'?15:9.5)+p.id:t*(act>1?9:4.5)+p.id,p.go&&!deep?.75:0,deep?.4:act?Math.min(1.2,act+.2):0,0);if(p.ca){col.set(CR[p.ca.k]);m.A.carry.setXYZW(i,col.r,col.g,col.b,1)}else m.A.carry.setXYZW(i,0,0,0,0);m.A.show.setXY(i,p.job==='leader'?1:0,p.job==='soldier'||p.st==='hunt'?1:0);p.s?a++:b++}
  flush(M1,a);flush(F,b);flush(B,o)}
function animals(al,t){let d=0,g=0,w=0;for(const a of S.W.an){const mc=a.k==='d'&&a.id%5<2&&g<120,m=a.k!=='d'?inst.wolf:mc?inst.stag:inst.deer,i=a.k!=='d'?w++:mc?g++:d++;if(i>=m.cap)continue;const x=a.px+(a.x-a.px)*al,z=a.py+(a.y-a.py)*al,mv=Math.hypot(a.x-a.px,a.y-a.py)>.004;a.ra=a.ra===undefined?a.an:a.ra+Math.atan2(Math.sin(a.an-a.ra),Math.cos(a.an-a.ra))*.15;put(m,i,x,Math.max(H(x,z),S.W.sea-.1),z,a.ra,a.k==='d'?.95:1);m.A.anim.setXYZW(i,t*(a.run?16:8)+a.id,mv?a.run?.9:.5:0,0,0);m.A.carry.setXYZW(i,0,0,0,0)}flush(inst.deer,Math.min(d,220));flush(inst.stag,g);flush(inst.wolf,Math.min(w,60))}
function clouds(t){const m=inst.cloud;let n=0;const near=clamp((view.dist-16)/40)*(view.pitch>1.05?.6:1);for(let i=0;i<9;i++){const x=((rh(i,1)*220+t*.45*(.6+rh(i,2)))%230)-50,z=rh(i,3)*N*1.4-26,s=11+rh(i,6)*10;put(m,n,x,18+i*.35,z,rh(i,5)*6,s,1,s*(.6+rh(i,7)*.4));m.A.setXYZ(n++,i*.37,.1+.72*near,0)}
  for(const z of S.W.zones){if(z.k!=='rain'||n>36)continue;const o=clamp(Math.min(z.t,2)/2);for(let i=0;i<2;i++){put(m,n,z.x+i*2,11.6+i*1.3,z.y-i,i*2+z.r,z.r*1.5,1,z.r*1.45);m.A.setXYZ(n++,z.r*.31+i*.5,o*(.35+.5*clamp((view.dist-8)/30))*(i?.7:1),z.n?.45:.85)}}
  m.count=n;m.instanceMatrix.needsUpdate=true;m.A.needsUpdate=true}
let forest=new Uint8Array(NN);
function ground(){const W=S.W,a=texA.image.data,b=texB.image.data;for(let i=0;i<NN;i++){const o=i*4;a[o]=clamp(W.fert[i]*.65+W.wet[i]*.35)*255;a[o+1]=clamp(W.burn[i])*255;a[o+2]=clamp(W.bt[i]&&W.bld.get(W.bt[i])?.t!=='roca'?.7:W.wear[i])*255;a[o+3]=W.wet[i]*255;b[o]=clamp(W.lava[i]*.6)*255;b[o+1]=clamp(S.temp(i))*255;let f=0;if(W.res[i]===1)f=150;forest[i]=Math.max(0,Math.min(255,forest[i]+(f-forest[i])*.6));b[o+3]=forest[i]}texA.needsUpdate=texB.needsUpdate=true}

/* luz do dia */
const K=(...a)=>a.map(c=>new T.Color(c)),SKY=[K('#1a2b4c','#0b1530','#8aa8e6'),K('#f0a878','#4a6fae','#ffb070'),K('#bfe0ec','#3f8fd2','#fff1d6')];
export function light(ph,forceDay){const a=(ph-.25)*Math.PI*2;let el=forceDay?.75:Math.sin(a);const day=clamp(el*3.2+.35),gold=clamp(1-Math.abs(el-.08)*3.6);const mix=i=>col.copy(SKY[0][i]).lerp(SKY[2][i],day).lerp(SKY[1][i],gold*.75).clone();U.night.value=1-clamp(el*4+.45);
  U.sky.value.copy(mix(0));U.zen.value.copy(mix(1));const sc=mix(2);U.sunC.value.copy(sc).multiplyScalar(el>-.1?1:.35);const up=el>-.06?el:Math.max(.35,-el);const az=forceDay?.9:a*.92+.5;U.sun.value.set(Math.cos(az)*.85,Math.max(.2,up)*1.15,Math.sin(az)*.5+.42).normalize();sun.color.copy(sc);sun.intensity=el>-.06?1.2+2.5*clamp(el*2.4+.15):1.25;hemi.intensity=.95+.82*day;hemi.color.copy(U.zen.value).lerp(new T.Color('#fff'),.35);hemi.groundColor.set(day>.5?'#8b8160':'#36425e');scene.fog.color.copy(U.sky.value)}
export function reset(){D.set(S.W.h);lastHv=-1;heights(1,true);remesh([0,0,N-1,N-1]);forest.fill(0);lastBv=-1;lastS=-9;ground()}
let gt=0;
export function frame(dt,al,t,cfgS){U.time.value=t;const W=S.W;U.sea.value+=(W.sea-U.sea.value)*Math.min(1,dt*2);water.position.y=U.sea.value;const ss=W.year%1,win=clamp(1-Math.abs(ss-.875)*7)*.1+(W.cold>W.year?.26:0);U.snow.value+=(win-U.snow.value)*Math.min(1,dt*1.2);
  heights(dt);if(t-gt>.35){gt=t;ground()}if(t-lastS>.7){lastS=t;vegetation();buildings()}else if(W.bv!==lastBv){buildings()}lastBv=W.bv;people(al,t);animals(al,t);clouds(t);camera(dt);
  water.material.uniforms.uCam.value.copy(cam.position);const f=Math.max(130,view.dist*2.4);scene.fog.near=f;scene.fog.far=f*3.4;water.material.uniforms.uFog.value.set(f,f*3.4);
  const r=clamp(view.dist*.85,9,72),c=sun.shadow.camera;if(c.right!==r){c.left=c.bottom=-r;c.right=c.top=r;c.near=1;c.far=260;c.updateProjectionMatrix()}const tx=Math.round(view.x*4)/4,tz=Math.round(view.z*4)/4;sun.target.position.set(tx,0,tz);sun.position.set(tx,0,tz).addScaledVector(U.sun.value,120);
  R.render(scene,cam)}
function camera(dt){const k=1-Math.exp(-dt*9),v=view;if(v.follow){const p=S.W.ppl.get(v.follow);if(p){v.tx=p.x;v.tz=p.y}}
  const m=6;v.tx=clamp(v.tx,-m,N+m);v.tz=clamp(v.tz,-m,N+m);v.td=clamp(v.td,3.2,125);const lo=.16+clamp((v.td-6)/70)*.36;v.tp=clamp(v.tp,lo,1.5);v.x+=(v.tx-v.x)*k;v.z+=(v.tz-v.z)*k;v.dist+=(v.td-v.dist)*k;v.yaw+=(v.tyaw-v.yaw)*k;v.pitch+=(v.tp-v.pitch)*k;const g=Math.max(H(clamp(v.x,0,N),clamp(v.z,0,N)),S.W.sea)+(v.follow||v.dist<14?.35:0);v.y+=(g-v.y)*k;
  const cp=Math.cos(v.pitch),x=v.x+Math.sin(v.yaw)*cp*v.dist,z=v.z+Math.cos(v.yaw)*cp*v.dist;let y=v.y+Math.sin(v.pitch)*v.dist;const gh=H(clamp(x,0,N),clamp(z,0,N))+.5;if(x>0&&z>0&&x<N&&z<N&&y<gh)y=gh;if(v.shake>0){v.shake=Math.max(0,v.shake-dt*1.1);const s=v.shake*v.dist*.012;cam.position.set(x+(Math.random()-.5)*s,y+(Math.random()-.5)*s,z+(Math.random()-.5)*s)}else cam.position.set(x,y,z);cam.lookAt(v.x,v.y,v.z);cam.updateMatrixWorld()}
/* do mouse para o chão */
const ray=new T.Raycaster(),nd=new T.Vector2();
export function groundAt(mx,my){nd.set(mx/innerWidth*2-1,1-my/innerHeight*2);ray.setFromCamera(nd,cam);const o=ray.ray.origin,d=ray.ray.direction;let t=0,pt=0;for(let i=0;i<400;i++){const x=o.x+d.x*t,y=o.y+d.y*t,z=o.z+d.z*t,h=x>0&&z>0&&x<N&&z<N?Math.max(H(x,z),S.W.sea):S.W.sea;if(y<=h){let a=pt,b=t;for(let k=0;k<8;k++){const c=(a+b)/2,X=o.x+d.x*c,Z=o.z+d.z*c,q=X>0&&Z>0&&X<N&&Z<N?Math.max(H(X,Z),S.W.sea):S.W.sea;if(o.y+d.y*c<=q)b=c;else a=c}return{x:o.x+d.x*b,z:o.z+d.z*b}}pt=t;t+=Math.max(.12,(y-h)*.45)*(d.y>-.05?2:1);if(t>800)break}return null}
export function toScreen(x,y,z){v3.set(x,y,z).project(cam);return{x:(v3.x+1)/2*innerWidth,y:(1-v3.y)/2*innerHeight,ok:v3.z<1&&v3.z>-1}}
export function personAt(mx,my,rad=20){let b=null,bd=rad*rad;const s=clamp(300/view.dist,4,60);for(const p of S.W.ppl.values()){const c=toScreen(p.x,H(p.x,p.y)+.3,p.y);if(!c.ok)continue;const dx=c.x-mx,dy=(c.y-my)*.75,d=dx*dx+dy*dy;if(d<Math.max(bd,0)&&d<Math.max(rad*rad*.5,s*s)){bd=d;b=p}}return b}
export{T,D};
