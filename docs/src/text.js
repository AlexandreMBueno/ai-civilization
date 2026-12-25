// Nomes, tecnologias, frases e o entendimento das mensagens divinas.
export const TECHS=[
 {id:'fogo',n:'Fogo',era:0,req:[],d:'Aquece no inverno e afasta lobos.',risk:'Fogueiras podem incendiar a floresta.'},
 {id:'ervas',n:'Ervas medicinais',era:1,req:['fogo'],d:'Chás e curativos. A peste mata menos.',risk:'Só alivia, não impede o contágio.'},
 {id:'agri',n:'Agricultura',era:1,req:['fogo'],d:'Plantações alimentam muito mais gente.',risk:'O solo se esgota.'},
 {id:'ceram',n:'Cerâmica',era:1,req:['fogo'],d:'Celeiros e casas de barro.',risk:'Quem tem estoque vira alvo.'},
 {id:'roda',n:'Roda',era:1,req:['ceram'],d:'Todos andam e carregam mais.',risk:'Doenças também viajam mais rápido.'},
 {id:'bronze',n:'Bronze',era:2,req:['ceram'],d:'Ferramentas melhores e as primeiras armas.',risk:'Vizinhos armados se estranham.'},
 {id:'irrig',n:'Irrigação',era:2,req:['agri','ceram'],d:'Canais levam água às plantações, mesmo na seca.',risk:'Aldeias cheias precisam de mais terra.'},
 {id:'forte',n:'Muralhas',era:2,req:['bronze'],d:'Quem ataca a aldeia sofre para entrar.',risk:'Muros também separam os povos.'},
 {id:'escr',n:'Escrita',era:2,req:['agri'],d:'O saber não morre com os velhos.',risk:'Leis e impostos também ficam escritos.'},
 {id:'nav',n:'Navegação',era:2,req:['roda'],d:'Primeiro o barco a remo, depois a vela e o barco longo.',risk:'Povos distantes se encontram.'},
 {id:'med',n:'Medicina',era:3,req:['escr'],d:'Vidas longas e menos peste.',risk:'Mais bocas para alimentar.'},
 {id:'mat',n:'Alvenaria',era:3,req:['escr'],d:'Casas de pedra e monumentos.',risk:'Pedreiras devoram as montanhas.'},
 {id:'ferro',n:'Ferro',era:3,req:['bronze'],d:'Arados e espadas de ferro.',risk:'Guerras ficam mais mortais.'},
 {id:'filo',n:'Filosofia',era:3,req:['escr'],d:'Povos conversam antes de lutar.',risk:'Começam a duvidar de você.'},
 {id:'carav',n:'Caravelas',era:3,req:['nav','bronze'],d:'Caravelas e depois galeões cruzam o oceano.',risk:'Levam gente, ideias e pestes.'},
 {id:'polv',n:'Pólvora',era:4,req:['ferro'],d:'Exércitos quase imbatíveis.',risk:'Oficinas explodem.'},
 {id:'impr',n:'Imprensa',era:4,req:['filo'],d:'Ideias correm entre os povos.',risk:'Ideias dividem povos.'},
 {id:'sanea',n:'Saneamento',era:4,req:['med','mat'],d:'Água limpa. A peste se espalha bem menos.',risk:'Cidades maiores, mais bocas.'},
 {id:'vacina',n:'Vacina',era:5,req:['sanea','impr'],d:'Quase ninguém mais pega a peste.',risk:'Muito mais gente vive, e come.'},
 {id:'vapor',n:'Vapor',era:5,req:['ferro','mat'],d:'Fábricas multiplicam tudo.',risk:'A fumaça esquenta o mundo e o mar sobe.'},
 {id:'navap',n:'Navio a vapor',era:5,req:['carav','vapor'],d:'Navio de madeira com caldeira e roda de pás. Tudo fica perto.',risk:'Nenhuma ilha fica escondida.'},
 {id:'adubo',n:'Adubo',era:5,req:['vapor','irrig'],d:'Colheitas maiores e solo que não cansa.',risk:'Fartura repentina enche as cidades.'},
 {id:'eletr',n:'Eletricidade',era:5,req:['vapor'],d:'Cidades acesas e prédios altos.',risk:'Cidades grandes, pestes grandes.'},
 {id:'atomo',n:'Átomo',era:6,req:['eletr'],d:'Energia limpa e sem fim.',risk:'Basta um líder com raiva.'},
 {id:'comp',n:'Computação',era:6,req:['eletr','impr'],d:'Descobertas em ritmo acelerado.',risk:'Eles começam a simular coisas.'},
 {id:'ia',n:'Inteligência Artificial',era:7,req:['comp'],d:'Eles criam o próprio mundo de agentes.',risk:'Alguém lá dentro vai fazer perguntas.'}];
