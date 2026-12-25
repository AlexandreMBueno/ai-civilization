// O mundo. Não conhece a tela: roda igual no jogo, no mundo paralelo (worker) e nos testes.
import {TECHS,T,CATS,ERAS,civName,placeName,persName,g,jobName,COLS} from './text.js';
import {pa,stepUnits,civStep,unit} from './rumo.js';
import * as V from './vida.js';
import * as P from './ponte.js';
export const N=128,NN=N*N,DT=.1,YEAR=30,TPY=YEAR/DT;
export let W=null;
let Hh,Rs,Am,Fi,Fc,Bu,We,La,Bt,Wt,Fe,Kd,Kc,Tp;const alias=()=>{Hh=W.h;Rs=W.res;Am=W.amt;Fi=W.fire;Fc=W.fc;Bu=W.burn;We=W.wear;La=W.lava;Bt=W.bt;Wt=W.wet;Fe=W.fert;Kd=W.kd;Kc=W.kc;Tp=W.tp}; // atalhos para os mapas
const DX=[1,-1,0,0,1,1,-1,-1],DY=[0,0,1,-1,1,-1,1,-1];
export const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v;
export const at=(x,y)=>clamp(y|0,0,N-1)*N+clamp(x|0,0,N-1);
export function rnd(){W.r=(W.r+0x6D2B79F5)|0;let t=Math.imul(W.r^W.r>>>15,1|W.r);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
export const pick=a=>a[Math.floor(rnd()*a.length)];
const rr=(a,b)=>a+rnd()*(b-a);
const d2=(ax,ay,bx,by)=>(ax-bx)**2+(ay-by)**2;

/* ---------- criação do mundo ---------- */
function noise2(seed){ // ruído de valor suave, com semente
  const h=(x,y)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(seed,1274126177);n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296};
  const s=t=>t*t*t*(t*(t*6-15)+10);
  const v=(x,y)=>{const X=Math.floor(x),Y=Math.floor(y),u=s(x-X),w=s(y-Y);const a=h(X,Y),b=h(X+1,Y),c=h(X,Y+1),d=h(X+1,Y+1);return a+(b-a)*u+(c-a)*w+(a-b-c+d)*u*w};
  return(x,y,o=4)=>{let r=0,a=.5,t=0;for(let i=0;i<o;i++){r+=a*v(x,y);t+=a;a*=.5;x=x*2.03+17.1;y=y*2.03+9.7}return r/t};
}
export function newWorld({seed=(Math.random()*1e9)|0,shape='continente',peoples=5,gente=25,cap=600}={}){
  W={v:1,seed,shape,r:seed|0,tick:0,year:0,cap,sea:0,co2:0,warm:0,cold:0,sw:0,
    h:new Float32Array(NN),wet:new Float32Array(NN),fert:new Float32Array(NN),res:new Uint8Array(NN),amt:new Float32Array(NN),
    fire:new Float32Array(NN),fc:new Int32Array(NN),burn:new Float32Array(NN),wear:new Float32Array(NN),lava:new Float32Array(NN),bt:new Int32Array(NN),kd:new Uint8Array(NN),kc:new Int32Array(NN),tp:new Float32Array(NN),lm:[],br:[],lid:0,
    fires:[],zones:[],ppl:new Map(),dead:new Map(),vil:new Map(),bld:new Map(),civ:new Map(),an:[],
    pid:0,vid:0,bid:0,cid:0,aid:0,eid:0,evs:[],acts:[],hist:[],marks:{},arm:[],nau:[],fr:1,gr:2,hv:0,bv:0,stat:{born:0,dead:0},landc:null,parent:0};
  alias();const n=noise2(seed),m=noise2(seed+77),q=noise2(seed+191);
  const blobs=[];
  if(shape==='arquipelago'){const k=7;for(let i=0;i<k;i++){const a=i/(k-1)*6.283+rnd()*.35,R=i?rr(.29,.34):0;blobs.push([.5+Math.cos(a)*R,.5+Math.sin(a)*R,i?rr(.1,.135):.12])}}
  else if(shape==='dois'){const a=rr(-.35,.35);blobs.push([.25,.5+a*.4,.215],[.27,.36+a*.4,.15],[.755,.5-a*.4,.205],[.74,.65-a*.4,.15])}
  else {const a=rnd()*6.28;blobs.push([.5,.5,.34],[.5+Math.cos(a)*.17,.5+Math.sin(a)*.17,.25],[.5-Math.cos(a+.6)*.18,.5-Math.sin(a+.6)*.18,.23])};
  // ilhas soltas no mar, para quem aprender a navegar
  const isl=[];for(let k=0;k<400&&isl.length<(shape==='arquipelago'?5:shape==='dois'?8:7);k++){const x=rr(.11,.89),y=rr(.11,.89),r=rr(.042,.068);if(blobs.every(b=>Math.hypot(b[0]-x,b[1]-y)>b[2]*1.02+r+.035)&&isl.every(b=>Math.hypot(b[0]-x,b[1]-y)>b[2]+r+.05))isl.push([x,y,r])}
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const i=y*N+x,u=x/N,v=y/N,wx=u+(n(u*5+3,v*5)-.5)*.2,wy=v+(n(u*5,v*5+9)-.5)*.2;let k=-1,k1=-9,k2=-9;
    blobs.forEach((b,q)=>{const z=1-Math.hypot(wx-b[0],wy-b[1])/b[2];k=Math.max(k,z);if(shape==='dois'){q<2?k1=Math.max(k1,z):k2=Math.max(k2,z)}else if(z>k1){k2=k1;k1=z}else if(z>k2)k2=z});
    const e=clamp((Math.min(u,v,1-u,1-v)-.012-n(u*9,v*9)*.05)*15);
    let h=k*1.7+(n(u*7,v*7,5)-.5)*(shape==='continente'?2.7:2.1)+.1;h=Math.min(h,2.6);
    const rg=1-Math.abs(m(u*3.4+5,v*3.4)*2-1),mt=clamp((rg-.72)*4.2)*clamp((h-.25)*1.1);
    h=h>0?h*.62+mt*mt*(5+5*q(u*9,v*9,3)):h*1.6;h=h*e-3*(1-e);if(shape!=='continente')h=Math.min(h,-1.3+Math.abs(k1-k2)*(shape==='dois'?11:13));
    if(h<.35&&e>.6){let q=-1;for(const b of isl)q=Math.max(q,1-Math.hypot(u+(wx-u)*.35-b[0],v+(wy-v)*.35-b[1])/b[2]);if(q>-.6)h=Math.max(h,q*1.15+(n(u*14,v*14)-.5)*.7+(q>.45?(q-.45)*2.2*n(u*20,v*20):0))}
    Hh[i]=Math.max(-3.4,h);Wt[i]=clamp((q(u*4,v*4)-.5)*2.4+.52);Fe[i]=clamp(.35+Wt[i]*.6);
  }
  // Rios: procuram o mar por um terreno de custo irregular, então fazem curvas.
  const D=new Float32Array(NN).fill(1e9),TO=new Int32Array(NN).fill(-1),bk=[];const cs=i=>1+9*Math.max(0,q(i%N*.17+9,(i/N|0)*.17,2)-.38)+Math.max(0,W.h[i])*.5;const pushB=(i,d)=>(bk[d*2|0]||=[]).push(i);D[0]=0;
  for(let i=0;i<NN;i++){const x=i%N,y=i/N|0;if(!x||!y||x===N-1||y===N-1){D[i]=0;pushB(i,0)}}
  for(let c=0;c<bk.length;c++)for(const i of bk[c]||[]){if((D[i]*2|0)!==c)continue;const x=i%N,y=i/N|0;for(let k=0;k<8;k++){const X=x+DX[k],Y=y+DY[k],j=Y*N+X;if(X<0||Y<0||X>=N||Y>=N)continue;const d=D[i]+(W.h[j]>0?cs(j)*(k>3?1.41:1):W.h[i]>0?0:0);if(d<D[j]-1e-4){D[j]=d;TO[j]=i;pushB(j,d)}}}
  const src=[];for(let r=0;r<(shape==='arquipelago'?2:4);r++){let b=-1;for(let k=0;k<260;k++){const i=(rnd()*NN)|0;if(W.h[i]>.9&&W.h[i]<3.2&&D[i]>14&&src.every(j=>d2(i%N,i/N|0,j%N,j/N|0)>560)&&(b<0||D[i]>D[b]))b=i}if(b<0)continue;src.push(b);
    let i=b,s=0;while(i>=0&&D[i]>0&&s++<150){const x=i%N,y=i/N|0,w=Math.min(1.15,.45+s*.016);for(let a=-3;a<=3;a++)for(let c=-3;c<=3;c++){const X=x+a,Y=y+c;if(X<1||Y<1||X>=N-1||Y>=N-1)continue;const d=Math.hypot(a,c),j=Y*N+X;W.h[j]=Math.min(W.h[j],d<=w?-.36:-.36+(d-w)*.62+Math.max(0,d-w)**2*.16);W.wet[j]=Math.max(W.wet[j],.72-d*.05);W.fert[j]=Math.max(W.fert[j],.85-d*.05)}i=TO[i]}}
  for(let i=0;i<NN;i++)seedTile(i,n);
  rebuild();
  // Povos nos melhores lugares, longe uns dos outros.
  const spots=[];for(let k=0;k<900;k++){const x=8+rnd()*(N-16)|0,y=8+rnd()*(N-16)|0,s=siteScore(x,y);if(s>0)spots.push([s,x,y])}
  spots.sort((a,b)=>b[0]-a[0]);const used=[];
  for(const sep of[34,26,20,15])while(used.length<peoples){let b=null,bn=99;for(const s of spots){const g=reg[at(s[1],s[2])];if(regN[g]<500&&sep>15||!used.every(u=>d2(u[1],u[2],s[1],s[2])>sep*sep))continue;let n=0;for(const u of used)if(reg[at(u[1],u[2])]===g)n++;if(n<bn){bn=n;b=s}}if(!b)break;used.push(b)}
  const lg=[0,1,2,3,4,5,6];for(let k=6;k>0;k--){const j=(rnd()*(k+1))|0;[lg[k],lg[j]]=[lg[j],lg[k]]}
  used.forEach((s,k)=>{spawnPeople(s[1],s[2],gente,lg[k%7])});
  for(let k=0;k<44;k++)addAnimal('d');for(let k=0;k<9;k++)addAnimal('w');
  W.acts=[];rebuild();V.semear();sample();ev('mundo',used.length===1?'Um povo desperta em um mundo novo.':used.length+' povos despertam em um mundo novo.',{w:3});
  return W;
}
export const seaAt=()=>W.sea;
export const temp=i=>.12+.78*((i/N|0)/N)-Math.max(0,Hh[i])*.055+(Wt[i]-.5)*-.12+W.warm-(W.cold>W.year?.28:0)+Tp[i];
export function biome(i){const h=Hh[i]-W.sea;if(h<=0)return h<-.45?'deep':'shallow';const t=temp(i);if(t<.13)return'snow';if(Hh[i]>3)return'rock';if(h<.16)return'beach';if(t>.6&&Wt[i]<.4)return'desert';return Wt[i]>.55?'forest':'grass'}
function seedTile(i,n){const x=i%N,y=i/N|0,b=biome(i),q=n(x*.12+40,y*.12,3),r=rnd();Rs[i]=0;Am[i]=0;
  if(b==='deep'||b==='shallow'||b==='beach')return;
  if(b==='rock'){if(r<.16){Rs[i]=3;Am[i]=1}else if(r<.23){Rs[i]=4;Am[i]=1}return}
  if(Hh[i]>1.5&&r<.05){Rs[i]=3;Am[i]=1;return}if(Hh[i]>1.9&&r<.075){Rs[i]=4;Am[i]=1;return}if(r<.004){Rs[i]=3;Am[i]=1;return}
  const f=(b==='forest'?.52:b==='grass'?.1:b==='snow'?.16:.03)*(q>.5?1.5:.5);
  if(rnd()<f){Rs[i]=1;Am[i]=.45+rnd()*.55}else if((b==='grass'||b==='forest')&&rnd()<.035){Rs[i]=2;Am[i]=1}}
export function siteScore(x,y,mn=150){const i=at(x,y),h=Hh[i]-W.sea;if(h<.22||W.lm.length&&!V.livre(x,y,2.4)||Hh[i]>1.7||temp(i)<.17)return 0;if(regN[reg[i]]<mn)return 0;let s=0,w=0;
  for(let a=-9;a<=9;a+=1)for(let b=-9;b<=9;b+=1){const X=x+a,Y=y+b;if(X<0||Y<0||X>=N||Y>=N)continue;const j=Y*N+X,H=Hh[j]-W.sea;if(H<=0){w++;continue}if(H>2.4)s-=.4;const r=Rs[j];s+=r===1?.35:r===2?2.2:r===3?.5:r===4?.4:Fe[j]*.35;if(Math.abs(a)<3&&Math.abs(b)<3&&Math.abs(H-h)>.4)s-=9}
  return s+Math.min(w,40)*.5-(w>150?(w-150)*.7:0)}

/* ---------- caches (sempre derivados do estado) ---------- */
export let oc=new Uint8Array(NN),reg=new Int32Array(NN),regN=[0],folk=new Map(),cells=new Map(),civVil=new Map(),vbld=new Map(),plist=[];
export function regions(){P.marca();reg.fill(0);regN=[0];const Q=new Int32Array(NN);for(let s=0;s<NN;s++){if(reg[s]||!walk(s))continue;const id=regN.length;let a=0,b=0;Q[b++]=s;reg[s]=id;while(a<b){const i=Q[a++],x=i%N,y=i/N|0;for(let k=0;k<4;k++){const X=x+DX[k],Y=y+DY[k];if(X<0||Y<0||X>=N||Y>=N)continue;const j=Y*N+X;if(!reg[j]&&walk(j)){reg[j]=id;Q[b++]=j}}}regN.push(b)}
  // oceano: toda água navegável ligada à borda do mundo
  oc.fill(0);let a=0,b=0;const ok=i=>!oc[i]&&Hh[i]-W.sea<-.2;for(let k=0;k<N;k++)for(const i of[N+k,(N-2)*N+k,k*N+1,k*N+N-2])if(ok(i)){oc[i]=1;Q[b++]=i}while(a<b){const i=Q[a++],x=i%N,y=i/N|0;for(let k=0;k<4;k++){const X=x+DX[k],Y=y+DY[k];if(X<1||Y<1||X>=N-1||Y>=N-1)continue;const j=Y*N+X;if(ok(j)){oc[j]=1;Q[b++]=j}}}}
