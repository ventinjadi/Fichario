'use strict';
const $ = x => document.getElementById(x);
// Os apps da Jadi usam a mesma conta do Supabase. Se ela já entrou em outro app
// neste navegador, o Fichário reaproveita o login (mesma chave).
const OWN_KEY = 'fichario-auth-v1';
function pickAuthKey() {
  try {
    if (localStorage.getItem(OWN_KEY) || localStorage.getItem('fichario-no-share')) return OWN_KEY;
    const pref = localStorage.getItem('fichario-shared-key');
    const ok = k => { try { const v = JSON.parse(localStorage.getItem(k)); return !!(v && v.refresh_token && v.user && v.user.id); } catch { return false; } };
    if (pref && ok(pref)) return pref;
    const keys = Object.keys(localStorage).filter(k => k !== OWN_KEY && (/-auth-v\d+$/.test(k) || /^sb-xnqhbicvmjzqxzqnatqp-auth-token$/.test(k)) && ok(k));
    keys.sort((a, b) => (a.startsWith('bolso') ? -1 : 0) - (b.startsWith('bolso') ? -1 : 0));
    if (keys[0]) { localStorage.setItem('fichario-shared-key', keys[0]); return keys[0]; }
  } catch {}
  return OWN_KEY;
}
const AUTH_KEY = pickAuthKey();
const sb = window.supabase?.createClient('https://xnqhbicvmjzqxzqnatqp.supabase.co', 'sb_publishable_mVvI7bFqNltSEXdX_qjPGw_zyK8v6Q4', { auth: { storageKey: AUTH_KEY } });
const TABLE = 'fichario_state';

/* ---------- utilidades ---------- */
const pad = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => iso(new Date());
const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
const weekStart = s => addDays(s, -((parse(s).getDay() + 6) % 7));
const monthEnd = m => iso(new Date(+m.slice(0, 4), +m.slice(5, 7), 0));
const shiftMonth = (m, n) => { const [y, k] = m.split('-').map(Number); const d = new Date(y, k - 1 + n, 1); return d.getFullYear() + '-' + pad(d.getMonth() + 1); };
const uid = () => crypto.randomUUID();
const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cap = t => t ? t[0].toUpperCase() + t.slice(1) : t;
const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const monthName = m => cap(parse(m + '-01').toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }));
const fmtDate = s => parse(s).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
const longDate = s => cap(parse(s).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }));
const fmtMin = m => { m = Math.round(m || 0); if (m < 60) return m + ' min'; const h = Math.floor(m / 60), r = m % 60; return h + 'h' + (r ? pad(r) : ''); };
const hoursNum = m => new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 }).format((m || 0) / 60);
const DATE = /^\d{4}-\d{2}-\d{2}$/, ID = /^[a-zA-Z0-9_-]+$/, COLOR = /^#[0-9a-fA-F]{6}$/;
const WD = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
const COLORS = ['#1f4a4f', '#3f7f7a', '#6f9a6a', '#b8a04a', '#d9a35f', '#e08a62', '#b0566a', '#8f6aa8', '#5f7fa8', '#7a6a58'];
const KINDS = { prova: 'Prova', aula: 'Aula', entrega: 'Entrega', revisao: 'Revisão', outro: 'Outro' };

