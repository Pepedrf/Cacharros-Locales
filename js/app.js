import { CONFIG } from './config.js';
import { TYPES, TYPE, PERIODS, SIZES, SIZE, fmtL, esc, fmtMoney, fmtNum, timeAgo, fmtDateTime, monthLabel, toLocalInput,
  ratingClass, normName, avatarHtml, setAvatarDeco, periodSince, processImage, processAvatar } from './util.js';
import * as ST from './stats.js';
import { getPosition, geoGranted, round5, nearbyVenues, fmtDist, distance, countryOf, matchPlace, duplicateGroups, pairKey } from './geo.js';
import * as RD from './ronda.js';
import * as LG from './logros.js';
import * as EV from './evento.js';
import * as SW from './semana.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const S = { api: null, me: null, profiles: [], rows: null, rowsAt: 0, cleanup: null, drinks: new Map(), outing: null, tracker: null,
  places: [], settings: {}, ach: null, ev: null, world: null, worldAt: 0 };

// ---------- Iconos ----------
const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I = {
  home: svg('<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>'),
  trophy: svg('<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  users: svg('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6.5 6.5 0 0 1 3.5 6"/>'),
  back: svg('<path d="M15 18 9 12l6-6"/>'),
  camera: svg('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'),
  pin: svg('<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/>'),
  chat: svg('<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z"/>'),
  edit: svg('<path d="M4 20h4L19 9l-4-4L4 16v4Z"/>'),
  trash: svg('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'),
  gear: svg('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>'),
  refresh: svg('<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>'),
  send: svg('<path d="M4 12 20 4l-6 16-3-7-7-1Z"/>'),
  x: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
  image: svg('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 17-5-5-9 8"/>'),
  map: svg('<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z"/><path d="M9 4v14M15 6v14"/>'),
  medal: svg('<circle cx="12" cy="15" r="5.5"/><path d="M8.6 10.6 5.5 3h4.2L12 8l2.3-5h4.2l-3.1 7.6"/><path d="m12 12.6.9 1.8 2 .3-1.4 1.4.3 2-1.8-1-1.8 1 .3-2-1.4-1.4 2-.3Z"/>'),
  shield: svg('<path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6l-7-3Z"/><path d="m9 12 2 2 4-4"/>'),
};
const LOGO = `<svg class="logo-glass" viewBox="0 0 32 32" aria-hidden="true"><path d="M8.5 9h15l-1.9 17.2A2 2 0 0 1 19.6 28h-7.2a2 2 0 0 1-2-1.8L8.5 9Z" fill="#FFB000"/><path d="M11 14h10M11.6 19h8.8" stroke="#0F1114" stroke-opacity=".25" stroke-width="1.6" stroke-linecap="round"/><path d="M7.5 9.5C6.4 9.5 6 8.6 6 7.8 6 6.3 7.3 5 9 5c.7-1.5 2.2-2.5 4-2.5 1.3 0 2.5.5 3.3 1.4A4 4 0 0 1 19 3c1.9 0 3.4 1.2 3.9 2.8 1.7.1 3.1 1.1 3.1 2.4 0 .8-.6 1.3-1.5 1.3h-17Z" fill="#FFF6E0"/></svg>`;

// ---------- UI helpers ----------
const view = () => $('#view');
function toast(msg, kind = '') {
  const t = document.createElement('div'); t.className = `toast ${kind}`; t.textContent = msg;
  $('#toasts').appendChild(t); setTimeout(() => t.classList.add('out'), 2600); setTimeout(() => t.remove(), 3000);
}
const errMsg = (e) => e?.message || String(e);
const loading = () => `<div class="loading"><span class="spinner"></span></div>`;
const empty = (emoji, title, sub = '', cta = '') => `<div class="empty"><div class="empty-e">${emoji}</div><h3>${title}</h3>${sub ? `<p>${sub}</p>` : ''}${cta}</div>`;
const go = (h) => { if (location.hash === h) route(); else location.hash = h; };

function sheet(html) {
  const wrap = document.createElement('div'); wrap.className = 'sheet-wrap';
  wrap.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
  document.body.appendChild(wrap); requestAnimationFrame(() => wrap.classList.add('in'));
  const close = () => { wrap.classList.remove('in'); setTimeout(() => wrap.remove(), 250); };
  wrap.addEventListener('click', e => { if (e.target === wrap) close(); });
  return { el: wrap, close };
}
function confirmSheet(msg, ok = 'Borrar', danger = true) {
  return new Promise(res => {
    const s = sheet(`<p class="sheet-msg">${esc(msg)}</p><div class="sheet-btns">
      <button class="btn ghost" data-r="0">Cancelar</button><button class="btn ${danger ? 'danger' : 'primary'}" data-r="1">${esc(ok)}</button></div>`);
    s.el.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b) { s.close(); res(b.dataset.r === '1'); } });
  });
}

function setHeader({ back = false, title = '', right = '' } = {}) {
  $('#top-l').innerHTML = back
    ? `<button class="icon-btn" data-action="back" aria-label="Atrás">${I.back}</button>`
    : `<a href="#/feed" class="logo">${LOGO}<span>${esc(CONFIG.APP_NAME)}</span></a>`;
  $('#top-t').textContent = title;
  $('#top-r').innerHTML = right;
}
function renderNav() {
  $('#nav').innerHTML = `
    <a href="#/feed" data-tab="feed">${I.home}<span>Inicio</span></a>
    <a href="#/ranking" data-tab="ranking">${I.trophy}<span>Ranking</span></a>
    <a href="#/new" data-tab="new" class="nav-plus" aria-label="Apuntar ronda">${I.plus}</a>
    <a href="#/logros" data-tab="logros">${I.medal}<span>Logros</span></a>
    <a href="#/u/${esc(S.me.username)}" data-tab="me">${avatarHtml(S.me, 24)}<span>Yo</span></a>`;
}
function setTab(tab) { $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.tab === tab)); }

async function getRows(force = false) {
  if (!force && S.rows && Date.now() - S.rowsAt < 60e3) return S.rows;
  S.rows = await S.api.statsRows(); S.rowsAt = Date.now(); return S.rows;
}
const invalidate = () => { S.rows = null; S.worldAt = 0; };
const profileById = (id) => S.profiles.find(p => p.id === id);

// ---------- Piezas reutilizables ----------
function media(d, thumb = false) {
  const src = thumb ? (d.thumb_url || d.photo_url) : d.photo_url;
  if (src) return `<img src="${esc(src)}" alt="${esc(d.name)}" loading="lazy" decoding="async">`;
  const t = TYPE[d.type] || TYPE.otro;
  return `<div class="ph" style="--c:${t.color}"><span>${t.emoji}</span></div>`;
}
const score = (r, cls = '') => `<span class="score ${ratingClass(r)} ${cls}">${r}</span>`;
const tchip = (d) => { const t = TYPE[d.type] || TYPE.otro;
  const label = d.type === 'cerveza' && SIZE[d.size] ? SIZE[d.size].label : t.label;
  return `<span class="tchip" style="--c:${t.color}">${t.emoji} ${label}${d.quantity > 1 ? ` <b>×${d.quantity}</b>` : ''}</span>`; };
function likeBtn(d) {
  const on = d.like_ids.includes(S.me.id);
  return `<button class="act like ${on ? 'on' : ''}" data-action="like" data-id="${esc(d.id)}" aria-pressed="${on}" aria-label="Brindar">
    <span class="cheers">🍻</span><span class="n">${d.like_ids.length || ''}</span></button>`;
}
function cardHtml(d) {
  S.drinks.set(String(d.id), d);
  return `<article class="card">
    <header class="card-h">
      <a class="who" href="#/u/${esc(d.author?.username)}">${avatarHtml(d.author, 34)}
        <span><b>${esc(d.author?.display_name)} ${rankChip(d.user_id)}</b><small>${timeAgo(d.created_at)}</small></span></a>
      ${tchip(d)}
    </header>
    <a class="card-media" href="#/d/${esc(d.id)}" data-dbl="${esc(d.id)}">${media(d)}${score(d.rating)}</a>
    <div class="card-b">
      ${d.name ? `<h3>${esc(d.name)}</h3>` : ''}
      ${d.place ? `<div class="meta place-meta">${d.place_id != null ? `<a href="#/s/${esc(d.place_id)}">${I.pin}${esc(d.place)}</a>` : `<span>${I.pin}${esc(d.place)}</span>`}</div>` : ''}
      ${d.note ? `<p class="note${d.name ? '' : ' lead'}">${esc(d.note)}</p>` : ''}
      ${d.outing_id ? `<a class="meta ronda-tag" href="#/r/${esc(d.outing_id)}">${I.map}<span>En una ronda de bares</span></a>` : ''}
    </div>
    <footer class="card-f">${likeBtn(d)}
      <a class="act" href="#/d/${esc(d.id)}">${I.chat}<span class="n">${d.comment_count || ''}</span></a></footer>
  </article>`;
}
const periodChips = (cur) => `<div class="chips" role="tablist">${PERIODS.map(p =>
  `<button class="chip ${p.id === cur ? 'on' : ''}" data-period="${p.id}">${p.label}</button>`).join('')}</div>`;

async function toggleLike(id) {
  const d = S.drinks.get(String(id)); if (!d) return;
  const on = !d.like_ids.includes(S.me.id);
  const prev = d.like_ids;
  d.like_ids = on ? [...prev, S.me.id] : prev.filter(x => x !== S.me.id);
  const refresh = () => {
    $$(`[data-action="like"][data-id="${CSS.escape(String(id))}"]`).forEach(b => { b.outerHTML = likeBtn(d); });
    const l = $('#likers'); if (l) l.innerHTML = likersText(d);
  };
  refresh();
  if (on) $$(`[data-action="like"][data-id="${CSS.escape(String(id))}"]`).forEach(b => b.classList.add('pop'));
  try { await S.api.setLike(d.id, on); }
  catch (e) { d.like_ids = prev; refresh(); toast('No se pudo brindar: ' + errMsg(e), 'err'); }
}
function likersText(d) {
  const names = d.like_ids.map(id => id === S.me.id ? 'tú' : profileById(id)?.display_name).filter(Boolean);
  if (!names.length) return 'Sé el primero en brindar';
  return `Brindan: <b>${names.map(esc).join(', ')}</b>`;
}

// ============================================================
//  VISTAS
// ============================================================
function viewAuth() {
  document.body.classList.remove('authed');
  const demo = S.api.demo;
  $('#app').innerHTML = `
  <main class="auth">
    <div class="auth-hero">${LOGO}<h1>${esc(CONFIG.APP_NAME)}</h1><p>${esc(CONFIG.TAGLINE)}</p></div>
    <div class="seg" role="tablist"><button class="on" data-auth="login">Entrar</button><button data-auth="register">Crear cuenta</button></div>
    <form id="fLogin" class="auth-form">
      <label class="field"><span class="lbl">Email</span><input name="email" type="email" autocomplete="email" required></label>
      <label class="field"><span class="lbl">Contraseña</span><input name="password" type="password" autocomplete="current-password" required minlength="6"></label>
      <button class="btn primary big">Entrar</button>
      <button type="button" class="link" data-action="forgot">¿Has olvidado la contraseña?</button>
    </form>
    <form id="fRegister" class="auth-form" hidden>
      <label class="field"><span class="lbl">Tu nombre</span><input name="display_name" required maxlength="40" placeholder="Pepe" autocomplete="nickname"></label>
      <label class="field"><span class="lbl">Usuario</span><input name="username" required pattern="[a-z0-9_.]{3,20}" maxlength="20" placeholder="pepe" autocapitalize="none" autocomplete="username">
        <small class="hint">3–20 caracteres: minúsculas, números, punto o guion bajo</small></label>
      <label class="field"><span class="lbl">Email</span><input name="email" type="email" required autocomplete="email"></label>
      <label class="field"><span class="lbl">Contraseña</span><input name="password" type="password" required minlength="6" autocomplete="new-password"></label>
      <label class="field"><span class="lbl">Código de la peña</span><input name="invite" ${demo ? '' : 'required'} autocapitalize="none" placeholder="${demo ? 'No hace falta en la demo' : 'Te lo pasa el admin'}"></label>
      <button class="btn primary big">Crear cuenta</button>
    </form>
    ${demo ? `<div class="demo-box"><b>Modo demo</b><p>Aún no está conectada a Supabase: los datos se guardan solo en este navegador.</p>
      <button class="btn ghost" data-action="guest">Entrar como invitado</button></div>` : ''}
  </main><div id="toasts"></div>`;

  $$('[data-auth]').forEach(b => b.onclick = () => {
    $$('[data-auth]').forEach(x => x.classList.toggle('on', x === b));
    $('#fLogin').hidden = b.dataset.auth !== 'login'; $('#fRegister').hidden = b.dataset.auth !== 'register';
  });
  const busy = (f, on) => { const b = f.querySelector('.btn.primary'); b.disabled = on; b.classList.toggle('busy', on); };
  $('#fLogin').onsubmit = async (e) => {
    e.preventDefault(); const f = e.target; busy(f, true);
    try { S.me = await S.api.signIn(f.email.value.trim(), f.password.value); await enter(); }
    catch (err) { toast(errMsg(err), 'err'); } finally { busy(f, false); }
  };
  $('#fRegister').onsubmit = async (e) => {
    e.preventDefault(); const f = e.target;
    const username = f.username.value.trim().toLowerCase();
    if (!/^[a-z0-9_.]{3,20}$/.test(username)) return toast('Usuario no válido (3–20: a-z, 0-9, . _)', 'err');
    busy(f, true);
    try {
      const r = await S.api.signUp({ email: f.email.value.trim(), password: f.password.value, username,
        display_name: f.display_name.value.trim(), invite: f.invite.value.trim() });
      if (r.needsConfirm) { toast('Cuenta creada. Revisa tu email para confirmarla y luego entra.'); $('[data-auth="login"]').click(); }
      else { S.me = r.user; await enter(); toast(`¡Bienvenido a los Héroes Locales, ${S.me.display_name}! 🍻`); }
    } catch (err) { toast(errMsg(err), 'err'); } finally { busy(f, false); }
  };
  $('[data-action="forgot"]').onclick = async () => {
    const email = $('#fLogin').email.value.trim();
    if (!email) return toast('Escribe tu email arriba y vuelve a pulsar', 'err');
    try { await S.api.resetPassword(email); toast('Te hemos enviado un correo para cambiarla'); }
    catch (err) { toast(errMsg(err), 'err'); }
  };
  const g = $('[data-action="guest"]');
  if (g) g.onclick = async () => { S.me = await S.api.guest(); await enter(); };
}

