// Backend real: Supabase (Auth + Postgres + Storage)
import { CONFIG } from './config.js';

const AUTHOR = 'author:profiles!drinks_user_id_fkey(id,username,display_name,avatar_url)';
const LIST_SELECT = `*, ${AUTHOR}, likes(user_id), comments(count)`;
const DETAIL_SELECT = `*, ${AUTHOR}, likes(user_id, profile:profiles(id,username,display_name,avatar_url)),
  comments(id, body, created_at, user_id, author:profiles(id,username,display_name,avatar_url))`;
const STATS_COLS = 'id,user_id,type,size,name,place,place_id,lat,lng,price,quantity,rating,note,drunk_at,created_at,thumb_url,outing_id';
const OUT_SELECT = '*, author:profiles!outings_user_id_fkey(id,username,display_name,avatar_url), drinks(id,type,lat,lng,quantity,rating)';
const OUT_DRINK_COLS = 'id,type,name,place,rating,note,photo_url,thumb_url,lat,lng,drunk_at,quantity';
function normO(o) {
  const drinks = o.drinks || [];
  return { ...o, path: o.path || [], drinks, drink_count: drinks.reduce((s, d) => s + (d.quantity || 1), 0) };
}

function norm(r) {
  return {
    ...r,
    price: r.price == null ? null : Number(r.price),
    like_ids: (r.likes || []).map(l => l.user_id),
    likers: (r.likes || []).map(l => l.profile).filter(Boolean),
    comment_count: Array.isArray(r.comments) ? (r.comments[0]?.count ?? r.comments.length) : 0,
    comments: Array.isArray(r.comments) && r.comments[0]?.body !== undefined
      ? [...r.comments].sort((a, b) => a.created_at.localeCompare(b.created_at)) : [],
  };
}
const fail = (error) => { if (error) throw error; };

