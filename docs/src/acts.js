// Os seus poderes. Cada ato vira o primeiro evento de uma cadeia de causa e efeito.
import * as S from './sim.js';
import {T,readMsg,intentName,g} from './text.js';
const {N,NN,at,clamp,rnd,pick,rr,d2,ev,mark,tag,cz,mem,near,has}=S;
// k: tipo · g: grupo · r: alcance · drag: pode arrastar para pintar
export const ACTS={
 mata:{n:'Floresta',g:'criar',r:4,drag:1,d:'Faz brotar árvores. Dá madeira e abrigo, e também lenha para incêndios.'},
 fruto:{n:'Frutos',g:'criar',r:3.2,drag:1,d:'Enche a terra de comida. Presentes demais deixam um povo mal-acostumado.'},
 minerio:{n:'Pedra e metal',g:'criar',r:2.6,drag:1,d:'Faz surgir pedra e metal.'},
 cervo:{n:'Cervos',g:'criar',r:2.5,d:'Um bando de cervos. São caça, e comem mudas e plantações.'},
 lobo:{n:'Lobos',g:'criar',r:2.5,d:'Uma alcateia. Controla os cervos e ameaça quem não tem fogo.'},
 povo:{n:'Povo novo',g:'criar',r:2,d:'Vinte pessoas chegam com língua e costumes próprios.'},
 chuva:{n:'Chuva',g:'criar',r:11,d:'Apaga o fogo, faz a terra e as plantações crescerem.'},
 erguer:{n:'Erguer terra',g:'terra',r:4,drag:1,d:'Levanta o chão. Pode ligar ilhas e apresentar povos.'},
 baixar:{n:'Afundar terra',g:'terra',r:4,drag:1,d:'Afunda o chão até virar mar.'},
 secar:{n:'Apagar recursos',g:'terra',r:4,drag:1,d:'Remove árvores, frutos, pedra e metal.'},
 seca:{n:'Seca',g:'furia',r:13,d:'Meses sem chuva. O solo racha e as colheitas falham.'},
 raio:{n:'Raio',g:'furia',r:1.1,d:'Preciso. Mata, queima ou ensina o fogo.'},
 terremoto:{n:'Terremoto',g:'furia',r:10,d:'Derruba casas e abre o chão.'},
 tsunami:{n:'Tsunami',g:'furia',r:11,d:'Uma onda varre a costa mais próxima.'},
 vulcao:{n:'Vulcão',g:'furia',r:7,d:'Uma montanha de fogo. A cinza deixa a terra fértil anos depois.'},
 meteoro:{n:'Meteoro',g:'furia',r:5.5,d:'Apaga tudo onde cai, e traz metal do céu.'},
 peste:{n:'Peste',g:'furia',r:3,d:'Adoece quem estiver perto. Viaja com os mercadores.'},
 inverno:{n:'Longo inverno',g:'furia',r:0,global:1,d:'Dois anos de frio no mundo inteiro.'},
 bencao:{n:'Bênção',g:'dom',r:2.2,d:'Cura e protege quem estiver perto. Vivem muito mais.'},
 saber:{n:'Tecnologia',g:'dom',r:0,pick:'tech',d:'Entregue qualquer descoberta a um povo, mesmo antes da hora.'},
 voz:{n:'Mensagem',g:'dom',r:1.2,pick:'msg',d:'Fale com um habitante. Ele decide o que fazer com isso.'}};