function shell() {
  $('#app').innerHTML = `
    <header class="top"><div id="top-l"></div><div id="top-t"></div><div id="top-r"></div></header>
    ${S.api.demo ? `<div class="demo-pill">Modo demo · datos solo en este navegador</div>` : ''}
    <main id="view"></main>
    <a id="rpill" class="rpill" href="#/ronda" hidden></a>
    <nav id="nav" class="nav"></nav>
    <div id="toasts"></div>`;
  renderNav();
}

async function enter() {
  document.body.classList.add('authed');
  shell();
  try { S.profiles = await S.api.listProfiles(); } catch { S.profiles = [S.me]; }
  try { await resumeOuting(); } catch { }
  try { await loadWorld(); } catch (e) { console.warn(e); }
  if (!location.hash || location.hash === '#/' || location.hash === '#') history.replaceState(null, '', '#/feed');
  route();
}

// ---------- Feed ----------
function rondaBanner() {
  if (S.outing) {
    const st = RD.outingStats(S.outing);
    return `<a class="rbanner live" href="#/ronda"><span class="rb-dot"></span><span><b>Ronda en curso</b><small>${RD.fmtDur(st.mins)} · ${S.outing.drink_count || 0} bebidas</small></span><span class="rb-cta">Ver ›</span></a>`;
  }
  return `<button class="rbanner" data-action="go-ronda">${I.map}<span><b>¿Salís de ronda?</b><small>Graba la ruta de bares y el ritmo de la noche</small></span><span class="rb-cta">Empezar</span></button>`;
}
function outingCardHtml(o) {
  const st = RD.outingStats(o);
  return `<article class="card ocard">
    <header class="card-h"><a class="who" href="#/u/${esc(o.author?.username)}">${avatarHtml(o.author, 34)}
      <span><b>${esc(o.author?.display_name)}</b><small>${timeAgo(o.ended_at || o.started_at)}</small></span></a>
      <span class="tchip" style="--c:#FFB000">🗺️ Ronda</span></header>
    <a class="ocard-b" href="#/r/${esc(o.id)}"><h3>${esc(RD.outingTitle(o))}</h3>
      <div class="omini">${RD.routeSvg(o.path, o.drinks)}</div>
      <div class="ostats sm"><div><b>${st.n}</b><small>bebidas</small></div><div><b>${RD.fmtPace(st.pace)}</b><small>min/bebida</small></div>
        <div><b>${RD.fmtDur(st.mins)}</b><small>duración</small></div><div><b>${RD.fmtKm(st.dist)}</b><small>distancia</small></div></div></a>
  </article>`;
}
async function viewFeed() {
  setTab('feed');
  setHeader({ right: `<button class="icon-btn" data-action="refresh" aria-label="Actualizar">${I.refresh}</button>` });
  view().innerHTML = `<div id="qbar">${quickBar()}</div><div class="feed" id="feed"></div><div id="sentinel">${loading()}</div>`;
  loadWorld().then(() => { const b = $('#qbar'); if (b) b.innerHTML = quickBar(); }).catch(() => {});
  let offset = 0, done = false, busy = false, cursor = null, shown = 0;
  const PAGE = 10;
  async function more() {
    if (busy || done) return; busy = true;
    try {
      const rows = await S.api.listDrinks({ offset, limit: PAGE });
      offset += rows.length; if (rows.length < PAGE) done = true;
      const lower = done ? null : rows[rows.length - 1]?.created_at;
      let outs = [];
      try { outs = await S.api.listOutings({ before: cursor || undefined, after: lower || undefined, limit: 30 }); } catch { }
      cursor = lower;
      if (!$('#feed')) return;
      const items = [...rows.map(d => ({ t: d.created_at, html: () => cardHtml(d) })),
        ...outs.map(o => ({ t: o.ended_at, html: () => outingCardHtml(o) }))].sort((a, b) => b.t.localeCompare(a.t));
      shown += items.length;
      $('#feed').insertAdjacentHTML('beforeend', items.map(i => i.html()).join(''));
      if (done) $('#sentinel').innerHTML = shown ? `<p class="end">Eso es todo. ¡Otra ronda! 🍻</p>` :
        empty('🍺', 'Aún no hay nada apuntado', 'Apunta la primera bebida y que empiece el pique.', `<a class="btn primary" href="#/new">Apuntar bebida</a>`);
    } catch (e) {
      $('#sentinel').innerHTML = `<p class="end err">${esc(errMsg(e))}</p>`; done = true;
    } finally { busy = false; }
  }
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) more(); }, { rootMargin: '600px' });
  io.observe($('#sentinel'));
  S.cleanup = () => io.disconnect();
  await more();
}

// ---------- Detalle ----------
async function viewDrink(id) {
  setTab('');
  setHeader({ back: true, title: 'Bebida' });
  view().innerHTML = loading();
  const d = await S.api.getDrink(id);
  if (!d) { view().innerHTML = empty('🤷', 'Esta bebida ya no existe'); return; }
  S.drinks.set(String(d.id), d);
  const mine = d.user_id === S.me.id;
  if (mine) setHeader({ back: true, title: 'Bebida', right:
    `<a class="icon-btn" href="#/edit/${esc(d.id)}" aria-label="Editar">${I.edit}</a>
     <button class="icon-btn" data-action="del-drink" aria-label="Borrar">${I.trash}</button>` });
  const total = d.price != null ? d.price * (d.quantity || 1) : null;
  view().innerHTML = `
  <article class="detail">
    <div class="detail-media">${media(d)}</div>
    <div class="detail-body">
      <a class="who" href="#/u/${esc(d.author.username)}">${avatarHtml(d.author, 40)}<span><b>${esc(d.author.display_name)} ${rankChip(d.user_id)}</b><small>@${esc(d.author.username)}</small></span></a>
      <div class="detail-title"><div>${tchip(d)}${d.name ? `<h1>${esc(d.name)}</h1>` : ''}</div>${score(d.rating, 'big')}</div>
      <dl class="facts">
        <div class="wide"><dt>Cuándo</dt><dd>${esc(fmtDateTime(d.drunk_at))}</dd></div>
        ${d.outing_id ? `<div class="wide"><dt>Ronda</dt><dd><a class="maplink" href="#/r/${esc(d.outing_id)}">Ver la ronda de bares ›</a></dd></div>` : ''}
        ${d.place_id != null ? `<div class="wide"><dt>Dónde</dt><dd><a class="maplink" href="#/s/${esc(d.place_id)}">${esc(d.place)} ›</a>${d.lat != null ? ` <a class="maplink small" href="https://www.google.com/maps/search/?api=1&query=${d.lat},${d.lng}" target="_blank" rel="noopener">mapa ↗</a>` : ''}</dd></div>`
          : d.lat != null ? `<div class="wide"><dt>Dónde</dt><dd><a class="maplink" href="https://www.google.com/maps/search/?api=1&query=${d.lat},${d.lng}" target="_blank" rel="noopener">${esc(d.place || 'Ver en el mapa')} ↗</a></dd></div>`
          : d.place ? `<div class="wide"><dt>Dónde</dt><dd>${esc(d.place)}</dd></div>` : ''}
      </dl>
      ${d.note ? `<blockquote class="review">${esc(d.note)}</blockquote>` : ''}
      <div class="detail-like">${likeBtn(d)}<span id="likers">${likersText(d)}</span></div>
      <section class="comments">
        <h2>Comentarios</h2>
        <div id="clist">${commentsHtml(d)}</div>
        <form id="cform" class="cform"><input name="body" maxlength="500" placeholder="Escribe un comentario…" autocomplete="off" enterkeyhint="send">
          <button class="icon-btn accent" aria-label="Enviar">${I.send}</button></form>
      </section>
    </div>
  </article>`;

  $('#cform').onsubmit = async (e) => {
    e.preventDefault(); const inp = e.target.body; const body = inp.value.trim(); if (!body) return;
    inp.disabled = true;
    try { await S.api.addComment(d.id, body); const nd = await S.api.getDrink(d.id); Object.assign(d, nd);
      $('#clist').innerHTML = commentsHtml(d); inp.value = ''; }
    catch (err) { toast(errMsg(err), 'err'); } finally { inp.disabled = false; inp.focus(); }
  };
  view().onclick = async (e) => {
    const del = e.target.closest('[data-del-comment]');
    if (del && await confirmSheet('¿Borrar este comentario?')) {
      try { await S.api.deleteComment(del.dataset.delComment); d.comments = d.comments.filter(c => String(c.id) !== del.dataset.delComment);
        $('#clist').innerHTML = commentsHtml(d); } catch (err) { toast(errMsg(err), 'err'); }
    }
  };
  S.cleanup = () => { view().onclick = null; };
}
function commentsHtml(d) {
  if (!d.comments.length) return `<p class="muted small">Nadie ha dicho nada todavía.</p>`;
  return d.comments.map(c => `<div class="comment">${avatarHtml(c.author, 30)}
    <div><div class="c-h"><a href="#/u/${esc(c.author?.username)}"><b>${esc(c.author?.display_name)}</b></a><small>${timeAgo(c.created_at)}</small>
    ${c.user_id === S.me.id ? `<button class="link small" data-del-comment="${esc(c.id)}">borrar</button>` : ''}</div>
    <p>${esc(c.body)}</p></div></div>`).join('');
}

