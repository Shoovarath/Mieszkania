// Workspace: all properties the signed-in person can see, each in its own OneDrive folder with its own data file.
// Layout in the owner's OneDrive:   Mieszkania/<property>/mieszkania-data.json  (+ attachments, Kopie/)
// Each property folder is shared only with that property's people, so OneDrive itself enforces who sees what.
// Before v1.5 all data was in Mieszkania/mieszkania-data.json – that "legacy" layout still works until the owner splits it.
import {
  Store, resolveFolder, folderById, hasDataFile, childFolders, createFolder, writeDataFile, itemAt, patchItem, myDriveId,
  normalize, emptyData, COLLECTIONS, uid, nowIso, currentUser, DATA_FILE_NAME,
} from './store.js';

const LS_PLACES = 'cavemasta.places.v1';
export const getPlaces = () => { try { return JSON.parse(localStorage.getItem(LS_PLACES)) || []; } catch { return []; } };
export function addPlace(p) {
  const list = getPlaces().filter((x) => x.folderId !== p.folderId);
  list.push({ driveId: p.driveId, folderId: p.folderId, name: p.name || '' });
  localStorage.setItem(LS_PLACES, JSON.stringify(list));
}
export function removePlace(folderId) { localStorage.setItem(LS_PLACES, JSON.stringify(getPlaces().filter((x) => x.folderId !== folderId))); }
export const appUrl = () => location.origin + location.pathname;
export const joinLink = (f) => `${appUrl()}#/dolacz/${encodeURIComponent(f.driveId)}/${encodeURIComponent(f.folderId)}`;

