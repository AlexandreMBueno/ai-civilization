// Pontes que os povos erguem sobre rios e braços de mar, e os pedidos que eles fazem a você.
import * as S from './sim.js';
import {BI} from './vida.js';
const N=128,NN=N*N,rnd=()=>S.rnd(),clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,d2=(a,b,c,d)=>(a-c)**2+(b-d)**2,has=(c,t)=>S.has(c,t);
export const pon=new Uint8Array(NN);
const tile=(b,k)=>(b.y+(b.d?k:0))*N+b.x+(b.d?0:k);
// marca no mapa por onde dá para andar em cima (refeito sempre que o terreno muda)
export function marca(){pon.fill(0);const l=S.W.br||[];l.forEach((b,q)=>{if(b.p>=1&&q<255)for(let k=0;k<b.n;k++)pon[tile(b,k)]=q+1})}
export const pontos=b=>[b.x+.5,b.y+.5,b.x+.5+(b.d?0:b.n-1),b.y+.5+(b.d?b.n-1:0)];
// altura do tabuleiro acima do mar, para um ponto da ponte
export function altura(b,x,y){const W=S.W,[x0,y0,x1,y1]=pontos(b),t=clamp(b.d?(y-y0)/(y1-y0):(x-x0)/(x1-x0)),h0=Math.max(W.h[tile(b,0)],W.sea+.12),h1=Math.max(W.h[tile(b,b.n-1)],W.sea+.12);return Math.max(W.sea+.3*Math.min(1,Math.min(t,1-t)*6),h0+(h1-h0)*t)+Math.sin(t*Math.PI)*Math.min(.5,.1+b.n*.035)+.04}
export const sobre=(x,y)=>{const q=pon[S.at(x,y)];return q?S.W.br[q-1]:null};
const vao=C=>has(C,'ferro')?14:has(C,'mat')?10:6;
const agua=i=>S.W.h[i]-S.W.sea<-.05,terra=i=>{const h=S.W.h[i]-S.W.sea;return h>.05&&S.W.h[i]<4&&S.W.lava[i]<=0&&!(S.W.bt[i]&&S.W.bld.get(S.W.bt[i])?.t!=='roca')};
// procura a melhor travessia perto da aldeia: liga terras separadas, ou poupa quem já atravessa a pé dentro d'água
function acha(v,C,pedido){const W=S.W,R=pedido?22:15,r0=S.reg[S.at(v.x,v.y)],mx=vao(C)+(pedido?2:0);let b=null,bs=pedido?60:32,ro=10;const wr=(x,y)=>{let m=0;for(let a=-1;a<=1;a++)for(let c=-1;c<=1;c++)m=Math.max(m,W.wear[(y+a)*N+x+c]);return m},dono=new Set;for(const q of W.vil.values())if(!q.camp)dono.add(S.reg[S.at(q.x,q.y)]);
  for(let y=Math.max(3,v.y-R|0);y<=Math.min(N-4,v.y+R);y++)for(let x=Math.max(3,v.x-R|0);x<=Math.min(N-4,v.x+R);x++){const i=y*N+x;if(!terra(i)||S.reg[i]!==r0)continue;const D=Math.hypot(x-v.x,y-v.y);for(let q=0;q<4;q++){const dx=[1,0,-1,0][q],dy=[0,1,0,-1][q];let n=0,X=x+dx,Y=y+dy,f=0;while(X>2&&Y>2&&X<N-3&&Y<N-3&&agua(Y*N+X)&&n<=mx){if(W.h[Y*N+X]-W.sea<=-.42)f++;n++;X+=dx;Y+=dy}const j=Y*N+X;if(n<2||n>mx||X<3||Y<3||X>N-4||Y>N-4||!terra(j))continue;const r1=S.reg[j],nova=r1!==r0;if(nova&&(S.regN[r1]||0)<70)continue;const w=Math.min(wr(x,y),wr(X,Y));if(!nova&&!pedido&&w<.12&&f<2)continue;
      const s=n*1.3+D*.5-(nova?dono.has(r1)?12:5:0)-w*8;if(s>=bs)continue;if(!nova&&w<.12){if(ro--<=0)continue;const l=S.route(x,y,X,Y,0,2500);if(l&&l.length<n*3+12)continue}const e={x:dx<0||dy<0?X:x,y:dx<0||dy<0?Y:y,d:dy?1:0,n:n+2};const cx=(x+X)/2,cy=(y+Y)/2;if(W.br.some(o=>{const[a,c,g,h]=pontos(o);return d2((a+g)/2,(c+h)/2,cx,cy)<90}))continue;bs=s;b={...e,nova}}}return b}