// ---------- Formulario nueva / editar (rápido: foto, tipo, nota y reseña) ----------
async function quickPos(timeout) {
  const last = S.tracker?.last();
  if (last && Date.now() / 1000 - last[2] < 90) return { lat: last[0], lng: last[1] };
  try { return await getPosition({ timeout, maximumAge: 60000 }); } catch { return null; }
}
async function viewForm(editId) {
  const inRonda = !editId && !!S.outing;
  setTab(editId ? '' : 'new');
  setHeader({ back: true, title: editId ? 'Editar bebida' : inRonda ? 'Bebida de la ronda' : 'Nueva bebida' });
  view().innerHTML = loading();
  let d = null;
  if (editId) {
    d = await S.api.getDrink(editId);
    if (!d || d.user_id !== S.me.id) { view().innerHTML = empty('🙅', 'No puedes editar esta bebida'); return; }
  }
  let lastType = null; try { lastType = localStorage.getItem('cl_lastType'); } catch { }
  const st = { type: d?.type || (TYPE[lastType] ? lastType : 'cerveza'), rating: d?.rating || null, photo: null,
    existing: d?.photo_url || null, removeOld: false, when: d ? new Date(d.drunk_at) : null,
    geo: null, nearList: [], placeCoords: d && d.lat != null && d.place ? { lat: d.lat, lng: d.lng, name: d.place } : null,
    placeId: d?.place_id ?? null };
  const { rows } = await loadWorld().catch(() => ({ rows: [] }));
  const cntBy = new Map(); for (const r of rows) if (r.place_id != null) cntBy.set(String(r.place_id), (cntBy.get(String(r.place_id)) || 0) + 1);

  view().innerHTML = `
  <form id="dform" class="dform quick" novalidate>
    ${inRonda ? `<a class="rbanner live sm" href="#/ronda"><span class="rb-dot"></span><span><b>Se añadirá a tu ronda en curso</b></span></a>`
      : !editId ? `<button type="button" class="offronda" data-action="ask-ronda">Fuera de ronda · <b>Empezar una</b></button>` : ''}
    <div class="photo-pick ${st.existing ? 'has' : ''}" id="pp">
      <img id="photoPrev" alt="" ${st.existing ? `src="${esc(st.existing)}"` : 'hidden'}>
      <div class="pp-empty">
        <label class="pp-btn main">${I.camera}<b>Hacer foto</b><input type="file" accept="image/*" capture="environment" class="ph-in" hidden></label>
        <label class="pp-btn">${I.image}<b>Galería</b><input type="file" accept="image/*" class="ph-in" hidden></label>
      </div>
      <button type="button" class="pp-x" id="photoX" aria-label="Quitar foto" ${st.existing ? '' : 'hidden'}>${I.x}</button>
    </div>

    <div class="field"><span class="lbl">¿Qué es?</span>
      <div class="types">${TYPES.map(t => `<button type="button" class="type-btn" data-type="${t.id}" style="--c:${t.color}"><span>${t.emoji}</span>${t.label}</button>`).join('')}</div>
      <div class="sizes" id="sizes" hidden>${SIZES.map(z => `<button type="button" data-size="${z.id}">${z.label}</button>`).join('')}</div></div>

    <div class="field"><span class="lbl">Nota <b id="rateOut" class="rate-out"></b></span>
      <div class="rate" role="radiogroup">${Array.from({ length: 10 }, (_, i) => `<button type="button" class="${ratingClass(i + 1)}" data-rate="${i + 1}" role="radio">${i + 1}</button>`).join('')}</div></div>

    <div class="field"><label class="lbl" for="fPlace">¿Dónde estás?</label>
      <div class="place-row"><input id="fPlace" list="dlPlaces" maxlength="80" autocomplete="off" placeholder="Bar, terraza, casa de alguien…" value="${esc(d?.place || '')}">
        <button type="button" class="geo-btn" id="geoBtn" aria-label="Buscar sitios cerca">${I.pin}</button></div>
      <datalist id="dlPlaces"></datalist>
      <div class="near" id="near"></div></div>

    <label class="field"><span class="lbl">Reseña <small class="muted">(opcional)</small></span>
      <textarea id="fNote" rows="2" maxlength="1000" placeholder="¿Qué tal estaba?">${esc(d?.note || '')}</textarea></label>

    ${inRonda ? '' : `<details class="when" ${d ? 'open' : ''}><summary>Cuándo: <b id="whenTxt">${d ? esc(fmtDateTime(d.drunk_at)) : 'ahora mismo'}</b></summary>
      <input type="datetime-local" id="fWhen" value="${toLocalInput(st.when || new Date())}"></details>`}

    <div class="form-foot"><button class="btn primary big" id="saveBtn" type="submit">${d ? 'Guardar cambios' : 'Apuntar 🍻'}</button></div>
  </form>`;

  if (st.size === undefined) { st.size = d?.size ?? null; if (!d) { try { st.size = localStorage.getItem('cl_lastSize') || null; } catch { } } }
  const paintType = () => { $$('.type-btn').forEach(b => b.classList.toggle('on', b.dataset.type === st.type));
    $('#sizes').hidden = st.type !== 'cerveza'; $$('[data-size]').forEach(b => b.classList.toggle('on', b.dataset.size === st.size)); };
  $('#sizes').onclick = (e) => { const b = e.target.closest('[data-size]'); if (b) { st.size = st.size === b.dataset.size ? null : b.dataset.size; paintType(); } };
  const paintRate = () => {
    $$('.rate button').forEach(b => { const v = +b.dataset.rate; b.classList.toggle('on', v === st.rating); b.classList.toggle('fill', st.rating && v <= st.rating); b.setAttribute('aria-checked', v === st.rating); });
    $('#rateOut').textContent = st.rating ? `${st.rating}/10 · ${['', 'Imbebible', 'Horrible', 'Muy mala', 'Mala', 'Pasable', 'Correcta', 'Buena', 'Muy buena', 'Brutal', 'Perfecta'][st.rating]}` : '';
  };
  paintType(); paintRate();

  $('.types').onclick = (e) => { const b = e.target.closest('[data-type]'); if (b) { st.type = b.dataset.type; paintType(); } };
  $('.rate').onclick = (e) => { const b = e.target.closest('[data-rate]'); if (b) { st.rating = +b.dataset.rate; paintRate(); navigator.vibrate?.(8); } };
  const fw = $('#fWhen');
  if (fw) fw.onchange = (e) => { st.when = e.target.value ? new Date(e.target.value) : null;
    $('#whenTxt').textContent = st.when ? fmtDateTime(st.when.toISOString()) : 'ahora mismo'; };

  // ---- Sitio: sugerencias de la peña (★) + bares cercanos de OpenStreetMap ----
  if (!editId && !S.outing) askRonda();
  $('#dlPlaces').innerHTML = [...S.places].sort((a, b) => (cntBy.get(String(b.id)) || 0) - (cntBy.get(String(a.id)) || 0))
    .slice(0, 60).map(p => `<option value="${esc(p.name)}">`).join('');
  const near = $('#near');
  const pickPlace = (p) => {
    let known = p.id != null ? p : (matchPlace(p.name, p, S.places)?.exact ? matchPlace(p.name, p, S.places).place : null);
    $('#fPlace').value = known ? known.name : p.name; st.placeId = known ? known.id : null;
    st.placeCoords = { lat: (known?.lat ?? p.lat), lng: (known?.lng ?? p.lng), name: $('#fPlace').value };
    $$('.near-chip').forEach(c => c.classList.toggle('on', c.dataset.name === p.name));
  };
  async function locate(auto = false) {
    const btn = $('#geoBtn'); if (!btn) return; btn.classList.add('busy');
    near.innerHTML = `<p class="near-msg">Buscando dónde estás…</p>`;
    try {
      const pos = await getPosition({ timeout: 12000, maximumAge: 60000 });
      st.geo = pos;
      const known = S.places.filter(p => p.lat != null).map(p => ({ ...p, dist: distance(pos, p), n: cntBy.get(String(p.id)) || 0 }))
        .filter(p => p.dist <= 200).sort((a, b) => a.dist - b.dist);
      let osm = [];
      try { osm = await nearbyVenues(pos, 150); } catch { /* sin mapa: solo sitios de la peña */ }
      if (!$('#near')) return;
      const seen = new Set(known.flatMap(k => [k.name, ...(k.aliases || [])].map(normName)));
      const list = [...known, ...osm.filter(o => !seen.has(normName(o.name)))].slice(0, 8);
      st.nearList = list;
      near.innerHTML = (list.length ? `<div class="near-chips">${list.map((p, i) => `<button type="button" class="near-chip ${p.n ? 'known' : ''}" data-i="${i}" data-name="${esc(p.name)}">${p.n ? '★ ' : ''}${esc(p.name)} <small>${fmtDist(p.dist)}${p.n ? ` · ${p.n}×` : ''}</small></button>`).join('')}</div>` : '')
        + (list.length ? '' : `<p class="near-msg">No veo bares cerca. Escríbelo arriba.</p>`);
      const cur = $('#fPlace').value.trim();
      const match = cur && list.find(p => [p.name, ...(p.aliases || [])].some(a => normName(a) === normName(cur)));
      if (match) pickPlace(match);
      else if (!cur) { const nearest = [...list].sort((x, y) => x.dist - y.dist)[0]; if (nearest && nearest.dist <= 25) pickPlace(nearest); }
    } catch (err) {
      near.innerHTML = `<p class="near-msg">${esc(err.message)}</p>`;
    } finally { btn.classList.remove('busy'); }
  }
  near.onclick = (e) => { const c = e.target.closest('.near-chip'); if (c) pickPlace(st.nearList[+c.dataset.i]); };
  $('#geoBtn').onclick = () => locate(false);
  $('#fPlace').addEventListener('input', () => {
    if (st.placeCoords && st.placeCoords.name !== $('#fPlace').value) { st.placeCoords = null; st.placeId = null; $$('.near-chip').forEach(c => c.classList.remove('on')); }
  });
  if (!d) locate(true);

  $$('.ph-in').forEach(inp => { inp.onchange = async (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    $('#pp').classList.add('busy');
    try { st.photo = await processImage(file);
      $('#photoPrev').src = st.photo.preview; $('#photoPrev').hidden = false; $('#photoX').hidden = false; $('#pp').classList.add('has'); }
    catch { toast('No se pudo leer la imagen. Prueba con otra.', 'err'); }
    finally { $('#pp').classList.remove('busy'); e.target.value = ''; }
  }; });
  $('#photoX').onclick = (e) => {
    e.preventDefault(); e.stopPropagation();
    if (st.existing) st.removeOld = true;
    st.photo = null; st.existing = null; $('#photoPrev').hidden = true; $('#photoPrev').removeAttribute('src');
    $('#photoX').hidden = true; $('#pp').classList.remove('has');
  };

  $('#dform').onsubmit = async (e) => {
    e.preventDefault();
    if (!st.rating) return toast('Ponle nota del 1 al 10', 'err');
    const placeName = $('#fPlace').value.trim();
    if (!placeName) { $('#fPlace').focus(); return toast('¿Dónde estás? Elige o escribe el sitio', 'err'); }
    const data = { type: st.type, size: st.type === 'cerveza' ? st.size || null : null, rating: st.rating, note: $('#fNote').value.trim() || null, place: placeName,
      drunk_at: (st.when || new Date()).toISOString() };
    const chosen = (st.placeCoords && st.placeCoords.name === placeName) ? st.placeCoords : null;
    const btn = $('#saveBtn'); btn.disabled = true; btn.classList.add('busy');
    const unbusy = () => { btn.disabled = false; btn.classList.remove('busy'); };
    // Sitio unificado: uno existente (nombre/alias o parecido cerca) o uno nuevo
    async function resolvePlace(coords) {
      const cur = st.placeId != null ? placeById(st.placeId) : null;
      if (cur && [cur.name, ...(cur.aliases || [])].some(a => normName(a) === normName(placeName))) return cur;
      const m = matchPlace(placeName, coords, S.places);
      if (m?.exact) return m.place;
      if (m) {
        const dist = coords && m.place.lat != null ? ` (a ${fmtDist(distance(coords, m.place))})` : '';
        const ans = await choiceSheet(`¿Te refieres a <b>${esc(m.place.name)}</b>${dist}? La peña ya lo tiene guardado.`,
          [{ label: `Sí, es ${m.place.name}`, value: 'yes', cls: 'primary' }, { label: `No, «${placeName}» es otro sitio`, value: 'no' }]);
        if (!ans) return null;
        if (ans === 'yes') return m.place;
      }
      const country = coords ? await countryOf(coords) : null;
      const np = await S.api.createPlace({ name: placeName, lat: coords ? round5(coords.lat) : null, lng: coords ? round5(coords.lng) : null, country });
      S.places = [...S.places, np]; return np;
    }
    const prev = S.ach ? achOf(S.me.id) : null;
    try {
      if (d) {
        if (placeName !== d.place || d.place_id == null) {
          const pl = await resolvePlace(chosen || (d.lat != null ? d : null) || st.geo);
          if (!pl) return unbusy();
          Object.assign(data, { place: pl.name, place_id: pl.id });
          const c = chosen || (pl.lat != null ? pl : null); if (c && placeName !== d.place) { data.lat = round5(c.lat); data.lng = round5(c.lng); }
        }
        await S.api.updateDrink(d.id, data, { photo: st.photo, removeOld: st.removeOld, oldPath: d.photo_path });
        invalidate(); toast('Guardado'); history.back(); return;
      }
      Object.assign(data, { name: null, quantity: 1 });
      const here = st.geo || (inRonda ? await quickPos(8000) : null);
      const pl = await resolvePlace(chosen || here);
      if (!pl) return unbusy();
      Object.assign(data, { place: pl.name, place_id: pl.id });
      const c = chosen || here || (pl.lat != null ? pl : null);
      if (c) { data.lat = round5(c.lat); data.lng = round5(c.lng); }
      if (inRonda) { data.outing_id = S.outing.id; const t = here || c; if (t) S.tracker?.add(t.lat, t.lng, 0, true); }
      await S.api.createDrink(data, st.photo);
      try { localStorage.setItem('cl_lastType', st.type); if (st.type === 'cerveza' && st.size) localStorage.setItem('cl_lastSize', st.size); } catch { }
      invalidate(); celebrate(prev);
      if (inRonda) {
        S.outing.drink_count = (S.outing.drink_count || 0) + 1; scheduleSync(true);
        toast('¡Salud! Añadida a la ronda 🍻', 'ok'); go('#/ronda');
      } else { toast('¡Salud! Apuntado 🍻', 'ok'); go('#/feed'); }
    } catch (err) { toast('Error al guardar: ' + errMsg(err), 'err'); unbusy(); }
  };
}

async function deleteCurrentDrink() {
  const id = location.hash.split('/')[2]; const d = S.drinks.get(String(id)); if (!d) return;
  if (!await confirmSheet('¿Borrar esta bebida? No se puede deshacer.')) return;
  try { await S.api.deleteDrink(d); invalidate(); toast('Borrada'); go('#/feed'); }
  catch (e) { toast(errMsg(e), 'err'); }
}

// ---------- Bloques de estadísticas ----------
function statBlock(sum) {
  return `
  <div class="bigstats">
    <div><b>${sum.total}</b><small>Total</small></div>
    <div><b>${sum.byType.cerveza}</b><small>🍺 Cervezas${sum.liters ? ` · ${fmtL(sum.liters)}` : ''}</small></div>
    <div><b>${sum.byType.copa}</b><small>🍹 Cacharros</small></div>
    <div><b>${sum.places}</b><small>📍 Sitios</small></div>
  </div>
`;
}

