// Roda anos sem tela para conferir o equilíbrio:  node tools/run.mjs [anos] [semente] [eventos]
import * as S from '../docs/src/sim.js';
const Y=+(process.argv[2]||300),s=+(process.argv[3]||1),L=+(process.argv[4]||0);
const w=S.newWorld({seed:s*991,shape:['continente','dois','arquipelago'][s%3],peoples:5});const t=Date.now();const out=[];
for(let i=1;i<=Y*S.TPY;i++){S.step();if(i%Math.round(S.TPY*Y/8)===0){const c=[...w.civ.values()].filter(c=>!c.end);out.push(`y${Math.round(w.year)} pop${w.ppl.size} vil${w.vil.size} civ${c.length} tech${c.map(c=>Object.keys(c.tech).length)} d${w.an.filter(a=>a.k==='d').length} w${w.an.filter(a=>a.k==='w').length} t${w.res.filter(r=>r===1).length} sea${w.sea.toFixed(2)} rel${c.flatMap(a=>Object.values(a.rel).map(r=>r.toFixed(1))).slice(0,12)}`)}}
console.log('#',s,w.shape,(Date.now()-t)+'ms',((Date.now()-t)/(Y*S.TPY)).toFixed(3)+'ms/tick');console.log(out.join('\n'));
const k={};for(const e of w.evs)k[e.k]=(k[e.k]||0)+1;console.log(JSON.stringify(k),Object.keys(w.marks).join(','));const h={};for(const d of w.dead.values()){const n=d.how.replace(/ (contra|na queda|de [A-Z]).*/,'').replace(/atacando.*/,'atacando');h[n]=(h[n]||0)+1}console.log(JSON.stringify(h));
if(L)console.log(w.evs.slice(-L).map(e=>Math.round(e.y)+' '+e.t).join('\n'));