const vilNear=(x,y,r)=>{let b=null,d=r*r;for(const v of S.W.vil.values()){const q=d2(v.x,v.y,x,y);if(q<d&&!v.camp){d=q;b=v}}return b};
const where=(x,y)=>{const v=vilNear(x,y,16);if(v)return' perto de '+v.n;const b=S.biome(at(x,y));return b==='deep'||b==='shallow'?' no mar':b==='rock'?' nas montanhas':b==='desert'?' no deserto':b==='snow'?' na neve':b==='forest'?' na mata':' no campo'};
const disc=(x,y,r,f)=>{for(let a=-Math.ceil(r);a<=r;a++)for(let b=-Math.ceil(r);b<=r;b++){const d=Math.hypot(a,b),X=(x+a)|0,Y=(y+b)|0;if(d<=r&&X>1&&Y>1&&X<N-2&&Y<N-2)f(Y*N+X,d,X,Y)}};
const LAB={mata:'Você fez nascer uma floresta',fruto:'Você encheu a terra de frutos',minerio:'Você fez brotar pedra e metal',cervo:'Você soltou cervos',lobo:'Você soltou uma alcateia',povo:'Você trouxe um povo novo',chuva:'Você mandou chuva',erguer:'Você ergueu a terra',baixar:'Você afundou a terra',secar:'Você apagou os recursos',seca:'Você mandou uma seca',raio:'Você lançou um raio',terremoto:'Você sacudiu a terra',tsunami:'Você levantou o mar',vulcao:'Você abriu um vulcão',meteoro:'Você derrubou um meteoro',peste:'Você espalhou uma peste',inverno:'Você trouxe um longo inverno',bencao:'Você abençoou'};
// Sentimento dos povos próximos: amor pelo que ajuda, medo pelo que fere.
function felt(x,y,r,love,fear,e){const s=new Set;for(const v of S.W.vil.values())if(d2(v.x,v.y,x,y)<r*r)s.add(v.civ);for(const id of s){const C=S.W.civ.get(id);if(!C||C.end)continue;if(!C.seen)ev('reacao',love>0?`Os ${C.n} percebem que há alguém no céu, e agradecem.`:`Os ${C.n} percebem que há alguém no céu, e têm medo.`,{c:e,civ:id,x,y});C.seen=1;C.ath=0;C.love=clamp(C.love+love);C.fear=clamp(C.fear+fear);tag(C,'fe',e)}return[...s].map(i=>S.W.civ.get(i))}
const hurt=(v,e)=>v&&tag(v,'perda',e);
export function apply(a){const W=S.W;S.quick();
  // Pinceladas seguidas do mesmo poder contam como um ato só.
  let rec=a.join&&W.acts.length?W.acts[W.acts.length-1]:null;if(rec&&rec.k!==a.k)rec=null;
  let e;const {k,x=0,y=0}=a;
  if(rec){e=rec.id;rec.sub.push({...a,tick:W.tick})}
  else{const p=a.p&&W.ppl.get(a.p),C=a.civ&&W.civ.get(a.civ);if((k==='voz'&&!p)||(k==='saber'&&(!C||C.end||has(C,a.t))))return null;
    const t=k==='voz'?`Você disse a ${p.n}: “${a.txt}”`:k==='saber'?`Você entregou ${T[a.t].n} aos ${C.n}`:LAB[k]+(ACTS[k].global?'':where(x,y));
    const o=k==='voz'?{x:p.x,y:p.y,p:p.id,civ:p.civ}:k==='saber'?{civ:C.id,x:S.civVil.get(C.id)?.[0]?.x,y:S.civVil.get(C.id)?.[0]?.y}:ACTS[k].global?{}:{x,y};
    e=ev('ato',t+'.',{...o,w:3});const E=S.evById(e);E.r=e;rec={id:e,k,y:W.year,tick:W.tick,t,x:o.x,z:o.y,n:0,deep:0,sub:[{...a,tick:W.tick}]};W.acts.push(rec);if(W.acts.length>160){const i=W.acts.findIndex(q=>q.n===0);W.acts.splice(i>=0&&i<150?i:0,1)}}
  const out=DO[k](a,e,W)||{};S.quick();return{id:e,...out}}
