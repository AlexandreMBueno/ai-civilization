// O mundo paralelo roda aqui, sem travar o jogo.
import * as S from './sim.js';
import {rerun,summary} from './acts.js';
import {mini} from './mini.js';
onmessage=({data:{snap,skip,acts,until}})=>{let t=0;for(const w of rerun(snap,skip,acts,until)){const n=performance.now();if(n-t>90){t=n;postMessage({hist:w.hist.map(h=>[h.y,h.n]),k:(w.tick-snap.t0)/(until-snap.t0)})}}
  postMessage({done:1,hist:S.W.hist.map(h=>[h.y,h.n]),sum:summary(),map:mini(S.W)})};