export const T=Object.fromEntries(TECHS.map(t=>[t.id,t]));
// Caminhos: servem de filtro e de vocação. Toda vocação ajuda em uma coisa e cobra em outra.
export const CATS={
 guerra:{n:'Guerra',i:'espada',v:'guerreiro',l:['bronze','forte','ferro','polv','atomo'],up:'Mais soldados, e mais fortes.',dn:'Vizinhos desconfiam e o estudo anda mais devagar.',t:'para a guerra',r:'começam a treinar todas as manhãs'},
 campo:{n:'Agricultura',i:'trigo',v:'agricultor',l:['agri','ceram','irrig','adubo'],up:'Colheitas bem maiores.',dn:'Lutam pior, e celeiro cheio atrai inveja.',t:'para a agricultura',r:'olham para a terra de outro jeito'},
 saude:{n:'Medicina',i:'bencao',v:'curandeiro',l:['ervas','med','sanea','vacina'],up:'Vivem mais e resistem à peste.',dn:'Lutam um pouco pior.',t:'para a medicina',r:'passam a cuidar uns dos outros'},
 tec:{n:'Tecnologia',i:'engrenagem',v:'inventor',l:['fogo','roda','mat','vapor','eletr','comp','ia'],up:'Descobrem e constroem mais rápido.',dn:'Menos gente cuidando da comida.',t:'para a tecnologia',r:'não param de fazer perguntas'},
 mar:{n:'Navegação',i:'barco',v:'navegador',l:['nav','carav','navap'],up:'Navios rápidos, que descobrem ilhas e fundam colônias.',dn:'Exército de terra um pouco mais fraco.',t:'para o mar',r:'não tiram os olhos do horizonte'},
 cult:{n:'Cultura',i:'cronica',v:'pensador',l:['escr','filo','impr'],up:'Fazem amigos com facilidade.',dn:'Exército fraco.',t:'para a cultura',r:'contam histórias até tarde em volta do fogo'}};
for(const k in CATS)for(const t of CATS[k].l)T[t].cat=k;
const pre=(t,s)=>{for(const r of T[t].req)if(!s.has(r)){s.add(r);pre(r,s)}return s};for(const k in CATS){const s=new Set;for(const t of CATS[k].l)pre(t,s);CATS[k].pre=s}
for(const t of['mat',...pre('mat',new Set)])CATS.guerra.pre.add(t);
for(const t of TECHS)t.all=[...pre(t.id,new Set)];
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
 ['reino','Reino','Um povo junta aldeias em volta de uma capital.'],
 ['imperio','Império','Um povo passa de 130 pessoas em cinco aldeias ou mais.'],
 ['muro','Portões fechados','Uma aldeia se cerca com medo dos vizinhos.'],
 ['batalha','Campo de batalha','Dois exércitos se encontram fora das aldeias.'],
 ['navio','Velas ao mar','Um navio parte para ver o que há além da costa.'],
 ['motor','Máquina a vapor','Um povo inventa o motor sozinho, depois de várias tentativas.'],
 ['alianca','Aliança','Dois povos prometem lutar juntos.'],
 ['tame','Bicho amigo','Um povo doma um animal pela primeira vez.'],
 ['wheat','Grão no chão','Alguém aprende a plantar observando trigo selvagem.'],
 ['wine','Um brinde','Uvas esquecidas viram vinho.'],
 ['mushroom','Visto de cima','Alguém come um cogumelo e percebe você.'],
 ['cave','Lá no escuro','Alguém entra em uma caverna para ver o que tem dentro.'],
 ['spring','Banho quente','Uma aldeia descobre águas que curam.'],
 ['sacred','Raízes e fé','Um povo passa a rezar para uma árvore gigante.'],
 ['treefall','Folhas no chão','Uma árvore sagrada cai.'],
 ['wakeup','Ele acordou','Um vulcão adormecido entra em erupção sozinho.'],
 ['gold','Febre do ouro','Uma aldeia fica rica, e todos os vizinhos ficam sabendo.'],
 ['whale','Presente do mar','Uma baleia encalhada alimenta uma aldeia.'],
 ['nowhale','Mar em silêncio','A última baleia do mundo morre.'],
 ['dolphin','Carona','Um golfinho salva alguém de se afogar.'],
 ['blown','Levado pelo vento','Um tornado carrega alguém até outro povo, com vida.'],
 ['island','Ilhados','Você cerca uma aldeia de água.'],
 ['eclipse','Meio-dia escuro','Um eclipse acaba com uma guerra.'],
 ['bridge','Do outro lado','Um povo termina uma ponte.'],
 ['brfall','Sem caminho','Uma ponte cai.'],
 ['brcut','Ninguém passa','Um povo derruba a própria ponte para segurar um exército.'],
 ['ped1','Eu ouvi','Você atende o pedido de uma aldeia.'],
 ['ped7','Sempre por perto','Você atende sete pedidos no mesmo mundo.'],
 ['parallel','E se?','Você visita um mundo paralelo.']];