const relief=(W,e)=>{W.landc=[e,W.year];S.rebuild();S.drown(e);for(const b of [...W.bld.values()]){const i=at(b.x,b.y);if(W.h[i]>4.5)S.rmB(b,true)}};
const DO={
 mata({x,y},e,W){disc(x,y,4,(i,d)=>{if(W.h[i]-W.sea>.12&&W.h[i]<4&&!W.bt[i]&&W.wear[i]<.6&&W.res[i]<3&&rnd()<.62-d*.06){W.res[i]=1;W.amt[i]=.6+rnd()*.4;W.burn[i]=0;W.fert[i]=clamp(W.fert[i]+.2)}});for(const v of W.vil.values())if(d2(v.x,v.y,x,y)<300)tag(v,'fartura',e);felt(x,y,14,.03,0,e)},
 fruto({x,y},e,W){disc(x,y,3.2,(i)=>{if(W.h[i]-W.sea>.1&&W.h[i]<4&&!W.bt[i]&&rnd()<.55){W.res[i]=2;W.amt[i]=1;W.burn[i]=0;W.fert[i]=clamp(W.fert[i]+.15)}});for(const C of felt(x,y,17,.09,-.02,e)){C.dep=clamp(C.dep+.13);tag(C,'dep',e)}for(const v of W.vil.values())if(d2(v.x,v.y,x,y)<290){tag(v,'fartura',e);v.st.f+=12;v.fam=0}},
 minerio({x,y},e,W){disc(x,y,2.6,(i)=>{if(W.h[i]-W.sea>.1&&!W.bt[i]&&rnd()<.42){W.res[i]=rnd()<.5?3:4;W.amt[i]=1}});for(const v of W.vil.values())if(d2(v.x,v.y,x,y)<300)tag(v,'fartura',e);felt(x,y,14,.03,0,e)},
 cervo({x,y},e){for(let k=0;k<11;k++)S.addAnimal('d',x+rr(-2,2),y+rr(-2,2),e);tag(S.W,'cervo',e)},
 lobo({x,y},e){for(let k=0;k<6;k++){const w=S.addAnimal('w',x+rr(-2,2),y+rr(-2,2),e);if(w)w.hun=.8}tag(S.W,'lobo',e);S.W.nw=0},
 povo({x,y},e,W){const C=S.spawnPeople(x,y,20,a7(),e);S.quick();const E=ev('povo',`Os ${C.n} chegam ao mundo.`,{c:e,civ:C.id,x,y,w:2});C.seen=1;C.love=.35;tag(C,'fe',E);return{civ:C.id}},
 chuva({x,y},e,W){W.zones.push({k:'rain',x,y,r:11,t:12,e});disc(x,y,11,i=>{W.fert[i]=clamp(W.fert[i]+.1)});W.zones=W.zones.filter(z=>!(z.k==='dry'&&d2(z.x,z.y,x,y)<150));let f=0;disc(x,y,11,i=>{if(W.fire[i]>0)f++});felt(x,y,14,f?.16:.05,f?-.05:0,e);for(const v of W.vil.values())if(d2(v.x,v.y,x,y)<180)tag(v,'fartura',e)},
 erguer({x,y,s=1},e,W){disc(x,y,4.4,(i,d)=>{const f=Math.max(0,1-d/4.4);const u=W.h[i]<0?.95:.55;W.h[i]=Math.min(6.4,W.h[i]+u*f*f*(3-2*f)*s);if(W.h[i]>W.sea&&W.fert[i]<.4)W.fert[i]=.45});relief(W,e);felt(x,y,11,.02,.05,e)},
 baixar({x,y,s=1},e,W){disc(x,y,4.4,(i,d)=>{const f=Math.max(0,1-d/4.4);W.h[i]=Math.max(-3,W.h[i]-.75*f*f*(3-2*f)*s);if(W.h[i]<=W.sea){W.res[i]=0;W.amt[i]=0;W.wear[i]=0}});for(const v of W.vil.values())if(d2(v.x,v.y,x,y)<64)hurt(v,e);relief(W,e);felt(x,y,11,-.03,.1,e)},
 secar({x,y},e,W){disc(x,y,4,(i)=>{if(!W.bt[i]){W.res[i]=0;W.amt[i]=0}});for(const v of W.vil.values())if(d2(v.x,v.y,x,y)<330)hurt(v,e);felt(x,y,14,-.05,.07,e)},
 seca({x,y},e,W){W.zones=W.zones.filter(z=>!(z.k==='rain'&&d2(z.x,z.y,x,y)<300));W.zones.push({k:'dry',x,y,r:13,t:110,e});for(const v of W.vil.values())if(d2(v.x,v.y,x,y)<230){tag(v,'seca',e);v.st.f*=.2}disc(x,y,13,i=>{if(W.res[i]===2&&rnd()<.75){W.res[i]=0;W.amt[i]=0}W.fert[i]*=.45});for(const b of W.bld.values())if(b.t==='roca'&&d2(b.x,b.y,x,y)<169)b.g=0;felt(x,y,15,-.08,.14,e)},
 raio({x,y},e,W){let n=0,L=0;const i=at(x,y),f=S.ignite(i,e,W.h[i]>W.sea?3:0);for(let q=0;q<5;q++)S.ignite(at(x+rr(-1.2,1.2),y+rr(-1.2,1.2)),e);let nm='';near(x,y,1.05,p=>{nm=p.n;if(p.bless>W.year){mem(p,'Um raio caiu ao seu lado e não lhe fez nada.');p.faith=1;return}if(S.civOf(p)?.lead===p.id)L=1;S.die(p,'atingid@ por um raio',e);n++});const b=W.bt[i]&&W.bld.get(W.bt[i]);if(b&&b.t!=='fogueira')b.hp-=.6;
   for(const a of W.an)if(d2(a.x,a.y,x,y)<1.2)a.hp=0;let w=null;near(x,y,13,p=>{if(!has(S.civOf(p),'fogo')&&W.year-p.b>12&&(!w||p.tr.cur>w.tr.cur))w=p});const v=hurt(vilNear(x,y,9),e);
   if(w&&f&&rnd()<.75){const C=S.civOf(w);S.learn(C,'fogo',e,g(w,`${w.n} viu a árvore em chamas e levou um galho aceso para casa. Os ${C.n} têm o fogo.`));mark('skyfire');mem(w,'Trouxe o fogo do céu para o seu povo.');w.faith=1;C.love=clamp(C.love+.35)}
   if(n&&!L)ev('ruina',n>1?`O raio matou ${n} pessoas.`:`O raio matou ${nm}.`,{c:e,x,y});felt(x,y,13,0,n?.16+L*.12:.05,e)},
 terremoto({x,y},e,W){for(let q=0;q<4;q++){const A=rnd()*6.28;for(let s=-8;s<8;s+=.5)disc(x+Math.cos(A)*s,y+Math.sin(A)*s,1,i=>{W.h[i]-=.05*(1-Math.abs(s)/9)})}let c=0;for(const b of[...W.bld.values()]){const d=Math.sqrt(d2(b.x,b.y,x,y));if(d<10&&b.t!=='fogueira'&&b.t!=='roca'&&rnd()<(1-d/12)*(b.lv>=4?.4:b.lv>=2?.75:.5)){const v=W.vil.get(b.vil);hurt(v,e);near(b.x,b.y,1.1,p=>{if(rnd()<.5)S.die(p,'soterrad@',e);else p.hp=Math.max(.1,p.hp-.4)});S.rmB(b,true);c++}}
   const E=c?ev('ruina',`O chão tremeu e ${c>1?c+' construções caíram':'uma construção caiu'}.`,{c:e,x,y,w:2}):0;if(E)S.tally(e,'burn',c);relief(W,e);felt(x,y,16,-.04,.22,e)},
 tsunami({x,y},e,W){let n=0;const o=[];disc(x,y,11,(i,d)=>{const h=W.h[i]-W.sea;if(h>0&&h<.95&&d<11)o.push(i)});const sea=[];disc(x,y,14,i=>{if(W.h[i]-W.sea<-.3)sea.push(i)});if(!sea.length){ev('ruina','Longe do mar, a onda morreu antes de chegar.',{c:e,x,y});return{dry:1}}
   const ok=i=>{const X=i%N,Y=i/N|0;for(const j of sea)if(d2(j%N,j/N|0,X,Y)<49)return true;return false},hit=new Set(o.filter(ok));for(const i of hit){W.res[i]=W.res[i]===1&&rnd()<.4?1:0;W.fire[i]=Math.min(W.fire[i],.05);W.wear[i]*=.3;W.fert[i]=clamp(W.fert[i]-.12)}
   for(const p of[...W.ppl.values()])if(hit.has(at(p.x,p.y))&&!(p.bless>W.year)){if(rnd()<.62){S.die(p,'levad@ pela onda',e);n++}else mem(p,'Sobreviveu à grande onda.')}let c=0;for(const b of[...W.bld.values()])if(hit.has(at(b.x,b.y))){hurt(W.vil.get(b.vil),e);tag(W.civ.get(W.vil.get(b.vil)?.civ),'mar',e);if(b.t!=='fogueira'&&rnd()<(b.lv>2?.4:.75)){S.rmB(b,rnd()<.4);c++}}
   if(n||c)ev('ruina',`A onda levou ${[n&&n+(n>1?' pessoas':' pessoa'),c&&c+(c>1?' construções':' construção')].filter(Boolean).join(' e ')}.`,{c:e,x,y,w:2});felt(x,y,17,-.05,.26,e)},
 vulcao({x,y},e,W){disc(x,y,7,(i,d)=>{const f=1-d/7;W.h[i]=d<1.3?Math.max(W.h[i],0)+3.1:Math.min(6.9,Math.max(W.h[i],-.4)+3.7*f*f);if(d<4.2||rnd()<.3){W.res[i]=0;W.amt[i]=0}if(d<1.6)W.lava[i]=2.4});for(let q=0;q<6;q++){let a=rnd()*6.28;for(let s=1;s<rr(5,10);s+=.6){a+=rr(-.25,.25);const i=at(x+Math.cos(a)*s,y+Math.sin(a)*s);if(W.h[i]>W.sea){W.lava[i]=1.6;W.res[i]=0;S.ignite(i,e,1)}}}
   W.ash||=new Uint8Array(NN);disc(x,y,13,i=>{W.ash[i]=1;W.fert[i]=1});near(x,y,5.2,p=>S.die(p,'na erupção',e));for(const b of[...W.bld.values()]){const q=d2(b.x,b.y,x,y);if(q<169)hurt(W.vil.get(b.vil),e);if(q<36){S.tally(e,'burn');S.rmB(b)}}(W.ashv||=[]).push([x,y,W.year,e]);relief(W,e);felt(x,y,22,-.05,.3,e)},
 meteoro({x,y},e,W){S.blast(x,y,5.5,e,'no impacto do meteoro');disc(x,y,5,(i,d)=>{const u=d/3.6;W.h[i]+=u<1?-1.15*(1-u*u):.4*Math.max(0,1-(u-1)*2.6);if(d<4.2&&rnd()<.2&&W.h[i]>W.sea+.05){W.res[i]=4;W.amt[i]=1}});for(let q=0;q<46;q++){const a=rnd()*6.28,r=4+rnd()*4;S.ignite(at(x+Math.cos(a)*r,y+Math.sin(a)*r),e)}relief(W,e);felt(x,y,26,-.05,.32,e);
   const v=vilNear(x,y,22),C=v&&W.civ.get(v.civ);if(C&&!C.end&&(!has(C,'bronze')||!has(C,'ferro')))(W.iron||=[]).push([C.id,W.year+3+rnd()*5,e])},
 peste({x,y},e,W){let n=0;near(x,y,3.4,p=>{if(!(p.bless>W.year)&&rnd()<.75){p.imm=0;S.infect(p,e);n++}});const v=vilNear(x,y,9);if(v){hurt(v,e);tag(W.civ.get(v.civ),'peste',e)}felt(x,y,13,-.03,.12,e);return{none:!n}},
 inverno(a,e,W){W.cold=W.year+2;W.coldc=e;for(const v of W.vil.values()){tag(v,'seca',e);v.st.f*=.5;v.cd=0}for(const b of W.bld.values())if(b.t==='roca')b.g*=.2;for(const C of W.civ.values())if(!C.end){C.fear=clamp(C.fear+.12);C.seen=1;tag(C,'fe',e)}},
 bencao({x,y},e,W){let n=0;near(x,y,2.2,p=>{p.bless=W.year+45;p.hp=1;p.sick=0;p.hun=0;p.faith=clamp(p.faith+.4);p.bc=e;mem(p,'Sentiu uma luz quente e nunca mais foi '+(p.s?'o mesmo.':'a mesma.'));n++});const v=vilNear(x,y,7);if(v)tag(v,'fartura',e);felt(x,y,9,.12,-.03,e);return{none:!n}},
 saber({civ,t},e,W){const C=W.civ.get(civ),q=S.nextTechs(C).some(z=>z.id===t);S.learn(C,t,e,q?`Os ${C.n} acordaram sabendo: ${T[t].n}.`:`Os ${C.n} receberam ${T[t].n} sem entender de onde veio.`);C.seen=1;C.love=clamp(C.love+.2);tag(C,'ideia',e);tag(C,'fe',e)},
 voz({p:id,txt},e,W){return speak(W.ppl.get(id),txt,e,W)}};
