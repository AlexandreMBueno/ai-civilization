// A natureza que muda a vida dos povos: espécies, bichos domados, lugares especiais, relevo e pragas.
import * as S from './sim.js';
import {g} from './text.js';
import {dano} from './ponte.js';
const N=128,NN=N*N,DT=.1,rnd=()=>S.rnd(),rr=(a,b)=>a+rnd()*(b-a),clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,d2=(a,b,c,d)=>(a-c)**2+(b-d)**2;
const alt=(x,y)=>S.W.h[S.at(x,y)]-S.W.sea;
const has=(c,t)=>S.has(c,t);
export const disco=(x,y,r,f)=>{for(let a=-Math.ceil(r);a<=r;a++)for(let b=-Math.ceil(r);b<=r;b++){const X=(x+a)|0,Y=(y+b)|0,d=Math.hypot(X+.5-x,Y+.5-y);if(d<=r&&X>1&&Y>1&&X<N-2&&Y<N-2)f(Y*N+X,d,X,Y)}};
const perto=(x,y,r)=>{let b=null,d=r*r;for(const v of S.W.vil.values()){const q=d2(v.x,v.y,x,y);if(q<d&&!v.camp){d=q;b=v}}return b};

/* ---------- plantas: cada espécie tem um número guardado no mapa W.kd ---------- */
export const PL={pinheiro:1,carvalho:2,palmeira:3,cerejeira:4,bambu:5,macieira:11,uva:12,trigo:13,cogumelo:14,erva:15,flores:16,cacto:17,ouro:20};
export const MAD={1:1.25,2:1.9,3:.8,5:.8};          // quanta madeira cada árvore dá
export const CRESCE={2:.45,4:.7,5:3},ESPALHA={2:.5,4:.35,5:2.6};
export const FRIO={1:-.4,3:.42,5:.3};                // temperatura mínima para nascer sozinha
export function planta(i,k,r,am,c=0){const W=S.W;W.res[i]=r;W.amt[i]=am;W.kd[i]=k;W.kc[i]=c;W.burn[i]=0}
// o que acontece quando alguém colhe; devolve [comida, quanto gasta da planta]
export function colher(p,v,C,i){const W=S.W,k=W.kd[i],c=W.kc[i],w=c?2:1,at=v?{x:v.x,y:v.y,v:v.id,civ:C.id}:{civ:C.id};switch(k){
  case 11:return[2.9,.2];
  case 12:if(v){v.uva=(v.uva||0)+1;if(!C.vin&&v.uva>12&&has(C,'ceram')){C.vin=W.year;S.mark('wine');S.tag(C,'vinho',S.ev('festa',`Uvas esquecidas num pote viraram vinho em ${v.n}. Os ${C.n} fizeram a primeira festa.`,{c,...at,w:2}))}if(C.vin)v.fes=W.year}return[1.9,.3];
  case 13:if(!has(C,'agri')&&has(C,'fogo')&&rnd()<.03){S.learn(C,'agri',c,`Os ${C.n} derrubaram grãos de trigo perto de casa e viram nascer mais. Aprenderam a plantar.`);S.mark('wheat')}return[3.1,.4];
  case 14:{const r=rnd();if(r<.02){p.hp-=.75;if(p.hp<=0){S.die(p,'depois de comer um cogumelo',c);return[0,.3]}S.mem(p,'Comeu um cogumelo errado e quase não voltou.')}
    else if(r<.04){p.faith=1;C.know+=4;S.mem(p,'Comeu um cogumelo e viu o mundo de cima.');if(v&&(v.cog||-99)<W.year-9){v.cog=W.year;S.mark('mushroom');const e=S.ev('voz',`${p.n} comeu um cogumelo, viu o mundo de cima e voltou dizendo que alguém olha por todos.`,{c,...at,p:p.id,w:2});S.tag(C,'fe',e);for(const q of S.folk.get(v.id)||[])q.faith=clamp(q.faith+.12);if(rnd()<.5)v.forced.push(['templo',e,W.year+10])}}return[2.3,.4]}
  case 15:p.hp=1;if(p.sick){p.sick=0;p.imm=W.year+20;S.mem(p,'Um chá de ervas levou a febre embora.')}if(v){if((v.erv||-99)<W.year-8)S.ev('cura',`Em ${v.n}, um chá de ervas virou remédio.`,{c,...at,w});v.erv=W.year}if(!has(C,'ervas')&&has(C,'fogo')&&rnd()<.05)S.learn(C,'ervas',c,`De tanto provar folhas, os ${C.n} descobriram quais delas curam.`);return[.8,.3];
  case 16:return[1.2,.15];case 17:return[1.2,.2]}return[2.4,.34]}
export function ouro(v,C,i){const W=S.W,c=W.kc[i];v.ouro=(v.ouro||0)+1;v.st.f+=.7;C.know+=.15;if(v.ouro===9){S.mark('gold');const e=S.ev('ouro',`${v.n} brilha de tanto ouro. A notícia já chegou aos vizinhos dos ${C.n}.`,{c,x:v.x,y:v.y,v:v.id,civ:C.id,w:3});S.tag(C,'ouro',e);v.forced.push(['monumento',e,W.year+14]);for(const k in C.rel){const O=W.civ.get(+k);if(!O||O.end||C.al?.[k])continue;C.rel[k]=O.rel[C.id]=clamp(C.rel[k]-.22,-1,1);S.tag(O,'ouro',e)}}}

