// Evento de Navidad: reto común de la peña + ranking de aportaciones

export const NAVIDAD = {
  id: 'navidad2026', name: 'Navidad 2026', emoji: '🎄',
  start: new Date('2026-12-24T00:00:00+01:00'), end: new Date('2027-01-02T00:00:00+01:00'),
  reyes: new Date('2027-01-07T00:00:00+01:00'),
  levels: [50, 100, 150, 200, 250], minAport: 3,
};
export const TIERS = ['', 'Bronce', 'Plata', 'Oro', 'Platino', 'Hielo'];
export const REWARDS = [
  'Insignia 🎄 Navidad 2026 en bronce',
  'Insignia en plata + gorro de Papá Noel en el avatar hasta Reyes',
  'Insignia en oro + nieve cayendo en tu perfil hasta Reyes',
  'Insignia en platino + título «Espíritu navideño»',
  'Insignia de hielo animada + título «Leyenda de la Navidad»',
];
export const PODIUM = [
  { n: 1, e: '🥇', title: 'Papá Noel', deco: 'Corona dorada en el avatar' },
  { n: 2, e: '🥈', title: 'Rudolph', deco: 'Nariz roja en el avatar' },
  { n: 3, e: '🥉', title: 'Elfo', deco: 'Orejas de elfo en el avatar' },
];

const ts = (iso) => new Date(iso).getTime();
// Cuenta: todo menos «Otro», con foto y con 10 min o más entre dos bebidas de la misma persona
export function computeEvent(rows, profiles, ev = NAVIDAD, now = new Date()) {
  const s = ev.start.getTime(), e = ev.end.getTime();
  const valid = rows.filter(d => d.type !== 'otro' && d.thumb_url && ts(d.drunk_at) >= s && ts(d.drunk_at) < e
    && (!d.created_at || (ts(d.created_at) >= s - 3600e3 && ts(d.created_at) < e + 12 * 3600e3)))
    .sort((a, b) => ts(a.drunk_at) - ts(b.drunk_at));
  const last = new Map(), per = new Map(), counted = [];
  for (const d of valid) {
    const t = ts(d.drunk_at);
    if (t - (last.get(d.user_id) ?? -Infinity) < 10 * 60e3) continue;
    last.set(d.user_id, t); counted.push(d);
    const x = per.get(d.user_id) || { n: 0, at: 0 }; x.n++; x.at = t; per.set(d.user_id, x);
  }
  const total = counted.length;
  const level = ev.levels.filter(l => total >= l).length;
  const board = [...per.entries()].map(([uid, x]) => ({ uid, n: x.n, at: x.at, profile: profiles.find(p => p.id === uid) }))
    .filter(x => x.profile).sort((a, b) => b.n - a.n || a.at - b.at);
  const status = now < ev.start ? 'soon' : now < ev.end ? 'live' : 'done';
  return { ev, total, level, next: ev.levels[level] ?? null, board, status, recent: counted.slice(-9).reverse(), counted };
}
// Recompensas de una persona según cómo va el evento
export function rewardsOf(uid, st, now = new Date()) {
  if (!st || st.status === 'soon') return null;
  const i = st.board.findIndex(b => b.uid === uid);
  const me = st.board[i];
  if (!me || me.n < st.ev.minAport) return me ? { n: me.n, tier: 0 } : null;
  const beforeReyes = now < st.ev.reyes;
  const podium = st.status === 'done' && i < 3 ? i + 1 : 0;
  return { n: me.n, tier: st.level, gorro: st.level >= 2 && beforeReyes, nieve: st.level >= 3 && beforeReyes,
    title: st.level >= 5 ? 'Leyenda de la Navidad' : st.level >= 4 ? 'Espíritu navideño' : null, podium };
}
export function eventBadges(uid, st) {
  const r = rewardsOf(uid, st); if (!r || !r.tier) return [];
  const out = [{ key: 'e:' + st.ev.id, e: st.ev.emoji, name: st.ev.name, tier: 'ev' + r.tier, sub: TIERS[r.tier], at: st.ev.end.getTime(), score: 20 + r.tier * 4 }];
  if (r.podium) { const p = PODIUM[r.podium - 1];
    out.push({ key: 'e:' + st.ev.id + ':podio', e: p.e, name: `${p.title} · ${st.ev.name}`, tier: 'pod' + r.podium, sub: `${r.n} bebidas`, at: st.ev.end.getTime(), score: 60 - r.podium }); }
  return out;
}
// Decoración del avatar (clases CSS)
export function decoOf(uid, st) {
  const r = rewardsOf(uid, st); if (!r || !r.tier) return '';
  if (r.podium) return ['', 'deco-crown', 'deco-nose', 'deco-elf'][r.podium];
  return r.gorro ? 'deco-gorro' : '';
}

