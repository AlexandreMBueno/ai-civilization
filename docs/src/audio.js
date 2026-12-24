// Sons e música feitos na hora, sem arquivos. Efeitos e música têm volumes separados.
let ac,fx,mus,echo,nb,amb={},next=0,bar=0,era=0,cfg={vol:.6,music:true,mvol:.5};
const now=()=>ac.currentTime,R=Math.random;
export function start(){if(ac){ac.state==='suspended'&&ac.resume();return}try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch{return}
  const out=ac.createDynamicsCompressor();out.connect(ac.destination);fx=ac.createGain();fx.connect(out);mus=ac.createGain();mus.connect(out);echo=ac.createDelay(1);echo.delayTime.value=.42;const fb=ac.createGain();fb.gain.value=.38;const lp=ac.createBiquadFilter();lp.frequency.value=1800;echo.connect(lp).connect(fb).connect(echo);echo.connect(mus);
  nb=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);const d=nb.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){const w=R()*2-1;b=(b+.02*w)/1.02;d[i]=b*2.4+w*.12}
  for(const[k,f,q]of[['mar',420,.4],['vento',760,.8],['chuva',3600,.4]]){const s=ac.createBufferSource();s.buffer=nb;s.loop=true;s.playbackRate.value=k==='chuva'?1.7:1;const g=ac.createGain(),l=ac.createBiquadFilter();l.type=k==='chuva'?'highpass':'bandpass';l.frequency.value=k==='chuva'?1200:f;l.Q.value=q;g.gain.value=0;s.connect(l).connect(g).connect(fx);s.start(0,R()*2);amb[k]=g}
  set(cfg);setInterval(sched,250)}
export function set(c){cfg={...cfg,...c};if(!ac)return;fx.gain.setTargetAtTime(cfg.vol**1.5*1.3,now(),.1);mus.gain.setTargetAtTime(cfg.music?cfg.mvol**1.5*.9:0,now(),.2)}
export function ambience({sea=0,high=0,night=0,rain=0,on=1}){if(!ac)return;const t=now(),w=(k,v)=>amb[k].gain.setTargetAtTime(v*on,t,.6);w('mar',.05+.3*sea*(.7+.3*Math.sin(t*.6)));w('vento',.05+.12*high);w('chuva',rain?.09:0);if(on&&!rain&&R()<.018*(1-high)){const f=night?3900+R()*500:2300+R()*1500,n=night?4:2+(R()*3|0);for(let i=0;i<n;i++)tone(f*(night?1:1+R()*.25),t+i*(night?.07:.13),night?.035:.09,'sine',night?.012:.022,night?1:.8+R()*.5)}}
export const setEra=e=>era=e;
function tone(f,t,d,type,v,bend=1,to=fx){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(bend!==1)o.frequency.exponentialRampToValueAtTime(Math.max(20,f*bend),t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+Math.min(.02,d*.2));g.gain.exponentialRampToValueAtTime(.0004,t+d);o.connect(g).connect(to);o.start(t);o.stop(t+d+.05);return g}
function noise(t,d,f0,f1,v,type='lowpass',at=.01){const s=ac.createBufferSource();s.buffer=nb;s.loop=true;const l=ac.createBiquadFilter();l.type=type;l.frequency.setValueAtTime(f0,t);l.frequency.exponentialRampToValueAtTime(f1,t+d);const g=ac.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+at);g.gain.exponentialRampToValueAtTime(.0004,t+d);s.connect(l).connect(g).connect(fx);s.start(t,R()*2);s.stop(t+d+.05)}
let lt=0;
export function sfx(k){if(!ac)return;const t=now();if((k==='terra'||k==='broto')&&t-lt<.12)return;lt=t;switch(k){
  case'raio':noise(t,.12,9000,2500,1.1,'highpass',.002);noise(t+.03,2.4,1600,60,1.5);noise(t+.35,2.2,500,50,.9);break;
  case'queda':noise(t,1.2,300,2600,.7,'bandpass',.9);tone(900,t,1.15,'sawtooth',.05,.25);break;
  case'impacto':noise(t,3.4,1400,35,2.2);tone(70,t,1.6,'sine',.9,.35);noise(t+.5,3,260,40,1);break;
  case'tremor':noise(t,4,160,40,2.4,'lowpass',.4);tone(42,t,3.4,'sine',.5,.8);break;
  case'onda':noise(t,4.2,300,1500,1.3,'lowpass',2.1);break;
  case'vento':noise(t,3.6,500,1100,.8,'bandpass',1.4);break;case'chuva':noise(t,2.6,3000,1500,.25,'highpass',.8);break;
  case'peste':tone(180,t,1.4,'triangle',.18,.5);tone(191,t,1.4,'triangle',.14,.48);break;
  case'bencao':[523,659,784,1047].forEach((f,i)=>tone(f,t+i*.09,1.6,'sine',.12));break;
  case'saber':[392,494,587,740,880].forEach((f,i)=>tone(f,t+i*.07,1.1,'triangle',.1));break;
  case'terra':noise(t,.5,320,90,.8);break;case'broto':tone(520+R()*160,t,.22,'triangle',.1,1.5);break;
  case'enxame':[176,183,191,204].forEach(f=>tone(f,t,2.6,'sawtooth',.035,1.06));noise(t,2.6,4200,3000,.12,'bandpass',.5);break;
  case'lobo':tone(330,t,1.5,'sine',.16,1.45);tone(334,t+.1,1.6,'triangle',.06,1.3);break;
  case'voz':tone(220,t,1.8,'sine',.16,1.02);tone(330,t+.04,1.8,'sine',.1,1.01);tone(440,t+.1,1.6,'sine',.06);break;
  case'eco':tone(880,t,.7,'sine',.07);tone(1318,t+.11,.9,'sine',.055);break;
  case'nada':noise(t,.6,500,120,.3);break;case'ui':tone(660,t,.07,'sine',.035)}}