const a7=()=>{const u=new Set([...S.W.civ.values()].filter(c=>!c.end).map(c=>c.lang));const f=[0,1,2,3,4,5,6].filter(i=>!u.has(i));return f.length?pick(f):(rnd()*7)|0};

/* ---------- a conversa ---------- */
function speak(p,txt,e,W){const C=S.civOf(p),v=W.vil.get(p.vil),lead=C.lead===p.id,A=p.s?'o':'a',say=(r,o={})=>({say:r,p:p.id,...o});
  p.msg++;C.seen=1;const fresh=!p.lm||W.year-p.lm>6;p.lm=W.year;const why=readMsg(txt);
  mem(p,p.msg===1?`Ouviu uma voz do céu: “${txt.slice(0,70)}”`:`A voz voltou: “${txt.slice(0,70)}”`);
  if(W.year-p.b<8){p.faith=1;return say('Mãe! O céu falou comigo!',{why,ob:0})}
  if(!fresh&&p.msg>3&&p.ttl!=='Profeta'&&!lead&&rnd()<.4){const o=(S.civVil.get(C.id)||[]).filter(q=>q!==v&&!q.camp);mark('mad');ev('voz',g(p,`${p.n} fala sozinh@ com o céu. ${v?v.n:'A aldeia'} @ expulsou.`.replace(' @ exp',p.s?' o exp':' a exp')),{c:e,p:p.id,x:p.x,y:p.y,civ:C.id,w:2});p.ttl=p.s?'Exilado':'Exilada';mem(p,g(p,'Foi expuls@ por ouvir vozes.'));p.q={k:'explore',x:clamp(p.x+rr(-40,40),6,N-6),y:clamp(p.y+rr(-40,40),6,N-6),c:e,end:W.year+5,bad:0};if(o.length)p.vil=pick(o).id;go(p);return say('Não aguento mais! Todos acham que perdi o juízo por sua causa!',{why,ob:0})}
  const will=.3+p.faith*.45+C.love*.25+C.fear*.22-p.tr.cur*.12+(p.msg>1?.08:0)+(rnd()-.5)*.35;
  if(has(C,'filo')&&will<.34)return say(pick(['Vozes no céu? Deve haver uma explicação razoável.','Bela alucinação. Vou anotar os sintomas.']),{why,ob:0});
  if(will<.3){p.faith=clamp(p.faith+.12);return say(pick(['Quem disse isso? Deve ter sido o vento.','Dormi mal. Só pode ser isso.','Não vou contar isso para ninguém.']),{why,ob:0})}
  let k=why,odd=0;if(!k){odd=1;k=pick(['explore','temple','found','study','war','build','food'])}
  p.faith=clamp(p.faith+.2);C.love=clamp(C.love+.03);
  const r=OBEY[k](p,C,v,e,W,txt,lead);
  if(k!=='nice'&&k!=='truth'&&!lead&&p.faith>.6&&p.ttl!=='Profeta'&&rnd()<.4+p.tr.amb*.3){p.ttl='Profeta';mark('prophet');const E=ev('voz',g(p,`${p.n} conta a todos que você falou com ${p.s?'ele':'ela'}. Os ${C.n} têm ${p.s?'um':'uma'} profeta.`),{c:e,p:p.id,x:p.x,y:p.y,civ:C.id,w:2});mem(p,'Virou profeta.');tag(C,'fe',E);for(const q of S.folk.get(p.vil)||[])q.faith=clamp(q.faith+.25);if(v)v.forced.push(['templo',E,W.year+12]);
    const vs=S.civVil.get(C.id)||[];if(p.tr.amb>.72&&vs.length>1&&v&&W.ppl.get(C.lead)?.vil!==v.id&&rnd()<.6)S.split(C,v,E,`seguiu ${p.s?'o':'a'} profeta ${p.n}`)}
  return say(odd?`Não entendi suas palavras, mas acho que é um sinal: devo ${intentName(k)}.`:r,{why:k,ob:1,odd})}
