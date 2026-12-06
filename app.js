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
  const add = (name, parent = null, color) => { const id = uid(); const p = parent && t.find(x => x.id === parent); t.push({ id, name, parent, color: color || p?.color || COLORS[t.length % COLORS.length], goal: 0, archived: false, order: order++ }); return id; };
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
const initial = () => ({ version: 1, topics: seedTopics(), sessions: [], events: [], settings: defaultSettings() });

function valid(s) {
  try {
    if (!s || s.version !== 1 || !Array.isArray(s.topics) || !Array.isArray(s.sessions) || !Array.isArray(s.events) || !s.settings || typeof s.settings !== 'object') return false;
    const ids = new Set(s.topics.map(t => t.id));
    const okT = t => t && ID.test(t.id) && typeof t.name === 'string' && (t.parent === null || ids.has(t.parent)) && COLOR.test(t.color) && typeof t.goal === 'number' && t.goal >= 0 && typeof t.archived === 'boolean' && typeof t.order === 'number';
    const okS = x => x && ID.test(x.id) && ID.test(x.topic) && DATE.test(x.date) && typeof x.min === 'number' && x.min > 0 && x.min <= 1440 && ['pomodoro', 'manual'].includes(x.kind) && (x.note == null || typeof x.note === 'string');
    const okE = e => e && ID.test(e.id) && typeof e.title === 'string' && DATE.test(e.date) && e.kind in KINDS && (e.topic === null || ID.test(e.topic)) && typeof e.done === 'boolean' && (e.time == null || /^\d{2}:\d{2}$/.test(e.time));
    const st = s.settings, okSet = ['focus', 'short', 'long', 'every'].every(k => Number.isInteger(st[k]) && st[k] >= 1 && st[k] <= 180) && typeof st.sound === 'boolean' && typeof st.auto === 'boolean';
    return s.topics.every(okT) && s.sessions.every(okS) && s.events.every(okE) && okSet;
  } catch { return false; }
}

/* ---------- estado ---------- */
let state = initial(), user = null, revision = null, tab = 'geral';
let period = { mode: 'week', ref: today() }, repMonth = today().slice(0, 7);
let saving = false, pending = false, blocked = false, saveTimer = null, retry = null, changeId = 0, savedId = 0;
const open = new Set(JSON.parse(localStorage.getItem('fichario-open') || '[]'));
const status = s => { $('status').innerHTML = s; };