const walk=i=>(Hh[i]-W.sea>-.42||P.pon[i])&&Hh[i]<7&&La[i]<=0;
const cellOf=(x,y)=>(y>>3)*16+(x>>3);
function quick(){plist=[...W.ppl.values()];folk=new Map();cells=new Map();for(const v of W.vil.keys())folk.set(v,[]);for(const p of W.ppl.values()){folk.get(p.vil)?.push(p);const c=cellOf(p.x,p.y);let a=cells.get(c);a?a.push(p):cells.set(c,[p])}
  civVil=new Map();for(const c of W.civ.keys())civVil.set(c,[]);for(const v of W.vil.values())civVil.get(v.civ)?.push(v)}
export function rebuild(){regions();quick();vbld=new Map();for(const v of W.vil.keys())vbld.set(v,[]);for(const b of W.bld.values())vbld.get(b.vil)?.push(b);W.hv++;W.bv++}
export function bind(w){W=w;W.arm||=[];W.nau||=[];W.kd||=new Uint8Array(NN);W.kc||=new Int32Array(NN);W.tp||=new Float32Array(NN);W.lm||=[];W.br||=[];if(!W.fr){W.fr=1;for(const s of W.nau)s.lv=[0,3,4,6][s.lv]||1;for(const C of W.civ.values())if(C.tech.nav!==undefined){C.nv=C.tech.navap!==undefined?6:C.tech.carav!==undefined?4:3;C.nx=0;C.ny=W.year}}alias();for(const b of W.bld.values())if(!b.nc)claim(b);rebuild();if((W.gr||0)<2)grow();else{solid.fill(0);for(const b of W.bld.values())if(GRAND[b.t])claim(b)}if(!W.vd)V.semear();return w}
function near(x,y,r,f){const a=Math.max(0,(x-r)>>3),b=Math.min(15,(x+r)>>3),c=Math.max(0,(y-r)>>3),d=Math.min(15,(y+r)>>3),R=r*r;for(let Y=c;Y<=d;Y++)for(let X=a;X<=b;X++){const l=cells.get(Y*16+X);if(l)for(const p of l)if(!p.gone&&d2(p.x,p.y,x,y)<=R&&f(p)===false)return}}

/* ---------- eventos e causas ---------- */
export const evById=id=>{const a=W.evs;let l=0,h=a.length-1;while(l<=h){const m=l+h>>1;if(a[m].id===id)return a[m];a[m].id<id?l=m+1:h=m-1}return null};
const actOf=r=>r?W.acts.find(a=>a.id===r):null;
export function mark(k){if(!W.marks[k])W.marks[k]=Math.max(.01,W.year)}
export function ev(k,t,{c=0,x,y,w=1,p,v,civ}={}){let q=c?evById(c):null;if(q&&q.d>=12)q=null;
  const e={id:++W.eid,y:W.year,k,t,c:q?q.id:0,r:q?q.r:0,d:q?q.d+1:0,w};if(x!==undefined){e.x=x;e.y2=y}if(p)e.p=p;if(v)e.v=v;if(civ)e.civ=civ;W.evs.push(e);
  const a=actOf(e.r);if(a){a.n++;if(e.d>a.deep)a.deep=e.d;if(e.d>=5)mark('chain')}
  if(W.evs.length>2600)W.evs=W.evs.filter((e,i)=>i>1400||e.w>=3||(e.r&&e.w>=2));return e.id}
const tally=(c,k,n=1)=>{const e=c&&evById(c),a=e&&actOf(e.r);if(a)a[k]=(a[k]||0)+n};
const tag=(o,k,e)=>{if(o&&e)(o.cz||={})[k]=[e,W.year]};
const cz=(o,...ks)=>{let b=0,y=-1;for(const k of ks){const c=o?.cz?.[k];if(c&&W.year-c[1]<28&&c[1]>y){b=c[0];y=c[1]}}return b};
const mem=(p,t)=>{p.mem.push([W.year,t]);if(p.mem.length>26)p.mem.splice(4,1)};

/* ---------- povos, aldeias, pessoas ---------- */
export const has=(c,t)=>!!(c&&c.tech[t]!==undefined);
// A época só conta o que o povo domina: ganhar Eletricidade na idade da pedra não faz uma era industrial.
export const era=c=>{let e=0;for(const t in c.tech)if(T[t].era>e&&T[t].all.every(r=>c.tech[r]!==undefined))e=T[t].era;return e};
export const civOf=o=>W.civ.get(o.civ);
export function newCiv(lang,x,y,par,c){const id=++W.cid;let n;do n=civName(rnd,lang);while([...W.civ.values()].some(q=>q.n===n)||n.length<4);
  const free=COLS.filter(q=>![...W.civ.values()].some(z=>!z.end&&z.col===q));
  const C={id,n,lang,col:free.length?free[0]:COLS[id%COLS.length],born:W.year,tech:{},know:0,love:0,fear:0,seen:0,dep:0,lead:0,rel:{},rc:{},war:{},cult:{war:rnd(),faith:rnd(),mind:rnd(),sea:rnd()},par:par?par.id:0,end:0,peak:0};
  if(par){C.tech={...par.tech};C.love=par.love;C.fear=par.fear;C.seen=par.seen;for(const k in par.rel)C.rel[k]=par.rel[k]*.5}
  W.civ.set(id,C);civVil.set(id,[]);return C}
export function newVillage(civ,x,y,c,camp){const id=++W.vid,C=W.civ.get(civ);let n,k=0;do n=placeName(rnd,C.lang);while([...W.vil.values()].some(q=>q.n===n)&&k++<9);
  const v={id,n,civ,x,y,st:{f:0,w:0,s:0,m:0},born:W.year,camp:camp?1:0,fam:0,ok:0,mood:.7,rl:{},pop:0,top:0,boost:null,forced:[],ex:0};W.vil.set(id,v);folk.set(id,[]);vbld.set(id,[]);civVil.get(civ)?.push(v);if(!camp)addB(v,'fogueira',x,y,1);return v}
export function newPerson(civ,vil,x,y,age,s,pa,ma){const C=W.civ.get(civ),i=(a,b)=>clamp(a!==undefined?(a+b)/2+rr(-.22,.22):rnd());
  const p={id:++W.pid,n:persName(rnd,C.lang,s),s,b:W.year-age,civ,vil,x,y,px:x,py:y,hun:rnd()*.4,hp:1,job:age<14?'child':'none',st:'idle',tm:rnd()*2,path:null,pi:0,tg:0,ca:null,q:null,sp:0,kids:[],pa:pa?pa.id:0,ma:ma?ma.id:0,kl:0,faith:clamp(C.love*.5+rnd()*.35),sick:0,imm:0,msg:0,ttl:'',bless:0,
    tr:{cor:i(pa?.tr.cor,ma?.tr.cor),cur:i(pa?.tr.cur,ma?.tr.cur),bon:i(pa?.tr.bon,ma?.tr.bon),amb:i(pa?.tr.amb,ma?.tr.amb)},look:(rnd()*1e6)|0,mem:[],an:0};
  W.ppl.set(p.id,p);folk.get(vil)?.push(p);const c=cellOf(x,y);cells.get(c)?.push(p)||cells.set(c,[p]);return p}
export function spawnPeople(x,y,n=20,lang=(rnd()*7)|0,c=0){const C=newCiv(lang,x,y,null),v=newVillage(C.id,x,y);v.st.f=n*2.4;v.st.w=8;
  if(c){tag(C,'nasc',c);tag(v,'nasc',c)}
  const sp=1.5*Math.max(1,Math.sqrt(n/26));for(let k=0;k<n;k++){const kid=k>n*.7;const p=newPerson(C.id,v.id,x+rr(-sp,sp),y+rr(-sp,sp),kid?rr(2,13):rr(16,38),k%2);p.mem.push([W.year,'Chegou a '+v.n+' com os primeiros '+C.n+'.'])}
  for(let k=0,h=Math.max(2,Math.round(n/12));k<h;k++)place(v,'casa',1);if(n>30){v.st.f=n*4;for(let k=0,q=0;k<900&&q<(n-26)*.9;k++){const a=rnd()*6.283,r=3+rnd()*9,i=at(x+Math.cos(a)*r,y+Math.sin(a)*r);if(!Rs[i]&&!Bt[i]&&Hh[i]-W.sea>.16&&Hh[i]<2.4){Rs[i]=2;Am[i]=1;Kd[i]=0;q++}}}chooseLeader(C);return C}
const leader=C=>W.ppl.get(C.lead);
export const folkOf=id=>{let n=0;for(const p of W.ppl.values())if(p.civ===id)n++;return n};
function chooseLeader(C,c=0){let b=null,bs=-1;const old=W.dead.get(C.lead);for(const p of W.ppl.values()){if(p.civ!==C.id||W.year-p.b<18)continue;const s=p.tr.amb+p.tr.cor*.4+(p.pa===C.lead||p.ma===C.lead?.6:0)+(p.ttl==='Profeta'?.5:0)+(p.bless>W.year?.4:0)+Math.min(p.kl*.04,.3);if(s>bs){bs=s;b=p}}
  C.lead=b?b.id:0;if(b){b.job='leader';mem(b,'Tornou-se líder dos '+C.n+'.');if(old)ev('lider',g(b,`${b.n} é @ nov@ líder dos ${C.n}.`.replace('@ nov@','@ nov@')),{c,p:b.id,civ:C.id,x:b.x,y:b.y})}return b}
export function die(p,how,c=0){if(p.gone)return;p.gone=1;const age=W.year-p.b,C=civOf(p),v=W.vil.get(p.vil);W.ppl.delete(p.id);W.stat.dead++;tally(c,'dead');
  p.mem.push([W.year,g(p,'Morreu '+how+', aos '+Math.floor(age)+' anos.')]);
  W.dead.set(p.id,{id:p.id,n:p.n,s:p.s,b:p.b,d:W.year,civ:p.civ,how,kids:p.kids,pa:p.pa,ma:p.ma,sp:p.sp,kl:p.kl,ttl:p.ttl,mem:p.mem,job:p.job,look:p.look,tr:p.tr,c});
  if(W.dead.size>1400)W.dead.delete(W.dead.keys().next().value);
  const s=W.ppl.get(p.sp);if(s){s.sp=0;mem(s,g(p,p.n+' morreu '+how+'.'));s.grief=W.year}
  for(const k of p.kids){const q=W.ppl.get(k);if(q)mem(q,g(p,`Perdeu ${p.s?'o pai':'a mãe'}, ${p.n}.`))}
  if(C&&C.lead===p.id){const e=ev('morte',g(p,`${p.n}, líder dos ${C.n}, morreu ${how}.`),{c,p:p.id,civ:C.id,x:p.x,y:p.y,w:2});C.lead=0;if(c)tag(C,'lider',e);
    const vs=civVil.get(C.id)||[];const n=chooseLeader(C,e);if(n&&vs.length>1&&rnd()<(c?.5:.1)&&!has(C,'filo')){const far=vs.filter(q=>q.id!==n.vil&&!q.camp&&q.pop>7);if(far.length)split(C,pick(far),e,'não aceitou @ nov@ líder'.replace(/@/g,n.s?'o':'a'))}}
  else if(p.ttl==='Profeta')ev('morte',g(p,`Morreu ${p.n}, profeta dos ${C?.n}.`),{c,p:p.id,civ:p.civ,x:p.x,y:p.y});
  if(v&&c)tag(v,'perda',c)}
export function split(C,v,c,why){const N2=newCiv(C.lang,v.x,v.y,C,c);v.civ=N2.id;for(const p of folk.get(v.id)||[])p.civ=N2.id;quick();C.rel[N2.id]=N2.rel[C.id]=-.35;const e=ev('cisma',`${v.n} ${why} e se separou dos ${C.n}. Nasce o povo ${N2.n}.`,{c,x:v.x,y:v.y,civ:N2.id,v:v.id,w:3});mark('split');C.rc[N2.id]=N2.rc[C.id]=[e,W.year];chooseLeader(N2);W.bv++;return N2}

/* ---------- construções ---------- */
export const BT={fogueira:{r:1,c:{},n:'Praça'},ponte:{r:1,c:{},n:'Ponte'},casa:{r:1,c:{w:4},n:'Casa'},roca:{r:1.45,c:{w:1.5},n:'Plantação'},celeiro:{r:1.15,c:{w:6},n:'Celeiro'},oficina:{r:1.15,c:{w:7,s:2},n:'Oficina'},templo:{r:1.5,c:{w:6,s:6},n:'Templo'},torre:{r:.9,c:{w:4,s:6},n:'Torre de guarda'},escola:{r:1.35,c:{w:6,s:6},n:'Escola'},porto:{r:1.3,c:{w:9},n:'Porto'},monumento:{r:1.4,c:{s:16},n:'Monumento'},fabrica:{r:1.7,c:{s:10,m:8},n:'Fábrica'},usina:{r:1.9,c:{s:14,m:14},n:'Usina'},oraculo:{r:1.8,c:{s:12,m:18},n:'Oráculo'},quartel:{r:1.25,c:{w:8,s:6},n:'Quartel'},castelo:{r:5.6,c:{w:8,s:26},n:'Castelo'},palacio:{r:6,c:{w:14,s:40,m:8},n:'Palácio imperial'},moinho:{r:1.05,c:{w:9,s:4},n:'Moinho'},mercado:{r:1.25,c:{w:10},n:'Mercado'},hospital:{r:1.1,c:{w:6,s:8},n:'Hospital'},estaleiro:{r:1.6,c:{w:18,s:4},n:'Estaleiro'},lab:{r:1.35,c:{w:10,s:6,m:3},n:'Casa dos inventores'},catedral:{r:1.7,c:{w:6,s:22},n:'Catedral'},fonte:{r:1.25,c:{s:12},n:'Praça real'}};
export function addB(v,t,x,y,prog=0,f=1){const b={id:++W.bid,t,x,y,vil:v.id,lv:0,p:prog,hp:1,g:.2,born:W.year,rot:rnd()*6.28,look:(rnd()*1e6)|0,ruin:0};if(f<1)b.k=f;
  if(t!=='fogueira'){const dx=v.x-x,dy=v.y-y;b.rot=Math.atan2(dx,dy)+rr(-.12,.12)}
  W.bld.set(b.id,b);vbld.get(v.id)?.push(b);const r=t==='roca'?1:0;for(let a=0;a<=r;a++)for(let c=0;c<=r;c++){const i=at(x-r*.5+a,y-r*.5+c);Bt[i]=b.id;Rs[i]=0;Am[i]=0}claim(b);W.bv++;return b}
