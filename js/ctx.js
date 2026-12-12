// Shared app state used by all views.
import { Store, uid, nowIso, currentUser } from './store.js';
import { live, byId, todayStr } from './calc.js';

export const store = new Store();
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

// ---------- users & roles ----------
export const ROLES = {
  owner: { label: 'Właściciel (główny admin)', share: 'write', rank: 4 },
  admin: { label: 'Administrator', share: 'write', rank: 3 },
  editor: { label: 'Edytor', share: 'write', rank: 2 },
  viewer: { label: 'Tylko podgląd', share: 'read', rank: 1 },
};
export const myEmail = () => (currentUser()?.username || '').trim().toLowerCase();
export const users = () => live(D().users || []);
export function me() {
  if (store.mode !== 'onedrive') return { role: 'owner', name: 'lokalnie', local: true }; // local mode: no accounts
  const e = myEmail();
  return users().find((u) => u.email === e && u.active !== false) || null;
}
export const role = () => me()?.role || null;
export const rank = () => ROLES[role()]?.rank || 0;
export const isOwner = () => role() === 'owner';
export const isAdmin = () => rank() >= 3;
export const canEdit = () => rank() >= 2;
function guard(coll) {
  if (!canEdit()) throw new Error('Masz dostęp tylko do podglądu.');
  if (['users', 'partners', 'apartments', 'categories'].includes(coll) && !isAdmin()) throw new Error('Tę zmianę może zrobić tylko administrator.');
}

// CRUD helpers – every change goes through store.change so it is synced
export function upsert(coll, rec) {
  guard(coll);
  const r = { ...rec, updatedAt: nowIso(), updatedBy: userName() };
  if (!r.id) { r.id = uid(); r.createdBy = userName(); }
  store.change((d) => {
    const arr = coll === 'partners' ? d.settings.partners : (d[coll] = d[coll] || []);
    const i = arr.findIndex((x) => x.id === r.id);
    if (i >= 0) arr[i] = { ...arr[i], ...r }; else arr.push(r);
    if (coll === 'partners') d.settings.updatedAt = r.updatedAt;
  });
  return r;
}
export function remove(coll, id) {
  guard(coll);
  store.change((d) => {
    const arr = coll === 'partners' ? d.settings.partners : d[coll];
    const x = arr.find((x) => x.id === id);
    if (x) { x.deleted = true; x.updatedAt = nowIso(); x.updatedBy = userName(); }
    if (coll === 'partners') d.settings.updatedAt = nowIso();
  });
}
export { todayStr };

let _render = () => { };
export function setRender(fn) { _render = fn; }
export function rerender() { _render(); }