// ---------- Perfil ----------
async function viewProfile(username) {
  const isMe = username === S.me.username;
  setTab(isMe ? 'me' : '');
  setHeader({ back: !isMe, title: isMe ? '' : '', right: isMe ? `${S.me.is_admin ? `<a class="icon-btn" href="#/admin" aria-label="Panel de admin">${I.shield}</a>` : ''}<a class="icon-btn" href="#/ajustes" aria-label="Ajustes">${I.gear}</a>` : '' });
  view().innerHTML = loading();
  const p = isMe ? S.me : await S.api.getProfile(username);
  if (!p) { view().innerHTML = empty('🤷', 'Este perfil no existe'); return; }
  await loadWorld().catch(() => {});
  const all = (await getRows()).filter(r => r.user_id === p.id);
  let period = 'all', tab = 'diario';
  const rw = EV.rewardsOf(p.id, S.ev);

  const favs = [...all].filter(r => r.rating >= 7).sort((a, b) => b.rating - a.rating || (b.thumb_url ? 1 : 0) - (a.thumb_url ? 1 : 0) || b.drunk_at.localeCompare(a.drunk_at)).slice(0, 4);
  view().innerHTML = `
  <section class="profile ${rw?.nieve ? 'snowy' : ''}">
    ${rw?.nieve ? '<div class="snow"></div>' : ''}
    <div class="p-head">${avatarHtml(p, 84)}
      <div><h1>${esc(p.display_name)}</h1><p class="muted">@${esc(p.username)}</p>
      <div class="p-tags">${rankChip(p.id, true)}${rw?.title ? `<span class="xtitle">🎄 ${esc(rw.title)}</span>` : ''}</div>
      ${p.bio ? `<p class="bio">${esc(p.bio)}</p>` : ''}
      </div></div>
    ${vitrinaHtml(p, isMe)}
    ${palmaresHtml(p.id)}
    <div id="pPeriod">${periodChips(period)}</div>
    <div id="pStats"></div>
    ${favs.length ? `<div class="panel"><h4>${isMe ? 'Tus' : 'Sus'} favoritas</h4><div class="favs">${favs.map(r => `<a class="fav" href="#/d/${esc(r.id)}">${media(r, true)}${score(r.rating)}<span>${esc(r.name || TYPE[r.type]?.label || '')}</span></a>`).join('')}</div></div>` : ''}
    <div class="seg tabs" id="ptabs">${[['diario', 'Diario'], ['fotos', 'Fotos'], ['rondas', 'Rondas']].map(([k, l]) => `<button class="${k === tab ? 'on' : ''}" data-ptab="${k}">${l}</button>`).join('')}</div>
    <div id="pList"></div>
  </section>`;

  const paintStats = () => { $('#pStats').innerHTML = statBlock(ST.summarize(ST.since(all, periodSince(period)))); };
  const paintList = () => {
    if (tab === 'rondas') {
      $('#pList').innerHTML = loading();
      S.api.listOutings({ userId: p.id, limit: 100 }).then(os => {
        if (tab !== 'rondas' || !$('#pList')) return;
        $('#pList').innerHTML = os.length ? `<div class="feed">${os.map(outingCardHtml).join('')}</div>`
          : empty('🗺️', 'Sin rondas todavía', isMe ? 'Dale a «Empezar ronda» la próxima vez que salgáis.' : '');
      }).catch(e => { $('#pList').innerHTML = `<p class="end err">${esc(errMsg(e))}</p>`; });
      return;
    }
    const rs = ST.since(all, periodSince(period));
    if (!rs.length) { $('#pList').innerHTML = empty('🫗', 'Nada por aquí', isMe ? '¿A qué esperas para apuntar una bebida?' : 'Este periodo ha estado tranquilo.'); return; }
    if (tab === 'fotos') {
      const ph = rs.filter(r => r.thumb_url);
      $('#pList').innerHTML = ph.length ? `<div class="grid">${ph.map(r => `<a href="#/d/${esc(r.id)}">${media(r, true)}</a>`).join('')}</div>`
        : empty('📷', 'Sin fotos', 'Las bebidas con foto aparecerán aquí.');
      return;
    }
    let html = '', cur = '';
    for (const r of rs) {
      const dt = new Date(r.drunk_at); const m = monthLabel(dt);
      if (m !== cur) { html += `<h3 class="month">${m}</h3>`; cur = m; }
      html += `<a class="drow" href="#/d/${esc(r.id)}">
        <span class="dday"><b>${dt.getDate()}</b><small>${dt.toLocaleDateString('es-ES', { weekday: 'short' })}</small></span>
        <span class="dthumb">${media(r, true)}</span>
        <span class="dmain"><b>${esc(r.place || r.name || TYPE[r.type]?.label || '')}</b><small>${r.outing_id ? '🗺️ ' : ''}${dt.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}${r.note ? ' · ' + esc(r.note) : ''}</small></span>
        ${score(r.rating)}</a>`;
    }
    $('#pList').innerHTML = `<div class="diary">${html}</div>`;
  };
  paintStats(); paintList();
  view().onclick = (e) => {
    const pc = e.target.closest('[data-period]');
    if (pc) { period = pc.dataset.period; $('#pPeriod').innerHTML = periodChips(period); paintStats(); paintList(); }
    const tb = e.target.closest('[data-ptab]');
    if (tb) { tab = tb.dataset.ptab; $$('[data-ptab]').forEach(b => b.classList.toggle('on', b === tb)); paintList(); }
  };
  S.cleanup = () => { view().onclick = null; };
}

// ---------- Ranking ----------
const SORTS = [
  { id: 'total', label: 'Total', val: u => u.total, fmt: v => v },
  { id: 'cerveza', label: '🍺 Cervezas', val: u => u.byType.cerveza, fmt: v => v },
  { id: 'copa', label: '🍹 Cacharros', val: u => u.byType.copa, fmt: v => v },
  { id: 'litros', label: '🍺 Litros', val: u => u.liters, fmt: v => v ? fmtL(v) : '—' },
  { id: 'logros', label: '🏅 Logros', val: u => achOf(u.profile.id).points, fmt: v => `${v} pts` },
];
async function viewRanking() {
  setTab('ranking'); setHeader({ right: `<a class="icon-btn" href="#/pena" aria-label="La peña">${I.users}</a>` });
  view().innerHTML = loading();
  const [all, outs] = await Promise.all([getRows(), S.api.listOutings({ limit: 300 }).catch(() => []), loadWorld().catch(() => {})]);
  let period = 'week', sort = 'total';
  view().innerHTML = `<section class="ranking"><h1 class="page-h">Ranking</h1>${weekCardHtml()}${lastWeekHtml()}<div id="rPeriod"></div><div id="rBody"></div></section>`;
  const tick = setInterval(() => { const el = $('#wcd'); if (!el) return; const l = SW.timeLeft(S.weeks.current.we); el.textContent = l.txt;
    if (l.ms <= 0) { clearInterval(tick); invalidate(); route(); } }, 1000);
  const paint = () => {
    $('#rPeriod').innerHTML = periodChips(period);
    const since = periodSince(period);
    const rs = ST.since(all, since);
    const sum = ST.summarize(rs);
    const users = ST.perUser(rs, S.profiles);
    const so = SORTS.find(s => s.id === sort);
    users.sort((a, b) => so.val(b) - so.val(a) || b.total - a.total);
    const maxT = Math.max(1, ...users.map(u => u.total));
    const places = ST.topPlaces(rs, 8);
    const os = outs.filter(o => !since || new Date(o.started_at) >= since).map(o => ({ o, st: RD.outingStats(o) }));
    const totN = os.reduce((s, x) => s + x.st.n, 0), totMin = os.reduce((s, x) => s + (x.st.n ? x.st.mins : 0), 0);
    const pick = (arr, f) => arr.reduce((m, x) => (!m || f(x) > f(m)) ? x : m, null);
    const recMost = pick(os.filter(x => x.st.n), x => x.st.n);
    const recPace = pick(os.filter(x => x.st.n >= 3), x => -x.st.pace);
    const recDist = pick(os.filter(x => x.st.dist > 0), x => x.st.dist);
    const recLong = pick(os, x => x.st.mins);
    const who = (o) => esc(o.author?.display_name || profileById(o.user_id)?.display_name || '¿?');
    const rec = (x, icon, label, val) => x ? `<a href="#/r/${esc(x.o.id)}" class="rec"><small>${icon} ${label}</small><b>${val}</b><span>${who(x.o)} · ${esc(x.o.started_at ? new Date(x.o.started_at).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }) : '')}</span></a>` : '';
    $('#rBody').innerHTML = `
      <div class="tiles">
        <div class="tile"><small>Bebidas</small><b>${sum.total}</b></div>
        <div class="tile"><small>Litros de cerveza</small><b>${sum.liters ? fmtL(sum.liters) : '—'}</b></div>
      </div>
      <div class="panel">
        <h4>La tabla</h4>
        <div class="chips sm">${SORTS.map(s => `<button class="chip ${s.id === sort ? 'on' : ''}" data-sort="${s.id}">${s.label}</button>`).join('')}</div>
        <ol class="board">${users.map((u, i) => `<li>
          <span class="pos ${i < 3 && so.val(u) > 0 ? 'p' + i : ''}">${i + 1}</span>
          <a href="#/u/${esc(u.profile.username)}" class="b-who">${avatarHtml(u.profile, 32)}<span><b>${esc(u.profile.display_name)} ${rankChip(u.profile.id)}</b>
            <span class="minibar">${TYPES.filter(t => u.byType[t.id]).map(t => `<i style="width:${(u.byType[t.id] / maxT) * 100}%;background:${t.color}"></i>`).join('')}</span></span></a>
          <span class="b-val">${so.fmt(so.val(u))}</span></li>`).join('')}</ol>
      </div>
      <div class="panel"><h4>Los bares</h4>
        ${places.length ? `<ol class="list">${places.map(p => { const pl = S.places.find(x => normName(x.name) === normName(p.place)); return `<li><span class="l-e">${I.pin}</span>
          <a class="l-main" ${pl ? `href="#/s/${esc(pl.id)}"` : ''}><b>${esc(p.place)}</b><small>${p.drinks} ${p.drinks === 1 ? 'bebida' : 'bebidas'} · ${p.visits === 1 ? '1 vez' : p.visits + ' veces'}</small></a>
          ${score(Math.round(p.avg))}</li>`; }).join('')}</ol>` : `<p class="muted small">Aún no hay sitios apuntados en este periodo.</p>`}</div>
      ${os.length ? `<div class="panel"><h4>Récords de ronda</h4>
        <div class="records">
          ${rec(recMost, '🍻', 'Más bebidas en una ronda', recMost?.st.n)}
          ${rec(recPace, '⚡', 'Mejor ritmo', recPace ? RD.fmtPace(recPace.st.pace) + ' min/bebida' : '')}
          ${rec(recDist, '🚶', 'Más kilómetros', recDist ? RD.fmtKm(recDist.st.dist) : '')}
          ${rec(recLong, '⏱️', 'Ronda más larga', recLong ? RD.fmtDur(recLong.st.mins) : '')}
        </div></div>` : ''}`;
  };
  paint();
  view().onclick = (e) => {
    const pc = e.target.closest('[data-period]'); if (pc) { period = pc.dataset.period; paint(); }
    const sc = e.target.closest('[data-sort]'); if (sc) { sort = sc.dataset.sort; paint(); }
  };
  S.cleanup = () => { view().onclick = null; clearInterval(tick); };
}

// ---------- Ronda de bares (modo Strava) ----------
let syncTimer = null;
function scheduleSync(now = false) {
  if (!S.outing) return;
  clearTimeout(syncTimer);
  const run = async () => {
    const o = S.outing; if (!o) return;
    try { await S.api.updateOuting(o.id, { path: o.path, distance_m: RD.pathDistance(o.path) }); } catch { /* se reintenta en el siguiente punto */ }
  };
  if (now) return run();
  syncTimer = setTimeout(run, 30000);
}
function startTracker() {
  S.tracker?.stop();
  S.tracker = new RD.Tracker(S.outing, () => { scheduleSync(); S.onTrack?.(); });
  S.tracker.start();
  updatePill();
}
async function resumeOuting() {
  const remote = await S.api.activeOuting();
  const local = RD.loadLocal();
  if (!remote) { if (local) RD.saveLocal(null); S.outing = null; updatePill(); return; }
  if (local && String(local.id) === String(remote.id) && (local.path?.length || 0) > remote.path.length) remote.path = local.path;
  S.outing = remote; RD.saveLocal(remote); startTracker();
}
function updatePill() {
  const el = $('#rpill'); if (!el) return;
  const h = location.hash;
  if (!S.outing || h === '#/ronda' || h === '#/new' || h.startsWith('#/r/')) { el.hidden = true; return; }
  const st = RD.outingStats(S.outing);
  el.hidden = false;
  el.innerHTML = `<span class="rb-dot"></span>Ronda en curso · ${RD.fmtDur(st.mins)} · ${S.outing.drink_count || 0} 🍻`;
}
setInterval(updatePill, 20000);