const go=p=>{p.path=null;p.go=0;p.tm=.05;p.st='idle';p.ca=null};
const war=(C,W,txt)=>{const o=[...W.civ.values()].filter(q=>!q.end&&q!==C&&C.rel[q.id]!==undefined);const t=txt.toLowerCase();return o.find(q=>t.includes(q.n.toLowerCase()))||[...W.vil.values()].filter(v=>t.includes(v.n.toLowerCase())&&v.civ!==C.id).map(v=>W.civ.get(v.civ))[0]||o.sort((a,b)=>C.rel[a.id]-C.rel[b.id])[0]};
const OBEY={
 evac(p,C,v,e,W){if(!v)return'Fugir? Já estou longe de tudo.';let b=null,bs=-1;for(let q=0;q<60;q++){const x=clamp(v.x+rr(-26,26),4,N-5),y=clamp(v.y+rr(-26,26),4,N-5),i=at(x,y),d=Math.hypot(x-v.x,y-v.y);if(d<13||W.h[i]-W.sea<.5||W.h[i]>3||S.reg[i]!==S.reg[at(v.x,v.y)])continue;const s=20-d*.3+Math.min(2,W.h[i])*3;if(s>bs){bs=s;b=[x,y]}}if(!b)return'Para onde? Só há mar em volta!';let n=0;for(const q of S.folk.get(v.id)||[])if(q===p||q.faith+C.fear+C.love*.5+rnd()*.5>.55){q.q={k:'flee',x:b[0],y:b[1],end:W.year+1.6,c:e};go(q);mem(q,`Deixou ${v.n} porque ${p.n} ouviu um aviso.`);n++}ev('voz',`${p.n} gritou para todos fugirem. ${n>1?n+' pessoas deixaram':'Ninguém mais deixou'} ${v.n}.`,{c:e,p:p.id,x:v.x,y:v.y,v:v.id,civ:C.id,w:2});return`Acreditei em você. ${n>1?'Estamos indo para longe, '+n+' de nós.':'Mas ninguém quis vir comigo.'}`},
 peace(p,C,v,e,W,txt,lead){let n=0;for(const k of Object.keys(C.war)){const O=W.civ.get(+k);if(O&&(lead||rnd()<.35)){S.peace(C,O,e,`depois que ${p.n} ouviu você`);n++}}for(const k in C.rel){const O=W.civ.get(+k);if(O){C.rel[k]=O.rel[C.id]=clamp(C.rel[k]+(lead?.4:.14),-1,1)}}C.pz=W.year;return n?'As armas foram baixadas. Que seja a última vez.':lead?'Mandarei presentes aos vizinhos.':'Vou falar de paz a quem quiser ouvir.'},
 war(p,C,v,e,W,txt,lead){const O=war(C,W,txt);if(!O)return'Contra quem? Não conhecemos mais ninguém no mundo.';tag(C,'ordem',e);if(lead||p.tr.amb>.75&&rnd()<.5){if(p.tr.bon>.75&&p.faith<.7)return`Não. Os ${O.n} têm filhos como os nossos.`;S.declare(C,O,e,'em seu nome');return`Será feito. Os ${O.n} vão ouvir falar de nós.`}C.rel[O.id]=O.rel[C.id]=clamp(C.rel[O.id]-.45,-1,1);const t=[...W.vil.values()].filter(q=>q.civ===O.id&&!q.camp)[0];if(t){p.job='soldier';p.q={k:'raid',v:t.id,end:W.year+3,alone:1,bad:0,c:e};go(p);ev('voz',`${p.n} partiu ${p.s?'sozinho':'sozinha'} para atacar ${t.n}.`,{c:e,p:p.id,x:p.x,y:p.y,civ:C.id})}return`Não mando em ninguém, mas irei sozinh${p.s?'o':'a'} contra os ${O.n}.`},
 kill(p,C,v,e,W){if(p.tr.bon>.55)return'Não. Peça qualquer coisa, menos isso.';const l=(S.folk.get(p.vil)||[]).filter(q=>q!==p&&!q.gone&&W.year-q.b>14&&q.id!==p.sp);if(!l.length)return'Não há ninguém por perto.';const q=pick(l),n=q.n;S.die(q,`pelas mãos de ${p.n}`,e);p.kl++;mem(p,`Tirou a vida de ${n}.`);const E=ev('voz',`${p.n} matou ${n}, dizendo que você mandou.`,{c:e,p:p.id,x:p.x,y:p.y,civ:C.id,w:2});C.fear=clamp(C.fear+.15);if(v){v.mood-=.2;tag(v,'perda',E)}p.ttl=p.s?'Assassino':'Assassina';return'Está feito. Diga que valeu a pena.'},
 lead(p,C,v,e,W,txt,lead){if(lead)return'Já carrego essa coroa. Ela pesa.';const old=W.ppl.get(C.lead),vs=S.civVil.get(C.id)||[];if(!old||p.tr.amb+p.tr.cor*.5+rnd()*.5>old.tr.amb+.55){if(old){old.job='none';mem(old,`${p.n} tomou o seu lugar.`)}C.lead=p.id;p.job='leader';mem(p,'Tomou a liderança dos '+C.n+'.');ev('voz',`${p.n} tomou o poder entre os ${C.n}${old?', no lugar de '+old.n:''}.`,{c:e,p:p.id,x:p.x,y:p.y,civ:C.id,w:2});return'O povo me seguiu. Agora governo em seu nome.'}
   if(vs.length>1&&v&&old.vil!==v.id){S.split(C,v,e,`proclamou ${p.n} ${p.s?'seu líder':'sua líder'}`);return`Só ${v.n} me seguiu. Seremos um povo novo.`}S.die(p,'numa revolta fracassada',e);return'Eles não me seguiram...'},
 found(p,C,v,e,W){if(!v)return'Já não tenho aldeia para deixar.';const s=S.findSite(v,C,60);if(!s)return'Procurei, mas não há terra boa ao nosso alcance.';const V=S.settle(v,s[0],s[1],e,9);if(!V)return'Ninguém pôde vir comigo.';p.vil=V.id;p.q={k:'found',end:W.year+4,bad:0};go(p);return`Partimos hoje. A nova aldeia vai se chamar ${V.n}.`},
 explore(p,C,v,e,W,txt){const t=txt.toLowerCase();let dx=/leste/.test(t)?1:/oeste/.test(t)?-1:0,dy=/norte/.test(t)?-1:/\bsul\b/.test(t)?1:0;let x,y;const V=[...W.vil.values()].find(q=>t.includes(q.n.toLowerCase()));if(V){x=V.x;y=V.y}else{const o=[...W.vil.values()].filter(q=>q.civ!==C.id&&C.rel[q.civ]===undefined&&(has(C,'nav')||S.reg[at(q.x,q.y)]===S.reg[at(p.x,p.y)]));if(!dx&&!dy&&o.length){const q=pick(o);x=q.x;y=q.y}else{if(!dx&&!dy){const a=rnd()*6.28;dx=Math.cos(a);dy=Math.sin(a)}let R=44;do{x=clamp(p.x+dx*R,5,N-6);y=clamp(p.y+dy*R,5,N-6);R-=4}while(R>8&&!has(C,'nav')&&S.reg[at(x,y)]!==S.reg[at(p.x,p.y)])}}
   p.q={k:'explore',x,y,c:e,end:W.year+5,bad:0};go(p);mem(p,'Partiu para explorar o mundo.');return V?`Vou até ${V.n}, custe o que custar.`:`Vou ${dy<0?'para o norte':dy>0&&!dx?'para o sul':dx>0?'para o leste':dx<0?'para o oeste':'sem olhar para trás'}. Se eu não voltar, contem a minha história.`},
 temple(p,C,v,e,W){if(!v)return'Rezarei sob as estrelas.';v.forced.unshift([/est|monum/.test('')?'monumento':'templo',e,W.year+14]);v.st.s+=6;v.st.w+=6;p.job='priest';p.faith=1;return`Vamos erguer um templo em ${v.n}. Todos saberão que você existe.`},
 study(p,C,v,e,W){const o=S.nextTechs(C);p.job='scholar';if(v)v.boost={k:'study',y:W.year+10};C.know+=S.cost(C)*(.25+p.tr.cur*.45);tag(C,'ideia',e);const q=o.length?pick(o):null;return q?`Tenho sonhado com algo... os antigos chamariam de ${q.n.toLowerCase()}.`:'Já sabemos quase tudo. Falta entender você.'},
 food(p,C,v,e,W){if(v){v.boost={k:'food',y:W.year+8};tag(v,'fartura',e)}C.dep=clamp(C.dep-.3);p.job='farmer';return'Você tem razão. Ninguém vive só de esperar.'},
 build(p,C,v,e,W){if(v){v.forced.unshift([has(C,'bronze')&&rnd()<.4?'torre':'casa',e,W.year+8],['casa',e,W.year+8]);v.st.w+=10;v.st.s+=6;tag(v,'fartura',e)}p.job='builder';return'Mãos à obra. Amanhã isto aqui estará diferente.'},
 love(p,C,v,e,W){if(p.sp){tag(v,'nasc',e);p.lb=-9;const m=W.ppl.get(p.sp);if(m)m.lb=-9;return'Já tenho a quem amar. Vou dizer isso hoje mesmo.'}let m=null;near(p.x,p.y,16,q=>{if(q.s!==p.s&&!q.sp&&W.year-q.b>17&&W.year-p.b>17&&Math.abs(q.b-p.b)<18&&(!p.pa||q.pa!==p.pa)&&q.id!==p.pa&&q.id!==p.ma&&q.pa!==p.id&&q.ma!==p.id){m=q;return false}});if(!m)return'Não há ninguém livre por aqui. O amor vai ter que esperar.';p.sp=m.id;m.sp=p.id;mem(p,`Uniu-se a ${m.n}, como a voz pediu.`);mem(m,`Uniu-se a ${p.n}.`);ev('voz',`${p.n} e ${m.n} se uniram por sua causa.`,{c:e,p:p.id,x:p.x,y:p.y,civ:C.id});return`Falei com ${m.n}. Tremi tanto que quase desisti!`},
 truth(p,C,v,e,W){p.tr.cur=1;C.know+=8;p.ttl=p.s?'Filósofo':'Filósofa';mem(p,'Descobriu que talvez nada disso seja real.');ev('voz',`${p.n} anda dizendo que o mundo é um jogo e que alguém está olhando agora.`,{c:e,p:p.id,x:p.x,y:p.y,civ:C.id,w:2});tag(C,'ideia',e);return'Então cada passo meu é uma conta em algum lugar? Mesmo assim, a sopa estava boa.'},
 nice(p){p.hp=1;return pick(['Você falou comigo! Comigo!','Obrigad@. Eu precisava ouvir isso hoje.','Guardarei essas palavras.']).replace('@',p.s?'o':'a')}};