/* ---------- bichos ---------- */
// g: grupo que anda junto · lim: máximo no mundo · nas: chance de cria · doma: se vira amigo do povo
export const BI={
 d:{n:'Cervos',um:'cervo',lim:110,t:'Caça fácil. Come mudas e invade plantações.'},
 w:{n:'Lobos',um:'lobo',lim:30,t:'Caçam cervos e gado. Têm medo de fogo e de cães.'},
 h:{n:'Cavalos',um:'cavalo',lim:80,nas:.034,doma:.05,q:.2,t:'Quem aprende a montar anda mais rápido e luta melhor.'},
 b:{n:'Gado',um:'boi',lim:90,nas:.038,doma:.06,q:.35,carne:9,t:'Leite e carne todos os anos. Rebanho grande demais passa doença para as pessoas.'},
 l:{n:'Lhamas',um:'lhama',lim:70,nas:.036,doma:.06,q:.22,carne:6,t:'A lã protege do inverno, e elas carregam peso sem reclamar.'},
 k:{n:'Cães',um:'cão',lim:60,nas:.02,doma:.12,q:.18,t:'Viram amigos em pouco tempo. Espantam lobos e ajudam na caça.'},
 f:{n:'Raposas',um:'raposa',lim:20,nas:.012,t:'Espantam os cervos das plantações, mas roubam comida das aldeias.'},
 p:{n:'Peixes',um:'cardume',mar:1,lim:46,nas:.026,t:'Pescadores trazem o dobro de comida. Pesca demais acaba com eles.'},
 g:{n:'Baleias',um:'baleia',mar:1,lim:10,nas:.004,t:'Às vezes uma encalha e alimenta uma aldeia inteira. Navios caçam as outras.'},
 t:{n:'Tubarões',um:'tubarão',mar:1,lim:12,nas:.006,t:'Comem peixe e atacam quem pesca ou atravessa a água.'},
 n:{n:'Golfinhos',um:'golfinho',mar:1,lim:22,nas:.012,t:'Salvam quem se afoga e dão aos povos vontade de navegar.'}};
const DOMA={h:'Os $ aprenderam a montar os cavalos que rondavam #.',b:'Os $ cercaram o gado perto de #. Agora têm leite todos os dias.',l:'Os $ ganharam a confiança das lhamas perto de #.',k:'Um cão dormiu na porta de uma casa em # e ficou. Os $ têm um novo amigo.'};
export const PRESA={d:1,b:1,l:1,h:1};
let cont={};export const conta=()=>{cont={};for(const a of S.W.an)cont[a.k]=(cont[a.k]||0)+1;return cont};
const vaga=(a,q)=>{const v=a.v&&S.W.vil.get(a.v);if(a.v&&!v)a.v=0;if(v){const t=rnd()*6.283,r=(v.mu?v.mu.r+1.5:4.5)+rnd()*3.5;a.tx=clamp(v.x+Math.cos(t)*r,2,N-3);a.ty=clamp(v.y+Math.sin(t)*r,2,N-3);return}
  a.hx??=a.x;a.hy??=a.y;a.hx=clamp(a.hx+rr(-1,1),4,N-5);a.hy=clamp(a.hy+rr(-1,1),4,N-5);a.tx=clamp(a.x+rr(-q,q)+(a.hx-a.x)*.35,2,N-3);a.ty=clamp(a.y+rr(-q,q)+(a.hy-a.y)*.35,2,N-3)};
// decisão de um bicho de terra que não é cervo nem lobo
export function terra(a){const W=S.W,B=BI[a.k],n=cont[a.k]||0;a.tm+=rnd()*2;
  if(a.k!=='k')for(const q of W.an)if(q.k==='w'&&d2(q.x,q.y,a.x,a.y)<18){a.tx=clamp(a.x*2-q.x+rr(-1,1),2,N-3);a.ty=clamp(a.y*2-q.y+rr(-1,1),2,N-3);a.run=1;a.tm=.8;return}
  if(a.k==='k'){let w=null;for(const q of W.an)if(q.k==='w'&&q.hp>0&&d2(q.x,q.y,a.x,a.y)<70){w=q;break}if(w&&(a.v||rnd()<.4)){a.tx=w.x;a.ty=w.y;a.run=1;a.tm=.5;if(d2(w.x,w.y,a.x,a.y)<2){if(rnd()<.5)w.hp=0;else if(rnd()<.4)a.hp=0}return}}
  if(a.k==='f'){for(const q of W.an)if(q.k==='d'&&d2(q.x,q.y,a.x,a.y)<9){q.tx=clamp(q.x*2-a.x,2,N-3);q.ty=clamp(q.y*2-a.y,2,N-3);q.run=1;q.tm=1}if(rnd()<.2){const v=perto(a.x,a.y,22);if(v){a.tx=v.x+rr(-4,4);a.ty=v.y+rr(-4,4);if(d2(v.x,v.y,a.x,a.y)<30&&v.st.f>3)v.st.f-=1.2;return}}}
  vaga(a,a.k==='h'?9:5);
  const lim=a.v?Math.max(2,(W.vil.get(a.v)?.pop||0)*B.q):1e9;if(n>1&&n<B.lim&&rnd()<B.nas*(1-n/B.lim)*(a.v?1.6:1)&&(!a.v||(W.vil.get(a.v)?.bi?.[a.k]||0)<lim)){const q=S.addAnimal(a.k,a.x,a.y,a.c);if(q){q.v=a.v||0;q.hx=a.hx;q.hy=a.hy;cont[a.k]=n+1}}}
