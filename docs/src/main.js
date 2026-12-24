// O laço do jogo: tempo, câmera, cliques, salvamento e menus.
import * as S from './sim.js';
import {ACTS,apply,advance,impede} from './acts.js';
import * as R from './render.js';
import * as F from './fx.js';
import {sobre,pontos} from './ponte.js';
import * as A from './audio.js';
import * as UI from './ui.js';
import {MARKS,CATS} from './text.js';
import {pa,capital} from './rumo.js';
const{$,st,ic}=UI,view=R.view,{clamp,N}=S,cv=$('c'),body=document.body;
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const cfg=Object.assign({res:'auto',capf:0,showfps:true,shadow:true,cycle:true,bord:true,vol:60,music:true,mvol:45,full:false},store.get('civ.cfg',{}));
/* ---------- salvar (IndexedDB) ---------- */
let dbp;const db=()=>dbp||=new Promise((ok,no)=>{const r=indexedDB.open('ai-civilization',1);r.onupgradeneeded=()=>r.result.createObjectStore('s');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const io=async(m,f)=>{try{const d=await db();return await new Promise((ok,no)=>{const t=d.transaction('s',m),q=f(t.objectStore('s'));t.oncomplete=()=>ok(q?.result);t.onerror=t.onabort=()=>no(t.error)})}catch{return undefined}};
const SNAPS=14,snaps=new Map();let saveT=0,saved=false;
const save=()=>{if(!playing)return;saved=true;$('play').textContent='Continuar';return io('readwrite',s=>s.put(S.W,'mundo'))};
const snapOf=async id=>{const s=snaps.get(id)||await io('readonly',q=>q.get('antes-'+id));return s?structuredClone(s):null};
function snapshot(){const W=S.W,evs=W.evs,dead=W.dead,hist=W.hist,acts=W.acts;W.evs=[];W.dead=new Map();W.hist=[];W.acts=[];const s=structuredClone(W);W.evs=evs;W.dead=dead;W.hist=hist;W.acts=acts;return s}
function keep(id,s){snaps.set(id,s);const l=[...snaps.keys()];if(l.length>SNAPS)for(const k of l.slice(0,l.length-SNAPS))snaps.delete(k);const ids=S.W.acts.map(a=>a.id),old=ids[ids.length-1-SNAPS];io('readwrite',q=>{q.put(s,'antes-'+id);if(old)q.delete('antes-'+old)})}
const wipe=()=>{snaps.clear();return io('readwrite',q=>q.clear())};

/* ---------- estado ---------- */
const SPEED=[1,4,12,30];let playing=false,menu=true,speed=0,paused=false,acc=0,last=performance.now(),T0=0,phase=.42,lastEv=0,uiT=0,labT=0,bubT=0,ambT=0,mk={},joinT=0,joinK='';
const labels=new Map(),mov=new Map();let bubbles=[];
const inspCiv=()=>{const o=st.insp;if(!o)return 0;const W=S.W;return o.k==='civ'?o.id:o.k==='vil'||o.k==='mu'?W.vil.get(o.id)?.civ:o.k==='bld'?W.vil.get(W.bld.get(o.id)?.vil)?.civ:o.k==='per'?W.ppl.get(o.id)?.civ:o.k==='arm'?W.arm.find(a=>a.id===o.id)?.civ:W.nau.find(a=>a.id===o.id)?.civ};
const G={view,SNAPS,snapOf,fly(x,y,d){view.follow=0;G.track.on=0;view.tx=x;view.tz=y;if(d)view.td=d},
 follow(id){const p=S.W.ppl.get(id);view.follow=p?id:0;if(p){st.insp={k:'per',id};UI.inspect(st.insp);view.td=Math.min(view.td,9);view.tp=Math.min(view.tp,.62)}else if(st.insp)UI.insp()},
 power(k){st.pow=k;cv.classList.toggle('pow',!!k);if(k)st.grp=ACTS[k].g;UI.dock();UI.tip(k);if(!k)R.U.ring.value.w=0;if(k&&ACTS[k].global){st.pow='';UI.dock();UI.tip('');cv.classList.remove('pow');cast(k,view.x,view.z)}if(k==='saber'){st.pow='';UI.dock();UI.tip('');cv.classList.remove('pow');UI.techs(inspCiv())}if(k==='ordem'){st.pow='';UI.dock();UI.tip('');cv.classList.remove('pow');UI.ordens(inspCiv())}},
 track(k,id){G.track.k=k;G.track.on=k?id:0;if(k){view.follow=0;view.td=Math.min(view.td,k==='arm'?22:17)}UI.insp()},
 cast,say(id,txt){const p=S.W.ppl.get(id);if(!p)return;A.sfx('voz');G.fly(p.x,p.y,Math.min(view.td,13));bubble(p,txt,2.6,'god');setTimeout(()=>{const q=S.W.ppl.get(id);if(!q)return;const r=act({k:'voz',p:id,txt});if(r?.say){bubble(S.W.ppl.get(id)||q,r.say,7.5);if(S.W.ppl.has(id))UI.inspect({k:'per',id})}},1500)},
 coach};
UI.boot(G);
/* Toda interferência passa por aqui: guarda o mundo de antes, aplica e registra. */
function act(a){const now=performance.now();const join=a.drag&&joinK===a.k&&now-joinT<900&&S.W.acts.length&&S.W.acts[S.W.acts.length-1].k===a.k;joinK=a.k;joinT=now;let s=null;if(!join){s=snapshot()}delete a.drag;S.rebuild();const r=apply({...a,join:join?1:0});if(r&&s)keep(r.id,s);if(r)coach('poder');if(st.side==='atos')UI.side();return r}
function cast(k,x,y,o={}){if(!S.W)return;x=clamp(x,1,N-1.01);y=clamp(y,1,N-1.01);const no=!o.civ&&impede(k,x,y);if(no){A.sfx('nada');UI.toast(`<span>${no}</span>`,{ms:3200});return}F.play(k,x,y,()=>act({k,x,y,...o}))}

/* ---------- laço ---------- */
function tick(n,budget){const t=performance.now();for(let i=0;i<n;i++){advance();if((i&3)===3&&performance.now()-t>budget)return false}return true}
let fr=0,ft=0,autoK=1,slow=0; // resolução automática: se faltar fôlego, desenha com menos pontos
function loop(now){requestAnimationFrame(loop);const gap=now-last;if(cfg.capf&&gap<1000/cfg.capf-1.5)return;const dt=Math.min(.1,gap/1000);last=now;T0+=dt;fr++;if(now-ft>500){const q=fr*1000/(now-ft);$('fps').textContent=Math.round(q)+' FPS';if(cfg.res==='auto'&&!document.hidden){slow=q<Math.min(cfg.capf||60,60)*.8?slow+1:0;if(slow>4&&autoK>.56){slow=0;autoK*=.86;R.setRes(autoK)}}fr=0;ft=now}if(document.hidden)return;
  const run=menu?!playing:!paused&&$('modal').hidden;if(run){acc+=dt*(menu?1:SPEED[speed])/S.DT;const n=Math.floor(acc);acc-=n;if(n&&!tick(n,20))acc=0;phase=(phase+dt/(menu?400:150))%1}
  if(S.W.fx?.length){for(const[k,x,y,...r]of S.W.fx.slice(-40))k==='seta'?F.arrow(x,y,...r):F.play(k,x,y,()=>{});S.W.fx=[]}
  if(menu&&!playing)view.tyaw+=dt*.025;else keysMove(dt);
  R.light(phase,!cfg.cycle,F.escuro(dt));F.step(dt,!run);F.field(run?dt:0);R.frame(dt,run?acc:1,T0);
  if(!menu){news();if(now-uiT>260){uiT=now;UI.hud();UI.insp();const u=S.W.acts.length;badge()}if(now-labT>30){labT=now;drawLabels()}drawBubbles(dt);if(T0-saveT>35){saveT=T0;save()}if(followDead)epitaph()}
  if(now-ambT>200){ambT=now;let sea=0;for(let a=0;a<8;a++){const x=view.x+Math.cos(a*.785)*9,z=view.z+Math.sin(a*.785)*9;if(x<0||z<0||x>=N||z>=N||S.W.h[S.at(x,z)]<S.W.sea)sea+=.125}A.ambience({sea:sea*clamp(1.4-view.dist/90),high:clamp((view.dist-20)/80),night:R.U.night.value>.5,rain:F.rainNear(),on:run?1:.35});let e=0;for(const c of S.W.civ.values())if(!c.end)e=Math.max(e,S.era(c));A.setEra(e)}}
let sideT=0,followDead=0;
function badge(){const b=$('tabs').querySelector('[data-tab=marcos]');const n=Object.keys(S.W.marks).length;let em=b.querySelector('em');if(!em){em=document.createElement('em');b.append(em)}em.textContent=n;if(st.side&&performance.now()-sideT>1600&&!$('side').matches(':hover')){sideT=performance.now();UI.side()}if(view.follow&&!S.W.ppl.has(view.follow)){followDead=view.follow;view.follow=0}}
function epitaph(){const id=followDead;followDead=0;const d=S.W.dead.get(id);UI.inspect({k:'per',id});if(d)UI.toast(`<span><b>${d.n}</b> morreu ${d.how.replace('@',d.s?'o':'a')}, aos ${Math.floor(d.d-d.b)} anos.</span>`,{ms:7000})}
/* novidades: ecos dos seus atos têm prioridade */
let toastT=0;
function news(){const W=S.W,l=W.evs;let i=l.length-1;const nw=[];while(i>=0&&l[i].id>lastEv)nw.push(l[i--]);if(nw.length){lastEv=l[l.length-1].id;nw.reverse();for(const e of nw){if(e.k==='ato')continue;const eco=e.r>0;if(!eco&&e.w<3)continue;const now=performance.now();if(now-toastT<(eco?500:1500)&&e.w<3)continue;toastT=now;const direct=eco&&e.d<=1&&e.y-(W.acts.find(a=>a.id===e.r)?.y||0)<.5;if(eco&&!direct)A.sfx('eco');UI.toast(`<span>${UI.esc(e.t)}${eco&&!direct?`<small>${UI.echoOf(e)}</small>`:''}</span>`,{eco,click:()=>{if(eco)UI.DO.goact(e.r);UI.DO.ev(e.id)}})}}
  for(const k in W.marks)if(!mk[k]){mk[k]=1;const m=MARKS.find(m=>m[0]===k);if(m)UI.toast(`${ic('marcos')}<span><b>${m[1]}</b><small>${m[2]}</small></span>`,{click:()=>UI.openSide('marcos'),ms:6000})}}

/* ---------- nomes e falas ---------- */
function drawLabels(){const W=S.W,seen=new Set,show=!body.classList.contains('hide');if(show)for(const v of W.vil.values()){if(v.camp)continue;const s=R.toScreen(v.x,R.H(v.x,v.y)+(view.dist>40?2.2:3),v.y);if(!s.ok||s.x<-60||s.y<-20||s.x>innerWidth+60||s.y>innerHeight+20)continue;if(view.dist>80&&v.pop<14||view.dist<7)continue;seen.add(v.id);let e=labels.get(v.id);if(!e){e=document.createElement('button');e.className='lb';e.dataset.do='vil:'+v.id;e.tabIndex=-1;$('labels').append(e);labels.set(v.id,e)}const C=W.civ.get(v.civ),cap=capOf(C)===v.id,k=C.n+v.n+v.pop+C.col+Object.keys(C.war).length+cap+pa(C)+C.tit;if(e._k!==k){e._k=k;e.innerHTML=`<i class="dot" style="--k:${C.col}"></i>${cap&&C.tit?UI.ic('coroa'):cap&&pa(C)?UI.ic(CATS[pa(C)].i):''}${C.n}<em>${v.n}</em><span>${v.pop}</span>`;e.classList.toggle('war',Object.keys(C.war).length>0)}e.style.transform=`translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px) translate(-50%,-100%)`}
  for(const[k,e]of labels)if(!seen.has(k)){e.remove();labels.delete(k)}
  const on=new Set;if(show)for(const[t,l]of[['arm',W.arm],['nau',W.nau]])for(const a of l){if(t==='nau'&&(a.k==='comercio'||view.dist>95))continue;const s=R.toScreen(a.x,Math.max(R.H(a.x,a.y),W.sea)+(t==='arm'?1.9*clamp(view.dist/24,1,3):1.6),a.y);if(!s.ok||s.x<-60||s.y<-20||s.x>innerWidth+60||s.y>innerHeight+20)continue;const id=t+a.id;on.add(id);let e=mov.get(id);if(!e){e=document.createElement('button');e.className='lb mv '+t;e.dataset.do=t+':'+a.id;e.tabIndex=-1;$('labels').append(e);mov.set(id,e)}const C=W.civ.get(a.civ),n=t==='arm'?a.n||a.n0:a.crew.length,k=n+a.st;if(e._k!==k){e._k=k;e.style.setProperty('--k',C?.col||'#888');e.innerHTML=`${UI.ic(t==='arm'?'espada':'barco')}${n||''}`}e.style.transform=`translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px) translate(-50%,-100%)`}
  for(const[k,e]of mov)if(!on.has(k)){e.remove();mov.delete(k)}}
const caps=new Map();let capT=-9;function capOf(C){if(T0-capT>1){capT=T0;caps.clear()}if(!caps.has(C.id))caps.set(C.id,capital(C)?.id);return caps.get(C.id)}
function bubble(p,t,d=3.4,c=''){bubbles=bubbles.filter(b=>{if(b.p.id===p.id){b.e.remove();return false}return true});const e=document.createElement('div');e.className='bb '+c;e.textContent=t;$('bubbles').append(e);bubbles.push({p,e,t:d})}
function drawBubbles(dt){bubT-=dt;if(bubT<0){bubT=2.2;if(view.dist<30&&!paused){const l=[];for(const p of S.W.ppl.values())if(Math.hypot(p.x-view.x,p.y-view.z)<view.dist*.45&&!bubbles.some(b=>b.p===p))l.push(p);const p=view.follow&&Math.random()<.5&&!bubbles.some(b=>b.p.id===view.follow)?S.W.ppl.get(view.follow):l[Math.random()*l.length|0];if(p&&bubbles.length<4)bubble(p,UI.thought(p))}}
  bubbles=bubbles.filter(b=>{b.t-=dt;const s=R.toScreen(b.p.x,R.H(b.p.x,b.p.y)+.95,b.p.y);if(b.t<=0||!s.ok||view.dist>70){b.e.remove();return false}b.e.style.transform=`translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px) translate(-50%,calc(-100% - 8px))`;return true})}

/* ---------- mouse, toque e teclado ---------- */
const pts=new Map(),keys=new Set;let dragB=0,moved=0,paintT=0,pinch=null,hover=null;
const pan=(dx,dy)=>{const k=view.dist*.00155*(900/innerHeight),c=Math.cos(view.yaw),s=Math.sin(view.yaw),f=1/Math.max(.45,Math.sin(view.pitch));if((view.follow||G.track.on)&&Math.abs(dx)+Math.abs(dy)>1.5){view.follow=0;G.track.on=0}view.tx-=(dx*c+dy*f*s)*k;view.tz-=(-dx*s+dy*f*c)*k};
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('pointerdown',e=>{if(menu)return;cv.setPointerCapture(e.pointerId);document.activeElement?.blur?.();pts.set(e.pointerId,{x:e.clientX,y:e.clientY});moved=0;dragB=e.button;hover=e;if(pts.size===2){const[a,b]=[...pts.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y),a:Math.atan2(b.y-a.y,b.x-a.x),x:(a.x+b.x)/2,y:(a.y+b.y)/2};moved=99}else if(st.pow&&ACTS[st.pow].drag&&dragB===0&&e.pointerType==='mouse')paint(e,true)});
function paint(e,first){const k=st.pow,t=performance.now(),gap=k==='erguer'||k==='baixar'?150:190;if(!first&&t-paintT<gap)return;paintT=t;const g=R.groundAt(e.clientX,e.clientY);if(!g||g.x<0||g.z<0||g.x>=N||g.z>=N)return;if(first){joinK='';joinT=0}F.play(k,g.x,g.z,()=>act({k,x:g.x,y:g.z,drag:1}))}
cv.addEventListener('pointermove',e=>{hover=e;const p=pts.get(e.pointerId);if(!p||menu)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
  if(pts.size===2&&pinch){const[a,b]=[...pts.values()],d=Math.hypot(a.x-b.x,a.y-b.y),an=Math.atan2(b.y-a.y,b.x-a.x),x=(a.x+b.x)/2,y=(a.y+b.y)/2;view.td*=pinch.d/Math.max(20,d);let r=an-pinch.a;if(r>3)r-=6.283;if(r<-3)r+=6.283;view.tyaw+=r;pan(x-pinch.x,y-pinch.y);pinch={d,a:an,x,y};return}
  moved+=Math.abs(dx)+Math.abs(dy);if(moved<5)return;if(dragB===2){view.tyaw-=dx*.0055;view.tp+=dy*.0045;cv.classList.add('drag');coach('girar')}else if(dragB===0&&st.pow&&ACTS[st.pow].drag&&e.pointerType==='mouse')paint(e);else{pan(dx,dy);cv.classList.add('drag');coach('andar')}});
const up=e=>{const had=pts.delete(e.pointerId);if(pts.size<2)pinch=null;cv.classList.remove('drag');if(!had||menu||e.type==='pointercancel')return;if(moved<6){if(dragB===2){if(st.pow)G.power('')}else if(dragB===0)click(e)}};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
function click(e){const k=st.pow,g=R.groundAt(e.clientX,e.clientY),touch=e.pointerType!=='mouse';if(k==='voz'){const p=R.personAt(e.clientX,e.clientY,touch?34:26);if(p)UI.message(p.id);else UI.toast('<span>Clique em uma pessoa. Chegue mais perto se precisar.</span>');return}
  if(k){if(ACTS[k].drag&&!touch)return;if(g&&g.x>=0&&g.z>=0&&g.x<N&&g.z<N)cast(k,g.x,g.z);return}
  const p=view.dist<75&&R.personAt(e.clientX,e.clientY,touch?26:16);if(p){A.sfx('ui');UI.inspect({k:'per',id:p.id});if(view.follow&&view.follow!==p.id)view.follow=0;bubble(p,UI.thought(p));return}
  if(g){let m=null,d=9;for(const q of S.W.lm){const z=(q.x-g.x)**2+(q.y-g.z)**2,r=q.k==='dorme'?20:q.k==='ancia'?7:3;if(z<r&&z<d+11){m=q;d=z}}if(m&&!S.W.bt[S.at(g.x,g.z)]){A.sfx('ui');UI.inspect({k:'lug',id:m.id});return}}
  if(g){const b=sobre(g.x,g.z)||S.W.br.find(b=>{const[x,y,X,Y]=pontos(b);return g.x>x-.8&&g.x<X+.8&&g.z>y-.8&&g.z<Y+.8});if(b){A.sfx('ui');UI.inspect({k:'pon',id:b.id});return}}
  if(view.dist<48){const a=R.animalAt(e.clientX,e.clientY,touch?26:18);if(a){A.sfx('ui');UI.inspect({k:'bic',id:a.id});return}}
  if(g&&view.dist<62){const b=R.buildAt(e.clientX,e.clientY,g);if(b&&S.W.vil.has(b.vil)){A.sfx('ui');UI.inspect(b.t==='fogueira'?{k:'vil',id:b.vil}:{k:'bld',id:b.id});return}for(const v of S.W.vil.values())if(v.mu&&Math.abs(Math.hypot(g.x-v.x,g.z-v.y)-v.mu.r)<.7){A.sfx('ui');UI.inspect({k:'mu',id:v.id});return}}
  if(g)for(const[k,l]of[['nau',S.W.nau],['arm',S.W.arm]])for(const a of l)if((a.x-g.x)**2+(a.y-g.z)**2<(view.dist>40?9:3)){A.sfx('ui');UI.DO[k](a.id);return}
  if(g){let b=null,bd=view.dist>50?30:12;for(const v of S.W.vil.values()){if(v.camp)continue;const d=(v.x-g.x)**2+(v.y-g.z)**2;if(d<bd){bd=d;b=v}}if(b){A.sfx('ui');UI.inspect({k:'vil',id:b.id});return}}if(st.insp&&!view.follow)UI.inspect(null)}
cv.addEventListener('wheel',e=>{e.preventDefault();if(menu)return;const f=Math.exp(clamp(e.deltaY,-120,120)*.0016),o=view.td;view.td=clamp(view.td*f,3.2,125);if(!view.follow&&view.td<o){const g=R.groundAt(e.clientX,e.clientY);if(g){const k=1-view.td/o;view.tx+=(clamp(g.x,0,N)-view.tx)*k;view.tz+=(clamp(g.z,0,N)-view.tz)*k}}coach('zoom')},{passive:false});
// conta o que está dentro do círculo, para você saber em quem vai acertar antes de clicar
let liveT=0;function under(k,g){if(g.x<0||g.z<0||g.x>=N||g.z>=N)return'Fora do mundo.';const no=impede(k,g.x,g.z);if(no)return no;if(k==='voz')return'Chegue perto e escolha alguém.';const W=S.W,r2=Math.max(ACTS[k].r,1)**2,cs=new Map;let p=0,b=0;for(const q of W.ppl.values())if((q.x-g.x)**2+(q.y-g.z)**2<r2){p++;cs.set(q.civ,(cs.get(q.civ)||0)+1)}for(const q of W.bld.values())if(q.t!=='fogueira'&&(q.x-g.x)**2+(q.y-g.z)**2<r2)b++;const o=[p&&p+(p>1?' pessoas':' pessoa'),b&&b+(b>1?' construções':' construção')].filter(Boolean).join(' e '),c=[...cs].sort((a,b)=>b[1]-a[1]).slice(0,2).map(([i])=>W.civ.get(i)?.n).filter(Boolean).join(' e dos ');return o?`Dentro do círculo: ${o}${c?', dos '+c:''}.`:'Dentro do círculo: ninguém.'}
function keysMove(dt){const s=dt*620;if(!menu){if(keys.has('KeyW')||keys.has('ArrowUp'))pan(0,s);if(keys.has('KeyS')||keys.has('ArrowDown'))pan(0,-s);if(keys.has('KeyA')||keys.has('ArrowLeft'))pan(s,0);if(keys.has('KeyD')||keys.has('ArrowRight'))pan(-s,0);if(keys.has('KeyQ'))view.tyaw-=dt*1.6;if(keys.has('KeyE'))view.tyaw+=dt*1.6}
  if(G.track.on&&!menu){const a=S.W[G.track.k].find(q=>q.id===G.track.on);if(a){view.tx=a.x;view.tz=a.y}else G.track.on=0}
  const k=st.pow,u=R.U.ring.value;if(k&&hover&&!menu&&!ACTS[k].global){const g=R.groundAt(hover.clientX,hover.clientY);if(g){u.set(g.x,g.z,ACTS[k].r,1);if(T0-liveT>.12){liveT=T0;UI.live(under(k,g))}R.U.ringC.value.set({furia:'#ff6a4a',flora:'#9dff8a',comida:'#ff9ab0',bicho:'#ffd27a',terra:'#ffb36a',solo:'#e8f07a',dom:'#8ecbff'}[ACTS[k].g])}}else{const p=st.insp?.k==='per'&&S.W.ppl.get(st.insp.id);if(p&&!menu){u.set(p.x,p.y,.42,1);R.U.ringC.value.set('#ffe28a')}else u.w=0}}
addEventListener('keydown',e=>{const tx=/INPUT|TEXTAREA|SELECT/.test(e.target.tagName);if(e.code==='Escape'){e.preventDefault();esc();return}if(menu||tx||e.ctrlKey||e.metaKey||e.altKey)return;keys.add(e.code);const s=st.insp?.k==='per'&&S.W.ppl.has(st.insp.id)?st.insp.id:0;
  if(e.code==='Space'&&!e.repeat){e.preventDefault();setSpeed(paused?speed:-1)}else if(/^Digit[1-4]$/.test(e.code))setSpeed(+e.code[5]-1);else if(e.code==='KeyB'&&!e.repeat){cfg.bord=!cfg.bord;sync()}else if(e.code==='KeyH')body.classList.toggle('hide');else if(e.code==='KeyF'&&s)G.follow(view.follow===s?0:s);else if(e.code==='KeyM'&&s){e.preventDefault();UI.message(s)}});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());
