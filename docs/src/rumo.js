// O rumo de cada povo: vocação que nasce sozinha, grandes obras, exércitos, navios e as ordens que você dá.
import * as S from './sim.js';
import * as Pt from './ponte.js';
import {T} from './text.js';
const N=128,DT=.1,rnd=()=>S.rnd(),rr=(a,b)=>a+rnd()*(b-a),clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,d2=(a,b,c,d)=>(a-c)**2+(b-d)**2;
const H=(x,y)=>S.W.h[S.at(x,y)]-S.W.sea,regAt=(x,y)=>S.reg[S.at(x,y)];
export const pa=C=>C?C.foco||C.rumo||'':'';
const towns=C=>(S.civVil.get(C.id)||[]).filter(v=>!v.camp&&v.pop>0),blds=v=>S.vbld.get(v.id)||[];
const has=(c,t)=>S.has(c,t),got=(v,t)=>blds(v).some(b=>b.t===t&&!b.ruin),done=(v,t)=>blds(v).find(b=>b.t===t&&b.p>=1&&!b.ruin);
export const capital=C=>{const L=S.W.ppl.get(C.lead),vs=towns(C);let b=null,s=-1;for(const v of vs){const q=v.pop+(L&&L.vil===v.id?12:0)+(got(v,'castelo')||got(v,'palacio')?40:0);if(q>s){s=q;b=v}}return b};
// O que cada obra pede de saber
export const TR={casa:[],roca:['agri'],celeiro:['ceram'],oficina:['fogo'],templo:[],torre:['ceram'],escola:['escr'],porto:['nav'],monumento:['mat'],quartel:['bronze'],castelo:['mat','forte'],palacio:['mat','forte','escr'],ponte:['roda'],moinho:['agri','roda'],mercado:['roda'],hospital:['med'],estaleiro:['carav'],lab:['mat','ferro'],catedral:['mat','filo'],fonte:['mat'],muralha:['forte'],fabrica:['mat','vapor'],usina:['vapor','eletr','atomo']};
const SIG={guerra:['quartel','muralha','castelo'],mar:['porto','estaleiro','mercado'],tec:['oficina','lab','escola'],campo:['celeiro','moinho','mercado'],saude:['templo','hospital','fonte'],cult:['templo','escola','catedral']};
export const TIT=['Tribo','Reino','Império'];
const RT={guerra:'Os $ passam o dia entre lanças e escudos. São um povo de guerra.',mar:'Os $ olham para o mar e querem saber o que há do outro lado.',tec:'Os $ desmontam tudo para ver como funciona. Querem inventar.',campo:'Os $ descobriram que gostam mesmo é da terra.',saude:'Os $ resolveram que ninguém deveria morrer cedo.',cult:'Os $ vivem de histórias, templos e ideias.'};

/* ---------- vocação que nasce sozinha ---------- */
function drift(C,vs){const W=S.W;let sea=0,ore=0,fe=0;for(const v of vs){let o=0;for(let a=0;a<16;a++)for(const r of[5,9]){if(S.oc[S.at(v.x+Math.cos(a*.39)*r,v.y+Math.sin(a*.39)*r)])o++}sea=Math.max(sea,o);ore=Math.max(ore,(v.rl[3]?.length||0)+(v.rl[4]?.length||0));fe=Math.max(fe,W.fert[S.at(v.x+3,v.y+3)])}
  const c=C.cb||C.cult,sc={guerra:c.war*1.1+(Object.keys(C.war).length?.25:0),mar:c.sea*1.1+(sea>6?.35:-.9),tec:c.mind*1.1+(ore>8?.2:0),campo:.35+fe*.45-(c.war*.2),saude:.3+(C.cz?.peste&&W.year-C.cz.peste[1]<25?.8:0)+c.mind*.3,cult:c.faith*.95+C.love*.35};
  for(const O of W.civ.values())if(O!==C&&!O.end&&pa(O)&&sc[pa(O)]!==undefined)sc[pa(O)]-=.3;if(C.rumo)sc[C.rumo]+=.45;
  let b='',s=-9;for(const k in sc)if(sc[k]>s){s=sc[k];b=k}C.ry=W.year;if(b===C.rumo)return;C.rumo=b;if(C.foco)return;const v=vs[0];S.tag(C,'rumo',S.ev('rumo',RT[b].replace('$',C.n),{civ:C.id,x:v.x,y:v.y,w:2,c:b==='saude'?S.cz(C,'peste'):b==='mar'?S.cz(C,'mar'):0}))}

/* ---------- medo: quem conhece vizinho perigoso se protege, e o vizinho repara ---------- */
const arms=O=>{let n=0;for(const v of towns(O))for(const b of blds(v))if(b.t==='quartel'||b.t==='castelo'||b.t==='torre')n++;return Math.min(.3,n*.05)};
function fear(C,vs){const W=S.W;let m=0,who=0;const me=Math.max(4,C.pop)*S.force(C);for(const k in C.rel){const O=W.civ.get(+k);if(!O||O.end||C.al?.[k])continue;let d=1e9;for(const a of vs)for(const b of towns(O))d=Math.min(d,d2(a.x,a.y,b.x,b.y));const near=clamp(1.35-Math.sqrt(d)/45,.15,1),q=C.war[k]?1:Math.min(.8,clamp(.2-C.rel[k]*.7+arms(O)+(pa(O)==='guerra'?.14:0),0,1)*clamp((O.pop||1)*S.force(O)/me,.4,1.4)*near);if(q>m){m=q;who=+k}}
  if(S.cz(C,'perda')&&who)m=Math.max(m,.4);C.medo=(C.medo||0)+(clamp(m)-(C.medo||0))*.04;C.md=who}

