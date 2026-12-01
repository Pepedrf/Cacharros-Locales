// Logros: retos con estrellas, legendarios, individuales, puntos y rangos
import { normName } from './util.js';

const MIN = 60e3, H = 3600e3;
// Calle Maestro José Navarro (Las Torres de Cotillas): solo para ordenar la lista al fijar el sitio en el Panel
export const ESCORPION = { lat: 38.02987, lng: -1.24567 };

const hhmm = (v) => `${Math.floor(v)}:${String(Math.round((v % 1) * 60)).padStart(2, '0')}`;
const km = (v) => `${(Math.floor(v * 10) / 10).toString().replace('.', ',')} km`;
const hrs = (v) => `${(Math.floor(v * 10) / 10).toString().replace('.', ',')} h`;

// ---------- Catálogo ----------
export const RETOS = [
  { key: 'barril', e: '🍺', name: 'Barril sin fondo', desc: 'Cervezas en una misma ronda', levels: [5, 10, 15, 20], rule: 'Solo cuentan las que llevan foto y con 10 min o más entre una y otra.' },
  { key: 'refrigerios', e: '🍹', name: 'Refrigerios', desc: 'Cacharros en una misma ronda', levels: [5, 7, 10, 12], rule: 'Solo cuentan los que llevan foto y con 10 min o más entre uno y otro.' },
  { key: 'socio', e: '🏠', name: 'Socio de honor', desc: 'Bebidas en el mismo bar', levels: [10, 25, 50, 100] },
  { key: 'turista', e: '🧭', name: 'Turista', desc: 'Sitios distintos', levels: [10, 25, 50, 100] },
  { key: 'erasmus', e: '✈️', name: 'Erasmus', desc: 'Países distintos donde has bebido (España incluida)', levels: [2, 3, 4, 5] },
  { key: 'coleccionista', e: '🎨', name: 'Coleccionista', desc: 'Tipos distintos de bebida en una ronda', levels: [2, 3, 4, 5], rule: 'Cerveza, cacharro, vino, cóctel y chupito.' },
  { key: 'maratoniano', e: '🚶', name: 'Maratoniano', desc: 'Kilómetros andados en una ronda', levels: [2, 5, 7, 10], fmt: km, rule: 'La ronda necesita al menos 3 bebidas.' },
  { key: 'cierra', e: '🌅', name: 'Cierra bares', desc: 'Apuntar algo después de las…', levels: [5, 6, 7, 8], fmt: hhmm, rule: 'En una ronda empezada la noche anterior y que no sea de tipo «Otro».' },
  { key: 'rondero', e: '🗺️', name: 'Rondero', desc: 'Rondas de bares terminadas', levels: [5, 15, 30, 50] },
  { key: 'saltabares', e: '🦘', name: 'Saltabares', desc: 'Sitios distintos en una ronda', levels: [3, 5, 7, 10] },
  { key: 'aguante', e: '⏱️', name: 'Aguante', desc: 'Horas que dura una ronda', levels: [3, 5, 7, 10], fmt: hrs, rule: 'La ronda necesita al menos 3 bebidas.' },
  { key: 'cacharrero', e: '🧊', name: 'Cacharrero', desc: 'Cacharros en total', levels: [25, 100, 250, 500] },
  { key: 'cervecero', e: '🍻', name: 'Cervecero', desc: 'Cervezas en total', levels: [50, 200, 500, 1000] },
  { key: 'explorador', e: '🔭', name: 'Explorador', desc: 'Bares estrenados: el primero de la peña en apuntar ahí', levels: [1, 5, 10, 25] },
  { key: 'constante', e: '📅', name: 'Constante', desc: 'Fines de semana seguidos bebiendo', levels: [2, 4, 8, 12] },
  { key: 'critico', e: '✍️', name: 'Crítico', desc: 'Reseñas escritas', levels: [5, 25, 50, 100] },
];
export const LEGENDS = [
  { key: 'escorpion', e: '🦂', name: 'Escorpión', desc: 'Beberte una cerveza en el Escorpión' },
  { key: 'santificado', e: '😇', name: 'Santificado', desc: 'Beberte una birra con el Santos', admin: true },
];
export const SINGLES = [
  { key: 'bautizo', e: '🍼', name: 'Bautizo', desc: 'Tu primera bebida en la app' },
  { key: 'campanadas', e: '🔔', name: 'Campanadas', desc: 'Apuntar algo el 1 de enero' },
  { key: 'triplete', e: '🎯', name: 'Triplete', desc: 'Beber viernes, sábado y domingo del mismo fin de semana' },
];
// Explicación larga de cada logro (pantalla de detalle)
export const HOW = {
 "barril": "Sal de ronda (botón «Empezar ronda» en Inicio) y apunta cada cerveza. Cuenta tu mejor ronda: las cervezas que apuntaste en una misma ronda. Cada una tiene que llevar foto y entre una y otra deben pasar al menos 10 minutos; si apuntas dos seguidas, solo cuenta una.",
 "refrigerios": "Sal de ronda y apunta cada cacharro. Cuenta tu mejor ronda: los cacharros que apuntaste en una misma ronda. Cada uno tiene que llevar foto y entre uno y otro deben pasar al menos 10 minutos.",
 "socio": "Cuenta las bebidas que llevas en tu bar más visitado, sumando todas las que hayas apuntado allí desde siempre. El nombre del bar aparece en el logro.",
 "turista": "Cada sitio distinto en el que apuntes algo suma uno, para siempre. Bares, terrazas o la casa de un amigo cuentan igual.",
 "erasmus": "Cuenta los países en los que has apuntado alguna bebida, España incluida. La primera estrella llega la primera vez que bebes fuera.",
 "coleccionista": "En una misma ronda, apunta tipos de bebida distintos: cerveza, cacharro, vino, cóctel y chupito. Cuenta tu ronda más variada. El tipo «Otro» no suma.",
 "maratoniano": "Los kilómetros que marca el GPS durante una ronda, de bar en bar. Cuenta tu ronda más larga, que tiene que tener al menos 3 bebidas.",
 "cierra": "La hora más tardía a la que has apuntado algo dentro de una ronda empezada la noche anterior. Si a las 6:20 sigues apuntando, ya tienes dos estrellas. El tipo «Otro» no vale.",
 "rondero": "Cuántas rondas de bares has terminado con al menos una bebida apuntada.",
 "saltabares": "En una misma ronda, cuántos sitios distintos has pisado. Cuenta tu mejor ronda.",
 "aguante": "Lo que dura una ronda, desde que la empiezas hasta que la terminas. Cuenta la más larga, que tiene que tener al menos 3 bebidas.",
 "cacharrero": "Todos los cacharros que has apuntado desde que usas la app.",
 "cervecero": "Todas las cervezas que has apuntado desde que usas la app.",
 "explorador": "Suma cada vez que eres el primero de la peña en apuntar algo en un sitio donde nadie había apuntado antes.",
 "constante": "Fines de semana seguidos en los que has apuntado algo (viernes, sábado o domingo; la madrugada cuenta para la noche anterior). Cuenta tu mejor racha.",
 "critico": "Bebidas a las que les has escrito una reseña al apuntarlas.",
 "escorpion": "Apunta una cerveza en el Escorpión (calle Maestro José Navarro, Las Torres de Cotillas).",
 "santificado": "Bébete una birra con el Santos, leyenda viva del pueblo. Como el Santos no usa la app, este logro lo concede el admin.",
 "bautizo": "Se consigue al apuntar tu primera bebida en la app.",
 "campanadas": "Apunta cualquier cosa el 1 de enero, a cualquier hora.",
 "triplete": "Apunta algo el viernes, el sábado y el domingo del mismo fin de semana. La madrugada cuenta para la noche anterior."
};
export const MAX_POINTS = RETOS.length * 4 + LEGENDS.length * 5 + SINGLES.length;
export const RANKS = [
  { id: 'abstemio', name: 'Abstemio', min: 0, metal: 'Bronce' },
  { id: 'moderado', name: 'Moderado', min: 15, metal: 'Plata' },
  { id: 'bebedor', name: 'Bebedor', min: 35, metal: 'Oro' },
  { id: 'alcoholico', name: 'Alcohólico', min: 55, metal: 'Platino' },
];
export const MAESTRO = { id: 'maestro', name: 'MAESTRO', min: MAX_POINTS, metal: 'Arcoíris' };
export function rankOf(points) {
  if (points >= MAX_POINTS) return MAESTRO;
  return [...RANKS].reverse().find(r => points >= r.min);
}
export const nextRank = (points) => RANKS.find(r => r.min > points) || null;

