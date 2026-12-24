// Nomes, tecnologias, frases e o entendimento das mensagens divinas.
export const TECHS=[
 {id:'fogo',n:'Fogo',era:0,req:[],d:'Aquece no inverno e afasta lobos.',risk:'Fogueiras podem incendiar a floresta.'},
 {id:'agri',n:'Agricultura',era:1,req:['fogo'],d:'Plantações alimentam muito mais gente.',risk:'O solo se esgota.'},
 {id:'ceram',n:'Cerâmica',era:1,req:['fogo'],d:'Celeiros e casas de barro.',risk:'Quem tem estoque vira alvo.'},
 {id:'roda',n:'Roda',era:1,req:['ceram'],d:'Todos andam e carregam mais.',risk:'Doenças também viajam mais rápido.'},
 {id:'bronze',n:'Bronze',era:2,req:['ceram'],d:'Ferramentas melhores e as primeiras armas.',risk:'Vizinhos armados se estranham.'},
 {id:'escr',n:'Escrita',era:2,req:['agri'],d:'O saber não morre com os velhos.',risk:'Leis e impostos também ficam escritos.'},
 {id:'nav',n:'Navegação',era:2,req:['roda'],d:'Barcos levam colonos além do mar.',risk:'Povos distantes se encontram.'},
 {id:'med',n:'Medicina',era:3,req:['escr'],d:'Vidas longas e menos peste.',risk:'Mais bocas para alimentar.'},
 {id:'mat',n:'Alvenaria',era:3,req:['escr'],d:'Casas de pedra e monumentos.',risk:'Pedreiras devoram as montanhas.'},
 {id:'ferro',n:'Ferro',era:3,req:['bronze'],d:'Arados e espadas de ferro.',risk:'Guerras ficam mais mortais.'},
 {id:'filo',n:'Filosofia',era:3,req:['escr'],d:'Povos conversam antes de lutar.',risk:'Começam a duvidar de você.'},
 {id:'polv',n:'Pólvora',era:4,req:['ferro'],d:'Exércitos quase imbatíveis.',risk:'Oficinas explodem.'},
 {id:'impr',n:'Imprensa',era:4,req:['filo'],d:'Ideias correm entre os povos.',risk:'Ideias dividem povos.'},
 {id:'vapor',n:'Vapor',era:5,req:['ferro','mat'],d:'Fábricas multiplicam tudo.',risk:'A fumaça esquenta o mundo e o mar sobe.'},
 {id:'eletr',n:'Eletricidade',era:5,req:['vapor'],d:'Cidades acesas e prédios altos.',risk:'Cidades grandes, pestes grandes.'},
 {id:'atomo',n:'Átomo',era:6,req:['eletr'],d:'Energia limpa e sem fim.',risk:'Basta um líder com raiva.'},
 {id:'comp',n:'Computação',era:6,req:['eletr','impr'],d:'Descobertas em ritmo acelerado.',risk:'Eles começam a simular coisas.'},
 {id:'ia',n:'Inteligência Artificial',era:7,req:['comp'],d:'Eles criam o próprio mundo de agentes.',risk:'Alguém lá dentro vai fazer perguntas.'}];
export const T=Object.fromEntries(TECHS.map(t=>[t.id,t]));
export const ERAS=['Idade da Pedra','Era das Colheitas','Era do Bronze','Era Clássica','Era da Pólvora','Era Industrial','Era Atômica','Era das Máquinas'];

const LANGS=[
 {c:['k','r','t','n','m','v'],v:['a','u','o'],e:['ru','kar','to','na','vu'],x:['','n','r']},
 {c:['l','s','n','f','m','v'],v:['e','i','a'],e:['iel','lis','na','mir','sea'],x:['','l','n']},
 {c:['d','g','b','r','h','th'],v:['o','a','e'],e:['gard','dor','ben','rok','ha'],x:['r','n','']},
 {c:['p','t','j','c','m','y'],v:['a','i','u'],e:['mi','tuba','yara','ci','pora'],x:['','','ra']},
 {c:['z','x','q','sh','l','t'],v:['i','a','e'],e:['zin','xai','qel','tash','li'],x:['','n','']},
 {c:['w','n','l','b','m','s'],v:['a','o','i'],e:['wo','bani','mosi','lani','sa'],x:['','','n']},
 {c:['f','h','j','sk','v','l'],v:['y','o','a'],e:['heim','vik','fjor','ska','lyn'],x:['r','','n']}];
export const COLS=['#e2483d','#2f86e0','#f2b11c','#8b51d6','#1fa77a','#ef7fb0','#f07a24','#38bcd4','#9aa62a','#6b5a4e','#c43a86','#5a6be0'];
const cap=s=>s[0].toUpperCase()+s.slice(1);
const pk=(r,a)=>a[Math.floor(r()*a.length)];
export function word(r,l,n){const L=LANGS[l%LANGS.length];let s='';for(let i=0;i<n;i++)s+=pk(r,L.c)+pk(r,L.v);return s+pk(r,L.x)}
export const civName=(r,l)=>cap(word(r,l,r()<.7?2:1)+(r()<.5?pk(r,['s','ri','n',''])||'':''));
export const placeName=(r,l)=>cap(word(r,l,r()<.65?1:2)+pk(r,LANGS[l%LANGS.length].e));
export const persName=(r,l,s)=>{let w=word(r,l,r()<.75?2:1).replace(/[rn]$/,'');if(w.length<3)w+=pk(r,LANGS[l%LANGS.length].c)+'a';w=w.replace(/[aeiouy]$/,'');return cap(w+(s?pk(r,['o','u','or','an','ek']):pk(r,['a','ia','i','ena','é'])))};
export const g=(p,s)=>s.replace(/@/g,p.s?'o':'a');          // concorda com a pessoa: "nascid@"
const J={farmer:['agricultora','agricultor'],gather:['coletora','coletor'],hunter:['caçadora','caçador'],fisher:['pescadora','pescador'],wood:['lenhadora','lenhador'],miner:['mineira','mineiro'],builder:['construtora','construtor'],scholar:['estudiosa','estudioso'],priest:['sacerdotisa','sacerdote'],soldier:['guerreira','guerreiro'],trader:['mercadora','mercador'],leader:['líder','líder'],child:['criança','criança'],elder:['anciã','ancião'],none:['sem ofício','sem ofício']};
export const jobName=p=>(J[p.job]||J.none)[p.s?1:0];