export function countdown(to, now = new Date()) {
  const ms = to - now; if (ms <= 0) return '';
  const d = Math.floor(ms / 864e5), h = Math.floor(ms / 3600e3) % 24, m = Math.floor(ms / 60e3) % 60;
  return d ? `${d} d ${h} h` : h ? `${h} h ${m} min` : `${m} min`;
}

// Imagen para compartir el resumen final en el grupo
export async function shareEventCard(st, appName) {
  const W = 1080, Hh = 1350, c = document.createElement('canvas'); c.width = W; c.height = Hh;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, Hh); g.addColorStop(0, '#0c2a1f'); g.addColorStop(1, '#0E1013');
  x.fillStyle = g; x.fillRect(0, 0, W, Hh);
  x.fillStyle = 'rgba(255,255,255,.7)';
  for (let i = 0; i < 90; i++) { x.beginPath(); x.arc((i * 397) % W, (i * 233) % Hh, (i % 3) + 1.5, 0, 7); x.fill(); }
  x.textAlign = 'center'; x.fillStyle = '#fff';
  x.font = '700 46px system-ui, sans-serif'; x.fillText(appName, W / 2, 120);
  x.font = '800 92px system-ui, sans-serif'; x.fillText(`🎄 ${st.ev.name}`, W / 2, 250);
  x.font = '900 230px system-ui, sans-serif'; x.fillStyle = '#FFB000'; x.fillText(String(st.total), W / 2, 500);
  x.font = '600 44px system-ui, sans-serif'; x.fillStyle = '#cfd5dc'; x.fillText('bebidas entre toda la peña', W / 2, 570);
  const cols = ['#4a5560', '#CD7F32', '#C0C0C0', '#FFD24A', '#B9F2FF', '#9FE7FF'];
  st.ev.levels.forEach((l, i) => {
    const cx = 220 + i * 160, on = st.level > i;
    x.beginPath(); x.arc(cx, 700, 58, 0, 7); x.fillStyle = on ? cols[i + 1] : '#2A3039'; x.fill();
    x.fillStyle = on ? '#111' : '#8A96A3'; x.font = '800 40px system-ui, sans-serif'; x.fillText(String(l), cx, 714);
  });
  x.fillStyle = '#fff'; x.font = '700 50px system-ui, sans-serif';
  x.fillText(st.level ? `Nivel ${st.level} · ${TIERS[st.level]}` : 'Sin nivel… ¡el año que viene!', W / 2, 840);
  st.board.slice(0, 3).forEach((b, i) => {
    x.font = '700 54px system-ui, sans-serif'; x.fillStyle = '#fff';
    x.fillText(`${PODIUM[i].e} ${b.profile.display_name} · ${b.n}`, W / 2, 980 + i * 90);
  });
  x.font = '500 34px system-ui, sans-serif'; x.fillStyle = '#8A96A3'; x.fillText('Héroes Locales 🍻', W / 2, Hh - 60);
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  const file = new File([blob], 'navidad-cacharros.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: st.ev.name }); return 'shared'; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); return 'downloaded';
}
