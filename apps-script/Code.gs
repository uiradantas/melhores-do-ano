// Melhores do Ano: backend (Google Apps Script, App da Web: executar como "Eu", acesso "Qualquer pessoa").
// Guarda tudo nas propriedades do script. O site (GitHub Pages) chama este endereço, que fica em base.js.
//
// Chaves: st (estado do show), txt (textos corrigidos no adm), man (vencedor escolhido na mão),
//         admin (sal + hash da senha), v_<aparelho> (os votos daquele aparelho, um registro por pessoa).

const P = PropertiesService.getScriptProperties();
const CACHE = CacheService.getScriptCache();
const IDS = ['baiao','caixa','post','fim','guanxi','marca','clt','cracha','junim','dede','toinha','notme','dupla','perrengue','dize','memoria','master'];
const MODOS = ['todas', 'telao', 'fechada'];
const MAX_VOTANTES = 2500;
const QTD = { junim: 1, memoria: 4 }; // quantos indicados vêm do conteudo.json (os outros têm 3)
function existe_(txt, id, i) { return txt[id] ? !!txt[id].noms[i] : i < (QTD[id] || 3); }

function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function get_(k, d) { const v = P.getProperty(k); return v ? JSON.parse(v) : d; }
function put_(k, v) { P.setProperty(k, JSON.stringify(v)); }
function rid_() { return Utilities.getUuid().replace(/-/g, ''); }
function hash_(s) { return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8)); }
function clip_(s, n) { return String(s == null ? '' : s).trim().replace(/\s+/g, ' ').slice(0, n); }
function tem_(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }

// ---------- estado ----------
// s = tela, p = passo, rev = contador de comandos, modo = votação, fim = categorias encerradas,
// res = vencedores já revelados no telão, ep = temporada (muda quando zera)
function novo_(ep) { return { s: 'abertura', p: 0, rev: 1, modo: 'todas', fim: {}, res: {}, ep: ep || rid_().slice(0, 8) }; }
function estado_() { let st = get_('st', null); if (!st) { st = novo_(); put_('st', st); } return st; }
function publico_() {
  const c = CACHE.get('pub');
  if (c) return JSON.parse(c);
  const o = { st: estado_(), txt: get_('txt', {}) };
  CACHE.put('pub', JSON.stringify(o), 5);
  return o;
}
function salvar_(st) {
  put_('st', st);
  CACHE.put('pub', JSON.stringify({ st: st, txt: get_('txt', {}) }), 21600);
}
function daTela_(s) { const m = String(s || '').replace(/-(galeria|indicados|envelope)$/, ''); return IDS.indexOf(m) >= 0 ? m : null; }
function aberta_(st, id) {
  if (st.fim[id] || st.modo === 'fechada') return false;
  if (st.modo === 'todas') return true;
  return st.s === id || st.s === id + '-galeria' || st.s === id + '-indicados';
}

// ---------- apuração ----------
function apurar_(agora) {
  if (!agora) { const c = CACHE.get('tot'); if (c) return JSON.parse(c); }
  const all = P.getProperties(), t = {}, n = {}; let gente = 0;
  IDS.forEach(id => { t[id] = {}; n[id] = 0; });
  Object.keys(all).forEach(k => {
    if (k.indexOf('v_') !== 0) return;
    let v; try { v = JSON.parse(all[k]); } catch (e) { return; }
    let algum = false;
    IDS.forEach(id => { if (tem_(v, id)) { t[id][v[id]] = (t[id][v[id]] || 0) + 1; n[id]++; algum = true; } });
    if (algum) gente++;
  });
  const o = { t: t, n: n, gente: gente };
  CACHE.put('tot', JSON.stringify(o), 3);
  return o;
}
// quem está ganhando: { i: índice ou null, empate: [índices], votos, total, mao: escolhido na mão }
function lider_(id, tot, man) {
  const c = tot.t[id]; let max = 0; Object.keys(c).forEach(i => { if (c[i] > max) max = c[i]; });
  const topo = Object.keys(c).filter(i => max > 0 && c[i] === max).map(Number);
  if (tem_(man, id)) return { i: man[id], empate: [], votos: c[man[id]] || 0, total: tot.n[id], mao: true };
  return { i: topo.length === 1 ? topo[0] : null, empate: topo.length > 1 ? topo : [], votos: max, total: tot.n[id], mao: false };
}

// ---------- leitura ----------
function doGet(e) {
  try {
    const p = (e && e.parameter) || {};
    if (p.adm) {
      if (!sessao_(p.adm)) return out_({ erro: 'sessao' });
      return out_(painel_());
    }
    const o = publico_();
    if (p.telao) { const id = daTela_(o.st.s); o.n = id ? apurar_().n[id] : apurar_().gente; }
    return out_(o);
  } catch (err) { return out_({ erro: String(err) }); }
}
function painel_() {
  const o = publico_(), tot = apurar_(), man = get_('man', {}), l = {};
  IDS.forEach(id => { l[id] = lider_(id, tot, man); });
  return { st: o.st, txt: o.txt, t: tot.t, n: tot.n, gente: tot.gente, lider: l };
}

// ---------- escrita ----------
function doPost(e) {
  try {
    const b = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (b.op === 'votar') return out_(votar_(b)); // cada aparelho escreve só no próprio registro: não precisa de fila
    const lock = LockService.getScriptLock(); lock.waitLock(25000);
    try {
      if (b.op === 'senhaExiste') return out_({ existe: !!get_('admin', null) });
      if (b.op === 'criarSenha') return out_(criarSenha_(b));
      if (b.op === 'login') return out_(login_(b));
      if (!sessao_(b.adm)) return out_({ erro: 'sessao' });
      return out_(admin_(b));
    } finally { lock.releaseLock(); }
  } catch (err) { return out_({ erro: String(err) }); }
}