export const INTENTS=[
 ['evac',/\b(fuj|foge|fugir|corr[ae]|perigo|cuidado|evacu|saiam|v[aã]o embora|vulc|tsunami|onda|meteoro|abrig)/,'fugir do perigo'],
 ['peace',/\b(paz|perdo|am[ae]m?[- ]|amizade|amig|n[aã]o lut|pare(m)? de lut|fim da guerra|tr[eé]gua|alian)/,'buscar a paz'],
 ['war',/\b(guerra|atac|ataq|lut[ae]|conquist|invad|destru|vingan|esmag|domin)/,'ir à guerra'],
 ['kill',/\b(mat(e|ar|em)\b|assassin|elimin|sacrifi)/,'matar alguém'],
 ['lead',/\b(lider|rei\b|rainha|govern|trono|poder|coroa|revolu|golpe)/,'tomar o poder'],
 ['found',/\b(fund|nova (cidade|aldeia|terra)|coloni|recome|parta|migr)/,'fundar uma nova aldeia'],
 ['explore',/\b(explor|v[aá] (para|pro|ao|a)|norte|sul|leste|oeste|viaj|descubra|procur|mar\b|barco|naveg)/,'explorar terras distantes'],
 ['temple',/\b(templo|rez|ora[rç]|reze|adore|f[eé]\b|deus|religi|igreja|altar|monumento|est[aá]tua)/,'erguer um templo'],
 ['study',/\b(estud|invent|pens[ae]|aprend|ci[eê]ncia|tecnolog|descob|escrev|ensin|livro|ferramenta)/,'inventar algo novo'],
 ['food',/\b(plant|comid|colh|fome|alimen|fazend|cultiv|ca[cç]|pesc|trabalh)/,'cuidar da comida'],
 ['build',/\b(constru|casa|muro|torre|cidade|ergu|obra)/,'construir'],
 ['love',/\b(cas[ae]r?|namor|filh|fam[ií]lia|beij|paix[aã]o|amor)/,'formar família'],
 ['truth',/\b(simula|jogo|n[aã]o [eé] real|agente|matrix|c[oó]digo|programa|intelig[eê]ncia artificial|\bia\b|computador|criador)/,'a verdade sobre o mundo'],
 ['nice',/\b(oi|ol[aá]|parab|te amo|obrigad|bom dia|voc[eê] [eé]|gosto|feliz|calma|coragem|for[cç]a)/,'uma saudação']];
export function readMsg(t){const s=' '+t.toLowerCase()+' ';for(const[k,re]of INTENTS)if(re.test(s))return k;return ''}
export const intentName=k=>(INTENTS.find(i=>i[0]===k)||[])[2]||'algo que não entendeu';

export const MARKS=[
 ['fire','Primeira chama','Um povo domina o fogo.'],
 ['farm','Pão','Um povo aprende a plantar.'],
 ['town','Cidade','Uma aldeia passa de 40 habitantes.'],
 ['metro','Metrópole','Uma aldeia passa de 80 habitantes.'],
 ['hundreds','Centenas','O mundo passa de 300 habitantes.'],
 ['war','Primeira guerra','Dois povos entram em guerra.'],
 ['peace','Trégua','Uma guerra acaba em paz.'],
 ['conquer','Bandeira trocada','Uma aldeia é conquistada.'],
 ['split','Cisma','Um povo se divide em dois.'],
 ['extinct','Fim de um povo','Um povo desaparece para sempre.'],
 ['sea','Além do mar','Colonos fundam uma aldeia em outra terra.'],
 ['prophet','Profeta','Alguém passa a falar em seu nome.'],
 ['mad','Vozes demais','Alguém é expulso por ouvir você.'],
 ['spoiled','Mimados','Um povo para de trabalhar e espera seus presentes.'],
 ['offering','Oferenda','Um povo queima a própria comida por medo de você.'],
 ['doubt','Sem deuses','Um povo deixa de acreditar em você.'],
 ['skyfire','Presente do céu','Um raio seu ensina o fogo a alguém.'],
 ['skyiron','Ferro do céu','Seu meteoro ensina um povo a trabalhar o metal.'],
 ['ash','Cinza fértil','A terra de um vulcão volta a dar vida.'],
 ['nowolf','Sem predadores','Os lobos somem do mundo.'],
 ['nodeer','Floresta vazia','Os cervos somem do mundo.'],
 ['century','Vida longa','Alguém chega aos 100 anos.'],
 ['chain','Efeito dominó','Um ato seu gera uma cadeia de 5 consequências.'],
 ['sealevel','Maré alta','O mar sobe e engole uma construção.'],
 ['boom','Oficina pelos ares','A pólvora explode antes da hora.'],
 ['nuke','O botão','Um líder usa o átomo na guerra.'],
 ['ia','Mundo dentro do mundo','Um povo cria a própria inteligência artificial.'],
 ['parallel','E se?','Você visita um mundo paralelo.']];