/* ---------- nuvem ---------- */
async function load(u) {
  user = u; revision = null; state = initial(); blocked = false;
  const mail = u.email ? 'Conectada como ' + u.email + (AUTH_KEY !== OWN_KEY ? ' (mesmo login dos seus outros apps)' : '') : '';
  $('who').textContent = mail; $('who2').textContent = u.email ? 'Conectada como ' + u.email : '';
  $('login').hidden = true; $('app').hidden = true;
  const { data, error } = await sb.from(TABLE).select('data,updated_at').eq('user_id', u.id).maybeSingle();
  if (error) { $('login').hidden = false; $('loginmsg').textContent = 'Erro ao carregar: ' + error.message; return; }
  if (data) {
    if (!valid(data.data)) { $('login').hidden = false; $('loginmsg').textContent = 'Dados incompatíveis. Nenhum dado foi substituído.'; return; }
    state = data.data; revision = data.updated_at;
    $('app').hidden = false; status('✓ Dados carregados da nuvem'); render();
  } else {
    $('app').hidden = false; render();
    commit(() => {}); // grava os temas iniciais
  }
  tick();
}
function commit(fn) {
  if (blocked) { alert('Os dados mudaram em outro aparelho. Recarregue antes de editar.'); return false; }
  fn(state); changeId++; render();
  status('Salvando…');
  clearTimeout(saveTimer); saveTimer = setTimeout(flush, 450);
  return true;
}
async function flush() {
  if (!user || blocked) return;
  if (saving) { pending = true; return; }
  saving = true; clearTimeout(retry);
  const sentId = changeId, snapshot = structuredClone(state), updated_at = new Date().toISOString();
  try {
    const q = revision
      ? sb.from(TABLE).update({ data: snapshot, updated_at }).eq('user_id', user.id).eq('updated_at', revision)
      : sb.from(TABLE).insert({ user_id: user.id, data: snapshot, updated_at });
    const { data, error } = await q.select('updated_at').maybeSingle();
    if (error) throw error;
    if (!data) { blocked = true; status('⚠ Os dados mudaram em outro aparelho. Recarregue antes de editar. <button onclick="location.reload()">Recarregar</button>'); return; }
    revision = data.updated_at; savedId = sentId;
    if (!pending && savedId === changeId) status('✓ Salvo na nuvem · ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));
  } catch (e) {
    status('⚠ Sem conexão: alteração ainda não salva. Tentando de novo…');
    retry = setTimeout(flush, 5000);
  } finally {
    saving = false;
    if (pending) { pending = false; flush(); }
  }
}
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
const tName = id => { const t = topic(id); if (!t) return 'Tema removido'; const p = t.parent && topic(t.parent); return p ? p.name + ' › ' + t.name : t.name; };
const tColor = id => topic(id)?.color || '#9a9a8f';
function topicOptions(sel, { blank = false, exclude = null, rootsOnly = false } = {}) {
  let h = blank ? `<option value="">${blank === true ? '—' : esc(blank)}</option>` : '';
  for (const r of roots()) {
    if (exclude && exclude.has(r.id)) continue;
    const ch = rootsOnly ? [] : kids(r.id).filter(c => !(exclude && exclude.has(c.id)));
    if (ch.length) h += `<optgroup label="${esc(r.name)}"><option value="${r.id}" ${sel === r.id ? 'selected' : ''}>${esc(r.name)} (geral)</option>${ch.map(c => `<option value="${c.id}" ${sel === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</optgroup>`;
    else h += `<option value="${r.id}" ${sel === r.id ? 'selected' : ''}>${esc(r.name)}</option>`;
  }
  return h;
}
const minutes = (ids, from, to) => state.sessions.reduce((s, x) => s + ((!ids || ids.has(x.topic)) && x.date >= from && x.date <= to ? x.min : 0), 0);

/* ---------- períodos ---------- */
function range(p = period) {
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
  const step = max <= 120 ? 30 : max <= 300 ? 60 : max <= 600 ? 120 : 240, top = Math.ceil(max / step) * step;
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
  const navHtml = TABS.map(([k, l, ic]) => `<button data-tab="${k}" class="${tab === k ? 'on' : ''}">${icon(ic)}<span>${l}</span></button>`).join('');
  $('nav').innerHTML = navHtml; $('sidenav').innerHTML = navHtml;
  $('sidecap').innerHTML = icon('cap') + 'Fichário';
  const views = { geral: viewGeral, pomodoro: viewPomodoro, temas: viewTemas, agenda: viewAgenda, relatorios: viewRelatorios };
  $('content').innerHTML = views[tab]();
  paintTimer();
}
document.addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) go(b.dataset.tab); });

/* ---------- visão geral ---------- */
function viewGeral() {
  const r = range(), all = null;
  const cur = minutes(all, r.from, r.to), prev = minutes(all, r.prev.from, r.prev.to);
  const inR = (s, a) => s.date >= a.from && s.date <= a.to;
  const focusN = state.sessions.filter(s => s.kind === 'pomodoro' && inR(s, r)).length, focusP = state.sessions.filter(s => s.kind === 'pomodoro' && inR(s, r.prev)).length;
  const studied = new Set(state.sessions.filter(s => inR(s, r)).map(s => s.topic)), studiedP = new Set(state.sessions.filter(s => inR(s, r.prev)).map(s => s.topic));
  const activeN = state.topics.filter(t => !t.archived).length;
  const st = streak();

  // metas: cada tema com meta semanal (horas), proporcional ao período
  const goals = state.topics.filter(t => !t.archived && t.goal > 0).map(t => { const g = t.goal * 60 * r.days / 7, m = minutes(descendants(t.id), r.from, r.to); return { t, g, m, p: Math.min(1, m / g) }; });
  const gSum = goals.reduce((s, x) => s + x.g, 0), gDone = goals.reduce((s, x) => s + Math.min(x.m, x.g), 0);
  const met = goals.filter(x => x.p >= 1).length, prog = goals.filter(x => x.p > 0 && x.p < 1).length, none = goals.filter(x => x.p === 0).length;
  const pct = gSum ? Math.round(gDone / gSum * 100) : 0;

  const upcoming = state.events.filter(e => !e.done && e.date >= today()).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || ''))).slice(0, 4);

  // ritmo
  let labels, a, b;
  if (period.mode === 'week') { labels = WD; a = WD.map((_, i) => minutes(null, addDays(r.from, i), addDays(r.from, i))); b = WD.map((_, i) => minutes(null, addDays(r.prev.from, i), addDays(r.prev.from, i))); }
  else {
    const buckets = (from, to) => { const out = []; for (let d = from; d <= to; d = addDays(d, 7)) { const e = addDays(d, 6) < to ? addDays(d, 6) : to; out.push(minutes(null, d, e)); } return out; };
    a = buckets(r.from, r.to); b = buckets(r.prev.from, r.prev.to); const n = Math.max(a.length, b.length);
    while (a.length < n) a.push(0); while (b.length < n) b.push(0); labels = a.map((_, i) => 'Sem ' + (i + 1));
  }
  // ranking
  const per = {}; for (const s of state.sessions) if (inR(s, r)) per[s.topic] = (per[s.topic] || 0) + s.min;
  const top = Object.entries(per).sort((x, y) => y[1] - x[1]).slice(0, 5), topMax = top[0]?.[1] || 1;

  const stat = (ic, band, lbl, big, d) => `<div class="stat" style="--band:${band}"><div class="ic" style="background:${band}55">${icon(ic)}</div><div class="lbl">${lbl}</div><div class="big">${big}</div>${d}</div>`;
  return `
  <div class="row between" style="margin-top:6px">
    <div class="seg"><button data-act="mode" data-v="week" class="${period.mode === 'week' ? 'on' : ''}">Semana</button><button data-act="mode" data-v="month" class="${period.mode === 'month' ? 'on' : ''}">Mês</button></div>
    <div class="row" style="gap:4px"><button class="chipbtn" data-act="per" data-v="-1">‹</button><span class="chipbtn">${icon('cal', 'width="15" height="15" style="vertical-align:-2px;margin-right:4px"')}${esc(r.label)}</span><button class="chipbtn" data-act="per" data-v="1">›</button></div>
  </div>
  <div class="stats">
    ${stat('clock', '#a59cc9', 'Horas estudadas', fmtMin(cur), delta(cur, prev))}
    ${stat('check', '#e8a07a', 'Pomodoros', focusN, delta(focusN, focusP))}
    ${stat('layers', '#93b38c', 'Temas estudados', `${studied.size}<span class="muted" style="font:15px system-ui"> de ${activeN}</span>`, delta(studied.size, studiedP.size))}
    ${stat('flame', '#7fa9b8', 'Sequência', st + (st === 1 ? ' dia' : ' dias'), `<span class="delta">Recorde: ${bestStreak()} dias</span>`)}
  </div>
  <div class="grid2">
    <div class="card"><div class="head"><h3>${icon('target')}Metas do período</h3><button class="link" data-tab="temas">Ajustar →</button></div>
      ${goals.length ? `<div class="donutwrap">${donut([{ v: met, color: '#1f4a4f' }, { v: prog, color: '#d9c7a0' }, { v: none, color: '#e8a07a' }], pct + '%', 'das horas da meta')}
      <div class="legend"><div><i style="background:#1f4a4f"></i>Cumpridas<b>${met}</b></div><div><i style="background:#d9c7a0"></i>Em andamento<b>${prog}</b></div><div><i style="background:#e8a07a"></i>Não iniciadas<b>${none}</b></div>
      <p class="muted">${fmtMin(gDone)} de ${fmtMin(gSum)} planejadas</p></div></div>`
      : `<p class="empty">Nenhuma meta ainda. Em <b>Temas</b>, defina quantas horas por semana quer estudar cada assunto.</p><p style="text-align:center"><button data-tab="temas">Definir metas</button></p>`}
    </div>
    <div class="card"><div class="head"><h3>${icon('cal')}Próximos compromissos</h3><button class="link" data-tab="agenda">Ver todos →</button></div>
      ${upcoming.length ? upcoming.map(evRow).join('') : `<p class="empty">Nada marcado. Anote provas, aulas e entregas na Agenda.</p><p style="text-align:center"><button data-act="newEvent">+ Compromisso</button></p>`}
    </div>
  </div>
  <div class="grid2">
    <div class="card chart"><div class="head"><h3>${icon('trend')}Ritmo de estudo</h3><div class="row muted" style="gap:12px"><span><b style="color:#1f4a4f">●</b> ${period.mode === 'week' ? 'Esta semana' : 'Este mês'}</span><span><b style="color:#e08a62">●</b> Anterior</span></div></div>${lineChart(labels, a, b)}</div>
    <div class="card"><div class="head"><h3>${icon('star')}Temas mais estudados</h3><button class="link" data-tab="relatorios">Ver todos →</button></div>
      ${top.length ? top.map(([id, m], i) => `<div class="rank"><b>${i + 1}</b><span>${esc(tName(id))}</span><b>${fmtMin(m)}</b><div class="bar"><i style="width:${m / topMax * 100}%;background:${tColor(id)}"></i></div></div>`).join('') : `<p class="empty">Ainda sem estudos neste período.</p><p style="text-align:center"><button class="primary" data-tab="pomodoro">Começar um pomodoro</button></p>`}
    </div>
  </div>
  <div class="footnote">${icon('book', 'width="18" height="18" style="vertical-align:-3px;margin-right:6px"')}Um bloco de cada vez.</div>`;
}
function evRow(e) {
  const d = parse(e.date), c = e.topic ? tColor(e.topic) : '#7a6a58';
  const left = Math.round((d - parse(today())) / 864e5);
  const when = left === 0 ? 'hoje' : left === 1 ? 'amanhã' : left > 1 ? `em ${left} dias` : longDate(e.date);
  return `<div class="ev ${e.done ? 'done' : ''}"><div class="datebox" style="background:${c}"><b>${d.getDate()}</b><small>${MES[d.getMonth()]}</small></div><div class="grow"><div class="t">${esc(e.title)}</div><div class="muted">${KINDS[e.kind]}${e.topic ? ' · ' + esc(tName(e.topic)) : ''}${e.time ? ' · ' + e.time : ''} · ${when}</div></div><button class="iconbtn ghost" data-act="editEvent" data-id="${e.id}" aria-label="Editar">${icon('edit')}</button></div>`;
}

/* ---------- pomodoro ---------- */
const TKEY = 'fichario-timer';
let T = (() => { try { const t = JSON.parse(localStorage.getItem(TKEY)); if (t && ['focus', 'short', 'long'].includes(t.phase)) return t; } catch {} return null; })() || { phase: 'focus', running: false, endsAt: null, remaining: null, topic: null, count: 0, startedAt: null };
const dur = ph => (state.settings[ph] || 25) * 60;
const remaining = () => T.running ? Math.max(0, Math.round((T.endsAt - Date.now()) / 1000)) : (T.remaining ?? dur(T.phase));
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
function viewPomodoro() {
  const s = state.settings, rem = remaining(), total = dur(T.phase), C = 2 * Math.PI * 92;
  const todayS = state.sessions.filter(x => x.date === today()).sort((a, b) => (b.start || '').localeCompare(a.start || ''));
  const done = T.count % s.every;
  return `<div class="grid2">
  <div class="card timer">
    <div class="seg">${['focus', 'short', 'long'].map(p => `<button data-act="phase" data-v="${p}" class="${T.phase === p ? 'on' : ''}">${PH[p]}</button>`).join('')}</div>
    <div class="ring"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="92" fill="none" stroke="#ffffff22" stroke-width="10"/><circle id="ringbar" cx="100" cy="100" r="92" fill="none" stroke="${T.phase === 'focus' ? '#f3d58f' : '#93b38c'}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - rem / total)}"/></svg>
      <div class="time"><b id="clock">${mmss(rem)}</b><span>${T.phase === 'focus' ? (T.running ? 'concentrada' : 'pronta para focar') : 'respire, alongue, beba água'}</span></div></div>
    <select id="ptopic" data-act="ptopic" aria-label="Tema">${topicOptions(T.topic, { blank: 'Escolha o tema…' })}</select>
    <div class="ctl">
      <button class="go" data-act="toggle">${T.running ? 'Pausar' : (rem < total ? 'Continuar' : 'Começar')}</button>
      ${rem < total || T.running ? `<button data-act="finish">${T.phase === 'focus' ? 'Encerrar' : 'Pular pausa'}</button>` : `<button data-act="skip">Pular</button>`}
    </div>
    <div class="dots">${Array.from({ length: s.every }, (_, i) => `<i class="${i < done ? 'on' : ''}"></i>`).join('')}</div>
    <p style="margin-top:8px;color:#cfe0db;font-size:13px">${done} de ${s.every} até a pausa longa · ${s.focus}/${s.short}/${s.long} min <button class="link" style="color:#f3d58f" data-act="settings">Ajustar</button></p>
  </div>
  <div class="card"><div class="head"><h3>${icon('book')}Hoje · ${fmtMin(todayS.reduce((a, x) => a + x.min, 0))}</h3><button class="small" data-act="newSession">+ Registrar sem timer</button></div>
    ${todayS.length ? `<div class="list">${todayS.map(sessRow).join('')}</div>` : '<p class="empty">Nenhum estudo registrado hoje ainda.</p>'}
  </div></div>`;
}
function sessRow(x) {
  const hr = x.start ? new Date(x.start).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '';
  return `<div class="item"><span style="width:10px;height:10px;border-radius:50%;background:${tColor(x.topic)};flex:none"></span><div class="grow"><b>${esc(tName(x.topic))}</b><div class="muted">${x.kind === 'pomodoro' ? '🍅 Pomodoro' : '✍️ Manual'}${hr ? ' · ' + hr : ''}${x.note ? ' · ' + esc(x.note) : ''}</div></div><b>${fmtMin(x.min)}</b><button class="iconbtn ghost" data-act="editSession" data-id="${x.id}" aria-label="Editar">${icon('edit')}</button></div>`;
}
function startTimer() {
  if (T.phase === 'focus' && (!T.topic || !topic(T.topic))) { alert('Escolha o tema antes de começar.'); $('ptopic')?.focus(); return; }
  try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume?.(); } catch {}
  try { if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission(); } catch {}
  const rem = remaining();
  if (T.phase === 'focus' && !T.startedAt) T.startedAt = new Date().toISOString();
  T.running = true; T.endsAt = Date.now() + rem * 1000; T.remaining = null; saveT(); render();
}
function pauseTimer() { T.remaining = remaining(); T.running = false; T.endsAt = null; saveT(); render(); }
function setPhase(ph, run = false) { T.phase = ph; T.running = false; T.endsAt = null; T.remaining = null; T.startedAt = null; saveT(); if (run) startTimer(); else render(); }
function addSession(min, startIso, endTs) {
  const date = iso(new Date(endTs || Date.now()));
  return commit(s => s.sessions.push({ id: uid(), topic: T.topic, date, start: startIso || new Date().toISOString(), min, kind: 'pomodoro', note: null }));
}
function complete() {
  const wasFocus = T.phase === 'focus', ends = T.endsAt;
  if (wasFocus) {
    if (T.topic && topic(T.topic)) addSession(state.settings.focus, T.startedAt, ends);
    T.count++;
  }
  beep();
  const next = wasFocus ? (T.count % state.settings.every === 0 ? 'long' : 'short') : 'focus';
  notify(wasFocus ? `Pomodoro concluído! Hora de ${PH[next].toLowerCase()}.` : 'Pausa encerrada. Bora focar?');
  setPhase(next, state.settings.auto && Date.now() - ends < 60000);
}
function finishEarly() {
  if (T.phase !== 'focus') { setPhase('focus'); return; }
  const spent = Math.floor((dur('focus') - remaining()) / 60);
  if (spent >= 1 && T.topic && confirm(`Salvar ${spent} min de estudo de ${tName(T.topic)}?`)) { addSession(spent, T.startedAt); }
  else if (!confirm('Descartar este pomodoro?')) return;
  setPhase('focus');
}
function paintTimer() {
  const rem = remaining(), on = T.running;
  const c = $('clock'); if (c) { c.textContent = mmss(rem); const r = $('ringbar'), C = 2 * Math.PI * 92; if (r) r.setAttribute('stroke-dashoffset', C * (1 - rem / dur(T.phase))); }
  const showMini = user && tab !== 'pomodoro' && (on || (T.remaining != null && T.remaining < dur(T.phase)));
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
function viewTemas() {
  const wk = range({ mode: 'week', ref: today() });
  const row = (t, child) => {
    const ch = kids(t.id), isOpen = open.has(t.id), m = minutes(descendants(t.id), wk.from, wk.to);
    const g = t.goal * 60, childGoal = ch.reduce((s, c) => s + c.goal * 60, 0);
    const shownGoal = g || childGoal;
    return `<div class="trow ${child ? 'child' : ''}">
      <button class="caret ${ch.length ? '' : 'none'}" data-act="fold" data-id="${t.id}" aria-label="Abrir">${isOpen ? '▾' : '▸'}</button>
      <span class="hash" style="color:${t.color}">#</span>
      <div class="grow"><div class="name">${esc(t.name)}</div><div class="muted">${fmtMin(m)} esta semana${shownGoal ? ' · meta ' + fmtMin(shownGoal) + (g ? '' : ' (soma dos subtemas)') : ''}</div>
      ${shownGoal ? `<div class="bar"><i style="width:${Math.min(100, m / shownGoal * 100)}%;background:${t.color}"></i></div>` : ''}</div>
      <button class="iconbtn" style="background:${t.color};color:#fff;border:0" data-act="study" data-id="${t.id}" aria-label="Estudar">${icon('play', 'width="15" height="15"')}</button>
      <button class="iconbtn ghost" data-act="editTopic" data-id="${t.id}" aria-label="Editar">${icon('edit')}</button>
    </div>${isOpen ? ch.map(c => row(c, true)).join('') : ''}`;
  };
  const arch = state.topics.filter(t => t.archived);
  return `<div class="card"><div class="head"><h3>${icon('hash')}Estudos</h3><button class="primary small" data-act="newTopic">+ Tema</button></div>
    <p class="muted" style="margin:-4px 0 8px">Toque em ▶ para estudar com o pomodoro. Em ✎ você muda nome, cor, meta semanal e subtemas.</p>
    ${roots().map(t => row(t, false)).join('') || '<p class="empty">Nenhum tema.</p>'}</div>
  ${arch.length ? `<div class="card"><details><summary><b>Arquivados (${arch.length})</b></summary><div class="list">${arch.map(t => `<div class="item"><span class="hash" style="color:${t.color};font:700 18px Georgia">#</span><span class="grow">${esc(tName(t.id))}</span><button class="small" data-act="unarchive" data-id="${t.id}">Restaurar</button></div>`).join('')}</div></details></div>` : ''}`;
}
function topicDialog(id, parent = null) {
  const t = id ? topic(id) : null, ex = t ? descendants(t.id) : null;
  const color = t?.color || (parent && topic(parent)?.color) || COLORS[state.topics.length % COLORS.length];
  const used = t && state.sessions.some(s => descendants(t.id).has(s.topic));
  openModal(`<h2>${t ? 'Editar tema' : 'Novo tema'}</h2>
    <label>Nome</label><input name="name" required maxlength="60" value="${esc(t?.name || '')}">
    <label>Fica dentro de</label><select name="parent" ${t && kids(t.id, true).length ? 'disabled title="Tem subtemas"' : ''}>${'<option value="">— (tema principal)</option>' + topicOptions(t ? t.parent : parent, { exclude: ex, rootsOnly: true })}</select>
    <label>Meta semanal (horas)</label><input name="goal" type="number" min="0" max="80" step="0.5" inputmode="decimal" value="${t ? t.goal : 0}">
    <label>Cor</label><div class="swatches">${COLORS.map(c => `<label><input type="radio" name="color" value="${c}" ${c === color ? 'checked' : ''}><span style="background:${c}"></span></label>`).join('')}</div>
    <div class="actions">${t ? `<button type="button" data-m="up" class="small">↑</button><button type="button" data-m="down" class="small">↓</button>${!t.parent ? `<button type="button" data-m="sub" class="small">+ Subtema</button>` : ''}<button type="button" data-m="del" class="danger small">${used ? 'Arquivar' : 'Excluir'}</button>` : ''}</div>
    <div class="actions"><button type="button" data-m="cancel" class="grow">Cancelar</button><button class="primary grow">Salvar</button></div>`,
  f => {
    const name = f.name.value.trim(); if (!name) return false;
    const p = f.parent.value || null, goal = Math.max(0, Math.min(80, Math.round((parseFloat(String(f.goal.value).replace(',', '.')) || 0) * 2) / 2)), col = f.color.value;
    commit(s => {
      if (t) { const x = s.topics.find(y => y.id === t.id); if (x.parent !== p) x.order = Math.max(0, ...s.topics.map(y => y.order)) + 1; Object.assign(x, { name, parent: p, goal, color: col }); }
      else s.topics.push({ id: uid(), name, parent: p, color: col, goal, archived: false, order: Math.max(0, ...s.topics.map(y => y.order)) + 1 });
    });
    if (p) { open.add(p); saveOpen(); render(); }
  }, {
    up: () => moveTopic(t.id, -1), down: () => moveTopic(t.id, 1),
    sub: () => { closeModal(); topicDialog(null, t.id); },
    del: () => {
      if (used) { if (!confirm(`Arquivar "${t.name}"? Os estudos registrados continuam nos relatórios.`)) return; commit(s => { for (const id of descendants(t.id)) s.topics.find(y => y.id === id).archived = true; }); }
      else { if (!confirm(`Excluir "${t.name}"${kids(t.id, true).length ? ' e seus subtemas' : ''}?`)) return; const ids = descendants(t.id); commit(s => { s.topics = s.topics.filter(y => !ids.has(y.id)); s.events.forEach(e => { if (ids.has(e.topic)) e.topic = null; }); }); if (ids.has(T.topic)) { T.topic = null; saveT(); } }
      closeModal();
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
  return `<div class="card"><div class="head"><h3>${icon('cal')}Próximos</h3><button class="primary small" data-act="newEvent">+ Compromisso</button></div>
    ${next.length ? next.map(rowC).join('') : '<p class="empty">Nada marcado. Anote provas, aulas, entregas e revisões.</p>'}</div>
    ${past.length ? `<div class="card"><details><summary><b>Feitos e passados</b></summary>${past.map(rowC).join('')}</details></div>` : ''}`;
}
function eventDialog(id) {
  const e = id ? state.events.find(x => x.id === id) : null;
  openModal(`<h2>${e ? 'Editar compromisso' : 'Novo compromisso'}</h2>
    <label>O quê</label><input name="title" required maxlength="80" value="${esc(e?.title || '')}" placeholder="Ex.: Prova de Gestão de Projetos">
    <label>Tipo</label><select name="kind">${Object.entries(KINDS).map(([k, l]) => `<option value="${k}" ${(e?.kind || 'prova') === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
    <div class="row"><div class="grow"><label>Data</label><input name="date" type="date" required value="${e?.date || today()}"></div><div class="grow"><label>Hora (opcional)</label><input name="time" type="time" value="${e?.time || ''}"></div></div>
    <label>Tema</label><select name="topic">${topicOptions(e?.topic || null, { blank: 'Sem tema' })}</select>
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
function sessionDialog(id) {
  const x = id ? state.sessions.find(s => s.id === id) : null;
  openModal(`<h2>${x ? 'Editar estudo' : 'Registrar estudo'}</h2>
    <label>Tema</label><select name="topic" required>${topicOptions(x?.topic || T.topic, { blank: 'Escolha…' })}</select>
    <div class="row"><div class="grow"><label>Data</label><input name="date" type="date" required value="${x?.date || today()}"></div><div class="grow"><label>Minutos</label><input name="min" type="number" min="1" max="1440" required inputmode="numeric" value="${x?.min || 30}"></div></div>
    <label>Anotação (opcional)</label><input name="note" maxlength="120" value="${esc(x?.note || '')}" placeholder="Ex.: capítulo 3, exercícios">
    <div class="actions">${x ? '<button type="button" data-m="del" class="danger">Excluir</button>' : ''}<button type="button" data-m="cancel" class="grow">Cancelar</button><button class="primary grow">Salvar</button></div>`,
  f => {
    const v = { topic: f.topic.value, date: f.date.value, min: Math.round(+f.min.value), note: f.note.value.trim() || null };
    if (!v.topic || !DATE.test(v.date) || !(v.min >= 1 && v.min <= 1440)) { alert('Confira tema, data e minutos.'); return false; }
    commit(s => { if (x) Object.assign(s.sessions.find(y => y.id === x.id), v); else s.sessions.push({ id: uid(), start: null, kind: 'manual', ...v }); });
  }, { del: () => { if (confirm('Excluir este registro?')) { commit(s => { s.sessions = s.sessions.filter(y => y.id !== x.id); }); closeModal(); } } });
}
function settingsDialog() {
  const s = state.settings, n = (k, l, max) => `<div class="grow"><label>${l}</label><input name="${k}" type="number" min="1" max="${max}" required inputmode="numeric" value="${s[k]}"></div>`;
  openModal(`<h2>Ajustes do pomodoro</h2>
    <div class="row">${n('focus', 'Foco (min)', 180)}${n('short', 'Pausa curta', 60)}</div>
    <div class="row">${n('long', 'Pausa longa', 90)}${n('every', 'Pausa longa a cada', 12)}</div>
    <label style="display:flex;gap:10px;align-items:center;font-weight:500"><input type="checkbox" name="sound" style="width:20px;height:20px" ${s.sound ? 'checked' : ''}>Som e vibração ao terminar</label>
    <label style="display:flex;gap:10px;align-items:center;font-weight:500"><input type="checkbox" name="auto" style="width:20px;height:20px" ${s.auto ? 'checked' : ''}>Começar a próxima etapa sozinho</label>
    <div class="actions"><button type="button" data-m="cancel" class="grow">Cancelar</button><button class="primary grow">Salvar</button></div>`,
  f => {
    const v = {}; for (const k of ['focus', 'short', 'long', 'every']) { const x = Math.round(+f[k].value); if (!(x >= 1 && x <= 180)) return false; v[k] = x; }
    v.sound = f.sound.checked; v.auto = f.auto.checked;
    commit(st => { st.settings = v; });
    if (!T.running) { T.remaining = null; saveT(); render(); }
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
    case 'mode': period = { mode: v, ref: period.ref }; render(); break;
    case 'per': period.ref = period.mode === 'week' ? addDays(period.ref, 7 * v) : shiftMonth(period.ref.slice(0, 7), +v) + '-01'; render(); break;
    case 'rep': repMonth = shiftMonth(repMonth, +v); render(); break;
    case 'toggle': T.running ? pauseTimer() : startTimer(); break;
    case 'phase': if (T.running && !confirm('Trocar de etapa? O tempo atual será perdido.')) return; setPhase(v); break;
    case 'skip': complete(); break;
    case 'finish': finishEarly(); break;
    case 'settings': settingsDialog(); break;
    case 'newSession': sessionDialog(); break;
    case 'editSession': sessionDialog(id); break;
    case 'fold': open.has(id) ? open.delete(id) : open.add(id); saveOpen(); render(); break;
    case 'study': T.topic = id; saveT(); if (T.phase !== 'focus' && !T.running) setPhase('focus'); go('pomodoro'); break;
    case 'newTopic': topicDialog(); break;
    case 'editTopic': topicDialog(id); break;
    case 'unarchive': commit(s => { const t = s.topics.find(x => x.id === id); t.archived = false; if (t.parent && s.topics.find(x => x.id === t.parent)?.archived) t.parent = null; }); break;
    case 'newEvent': eventDialog(); break;
    case 'editEvent': eventDialog(id); break;
    case 'export': exportData(); break;
    case 'import': importData(); break;
  }
});
$('content').addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'ptopic') { T.topic = t.value || null; saveT(); }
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
    try { const d = JSON.parse(await i.files[0].text()); if (!valid(d)) { alert('Arquivo incompatível. Nada foi alterado.'); return; } if (!confirm('Substituir todos os dados do Fichário pelos do arquivo?')) return; commit(s => { Object.keys(s).forEach(k => delete s[k]); Object.assign(s, d); }); }
    catch { alert('Não consegui ler o arquivo. Nada foi alterado.'); }
  };
  i.click();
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