// a obra limpa todo o chão que ocupa, e nada volta a nascer ali
function claim(b){b.nc=1;if(b.t==='roca'){b.nc=4;return}const r=BT[b.t].r*(b.k||1)*.88+.32,R=Math.ceil(r);let n=0;for(let a=-R;a<=R;a++)for(let c=-R;c<=R;c++){const X=(b.x|0)+a,Y=(b.y|0)+c;if(X<1||Y<1||X>N-2||Y>N-2||d2(X+.5,Y+.5,b.x,b.y)>r*r)continue;const i=Y*N+X;Rs[i]=0;Am[i]=0;if(!Bt[i])Bt[i]=b.id;if(Bt[i]===b.id){n++;if(GRAND[b.t])solid[i]=1}}b.nc=Math.max(1,n);
  if(GRAND[b.t]){const q=BT[b.t].r*(b.k||1)+1.7,Q=Math.ceil(q);for(let a=-Q;a<=Q;a++)for(let c=-Q;c<=Q;c++){const X=(b.x|0)+a,Y=(b.y|0)+c;if(X>0&&Y>0&&X<N-1&&Y<N-1&&d2(X+.5,Y+.5,b.x,b.y)<q*q){const i=Y*N+X;if(Rs[i]===1||Rs[i]===2){Rs[i]=0;Am[i]=0}}}}}
// Castelo e palácio são enormes: escolhem o alto, aplainam o chão e tomam o lugar de casas e plantações.
const GRAND={castelo:1,palacio:1},solid=new Uint8Array(NN),YIELD={roca:.5,casa:1,celeiro:1.6,oficina:1.8};
function spotGrand(v,t,ox,oy,f0=1){const r=BT[t].r*f0,bl=[];let best=null,bs=1e9;for(const b of W.bld.values())if(d2(b.x,b.y,v.x,v.y)<1100)bl.push(b);
  for(let k=0;k<300;k++){const R=r+1+k*.045,a=k*2.39996+v.id,x=v.x+Math.cos(a)*R,y=v.y+Math.sin(a)*R;if(x<r+2||y<r+2||x>N-r-3||y>N-r-3)continue;const i=at(x,y),h=Hh[i]-W.sea,g=reg[at(v.x,v.y)];if(h<.12||Hh[i]>3.4||reg[i]!==g)continue;let ok=true,sl=0;
    for(let q=0;q<8&&ok;q++)for(const f of[.55,1.02]){const j=at(x+DX[q]*r*(q>3?.75:1)*f,y+DY[q]*r*(q>3?.75:1)*f),z=Hh[j]-W.sea;if(z<.06||reg[j]!==g||Math.abs(z-h)>1.7){ok=false;break}sl=Math.max(sl,Math.abs(z-h))}if(!ok||W.lm.length&&!V.livre(x,y,r))continue;
    let s=sl*1.4-h*.7+R*.16;if(ox!==undefined)s+=Math.sqrt(d2(x,y,ox,oy))*.5;for(const b of bl){const m=r+BT[b.t].r*.85;if(d2(b.x,b.y,x,y)>=m*m)continue;if(!YIELD[b.t]){ok=false;break}s+=YIELD[b.t]+(b.lv||0)*.5}if(ok&&s<bs){bs=s;best=[x,y]}}return best}
function settleGrand(t,x,y,f0=1){const r=BT[t].r*f0;for(const b of[...W.bld.values()]){const m=r+BT[b.t].r*.85;if(YIELD[b.t]&&d2(b.x,b.y,x,y)<m*m)rmB(b)}
  const R=Math.ceil(r+2.2),L=[];let h=0,n=0;for(let a=-R;a<=R;a++)for(let c=-R;c<=R;c++){const X=(x|0)+a,Y=(y|0)+c;if(X<2||Y<2||X>N-3||Y>N-3)continue;const i=Y*N+X,d=Math.sqrt(d2(X+.5,Y+.5,x,y));if(Hh[i]-W.sea<.04||d>r+2.2)continue;L.push([i,d]);if(d<r){h+=Hh[i];n++}}if(!n)return;h=Math.max(W.sea+.3,h/n+.22);for(const[i,d]of L){const k=clamp((r+2.2-d)/1.9);Hh[i]=Math.max(W.sea+.05,Hh[i]+(h-Hh[i])*k*k*(3-2*k))}W.hv++}
// mundos salvos antes das grandes obras: cada castelo cresce e procura um lugar onde caiba
function grow(){W.gr=2;solid.fill(0);for(const b of[...W.bld.values()]){if(!GRAND[b.t]){claim(b);continue}const v=W.vil.get(b.vil);if(!v||b.ruin){b.k=.6;continue}rmB(b);delete b.k;let s=null;for(const f of[1,.86,.74]){s=spotGrand(v,b.t,b.x,b.y,f);if(s){if(f<1)b.k=f;break}}if(s){settleGrand(b.t,s[0],s[1],b.k||1);b.x=s[0];b.y=s[1];b.rot=Math.atan2(v.x-b.x,v.y-b.y)}else{b.k=.66;settleGrand(b.t,b.x,b.y,.66)}W.bld.set(b.id,b);vbld.get(v.id)?.push(b);if(s)claim(b);if(v.mu)v.mu.r=Math.max(v.mu.r,rim(v))}rebuild()}
export function rmB(b,ruin,c){if(!W.bld.has(b.id))return;if(ruin&&!b.ruin&&b.p>=1&&b.t!=='roca'){b.ruin=W.year+9;W.bv++;return}
  W.bld.delete(b.id);const l=vbld.get(b.vil);if(l){const k=l.indexOf(b);if(k>=0)l.splice(k,1)}const z=GRAND[b.t]?8:4;for(let a=-z;a<=z;a++)for(let d=-z;d<=z;d++){const i=at(b.x+a,b.y+d);if(Bt[i]===b.id){Bt[i]=0;solid[i]=0}}W.bv++}
function spot(v,t){const r=BT[t].r*.9,port=t==='porto'||t==='estaleiro',big=t==='catedral',far=t==='roca'||t==='fabrica'||t==='usina',bl=[];let hi=null,hq=0;for(const b of W.bld.values())if(d2(b.x,b.y,v.x,v.y)<900)bl.push(b);
  for(let k=0;k<(port?190:210);k++){const R=(port?3:far?4.5:2.2)+k*(port?.09:.06),a=k*2.39996+v.id,x=v.x+Math.cos(a)*R,y=v.y+Math.sin(a)*R;if(x<3||y<3||x>N-4||y>N-4)continue;const i=at(x,y),h=Hh[i]-W.sea;if(h<.12||Hh[i]>3.2||reg[i]!==reg[at(v.x,v.y)])continue;
    let ok=true,w=0;for(let q=0;q<8;q++){const j=at(x+DX[q]*r,y+DY[q]*r),H=Hh[j]-W.sea;if(H<.04){w++;if(!port){ok=false;break}}if(Math.abs(H-h)>(big?.8:.62)){ok=false;break}}if(!ok||(port&&!w))continue;if(port){let s=0;for(let q=0;q<8;q++)for(const m of[1.5,2.5,3.5])if(oc[at(x+DX[q]*m,y+DY[q]*m)])s=1;if(!s)continue}
    if(t==='roca'&&Fe[i]<.28||W.lm.length&&!V.livre(x,y,r+.3))continue;
    for(const b of bl){const m=r+BT[b.t].r+(t==='roca'&&b.t==='roca'?-.55:.12);if(d2(b.x,b.y,x,y)<m*m){ok=false;break}}if(ok){if(!big)return[x,y];if(!hi||Hh[i]>hi[2]+.05)hi=[x,y,Hh[i]];if(++hq>9)break}}return hi}
export function place(v,t,prog=0){const k=(v.ns||={});if(k[t]>W.year)return null;let s=null,f=1;if(GRAND[t]){for(f of[1,.86,.74])if(s=spotGrand(v,t,undefined,undefined,f))break}else s=spot(v,t);if(!s){k[t]=W.year+.7;return null}if(GRAND[t])settleGrand(t,s[0],s[1],f);return addB(v,t,s[0],s[1],prog,f)}
const cnt=(l,t)=>{let n=0;for(const b of l)if(b.t===t&&!b.ruin)n++;return n};
const HC=[4,6,9,13,26];
// Casas: cada etapa exige as anteriores, tempo para aprender a construir e uma aldeia do tamanho certo.
export const HOME=[{},{t:'ceram',y:1,pop:0,gap:.2},{t:'mat',y:3,pop:14,gap:.4},{t:'vapor',y:6,pop:24,gap:.8},{t:'eletr',y:12,pop:40,gap:2.5}];
export const homeMax=C=>{let l=0;while(l<4&&has(C,HOME[l+1].t))l++;return l};
function homeUp(v,C,b,pop,st){const k=pa(C)==='tec'?.6:1,cs=b.filter(q=>q.t==='casa'&&q.p>=1&&!q.ruin),n=cs.length;let m=0;while(m<4){const h=HOME[m+1];if(!has(C,h.t)||W.year-C.tech[h.t]<h.y*k||pop<h.pop)break;m++}
  if(!m||!n)return;let q=null,s=1e9;for(const c of cs){if(c.lv>=m||W.year-(c.up??c.born)<(c.lv+1)*1.6*k)continue;const z=c.lv*1e4+d2(c.x,c.y,v.x,v.y);if(z<s){s=z;q=c}}if(!q)return;
  const L=q.lv+1;if(W.year-(v.hu??-9)<HOME[L].gap*k)return;if(L===4&&cs.filter(c=>c.lv>=4).length+1>Math.max(1,n*.4))return;
  const ct=L===1?{w:3}:L===2?{s:5}:L===3?{s:6,m:2}:{s:8,m:6};for(const k in ct)if(st[k]<ct[k])return;for(const k in ct)st[k]-=ct[k];q.lv=L;q.up=v.hu=W.year;q.p=.45;q.hp=1;W.bv++}

/* ---------- caminhos ---------- */
const G=new Float32Array(NN),FR=new Int32Array(NN),ST=new Int32Array(NN),CL=new Int32Array(NN);let stamp=0;const HP=new Int32Array(NN*2),HF=new Float32Array(NN*2);
export function route(ax,ay,bx,by,sail,max=6000){const s=at(ax,ay),e=at(bx,by);if(s===e)return[e];if(!sail&&reg[s]&&reg[e]!==reg[s])return null;const ex=e%N,ey=e/N|0;stamp++;let n=0,it=0;
  const push=(i,f)=>{let k=n++;while(k){const q=k-1>>1;if(HF[q]<=f)break;HP[k]=HP[q];HF[k]=HF[q];k=q}HP[k]=i;HF[k]=f};
  const pop=()=>{const r=HP[0],i=HP[--n],f=HF[n];let k=0;for(;;){let c=k*2+1;if(c>=n)break;if(c+1<n&&HF[c+1]<HF[c])c++;if(HF[c]>=f)break;HP[k]=HP[c];HF[k]=HF[c];k=c}HP[k]=i;HF[k]=f;return r};
  const hh=i=>{const a=Math.abs(i%N-ex),b=Math.abs((i/N|0)-ey);return(a>b?a+b*.41:b+a*.41)*.58};
  G[s]=0;ST[s]=stamp;FR[s]=-1;push(s,hh(s));
  while(n&&it++<max){const i=pop();if(CL[i]===stamp)continue;CL[i]=stamp;if(i===e){const p=[];let q=i;while(q!==s&&q>=0){p.push(q);q=FR[q]}return p.reverse()}
    const x=i%N,y=i/N|0;for(let k=0;k<8;k++){const X=x+DX[k],Y=y+DY[k];if(X<1||Y<1||X>=N-1||Y>=N-1)continue;const j=Y*N+X;if(CL[j]===stamp)continue;const H=Hh[j]-W.sea;let c;
      if(sail==='w'){if(!oc[j])continue;c=H>-.42?1.5:.8}else if(P.pon[j]&&(P.pon[i]||H>-.42||Hh[i]-W.sea>-.42))c=.62;else if(H<=-.42){if(!sail)continue;c=.8}else if(Hh[j]>=7||La[j]>0)continue;else c=1-.42*We[j]+(H<0?1.4:0)+(Rs[j]===1?.75:0)+Math.abs(Hh[j]-Hh[i])*1.3+(Bt[j]?solid[j]?14:2.2:0)+(Fi[j]>0?9:0);
      if(sail&&sail!=='w'&&(H<=-.42)!==(Hh[i]-W.sea<=-.42))c+=4;const t=G[i]+c*(k>3?1.41:1);if(ST[j]!==stamp||t<G[j]){G[j]=t;ST[j]=stamp;FR[j]=i;push(j,t+hh(j))}}}
  return null}
const canSail=p=>has(civOf(p),'nav');
function go(p,st,x,y,tg=0,tm=1){const far=d2(p.x,p.y,x,y),s=canSail(p)&&reg[at(p.x,p.y)]!==reg[at(x,y)];
  const r=route(p.x,p.y,x,y,s,far>900||s?9000:3500);p.tg=tg;p.dur=tm;if(!r){p.st='idle';p.path=null;p.tm=1+rnd();return false}p.path=r;p.pi=0;p.gx=x;p.gy=y;p.st=st;p.go=1;return true}