function votar_(b) {
  if (!/^[a-f0-9]{24}$/.test(String(b.vid || ''))) return { erro: 'aparelho' };
  const pub = publico_(), st = pub.st;
  if (b.ep !== st.ep) return { erro: 'temporada', st: st };
  const k = 'v_' + b.vid, meu = get_(k, null) || {}, novo = !Object.keys(meu).length;
  const quer = b.v || {}, fora = []; let mudou = false;
  IDS.forEach(id => {
    if (!tem_(quer, id)) return;
    if (quer[id] === null) { if (tem_(meu, id) && aberta_(st, id)) { delete meu[id]; mudou = true; } return; } // tira o voto
    const i = Number(quer[id]);
    if (i !== Math.floor(i) || i < 0 || i > 5 || !existe_(pub.txt, id, i)) return;
    if (meu[id] === i) return;
    if (!aberta_(st, id)) { fora.push(id); return; }
    meu[id] = i; mudou = true;
  });
  if (novo && mudou && apurar_().gente >= MAX_VOTANTES) return { erro: 'cheio' };
  if (mudou) { if (Object.keys(meu).length) put_(k, meu); else P.deleteProperty(k); }
  return { ok: true, v: meu, fora: fora };
}

// ---------- adm ----------
function criarSenha_(b) {
  if (get_('admin', null)) return { erro: 'Senha já criada.' };
  const s = String(b.senha || '');
  if (s.length < 4) return { erro: 'Senha muito curta (mínimo 4).' };
  const sal = rid_(); put_('admin', { sal: sal, hash: hash_(sal + s) });
  return entrar_();
}
function login_(b) {
  const a = get_('admin', null);
  if (!a) return { erro: 'Crie a senha primeiro.' };
  const erros = Number(CACHE.get('erros') || 0);
  if (erros >= 15) return { erro: 'Muita tentativa errada. Espera 5 minutos.' };
  if (hash_(a.sal + String(b.senha || '')) !== a.hash) { CACHE.put('erros', String(erros + 1), 300); return { erro: 'Senha errada.' }; }
  return entrar_();
}
function entrar_() { const t = rid_() + rid_(); CACHE.put('s_' + t, '1', 21600); return { ok: true, adm: t }; }
function sessao_(t) { if (!t || CACHE.get('s_' + t) !== '1') return false; if (Math.random() < .02) CACHE.put('s_' + t, '1', 21600); return true; }

function admin_(b) {
  const st = estado_();
  switch (b.op) {
    case 'ir': {
      const s = String(b.s || ''), p = Math.max(0, Math.min(30, Number(b.p) || 0));
      if (!/^[a-z0-9-]{2,40}$/.test(s)) return { erro: 'tela' };
      const id = daTela_(s);
      if (id && s === id + '-envelope') {
        st.fim[id] = 1; // chegou no envelope, a urna fecha
        if (p > 0 && !st.res[id]) {
          st.s = s; put_('st', st); CACHE.remove('pub');
          const l = lider_(id, apurar_(true), get_('man', {}));
          if (l.i === null) return { erro: l.empate.length ? 'Deu empate. Escolhe quem leva antes de abrir o envelope.' : 'Ninguém votou nessa. Escolhe quem leva antes de abrir o envelope.', falta: id };
          st.res[id] = { i: l.i, votos: l.votos, total: l.total, mao: l.mao };
        }
      }
      st.s = s; st.p = p; st.rev++; salvar_(st);
      return { ok: true, st: st };
    }
    case 'modo': if (MODOS.indexOf(b.modo) < 0) return { erro: 'modo' }; st.modo = b.modo; st.rev++; salvar_(st); return { ok: true };
    case 'fechar': if (IDS.indexOf(b.id) < 0) return { erro: 'categoria' }; st.fim[b.id] = 1; salvar_(st); return { ok: true };
    case 'reabrir':
      if (IDS.indexOf(b.id) < 0) return { erro: 'categoria' };
      delete st.fim[b.id]; delete st.res[b.id];
      if (st.s === b.id + '-envelope') { st.s = b.id + '-indicados'; st.p = 0; }
      st.rev++; salvar_(st); return { ok: true };
    case 'escolher': {
      if (IDS.indexOf(b.id) < 0) return { erro: 'categoria' };
      const man = get_('man', {});
      if (b.i === null || b.i === undefined) delete man[b.id]; else man[b.id] = Math.max(0, Math.min(5, Number(b.i) || 0));
      put_('man', man);
      if (st.res[b.id]) { const l = lider_(b.id, apurar_(true), man); if (l.i === null) delete st.res[b.id]; else st.res[b.id] = { i: l.i, votos: l.votos, total: l.total, mao: l.mao }; st.rev++; salvar_(st); }
      return { ok: true };
    }
    case 'texto': {
      if (IDS.indexOf(b.id) < 0) return { erro: 'categoria' };
      const noms = (b.noms || []).map(x => clip_(x, 120)).slice(0, 6);
      if (!noms.some(Boolean)) return { erro: 'Deixa pelo menos um indicado.' };
      const txt = get_('txt', {}); txt[b.id] = { noms: noms, call: clip_(b.call, 220) };
      if (JSON.stringify(txt).length > 8300) return { erro: 'Texto demais. Encurta um pouco.' };
      put_('txt', txt); st.rev++; salvar_(st); return { ok: true };
    }
    case 'zerar': {
      Object.keys(P.getProperties()).forEach(k => { if (k.indexOf('v_') === 0) P.deleteProperty(k); });
      P.deleteProperty('man'); CACHE.remove('tot');
      const n = novo_(); n.rev = st.rev + 1; n.modo = st.modo; salvar_(n); return { ok: true };
    }
  }
  return { erro: 'op' };
}