/* ---------- obras ---------- */
const want=(v,t,c,y=12)=>{if(v.forced.some(f=>f[0]===t)||got(v,t)||t==='muralha'&&v.mu)return;v.forced.push([t,c||0,S.W.year+y])};
const okT=(C,t)=>TR[t].every(k=>has(C,k));
const coast=v=>{for(let r=2;r<10;r++)for(let a=0;a<20;a++)if(S.oc[S.at(v.x+Math.cos(a*.314)*r,v.y+Math.sin(a*.314)*r)])return true;return false};
function works(C,vs){const W=S.W,cap=capital(C),k=pa(C);if(!cap)return;
  const pop=C.pop,tit=pop>=130&&vs.length>=5?2:pop>=45&&vs.length>=2&&has(C,'bronze')?1:0;if(tit>(C.tit||0)){C.tit=tit;S.mark(tit===2?'imperio':'reino');S.ev('imperio',tit===2?`Os ${C.n} agora são um império, com ${vs.length} aldeias e ${pop} pessoas.`:`Os ${C.n} já formam um reino. A capital é ${cap.n}.`,{civ:C.id,x:cap.x,y:cap.y,v:cap.id,w:3})}
  if((C.wy||0)<W.year-1.1&&k){C.wy=W.year;const c=C.foco?S.cz(C,'foco'):0;
    if(cap.pop>13&&!cap.forced.length){let t=SIG[k].find(t=>okT(C,t)&&!got(cap,t)&&!(t==='muralha'&&cap.mu)&&(t!=='porto'&&t!=='estaleiro'||coast(cap)));
      if(!t&&cap.pop>26&&okT(C,'muralha')&&!cap.mu)t='muralha';if(!t&&(C.medo||0)>.4&&okT(C,'quartel')&&!got(cap,'quartel'))t='quartel';if(!t&&(pop>50||C.tit||(C.medo||0)>.45)&&cap.pop>20&&okT(C,'castelo')&&!got(cap,'castelo'))t='castelo';
      if(!t&&(C.tit||0)>1&&okT(C,'palacio')&&!got(cap,'palacio'))t='palacio';if(!t&&cap.pop>34)t=['fonte','mercado','moinho'].find(t=>okT(C,t)&&!got(cap,t));if(t)want(cap,t,c,14)}
    for(const v of vs)if(v!==cap&&v.pop>24&&!v.forced.length){const t=SIG[k].slice(0,2).find(t=>okT(C,t)&&!got(v,t)&&!(t==='muralha'&&v.mu)&&(t!=='porto'&&t!=='estaleiro'||coast(v)));if(t)want(v,t,c,10);else if(v.pop>40&&okT(C,'mercado')&&!got(v,'mercado'))want(v,'mercado',0,10)}
    if(has(C,'nav')&&!vs.some(v=>got(v,'porto'))){const v=vs.filter(coast).sort((a,b)=>b.pop-a.pop)[0];if(v&&v.pop>9)want(v,'porto',0,10)}}
  // aldeias do mesmo povo mandam material para a obra grande; na falta, buscam longe
  for(const v of vs){const f=v.forced[0];if(!f)continue;const c=S.BT[f[0]]?.c||{s:14};for(const m in c){if(v.st[m]>=c[m])continue;const o=vs.find(q=>q!==v&&!q.forced.length&&q.st[m]>14);if(o){const n=Math.min(6,o.st[m]-12);o.st[m]-=n;v.st[m]+=n}else v.st[m]+=v.rl[m==='s'?3:m==='m'?4:1]?.length?.05:.22}}}

/* ---------- o motor ---------- */
function motor(C,vs){if(has(C,'vapor')||!has(C,'ferro')||!has(C,'mat'))return;let v=null,b=null;for(const q of vs){const z=done(q,'lab');if(z){v=q;b=z;break}}if(!b)return;const m=C.mot||={p:0,n:0};let sch=0;for(const p of S.folk.get(v.id)||[])if(p.job==='scholar')sch++;
  m.p+=(.0012+Math.min(sch,8)*.0006)*(pa(C)==='tec'?1:.5)*(m.b?2.2:1);const at=[.3,.55,.8][m.n];
  if(at&&m.p>=at){m.n++;const c=S.cz(C,'motor','foco','rumo');if(rnd()<.45){const e=S.ev('motor',`Em ${v.n}, a máquina dos ${C.n} explodiu na ${m.n}ª tentativa. Vão tentar de novo.`,{c,civ:C.id,x:b.x,y:b.y,v:v.id,w:2});S.tag(C,'motor',e);(S.W.fx||=[]).push(['boom',b.x,b.y]);S.ignite(S.at(b.x,b.y),e,2.5);S.near(b.x,b.y,1.4,p=>{if(p.job==='scholar'&&rnd()<.35)S.die(p,'testando uma máquina',e)})}
    else S.tag(C,'motor',S.ev('motor',`Em ${v.n}, a máquina girou por alguns segundos e parou. Os ${C.n} comemoraram mesmo assim.`,{c,civ:C.id,x:b.x,y:b.y,v:v.id,w:2}))}
  if(m.p>=1){S.mark('motor');S.learn(C,'vapor',S.cz(C,'motor','foco','rumo'),`Depois de ${m.n} tentativas, os ${C.n} inventaram o motor a vapor em ${v.n}.`)}}

/* ---------- exércitos ---------- */
const men=A=>A.men.map(i=>S.W.ppl.get(i)).filter(p=>p&&!p.gone&&p.q?.k==='arm'&&p.q.a===A.id);
const armOf=id=>S.W.arm.find(a=>a.id===id);
function raise(C,o,share,cap,x,y,f){const W=S.W,L=[];for(const v of towns(C).filter(v=>regAt(v.x,v.y)===regAt(o.x,o.y)&&d2(v.x,v.y,o.x,o.y)<(f?500:1700)).sort((a,b)=>d2(a.x,a.y,o.x,o.y)-d2(b.x,b.y,o.x,o.y))){const l=(S.folk.get(v.id)||[]).filter(p=>!p.gone&&!p.q&&!p.sick&&p.hp>.55&&p.job!=='leader'&&W.year-p.b>15&&W.year-p.b<54).sort((a,b)=>(b.job==='soldier')-(a.job==='soldier')||b.tr.cor-a.tr.cor);L.push(...l.slice(0,Math.ceil(l.length*share)));if(L.length>=cap)break}
  if(L.length<(f?4:8))return null;L.length=Math.min(L.length,cap);const A={id:W.aa=(W.aa||0)+1,civ:C.id,x,y,px:x,py:y,an:0,men:[],n0:L.length,y0:W.year,st:'junta',from:o.id};L.forEach((p,i)=>{p.q={k:'arm',a:A.id,s:i};p.path=null;p.go=0;p.ca=null;p.tm=0;A.men.push(p.id)});W.arm.push(A);return A}