/* ---------- decisões de cada pessoa ---------- */
const near8=(p,v,k)=>{const l=v.rl[k];if(!l||!l.length)return-1;let b=-1,bd=1e9;for(let a=0;a<4;a++){const i=l[Math.floor(rnd()*l.length)],d=d2(i%N,i/N|0,p.x,p.y);if(d<bd&&Am[i]>.25){bd=d;b=i}}return b};
const wander=(p,v,r=3)=>{const a=rnd()*6.283,R=rnd()*r+.6,x=(v?v.x:p.x)+Math.cos(a)*R,y=(v?v.y:p.y)+Math.sin(a)*R;return go(p,'walk',clamp(x,2,N-3),clamp(y,2,N-3),0,1+rnd()*2)};
const home=(p,v,st,tm)=>{const a=rnd()*6.283,R=.75+Math.sqrt(rnd())*1.35;return go(p,st,v.x+Math.cos(a)*R,v.y+Math.sin(a)*R,0,tm)};
function think(p){const v=W.vil.get(p.vil),age=W.year-p.b,C=civOf(p);
  if(!v){const u=[...W.vil.values()].filter(q=>q.civ===p.civ);if(u.length)p.vil=pick(u).id;return wander(p,null,5)}
  if(p.q)return quest(p,v,C);
  if(p.ca)return home(p,v,'drop',.3);
  if(p.hun>.5){if(v.st.f>=1&&!v.camp)return home(p,v,'eat',.8);const i=near8(p,v,2);if(i>=0)return go(p,'pick',i%N+.5,(i/N|0)+.5,i,1.4);if(p.hun>.8&&rnd()<.5){const f=near8(p,v,'f');if(f>=0)return go(p,'fish',f%N+.5,(f/N|0)+.5,f,2.6)}}
  if(age<14)return rnd()<.7?go(p,'play',v.x+rr(-3.5,3.5),v.y+rr(-3.5,3.5),0,1.2+rnd()*2):wander(p,v,5);
  if(!p.sp&&age>16&&age<48&&rnd()<.3){let m=null;near(p.x,p.y,9,q=>{const a=W.year-q.b;if(q.s!==p.s&&!q.sp&&a>16&&a<50&&Math.abs(a-age)<13&&(!p.pa||q.pa!==p.pa)&&q.id!==p.pa&&q.id!==p.ma&&q.pa!==p.id&&q.ma!==p.id&&(q.civ===p.civ||(C.rel[q.civ]||0)>.2)){m=q;return false}});
    if(m){marry(p,m);return go(p,'talk',m.x,m.y,m.id,2)}}
  const b=vbld.get(v.id)||[],of=t=>{const l=b.filter(q=>q.t===t&&!q.ruin&&q.p>=1);return l.length?pick(l):null};
  switch(p.job){
    case'farmer':{let f=null,s=-1;for(const q of b)if(q.t==='roca'&&q.p>=1){const k=q.g+rnd()*.5;if(k>s){s=k;f=q}}if(f)return go(p,'farm',f.x+rr(-.8,.8),f.y+rr(-.8,.8),f.id,2.2)}
    case'gather':{const i=near8(p,v,2);if(i>=0)return go(p,'pick',i%N+.5,(i/N|0)+.5,i,1.8)}
    case'fisher':{const i=near8(p,v,'f');if(i>=0)return go(p,'fish',i%N+.5,(i/N|0)+.5,i,3);}
    case'hunter':{let a=null,bd=900;for(const q of W.an){if(V.BI[q.k].mar||q.v||q.k==='k'||q.k==='f')continue;if(q.k!=='d'&&(rnd()<(q.k==='w'?.93:.9)||d2(q.x,q.y,p.x,p.y)>60))continue;const d=d2(q.x,q.y,p.x,p.y);if(d<bd){bd=d;a=q}}if(a&&go(p,'hunt',a.x,a.y,a.id,.4))return;break}
    case'wood':{const i=near8(p,v,1);if(i>=0)return go(p,'chop',i%N+.5,(i/N|0)+.5,i,has(C,'bronze')?1.7:2.6);break}
    case'miner':{const i=near8(p,v,v.rl.o?.length&&rnd()<.5?'o':has(C,'bronze')&&rnd()<.55&&v.rl[4]?.length?4:3);if(i>=0)return go(p,'mine',i%N+.5,(i/N|0)+.5,i,3);break}
    case'builder':{const l=b.filter(q=>q.p<1);if(l.length){const q=l[0],a=rnd()*6.28,r=BT[q.t].r*(GRAND[q.t]?1.04:.75);return go(p,'build',q.x+Math.cos(a)*r,q.y+Math.sin(a)*r,q.id,1.8)}break}
    case'scholar':{const q=of('escola')||of('oficina');return q?go(p,'study',q.x+rr(-1.3,1.3),q.y+rr(-1.3,1.3),q.id,4):home(p,v,'study',4)}
    case'priest':{const q=of('templo');return q?go(p,'pray',q.x+rr(-1.3,1.3),q.y+rr(-1.3,1.3),q.id,4):home(p,v,'pray',3)}
    case'trader':{const o=[...W.vil.values()].filter(q=>q.civ!==p.civ&&!q.camp&&(C.rel[q.civ]??-1)>-.15&&!C.war[q.civ]&&(d2(q.x,q.y,v.x,v.y)<1500||canSail(p))&&(canSail(p)||reg[at(q.x,q.y)]===reg[at(p.x,p.y)]));if(o.length&&rnd()<.5){const q=pick(o);return go(p,'trade',q.x+rr(-1,1),q.y+rr(-1,1),q.id,2)}break}
    case'soldier':{const a=rnd()*6.28;return go(p,'guard',clamp(v.x+Math.cos(a)*6,2,N-3),clamp(v.y+Math.sin(a)*6,2,N-3),0,2.5)}
    case'leader':if(rnd()<.35)return home(p,v,'talk',2.5)}
  const r=rnd();if(r<.18&&(p.faith>.45||C.fear>.4)){const q=of('templo');return q?go(p,'pray',q.x+rr(-1.4,1.4),q.y+rr(-1.4,1.4),q.id,2.5):home(p,v,'pray',2)}
  if(r<.5)return home(p,v,'talk',2+rnd()*2);wander(p,v,5)}
function marry(p,m){p.sp=m.id;m.sp=p.id;mem(p,'Uniu-se a '+m.n+'.');mem(m,'Uniu-se a '+p.n+'.');if(m.vil!==p.vil&&m.job!=='leader'){m.vil=p.vil;if(m.civ!==p.civ){const A=civOf(p),B=civOf(m);A.rel[B.id]=clamp((A.rel[B.id]||0)+.08,-1,1);B.rel[A.id]=A.rel[B.id]}m.civ=p.civ}}
function quest(p,v,C){const q=p.q;if(W.year>q.end){p.q=null;if(q.k==='raid')p.job='soldier';return}
  if(p.hun>.75&&q.k!=='flee'&&rnd()<.4){let i=-1;for(let k=0;k<26;k++){const j=at(p.x+rr(-6,6),p.y+rr(-6,6));if(Rs[j]===2&&Am[j]>.3){i=j;break}}if(i>=0)return go(p,'pick',i%N+.5,(i/N|0)+.5,i,1)}
  if(q.k==='found'){if(d2(p.x,p.y,v.x,v.y)<6){p.q=null;return}if(!go(p,'trek',v.x+rr(-1.2,1.2),v.y+rr(-1.2,1.2),0,.2)){if(++q.bad>5)p.q=null}return}
  if(q.k==='flee'){if(d2(p.x,p.y,q.x,q.y)<9)return wander(p,null,2);if(!go(p,'flee',clamp(q.x+rr(-2,2),2,N-3),clamp(q.y+rr(-2,2),2,N-3),0,1))p.q=null;return}
  if(q.k==='explore'){if(d2(p.x,p.y,q.x,q.y)<5||q.bad>4){discover(p,C,q);return}if(!go(p,'trek',clamp(q.x+rr(-1.5,1.5),2,N-3),clamp(q.y+rr(-1.5,1.5),2,N-3),0,.4)){q.bad=(q.bad||0)+1;q.x+=(p.x-q.x)*.3;q.y+=(p.y-q.y)*.3}return}
  if(q.k==='raid'){const t=W.vil.get(q.v);if(!t||t.civ===p.civ||(!C.war[t.civ]&&!q.alone)||p.hp<.3){p.q=null;return}if(d2(p.x,p.y,t.x,t.y)<5&&!q.arm){p.st='siege';p.tm=.6;p.go=0;p.path=null;siege(p,t,C);return}if(!go(p,'raid',t.x+rr(-1.6,1.6),t.y+rr(-1.6,1.6),t.id,.1))if(++q.bad>4)p.q=null;return}
  p.q=null}
function discover(p,C,q){p.q=null;let f=null;for(const o of W.vil.values())if(o.civ!==p.civ&&d2(o.x,o.y,p.x,p.y)<260)f=o;C.know+=3;
  if(f){const O=civOf(f);if(C.rel[f.civ]===undefined)contact(C,O,q.c,p);else{C.rel[f.civ]=O.rel[C.id]=clamp(C.rel[f.civ]+.15,-1,1)}mem(p,'Chegou a '+f.n+', dos '+O.n+'.');for(const t in O.tech)if(!has(C,t)&&T[t].req.every(r=>has(C,r))){learn(C,t,q.c,`${p.n} trouxe de ${f.n} o segredo: ${T[t].n}.`);break}}
  else{mem(p,'Viu terras que ninguém tinha visto.');ev('explora',g(p,`${p.n}, dos ${C.n}, voltou com histórias de terras distantes.`),{c:q.c,p:p.id,x:p.x,y:p.y,civ:C.id});
    if(rnd()<.5&&W.vil.size<34&&siteScore(p.x|0,p.y|0)>30)settle(W.vil.get(p.vil),p.x|0,p.y|0,q.c,8)}}
export function contact(A,B,c,p){if(A===B||A.rel[B.id]!==undefined)return;const base=rr(-.35,.4)+(A.love>.5&&B.love>.5?.2:0)-(A.cult.war+B.cult.war-1)*.3;A.rel[B.id]=B.rel[A.id]=clamp(base,-.8,.8);const e=ev('contato',`${A.n} e ${B.n} se encontram pela primeira vez${base>.1?' e trocam presentes':base<-.15?' e se estranham':''}.`,{c,civ:A.id,x:p?.x,y:p?.y,w:2});A.rc[B.id]=B.rc[A.id]=[e,W.year];return e}

/* o que acontece quando a ação termina */
function finish(p){const v=W.vil.get(p.vil),C=civOf(p);const i=p.tg;switch(p.st){
  case'eat':if(v&&v.st.f>=1){v.st.f--;p.hun=0;p.hp=Math.min(1,p.hp+.12)}break;
  case'drop':if(v&&p.ca){v.st[p.ca.k]+=p.ca.n;p.ca=null}break;
  case'pick':if(Rs[i]===2&&Am[i]>.2){const[n0,cut]=V.colher(p,v,C,i);if(p.gone)break;Am[i]-=cut;const n=n0*(has(C,'roda')?1.25:1);if(n<1){if(p.hun>.45)p.hun=.3}else if(p.hun>.45){p.hun=0;p.ca={k:'f',n:n-1}}else p.ca={k:'f',n}}break;
  case'chop':if(Rs[i]===1&&Am[i]>.2){p.ca={k:'w',n:2.2*Am[i]*(has(C,'ferro')?1.5:1)*(V.MAD[Kd[i]]||1)};if(Kd[i]===3&&v)v.st.f+=1.1;Rs[i]=0;Am[i]=0;We[i]=Math.max(We[i],.1)}break;
  case'mine':if(Rs[i]>2&&Am[i]>.03){Am[i]-=.028;p.ca={k:Rs[i]===3?'s':'m',n:1.6*(has(C,'vapor')?1.8:1)};if(Kd[i]===20&&Rs[i]===4&&v)V.ouro(v,C,i);if(Am[i]<=.03){Rs[i]=0;Am[i]=0}}break;
  case'fish':{let sh=null;if(v?.px)for(const a of W.an)if(a.k==='p'&&a.hp>0&&d2(a.x,a.y,p.x,p.y)<90){sh=a;break}if(sh)sh.hp-=.035;const n=1.9*(has(C,'nav')?1.4:1)*(sh?1.9:1);if(p.hun>.45){p.hun=0;p.ca={k:'f',n:n-1}}else p.ca={k:'f',n};break}
  case'farm':{const b=W.bld.get(i);if(b&&b.t==='roca'){const n=Math.min(b.g,.34);b.g-=n;const j=at(b.x,b.y);Fe[j]=Math.max(.08,Fe[j]-(has(C,'adubo')?.0004:.0016));p.ca={k:'f',n:n*11*(v?.fx?.m?1.22:1)*(pa(C)==='campo'?1.3:1)*(has(C,'adubo')?1.25:1)*(has(C,'ferro')?1.3:1)*(has(C,'vapor')?1.4:1)}}break}
  case'hunt':{const a=W.an.find(q=>q.id===i);if(!a)break;if(d2(a.x,a.y,p.x,p.y)<4){if(a.k==='w'&&rnd()>.35+p.tr.cor*.4+(has(C,'bronze')?.25:0)+(v?.bi?.k?.2:0)){p.hp-=.45;if(p.hp<=0)die(p,'caçando lobos',a.c)}else{a.hp=0;a.by=1;if(a.k!=='w')p.ca={k:'f',n:(V.BI[a.k].carne||(a.k==='h'?7:5))*(v?.bi?.k?1.3:1)};else mem(p,'Matou um lobo.')}}else if((p.ch=(p.ch||0)+1)<6)go(p,'hunt',a.x,a.y,i,.3);else p.ch=0;break}
  case'build':{const b=W.bld.get(i);if(b&&b.p<1){b.p=Math.min(1,b.p+(b.t==='monumento'||b.t==='oraculo'?.035:b.t==='casa'||b.t==='roca'?.17:.08)*(has(C,'roda')?1.3:1)*(pa(C)==='tec'?1.25:1));if(b.p>=1)built(b,v,C,p)}break}
  case'study':C.know+=.17*(.6+p.tr.cur)*(i?1.35:1)*(p.bless>W.year?2:1);if(rnd()<.004)mem(p,'Passou noites tentando entender as estrelas.');break;
  case'pray':p.faith=clamp(p.faith+.02);break;
  case'trade':{const o=W.vil.get(i);if(!o||!v)break;if(o.st.f>2){o.st.f--;p.hun=0}const O=civOf(o);if(O===C)break;if(C.rel[O.id]===undefined)contact(C,O,0,p);C.rel[O.id]=O.rel[C.id]=clamp(C.rel[O.id]+.005,-1,1);const k=v.st.w>v.st.s?'w':'s';if(v.st[k]>3&&o.st.f>8){v.st[k]-=2;o.st[k]+=2;o.st.f-=3;p.ca={k:'f',n:3}}else if(v.st.f>20){v.st.f-=3;o.st.f+=3}
    if(p.sick&&rnd()<.6)near(o.x,o.y,4,q=>infect(q,p.sc));C.know+=.12;O.know+=.12;
    if(rnd()<.006+(has(C,'impr')?.012:0))for(const t in O.tech)if(!has(C,t)&&T[t].req.every(r=>has(C,r))){learn(C,t,O.cz?.['t_'+t]?.[0]||0,`Mercadores trouxeram dos ${O.n} aos ${C.n}: ${T[t].n}.`);break}break}}}