// O que é cada construção: plural, ícone, para que serve e o que muda na aldeia.
export const OBRAS={
 casa:['casas','casa','Onde as famílias dormem e criam os filhos.','Cada casa abre espaço para mais gente nascer.'],
 roca:['plantações','trigo','A comida da aldeia nasce aqui.','Rende mais com chuva, terra boa e irrigação.'],
 celeiro:['celeiros','trigo','Guarda a colheita para os meses ruins.','A comida estraga menos. Se pegar fogo, a reserva some.'],
 oficina:['oficinas','obra','Ferramentas, consertos e experiências.','A aldeia constrói e aprende mais rápido.'],
 templo:['templos','templo','Lugar de rezar, agradecer ou pedir perdão.','A fé cresce e quem reza se cura melhor.'],
 torre:['torres de guarda','torre','Vigia o horizonte dia e noite.','Atira flechas em quem cerca a aldeia.'],
 escola:['escolas','cronica','Os mais velhos ensinam o que sabem.','O povo descobre coisas novas mais rápido.'],
 porto:['portos','barco','Daqui saem barcos de pesca, de comércio e de exploração.','Traz peixe e permite cruzar o mar.'],
 monumento:['monumentos','marcos','Uma história contada em pedra.','Aumenta o ânimo de quem mora perto.'],
 fabrica:['fábricas','engrenagem','Máquinas a vapor trabalhando sem parar.','Produz muito, e a fumaça esquenta o mundo.'],
 usina:['usinas','raio','A força do átomo acendendo as casas.','Energia para o povo inteiro, com um risco enorme.'],
 oraculo:['Oráculos','olho','Uma máquina que pensa.','Responde perguntas que ninguém fez ainda.'],
 quartel:['quartéis','espada','Onde os soldados treinam.','Os soldados desta aldeia lutam melhor.'],
 castelo:['castelos','castelo','A casa de quem governa, protegida por muralhas próprias.','Atira em quem ataca e deixa a aldeia bem mais difícil de tomar.'],
 palacio:['palácios','coroa','O coração do império.','Quase impossível de conquistar. Mostra a todos quem manda.'],
 moinho:['moinhos','engrenagem','O vento vira farinha.','As plantações da aldeia rendem mais.'],
 mercado:['mercados','mercado','Trocas, fofocas e gente de fora.','Entra um pouco de comida todo ano e a amizade com vizinhos cresce.'],
 hospital:['hospitais','bencao','Quem chega doente sai andando.','Cura os doentes e segura as pestes.'],
 estaleiro:['estaleiros','barco','Aqui nascem os navios grandes.','Permite viagens longas, comércio e colônias.'],
 lab:['casas dos inventores','saber','Gente curiosa desmontando tudo.','É aqui que tentam inventar o motor. Às vezes explode.'],
 catedral:['catedrais','templo','Uma torre que toca o céu, feita por gerações.','A fé e o ânimo do povo crescem muito.'],
 fonte:['praças reais','fonte','Água limpa no centro da cidade.','Deixa as pessoas mais felizes.'],
 ponte:['pontes','ponte','Um caminho por cima da água.','Liga terras separadas. Passam mercadores, amigos e também exércitos.'],
 muralha:['muralhas','muro','Ninguém entra sem ser visto.','Quem ataca precisa derrubar o muro antes de tomar a aldeia.']};