// mar: peixes, baleias, tubarões e golfinhos
const fundo=(x,y)=>x>2&&y>2&&x<N-3&&y<N-3&&alt(x,y)<-.5;
export function mar(a){const W=S.W,B=BI[a.k],n=cont[a.k]||0;a.px=a.x;a.py=a.y;if(alt(a.x,a.y)>-.36){a.hp-=DT*.25;const q=agua(a.x,a.y,5);if(q){a.x=q[0];a.y=q[1]}}
  const dx=a.tx-a.x,dy=a.ty-a.y,D=Math.hypot(dx,dy),sp=({p:.6,g:.55,t:1.3,n:1.9}[a.k])*(a.run?1.8:1)*DT;if(D>sp){const X=a.x+dx/D*sp,Y=a.y+dy/D*sp;if(alt(X,Y)<-.42){a.x=X;a.y=Y;a.an=Math.atan2(dx,dy)}else{a.tx=a.x;a.ty=a.y;a.tm=Math.min(a.tm,.3)}}
  a.tm-=DT;if(a.tm>0)return;a.tm=1.4+rnd()*3;a.run=0;for(let k=0;k<8;k++){const t=a.an+rr(-1.3,1.3)*(1+k*.4),r=rr(2,a.k==='p'?5:11),x=a.x+Math.sin(t)*r,y=a.y+Math.cos(t)*r;if(fundo(x,y)){a.tx=x;a.ty=y;break}}
  if(a.hp<1)a.hp=Math.min(1,a.hp+.05);if(n>1&&n<B.lim&&rnd()<B.nas*(1-n/B.lim)*(a.k==='t'?(a.hun<.6?1:0):1)){S.addAnimal(a.k,a.x,a.y,a.c);cont[a.k]=n+1}
  if(a.k==='t'){a.hun+=.03;if(a.hun>.4)for(const q of W.an)if((q.k==='p'||q.k==='n'&&rnd()<.05)&&d2(q.x,q.y,a.x,a.y)<60){a.tx=q.x;a.ty=q.y;a.run=1;a.tm=.6;if(d2(q.x,q.y,a.x,a.y)<2){q.hp-=.45;a.hun=0}break}if(a.hun>5)a.hp=0;
    if(rnd()<.3){let v=null;S.near(a.x,a.y,2.6,p=>{if((p.st==='fish'||alt(p.x,p.y)<-.4)&&!(p.bless>W.year)&&p.q?.k!=='bordo'){v=p;return false}});if(v){v.hp-=.5+rnd()*.6;v.hurt=W.tick;if(v.hp<=0){const o=W.vil.get(v.vil);S.die(v,'por um tubarão',a.c||0);a.hun=0;if(o&&(o.tub||-99)<W.year-6){o.tub=W.year;S.tag(o,'perda',S.ev('fauna',`Um tubarão atacou gente de ${o.n}. Ninguém quer entrar na água.`,{c:a.c||0,x:v.x,y:v.y,v:o.id,civ:o.civ,w:a.c?2:1}))}}else S.mem(v,'Escapou de um tubarão.')}}}
  if(a.k==='g'){const s=W.nau.find(s=>d2(s.x,s.y,a.x,a.y)<9);if(s&&rnd()<.22){const C=W.civ.get(s.civ),v=W.vil.get(s.vil);if(C&&v){a.hp=0;v.st.f+=30;C.know+=2;const e=S.ev('fauna',`Um navio dos ${C.n} caçou uma baleia e levou a carne para ${v.n}.`,{c:a.c||0,x:a.x,y:a.y,civ:C.id,w:a.c?2:1});if(n<=1){S.mark('nowhale');S.ev('fauna','A última baleia morreu. O mar ficou em silêncio.',{c:e,x:a.x,y:a.y,w:3})}return}}
    if(rnd()<.004){const v=perto(a.x,a.y,18);if(v){a.hp=0;v.st.f+=36;v.fam=0;S.mark('whale');S.tag(v,'fartura',S.ev('fauna',`Uma baleia encalhou perto de ${v.n}. Há comida para uma estação inteira.`,{c:a.c||0,x:a.x,y:a.y,v:v.id,civ:v.civ,w:2}))}}}
  if(a.k==='n'&&rnd()<.03){const v=perto(a.x,a.y,14),C=v&&W.civ.get(v.civ);if(C&&!C.gol){C.gol=W.year;C.cult.sea=clamp(C.cult.sea+.25);C.know+=6;S.tag(C,'mar',S.ev('fauna',`As crianças de ${v.n} brincam com golfinhos. Os ${C.n} querem ir atrás deles.`,{c:a.c||0,x:a.x,y:a.y,v:v.id,civ:C.id,w:a.c?2:1}))}}}
export const agua=(x,y,r)=>{for(let q=0;q<=r;q+=.7)for(let k=0;k<(q?16:1);k++){const X=x+Math.cos(k*.393)*q,Y=y+Math.sin(k*.393)*q;if(X>2&&Y>2&&X<N-3&&Y<N-3&&alt(X,Y)<-.55)return[X,Y]}return null};
export const seco=(x,y,r)=>{for(let q=0;q<=r;q+=.7)for(let k=0;k<(q?16:1);k++){const X=x+Math.cos(k*.393)*q,Y=y+Math.sin(k*.393)*q;if(X>3&&Y>3&&X<N-4&&Y<N-4&&alt(X,Y)>.1&&S.W.h[S.at(X,Y)]<4.6)return[X,Y]}return null};
export const golfinho=p=>{for(const a of S.W.an)if(a.k==='n'&&d2(a.x,a.y,p.x,p.y)<60)return a;return null};
// some o último: o mundo repara
export function sumiu(antes){for(const k in antes)if(antes[k]&&!cont[k]&&BI[k]&&k!=='d'&&k!=='w'&&k!=='g')S.ev('fauna',k==='p'?'A pesca foi demais. Não há mais peixes no mar.':`Não há mais ${BI[k].n.toLowerCase()} no mundo.`,{w:2,c:S.cz(S.W,'bi_'+k)})}
export function mover(a){a.v&&!S.W.vil.has(a.v)&&(a.v=0)}