// Pregunta al apuntar fuera de ronda
const NO_RONDA_KEY = 'cl_noronda_until';
async function askRonda(force = false) {
  if (!force) { try { if (Date.now() < +(localStorage.getItem(NO_RONDA_KEY) || 0)) return; } catch { } }
  const ans = await choiceSheet(`<span class="ask-e">🗺️</span><b>Estás fuera de ronda</b><br><span class="muted">¿Empezáis una ahora? Se grabará la ruta y esta bebida será la primera.</span>`,
    [{ label: 'Empezar ronda', value: 'yes', cls: 'primary' }, { label: 'Solo apuntar esto', value: 'no' }]);
  if (ans === 'yes') return startRonda();
  if (ans === 'no') { try { localStorage.setItem(NO_RONDA_KEY, String(Date.now() + 4 * 3600e3)); } catch { } }
}
async function startRonda() {
  const btn = $('[data-action="start-ronda"]'); btn?.classList.add('busy');
  let pos = null;
  try { pos = await getPosition({ timeout: 15000, maximumAge: 0 }); }
  catch (e) {
    btn?.classList.remove('busy');
    if (!await confirmSheet(`${e.message}. ¿Empezar la ronda sin mapa?`, 'Empezar igual', false)) return;
  }
  try {
    const path = pos ? [[round5(pos.lat), round5(pos.lng), Math.round(Date.now() / 1000)]] : [];
    S.outing = await S.api.startOuting({ path }); RD.saveLocal(S.outing); startTracker();
    toast('¡Ronda en marcha! Apunta cada bebida 🍻', 'ok'); route();
  } catch (e) { toast(errMsg(e), 'err'); } finally { btn?.classList.remove('busy'); }
}
async function endRonda() {
  if (!S.outing) return;
  if (!await confirmSheet('¿Terminar la ronda y ver el resumen?', 'Terminar ronda', false)) return;
  const o = S.outing;
  try { const p = await getPosition({ timeout: 6000, maximumAge: 30000 }); S.tracker?.add(p.lat, p.lng, 0, true); } catch { }
  S.tracker?.stop(); S.tracker = null;
  try {
    await S.api.updateOuting(o.id, { path: o.path, distance_m: RD.pathDistance(o.path), ended_at: new Date().toISOString() });
    S.outing = null; RD.saveLocal(null); updatePill(); invalidate();
    go('#/r/' + o.id);
  } catch (e) { toast('No se pudo cerrar la ronda: ' + errMsg(e), 'err'); startTracker(); }
}
function timelineHtml(o, drinks) {
  const start = new Date(o.started_at);
  return `<ol class="tline">${drinks.map((d, i) => {
    const t = TYPE[d.type] || TYPE.otro, since = Math.max(0, Math.round((new Date(d.drunk_at) - start) / 60000));
    return `<li><a href="#/d/${esc(d.id)}"><span class="tl-t"><b>${RD.hhmm(d.drunk_at)}</b><small>+${RD.fmtDur(since)}</small></span>
      <span class="dthumb">${media(d, true)}</span>
      <span class="dmain"><b>#${i + 1} ${t.emoji} ${esc(d.place || d.name || t.label)}</b><small>${esc(d.note || (d.place ? t.label : ''))}</small></span>${score(d.rating)}</a></li>`;
  }).join('')}</ol>`;
}
function typesPanel(st, title) {
  const parts = TYPES.filter(t => st.byType[t.id]);
  if (!parts.length) return '';
  return `<div class="panel"><h4>${title}</h4>
    <div class="typebar">${parts.map(t => `<span style="flex:${st.byType[t.id]};background:${t.color}"></span>`).join('')}</div>
    <ul class="legend">${parts.map(t => `<li><i style="background:${t.color}"></i>${t.emoji} ${t.plural} <b>${st.byType[t.id]}</b></li>`).join('')}</ul></div>`;
}
async function viewRonda() {
  setTab('');
  if (!S.outing) {
    setHeader({ back: true, title: 'Ronda de bares' });
    view().innerHTML = `<section class="rstart">
      <div class="rs-ico">${I.map}</div>
      <h1>Salir de ronda</h1>
      <p>Como Strava, pero de bares: guarda dónde empezáis, cada bebida con su foto y, al terminar, el resumen de la noche con el mapa y los minutos por bebida.</p>
      <ul class="rs-list"><li>📍 Te pedirá permiso de ubicación</li>
        <li>📱 La ruta se graba mientras tengas la app abierta y cada vez que apuntes una bebida</li>
        <li>🔒 Si bloqueas el móvil no pasa nada: la siguiente bebida marca el punto</li></ul>
      <button class="btn primary big" data-action="start-ronda">Empezar ronda</button></section>`;
    return;
  }
  setHeader({ back: true, title: 'Ronda en curso' });
  const o = S.outing;
  view().innerHTML = loading();
  let full = null; try { full = await S.api.getOuting(o.id); } catch { }
  const drinks = full?.drinks || [];
  o.drink_count = drinks.reduce((s, d) => s + (d.quantity || 1), 0);
  view().innerHTML = `<section class="rlive">
    <div class="rl-clock"><small><span class="rb-dot"></span> Ronda en curso · desde las ${RD.hhmm(o.started_at)}</small><b id="rlTime">0:00:00</b></div>
    <div class="ostats"><div><b>${o.drink_count}</b><small>bebidas</small></div><div><b id="rlPace">—</b><small>min/bebida</small></div><div><b id="rlDist">—</b><small>distancia</small></div></div>
    <div class="o-map" id="omap"><div class="loading"><span class="spinner"></span></div></div>
    <a class="btn primary big" href="#/new">${I.plus} Apuntar bebida</a>
    ${drinks.length ? `<div class="panel"><h4>Esta noche</h4>${timelineHtml(o, drinks)}</div>` : `<p class="muted small center">Aún no has apuntado nada en esta ronda.</p>`}
    <button class="btn danger-ghost big" data-action="end-ronda">Terminar ronda</button>
  </section>`;
  const paint = () => {
    const t = $('#rlTime'); if (!t) return;
    const st = RD.outingStats(o, drinks);
    t.textContent = RD.fmtClock(Math.max(0, (Date.now() - new Date(o.started_at)) / 60000));
    $('#rlPace').textContent = RD.fmtPace(st.pace);
    $('#rlDist').textContent = RD.fmtKm(RD.pathDistance(o.path));
  };
  paint();
  const iv = setInterval(paint, 1000);
  let mapObj = null;
  RD.renderMap($('#omap'), o, drinks).then(m => { mapObj = m; }).catch(e => { const el = $('#omap'); if (el) el.innerHTML = `<p class="end">${esc(e.message)}</p>`; });
  S.onTrack = () => { if (mapObj) mapObj.poly.setLatLngs(o.path.map(p => [p[0], p[1]])); };
  S.cleanup = () => { clearInterval(iv); S.onTrack = null; };
}
async function viewOuting(id) {
  setTab(''); setHeader({ back: true, title: 'Ronda de bares' });
  view().innerHTML = loading();
  if (S.outing && String(S.outing.id) === String(id)) return go('#/ronda');
  const o = await S.api.getOuting(id);
  if (!o) { view().innerHTML = empty('🤷', 'Esta ronda ya no existe'); return; }
  if (o.user_id === S.me.id) setHeader({ back: true, title: 'Ronda de bares',
    right: `<button class="icon-btn" data-action="del-ronda" data-id="${esc(o.id)}" aria-label="Borrar ronda">${I.trash}</button>` });
  const st = RD.outingStats(o, o.drinks);
  S.viewOuting = o;
  view().innerHTML = `<section class="outing">
    <div class="o-head"><a class="who" href="#/u/${esc(o.author?.username)}">${avatarHtml(o.author, 40)}<span><b>${esc(o.author?.display_name)}</b><small>${esc(fmtDateTime(o.started_at))}</small></span></a>
      <h1>${esc(RD.outingTitle(o))}</h1></div>
    <div class="o-map" id="omap"><div class="loading"><span class="spinner"></span></div></div>
    <div class="ostats big">
      <div><small>Bebidas</small><b>${st.n}</b></div>
      <div><small>Min/bebida</small><b>${RD.fmtPace(st.pace)}</b></div>
      <div><small>Duración</small><b>${RD.fmtDur(st.mins)}</b></div>
      <div><small>Distancia</small><b>${RD.fmtKm(st.dist)}</b></div>
      <div><small>Nota media</small><b>${st.avg == null ? '—' : fmtNum(st.avg)}</b></div>
      <div><small>Empezó</small><b>${RD.hhmm(st.start)}</b></div>
    </div>
    ${typesPanel(st, 'Qué se bebió')}
    ${o.drinks.length ? `<div class="panel"><h4>La noche, bebida a bebida</h4>${timelineHtml(o, o.drinks)}</div>` : ''}
    <button class="btn primary big" data-action="share-ronda">Compartir resumen</button>
  </section>`;
  RD.renderMap($('#omap'), o, o.drinks).catch(e => { const el = $('#omap'); if (el) el.innerHTML = `<p class="end">${esc(e.message)}</p>`; });
}

// ---------- La peña ----------
async function viewPeople() {
  setTab('ranking'); setHeader({ back: true, title: 'La peña' });
  view().innerHTML = loading();
  const [profiles, rows] = await Promise.all([S.api.listProfiles(), getRows(), loadWorld().catch(() => {})]);
  S.profiles = profiles;
  const users = ST.perUser(rows, profiles).sort((a, b) => (b.last || '').localeCompare(a.last || ''));
  view().innerHTML = `<section><h1 class="page-h">Héroes Locales <span class="muted">· ${profiles.length}</span></h1>
    <div class="people">${users.map(u => `<a class="person" href="#/u/${esc(u.profile.username)}">${avatarHtml(u.profile, 48)}
      <span class="pm"><b>${esc(u.profile.display_name)} ${rankChip(u.profile.id)}</b><small>${u.last ? 'Última: ' + timeAgo(u.last) : 'Aún sin estrenarse'}</small></span>
      <span class="pc"><span>🍺 ${u.byType.cerveza}</span><span>🍹 ${u.byType.copa}</span><span class="muted">Σ ${u.total}</span></span></a>`).join('')}</div></section>`;
}

// ---------- Ajustes ----------
function viewSettings() {
  setTab('me'); setHeader({ back: true, title: 'Ajustes' });
  let avatar = null;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  view().innerHTML = `
  <section class="settings">
    <form id="sform" class="dform">
      <div class="av-edit"><label class="av-pick">${avatarHtml(S.me, 96)}<input type="file" accept="image/*" id="avIn" hidden><span>Cambiar foto</span></label></div>
      <label class="field"><span class="lbl">Nombre</span><input name="display_name" maxlength="40" required value="${esc(S.me.display_name)}"></label>
      <label class="field"><span class="lbl">Bio</span><input name="bio" maxlength="160" value="${esc(S.me.bio || '')}" placeholder="Team gin tonic"></label>
      <button class="btn primary big">Guardar</button>
    </form>
    <div class="panel"><h4>📲 Instalar en el móvil</h4>
      <p class="small">${ios ? 'En Safari: botón <b>Compartir</b> → <b>Añadir a pantalla de inicio</b>.' : 'En Chrome: menú <b>⋮</b> → <b>Instalar aplicación</b> (o "Añadir a pantalla de inicio").'}
      Se abrirá a pantalla completa como una app normal.</p>
      <button class="btn ghost sm" id="installBtn" hidden>Instalar ahora</button></div>
    ${S.api.demo ? `<div class="panel"><h4>Modo demo</h4><p class="small">Los datos son de ejemplo y viven solo en este navegador.</p>
      <button class="btn ghost sm" data-action="reset-demo">Resetear datos de ejemplo</button></div>` : ''}
    <button class="btn danger-ghost big" data-action="logout">Cerrar sesión</button>
    <p class="muted small center">${esc(CONFIG.APP_NAME)} · hecho para los Héroes Locales 🍻</p>
  </section>`;
  if (window.__installPrompt) { const b = $('#installBtn'); b.hidden = false; b.onclick = async () => { window.__installPrompt.prompt(); window.__installPrompt = null; b.hidden = true; }; }
  $('#avIn').onchange = async (e) => {
    const f = e.target.files?.[0]; if (!f) return;
    try { avatar = await processAvatar(f); $('.av-pick .av').outerHTML = `<img class="av" src="${URL.createObjectURL(avatar)}" style="width:96px;height:96px">`; }
    catch { toast('No se pudo leer la imagen', 'err'); }
  };
  $('#sform').onsubmit = async (e) => {
    e.preventDefault(); const f = e.target; const b = f.querySelector('.btn'); b.disabled = true;
    try { S.me = await S.api.updateProfile({ display_name: f.display_name.value.trim(), bio: f.bio.value.trim() }, avatar);
      S.profiles = S.profiles.map(p => p.id === S.me.id ? S.me : p); renderNav(); setTab('me'); toast('Perfil guardado', 'ok'); avatar = null; }
    catch (err) { toast(errMsg(err), 'err'); } finally { b.disabled = false; }
  };
}

// ============================================================
//  SITIOS · LOGROS · VITRINA · ADMIN · EVENTO
// ============================================================
async function loadWorld(force = false) {
  if (!force && S.world && S.rows && Date.now() - S.worldAt < 60e3) return S.world;
  const [rows, outings, places, awards, settings] = await Promise.all([getRows(force),
    S.api.allOutings().catch(() => []), S.api.listPlaces().catch(() => S.places || []),
    S.api.listAwards().catch(() => []), S.api.getSettings().catch(() => ({}))]);
  S.places = places; S.settings = settings;
  S.weeks = SW.computeWeeks(rows); S.weekly = SW.weeklyStats(S.weeks);
  S.ach = LG.computeAll({ rows, outings, places, awards, settings, weekly: S.weekly });
  S.ev = EV.computeEvent(rows, S.profiles);
  S.world = { rows, outings, places, awards, settings }; S.worldAt = Date.now();
  return S.world;
}
const achOf = (uid) => S.ach?.get(uid) || LG.emptyAch();
const placeById = (id) => (S.places || []).find(p => String(p.id) === String(id));
const SHIELD = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5 4 5.5v6c0 5 3.4 8.6 8 10 4.6-1.4 8-5 8-10v-6l-8-3Z" fill="currentColor"/></svg>`;
function rankChip(uid, full = false) {
  if (!S.ach) return '';
  const a = achOf(uid), r = a.rank;
  const wm = SW.marksOf(uid, S.weeks, S.weekly).map(m => `<span class="wm" title="${esc(m.t)}">${m.e}</span>`).join('');
  return `<span class="rk rk-${r.id}${full ? ' full' : ''}" title="${esc(r.name)} · ${a.points} puntos">${SHIELD}${full ? `<b>${esc(r.name)}</b>` : ''}</span>${wm}`;
}
const allBadges = (uid) => [...LG.badgesOf(achOf(uid)), ...EV.eventBadges(uid, S.ev)];
function showcaseOf(p) {
  const all = allBadges(p.id), chosen = (p.showcase || []).map(k => all.find(b => b.key === k)).filter(Boolean);
  const rest = all.filter(b => !chosen.includes(b)).sort((a, b) => b.score - a.score || a.at - b.at);
  return [...chosen, ...rest].slice(0, 5);
}
const starsTxt = (n, max = 4) => `<span class="stars">${'★'.repeat(n)}<i>${'★'.repeat(Math.max(0, max - n))}</i></span>`;
function badgeHtml(b) {
  const sub = b.stars ? starsTxt(b.stars, b.tier === 'legend' ? 5 : 4) : esc(b.sub || '');
  return `<span class="bdg t-${b.tier}"><span class="bdg-e">${b.e}</span><b>${esc(b.name)}</b><small>${sub}</small>${b.sub && b.stars ? `<small class="bdg-x">${esc(b.sub)}</small>` : ''}</span>`;
}
function vitrinaHtml(p, isMe) {
  const sc = showcaseOf(p);
  const slots = Array.from({ length: 5 }, (_, i) => sc[i] ? badgeHtml(sc[i]) : `<span class="bdg empty"><span class="bdg-e">＋</span></span>`).join('');
  return `<div class="vitrina">${isMe ? `<button class="vit-edit" data-action="edit-vitrina" aria-label="Editar vitrina">${I.edit}</button>` : ''}
    <a class="vit" href="#/logros/${esc(p.username)}">${slots}</a>
</div>`;
}
const fmtDay = (t) => new Date(t).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
function peerStats(test) {
  const have = S.profiles.map(p => ({ p, t: test(achOf(p.id)) })).filter(x => x.t);
  have.sort((a, b) => a.t - b.t);
  return { n: have.length, of: S.profiles.length, first: have[0] };
}
function rankCardHtml(uid) {
  const a = achOf(uid), r = a.rank, nx = LG.nextRank(a.points);
  const pct = nx ? ((a.points - r.min) / (nx.min - r.min)) * 100 : 100;
  return `<div class="rcard rk-${r.id}"><div class="rc-sh">${SHIELD}</div>
    <div class="rc-m"><b>${esc(r.name)}</b><div class="rc-bar"><i style="width:${pct}%"></i></div>
      <small>${a.points} pts${nx ? ` · ${nx.min - a.points} para ${esc(nx.name)}` : ''}</small></div>
    <button class="rc-info" data-action="rank-info" aria-label="Cómo funcionan los rangos">?</button></div>`;
}
function rankInfo() {
  const s = sheet(`<h3>Rangos</h3>
    <p class="small muted">Estrella de reto = 1 pt · Legendario = 5 pts · Individual = 1 pt</p>
    <ol class="rank-list">${LG.RANKS.map((r, i) => `<li><span class="rk rk-${r.id}">${SHIELD}</span><b>${esc(r.name)}</b><small>${r.min}${LG.RANKS[i + 1] ? `–${LG.RANKS[i + 1].min - 1}` : '+'} pts</small></li>`).join('')}
      <li><span class="rk rk-secret">${SHIELD}</span><b>???</b><small>secreto</small></li></ol>
    <div class="sheet-btns"><button class="btn ghost" data-r="x">Vale</button></div>`);
  s.el.addEventListener('click', e => { if (e.target.closest('[data-r]')) s.close(); });
}