const APT_BOUND = ['transactions', 'leases', 'invoices', 'settlements', 'tariffs', 'providers', 'meters'];
const STATUS_RANK = { error: 6, offline: 5, syncing: 4, pending: 3, synced: 2, local: 1, idle: 0, nofile: 0 };
const fileSafe = (s) => String(s || 'Mieszkanie').replace(/[\\/:*?"<>|#%]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'Mieszkanie';

export class Workspace {
  constructor() {
    this.stores = []; this.mode = null; this.root = null; this.legacy = false; this.failed = [];
    this.listeners = new Set(); this._merged = null; this.visible = () => true; // set by ctx: which stores the person may see
  }
  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  emit(kind) { if (kind === 'data') this._merged = null; for (const f of this.listeners) f(kind); }
  attach(st) { st.on((k) => this.emit(k)); this.stores.push(st); return st; }

  // ---- opening ----
  async openLocal() { this.mode = 'local'; const st = this.attach(new Store()); await st.openLocal(); }
  async openOneDrive(loc) {
    this.mode = 'onedrive';
    const folders = []; const seen = new Set(); const add = (f) => { if (f && !seen.has(f.folderId)) { seen.add(f.folderId); folders.push(f); } };
    let rootErr = null;
    if (loc && loc.mode !== 'places') {
      try {
        this.root = await resolveFolder(loc);
        if (await hasDataFile(this.root)) {
          add(this.root);
          // legacy = the owner's main folder still holds the shared data file
          this.legacy = loc.mode === 'owner';
        } else {
          this.container = true; // main folder with one sub-folder per property
          const kids = await childFolders(this.root);
          const ok = await Promise.all(kids.map(async (k) => ((await hasDataFile(k).catch(() => false)) ? k : null)));
          ok.forEach(add);
        }
      } catch (e) { rootErr = e; }
    }
    for (const p of getPlaces()) {
      if (seen.has(p.folderId)) continue;
      try { add(await folderById(p.driveId, p.folderId)); } catch (e) { this.failed.push({ ...p, error: e }); }
    }
    if (!folders.length) {
      if (rootErr) throw rootErr;
      if (this.root && this.container && loc.mode === 'owner') { this.container = false; } // empty main folder: start a new data file there
      if (this.root) { this.attach(Object.assign(new Store(), { mode: 'onedrive', folder: this.root })); return 'nofile'; }
      throw Object.assign(new Error('Brak dostępnych mieszkań.'), { status: 404 });
    }
    const opened = await Promise.all(folders.map(async (f) => {
      const st = new Store();
      try { const r = await st.openFolder(f); return r === 'ok' ? st : null; } catch (e) { this.failed.push({ ...f, error: e }); return null; }
    }));
    opened.filter(Boolean).forEach((st) => this.attach(st));
    if (!this.stores.length) throw rootErr || this.failed[0]?.error || new Error('Nie udało się otworzyć danych.');
    this.emit('data');
    return 'ok';
  }
  async createRemote(data) { const st = this.stores[0]; await st.createRemote(data); this.emit('data'); }

  // ---- merged view of the visible stores ----
  get vis() { return this.stores.filter((s) => s.data && this.visible(s)); }
  get data() {
    if (this._merged) return this._merged;
    const list = this.vis;
    if (!list.length) return this.stores[0]?.data || null;
    if (list.length === 1 && this.stores.length === 1) return (this._merged = list[0].data);
    const out = normalize({ schema: 1, settings: { id: 'settings', partners: [], updatedAt: '' } });
    const pIds = new Set(), catNames = new Set();
    for (const st of list) {
      const d = st.data;
      for (const p of d.settings.partners || []) if (!pIds.has(p.id)) { pIds.add(p.id); out.settings.partners.push(p); }
      for (const c of COLLECTIONS) {
        if (c === 'categories') { for (const x of d.categories) if (!x.deleted && !catNames.has(x.name)) { catNames.add(x.name); out.categories.push(x); } continue; }
        out[c].push(...d[c]);
      }
    }
    return (this._merged = out);
  }

  // ---- which store holds what ----
  storeOfApt(aptId) {
    if (this.stores.length === 1) return this.stores[0];
    return this.stores.find((s) => s.data && s.data.apartments.some((a) => a.id === aptId)) || null;
  }
  aptOfRecord(coll, rec) {
    if (coll === 'apartments') return rec.id;
    if (APT_BOUND.includes(coll)) return rec.apartmentId;
    if (coll === 'readings') { for (const s of this.stores) { const m = s.data?.meters.find((x) => x.id === rec.meterId); if (m) return m.apartmentId; } }
    return null;
  }
  storeHolding(coll, id) {
    return this.stores.find((s) => s.data && (coll === 'partners' ? s.data.settings.partners : s.data[coll] || []).some((x) => x.id === id)) || null;
  }
  aptsOf(st) { return (st.data?.apartments || []).filter((a) => !a.deleted); }
  get isMulti() { return this.mode === 'onedrive' && !!this.container; } // new properties get their own folder

  // ---- writing ----
  change(fn, aptId) {
    const st = aptId ? this.storeOfApt(aptId) : (this.stores.length === 1 ? this.stores[0] : null);
    if (!st) throw new Error('Wybierz najpierw mieszkanie (u góry).');
    st.change(fn);
  }
  async push() { await Promise.all(this.stores.map((s) => s.push())); }
  set readOnlyFn(fn) { for (const s of this.stores) s.readOnly = fn(s); }

  // ---- status for the sync badge ----
  get status() { return this.stores.reduce((w, s) => ((STATUS_RANK[s.status] || 0) > (STATUS_RANK[w] || 0) ? s.status : w), this.stores[0]?.status || 'idle'); }
  get error() { return this.stores.map((s) => s.error).filter(Boolean).join(' · ') || null; }
  get lastSync() { const t = this.stores.map((s) => s.lastSync).filter(Boolean); return t.length ? new Date(Math.min(...t.map(Number))) : null; }
  get dirty() { return this.stores.some((s) => s.dirty); }
  get folder() { return this.root || this.stores[0]?.folder || null; }

  // ---- files ----
  async upload(sub, file, aptId) {
    const st = (aptId && this.storeOfApt(aptId)) || this.stores[0];
    return st.upload(sub, file);
  }

  // ---- new property (separate-folder layout): own folder + data file ----
  async createProperty(apt, template) {
    if (!this.root) throw new Error('Brak folderu głównego.');
    const folder = await createFolder(this.root, fileSafe(apt.name));
    const t = nowIso(), me = currentUser();
    const d = emptyData();
    if (template) { d.categories = JSON.parse(JSON.stringify(template.categories.filter((c) => !c.deleted))); d.settings.partners = JSON.parse(JSON.stringify(template.settings.partners || [])); }
    d.apartments = [{ ...apt, id: apt.id || uid(), updatedAt: t, updatedBy: me?.name || '', createdBy: me?.name || '' }];
    const email = (me?.username || '').toLowerCase();
    if (email) d.users = [{ id: uid(), name: me.name || email, email, role: 'owner', active: true, createdAt: t, updatedAt: t, updatedBy: me.name || email }];
    await writeDataFile(folder, d);
    const st = new Store(); await st.openFolder(folder); this.attach(st); this.emit('data');
    return st;
  }

  // ---- one-time split of the legacy layout into one folder per property ----
  // returns a report (list of lines) – the owner sees it before reloading
  async splitProperties(progress = () => { }) {
    const src = this.stores[0]; const root = this.root; const report = [];
    if (!this.legacy || !src || !root) throw new Error('Dane są już podzielone na osobne foldery.');
    await src.push();
    const d = JSON.parse(JSON.stringify(src.data));
    const apts = d.apartments.filter((a) => !a.deleted);
    if (!apts.length) throw new Error('Brak mieszkań do podziału.');
    const day = new Date().toISOString().slice(0, 10);
    // 1. backup of the whole file
    progress('Kopia zapasowa…');
    await src.upload('Kopie', new File([JSON.stringify(d)], `mieszkania-data-przed-podzialem-${day}.json`, { type: 'application/json' }));
    report.push(`Kopia całych danych: Kopie/mieszkania-data-przed-podzialem-${day}.json`);
    // 2. one folder + data file per property
    const made = [];
    for (const [i, a] of apts.entries()) {
      progress(`Folder „${a.name}”…`);
      const mids = new Set(d.meters.filter((m) => m.apartmentId === a.id).map((m) => m.id));
      const part = normalize({ schema: d.schema || 1, settings: d.settings, categories: d.categories, users: (d.users || []).map((u) => ({ ...u, permissionId: null })), apartments: [a] });
      for (const c of APT_BOUND) part[c] = d[c].filter((r) => r.apartmentId === a.id || (i === 0 && !apts.some((x) => x.id === r.apartmentId)));
      part.readings = d.readings.filter((r) => mids.has(r.meterId));
      const folder = await createFolder(root, fileSafe(a.name));
      await writeDataFile(folder, part);
      made.push({ apt: a, folder });
      report.push(`Folder „${folder.name}”: ${part.transactions.length} transakcji, ${part.invoices.length} faktur, ${part.readings.length} odczytów.`);
    }
    // 3. attachments: with one property, move the attachment folders into it (links keep working)
    if (made.length === 1) {
      for (const name of ['Faktury', 'Liczniki', 'Umowy', 'Rozliczenia', 'Załączniki']) {
        const it = await itemAt(root, name).catch(() => null);
        if (it) { await patchItem(root.driveId, it.id, { parentReference: { id: made[0].folder.folderId } }); report.push(`Przeniesiono folder z załącznikami: ${name}`); }
      }
    } else report.push('Załączniki dodane wcześniej zostają w folderze głównym (widzi je tylko właściciel).');
    // 4. sharing: people who had access to the main folder get access to the property folders instead
    progress('Udostępnienia…');
    const perms = await src.listPermissions();
    const users = (d.users || []).filter((u) => !u.deleted && u.active !== false && u.role !== 'owner');
    const share = { admin: 'write', editor: 'write', viewer: 'read' };
    for (const u of users) {
      for (const m of made) {
        try {
          const tmp = new Store(); tmp.mode = 'onedrive'; tmp.folder = m.folder;
          await tmp.invite(u.email, share[u.role] || 'read', `Cavemasta 3000 – ${m.apt.name}. Otwórz: ${joinLink(m.folder)}`, true);
          report.push(`Zaproszenie do „${m.folder.name}” wysłane: ${u.email}`);
        } catch (e) { report.push(`⚠ Nie udało się zaprosić ${u.email} do „${m.folder.name}”: ${e.message}`); }
      }
    }
    for (const p of perms.filter((p) => !p.owner && !p.inherited)) {
      try { await src.removePermission(p.id); report.push(`Odebrano dostęp do folderu głównego: ${p.email || p.name || (p.link ? 'link' : p.id)}`); }
      catch (e) { report.push(`⚠ Nie udało się odebrać dostępu ${p.email || p.id}: ${e.message}`); }
    }
    // 5. retire the old shared file (kept, renamed)
    const old = await itemAt(root, DATA_FILE_NAME);
    if (old) { await patchItem(root.driveId, old.id, { name: `mieszkania-data-przed-podzialem-${day}-ARCHIWUM.json` }); report.push('Stary wspólny plik danych zachowany jako archiwum (zmieniona nazwa).'); }
    src.stopPolling?.();
    return report;
  }
}