function built(b,v,C,p){W.bv++;b.born=W.year;if(b.t==='templo'){ev('obra',`${v.n} ergueu um templo para ${C.fear>C.love?'acalmar':'agradecer'} você.`,{c:b.c||cz(C,'fe'),x:b.x,y:b.y,v:v.id,civ:C.id});for(const q of folk.get(v.id))q.faith=clamp(q.faith+.1)}
  else if(b.t==='monumento')ev('obra',`${v.n} terminou um monumento${p?', obra de '+p.n:''}.`,{c:b.c||cz(v,'fartura'),x:b.x,y:b.y,v:v.id,civ:C.id,w:2});
  else if(b.t==='fabrica')ev('obra',`A primeira fumaça de fábrica sobe em ${v.n}.`,{c:cz(C,'t_vapor'),x:b.x,y:b.y,v:v.id,civ:C.id});
  else if(b.t==='oraculo')ev('obra',`${v.n} ligou o Oráculo, uma máquina que pensa.`,{c:cz(C,'t_ia'),x:b.x,y:b.y,v:v.id,civ:C.id,w:3});
  else if(BIG[b.t])ev('obra',BIG[b.t].replace('$',v.n).replace('#',C.n),{c:b.c||cz(C,'rumo'),x:b.x,y:b.y,v:v.id,civ:C.id,w:b.t==='castelo'||b.t==='palacio'||b.t==='catedral'?3:2});
  else if(b.c&&evById(b.c)?.k==='ato')ev('obra',`${v.n} terminou a obra que você pediu: ${BT[b.t].n.toLowerCase()}.`,{c:b.c,x:b.x,y:b.y,v:v.id,civ:C.id,w:2})}
const BIG={castelo:'Os # terminaram o castelo de $.',palacio:'O palácio imperial dos # está de pé em $.',catedral:'$ terminou uma catedral que se vê de longe.',estaleiro:'$ abriu um estaleiro. Os # querem navios maiores.',quartel:'$ abriu um quartel.',lab:'Curiosos dos # abriram uma casa de inventores em $.',hospital:'$ abriu um hospital.',mercado:'$ ganhou um mercado.'};

/* ---------- guerra ---------- */
const power=C=>1+(has(C,'bronze')?.6:0)+(has(C,'ferro')?.9:0)+(has(C,'polv')?2.6:0)+(has(C,'eletr')?1.4:0);
const PF={guerra:1.35,campo:.85,saude:.92,cult:.8,mar:.92};export const force=C=>power(C)*(PF[pa(C)]||1)*(C.cv>W.year-1?1.15:1);
export function hit(a,b,c){const dm=.16*force(civOf(a))*(W.vil.get(a.vil)?.fx?.q?1.15:1)*(a.q&&!b.q&&has(civOf(b),'forte')?.75:1)*(.6+a.tr.cor*.8)*(a.bless>W.year?2:1)/(b.bless>W.year?2:1);b.hp-=dm;b.hurt=W.tick;if(b.hp<=0){a.kl++;die(b,'em batalha contra os '+civOf(a).n,c)}else if(!b.q&&W.year-b.b>14){b.path=null;b.go=0;b.st='fight';b.tm=.7;const da=.13*force(civOf(b))*(b.job==='soldier'?1.3:.5+b.tr.cor*.4);a.hp-=da;a.hurt=W.tick;if(a.hp<=0){b.kl++;die(a,'atacando '+(W.vil.get(b.vil)?.n||'inimigos'),c)}}}
function siege(p,t,C){let e=null;near(p.x,p.y,4.5,q=>{if(q.civ===t.civ){e=q;if(q.job==='soldier')return false}});const D=civOf(t),wc=(C.war[t.civ]||{}).e||p.q?.c||0;
  if(e){p.st='fight';hit(p,e,wc);return}
  const def=(folk.get(t.id)||[]).filter(q=>!q.gone&&W.year-q.b>14&&d2(q.x,q.y,t.x,t.y)<120);let me=0;near(t.x,t.y,8,q=>{if(q.civ===C.id&&q.q?.k==='raid')me++});
  if(def.length*(has(D,'forte')?1.5:1)>me*1.2){const q=pick(def);go(p,'raid',q.x,q.y,t.id,.1);return}
  capture(t,C,wc)}
export function capture(t,C,c){const D=civOf(t),burn=C.cult.war>.8&&rnd()<.5;const nm=D.n;
  const e=ev('conquista',burn?`Os ${C.n} arrasaram ${t.n}, dos ${nm}.`:`Os ${C.n} tomaram ${t.n} dos ${nm}.`,{c,x:t.x,y:t.y,v:t.id,civ:C.id,w:3});mark('conquer');tally(e,'lost');tag(D,'perda',e);
  if(burn){for(const b of vbld.get(t.id)||[])if(rnd()<.6)ignite(at(b.x,b.y),e,9);for(const q of folk.get(t.id)||[]){q.hp-=.4;if(q.hp<=0)die(q,'na queda de '+t.n,e)}const o=(civVil.get(D.id)||[]).filter(q=>q!==t);if(o.length){const h=pick(o);for(const q of folk.get(t.id)||[]){if(!q.gone){q.vil=h.id;mem(q,`Fugiu de ${t.n} para ${h.n}.`)}}}}
  else{for(const q of folk.get(t.id)||[]){q.civ=C.id;if(q.job==='leader')q.job='none';q.q=null;mem(q,`${t.n} caiu. Agora vive sob os ${C.n}.`)}t.civ=C.id;tag(t,'perda',e)}
  for(const q of W.ppl.values())if(q.q?.k==='raid'&&q.q.v===t.id)q.q=null;for(const k in D.tech)if(!has(C,k)&&rnd()<.5&&T[k].req.every(r=>has(C,r))){learn(C,k,e,`Com ${t.n}, os ${C.n} capturaram um saber: ${T[k].n}.`);break}
  if(t.mu)t.mu.hp=Math.min(t.mu.hp,.3);D.rel[C.id]=C.rel[D.id]=-.9;quick();W.bv++;if(!D.lead||W.ppl.get(D.lead)?.civ!==D.id)chooseLeader(D,e)}
export function declare(A,B,c,why){if(A.war[B.id]||A===B)return;const e=ev('guerra',`Guerra: os ${A.n} atacam os ${B.n}${why?' '+why:''}.`,{c,civ:A.id,w:3});mark('war');tally(e,'wars');A.war[B.id]={y:W.year,e};B.war[A.id]={y:W.year,e};A.rel[B.id]=B.rel[A.id]=-.9;return e}
export function peace(A,B,c,why='cansados de enterrar os seus'){if(!A.war[B.id])return;const w=A.war[B.id];delete A.war[B.id];delete B.war[A.id];A.rel[B.id]=B.rel[A.id]=-.1;A.pz=B.pz=W.year;mark('peace');return ev('paz',`${A.n} e ${B.n} fazem as pazes, ${why}.`,{c:c||w.e,civ:A.id,w:2})}

/* ---------- saber ---------- */
export const nextTechs=C=>TECHS.filter(t=>!has(C,t.id)&&t.all.every(r=>has(C,r)));
export const cost=C=>{const n=Object.keys(C.tech).length;return 40*Math.pow(1.36,n*.8)};
export function learn(C,t,c,txt){if(has(C,t))return;const e0=era(C);C.tech[t]=W.year;const vs=civVil.get(C.id)||[],v=vs[0];
  const e=ev('saber',txt||`Os ${C.n} descobriram: ${T[t].n}.`,{c,civ:C.id,x:v?.x,y:v?.y,w:T[t].era>=4||c?2:1});tally(e,'tech');if(c)tag(C,'t_'+t,e);
  if(t==='fogo')mark('fire');if(t==='agri')mark('farm');if(t==='filo'){C.love*=.6;C.fear*=.4;if(C.seen)ev('duvida',`Filósofos dos ${C.n} perguntam se você existe mesmo.`,{c:e,civ:C.id})}
  if(t==='ia'){mark('ia');C.iaY=W.year}
  if(era(C)>e0&&era(C)>1)ev('era',`Os ${C.n} entram na ${ERAS[era(C)]}.`,{c:c?e:0,civ:C.id,x:v?.x,y:v?.y,w:2});return e}
/* ---------- doença e fogo ---------- */
export function infect(p,c){if(p.sick||p.imm>W.year||p.gone||p.bless>W.year)return;const C=civOf(p),no=1-(has(C,'vacina')?.12:has(C,'sanea')?.45:1)*(pa(C)==='saude'?.7:1);if(no>0&&rnd()<no)return;p.sick=.5+rnd()*.35;p.sc=c}
export function ignite(i,c=0,s=0){if(Fi[i]>0||Hh[i]<=W.sea||(Rs[i]!==1&&!Bt[i]&&!s)||Kd[i]===2&&Rs[i]===1&&!s&&rnd()<.55)return false;Fi[i]=s||(3+rnd()*5);Fc[i]=c;W.fires.push(i);return true}
function stepFire(){const l=W.fires;for(let k=l.length-1;k>=0;k--){const i=l[k];Fi[i]-=DT;const x=i%N,y=i/N|0;
    if(rnd()<.034*(1.35-Wt[i])*(raining(x,y)?.04:1)){const q=rnd()*8|0,X=x+DX[q],Y=y+DY[q];if(X>0&&Y>0&&X<N&&Y<N){const j=Y*N+X;if(Bu[j]<.4)ignite(j,Fc[i])}}
    const b=Bt[i]&&W.bld.get(Bt[i]);if(b&&!b.ruin&&b.t!=='fogueira'){b.hp-=DT*(b.lv>=2||b.t==='castelo'||b.t==='palacio'?.05:.16)/Math.max(1,(b.nc||1)*.5);if(b.hp<=0){const v=W.vil.get(b.vil);if(v&&Fc[i]){tag(v,'perda',Fc[i]);const a=evById(Fc[i]);if(a?.r)tally(Fc[i],'burn');if(b.t==='celeiro'){v.st.f*=.25;ev('perda',`O celeiro de ${v.n} virou cinza com a comida dentro.`,{c:Fc[i],x:b.x,y:b.y,v:v.id})}}rmB(b,true)}}
    if(raining(x,y))Fi[i]-=DT*3;
    if(Fi[i]<=0){Fi[i]=0;Bu[i]=1;if(Rs[i]===1||Rs[i]===2){Rs[i]=0;Am[i]=0}Fe[i]=clamp(Fe[i]+.12);l[k]=l[l.length-1];l.pop();W.bv++}}}
const zone=(k,x,y)=>{for(const z of W.zones)if(z.k===k&&d2(z.x,z.y,x,y)<z.r*z.r)return z;return null};
export const raining=(x,y)=>W.zones.length?zone('rain',x,y):null;

/* ---------- passo de uma pessoa ---------- */
function stepP(p){p.px=p.x;p.py=p.y;if(p.q&&(p.q.k==='arm'||p.q.k==='bordo'))return unit(p);const age=W.year-p.b;p.hun+=DT*.036*(age<14?.7:1);
  if(p.hun>.9&&p.ca&&p.ca.k==='f'&&p.ca.n>=1){p.ca.n--;p.hun=0}
  if(p.hun>1.15){p.hp-=DT*.045;if(p.hp<=0){const v=W.vil.get(p.vil);return die(p,'de fome',cz(v,'fome','perda','dep','mar'))}}
  else if(p.hp<1&&!p.sick)p.hp=Math.min(1,p.hp+DT*.012);
  const i=(p.y|0)*N+(p.x|0);
  if(Fi[i]>0&&Bt[i]===0||La[i]>0){p.hp-=DT*(La[i]>0?3:.42);if(p.hp<=0)return die(p,La[i]>0?'na lava':'queimad@',Fc[i]);if(p.st!=='flee'){const a=rnd()*6.28;if(go(p,'flee',clamp(p.x+Math.cos(a)*5,2,N-3),clamp(p.y+Math.sin(a)*5,2,N-3),0,.2))p.tm=0}}
  if(p.sick>0){p.sick-=DT/YEAR;const C=civOf(p),m=(has(C,'med')?.35:has(C,'ervas')?.7:1)*(pa(C)==='saude'?.6:1)*(W.vil.get(p.vil)?.fx?.h?.5:1)*(W.vil.get(p.vil)?.erv>W.year-2?.6:1);p.hp-=DT*.075*m*(age>50||age<6?1.6:1);if(rnd()<.03*m)near(p.x,p.y,1.5,q=>{if(q!==p&&rnd()<.5)infect(q,p.sc)});if(p.hp<=0)return die(p,'de peste',p.sc);if(p.sick<=0){p.sick=0;p.imm=W.year+25;mem(p,'Sobreviveu à peste.')}}
  if(Hh[i]-W.sea<-.42&&!P.pon[i]&&!canSail(p)){p.hp-=DT*.8;if(p.hp<.4){const a=V.golfinho(p),s=a&&V.seco(p.x,p.y,14);if(s){p.x=p.px=s[0];p.y=p.py=s[1];p.hp=1;p.path=null;p.go=0;p.tm=1;p.st='idle';p.faith=clamp(p.faith+.3);mark('dolphin');mem(p,'Ia se afogar. Um golfinho levou até a praia.');if(a.c)ev('fauna',`Um golfinho salvou ${p.n} de se afogar.`,{c:a.c,p:p.id,x:p.x,y:p.y,civ:p.civ});return}}if(p.hp<=0)return die(p,'afogad@',W.sc||W.landc?.[0]||0)}
  if(p.go){const l=p.path;let sp=1.9*(has(civOf(p),'roda')?1.18:1)*(age<7?.7:age>58?.72:1)*(p.st==='flee'||p.st==='raid'?1.35:p.st==='play'?1.2:1)*(p.ca?.88:1)*(age>13?1+Math.min(.3,(W.vil.get(p.vil)?.bi?.h||0)*.05):1)*DT;const H=Hh[i]-W.sea;sp*=P.pon[i]?1.25:H<=-.42?1.7:H<0?.55:1+We[i]*.35;
    while(sp>0&&l&&p.pi<l.length){const last=p.pi===l.length-1,q=l[p.pi],o=(p.id%7-3)*.07;const tx=last?p.gx:q%N+.5+o,ty=last?p.gy:(q/N|0)+.5-o,dx=tx-p.x,dy=ty-p.y,d=Math.hypot(dx,dy);if(d>.01)p.an=Math.atan2(dx,dy);
      if(d<=sp){p.x=tx;p.y=ty;sp-=d;p.pi++;const j=at(p.x,p.y);if(We[j]<1&&Hh[j]>W.sea+.02){We[j]=Math.min(1,We[j]+.015);if(We[j]>.4&&Rs[j]===1){Rs[j]=0;Am[j]=0}}}else{p.x+=dx/d*sp;p.y+=dy/d*sp;sp=0}}
    if(!l||p.pi>=l.length){p.go=0;p.path=null;p.tm=p.dur||.5}return}
  p.tm-=DT;if(p.tm<=0){const s=p.st;finish(p);if(!p.gone&&!p.go){if(s!=='siege'&&s!=='fight'||p.st===s)p.st='idle';think(p);if(!p.go&&p.tm<=0)p.tm=.6+rnd()}}}