/* ---------- o que os bichos e as plantas mudam numa aldeia ---------- */
export function aldeia(v,C,F){const W=S.W,pop=F.length,at={x:v.x,y:v.y,v:v.id,civ:C.id},b=v.bi={h:0,b:0,l:0,k:0};v.px=0;
  for(const a of W.an){const B=BI[a.k];if(a.v===v.id){b[a.k]++;continue}if(a.k==='p'){if(d2(a.x,a.y,v.x,v.y)<420)v.px++;continue}
    if(B.doma&&!a.v&&pop>5&&d2(a.x,a.y,v.x,v.y)<130&&rnd()<B.doma*(has(C,'agri')||a.k==='k'?1:.35)&&b[a.k]<Math.max(3,pop*B.q)){a.v=v.id;b[a.k]++;C.dm||={};if(!C.dm[a.k]){C.dm[a.k]=W.year;S.mark('tame');const e=S.ev('bicho',DOMA[a.k].replace('$',C.n).replace('#',v.n),{c:a.c||0,...at,w:2});S.tag(C,'dm_'+a.k,e);S.tag(v,'fartura',e);C.know+=3}}}
  v.st.f+=b.b*.11+b.l*.03;if(b.h>2)C.cv=W.year;
  if(v.fam&&b.b+b.l>2&&v.st.f<pop*.3){const a=W.an.find(a=>a.v===v.id&&BI[a.k].carne);if(a){a.hp=0;v.st.f+=BI[a.k].carne}}
  if(b.b>5&&!has(C,'sanea')&&rnd()<.0011){const p=F[rnd()*F.length|0];if(p&&!p.sick){const c=S.cz(C,'dm_b')||W.an.find(a=>a.v===v.id&&a.k==='b')?.c||0,e=S.ev('peste',`Uma febre passou do gado para as pessoas em ${v.n}.`,{c,...at,w:2});S.tag(C,'peste',e);S.tag(v,'perda',e);for(let k=0;k<4;k++){const q=F[rnd()*F.length|0];if(q)S.infect(q,e)}}}
  // beleza: flores e cerejeiras por perto
  const bl=v.bel||0;if(bl>13&&!v.be1){v.be1=1;S.ev('vida',`${v.n} virou lugar de namorar debaixo das flores.`,{c:v.belc||0,...at,w:v.belc?2:1});S.tag(v,'nasc',W.eid)}
  v.bom=Math.min(.15,bl*.007)+((v.fes||-9)>W.year-1.5?.1:0)+((v.ter||-9)>W.year-1.5?.1:0)}

/* ---------- lugares especiais ---------- */
export const LUG={caverna:{n:'Caverna',t:'Os curiosos entram. Uns voltam com metal ou ideias, outros não voltam. No frio, serve de abrigo.'},termas:{n:'Águas quentes',t:'Quem está doente se cura aqui, e a aldeia mais próxima vive melhor.'},ancia:{n:'Árvore sagrada',t:'Os povos rezam em volta dela. Dois povos podem ficar amigos por causa dela, ou brigar por ela.'},dorme:{n:'Vulcão adormecido',t:'Terra fértil em volta. Um dia ele acorda, e avisa antes com fumaça.'}};
export function lugar(k,x,y,c=0){const W=S.W,m={id:W.lid=(W.lid||0)+1,k,x,y,c,y0:W.year,log:[],n:0,rot:0};let b=-1e9;for(let a=0;a<16;a++){const X=x+Math.sin(a*.393)*2.4,Y=y+Math.cos(a*.393)*2.4,s=alt(x,y)-alt(X,Y)-(alt(X,Y)<0?2:0);if(s>b){b=s;m.rot=a*.393}}W.lm.push(m);const r=k==='ancia'?2.2:k==='dorme'?0:1.6;if(r)disco(x,y,r,i=>{W.res[i]=0;W.amt[i]=0});return m}
export const livre=(x,y,r)=>{for(const m of S.W.lm)if(m.k!=='dorme'&&d2(m.x,m.y,x,y)<(r+(m.k==='ancia'?1.3:1.1))**2)return false;return true};
// lugar sem casa em cima, o mais perto possível de onde se pediu
export const vago=(x,y,R=9)=>{for(let q=0;q<=R;q+=.8)for(let k=0;k<(q?14:1);k++){const X=x+Math.cos(k*.449)*q,Y=y+Math.sin(k*.449)*q;if(X<4||Y<4||X>N-5||Y>N-5||alt(X,Y)<.12||S.W.h[S.at(X,Y)]>4.4||!livre(X,Y,1.4))continue;let ok=true;disco(X,Y,2,i=>{if(S.W.bt[i])ok=false});if(ok)return[X,Y]}return null};
const nota=(m,t)=>{m.log.push([S.W.year,t]);if(m.log.length>9)m.log.splice(1,1)};
const curioso=v=>{let b=null,s=-1;for(const p of S.folk.get(v.id)||[]){const a=S.W.year-p.b;if(p.gone||p.q||p.job==='leader'||a<13||a>50)continue;const q=p.tr.cur+rnd()*.6;if(q>s){s=q;b=p}}return b};
function caverna(m){const W=S.W,v=perto(m.x,m.y,17);if(!v||S.reg[S.at(v.x,v.y)]!==S.reg[S.at(m.x,m.y)])return;v.cav=W.year;if(v.pop<6||rnd()>.012/(1+m.n*.12))return;const C=W.civ.get(v.civ),p=curioso(v);if(!p)return;m.n++;const o={c:m.c,x:m.x,y:m.y,v:v.id,civ:C.id,p:p.id,w:m.c?2:1},r=rnd();S.mark('cave');
  if(r<.24&&!m.pin){m.pin=1;C.know+=8;const e=S.ev('caverna',`${p.n}, de ${v.n}, pintou mãos e bichos na parede da caverna.`,{...o,w:2});S.tag(C,'ideia',e);S.mem(p,'Pintou a parede de uma caverna.');nota(m,`${p.n} deixou pinturas na parede.`)}
  else if(r<.5){v.st.m+=14;v.st.s+=12;S.ev('caverna',`${p.n} voltou da caverna com as mãos cheias de metal.`,o);S.tag(v,'fartura',W.eid);nota(m,`${p.n} achou um veio de metal.`)}
  else if(r<.66){nota(m,`${p.n} entrou e nunca mais saiu.`);S.ev('caverna',g(p,`${p.n} entrou na caverna perto de ${v.n} e nunca mais foi vist@.`),o);S.die(p,'perdid@ numa caverna',m.c||0)}
  else if(r<.78){const e=S.ev('caverna',`${p.n} voltou da caverna com uma febre estranha.`,o);S.infect(p,e);S.tag(C,'peste',e);nota(m,`${p.n} trouxe uma doença de lá.`)}
  else if(r<.9){const l=S.nextTechs(C);if(l.length){const t=l[rnd()*l.length|0];S.learn(C,t.id,m.c,`${p.n} achou desenhos muito antigos no fundo da caverna. Os ${C.n} aprenderam: ${t.n}.`);nota(m,`Desenhos antigos ensinaram ${t.n} aos ${C.n}.`)}}
  else{p.faith=1;C.love=clamp(C.love+.06);S.ev('caverna',`${p.n} jura que ouviu a sua voz no eco da caverna.`,o);S.tag(C,'fe',W.eid);S.mem(p,'Ouviu uma voz no eco da caverna.');nota(m,`${p.n} ouviu uma voz no eco.`)}}