const I = {
  home: '<path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  clock: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',
  hash: '<path d="M5 9h15M4 15h15M10 3 8 21M16 3l-2 18"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21V5"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5zM3 13l9 5 9-5"/>',
  flame: '<path d="M12 3s5 4 5 10a5 5 0 0 1-10 0c0-3 2-4 2-6 2 1 3 3 3 3s0-4 0-7z"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  trend: '<path d="m3 17 6-6 4 4 8-8M15 7h6v6"/>',
  star: '<path d="m12 3 2.8 5.8 6.2.9-4.5 4.4 1 6.2L12 17.4 6.5 20.3l1-6.2L3 9.7l6.2-.9z"/>',
  play: '<path d="M7 4v16l13-8z" fill="currentColor"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4"/>',
  cap: '<path d="M2 9 12 4l10 5-10 5zM6 11v5c3 2 9 2 12 0v-5M22 9v6"/>'
};
const icon = (k, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ${extra}>${I[k]}</svg>`;

function seedTopics() {
  const t = []; let order = 0;
  const add = (name, parent = null, color) => { const id = uid(); const p = parent && t.find(x => x.id === parent); t.push({ id, name, parent, color: color || p?.color || COLORS[t.length % COLORS.length], goal: 0, archived: false, order: order++, kind: parent ? 'curso' : 'area' }); return id; };
  const pos = add('Pós-graduações', null, '#1f4a4f'); add('PUC RS', pos); add('FGV', pos, '#3f7f7a');
  add('Concurso', null, '#b0566a');
  add('Cidades', null, '#6f9a6a');
  add('Arquitetura e Urbanismo', null, '#d9a35f');
  add('Educação', null, '#5f7fa8');
  add('Engenharia Civil', null, '#7a6a58');
  add('Ensino Médio', null, '#b8a04a');
  add('Eletrotécnica', null, '#e08a62');
  add('Gestão e Liderança', null, '#3f7f7a');
  add('Política', null, '#8f6aa8');
  add('Psicologia', null, '#6f9a6a');
  add('Religião', null, '#b0566a');
  const idi = add('Idiomas', null, '#5f7fa8'); add('Inglês', idi); add('Francês', idi); add('Espanhol', idi);
  return t;
}
const defaultSettings = () => ({ focus: 25, short: 5, long: 15, every: 4, sound: true, auto: false });
const initial = () => ({ version: 1, topics: seedTopics(), sessions: [], events: [], subjects: [], tasks: [], settings: defaultSettings() });
const TKINDS = { area: 'Área', curso: 'Curso', modulo: 'Módulo', disciplina: 'Disciplina', outro: 'Outro' };
const KIND_BY_DEPTH = ['area', 'curso', 'modulo', 'disciplina', 'disciplina', 'disciplina'];
const NEXT_KIND = { area: 'curso', curso: 'modulo', modulo: 'disciplina', disciplina: 'disciplina', outro: 'disciplina' };
// Tipo sugerido para um item novo dentro de "pid": o mesmo dos irmãos, ou o nível seguinte ao do pai
const childKind = pid => { if (!pid) return 'area'; const k = kids(pid, true)[0]; return k ? kindOf(k) : NEXT_KIND[kindOf(topic(pid))] || 'disciplina'; };
const SSTAT = { todo: 'A estudar', doing: 'Estudando', done: 'Concluído' };
const MAXDEPTH = 6;
// Dados antigos (sem assuntos/tarefas) ganham as listas vazias
function normalize(s) { if (s && typeof s === 'object') { if (!Array.isArray(s.subjects)) s.subjects = []; if (!Array.isArray(s.tasks)) s.tasks = []; } return s; }

// Link de uma tarefa (PDF, aula, lei): só endereços da web
const okLink = u => { try { return typeof u === 'string' && u.length <= 500 && ['https:', 'http:'].includes(new URL(u).protocol); } catch { return false; } };

// Ajustes de meta: { 'w2027-01-04': horas naquela semana, 'm2027-01': horas naquele mês }
const okAdj = a => a == null || (typeof a === 'object' && !Array.isArray(a) && Object.entries(a).every(([k, v]) => /^(w\d{4}-\d{2}-\d{2}|m\d{4}-\d{2})$/.test(k) && typeof v === 'number' && v >= 0));

function valid(s) {
  try {
    if (!s || s.version !== 1 || !Array.isArray(s.topics) || !Array.isArray(s.sessions) || !Array.isArray(s.events) || !Array.isArray(s.subjects) || !Array.isArray(s.tasks) || !s.settings || typeof s.settings !== 'object') return false;
    const ids = new Set(s.topics.map(t => t.id));
    const okT = t => t && ID.test(t.id) && typeof t.name === 'string' && (t.parent === null || ids.has(t.parent)) && COLOR.test(t.color) && typeof t.goal === 'number' && t.goal >= 0 && typeof t.archived === 'boolean' && typeof t.order === 'number' && (t.kind == null || t.kind in TKINDS) && (t.goalPer == null || ['week', 'month', 'year'].includes(t.goalPer)) && okAdj(t.adj);
    const okS = x => x && ID.test(x.id) && ID.test(x.topic) && DATE.test(x.date) && typeof x.min === 'number' && x.min > 0 && x.min <= 1440 && ['pomodoro', 'manual'].includes(x.kind) && (x.note == null || typeof x.note === 'string') && (x.subject == null || ID.test(x.subject));
    const okE = e => e && ID.test(e.id) && typeof e.title === 'string' && DATE.test(e.date) && e.kind in KINDS && (e.topic === null || ID.test(e.topic)) && typeof e.done === 'boolean' && (e.time == null || /^\d{2}:\d{2}$/.test(e.time));
    const okA = a => a && ID.test(a.id) && ID.test(a.topic) && typeof a.title === 'string' && a.status in SSTAT && typeof a.order === 'number' && (a.note == null || typeof a.note === 'string') && (a.parent == null || ID.test(a.parent));
    const okK = k => k && ID.test(k.id) && ID.test(k.topic) && typeof k.title === 'string' && typeof k.done === 'boolean' && (k.week == null || DATE.test(k.week)) && (k.day == null || DATE.test(k.day)) && (k.due == null || DATE.test(k.due)) && (k.subject == null || ID.test(k.subject)) && (k.est == null || (Number.isInteger(k.est) && k.est >= 1 && k.est <= 1440)) && (k.plan == null || typeof k.plan === 'boolean') && (k.block == null || ID.test(k.block)) && (k.link == null || okLink(k.link)) && (k.order == null || typeof k.order === 'number') && (k.parent == null || ID.test(k.parent));
    const st = s.settings, okSet = ['focus', 'short', 'long', 'every'].every(k => Number.isInteger(st[k]) && st[k] >= 1 && st[k] <= 180) && typeof st.sound === 'boolean' && typeof st.auto === 'boolean';
    return s.topics.every(okT) && s.sessions.every(okS) && s.events.every(okE) && s.subjects.every(okA) && s.tasks.every(okK) && okSet;
  } catch { return false; }
}

/* ---------- estado ---------- */
let state = initial(), user = null, revision = null, tab = 'geral';
let period = { mode: 'week', ref: today() }, repMonth = today().slice(0, 7);
let saving = false, pending = false, blocked = false, saveTimer = null, retry = null, changeId = 0, savedId = 0;
const open = new Set(JSON.parse(localStorage.getItem('fichario-open') || '[]'));
let base = null, announce = false; // base = última versão igual à da nuvem
const dirty = () => savedId !== changeId;
const status = s => {
  $('status').innerHTML = s;
  const b = $('savebtn'); b.classList.toggle('dirty', dirty()); b.disabled = saving && announce; b.textContent = saving && announce ? 'Salvando…' : 'Salvar';
};

/* ---------- nuvem ---------- */
async function load(u) {
  user = u; revision = null; base = null; state = initial(); blocked = false;
  const mail = u.email ? 'Conectada como ' + u.email + (AUTH_KEY !== OWN_KEY ? ' (mesmo login dos seus outros apps)' : '') : '';
  $('who').textContent = mail; $('who2').textContent = u.email ? 'Conectada como ' + u.email : '';
  $('login').hidden = true; $('app').hidden = true;
  const { data, error } = await sb.from(TABLE).select('data,updated_at').eq('user_id', u.id).maybeSingle();
  if (error) { $('login').hidden = false; $('loginmsg').textContent = 'Erro ao carregar: ' + error.message; return; }
  if (data) {
    normalize(data.data);
    if (!valid(data.data)) { $('login').hidden = false; $('loginmsg').textContent = 'Dados incompatíveis. Nenhum dado foi substituído.'; return; }
    state = data.data; base = structuredClone(state); revision = data.updated_at;
    $('app').hidden = false; status('✓ Dados carregados da nuvem'); render();
  } else {
    $('app').hidden = false; render();
    commit(() => {}); // grava os temas iniciais
  }
  tick();
}
function commit(fn) {
  if (blocked) { alert('Não consegui juntar as mudanças feitas em outro lugar. Recarregue antes de editar.'); return false; }
  fn(state); changeId++; render();
  status('Salvando…');
  clearTimeout(saveTimer); saveTimer = setTimeout(flush, 450);
  return true;
}
// Junta o que mudou aqui (desde "base") com a versão que está na nuvem. Item por item, campo por campo.
const LISTS = ['topics', 'subjects', 'tasks', 'sessions', 'events'];
function mergeStates(base, mine, cloud) {
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const patch = (b, m, c) => { const o = { ...c }; for (const k of new Set([...Object.keys(b), ...Object.keys(m)])) if (!same(b[k], m[k])) { if (k === 'adj') { o.adj = patch(b.adj || {}, m.adj || {}, c.adj || {}); if (!Object.keys(o.adj).length) delete o.adj; } else if (k in m) o[k] = m[k]; else delete o[k]; } return o; };
  const out = structuredClone(cloud);
  for (const l of LISTS) {
    const B = new Map(base[l].map(x => [x.id, x])), M = new Map(mine[l].map(x => [x.id, x])), C = new Set(cloud[l].map(x => x.id));
    out[l] = cloud[l].filter(x => M.has(x.id) || !B.has(x.id)).map(x => { const b = B.get(x.id), m = M.get(x.id); return b && m && !same(b, m) ? patch(b, m, x) : x; });
    // novos daqui, ou apagados na nuvem mas editados aqui
    for (const m of mine[l]) if (!C.has(m.id) && (!B.has(m.id) || !same(B.get(m.id), m))) out[l].push(m);
  }
  out.settings = patch(base.settings, mine.settings, cloud.settings);
  // nada fica solto: se o tema de cima foi apagado de um lado e usado do outro, ele volta
  const rescue = (l, id) => { while (id && !out[l].some(x => x.id === id)) { const x = mine[l].find(y => y.id === id) || cloud[l].find(y => y.id === id); if (!x) return; out[l].push(x); id = x.parent; } };
  out.subjects.slice().forEach(a => rescue('subjects', a.parent));
  [...out.subjects, ...out.tasks].forEach(a => rescue('topics', a.topic));
  out.topics.slice().forEach(t => rescue('topics', t.parent));
  return structuredClone(out);
}
// Redesenha sem perder o que estiver sendo digitado
function renderKeep() {
  const a = document.activeElement, f = a && $('content').contains(a) && a.name && a.closest('form[data-form]');
  const keep = f && { sel: `form[data-form="${f.dataset.form}"][data-id="${f.dataset.id}"] [name="${a.name}"]`, v: a.value };
  render();
  const el = keep && $('content').querySelector(keep.sel); if (el) { el.value = keep.v; el.focus({ preventScroll: true }); }
}
// Busca a versão da nuvem e junta com a daqui. Devolve false se não der para juntar.
async function pullMerge() {
  const { data, error } = await sb.from(TABLE).select('data,updated_at').eq('user_id', user.id).maybeSingle();
  if (error) throw error;
  if (!data || !base || !valid(normalize(data.data))) return false;
  const merged = mergeStates(base, state, data.data);
  if (!valid(merged)) return false;
  state = merged; base = data.data; revision = data.updated_at; renderKeep();
  return true;
}
function cantMerge() {
  blocked = true; announce = false;
  status('⚠ Não salvou: não consegui juntar com as mudanças feitas em outro lugar. <button onclick="location.reload()">Recarregar</button>');
  toast('⚠ Não salvou. Veja o aviso no topo.');
}
async function flush() {
  if (!user || blocked) return;
  if (saving) { pending = true; return; }
  saving = true; clearTimeout(retry); clearTimeout(saveTimer);
  if (announce) status('Salvando…');
  try {
    for (let tries = 0; ; tries++) {
      const sentId = changeId, snapshot = structuredClone(state), updated_at = new Date().toISOString();
      const q = revision
        ? sb.from(TABLE).update({ data: snapshot, updated_at }).eq('user_id', user.id).eq('updated_at', revision)
        : sb.from(TABLE).insert({ user_id: user.id, data: snapshot, updated_at });
      const { data, error } = await q.select('updated_at').maybeSingle();
      if (error) throw error;
      if (data) { revision = data.updated_at; base = snapshot; savedId = sentId; break; }
      // os dados mudaram em outro lugar: junta e tenta de novo
      if (tries >= 5) throw new Error('conflito');
      if (!await pullMerge()) { cantMerge(); return; }
    }
    saving = false;
    if (!dirty()) savedOk();
  } catch (e) {
    saving = false;
    if (announce) { announce = false; toast('⚠ Ainda não salvou. Vou continuar tentando.'); }
    status('⚠ Alteração ainda não salva. Tentando de novo…');
    retry = setTimeout(flush, 5000);
  } finally {
    saving = false;
    if (pending) { pending = false; flush(); }
  }
}
function savedOk() {
  const say = announce; announce = false;
  status('✓ Salvo na nuvem · ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));
  if (say) toast('✓ Tudo salvo na nuvem');
}
// Botão Salvar: grava na hora; se não houver nada pendente, traz o que mudou na nuvem
async function saveNow() {
  if (!user) return;
  if (blocked) { cantMerge(); return; }
  announce = true;
  if (dirty() || saving) return flush();
  saving = true; status('Salvando…');
  try {
    const ok = await pullMerge(); saving = false;
    if (!ok) cantMerge(); else if (!dirty()) savedOk();
  } catch { saving = false; announce = false; status('⚠ Sem conexão com a nuvem.'); toast('⚠ Sem conexão com a nuvem.'); }
  finally { saving = false; if (pending || dirty()) { pending = false; flush(); } }
}
$('savebtn').onclick = saveNow;
addEventListener('beforeunload', e => { if (user && !blocked && savedId !== changeId) { e.preventDefault(); e.returnValue = ''; } });

/* ---------- login ---------- */
$('loginform').onsubmit = async e => {
  e.preventDefault(); $('loginmsg').textContent = 'Entrando…';
  try { const { data, error } = await sb.auth.signInWithPassword({ email: $('email').value.trim(), password: $('password').value }); if (error) throw error; $('loginmsg').textContent = ''; await load(data.user); }
  catch (e) { $('loginmsg').textContent = /invalid login/i.test(e.message) ? 'E-mail ou senha incorretos. Use a mesma conta dos seus outros apps, ou toque em "Esqueci a senha".' : e.message; }
};
$('signup').onclick = async () => {
  if (!$('loginform').reportValidity()) return;
  try {
    const { data, error } = await sb.auth.signUp({ email: $('email').value, password: $('password').value, options: { emailRedirectTo: location.origin + location.pathname } });
    if (error) throw error;
    if (data.session) await load(data.user); else $('loginmsg').textContent = 'Confira seu e-mail para confirmar a conta.';
  } catch (e) { $('loginmsg').textContent = e.message; }
};
$('forgot').onclick = async () => {
  const email = $('email').value.trim();
  if (!email) { $('loginmsg').textContent = 'Digite seu e-mail acima e toque de novo em "Esqueci a senha".'; $('email').focus(); return; }
  try { const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname }); if (error) throw error; $('loginmsg').textContent = 'Enviamos um link para ' + email + '. Abra o e-mail para criar uma senha nova.'; }
  catch (e) { $('loginmsg').textContent = e.message; }
};
async function askNewPassword() {
  const p = prompt('Digite a nova senha (mínimo 6 caracteres):');
  if (!p) return;
  if (p.length < 6) { alert('A senha precisa ter pelo menos 6 caracteres.'); return askNewPassword(); }
  const { error } = await sb.auth.updateUser({ password: p });
  alert(error ? 'Não consegui trocar a senha: ' + error.message : 'Senha nova salva! Ela vale para todos os seus apps.');
}
$('google').onclick = async () => {
  try { const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } }); if (error) throw error; }
  catch (e) { $('loginmsg').textContent = e.message; }
};
async function logout() {
  if (saving || pending) { alert('Aguarde terminar de salvar.'); return; }
  if (AUTH_KEY !== OWN_KEY) {
    if (!confirm('Sair do Fichário para entrar com outra conta? Você continua conectada nos outros apps.')) return;
    localStorage.setItem('fichario-no-share', '1'); location.reload(); return;
  }
  const { error } = await sb.auth.signOut(); if (error) { status(esc(error.message)); return; }
  user = null; state = initial(); revision = null; $('app').hidden = true; $('login').hidden = false; $('password').value = ''; $('loginmsg').textContent = '';
}
$('logout').onclick = logout; $('logout2').onclick = logout;

/* ---------- temas ---------- */
const topic = id => state.topics.find(t => t.id === id);
const byOrder = (a, b) => a.order - b.order;
const kids = (id, arch = false) => state.topics.filter(t => t.parent === id && (arch || !t.archived)).sort(byOrder);
const roots = () => kids(null);
const descendants = id => { const out = new Set([id]); let grow = true; while (grow) { grow = false; for (const t of state.topics) if (t.parent && out.has(t.parent) && !out.has(t.id)) { out.add(t.id); grow = true; } } return out; };
const pathOf = id => { const out = []; let t = topic(id), g = 0; while (t && g++ < 10) { out.unshift(t); t = t.parent && topic(t.parent); } return out; };
const depth = id => pathOf(id).length - 1;
const tName = id => { const p = pathOf(id); if (!p.length) return 'Tema removido'; return p.slice(-2).map(t => t.name).join(' › '); };
// Caminho completo, para saber de qual área/curso é (ex.: Idiomas › Inglês › Básico › Livro 1)
const tPath = id => pathOf(id).map(t => t.name).join(' › ') || 'Tema removido';
// Os mesmos caminhos, com cada nível clicável (abre a página daquele tema)
const linkPath = p => p.map(t => `<span class="plink" role="link" tabindex="0" data-act="openTopic" data-id="${t.id}">${esc(t.name)}</span>`).join(' › ') || 'Tema removido';
const tPathLinks = id => linkPath(pathOf(id));
const tNameLinks = id => linkPath(pathOf(id).slice(-2));
const tColor = id => topic(id)?.color || '#9a9a8f';
const kindOf = t => t.kind || (t.parent ? 'curso' : 'area');
const subjectsOf = id => state.subjects.filter(a => a.topic === id).sort(byOrder);
const subjKids = (tid, pid) => state.subjects.filter(a => a.topic === tid && (a.parent || null) === pid).sort(byOrder);
const subjDesc = id => { const out = new Set([id]); let grow = true; while (grow) { grow = false; for (const a of state.subjects) if (a.parent && out.has(a.parent) && !out.has(a.id)) { out.add(a.id); grow = true; } } return out; };
const subjName = id => state.subjects.find(a => a.id === id)?.title;
function topicOptions(sel, { blank = false, exclude = null, maxDepth = 99 } = {}) {
  let h = blank ? `<option value="">${blank === true ? '—' : esc(blank)}</option>` : '';
  const walk = (list, d) => { for (const t of list) { if (exclude && exclude.has(t.id)) continue; h += `<option value="${t.id}" ${sel === t.id ? 'selected' : ''}>${' '.repeat(d)}${esc(t.name)}</option>`; if (d < maxDepth) walk(kids(t.id), d + 1); } };
  walk(roots(), 0);
  return h;
}
// Escolha de tema em árvore: abre toda recolhida; o <select> continua guardando o valor
function pickTopic(sel) {
  const d = $('picker'), opts = [...sel.options], ids = new Set(opts.map(o => o.value)), opened = new Set();
  const inList = pid => state.topics.filter(t => ids.has(t.id) && (pid ? t.parent === pid : !ids.has(t.parent))).sort(byOrder);
  const above = new Set(); for (let t = topic(sel.value); t; t = topic(t.parent)) above.add(t.id);
  const blank = opts.find(o => !o.value);
  const rows = (pid, depth) => inList(pid).map(t => {
    const has = inList(t.id).length > 0, on = opened.has(t.id), cur = t.id === sel.value;
    const pick = `data-pick="${t.id}"`;
    return `<div class="prow ${above.has(t.id) ? 'cur' : ''}" style="padding-left:${depth * 16}px"><button type="button" class="pname" ${has ? `data-open="${t.id}" aria-expanded="${on}"` : pick}><i>${has ? (on ? '▾' : '▸') : ''}</i><span>${esc(t.name)}${cur ? ' ✓' : ''}</span></button>${has ? `<button type="button" class="small" ${pick} aria-label="Escolher ${esc(t.name)}">Escolher</button>` : ''}</div>${has && on ? rows(t.id, depth + 1) : ''}`;
  }).join('');
  const paint = () => { d.querySelector('.ptree').innerHTML = (blank ? `<div class="prow"><button type="button" class="pname" data-pick=""><i></i><span class="muted">${esc(blank.textContent)}</span></button></div>` : '') + rows(null, 0); };
  d.innerHTML = '<div class="row between"><h2>Escolher</h2><button type="button" class="iconbtn ghost" data-close aria-label="Fechar">✕</button></div><p class="muted">Toque para abrir. Para usar o grupo inteiro, toque em Escolher.</p><div class="ptree"></div>';
  paint();
  d.onclick = e => {
    if (e.target === d || e.target.closest('[data-close]')) { d.close(); return; }
    const o = e.target.closest('[data-open]'), k = e.target.closest('[data-pick]');
    if (o) { const id = o.dataset.open; opened.has(id) ? opened.delete(id) : opened.add(id); paint(); d.querySelector(`[data-open="${id}"]`)?.focus({ preventScroll: true }); }
    else if (k) {
      d.close(); const el = sel.isConnected ? sel : sel.id && $(sel.id); if (!el || el.value === k.dataset.pick) return;
      el.value = k.dataset.pick; el.dispatchEvent(new Event('change', { bubbles: true }));
    }
  };
  d.showModal(); d.scrollTop = 0;
}
document.addEventListener('click', e => { const w = e.target.closest?.('.tsel'); if (w) { e.preventDefault(); pickTopic(w.querySelector('select')); } });
document.addEventListener('keydown', e => { const w = e.target.closest?.('.tsel'); if (w && ['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(e.key)) { e.preventDefault(); pickTopic(w.querySelector('select')); } });
const minutes = (ids, from, to) => state.sessions.reduce((s, x) => s + ((!ids || ids.has(x.topic)) && x.date >= from && x.date <= to ? x.min : 0), 0);

/* ---------- períodos ---------- */
// Períodos de vários meses: quantos meses tem cada um
const LONG = { quarter: 3, semester: 6, year: 12 };
const MODES = { day: ['Dia', 'Hoje'], week: ['Semana', 'Esta semana'], month: ['Mês', 'Este mês'], quarter: ['Trimestre', 'Este trimestre'], semester: ['Semestre', 'Este semestre'], year: ['Ano', 'Este ano'] };
function range(p = period) {
  const n = LONG[p.mode];
  if (n) {
    const y = p.ref.slice(0, 4), k = Math.floor((+p.ref.slice(5, 7) - 1) / n), m = y + '-' + pad(k * n + 1), last = shiftMonth(m, n - 1), pm = shiftMonth(m, -n);
    const from = m + '-01', to = monthEnd(last);
    return { from, to, label: n === 12 ? y : `${k + 1}º ${MODES[p.mode][0].toLowerCase()} ${y}`, days: Math.round((parse(to) - parse(from)) / 864e5) + 1, prev: { from: pm + '-01', to: monthEnd(shiftMonth(m, -1)) } };
  }
  if (p.mode === 'day') {
    const d = p.ref, x = parse(d), pd = addDays(d, -1);
    return { from: d, to: d, label: `${WD[(x.getDay() + 6) % 7]}, ${x.getDate()} ${MES[x.getMonth()]} ${x.getFullYear()}`, days: 1, prev: { from: pd, to: pd } };
  }
  if (p.mode === 'week') {
    const from = weekStart(p.ref), to = addDays(from, 6), f = parse(from), t = parse(to);
    const label = f.getMonth() === t.getMonth() ? `${f.getDate()} – ${t.getDate()} ${MES[t.getMonth()]} ${t.getFullYear()}` : `${f.getDate()} ${MES[f.getMonth()]} – ${t.getDate()} ${MES[t.getMonth()]} ${t.getFullYear()}`;
    return { from, to, label, days: 7, prev: { from: addDays(from, -7), to: addDays(from, -1) } };
  }
  const m = p.ref.slice(0, 7), from = m + '-01', to = monthEnd(m), pm = shiftMonth(m, -1);
  return { from, to, label: monthName(m), days: parse(to).getDate(), prev: { from: pm + '-01', to: monthEnd(pm) } };
}
const studyDays = () => new Set(state.sessions.map(s => s.date));
function streak() {
  const set = studyDays(); let d = today(); if (!set.has(d)) d = addDays(d, -1);
  let n = 0; while (set.has(d)) { n++; d = addDays(d, -1); } return n;
}
function bestStreak() {
  const ds = [...studyDays()].sort(); let best = 0, cur = 0, prev = null;
  for (const d of ds) { cur = prev && addDays(prev, 1) === d ? cur + 1 : 1; best = Math.max(best, cur); prev = d; } return best;
}
function delta(cur, prev) {
  if (!prev && !cur) return '<span class="delta muted">—</span>';
  if (!prev) return '<span class="delta">↑ novo</span>';
  const p = Math.round((cur - prev) / prev * 100);
  return `<span class="delta ${p < 0 ? 'down' : ''}">${p < 0 ? '↓' : '↑'} ${Math.abs(p)}% <span class="muted" style="font-weight:400">vs anterior</span></span>`;
}

/* ---------- gráficos ---------- */
function donut(parts, center, sub) {
  const r = 52, c = 2 * Math.PI * r, total = parts.reduce((s, p) => s + p.v, 0) || 1; let off = 0;
  const arcs = parts.filter(p => p.v > 0).map(p => { const len = p.v / total * c; const a = `<circle r="${r}" cx="70" cy="70" fill="none" stroke="${p.color}" stroke-width="18" stroke-dasharray="${len} ${c - len}" stroke-dashoffset="${-off}"/>`; off += len; return a; }).join('');
  return `<svg viewBox="0 0 140 140" width="150" height="150" style="flex:none"><g transform="rotate(-90 70 70)"><circle r="${r}" cx="70" cy="70" fill="none" stroke="#ece4d6" stroke-width="18"/>${arcs}</g><text x="70" y="70" text-anchor="middle" font-family="Georgia,serif" font-size="27" font-weight="600" fill="#22383a">${center}</text><text x="70" y="90" text-anchor="middle" font-size="10.5" fill="#7b7f76">${sub}</text></svg>`;
}
function lineChart(labels, a, b) {
  const W = 520, H = 220, L = 38, R = 14, T = 14, B = 30, max = Math.max(60, ...a, ...b);
  const step = max <= 120 ? 30 : max <= 300 ? 60 : max <= 600 ? 120 : max <= 1500 ? 240 : Math.ceil(max / 360 / 5) * 360, top = Math.ceil(max / step) * step;
  const x = i => L + (labels.length === 1 ? 0 : i * (W - L - R) / (labels.length - 1)), y = v => T + (H - T - B) * (1 - v / top);
  let g = '';
  for (let v = 0; v <= top; v += step) g += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="#ece4d6"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="#7b7f76">${v ? Math.round(v / 60 * 10) / 10 + 'h' : '0'}</text>`;
  g += labels.map((l, i) => `<text x="${x(i)}" y="${H - 8}" text-anchor="middle" font-size="11" fill="#7b7f76">${l}</text>`).join('');
  const path = arr => arr.map((v, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1)).join(' ');
  const pts = (arr, c) => arr.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="4.5" fill="${c}" stroke="#fff" stroke-width="2"><title>${fmtMin(v)}</title></circle>`).join('');
  const area = `${path(a)} L${x(a.length - 1)} ${y(0)} L${x(0)} ${y(0)}Z`;
  return `<svg viewBox="0 0 ${W} ${H}">${g}<path d="${area}" fill="#1f4a4f" opacity=".07"/><path d="${path(b)}" fill="none" stroke="#e08a62" stroke-width="2.5"/><path d="${path(a)}" fill="none" stroke="#1f4a4f" stroke-width="2.8"/>${pts(b, '#e08a62')}${pts(a, '#1f4a4f')}</svg>`;
}

/* ---------- navegação ---------- */
const TABS = [['geral', 'Visão geral', 'home'], ['pomodoro', 'Pomodoro', 'clock'], ['temas', 'Temas', 'hash'], ['agenda', 'Agenda', 'cal'], ['relatorios', 'Relatórios', 'chart']];
function go(t) { tab = t; render(); scrollTo({ top: 0 }); }
function render() {
  if (!user) return;
  const navHtml = TABS.map(([k, l, ic]) => `<button data-tab="${k}" class="${tab === k || (tab === 'tema' && k === 'temas') ? 'on' : ''}">${icon(ic)}<span>${l}</span></button>`).join('');
  $('nav').innerHTML = navHtml; $('sidenav').innerHTML = navHtml;
  $('sidecap').innerHTML = '<img src="icon.svg" alt="">Fichário';
  const views = { geral: viewGeral, pomodoro: viewPomodoro, temas: viewTemas, tema: viewTema, agenda: viewAgenda, relatorios: viewRelatorios };
  $('content').innerHTML = views[tab]();
  paintTimer();
}
document.addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) go(b.dataset.tab); });

/* ---------- metas do período ---------- */
// A meta de cada recorte (dia, semana, mês...) é o tempo planejado para ele, somado por disciplina.
// Metas que não têm nenhum bloco planejado no ano entram pela parte delas que cabe no período.
// O ano é diferente: vale sempre a meta definida, e o planejamento das semanas não mexe nela.
// Um ajuste feito para a semana ou o mês vale mais que o planejado.
function periodGoals(r) {
  const mode = period.mode, year = r.from.slice(0, 4);
  const when = k => k.day || (k.week ? addDays(k.week, 3) : ''); // sem dia certo: conta no meio da semana
  const inside = k => k.day || !['day', 'week'].includes(mode) ? when(k) >= r.from && when(k) <= r.to : mode === 'week' && k.week === r.from;
  const plan = mode === 'year' ? [] : state.tasks.filter(k => k.plan && k.est && topic(k.topic)), sum = new Map();
  for (const k of plan) if (inside(k)) sum.set(k.topic, (sum.get(k.topic) || 0) + k.est);
  const covered = new Set();
  for (const id of new Set(plan.filter(k => when(k).startsWith(year)).map(k => k.topic))) { pathOf(id).forEach(t => covered.add(t.id)); descendants(id).forEach(x => covered.add(x)); }
  if (mode !== 'day') {
    const own = state.topics.filter(t => !t.archived && t.goal > 0), n = LONG[mode] || 1;
    for (const t of own) {
      const per = gper(t); if (covered.has(t.id)) continue;
      if ((mode === 'week' && per !== 'week') || (mode === 'month' && per === 'year')) continue;
      const ds = descendants(t.id); if (own.some(x => x !== t && ds.has(x.id))) continue; // a meta de dentro já conta
      sum.set(t.id, mode === 'week' ? t.goal * 60 : Math.round(t.goal * 60 * PER_YEAR[per] * n / 12));
    }
  }
  if (mode === 'week' || mode === 'month') {
    // ajuste na área vale por tudo que está dentro; ajuste dentro dela troca a parte daquele item
    const adj = state.topics.filter(t => !t.archived && adjOf(t, mode, r.from) != null), has = new Set(adj.map(t => t.id));
    for (const t of adj) {
      const up = pathOf(t.id).slice(0, -1); if (up.some(p => has.has(p.id))) continue;
      const ds = descendants(t.id); for (const id of [...sum.keys()]) if (ds.has(id)) sum.delete(id);
      up.forEach(p => { if (p.goal > 0 && !plan.some(k => k.topic === p.id)) sum.delete(p.id); });
      const v = adjOf(t, mode, r.from); if (v > 0) sum.set(t.id, v * 60);
    }
  }
  return [...sum].map(([id, g]) => { const m = minutes(descendants(id), r.from, r.to); return { t: topic(id), g, m, p: g ? Math.min(1, m / g) : 0 }; });
}
const goalOpen = new Set();
document.addEventListener('toggle', e => { const id = e.target.dataset?.garea; if (id) goalOpen[e.target.open ? 'add' : 'delete'](id); }, true);
function goalList(goals) {
  const row = (name, m, g, p, color) => `<div class="rank" style="grid-template-columns:1fr auto;margin:6px 0"><span>${esc(name)}</span><b class="muted" style="font-weight:600">${fmtMin(m)} / ${fmtMin(g)}</b><div class="bar" style="grid-column:1/3"><i style="width:${p * 100}%;background:${p >= 1 ? '#1f4a4f' : color}"></i></div></div>`;
  const areas = new Map(); for (const x of goals) { const a = pathOf(x.t.id)[0]; areas.set(a, [...(areas.get(a) || []), x]); }
  return [...areas].sort(([a], [b]) => byOrder(a, b)).map(([a, xs]) => {
    if (xs.length === 1) return row(tPath(xs[0].t.id), xs[0].m, xs[0].g, xs[0].p, xs[0].t.color);
    const g = xs.reduce((n, x) => n + x.g, 0), m = xs.reduce((n, x) => n + Math.min(x.m, x.g), 0);
    return `<details class="garea" data-garea="${a.id}" ${goalOpen.has(a.id) ? 'open' : ''}><summary>${row(a.name, m, g, m / g, a.color)}</summary><div>${xs.map(x => row(pathOf(x.t.id).slice(1).map(t => t.name).join(' › ') || a.name, x.m, x.g, x.p, x.t.color)).join('')}</div></details>`;
  }).join('');
}
const NOSLOT = '<p class="empty">Nada programado com este filtro.</p>';
function dayCard(d) {
  const ws = weekStart(d), list = state.tasks.filter(k => k.day === d && topic(k.topic)), done = list.filter(k => k.done).length;
  return `<div class="card"><div class="head"><h3>${icon('check')}${d === today() ? 'Hoje' : cap(range({ mode: 'day', ref: d }).label)}</h3><button class="small primary" data-act="planWeek" data-id="${ws}">Planejar</button></div>
    ${list.length ? `<p class="muted" style="margin:-6px 0 8px">Semana ${isoWeek(ws)} · ${done} de ${list.length} feitas${plannedTxt(list)}</p><div class="bar" style="margin-bottom:6px"><i style="width:${done / list.length * 100}%;background:var(--teal)"></i></div>${slotBar(list)}<div class="list wlist">${weekRows(dayOrder(bySlot(list)), undefined, true) || NOSLOT}</div>` : '<p class="empty">Nada planejado para este dia.</p>'}
  </div>`;
}

/* ---------- visão geral ---------- */
function viewGeral() {
  const r = range(), all = null;
  const cur = minutes(all, r.from, r.to), prev = minutes(all, r.prev.from, r.prev.to);
  const inR = (s, a) => s.date >= a.from && s.date <= a.to;
  const focusN = state.sessions.filter(s => s.kind === 'pomodoro' && inR(s, r)).length, focusP = state.sessions.filter(s => s.kind === 'pomodoro' && inR(s, r.prev)).length;
  const studied = new Set(state.sessions.filter(s => inR(s, r)).map(s => s.topic)), studiedP = new Set(state.sessions.filter(s => inR(s, r.prev)).map(s => s.topic));
  const activeN = state.topics.filter(t => !t.archived).length;
  const st = streak();

  const goals = periodGoals(r);
  const met = goals.filter(x => x.p >= 1).length, prog = goals.filter(x => x.p > 0 && x.p < 1).length, none = goals.filter(x => x.p === 0).length;
  const pct = goals.length ? Math.round(goals.reduce((a, x) => a + x.p, 0) / goals.length * 100) : 0;

  const upcoming = [...state.events.filter(e => !e.done && e.date >= today()).map(e => ({ k: e.date + (e.time || ''), h: evRow(e) })),
    ...state.tasks.filter(k => !k.done && k.due && topic(k.topic)).map(k => ({ k: k.due, h: taskEvRow(k) }))].sort((a, b) => a.k.localeCompare(b.k)).slice(0, 5);

  // ritmo
  let labels, a, b;
  if (period.mode === 'week' || period.mode === 'day') { const f = weekStart(r.from), days = x => WD.map((_, i) => minutes(null, addDays(x, i), addDays(x, i))); labels = WD; a = days(f); b = days(addDays(f, -7)); }
  else if (LONG[period.mode] > 3) {
    const months = from => Array.from({ length: LONG[period.mode] }, (_, i) => { const m = shiftMonth(from.slice(0, 7), i); return minutes(null, m + '-01', monthEnd(m)); });
    a = months(r.from); b = months(r.prev.from); labels = a.map((_, i) => cap(MES[+r.from.slice(5, 7) - 1 + i]));
  }
  else {
    const buckets = (from, to) => { const out = []; for (let d = from; d <= to; d = addDays(d, 7)) { const e = addDays(d, 6) < to ? addDays(d, 6) : to; out.push(minutes(null, d, e)); } return out; };
    a = buckets(r.from, r.to); b = buckets(r.prev.from, r.prev.to); const n = Math.max(a.length, b.length);
    while (a.length < n) a.push(0); while (b.length < n) b.push(0); labels = a.map((_, i) => (period.mode === 'month' ? 'Sem ' : 'S') + (i + 1));
  }
  // ranking
  const per = {}; for (const s of state.sessions) if (inR(s, r)) per[s.topic] = (per[s.topic] || 0) + s.min;
  const top = Object.entries(per).sort((x, y) => y[1] - x[1]).slice(0, 5), topMax = top[0]?.[1] || 1;

  const stat = (ic, band, lbl, big, d) => `<div class="stat" style="--band:${band}"><div class="ic" style="background:${band}55">${icon(ic)}</div><div class="lbl">${lbl}</div><div class="big">${big}</div>${d}</div>`;
  return `
  <div class="row between" style="margin-top:6px">
    <div class="seg modes">${Object.entries(MODES).map(([k, v]) => `<button data-act="mode" data-v="${k}" class="${period.mode === k ? 'on' : ''}">${v[0]}</button>`).join('')}</div>
    <div class="row" style="gap:4px"><button class="chipbtn" data-act="per" data-v="-1">‹</button><span class="chipbtn">${icon('cal', 'width="15" height="15" style="vertical-align:-2px;margin-right:4px"')}${esc(r.label)}</span><button class="chipbtn" data-act="per" data-v="1">›</button></div>
  </div>
  <div class="stats">
    ${stat('clock', '#a59cc9', 'Horas estudadas', fmtMin(cur), delta(cur, prev))}
    ${stat('check', '#e8a07a', 'Pomodoros', focusN, delta(focusN, focusP))}
    ${stat('layers', '#93b38c', 'Temas estudados', `${studied.size}<span class="muted" style="font:15px system-ui"> de ${activeN}</span>`, delta(studied.size, studiedP.size))}
    ${stat('flame', '#7fa9b8', 'Sequência', st + (st === 1 ? ' dia' : ' dias'), `<span class="delta">Recorde: ${bestStreak()} dias</span>`)}
  </div>
  ${period.mode === 'day' ? dayCard(r.from) : period.mode === 'week' ? weekCard(r.from) : period.mode === 'month' ? monthTasksCard(r) : longTasksCard(r)}
  <div class="grid2">
    <div class="card"><div class="head"><h3>${icon('target')}Metas ${{ day: 'do dia', week: 'da semana', month: 'do mês', quarter: 'do trimestre', semester: 'do semestre', year: 'do ano' }[period.mode]}</h3><button class="link" data-act="goals">Ajustar →</button></div>
      ${goals.length ? `<div class="donutwrap">${donut([{ v: met, color: '#1f4a4f' }, { v: prog, color: '#d9c7a0' }, { v: none, color: '#e8a07a' }], pct + '%', 'média das metas')}
      <div class="legend"><div><i style="background:#1f4a4f"></i>Cumpridas<b>${met}</b></div><div><i style="background:#d9c7a0"></i>Em andamento<b>${prog}</b></div><div><i style="background:#e8a07a"></i>Não iniciadas<b>${none}</b></div>
      </div></div>
      ${goalList(goals)}`
      : state.topics.some(t => t.goal > 0) || state.tasks.some(k => k.plan) ? '<p class="empty">Nenhuma meta para este período. Planeje a semana para ela aparecer aqui.</p>'
      : `<p class="empty">Nenhuma meta ainda. Defina quantas horas quer estudar por semana, mês ou ano em cada área ou disciplina.</p><p style="text-align:center"><button class="primary" data-act="goals">Definir metas</button></p>`}
    </div>
    <div class="card"><div class="head"><h3>${icon('cal')}Próximos prazos</h3><button class="link" data-tab="agenda">Ver todos →</button></div>
      ${upcoming.length ? upcoming.map(x => x.h).join('') : `<p class="empty">Nada marcado. Anote provas, aulas e entregas na Agenda.</p><p style="text-align:center"><button data-act="newEvent">+ Compromisso</button></p>`}
    </div>
  </div>
  <div class="grid2">
    <div class="card chart"><div class="head"><h3>${icon('trend')}Ritmo de estudo</h3><div class="row muted" style="gap:12px"><span><b style="color:#1f4a4f">●</b> ${period.mode === 'day' ? (weekStart(r.from) === weekStart(today()) ? 'Esta semana' : 'Semana ' + isoWeek(weekStart(r.from))) : today() >= r.from && today() <= r.to ? MODES[period.mode][1] : esc(r.label)}</span><span><b style="color:#e08a62">●</b> Anterior</span></div></div>${lineChart(labels, a, b)}</div>
    <div class="card"><div class="head"><h3>${icon('star')}Temas mais estudados</h3><button class="link" data-tab="relatorios">Ver todos →</button></div>
      ${top.length ? top.map(([id, m], i) => `<div class="rank"><b>${i + 1}</b><span>${tNameLinks(id)}</span><b>${fmtMin(m)}</b><div class="bar"><i style="width:${m / topMax * 100}%;background:${tColor(id)}"></i></div></div>`).join('') : `<p class="empty">Ainda sem estudos neste período.</p><p style="text-align:center"><button class="primary" data-tab="pomodoro">Começar um pomodoro</button></p>`}
    </div>
  </div>
  ${shelfCard(true)}
  <div class="footnote">${icon('book', 'width="18" height="18" style="vertical-align:-3px;margin-right:6px"')}Um bloco de cada vez.</div>`;
}
function taskEvRow(k) {
  const d = parse(k.due), left = Math.round((d - parse(today())) / 864e5);
  const when = left < 0 ? `<b style="color:#a2543c">atrasada</b>` : left === 0 ? 'hoje' : left === 1 ? 'amanhã' : `em ${left} dias`;
  return `<div class="ev"><div class="datebox" style="background:${tColor(k.topic)};opacity:.85"><b>${d.getDate()}</b><small>${MES[d.getMonth()]}</small></div><div class="grow"><div class="t">${esc(k.title)}</div><div class="muted">${subLabel(k) || 'Tarefa'} · ${tNameLinks(k.topic)} · ${when}</div></div><input type="checkbox" data-act="doneTask" data-id="${k.id}" style="width:22px;height:22px;flex:none" aria-label="Feita"></div>`;
}
function evRow(e) {
  const d = parse(e.date), c = e.topic ? tColor(e.topic) : '#7a6a58';
  const left = Math.round((d - parse(today())) / 864e5);
  const when = left === 0 ? 'hoje' : left === 1 ? 'amanhã' : left > 1 ? `em ${left} dias` : longDate(e.date);
  return `<div class="ev ${e.done ? 'done' : ''}"><div class="datebox" style="background:${c}"><b>${d.getDate()}</b><small>${MES[d.getMonth()]}</small></div><div class="grow"><div class="t">${esc(e.title)}</div><div class="muted">${KINDS[e.kind]}${e.topic ? ' · ' + tNameLinks(e.topic) : ''}${e.time ? ' · ' + e.time : ''} · ${when}</div></div><button class="iconbtn ghost" data-act="editEvent" data-id="${e.id}" aria-label="Editar">${icon('edit')}</button></div>`;
}

/* ---------- pomodoro ---------- */
const TKEY = 'fichario-timer';
let T = (() => { try { const t = JSON.parse(localStorage.getItem(TKEY)); if (t && ['focus', 'short', 'long'].includes(t.phase)) return t; } catch {} return null; })() || { phase: 'focus', running: false, endsAt: null, remaining: null, topic: null, count: 0, startedAt: null };
const dur = ph => (state.settings[ph] || 25) * 60;
// Duração da etapa em andamento: fica guardada ao começar, para não mudar se o ajuste mudar em outro aparelho
const total = () => T.total || dur(T.phase);
const inProgress = () => T.running || T.remaining != null;
const remaining = () => T.running ? Math.max(0, Math.round((T.endsAt - Date.now()) / 1000)) : (T.remaining ?? total());
const FOCUS_PRESETS = [25, 30, 45], FOCUS_MAX = 600;
const saveT = () => localStorage.setItem(TKEY, JSON.stringify(T));
const mmss = s => pad(Math.floor(s / 60)) + ':' + pad(s % 60);
const PH = { focus: 'Foco', short: 'Pausa curta', long: 'Pausa longa' };
let audio;
function beep() {
  if (!state.settings.sound) return;
  try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); [0, .35, .7].forEach((t, i) => { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = i === 2 ? 880 : 660; g.gain.setValueAtTime(.0001, audio.currentTime + t); g.gain.exponentialRampToValueAtTime(.25, audio.currentTime + t + .02); g.gain.exponentialRampToValueAtTime(.0001, audio.currentTime + t + .3); o.connect(g).connect(audio.destination); o.start(audio.currentTime + t); o.stop(audio.currentTime + t + .32); }); } catch {}
  try { navigator.vibrate?.([200, 100, 200]); } catch {}
}
function notify(msg) {
  try { if ('Notification' in window && Notification.permission === 'granted' && document.hidden) navigator.serviceWorker?.ready.then(r => r.showNotification('Fichário', { body: msg, icon: 'icon.svg', tag: 'fichario-timer' })); } catch {}
}
/* ---------- estante: cada área é um fichário que engorda ---------- */
// 1 folha = 25 minutos de estudo registrados
const sheets = min => Math.floor(min / 25);
// Fichário deitado, visto pela lombada. A altura (grossura) cresce com as folhas.
const FACES = ['ᵔᴗᵔ', '•ᴗ•', '^ᴗ^', '•◡•', 'ᵔ◡ᵔ'];
function slabSVG(t, n, idx) {
  const W = 240, d = 10, h = Math.round(24 + Math.min(46, Math.sqrt(n) * 5.2)), cw = W - d - 26, c = t.color;
  const dark = `color-mix(in srgb, ${c} 66%, #1b2a26)`, light = `color-mix(in srgb, ${c} 72%, #fff)`, cy = d + h / 2;
  let lines = ''; for (let y = d + 7; y < d + h - 5; y += 3) lines += `<line x1="${cw - 2}" y1="${y}" x2="${cw + 20}" y2="${y}" stroke="#e5dac6" stroke-width="1"/>`;
  const maxCh = Math.floor((cw - 92) / 6.6), name = t.name.length > maxCh ? t.name.slice(0, maxCh - 1) + '…' : t.name;
  const lw = Math.min(cw - 86, name.length * 6.6 + 22), r = Math.min(7.5, h / 2 - 5);
  const face = h >= 26 ? `<text x="${16 + lw + 22}" y="${cy + 1}" text-anchor="middle" dominant-baseline="central" font-size="13" font-weight="700" fill="${dark}">${FACES[idx % FACES.length]}</text><circle cx="${16 + lw + 9}" cy="${cy + 5}" r="2.6" fill="#f2a0a8" opacity=".7"/><circle cx="${16 + lw + 35}" cy="${cy + 5}" r="2.6" fill="#f2a0a8" opacity=".7"/>` : '';
  return `<svg viewBox="0 0 ${W} ${h + d}" width="100%" aria-hidden="true" style="display:block">
    <path d="M${cw - 4} ${d + 3}h18a6 6 0 0 1 6 6v${h - 12}a6 6 0 0 1 -6 6h-18z" fill="#fffaf0" stroke="#d8ccb6" stroke-width="1.5"/>${lines}
    <path d="M${cw + 2} ${d + 2}l${d - 2} -${d - 2}h12l-${d - 4} ${d - 1}z" fill="#f4ead8" stroke="#d8ccb6" stroke-width="1.2"/>
    <path d="M3 ${d + 1}L${d + 2} 1.5H${cw + d - 1}L${cw - 1} ${d + 1}Z" fill="${light}" stroke="${dark}" stroke-width="1.8" stroke-linejoin="round"/>
    <rect x="1.5" y="${d}" width="${cw}" height="${h - 1.5}" rx="7" fill="${c}" stroke="${dark}" stroke-width="2"/>
    <rect x="16" y="${cy - 10}" width="${lw}" height="20" rx="10" fill="#fffaf0"/>
    <text x="${16 + lw / 2}" y="${cy + 0.5}" text-anchor="middle" dominant-baseline="central" font-family="system-ui,sans-serif" font-weight="600" font-size="11.5" fill="#2e3f37">${esc(name)}</text>
    ${face}
    <circle cx="${cw - 20}" cy="${cy}" r="${r}" fill="#5b4632" stroke="#fffaf0" stroke-width="2.5"/>
  </svg>`;
}
function shelfCard(compact = false) {
  const wk = range({ mode: 'week', ref: today() });
  const books = roots().map((t, i) => { const ids = descendants(t.id); const n = sheets(minutes(ids, '0000-01-01', '9999-12-31')), w = sheets(minutes(ids, wk.from, wk.to)); return { t, n, w, i, h: 24 + Math.min(46, Math.sqrt(n) * 5.2) }; });
  const list = (compact ? books.filter(b => b.n > 0) : books.slice()).sort((a, b) => b.n - a.n || a.t.order - b.t.order);
  const total = books.reduce((a, b) => a + b.n, 0), week = books.reduce((a, b) => a + b.w, 0);
  if (compact && !list.length) return '';
  // distribui em pilhas equilibradas (o mais grosso vai para a pilha mais baixa)
  const nP = Math.max(1, Math.min(innerWidth < 720 ? 2 : 4, Math.ceil(list.length / 5))), piles = Array.from({ length: nP }, () => ({ h: 0, b: [] }));
  for (const b of list) { const p = piles.reduce((m, x) => x.h < m.h ? x : m); p.b.push(b); p.h += b.h; }
  piles.sort((a, b) => b.h - a.h); if (piles.length > 2) piles.splice(0, 0, ...piles.splice(1, 1)); // a mais alta no meio
  return `<div class="card"><div class="head"><h3>${icon('book')}Estante</h3><span class="muted">${total} folha${total === 1 ? '' : 's'}${week ? ` · +${week} esta semana` : ''}</span></div>
    ${compact ? '' : `<p class="muted" style="margin:-6px 0 12px">Cada 25 min de estudo viram uma folha nova no fichário da área. Quanto mais folhas, mais gordinho.</p>`}
    <div class="desk">${piles.map(p => `<div class="pile">${p.b.slice().reverse().map((b, i, arr) => `<button class="slab" style="z-index:${arr.length - i}" data-act="openTopic" data-id="${b.t.id}" title="${esc(b.t.name)}: ${b.n} folha${b.n === 1 ? '' : 's'}${b.w ? ` (+${b.w} esta semana)` : ''}">${b.w ? `<span class="grew">+${b.w}</span>` : ''}${slabSVG(b.t, b.n, b.i)}</button>`).join('')}</div>`).join('')}</div>
    <p class="muted" style="margin-top:10px;text-align:center">${list.slice(0, 6).map(b => `<span style="color:${b.t.color}">●</span> ${esc(b.t.name)} ${b.n}`).join(' · ')}${list.length > 6 ? ' · …' : ''}</p>
  </div>`;
}
let toastT;
function toast(msg) { let el = $('toast'); if (!el) { el = document.createElement('div'); el.id = 'toast'; document.body.appendChild(el); } el.innerHTML = msg; el.className = 'show'; clearTimeout(toastT); toastT = setTimeout(() => { el.className = ''; }, 3800); }
function viewPomodoro() {
  const s = state.settings, rem = remaining(), tot = total(), foc = Math.round((T.phase === 'focus' ? tot : dur('focus')) / 60), own = !FOCUS_PRESETS.includes(foc), C = 2 * Math.PI * 92;
  const todayS = state.sessions.filter(x => x.date === today()).sort((a, b) => (b.start || '').localeCompare(a.start || ''));
  const done = T.count % s.every;
  return `<div class="grid2">
  <div class="card timer">
    <div class="seg">${['focus', 'short', 'long'].map(p => `<button data-act="phase" data-v="${p}" class="${T.phase === p ? 'on' : ''}">${PH[p]}</button>`).join('')}</div>
    <div class="ring"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="92" fill="none" stroke="#ffffff22" stroke-width="10"/><circle id="ringbar" cx="100" cy="100" r="92" fill="none" stroke="${T.phase === 'focus' ? '#f3d58f' : '#93b38c'}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - rem / tot)}"/></svg>
      <div class="time"><b id="clock">${mmss(rem)}</b><span>${T.phase === 'focus' ? (T.running ? 'concentrada' : 'pronta para focar') : 'respire, alongue, beba água'}</span></div></div>
    ${T.phase === 'focus' ? `<div class="mins" role="group" aria-label="Tempo de foco">${FOCUS_PRESETS.map(m => `<button data-act="focusMin" data-v="${m}" class="${foc === m ? 'on' : ''}" aria-pressed="${foc === m}">${m} min</button>`).join('')}<button data-act="focusOwn" class="${own ? 'on' : ''}" aria-pressed="${own}">${own ? `${foc} min ✎` : 'Outro…'}</button></div>` : ''}
    <span class="tsel" role="button" tabindex="0" aria-haspopup="dialog" aria-label="Escolher na lista"><select tabindex="-1" id="ptopic" data-act="ptopic" aria-label="Tema">${topicOptions(T.topic, { blank: 'Escolha o tema…' })}</select></span>
    ${T.topic && subjectsOf(T.topic).length ? `<select id="psubj" aria-label="Assunto" style="margin-top:8px"><option value="">Assunto (opcional)</option>${(() => { const walk = (pid, d) => subjKids(T.topic, pid).map(a => `<option value="${a.id}" ${T.subject === a.id ? 'selected' : ''}>${'\u2003'.repeat(d)}${a.status === 'done' ? '✓ ' : ''}${esc(a.title)}</option>` + walk(a.id, d + 1)).join(''); return walk(null, 0); })()}</select>` : ''}
    <div class="ctl">
      <button class="go" data-act="toggle">${T.running ? 'Pausar' : (rem < tot ? 'Continuar' : 'Começar')}</button>
      ${rem < tot || T.running ? `<button data-act="finish">${T.phase === 'focus' ? 'Encerrar' : 'Pular pausa'}</button>` : `<button data-act="skip">Pular</button>`}
    </div>
    <div class="dots">${Array.from({ length: s.every }, (_, i) => `<i class="${i < done ? 'on' : ''}"></i>`).join('')}</div>
    <p style="margin-top:8px;color:#cfe0db;font-size:13px">${done} de ${s.every} até a pausa longa · ${s.focus}/${s.short}/${s.long} min <button class="link" style="color:#f3d58f" data-act="settings">Ajustar</button></p>
  </div>
  <div class="card"><div class="head"><h3>${icon('book')}Hoje · ${fmtMin(todayS.reduce((a, x) => a + x.min, 0))}</h3><button class="small" data-act="newSession">+ Registrar sem timer</button></div>
    ${todayS.length ? `<div class="list">${todayS.map(x => sessRow(x)).join('')}</div>` : '<p class="empty">Nenhum estudo registrado hoje ainda.</p>'}
  </div></div>
  ${shelfCard()}`;
}
function sessRow(x, hideTopic = false) {
  const sub = x.subject && subjName(x.subject);
  const hr = x.start ? new Date(x.start).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '';
  return `<div class="item"><span style="width:10px;height:10px;border-radius:50%;background:${tColor(x.topic)};flex:none"></span><div class="grow"><b>${hideTopic ? (sub ? esc(sub) : esc(topic(x.topic)?.name || '')) : tNameLinks(x.topic)}</b><div class="muted">${!hideTopic && sub ? esc(sub) + ' · ' : ''}${hideTopic ? fmtDate(x.date) + ' · ' : ''}${x.kind === 'pomodoro' ? '🍅 Pomodoro' : '✍️ Manual'}${x.task ? ' · tarefa feita' : ''}${hr ? ' · ' + hr : ''}${x.note ? ' · ' + esc(x.note) : ''}</div></div><b>${fmtMin(x.min)}</b><button class="iconbtn ghost" data-act="editSession" data-id="${x.id}" aria-label="Editar">${icon('edit')}</button></div>`;
}
function startTimer() {
  if (T.phase === 'focus' && (!T.topic || !topic(T.topic))) { alert('Escolha o tema antes de começar.'); $('ptopic')?.focus(); return; }
  try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume?.(); } catch {}
  try { if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission(); } catch {}
  const rem = remaining();
  if (T.phase === 'focus' && !T.startedAt) T.startedAt = new Date().toISOString();
  T.total = total(); T.running = true; T.endsAt = Date.now() + rem * 1000; T.remaining = null; saveT(); render();
}
function pauseTimer() { T.remaining = remaining(); T.running = false; T.endsAt = null; saveT(); render(); }
function setPhase(ph, run = false) { T.phase = ph; T.running = false; T.endsAt = null; T.remaining = null; T.total = null; T.startedAt = null; saveT(); if (run) startTimer(); else render(); }
// Troca o tempo de foco. Com o relógio em andamento, o que já foi estudado continua contando.
function setFocusMin(min) {
  if (T.phase === 'focus' && inProgress()) {
    const spent = total() - remaining();
    if (min * 60 <= spent) { alert(`Você já estudou ${Math.floor(spent / 60)} min neste pomodoro. Escolha um tempo maior ou toque em Encerrar.`); return false; }
    if (blocked) return commit(() => {});
    const rem = min * 60 - spent; T.total = min * 60;
    if (T.running) T.endsAt = Date.now() + rem * 1000; else T.remaining = rem;
    saveT();
  }
  return state.settings.focus === min ? (render(), true) : commit(s => { s.settings.focus = min; });
}
function focusDialog() {
  openModal(`<h2>Tempo de foco</h2>
    <label>Quantos minutos?</label><input name="min" type="number" min="1" max="${FOCUS_MAX}" step="1" required inputmode="numeric" value="${Math.round((T.phase === 'focus' ? total() : dur('focus')) / 60)}">
    <p class="muted">Fica valendo para os próximos pomodoros também.</p>
    <div class="actions"><button type="button" data-m="cancel" class="grow">Cancelar</button><button class="primary grow">Usar</button></div>`,
  f => { const x = Math.round(+f.min.value); return x >= 1 && x <= FOCUS_MAX ? setFocusMin(x) : false; });
  $('modal').querySelector('[name=min]').select();
}
function addSession(min, startIso, endTs) {
  const date = iso(new Date(endTs || Date.now()));
  const subject = T.subject && state.subjects.some(a => a.id === T.subject && a.topic === T.topic) ? T.subject : null;
  return commit(s => { s.sessions.push({ id: uid(), topic: T.topic, subject, date, start: startIso || new Date().toISOString(), min, kind: 'pomodoro', note: null }); const a = subject && s.subjects.find(y => y.id === subject); if (a && a.status === 'todo') a.status = 'doing'; });
}
function complete() {
  const wasFocus = T.phase === 'focus', ends = T.endsAt;
  if (wasFocus) {
    if (T.topic && topic(T.topic)) { const r = pathOf(T.topic)[0], n = () => r ? sheets(minutes(descendants(r.id), '0000-01-01', '9999-12-31')) : 0, n0 = n(); addSession(Math.round(total() / 60), T.startedAt, ends); if (n() > n0) toast(`📄 Nova folha no fichário de <b>${esc(r.name)}</b>`); }
    T.count++;
  }
  beep();
  const next = wasFocus ? (T.count % state.settings.every === 0 ? 'long' : 'short') : 'focus';
  notify(wasFocus ? `Pomodoro concluído! Hora de ${PH[next].toLowerCase()}.` : 'Pausa encerrada. Bora focar?');
  setPhase(next, state.settings.auto && Date.now() - ends < 60000);
}
function finishEarly() {
  if (T.phase !== 'focus') { setPhase('focus'); return; }
  const spent = Math.floor((total() - remaining()) / 60);
  if (spent >= 1 && T.topic && confirm(`Salvar ${spent} min de estudo de ${tName(T.topic)}?`)) { addSession(spent, T.startedAt); }
  else if (!confirm('Descartar este pomodoro?')) return;
  setPhase('focus');
}
function paintTimer() {
  const rem = remaining(), on = T.running;
  const c = $('clock'); if (c) { c.textContent = mmss(rem); const r = $('ringbar'), C = 2 * Math.PI * 92; if (r) r.setAttribute('stroke-dashoffset', C * (1 - rem / total())); }
  const showMini = user && tab !== 'pomodoro' && (on || (T.remaining != null && T.remaining < total()));
  $('mini').hidden = !showMini;
  if (showMini) $('mini').textContent = `${T.phase === 'focus' ? '🍅' : '☕'} ${mmss(rem)}${T.phase === 'focus' && T.topic ? ' · ' + (topic(T.topic)?.name || '') : ''}${on ? '' : ' (pausado)'}`;
  $('sidetimer').textContent = on ? `${PH[T.phase]} · ${mmss(rem)}` : '';
  document.title = on ? `${mmss(rem)} · ${PH[T.phase]} · Fichário` : 'Fichário · Estudos';
}
function tick() { if (user && T.running && Date.now() >= T.endsAt) complete(); paintTimer(); }
setInterval(tick, 500);
document.addEventListener('visibilitychange', tick);
$('mini').onclick = () => go('pomodoro');