/* ---------- bichos ---------- */
export function addAnimal(k,x,y,c){if(x===undefined){for(let t=0;t<60;t++){const i=rnd()*NN|0,b=biome(i);if((b==='forest'||b==='grass')&&!Bt[i]&&(k!=='w'||[...W.vil.values()].every(v=>d2(v.x,v.y,i%N,i/N|0)>300))){x=i%N;y=i/N|0;break}}if(x===undefined)return}
  const a={id:++W.aid,k,x,y,px:x,py:y,tx:x,ty:y,tm:rnd()*4,an:rnd()*6,hun:rnd()*.5,hp:1};if(c)a.c=c;W.an.push(a);return a}
function stepAnimals(){let d=0,w=0;const nb={...V.conta()};d=nb.d||0;w=nb.w||0;W.deer=d;
  for(const a of W.an){if(V.BI[a.k].mar){if(a.hp>0)V.mar(a);continue}a.px=a.x;a.py=a.y;if(a.hp<=0)continue;const i=at(a.x,a.y);if(Fi[i]>0||La[i]>0||Hh[i]-W.sea<-.42){a.hp-=DT*.6;if(a.hp<=0)a.c2=Fc[i]}
    const dx=a.tx-a.x,dy=a.ty-a.y,D=Math.hypot(dx,dy),sp=(a.run?a.k==='h'?3.4:2.6:a.k==='h'?1.1:.8)*DT;if(D>sp){const X=a.x+dx/D*sp,Y=a.y+dy/D*sp,j=at(X,Y);if(Hh[j]-W.sea<-.15||Hh[j]>5||Bt[j]&&a.k!=='w'&&rnd()<.8){a.tx=a.x+rr(-4,4);a.ty=a.y+rr(-4,4)}else{a.x=X;a.y=Y;a.an=Math.atan2(dx,dy)}}
    a.tm-=DT;if(a.tm>0)continue;a.run=0;a.tm=1.5+rnd()*3;const wx=q=>{a.tx=clamp(a.x+rr(-q,q),2,N-3);a.ty=clamp(a.y+rr(-q,q),2,N-3)};
    if(a.k==='d'){a.hun+=.05;for(let k=0;k<5;k++){const j=at(a.x+rr(-2,2),a.y+rr(-2,2));if(Rs[j]===1&&Am[j]<.4){Rs[j]=0;Am[j]=0;a.hun=0;W.eaten=(W.eaten||0)+1;break}if(Rs[j]===2&&Am[j]>.4){Am[j]-=.2;a.hun=0;break}const b=Bt[j]&&W.bld.get(Bt[j]);if(b&&b.t==='roca'&&b.g>.2){b.g-=.12;a.hun=0;if(d>70)b.pest=W.year;break}}
      if(rnd()<.5)a.hun=Math.max(0,a.hun-.04);if(a.hun>1.2)a.hp=0;let wolf=null;for(const q of W.an)if(q.k==='w'&&d2(q.x,q.y,a.x,a.y)<20){wolf=q;break}if(wolf){a.tx=clamp(a.x*2-wolf.x+rr(-1,1),2,N-3);a.ty=clamp(a.y*2-wolf.y+rr(-1,1),2,N-3);a.run=1;a.tm=.8}else wx(5);
      if(d<110&&rnd()<.055*(1-d/110)){const q=addAnimal('d',a.x,a.y,a.c);if(q)d++}}
    else if(a.k!=='w')V.terra(a);
    else{a.hun+=.028;if(a.hun>.45){let t=null,b=d<12?40:170;for(const q of W.an)if(V.PRESA[q.k]&&q.hp>0&&(!q.v||a.hun>1.1)){const z=d2(q.x,q.y,a.x,a.y);if(z<b){b=z;t=q}}if(t){a.tx=t.x;a.ty=t.y;a.run=1;a.tm=.5;if(b<1.2){t.hp=0;a.hun=0;a.tm=4;if(w<30&&rnd()<.26*(1-w/30)){addAnimal('w',a.x,a.y,a.c);w++}}}
        else if(a.hun>.9){let v=null;near(a.x,a.y,9,q=>{const C=civOf(q);if((!has(C,'fogo')||rnd()<.12)&&d2(q.x,q.y,a.x,a.y)<90){v=q;return false}});if(v){a.tx=v.x;a.ty=v.y;a.run=1;a.tm=.5;if(d2(v.x,v.y,a.x,a.y)<1.4){v.hp-=.3+rnd()*.35;v.hurt=W.tick;if(v.hp<=0){const c=a.c||cz(W,'cervo');die(v,'por lobos',c);a.hun=0;const vv=W.vil.get(v.vil);if(vv&&c&&(vv.wy||-9)<W.year-4){vv.wy=W.year;ev('lobo',`Lobos atacaram ${vv.n}.`,{c,x:v.x,y:v.y,v:vv.id})}}else if(rnd()<v.tr.cor*.7)a.hp-=.5}}else wx(9)}else wx(7)}else wx(4);if(a.hun>3.4)a.hp=0}}
  const d0=d,w0=w;W.an=W.an.filter(a=>a.hp>0);{const q=V.conta();d=q.d||0;w=q.w||0;if(W.tick%10===0||W.an.length<60)V.sumiu(nb)}
  if(w0&&!w&&!W.nw){W.nw=W.year;mark('nowolf');const e=ev('fauna','O último lobo morreu. Os cervos não têm mais o que temer.',{c:cz(W,'lobo'),w:2});tag(W,'cervo',e)}if(w)W.nw=0;
  if(d0&&!d&&!W.nd){W.nd=W.year;mark('nodeer');const e=ev('fauna',w?'Não há mais cervos. Os lobos olham para as aldeias.':'O último cervo morreu. As florestas estão em silêncio.',{c:cz(W,'lobo','cervo'),w:2});tag(W,'cervo',e)}if(d)W.nd=0;
  if(d>95&&W.nw&&!W.ov){W.ov=W.year;ev('fauna','Sem lobos, os cervos se multiplicam e comem as mudas e as plantações.',{c:cz(W,'cervo','lobo'),w:2})}if(d<60)W.ov=0}

/* ---------- a aldeia pensa ---------- */
const RLR=17;
function scan(v){const L={1:[],2:[],3:[],4:[],f:[],o:[]};let bel=0,belc=0;const cx=v.x|0,cy=v.y|0,R=reg[at(cx,cy)];for(let r=1;r<=RLR;r++)for(let k=0;k<r*8;k++){const s=k/(r*2)|0,o=k%(r*2)-r,x=cx+(s===0?o:s===1?r:s===2?-o:-r),y=cy+(s===0?-r:s===1?o:s===2?r:-o);if(x<2||y<2||x>N-3||y>N-3)continue;const i=y*N+x;const h=Hh[i]-W.sea;
    if(h<.02&&h>-.42&&reg[i]===R&&L.f.length<14)L.f.push(i);const q=Rs[i],e=Kd[i];if(q&&(e===4||e===16)){bel++;belc||=Kc[i];if(e===4&&bel<40&&reg[i]===R)continue}if(q===4&&e===20&&reg[i]===R&&L.o.length<22){L.o.push(i);continue}if(q&&Am[i]>(q===1?.55:.25)&&reg[i]===R&&Fi[i]<=0&&L[q].length<22)L[q].push(i)}v.rl=L;v.bel=bel;v.belc=belc}
function villageThink(v){const F=(folk.get(v.id)||[]).filter(p=>!p.gone),C=W.civ.get(v.civ),pop=F.length;v.pop=pop;v.top=Math.max(v.top,pop);
  if(!pop){if(!v.camp)ev('fim',`${v.n} está vazia. Só o vento mora lá.`,{c:cz(v,'perda','fome','mar'),x:v.x,y:v.y,civ:v.civ,w:2});else ev('fim',`A expedição que ia fundar ${v.n} se perdeu.`,{c:cz(v,'orig'),civ:v.civ});tally(cz(v,'perda','fome','mar'),'lost');for(const b of[...vbld.get(v.id)||[]])rmB(b,true);W.vil.delete(v.id);quick();return}
  if(v.camp){if(F.some(p=>d2(p.x,p.y,v.x,v.y)<8)){v.camp=0;v.born=W.year;addB(v,'fogueira',v.x,v.y,1);const e=ev('aldeia',`Nasce ${v.n}, aldeia dos ${C.n}.`,{c:cz(v,'orig'),x:v.x,y:v.y,v:v.id,civ:C.id,w:2});tally(e,'found');if(v.over)mark('sea')}else{let e=0;for(const p of F)if(!p.q)e++;if(e===F.length)for(const p of F)p.q={k:'found',end:W.year+4,bad:0};if(W.year-v.born>7){const h=(civVil.get(C.id)||[]).find(q=>!q.camp);if(h)for(const p of F){p.vil=h.id;p.q=null}else{v.x=F[0].x;v.y=F[0].y}}return}}
  scan(v);const b=vbld.get(v.id)||[],A=[];let fam=0;for(const p of F){const a=W.year-p.b;if(a>=14)A.push(p);if(p.hun>.95)fam++}
  const on=t=>b.some(q=>q.t===t&&q.p>=1&&!q.ruin)?1:0;v.fx={m:on('moinho'),h:on('hospital'),q:on('quartel'),k:on('mercado'),c:on('catedral')};if(v.fx.k)v.st.f+=pop*.012;V.aldeia(v,C,F);if(v.mu)wallStep(v,C,pop);
  let cp=0;for(const q of b)if(q.t==='casa'&&q.p>=1&&!q.ruin)cp+=HC[q.lv];v.capn=cp;
  const st=v.st,fpc=st.f/pop;let mx=pop*3+30+cnt(b,'celeiro')*90;if(st.f>mx)st.f=mx;for(const k of['w','s','m'])st[k]=Math.min(st[k],70);
  // fome e fartura
  if(fam>pop*.3&&fpc<.3){if(!v.fam){v.fam=W.year;const c=cz(v,'perda','dep','mar','seca','cervo')||cz(C,'dep','oferta')||(b.some(q=>q.pest>W.year-2)?cz(W,'cervo','lobo'):0);const e=ev('fome',`Fome em ${v.n}.`,{c,x:v.x,y:v.y,v:v.id,civ:C.id,w:c?2:1});tag(v,'fome',c?e:0)}}else if(v.fam&&fpc>1)v.fam=0;
  // fartura e perda mudam o tamanho das aldeias anos depois
  const cf=cz(v,'fartura','nasc'),cl=cz(v,'perda','seca','fome','peste');if(cf&&v.fc!==cf){v.fc=cf;v.fp=pop;v.fd=0}if(cf&&!v.fd&&pop>14&&pop>=v.fp*1.45){v.fd=1;ev('cresce',`${v.n} cresceu de ${v.fp} para ${pop} habitantes.`,{c:cf,x:v.x,y:v.y,v:v.id,civ:C.id})}
  if(cl&&v.lc!==cl){v.lc=cl;v.lp=pop;v.ld=0}if(cl&&!v.ld&&v.lp>9&&pop<=v.lp*.6){v.ld=1;tag(v,'perda',ev('encolhe',`${v.n} encolheu de ${v.lp} para ${pop} habitantes.`,{c:cl,x:v.x,y:v.y,v:v.id,civ:C.id,w:2}))}
  if(cl&&v.rl[1].length<3&&(v.go2||-9)<W.year-6){v.go2=W.year;const s=findSite(v,C);if(s){const e=ev('partida',`Sem árvores por perto, parte de ${v.n} foi procurar outra terra.`,{c:cl,x:v.x,y:v.y,v:v.id,civ:C.id});settle(v,s[0],s[1],e,Math.min(12,Math.ceil(pop*.4)),false)}}
  // ofícios
  const war=Object.keys(C.war).length>0,n=A.length,farms=b.filter(q=>q.t==='roca'&&q.p>=1).length;let need={};
  let fw=clamp(.86-fpc*.13,.22,.88)*(1-C.dep*.55)*(pa(C)==='tec'?.93:1);if(v.boost?.k==='food'&&v.boost.y>W.year)fw=Math.min(.9,fw+.25);
  const nf=Math.round(n*fw);need.farmer=Math.min(nf,Math.ceil(farms*1.25));let o=nf-need.farmer;need.gather=Math.min(o,Math.ceil((v.rl[2]?.length||0)*.6));o-=need.gather;need.fisher=Math.min(o,Math.ceil((v.rl.f?.length||0)*(v.px?.85:.5)));o-=need.fisher;need.hunter=Math.min(o,W.deer>26?Math.ceil(W.deer/45):0);
  const un=b.some(q=>q.p<1);let rest=n-nf;const tk=(k,q)=>{q=Math.min(rest,Math.max(0,Math.round(q)));need[k]=q;rest-=q};
  tk('builder',un?Math.max(1,n*.12):0);tk('soldier',war?n*(.2+C.cult.war*.18):has(C,'bronze')||pa(C)==='guerra'?n*(.05*(1+C.cult.war)+(pa(C)==='guerra'?.07:0)+(C.medo||0)*.07):0);tk('wood',st.w<26?Math.max(1,n*.14):0);tk('miner',(has(C,'ceram')||C.dep>.9)&&(st.s<Math.max(24,(BT[v.forced[0]?.[0]]?.c.s||0)+4)||(has(C,'bronze')&&st.m<18))||v.rl.o.length?Math.max(1,n*(v.forced.length?.16:.1)):0);
  tk('scholar',(n*.07+cnt(b,'oficina')+cnt(b,'escola')*2.5)*(.6+C.cult.mind*.8)*(v.boost?.k==='study'&&v.boost.y>W.year?2:1));tk('priest',cnt(b,'templo')*1.4);tk('trader',n>9?Math.max(1,n*.05):0);
  const have={};for(const p of A){if(p.job==='child'){p.job='none';mem(p,g(p,'Cresceu em '+v.n+'.'))}if(p.job==='leader'){if(C.lead!==p.id)p.job='none';continue}have[p.job]=(have[p.job]||0)+1}
  for(const p of A){if(p.job==='leader'||p.q)continue;const j=p.job;if(j!=='none'&&have[j]<=(need[j]||0))continue;let bj=null,bs=.0001;for(const k in need){const s=(need[k]-(have[k]||0));if(s<=0)continue;const f=s*(k==='scholar'?.5+p.tr.cur:k==='soldier'?.5+p.tr.cor:k==='priest'?.5+p.faith:1);if(f>bs){bs=f;bj=k}}
    if(bj){have[j]--;have[bj]=(have[bj]||0)+1;p.job=bj;if(!p.jobs)p.jobs={};if(!p.jobs[bj]){p.jobs[bj]=1;if(Object.keys(p.jobs).length<5)mem(p,'Começou a trabalhar como '+jobName(p)+'.')}}else if(j!=='none'){have[j]--;p.job='none'}}
  // obras
  const open=b.filter(q=>q.p<1).length;if(open<1+pop/22)plan(v,C,b,pop,cp,farms,nf,war);
  // nascimentos
  const room=cp+3-pop,wp=W.ppl.size,k0=clamp((fpc-.35)*.9)*(room>0?1:.12)*(1-wp/W.cap)**.6*(1+(v.bom||0)*1.2);if(k0>0&&wp<W.cap)for(const p of F){if(p.s||!p.sp)continue;const a=W.year-p.b;if(a<17||a>43||(p.lb||-9)>W.year-1.6)continue;const m=W.ppl.get(p.sp);if(!m||m.vil!==v.id)continue;if(rnd()<.034*k0*(p.kids.length>5?.3:1)*(era(C)>4?.6:1)){p.lb=W.year;const q=newPerson(C.id,v.id,p.x,p.y,0,rnd()<.5?1:0,m,p);q.mem.push([W.year,g(q,`Nasceu em ${v.n}, filh@ de ${p.n} e ${m.n}.`)]);p.kids.push(q.id);m.kids.push(q.id);mem(p,`Nasceu ${q.n}.`);mem(m,`Nasceu ${q.n}.`);W.stat.born++;const c=cz(v,'fartura','nasc','orig');if(c)tally(c,'born')}}
  if(pop>40&&!v.big){v.big=1;mark('town');ev('cidade',`${v.n} já é uma cidade.`,{c:cz(v,'fartura','nasc'),x:v.x,y:v.y,v:v.id,civ:C.id,w:2})}if(pop>80&&v.big<2){v.big=2;mark('metro');ev('cidade',`${v.n} é uma metrópole.`,{c:cz(v,'fartura','nasc'),x:v.x,y:v.y,v:v.id,civ:C.id,w:2})}
  // partir
  const crowd=pop>24+cnt(b,'celeiro')*5+(era(C)>2?14:0)+(era(C)>4?26:0),hung=v.fam&&W.year-v.fam>.8;if((v.go2||-9)<W.year-4&&W.vil.size<36&&((crowd&&rnd()<.06)||(hung&&pop>8&&rnd()<.12))){v.go2=W.year;const s=findSite(v,C);if(s)settle(v,s[0],s[1],hung?cz(v,'fome','perda','dep','mar'):cz(v,'fartura','nasc','contato'),Math.min(12,Math.ceil(pop*.35)),hung)}
  // vizinhos
  if(rnd()<.25)for(const q of W.vil.values()){if(q.civ===v.civ||q.camp)continue;const O=W.civ.get(q.civ),D=Math.sqrt(d2(q.x,q.y,v.x,v.y)),same=reg[at(q.x,q.y)]===reg[at(v.x,v.y)];if(!(same&&D<30||has(C,'nav')&&D<62))continue;
    if(C.rel[O.id]===undefined)contact(C,O,W.landc&&W.year-W.landc[1]<14&&same?W.landc[0]:cz(v,'orig','nasc')||cz(q,'orig','nasc')||(same?0:cz(C,'t_nav')),v);
    else{let dr=.002-C.rel[O.id]*.016-(D<22?.012:.003)-(C.cult.war+O.cult.war-.9)*.009+(has(C,'filo')?.006:0)+(has(O,'filo')?.004:0)+(C.love>.4&&O.love>.4?.004:0)+((pa(C)==='cult')+(pa(O)==='cult'))*.006+(v.bel>13?.002:0)+(C.vin?.0015:0)-(v.fam?.02:0)-(Math.abs(era(C)-era(O))>1?.003:0);C.rel[O.id]=O.rel[C.id]=clamp(C.rel[O.id]+dr,-1,1);
      if(C.rel[O.id]<-.48&&!C.war[O.id]&&!C.al?.[O.id]&&(C.pz||-99)<W.year-12&&(has(C,'bronze')||C.cult.war>.6)&&rnd()<.08*(.5+C.cult.war)){const pw=force(C)>force(O)*1.25;const c=cz(C,'t_polv','t_ferro','t_bronze','ordem','ouro',...(pa(C)==='guerra'?['foco']:[]))||(v.fam&&cz(v,'fome'))||(C.rc[O.id]&&W.year-C.rc[O.id][1]<30?C.rc[O.id][0]:0)||cz(v,'orig');declare(C,O,c,v.fam?'por comida':c&&evById(c)?.k==='ouro'?'por causa do ouro':pw&&has(C,'polv')?'com armas de fogo':D<20?'por terras':'')}}}
  // pólvora
  if(has(C,'polv')&&!has(C,'eletr')&&cnt(b,'oficina')&&rnd()<.0009*(C.cz?.t_polv?6:1)){const q=b.find(q=>q.t==='oficina'&&q.p>=1&&!q.ruin);if(q){const e=ev('explosao',`A oficina de ${v.n} foi pelos ares com a pólvora.`,{c:cz(C,'t_polv'),x:q.x,y:q.y,v:v.id,civ:C.id,w:2});mark('boom');rmB(q,true);for(let a=-1;a<=1;a++)for(let d=-1;d<=1;d++)ignite(at(q.x+a,q.y+d),e,4);near(q.x,q.y,2.6,p=>die(p,'na explosão da oficina',e));W.fx=(W.fx||[]);W.fx.push(['boom',q.x,q.y])}}
  v.mood=clamp(.45+clamp(fpc*.2,0,.35)-(v.fam?.4:0)+(war?-.12:.08)+cnt(b,'templo')*.06+C.love*.15-C.fear*.15+(v.bom||0))}