export async function createSupabaseApi() {
  const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
  const sb = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
  let uid = null;
  let onRecovery = null;

  sb.auth.onAuthStateChange((event, session) => {
    uid = session?.user?.id ?? null;
    if (event === 'PASSWORD_RECOVERY' && onRecovery) onRecovery();
  });

  async function upload(path, blob) {
    const { error } = await sb.storage.from('photos').upload(path, blob, {
      contentType: 'image/jpeg', cacheControl: '31536000', upsert: false });
    fail(error);
    return sb.storage.from('photos').getPublicUrl(path).data.publicUrl;
  }
  async function uploadPhoto(photo) {
    const base = `${uid}/${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const [photo_url, thumb_url] = await Promise.all([
      upload(`${base}.jpg`, photo.full), upload(`${base}_t.jpg`, photo.thumb)]);
    return { photo_url, thumb_url, photo_path: base };
  }
  async function removePhoto(base) {
    if (base) await sb.storage.from('photos').remove([`${base}.jpg`, `${base}_t.jpg`]);
  }

  return {
    demo: false,
    onPasswordRecovery(fn) { onRecovery = fn; },

    // ---------- Auth ----------
    async currentUser() {
      const { data } = await sb.auth.getSession();
      uid = data.session?.user?.id ?? null;
      if (!uid) return null;
      const { data: p, error } = await sb.from('profiles').select('*').eq('id', uid).maybeSingle();
      if (error || !p) return null;
      return p;
    },
    async signIn(email, password) {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.message.includes('Invalid login') ? 'Email o contraseña incorrectos' :
        error.message.includes('not confirmed') ? 'Confirma tu email antes de entrar (revisa el correo)' : error.message);
      return this.currentUser();
    },
    async signUp({ email, password, username, display_name, invite }) {
      const { data: free, error: e1 } = await sb.rpc('username_available', { u: username });
      if (e1) throw new Error('No se pudo comprobar el usuario: ' + e1.message);
      if (!free) throw new Error('Ese nombre de usuario ya está cogido');
      const { data, error } = await sb.auth.signUp({ email, password,
        options: { data: { username, display_name, invite }, emailRedirectTo: location.origin + location.pathname } });
      if (error) {
        if (/database error/i.test(error.message)) throw new Error('Código de invitación incorrecto');
        if (/already registered/i.test(error.message)) throw new Error('Ese email ya tiene cuenta');
        throw new Error(error.message);
      }
      if (!data.session) return { needsConfirm: true };
      return { user: await this.currentUser() };
    },
    async signOut() { await sb.auth.signOut(); uid = null; },
    async resetPassword(email) {
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
      fail(error);
    },
    async setPassword(password) { const { error } = await sb.auth.updateUser({ password }); fail(error); },

    // ---------- Perfiles ----------
    async listProfiles() {
      const { data, error } = await sb.from('profiles').select('*').order('display_name'); fail(error); return data;
    },
    async getProfile(username) {
      const { data, error } = await sb.from('profiles').select('*').eq('username', username).maybeSingle();
      fail(error); return data;
    },
    async updateProfile(patch, avatarBlob) {
      const upd = { ...patch };
      if (avatarBlob) upd.avatar_url = await upload(`${uid}/avatar_${Date.now()}.jpg`, avatarBlob);
      const { data, error } = await sb.from('profiles').update(upd).eq('id', uid).select().single();
      fail(error); return data;
    },

    // ---------- Consumiciones ----------
    async listDrinks({ offset = 0, limit = 12 } = {}) {
      const { data, error } = await sb.from('drinks').select(LIST_SELECT)
        .order('created_at', { ascending: false }).range(offset, offset + limit - 1);
      fail(error); return data.map(norm);
    },
    async getDrink(id) {
      const { data, error } = await sb.from('drinks').select(DETAIL_SELECT).eq('id', id).maybeSingle();
      fail(error); return data ? norm(data) : null;
    },
    async createDrink(d, photo) {
      const row = { ...d };
      if (photo) Object.assign(row, await uploadPhoto(photo));
      const { data, error } = await sb.from('drinks').insert(row).select('id').single();
      if (error && row.photo_path) await removePhoto(row.photo_path);
      fail(error); return data;
    },
    async updateDrink(id, d, { photo, removeOld, oldPath } = {}) {
      const row = { ...d };
      if (photo) Object.assign(row, await uploadPhoto(photo));
      else if (removeOld) Object.assign(row, { photo_url: null, thumb_url: null, photo_path: null });
      const { error } = await sb.from('drinks').update(row).eq('id', id);
      fail(error);
      if ((photo || removeOld) && oldPath) await removePhoto(oldPath).catch(() => {});
    },
    async deleteDrink(drink) {
      const { error } = await sb.from('drinks').delete().eq('id', drink.id); fail(error);
      await removePhoto(drink.photo_path).catch(() => {});
    },
    async setLike(drinkId, on) {
      const q = on ? sb.from('likes').insert({ drink_id: drinkId })
                   : sb.from('likes').delete().eq('drink_id', drinkId).eq('user_id', uid);
      const { error } = await q;
      if (error && error.code !== '23505') throw error;
    },
    async addComment(drinkId, body) {
      const { error } = await sb.from('comments').insert({ drink_id: drinkId, body }); fail(error);
    },
    async deleteComment(id) { const { error } = await sb.from('comments').delete().eq('id', id); fail(error); },

    // ---------- Rondas de bares ----------
    async activeOuting() {
      if (!uid) return null;
      const { data, error } = await sb.from('outings').select(OUT_SELECT).eq('user_id', uid).is('ended_at', null)
        .order('started_at', { ascending: false }).limit(1);
      fail(error); return data[0] ? normO(data[0]) : null;
    },
    async startOuting({ path = [] } = {}) {
      const { data, error } = await sb.from('outings').insert({ path }).select(OUT_SELECT).single();
      fail(error); return normO(data);
    },
    async updateOuting(id, patch) { const { error } = await sb.from('outings').update(patch).eq('id', id); fail(error); },
    async deleteOuting(id) { const { error } = await sb.from('outings').delete().eq('id', id); fail(error); },
    async getOuting(id) {
      const { data, error } = await sb.from('outings').select(OUT_SELECT).eq('id', id).maybeSingle();
      fail(error); if (!data) return null;
      const { data: drinks, error: e2 } = await sb.from('drinks').select(OUT_DRINK_COLS).eq('outing_id', id).order('drunk_at');
      fail(e2); return { ...normO(data), drinks };
    },
    async listOutings({ userId, before, after, since, limit = 50 } = {}) {
      let q = sb.from('outings').select(OUT_SELECT).not('ended_at', 'is', null).order('ended_at', { ascending: false }).limit(limit);
      if (userId) q = q.eq('user_id', userId);
      if (before) q = q.lt('ended_at', before);
      if (after) q = q.gte('ended_at', after);
      if (since) q = q.gte('started_at', since);
      const { data, error } = await q; fail(error); return data.map(normO);
    },

    // Todas las rondas terminadas (ligero, para logros)
    async allOutings() {
      const out = [];
      for (let from = 0; ; from += 1000) {
        const { data, error } = await sb.from('outings').select('id,user_id,started_at,ended_at,distance_m')
          .not('ended_at', 'is', null).order('started_at').range(from, from + 999);
        fail(error); out.push(...data); if (data.length < 1000) break;
      }
      return out;
    },

    // ---------- Sitios ----------
    async listPlaces() { const { data, error } = await sb.from('places').select('*').order('name'); fail(error); return data; },
    async createPlace(p) { const { data, error } = await sb.from('places').insert(p).select().single(); fail(error); return data; },
    async mergePlaces(target, sources) { const { error } = await sb.rpc('merge_places', { target, sources }); fail(error); },
    async renamePlace(pid, name) { const { error } = await sb.rpc('rename_place', { pid, new_name: name }); fail(error); },
    async updatePlace(id, patch) { const { error } = await sb.from('places').update(patch).eq('id', id); fail(error); },
    async listReports() {
      const { data, error } = await sb.from('place_reports').select('*').eq('status', 'open').order('created_at'); fail(error); return data;
    },
    async reportDuplicate(place_id, target_id) {
      const { error } = await sb.from('place_reports').insert({ place_id, target_id }); fail(error);
    },
    async resolveReport(id, status) { const { error } = await sb.from('place_reports').update({ status }).eq('id', id); fail(error); },

    // ---------- Logros del admin y ajustes ----------
    async listAwards() { const { data, error } = await sb.from('awards').select('*'); fail(error); return data; },
    async setAward(user_id, key, on) {
      const { error } = on ? await sb.from('awards').upsert({ user_id, key })
        : await sb.from('awards').delete().eq('user_id', user_id).eq('key', key);
      fail(error);
    },
    async getSettings() {
      const { data, error } = await sb.from('settings').select('key,value'); fail(error);
      return Object.fromEntries(data.map(r => [r.key, r.value]));
    },
    async setSetting(key, value) {
      const { error } = await sb.from('settings').upsert({ key, value, updated_at: new Date().toISOString() }); fail(error);
    },

    // Todas las filas (paginando de 1000 en 1000) para estadísticas
    async statsRows() {
      const out = [];
      for (let from = 0; ; from += 1000) {
        const { data, error } = await sb.from('drinks').select(STATS_COLS)
          .order('drunk_at', { ascending: false }).range(from, from + 999);
        fail(error);
        out.push(...data.map(r => ({ ...r, price: r.price == null ? null : Number(r.price) })));
        if (data.length < 1000) break;
      }
      return out;
    },
  };
}