const dry=(o,t,r)=>{const D=Math.hypot(t.x-o.x,t.y-o.y)||1;for(let k=r;k>0;k-=.7){const x=o.x+(t.x-o.x)/D*k,y=o.y+(t.y-o.y)/D*k;if(H(x,y)>.05&&regAt(x,y)===regAt(o.x,o.y))return[x,y]}return[o.x,o.y]};
export function target(C,O){let b=null,s=1e9;for(const t of towns(O))for(const v of towns(C)){if(v.pop<6)continue;const same=regAt(v.x,v.y)===regAt(t.x,t.y);if(!same&&!has(C,'nav'))continue;const d=d2(v.x,v.y,t.x,t.y)*(same?1:2.2);if(d<s){s=d;b=[t,v]}}return b}
export function muster(C,O,c,share){const W=S.W;if(W.arm.some(a=>a.civ===C.id&&!a.def))return null;const z=target(C,O);if(!z)return null;const[t,o]=z,g=dry(o,t,4.5),A=raise(C,o,share,60,g[0],g[1]);if(!A)return null;A.t=t.id;A.c=c||C.war[O.id]?.e||0;C.ax=W.year;A.an=Math.atan2(t.x-A.x,t.y-A.y);for(const i of A.men){const p=W.ppl.get(i);S.mem(p,`Partiu com o exército contra ${t.n}.`)}
  A.e=S.ev('exercito',`${A.n0} soldados dos ${C.n} se reúnem em ${o.n} para atacar ${t.n}, dos ${O.n}.`,{c:A.c,civ:C.id,x:A.x,y:A.y,v:o.id,w:3});return A}