// Muralha: um anel em volta da aldeia. Começa de madeira, vira pedra com o saber certo, cai se for rompida.
const ring=(v,f)=>{const r=v.mu.r,n=Math.round(r*6.3/.7);for(let k=0;k<n;k++){const a=k/n*6.283;f(at(v.x+Math.cos(a)*r,v.y+Math.sin(a)*r))}};
// o muro contorna quase todas as casas, e sempre o castelo inteiro
function rim(v){const l=(vbld.get(v.id)||[]).filter(b=>b.t!=='roca'&&b.t!=='porto'&&b.t!=='estaleiro'&&!b.ruin).map(b=>Math.sqrt(d2(b.x,b.y,v.x,v.y))+BT[b.t].r).sort((a,b)=>a-b);let r=clamp((l[Math.floor(l.length*.9)]||4)+.7,4.6,11);for(const b of vbld.get(v.id)||[])if(GRAND[b.t]&&!b.ruin)r=Math.max(r,Math.min(21,Math.sqrt(d2(b.x,b.y,v.x,v.y))+BT[b.t].r*(b.k||1)+.9));return r}
export function raiseWall(v,C,c){v.mu={r:rim(v),p:.05,hp:1,lv:has(C,'forte')?1:0,y:W.year};
  const F=C.md&&W.civ.get(C.md),s=v.mu.lv?'uma muralha':'uma paliçada';mark('muro');ev('obra',F&&!F.end&&(C.medo||0)>.2?`Com medo dos ${F.n}, ${v.n} começa a erguer ${s}.`:`${v.n} começa a erguer ${s}.`,{c:c||(F?C.war[F.id]?.e||C.rc[F.id]?.[0]:0)||0,x:v.x,y:v.y,v:v.id,civ:C.id,w:2});W.bv++}
function wallStep(v,C,pop){const m=v.mu,q=Math.min(1.6,.5+pop/40);ring(v,i=>{if(Rs[i]===1||Rs[i]===2){Rs[i]=0;Am[i]=0}});if(m.at>W.tick-90)return;if(m.p<1){m.p=Math.min(1,m.p+.02*q);W.bv++}else if(m.hp<1){m.hp=Math.min(1,m.hp+.012*q);if(m.hp>=.5&&m.dn){m.dn=0;W.bv++}}
  else if(!m.lv&&has(C,'forte')&&v.st.s>=16){v.st.s-=14;m.lv=1;m.p=.3;W.bv++}else if(W.year-m.y>14){m.y=W.year;const o=m.r;m.r=Math.max(o,rim(v));if(m.r>o+1.2){m.p=.35;W.bv++}else m.r=o}}
function plan(v,C,b,pop,cp,farms,nf,war){const st=v.st,can=t=>{const c=BT[t].c;for(const k in c)if(st[k]<c[k])return false;return true},go1=(t,c)=>{if(!can(t))return false;const q=place(v,t);if(!q)return false;for(const k in BT[t].c)st[k]-=BT[t].c[k];if(c)q.c=c;return true};
  if(v.forced.length){const f=v.forced[0];if(f[0]==='muralha'){if(v.mu){v.forced.shift();return}if(st.s>=14||st.w>=22){st.s>=14?st.s-=14:st.w-=20;raiseWall(v,C,f[1]);v.forced.shift();return}}else if(go1(f[0],f[1])){v.forced.shift();return}if(W.year>f[2])v.forced.shift();else if(rnd()<.6)return}
  if(cp<pop+3&&go1('casa'))return;if(has(C,'agri')&&farms*1.25<nf&&go1('roca'))return;const h=t=>cnt(b,t);
  if(has(C,'ceram')&&h('celeiro')<1+pop/45&&go1('celeiro'))return;if(pop>11&&has(C,'fogo')&&h('oficina')<1+pop/60&&go1('oficina'))return;
  if((C.love+C.fear>.35||pop>20&&C.cult.faith>.45)&&h('templo')<1&&go1('templo',cz(C,'fe')))return;if(has(C,'nav')&&h('porto')<1&&go1('porto'))return;if(has(C,'escr')&&pop>16&&h('escola')<1+pop/70&&go1('escola'))return;
  const md=C.medo||0;if(md>.22&&pop>12&&!v.mu&&has(C,'ceram')&&!v.forced.length&&st.w>=14){st.w-=12;raiseWall(v,C);return}if(has(C,'bronze')&&(war||md>.38)&&pop>14&&h('torre')<(war?2:1)+(md>.6?1:0)+pop/50&&go1('torre'))return;
  if(has(C,'vapor')&&has(C,'mat')&&W.year-C.tech.vapor>4&&pop>20&&h('fabrica')<1+pop/45&&go1('fabrica'))return;if(has(C,'atomo')&&has(C,'eletr')&&has(C,'vapor')&&pop>28&&h('usina')<1&&go1('usina'))return;if(has(C,'ia')&&pop>18&&!W.or?.[C.id]&&go1('oraculo')){(W.or||={})[C.id]=1;return}
  if(has(C,'mat')&&pop>30&&h('monumento')<1&&go1('monumento'))return;
  homeUp(v,C,b,pop,st)}
export function findSite(v,C,rm=46){let b=null,bs=38;const sail=has(C,'nav');for(let k=0;k<70;k++){const a=rnd()*6.283,R=13+rnd()*(sail&&rnd()<.4?80:rm-13),x=v.x+Math.cos(a)*R|0,y=v.y+Math.sin(a)*R|0;if(x<7||y<7||x>N-8||y>N-8)continue;const same=reg[at(x,y)]===reg[at(v.x,v.y)];if(!same&&!sail)continue;let ok=true;for(const q of W.vil.values())if(d2(q.x,q.y,x,y)<(q.civ===v.civ?150:210)){ok=false;break}if(!ok)continue;const s=siteScore(x,y,40)-R*.3+(same?0:14);if(s>bs){bs=s;b=[x,y]}}return b}
export function settle(v,x,y,c,n,hung){if(!v)return;const F=(folk.get(v.id)||[]).filter(p=>!p.gone&&!p.q&&p.job!=='leader'&&W.year-p.b>15&&W.year-p.b<46);if(F.length<4)return;F.sort((a,b)=>(b.sp?1:0)-(a.sp?1:0)+b.tr.cor-a.tr.cor);const G=new Set;for(const p of F){if(G.size>=n)break;G.add(p);const s=W.ppl.get(p.sp);if(s&&s.vil===v.id&&s.job!=='leader')G.add(s);for(const k of p.kids){const q=W.ppl.get(k);if(q&&q.vil===v.id&&W.year-q.b<14)G.add(q)}}
  const V=newVillage(v.civ,x+.5,y+.5,c,1);V.over=reg[at(x,y)]!==reg[at(v.x,v.y)];if(c)tag(V,'orig',c);const f=Math.min(v.st.f*.45,G.size*3);v.st.f-=f;V.st.f=f+4;const w=Math.min(v.st.w*.5,10);v.st.w-=w;V.st.w=w+5;for(const p of G){p.vil=V.id;p.q={k:'found',end:W.year+4,bad:0};p.path=null;p.go=0;p.tm=.1;p.hun*=.4;p.ca=null;mem(p,`Deixou ${v.n} ${hung?'fugindo da fome':'para fundar '+V.n}.`)}quick();return V}