function esc(){if(!$('modal').hidden)return UI.modal('');if(menu){const s=[...document.querySelectorAll('.screen')].find(s=>!s.hidden);if(s&&s.id!=='main')return show('main');if(playing)setMenu(false);return}if(body.classList.contains('hide'))return body.classList.remove('hide');if(st.pow)return G.power('');if(st.insp)return UI.inspect(null);if(st.side)return UI.openSide('');setMenu(true)}

/* ---------- tempo ---------- */
$('time').innerHTML=`<button data-s="-1" aria-label="Pausar" title="Pausar (Espaço)">${ic('pause')}</button>${SPEED.map((s,i)=>`<button data-s="${i}" title="Tecla ${i+1}">${s}×</button>`).join('')}<button data-s="m" aria-label="Menu" title="Menu (Esc)">${ic('menu')}</button>`;
$('time').onclick=e=>{const b=e.target.closest('[data-s]');if(!b)return;b.blur();b.dataset.s==='m'?setMenu(true):setSpeed(+b.dataset.s)};
function setSpeed(i){if(i<0)paused=!paused;else{paused=false;speed=i}for(const b of $('time').children){const s=b.dataset.s;b.classList.toggle('on',s==='-1'?paused:!paused&&+s===speed)}}

/* ---------- primeiros passos ---------- */
const STEPS=[['andar',matchMedia('(pointer:coarse)').matches?'Arraste para andar e junte ou abra dois dedos para mudar a distância.':'Arraste o mapa para andar e use a roda para chegar perto.'],['pessoa','Clique em alguém para conhecer a vida dessa pessoa.'],['poder','Escolha um poder aqui embaixo e use no mundo.'],['atos','Seu ato vai ter consequências por décadas. Abra Meus atos para acompanhar.']];let step=store.get('civ.guia',0);
function coach(k){if(k===-1)step=9;else if(k){const w=STEPS[step]?.[0];if(!(w===k||(w==='andar'&&k==='zoom')))return;step++}store.set('civ.guia',step);const s=STEPS[step],c=$('coach');c.hidden=!s;if(s)c.innerHTML=`<span>${s[1]}</span><button data-do="coach">Pular dicas</button>`}