function defend(t,A){const D=S.W.civ.get(t.civ);if(wall(t)){let n=0;for(const p of S.folk.get(t.id)||[])if(S.W.year-p.b>15)n++;if(n*S.force(D)<A.n*S.force(S.W.civ.get(A.civ))*1.3)return}const g=dry(t,A,3.6),B=raise(D,t,.5,60,g[0],g[1],1);if(!B)return;B.def=1;B.st='guarda';B.t=t.id;B.foe=A.id;B.an=Math.atan2(A.x-B.x,A.y-B.y);A.foe=B.id}
function disband(A){for(const p of men(A)){p.q=null;p.go=0;p.path=null;p.tm=.2;p.st='idle'}const W=S.W;W.arm=W.arm.filter(a=>a!==A)}
function retreat(A,why){const W=S.W,C=W.civ.get(A.civ);if(why)S.ev('exercito',why,{c:A.e||A.c,civ:A.civ,x:A.x,y:A.y,w:2});if(A.def){disband(A);return}const h=towns(C).filter(v=>v.id!==A.t).sort((a,b)=>d2(a.x,a.y,A.x,A.y)-d2(b.x,b.y,A.x,A.y))[0];if(!h){disband(A);return}A.st='volta';A.t=0;A.go=[h.x,h.y];A.path=S.route(A.x,A.y,h.x,h.y,has(C,'nav'),9000);A.pi=0;if(!A.path)disband(A)}
function clash(A,B){for(const Z of[A,B]){Z.st='luta';Z.by=S.W.year;Z.b0=men(Z).length}A.foe=B.id;B.foe=A.id;const v=S.W.vil.get(A.t||B.t);A.be=B.be=S.ev('batalha',`Os exércitos dos ${S.W.civ.get(A.civ).n} e dos ${S.W.civ.get(B.civ).n} se encontram${v?' perto de '+v.n:''}.`,{c:A.e||B.e||0,civ:A.civ,x:(A.x+B.x)/2,y:(A.y+B.y)/2,w:3});S.mark('batalha')}
function won(A,B){const W=S.W,X=W.civ.get(A.civ),Y=W.civ.get(B.civ),k=Math.max(0,(A.b0||A.n0)-men(A).length)+Math.max(0,(B.b0||B.n0)-men(B).length);S.ev('batalha',`Os ${X.n} venceram os ${Y.n} em campo. ${k} ${k===1?'pessoa morreu':'pessoas morreram'}.`,{c:A.be,civ:A.civ,x:A.x,y:A.y,w:3});A.foe=0;if(A.def)disband(A);else{A.st='marcha';A.path=null}}
const wall=t=>t.mu&&t.mu.p>=.6&&t.mu.hp>0&&!t.mu.dn;
// torres e castelo atiram em quem cerca
function shoot(t,A,L,c){const W=S.W,D=W.civ.get(t.civ);for(const b of blds(t)){if((b.t!=='torre'&&b.t!=='castelo'&&b.t!=='palacio')||b.p<1||b.ruin)continue;for(let k=b.t==='torre'?1:2;k>0;k--){if(rnd()>.55)continue;const p=L[rnd()*L.length|0];if(!p||p.gone||d2(p.x,p.y,b.x,b.y)>121)continue;p.hp-=has(D,'polv')?.34:.2;p.hurt=W.tick;(W.fx||=[]).push(['seta',b.x,b.y,p.x,p.y,b.t==='torre'?2.5:b.t==='castelo'?4.8:3]);if(p.hp<=0)S.die(p,'flechad@ diante de '.replace('@',p.s?'o':'a')+t.n,c)}}}
const DEFK=t=>(done(t,'castelo')?1.7:1)*(done(t,'palacio')?1.5:1);
function stepArmy(A){const W=S.W,C=W.civ.get(A.civ),slow=(W.tick+A.id)%5===0;A.px=A.x;A.py=A.y;if(!C||C.end){disband(A);return}
  const L=slow||!A.n?men(A):null;if(L)A.n=L.length;if(!A.n){W.arm=W.arm.filter(a=>a!==A);return}
  if(A.st==='junta'){if(slow){let n=0;for(const p of L)if(d2(p.x,p.y,A.x,A.y)<12)n++;if(n>L.length*.8||W.year-A.y0>.8){A.st='marcha';A.path=null}}return}
  if(A.st==='guarda'){const E=armOf(A.foe);if(!E||W.year-A.y0>5){disband(A);return}A.an=Math.atan2(E.x-A.x,E.y-A.y);if(d2(A.x,A.y,E.x,E.y)<30)clash(E,A);return}
  if(A.st==='luta'){if(!slow)return;let x=0,y=0;for(const p of L){x+=p.x;y+=p.y}A.x+=(x/L.length-A.x)*.3;A.y+=(y/L.length-A.y)*.3;const B=armOf(A.foe);if(!B){A.foe=0;if(A.def)disband(A);else{A.st='marcha';A.path=null}return}A.an=Math.atan2(B.x-A.x,B.y-A.y);if(L.length<A.b0*.34||W.year-A.by>4){won(B,A);if(W.arm.includes(A))retreat(A,A.def?'':`O que sobrou do exército dos ${C.n} recua.`)}return}
  const t=W.vil.get(A.t);
  if(A.st!=='volta'&&(!t||!C.war[t.civ])){if(!t||t.civ===C.id||!C.war[t.civ]){retreat(A);return}}
  if(A.st==='cerco'){if(!slow)return;let de=0,me=0;S.near(t.x,t.y,8,q=>{if(q.civ===t.civ&&W.year-q.b>14)de++;else if(q.civ===C.id&&q.q?.k==='arm')me++});if(!A.sg)A.sg=W.year;shoot(t,A,L,A.e||A.c||0);if(wall(t)){const m=t.mu;m.at=W.tick;m.hp-=L.length*.00042*S.force(C)*(has(C,'polv')?3:1)/(m.lv?1:.45);if(m.hp<=0){m.hp=0;m.dn=1;W.bv++;S.ev('exercito',`A ${m.lv?'muralha':'paliçada'} de ${t.n} foi rompida.`,{c:A.e,civ:C.id,x:t.x,y:t.y,v:t.id,w:3});(W.fx||=[]).push(['boom',t.x+Math.cos(A.wa||0)*m.r,t.y+Math.sin(A.wa||0)*m.r])}}
    if(L.length<A.n0*.3){const D=W.civ.get(t.civ);S.ev('batalha',`${t.n} resistiu ao cerco dos ${C.n}.`,{c:A.e,civ:t.civ,x:t.x,y:t.y,v:t.id,w:3});C.pz=0;retreat(A);if(rnd()<.35)S.peace(C,D,A.e,'depois do cerco');return}
    if(wall(t)){if(W.year-A.sg>6)retreat(A,`A muralha de ${t.n} aguentou. Os ${C.n} voltam para casa.`);return}const prog=(A.cp||0)+(me>de*.8*DEFK(t)?1:me>de*.45*DEFK(t)?.25:-.2);A.cp=Math.max(0,prog);if(A.cp>22){const nm=t.civ;S.capture(t,C,A.e);if(A.t&&W.civ.get(nm)&&C.war[nm]){const z=A.n>10&&rnd()<.55?target(C,W.civ.get(nm)):null;if(z&&d2(z[0].x,z[0].y,t.x,t.y)<900){A.t=z[0].id;A.st='marcha';A.path=null;A.cp=0;A.sg=0;A.warn=0;return}}if(W.arm.includes(A))retreat(A)}else if(W.year-A.sg>5)retreat(A,`Cansados do cerco, os ${C.n} desistem de ${t.n}.`);return}
  // marcha e volta
  if(!A.path){const g=A.st==='volta'?A.go:[t.x,t.y];A.path=S.route(A.x,A.y,g[0],g[1],has(C,'nav'),9000);A.pi=0;if(!A.path){disband(A);return}}
  const wet=H(A.x,A.y)<-.42;A.sea=wet?1:0;let sp=(wet?3.1:1.55)*(has(C,'roda')?1.15:1)*(has(C,'carav')&&wet?1.25:1)*DT;
  if(slow&&!wet&&A.st==='marcha'){let far=0;for(const p of L)if(d2(p.x,p.y,A.x,A.y)>30)far++;A.wt=far>L.length*.5?1:0;for(const B of W.arm)if(B!==A&&C.war[B.civ]&&(B.st==='marcha'||B.st==='junta'||B.st==='volta'||B.st==='guarda')&&d2(B.x,B.y,A.x,A.y)<30){clash(A,B);return}}
  if(A.wt)sp*=.25;while(sp>0&&A.pi<A.path.length){const q=A.path[A.pi],x=q%N+.5,y=(q/N|0)+.5,dx=x-A.x,dy=y-A.y,d=Math.hypot(dx,dy);if(d>.05){const a=Math.atan2(dx,dy);A.an+=Math.atan2(Math.sin(a-A.an),Math.cos(a-A.an))*.12}if(d<=sp){A.x=x;A.y=y;sp-=d;A.pi++}else{A.x+=dx/d*sp;A.y+=dy/d*sp;sp=0}}
  if(A.st==='volta'){if(A.pi>=A.path.length||slow&&!wet&&d2(A.x,A.y,A.go[0],A.go[1])<14)disband(A);return}
  if(slow&&!A.warn&&d2(A.x,A.y,t.x,t.y)<330){A.warn=1;defend(t,A)}
  const nr=wall(t)?(t.mu.r+2.2)**2:26;if(!wet&&d2(A.x,A.y,t.x,t.y)<nr){A.st='cerco';A.wa=Math.atan2(A.y-t.y,A.x-t.x);A.cp=0;A.sg=0;S.ev('exercito',`O exército dos ${C.n} cerca ${t.n}.`,{c:A.e,civ:C.id,x:t.x,y:t.y,v:t.id,w:2})}else if(A.pi>=A.path.length)A.path=null}