export function ergue(C,v,c=0,pedido=0){const W=S.W;if(W.br.length>=18)return null;const a=acha(v,C,pedido);if(!a)return null;const lv=has(C,'mat')&&v.st.s>=8+a.n?1:0;if(!pedido){const m=lv?'s':'w',q=lv?8+a.n:8+a.n*1.3;if(v.st[m]<q)return null;v.st[m]-=q}
  const b={id:W.bid2=(W.bid2||0)+1,x:a.x,y:a.y,d:a.d,n:a.n,civ:C.id,v:v.id,p:.02,lv,c,y0:W.year,nova:a.nova};W.br.push(b);for(let k=0;k<b.n;k++){const i=tile(b,k);W.res[i]=0;W.amt[i]=0}const[x0,y0]=pontos(b);b.e=S.ev('ponte',`${v.n} começou a construir uma ponte de ${lv?'pedra':'madeira'}.`,{c,x:x0,y:y0,v:v.id,civ:C.id});return b}
export function cai(b,c,txt){const W=S.W;W.br=W.br.filter(q=>q!==b);const[a,e,f,g]=pontos(b),x=(a+f)/2,y=(e+g)/2,C=W.civ.get(b.civ);if(txt)S.ev('ponte',txt,{c,x,y,civ:b.civ,w:2});if(C&&c)S.tag(C,'perda',c);(W.fx||=[]).push(['boom',x,y]);S.rebuild()}
export function dano(x,y,r,e){for(const b of[...S.W.br]){const[a,c,f,g]=pontos(b);let m=1e9;for(let k=0;k<=8;k++)m=Math.min(m,d2(a+(f-a)*k/8,c+(g-c)*k/8,x,y));if(m<(r+.6)**2){S.mark('brfall');cai(b,e,b.p>=1?'A ponte caiu. Agora cada lado está por sua conta.':'A ponte nem chegou a ficar pronta.')}}}
export function passo(){const W=S.W;if(W.tick%20!==7)return;
  for(const b of[...W.br]){const t0=tile(b,0),t1=tile(b,b.n-1);if([t0,t1].some(i=>W.h[i]-W.sea<-.1||W.h[i]>5.5)){cai(b,W.landc?.[0]||0,'O chão mudou e a ponte desabou.');continue}
    const C=W.civ.get(b.civ),v=W.vil.get(b.v);if(b.p<1){if(!C||C.end||!v){cai(b,0,'');continue}b.p+=.028+Math.min(.03,v.pop*.0006);if(b.p>=1){b.p=1;S.rebuild();S.mark('bridge');const[a,c,f,g]=pontos(b),X=Math.abs(a-v.x)+Math.abs(c-v.y)>Math.abs(f-v.x)+Math.abs(g-v.y)?[a,c]:[f,g];let o=null,d=1600;for(const q of W.vil.values()){if(q.id===v.id||q.camp)continue;const z=d2(q.x,q.y,X[0],X[1]);if(z<d&&S.reg[S.at(q.x,q.y)]===S.reg[S.at(X[0],X[1])]){d=z;o=q}}
        const e=S.ev('ponte',o?`A ponte ficou pronta. Agora dá para ir a pé de ${v.n} até ${o.n}.`:`${v.n} terminou a ponte. Há terra nova do outro lado.`,{c:b.c||b.e,x:X[0],y:X[1],v:v.id,civ:C.id,w:2});b.e=e;S.tag(C,'ponte',e);C.know+=3;if(o&&o.civ!==C.id){const Q=W.civ.get(o.civ);if(C.rel[Q.id]===undefined)S.contact(C,Q,e,{x:X[0],y:X[1]});else if(!C.war[Q.id])C.rel[Q.id]=Q.rel[C.id]=clamp(C.rel[Q.id]+.12,-1,1)}}
      continue}
    // em guerra, quem está com medo derruba a própria ponte antes que o inimigo passe
    if(!C||C.end)continue;for(const A of W.arm){if(A.civ===C.id||!C.war[A.civ]||A.st!=='marcha'||!A.path||A.sea)continue;let usa=false;for(let k=A.pi;k<A.path.length&&k<A.pi+40;k++)if(pon[A.path[k]]&&W.br[pon[A.path[k]]-1]===b){usa=k-A.pi;break}if(usa===false||usa<4||rnd()>.05+(C.medo||0)*.12)continue;S.mark('brcut');A.path=null;cai(b,C.war[A.civ].e||0,`Os ${C.n} derrubaram a própria ponte para segurar os ${W.civ.get(A.civ).n}.`);break}}}
export function civ(C,vs){const W=S.W;if(!has(C,'roda')||W.year<(C.py||0))return;C.py=W.year+2.2+rnd();const v=vs[rnd()*vs.length|0];if(!v||v.pop<13||W.br.filter(b=>b.civ===C.id).length>=1+vs.length*.7||W.br.some(b=>b.civ===C.id&&b.p<1))return;ergue(C,v,S.cz(C,'t_roda','rumo'))}