// ---------- Pantalla de Logros (menú inferior) ----------
const pctTo = (v, from, to) => Math.max(0, Math.min(100, ((v - from) / (to - from)) * 100));
function retoProgress(r, x) {
  const next = r.levels[x.stars], prevL = x.stars ? r.levels[x.stars - 1] : 0;
  return { next, pct: next ? pctTo(x.value, prevL, next) : 100 };
}
const logroHref = (code, p) => `#/logro/${code}${p && p.id !== S.me.id ? '/' + encodeURIComponent(p.username) : ''}`;
async function viewLogros(username) {
  const isMe = !username || username === S.me.username;
  setTab(isMe ? 'logros' : ''); setHeader({ back: !isMe, title: isMe ? '' : 'Logros' });
  view().innerHTML = loading();
  await loadWorld().catch(() => {});
  const p = isMe ? S.me : (S.profiles.find(x => x.username === username) || await S.api.getProfile(username));
  if (!p) { view().innerHTML = empty('🤷', 'Este perfil no existe'); return; }
  const a = achOf(p.id);
  const legends = LG.LEGENDS.map(l => { const t = a.legends[l.key];
    return `<a class="emb ${t ? 'got' : ''}" href="${logroHref('l-' + l.key, p)}"><span class="emb-c"><span>${l.e}</span>${t ? '' : '<i>🔒</i>'}</span><b>${esc(l.name)}</b></a>`; }).join('');
  const retos = LG.RETOS.map(r => { const x = a.retos[r.key], pr = retoProgress(r, x);
    return `<a class="rrow ${x.stars === 4 ? 'done' : ''}" href="${logroHref('r-' + r.key, p)}"><span class="rr-e">${r.e}</span>
      <span class="rr-m"><b>${esc(r.name)}</b><small>${esc(LG.HOW[r.key] || r.desc)}</small>
        <span class="rr-lv">${r.levels.map((l, i) => `<span class="${x.dates[i] ? 'on' : ''}"><i>${(x.dates[i] ? '★' : '☆').repeat(i + 1)}</i>${esc(LG.fmtValue(r, l))}</span>`).join('')}</span>
        ${pr.next ? `<span class="rr-bar"><i style="width:${pr.pct}%"></i></span><small class="rr-v">${esc(LG.fmtValue(r, x.value))} / ${esc(LG.fmtValue(r, pr.next))}</small>` : ''}</span></a>`; }).join('');
  const singles = LG.SINGLES.map(x => `<a class="ltile single ${a.singles[x.key] ? 'got' : ''}" href="${logroHref('s-' + x.key, p)}"><span class="lt-e">${x.e}</span><b>${esc(x.name)}</b></a>`).join('');
  const evb = EV.eventBadges(p.id, S.ev);
  view().innerHTML = `<section class="logros-pg">
    ${isMe ? '<h1 class="page-h">Logros</h1>' : `<a class="who lg-who" href="#/u/${esc(p.username)}">${avatarHtml(p, 36)}<span><b>${esc(p.display_name)}</b></span></a>`}
    ${rankCardHtml(p.id)}
    <h3 class="sec-h">Legendarios</h3><div class="embs">${legends}</div>
    <h3 class="sec-h">Retos</h3><div class="rrows">${retos}</div>
    <h3 class="sec-h">Individuales</h3><div class="lgrid">${singles}</div>
    ${evb.length ? `<h3 class="sec-h">Eventos</h3><a class="vit" href="#/navidad">${evb.map(b => badgeHtml(b)).join('')}</a>` : ''}
  </section>`;
}
async function viewLogro(code, username) {
  setTab(''); setHeader({ back: true, title: '' });
  view().innerHTML = loading();
  await loadWorld().catch(() => {});
  const p = !username ? S.me : (S.profiles.find(x => x.username === username) || await S.api.getProfile(username));
  const [kind, key] = code.split('-');
  const def = (kind === 'r' ? LG.RETOS : kind === 'l' ? LG.LEGENDS : LG.SINGLES).find(x => x.key === key);
  if (!p || !def) { view().innerHTML = empty('🤷', 'Este logro no existe'); return; }
  const a = achOf(p.id), isMe = p.id === S.me.id;
  const peers = S.profiles.map(q => ({ q, a: achOf(q.id) }));
  let top = '', body = '', got;
  if (kind === 'r') {
    const x = a.retos[key], pr = retoProgress(def, x); got = x.stars;
    top = `${starsTxt(x.stars)}
      <div class="lprog"><b>${esc(LG.fmtValue(def, x.value))}</b>${pr.next ? `<span>/ ${esc(LG.fmtValue(def, pr.next))}</span>` : ''}</div>
      <div class="rc-bar big"><i style="width:${pr.pct}%"></i></div>
      ${x.extra ? `<small class="muted">${esc(x.extra)}</small>` : ''}
      <div class="lv-row">${def.levels.map((l, i) => `<span class="lv ${x.dates[i] ? 'on' : ''}"><b>${'★'.repeat(i + 1)}</b>${esc(LG.fmtValue(def, l))}</span>`).join('')}</div>`;
    const rows = peers.map(y => ({ ...y, v: y.a.retos[key].value, s: y.a.retos[key].stars })).filter(y => y.v).sort((m, n) => n.v - m.v);
    body = rows.length ? `<div class="panel"><h4>La peña</h4><ol class="board">${rows.map((y, i) => `<li class="${y.q.id === p.id ? 'me' : ''}">
      <span class="pos">${i + 1}</span><a href="#/u/${esc(y.q.username)}" class="b-who">${avatarHtml(y.q, 28)}<span><b>${esc(y.q.display_name)}</b></span></a>
      <span class="b-val">${starsTxt(y.s)} ${esc(LG.fmtValue(def, y.v))}</span></li>`).join('')}</ol></div>` : '';
  } else {
    const get = (y) => (kind === 'l' ? y.legends : y.singles)[key];
    got = get(a);
    top = `${kind === 'l' ? starsTxt(got ? 5 : 0, 5) : ''}<p class="lh-s">${got ? `✔ ${fmtDay(got)}` : 'Pendiente'}</p>`;
    const have = peers.filter(y => get(y.a)).sort((m, n) => get(m.a) - get(n.a));
    body = have.length ? `<div class="panel"><h4>Lo tienen <span class="muted">· ${have.length}/${S.profiles.length}</span></h4>
      <div class="holders">${have.map(y => `<a href="#/u/${esc(y.q.username)}" title="${esc(y.q.display_name)}">${avatarHtml(y.q, 36)}</a>`).join('')}</div></div>` : '';
    if (key === 'escorpion') { const ep = S.settings.escorpion_place_id != null ? placeById(S.settings.escorpion_place_id) : null;
      if (ep) body += `<a class="btn ghost" href="#/s/${esc(ep.id)}">📍 Ver el Escorpión</a>`; }
    if (key === 'santificado' && S.me.is_admin) body += `<a class="btn ghost" href="#/admin">😇 Darlo desde el Panel</a>`;
  }
  view().innerHTML = `<section class="logro">
    <div class="lhero ${kind === 'l' ? 'legend' : ''} ${got ? 'got' : ''}">
      <span class="lh-e">${def.e}</span><h1>${esc(def.name)}</h1>
      <p class="how">${esc(LG.HOW[key] || def.desc)}</p>
      ${top}
      ${!isMe ? `<small class="muted lh-who">${avatarHtml(p, 18)} ${esc(p.display_name)}</small>` : ''}</div>
    ${body}
  </section>`;
}
function editVitrina() {
  const all = allBadges(S.me.id).sort((a, b) => b.score - a.score);
  if (!all.length) return toast('Aún no tienes insignias. ¡A por el Bautizo! 🍼');
  let sel = (S.me.showcase || []).filter(k => all.some(b => b.key === k));
  const s = sheet(`<h3>Tu vitrina <small class="muted">(elige hasta 5)</small></h3><div class="vit pick" id="vpick"></div>
    <div class="sheet-btns"><button class="btn ghost" data-v="auto">Automática</button><button class="btn primary" data-v="save">Guardar</button></div>`);
  const paint = () => { s.el.querySelector('#vpick').innerHTML = all.map(b => `<span class="pickw ${sel.includes(b.key) ? 'on' : ''}" data-k="${esc(b.key)}">${badgeHtml(b)}${sel.includes(b.key) ? `<i>${sel.indexOf(b.key) + 1}</i>` : ''}</span>`).join(''); };
  paint();
  s.el.addEventListener('click', async e => {
    const w = e.target.closest('[data-k]');
    if (w) { e.stopPropagation(); const k = w.dataset.k; sel = sel.includes(k) ? sel.filter(x => x !== k) : sel.length < 5 ? [...sel, k] : sel; paint(); return; }
    const v = e.target.closest('[data-v]'); if (!v) return;
    try { S.me = await S.api.updateProfile({ showcase: v.dataset.v === 'auto' ? [] : sel });
      S.profiles = S.profiles.map(p => p.id === S.me.id ? S.me : p); s.close(); toast('Vitrina guardada', 'ok'); route(); }
    catch (err) { toast(errMsg(err), 'err'); }
  });
}
// Avisos de logros nuevos tras apuntar
async function celebrate(prev) {
  try {
    await loadWorld(true); const now = achOf(S.me.id); if (!prev) return;
    const msgs = [];
    for (const r of LG.RETOS) if (now.retos[r.key].stars > prev.retos[r.key].stars) msgs.push(`${r.e} ${r.name} ${'★'.repeat(now.retos[r.key].stars)}`);
    for (const l of LG.LEGENDS) if (now.legends[l.key] && !prev.legends[l.key]) msgs.push(`${l.e} ¡LEGENDARIO! ${l.name}`);
    for (const x of LG.SINGLES) if (now.singles[x.key] && !prev.singles[x.key]) msgs.push(`${x.e} ${x.name}`);
    if (now.rank.id !== prev.rank.id) msgs.push(`🛡️ ¡Subes a ${now.rank.name}!`);
    msgs.forEach((m, i) => setTimeout(() => toast('🏅 Logro: ' + m, 'ok'), 1200 + i * 2800));
  } catch { }
}

