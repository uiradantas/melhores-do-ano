/* Base comum das três páginas: roteiro, conteúdo, desenhos e conversa com o Apps Script. Precisa de pecas.js antes. */
const MA=(()=>{
const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const slug=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,80)||'x';
const [N,C,B,Y,G,R,K]=['#0A1A4F','#FAF6E4','#0033CC','#F6C102','#049F43','#F50000','#262626'];

/* ---------- roteiro ---------- */
const BLOCKS=['Sobrevivência','Trabalho','Troféus da casa','Grandes prêmios'], BC=[G,B,Y,R];
const AW=[
 [0,'baiao','Troféu','Saudade de um Baião','A culinária chinesa tem mais de cinco mil anos de história. Este prêmio vai pra quem olhou pra tudo isso e perguntou se tinha farofa.',['Arlan','Renata','Juvenal']],
 [0,'caixa','Troféu','Orgulho da Shopee','Eles foram em missão cultural e voltaram em missão logística.',['Uirá','Renata e Luana','Juracy']],
 [0,'post','Troféu','Correspondente Internacional','Se não postou, não aconteceu. E com essas três pessoas, aconteceu tudo.',['Marisa','Arlan','Renata']],
 [0,'fim','Troféu','Inimigo do Fim','Toda noite tem uma hora em que o corpo pede cama. Os indicados não conhecem essa hora.',['Luana','Marisa','Juvenal']],
 [1,'guanxi','Troféu','Guanxi de Ouro','Guanxi é a arte chinesa de cultivar relações. No Ceará a gente chama de conhecer todo mundo.',['Luana','Juracy','Rodrigo']],
 [1,'marca','Troféu','Orgulho do Patrocinador','Onde você via uma paisagem, eles viam um espaço pra logomarca.',['Renata','Uirá','Rayane']],
 [1,'clt','Troféu','CLT de Xangai','Atravessaram o planeta pra conhecer uma tomada, uma mesa e um notebook.',['Arlan','Denor','Claudinha']],
 [1,'cracha','Troféu','Turista de Crachá','O crachá estava no pescoço. A pessoa, no passeio.',['Minc','Tauí','Monique']],
 [2,'junim','Troféu','Junim','',['Rodrigo','','']],
 [2,'dede','Troféu','Dedé','',['Luana','Marisa','Uirá']],
 [2,'toinha','Troféu','Toinha','',['Arlan','Ana Bia','Rodrigo']],
 [2,'notme','Categoria','Duolingo','Premiação para quem hablou much better',['Marisa','Raquel','Arlan']],
 [3,'dupla','Grande prêmio','Dupla do Ano','Ninguém atravessa o mundo sozinho. Uns levam um amigo. Outros levam um banner.',['Arlan e o joelho da Tereza','Marisa e Arbor','Raif e o banner do BNDES']],
 [3,'perrengue','Grande prêmio','Perrengue do Ano','Na hora, ninguém riu. Por isso existe este prêmio.',['Prisão por mandarim errado','Trilha no sol quente da Muralha','Expulsão das salas de cinema']],
 [3,'dize','Grande prêmio','Dizê do Ano','Confúcio deixou ensinamentos que atravessaram milênios. A nossa delegação também deixou os dela.',['NIHAO NIHAO pega no meu pau','Amiga, é guti','']],
 [3,'memoria','Categoria','Pra ficar na memória','Tem coisa que não cabe na mala. Essas quatro ninguém esquece, nem se quiser.',['Altas aventuras na Disney','Aniversário fake da Ana Bia','Quase morrer atropelado em Guangzhou','Karaokê na China']],
 [3,'master','Grande prêmio','Personalidade do Ano','Uma pessoa que resume a viagem inteira: o brilho, o cansaço e a total falta de condições.',['Marisa','Raquel','Raif']]
].map(([b,id,kind,name,call,noms])=>({b,id,kind,name,call,noms}));
const A=Object.fromEntries(AW.map(a=>[a.id,a]));
const DEAD=[['Troféu VPN','Caiu, voltou, caiu de novo.'],['Hashi de Ouro','Escorregou na reta final.'],['Estômago de Aço','Prefere não comentar.'],['Fuso Horário','Ainda acha que a cerimônia é amanhã.'],['Mandarim Fluente','Xiexie por tudo.'],['Tô Chegando','Está chegando.'],['Passaporte da Lety','Saudade eterna. Descanse em carimbo.']];


/* ---------- conteúdo ---------- */
/* conteudo.json = textos, fotos e vídeos. txt = o que foi corrigido na página de adm (vale por cima). */
const S={awards:{},photos:{},media:{},txt:{}};
const T=id=>S.txt[id]||S.awards[id]||{};
const noms=id=>T(id).noms??A[id].noms, call=id=>T(id).call??A[id].call;
const blob=a=>/^[\w-]+\.(jpg|mp4)$/.test(a||'')?'midia/'+a:'';
const media=id=>Object.values(S.media).filter(m=>m.award===id&&blob(m.asset)).sort((a,b)=>a.order-b.order).map(m=>({...m,url:blob(m.asset)}));
const nm=n=>String(n??'').split('|')[0].trim(), jk=n=>String(n??'').split('|').slice(1).join('|').trim();
/* se o texto foi corrigido no adm, a foto continua sendo a do indicado original */
const origem=n=>{for(const id in S.txt){const i=S.txt[id].noms.indexOf(n);if(i>=0)return(S.awards[id]?.noms??A[id].noms)[i]||n}return n};
const acha=n=>S.photos[slug(n)]||S.photos[slug(nm(n))], shot=n=>acha(n)||acha(origem(n)), photo=n=>blob(shot(n)?.asset);
const thumb=n=>photo(n).replace(/^midia\//,'midia/p/').replace(/mp4$/,'jpg');
async function conteudo(){const r=await fetch('conteudo.json',{cache:'no-cache'});if(!r.ok)throw Error('conteudo');Object.assign(S,await r.json())}

/* ---------- desenhos ---------- */
const svg=(inner,vb='0 0 200 200',cls='',fit='xMidYMid')=>`<svg aria-hidden="true" viewBox="${vb}" class="${cls}" preserveAspectRatio="${fit}">${inner}</svg>`;
const troph=(id,night,cls)=>svg((night?NIGHT:PAPER)[id]+`<rect x="58" y="174" width="84" height="5" fill="${BC[A[id].b]}"/><rect x="40" y="185" width="120" height="5" fill="${night?C:K}"/>`,'0 0 200 200',cls);
const hash=s=>[...s].reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,7);
const PAL=[[B,Y],[G,R],[R,B],[N,Y],[G,Y],[B,R],[R,Y],[N,G]];
function person(name,x=100,s=1,pal){
  const h=hash(name),[bd,hd]=PAL[pal??h%8],acc=(h>>>4)%4,ac=[R,Y,G,B].find(c=>c!==bd&&c!==hd);
  const extra=[`<path d="M66 88A34 34 0 0 1 134 88Z" fill="${ac}"/><rect x="130" y="78" width="30" height="10" fill="${ac}"/>`,
   `<rect x="70" y="84" width="25" height="18" fill="${K}"/><rect x="105" y="84" width="25" height="18" fill="${K}"/><rect x="93" y="90" width="14" height="5" fill="${K}"/>`,
   `<path d="M62 92A38 38 0 0 1 138 92" fill="none" stroke="${K}" stroke-width="7"/><rect x="54" y="84" width="14" height="28" fill="${ac}"/><rect x="132" y="84" width="14" height="28" fill="${ac}"/>`,
   `<polygon points="100,18 122,66 78,66" fill="${ac}"/><circle cx="100" cy="18" r="7" fill="${K}"/>`][acc];
  return `<g transform="translate(${x-100*s} ${200-200*s}) scale(${s})"><path d="M28 204A72 74 0 0 1 172 204Z" fill="${bd}"/><circle cx="100" cy="94" r="34" fill="${hd}"/>${extra}</g>`;
}
const SPECIAL={
 'arlan-e-o-joelho-da-tereza':person('Arlan',56,.74)+`<path d="M204 84H148L138 204" fill="none" stroke="${R}" stroke-width="28" stroke-linejoin="bevel"/><circle cx="147" cy="88" r="21" fill="${Y}"/>`,
 'marisa-e-o-amor-platonico-da-arbor':person('Marisa',64,.84)+person('Arbor',140,.84,1)+`<path d="M102 70L82 48A13 13 0 0 1 102 32A13 13 0 0 1 122 48Z" fill="${R}"/>`,
 'marisa-e-arbor':person('Marisa',64,.84)+person('Arbor',140,.84,1),
 'renata-e-luana':person('Renata',64,.84)+person('Luana',140,.84,4),
 'raif-e-o-banner-do-bndes':person('Raif',62,.84)+`<rect x="118" y="38" width="8" height="166" fill="${K}"/><rect x="126" y="44" width="62" height="104" fill="${B}"/><rect x="138" y="62" width="38" height="7" fill="${C}"/><rect x="138" y="78" width="38" height="7" fill="${C}"/><polygon points="157,98 172,115 157,132 142,115" fill="${Y}"/>`,
 'prisao-por-mandarim-errado':`<rect x="48" y="26" width="104" height="66" fill="${B}"/><polygon points="66,90 100,90 66,118" fill="${B}"/><circle cx="76" cy="59" r="8" fill="${C}"/><circle cx="100" cy="59" r="8" fill="${Y}"/><circle cx="124" cy="59" r="8" fill="${R}"/>`+person('x',100,.6)+[30,62,94,126,158].map(x=>`<rect x="${x}" y="0" width="9" height="200" fill="${K}"/>`).join(''),
 'trilha-no-sol-quente-da-muralha':`<circle cx="136" cy="64" r="46" fill="${Y}"/><path d="M0 204V122H22V138H44V122H66V138H88V112H110V128H132V112H154V128H176V112H200V204Z" fill="${R}"/><path d="M84 204V176A16 16 0 0 1 116 176V204Z" fill="${K}"/>`,
 'expulsao-das-salas-de-cinema':`<rect x="16" y="28" width="168" height="84" fill="${N}"/><polygon points="86,50 122,70 86,90" fill="${Y}"/>${[14,54,94,134].map(x=>`<path d="M${x} 204V166A16 16 0 0 1 ${x+32} 166V204Z" fill="${R}"/>`).join('')}<path d="M196 142H150M168 124L150 142L168 160" fill="none" stroke="${G}" stroke-width="11"/>`
};
Object.assign(SPECIAL,{
 'altas-aventuras-na-disney':`<path d="M0 176C40 176 60 150 74 110M126 110C140 150 160 176 200 176" fill="none" stroke="${B}" stroke-width="13"/><circle cx="100" cy="84" r="56" fill="none" stroke="${B}" stroke-width="13"/><path d="M34 204V170M66 204V136M134 204V136M166 204V170" stroke="${K}" stroke-width="7"/><g transform="rotate(38 100 84)"><rect x="70" y="8" width="60" height="26" fill="${R}"/><circle cx="85" cy="44" r="10" fill="${Y}"/><circle cx="115" cy="44" r="10" fill="${G}"/></g>`,
 'aniversario-fake-da-ana-bia':`<rect x="30" y="134" width="140" height="70" fill="${R}"/><rect x="54" y="84" width="92" height="50" fill="${C}"/><path d="M54 84H146V98A11 11 0 0 1 123 98A11 11 0 0 1 100 98A11 11 0 0 1 77 98A11 11 0 0 1 54 98Z" fill="${Y}"/><path d="M30 134H170V148A14 14 0 0 1 142 148A14 14 0 0 1 114 148A14 14 0 0 1 86 148A14 14 0 0 1 58 148A14 14 0 0 1 30 148Z" fill="${B}"/>${[74,100,126].map((x,i)=>`<rect x="${x-4}" y="54" width="8" height="30" fill="${[G,B,R][i]}"/><polygon points="${x},30 ${x+8},44 ${x},54 ${x-8},44" fill="${Y}"/>`).join('')}`,
 'quase-morrer-atropelado-em-guangzhou':`${[8,48,88,128,168].map(x=>`<polygon points="${x},204 ${x+24},204 ${100+(x-76)*.72+18},158 ${100+(x-76)*.72},158" fill="${K}"/>`).join('')}<polygon points="58,40 142,40 164,86 36,86" fill="${N}"/><rect x="24" y="84" width="152" height="50" fill="${R}"/><circle cx="50" cy="106" r="13" fill="${Y}"/><circle cx="150" cy="106" r="13" fill="${Y}"/><rect x="78" y="100" width="44" height="13" fill="${C}"/><rect x="36" y="134" width="28" height="18" fill="${K}"/><rect x="136" y="134" width="28" height="18" fill="${K}"/>`,
 'karaoke-na-china':`<g transform="rotate(32 100 110)"><polygon points="80,96 120,96 110,200 90,200" fill="${B}"/><rect x="72" y="82" width="56" height="16" fill="${Y}"/><circle cx="100" cy="52" r="38" fill="${R}"/><path d="M66 40H134M62 54H138M68 68H132" stroke="${C}" stroke-width="5"/></g><path d="M34 118V72L62 64V108" fill="none" stroke="${G}" stroke-width="8"/><circle cx="26" cy="120" r="11" fill="${G}"/><circle cx="54" cy="110" r="11" fill="${G}"/>`
});
const fig=i=>svg(i,'0 0 200 200','','xMidYMax');
const face=n=>{const x=nm(n),k=slug(x),d=x.match(/^(\S+) e (\S+)$/);if(SPECIAL[k])return SPECIAL[k];if(d){const a=hash(d[1])%8,b=[1,0,3,2,2,4,5,6][a];return person(d[1],62,.84)+person(d[2],140,.84,b===a?(a+1)%8:b)}return person(x)};

/* ---------- ordem das telas (o telão e o adm usam a mesma lista) ---------- */
function telas(){
  const l=[],add=(id,label,n=1,aw)=>l.push({id,label,n,aw});
  add('abertura','Abertura',2);add('comissao','Comissão julgadora',2);
  BLOCKS.forEach((nome,i)=>{
    if(i===1)add('intervalo-1','Intervalo: Curso de Mímica');
    if(i===2)add('intervalo-2','Intervalo: Mala Sanfona');
    if(i===3)DEAD.forEach(([t],j)=>add('in-memoriam-'+(j+1),'In memoriam: '+t));
    add('bloco-'+(i+1),'Bloco '+(i+1)+': '+nome);
    AW.filter(a=>a.b===i).forEach(a=>{
      add(a.id,a.name,1,a.id);
      const g=media(a.id).length;if(g)add(a.id+'-galeria',a.name+': fotos e vídeos',g,a.id);
      add(a.id+'-indicados',a.name+': indicados',1,a.id);
      add(a.id+'-envelope',a.name+': envelope',2,a.id);
    });
  });
  add('encerramento','Encerramento');add('apagou-a-luz','Apagou a luz',2);
  return l;
}

/* ---------- Apps Script ---------- */
const API=window.MA_API||'https://script.google.com/macros/s/AKfycbzc2s0OBogWUc5_Uo93PsK0YlXn77mq1hlc2pz7fnUv8yxdAWiXcisX4-9Rpad-AivZ6Q/exec';
const mem={}, store={get(k){try{return localStorage.getItem(k)}catch{return mem[k]??null}},set(k,v){try{localStorage.setItem(k,v)}catch{mem[k]=v}},del(k){try{localStorage.removeItem(k)}catch{delete mem[k]}}};
async function pede(u,o,ms){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);try{return await(await fetch(u,{...o,signal:c.signal})).json()}finally{clearTimeout(t)}}
const ler=(p={})=>pede(API+'?'+new URLSearchParams({...p,_:Date.now()}),{},15000);
const enviar=b=>pede(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(b)},30000);
/* laço que não atropela a chamada anterior, espera mais quando a rede falha e descansa com a página escondida */
function laco(fn,ms,sempre){let erro=0,t;const roda=async()=>{clearTimeout(t);if(sempre||!document.hidden){try{await fn();erro=0}catch{erro++}}const m=typeof ms==='function'?ms():ms;t=setTimeout(roda,Math.min(20000,m*2**Math.min(erro,3))*(.9+Math.random()*.2))};document.addEventListener('visibilitychange',()=>{if(!document.hidden)roda()});roda();return roda}
/* uma categoria aceita voto? */
const aberta=(st,id)=>{if(!st||st.fim?.[id]||st.modo==='fechada')return false;if(st.modo==='todas')return true;const s=st.s||'';return s===id||s===id+'-galeria'||s===id+'-indicados'};
const naTela=st=>{const m=String(st?.s||'').replace(/-(galeria|indicados|envelope)$/,'');return A[m]?m:null};

return {$,esc,slug,N,C,B,Y,G,R,K,BLOCKS,BC,AW,A,DEAD,S,noms,call,media,nm,jk,shot,photo,thumb,conteudo,svg,troph,person,fig,face,telas,store,ler,enviar,laco,aberta,naTela};
})();