/* ---------- o povo pensa ---------- */
function civThink(C){const vs=civVil.get(C.id)||[];let n=0;for(const v of vs)n+=(folk.get(v.id)||[]).length;C.pop=n;C.peak=Math.max(C.peak,n);
  if(!n){C.end=W.year;const e=ev('extinto',`Os ${C.n} desapareceram do mundo.`,{c:cz(C,'perda')||cz(C,'lider'),civ:C.id,w:3});mark('extinct');for(const o of W.civ.values()){delete o.war[C.id]}return}
  if(!leader(C))chooseLeader(C);civStep(C,vs);if(C.end)return;
  C.know+=n*.0035*(.6+C.cult.mind*.8)*(has(C,'comp')?2.2:1)*(has(C,'impr')?1.3:1)*(has(C,'escr')?1.25:1)*(pa(C)==='tec'?1.4:pa(C)==='guerra'?.85:1)*(C.alvo?1.7:1);
  if(C.know>=cost(C)){const o=nextTechs(C);if(o.length){C.know-=cost(C);const so=W.year-C.born>22&&!Object.keys(C.rel).length&&!has(C,'nav'),c0=vs[0],ilha=!has(C,'nav')&&W.year-C.born>10&&c0&&regN[reg[at(c0.x,c0.y)]]<regN.reduce((a,b)=>a+b,0)*.6;const w=t=>t.id==='vapor'&&C.alvo!=='vapor'&&(pa(C)==='tec'||C.mot)?0:1+(['bronze','ferro','polv','forte'].includes(t.id)?C.cult.war*2:0)+(pa(C)?t.cat===pa(C)?(C.foco?12:8):CATS[pa(C)].pre.has(t.id)?(C.foco?7:5):0:0)+(C.alvo?t.id===C.alvo||T[C.alvo].all.includes(t.id)?70:0:0)+(C.tit&&(t.id==='forte'||t.id==='mat')?16:0)+((C.medo||0)>.35&&(t.id==='forte'||t.id==='bronze'||t.id==='ceram')?6:0)+(t.id==='nav'?C.cult.sea*2:0)+(so&&(t.id==='nav'||T.nav.all.includes(t.id))?9:0)+(ilha&&(t.id==='nav'||T.nav.all.includes(t.id))?9:0)+(t.id==='nav'||t.id==='roda'?4:t.id==='carav'&&(C.nv||0)>2?8:0)+(['filo','escr','med'].includes(t.id)?C.cult.mind*2:0)+(t.id==='fogo'||t.id==='agri'?6:0);let s=0;for(const t of o)s+=w(t);let r=rnd()*s,p=o[0];for(const t of o){r-=w(t);if(r<=0){p=t;break}}if(p.cat===pa(C))C.know+=cost(C)*.3;
      const c=p.id==='med'?cz(C,'peste'):p.id==='nav'?cz(C,'mar'):cz(C,'ideia',...(p.cat===pa(C)?['foco']:[]));const via=c&&p.id==='med'?`Depois de tantos mortos pela peste, os ${C.n} criaram a Medicina.`:null;learn(C,p.id,c,via)}else C.know=0}
  if(has(C,'vapor')){let f=0;for(const v of vs)f+=cnt(vbld.get(v.id)||[],'fabrica');W.co2+=f*.011*(has(C,'atomo')?.25:1);if(C.cz?.t_vapor)tag(W,'clima',C.cz.t_vapor[0])}
  C.love=clamp(C.love-.0011*(has(C,'filo')?2:1));C.fear=clamp(C.fear-.0016);C.dep=clamp(C.dep-.0035);
  if(has(C,'filo')&&C.seen&&C.love<.12&&C.fear<.12&&!C.ath&&has(C,'impr')){C.ath=1;mark('doubt');ev('duvida',`Os ${C.n} já não acreditam em você.`,{civ:C.id,w:2})}
  if(C.dep>.62&&!C.sp1){C.sp1=1;mark('spoiled');const e=ev('mimado',`Os ${C.n} largaram as ferramentas: esperam que a comida caia do céu.`,{c:cz(C,'dep'),civ:C.id,x:vs[0]?.x,y:vs[0]?.y,w:2});tag(C,'dep',e);for(const v of vs)tag(v,'dep',e)}if(C.dep<.3)C.sp1=0;
  if(C.fear>.6&&(C.of||-99)<W.year-9&&rnd()<.02){C.of=W.year;const v=pick(vs);if(v&&v.st.f>12){v.st.f*=.35;mark('offering');const e=ev('oferenda',`Com medo de você, ${v.n} queimou a própria comida em oferenda.`,{c:cz(C,'fe','perda'),civ:C.id,x:v.x,y:v.y,v:v.id,w:2});tag(v,'perda',e);C.fear=clamp(C.fear-.12)}}
  for(const k in C.war){const O=W.civ.get(+k);if(!O||O.end){delete C.war[k];continue}const y=W.year-C.war[k].y;if(y>5&&rnd()<.004*(y-4)*(has(C,'filo')?2:1)*(has(O,'filo')?1.5:1))peace(C,O);
    if(C.war[k]&&has(C,'atomo')&&y>1.5&&(leader(C)?.tr.amb||0)>.5&&rnd()<.012)nuke(C,O)}
  if(vs.length>3&&!has(C,'filo')&&rnd()<.0016){const cap=leader(C),far=vs.filter(v=>!v.camp&&cap&&v.id!==cap.vil&&v.pop>10&&d2(v.x,v.y,cap.x,cap.y)>420);if(far.length){const v=far.reduce((a,b)=>a.mood<b.mood?a:b);if(v.mood<.62)split(C,v,cz(v,'fome','perda'),'cansou de obedecer de longe')}}
  if(C.iaY&&W.year-C.iaY>4&&!C.ia2){C.ia2=1;ev('ia',`A máquina dos ${C.n} criou um mundo com centenas de agentes. Um deles acha que é Deus.`,{c:cz(C,'t_ia'),civ:C.id,w:3})}}
function nuke(C,O){const t=(civVil.get(O.id)||[]).filter(v=>!v.camp).sort((a,b)=>b.pop-a.pop)[0];if(!t)return;const e=ev('atomo',`${leader(C)?.n}, líder dos ${C.n}, apertou o botão. ${t.n} não existe mais.`,{c:cz(C,'t_atomo')||C.war[O.id]?.e||0,x:t.x,y:t.y,civ:C.id,w:3});mark('nuke');W.fx=(W.fx||[]);W.fx.push(['nuke',t.x,t.y]);
  blast(t.x,t.y,6.5,e,'na explosão atômica');for(let k=0;k<90;k++){const a=rnd()*6.28,r=rnd()*9;ignite(at(t.x+Math.cos(a)*r,t.y+Math.sin(a)*r),e,3)}for(let k=0;k<NN;k++)if(d2(k%N,k/N|0,t.x,t.y)<90)Fe[k]*=.35;for(const Z of W.civ.values())if(!Z.end){Z.fear=clamp(Z.fear+.3);for(const k in Z.war){const o=W.civ.get(+k);if(o)peace(Z,o,e,'com medo do próprio poder')}}}
export function blast(x,y,r,c,how){near(x,y,r,p=>{const d=Math.sqrt(d2(p.x,p.y,x,y));if(d<r*.75||rnd()<.5)die(p,how,c);else p.hp-=.4});for(const b of[...W.bld.values()])if(d2(b.x,b.y,x,y)<r*r){const v=W.vil.get(b.vil);if(v)tag(v,'perda',c);if(b.t!=='fogueira'){tally(c,'burn');rmB(b,rnd()<.4)}}for(const a of W.an)if(d2(a.x,a.y,x,y)<r*r)a.hp=0;for(let a=-r|0;a<=r;a++)for(let b=-r|0;b<=r;b++)if(a*a+b*b<r*r){const i=at(x+a,y+b);Rs[i]=0;Am[i]=0;Bu[i]=1}}

/* ---------- a natureza, em varredura contínua ---------- */
function nature(){for(let k=0;k<56;k++){const i=W.sw;W.sw=(W.sw+1)%NN;if(Bu[i]>0)Bu[i]=Math.max(0,Bu[i]-.11);if(We[i]>0)We[i]=Math.max(0,We[i]-(We[i]>.55?.022:.045));if(La[i]>0){La[i]-=.35;if(La[i]<=0){La[i]=0;Fe[i]=1;Bu[i]=1;W.cool=1}}
    const h=Hh[i]-W.sea;if(h<=.05)continue;const x=i%N,y=i/N|0,dry=W.zones.length&&zone('dry',x,y),wet=raining(x,y),r=Rs[i];if(dry)Fe[i]=Math.max(.05,Fe[i]-.14);else Fe[i]=clamp(Fe[i]+(wet?.12:.012*(Wt[i]+.2)),0,1);
    if(r===1){if(Am[i]<1)Am[i]=Math.min(1,Am[i]+(wet?.4:.09)*(.3+Fe[i])*(V.CRESCE[Kd[i]]||1));if(dry&&rnd()<.12){Rs[i]=0;Am[i]=0}else if(Am[i]>.8&&rnd()<.15*(.2+Wt[i])*(V.ESPALHA[Kd[i]]||1)){const q=rnd()*8|0,X=x+DX[q],Y=y+DY[q],j=Y*N+X;if(X>1&&Y>1&&X<N-2&&Y<N-2&&!Rs[j]&&!Bt[j]&&We[j]<.18&&Bu[j]<.3&&Hh[j]-W.sea>.18&&Hh[j]<3.2&&temp(j)>(V.FRIO[Kd[i]]??.08)&&Fe[j]>.25){Rs[j]=1;Am[j]=.12;Kd[j]=Kd[i];Kc[j]=Kc[i]}}}
    else if(r===2){Am[i]=Math.min(1,Am[i]+(wet?.7:.62*(.4+Fe[i]*.6)));if(Kd[i]===16)for(let q=0;q<8;q++){const j=i+DX[q]+DY[q]*N;Fe[j]=Math.min(1,Fe[j]+.03);if(Rs[j]===2&&Am[j]<1)Am[j]=Math.min(1,Am[j]+.12)}
      if(Kd[i]>10&&Am[i]>.9&&rnd()<.02){const q=rnd()*8|0,j=i+DX[q]+DY[q]*N;if(!Rs[j]&&!Bt[j]&&We[j]<.18&&Bu[j]<.3&&Hh[j]-W.sea>.15&&Hh[j]<3.2){Rs[j]=2;Am[j]=.2;Kd[j]=Kd[i];Kc[j]=Kc[i]}}}
    else if(!r&&!Bt[i]&&We[i]<.1&&Bu[i]<.2&&Fe[i]>.4&&Hh[i]<2.4&&h>.2&&rnd()<.0028+(W.ash?.[i]?.05:0)){Rs[i]=rnd()<.6?2:1;Am[i]=.2;Kd[i]=Kc[i]=0}}
  if(rnd()<.00022&&W.zones.length<4){let i;for(let k=0;k<30;k++){i=rnd()*NN|0;if(Rs[i]===1&&Wt[i]<.5)break}if(Rs[i]===1&&ignite(i,0))ev('fogo','Um raio qualquer pôs fogo na mata.',{x:i%N,y:i/N|0,w:0})}
  if(rnd()<.0028&&W.zones.length<4)W.zones.push({k:'rain',x:rnd()*N,y:rnd()*N,r:rr(9,17),t:rr(6,14),n:1});
  for(const z of W.zones){z.t-=DT;if(z.k==='rain'){z.x+=DT*.35;}}if(W.zones.some(z=>z.t<=0))W.zones=W.zones.filter(z=>z.t>0)}
function climate(){W.warm=clamp(W.co2/420,0,.4);const s=clamp((W.co2-35)/190,0,.85);if(s>W.sea+.03){W.sea=s;W.sc=cz(W,'clima');rebuild();if(s>.05&&!W.cl1){W.cl1=1;const e=ev('clima','A fumaça das fábricas esquentou o mundo. O mar começou a subir.',{c:cz(W,'clima'),w:3});tag(W,'clima',e);W.sc=e}drown(W.sc)}}
export function drown(c){const lost={};for(const b of[...W.bld.values()])if(Hh[at(b.x,b.y)]-W.sea<-.02&&b.t!=='porto'){const v=W.vil.get(b.vil);if(v)(lost[v.id]||=[v,0])[1]++;rmB(b)}for(const k in lost){const[v,n]=lost[k];mark('sealevel');const e=ev('mar',`O mar engoliu ${n>1?n+' construções':'uma construção'} de ${v.n}.`,{c,x:v.x,y:v.y,v:v.id,civ:v.civ,w:2});tag(v,'mar',e);tag(W.civ.get(v.civ),'mar',e);if(Hh[at(v.x,v.y)]-W.sea<.05){let bx=0,bs=-1e9;for(let a=0;a<240;a++){const X=v.x+rr(-14,14),Y=v.y+rr(-14,14),i=at(X,Y),H=Hh[i]-W.sea;if(H<.25||Hh[i]>2.6)continue;const s=-Math.hypot(X-v.x,Y-v.y);if(s>bs){bs=s;bx=[X,Y]}}if(bx){v.x=bx[0];v.y=bx[1];addB(v,'fogueira',v.x,v.y,1)}}}}

function sample(){const p={};let n=0;for(const q of W.ppl.values()){p[q.civ]=(p[q.civ]||0)+1;n++}W.hist.push({y:Math.round(W.year*10)/10,n,p});if(W.hist.length>700)W.hist=W.hist.filter((h,i)=>i%2===0||i>640)}
export const crop=(b)=>{const s=(W.year%1)*4|0;return s===3?.12:s===2?.85:1};
/* ---------- um passo do mundo ---------- */
export function step(){W.tick++;W.year+=1/TPY;const t=W.tick;if(t%5===0)quick();
  if(W.fires.length)stepFire();for(const p of plist)if(!p.gone)stepP(p);stepUnits();stepAnimals();V.passo();P.passo();P.pedidos();nature();
  if(t%10===0){for(const b of W.bld.values()){if(b.t==='roca'&&b.p>=1){const i=at(b.x,b.y),ir=has(W.civ.get(W.vil.get(b.vil)?.civ),'irrig'),w=raining(b.x,b.y);b.g=Math.min(1,b.g+.062*crop(b)*(.25+Fe[i]*.95)*(w?1.7:ir?1.25:1)*(zone('dry',b.x,b.y)?ir?.5:.05:1)*(temp(i)<.1?.25:1))}else if(b.ruin&&W.year>b.ruin)rmB(b);else if(!b.ruin&&b.hp<1)b.hp=Math.min(1,b.hp+.004)}
    if(W.cool){W.cool=0;regions()}
    for(const p of W.ppl.values()){const a=W.year-p.b;if(a>=46){const C=civOf(p),m=(has(C,'med')?.42:1)*(pa(C)==='saude'?.7:1),l=p.bless>W.year?.05:1;if(rnd()<.0000145*Math.pow(1.115,a-46)*m*l*70){if(a>=100){mark('century');ev('morte',g(p,`${p.n} morreu aos ${Math.floor(a)} anos, a pessoa mais velha que o mundo já viu.`),{p:p.id,x:p.x,y:p.y,civ:p.civ})}die(p,'de velhice',0)}}else if(a<5&&rnd()<.00012*(has(civOf(p),'med')?.3:1))die(p,'de febre, ainda criança',0);if(!p.gone&&a>=100)mark('century')}
    // inverno mata quem não tem fogo
    if((W.year%1)>.75||W.cold>W.year){for(const p of W.ppl.values())if(rnd()<(W.cold>W.year?.0012:.0003)*(has(civOf(p),'fogo')?.25:1)*(W.vil.get(p.vil)?.bi?.l?.45:1)*(W.vil.get(p.vil)?.cav>W.year-1?.4:1)*(temp(at(p.x,p.y))<.25?2.5:.7)){const c=W.cold>W.year?W.coldc:0,q=W.vil.get(p.vil);die(p,'de frio',c);if(c&&q){q.cd=(q.cd||0)+1;if(q.cd===3){q.cd=-40;tag(q,'perda',ev('frio',`O frio não perdoa ${q.n}. Faltam lenha e abrigo.`,{c,x:q.x,y:q.y,v:q.id,civ:q.civ}))}}}}}
  for(const v of W.vil.values())if((t+v.id*7)%20===0)villageThink(v);
  for(const C of W.civ.values())if(!C.end&&(t+C.id*3)%20===0)civThink(C);
  if(t%100===0){climate();if(W.ppl.size>300)mark('hundreds')}if(t%TPY===0)sample()}
export{tag,cz,mem,near,d2,rr,tally,civVil as _cv,quick,leader,cnt,zone,power};