// ---------- Sitios ----------
function pickPlaceSheet(title, origin, excludeId) {
  return new Promise(res => {
    const list = (S.places || []).filter(p => String(p.id) !== String(excludeId)).map(p => ({ p, d: origin?.lat != null && p.lat != null ? distance(origin, p) : Infinity }))
      .sort((a, b) => a.d - b.d || a.p.name.localeCompare(b.p.name));
    const s = sheet(`<h3>${esc(title)}</h3><input id="pq" placeholder="Buscar sitio…" autocomplete="off"><div class="plist" id="pl"></div>`);
    const paint = (q = '') => { const n = normName(q);
      s.el.querySelector('#pl').innerHTML = list.filter(x => !n || [x.p.name, ...(x.p.aliases || [])].some(a => normName(a).includes(n))).slice(0, 40)
        .map(x => `<button class="prow" data-id="${esc(x.p.id)}">${I.pin}<b>${esc(x.p.name)}</b><small>${x.d < Infinity ? fmtDist(x.d) : ''}</small></button>`).join('') || `<p class="muted small">Nada encontrado</p>`; };
    paint();
    let done = false;
    s.el.querySelector('#pq').oninput = (e) => paint(e.target.value);
    s.el.addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) { done = true; s.close(); res(placeById(b.dataset.id)); } });
    const obs = new MutationObserver(() => { if (!document.body.contains(s.el)) { obs.disconnect(); if (!done) res(null); } });
    obs.observe(document.body, { childList: true });
  });
}
function choiceSheet(msg, options) {
  return new Promise(res => {
    const s = sheet(`<p class="sheet-msg">${msg}</p><div class="sheet-col">${options.map((o, i) => `<button class="btn ${o.cls || 'ghost'}" data-c="${i}">${esc(o.label)}</button>`).join('')}</div>`);
    let done = false;
    s.el.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) { done = true; s.close(); res(options[+b.dataset.c].value); } });
    const obs = new MutationObserver(() => { if (!document.body.contains(s.el)) { obs.disconnect(); if (!done) res(null); } });
    obs.observe(document.body, { childList: true });
  });
}
async function adminMerge(a, b) {
  const keep = await choiceSheet(`Unificar <b>${esc(a.name)}</b> y <b>${esc(b.name)}</b>. ¿Qué nombre se queda?`,
    [{ label: a.name, value: a, cls: 'primary' }, { label: b.name, value: b, cls: 'primary' }, { label: 'Cancelar', value: null }]);
  if (!keep) return false;
  const other = keep === a ? b : a;
  await S.api.mergePlaces(keep.id, [other.id]); invalidate(); toast(`Unificado en «${keep.name}»`, 'ok'); return keep;
}
async function viewPlace(id) {
  setTab(''); setHeader({ back: true, title: 'Sitio' });
  view().innerHTML = loading();
  const { rows } = await loadWorld();
  const p = placeById(id);
  if (!p) { view().innerHTML = empty('🤷', 'Este sitio ya no existe', 'Puede que el admin lo haya unificado con otro.'); return; }
  const ds = rows.filter(r => String(r.place_id) === String(p.id));
  const byU = new Map(); for (const d of ds) byU.set(d.user_id, (byU.get(d.user_id) || 0) + (d.quantity || 1));
  const top = [...byU.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const first = [...ds].sort((a, b) => a.drunk_at.localeCompare(b.drunk_at))[0];
  const avg = ds.length ? ds.reduce((s, d) => s + d.rating, 0) / ds.length : null;
  const admin = S.me.is_admin;
  view().innerHTML = `<section class="place">
    <div class="pl-h"><span class="pl-i">${I.pin}</span><div><h1>${esc(p.name)}</h1>
      ${p.aliases?.length ? `<p class="muted small">También: ${p.aliases.map(esc).join(' · ')}</p>` : ''}</div></div>
    <div class="tiles"><div class="tile"><small>Bebidas aquí</small><b>${ds.reduce((s, d) => s + (d.quantity || 1), 0)}</b></div>
      <div class="tile"><small>Nota media</small><b>${avg == null ? '—' : fmtNum(avg)}</b></div></div>
    ${first ? `<p class="muted small center">🔭 Lo estrenó <b>${esc(profileById(first.user_id)?.display_name || '¿?')}</b> el ${fmtDay(first.drunk_at)}</p>` : ''}
    ${top.length ? `<div class="panel"><h4>Los socios</h4><ol class="list">${top.map(([u, n], i) => { const pr = profileById(u);
      return `<li><span class="l-e">${i === 0 ? '🏠' : i + 1}</span><a class="l-main who" href="#/u/${esc(pr?.username)}">${avatarHtml(pr, 28)}<span><b>${esc(pr?.display_name || '¿?')}</b></span></a><b>${n}</b></li>`; }).join('')}</ol></div>` : ''}
    ${ds.some(d => d.thumb_url) ? `<div class="grid">${ds.filter(d => d.thumb_url).slice(0, 12).map(r => `<a href="#/d/${esc(r.id)}">${media(r, true)}</a>`).join('')}</div>` : ''}
    <div class="pl-btns">
      ${p.lat != null ? `<a class="btn ghost" href="https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}" target="_blank" rel="noopener">Ver en el mapa ↗</a>` : ''}
      <button class="btn ghost" data-action="report-dup" data-id="${esc(p.id)}">Esto está repetido</button>
      ${admin ? `<button class="btn ghost" data-action="rename-place" data-id="${esc(p.id)}">✏️ Renombrar</button>
        <button class="btn ghost" data-action="merge-place" data-id="${esc(p.id)}">🔗 Unificar con…</button>` : ''}
    </div></section>`;
}

// ---------- Panel de admin ----------
async function viewAdmin() {
  setTab('me'); setHeader({ back: true, title: 'Panel de admin' });
  if (!S.me.is_admin) { view().innerHTML = empty('🔒', 'Solo para el admin'); return; }
  view().innerHTML = loading();
  const { rows, places, awards, settings } = await loadWorld(true);
  const reports = await S.api.listReports().catch(() => []);
  const cnt = new Map(); for (const r of rows) if (r.place_id != null) cnt.set(String(r.place_id), (cnt.get(String(r.place_id)) || 0) + 1);
  const n = (p) => cnt.get(String(p.id)) || 0;
  const groups = duplicateGroups(places, settings.dup_dismissed || []);
  const esP = settings.escorpion_place_id != null ? placeById(settings.escorpion_place_id) : null;
  const evSt = S.ev;
  view().innerHTML = `<section class="admin">
    <div class="panel"><h4>📣 Avisos de la peña <span class="muted">· ${reports.length}</span></h4>
      ${reports.length ? reports.map(r => { const a = placeById(r.place_id), b = placeById(r.target_id); if (!a || !b) return '';
        return `<div class="arow"><p><b>${esc(profileById(r.user_id)?.display_name || 'Alguien')}</b> dice que <b>${esc(a.name)}</b> (${n(a)}) es lo mismo que <b>${esc(b.name)}</b> (${n(b)})</p>
          <div class="abtns"><button class="btn primary sm" data-action="rep-ok" data-id="${esc(r.id)}">Unificar</button><button class="btn ghost sm" data-action="rep-no" data-id="${esc(r.id)}">No son el mismo</button></div></div>`; }).join('')
        : `<p class="muted small">Nadie ha avisado de nada.</p>`}</div>
    <div class="panel"><h4>🔍 Posibles duplicados <span class="muted">· ${groups.length}</span></h4>
      ${groups.length ? groups.map((g, gi) => `<div class="arow dup" data-g="${gi}"><p class="small muted">¿Son el mismo sitio? Marca el nombre que se queda:</p>
        ${[...g].sort((a, b) => n(b) - n(a)).map((p, i) => `<label class="dopt"><input type="radio" name="g${gi}" value="${esc(p.id)}" ${i === 0 ? 'checked' : ''}><b>${esc(p.name)}</b><small>${n(p)} bebidas</small><a href="#/s/${esc(p.id)}" class="small">ver</a></label>`).join('')}
        <div class="abtns"><button class="btn primary sm" data-action="dup-merge" data-g="${gi}">Unificar</button><button class="btn ghost sm" data-action="dup-skip" data-g="${gi}">No son el mismo</button></div></div>`).join('')
        : `<p class="muted small">No veo duplicados. ¡Todo limpio! ✨</p>`}</div>
    <div class="panel"><h4>📍 Todos los sitios <span class="muted">· ${places.length}</span></h4>
      <input id="aq" placeholder="Buscar…" autocomplete="off"><div class="plist" id="apl"></div></div>
    <div class="panel"><h4>🦂 Sitio del Escorpión</h4>
      <p class="small">${esP ? `Fijado en <b>${esc(esP.name)}</b>.` : 'Sin fijar: de momento cuenta cualquier cerveza en un sitio cuyo nombre lleve «Escorpión». Fíjalo para que cuente también aunque lo apunten con otro nombre.'}</p>
      <button class="btn ghost sm" data-action="set-escorpion">${esP ? 'Cambiar sitio' : 'Elegir sitio'}</button></div>
    <div class="panel"><h4>😇 Santificado</h4><p class="small muted">Dáselo a quien se haya bebido una birra con el Santos.</p>
      <ol class="list">${S.profiles.map(p => { const has = awards.some(a => a.user_id === p.id && a.key === 'santificado');
        return `<li><a class="l-main who" href="#/u/${esc(p.username)}">${avatarHtml(p, 28)}<span><b>${esc(p.display_name)}</b></span></a>
          <button class="btn sm ${has ? 'primary' : 'ghost'}" data-action="toggle-santo" data-u="${esc(p.id)}" data-on="${has ? 0 : 1}">${has ? '😇 Lo tiene' : 'Dar'}</button></li>`; }).join('')}</ol></div>
    <div class="panel"><h4>🎄 ${esc(EV.NAVIDAD.name)}</h4>
      <p class="small">${evSt.status === 'soon' ? `Empieza en ${EV.countdown(EV.NAVIDAD.start)}` : evSt.status === 'live' ? `En marcha · ${evSt.total} bebidas · nivel ${evSt.level}` : `Terminado · ${evSt.total} bebidas · nivel ${evSt.level}`}</p>
      <label class="field"><span class="lbl">Premio en la vida real <small class="muted">(opcional, lo ve toda la peña)</small></span>
        <textarea id="prize" rows="2" maxlength="200" placeholder="Ej.: el último del ranking paga la primera ronda de Reyes">${esc(settings[EV.NAVIDAD.id + '_premio'] || '')}</textarea></label>
      <button class="btn ghost sm" data-action="save-prize">Guardar premio</button></div>
  </section>`;
  const paintAll = (q = '') => { const nq = normName(q);
    $('#apl').innerHTML = [...places].filter(p => !nq || [p.name, ...(p.aliases || [])].some(a => normName(a).includes(nq))).sort((a, b) => n(b) - n(a)).slice(0, 60)
      .map(p => `<a class="prow" href="#/s/${esc(p.id)}">${I.pin}<b>${esc(p.name)}</b><small>${n(p)}</small></a>`).join(''); };
  paintAll(); $('#aq').oninput = (e) => paintAll(e.target.value);
  view().onclick = async (e) => {
    const b = e.target.closest('[data-action]'); if (!b) return;
    const act = b.dataset.action;
    try {
      if (act === 'dup-merge' || act === 'dup-skip') {
        const g = groups[+b.dataset.g];
        if (act === 'dup-merge') { const keep = $(`input[name="g${b.dataset.g}"]:checked`).value;
          await S.api.mergePlaces(Number.isNaN(+keep) ? keep : +keep, g.filter(p => String(p.id) !== keep).map(p => p.id)); toast('Unificado', 'ok'); }
        else { const keys = []; for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) keys.push(pairKey(g[i].id, g[j].id));
          await S.api.setSetting('dup_dismissed', [...new Set([...(settings.dup_dismissed || []), ...keys])]); }
        invalidate(); viewAdmin();
      } else if (act === 'rep-ok') {
        const r = reports.find(x => String(x.id) === b.dataset.id); const a = placeById(r.place_id), t = placeById(r.target_id);
        if (await adminMerge(a, t)) { await S.api.resolveReport(r.id, 'done').catch(() => {}); viewAdmin(); }
      } else if (act === 'rep-no') { await S.api.resolveReport(b.dataset.id, 'rejected'); viewAdmin(); }
      else if (act === 'set-escorpion') { const p = await pickPlaceSheet('¿Dónde está el Escorpión?', ESC_POS); if (p) { await S.api.setSetting('escorpion_place_id', p.id); invalidate(); toast('Escorpión fijado 🦂', 'ok'); viewAdmin(); } }
      else if (act === 'toggle-santo') { await S.api.setAward(b.dataset.u, 'santificado', b.dataset.on === '1'); invalidate(); toast(b.dataset.on === '1' ? '😇 Santificado concedido' : 'Quitado', 'ok'); viewAdmin(); }
      else if (act === 'save-prize') { await S.api.setSetting(EV.NAVIDAD.id + '_premio', $('#prize').value.trim()); invalidate(); toast('Premio guardado', 'ok'); }
    } catch (err) { toast(errMsg(err), 'err'); }
  };
  S.cleanup = () => { view().onclick = null; };
}
const ESC_POS = { lat: LG.ESCORPION.lat, lng: LG.ESCORPION.lng };