/* ---------- temas ---------- */
function topicMeta(t) {
  const ids = descendants(t.id), subs = state.subjects.filter(a => ids.has(a.topic)), done = subs.filter(a => a.status === 'done').length;
  const tasks = state.tasks.filter(k => !k.plan && ids.has(k.topic) && !k.done), late = tasks.filter(k => k.due && k.due < today()).length;
  return { subs: subs.length, done, tasks: tasks.length, late };
}
function viewTemas() {
  const wk = range({ mode: 'week', ref: today() });
  const row = (t, d) => {
    const ch = kids(t.id), isOpen = open.has(t.id), m = minutes(descendants(t.id), wk.from, wk.to), meta = topicMeta(t);
    const gs = hasGoal(t) ? goalStatus(t) : null;
    const bits = [fmtMin(m) + ' esta semana'];
    if (gs) bits.push(`meta ${fmtMin(gs.m)} de ${goalLabel(t)}`);
    if (meta.subs) bits.push(`${meta.done}/${meta.subs} assuntos`);
    if (meta.tasks) bits.push(`${meta.tasks} tarefa${meta.tasks > 1 ? 's' : ''}${meta.late ? ` (<b style="color:#a2543c">${meta.late} atrasada${meta.late > 1 ? 's' : ''}</b>)` : ''}`);
    return `<div class="trow" style="padding-left:${d * 22}px">
      <button class="caret ${ch.length ? '' : 'none'}" data-act="fold" data-id="${t.id}" aria-label="Abrir">${isOpen ? '▾' : '▸'}</button>
      <span class="hash" style="color:${t.color}">#</span>
      <button class="grow tname" data-act="openTopic" data-id="${t.id}"><span class="name">${esc(t.name)}</span>${d ? ` <span class="pill">${TKINDS[kindOf(t)]}</span>` : ''}<div class="muted">${bits.join(' · ')}</div>
      ${gs ? `<div class="bar"><i style="width:${gs.p * 100}%;background:${t.color}"></i></div>` : meta.subs ? `<div class="bar"><i style="width:${meta.done / meta.subs * 100}%;background:${t.color}"></i></div>` : ''}</button>
      <button class="iconbtn" style="background:${t.color};color:#fff;border:0" data-act="study" data-id="${t.id}" aria-label="Estudar">${icon('play', 'width="15" height="15"')}</button>
    </div>${isOpen ? ch.map(c => row(c, d + 1)).join('') : ''}`;
  };
  const arch = state.topics.filter(t => t.archived);
  return `<div class="card"><div class="head"><h3>${icon('hash')}Estudos</h3><button class="primary small" data-act="newTopic">+ Área</button></div>
    <p class="muted" style="margin:-4px 0 8px">Toque no nome para ver cursos, disciplinas, assuntos e tarefas. ▶ começa um pomodoro.</p>
    ${roots().map(t => row(t, 0)).join('') || '<p class="empty">Nenhuma área.</p>'}</div>
  ${arch.length ? `<div class="card"><details><summary><b>Arquivados (${arch.length})</b></summary><div class="list">${arch.map(t => `<div class="item"><span class="hash" style="color:${t.color};font:700 18px Georgia">#</span><span class="grow">${esc(tName(t.id))}</span><button class="small" data-act="unarchive" data-id="${t.id}">Restaurar</button></div>`).join('')}</div></details></div>` : ''}`;
}