function termas(m){const W=S.W,v=perto(m.x,m.y,16);S.near(m.x,m.y,3,p=>{p.hp=1;if(p.sick)p.sick=.001});if(!v)return;v.ter=W.year;if(!m.v){m.v=v.id;S.mark('spring');S.tag(v,'fartura',S.ev('termas',`${v.n} descobriu as águas quentes. Os velhos dizem que as dores somem.`,{c:m.c,x:m.x,y:m.y,v:v.id,civ:v.civ,w:2}));nota(m,`${v.n} começou a usar as águas.`)}
  for(const p of S.folk.get(v.id)||[])if(p.sick&&rnd()<.1){p.sick=0;p.imm=W.year+20;p.hp=1;m.n++;S.mem(p,'Curou-se nas águas quentes.');if(m.n===5)nota(m,'Já curou cinco pessoas.')}}
function ancia(m){const W=S.W,i=S.at(m.x,m.y);if(W.fire[i]>0||W.lava[i]>0||W.h[i]-W.sea<-.1){W.lm=W.lm.filter(q=>q!==m);const c=W.fc[i]||W.landc?.[0]||0,e=S.ev('sagrada','A árvore sagrada caiu. Os povos em volta choram como se fosse alguém da família.',{c,x:m.x,y:m.y,w:3});S.mark('treefall');W.fx=(W.fx||[]);for(const id of new Set([...W.vil.values()].filter(v=>d2(v.x,v.y,m.x,m.y)<700).map(v=>v.civ))){const C=W.civ.get(id);C.fear=clamp(C.fear+.3);C.love=clamp(C.love-.2);S.tag(C,'fe',e)}for(const v of W.vil.values())if(d2(v.x,v.y,m.x,m.y)<700)S.tag(v,'perda',e);disco(m.x,m.y,6,j=>{W.fert[j]=1;if(!W.res[j]&&!W.bt[j]&&W.h[j]>W.sea+.1&&rnd()<.3)planta(j,0,1,.3,c)});return}
  const cs=new Map;for(const v of W.vil.values())if(!v.camp&&d2(v.x,v.y,m.x,m.y)<700){if(!cs.has(v.civ))cs.set(v.civ,v);for(const p of S.folk.get(v.id)||[])if(rnd()<.02)p.faith=clamp(p.faith+.06)}
  for(const[id,v]of cs){const C=W.civ.get(id);C.love=clamp(C.love+.0016);C.arv||={};if(!C.arv[m.id]){C.arv[m.id]=1;S.mark('sacred');const e=S.ev('sagrada',`Os ${C.n} acham que a árvore gigante perto de ${v.n} é você.`,{c:m.c,x:m.x,y:m.y,v:v.id,civ:id,w:2});S.tag(C,'fe',e);C.seen=1;C.ath=0;v.forced.push(['templo',e,W.year+14]);nota(m,`Os ${C.n} começaram a rezar aqui.`)}}
  if(cs.size>1&&(m.t||-99)<W.year-7&&rnd()<.03){m.t=W.year;const[A,B]=[...cs.keys()].map(k=>W.civ.get(k));if(A.rel[B.id]===undefined)S.contact(A,B,m.c,{x:m.x,y:m.y});const wr=A.cult.war+B.cult.war+rnd()*.7-(A.love+B.love)*.5>1.25,q=wr?-.35:.3;A.rel[B.id]=B.rel[A.id]=clamp((A.rel[B.id]||0)+q,-1,1);const e=S.ev('sagrada',wr?`Os ${A.n} e os ${B.n} brigam para decidir de quem é a árvore sagrada.`:`Os ${A.n} e os ${B.n} rezam juntos debaixo da árvore sagrada.`,{c:m.c,x:m.x,y:m.y,civ:A.id,w:2});if(wr){S.tag(A,'fe',e);A.rc[B.id]=B.rc[A.id]=[e,W.year]}nota(m,wr?`${A.n} e ${B.n} brigaram por ela.`:`${A.n} e ${B.n} rezaram juntos.`)}}