const walkTo=(p,x,y,sp)=>{const dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy);if(d<.08){p.go=0;return d}p.go=1;p.an=Math.atan2(dx,dy);const k=Math.min(1,sp*DT/d),X=p.x+dx*k,Y=p.y+dy*k;p.x=clamp(X,1.1,N-1.1);p.y=clamp(Y,1.1,N-1.1);return d};
// gente em exército ou navio: não pensa sozinha, segue a tropa
export function unit(p){const W=S.W,q=p.q;p.path=null;p.hun=Math.min(p.hun,.6);
  if(q.k==='bordo'){const s=W.nau.find(n=>n.id===q.n);if(!s){p.q=null;p.go=0;return}p.x=s.x;p.y=s.y;p.go=0;p.st='trek';return}
  const A=armOf(q.a);if(!A){p.q=null;p.go=0;p.tm=.2;p.st='idle';return}
  if(A.st==='luta'||A.st==='cerco'){const C=W.civ.get(p.civ);p.tm-=DT;const Q=A.st==='cerco'&&W.vil.get(A.t);if(Q&&wall(Q)){const a=A.wa+((q.s%9)-4)*.13,r=Q.mu.r+.55+(q.s/9|0)*.45;let X=Q.x+Math.cos(a)*r,Y=Q.y+Math.sin(a)*r;if(H(X,Y)<-.2){X=A.x;Y=A.y}if(walkTo(p,X,Y,1.8)<.15){p.st='siege';p.an=Math.atan2(Q.x-p.x,Q.y-p.y)}else p.st='raid';if(p.tm<=0)p.tm=.5;return}let e=null,b=1e9;if(p.tm<=0||p.foe){e=p.foe&&W.ppl.get(p.foe);if(!e||e.gone||!C.war[e.civ]||d2(e.x,e.y,p.x,p.y)>110){e=null;S.near(p.x,p.y,A.st==='cerco'?6:9,o=>{if(C.war[o.civ]&&W.year-o.b>13){const d=d2(o.x,o.y,p.x,p.y)*(o.q?.k==='arm'?.6:1);if(d<b){b=d;e=o}}});p.foe=e?e.id:0}}
    if(e){const d=d2(e.x,e.y,p.x,p.y);if(d>.55){p.st='raid';walkTo(p,e.x,e.y,2.2)}else{p.go=0;p.st='fight';p.an=Math.atan2(e.x-p.x,e.y-p.y);if(p.tm<=0){p.tm=.65+rnd()*.35;S.hit(p,e,A.be||A.e||A.c||0)}}return}
    if(p.tm<=0)p.tm=.4;const v=W.vil.get(A.t);if(A.st==='cerco'&&v){const a=q.s*2.4;if(walkTo(p,v.x+Math.cos(a)*(1.4+q.s%4*.6),v.y+Math.sin(a)*(1.4+q.s%4*.6),1.6)<.1)p.st='siege'}else walkTo(p,A.x+Math.cos(q.s)*1.2,A.y+Math.sin(q.s)*1.2,1.8);return}
  const wide=A.def?8:4,row=q.s/wide|0,c=q.s%wide-(wide-1)/2,s=Math.sin(A.an),k=Math.cos(A.an);let x=A.x-s*(row*.5+.3)+k*c*.44,y=A.y-k*(row*.5+.3)-s*c*.44;if(A.sea||H(x,y)<-.3){x=A.x+(q.s%3-1)*.2;y=A.y+(q.s%2)*.2}
  const d=walkTo(p,x,y,d2(x,y,p.x,p.y)>4?3:A.sea?4.2:2.1);p.st=d<.1?'guard':'raid';if(!p.go)p.an=A.an}

/* ---------- navios ---------- */
const berth=v=>{for(const b of blds(v))if((b.t==='porto'||b.t==='estaleiro')&&b.p>=1&&!b.ruin)for(let r=1;r<8;r+=.7)for(let a=0;a<18;a++){const i=S.at(b.x+Math.cos(a*.349)*r,b.y+Math.sin(a*.349)*r);if(S.oc[i])return i}return-1};
const shore=(x,y,R=8)=>{for(let r=1;r<R;r+=.6)for(let a=0;a<20;a++){const i=S.at(x+Math.cos(a*.314)*r,y+Math.sin(a*.314)*r);if(S.oc[i])return i}return-1};
const ways=(a,b)=>S.route(a%N,a/N|0,b%N,b/N|0,'w',9000);
// os barcos melhoram um passo de cada vez: o saber diz até onde dá para chegar, e o tempo e as viagens fazem chegar lá
export const NAU=['','barco a remo','barco a vela','barco longo','caravela','galeão','barco a vapor'];
export const fleet=C=>C.nv||1,fleetMax=C=>has(C,'navap')?6:has(C,'carav')?5:has(C,'nav')?3:0;
export const fleetP=C=>Math.min(1,((C.nx||0)+(S.W.year-(C.ny??S.W.year))*(pa(C)==='mar'?.45:.3))/(fleetMax(C)-fleet(C)>2?2:5));
function naval(C,vs){const top=fleetMax(C);if(!top)return;const W=S.W;if(!C.nv){C.nv=1;C.nx=0;C.ny=W.year}if(C.nv>=top)return;const v=vs.find(v=>done(v,'porto')||done(v,'estaleiro'));if(!v){C.ny=Math.max(C.ny,W.year-3);return}if(fleetP(C)<1)return;C.nv++;C.nx=0;C.ny=W.year;
  S.ev('navio',`Os ${C.n} ${['','','colocam vela nos barcos. Agora o vento ajuda.','constroem o primeiro barco longo, com vela e muitos remos.','lançam ao mar a primeira caravela.','constroem o primeiro galeão, com três mastros.','põem uma caldeira num navio de madeira. Ele anda até sem vento.'][C.nv]}`,{c:S.cz(C,C.nv>5?'t_navap':C.nv>3?'t_carav':'t_nav'),civ:C.id,x:v.x,y:v.y,v:v.id,w:2})}