/* página de uma área / curso / disciplina */
let curTopic = null, addingTask = null; const lastSubj = {}, taskFilter = {};
// Metas: cada tema tem horas e um período (semana, mês ou ano)
const GPER = { week: ['semanal', 'semana', 'esta semana'], month: ['mensal', 'mês', 'este mês'], year: ['anual', 'ano', 'este ano'] };
const gper = t => t.goalPer || 'week';
function perRange(per, ref = today()) {
  if (per === 'week') { const f = weekStart(ref); return { from: f, to: addDays(f, 6) }; }
  if (per === 'month') { const m = ref.slice(0, 7); return { from: m + '-01', to: monthEnd(m) }; }
  const y = ref.slice(0, 4); return { from: y + '-01-01', to: y + '-12-31' };
}
// Sem meta própria, a meta é a soma das metas dos itens de dentro. Se os períodos forem diferentes, tudo vira horas por ano.
const PER_YEAR = { week: 52, month: 12, year: 1 };
function sumGoals(list) {
  const on = list.filter(x => x.goal > 0); if (!on.length) return { goal: 0, per: null, auto: true };
  const per = on.every(x => x.per === on[0].per) ? on[0].per : 'year';
  return { goal: on.reduce((a, x) => a + (x.per === per ? x.goal : x.goal * PER_YEAR[x.per]), 0), per, auto: true };
}
const effGoal = t => t.goal > 0 ? { goal: t.goal, per: gper(t), auto: false } : sumGoals(kids(t.id).map(effGoal));
const fmtH = h => new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2, useGrouping: false }).format(h);
// Ajuste de uma semana ou de um mês: vale só naquele período e nunca muda a meta anual
const adjKey = (per, ref) => per === 'week' ? 'w' + weekStart(ref) : per === 'month' ? 'm' + ref.slice(0, 7) : '';
const adjOf = (t, per, ref = today()) => t.adj?.[adjKey(per, ref)] ?? null;
function setAdj(t, key, v) { const a = { ...t.adj }; if (v == null) delete a[key]; else a[key] = v; if (Object.keys(a).length) t.adj = a; else delete t.adj; }
const readAdj = v => Number.isFinite(parseFloat(String(v).replace(',', '.'))) ? roundGoal(v) : null; // vazio = sem ajuste
// Horas de um tema num período, já com os ajustes dele e dos itens de dentro
const paceOf = (t, per) => t.goal * PER_YEAR[gper(t)] / PER_YEAR[per];
const goalAt = (t, per, ref = today()) => adjOf(t, per, ref) ?? (t.goal > 0 ? paceOf(t, per) : kids(t.id).reduce((n, k) => n + goalAt(k, per, ref), 0));
const hasGoal = t => effGoal(t).goal > 0 || adjOf(t, 'week') != null || adjOf(t, 'month') != null;
const yearGoal = t => { const e = effGoal(t); return e.goal ? e.goal * PER_YEAR[e.per] : 0; };
const goalLabel = t => { const g = goalStatus(t); return fmtMin(g.g) + '/' + GPER[g.per][1]; };
function goalStatus(t, ref = today()) { const per = adjOf(t, 'week', ref) != null ? 'week' : adjOf(t, 'month', ref) != null ? 'month' : effGoal(t).per || gper(t), r = perRange(per, ref), g = goalAt(t, per, ref) * 60, m = minutes(descendants(t.id), r.from, r.to); return { t, per, g, m, p: g ? Math.min(1, m / g) : 0 }; }
// Progresso de um tema: assuntos e subassuntos concluídos em tudo que está dentro dele
function progressOf(id) { const ids = descendants(id), subs = state.subjects.filter(a => ids.has(a.topic)); const done = subs.filter(a => a.status === 'done').length; return { total: subs.length, done, pct: subs.length ? Math.round(done / subs.length * 100) : 0 }; }
function viewTema() {
  const t = topic(curTopic); if (!t) { tab = 'temas'; return viewTemas(); }
  const path = pathOf(t.id), ch = kids(t.id), ids = descendants(t.id), wk = range({ mode: 'week', ref: today() });
  const wkMin = minutes(ids, wk.from, wk.to), total = minutes(ids, '0000-01-01', '9999-12-31');
  const subs = subjectsOf(t.id), doneS = subs.filter(a => a.status === 'done').length;
  const tasks = topicTasks(t.id), allTasks = tasks.flatMap(k => [k, ...taskKids(k.id)]);
  const sess = state.sessions.filter(s => ids.has(s.topic)).sort((a, b) => b.date.localeCompare(a.date) || (b.start || '').localeCompare(a.start || '')).slice(0, 8);
  const canChild = path.length < MAXDEPTH && (kindOf(t) !== 'disciplina' || ch.length > 0);
  const nextKind = childKind(t.id), childLabel = TKINDS[nextKind].toLowerCase();
  const chRow = c => { const meta = topicMeta(c), m = minutes(descendants(c.id), wk.from, wk.to); return `<div class="item" style="cursor:pointer" data-act="openTopic" data-id="${c.id}"><span class="hash" style="color:${c.color};font:700 18px Georgia">#</span><div class="grow"><b>${esc(c.name)}</b> <span class="pill">${TKINDS[kindOf(c)]}</span><div class="muted">${fmtMin(m)} esta semana${meta.subs ? ` · ${meta.done}/${meta.subs} assuntos` : ''}${meta.tasks ? ` · ${meta.tasks} tarefa${meta.tasks > 1 ? 's' : ''}` : ''}</div>${meta.subs ? `<div class="bar" style="margin-top:6px"><i style="width:${meta.done / meta.subs * 100}%;background:${c.color}"></i></div>` : ''}</div><span class="muted">›</span></div>`; };
  return `<div class="crumbs"><button class="link" data-tab="temas">Temas</button>${path.slice(0, -1).map(p => ` › <button class="link" data-act="openTopic" data-id="${p.id}">${esc(p.name)}</button>`).join('')}</div>
  ${path.slice(0, -1).map(p => { const g = progressOf(p.id); return `<button class="ancestor" style="--c:${p.color}" data-act="openTopic" data-id="${p.id}"><div class="row between"><span><span class="pill" style="background:${p.color};color:#fff">${TKINDS[kindOf(p)]}</span> <b style="font:600 17px Georgia,serif">${esc(p.name)}</b></span><b class="apct">${g.total ? g.pct + '%' : '—'}</b></div><div class="abar"><i style="width:${Math.max(g.pct, g.total ? 1.5 : 0)}%"></i></div><div class="muted" style="margin-top:4px">${g.total ? `${g.done} de ${g.total} assuntos concluídos` : 'Sem assuntos ainda'}</div></button>`; }).join('')}
  <div class="card topichead" style="background:${t.color}">
    <div class="row between"><div class="grow"><span class="pill" style="background:#ffffff33;color:#fff">${TKINDS[kindOf(t)]}</span><h2 style="margin-top:6px;font-size:26px">${esc(t.name)}</h2></div>
    <button class="iconbtn" style="background:#ffffff26;color:#fff;border:0" data-act="editTopic" data-id="${t.id}" aria-label="Editar">${icon('edit')}</button></div>
    <div class="kpis" style="margin-top:14px"><div><b>${fmtMin(wkMin)}</b><span>esta semana</span></div><div><b>${fmtMin(total)}</b><span>no total</span></div><div><b>${(() => { const g = progressOf(t.id); return g.total ? g.pct + '%' : '—'; })()}</b><span>${(() => { const g = progressOf(t.id); return g.total ? `${g.done} de ${g.total} assuntos` : 'dos assuntos'; })()}</span></div></div>
    ${progressOf(t.id).total ? `<div class="bar" style="margin-top:12px;background:#ffffff33"><i style="width:${progressOf(t.id).pct}%;background:#fff"></i></div>` : ''}
    ${hasGoal(t) ? (() => { const gs = goalStatus(t), y = gs.per === 'year' ? 0 : yearGoal(t); return `<button class="goalline" data-act="goal" data-id="${t.id}">${icon('target')}<span class="grow"><b>Meta ${GPER[gs.per][0]}</b> · ${fmtMin(gs.m)} de ${fmtMin(gs.g)}${y ? `<br><small>No ano: ${fmtMin(minutes(ids, ...Object.values(perRange('year'))))} de ${fmtMin(y * 60)}</small>` : ''}<span class="gbar"><i style="width:${gs.p * 100}%"></i></span></span><span class="gpct">${Math.round(gs.p * 100)}%</span></button>`; })()
      : `<button class="goalline nogoal" data-act="goal" data-id="${t.id}">${icon('target')}<span class="grow">Definir meta de estudo</span><span class="gpct">+</span></button>`}
    <div class="row" style="margin-top:14px"><button class="go grow" data-act="study" data-id="${t.id}">${icon('play', 'width="14" height="14" style="vertical-align:-2px;margin-right:6px"')}Estudar agora</button>${canChild ? `<button class="ghostw" data-act="newChild" data-id="${t.id}">+ ${TKINDS[nextKind]}</button>` : ''}</div>
  </div>
  ${ch.length || canChild ? `<div class="card"><div class="head"><h3>${icon('layers')}${(() => { const ks = [...new Set(ch.map(kindOf))]; const pl = { area: 'Áreas', curso: 'Cursos', modulo: 'Módulos', disciplina: 'Disciplinas', outro: 'Itens' }; return ks.length === 1 ? pl[ks[0]] : ch.length ? 'Dentro de ' + esc(t.name) : pl[nextKind]; })()}</h3>${canChild ? `<button class="small" data-act="newChild" data-id="${t.id}">+ Adicionar</button>` : ''}</div>
    ${ch.length ? `<div class="list">${ch.map(chRow).join('')}</div>` : `<p class="empty">Nada aqui ainda. Toque em + Adicionar para incluir ${nextKind === 'disciplina' ? 'uma disciplina' : 'um ' + childLabel}.</p>`}</div>` : ''}
  <div class="grid2">
    <div class="card"><div class="head"><h3>${icon('book')}Assuntos ${subs.length ? `<span class="muted" style="font:13px system-ui">${doneS}/${subs.length}</span>` : ''}</h3></div>
      ${subs.length ? `<div class="bar" style="margin:-4px 0 8px"><i style="width:${doneS / subs.length * 100}%;background:${t.color}"></i></div>` : ''}
      <form class="addrow" data-form="subject" data-id="${t.id}"><input name="title" placeholder="Novo assunto (ex.: Capítulo 2 – Orçamento)" maxlength="300" required><button class="primary">+</button></form>
      <div class="list">${(() => { const walk = (pid, d) => subjKids(t.id, pid).map(a => subjRow(a, d) + walk(a.id, d + 1)).join(''); return walk(null, 0); })() || '<p class="empty">Liste os assuntos para acompanhar o que já estudou.</p>'}</div>
    </div>
    <div class="card"><div class="head"><h3>${icon('check')}Tarefas</h3>${(() => { const n = allTasks.filter(k => !k.done).length; return n ? `<span class="muted">${n} pendente${n > 1 ? 's' : ''}</span>` : ''; })()}</div>
      <form class="taskform" data-form="task" data-id="${t.id}"><input name="title" placeholder="Nova tarefa (ex.: Lista de exercícios)" maxlength="300" required>
        <div class="addrow" style="margin-top:6px"><select name="subject" aria-label="Etiqueta (assunto)">${subjOptions(t.id, lastSubj[t.id] || null, subs.length ? '🏷 Sem etiqueta' : '🏷 Sem assuntos ainda')}</select><button class="primary">+</button></div></form>
      ${subs.length > 1 && tasks.length ? `<div class="chips">${[['', 'Todas'], ...(() => { const o = []; const walk = pid => subjKids(t.id, pid).forEach(a => { if (allTasks.some(k => subjDesc(a.id).has(k.subject))) o.push([a.id, a.title]); walk(a.id); }); walk(null); return o; })()].map(([id, l]) => `<button class="chip ${(taskFilter[t.id] || '') === id ? 'on' : ''}" data-act="taskFilter" data-id="${id}" data-topic="${t.id}">${esc(l)}</button>`).join('')}</div>` : ''}
      <div class="list">${(() => { const f = taskFilter[t.id], list = f ? tasks.filter(k => [k, ...taskKids(k.id)].some(x => subjDesc(f).has(x.subject))) : tasks; return list.map(k => taskTree(k, list.filter(x => x.done === k.done).length > 1)).join('') || '<p class="empty">Nenhuma tarefa ainda.</p>'; })()}</div>
    </div>
  </div>
  <div class="card"><div class="head"><h3>${icon('clock')}Estudos recentes</h3><button class="small" data-act="newSession" data-id="${t.id}">+ Registrar</button></div>${sess.length ? `<div class="list">${sess.map(x => sessRow(x, true)).join('')}</div>` : '<p class="empty">Nenhum estudo registrado ainda.</p>'}</div>`;
}
function subjOptions(tid, sel, blank) {
  const walk = (pid, d) => subjKids(tid, pid).map(a => `<option value="${a.id}" ${sel === a.id ? 'selected' : ''}>${'\u2003'.repeat(d)}${esc(a.title)}</option>` + walk(a.id, d + 1)).join('');
  return (blank != null ? `<option value="">${esc(blank)}</option>` : '') + walk(null, 0);
}
const subjPath = id => { const out = []; let a = state.subjects.find(x => x.id === id), g = 0; while (a && g++ < 10) { out.unshift(a.title); a = a.parent && state.subjects.find(x => x.id === a.parent); } return out.join(' › '); };
const gripHtml = (title, many) => `<button type="button" class="grip" ${many ? '' : 'style="visibility:hidden"'} title="Arraste para reordenar" aria-label="Reordenar ${esc(title)}: arraste ou use as setas para cima e para baixo"><svg viewBox="0 0 10 16" width="10" height="16" fill="currentColor" aria-hidden="true"><circle cx="2" cy="2" r="1.5"/><circle cx="8" cy="2" r="1.5"/><circle cx="2" cy="8" r="1.5"/><circle cx="8" cy="8" r="1.5"/><circle cx="2" cy="14" r="1.5"/><circle cx="8" cy="14" r="1.5"/></svg></button>`;
/* sub-tarefas: são tarefas completas (semana, dia, tempo e prazo próprios) com o id da principal em "parent". Um nível só. */
const parentTask = k => (k.parent && state.tasks.find(x => x.id === k.parent && !x.plan && x.id !== k.id)) || null; // principal apagada em outro aparelho: vira tarefa solta
const taskKids = (id, s = state) => s.tasks.filter(x => x.parent === id && !x.plan).sort((a, b) => (a.order ?? 1e9) - (b.order ?? 1e9));
const subLabel = k => { const p = parentTask(k); return p ? `<span class="uptask">↳ ${esc(p.title)}</span>` : ''; };
// Marcar a principal marca as sub-tarefas; a última sub-tarefa conclui a principal; desmarcar uma reabre
function setDone(s, id, v) {
  const k = s.tasks.find(x => x.id === id); if (!k) return;
  const put = (x, d) => { if (x.done === d) return; x.done = d; if (d) logDone(s, x); else unlogDone(s, x); };
  put(k, v);
  if (v) taskKids(id, s).forEach(x => put(x, true));
  const p = k.parent && s.tasks.find(x => x.id === k.parent); if (p) put(p, taskKids(p.id, s).every(x => x.done));
}
/* Tarefa feita com tempo vira estudo registrado (sessão com o id da tarefa em "task").
   k.cov guarda o que já estava coberto: { d: data, min: minutos já registrados pelo timer, in: conta dentro da principal/bloco }.
   Só entra o que falta, para não contar em dobro com o pomodoro, as sub-tarefas ou o bloco planejado. */