function dorme(m){const W=S.W,y=W.year;if(!m.s){if(y-(m.u||m.y0)>9&&rnd()<.0024){m.s=y;const v=perto(m.x,m.y,22),e=S.ev('vulcao',`O vulcão adormecido${v?' perto de '+v.n:''} começou a soltar fumaça.`,{c:m.c,x:m.x,y:m.y,w:3});m.e=e;nota(m,'Começou a soltar fumaça.');
      if(v)for(const q of W.vil.values()){if(q.camp||q.pop<9||d2(q.x,q.y,m.x,m.y)>330)continue;const C=W.civ.get(q.civ);if(rnd()<.3+C.fear*.4+(has(C,'escr')?.25:0)){const s=S.findSite(q,C);if(s){const E=S.ev('partida',`Parte de ${q.n} foi embora com medo da fumaça.`,{c:e,x:q.x,y:q.y,v:q.id,civ:C.id,w:2});S.settle(q,s[0],s[1],E,Math.min(14,Math.ceil(q.pop*.45)),false)}}}}return}
  if(y-m.s<1.4||rnd()>.03)return;m.s=0;m.u=y;m.n++;const e=S.ev('vulcao','O vulcão acordou. Pedras e fogo descem a montanha.',{c:m.e||m.c,x:m.x,y:m.y,w:3});S.mark('wakeup');nota(m,'Acordou e cobriu tudo de lava.');(W.fx||=[]).push(['vulcao',m.x,m.y]);erupcao(m.x,m.y,e,0);for(const v of W.vil.values())if(d2(v.x,v.y,m.x,m.y)<480){const C=W.civ.get(v.civ);C.fear=clamp(C.fear+.12);S.tag(C,'fe',e)}}
const PASSO={caverna,termas,ancia,dorme};

/* ---------- o que anda pelo mapa: tornado e gafanhotos ---------- */
function tornado(z){const W=S.W;if(W.tick%8===0)dano(z.x,z.y,.9,z.e);z.a+=rr(-.16,.16);z.x+=Math.cos(z.a)*.19;z.y+=Math.sin(z.a)*.19;if(z.x<4||z.y<4||z.x>N-5||z.y>N-5)z.a+=2;
  for(const b of[...W.bld.values()])if(b.t!=='fogueira'&&!b.ruin&&d2(b.x,b.y,z.x,z.y)<3.4+(S.BT[b.t].r-1)*1.5&&rnd()<(b.t==='roca'?.08:b.lv>2||b.t==='castelo'||b.t==='palacio'?.012:.06)){const v=W.vil.get(b.vil);S.tag(v,'perda',z.e);z.n=(z.n||0)+1;S.tally(z.e,'burn');if(b.t==='roca')b.g=0;else S.rmB(b,true)}
  S.near(z.x,z.y,1.9,p=>{if(p.bless>W.year||p.q?.k==='bordo'||rnd()>.16)return;if(rnd()<.3){S.die(p,'levad@ pelo tornado',z.e);return}
    const a=rnd()*6.283,s=seco(clamp(p.x+Math.cos(a)*rr(8,22),5,N-6),clamp(p.y+Math.sin(a)*rr(8,22),5,N-6),9);if(!s)return;p.x=p.px=s[0];p.y=p.py=s[1];p.path=null;p.go=0;p.tm=1.5;p.st='idle';p.hp=Math.max(.2,p.hp-.35);S.mem(p,'O vento carregou para muito longe de casa.');const o=perto(p.x,p.y,8);
    if(o&&o.civ!==p.civ&&!z.v){z.v=1;const A=S.civOf(p),B=W.civ.get(o.civ);S.mark('blown');const e=S.ev('contato',`O tornado largou ${p.n}, dos ${A.n}, vivo no meio de ${o.n}.`.replace('viv'+'o',p.s?'vivo':'viva'),{c:z.e,p:p.id,x:p.x,y:p.y,civ:A.id,w:2});if(A.rel[B.id]===undefined)S.contact(A,B,e,p);else A.rel[B.id]=B.rel[A.id]=clamp(A.rel[B.id]+.15,-1,1);p.vil=o.id;p.civ=o.civ;if(p.job==='leader'){p.job='none'}}});
  for(const a of W.an)if(!BI[a.k].mar&&d2(a.x,a.y,z.x,z.y)<3&&rnd()<.2){const s=seco(clamp(a.x+rr(-16,16),5,N-6),clamp(a.y+rr(-16,16),5,N-6),8);if(s){a.x=a.px=s[0];a.y=a.py=s[1];a.v=0;a.hx=s[0];a.hy=s[1]}}
  if(W.tick%3===0)disco(z.x,z.y,1.8,i=>{W.fire[i]=Math.min(W.fire[i],.05);if((W.res[i]===1||W.res[i]===2)&&rnd()<.3){W.res[i]=0;W.amt[i]=0}W.wear[i]=Math.min(1,W.wear[i]+.05)});
  if(z.t<=DT&&!z.f){z.f=1;S.ev('ruina',z.n?`O tornado sumiu depois de destruir ${z.n} ${z.n>1?'construções':'construção'}.`:'O tornado girou, girou e se desfez.',{c:z.e,x:z.x,y:z.y,w:2})}}
