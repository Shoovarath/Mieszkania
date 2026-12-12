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

// CRUD helpers – every change goes through store.change so it is synced
export function upsert(coll, rec) {
  const r = { ...rec, updatedAt: nowIso(), updatedBy: userName() };
  if (!r.id) { r.id = uid(); r.createdBy = userName(); }
  store.change((d) => {
    const arr = coll === 'partners' ? d.settings.partners : d[coll];
    const i = arr.findIndex((x) => x.id === r.id);
    if (i >= 0) arr[i] = { ...arr[i], ...r }; else arr.push(r);
    if (coll === 'partners') d.settings.updatedAt = r.updatedAt;
  });
  return r;
}
export function remove(coll, id) {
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