const holds = (s, k) => s.tasks.filter(x => x.id !== k.id && (x.parent === k.id || x.block === k.id));
const logDate = k => { const t = today(); if (k.day) return k.day < t ? k.day : t; const end = k.week && addDays(k.week, 6); return end && end < t ? end : t; };
function logDone(s, k) {
  if (!k.est || !k.done || s.sessions.some(x => x.task === k.id)) return;
  const d = logDate(k), box = s.tasks.find(x => (x.id === k.parent || x.id === k.block) && x.done && x.est && x.cov);
  if (box) { k.cov = { d, min: 0, in: true }; return; }
  const ids = descendants(k.topic), sum = (l, f) => l.reduce((n, x) => n + f(x), 0), inner = new Set(holds(s, k).map(x => x.id));
  const within = sum(s.sessions.filter(x => inner.has(x.task)), x => x.min) + sum(s.tasks.filter(x => inner.has(x.id) && x.cov), x => x.cov.min);
  const free = sum(s.sessions.filter(x => !x.task && x.date === d && ids.has(x.topic)), x => x.min) - sum(s.tasks.filter(x => x.id !== k.id && x.cov && x.cov.d === d && ids.has(x.topic)), x => x.cov.min);
  const left = Math.max(0, k.est - within), had = Math.min(left, Math.max(0, free)), min = left - had;
  k.cov = { d, min: had };
  if (!min) return;
  const subject = k.subject && s.subjects.some(a => a.id === k.subject && a.topic === k.topic) ? k.subject : null;
  s.sessions.push({ id: uid(), topic: k.topic, subject, date: d, start: null, min, kind: 'pomodoro', note: k.plan ? null : k.title, task: k.id });
  const a = subject && s.subjects.find(y => y.id === subject); if (a && a.status === 'todo') a.status = 'doing';
  toast(`🍅 ${fmtMin(min)} de estudo registrados`);
}
function unlogDone(s, k) {
  s.sessions = s.sessions.filter(x => x.task !== k.id); delete k.cov;
  holds(s, k).filter(x => x.done && x.cov?.in).forEach(x => { delete x.cov; logDone(s, x); });
}
// Mudou o tempo, o dia ou a disciplina de uma tarefa já feita: refaz o registro dela
const logKey = k => [k.est || '', k.day || '', k.topic].join('|');
function relog(s, k, was) { if (k.done && logKey(k) !== was) { unlogDone(s, k); logDone(s, k); } }
function okDone(id, v) { const n = v ? taskKids(id).filter(x => !x.done).length : 0; return !n || confirm(n > 1 ? `Concluir também as ${n} sub-tarefas que faltam?` : 'Concluir também a sub-tarefa que falta?'); }
// A sub-tarefa nova começa na mesma semana e dia da principal
function addSubs(s, pid, titles) {
  const p = s.tasks.find(x => x.id === pid); if (!p || !titles.length) return;
  const on = p.week && p.week >= weekStart(today());
  for (const title of titles) s.tasks.push({ id: uid(), topic: p.topic, parent: p.id, title, due: null, done: false, subject: p.subject || null, week: on ? p.week : null, day: on ? p.day || null : null, block: on ? p.block || null : null });
  if (p.done) { p.done = false; unlogDone(s, p); }
}
// Muda semana/dia da principal levando junto as sub-tarefas pendentes que estavam na mesma semana e dia
function moveTask(s, k, week, day) {
  const w = k.week || null, d = k.day || null;
  for (const x of [k, ...taskKids(k.id, s).filter(x => !x.done && (x.week || null) === w && (x.day || null) === d)]) { x.week = week; x.day = day; }
}
// Cada principal seguida das suas sub-tarefas
function nested(list) { const ids = new Set(list.map(k => k.id)), top = k => !(k.parent && ids.has(k.parent)); return list.filter(top).flatMap(k => [k, ...list.filter(x => x.parent === k.id && !top(x))]); }
const subsShown = k => k.done === open.has((k.done ? 'so' : 'sc') + k.id);
let addingSub = null;
function taskTree(k, many) {
  const ks = taskKids(k.id);
  return taskRow(k, false, false, 0, false, { many }) + (ks.length && subsShown(k) ? ks.map(x => taskRow(x, false, x.subject === k.subject, 26, false, { many: ks.length > 1, sub: true })).join('') : '')
    + (addingSub === k.id ? `<form class="addrow subform" data-form="sub" data-id="${k.id}" data-depth="1"><input name="title" placeholder="Nova sub-tarefa" aria-label="Nova sub-tarefa" maxlength="300" required><button class="primary" aria-label="Adicionar sub-tarefa">+</button></form>` : '');
}
// Tarefas da disciplina: por prazo até ela arrastar alguma; depois vale a ordem dela (as novas entram no fim). Feitas sempre embaixo.
function topicTasks(tid) {
  const l = state.tasks.filter(k => !k.plan && k.topic === tid && !parentTask(k)), own = l.some(k => k.order != null), o = k => own ? k.order ?? 1e9 : 0;
  return l.sort((a, b) => (a.done - b.done) || (o(a) - o(b)) || (a.due || '9999').localeCompare(b.due || '9999'));
}
// ids = nova ordem das tarefas visíveis; com filtro ligado, as escondidas ficam onde estavam
function orderTasks(ids) {
  const k0 = state.tasks.find(k => k.id === ids[0]); if (!k0) return;
  const set = new Set(ids), q = ids.slice(), all = (parentTask(k0) ? taskKids(k0.parent) : topicTasks(k0.topic)).map(k => set.has(k.id) ? q.shift() : k.id);
  commit(s => all.forEach((id, i) => { const k = s.tasks.find(x => x.id === id); if (k) k.order = i; }));
}
function subjRow(a, d = 0) {
  const kidsN = state.subjects.filter(x => x.parent === a.id).length, m = state.sessions.filter(x => subjDesc(a.id).has(x.subject)).reduce((x, y) => x + y.min, 0);
  return `<div class="item srow" data-subj="${a.id}" data-depth="${d}" style="padding-left:${d * 26}px">${gripHtml(a.title, subjKids(a.topic, a.parent || null).length > 1)}<button class="st st-${a.status}" data-act="cycleSubj" data-id="${a.id}" title="Mudar situação">${a.status === 'done' ? '✓' : a.status === 'doing' ? '◐' : ''}</button><div class="grow"><span class="${a.status === 'done' ? 'strike' : ''}${d ? '' : ' strong'}">${esc(a.title)}</span><div class="muted">${SSTAT[a.status]}${kidsN ? ` · ${kidsN} subassunto${kidsN > 1 ? 's' : ''}` : ''}${(() => { const ts = state.tasks.filter(k => k.subject === a.id && !k.done), late = ts.filter(k => k.due && k.due < today()).length; return ts.length ? ` · ${ts.length} tarefa${ts.length > 1 ? 's' : ''}${late ? ` <b style="color:#a2543c">(${late} atrasada${late > 1 ? 's' : ''})</b>` : ''}` : ''; })()}${m ? ' · ' + fmtMin(m) : ''}${a.note ? ' · ' + esc(a.note) : ''}</div></div><button class="iconbtn ghost" data-act="studySubj" data-id="${a.id}" aria-label="Estudar este assunto" style="color:${tColor(a.topic)}">${icon('play', 'width="14" height="14"')}</button><button class="iconbtn ghost" data-act="editSubj" data-id="${a.id}" aria-label="Editar">${icon('edit')}</button></div>`;
}
function taskRow(k, showTopic = false, hideSubj = false, indent = 0, hidePin = false, drag = null, under = false, extra = '') {
  const ks = taskKids(k.id), up = under || drag?.sub ? '' : subLabel(k);
  const late = !k.done && k.due && k.due < today(), left = k.due ? Math.round((parse(k.due) - parse(today())) / 864e5) : null;
  const when = k.due ? (left === 0 ? 'hoje' : left === 1 ? 'amanhã' : left > 1 && left < 8 ? `em ${left} dias` : fmtDate(k.due)) : '';
  return `<div class="item ${indent ? 'subtask' : ''}${drag ? ' srow" data-kind="task" data-depth="' + (drag.sub ? 1 : 0) + '" data-grp="' + (drag.sub ? k.parent : k.done ? 1 : 0) + '" data-subj="' + k.id : ''}" style="${indent ? `padding-left:${indent}px` : ''}">${drag ? gripHtml(k.title, drag.many) : ''}<input type="checkbox" data-act="doneTask" data-id="${k.id}" ${k.done ? 'checked' : ''} style="width:22px;height:22px;flex:none" aria-label="Feita"><div class="grow"><span class="${k.done ? 'strike' : ''}">${esc(k.title)}</span>${(() => { const bits = []; if (up) bits.push(up); if (showTopic) bits.push(`<span style="color:${tColor(k.topic)}">●</span> ${tNameLinks(k.topic)}`); if (!hideSubj && k.subject && subjName(k.subject)) bits.push(`<span class="tag" style="--c:${tColor(k.topic)}">🏷 ${esc(subjName(k.subject))}</span>`); if (when) bits.push(`<span style="${late ? 'color:#a2543c;font-weight:700' : ''}">${late ? 'atrasada · ' : ''}${when}</span>`); if (k.est) bits.push(`⏱ ${fmtMin(k.est)}`);
    if (ks.length) { const n = `${ks.filter(x => x.done).length}/${ks.length} sub-tarefas`; bits.push(drag ? `<button type="button" class="sublink" data-act="foldSub" data-id="${k.id}" aria-expanded="${subsShown(k)}">${subsShown(k) ? '▾' : '▸'} ${n}</button>` : n); }
    if (drag && !drag.sub && !k.done) bits.push(`<button type="button" class="sublink" data-act="addSub" data-id="${k.id}">+ sub-tarefa</button>`); return bits.length ? `<div class="muted">${bits.join(' · ')}</div>` : ''; })()}${extra}</div>${hidePin || (k.done && !k.week) ? '' : (() => { const cur = weekStart(today()), on = k.week === cur, fut = k.week && k.week > cur;
    const lbl = on ? `Sem ${isoWeek(cur)}${k.day ? ' · ' + WD[(parse(k.day).getDay() + 6) % 7] : ''}` : fut ? `Sem ${isoWeek(k.week)}` : `+ Sem ${isoWeek(cur)}`;
    return `<button class="pin ${on || fut ? 'on' : ''}" data-act="pinTask" data-id="${k.id}" title="${on ? 'Tirar da semana ' + isoWeek(cur) : 'Colocar na semana ' + isoWeek(cur)}">${lbl}</button>`; })()}${k.link && okLink(k.link) ? `<a class="pin on" href="${esc(k.link)}" target="_blank" rel="noopener noreferrer">Abrir ↗</a>` : ''}<button class="iconbtn ghost" data-act="editTask" data-id="${k.id}" aria-label="Editar">${icon('edit')}</button></div>`;
}
/* ---------- semana ---------- */
// Bloco de estudo: disciplina + tempo reservados na semana, sem precisar de tarefa (task com plan: true).
// As tarefas postas dentro dele guardam o id em "block" e aparecem logo abaixo.
// Etiquetas das atividades programadas: quando (momento do dia) e como (jeito de estudar). Cada uma pode ter várias (k.slots)
const SLOTS = [['manha1', '🌅', 'Estudo Concentrado da manhã - Parte 1'], ['manha2', '🌅', 'Estudo Concentrado da manhã - Parte 2'], ['ida-academia', '🏋️', 'Caminhada pra academia'], ['volta-academia', '🚶‍♀️', 'Caminhada de volta da academia'], ['ida-trabalho', '💼', 'Caminhada pro trabalho'], ['almoco', '🍽️', 'Horário de almoço'], ['volta-casa', '🏠', 'Caminhada de volta pra casa'],
  ...[['primeiro-contato', '👋', 'Papo de primeiro contato'], ['ouvir-aula', '🎧', 'Ouvir vídeo aula'], ['claude-concentrada', '💬', 'Estudar com o claude concentrada'], ['claude-andando', '👟', 'Estudar com o claude andando'], ['revisar-claude', '🔁', 'Revisar com o claude'], ['revisar-concentrada', '📖', 'Revisar concentrada'], ['questao-claude', '❓', 'Fazer questão com o claude'], ['questao-concentrada', '✏️', 'Fazer questão concentrada']].map(x => [...x, 'como'])];