/* música: acordes longos e uma kalimba que ganha camadas com as eras */
const CH=[[0,7,12,16,19],[-3,4,9,12,16],[-7,0,5,9,12],[-5,2,7,11,14],[0,7,14,16,21],[-8,4,8,11,16]],PE=[0,2,4,7,9,12,14,16,19];
const hz=n=>220*Math.pow(2,n/12);
function sched(){if(!cfg.music||ac.state!=='running')return;if(next<now())next=now()+.1;while(next<now()+1.5){const B=4.6,c=CH[[0,1,2,3,0,5,2,3][bar%8]];for(const n of c.slice(0,3+(era>1)+(era>3))){const o=ac.createOscillator(),g=ac.createGain(),l=ac.createBiquadFilter();o.type=era>4?'sawtooth':'triangle';o.frequency.value=hz(n-12)*(1+(R()-.5)*.004);l.frequency.value=era>4?620:900;g.gain.setValueAtTime(0,next);g.gain.linearRampToValueAtTime(.055,next+1.6);g.gain.linearRampToValueAtTime(0,next+B+1.4);o.connect(l).connect(g).connect(mus);o.start(next);o.stop(next+B+1.5)}
    let p=PE[(R()*PE.length)|0];for(let i=0;i<8;i++){if(R()<.52){const j=clampI(PE.indexOf(p)+((R()*5|0)-2));p=PE[j];const t=next+i*B/8+(R()*.02);const g=tone(hz(p+12),t,1.3,'sine',.075,1,mus);tone(hz(p+24),t,.35,'sine',.02,1,mus);g.connect(echo)}}
    if(era>1&&bar%2===0)for(const q of[0,.375,.75])tone(82,next+q*B,.4,'sine',.13,.55,mus);bar++;next+=B}}
const clampI=i=>i<0?0:i>8?8:i;