/* efeitos que chegam anos depois */
export function later(){const W=S.W;if(W.iron)for(const q of[...W.iron])if(W.year>q[1]){W.iron.splice(W.iron.indexOf(q),1);const C=W.civ.get(q[0]);if(!C||C.end)continue;const t=!has(C,'bronze')?'bronze':'ferro';if(has(C,t))continue;S.learn(C,t,q[2],`Os ${C.n} aprenderam a derreter a pedra que caiu do céu. Agora têm ${T[t].n.toLowerCase()}.`);mark('skyiron')}
  if(W.ashv)for(const q of[...W.ashv])if(W.year>q[2]+7){W.ashv.splice(W.ashv.indexOf(q),1);let n=0;disc(q[0],q[1],13,i=>{if(!W.res[i]&&!W.bt[i]&&W.h[i]-W.sea>.12&&W.h[i]<3.4&&rnd()<.3){W.res[i]=rnd()<.35?2:1;W.amt[i]=.5;n++}W.fert[i]=1});if(n>25){mark('ash');const E=ev('fauna','A cinza do vulcão virou a terra mais fértil do mundo.',{c:q[3],x:q[0],y:q[1],w:2});for(const v of W.vil.values())if(d2(v.x,v.y,q[0],q[1])<500)tag(v,'fartura',E)}}}

