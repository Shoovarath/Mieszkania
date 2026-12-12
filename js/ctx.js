// Shared app state used by all views.
import { uid, nowIso, currentUser } from './store.js';
import { Workspace } from './workspace.js';
import { live, byId, todayStr } from './calc.js';

export const store = new Workspace();
const LS_UI = 'mieszkania.ui.v1';
export const ui = Object.assign({ year: new Date().getFullYear(), aptId: '' }, JSON.parse(localStorage.getItem(LS_UI) || '{}'));
export function saveUi() { localStorage.setItem(LS_UI, JSON.stringify(ui)); }

export const D = () => store.data;
export const apts = () => live(D().apartments).sort((a, b) => a.name.localeCompare(b.name));
export const partners = () => live(D().settings.partners);
export const aptName = (id) => byId(D().apartments, id)?.name || '—';
export const partnerName = (id) => (id === 'konto' ? 'Konto / karta' : partners().find((p) => p.id === id)?.name || id || '');
export const payerOptions = () => [['konto', 'Konto / karta'], ...partners().map((p) => [p.id, p.name])];
export const aptOptions = () => apts().map((a) => [a.id, a.name]);
export const defaultApt = () => ui.aptId || apts()[0]?.id || '';
export function categoryOptions(filterType) {
  const g = {};
  for (const c of live(D().categories)) { if (filterType && c.type !== filterType) continue; (g[c.type] = g[c.type] || []).push([c.name, c.name]); }
  return g;
}
export const userName = () => currentUser()?.name || currentUser()?.username || 'lokalnie';

// ---------- users & roles (per property: each property folder has its own user list) ----------
export const ROLES = {
  owner: { label: 'Właściciel (główny admin)', share: 'write', rank: 4 },
  admin: { label: 'Administrator', share: 'write', rank: 3 },
  editor: { label: 'Edytor', share: 'write', rank: 2 },
  viewer: { label: 'Tylko podgląd', share: 'read', rank: 1 },
};
export const myEmail = () => (currentUser()?.username || '').trim().toLowerCase();
export const users = () => live(D().users || []);
// role of the signed-in person in one property store
export function roleIn(st) {
  if (store.mode !== 'onedrive') return 'owner'; // local mode: no accounts
  const e = myEmail();
  const u = live(st?.data?.users || []).find((u) => u.email === e && u.active !== false);
  return u ? u.role : null;
}
export const rankIn = (st) => ROLES[roleIn(st)]?.rank || 0;
store.visible = (st) => rankIn(st) > 0; // properties without a role for me stay hidden
export function me() {
  if (store.mode !== 'onedrive') return { role: 'owner', name: 'lokalnie', local: true };
  const e = myEmail(); let best = null;
  for (const st of store.stores) {
    const u = live(st.data?.users || []).find((u) => u.email === e && u.active !== false);
    if (u && (!best || (ROLES[u.role]?.rank || 0) > (ROLES[best.role]?.rank || 0))) best = u;
  }
  return best;
}
export const role = () => me()?.role || null;
export const rank = () => ROLES[role()]?.rank || 0;
export const isOwner = () => role() === 'owner';
export const isAdmin = () => rank() >= 3;   // admin in at least one property
export const canEdit = () => rank() >= 2;   // editor in at least one property
export const roleForApt = (aptId) => { const st = store.storeOfApt(aptId); return st ? roleIn(st) : null; };
export const canEditApt = (aptId) => (ROLES[roleForApt(aptId)]?.rank || 0) >= 2;
const ADMIN_ONLY = ['users', 'partners', 'apartments', 'categories'];
function guardIn(st, coll) {
  const r = rankIn(st);
  if (r < 2) throw new Error('Masz dostęp tylko do podglądu.');
  if (ADMIN_ONLY.includes(coll) && r < 3) throw new Error('Tę zmianę może zrobić tylko administrator.');
}
const stamp = (rec) => { const r = { ...rec, updatedAt: nowIso(), updatedBy: userName() }; if (!r.id) { r.id = uid(); r.createdBy = userName(); } return r; };
function put(st, coll, r) {
  st.change((d) => {
    const arr = coll === 'partners' ? d.settings.partners : (d[coll] = d[coll] || []);
    const i = arr.findIndex((x) => x.id === r.id);
    if (i >= 0) arr[i] = { ...arr[i], ...r }; else arr.push(r);
    if (coll === 'partners') d.settings.updatedAt = r.updatedAt;
  });
}
// write into one specific property store (used by user management)
export function upsertIn(st, coll, rec) { guardIn(st, coll); const r = stamp(rec); put(st, coll, r); return r; }

// CRUD helpers – every change goes to the store (property folder) that owns the record
export function upsert(coll, rec) {
  if (coll === 'partners' || coll === 'categories') { // shared lists: kept the same in every property I administer
    const targets = store.stores.filter((s) => s.data && rankIn(s) >= 3);
    if (!targets.length) throw new Error('Tę zmianę może zrobić tylko administrator.');
    const prev = rec._prev; const base = stamp({ ...rec }); delete base._prev;
    for (const st of targets) {
      let r = base;
      if (coll === 'categories') { const ex = st.data.categories.find((c) => c.id === base.id) || st.data.categories.find((c) => !c.deleted && c.name === (prev || base.name)); r = { ...base, id: ex ? ex.id : (targets.length > 1 ? uid() : base.id) }; }
      put(st, coll, r);
    }
    return base;
  }
  const aptId = store.aptOfRecord(coll, rec);
  const st = (aptId && store.storeOfApt(aptId)) || (store.stores.length === 1 ? store.stores[0] : null);
  if (!st) throw new Error('Nie znaleziono mieszkania dla tego wpisu.');
  guardIn(st, coll);
  const r = stamp(rec); put(st, coll, r); return r;
}
export function remove(coll, id) {
  const del = (st, rid) => st.change((d) => {
    const arr = coll === 'partners' ? d.settings.partners : d[coll];
    const x = arr.find((x) => x.id === rid);
    if (x) { x.deleted = true; x.updatedAt = nowIso(); x.updatedBy = userName(); }
    if (coll === 'partners') d.settings.updatedAt = nowIso();
  });
  if (coll === 'partners' || coll === 'categories') {
    const targets = store.stores.filter((s) => s.data && rankIn(s) >= 3);
    if (!targets.length) throw new Error('Tę zmianę może zrobić tylko administrator.');
    const name = coll === 'categories' ? D().categories.find((c) => c.id === id)?.name : null;
    for (const st of targets) {
      const rid = coll === 'categories' ? (st.data.categories.find((c) => c.id === id) || st.data.categories.find((c) => !c.deleted && c.name === name))?.id : id;
      if (rid) del(st, rid);
    }
    return;
  }
  const st = store.storeHolding(coll, id);
  if (!st) return;
  guardIn(st, coll); del(st, id);
}
export { todayStr };

let _render = () => { };
export function setRender(fn) { _render = fn; }
export function rerender() { _render(); }