const UM=s=>s.lv===4?'Uma':'Um',reach=C=>[0,42,54,68,95,130,200][fleet(C)]*(pa(C)==='mar'?1.25:1);
function ship(C,v,k,i,path,o){const W=S.W,s={id:W.na=(W.na||0)+1,civ:C.id,vil:v.id,k,x:i%N+.5,y:(i/N|0)+.5,an:0,home:i,path,pi:0,st:'ida',crew:[],y0:W.year,lv:fleet(C),...o};s.px=s.x;s.py=s.y;W.nau.push(s);S.mark('navio');return s}
function board(v,s,n){const F=(S.folk.get(v.id)||[]).filter(p=>!p.gone&&!p.q&&!p.sick&&p.job!=='leader'&&S.W.year-p.b>15&&S.W.year-p.b<44).sort((a,b)=>(b.sp?1:0)-(a.sp?1:0)||b.tr.cor-a.tr.cor);const G=new Set;for(const p of F){if(G.size>=n)break;G.add(p);const q=S.W.ppl.get(p.sp);if(q&&q.vil===v.id&&!q.q&&q.job!=='leader')G.add(q)}for(const p of G){p.q={k:'bordo',n:s.id};p.path=null;p.go=0;p.ca=null;s.crew.push(p.id)}return s.crew.length}
// procura primeiro terra livre; se não houver, gente desconhecida; se não, um passeio longo
export function sail(C,c,mode=''){const W=S.W;if(!has(C,'nav')||W.nau.length>=16)return null;for(const v of towns(C).filter(v=>v.pop>11).sort((a,b)=>b.pop-a.pop)){const i=berth(v);if(i<0)continue;const R=reach(C),mine=new Set(towns(C).map(q=>regAt(q.x,q.y)));let best=null,bs=-1e9;
    if(mode!=='povo'&&W.vil.size<44&&v.pop>14)for(let k=0;k<90;k++){const x=rr(6,N-7)|0,y=rr(6,N-7)|0,d=Math.sqrt(d2(x,y,v.x,v.y)),g=regAt(x,y);if(d>R||d<12||!g||S.regN[g]<26||g===regAt(v.x,v.y)&&d<34)continue;if([...W.vil.values()].some(q=>d2(q.x,q.y,x,y)<130))continue;const sc=S.siteScore(x,y,26);if(sc<=8)continue;const s=sc-d*.25+(mine.has(g)?0:45);if(s>bs){const j=shore(x,y);if(j>=0){bs=s;best={k:'coloniza',x,y,j}}}}
    if(!best||mode==='povo'){let bd=R*R;for(const q of W.vil.values()){if(q.civ===C.id||q.camp)continue;const nw=C.rel[q.civ]===undefined;if(!nw&&(mode==='povo'||rnd()<.6||regAt(q.x,q.y)===regAt(v.x,v.y)))continue;const d=d2(q.x,q.y,v.x,v.y)*(nw?.5:1.6);if(d<bd){const j=shore(q.x,q.y,11);if(j>=0){bd=d;best={k:'visita',to:q.id,x:q.x,y:q.y,j}}}}}
    if(!best&&(mode||c&&S.evById(c)?.k==='ato'||rnd()<.25)){for(let k=0;k<60;k++){const j=rnd()*N*N|0;if(S.oc[j]&&d2(j%N,j/N|0,v.x,v.y)<R*R&&d2(j%N,j/N|0,v.x,v.y)>300){best={k:'passeia',x:j%N,y:j/N|0,j};break}}}
    if(!best)continue;let path=null;const m=(()=>{for(let k=0;k<20;k++){const j=S.at((v.x+best.x)/2+rr(-14,14),(v.y+best.y)/2+rr(-14,14));if(S.oc[j])return j}return-1})();if(m>=0){const a=ways(i,m),b=a&&ways(m,best.j);if(b)path=[...a,...b]}path||=ways(i,best.j);if(!path||path.length<4)continue;
    const s=ship(C,v,best.k,i,path,{gx:best.x,gy:best.y,to:best.to||0,c});const n=board(v,s,best.k==='coloniza'?[0,6,8,9,9,10,12][s.lv]:s.lv<2?2:4);if(!n){W.nau.pop();continue}const f=Math.min(v.st.f*.3,n*2.5);v.st.f-=f;s.f=f;s.w=Math.min(v.st.w*.4,8);v.st.w-=s.w;
    s.e=S.ev('navio',`${UM(s)} ${NAU[s.lv]} dos ${C.n} deixa ${v.n} com ${n} ${n===1?'pessoa':'pessoas'}${mode==='povo'?' atrás de outros povos':' para ver o que há além do mar'}.`,{c,civ:C.id,x:s.x,y:s.y,v:v.id,w:best.k==='coloniza'||c&&S.evById(c)?.r?2:1});C.sy=W.year;return s}C.sy=W.year-1;return null}
function trade(C,v){const W=S.W,i=berth(v);if(i<0)return;const o=[...W.vil.values()].filter(q=>q!==v&&!q.camp&&(q.civ===C.id?d2(q.x,q.y,v.x,v.y)>250:(C.rel[q.civ]??-1)>0&&!C.war[q.civ])&&d2(q.x,q.y,v.x,v.y)<reach(C)**2&&got(q,'porto'));if(!o.length)return;const q=o[rnd()*o.length|0],j=berth(q);if(j<0)return;const path=ways(i,j);if(path&&path.length>5)ship(C,v,'comercio',i,path,{to:q.id})}
function freeCrew(s,x,y,f){for(const i of s.crew){const p=S.W.ppl.get(i);if(!p||p.gone||p.q?.k!=='bordo')continue;p.x=p.px=clamp(x+rr(-.6,.6),2,N-3);p.y=p.py=clamp(y+rr(-.6,.6),2,N-3);p.q=null;p.st='idle';p.tm=.2;p.go=0;f?.(p)}}
const beach=(x,y,gx,gy)=>{let b=null,s=1e9;for(let r=0;r<6;r+=.6)for(let a=0;a<16;a++){const X=x+Math.cos(a*.393)*r,Y=y+Math.sin(a*.393)*r;if(X<2||Y<2||X>N-3||Y>N-3||H(X,Y)<.05)continue;const d=d2(X,Y,x,y)+d2(X,Y,gx,gy)*.1;if(d<s){s=d;b=[X,Y]}}return b||[gx,gy]};
const back=s=>{s.st='volta';s.path=[...s.path].reverse();s.pi=0;s.path.push(s.home)};
function arrive(s,C){const W=S.W;
  if(s.k==='coloniza'){const ok=![...W.vil.values()].some(q=>d2(q.x,q.y,s.gx,s.gy)<100)&&H(s.gx,s.gy)>.1,b=beach(s.x,s.y,s.gx,s.gy),live=s.crew.filter(i=>W.ppl.has(i));if(ok&&live.length>3){const isl=regAt(s.gx,s.gy),own=towns(C).some(v=>regAt(v.x,v.y)===isl);const e=S.ev('navio',`Os ${C.n} desembarcam em ${own?'uma nova costa':S.regN[isl]<900?'uma ilha que ninguém conhecia':'uma terra que ninguém deles conhecia'}.`,{c:s.e,civ:C.id,x:b[0],y:b[1],w:2});S.mark('sea');const V=S.newVillage(C.id,s.gx+.5,s.gy+.5,e,1);V.over=1;S.tag(V,'orig',e);V.st.f=(s.f||0)+6;V.st.w=(s.w||0)+6;freeCrew(s,b[0],b[1],p=>{p.vil=V.id;p.q={k:'found',end:W.year+4,bad:0};S.mem(p,'Cruzou o mar para fundar '+V.n+'.')});s.crew=[];S.quick()}back(s);return}
  if(s.k==='visita'){const v=W.vil.get(s.to),O=v&&W.civ.get(v.civ);if(O&&O!==C){if(C.rel[O.id]===undefined)S.contact(C,O,s.e,s);else C.rel[O.id]=O.rel[C.id]=clamp(C.rel[O.id]+.12,-1,1);for(const t in O.tech)if(!has(C,t)&&T[t].all.every(r=>has(C,r))){S.learn(C,t,s.e,`O navio dos ${C.n} trouxe de ${v.n} um saber: ${T[t].n}.`);break}}back(s);return}
  if(s.k==='comercio'){const v=W.vil.get(s.to),h=W.vil.get(s.vil);if(v&&h){v.st.f+=6;h.st.f+=2;v.st.w=Math.min(70,v.st.w+3);const O=W.civ.get(v.civ);if(O!==C){C.rel[O.id]=O.rel[C.id]=clamp((C.rel[O.id]||0)+.05,-1,1);C.know+=1.5;O.know+=1.5}if((v.sick||h.sick)&&rnd()<.4){const p=(S.folk.get(v.id)||[])[0];if(p)S.infect(p,s.e||0)}}back(s);return}
  if(rnd()<.6)S.ev('explora',`Navegantes dos ${C.n} só viram água e baleias. Voltam felizes.`,{c:s.e,civ:C.id,x:s.x,y:s.y});C.know+=4;back(s)}