function praga(z){const W=S.W;if(W.tick%5)return;let b=null,s=1e9;for(const q of W.bld.values())if(q.t==='roca'&&q.g>.12){const d=d2(q.x,q.y,z.x,z.y);if(d<s){s=d;b=q}}if(b&&s<1600){const d=Math.sqrt(s)||1,k=Math.min(d,.75);z.x+=(b.x-z.x)/d*k;z.y+=(b.y-z.y)/d*k}else{z.x=clamp(z.x+rr(-.8,.8),4,N-5);z.y=clamp(z.y+rr(-.8,.8),4,N-5)}
  for(const q of W.bld.values())if(q.t==='roca'&&q.g>0&&d2(q.x,q.y,z.x,z.y)<z.r*z.r*.5){q.g=Math.max(0,q.g-.16);const v=W.vil.get(q.vil);if(v){z.vs||={};if(!z.vs[v.id]){z.vs[v.id]=1;S.tag(v,'fome',S.ev('praga',`Os gafanhotos comeram a colheita de ${v.n}.`,{c:z.e,x:v.x,y:v.y,v:v.id,civ:v.civ,w:2}));S.tag(v,'seca',W.eid)}}}
  disco(z.x,z.y,z.r*.6,i=>{if(W.res[i]===2&&rnd()<.12){W.amt[i]-=.5;if(W.amt[i]<=0)W.res[i]=0}});if(S.raining(z.x,z.y))z.t-=DT*30}
export function passo(){const W=S.W;for(const z of W.zones)z.k==='torn'?tornado(z):z.k==='praga'&&praga(z);if(W.lm.length)for(const m of[...W.lm])if((W.tick+m.id*7)%20===0){if(m.k!=='dorme')disco(m.x,m.y,1.9,i=>{if(W.res[i]===1||W.res[i]===2){W.res[i]=0;W.amt[i]=0}});PASSO[m.k](m)}}

/* ---------- relevo ---------- */
export function relevo(e){const W=S.W;W.landc=[e,W.year];S.rebuild();S.drown(e);for(const b of[...W.bld.values()])if(W.h[S.at(b.x,b.y)]>4.5)S.rmB(b,true);
  const l=W.lm.filter(m=>{const h=alt(m.x,m.y);if(m.k==='ancia'||h>-.1)return true;S.ev('mar',`O mar cobriu: ${LUG[m.k].n.toLowerCase()}.`,{c:e,x:m.x,y:m.y});return false});W.lm=l}
const limpa=i=>{S.W.res[i]=0;S.W.amt[i]=0};
export function lago(x,y,e){const W=S.W,R=6.4;disco(x,y,R,(i,d)=>{const r=3.7+Math.sin(Math.atan2((i/N|0)+.5-y,i%N+.5-x)*3+x)*.45,t=d<r?-.42-.95*(1-(d/r)**2):-.4+(d-r)*.5;if(W.h[i]-W.sea>t){W.h[i]=W.sea+t}if(t<0)limpa(i);W.wet[i]=Math.max(W.wet[i],.75);W.fert[i]=Math.max(W.fert[i],.9);W.tp[i]*=.3;W.burn[i]=0;W.wear[i]*=.3});relevo(e);for(let k=0;k<3;k++)S.addAnimal('p',x+rr(-1,1),y+rr(-1,1),e)}
// do ponto escolhido até o mar, pelo caminho mais baixo
export function rio(x,y,e){const W=S.W,s=S.at(x,y),D=new Float32Array(NN).fill(1e9),F=new Int32Array(NN).fill(-1),bk=[];const pu=(i,d)=>(bk[d*2|0]||=[]).push(i);D[s]=0;pu(s,0);let f=-1;const ru=i=>{const q=Math.sin(i*12.9898+W.seed%97)*43758.5;return q-Math.floor(q)};
  for(let c=0;c<bk.length&&f<0;c++)for(let q=0;q<(bk[c]?.length||0);q++){const i=bk[c][q];if((D[i]*2|0)!==c)continue;if(W.h[i]-W.sea<-.5&&(S.oc[i]||D[i]>14)){f=i;break}const X=i%N,Y=i/N|0;for(let k=0;k<8;k++){const a=X+[1,-1,0,0,1,1,-1,-1][k],b=Y+[0,0,1,-1,1,-1,1,-1][k];if(a<1||b<1||a>N-2||b>N-2)continue;const j=b*N+a,d=D[i]+(.7+Math.max(0,W.h[j]-W.sea)*.9+ru(j)*2.4+(W.bt[j]?5:0))*(k>3?1.4:1);if(d<D[j]-1e-4){D[j]=d;F[j]=i;pu(j,d)}}}
  if(f<0)return 0;const l=[];for(let i=f;i>=0;i=F[i])l.push(i);const n=l.length;l.forEach((i,q)=>{const w=.5+.75*(1-q/n);disco(i%N+.5,(i/N|0)+.5,3.4,(j,d)=>{const t=d<=w?-.36:-.36+(d-w)*.6;if(W.h[j]-W.sea>t)W.h[j]=W.sea+t;if(t<0)limpa(j);W.wet[j]=Math.max(W.wet[j],.74-d*.05);W.fert[j]=Math.max(W.fert[j],.9-d*.05);W.burn[j]=0})});relevo(e);return n}