/* ---------- pedidos: de vez em quando uma aldeia pede ajuda a quem está no céu ---------- */
const PEDE={
 chuva:{ok:['chuva','rio','lago','fertil'],p:'chuva',t:v=>'Nossas plantações estão morrendo de sede. Mande chuva.',s:v=>(S.W.bld&&(v.st.f<v.pop*.45))},
 comida:{ok:['fruto','macieira','trigo','uva','cogumelo','cervo','gado','peixe','lhama','flores'],p:'fruto',t:v=>'Estamos com fome. Mande algo para comer.',s:v=>v.fam||v.st.f<v.pop*.3},
 cura:{ok:['bencao','erva','termas'],p:'erva',t:v=>'Muita gente ficou doente. Ajude a gente a se curar.',s:(v,C,F)=>F.filter(p=>p.sick).length>2},
 lobo:{ok:['cao','raio','bencao'],p:'cao',t:v=>'Os lobos rondam a aldeia toda noite. Temos medo.',s:v=>S.W.an.filter(a=>a.k==='w'&&d2(a.x,a.y,v.x,v.y)<200).length>2},
 guerra:{ok:['bencao','eclipse','raio','tornado','terremoto','meteoro','vulcao','sagrada'],p:'bencao',t:v=>'O inimigo está a caminho. Fique do nosso lado.',s:(v,C)=>Object.keys(C.war).length>0},
 mata:{ok:['mata','pinheiro','carvalho','palmeira','bambu','cerejeira'],p:'carvalho',t:v=>'Já não há árvores por perto. Precisamos de madeira.',s:v=>v.rl[1]?.length<8},
 cavalo:{ok:['cavalo'],p:'cavalo',t:v=>'Sonhamos com bichos que correm como o vento. Eles existem?',s:(v,C)=>!C.dm?.h&&v.pop>14},
 flor:{ok:['flores','cerejeira','sagrada'],p:'flores',t:v=>'Nossas crianças nunca viram uma flor. Mostre a elas.',s:v=>(v.bel||0)<2&&v.pop>14},
 pedra:{ok:['minerio','ouro','montanha','caverna'],p:'minerio',t:v=>'Queremos construir algo grande, mas falta pedra.',s:v=>v.pop>18&&v.st.s<8&&(v.rl[3]?.length||0)<3}};
export function pedidos(){const W=S.W;if(W.tick%30!==11)return;const P=W.ped;if(P){const v=W.vil.get(P.v),C=v&&W.civ.get(v.civ);if(!v||!C||C.end){W.ped=null;return}if(W.year<P.fim)return;W.ped=null;W.pn=(W.pn||0)+1;C.love=clamp(C.love-.05);for(const p of S.folk.get(v.id)||[])p.faith=clamp(p.faith-.06);S.ev('pedido',`${v.n} esperou, mas ninguém respondeu ao pedido.`,{x:v.x,y:v.y,v:v.id,civ:C.id,w:2});return}
  if(W.year<2||W.year<(W.py||3)||rnd()>.12)return;const l=[...W.vil.values()].filter(v=>!v.camp&&v.pop>7);for(let q=0;q<6&&l.length;q++){const v=l[rnd()*l.length|0],C=W.civ.get(v.civ),F=S.folk.get(v.id)||[],ks=Object.keys(PEDE).filter(k=>PEDE[k].s(v,C,F));if(!ks.length)continue;const k=ks[rnd()*ks.length|0],p=F.filter(p=>!p.gone&&W.year-p.b>8)[rnd()*F.length|0]||F[0];if(!p)continue;W.py=W.year+7+rnd()*5;W.ped={id:(W.pid=(W.pid||0)+1),k,v:v.id,p:p.id,pn:p.n,t:PEDE[k].t(v),y:W.year,fim:W.year+4.5,pow:PEDE[k].p};return}}
export const aceita=k=>PEDE[k]?.ok||[];
export function atende(a,e){const W=S.W,P=W.ped;if(!P||!PEDE[P.k].ok.includes(a.k))return;const v=W.vil.get(P.v),C=v&&W.civ.get(v.civ);if(!v||!C||a.k!=='eclipse'&&d2(v.x,v.y,a.x||0,a.y||0)>330)return;W.ped=null;W.pok=(W.pok||0)+1;W.py=W.year+5+rnd()*4;C.love=clamp(C.love+.14);C.fear=clamp(C.fear-.05);C.seen=1;C.ath=0;for(const p of S.folk.get(v.id)||[])p.faith=clamp(p.faith+.25);v.st.f+=6;v.st.w+=8;v.st.s+=6;S.mark('ped1');if(W.pok>=7)S.mark('ped7');S.tag(C,'fe',S.ev('pedido',`${P.pn} pediu, e você ouviu. ${v.n} inteira está em festa.`,{c:e,x:v.x,y:v.y,v:v.id,civ:C.id,w:3}));v.fes=W.year;if(W.pok%3===0)v.forced.push(['templo',e,W.year+12])}