function stepShip(s){const W=S.W,C=W.civ.get(s.civ);s.px=s.x;s.py=s.y;if(!C){W.nau=W.nau.filter(q=>q!==s);return}let sp=[0,2.2,2.7,3.3,4.2,4.9,6][s.lv]*(pa(C)==='mar'?1.15:1)*DT;
  while(sp>0&&s.pi<s.path.length){const q=s.path[s.pi],x=q%N+.5,y=(q/N|0)+.5,dx=x-s.x,dy=y-s.y,d=Math.hypot(dx,dy);if(d>.02){const a=Math.atan2(dx,dy);s.an+=Math.atan2(Math.sin(a-s.an),Math.cos(a-s.an))*.1}if(d<=sp){s.x=x;s.y=y;sp-=d;s.pi++}else{s.x+=dx/d*sp;s.y+=dy/d*sp;sp=0}}
  const storm=S.raining(s.x,s.y);if(rnd()<(storm?.0011:.00006)*[0,3.2,2.8,2.4,2,1.5,1][s.lv]&&s.k!=='comercio'){const e=S.ev('navio',`${UM(s)} ${NAU[s.lv]} dos ${C.n} afundou${storm?' na tempestade':''}.`,{c:storm?.c||s.e||0,civ:C.id,x:s.x,y:s.y,w:2});for(const i of s.crew){const p=W.ppl.get(i);if(p)S.die(p,'no mar',e)}W.nau=W.nau.filter(q=>q!==s);return}
  if(s.pi<s.path.length)return;if(s.st==='ida'){arrive(s,C);return}
  C.nx=(C.nx||0)+1;let h=W.vil.get(s.vil);if(!h||h.civ!==s.civ)h=towns(C)[0];if(h){const b=beach(s.x,s.y,h.x,h.y);freeCrew(s,b[0],b[1],p=>{p.vil=h.id;S.mem(p,'Voltou do mar cheio de histórias.')});if(s.crew.length)C.know+=5}else freeCrew(s,s.gx,s.gy);W.nau=W.nau.filter(q=>q!==s)}