/* ---------- menus e ajustes ---------- */
const show=id=>{for(const s of document.querySelectorAll('.screen'))s.hidden=s.id!==id};
function setMenu(on){menu=on;body.classList.toggle('inmenu',on);show(on?'main':'');$('quit').hidden=!(on&&playing);if(on){keys.clear();G.power('');$('play').textContent=playing||saved?'Continuar':'Jogar';save()}else{A.start();cv.focus?.();drawLabels()}}
function enter(){playing=true;lastEv=S.W.eid;mk={...S.W.marks};view.td=34;view.tp=.82;const v=[...S.W.vil.values()].filter(v=>!v.camp).sort((a,b)=>b.pop-a.pop)[0];if(v){view.tx=v.x;view.tz=v.y}setMenu(false);setSpeed(0);UI.hud();UI.dock();coach();saveT=T0}
$('play').onclick=()=>{if(playing)setMenu(false);else if(saved)enter();else $('new').onclick()};
$('quit').onclick=async()=>{await save();playing=false;UI.inspect(null);UI.openSide('');view.follow=0;view.td=62;view.tx=view.tz=N/2;setMenu(true)};
$('new').onclick=()=>{$('warn').hidden=!saved;show('create')};$('openSet').onclick=()=>show('settings');$('openKeys').onclick=()=>show('keys');for(const b of document.querySelectorAll('[data-back]'))b.onclick=()=>show('main');
const nPov=()=>+(document.querySelector('[name=pv]:checked')?.value||5),pvNote=()=>{const n=nPov(),k=+$('gente').value,t=n*k;$('genteO').textContent=k;const c=$('cap'),lim=[300,600,900].find(v=>v>=t*1.1)||900,up=+c.value<lim;if(up)c.value=lim;$('pvn').textContent=`O mundo começa com ${t} habitantes${n>1?` em ${n} povos`:' em um povo só'}.${up?` O limite subiu para ${lim}.`:''}${k<=10?' Um povo tão pequeno pode desaparecer cedo.':''}`;store.set('civ.povos',n);store.set('civ.gente',k)};{const n=store.get('civ.povos',5),r=document.querySelector(`[name=pv][value="${n}"]`);if(r)r.checked=true;$('gente').value=store.get('civ.gente',25);pvNote()}$('gente').oninput=$('cap').onchange=pvNote;$('peoples').onchange=pvNote;$('seed').oninput=e=>e.target.value=e.target.value.replace(/\D/g,'');
$('go').onclick=async()=>{$('go').textContent='Criando...';await wipe();await new Promise(r=>setTimeout(r,30));world({shape:$('shape').value,peoples:nPov(),gente:+$('gente').value,cap:+$('cap').value,...($('seed').value?{seed:+$('seed').value}:{})});$('go').textContent='Criar mundo';enter();save()};
function world(o){S.newWorld(o);ready()}
function ready(){UI.inspect(null);UI.openSide('');for(const e of labels.values())e.remove();labels.clear();for(const b of bubbles)b.e.remove();bubbles=[];view.follow=0;view.x=view.z=view.tx=view.tz=N/2;R.reset();acc=0}
function sync(){R.setRes(cfg.res==='auto'?autoK:cfg.res==='native'?'native':+cfg.res);R.setShadows(cfg.shadow);R.vis.bord=cfg.bord?1:0;A.set({vol:cfg.vol/100,music:cfg.music,mvol:cfg.mvol/100});$('fps').hidden=!cfg.showfps;for(const k of['res','capf'])$(k).value=cfg[k];for(const k of['showfps','shadow','cycle','music','bord'])$(k).checked=cfg[k];for(const k of['vol','mvol']){$(k).value=cfg[k];$(k+'O').textContent=cfg[k]+'%'}$('full').checked=!!document.fullscreenElement;store.set('civ.cfg',cfg)}
for(const k of['showfps','shadow','cycle','music','bord'])$(k).onchange=e=>{cfg[k]=e.target.checked;sync()};for(const k of['vol','mvol'])$(k).oninput=e=>{cfg[k]=+e.target.value;A.start();sync()};$('res').onchange=e=>{cfg.res=e.target.value;sync()};$('capf').onchange=e=>{cfg.capf=+e.target.value;sync()};
$('full').onchange=async e=>{try{e.target.checked?await document.documentElement.requestFullscreen():await document.exitFullscreen()}catch{}sync()};document.addEventListener('fullscreenchange',()=>{$('full').checked=!!document.fullscreenElement});
for(const e of['pointerdown','keydown'])addEventListener(e,()=>A.start(),{passive:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden)save();last=performance.now()});addEventListener('pagehide',save);

/* ---------- começo ---------- */
await R.load();R.init(cv);F.init();const old=await io('readonly',s=>s.get('mundo'));
if(old?.v===1&&old.ppl?.size){S.bind(old);saved=true;ready()}else world({peoples:5});
sync();setMenu(true);R.size();window.__civ={S,G,view,cfg,cast,act,setSpeed,tick,R,save,light:p=>phase=p};requestAnimationFrame(t=>{last=t;loop(t)});