/* ---------- mundo paralelo: tudo igual, menos um ato ---------- */
export function* rerun(snap,skip,acts,until){S.bind(snap);const q=[];for(const a of acts)if(a.id!==skip)for(const s of a.sub)q.push(s);q.sort((a,b)=>a.tick-b.tick);let i=0;while(S.W.tick<until){while(i<q.length&&q[i].tick<=S.W.tick){const s=q[i++];if(s.p&&!S.W.ppl.has(s.p))continue;apply(s)}advance();if(S.W.tick%300===0)yield S.W}return S.W}
export function advance(){S.step();if(S.W.tick%50===0&&(S.W.iron||S.W.ashv))later()}
export function summary(){const W=S.W,c=[...W.civ.values()];return{year:W.year,pop:W.ppl.size,vil:[...W.vil.values()].filter(v=>!v.camp).map(v=>({n:v.n,civ:v.civ,x:v.x,y:v.y,pop:v.pop})),civ:c.map(c=>({id:c.id,n:c.n,col:c.col,end:!!c.end,pop:c.pop||0,tech:Object.keys(c.tech).length,era:S.era(c)})),dead:W.stat.dead,born:W.stat.born,trees:W.res.reduce((a,r)=>a+(r===1),0),an:W.an.length,sea:W.sea}}