// ---------- Evento de Navidad ----------
function eventBanner() { return ''; }
function quickBar() {
  const st = S.ev; let ev = '';
  if (st && !(st.status === 'done' && new Date() >= st.ev.reyes)) {
    const max = st.ev.levels[st.ev.levels.length - 1];
    const sub = st.status === 'soon' ? EV.countdown(st.ev.start) : st.status === 'live' ? `${st.total}/${max}` : `Nivel ${st.level}`;
    ev = `<a class="qpill ev" href="#/navidad"><span>🎄</span><b>Navidad</b><small>${sub}</small></a>`;
  }
  const r = S.outing ? `<a class="qpill live" href="#/ronda"><span class="rb-dot"></span><b>En ronda</b><small>${RD.fmtDur(RD.outingStats(S.outing).mins)}</small></a>` : '';
  let wk = '';
  if (S.weeks) {
    const cur = S.weeks.current, me = cur.board.findIndex(b => b.uid === S.me.id), left = SW.timeLeft(cur.we);
    const isMon = new Date().getDay() === 1, king = S.weeks.last?.board[0];
    wk = isMon && king ? `<a class="qpill" href="#/ranking"><span>👑</span><b>${esc(profileById(king.uid)?.display_name || '¿?')}</b><small>ganó</small></a>`
      : `<a class="qpill ${left.hot ? 'hot' : ''}" href="#/ranking"><span>${left.hot ? '🔥' : '🏁'}</span><b>Semana</b><small>${me >= 0 ? (me + 1) + '.º' : '—'}</small></a>`;
  }
  return r || ev || wk ? `<div class="qbar">${r}${wk}${ev}</div>` : '';
}
async function viewNavidad() {
  setTab(''); setHeader({ back: true, title: '' });
  view().innerHTML = loading();
  const { settings } = await loadWorld();
  const st = S.ev, ev = st.ev, max = ev.levels[ev.levels.length - 1];
  const prize = settings[ev.id + '_premio'];
  view().innerHTML = `<section class="navidad">
    <div class="nv-hero"><div class="snow"></div><span class="nv-e">🎄</span><h1>${esc(ev.name)}</h1>
      <p>24 dic – 1 ene · ${st.status === 'soon' ? `empieza en <b>${EV.countdown(ev.start)}</b>` : st.status === 'live' ? `quedan <b>${EV.countdown(ev.end)}</b>` : '<b>terminado</b>'}</p></div>
    <div class="nv-total"><b>${st.total}</b><small>${st.next ? `de ${st.next} para el nivel ${st.level + 1}` : '¡nivel máximo!'}</small></div>
    <div class="nv-bar"><div class="evbar big"><i style="width:${Math.min(100, (st.total / max) * 100)}%"></i></div>
      <div class="balls">${ev.levels.map((l, i) => `<span class="ball b${i + 1} ${st.level > i ? 'on' : ''}"><b>${l}</b></span>`).join('')}</div></div>
    <div class="panel"><h4>Recompensas</h4><ol class="rewards">${EV.REWARDS.map((r, i) => `<li class="${st.level > i ? 'got' : ''}"><span class="ball b${i + 1} ${st.level > i ? 'on' : ''}"><b>${ev.levels[i]}</b></span><span>${esc(r)}</span></li>`).join('')}</ol>
      <div class="pod-row">${EV.PODIUM.map(p => `<span>${p.e}<b>${p.title}</b></span>`).join('')}</div></div>
    ${prize ? `<div class="panel prize"><h4>🎁 Premio</h4><p>${esc(prize)}</p></div>` : ''}
    ${st.board.length ? `<div class="panel"><h4>Aportaciones</h4>
      <ol class="board">${st.board.map((b, i) => `<li class="${b.uid === S.me.id ? 'me' : ''}"><span class="pos">${i < 3 ? EV.PODIUM[i].e : i + 1}</span>
        <a href="#/u/${esc(b.profile.username)}" class="b-who">${avatarHtml(b.profile, 30)}<span><b>${esc(b.profile.display_name)}</b></span></a>
        <span class="b-val">${b.n}</span></li>`).join('')}</ol></div>` : ''}
    ${st.recent.length ? `<div class="grid nv-grid">${st.recent.map(r => `<a href="#/d/${esc(r.id)}">${media(r, true)}</a>`).join('')}</div>` : ''}
    <p class="nv-rules">Cuenta todo menos «Otro», con foto y 10 min entre bebidas. Mínimo ${ev.minAport} para llevarte las recompensas.</p>
    ${st.status === 'done' ? `<button class="btn primary big" data-action="share-event">Compartir resumen</button>` : ''}
  </section>`;
}

// ---------- Semana en el Ranking ----------
function weekCardHtml() {
  const W = S.weeks; if (!W) return '';
  const cur = W.current, top = cur.board.slice(0, 3), left = SW.timeLeft(cur.we);
  const pod = (b, n) => { const p = b && profileById(b.uid);
    return `<div class="wp p${n}">${p ? `<a href="#/u/${esc(p.username)}">${avatarHtml(p, n === 1 ? 64 : 48)}</a><b>${esc(p.display_name)}</b><small>${b.n}</small>` : `<span class="wp-empty"></span><b>—</b><small>&nbsp;</small>`}<i>${['', '👑', '🥈', '🥉'][n]}</i></div>`; };
  const me = cur.board.findIndex(b => b.uid === S.me.id), mine = cur.board[me];
  let meTxt = 'Solo cuentan las bebidas con foto 📸';
  if (me === 0) meTxt = 'Vas 1.º 👑 ¡Aguanta!';
  else if (me > 0 && me < 3) meTxt = `Vas ${me + 1}.º · a ${cur.board[0].n - mine.n + 1} del 1.º`;
  else if (me >= 3) meTxt = `Vas ${me + 1}.º · a ${cur.board[2].n - mine.n + 1} del podio`;
  return `<div class="wcard ${left.hot ? 'hot' : ''}">
    <div class="wc-h"><span><b>Esta semana</b><small>${SW.fmtWeek(cur.ws)}</small></span>
      <span class="wc-cd"><small>${left.hot ? 'Últimas horas 🔥' : 'Quedan'}</small><b id="wcd">${left.txt}</b></span></div>
    <div class="wpod">${pod(top[1], 2)}${pod(top[0], 1)}${pod(top[2], 3)}</div>
    <p class="wc-me">${meTxt}</p></div>`;
}
function lastWeekHtml() {
  const L = S.weeks?.last; if (!L || !L.board.length) return '';
  return `<div class="wlast"><span class="wl-t">Semana pasada</span>
    ${L.board.slice(0, 3).map((b, i) => `<a href="#/u/${esc(profileById(b.uid)?.username || '')}">${['👑', '🥈', '🥉'][i]} ${esc(profileById(b.uid)?.display_name || '¿?')}</a>`).join('')}
    <button class="wl-share" data-action="share-week" aria-label="Compartir el podio">${I.share || '↗'}</button></div>`;
}
function palmaresHtml(uid) {
  const x = S.weekly?.get(uid); if (!x || !(x.gold + x.silver + x.bronze)) return '';
  return `<div class="palmares"><span>🥇 ${x.gold}</span><span>🥈 ${x.silver}</span><span>🥉 ${x.bronze}</span><span>🔥 mejor racha ${x.best}</span></div>`;
}

// ============================================================
//  Router y eventos globales
// ============================================================
const routes = [
  [/^#\/feed$/, () => viewFeed()],
  [/^#\/new$/, () => viewForm()],
  [/^#\/edit\/([\w-]+)$/, m => viewForm(m[1])],
  [/^#\/d\/([\w-]+)$/, m => viewDrink(m[1])],
  [/^#\/ranking$/, () => viewRanking()],
  [/^#\/pena$/, () => viewPeople()],
  [/^#\/u\/([\w.]+)$/, m => viewProfile(decodeURIComponent(m[1]))],
  [/^#\/ajustes$/, () => viewSettings()],
  [/^#\/ronda$/, () => viewRonda()],
  [/^#\/r\/([\w-]+)$/, m => viewOuting(m[1])],
  [/^#\/s\/([\w-]+)$/, m => viewPlace(m[1])],
  [/^#\/admin$/, () => viewAdmin()],
  [/^#\/navidad$/, () => viewNavidad()],
  [/^#\/logros(?:\/([\w.]+))?$/, m => viewLogros(m[1] && decodeURIComponent(m[1]))],
  [/^#\/logro\/([rls]-[a-z]+)(?:\/([\w.]+))?$/, m => viewLogro(m[1], m[2] && decodeURIComponent(m[2]))],
];
async function route() {
  if (!S.me || !$('#view')) return;
  S.cleanup?.(); S.cleanup = null;
  $$('.sheet-wrap').forEach(e => e.remove());
  const h = location.hash || '#/feed';
  updatePill();
  const r = routes.find(([re]) => re.test(h));
  window.scrollTo(0, 0);
  if (!r) return go('#/feed');
  try { await r[1](h.match(r[0])); }
  catch (e) {
    console.error(e);
    view().innerHTML = empty('😵', 'Algo ha fallado', esc(errMsg(e)), `<button class="btn ghost" data-action="retry">Reintentar</button>`);
  }
}
window.addEventListener('hashchange', route);

let lastTap = 0;
document.addEventListener('click', async (e) => {
  const a = e.target.closest('[data-action]');
  // Doble toque en la foto = brindis
  const dbl = e.target.closest('[data-dbl]');
  if (dbl && !a) {
    const now = Date.now();
    if (now - lastTap < 320) { e.preventDefault(); lastTap = 0;
      const d = S.drinks.get(dbl.dataset.dbl); if (d && !d.like_ids.includes(S.me.id)) toggleLike(dbl.dataset.dbl);
      dbl.classList.remove('burst'); void dbl.offsetWidth; dbl.classList.add('burst'); return; }
    lastTap = now; e.preventDefault();
    const href = dbl.getAttribute('href');
    setTimeout(() => { if (lastTap === now) location.hash = href; }, 330);
    return;
  }
  if (!a) return;
  const act = a.dataset.action;
  if (act === 'back') { history.length > 1 ? history.back() : go('#/feed'); }
  else if (act === 'like') { e.preventDefault(); toggleLike(a.dataset.id); }
  else if (act === 'refresh') { invalidate(); route(); }
  else if (act === 'retry') route();
  else if (act === 'del-drink') deleteCurrentDrink();
  else if (act === 'logout') { if (await confirmSheet('¿Cerrar sesión?', 'Cerrar sesión')) { await S.api.signOut(); S.me = null; location.hash = ''; viewAuth(); } }
  else if (act === 'go-ronda') go('#/ronda');
  else if (act === 'start-ronda') startRonda();
  else if (act === 'ask-ronda') askRonda(true);
  else if (act === 'end-ronda') endRonda();
  else if (act === 'share-ronda') {
    const o = S.viewOuting; if (!o) return;
    a.disabled = true;
    try { const r = await RD.shareCard(o, o.drinks, o.author, CONFIG.APP_NAME); if (r === 'downloaded') toast('Imagen guardada 📸', 'ok'); }
    catch (err) { toast('No se pudo crear la imagen: ' + errMsg(err), 'err'); } finally { a.disabled = false; }
  }
  else if (act === 'del-ronda') {
    if (!await confirmSheet('¿Borrar esta ronda? Las bebidas se quedan, solo se borra la ruta.')) return;
    try { await S.api.deleteOuting(a.dataset.id); invalidate(); toast('Ronda borrada'); go('#/feed'); } catch (err) { toast(errMsg(err), 'err'); }
  }
  else if (act === 'rank-info') rankInfo();
  else if (act === 'share-week') {
    try { const r = await SW.shareWeekCard(S.weeks.last, profileById, CONFIG.APP_NAME); if (r === 'downloaded') toast('Imagen guardada 📸', 'ok'); }
    catch (err) { if (err?.name !== 'AbortError') toast('No se pudo crear la imagen: ' + errMsg(err), 'err'); }
  }
  else if (act === 'edit-vitrina') { e.stopPropagation(); editVitrina(); }
  else if (act === 'share-event') {
    a.disabled = true;
    try { const r = await EV.shareEventCard(S.ev, CONFIG.APP_NAME); if (r === 'downloaded') toast('Imagen guardada 📸', 'ok'); }
    catch (err) { toast('No se pudo crear la imagen: ' + errMsg(err), 'err'); } finally { a.disabled = false; }
  }
  else if (act === 'report-dup' || act === 'merge-place') {
    const p = placeById(a.dataset.id); if (!p) return;
    const t = await pickPlaceSheet(act === 'report-dup' ? `¿Con qué sitio está repetido «${p.name}»?` : `Unificar «${p.name}» con…`, p, p.id);
    if (!t) return;
    try {
      if (act === 'merge-place' || S.me.is_admin) { const keep = await adminMerge(p, t); if (keep) go('#/s/' + keep.id); }
      else { await S.api.reportDuplicate(p.id, t.id); toast('Aviso enviado al admin 👍', 'ok'); }
    } catch (err) { toast(errMsg(err), 'err'); }
  }
  else if (act === 'rename-place') {
    const p = placeById(a.dataset.id); if (!p) return;
    const s = sheet(`<form id="rnf"><h3>Renombrar sitio</h3><label class="field"><input name="n" maxlength="80" required value="${esc(p.name)}"></label>
      <p class="small muted">El nombre antiguo se guarda como alias. Cambia en todas las bebidas.</p><div class="sheet-btns"><button class="btn primary">Guardar</button></div></form>`);
    s.el.querySelector('#rnf').onsubmit = async (ev2) => { ev2.preventDefault();
      try { await S.api.renamePlace(p.id, ev2.target.n.value.trim()); s.close(); invalidate(); toast('Renombrado', 'ok'); route(); } catch (err) { toast(errMsg(err), 'err'); } };
  }
  else if (act === 'reset-demo') { if (await confirmSheet('¿Borrar todo y volver a los datos de ejemplo?', 'Resetear')) { S.api.reset(); location.hash = ''; location.reload(); } }
});

document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Date.now() - S.rowsAt > 120e3) invalidate(); });
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); window.__installPrompt = e; });

function showSetPassword() {
  const s = sheet(`<form id="npw"><h3>Nueva contraseña</h3>
    <label class="field"><input type="password" name="p" minlength="6" required placeholder="Mínimo 6 caracteres" autocomplete="new-password"></label>
    <div class="sheet-btns"><button class="btn primary">Guardar</button></div></form>`);
  s.el.querySelector('#npw').onsubmit = async (e) => {
    e.preventDefault();
    try { await S.api.setPassword(e.target.p.value); s.close(); toast('Contraseña cambiada', 'ok'); } catch (err) { toast(errMsg(err), 'err'); }
  };
}

// ---------- Arranque ----------
async function boot() {
  document.title = CONFIG.APP_NAME;
  const demo = !CONFIG.SUPABASE_URL || !CONFIG.SUPABASE_ANON_KEY || new URLSearchParams(location.search).has('demo');
  try {
    if (demo) { const { createDemoApi } = await import('./api-demo.js'); S.api = createDemoApi(); }
    else { const { createSupabaseApi } = await import('./api-supabase.js'); S.api = await createSupabaseApi(); }
  } catch (e) {
    $('#app').innerHTML = `<div class="empty"><div class="empty-e">📡</div><h3>Sin conexión</h3><p>No se pudo cargar la app. Comprueba tu conexión y recarga.</p><button class="btn primary" onclick="location.reload()">Recargar</button></div>`;
    return;
  }
  S.api.onPasswordRecovery(() => setTimeout(showSetPassword, 300));
  setAvatarDeco((id) => S.ev && id ? EV.decoOf(id, S.ev) : '');
  S.me = await S.api.currentUser().catch(() => null);
  if (!S.me) return viewAuth();
  await enter();
}
boot();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
