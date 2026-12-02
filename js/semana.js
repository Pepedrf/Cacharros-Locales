// Competición semanal (lunes 00:00 → domingo 23:59): podio, rey de la semana, rachas y palmarés
import { weekStartOf } from './util.js';

const ts = (iso) => new Date(iso).getTime();
const nextWeek = (ws) => { const d = new Date(ws); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7).getTime(); };
// Cuenta: bebidas con foto, todo menos «Otro»
export const counts = (d) => !!d.thumb_url && d.type !== 'otro';

function board(list) {
  const per = new Map();
  for (const d of list) { const x = per.get(d.user_id) || { uid: d.user_id, n: 0, at: 0 }; x.n += 1; x.at = Math.max(x.at, d.t); per.set(d.user_id, x); }
  return [...per.values()].sort((a, b) => b.n - a.n || a.at - b.at);
}

// Todas las semanas desde la primera bebida: las cerradas (past) y la actual (current)
export function computeWeeks(rows, now = Date.now()) {
  const cur = weekStartOf(now).getTime();
  const valid = rows.filter(counts).map(d => ({ user_id: d.user_id, t: ts(d.drunk_at) })).sort((a, b) => a.t - b.t);
  const byW = new Map();
  for (const d of valid) { const ws = weekStartOf(d.t).getTime(); if (!byW.has(ws)) byW.set(ws, []); byW.get(ws).push(d); }
  const past = [];
  if (valid.length) for (let ws = weekStartOf(valid[0].t).getTime(); ws < cur; ws = nextWeek(ws))
    past.push({ ws, we: nextWeek(ws), board: board(byW.get(ws) || []) });
  return { past, last: past[past.length - 1] || null, current: { ws: cur, we: nextWeek(cur), board: board(byW.get(cur) || []) } };
}

// Por persona: medallas, racha actual y mejor racha de podio, y series para los retos
export function weeklyStats(weeks) {
  const S = new Map();
  const get = (uid) => { if (!S.has(uid)) S.set(uid, { gold: 0, silver: 0, bronze: 0, streak: 0, best: 0, wins: [], pods: [] }); return S.get(uid); };
  for (const w of weeks.past) {
    const top = w.board.slice(0, 3).map(b => b.uid);
    top.forEach((uid, i) => { const x = get(uid); x[['gold', 'silver', 'bronze'][i]]++; if (i === 0) x.wins.push([w.we, x.gold]); });
    for (const [uid, x] of S) {
      if (top.includes(uid)) { x.streak++; if (x.streak > x.best) { x.best = x.streak; x.pods.push([w.we, x.best]); } }
      else x.streak = 0;
    }
  }
  return S;
}

// Marcas que se ven junto al nombre durante la semana siguiente
export function marksOf(uid, weeks, stats) {
  const out = [];
  const pos = weeks?.last ? weeks.last.board.slice(0, 3).findIndex(b => b.uid === uid) : -1;
  if (pos === 0) out.push({ e: '👑', t: 'Rey de la semana pasada' });
  else if (pos === 1) out.push({ e: '🥈', t: '2.º la semana pasada' });
  else if (pos === 2) out.push({ e: '🥉', t: '3.º la semana pasada' });
  const st = stats?.get(uid)?.streak || 0;
  if (st >= 2) out.push({ e: `🔥${st}`, t: `${st} semanas seguidas en el podio` });
  return out;
}

export function timeLeft(until, now = Date.now()) {
  const ms = Math.max(0, until - now), s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60, sec = s % 60;
  const p = (n) => String(n).padStart(2, '0');
  return { ms, txt: d ? `${d} d ${h} h ${m} min` : `${p(h)}:${p(m)}:${p(sec)}`, hot: ms < 3 * 3600e3 };
}
export const fmtWeek = (ws) => {
  const a = new Date(ws), b = new Date(nextWeek(ws) - 864e5);
  const f = (d, m) => d.toLocaleDateString('es-ES', m ? { day: 'numeric', month: 'short' } : { day: 'numeric' });
  return a.getMonth() === b.getMonth() ? `${f(a)}–${f(b, true)}` : `${f(a, true)} – ${f(b, true)}`;
};

// Imagen del podio de la semana para el grupo
export async function shareWeekCard(week, profileById, appName) {
  const W = 1080, H = 1080, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2a2108'); g.addColorStop(1, '#0E1013');
  x.fillStyle = g; x.fillRect(0, 0, W, H); x.textAlign = 'center';
  x.fillStyle = '#cfd5dc'; x.font = '600 40px system-ui, sans-serif'; x.fillText(appName, W / 2, 100);
  x.fillStyle = '#fff'; x.font = '800 72px system-ui, sans-serif'; x.fillText(`Semana ${fmtWeek(week.ws)}`, W / 2, 200);
  const top = week.board.slice(0, 3);
  const slots = [[W / 2, 470, 1, '👑', '#FFD24A'], [W / 2 - 330, 560, 2, '🥈', '#D6DDE4'], [W / 2 + 330, 600, 3, '🥉', '#CD7F32']];
  slots.forEach(([cx, cy, n, e, col]) => {
    const b = top[n - 1]; if (!b) return;
    x.font = `${n === 1 ? 150 : 110}px system-ui`; x.fillText(e, cx, cy - (n === 1 ? 120 : 90));
    x.fillStyle = col; x.font = `800 ${n === 1 ? 64 : 50}px system-ui, sans-serif`; x.fillText(profileById(b.uid)?.display_name || '¿?', cx, cy + 40);
    x.fillStyle = '#cfd5dc'; x.font = `600 ${n === 1 ? 46 : 38}px system-ui, sans-serif`; x.fillText(`${b.n} bebidas`, cx, cy + 100);
  });
  x.fillStyle = '#8A96A3'; x.font = '500 34px system-ui, sans-serif'; x.fillText('Héroes Locales 🍻', W / 2, H - 60);
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  const file = new File([blob], 'semana-cacharros.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: 'Podio de la semana' }); return 'shared'; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); return 'downloaded';
}