export function montanha(x,y,e){const W=S.W;disco(x,y,7,(i,d,X,Y)=>{const f=1-d/7,k=Math.sin(X*1.7+Y*.6)*.35+Math.sin(Y*1.9-X*.8)*.3;W.h[i]=Math.min(6.7,Math.max(W.h[i],W.sea-.2)+f*f*(6.2+k*2));if(W.h[i]>2.6)limpa(i);if(d<5.5&&rnd()<.2)planta(i,rnd()<.06?20:0,rnd()<.62?3:4,1,e)});relevo(e)}
export function ilha(x,y,e){const W=S.W;if(alt(x,y)>-.1){disco(x,y,9,(i,d)=>{if(d>5.2){const t=d<7.6?-1:-1+(d-7.6)*.8;if(W.h[i]-W.sea>t){W.h[i]=W.sea+t;if(t<0)limpa(i)}}});relevo(e);return 1}
  disco(x,y,6.2,(i,d,X,Y)=>{const a=Math.atan2(Y-y,X-x),r=5+Math.sin(a*2+x)*.7+Math.sin(a*5+y)*.35,t=1.25*(1-(d/r)**2);if(d<r&&W.h[i]<W.sea+t){W.h[i]=W.sea+t;W.fert[i]=.8;W.wet[i]=.5;limpa(i);if(t>.16&&rnd()<.42)rnd()<.7?planta(i,3,1,.9,e):planta(i,0,2,1,e)}});relevo(e);return 0}
export function adormecido(x,y,e){const W=S.W;disco(x,y,6.5,(i,d)=>{const f=1-d/6.5;W.h[i]=Math.min(6.2,Math.max(W.h[i],W.sea-.2)+4.9*f*Math.sqrt(f))-(d<1.5?(1.5-d)*1.5:0);if(d<3.6)limpa(i)});disco(x,y,12,(i,d)=>{if(W.h[i]>W.sea){W.fert[i]=Math.max(W.fert[i],1-d*.02)}});relevo(e);return lugar('dorme',x,y,e)}
export function erupcao(x,y,e,novo=1){const W=S.W;disco(x,y,7,(i,d)=>{const f=1-d/7;if(novo)W.h[i]=d<1.3?Math.max(W.h[i],0)+3.1:Math.min(6.9,Math.max(W.h[i],-.4)+3.7*f*f);if(d<4.2||rnd()<.3)limpa(i);if(d<1.6)W.lava[i]=2.4});for(let q=0;q<(novo?6:9);q++){let a=rnd()*6.28;for(let s=1;s<rr(5,novo?10:13);s+=.6){a+=rr(-.25,.25);const i=S.at(x+Math.cos(a)*s,y+Math.sin(a)*s);if(W.h[i]>W.sea){W.lava[i]=1.6;W.res[i]=0;S.ignite(i,e,1)}}}
  W.ash||=new Uint8Array(NN);disco(x,y,13,i=>{W.ash[i]=1;W.fert[i]=1});S.near(x,y,5.2,p=>S.die(p,'na erupção',e));for(const b of[...W.bld.values()]){const q=d2(b.x,b.y,x,y);if(q<169)S.tag(W.vil.get(b.vil),'perda',e);if(q<36){S.tally(e,'burn');S.rmB(b)}}(W.ashv||=[]).push([x,y,W.year,e]);relevo(e)}
export function clima(x,y,r,alvo,wet,fert,e,k){const W=S.W;disco(x,y,r,(i,d)=>{const f=clamp((r-d)/2.2);if(W.h[i]<=W.sea)return;W.tp[i]=clamp(W.tp[i]+(alvo-S.temp(i))*f,-1,1);W.wet[i]+=(wet-W.wet[i])*f;W.fert[i]+=(fert-W.fert[i])*f;k?.(i,d,f)})}

/* ---------- a natureza de um mundo novo ---------- */
const NAT=[['forest',14,.02,2],['forest',2,.06,1],['grass',13,.02,2],['grass',12,.012,2],['grass',11,.012,2],['forest',15,.014,2],['grass',16,.02,2],['desert',17,.03,2]];
export function semear(){const W=S.W;W.vd=1;
  // manchas de cada espécie, para cada canto do mundo ter a sua cara
  for(let k=0;k<90;k++){const i=rnd()*NN|0,b=S.biome(i),o=NAT.filter(q=>q[0]===b);if(!o.length)continue;const q=o[rnd()*o.length|0],r=rr(2,4.2);disco(i%N+.5,(i/N|0)+.5,r,j=>{if(!W.bt[j]&&W.h[j]-W.sea>.16&&W.h[j]<3&&(W.res[j]===q[3]||!W.res[j]&&rnd()<.16))planta(j,q[1],q[3],.6+rnd()*.4)})}
  const bando=(k,n,f)=>{for(let t=0;t<160;t++){const i=rnd()*NN|0,x=i%N+.5,y=(i/N|0)+.5;if(!f(i,x,y))continue;for(let q=0;q<n;q++)S.addAnimal(k,x+rr(-1.6,1.6),y+rr(-1.6,1.6));return}},campo=(i,x,y)=>S.biome(i)==='grass'&&!W.bt[i]&&S.regN[S.reg[i]]>400&&!perto(x,y,13),mr=(i,x,y)=>S.oc[i]&&fundo(x,y);
  bando('h',7,campo);bando('b',7,campo);bando('l',5,campo);bando('f',3,campo);bando('f',2,campo);for(let k=0;k<7;k++)bando('p',2,mr);bando('g',2,mr);bando('t',2,mr);bando('n',4,mr);
  const lg=(k,n)=>{for(let t=0;t<220&&n;t++){const i=rnd()*NN|0,x=i%N+.5,y=(i/N|0)+.5;if(alt(x,y)<(k==='caverna'?.9:.3)||W.h[i]>3||S.regN[S.reg[i]]<200||perto(x,y,9))continue;const s=vago(x,y,2);if(s&&!W.lm.some(m=>d2(m.x,m.y,s[0],s[1])<500)){lugar(k,s[0],s[1]);n--}}};lg('caverna',2);lg('termas',1)}