/* ---------- ordens suas ---------- */
export const ORD={atacar:'Atacar',paz:'Fazer as pazes',aliar:'Aliar-se',povo:'Procurar outro povo',mar:'Explorar o mar',fundar:'Fundar uma aldeia',obra:'Construir',motor:'Inventar o motor'};
export const needs=(C,o,t,a)=>{const L=o==='obra'?(t==='muralha'?['ceram']:TR[t]||[]):o==='mar'?['nav']:o==='motor'?['mat','ferro']:o==='atacar'?(()=>{const O=S.W.civ.get(a);return O&&!towns(O).some(q=>towns(C).some(v=>regAt(v.x,v.y)===regAt(q.x,q.y)))?['nav']:[]})():o==='povo'?(()=>[...S.W.civ.values()].some(O=>O!==C&&!O.end&&C.rel[O.id]===undefined&&towns(O).some(q=>towns(C).some(v=>regAt(v.x,v.y)===regAt(q.x,q.y))))?[]:['nav'])():[];return L.filter(k=>!has(C,k))};
function obey(C,o,vs){const W=S.W,O=o.a&&W.civ.get(o.a);if(o.a&&(!O||O.end))return 1;const nd=needs(C,o.o,o.t,o.a);if(nd.length){C.alvo=nd[0];o.st='aprendendo '+nd.map(k=>T[k].n).join(' e ');return W.year-o.y>60}
  switch(o.o){
    case'atacar':{if(C.al)delete C.al[O.id];if(O.al)delete O.al[C.id];if(C.rel[O.id]===undefined)S.contact(C,O,o.c,vs[0]);S.declare(C,O,o.c,'por ordem sua');const A=muster(C,O,o.c,.68);o.st='reunindo soldados';return!!A||W.year-o.y>6}
    case'paz':if(C.war[O.id])S.peace(C,O,o.c,'porque você pediu');else{C.rel[O.id]=O.rel[C.id]=clamp((C.rel[O.id]||0)+.3,-1,1);S.ev('paz',`Os ${C.n} mandam presentes aos ${O.n}.`,{c:o.c,civ:C.id,x:vs[0]?.x,y:vs[0]?.y,w:2})}return 1;
    case'aliar':if(C.rel[O.id]===undefined)S.contact(C,O,o.c,vs[0]);if(C.war[O.id])S.peace(C,O,o.c,'porque você pediu');(C.al||={})[O.id]=W.year;(O.al||={})[C.id]=W.year;C.rel[O.id]=O.rel[C.id]=.8;S.mark('alianca');S.ev('alianca',`Os ${C.n} e os ${O.n} agora são aliados.`,{c:o.c,civ:C.id,x:vs[0]?.x,y:vs[0]?.y,w:3});return 1;
    case'fundar':{for(const v of[...vs].sort((a,b)=>b.pop-a.pop)){const s=S.findSite(v,C,60);if(s&&S.settle(v,s[0],s[1],o.c,10))return 1}o.st='procurando um bom lugar';return W.year-o.y>8}
    case'povo':{let v=null,t=null,b=1e9;for(const q of W.vil.values()){if(q.civ===C.id||q.camp||C.rel[q.civ]!==undefined)continue;for(const z of vs)if(regAt(z.x,z.y)===regAt(q.x,q.y)){const d=d2(z.x,z.y,q.x,q.y);if(d<b){b=d;v=z;t=q}}}
      if(t){const L=(S.folk.get(v.id)||[]).filter(p=>!p.gone&&!p.q&&W.year-p.b>15&&W.year-p.b<50).sort((a,b)=>b.tr.cur-a.tr.cur).slice(0,4);if(!L.length)return 0;for(const p of L){p.q={k:'explore',x:t.x,y:t.y,c:o.c,end:W.year+7,bad:0};p.path=null;p.go=0;p.tm=.1;S.mem(p,'Partiu à procura de outros povos.')}S.ev('explora',`${L[0].n} e mais ${L.length-1} saem de ${v.n} à procura de outros povos.`,{c:o.c,civ:C.id,x:v.x,y:v.y,p:L[0].id,w:2});return 1}}
    case'mar':{if(!vs.some(v=>done(v,'porto')||done(v,'estaleiro'))){const v=vs.filter(coast).sort((a,b)=>b.pop-a.pop)[0];if(!v){S.ev('explora',`Os ${C.n} não têm nenhuma aldeia perto do mar.`,{c:o.c,civ:C.id});return 1}want(v,'porto',o.c,15);o.st='construindo um porto em '+v.n;return W.year-o.y>25}o.st='preparando o navio';return!!sail(C,o.c,o.o==='povo'?'povo':'')||W.year-o.y>12}
    case'obra':{if(o.t==='ponte'){const l=[...vs].sort((a,b)=>b.pop-a.pop);if(!l.some(v=>Pt.ergue(C,v,o.c,1)))S.ev('obra',`Os ${C.n} procuraram, mas não há rio nem braço de mar que precise de ponte.`,{c:o.c,civ:C.id,x:vs[0].x,y:vs[0].y,w:2});return 1}const sea=o.t==='porto'||o.t==='estaleiro',there=v=>got(v,o.t)||o.t==='muralha'&&v.mu,nm=o.t==='muralha'?'muralha':S.BT[o.t].n.toLowerCase();let v=o.v&&W.vil.get(o.v);if(!v||v.civ!==C.id){v=null;o.go=0}
      if(o.go&&there(v))return 1;if(!v){const l=vs.filter(q=>!there(q)&&(!sea||coast(q))).sort((a,b)=>b.pop-a.pop),k=capital(C);v=l.includes(k)?k:l[0];if(!v){S.ev('obra',sea&&!vs.some(coast)?`Os ${C.n} não têm nenhuma aldeia perto do mar.`:`Todas as aldeias dos ${C.n} que podiam já têm: ${nm}.`,{c:o.c,civ:C.id,x:vs[0].x,y:vs[0].y,w:2});return 1}o.v=v.id}
      const q=v.forced.findIndex(f=>f[0]===o.t);if(q>=0){const f=v.forced.splice(q,1)[0];f[1]=o.c;v.forced.unshift(f)}else{if(o.go&&W.year-o.go>25)return 1;v.forced.unshift([o.t,o.c,W.year+25])}o.go||=W.year;o.st='juntando material em '+v.n;return 0}
    case'motor':{if(has(C,'vapor'))return 1;S.tag(C,'motor',o.c);(C.mot||={p:0,n:0}).b=1;if(!vs.some(v=>got(v,'lab'))){const v=capital(C);if(v)want(v,'lab',o.c,25);o.st='erguendo a casa dos inventores'}else o.st='tentando fazer a máquina girar';return W.year-o.y>60}}
  return 1}
export function orders(C,vs=towns(C)){if(!C.ord?.length||!vs.length)return;C.ord=C.ord.filter(o=>!obey(C,o,vs))}

/* ---------- por povo e por passo ---------- */
export function civStep(C,vs0){const W=S.W,vs=vs0.filter(v=>!v.camp&&v.pop>0);if(!vs.length)return;if(C.alvo&&has(C,C.alvo))C.alvo='';
  if(C.pop>15&&W.year-C.born>3&&W.year-(C.ry??-99)>(C.rumo?9:2))drift(C,vs);
  fear(C,vs);works(C,vs);naval(C,vs);Pt.civ(C,vs);motor(C,vs);orders(C,vs);
  for(const k in C.al||{}){const O=W.civ.get(+k);if(!O||O.end){delete C.al[k];continue}C.rel[k]=O.rel[C.id]=Math.max(C.rel[k]??0,.55);for(const e in O.war)if(+e!==C.id&&!C.war[e]&&!C.al[e]){const E=W.civ.get(+e);if(E&&!E.end&&O.war[e]&&W.year-O.war[e].y<3)S.declare(C,E,O.war[e].e,'para defender os '+O.n)}}
  for(const k in C.war){const O=W.civ.get(+k);if(O&&!O.end&&(C.ax??-9)<W.year-(pa(C)==='guerra'?2:3.5)&&rnd()<.16){let me=0,he=0;for(const p of S.plist){if(p.civ===C.id)me++;else if(p.civ===O.id)he++}if(me*S.force(C)>he*S.force(O)*.55||pa(C)==='guerra')muster(C,O,C.war[k].e,pa(C)==='guerra'?.6:.48)}}
  const mar=pa(C)==='mar',so=!Object.keys(C.rel).length;if(has(C,'nav')&&C.pop>18){if((C.sy??-9)<W.year-(mar?3:so?5:12)&&rnd()<(mar?.12:so?.09:.03)&&!Object.keys(C.war).length)sail(C,mar?S.cz(C,'foco','rumo','t_nav'):S.cz(C,'t_nav'),so&&rnd()<.5?'povo':'');if(rnd()<(mar?.05:.02)&&W.nau.length<12){const v=vs[rnd()*vs.length|0];if(done(v,'porto')||done(v,'estaleiro'))trade(C,v)}}}
export function stepUnits(){const W=S.W;for(const A of[...W.arm])stepArmy(A);for(const s of[...W.nau])stepShip(s)}