const SGROUPS = [['', 'Quando'], ['como', 'Como']], slotGroup = x => x[3] || '';
const slotF = new Set(); // filtros ligados na semana e no dia: no máximo um de cada grupo, e os dois se somam
const hasSlot = (k, id) => Array.isArray(k.slots) && k.slots.includes(id);
const slotTags = (k, edit) => { const l = SLOTS.filter(x => hasSlot(k, x[0])); if (!l.length && !edit) return ''; return `<div class="slots">${l.map(x => edit ? `<button type="button" class="slot" data-act="slots" data-id="${k.id}" title="Mudar os filtros">${x[1]} ${x[2]}</button>` : `<span class="slot">${x[1]} ${x[2]}</span>`).join('')}${edit ? `<button type="button" class="slot add" data-act="slots" data-id="${k.id}" aria-label="Escolher os filtros">${l.length ? '+' : '+ filtro'}</button>` : ''}</div>`; };
// O que está dentro de um bloco (ou tarefa principal) segue o momento dele
const slotRoot = (k, list) => { for (let g = 0; g < 5; g++) { const p = !k.plan && list.find(x => x.id !== k.id && (x.id === k.block && x.plan || x.id === k.parent && !x.plan)); if (!p) break; k = p; } return k; };
const bySlot = (list, f = [...slotF]) => list.filter(k => { const t = slotRoot(k, list); return f.every(id => hasSlot(t, id)); });
function slotBar(list) {
  const tops = list.filter(k => slotRoot(k, list) === k), any = slotF.size > 0;
  const btn = (id, txt, on) => `<button type="button" class="pin ${on ? 'on' : ''}" data-act="slotFilter" data-v="${id}" aria-pressed="${on}">${txt}</button>`;
  const rows = SGROUPS.map(([g, name]) => {
    const mine = SLOTS.filter(x => slotGroup(x) === g), rest = [...slotF].filter(id => !mine.some(x => x[0] === id)); // conta já com o filtro do outro grupo
    const l = mine.map(x => ({ x, on: slotF.has(x[0]), used: tops.some(k => hasSlot(k, x[0])), n: tops.filter(k => hasSlot(k, x[0]) && rest.every(id => hasSlot(k, id))).length })).filter(o => o.used || o.on).sort((a, b) => b.on - a.on); // o ligado vem primeiro
    return l.length ? `<div class="slotbar" role="group" aria-label="Filtrar por ${name.toLowerCase()}"><span class="muted">${name}</span>${l.map(o => btn(o.x[0], `${o.x[1]} ${o.x[2]} (${o.n})`, o.on)).join('')}</div>` : '';
  }).join('');
  return rows + (any ? `<p class="muted" style="margin:0 0 4px">${plannedTxt(bySlot(list)).replace(' · ', '') || 'Sem tempo previsto'} neste filtro · <button type="button" class="sublink" data-act="slotFilter" data-v="">Limpar filtro</button></p>` : '');
}
function slotDialog(id) {
  const k = state.tasks.find(x => x.id === id); if (!k) return;
  openModal(`<h2>Filtros da atividade</h2><p class="muted">${esc(k.plan ? tPath(k.topic) : k.title)}<br>Pode marcar mais de um.</p>
    ${SGROUPS.map(([g, name]) => `<p class="ghead">${name}</p>` + SLOTS.filter(x => slotGroup(x) === g).map(x => `<label class="planrow"><input type="checkbox" name="s_${x[0]}" ${hasSlot(k, x[0]) ? 'checked' : ''}><span class="grow">${x[1]} ${x[2]}</span></label>`).join('')).join('')}
    <div class="actions"><button type="button" data-m="cancel" class="grow">Cancelar</button><button class="primary grow">Salvar</button></div>`,
  f => { const on = SLOTS.map(x => x[0]).filter(x => f['s_' + x].checked); commit(s => { s.tasks.find(x => x.id === id).slots = on; }); });
}
function blockRow(k, edit = false) {
  return `<div class="item"><input type="checkbox" data-act="doneTask" data-id="${k.id}" ${k.done ? 'checked' : ''} style="width:22px;height:22px;flex:none" aria-label="Feito"><div class="grow"><span class="strong ${k.done ? 'strike' : ''}"><span style="color:${tColor(k.topic)}">●</span> ${tPathLinks(k.topic)}</span>${k.est ? `<div class="muted">⏱ ${fmtMin(k.est)}</div>` : ''}${slotTags(k, edit)}</div><button class="pin" data-act="editTask" data-id="${k.id}">+ tarefa</button><button class="iconbtn ghost" data-act="editTask" data-id="${k.id}" aria-label="Editar">${icon('edit')}</button></div>`;
}
function weekRows(list, deco = h => h, drag = false) {
  const blocks = new Set(list.filter(k => k.plan).map(k => k.id)), of = k => blocks.has(k.block) ? k.block : null;
  const under = k => list.some(p => p.id === k.parent && !p.plan && of(p) === of(k));
  const tree = (k, ind, topicOf) => (ind ? taskRow(k, k.topic !== topicOf, false, ind, true) : deco(taskRow(k, true, false, 0, true, null, false, slotTags(k, drag)), k))
    + list.filter(x => x.parent === k.id && under(x)).map(x => deco(taskRow(x, false, x.subject === k.subject, ind + 32, true, null, true), x)).join('');
  const one = k => k.plan ? deco(blockRow(k, drag), k) + list.filter(x => x.block === k.id && !under(x)).map(x => tree(x, 32, k.topic)).join('') : tree(k, 0);
  // com arraste: cada bloco (ou tarefa) vira uma unidade, junto com o que está dentro dele
  const unit = k => { const ids = [k, ...list.filter(x => k.plan ? x.block === k.id : x.parent === k.id && under(x))].map(x => x.id); return `<div class="wunit" data-u="${k.id}" data-ids="${ids.join(' ')}">${one(k).replace('<input type="checkbox"', () => slotF.size ? '<input type="checkbox"' : wgrip(k.plan ? tName(k.topic) : k.title) + '<input type="checkbox"')}</div>`; };
  return list.filter(k => !of(k) && !under(k)).map(drag ? unit : one).join('');
}
const wgrip = t => gripHtml(t, true).replace('class="grip"', 'class="grip wgrip"').replace('Arraste para reordenar', 'Arraste para mudar a ordem ou o dia');
// Ordem dentro do dia ("dord"): enquanto ela não arrasta nada naquele dia, vale a ordem de sempre; o que entra depois vai para o fim
const dayOrder = list => list.some(k => k.dord != null) ? list.slice().sort((a, b) => (a.dord ?? 1e9) - (b.dord ?? 1e9)) : list;
// Lê a lista na tela: em que dia (título acima) e em que posição está cada unidade
function readWeek(box) { let day; const out = []; for (const el of box.children) { if (el.dataset.day != null) day = el.dataset.day; else if (el.dataset.u) out.push({ id: el.dataset.u, ids: el.dataset.ids.split(' '), day }); } return out; }
function saveWeek(box, before) {
  const was = new Map(before.map(u => [u.id, u.day])), now = readWeek(box), n = {};
  if (JSON.stringify(now) === JSON.stringify(before)) return false;
  return commit(s => now.forEach(u => {
    const key = u.day ?? '-', moved = u.day !== was.get(u.id);
    s.tasks.find(x => x.id === u.id).dord = n[key] = (n[key] ?? -1) + 1;
    if (moved) for (const id of u.ids) { const x = s.tasks.find(y => y.id === id), k = logKey(x); x.day = u.day || null; if (x.cov) relog(s, x, k); }
  }));
}
// O tempo do bloco (ou da tarefa principal) já inclui o que está dentro dele
const plannedMin = list => { const b = new Set(list.filter(k => k.est).map(k => k.id)), at = new Map(list.map(k => [k.id, k])); const inside = k => b.has(k.block) || b.has(k.parent) || b.has(at.get(k.parent)?.block); return list.reduce((n, k) => n + (inside(k) ? 0 : k.est || 0), 0); };
const plannedTxt = list => { const m = plannedMin(list); return m ? ` · ⏱ ${fmtMin(m)} previstos` : ''; };
const EST = [15, 20, 25, 30, 45, 60, 75, 90, 105, 120, 150, 180, 210, 240, 300, 360, 480];
const estOptions = (v, blank = 'Sem tempo') => `<option value="">${blank}</option>` + [...new Set(v ? [...EST, v] : EST)].sort((a, b) => a - b).map(m => `<option value="${m}" ${m === v ? 'selected' : ''}>${fmtMin(m)}</option>`).join('') + '<option value="outro">Outro tempo…</option>';
// "Outro tempo…": pergunta os minutos e troca a opção pelo valor digitado, antes dos onchange de cada select
document.addEventListener('change', e => {
  const sel = e.target; if (sel.tagName !== 'SELECT') return;
  if (sel.value === 'outro') {
    const prev = sel.dataset.prev ?? [...sel.options].find(o => o.defaultSelected)?.value ?? '';
    const txt = prompt('Quantos minutos? (de 1 a 1440)', ''), n = txt === null || !txt.trim() ? null : Number(txt.trim().replace(',', '.'));
    if (n !== null && !(Number.isInteger(n) && n >= 1 && n <= 1440)) alert('Digite só os minutos, um número inteiro de 1 a 1440.');
    if (Number.isInteger(n) && n >= 1 && n <= 1440) {
      if (![...sel.options].some(o => o.value === String(n))) sel.add(new Option(fmtMin(n), n), [...sel.options].find(o => o.value === 'outro' || +o.value > n));
      sel.value = String(n);
    } else sel.value = prev;
  }
  sel.dataset.prev = sel.value;
}, true);
const dayOptions = (ws, v, blank = 'Dia') => `<option value="">${blank}</option>` + WD.map((w, i) => { const d = addDays(ws, i); return `<option value="${d}" ${v === d ? 'selected' : ''}>${w} ${parse(d).getDate()}</option>`; }).join('');
// Número da semana no ano (padrão ISO: semanas de segunda a domingo)
function isoWeek(ds) { const d = parse(ds); d.setDate(d.getDate() + 3 - (d.getDay() + 6) % 7); const y1 = new Date(d.getFullYear(), 0, 4); return 1 + Math.round(((d - y1) / 864e5 - 3 + (y1.getDay() + 6) % 7) / 7); }
function weekLabel(ws) { const we = addDays(ws, 6), f = parse(ws), t = parse(we); return f.getMonth() === t.getMonth() ? `${f.getDate()} – ${t.getDate()} ${MES[t.getMonth()]}` : `${f.getDate()} ${MES[f.getMonth()]} – ${t.getDate()} ${MES[t.getMonth()]}`; }
function weekCard(ws) {
  const cur = weekStart(today()), list = state.tasks.filter(k => k.week === ws && topic(k.topic));
  const done = list.filter(k => k.done).length, sorted = bySlot(list).sort((a, b) => a.done - b.done);
  const left = ws === cur ? state.tasks.filter(k => !k.done && k.week && k.week < cur && topic(k.topic)) : [];
  const name = `Semana ${isoWeek(ws)}${ws === cur ? '' : ws === addDays(cur, 7) ? ' · próxima' : ''}`;
  // Títulos dos dias e tarefas ficam na mesma lista, para dar para arrastar de um dia para o outro. Dias vazios só aparecem durante o arraste.
  const sect = (day, label, ks) => `<p class="ghead wday${day === today() ? ' today' : ''}${ks.length ? '' : ' empty-day'}" data-day="${day}">${label}</p>${weekRows(dayOrder(ks), undefined, true)}`;
  const dayBlocks = () => { let h = ''; for (let i = 0; i < 7; i++) { const d = addDays(ws, i); h += sect(d, `${WD[i]} · ${parse(d).getDate()} ${MES[parse(d).getMonth()]}${d === today() ? ' · hoje' : ''}`, sorted.filter(k => k.day === d)); }
    return h + sect('', 'Qualquer dia', sorted.filter(k => !k.day || k.day < ws || k.day > addDays(ws, 6))); };
  return `<div class="card"><div class="head"><h3>${icon('check')}${name}</h3><button class="small primary" data-act="planWeek" data-id="${ws}">Planejar</button></div>
    <p class="muted" style="margin:-6px 0 8px">${weekLabel(ws)}${list.length ? ` · ${done} de ${list.length} feitas${plannedTxt(list)}` : ''}</p>
    ${list.length ? `<div class="bar" style="margin-bottom:6px"><i style="width:${done / list.length * 100}%;background:var(--teal)"></i></div>${slotBar(list)}<div class="list wlist">${sorted.length ? dayBlocks() : NOSLOT}</div>` : `<p class="empty">Nada planejado para esta semana. Toque em <b>Planejar</b> para escolher disciplinas e tempo, ou em <b>+ Sem ${isoWeek(ws)}</b> numa tarefa.</p>`}
    ${left.length ? `<div class="leftover"><span>${left.length} tarefa${left.length > 1 ? 's' : ''} de semanas anteriores ficou${left.length > 1 ? 'ram' : ''} por fazer.</span><button class="small" data-act="carryOver">Trazer para esta semana</button></div>` : ''}
  </div>`;
}
// Visão do mês: uma seção para cada semana que toca o mês
// Trimestre, semestre e ano: um resumo por mês (a semana conta no mês da sua quinta-feira); tocar abre o mês
function longTasksCard(r) {
  const months = Array.from({ length: LONG[period.mode] }, (_, i) => shiftMonth(r.from.slice(0, 7), i)), by = Object.fromEntries(months.map(m => [m, []]));
  for (const k of state.tasks) if (k.week && topic(k.topic)) by[addDays(k.week, 3).slice(0, 7)]?.push(k);
  const all = Object.values(by).flat(), done = all.filter(k => k.done).length;
  return `<div class="card"><div class="head"><h3>${icon('check')}Tarefas por mês</h3>${all.length ? `<span class="muted">${done} de ${all.length} feitas</span>` : ''}</div>
    <div class="mgrid">${months.map(m => { const l = by[m], d = l.filter(k => k.done).length; return `<button class="mbox ${m === today().slice(0, 7) ? 'cur' : ''}" data-act="goMonth" data-v="${m}"><b>${cap(MES[+m.slice(5) - 1])}</b><span class="muted">${l.length ? `${d} de ${l.length} feitas` : 'sem tarefas'}</span><span class="muted">${fmtMin(minutes(null, m + '-01', monthEnd(m)))} de estudo</span><span class="bar"><i style="width:${l.length ? d / l.length * 100 : 0}%;background:var(--teal)"></i></span></button>`; }).join('')}</div>
  </div>`;
}
function monthTasksCard(r) {
  const cur = weekStart(today()), weeks = []; for (let ws = weekStart(r.from); ws <= r.to; ws = addDays(ws, 7)) weeks.push(ws);
  const all = state.tasks.filter(k => weeks.includes(k.week) && topic(k.topic)), done = all.filter(k => k.done).length;
  const left = weeks.includes(cur) ? state.tasks.filter(k => !k.done && k.week && k.week < cur && topic(k.topic)) : [];
  const sec = ws => {
    const list = state.tasks.filter(k => k.week === ws && topic(k.topic)).sort((a, b) => (a.done - b.done) || (a.day || '9').localeCompare(b.day || '9'));
    const d = list.filter(k => k.done).length;
    return `<div class="weeksec ${ws === cur ? 'cur' : ''}"><div class="row between"><div><b>Semana ${isoWeek(ws)}</b>${ws === cur ? ' <span class="pill" style="background:var(--gold)">atual</span>' : ''}<div class="muted">${weekLabel(ws)}${list.length ? ` · ${d} de ${list.length} feitas${plannedTxt(list).replace(' previstos', '')}` : ''}</div></div><button class="small" data-act="planWeek" data-id="${ws}">Planejar</button></div>
      ${list.length ? `<div class="list">${weekRows(list, (h, k) => h.replace('<div class="grow"><span', `<div class="grow">${k.day ? `<span class="daytag">${WD[(parse(k.day).getDay() + 6) % 7]} ${parse(k.day).getDate()}</span> ` : ''}<span`))}</div>` : `<p class="muted" style="margin:6px 0 2px">Nada planejado.</p>`}</div>`;
  };
  return `<div class="card"><div class="head"><h3>${icon('check')}Tarefas de ${esc(r.label.split(' ')[0].toLowerCase())}</h3>${all.length ? `<span class="muted">${done} de ${all.length} feitas</span>` : ''}</div>
    ${all.length ? `<div class="bar" style="margin:-4px 0 6px"><i style="width:${done / all.length * 100}%;background:var(--teal)"></i></div>` : ''}
    ${weeks.map(sec).join('')}
    ${left.length ? `<div class="leftover"><span>${left.length} tarefa${left.length > 1 ? 's' : ''} de semanas anteriores ficou${left.length > 1 ? 'ram' : ''} por fazer.</span><button class="small" data-act="carryOver">Trazer para esta semana</button></div>` : ''}
  </div>`;
}
function planWeekDialog(ws) {
  const cur = weekStart(today());
  const pend = state.tasks.filter(k => !k.plan && topic(k.topic) && (!k.done || k.week === ws));
  const groups = []; for (const k of nested(pend)) { let g = groups.find(x => x.id === k.topic); if (!g) groups.push(g = { id: k.topic, items: [] }); g.items.push(k); }
  groups.sort((a, b) => tName(a.id).localeCompare(tName(b.id)));
  openModal(`<h2>Planejar semana</h2>
    <div class="row between" style="margin-top:8px"><button type="button" class="chipbtn" data-w="${addDays(ws, -7)}" ${ws <= cur ? 'disabled' : ''}>‹</button><b>Semana ${isoWeek(ws)} · ${weekLabel(ws)}</b><button type="button" class="chipbtn" data-w="${addDays(ws, 7)}">›</button></div>
    <p class="muted" style="margin-top:8px">Escolha a disciplina e o tempo. As tarefas são opcionais e dá para colocar depois.</p>
    <div class="goallist">
    <div class="padd"><span class="tsel" role="button" tabindex="0" aria-haspopup="dialog" aria-label="Escolher na lista"><select tabindex="-1" id="pb_topic" aria-label="Disciplina">${topicOptions(null, { blank: 'Escolha a disciplina' })}</select></span><div class="row"><select id="pb_est" aria-label="Tempo">${estOptions(null, 'Tempo')}</select><select id="pb_day" aria-label="Dia">${dayOptions(ws, null, 'Qualquer dia')}</select><button type="button" class="small" id="pb_add">+ Adicionar</button></div></div><div id="pblocks"></div>
    ${groups.length ? '<p class="phead">Tarefas (opcional)</p>' : ''}${groups.map(g => `<p class="ghead"><span style="color:${tColor(g.id)}">●</span> ${esc(tName(g.id))}</p>${g.items.map(k => `<label class="planrow"${g.items.some(x => x.id === k.parent) ? ' style="padding-left:26px"' : ''}><input type="checkbox" name="w_${k.id}" ${k.week === ws ? 'checked' : ''}><span class="grow">${esc(k.title)}${g.items.some(x => x.id === k.parent) ? '' : ` <span class="muted">${subLabel(k)}</span>`}${k.subject && subjName(k.subject) ? ` <span class="tag" style="--c:${tColor(k.topic)}">🏷 ${esc(subjName(k.subject))}</span>` : ''}${k.week && k.week !== ws ? `<span class="muted"> · ${k.week < cur ? 'de semana anterior' : 'na semana ' + isoWeek(k.week)}</span>` : ''}</span><select name="d_${k.id}" class="daysel" aria-label="Dia"><option value="">Dia</option>${WD.map((w, i) => { const d = addDays(ws, i); return `<option value="${d}" ${k.week === ws && k.day === d ? 'selected' : ''}>${w} ${parse(d).getDate()}</option>`; }).join('')}</select></label>`).join('')}`).join('')}</div>
    <div class="actions"><button type="button" data-m="cancel" class="grow">Cancelar</button><button class="primary grow">Salvar</button></div>`,
  f => { pushNew(); const sel = pend.map(k => [k.id, f['w_' + k.id].checked, f['d_' + k.id].value || null]); commit(s => { for (const [id, on, day] of sel) { const k = s.tasks.find(x => x.id === id); if (on) { k.week = ws; k.day = day; } else if (k.week === ws) { k.week = null; k.day = null; k.block = null; } }
    for (const o of orig) if (!blocks.some(b => b.id === o.id)) dropBlock(s, o.id);
    for (const b of blocks) { const k = s.tasks.find(x => x.id === b.id); if (!k) s.tasks.push({ id: b.id, topic: b.topic, title: 'Estudar', due: null, done: false, subject: null, plan: true, est: b.est, week: ws, day: b.day }); else { if (k.day !== b.day) s.tasks.forEach(x => { if (x.block === b.id && x.week === ws) x.day = b.day; }); const key = logKey(k); k.est = b.est; k.day = b.day; relog(s, k, key); } }
  }); });
  const M = $('modal'), orig = state.tasks.filter(k => k.plan && k.week === ws && topic(k.topic)).map(k => ({ id: k.id, topic: k.topic, est: k.est || null, day: k.day || null }));
  let blocks = structuredClone(orig);
  const q = x => M.querySelector(x);
  const pushNew = () => { const t = q('#pb_topic').value; if (!t) return false; blocks.push({ id: uid(), topic: t, est: +q('#pb_est').value || null, day: q('#pb_day').value || null }); q('#pb_topic').value = ''; q('#pb_est').value = q('#pb_est').dataset.prev = ''; return true; };
  // só o que foi adicionado agora; o que já estava planejado se edita tocando nele na semana
  const paint = () => {
    const added = blocks.filter(b => !orig.some(o => o.id === b.id));
    q('#pblocks').innerHTML = (added.length ? '<p class="ghead">Adicionadas agora</p>' : '') + added.map(b => `<div class="pblock"><span class="grow"><span style="color:${tColor(b.topic)}">●</span> ${esc(tPath(b.topic))}</span><select data-be="${b.id}" aria-label="Tempo">${estOptions(b.est)}</select><select data-bd="${b.id}" aria-label="Dia">${dayOptions(ws, b.day)}</select><button type="button" class="iconbtn ghost" data-bx="${b.id}" aria-label="Tirar">✕</button></div>`).join('');
    const of = id => blocks.find(b => b.id === id);
    M.querySelectorAll('[data-be]').forEach(e => e.onchange = () => { of(e.dataset.be).est = +e.value || null; });
    M.querySelectorAll('[data-bd]').forEach(e => e.onchange = () => { of(e.dataset.bd).day = e.value || null; });
    M.querySelectorAll('[data-bx]').forEach(e => e.onclick = () => { blocks = blocks.filter(b => b.id !== e.dataset.bx); paint(); });
  };
  paint();
  q('#pb_add').onclick = () => { if (pushNew()) paint(); else q('#pb_topic').focus(); };
  M.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { if ((q('#pb_topic').value || JSON.stringify(blocks) !== JSON.stringify(orig)) && !confirm('Trocar de semana sem salvar o que você planejou aqui?')) return; closeModal(); planWeekDialog(b.dataset.w); });
  // escolher um dia já marca a tarefa; a caixa de seleção do dia não marca/desmarca ao ser tocada
  M.querySelectorAll('.daysel').forEach(sel => { sel.onclick = e => e.preventDefault(); sel.onmousedown = e => e.stopPropagation(); sel.onchange = () => { if (sel.value) M.querySelector(`[name="w_${sel.name.slice(2)}"]`).checked = true; }; });
}
// Tira o bloco; as tarefas que estavam nele continuam na semana
function dropBlock(s, id) { s.tasks = s.tasks.filter(x => x.id !== id); s.tasks.forEach(x => { if (x.block === id) x.block = null; }); }
function blockDialog(k) {
  const pend = () => { const ids = descendants($('modal').querySelector('[name=topic]')?.value || k.topic); return state.tasks.filter(x => !x.plan && (x.block === k.id || (!x.done && ids.has(x.topic) && !state.tasks.some(b => b.id === x.block && b.week === x.week)))); };
  const rows = () => nested(pend()).map(x => `<label class="planrow"><input type="checkbox" data-in="${x.id}" ${x.block === k.id ? 'checked' : ''}><span class="grow ${x.done ? 'strike' : ''}">${esc(x.title)} <span class="muted">${subLabel(x)}</span></span></label>`).join('');
  openModal(`<h2>Estudo planejado</h2>
    <label>Disciplina</label><span class="tsel" role="button" tabindex="0" aria-haspopup="dialog" aria-label="Escolher na lista"><select tabindex="-1" name="topic">${topicOptions(k.topic)}</select></span>
    <div class="row"><div class="grow"><label>Tempo</label><select name="est">${estOptions(k.est)}</select></div><div class="grow"><label>Dia (semana ${isoWeek(k.week)})</label><select name="day">${dayOptions(k.week, k.day, 'Qualquer dia')}</select></div></div>
    <label>Novas tarefas (opcional, uma por linha)</label><textarea name="news" rows="3" placeholder="Ex.: Ler capítulo 2"></textarea>
    <div id="btasks">${rows()}</div>
    <div class="actions"><button type="button" data-m="del" class="danger">Excluir</button><button type="button" data-m="cancel" class="grow">Cancelar</button><button class="primary grow">Salvar</button></div>`,
  f => {
    const tid = f.topic.value; if (!tid) return false;
    const day = f.day.value || null, est = +f.est.value || null, news = f.news.value.split('\n').map(x => x.trim().slice(0, 300)).filter(Boolean);
    const sel = [...f.querySelectorAll('[data-in]')].map(x => [x.dataset.in, x.checked]);
    commit(s => {
      const b = s.tasks.find(x => x.id === k.id), key = logKey(b); Object.assign(b, { topic: tid, day, est }); relog(s, b, key);
      s.tasks.forEach(x => { if (x.block === k.id && x.week === k.week) x.day = day; });
      for (const [id, on] of sel) { const x = s.tasks.find(y => y.id === id); if (on && x.block !== k.id) Object.assign(x, { block: k.id, week: k.week, day }); else if (!on && x.block === k.id) x.block = null; }
      for (const title of news) s.tasks.push({ id: uid(), topic: tid, title, due: null, done: false, subject: null, week: k.week, day, block: k.id });
    });
  }, { del: () => { if (confirm('Tirar este estudo do planejamento? As tarefas dele continuam na semana.')) { commit(s => dropBlock(s, k.id)); closeModal(); } } });
  const f = $('modal').querySelector('form'); f.topic.onchange = () => { f.querySelector('#btasks').innerHTML = rows(); };
}
function subjectDialog(id) {
  const a = state.subjects.find(x => x.id === id); if (!a) return;
  openModal(`<h2>Assunto</h2><label>Nome</label><input name="title" required maxlength="300" value="${esc(a.title)}">
    <label>Situação</label><select name="status">${Object.entries(SSTAT).map(([k, l]) => `<option value="${k}" ${a.status === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
    <label>Anotação (opcional)</label><input name="note" maxlength="300" value="${esc(a.note || '')}" placeholder="Ex.: rever exercícios 4 a 7">
    <label>Novo subassunto (opcional)</label><input name="child" maxlength="300" placeholder="Ex.: Ensaio a vazio">
    ${subjKids(a.topic, a.id).length ? `<p class="muted" style="margin-top:4px">Já tem: ${subjKids(a.topic, a.id).map(x => esc(x.title)).join(', ')}</p>` : ''}
    <div class="actions"><button type="button" data-m="up" class="small">↑</button><button type="button" data-m="down" class="small">↓</button><button type="button" data-m="del" class="danger small">Excluir</button></div>
    <div class="actions"><button type="button" data-m="cancel" class="grow">Cancelar</button><button class="primary grow">Salvar</button></div>`,
  f => {
    const title = f.title.value.trim(), child = f.child.value.trim(); if (!title) return false;
    commit(s => {
      Object.assign(s.subjects.find(x => x.id === a.id), { title, status: f.status.value, note: f.note.value.trim() || null });
      if (child) s.subjects.push({ id: uid(), topic: a.topic, parent: a.id, title: child, status: 'todo', order: Math.max(-1, ...s.subjects.filter(x => x.parent === a.id).map(x => x.order)) + 1, note: null });
    });
  }, {
    up: () => moveSubj(a.id, -1), down: () => moveSubj(a.id, 1),
    del: () => { const ids = subjDesc(a.id); if (!confirm(`Excluir o assunto "${a.title}"${ids.size > 1 ? ' e seus subassuntos' : ''}? Os estudos registrados continuam na disciplina.`)) return; commit(s => { s.subjects = s.subjects.filter(x => !ids.has(x.id)); s.sessions.forEach(x => { if (ids.has(x.subject)) x.subject = null; }); s.tasks.forEach(x => { if (ids.has(x.subject)) x.subject = null; }); }); if (ids.has(T.subject)) { T.subject = null; saveT(); } closeModal(); }
  });
}
function moveSubj(id, dir) {
  const a = state.subjects.find(x => x.id === id), sib = subjKids(a.topic, a.parent || null), i = sib.findIndex(x => x.id === id), j = i + dir;
  if (j < 0 || j >= sib.length) return;
  commit(s => { sib.forEach((x, k) => { s.subjects.find(y => y.id === x.id).order = k; }); s.subjects.find(y => y.id === sib[i].id).order = j; s.subjects.find(y => y.id === sib[j].id).order = i; });
}
// Arrastar pelos 6 pontinhos: o assunto anda junto com os subassuntos dele, entre os irmãos do mesmo nível
// Semana e dia: arrastar muda a ordem; passar pelo título de um dia muda o dia. Quem se move na página são os vizinhos (tarefas e títulos).
document.addEventListener('pointerdown', e => {
  const grip = e.target.closest?.('.wgrip'); if (!grip || e.button || !e.isPrimary) return;
  e.preventDefault(); grip.focus({ preventScroll: true });
  const row = grip.closest('.wunit'), box = row.parentElement, pid = e.pointerId, before = readWeek(box), top = () => row.getBoundingClientRect().top;
  const off = e.clientY - top(), mid = el => { const b = el.getBoundingClientRect(); return b.top + b.height / 2; };
  let y = e.clientY, raf = 0;
  const show = on => { const t = top(); box.classList.toggle('wdrag', on); scrollBy(0, top() - t); };
  show(true); row.classList.add('dragging');
  const place = () => {
    for (let g = 0; g < 200; g++) {
      const t = y - off, up = row.previousElementSibling, down = row.nextElementSibling;
      if (up && !(up.dataset.day != null && !up.previousElementSibling) && t < top() && t < mid(up)) { row.after(up); continue; }
      if (down && t > top() && t + row.offsetHeight > mid(down)) { row.before(down); continue; }
      break;
    }
    box.querySelectorAll('.wover').forEach(x => x.classList.remove('wover'));
    let h = row; while (h && h.dataset.day == null) h = h.previousElementSibling; h?.classList.add('wover');
  };
  const loop = () => { const v = y < (innerWidth < 800 ? 140 : 90) ? -8 : y > innerHeight - 70 ? 8 : 0; if (v) { scrollBy(0, v); place(); } raf = requestAnimationFrame(loop); };
  const move = ev => { if (ev.pointerId !== pid) return; y = ev.clientY; place(); };
  const end = ev => {
    if (ev.pointerId !== pid) return;
    cancelAnimationFrame(raf); document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', end); document.removeEventListener('pointercancel', end);
    if (!box.isConnected) return; // a tela foi redesenhada no meio do arraste
    const t = top(), id = row.dataset.u;
    if (ev.type === 'pointercancel' || !saveWeek(box, before)) render();
    const el = $('content').querySelector(`.wunit[data-u="${id}"]`); if (el) scrollBy(0, el.getBoundingClientRect().top - t);
  };
  document.addEventListener('pointermove', move); document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end);
  raf = requestAnimationFrame(loop);
});
document.addEventListener('keydown', e => {
  const grip = e.target.closest?.('.wgrip'); if (!grip || !['ArrowUp', 'ArrowDown'].includes(e.key)) return;
  e.preventDefault(); const row = grip.closest('.wunit'), box = row.parentElement, before = readWeek(box), id = row.dataset.u;
  const n = e.key === 'ArrowUp' ? row.previousElementSibling : row.nextElementSibling;
  if (!n || (e.key === 'ArrowUp' && n.dataset.day != null && !n.previousElementSibling)) return;
  if (e.key === 'ArrowUp') row.after(n); else row.before(n);
  saveWeek(box, before); $('content').querySelector(`.wunit[data-u="${id}"] .wgrip`)?.focus();
});
document.addEventListener('pointerdown', e => {
  const grip = e.target.closest?.('.grip:not(.wgrip)'); if (!grip || e.button || !e.isPrimary) return;
  e.preventDefault(); grip.focus({ preventScroll: true });
  const list = grip.closest('.list'), row = grip.closest('.srow'), depth = +row.dataset.depth, pid = e.pointerId;
  const block = r => { const out = [r]; let n = r.nextElementSibling; while (n && +n.dataset.depth > +r.dataset.depth) { out.push(n); n = n.nextElementSibling; } return out; };
  const near = (r, dir) => { const mine = block(r); let n = dir < 0 ? r.previousElementSibling : mine[mine.length - 1].nextElementSibling; while (dir < 0 && n && +n.dataset.depth > depth) n = n.previousElementSibling; return n && +n.dataset.depth === depth && n.dataset.grp === row.dataset.grp ? n : null; };
  const siblings = () => { let f = row, n; while ((n = near(f, -1))) f = n; const out = [f]; while ((n = near(out[out.length - 1], 1))) out.push(n); return out.map(x => x.dataset.subj); };
  const before = siblings().join(), mine = block(row), off = e.clientY - row.getBoundingClientRect().top;
  let y = e.clientY, raf = 0;
  mine.forEach(x => x.classList.add('dragging'));
  // quem se move na página são os vizinhos; assim o toque nunca perde o item arrastado
  const place = () => {
    for (let g = 0; g < 200; g++) {
      const top = y - off, h = mine.reduce((n, x) => n + x.offsetHeight, 0), up = near(row, -1), down = near(row, 1);
      if (up) { const b = block(up), t = b[0].getBoundingClientRect().top, bh = b.reduce((n, x) => n + x.offsetHeight, 0); if (top < t + bh / 2 && top < row.getBoundingClientRect().top) { mine[mine.length - 1].after(...b); continue; } }
      if (down) { const b = block(down), t = b[0].getBoundingClientRect().top, bh = b.reduce((n, x) => n + x.offsetHeight, 0); if (top + h > t + bh / 2 && top > row.getBoundingClientRect().top) { row.before(...b); continue; } }
      break;
    }
  };
  const loop = () => { const v = y < 90 ? -8 : y > innerHeight - 70 ? 8 : 0; if (v) { scrollBy(0, v); place(); } raf = requestAnimationFrame(loop); };
  const move = ev => { if (ev.pointerId !== pid) return; y = ev.clientY; place(); };
  const end = ev => {
    if (ev.pointerId !== pid) return;
    cancelAnimationFrame(raf); document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', end); document.removeEventListener('pointercancel', end);
    mine.forEach(x => x.classList.remove('dragging'));
    if (!list.isConnected) return; // a tela foi redesenhada no meio do arraste
    if (ev.type === 'pointercancel') { render(); return; }
    const ids = siblings(); if (ids.join() === before) return;
    if (row.dataset.kind === 'task') orderTasks(ids); else commit(s => ids.forEach((id, i) => { const a = s.subjects.find(x => x.id === id); if (a) a.order = i; }));
  };
  document.addEventListener('pointermove', move); document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end);
  raf = requestAnimationFrame(loop);
});
document.addEventListener('keydown', e => {
  const grip = e.target.closest?.('.grip:not(.wgrip)'); if (!grip || !['ArrowUp', 'ArrowDown'].includes(e.key)) return;
  e.preventDefault(); const row = grip.closest('.srow'), id = row.dataset.subj, dir = e.key === 'ArrowUp' ? -1 : 1;
  if (row.dataset.kind === 'task') { const ids = [...row.closest('.list').querySelectorAll(`.srow[data-grp="${row.dataset.grp}"]`)].map(x => x.dataset.subj), i = ids.indexOf(id), j = i + dir; if (j >= 0 && j < ids.length) { [ids[i], ids[j]] = [ids[j], ids[i]]; orderTasks(ids); } }
  else moveSubj(id, dir); document.querySelector(`[data-subj="${id}"] .grip`)?.focus();
});
function taskDialog(id) {
  const k = state.tasks.find(x => x.id === id); if (!k) return;
  if (k.plan) return blockDialog(k);
  setTimeout(() => { const f = $('modal').querySelector('form'); if (f?.topic) f.topic.onchange = () => { const n = subjectsOf(f.topic.value).length; f.subject.innerHTML = subjOptions(f.topic.value, null, n ? 'Sem etiqueta' : 'Sem assuntos nesta disciplina'); if (f.parent) f.parent.innerHTML = upOptions(f.topic.value); }; });
  const ks = taskKids(k.id), up = parentTask(k);
  const upOptions = tid => '<option value="">Nenhuma (é uma tarefa principal)</option>' + topicTasks(tid).filter(x => x.id !== k.id && (!x.done || x === up)).map(x => `<option value="${x.id}" ${x === up ? 'selected' : ''}>${esc(x.title)}</option>`).join('');
  const subs = subjectsOf(k.topic);
  openModal(`<h2>${up ? 'Sub-tarefa' : 'Tarefa'}</h2><label>O quê</label><input name="title" required maxlength="300" value="${esc(k.title)}">
    <div class="row"><div class="grow"><label>Prazo</label><input name="due" type="date" value="${k.due || ''}"></div><div class="grow"><label>Feita?</label><select name="done"><option value="0">Não</option><option value="1" ${k.done ? 'selected' : ''}>Sim</option></select></div></div>
    <label>Tempo previsto (minutos)</label><input name="est" type="number" min="1" max="1440" step="1" inputmode="numeric" placeholder="Ex.: 30" value="${k.est || ''}">
    <label>Link (opcional)</label><input name="link" type="url" maxlength="500" placeholder="Ex.: https://… do PDF ou da aula" value="${esc(k.link || '')}">
    <label>Disciplina</label><span class="tsel" role="button" tabindex="0" aria-haspopup="dialog" aria-label="Escolher na lista"><select tabindex="-1" name="topic">${topicOptions(k.topic)}</select></span>
    <label>Etiqueta (assunto)</label><select name="subject">${subjOptions(k.topic, k.subject, subs.length ? 'Sem etiqueta' : 'Sem assuntos nesta disciplina')}</select>
    ${k.week ? `<label>Dia (semana ${isoWeek(k.week)})</label><select name="day"><option value="">Qualquer dia da semana</option>${WD.map((w, j) => { const d = addDays(k.week, j); return `<option value="${d}" ${k.day === d ? 'selected' : ''}>${w} · ${fmtDate(d)}</option>`; }).join('')}</select>` : ''}
    ${ks.length ? '' : `<label>Sub-tarefa de</label><select name="parent">${upOptions(k.topic)}</select>`}
    ${up ? '' : `<label>Novas sub-tarefas (opcional, uma por linha)</label><textarea name="news" rows="3" placeholder="Ex.: Ver os 20 min finais"></textarea>${ks.length ? `<p class="muted" style="margin-top:4px">Já tem: ${ks.map(x => esc(x.title)).join(', ')}</p>` : ''}`}
    <div class="actions"><button type="button" data-m="del" class="danger">Excluir</button><button type="button" data-m="cancel" class="grow">Cancelar</button><button class="primary grow">Salvar</button></div>`,
  f => {
    const title = f.title.value.trim(), topicId = f.topic.value; if (!title || !topicId) return false;
    const subject = f.subject.value || null;

    const link = f.link.value.trim() || null; if (link && !okLink(link)) { alert('O link precisa começar com https://'); return false; }
    const est = f.est.value === '' ? null : Math.round(+f.est.value); if (est !== null && !(est >= 1 && est <= 1440)) { alert('Tempo previsto entre 1 e 1440 minutos.'); return false; }
    const news = f.news ? f.news.value.split('\n').map(x => x.trim().slice(0, 300)).filter(Boolean) : [], pid = f.parent?.value || null;
    if (pid && news.length) { alert('Uma sub-tarefa não pode ter sub-tarefas dentro dela.'); return false; }
    const done = f.done.value === '1'; if (done !== k.done && !okDone(k.id, done)) return false;
    const due = f.due.value || null, day = f.day ? f.day.value || null : undefined, moved = topicId !== k.topic || pid !== (up?.id || null);
    commit(s => {
      const x = s.tasks.find(y => y.id === k.id), was = x.done, key = logKey(x);
      if (day !== undefined && day !== (x.day || null)) moveTask(s, x, x.week, day);
      if (topicId !== x.topic) taskKids(x.id, s).forEach(y => { y.topic = topicId; y.subject = subject; });
      Object.assign(x, { title, due, topic: topicId, subject, est, link, parent: pid, ...(moved && x.order != null ? { order: null } : {}) });
      if (done !== was) setDone(s, x.id, done);
      else if (pid && !done) { const y = s.tasks.find(y => y.id === pid); if (y.done) { y.done = false; unlogDone(s, y); } }
      if (done === was) relog(s, x, key);
      addSubs(s, x.id, news);
    });
  }, { del: () => { if (confirm(ks.length ? `Excluir esta tarefa e ${ks.length > 1 ? `as ${ks.length} sub-tarefas` : 'a sub-tarefa'} dela?` : up ? 'Excluir esta sub-tarefa?' : 'Excluir esta tarefa?')) { commit(s => { s.tasks = s.tasks.filter(x => x.id !== k.id && x.parent !== k.id); }); closeModal(); } } });
}
function topicDialog(id, parent = null) {
  const t = id ? topic(id) : null, ex = t ? descendants(t.id) : null;
  const pc = parent && topic(parent)?.color, sibs = parent ? kids(parent, true) : roots();
  const free = COLORS.filter(c => c !== pc && !sibs.some(x => x.color === c));
  const color = t?.color || free[0] || COLORS.filter(c => c !== pc)[sibs.length % (COLORS.length - 1)];
  const used = t && (state.sessions.some(s => ex.has(s.topic)) || state.subjects.some(a => ex.has(a.topic)) || state.tasks.some(k => ex.has(k.topic)));
  const pDepth = parent ? depth(parent) + 1 : 0;
  const kindDefault = t ? kindOf(t) : childKind(parent);
  // altura da subárvore, para não passar do limite de níveis ao mover
  const h = t ? Math.max(...[...ex].map(x => depth(x) - depth(t.id))) : 0;
  openModal(`<h2>${t ? 'Editar' : parent ? 'Novo dentro de ' + esc(topic(parent).name) : 'Nova área'}</h2>
    <label>Nome</label><input name="name" required maxlength="300" value="${esc(t?.name || '')}" placeholder="${parent ? 'Ex.: Gestão de Projetos' : 'Ex.: Direito'}">
    <label>Tipo</label><select name="kind">${Object.entries(TKINDS).map(([k, l]) => `<option value="${k}" ${kindDefault === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
    <label>Fica dentro de</label><span class="tsel" role="button" tabindex="0" aria-haspopup="dialog" aria-label="Escolher na lista"><select tabindex="-1" name="parent"><option value="">— (área principal)</option>${topicOptions(t ? t.parent : parent, { exclude: ex, maxDepth: MAXDEPTH - 2 - h })}</select></span>
    <label>Meta (horas)</label><div class="row" style="flex-wrap:nowrap"><input name="goal" type="text" inputmode="decimal" maxlength="5" value="${t?.goal || ''}" placeholder="${t && effGoal(t).goal ? fmtH(effGoal(t).goal) : 0}" style="width:90px;flex:none"><select name="goalPer">${Object.entries(GPER).map(([k, v]) => `<option value="${k}" ${(t ? gper(t) : 'week') === k ? 'selected' : ''}>por ${v[1]}</option>`).join('')}</select></div>
    <label>Cor</label><div class="swatches">${COLORS.map(c => `<label><input type="radio" name="color" value="${c}" ${c === color ? 'checked' : ''}><span style="background:${c}"></span></label>`).join('')}</div>
    ${t ? `<div class="actions"><button type="button" data-m="up" class="small">↑ Subir</button><button type="button" data-m="down" class="small">↓ Descer</button><button type="button" data-m="del" class="danger small">${used ? 'Arquivar' : 'Excluir'}</button></div>` : ''}
    <div class="actions"><button type="button" data-m="cancel" class="grow">Cancelar</button><button class="primary grow">Salvar</button></div>`,
  f => {
    const name = f.name.value.trim(); if (!name) return false;
    const p = f.parent.value || null, goal = roundGoal(f.goal.value), goalPer = f.goalPer.value, col = f.color.value, kind = f.kind.value;
    if (p && depth(p) + 1 + h >= MAXDEPTH) { alert('Isso passaria do limite de 6 níveis.'); return false; }
    const newId = uid();
    commit(s => {
      if (t) { const x = s.topics.find(y => y.id === t.id); if (x.parent !== p) x.order = Math.max(0, ...s.topics.map(y => y.order)) + 1; Object.assign(x, { name, parent: p, goal, goalPer, color: col, kind }); }
      else s.topics.push({ id: newId, name, parent: p, color: col, goal, goalPer, archived: false, order: Math.max(0, ...s.topics.map(y => y.order)) + 1, kind });
    });
    if (p) { open.add(p); saveOpen(); render(); }
  }, {
    up: () => moveTopic(t.id, -1), down: () => moveTopic(t.id, 1),
    del: () => {
      if (used) { if (!confirm(`Arquivar "${t.name}"? Estudos, assuntos e tarefas continuam guardados.`)) return; commit(s => { for (const id of ex) s.topics.find(y => y.id === id).archived = true; }); }
      else { if (!confirm(`Excluir "${t.name}"${kids(t.id, true).length ? ' e o que está dentro' : ''}?`)) return; commit(s => { s.topics = s.topics.filter(y => !ex.has(y.id)); s.events.forEach(e => { if (ex.has(e.topic)) e.topic = null; }); }); if (ex.has(T.topic)) { T.topic = null; saveT(); } }
      closeModal(); if (tab === 'tema' && ex.has(curTopic)) { curTopic = t.parent; if (!curTopic) tab = 'temas'; render(); }
    }
  });
}
function moveTopic(id, dir) {
  const t = topic(id), sib = kids(t.parent), i = sib.findIndex(x => x.id === id), j = i + dir;
  if (j < 0 || j >= sib.length) return;
  commit(s => { const a = s.topics.find(x => x.id === sib[i].id), b = s.topics.find(x => x.id === sib[j].id); sib.forEach((x, k) => { s.topics.find(y => y.id === x.id).order = k; }); a.order = j; b.order = i; });
}
const saveOpen = () => localStorage.setItem('fichario-open', JSON.stringify([...open]));

/* ---------- agenda ---------- */
function viewAgenda() {
  const sorted = state.events.slice().sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
  const next = sorted.filter(e => e.date >= today() && !e.done), past = sorted.filter(e => e.date < today() || e.done).reverse().slice(0, 40);
  const check = e => `<input type="checkbox" data-act="doneEvent" data-id="${e.id}" ${e.done ? 'checked' : ''} style="width:22px;height:22px;flex:none" aria-label="Feito">`;
  const rowC = e => evRow(e).replace('</div><button', `</div>${check(e)}<button`);
  const pend = state.tasks.filter(k => !k.plan && !k.done && topic(k.topic)).sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'));
  const doneT = state.tasks.filter(k => !k.plan && k.done && topic(k.topic)).slice(-30).reverse();
  return `${weekCard(weekStart(today()))}
  <div class="card"><div class="head"><h3>${icon('check')}Todas as tarefas</h3><span class="muted">${pend.length} pendente${pend.length === 1 ? '' : 's'}</span></div>
    ${pend.length ? `<div class="list">${(() => { const ids = new Set(pend.map(k => k.id)), sub = k => k.parent && ids.has(k.parent); return pend.filter(k => !sub(k)).map(k => { const ks = pend.filter(x => x.parent === k.id); return { k, ks, d: [k, ...ks].map(x => x.due || '9999').sort()[0] }; }).sort((a, b) => a.d.localeCompare(b.d)).map(({ k, ks }) => taskRow(k, true) + ks.map(x => taskRow(x, false, x.subject === k.subject, 32, false, null, true)).join('')).join(''); })()}</div>` : '<p class="empty">Nenhuma tarefa pendente. Crie tarefas dentro de cada curso ou disciplina, em Temas.</p>'}
    ${doneT.length ? `<details style="margin-top:8px"><summary class="muted">Feitas (${doneT.length})</summary><div class="list">${doneT.map(k => taskRow(k, true)).join('')}</div></details>` : ''}</div>
  <div class="card"><div class="head"><h3>${icon('cal')}Compromissos</h3><button class="primary small" data-act="newEvent">+ Compromisso</button></div>
    ${next.length ? next.map(rowC).join('') : '<p class="empty">Nada marcado. Anote provas, aulas, entregas e revisões.</p>'}</div>
    ${past.length ? `<div class="card"><details><summary><b>Feitos e passados</b></summary>${past.map(rowC).join('')}</details></div>` : ''}`;
}
function eventDialog(id) {
  const e = id ? state.events.find(x => x.id === id) : null;
  openModal(`<h2>${e ? 'Editar compromisso' : 'Novo compromisso'}</h2>
    <label>O quê</label><input name="title" required maxlength="300" value="${esc(e?.title || '')}" placeholder="Ex.: Prova de Gestão de Projetos">
    <label>Tipo</label><select name="kind">${Object.entries(KINDS).map(([k, l]) => `<option value="${k}" ${(e?.kind || 'prova') === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
    <div class="row"><div class="grow"><label>Data</label><input name="date" type="date" required value="${e?.date || today()}"></div><div class="grow"><label>Hora (opcional)</label><input name="time" type="time" value="${e?.time || ''}"></div></div>
    <label>Tema</label><span class="tsel" role="button" tabindex="0" aria-haspopup="dialog" aria-label="Escolher na lista"><select tabindex="-1" name="topic">${topicOptions(e?.topic || null, { blank: 'Sem tema' })}</select></span>
    <div class="actions">${e ? '<button type="button" data-m="del" class="danger">Excluir</button>' : ''}<button type="button" data-m="cancel" class="grow">Cancelar</button><button class="primary grow">Salvar</button></div>`,
  f => {
    const v = { title: f.title.value.trim(), kind: f.kind.value, date: f.date.value, time: f.time.value || null, topic: f.topic.value || null };
    if (!v.title || !DATE.test(v.date)) return false;
    commit(s => { if (e) Object.assign(s.events.find(x => x.id === e.id), v); else s.events.push({ id: uid(), done: false, ...v }); });
  }, { del: () => { if (confirm('Excluir este compromisso?')) { commit(s => { s.events = s.events.filter(x => x.id !== e.id); }); closeModal(); } } });
}

/* ---------- relatórios ---------- */
function viewRelatorios() {
  const m = repMonth, from = m + '-01', to = monthEnd(m);
  const ss = state.sessions.filter(s => s.date >= from && s.date <= to).sort((a, b) => b.date.localeCompare(a.date) || (b.start || '').localeCompare(a.start || ''));
  const total = ss.reduce((a, s) => a + s.min, 0), days = new Set(ss.map(s => s.date)).size;
  const perDay = {}; ss.forEach(s => perDay[s.date] = (perDay[s.date] || 0) + s.min);
  const maxDay = Math.max(60, ...Object.values(perDay));
  const lead = (parse(from).getDay() + 6) % 7;
  let cal = WD.map(w => `<div class="wd">${w[0]}</div>`).join('') + '<div></div>'.repeat(lead);
  for (let d = from; d <= to; d = addDays(d, 1)) { const v = perDay[d] || 0, a = v ? .25 + .75 * v / maxDay : 0; cal += `<div class="d ${d === today() ? 'today' : ''}" style="${v ? `background:rgba(31,74,79,${a.toFixed(2)});color:${a > .5 ? '#fff' : 'inherit'}` : ''}" title="${fmtMin(v)}">${parse(d).getDate()}${v ? `<small>${fmtMin(v).replace(' min', 'm')}</small>` : ''}</div>`; }
  const treeRows = roots().concat(state.topics.filter(t => t.archived && !t.parent)).map(r => {
    const tot = minutes(descendants(r.id), from, to); if (!tot) return '';
    const subs = kids(r.id, true).map(c => [c, minutes(descendants(c.id), from, to)]).filter(x => x[1]);
    const own = minutes(new Set([r.id]), from, to);
    return `<div class="rank" style="grid-template-columns:14px 1fr auto"><span class="hash" style="color:${r.color};font:700 16px Georgia">#</span><b>${esc(r.name)}</b><b>${fmtMin(tot)}</b><div class="bar"><i style="width:${tot / total * 100}%;background:${r.color}"></i></div></div>
      ${subs.length ? subs.map(([c, v]) => `<div class="row muted" style="padding-left:24px;margin:2px 0 6px"><span class="grow">${esc(c.name)}</span>${fmtMin(v)}</div>`).join('') + (own ? `<div class="row muted" style="padding-left:24px;margin:2px 0 6px"><span class="grow">Geral</span>${fmtMin(own)}</div>` : '') : ''}`;
  }).join('');
  return `<div class="row between" style="margin-top:6px"><button class="chipbtn" data-act="rep" data-v="-1">‹</button><h2>${monthName(m)}</h2><button class="chipbtn" data-act="rep" data-v="1">›</button></div>
  <div class="card kpis"><div><b>${fmtMin(total)}</b><span class="muted">no mês</span></div><div><b>${days}</b><span class="muted">dias com estudo</span></div><div><b>${days ? fmtMin(total / days) : '—'}</b><span class="muted">por dia estudado</span></div></div>
  <div class="grid2">
    <div class="card"><div class="head"><h3>${icon('cal')}Calendário</h3></div><div class="cal">${cal}</div></div>
    <div class="card"><div class="head"><h3>${icon('layers')}Tempo por tema</h3></div>${treeRows || '<p class="empty">Sem estudos neste mês.</p>'}</div>
  </div>
  <div class="card"><div class="head"><h3>${icon('book')}Sessões</h3><button class="small" data-act="newSession">+ Registrar</button></div>
    ${ss.length ? `<div class="list">${(() => { let h = '', last = ''; for (const x of ss) { if (x.date !== last) { h += `<p class="muted" style="margin:12px 0 2px;font-weight:600">${longDate(x.date)}</p>`; last = x.date; } h += sessRow(x); } return h; })()}</div>` : '<p class="empty">Nenhuma sessão neste mês.</p>'}</div>
  <div class="card"><div class="head"><h3>Backup</h3></div><div class="row"><button data-act="export" class="grow">Exportar (JSON)</button><button data-act="import" class="grow">Importar</button></div><p class="muted" style="margin-top:8px">Importar substitui todos os dados do Fichário pelos do arquivo.</p></div>`;
}
function sessionDialog(id, topicId) {
  const x = id ? state.sessions.find(s => s.id === id) : null, t0 = x?.topic || topicId || T.topic;
  const subOpts = (tid, sel) => `<option value="">—</option>` + (tid ? subjectsOf(tid).map(a => `<option value="${a.id}" ${sel === a.id ? 'selected' : ''}>${esc(a.title)}</option>`).join('') : '');
  setTimeout(() => { const f = $('modal').querySelector('form'); if (f?.topic) f.topic.onchange = () => { f.subject.innerHTML = subOpts(f.topic.value, null); }; });
  openModal(`<h2>${x ? 'Editar estudo' : 'Registrar estudo'}</h2>
    <label>Tema</label><span class="tsel" role="button" tabindex="0" aria-haspopup="dialog" aria-label="Escolher na lista"><select tabindex="-1" name="topic" required>${topicOptions(t0, { blank: 'Escolha…' })}</select></span>
    <label>Assunto (opcional)</label><select name="subject">${subOpts(t0, x?.subject)}</select>
    <div class="row"><div class="grow"><label>Data</label><input name="date" type="date" required value="${x?.date || today()}"></div><div class="grow"><label>Minutos</label><input name="min" type="number" min="1" max="1440" required inputmode="numeric" value="${x?.min || 30}"></div></div>
    <label>Anotação (opcional)</label><input name="note" maxlength="300" value="${esc(x?.note || '')}" placeholder="Ex.: capítulo 3, exercícios">
    <div class="actions">${x ? '<button type="button" data-m="del" class="danger">Excluir</button>' : ''}<button type="button" data-m="cancel" class="grow">Cancelar</button><button class="primary grow">Salvar</button></div>`,
  f => {
    const v = { topic: f.topic.value, subject: f.subject.value || null, date: f.date.value, min: Math.round(+f.min.value), note: f.note.value.trim() || null };
    if (!v.topic || !DATE.test(v.date) || !(v.min >= 1 && v.min <= 1440)) { alert('Confira tema, data e minutos.'); return false; }
    commit(s => { if (x) Object.assign(s.sessions.find(y => y.id === x.id), v); else s.sessions.push({ id: uid(), start: null, kind: 'manual', ...v }); });
  }, { del: () => { if (confirm('Excluir este registro?')) { commit(s => { s.sessions = s.sessions.filter(y => y.id !== x.id); }); closeModal(); } } });
}
// metas aceitam frações de hora (0,75 = 45 min), com até 2 casas
const roundGoal = v => Math.max(0, Math.min(3000, Math.round((parseFloat(String(v).replace(',', '.')) || 0) * 100) / 100));
const adjIn = (t, per, ref) => { const v = adjOf(t, per, ref); return v == null ? '' : fmtH(v); };
const paceTxt = h => h >= 0.1 ? fmtH(h) : '—';
function goalDialog(id) {
  const t = topic(id); if (!t) return;
  const sum = sumGoals(kids(id).map(effGoal));
  openModal(`<h2>Meta</h2><p class="muted" style="margin-top:4px">${esc(tName(id))}</p>
    <label>Período</label><div class="seg" style="width:100%">${Object.entries(GPER).map(([k, v]) => `<button type="button" class="grow ${gper(t) === k ? 'on' : ''}" data-per="${k}">${cap(v[0])}</button>`).join('')}</div><input type="hidden" name="goalPer" value="${gper(t)}">
    <label>Horas por <span id="perword">${GPER[gper(t)][1]}</span></label><input name="goal" type="text" inputmode="decimal" maxlength="5" value="${t.goal || ''}" placeholder="Ex.: 3">
    <div class="row" style="margin-top:10px;gap:6px" id="hchips"></div>
    <p class="muted" style="margin-top:10px">O tempo estudado nos itens de dentro também conta para esta meta. ${sum.goal ? `Deixe vazio para usar a soma dos itens de dentro: <b>${fmtH(sum.goal)} h por ${GPER[sum.per][1]}</b>.` : 'Deixe 0 para tirar a meta.'}</p>
    <p class="phead">Ajustes (não mudam a meta anual)</p>
    <div class="row"><div class="grow"><label>Só esta semana (h)</label><input name="aw" type="text" inputmode="decimal" maxlength="5" value="${adjIn(t, 'week')}" placeholder="${paceTxt(goalAt({ ...t, adj: null }, 'week'))}"></div><div class="grow"><label>Só este mês (h)</label><input name="am" type="text" inputmode="decimal" maxlength="5" value="${adjIn(t, 'month')}" placeholder="${paceTxt(goalAt({ ...t, adj: null }, 'month'))}"></div></div>
    <p class="muted" style="margin-top:6px">Vazio segue o ritmo normal. Para outras semanas e meses, use <button type="button" class="link" data-m="others">Metas</button>.</p>
    <div class="actions"><button type="button" data-m="cancel" class="grow">Cancelar</button><button class="primary grow">Salvar</button></div>`,
  f => { const g = roundGoal(f.goal.value), per = f.goalPer.value, aw = readAdj(f.aw.value), am = readAdj(f.am.value); commit(s => { const x = s.topics.find(y => y.id === id); Object.assign(x, { goal: g, goalPer: per }); setAdj(x, adjKey('week', today()), aw); setAdj(x, adjKey('month', today()), am); }); },
  { others: () => { closeModal(); goalsDialog('week', today()); } });
  const M = $('modal'), CH = { week: [1, 2, 3, 5, 8], month: [5, 10, 20, 30, 40], year: [50, 100, 200, 300, 500] };
  const chips = per => { M.querySelector('#hchips').innerHTML = CH[per].map(h => `<button type="button" class="chip" data-h="${h}">${h}h</button>`).join(''); M.querySelectorAll('[data-h]').forEach(b => b.onclick = () => { M.querySelector('[name=goal]').value = b.dataset.h; }); };
  chips(gper(t));
  M.querySelectorAll('[data-per]').forEach(b => b.onclick = () => { M.querySelectorAll('[data-per]').forEach(x => x.classList.toggle('on', x === b)); M.querySelector('[name=goalPer]').value = b.dataset.per; M.querySelector('#perword').textContent = GPER[b.dataset.per][1]; chips(b.dataset.per); });
}
// Abre no período que está na tela: semana e mês são ajustes; o ano é a meta de base
function goalsDialog(per, ref) {
  per ||= tab !== 'geral' ? 'year' : ['day', 'week'].includes(period.mode) ? 'week' : period.mode === 'month' ? 'month' : 'year';
  ref ||= tab === 'geral' ? period.ref : today();
  return per === 'year' ? yearGoalsDialog(ref) : adjGoalsDialog(per, ref);
}
const goalRows = () => { const rows = []; const walk = (pid, d) => kids(pid).forEach(t => { rows.push([t, d]); if (d < 3) walk(t.id, d + 1); }); walk(null, 0); return rows; };
const goalSeg = per => `<div class="seg" style="width:100%;margin-top:10px">${[['week', 'Semana'], ['month', 'Mês'], ['year', 'Ano']].map(([k, l]) => `<button type="button" class="grow ${per === k ? 'on' : ''}" data-gper="${k}">${l}</button>`).join('')}</div>`;
// troca de aba ou de período sem perder o que foi digitado
function goalNav(M, ref) {
  const snap = () => [...M.querySelectorAll('.goallist input,.goallist select')].map(x => x.value).join('|'), first = snap();
  const to = (p, d) => { if (snap() !== first && !confirm('Sair sem salvar o que você mudou aqui?')) return; closeModal(); goalsDialog(p, d); };
  M.querySelectorAll('[data-gper]').forEach(b => b.onclick = () => { if (!b.classList.contains('on')) to(b.dataset.gper, ref); });
  M.querySelectorAll('[data-gref]').forEach(b => b.onclick = () => to(M.querySelector('[data-gper].on').dataset.gper, b.dataset.gref));
}
const rowHead = (t, d) => `<div class="goalrow" data-row="${t.id}" style="padding-left:${d * 14}px">${d < 3 && kids(t.id).length ? `<button type="button" class="caret" data-gfold="${t.id}"></button>` : '<span class="caret none"></span>'}<span class="hash" style="color:${t.color}">#</span>`;
function adjGoalsDialog(per, ref) {
  const rows = goalRows(), key = adjKey(per, ref), w = per === 'week', at = w ? weekStart(ref) : ref.slice(0, 7) + '-01';
  const prev = w ? addDays(at, -7) : shiftMonth(at.slice(0, 7), -1) + '-01', next = w ? addDays(at, 7) : shiftMonth(at.slice(0, 7), 1) + '-01';
  openModal(`<h2>Metas</h2>${goalSeg(per)}
    <div class="row between" style="margin-top:10px"><button type="button" class="chipbtn" data-gref="${prev}" aria-label="Anterior">‹</button><b>${w ? `Semana ${isoWeek(at)} · ${weekLabel(at)}` : monthName(at.slice(0, 7))}</b><button type="button" class="chipbtn" data-gref="${next}" aria-label="Próximo">›</button></div>
    <p class="muted" style="margin-top:8px">Horas só ${w ? 'desta semana' : 'deste mês'}. <b>Não muda a meta anual.</b> Deixe vazio para seguir o ritmo normal (número claro).</p>
    <div class="row between" style="margin-top:6px"><button type="button" class="link" id="gclear">Limpar ajustes</button><button type="button" class="link" id="gfoldall"></button></div>
    <div class="goallist">${rows.map(([t, d]) => `${rowHead(t, d)}<span class="grow ${d ? '' : 'strong'}">${esc(t.name)}</span><input type="text" inputmode="decimal" maxlength="5" name="a_${t.id}" value="${adjIn(t, per, at)}" aria-label="Horas de ${esc(t.name)}"><span class="muted">h</span></div>`).join('')}</div>
    <div class="actions"><button type="button" data-m="cancel" class="grow">Cancelar</button><button class="primary grow">Salvar</button></div>`,
  f => { const vals = rows.map(([t]) => [t.id, readAdj(f['a_' + t.id].value)]); commit(s => { for (const [id, v] of vals) setAdj(s.topics.find(x => x.id === id), key, v); }); });
  const M = $('modal'), inp = t => M.querySelector(`[name="a_${t.id}"]`);
  const live = t => {
    const i = inp(t); if (!i) return goalAt(t, per, at);
    const inside = kids(t.id).map(live).reduce((a, b) => a + b, 0), auto = !(t.goal > 0), n = auto ? inside : paceOf(t, per), v = readAdj(i.value);
    i.placeholder = (auto && n >= 0.1 ? 'Σ ' : '') + paceTxt(n); i.classList.toggle('adjusted', v != null);
    return v ?? n;
  };
  const refresh = () => kids(null).forEach(live);
  M.querySelector('.goallist').addEventListener('input', refresh); refresh();
  M.querySelector('#gclear').onclick = () => { rows.forEach(([t]) => { inp(t).value = ''; }); refresh(); };
  goalFolds(M, rows); goalNav(M, at);
}
function yearGoalsDialog(ref) {
  const rows = goalRows();
  openModal(`<h2>Metas</h2>${goalSeg('year')}<p class="muted" style="margin-top:8px">A meta do ano todo. Pode ser em horas por semana, mês ou ano, e o total anual aparece embaixo do nome. Coloque a meta em cada curso ou disciplina e a área soma sozinha (Σ). Se digitar um valor na área, vale o que você digitou.</p>
    <div class="row" style="justify-content:flex-end;margin-top:6px"><button type="button" class="link" id="gfoldall"></button></div>
    <div class="goallist">${rows.map(([t, d]) => `${rowHead(t, d)}<span class="grow ${d ? '' : 'strong'}">${esc(t.name)}<small class="ytot" data-y="${t.id}"></small></span><input type="text" inputmode="decimal" maxlength="5" name="g_${t.id}" value="${t.goal || ''}" placeholder="—"><select name="p_${t.id}" class="persel">${Object.entries(GPER).map(([k, v]) => `<option value="${k}" ${gper(t) === k ? 'selected' : ''}>h/${v[1]}</option>`).join('')}</select></div>`).join('')}</div>
    <div class="actions"><button type="button" data-m="cancel" class="grow">Cancelar</button><button class="primary grow">Salvar metas</button></div>`,
  f => { const vals = rows.map(([t]) => [t.id, roundGoal(f['g_' + t.id].value), f['p_' + t.id].value]); commit(s => { for (const [id, g, per] of vals) Object.assign(s.topics.find(x => x.id === id), { goal: g, goalPer: per }); }); });
  // soma ao vivo: campo vazio com metas dentro mostra o total e segue o período dos itens
  const M = $('modal'), inp = t => M.querySelector(`[name="g_${t.id}"]`), sel = t => M.querySelector(`[name="p_${t.id}"]`);
  const live = t => {
    const i = inp(t); if (!i) return effGoal(t);
    const sum = sumGoals(kids(t.id).map(live)), g = roundGoal(i.value), auto = !g && sum.goal > 0;
    i.placeholder = auto ? 'Σ ' + fmtH(sum.goal) : '—'; i.classList.toggle('autosum', auto);
    i.title = auto ? 'Soma dos itens de dentro' : '';
    sel(t).disabled = auto; if (auto) sel(t).value = sum.per;
    const e = g ? { goal: g, per: sel(t).value } : sum;
    M.querySelector(`[data-y="${t.id}"]`).textContent = e.goal ? fmtH(e.goal * PER_YEAR[e.per]) + ' h no ano' : '';
    return e;
  };
  const refresh = () => kids(null).forEach(live);
  M.querySelector('.goallist').addEventListener('input', refresh); refresh();
  goalFolds(M, rows); goalNav(M, ref);
}
function goalFolds(M, rows) {
  // pastinhas: começam encolhidas e o app lembra quais ficaram abertas
  const KEY = 'fichario-open-goals'; let op; try { op = new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch { op = new Set(); }
  const folds = [...M.querySelectorAll('[data-gfold]')], all = M.querySelector('#gfoldall');
  const paint = () => {
    for (const [t] of rows) { let p = t.parent, vis = true; while (p) { if (!op.has(p)) vis = false; p = topic(p)?.parent; } M.querySelector(`[data-row="${t.id}"]`).hidden = !vis; }
    folds.forEach(b => { const o = op.has(b.dataset.gfold); b.textContent = o ? '▾' : '▸'; b.setAttribute('aria-expanded', o); b.setAttribute('aria-label', (o ? 'Encolher ' : 'Abrir ') + topic(b.dataset.gfold).name); });
    all.hidden = !folds.length; all.textContent = folds.some(b => op.has(b.dataset.gfold)) ? 'Encolher tudo' : 'Abrir tudo';
    try { localStorage.setItem(KEY, JSON.stringify([...op])); } catch {}
  };
  folds.forEach(b => b.onclick = () => { const i = b.dataset.gfold; op.has(i) ? op.delete(i) : op.add(i); paint(); });
  all.onclick = () => { const any = folds.some(b => op.has(b.dataset.gfold)); op = new Set(any ? [] : folds.map(b => b.dataset.gfold)); paint(); };
  paint();
}
function settingsDialog() {
  const s = state.settings, n = (k, l, max) => `<div class="grow"><label>${l}</label><input name="${k}" type="number" min="1" max="${max}" required inputmode="numeric" value="${s[k]}"></div>`;
  openModal(`<h2>Ajustes do pomodoro</h2>
    <div class="row">${n('focus', 'Foco (min)', FOCUS_MAX)}${n('short', 'Pausa curta', 60)}</div>
    <div class="row">${n('long', 'Pausa longa', 90)}${n('every', 'Pausa longa a cada', 12)}</div>
    <label style="display:flex;gap:10px;align-items:center;font-weight:500"><input type="checkbox" name="sound" style="width:20px;height:20px" ${s.sound ? 'checked' : ''}>Som e vibração ao terminar</label>
    <label style="display:flex;gap:10px;align-items:center;font-weight:500"><input type="checkbox" name="auto" style="width:20px;height:20px" ${s.auto ? 'checked' : ''}>Começar a próxima etapa sozinho</label>
    <div class="actions"><button type="button" data-m="cancel" class="grow">Cancelar</button><button class="primary grow">Salvar</button></div>`,
  f => {
    const v = {}; for (const k of ['focus', 'short', 'long', 'every']) { const x = Math.round(+f[k].value); if (!(x >= 1 && x <= (k === 'focus' ? FOCUS_MAX : 180))) return false; v[k] = x; }
    v.sound = f.sound.checked; v.auto = f.auto.checked;
    if (v.focus !== s.focus && setFocusMin(v.focus) === false) return false;
    commit(st => { st.settings = v; });
    if (!T.running && T.phase !== 'focus') { T.remaining = null; T.total = null; saveT(); render(); }
  });
}

/* ---------- diálogo ---------- */
function openModal(html, onSave, actions = {}) {
  const d = $('modal'); d.innerHTML = `<form method="dialog">${html}</form>`;
  const f = d.querySelector('form');
  f.onsubmit = e => { e.preventDefault(); if (onSave(f) !== false) closeModal(); };
  f.querySelectorAll('[data-m]').forEach(b => b.onclick = () => b.dataset.m === 'cancel' ? closeModal() : actions[b.dataset.m]?.());
  d.showModal();
}
function closeModal() { $('modal').close(); }

/* ---------- ações ---------- */
$('content').addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b || b.tagName === 'SELECT') return;
  const id = b.dataset.id, v = b.dataset.v;
  switch (b.dataset.act) {
    case 'mode': { const o = range(), now = today() >= o.from && today() <= o.to; period = { mode: v, ref: now ? today() : period.ref }; render(); break; }
    case 'goMonth': period = { mode: 'month', ref: v === today().slice(0, 7) ? today() : v + '-01' }; render(); break;
    case 'per': period.ref = period.mode === 'day' ? addDays(period.ref, +v) : period.mode === 'week' ? addDays(period.ref, 7 * v) : shiftMonth(range().from.slice(0, 7), v * (LONG[period.mode] || 1)) + '-01'; render(); break;
    case 'rep': repMonth = shiftMonth(repMonth, +v); render(); break;
    case 'toggle': T.running ? pauseTimer() : startTimer(); break;
    case 'phase': if (T.running && !confirm('Trocar de etapa? O tempo atual será perdido.')) return; setPhase(v); break;
    case 'skip': complete(); break;
    case 'finish': finishEarly(); break;
    case 'settings': settingsDialog(); break;
    case 'focusMin': setFocusMin(+v); break;
    case 'focusOwn': focusDialog(); break;
    case 'newSession': sessionDialog(null, id); break;
    case 'openTopic': curTopic = id; addingTask = null; go('tema'); break;
    case 'newChild': topicDialog(null, id); break;
    case 'cycleSubj': commit(s => { const a = s.subjects.find(x => x.id === id); a.status = { todo: 'doing', doing: 'done', done: 'todo' }[a.status]; }); break;
    case 'editSubj': subjectDialog(id); break;
    case 'studySubj': { const a = state.subjects.find(x => x.id === id); T.topic = a.topic; T.subject = a.id; saveT(); if (T.phase !== 'focus' && !T.running) setPhase('focus'); go('pomodoro'); break; }
    case 'editTask': taskDialog(id); break;
    case 'slots': slotDialog(id); break;
    case 'slotFilter': { const had = slotF.has(v), g = v && slotGroup(SLOTS.find(x => x[0] === v)); if (!v) slotF.clear(); else { SLOTS.filter(x => slotGroup(x) === g).forEach(x => slotF.delete(x[0])); if (!had) slotF.add(v); } render(); break; }
    case 'goals': goalsDialog(); break;
    case 'planWeek': planWeekDialog(id); break;
    case 'pinTask': { const cur = weekStart(today()); commit(s => { const k = s.tasks.find(x => x.id === id); moveTask(s, k, k.week === cur ? null : cur, null); }); break; }
    case 'foldSub': { const k = state.tasks.find(x => x.id === id), key = (k.done ? 'so' : 'sc') + id; open.has(key) ? open.delete(key) : open.add(key); saveOpen(); render(); break; }
    case 'addSub': addingSub = addingSub === id ? null : id; if (addingSub) { open.delete('sc' + id); saveOpen(); } render(); if (addingSub) $('content').querySelector('form.subform input')?.focus(); break;
    case 'carryOver': { const cur = weekStart(today()); commit(s => s.tasks.forEach(k => { if (!k.done && k.week && k.week < cur) { k.week = cur; k.day = null; } })); break; }
    case 'goal': goalDialog(id); break;
    case 'taskFilter': taskFilter[b.dataset.topic] = id || null; render(); break;
    case 'addTask': addingTask = addingTask === id ? null : id; render(); if (addingTask) $('content').querySelector('form.inline input')?.focus(); break;
    case 'editSession': sessionDialog(id); break;
    case 'fold': open.has(id) ? open.delete(id) : open.add(id); saveOpen(); render(); break;
    case 'study': if (T.topic !== id) T.subject = null; T.topic = id; saveT(); if (T.phase !== 'focus' && !T.running) setPhase('focus'); go('pomodoro'); break;
    case 'newTopic': topicDialog(); break;
    case 'editTopic': topicDialog(id); break;
    case 'unarchive': commit(s => { const t = s.topics.find(x => x.id === id); t.archived = false; if (t.parent && s.topics.find(x => x.id === t.parent)?.archived) t.parent = null; }); break;
    case 'newEvent': eventDialog(); break;
    case 'editEvent': eventDialog(id); break;
    case 'export': exportData(); break;
    case 'import': importData(); break;
  }
});
$('content').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.classList.contains('plink')) e.target.click(); });
$('content').addEventListener('submit', e => {
  const f = e.target.closest('form[data-form]'); if (!f) return; e.preventDefault();
  const title = f.title.value.trim(), tid = f.dataset.id; if (!title) return;
  if (f.dataset.form === 'subject') commit(s => s.subjects.push({ id: uid(), topic: tid, title, status: 'todo', order: Math.max(-1, ...s.subjects.filter(a => a.topic === tid).map(a => a.order)) + 1, note: null }));
  else if (f.dataset.form === 'sub') commit(s => addSubs(s, tid, [title]));
  else { const subject = f.subject.value || null; lastSubj[tid] = subject; commit(s => s.tasks.push({ id: uid(), topic: tid, title, due: null, done: false, subject })); }
  $('content').querySelector(`form[data-form="${f.dataset.form}"] input[name=title]`)?.focus({ preventScroll: true });
});
$('content').addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'ptopic') { T.topic = t.value || null; T.subject = null; saveT(); render(); }
  if (t.id === 'psubj') { T.subject = t.value || null; saveT(); }
  if (t.dataset.act === 'doneTask') { if (okDone(t.dataset.id, t.checked)) commit(s => setDone(s, t.dataset.id, t.checked)); else t.checked = false; }
  if (t.dataset.act === 'doneEvent') commit(s => { s.events.find(x => x.id === t.dataset.id).done = t.checked; });
});
function exportData() {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }));
  a.download = 'fichario-backup-' + today() + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function importData() {
  const i = document.createElement('input'); i.type = 'file'; i.accept = 'application/json,.json';
  i.onchange = async () => {
    try { const d = normalize(JSON.parse(await i.files[0].text())); if (!valid(d)) { alert('Arquivo incompatível. Nada foi alterado.'); return; } if (!confirm('Substituir todos os dados do Fichário pelos do arquivo?')) return; commit(s => { Object.keys(s).forEach(k => delete s[k]); Object.assign(s, d); }); }
    catch { alert('Não consegui ler o arquivo. Nada foi alterado.'); }
  };
  i.click();
}

/* ---------- atualização automática ---------- */
// Quando sai versão nova no GitHub Pages, o app recarrega sozinho (se não houver nada por salvar)
if ('serviceWorker' in navigator) {
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (reloading) return; if (!user || (savedId === changeId && !saving)) { reloading = true; location.reload(); } else status('Nova versão disponível. <button onclick="location.reload()">Atualizar</button>'); });
  const check = () => navigator.serviceWorker.getRegistration().then(r => r && r.update()).catch(() => {});
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  setInterval(check, 10 * 60 * 1000);
}

/* ---------- início ---------- */
(async () => {
  if (!sb) { $('login').hidden = false; $('loginmsg').textContent = 'Não consegui carregar o Supabase. Verifique a conexão.'; return; }
  sb.auth.onAuthStateChange((ev, session) => {
    if (ev === 'PASSWORD_RECOVERY') setTimeout(askNewPassword, 300);
    if ((ev === 'SIGNED_IN' || ev === 'PASSWORD_RECOVERY') && session?.user && !user) load(session.user);
  });
  const { data } = await sb.auth.getSession();
  if (data.session?.user) await load(data.session.user); else $('login').hidden = false;
})();