// ---------- Utilidades ----------
const ts = (iso) => new Date(iso).getTime();
function spacedCount(ds) {
  let n = 0, last = -Infinity;
  for (const t of ds.map(d => ts(d.drunk_at)).sort((a, b) => a - b)) if (t - last >= 10 * MIN) { n++; last = t; }
  return n;
}
// Serie [tiempo, valor] → mejor valor acumulado (monótono)
function running(events) {
  events.sort((a, b) => a[0] - b[0]);
  let best = 0; const out = [];
  for (const [t, v, extra] of events) if (v > best) { best = v; out.push([t, v, extra]); }
  return out;
}
// Noche: lo que se bebe antes de las 6:00 cuenta para el día anterior
const nightDay = (t) => { const d = new Date(t - 6 * H); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
const dayNum = (d) => Math.round(d.getTime() / 864e5);

export const placeKey = (d) => d.place_id != null ? 'p' + d.place_id : d.place ? 'n' + normName(d.place) : null;

// ---------- Cálculo ----------
// data: { rows (todas las bebidas), outings (terminadas), places, awards, settings }
export function computeAll({ rows, outings = [], places = [], awards = [], settings = {} }) {
  const placeById = new Map(places.map(p => [String(p.id), p]));
  const escPlace = settings.escorpion_place_id != null ? String(settings.escorpion_place_id) : null;
  const asc = [...rows].sort((a, b) => a.drunk_at.localeCompare(b.drunk_at));
  // Quién estrenó cada sitio
  const firstAt = new Map();
  for (const d of asc) { const k = placeKey(d); if (k && !firstAt.has(k)) firstAt.set(k, d.id); }
  const byUser = new Map(), outByUser = new Map(), drinksByOuting = new Map();
  for (const d of asc) {
    if (!byUser.has(d.user_id)) byUser.set(d.user_id, []); byUser.get(d.user_id).push(d);
    if (d.outing_id != null) { const k = String(d.outing_id); if (!drinksByOuting.has(k)) drinksByOuting.set(k, []); drinksByOuting.get(k).push(d); }
  }
  for (const o of outings) { if (!outByUser.has(o.user_id)) outByUser.set(o.user_id, []); outByUser.get(o.user_id).push(o); }
  const result = new Map();
  const uids = new Set([...byUser.keys(), ...outByUser.keys(), ...awards.map(a => a.user_id)]);
  for (const uid of uids) {
    const ds = byUser.get(uid) || [];
    const os = (outByUser.get(uid) || []).map(o => ({ ...o, ds: drinksByOuting.get(String(o.id)) || [] }))
      .filter(o => o.ds.length).sort((a, b) => ts(a.started_at) - ts(b.started_at));
    const oEnd = (o) => ts(o.ended_at || o.ds[o.ds.length - 1].drunk_at);
    const S = {};
    const perOuting = (f, min = 1) => running(os.filter(o => o.ds.length >= min).map(o => [oEnd(o), f(o), o.id]));
    S.barril = perOuting(o => spacedCount(o.ds.filter(d => d.type === 'cerveza' && d.thumb_url)));
    S.refrigerios = perOuting(o => spacedCount(o.ds.filter(d => d.type === 'copa' && d.thumb_url)));
    S.coleccionista = perOuting(o => new Set(o.ds.filter(d => d.type !== 'otro').map(d => d.type)).size);
    S.maratoniano = perOuting(o => (o.distance_m || 0) / 1000, 3);
    S.saltabares = perOuting(o => new Set(o.ds.map(placeKey).filter(Boolean)).size);
    S.aguante = perOuting(o => (ts(o.ended_at) - ts(o.started_at)) / H, 3);
    S.rondero = os.map((o, i) => [oEnd(o), i + 1]).sort((a, b) => a[0] - b[0]).map((x, i) => [x[0], i + 1]);
    { const c = new Map(), seen = new Set(), ctry = new Set(); let best = 0, bestK = null, beer = 0, copa = 0, notes = 0, expl = 0;
      const socio = [], tur = [], era = [], cerv = [], cach = [], crit = [], exp = [];
      for (const d of ds) {
        const t = ts(d.drunk_at), k = placeKey(d), q = d.quantity || 1;
        if (k) { c.set(k, (c.get(k) || 0) + q); if (c.get(k) > best) { best = c.get(k); bestK = k; socio.push([t, best, bestK]); }
          if (!seen.has(k)) { seen.add(k); tur.push([t, seen.size]); }
          if (firstAt.get(k) === d.id) exp.push([t, ++expl]); }
        const country = d.place_id != null ? placeById.get(String(d.place_id))?.country : null;
        if (country && !ctry.has(country)) { ctry.add(country); era.push([t, ctry.size]); }
        if (d.type === 'cerveza') cerv.push([t, beer += q]);
        if (d.type === 'copa') cach.push([t, copa += q]);
        if (d.note && d.note.trim()) crit.push([t, ++notes]);
      }
      Object.assign(S, { socio, turista: tur, erasmus: era, cervecero: cerv, cacharrero: cach, critico: crit, explorador: exp });
    }
    // Cierra bares
    { const startOf = new Map(os.map(o => [String(o.id), ts(o.started_at)])); const ev = [];
      for (const d of ds) {
        if (d.type === 'otro' || d.outing_id == null || !startOf.has(String(d.outing_id))) continue;
        const t = ts(d.drunk_at), dt = new Date(t), h = dt.getHours() + dt.getMinutes() / 60;
        if (h < 5 || h >= 12) continue;
        const five = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate(), 5).getTime();
        const st = startOf.get(String(d.outing_id));
        if (st < five && st > five - 17 * H) ev.push([t, h]);
      }
      S.cierra = running(ev);
    }
    // Constante: fines de semana seguidos (vie, sáb o dom)
    { const weeks = new Map();
      for (const d of ds) { const nd = nightDay(ts(d.drunk_at)), dow = nd.getDay();
        if (![5, 6, 0].includes(dow)) continue;
        const wk = Math.round((dayNum(nd) - (dow + 2) % 7) / 7);
        if (!weeks.has(wk)) weeks.set(wk, ts(d.drunk_at)); }
      const ev = []; let streak = 0, prev = null;
      for (const wk of [...weeks.keys()].sort((a, b) => a - b)) { streak = prev === wk - 1 ? streak + 1 : 1; prev = wk; ev.push([weeks.get(wk), streak]); }
      S.constante = running(ev);
    }
    const retos = {}; let points = 0;
    for (const r of RETOS) {
      const ser = S[r.key] || [];
      const last = ser[ser.length - 1];
      const value = last ? last[1] : 0;
      const dates = r.levels.map(l => { const x = ser.find(e => e[1] >= l); return x ? x[0] : null; });
      const stars = dates.filter(Boolean).length;
      let extra = null;
      if (r.key === 'socio' && last?.[2]) { const k = last[2]; extra = k[0] === 'p' ? placeById.get(k.slice(1))?.name : ds.find(d => placeKey(d) === k)?.place; }
      retos[r.key] = { value, stars, dates, extra };
      points += stars;
    }
    // Legendarios
    const legends = {};
    const esc = ds.find(d => d.type === 'cerveza' && (
      (escPlace && String(d.place_id) === escPlace) ||
      normName(d.place).includes('escorpion')));
    legends.escorpion = esc ? ts(esc.drunk_at) : null;
    const aw = awards.find(a => a.user_id === uid && a.key === 'santificado');
    legends.santificado = aw ? ts(aw.granted_at) : null;
    for (const k in legends) if (legends[k]) points += 5;
    // Individuales
    const singles = {};
    singles.bautizo = ds[0] ? ts(ds[0].drunk_at) : null;
    const nye = ds.find(d => { const x = new Date(d.drunk_at); return x.getMonth() === 0 && x.getDate() === 1; });
    singles.campanadas = nye ? ts(nye.drunk_at) : null;
    { const wk = new Map(); singles.triplete = null;
      for (const d of ds) { const nd = nightDay(ts(d.drunk_at)), dow = nd.getDay(); if (![5, 6, 0].includes(dow)) continue;
        const w = Math.round((dayNum(nd) - (dow + 2) % 7) / 7); if (!wk.has(w)) wk.set(w, new Set()); wk.get(w).add(dow);
        if (wk.get(w).size === 3) { singles.triplete = ts(d.drunk_at); break; } }
    }
    for (const k in singles) if (singles[k]) points += 1;
    result.set(uid, { retos, legends, singles, points, rank: rankOf(points) });
  }
  return result;
}
export const emptyAch = () => ({ retos: Object.fromEntries(RETOS.map(r => [r.key, { value: 0, stars: 0, dates: r.levels.map(() => null), extra: null }])),
  legends: { escorpion: null, santificado: null }, singles: { bautizo: null, campanadas: null, triplete: null }, points: 0, rank: RANKS[0] });

// ---------- Insignias (para la vitrina) ----------
// Claves: r:<reto>, l:<legendario>, s:<individual>, e:<evento> (las de eventos las añade evento.js)
export function badgesOf(a) {
  const out = [];
  for (const l of LEGENDS) if (a.legends[l.key]) out.push({ key: 'l:' + l.key, e: l.e, name: l.name, tier: 'legend', stars: 5, at: a.legends[l.key], score: 100 });
  for (const r of RETOS) { const x = a.retos[r.key]; if (x.stars) out.push({ key: 'r:' + r.key, e: r.e, name: r.name, tier: 's' + x.stars, stars: x.stars,
    sub: r.key === 'socio' && x.extra ? x.extra : null, at: x.dates[x.stars - 1], score: 10 + x.stars * 5 }); }
  for (const s of SINGLES) if (a.singles[s.key]) out.push({ key: 's:' + s.key, e: s.e, name: s.name, tier: 'single', at: a.singles[s.key], score: 5 });
  return out;
}
export const fmtValue = (r, v) => r.fmt ? r.fmt(v) : String(v);
